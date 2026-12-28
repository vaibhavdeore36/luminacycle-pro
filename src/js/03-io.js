/* =====================================================================
   03 · IO — backup packages, validated import, merge, CSV, ICS, report
   (DOM-free, unit-testable)
   ===================================================================== */
const IO = (() => {
  /* same text before and after a JSON round trip: JSON drops keys whose value is undefined and turns undefined in arrays into null */
  const canon = v => v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? '[' + v.map(x => canon(x === undefined ? null : x)).join(',') + ']' : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  const stripTs = d => { const o = Object.assign({}, d); delete o.ts; return o; };
  const sameDay = (a, b) => canon(stripTs(a)) === canon(stripTs(b));
  const prefsOnly = s => ({ theme: s.theme, accent: s.accent, textScale: s.textScale, units: s.units, weekStart: s.weekStart, haptics: s.haptics, reduceMotion: s.reduceMotion, discreet: s.discreet, brand: s.brand, care: s.care, lab: s.lab, together: s.together, reminders: Object.assign({}, s.reminders, { notif: false }) });
  const prepProfile = p => { const o = deep(p); delete o.rev; return o; };

  /* ---------- backup package ---------- */
  async function buildBackup(db, opts) {
    const ids = opts.scope === 'all' ? Object.keys(db.profiles) : [db.activeId];
    const profiles = {}; let dayCount = 0;
    ids.forEach(id => { profiles[id] = prepProfile(db.profiles[id]); dayCount += Object.keys(db.profiles[id].days).length; });
    const data = { activeId: ids.includes(db.activeId) ? db.activeId : ids[0], profiles };
    if (opts.settings) data.settings = prefsOnly(db.settings);
    return {
      app: APP.name, kind: 'backup', schema: APP.schema, version: APP.version, exportedAt: new Date().toISOString(), scope: opts.scope,
      counts: { profiles: ids.length, days: dayCount }, checksum: await Crypt.sha256(canon(data)), data
    };
  }

  /* ---------- CSV ---------- */
  const csvEsc = (v, text) => { if (v == null) return ''; let s = String(v); if (text && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",;\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function parseCSV(text) {
    const first = text.split('\n', 1)[0] || '', delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cur = '', q = false, i = 0; const n = text.length;
    while (i < n) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i += 2; continue; } q = false; i++; continue; } cur += c; i++; continue; }
      if (c === '"' && cur === '') { q = true; i++; continue; }
      if (c === delim) { row.push(cur); cur = ''; i++; continue; }
      if (c === '\r') { i++; continue; }
      if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; i++; if (rows.length > 60000) throw new Error('Too many rows in CSV'); continue; }
      cur += c; i++;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim() !== ''));
  }
  const CSV_COLS = ['date', 'flow', 'products', 'clots'].concat(SYMPTOMS.map(s => s.id), ['custom_symptoms', 'moods', 'energy', 'desire', 'sensitivity', 'sleep_hours', 'sleep_quality', 'bbt_c', 'mucus', 'lh_test', 'pregnancy_test', 'intimacy', 'meds', 'water_ml', 'exercise_type', 'exercise_min', 'weight_kg', 'notes'], Object.keys(XKEYS).map(k => 'x_' + k), ['lochia_colour', 'life_events', 'alcohol_drinks', 'caffeine_drinks', 'tobacco', 'exercise_intensity', 'period_start_time']);
  function csvDays(p, opt) {
    const noIn = !!opt && opt.intimacy === false, IN_SYM = ['libido', 'painsex', 'postcoital'], IN_X = ['ec'];
    const customL = Object.fromEntries((p.custom || []).map(c => [c.id, c.l])), medN = Object.fromEntries((p.meds || []).map(m => [m.id, m.name]));
    const out = [CSV_COLS.join(',')];
    Object.keys(p.days).sort().forEach(k => {
      const d0 = p.days[k], s0 = d0.sym || {}, d = noIn ? Object.assign({}, d0, { sex: undefined, desire: undefined, x: d0.x ? Object.fromEntries(Object.keys(d0.x).filter(z => !IN_X.includes(z)).map(z => [z, d0.x[z]])) : d0.x }) : d0, s = noIn ? Object.fromEntries(Object.keys(s0).filter(z => !IN_SYM.includes(z)).map(z => [z, s0[z]])) : s0;
      const row = [k, d.flow, d.pads, d.clots].concat(SYMPTOMS.map(x => s[x.id]));
      row.push(Object.keys(s).filter(x => customL[x]).map(x => customL[x] + ':' + s[x]).join(';'));
      row.push((d.moods || []).join(';'), d.energy, d.desire, d.sens, d.sleepH, d.sleepQ, d.bbt, d.mucus, d.lh, d.preg, d.sex, Object.keys(d.meds || {}).map(x => medN[x] ? medN[x] + (d.meds[x] > 1 ? '*' + d.meds[x] : '') : '').filter(Boolean).join(';'), d.waterMl, d.exType, d.exMin, d.weight, d.note);
      row.push.apply(row, Object.keys(XKEYS).map(k => d.x ? d.x[k] : undefined));
      row.push(d.lc, (d.ev || []).map(e => [e.ty, e.t, e.x, e.sv || ''].map(z => String(z).replace(/[|~]/g, ' ')).join('|')).join('~'), (d.drk || []).map(e => [e.k, e.ml, e.abv].join(':')).join(';'), (d.caf || []).map(e => [e.k, e.ml].join(':')).join(';'), (d.tbc || []).map(e => [e.k, e.n].join(':')).join(';'), d.exInt, d.ft);
      out.push(row.map((v, i) => csvEsc(v, typeof v === 'string' && i > 0 && CSV_COLS[i] !== 'bbt_c')).join(','));
    });
    return out.join('\r\n') + '\r\n';
  }
  function csvPeriods(model) {
    const out = ['period_start,period_end,period_days,cycle_length_days,ovulation_estimate,ovulation_source,peak_flow,avg_products_per_day,clots,period_start_time,cycle_length_exact_hours'];
    model.cycles.forEach(c => {
      const o = model.blocks.find(b => b.i === c.i && !b.predicted);
      out.push([isoOf(c.s), isoOf(c.p.e), c.pLen, c.len == null ? '' : c.len, o ? isoOf(o.ov) : '', c.ovSrc || 'estimated', FLOW[c.p.peak], c.p.pads ? r1(c.p.pads) : '', ['none', 'small', 'frequent'][c.p.clots || 0], c.ft || '', c.exact != null ? Math.round(c.exact * 24) : ''].join(','));
    });
    return out.join('\r\n') + '\r\n';
  }

  /* ---------- import detection ---------- */
  function detect(text) {
    text = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!text) throw new Error('Nothing to import — the file or text is empty.');
    if (text.length > 30e6) throw new Error('That file is too large to import.');
    let json = null;
    if (text[0] === '{' || text[0] === '[') { try { json = JSON.parse(text); } catch (e) { throw new Error('This looks like JSON but could not be read (' + e.message.slice(0, 60) + ').'); } }
    if (json) {
      if (json.lc === 'enc1') return { type: 'encrypted', pkg: json };
      if (json.data && json.data.profiles && typeof json.data.profiles === 'object') return { type: 'backup', json };
      if (json.profiles && typeof json.profiles === 'object' && json.activeId) return { type: 'backup', json: { data: json, schema: json.schema } };
      if (Array.isArray(json.cycles)) return { type: 'legacy', json };
      throw new Error('This JSON file is not a LuminaCycle backup.');
    }
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error('This file does not look like a LuminaCycle backup or a CSV with a header row.');
    const head = rows[0].map(h => h.trim().toLowerCase().replace(/[\s-]+/g, '_'));
    if (head.includes('date')) return { type: 'csv-days', head, rows: rows.slice(1) };
    if (head.includes('start') || head.includes('period_start')) return { type: 'csv-periods', head, rows: rows.slice(1) };
    throw new Error('CSV needs a "date" column (daily log) or a "start" column (periods).');
  }

  const FLOWTXT = { none: 0, no: 0, spotting: 1, spot: 1, light: 2, medium: 3, moderate: 3, heavy: 4, 'very heavy': 5, very_heavy: 5 };
  function normDate(s) {
    s = String(s || '').trim().replace(/\//g, '-');
    if (/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) { const m = s.slice(0, 10).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); return m[1] + '-' + pad2(+m[2]) + '-' + pad2(+m[3]); }
    return '';
  }
  function fromCsvDays(det) {
    const h = det.head, ix = n => h.indexOf(n), pick = (...n) => { for (const x of n) { const i = ix(x); if (i >= 0) return i; } return -1; };
    const prof = { id: uid(), name: 'Imported (CSV)', days: {}, meds: [], custom: [] };
    const medByName = {}, custByLabel = {}; let bad = 0;
    const iMeds = ix('meds'), iCust = ix('custom_symptoms');
    const col = { ft: pick('period_start_time', 'flow_start_time'), flow: pick('flow'), pads: pick('products', 'pads', 'pads_per_day'), clots: pick('clots'), moods: pick('moods', 'mood_tags'), energy: pick('energy'), desire: pick('desire', 'libido'), sens: pick('sensitivity', 'sens'), sleepH: pick('sleep_hours', 'sleep_h'), sleepQ: pick('sleep_quality'), bbt: pick('bbt_c', 'bbt', 'temperature'), mucus: pick('mucus', 'cervical_mucus'), lh: pick('lh_test', 'lh'), preg: pick('pregnancy_test', 'preg'), sex: pick('intimacy', 'sex'), water: pick('water_glasses', 'water'), waterMl: pick('water_ml'), exInt: pick('exercise_intensity'), exType: pick('exercise_type'), exMin: pick('exercise_min', 'exercise_minutes'), weight: pick('weight_kg', 'weight'), note: pick('notes', 'note') };
    det.rows.forEach(r => {
      const g = i => i >= 0 && i < r.length ? r[i].trim() : '';
      const date = normDate(g(ix('date'))); if (!validISO(date)) { bad++; return; }
      const o = {}; const f = g(col.flow).toLowerCase();
      o.flow = f in FLOWTXT ? FLOWTXT[f] : Number(f); o.pads = g(col.pads); o.clots = g(col.clots); o.ft = g(col.ft);
      const sym = {}; SYMPTOMS.forEach(s => { const i = ix(s.id); if (i >= 0 && g(i) !== '') sym[s.id] = Number(g(i)); });
      if (iCust >= 0 && g(iCust)) g(iCust).split(';').forEach(t => { const [lab, v] = t.split(':'); const l = cleanStr(lab, 30).trim(); if (!l) return; const key = l.toLowerCase(); if (!custByLabel[key] && prof.custom.length < 40) { custByLabel[key] = { id: 'c_' + uid().slice(0, 6), l, e: '🔹' }; prof.custom.push(custByLabel[key]); } if (custByLabel[key]) sym[custByLabel[key].id] = Number(v) || 1; });
      o.sym = sym; o.moods = g(col.moods) ? g(col.moods).split(/[;|]/).map(x => x.trim().toLowerCase()) : [];
      ['energy', 'desire', 'sens', 'sleepH', 'sleepQ', 'water', 'waterMl', 'exMin', 'exInt', 'weight'].forEach(k => { o[k] = g(col[k]); });
      let bbt = Number(g(col.bbt)); if (bbt > 45) bbt = fToC(bbt); o.bbt = g(col.bbt) === '' ? undefined : bbt;
      o.mucus = g(col.mucus).toLowerCase().replace(/[^a-z]/g, ''); if (o.mucus === 'eggwhite' || o.mucus === 'eggwhitemucus') o.mucus = 'eggwhite';
      const lh = g(col.lh).toLowerCase(); o.lh = /^(pos|positive|\+|peak)/.test(lh) ? 'pos' : /^faint/.test(lh) ? 'faint' : /^(neg|negative|-)/.test(lh) ? 'neg' : '';
      const pg = g(col.preg).toLowerCase(); o.preg = /^(pos|positive|\+)/.test(pg) ? 'pos' : /^faint/.test(pg) ? 'faint' : /^(neg|negative|-)/.test(pg) ? 'neg' : '';
      const sx = g(col.sex).toLowerCase(); o.sex = /^unprot/.test(sx) ? 'unprotected' : /^prot|condom/.test(sx) ? 'protected' : '';
      o.exType = g(col.exType).toLowerCase(); o.note = g(col.note);
      const xo = {}; Object.keys(XKEYS).forEach(k => { let i = ix('x_' + k); if (i < 0) i = ix('x_' + k.toLowerCase()); if (i >= 0 && g(i) !== '') xo[k] = g(i); }); if (Object.keys(xo).length) o.x = xo;
      const iLc = ix('lochia_colour'); if (iLc >= 0) o.lc = g(iLc).toLowerCase();
      const lstCol = (name, f) => { const i = ix(name); return i >= 0 && g(i) ? g(i).split(';').slice(0, 12).map(z => f(z.split(':'))) : undefined; };
      o.drk = lstCol('alcohol_drinks', q => ({ k: q[0], ml: q[1], abv: q[2] })); o.caf = lstCol('caffeine_drinks', q => ({ k: q[0], ml: q[1] })); o.tbc = lstCol('tobacco', q => ({ k: q[0], n: q[1] }));
      const iEv = ix('life_events'); if (iEv >= 0 && g(iEv)) o.ev = g(iEv).split('~').slice(0, 12).map(z => { const q = z.split('|'); return { ty: q[0], t: q[1] || '', x: q[2] || '', sv: q[3] }; });
      if (iMeds >= 0 && g(iMeds)) { o.meds = {}; g(iMeds).split(';').forEach(n0 => { const mm = /^(.*?)(?:\*(\d{1,2}))?$/.exec(n0.trim()), cnt = mm && mm[2] ? +mm[2] : 1, n = mm ? mm[1] : n0; const nm = cleanStr(n, 40).trim(); if (!nm) return; const key = nm.toLowerCase(); if (!medByName[key] && prof.meds.length < 40) { medByName[key] = { id: 'm_' + uid().slice(0, 6), name: nm, kind: 'supp', dose: '', active: true }; prof.meds.push(medByName[key]); } if (medByName[key]) o.meds[medByName[key].id] = cnt; }); }
      prof.days[date] = o;
    });
    return { profiles: [prof], warnings: bad ? [bad + ' row(s) skipped because the date was not valid (use YYYY-MM-DD).'] : [] };
  }
  function fromCsvPeriods(det) {
    const h = det.head, iS = h.includes('period_start') ? h.indexOf('period_start') : h.indexOf('start'), iE = h.includes('period_end') ? h.indexOf('period_end') : h.indexOf('end');
    const prof = { id: uid(), name: 'Imported periods', days: {} }; let bad = 0;
    det.rows.forEach(r => {
      const s = normDate(r[iS]), e = iE >= 0 ? normDate(r[iE]) : '';
      if (!validISO(s)) { bad++; return; }
      const sd = dnOf(s); let ed = validISO(e) && dnOf(e) >= sd ? Math.min(dnOf(e), sd + 13) : sd + 4;
      for (let d = sd; d <= ed; d++) { const k = isoOf(d); prof.days[k] = Object.assign(prof.days[k] || {}, { flow: d - sd < 2 ? 3 : 2 }); }
    });
    return { profiles: [prof], warnings: bad ? [bad + ' row(s) skipped because the start date was not valid.'] : [] };
  }

  /* ---------- turn a detection result into clean profiles ---------- */
  async function normalise(det) {
    const warnings = []; let profiles = [], settings = null, checksumOk = null, activeId = null;
    if (det.type === 'backup') {
      const j = det.json, data = j.data;
      if (isNum(j.schema) && j.schema > APP.schema) warnings.push('This backup was made by a newer version of the app. Unknown fields were ignored.');
      Object.keys(data.profiles).slice(0, 25).forEach(id => { const p = cleanProfile(Object.assign({}, data.profiles[id], { id: okId(id) ? id : undefined })); if (p) profiles.push(p); });
      if (data.settings) settings = cleanSettings(data.settings, {});
      activeId = okId(data.activeId) ? data.activeId : null;
      if (j.checksum) { try { checksumOk = (await Crypt.sha256(canon(data))) === j.checksum; } catch (e) { checksumOk = null; } if (checksumOk === false) warnings.push('The checksum does not match — the file may have been edited or damaged. Review the preview before importing.'); }
    } else if (det.type === 'legacy') {
      const L = Engine.fromLegacy(det.json), periodsLen = (det.json.cycles || []).map(c => validISO(c.start) && validISO(c.end) ? dnOf(c.end) - dnOf(c.start) + 1 : 0).filter(Boolean);
      const p = cleanProfile({ id: uid(), name: 'My cycle (migrated)', days: L.days, periodLen: periodsLen.length ? Math.round(mean(periodsLen)) : 5 });
      profiles.push(p); warnings.push('Migrated from the earlier LuminaCycle draft (v2): periods, symptoms and daily check-ins were converted.');
    } else if (det.type === 'csv-days' || det.type === 'csv-periods') {
      const r = det.type === 'csv-days' ? fromCsvDays(det) : fromCsvPeriods(det);
      r.profiles.forEach(p => { const c = cleanProfile(p); if (c) profiles.push(c); }); warnings.push(...r.warnings);
    }
    profiles = profiles.filter(p => Object.keys(p.days).length || p.meds.length);
    if (!profiles.length) throw new Error('No usable data was found in this file.');
    return { profiles, settings, warnings, checksumOk, activeId };
  }

  /* ---------- merge ---------- */
  function diff(cur, inc) {
    const r = { add: 0, upd: 0, same: 0, keep: 0, from: null, to: null };
    Object.keys(inc.days).forEach(k => {
      const a = cur && cur.days[k], b = inc.days[k];
      if (!r.from || k < r.from) r.from = k; if (!r.to || k > r.to) r.to = k;
      if (!a) r.add++; else if (sameDay(a, b)) r.same++; else if ((b.ts || 0) > (a.ts || 0)) r.upd++; else r.keep++;
    });
    return r;
  }
  function mergeInto(cur, inc) {
    Object.keys(inc.days).forEach(k => { const a = cur.days[k], b = inc.days[k]; if (!a || (!sameDay(a, b) && (b.ts || 0) > (a.ts || 0))) cur.days[k] = deep(b); });
    const mids = new Set(cur.meds.map(m => m.id)), cids = new Set(cur.custom.map(c => c.id));
    inc.meds.forEach(m => { if (!mids.has(m.id) && cur.meds.length < 80) cur.meds.push(deep(m)); });
    [['vit', 4000], ['plans', 12], ['labs', 300], ['appts', 300], ['meas', 1500]].forEach(([k, cap]) => { const have = new Set((cur[k] || []).map(x => x.id)); cur[k] = cur[k] || []; (inc[k] || []).forEach(x => { if (!have.has(x.id) && cur[k].length < cap) cur[k].push(deep(x)); }); });
    if (!cur.age && inc.age) cur.age = deep(inc.age); if (!cur.dob && inc.dob) cur.dob = inc.dob; if (!cur.ht && inc.ht) cur.ht = inc.ht; if (!cur.bg && inc.bg) cur.bg = inc.bg;
    inc.custom.forEach(c => { if (!cids.has(c.id) && cur.custom.length < 40) cur.custom.push(deep(c)); });
    return cur;
  }

  /* ---------- readings only: spreadsheet and printable report (no cycle, symptom, menopause or medicine data) ---------- */
  const rdSort = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || '99:99').localeCompare(b.t || '99:99');
  const ctxL = v => { const t = v.k === 'glu' ? GLUC_CTX : v.k === 'bp' ? BP_CTX : []; return (t.find(c => c[0] === v.c) || [])[1] || ''; };
  const rdCell = v => v.k === 'bp' ? `${v.a}/${v.b}${v.p != null ? ' · ' + v.p : ''}` : `${v.a}${ctxL(v) ? ' (' + ctxL(v).toLowerCase() + ')' : ''}`;
  function csvReadings(P, kinds, d0, d1, o) {
    const opt = o || {}, H = ['Date', 'Time', 'Time of day', 'Reading', 'Systolic (mmHg)', 'Diastolic (mmHg)', 'Pulse (bpm)', 'Value', 'Unit', 'When taken', 'Note'];
    const out = [H.map(h => csvEsc(h)).join(',')];
    (P.vit || []).filter(v => kinds.includes(v.k) && v.d >= d0 && v.d <= d1).sort(rdSort).forEach(v => {
      const kk = VITS.find(x => x[0] === v.k), bp = v.k === 'bp';
      out.push([v.d, v.t || '', SLOT_L[slotOf(v.t)] || '', kk[1], bp ? v.a : '', bp ? v.b : '', bp ? (v.p != null ? v.p : '') : '', bp ? '' : v.a, bp ? 'mmHg' : kk[3], ctxL(v), opt.notes === false ? '' : v.n || ''].map((x, i) => csvEsc(x, i === 10)).join(','));
    });
    return out.join('\r\n') + '\r\n';
  }
  /* lab results only: one row per result, compared only with the range printed on the person's own report (no cycle, symptom or medicine data) */
  function csvLabs(P) {
    const H = ['Date', 'Lab', 'Test', 'Value', 'Unit', 'Range printed on report (low)', 'Range printed on report (high)', 'Compared with printed range', 'Doctor', 'Report note'];
    const out = [H.map(h => csvEsc(h)).join(',')], FL = { below: 'Below', within: 'Within', above: 'Above' };
    const reps = (P.labs || []).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    reps.forEach(rep => (rep.r || []).forEach(x => {
      const nm = x.nm || (Scan.LABK[x.a] && Scan.LABK[x.a].n) || x.a, fl = x.c ? '' : FL[Scan.flag(x.v, x.lo, x.hi)] || '';
      out.push([rep.d, rep.lab || '', nm, (x.c || '') + x.v, x.u || '', x.lo != null ? x.lo : '', x.hi != null ? x.hi : '', fl, rep.dr || '', rep.n || ''].map((c, i) => csvEsc(c, i === 1 || i === 2 || i === 8 || i === 9)).join(','));
    }));
    return out.join('\r\n') + '\r\n';
  }
  function readingsReportHTML(c) {
    const P = c.profile, T = c.today, d0 = c.d0, d1 = c.d1, brand = (c.brand || APP.name), when = isoOf(T);
    const kinds = c.kinds.filter(k => Rd.range(P, k, d0, d1).length);
    const colors = { c1: '#d9304f', c2: '#2563eb', c3: '#059669', ink: '#444' };
    const fmtD = iso => { const q = iso.split('-'); return +q[2] + ' ' + MON3[+q[1] - 1] + ' ' + q[0]; };
    const who = [c.name ? esc(c.name) : '', c.age ? esc(c.age) + ' years' : ''].filter(Boolean).join(' · ');
    const statRow = (label, st, k) => k === 'bp'
      ? `<tr><td>${esc(label)}</td><td>${st.n}</td><td>${st.a.avg} / ${st.b ? st.b.avg : '—'}</td><td>${st.a.min}–${st.a.max} / ${st.b ? st.b.min + '–' + st.b.max : '—'}</td><td>${st.p ? st.p.avg : '—'}</td></tr>`
      : `<tr><td>${esc(label)}</td><td>${st.n}</td><td>${st.a.avg}</td><td>${st.a.min}–${st.a.max}</td></tr>`;
    let body = '';
    kinds.forEach(k => {
      const kk = VITS.find(x => x[0] === k), rows = Rd.range(P, k, d0, d1), pl = Rd.planFor(P, k, T), st = Rd.stats(rows), slot = Rd.bySlot(rows), bp = k === 'bp';
      body += `<h2>${kk[2]} ${esc(bp ? 'Blood pressure and pulse' : kk[1])} <small>${kk[3]}</small></h2>`;
      if (pl) {
        const tg = pl.t ? Object.keys(pl.t).map(c2 => { const t = pl.t[c2], nm = bp ? { a: 'systolic', b: 'diastolic', p: 'pulse' }[c2] : 'value'; return `${nm} ${t[0] != null ? 'from ' + t[0] + ' ' : ''}${t[1] != null ? 'up to ' + t[1] : ''}`.trim(); }).join(', ') : '';
        const ad = Rd.adherence(P, pl, T);
        body += `<p class="plan">Plan${pl.by ? ' from ' + esc(pl.by) : ''}: ${pl.per} time${pl.per > 1 ? 's' : ''} a day at ${Rd.times(pl).map(hm12).join(', ')}, from ${fmtD(pl.start)}${pl.end ? ' to ' + fmtD(pl.end) : ''}. ${tg ? 'Limits set by the doctor: ' + esc(tg) + '.' : ''} Readings recorded: ${ad.got} of ${ad.exp} planned (${ad.pct}%), complete on ${ad.full} of ${ad.days} days.${pl.note ? ' ' + esc(pl.note) : ''}</p>`;
      }
      body += `${bp ? '<p class="leg">Blood pressure is shown as top number / bottom number in mmHg. Pulse is in beats per minute (bpm).</p>' : ''}<div class="tw"><table><tr><th></th><th>Readings</th><th>Average</th><th>Lowest–highest</th>${bp ? '<th>Pulse (avg)</th>' : ''}</tr>${statRow('All readings', st, k)}${SLOT_ID.filter(x => slot[x]).map(x => statRow(SLOT_L[x], slot[x], k)).join('')}${slot.none ? statRow('Time not noted', slot.none, k) : ''}</table></div>`;
      if (pl && pl.t) { const out = rows.filter(v => Rd.outOf(pl, v).length).length; body += `<p>${out} of ${rows.length} readings were outside the doctor's limits.</p>`; }
      const ch = Rd.chartFor(rows, k, pl, { w: 520, h: 200, daily: rows.length > 90, x0: dnOf(d0 < rows[0].d ? rows[0].d : d0), x1: Math.max(dnOf(rows[rows.length - 1].d), dnOf(rows[0].d) + 1), ink: colors.ink, c1: colors.c1, c2: colors.c2, c3: colors.c3 });
      body += `<div class="chart">${ch.join('')}</div>${bp ? `<p class="leg"><b style="color:${colors.c1}">●</b> top number (systolic) &nbsp; <b style="color:${colors.c2}">●</b> bottom number (diastolic)${rows.some(v => v.p != null) ? ` &nbsp; <b style="color:${colors.c3}">●</b> pulse` : ''}${pl && pl.t ? ' &nbsp; <b style="color:#ef4444">●</b> outside the doctor\'s limits' : ''}${rows.length > 90 ? ' &nbsp; (charts show the daily average)' : ''}</p>` : ''}`;
      const days = {}; rows.forEach(v => { (days[v.d] = days[v.d] || []).push(v); });
      const cols = SLOT_ID.filter(x => slot[x]).concat(slot.none ? ['none'] : []);
      body += `<h3>Day by day</h3><div class="tw"><table class="dd"><tr><th>Date</th>${cols.map(x => `<th>${x === 'none' ? 'Time not noted' : SLOT_L[x]}</th>`).join('')}</tr>${Object.keys(days).sort().map(d => `<tr><td>${fmtD(d)}</td>${cols.map(x => `<td>${days[d].filter(v => (slotOf(v.t) || 'none') === x).map(v => `<span${pl && Rd.outOf(pl, v).length ? ' class="hi"' : ''}>${v.t ? esc(v.t) + ' ' : ''}${esc(rdCell(v))}</span>`).join('<br>')}</td>`).join('')}</tr>`).join('')}</table></div>`;
      if (c.notes !== false) { const nt = rows.filter(v => v.n); if (nt.length) body += `<h3>Notes</h3><ul>${nt.slice(0, 60).map(v => `<li>${fmtD(v.d)}${v.t ? ' ' + esc(v.t) : ''}: ${esc(v.n)}</li>`).join('')}</ul>`; }
    });
    if (!kinds.length) body = '<p>No readings in this period.</p>';
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Home readings ${esc(fmtD(d0))} to ${esc(fmtD(d1))}</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:11pt/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1c1b24;margin:0;padding:${c.embed ? '14px' : '0'}}
h1{font-size:19pt;margin:0 0 2px}h2{font-size:14pt;margin:20px 0 4px;border-bottom:2px solid #e8dbe4;padding-bottom:3px}h2 small{color:#666;font-weight:400;font-size:10pt}h3{font-size:11.5pt;margin:14px 0 4px}
.sub{color:#555;font-size:10pt;margin:0 0 8px}.plan{background:#f5f1fc;border-left:4px solid #7c4dde;padding:6px 9px;border-radius:0 6px 6px 0;margin:6px 0}
table{border-collapse:collapse;width:100%;font-size:9.6pt;margin:6px 0}th{background:#f4e6ef;text-align:left;padding:4px 6px;border:1px solid #e0cbd9}td{padding:3px 6px;border:1px solid #e6dce3;vertical-align:top}tr{page-break-inside:avoid}
.tw{overflow-x:auto}@media (max-width:600px){body{font-size:10pt}table{font-size:8.6pt}th,td{padding:3px 4px}}
.hi{color:#c0182f;font-weight:700}.chart{margin:8px 0}.leg{font-size:9pt;color:#555;margin:0}.foot{margin-top:18px;font-size:9pt;color:#666;border-top:1px solid #ddd;padding-top:6px}
</style></head><body><h1>Home readings</h1><p class="sub">${fmtD(d0)} to ${fmtD(d1)}${who ? ' · ' + who : ''}</p>${body}
<p class="foot">Self-recorded at home with the person's own device and logged in ${esc(brand)} on ${fmtD(when)}. This summary only lists readings: it does not diagnose or advise treatment. It contains personal health information.</p></body></html>`;
  }

  /* ---------- calendar (.ics) ---------- */
  const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const ymd = d => isoOf(d).replace(/-/g, '');
  function fold(line) {
    const out = []; let cur = '', bytes = 0;
    for (const ch of line) { const b = unescape(encodeURIComponent(ch)).length; if (bytes + b > 72) { out.push(cur); cur = ' ' + ch; bytes = 1 + b; } else { cur += ch; bytes += b; } }
    out.push(cur); return out.join('\r\n');
  }
  function ics(events, name) {
    const L = [], add = s => L.push(fold(s)), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LuminaCycle Pro//Cycle reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(name)].forEach(add);
    events.forEach(e => {
      add('BEGIN:VEVENT'); add('UID:' + e.uid + '@luminacycle.local'); add('DTSTAMP:' + stamp);
      if (e.time) {
        add('DTSTART:' + ymd(e.s) + 'T' + e.time.replace(':', '') + '00'); add('DURATION:PT10M'); if (e.rrule) add('RRULE:' + e.rrule);
      } else { add('DTSTART;VALUE=DATE:' + ymd(e.s)); add('DTEND;VALUE=DATE:' + ymd(e.e)); add('TRANSP:TRANSPARENT'); }
      add('SUMMARY:' + icsEsc(e.title)); if (e.desc) add('DESCRIPTION:' + icsEsc(e.desc));
      if (e.time || e.lead != null) {
        add('BEGIN:VALARM'); add('ACTION:DISPLAY'); add('DESCRIPTION:' + icsEsc(e.title));
        add('TRIGGER:' + (e.time ? 'PT0S' : e.lead === 0 ? 'PT9H' : '-P' + (e.lead - 1) + 'DT15H')); add('END:VALARM');
      }
      add('END:VEVENT');
    });
    add('END:VCALENDAR'); return L.join('\r\n') + '\r\n';
  }
  function icsEvents(model, st, goal, today) {
    const R = st.reminders || {}, disc = !!(st.discreet || st.disguise === 'calc'), ev = [];
    const T = (a, b) => disc ? '🗓️ Reminder' : a + b;
    model.blocks.filter(b => b.predicted && b.k <= 6).forEach(b => {
      if (b.s >= today) ev.push({ uid: 'p' + b.s, s: b.s, e: b.s + b.pLen, title: T('🩸 Period expected', ' (estimate)'), desc: disc ? '' : 'Predicted by LuminaCycle Pro from your logged cycles. Estimates only.', lead: R.period && R.period.on ? R.period.lead : null });
      if (b.ov >= today && (goal !== 'wellness')) {
        ev.push({ uid: 'f' + b.ov, s: b.ov - 5, e: b.ov + 2, title: T('🌿 Fertile window', ' (estimate)'), desc: disc ? '' : 'Estimated fertile window. Not a contraceptive method.', lead: R.fertile && R.fertile.on ? R.fertile.lead : null });
        ev.push({ uid: 'o' + b.ov, s: b.ov, e: b.ov + 1, title: T('✨ Ovulation', ' (estimate)'), desc: '' });
      }
    });
    const first = Math.max(today, 0);
    if (R.log && R.log.on) ev.push({ uid: 'log', s: first, time: R.log.time, rrule: 'FREQ=DAILY', title: disc ? '📝 Daily note' : '📝 Log today in LuminaCycle', desc: '' });
    if (R.pill && R.pill.on) ev.push({ uid: 'pill', s: first, time: R.pill.time, rrule: 'FREQ=DAILY', title: disc ? '💊 Reminder' : '💊 Take your pill / supplements', desc: '' });
    return ev;
  }

  /* ---------- alarms: medicines, water and reading plans as repeating calendar alarms ---------- */
  const waterTimes = w => { const out = [], f = hmMin(w.from), e = hmMin(w.to), st = Math.max(1, w.every) * 60; for (let x = f; x <= e && out.length < 12; x += st) out.push(pad2(Math.floor(x / 60)) + ':' + pad2(x % 60)); return out; };
  const MED_RR = { od: 'FREQ=DAILY', bd: 'FREQ=DAILY', tds: 'FREQ=DAILY', qid: 'FREQ=DAILY', hs: 'FREQ=DAILY', cont: 'FREQ=DAILY', alt: 'FREQ=DAILY;INTERVAL=2', w1: 'FREQ=WEEKLY', m1: 'FREQ=MONTHLY', q3m: 'FREQ=DAILY;INTERVAL=84' };
  function medAlarms(m, today, names) {
    const f = FQ[m.fr] || FQ.od, out = []; if (m.active === false || !f.n) return out;
    const ts = Meds.times(m).slice(0, 6); if (!ts.length) return out;
    const title = names ? '💊 ' + m.name : '💊 Medicine time';
    const desc = names ? [m.dose, m.food && m.food !== 'any' ? (FOOD.find(x => x[0] === m.food) || [])[1] : ''].filter(Boolean).join(' · ') : '';
    let s0 = null; for (let d = today; d < today + 400 && s0 == null; d++) if (Meds.onDay(m, d)) s0 = d;
    if (s0 == null) return out;
    if (f.pack) {   /* one run of repeating alarms per pack: no alarms on break days */
      let d = s0, k = 0; const lim = s0 + 28 * 7;
      while (k < 6 && d < lim) {
        if (!Meds.onDay(m, d)) { d++; continue; }
        let n = 0; while (Meds.onDay(m, d + n)) n++;
        ts.forEach((t, i) => out.push({ uid: 'med-' + m.id + '-' + k + '-' + i, s: d, time: t, rrule: 'FREQ=DAILY;COUNT=' + n, title, desc })); d += n; k++;
      }
      return out;
    }
    const rr = MED_RR[m.fr]; if (!rr) return out;
    const until = m.end && validISO(m.end) ? ';UNTIL=' + ymd(dnOf(m.end)) + 'T235959' : '';
    ts.forEach((t, i) => out.push({ uid: 'med-' + m.id + '-' + i, s: s0, time: t, rrule: rr + until, title, desc }));
    return out;
  }
  const WATER_DAYS = 90;
  function alarmEvents(P, st, today, o) {
    const ev = [], names = !!o.names, W = (st.reminders && st.reminders.water) || { from: '08:00', to: '21:00', every: 2 };
    if (o.med) (P.meds || []).forEach(m => medAlarms(m, today, names).forEach(e => ev.push(e)));
    if (o.water) waterTimes(W).forEach((t, i) => ev.push({ uid: 'water-' + i, s: today, time: t, rrule: 'FREQ=DAILY;COUNT=' + WATER_DAYS, title: '💧 Drink some water', desc: '' }));
    if (o.read) (P.plans || []).forEach(pl => {
      const k = VITS.find(v => v[0] === pl.k) || ['', 'reading'];
      Rd.icsEvents(pl, today, { title: names ? '🩺 Check ' + k[1].toLowerCase() : '🩺 Health check' }).forEach(e => ev.push(Object.assign(e, { desc: names ? 'Take your reading and log it.' : '' })));
    });
    if (o.cyc && o.model && !o.model.empty) icsEvents(o.model, st, P.goal, today).forEach(e => ev.push(e));
    return ev;
  }

  /* ---------- text helpers for sharing ---------- */
  function shareText(model, profile, opt) {
    const t = model.today, a = model.at(t), pr = model.pred, L = [];
    L.push('💗 Heads-up from ' + profile.name);
    if (a && opt.phase !== false) L.push(PHASES[a.ph].e + ' ' + PHASES[a.ph].n + ' phase · cycle day ' + a.cd);
    if (opt.period !== false && pr.nextStart != null) L.push('🗓️ Next period around ' + fShort(pr.nextStart) + ' (±' + pr.margin + 'd)');
    if (a && opt.energy !== false) { const c = model.curves(t); if (c) L.push('⚡ Energy ' + (c.energy >= 70 ? 'high' : c.energy >= 45 ? 'steady' : 'low') + ' · 💭 sensitivity ' + (c.sens >= 60 ? 'high' : c.sens >= 40 ? 'moderate' : 'low')); }
    if (opt.tip !== false && a) L.push('✨ ' + ({ menstrual: 'Extra rest, warmth and patience help today.', follicular: 'Good energy — great time for plans.', fertile: 'Feeling social and energised.', ovulation: 'Peak energy and confidence.', luteal: 'Cozy, calm vibes — slow evenings are welcome.', premenstrual: 'Might be extra sensitive — kindness and snacks go a long way.' }[a.ph]));
    return L.join('\n');
  }

  /* ---------- clinician report (printable HTML) ---------- */
  function reportHTML(c) {
    const { profile: P, model: M, settings: S, today } = c, st = M.stats, brand = (S.brand && S.brand.name) || APP.name;
    const flags = M.flags(), pf = M.phaseFreq(), cyc = M.cycles.slice(-12);
    const logged = M.ix.filter(r => Engine.isLogged(r.l)).length;
    const symTot = {}; Object.keys(pf.cnt).forEach(k => { symTot[k] = sum(Object.values(pf.cnt[k])); });
    const topSym = Object.keys(symTot).sort((a, b) => symTot[b] - symTot[a]).slice(0, 10);
    const phaseOf = k => { const e = Object.entries(pf.cnt[k]).sort((a, b) => b[1] - a[1])[0]; return e ? PHASES[e[0]].n : '—'; };
    const lensForChart = st.lensAll.slice(-12);
    let chart = '';
    if (lensForChart.length >= 2) {
      const W = 520, H = 120, mx = Math.max(40, ...lensForChart) + 2, bw = W / lensForChart.length, y = v => H - 18 - (v / mx) * (H - 30);
      chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:520px"><rect x="0" y="${y(35)}" width="${W}" height="${y(21) - y(35)}" fill="#e6f6ec"/>` +
        lensForChart.map((v, i) => `<rect x="${i * bw + bw * .2}" y="${y(v)}" width="${bw * .6}" height="${H - 18 - y(v)}" rx="3" fill="${v >= 21 && v <= 35 ? '#6c8cf5' : '#f0a23a'}"/><text x="${i * bw + bw / 2}" y="${y(v) - 3}" font-size="9" text-anchor="middle" fill="#333">${v}</text>`).join('') +
        `<text x="3" y="${y(35) - 2}" font-size="8" fill="#2f8f5b">typical range 21–35 days</text></svg>`;
    }
    const rowsC = cyc.map(x => {
      const b = M.blocks.find(k => k.i === x.i && !k.predicted), note = [];
      if (x.len != null && x.len < 21) note.push('short'); if (x.len != null && x.len > 35) note.push('long'); if (x.pLen > 7) note.push('long period'); if (x.p.peak >= 5 || x.p.clots === 2) note.push('heavy');
      return `<tr><td>${esc(fShort(x.s))} ${esc(fmt(x.s, { year: 'numeric' }))}${x.ft ? ' <small>' + esc(hm12(x.ft)) + '</small>' : ''}</td><td>${x.len == null ? 'in progress' : x.exact != null ? fmtDH(x.exact) : x.len + ' d'}</td><td>${x.pLen} d</td><td>${FLOW[x.p.peak]}</td><td>${b ? esc(fShort(b.ov)) + ' <small>(' + (x.ovSrc ? { bbt: 'BBT-confirmed', lh: 'LH test', mucus: 'mucus' }[x.ovSrc] : 'estimated') + ')</small>' : ''}</td><td>${x.lut != null ? x.lut + ' d' : '—'}</td><td>${note.join(', ')}</td></tr>`;
    }).join('');
    const medList = P.meds.filter(m => m.active).map(m => esc(m.name) + (m.dose ? ' (' + esc(m.dose) + ')' : '')).join(', ') || '—';
    const fmtNum = (v, d) => v == null || isNaN(v) ? '—' : v.toFixed(d == null ? 1 : d);
    return `<!doctype html><html><head><meta charset="utf-8"><title>Cycle summary — ${esc(P.name)}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@page{margin:14mm}*{box-sizing:border-box}body{font:13px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d2433;margin:0;padding:22px;max-width:820px;margin:auto}
h1{font-size:22px;margin:0}h2{font-size:14px;margin:22px 0 8px;padding-bottom:4px;border-bottom:2px solid #e9ecf5;text-transform:uppercase;letter-spacing:.05em;color:#4b5675}
.hd{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:3px solid #6c8cf5;padding-bottom:10px}.muted{color:#6b7488}.small,small{font-size:11px}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.kpi div{border:1px solid #e1e5f0;border-radius:10px;padding:8px 10px}.kpi b{display:block;font-size:18px;white-space:nowrap}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:5px 7px;border-bottom:1px solid #e9ecf5}th{background:#f4f6fb;font-weight:600}
.flag{border-left:4px solid #f0a23a;background:#fff8ec;padding:7px 10px;margin:6px 0;border-radius:4px}.flag.care{border-color:#e0556b;background:#fff1f3}.flag.info{border-color:#6c8cf5;background:#f2f5ff}
.btn{display:inline-block;margin:0 6px 14px 0;padding:8px 14px;border-radius:8px;background:#6c8cf5;color:#fff;font-weight:600;border:0;font-size:13px;cursor:pointer}
@media print{.noprint{display:none}body{padding:0}}</style></head><body>
${c.embed ? '' : '<div class="noprint"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>'}
<div class="hd"><div><h1>Menstrual health summary</h1><div class="muted">${esc(P.name)} · generated ${esc(fFull(today))}</div>${S.brand && S.brand.clinic ? `<div class="small">${esc(S.brand.clinic)}</div>` : ''}</div><div style="text-align:right"><b>${esc(brand)}</b><div class="small muted">${esc((S.brand && S.brand.tagline) || 'Private cycle tracking')}</div></div></div>
<h2>At a glance</h2><div class="kpi">
<div><b>${st.nPeriods}</b><span class="small muted">periods logged · ${st.nCycles} full cycles</span></div>
<div><b>${fmtNum(st.avg, 1)} d</b><span class="small muted">average cycle (range ${st.min == null ? '—' : st.min + '–' + st.max})</span></div>
<div><b>${st.avgPeriod} d</b><span class="small muted">average period length</span></div>
<div><b>${st.regularity == null ? '—' : st.regularity + '/100'}</b><span class="small muted">regularity · ${esc(st.regLabel)}</span></div></div>
<p class="small muted">Data: ${logged} logged days${st.nCycles ? '' : ' — log at least two periods for cycle statistics'}. Luteal phase used: ${M.lut} days${st.lutAuto ? ' (learned from ' + st.lutN + ' cycles)' : ' (default)'}.</p>
<h2>Cycle history (last ${cyc.length})</h2>${chart}
<table><tr><th>Period start</th><th>Cycle</th><th>Period</th><th>Peak flow</th><th>Ovulation</th><th>Luteal</th><th>Notes</th></tr>${rowsC || '<tr><td colspan="7">No periods logged yet.</td></tr>'}</table>
<h2>Symptoms most often logged</h2>
${topSym.length ? `<table><tr><th>Symptom</th><th>Days logged</th><th>% of logged days</th><th>Most common phase</th></tr>${topSym.map(k => `<tr><td>${esc((SYM[k] || (P.custom.find(c => c.id === k)) || { l: k }).l)}</td><td>${symTot[k]}</td><td>${Math.round(100 * symTot[k] / Math.max(1, logged))}%</td><td>${esc(phaseOf(k))}</td></tr>`).join('')}</table>` : '<p class="muted">No symptoms logged yet.</p>'}
<h2>Bleeding profile</h2><p>Typical flow: <b>${st.avgPeriod ? FLOW[clamp(Math.round(mean(M.periods.slice(-6).map(p => p.avgFlow)) || 0), 0, 5)] : '—'}</b> · average products per day: <b>${fmtNum(mean(M.periods.slice(-6).map(p => p.pads).filter(Boolean)), 1)}</b> · clots reported in ${M.periods.filter(p => p.clots).length} of ${M.periods.length} periods · spotting episodes between periods: ${M.spots.length}.</p>
<h2>Pills &amp; supplements</h2><p>${medList}</p>
<h2>Items you may want to discuss</h2>${flags.length ? flags.map(f => `<div class="flag ${f.lv}"><b>${esc(f.t)}</b><br>${esc(f.x)}</div>`).join('') : '<p class="muted">No patterns flagged from the logged data.</p>'}
<p class="small muted" style="margin-top:22px">This summary is generated from self-reported data in ${esc(APP.name)} and is not a medical diagnosis. Predictions are estimates. Please discuss any concerns with a qualified healthcare professional.</p>
</body></html>`;
  }

  return { alarmEvents, waterTimes, canon, buildBackup, detect, normalise, diff, mergeInto, csvDays, csvPeriods, csvReadings, csvLabs, readingsReportHTML, parseCSV, ics, icsEvents, shareText, reportHTML, sameDay, prefsOnly };
})();
