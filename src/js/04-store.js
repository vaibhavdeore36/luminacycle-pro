/* =====================================================================
   04 · STORE — persistence (with graceful fallbacks), profiles, undo,
   snapshots, optional AES-GCM vault, model cache
   ===================================================================== */
const Store = (() => {
  const SNAP_KEY = 'lc_snapshots_v1';
  const mem = {};
  const status = { persistent: true, quota: false, savedAt: 0, error: '', vault: false, decoy: false };
  let DB = null, vault = null, vaultPkg = null, saveT = null, saving = Promise.resolve(), modelCache = null, erased = false;
  let KEY = APP.key, SNAPK = SNAP_KEY;      /* where this session reads/writes; the decoy PIN switches both to separate keys */
  const listeners = [], hist = [];

  /* ---- safe storage ---- */
  const ls = {
    probe() { try { localStorage.setItem('__lc', '1'); localStorage.removeItem('__lc'); status.persistent = true; } catch (e) { status.persistent = false; } },
    get(k) { if (!status.persistent) return mem[k] == null ? null : mem[k]; try { return localStorage.getItem(k); } catch (e) { status.persistent = false; return mem[k] == null ? null : mem[k]; } },
    set(k, v) {
      if (erased) return false; /* after “erase all” nothing may be written back, not even by pagehide */
      mem[k] = v; if (!status.persistent) return false;
      try { localStorage.setItem(k, v); status.quota = false; return true; }
      catch (e) { if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014)) status.quota = true; else status.persistent = false; return false; }
    },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  /* ---- defaults & normalisation ---- */
  const defSettings = () => ({
    cc: 'IN', lang: '', theme: 'auto', accent: 'rose', textScale: 1, units: { temp: 'C', weight: 'kg', length: 'cm' }, bmiScale: 'asia', glassMl: 250, bottleMl: 500, waterGoal: 0, weekStart: 1, haptics: true, reduceMotion: false, discreet: false, lumiKeep: false, disguise: 'off', quickExit: false, safety: { contacts: [], msg: '' }, care: { done: {}, hide: [], pick: {} }, lab: { exps: [], mind: [] }, together: Together.defaults(),
    brand: { name: '', tagline: '', clinic: '' }, refDate: '', lock: { on: false, salt: '', hash: '', len: 4, timeout: 60, blur: true, dSalt: '', dHash: '' },
    reminders: { period: { on: true, lead: 2 }, fertile: { on: false, lead: 1 }, log: { on: false, time: '21:00' }, pill: { on: false, time: '08:00' }, water: { on: false, from: '08:00', to: '21:00', every: 2 }, notif: false }, introSeen: false
  });
  function normSettings(raw) {
    const s = cleanSettings(raw, defSettings());
    if (raw && typeof raw === 'object') {
      if (raw.lock && typeof raw.lock === 'object') {
        const l = raw.lock;
        s.lock = { on: !!l.on && typeof l.hash === 'string' && l.hash.length > 0, salt: cleanStr(l.salt, 64), hash: cleanStr(l.hash, 100), len: clamp(Math.round(Number(l.len) || 4), 4, 8), timeout: clamp(Math.round(Number(l.timeout) || 0), 0, 3600), blur: l.blur !== false, dSalt: '', dHash: '' };
        if (s.lock.on && typeof l.dHash === 'string' && l.dHash && typeof l.dSalt === 'string' && l.dSalt) { s.lock.dSalt = cleanStr(l.dSalt, 64); s.lock.dHash = cleanStr(l.dHash, 100); }
      }
      if (typeof raw.refDate === 'string' && validISO(raw.refDate)) s.refDate = raw.refDate;
      s.introSeen = !!raw.introSeen;
      if (raw.reminders && raw.reminders.notif === true) s.reminders.notif = true;
    }
    return s;
  }
  const blankDB = () => ({ app: APP.name, schema: APP.schema, activeId: null, profiles: {}, settings: defSettings(), meta: { created: Date.now(), updated: Date.now(), lastBackup: 0, changes: 0, sinceBackup: 0, log: [] } });
  function normalizeDB(raw) {
    const db = blankDB();
    if (!raw || typeof raw !== 'object') return db;
    if (raw.profiles && typeof raw.profiles === 'object') Object.keys(raw.profiles).filter(okId).slice(0, 25).forEach(id => { const p = cleanProfile(Object.assign({}, raw.profiles[id], { id })); if (p) db.profiles[p.id] = p; });
    db.activeId = raw.activeId && db.profiles[raw.activeId] ? raw.activeId : (Object.keys(db.profiles)[0] || null);
    db.settings = normSettings(raw.settings);
    const m = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
    db.meta = { created: isNum(m.created) ? m.created : Date.now(), updated: isNum(m.updated) ? m.updated : Date.now(), lastBackup: isNum(m.lastBackup) ? m.lastBackup : 0, changes: isNum(m.changes) ? m.changes : 0, sinceBackup: isNum(m.sinceBackup) ? m.sinceBackup : 0, log: Array.isArray(m.log) ? m.log.slice(0, 40).map(e => ({ t: Number(e && e.t) || 0, type: cleanStr(e && e.type, 16), msg: cleanStr(e && e.msg, 120) })) : [] };
    return db;
  }
  function newProfile(o) {
    const goal = (o && o.goal) || 'track';
    return cleanProfile(Object.assign({ id: uid(), name: 'Me', goal, cycleLen: 28, periodLen: 5, track: trackFor(goal) }, o || {}));
  }

  /* ---- init / load ---- */
  async function init() {
    ls.probe();
    const raw = ls.get(APP.key);
    if (raw) {
      let parsed = null; try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
      if (parsed && parsed.lc === 'enc1') { vaultPkg = parsed; status.vault = true; return 'locked'; }
      if (parsed) { DB = normalizeDB(parsed); return 'ready'; }
      ls.set(APP.key + '_corrupt_' + Date.now(), raw); // keep what we could not read
      try { const snaps = JSON.parse(ls.get(SNAP_KEY) || '[]'); if (snaps.length) { DB = normalizeDB(JSON.parse(snaps[0].text)); DB.meta.log.unshift({ t: Date.now(), type: 'repair', msg: 'Restored from automatic snapshot' }); status.error = 'repaired'; return 'ready'; } } catch (e) { /* fall through */ }
    }
    DB = blankDB();
    const old = ls.get(APP.legacyKey);
    if (old) {
      try {
        const j = JSON.parse(old);
        if (j && Array.isArray(j.cycles) && j.cycles.length) {
          const L = Engine.fromLegacy(j), pl = j.cycles.map(c => validISO(c.start) && validISO(c.end) ? dnOf(c.end) - dnOf(c.start) + 1 : 0).filter(Boolean);
          const p = newProfile({ name: 'My cycle', days: L.days, periodLen: pl.length ? Math.round(mean(pl)) : 5 });
          DB.profiles[p.id] = p; DB.activeId = p.id; DB.settings.introSeen = true;
          DB.meta.log.unshift({ t: Date.now(), type: 'import', msg: 'Migrated data from the earlier LuminaCycle draft' }); status.error = 'migrated';
          queueSave(); return 'ready';
        }
      } catch (e) { /* ignore */ }
    }
    return 'new';
  }
  async function unlock(pass) {
    const out = {}; const text = await Crypt.open(vaultPkg, pass, out);
    DB = normalizeDB(JSON.parse(text)); vault = { key: out.key, salt: vaultPkg.salt, iter: vaultPkg.iter }; status.vault = true; vaultPkg = null; return true;
  }

  /* ---- persistence ---- */
  async function serialize() {
    let t = JSON.stringify(DB);
    if (status.vault && vault) t = JSON.stringify(await Crypt.seal(vault.key, vault.salt, vault.iter, t));
    return t;
  }
  function queueSave() { clearTimeout(saveT); saveT = setTimeout(flush, 350); }
  function writeNow(text) {
    let ok = ls.set(KEY, text);
    if (!ok && status.quota) { ls.del(SNAPK); ok = ls.set(KEY, text); }
    if (ok) { status.savedAt = Date.now(); status.error = status.error === 'repaired' || status.error === 'migrated' ? status.error : ''; }
    else status.error = status.quota ? 'quota' : 'unavailable';
  }
  function flush() {
    clearTimeout(saveT); saveT = null;
    if (!DB) return saving;
    if (!status.vault) {                       // plain mode: synchronous write so it also works inside pagehide
      try { DB.meta.updated = Date.now(); writeNow(JSON.stringify(DB)); } catch (e) { status.error = 'save-failed'; }
      emit('save'); return saving;
    }
    saving = saving.then(async () => {
      if (!DB) return;
      try { DB.meta.updated = Date.now(); writeNow(await serialize()); } catch (e) { status.error = 'save-failed'; }
      emit('save');
    });
    return saving;
  }
  const emit = kind => listeners.slice().forEach(f => { try { f(kind); } catch (e) { console.error(e); } });

  /* ---- accessors ---- */
  const active = () => DB && DB.activeId ? DB.profiles[DB.activeId] : null;
  const today = () => DB && DB.settings.refDate && validISO(DB.settings.refDate) ? dnOf(DB.settings.refDate) : localToday();
  function model() {
    const p = active(); if (!p) return null;
    const t = today(), k = [p.id, p.rev, t, p.cycleLen, p.periodLen, p.luteal].join('|');
    if (!modelCache || modelCache.k !== k) modelCache = { k, m: Engine.compute(p, t) };
    return modelCache.m;
  }
  const ctxOf = p => ({ custom: new Set(p.custom.map(c => c.id)), meds: new Set(p.meds.map(m => m.id)) });

  /* ---- mutations (with undo) ---- */
  function mutate(label, fn, opt) {
    const p = active(); if (!p) return null; opt = opt || {};
    const now = Date.now(), last = hist[hist.length - 1];
    if (opt.noUndo) { /* chat history is not an edit the person would want to undo */ }
    else if (last && last.kind === 'p' && last.id === p.id && last.label === label && now - last.t < 6000) last.t = now;
    else { hist.push({ kind: 'p', id: p.id, label, snap: JSON.stringify(p), t: now }); if (hist.length > 30) hist.shift(); }
    fn(p); p.rev = (p.rev || 0) + 1; DB.meta.changes++; DB.meta.sinceBackup++; modelCache = null; queueSave();
    if (!opt.silent) emit('data');
    return p;
  }
  /* flatten a day record into comparable leaves (arrays as sets, plain objects one level deep) */
  function dayLeaves(d) {
    const o = {};
    Object.keys(d || {}).forEach(k => {
      if (k === 'ts') return; const v = d[k];
      if (Array.isArray(v)) v.forEach(x => { o[k + '+' + JSON.stringify(x)] = 1; });
      else if (v && typeof v === 'object') Object.keys(v).forEach(s => { o[k + '.' + s] = JSON.stringify(v[s]); });
      else o[k] = JSON.stringify(v);
    });
    return o;
  }
  function setDay(iso, fn, opt) {
    if (!validISO(iso) || dnOf(iso) > today()) return null;
    const p0 = active(); if (!p0) return null;
    const cur = p0.days[iso] ? deep(p0.days[iso]) : {}, was = dayLeaves(cur);
    fn(cur); cur.ts = Date.now();
    const now = dayLeaves(cur), changed = Object.keys(Object.assign({}, was, now)).filter(k => was[k] !== now[k]).sort();
    const c = cleanDay(cur, ctxOf(p0));
    /* undo steps are per day + per field, so a burst of taps on *different* chips stays individually undoable
       while dragging one slider (or cycling one symptom's severity) collapses into a single step */
    return mutate('Edit ' + iso + (changed.length ? ' ' + changed.slice(0, 4).join(',') : ''), p => { if (c) p.days[iso] = c; else delete p.days[iso]; }, opt);
  }
  function undo() {
    const h = hist.pop(); if (!h) return null;
    if (h.kind === 'p') { const p = JSON.parse(h.snap); p.rev = ((DB.profiles[h.id] && DB.profiles[h.id].rev) || 0) + 1; DB.profiles[h.id] = p; if (!DB.activeId) DB.activeId = h.id; }
    else if (h.kind === 'del') { const p = JSON.parse(h.snap); DB.profiles[h.id] = p; if (h.wasActive || !DB.activeId) DB.activeId = h.id; }
    modelCache = null; queueSave(); emit('data'); return h.label;
  }
  const canUndo = () => hist.length > 0;
  function setSettings(patch, silent) { Object.assign(DB.settings, patch); queueSave(); if (!silent) emit('settings'); }
  function logEvent(type, msg) { DB.meta.log.unshift({ t: Date.now(), type, msg: cleanStr(msg, 120) }); DB.meta.log = DB.meta.log.slice(0, 40); queueSave(); }
  function markBackup() { DB.meta.lastBackup = Date.now(); DB.meta.sinceBackup = 0; queueSave(); }
  function backupDue() { const m = DB.meta, days = (Date.now() - (m.lastBackup || m.created)) / DAY; return !!active() && Object.keys(active().days).length > 3 && (m.sinceBackup >= 60 || (days >= 10 && m.sinceBackup >= 10)); }

  /* ---- profiles ---- */
  function addProfile(o) { const p = newProfile(o); DB.profiles[p.id] = p; DB.activeId = p.id; modelCache = null; queueSave(); emit('profile'); return p; }
  function switchProfile(id) { if (DB.profiles[id]) { DB.activeId = id; modelCache = null; queueSave(); emit('profile'); } }
  function deleteProfile(id) {
    const p = DB.profiles[id]; if (!p) return;
    hist.push({ kind: 'del', id, label: 'Delete profile', snap: JSON.stringify(p), wasActive: DB.activeId === id, t: Date.now() });
    delete DB.profiles[id]; if (DB.activeId === id) DB.activeId = Object.keys(DB.profiles)[0] || null;
    modelCache = null; queueSave(); emit('profile');
  }

  /* ---- import (merge / add / replace); callers snapshot first ---- */
  function importProfiles(list, mode, targetId) {
    const touched = [];
    list.forEach(inc => {
      const tgt = targetId ? DB.profiles[targetId] : (mode === 'merge' ? DB.profiles[inc.id] : null);
      if (mode === 'replace' && tgt) { tgt.days = deep(inc.days); tgt.meds = deep(inc.meds); tgt.custom = deep(inc.custom); tgt.rev = (tgt.rev || 0) + 1; touched.push(tgt.id); return; }
      if (mode === 'merge' && tgt) { IO.mergeInto(tgt, inc); tgt.rev = (tgt.rev || 0) + 1; touched.push(tgt.id); return; }
      if (Object.keys(DB.profiles).length >= 25) return;
      const np = deep(inc); if (DB.profiles[np.id]) np.id = uid(); /* a free id is kept, so a later backup of the same profile still merges into it */
      if (Object.values(DB.profiles).some(q => q.name.toLowerCase() === np.name.toLowerCase())) np.name = (np.name + ' (imported)').slice(0, 40); np.rev = 0;
      DB.profiles[np.id] = np; touched.push(np.id);
    });
    if (touched.length && (!DB.activeId || !DB.profiles[DB.activeId])) DB.activeId = touched[0];
    DB.meta.changes++; DB.meta.sinceBackup++; modelCache = null; queueSave(); emit('data'); return touched;
  }

  /* ---- snapshots (safety net before destructive actions) ---- */
  const snapList = () => { try { return JSON.parse(ls.get(SNAPK) || '[]'); } catch (e) { return []; } };
  async function snapshot(reason) {
    try {
      const text = await serialize(); if (text.length > 2.5e6) return false;
      const arr = snapList(); arr.unshift({ id: uid(), t: Date.now(), reason: cleanStr(reason, 60), days: Object.values(DB.profiles).reduce((n, p) => n + Object.keys(p.days).length, 0), sealed: status.vault, text });
      while (arr.length > 3) arr.pop();
      if (!ls.set(SNAPK, JSON.stringify(arr))) { arr.length = 1; ls.set(SNAPK, JSON.stringify(arr)); }
      return true;
    } catch (e) { return false; }
  }
  async function restoreSnapshot(id) {
    const s = snapList().find(x => x.id === id); if (!s) throw new Error('Snapshot not found');
    let text = s.text;
    if (s.sealed) { if (!vault) throw new Error('Unlock the vault first'); text = await Crypt.openKey(JSON.parse(text), vault.key).catch(() => { throw new Error('This snapshot was sealed with a different vault passphrase.'); }); }
    await snapshot('Before restoring a snapshot');
    const restored = normalizeDB(JSON.parse(text)); restored.settings.lock = DB.settings.lock;
    DB = restored; hist.length = 0; modelCache = null; queueSave(); emit('replace');
  }
  async function replaceAll(db, why) { await snapshot(why || 'Before replacing data'); DB = db; hist.length = 0; modelCache = null; queueSave(); emit('replace'); }

  /* ---- vault (AES-GCM at rest) ---- */
  async function enableVault(pass) {
    if (!Crypt.can()) throw new Error('Encryption is not available in this browser context.');
    const salt = Crypt.randSalt(), iter = 250000;
    vault = { key: await Crypt.key(pass, fromB64(salt), iter), salt, iter }; status.vault = true;
    ls.del(SNAPK); if (!status.decoy) ls.del(APP.legacyKey); DB.meta.log.unshift({ t: Date.now(), type: 'security', msg: 'Encryption vault enabled' });
    await flush();
  }
  async function disableVault() { vault = null; status.vault = false; DB.meta.log.unshift({ t: Date.now(), type: 'security', msg: 'Encryption vault disabled' }); await flush(); }
  /* Decoy PIN: switch to a separate, believable tracker. The real data stays untouched under its own storage key and is
     never read, written, snapshotted or erased while the decoy is open (a full reload is the only way back to it). */
  function enterDecoy() {
    const L = DB.settings.lock; if (!L.dHash || !L.dSalt) return false;
    const real = DB.settings, dk = APP.key + '_decoy'; let db = null;
    try { const raw = ls.get(dk); db = raw ? normalizeDB(JSON.parse(raw)) : null; } catch (e) { db = null; }
    if (!db || !db.activeId) {
      db = blankDB();
      const d = Safe.decoyDays(localToday(), (Date.now() & 0x7fffffff) | 1), p = newProfile({ name: 'Me', goal: 'track', cycleLen: d.cycleLen, periodLen: d.periodLen, days: d.days });
      db.profiles[p.id] = p; db.activeId = p.id;
    }
    /* it must look like an ordinary app: same language, region and look, and a PIN that is "on" (the decoy PIN itself) */
    const keep = ['cc', 'lang', 'theme', 'accent', 'textScale', 'units', 'weekStart', 'haptics', 'reduceMotion', 'discreet', 'disguise', 'quickExit', 'bmiScale'];
    keep.forEach(k => { db.settings[k] = deep(real[k]); });
    db.settings.introSeen = true; db.settings.safety = { contacts: [], msg: '' };
    db.settings.lock = { on: true, salt: L.dSalt, hash: L.dHash, len: L.len, timeout: L.timeout, blur: L.blur, dSalt: '', dHash: '' };
    KEY = dk; SNAPK = SNAP_KEY + '_decoy'; DB = db; vault = null; vaultPkg = null; status.vault = false; status.decoy = true;
    hist.length = 0; modelCache = null; queueSave(); return true;
  }
  function dropDecoy() { if (status.decoy) return; ls.del(APP.key + '_decoy'); ls.del(SNAP_KEY + '_decoy'); }
  async function eraseAll() {
    erased = true; clearTimeout(saveT); saveT = null;
    if (status.decoy) { [KEY, SNAPK].forEach(k => ls.del(k)); return; }   /* asked from inside the decoy: wipe only the decoy */
    [APP.key, APP.legacyKey, SNAP_KEY].forEach(k => ls.del(k));
    try { const ks = []; for (let i = 0; i < localStorage.length; i++) ks.push(localStorage.key(i)); ks.filter(k => /^(luminacycle_pro|lc_)/.test(k || '')).forEach(k => ls.del(k)); } catch (e) { /* ignore */ }
    Object.keys(mem).forEach(k => delete mem[k]);
  }
  const usage = () => { let n = 0; try { Object.keys(localStorage).filter(k => /^(luminacycle_pro_v3|lc_)/.test(k) && (!status.decoy || /_decoy$/.test(k))).forEach(k => { n += (localStorage.getItem(k) || '').length * 2; }); } catch (e) { n = (mem[APP.key] || '').length * 2; } return n; };

  return {
    init, unlock, enterDecoy, dropDecoy, flush, on: f => listeners.push(f), emit, status, get decoy() { return status.decoy; }, get db() { return DB; }, active, today, model, ctxOf,
    mutate, setDay, undo, canUndo, setSettings, logEvent, markBackup, backupDue, addProfile, switchProfile, deleteProfile, newProfile,
    snapshot, snapList, restoreSnapshot, replaceAll, importProfiles, enableVault, disableVault, eraseAll, usage, defSettings, normalizeDB, blankDB, get settings() { return DB.settings; }, get vaultOn() { return status.vault; }
  };
})();
