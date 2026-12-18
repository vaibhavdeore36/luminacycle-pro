/* =====================================================================
   10 · LOCK — PIN pad, vault passphrase screen, privacy shield
   ===================================================================== */
const Lock = { pin: '', until: 0, fails: 0, hiddenAt: 0, manual: false, locked: false, mode: 'pin' };
const lockEl = () => $('#lock');

function drawPin(msg) {
  const L = Store.settings.lock, el = lockEl(); Lock.locked = true; Lock.mode = 'pin'; Lock.pin = '';
  ['#view', '#top', '#nav'].forEach(q => { const n = $(q); if (n) { n.innerHTML = ''; delete n.dataset.tab; } }); /* keep personal data out of the DOM while locked */
  el.hidden = false; el.innerHTML = `<div class="lock-card"><div class="logo">${Store.settings.discreet ? '📝' : 'LC'}</div><h2>${esc(brandName())}</h2><p class="muted" id="lk-m">${esc(msg || 'Enter your PIN')}</p><div class="dots" id="lk-d">${'<i></i>'.repeat(L.len)}</div>
    <div class="pad-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-a="pk" data-k="${k}" aria-label="${k}">${k}</button>`).join('')}<button class="ghost" data-a="pForgot">Forgot?</button><button data-a="pk" data-k="0" aria-label="0">0</button><button class="ghost" data-a="pDel" aria-label="Delete">${ic('chevL', 22)}</button></div></div>`;
}
function paintDots() { const d = $('#lk-d'); if (d) $$('i', d).forEach((i, n) => i.classList.toggle('on', n < Lock.pin.length)); }
async function pinTry() {
  const L = Store.settings.lock; let ok = false;
  try { ok = (await Crypt.pinHash(Lock.pin, L.salt)) === L.hash; } catch (e) { ok = false; }
  if (ok) { Lock.fails = 0; Lock.locked = false; lockEl().hidden = true; lockEl().innerHTML = ''; Lock.hiddenAt = 0; enterApp(); return; }
  Lock.fails++; buzz(60); const d = $('#lk-d'); if (d) { d.classList.add('shake'); setTimeout(() => d.classList.remove('shake'), 400); }
  Lock.pin = ''; paintDots();
  const m = $('#lk-m'); if (Lock.fails >= 5) { const s = Math.min(300, 30 * (Lock.fails - 4)); Lock.until = Date.now() + s * 1000; if (m) m.textContent = `Too many attempts. Try again in ${s} seconds.`; } else if (m) m.textContent = `Incorrect PIN (${5 - Lock.fails} tries before a delay)`;
}
A.pk = el => { if (Date.now() < Lock.until) return; const n = Store.settings.lock.len; if (Lock.pin.length >= n) return; Lock.pin += el.dataset.k; buzz(5); paintDots(); if (Lock.pin.length === n) pinTry(); };
A.pDel = () => { Lock.pin = Lock.pin.slice(0, -1); paintDots(); };
document.addEventListener('keydown', e => {
  if (!Lock.locked || Lock.mode !== 'pin' || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^\d$/.test(e.key)) A.pk({ dataset: { k: e.key } }); else if (e.key === 'Backspace') A.pDel();
});

function drawVault(msg) {
  const el = lockEl(); Lock.locked = true; Lock.mode = 'vault'; el.hidden = false;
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
  Store.setSettings({ lock: Object.assign({}, Store.settings.lock, { on: true, salt, hash, len: v.a.length }) }); Store.logEvent('security', 'PIN lock enabled'); OB.pin = true;
  toast('PIN lock is on', { kind: 'ok' }); if ($('#ob')) drawOB();
};
A.lockOff = async () => { if (!(await checkPin('Turn off PIN'))) return; Store.setSettings({ lock: Object.assign({}, Store.settings.lock, { on: false, hash: '', salt: '' }) }); Store.logEvent('security', 'PIN lock disabled'); toast('PIN lock is off'); };

/* ---------- privacy shield (blur on app switch) ---------- */
function showShield(manual) {
  const el = $('#shield'); Lock.manual = !!manual; el.hidden = false;
  el.innerHTML = `<div class="logo" style="width:68px;height:68px;font-size:1.3rem;border-radius:22px">${Store.settings.discreet ? '📝' : 'LC'}</div><h2>${esc(brandName())}</h2>${manual ? '<p class="muted">Screen hidden — tap anywhere to continue</p>' : ''}`;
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
