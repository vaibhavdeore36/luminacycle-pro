/* =====================================================================
   10 · LOCK — PIN pad, vault passphrase screen, privacy shield
   ===================================================================== */
const Lock = { pin: '', until: 0, fails: 0, hiddenAt: 0, manual: false, locked: false, mode: 'pin', calc: null };
const lockEl = () => $('#lock');
/* Safe space: with a PIN, the lock screen can be a working calculator (PIN + "=" opens the app) and the app can carry a quick-exit button */
const calcOn = () => !!(Store.db && Store.settings.disguise === 'calc' && Store.settings.lock.on && !Store.vaultOn);
const brandMark = () => Store.settings.disguise === 'calc' ? '🧮' : Store.settings.discreet ? '📝' : 'LC';
function syncQx() {
  const q = $('#qx'); if (!q) return;
  const on = !!(Store.db && Store.settings.quickExit && Store.settings.lock.on && !Store.vaultOn && !Lock.locked);
  q.hidden = !on; if (on && !q.firstChild) q.innerHTML = ic('calc', 22);
}

function drawPin(msg) {
  if (calcOn()) { drawCalc(); return; }
  const L = Store.settings.lock, el = lockEl(); Lock.locked = true; Lock.mode = 'pin'; Lock.pin = ''; syncQx();
  ['#view', '#top', '#nav'].forEach(q => { const n = $(q); if (n) { n.innerHTML = ''; delete n.dataset.tab; } }); /* keep personal data out of the DOM while locked */
  el.hidden = false; el.innerHTML = `<div class="lock-card"><div class="logo">${brandMark()}</div><h2>${esc(brandName())}</h2><p class="muted" id="lk-m">${esc(msg || 'Enter your PIN')}</p><div class="dots" id="lk-d">${'<i></i>'.repeat(L.len)}</div>
    <div class="pad-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="pk" data-k="${k}" aria-label="${k}">${k}</button>`).join('')}<button class="ghost" data-a="pForgot">Forgot?</button><button data-a="pk" data-k="0" aria-label="0">0</button><button class="ghost" data-a="pDel" aria-label="Delete">${ic('chevL', 22)}</button></div></div>`;
}
function paintDots() { const d = $('#lk-d'); if (d) $$('i', d).forEach((i, n) => i.classList.toggle('on', n < Lock.pin.length)); }
/* which PIN was it? 'real', 'decoy' (opens a separate harmless tracker) or '' — the same work is done either way */
async function pinKind(pin) {
  const L = Store.settings.lock; let real = false, decoy = false;
  try { real = (await Crypt.pinHash(pin, L.salt)) === L.hash; } catch (e) { real = false; }
  try { if (L.dHash) decoy = (await Crypt.pinHash(pin, L.dSalt)) === L.dHash; else await Crypt.pinHash(pin, L.salt); } catch (e) { decoy = false; }
  return real ? 'real' : decoy ? 'decoy' : '';
}
function openWith(kind) {
  if (kind === 'decoy' && !Store.enterDecoy()) return false;
  Lock.fails = 0; Lock.locked = false; Lock.calc = null; lockEl().hidden = true; lockEl().innerHTML = ''; Lock.hiddenAt = 0; enterApp(); return true;
}
async function pinTry() {
  const kind = await pinKind(Lock.pin);
  if (kind && openWith(kind)) return;
  Lock.fails++; buzz(60); const d = $('#lk-d'); if (d) { d.classList.add('shake'); setTimeout(() => d.classList.remove('shake'), 400); }
  Lock.pin = ''; paintDots();
  const m = $('#lk-m'); if (Lock.fails >= 5) { const s = Math.min(300, 30 * (Lock.fails - 4)); Lock.until = Date.now() + s * 1000; if (m) m.textContent = `Too many attempts. Try again in ${s} seconds.`; } else if (m) m.textContent = `Incorrect PIN (${5 - Lock.fails} tries before a delay)`;
}
A.pk = el => { if (Date.now() < Lock.until) return; const n = Store.settings.lock.len; if (Lock.pin.length >= n) return; Lock.pin += el.dataset.k; buzz(5); paintDots(); if (Lock.pin.length === n) pinTry(); };
A.pDel = () => { Lock.pin = Lock.pin.slice(0, -1); paintDots(); };
const CALC_KEYS = { '/': '÷', '*': '×', '-': '−', '+': '+', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'C', Delete: 'C', '.': '.', ',': '.', '%': '%' };
document.addEventListener('keydown', e => {
  if (!Lock.locked || e.ctrlKey || e.metaKey || e.altKey) return;
  if (Lock.mode === 'pin') { if (/^\d$/.test(e.key)) A.pk({ dataset: { k: e.key } }); else if (e.key === 'Backspace') A.pDel(); }
  else if (Lock.mode === 'calc') { const k = /^\d$/.test(e.key) ? e.key : CALC_KEYS[e.key]; if (k) { e.preventDefault(); calcKey(k); } }
});

/* ---------- calculator disguise: a real calculator; PIN digits + "=" open the app, nothing else gives it away ---------- */
const CALC_NAMES = { C: 'Clear', '±': 'Plus or minus', '%': 'Percent', '÷': 'Divide', '×': 'Multiply', '−': 'Minus', '+': 'Plus', '=': 'Equals', '⌫': 'Delete', '.': 'Point' };
function drawCalc() {
  const el = lockEl(); Lock.locked = true; Lock.mode = 'calc'; Lock.calc = Calc.init(); Lock.pin = ''; syncQx();
  ['#view', '#top', '#nav'].forEach(q => { const n = $(q); if (n) { n.innerHTML = ''; delete n.dataset.tab; } });
  const cls = k => /^\d$|^\.$/.test(k) ? 'n' : k === '=' ? 'eq' : /[+−×÷]/.test(k) ? 'op' : 'fn';
  el.hidden = false; el.innerHTML = `<div class="calc" role="application" aria-label="Calculator"><div class="calc-disp" id="cd"><div class="calc-trail" id="ct"></div><div class="calc-val" id="cv">0</div></div><div class="calc-keys">${Calc.KEYS.map(r => r.map(k => `<button type="button" data-a="ck" data-k="${k}" class="${cls(k)}" aria-label="${CALC_NAMES[k] || k}">${k === 'C' ? 'AC' : k}</button>`).join('')).join('')}</div></div>`;
  paintCalc();
  const d = $('#cd'); let t = 0; const stop = () => clearTimeout(t);       /* press and hold the number for 2 seconds = "can't get in" */
  d.addEventListener('pointerdown', () => { t = setTimeout(() => A.pForgot(), 2000); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => d.addEventListener(ev, stop));
}
function paintCalc() {
  const s = Lock.calc, v = $('#cv'), t = $('#ct'); if (!s || !v) return;
  const x = Calc.shown(s); v.textContent = x; t.textContent = Calc.trail(s); v.style.fontSize = x.length > 11 ? '2rem' : x.length > 8 ? '2.6rem' : '';
}
async function calcKey(k) {
  if (Lock.mode !== 'calc' || !Lock.locked) return;
  const s = Calc.press(Lock.calc, k); Lock.calc = s; paintCalc();
  if (s.unlock && s.unlock.length === Store.settings.lock.len && Date.now() >= Lock.until) {
    const kind = await pinKind(s.unlock);
    if (kind && openWith(kind)) return;
    Lock.fails++; if (Lock.fails >= 5) Lock.until = Date.now() + Math.min(300, 30 * (Lock.fails - 4)) * 1000;    /* silent: a calculator never says "wrong PIN" */
  }
}
A.ck = el => calcKey(el.dataset.k);

function drawVault(msg) {
  const el = lockEl(); Lock.locked = true; Lock.mode = 'vault'; el.hidden = false; syncQx();
  el.innerHTML = `<div class="lock-card"><div class="logo">LC</div><h2>Unlock</h2><p class="muted" id="lk-m">${esc(msg || 'Your data is encrypted. Enter your passphrase.')}</p><input class="inp" id="vp" type="password" autocomplete="current-password" placeholder="Passphrase" aria-label="Passphrase"><button class="btn primary block" id="vb">Unlock</button><button class="link" data-a="pForgot">Forgot passphrase?</button></div>`;
  const go = async () => {
    const inp = $('#vp'), btn = $('#vb'), m = $('#lk-m'); if (!inp.value) return;
    if (Date.now() < Lock.until) return; btn.disabled = true; m.textContent = 'Unlocking…';
    try { await Store.unlock(inp.value); Lock.locked = false; Lock.fails = 0; el.hidden = true; el.innerHTML = ''; enterApp(); }
    catch (e) { Lock.fails++; btn.disabled = false; inp.value = ''; inp.focus(); m.textContent = 'Wrong passphrase.'; if (Lock.fails >= 5) { const s = Math.min(300, 30 * (Lock.fails - 4)); Lock.until = Date.now() + s * 1000; m.textContent = `Wrong passphrase. Wait ${s} seconds before trying again.`; } }
  };
  $('#vb').onclick = go; $('#vp').addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); setTimeout(() => $('#vp') && $('#vp').focus(), 60);
}
A.pForgot = async () => {
  const v = await dialog({ title: 'Can’t get in?', danger: true, ok: 'Erase everything', text: 'A forgotten PIN or passphrase <b>cannot be recovered</b> — that is what keeps your data private. You can erase all data on this device and start over, then restore from a backup file if you have one. Type <b>ERASE</b> to confirm.', fields: [{ id: 'c', label: 'Confirmation', ph: 'ERASE' }], validate: x => x.c.trim().toUpperCase() === 'ERASE' ? '' : 'Type ERASE to continue.' });
  if (!v) return; await Store.eraseAll(); location.reload();
};
function lockNow() {
  if (!Store.db) return;
  if (Store.vaultOn) { location.reload(); return; }       // dropping the in-memory key = real lock
  if (Store.settings.lock.on) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); Sheet.closeAll(); drawPin(); }
}
A.lockNow = lockNow;

/* ---------- PIN management ---------- */
const pinFields = [{ id: 'a', label: 'New PIN (4–8 digits)', type: 'password', mode: 'numeric', max: 8, ph: '••••' }, { id: 'b', label: 'Repeat PIN', type: 'password', mode: 'numeric', max: 8, ph: '••••' }];
const pinValidate = x => !/^\d{4,8}$/.test(x.a) ? 'Use 4 to 8 digits only.' : x.a !== x.b ? 'The two PINs don’t match.' : '';
async function checkPin(title) {
  const L = Store.settings.lock; if (!L.on) return true;
  const v = await dialog({ title, ok: 'Continue', fields: [{ id: 'p', label: 'Current PIN', type: 'password', mode: 'numeric', max: 8 }], validate: async x => (await Crypt.pinHash(x.p, L.salt)) === L.hash ? '' : 'That PIN is not correct.' });
  return !!v;
}
A.lockSetup = async () => {
  if (!Crypt.can()) { toast('PIN lock needs a secure context (https:// or a local file).', { kind: 'bad' }); return; }
  if (Store.settings.lock.on && !(await checkPin('Change PIN'))) return;
  const v = await dialog({ title: 'Set a PIN', text: 'If you forget it, the only way back in is to erase this app’s data and restore a backup.', ok: 'Save PIN', fields: pinFields, validate: pinValidate });
  if (!v) return;
  const salt = Crypt.randSalt(), hash = await Crypt.pinHash(v.a, salt);
  const hadDecoy = !!Store.settings.lock.dHash;
  Store.setSettings({ lock: Object.assign({}, Store.settings.lock, { on: true, salt, hash, len: v.a.length, dSalt: '', dHash: '' }) }); Store.logEvent('security', 'PIN lock enabled'); OB.pin = true;
  if (hadDecoy) { Store.dropDecoy(); toast('Your decoy PIN was removed. Set it again in Safe space.', { ms: 5000 }); }
  toast('PIN lock is on', { kind: 'ok' }); if ($('#ob')) drawOB();
};
A.lockOff = async () => { if (!(await checkPin('Turn off PIN'))) return; Store.setSettings({ disguise: 'off', quickExit: false, lock: Object.assign({}, Store.settings.lock, { on: false, hash: '', salt: '', dSalt: '', dHash: '' }) }); Store.dropDecoy(); Store.logEvent('security', 'PIN lock disabled'); toast('PIN lock is off'); };

/* ---------- privacy shield (blur on app switch) ---------- */
function showShield(manual) {
  const el = $('#shield'); Lock.manual = !!manual; el.hidden = false;
  el.innerHTML = `<div class="logo" style="width:68px;height:68px;font-size:1.3rem;border-radius:22px">${brandMark()}</div><h2>${esc(brandName())}</h2>${manual ? '<p class="muted">Screen hidden — tap anywhere to continue</p>' : ''}`;
  el.onclick = manual ? hideShield : null;
}
function hideShield() { const el = $('#shield'); el.hidden = true; el.innerHTML = ''; el.onclick = null; Lock.manual = false; }
A.shieldNow = () => showShield(true);
document.addEventListener('visibilitychange', () => {
  if (!Store.db) return; const S = Store.settings;
  if (document.hidden) {
    Lock.hiddenAt = Date.now();
    if (S.lock.blur && !Lock.manual) showShield(false);
    if (S.lock.on && S.lock.timeout === 0 && !Lock.locked) lockNow();
  } else {
    if (!Lock.manual) hideShield();
    if (S.lock.on && !Lock.locked && Lock.hiddenAt && (Date.now() - Lock.hiddenAt) / 1000 >= S.lock.timeout) lockNow();
    if (typeof dayRolled === 'function') dayRolled();
  }
});
window.addEventListener('pagehide', () => { if (Store.db && Store.settings.lock.blur && !Lock.manual) showShield(false); });
window.addEventListener('pageshow', () => { if (!Lock.manual) hideShield(); });
