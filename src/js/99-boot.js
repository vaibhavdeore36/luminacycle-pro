/* =====================================================================
   99 · BOOT — startup, PWA bits, day rollover, error guards
   ===================================================================== */
let renderedDay = null, errShown = false;
function dayRolled() {
  const t = localToday();
  if (renderedDay !== null && t !== renderedDay && Store.db && Store.active() && !Store.settings.refDate && !Lock.locked) { renderedDay = t; scheduleRender(); }
}
setInterval(dayRolled, 60000);

/* a plain calculator picture for the disguised home-screen icon */
function calcIcon(size, maskable) {
  try {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), u = size / 100;
    g.fillStyle = '#1f2937'; if (maskable) g.fillRect(0, 0, size, size); else { const r = size * .22; g.beginPath(); g.moveTo(r, 0); g.arcTo(size, 0, size, size, r); g.arcTo(size, size, 0, size, r); g.arcTo(0, size, 0, 0, r); g.arcTo(0, 0, size, 0, r); g.fill(); }
    g.fillStyle = '#9ca3af'; g.fillRect(24 * u, 20 * u, 52 * u, 16 * u);
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { g.fillStyle = q === 3 ? (r === 2 ? '#f59e0b' : '#6b7280') : '#e5e7eb'; g.beginPath(); g.arc((31 + q * 13) * u, (49 + r * 14) * u, 5 * u, 0, Math.PI * 2); g.fill(); }
    return c.toDataURL('image/png');
  } catch (e) { return ''; }
}
function makeIcon(size, maskable) {
  if (Store.db && Store.settings.disguise === 'calc') return calcIcon(size, maskable);
  try {
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
    g.fillStyle = '#0b0e14'; if (maskable) g.fillRect(0, 0, size, size); else { const r = size * .22; g.beginPath(); g.moveTo(r, 0); g.arcTo(size, 0, size, size, r); g.arcTo(size, size, 0, size, r); g.arcTo(0, size, 0, 0, r); g.arcTo(0, 0, size, 0, r); g.fill(); }
    const cx = size / 2, cy = size / 2, rr = size * (maskable ? .27 : .31), lw = size * .095, seg = [['#fb7185', 5], ['#38bdf8', 7], ['#34d399', 5], ['#2dd4bf', 2], ['#a78bfa', 6], ['#f59e0b', 3]], tot = 28;
    let a = -Math.PI / 2; g.lineWidth = lw; g.lineCap = 'round';
    seg.forEach(s => { const sw = s[1] / tot * Math.PI * 2; g.strokeStyle = s[0]; g.beginPath(); g.arc(cx, cy, rr, a + .09, a + sw - .09); g.stroke(); a += sw; });
    const gr = g.createLinearGradient(cx - rr, cy - rr, cx + rr, cy + rr); gr.addColorStop(0, '#ec4899'); gr.addColorStop(1, '#8b5cf6');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr * .56, 0, Math.PI * 2); g.fill();
    const ang = -Math.PI / 2 + (11.5 / tot) * Math.PI * 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + rr * Math.cos(ang), cy + rr * Math.sin(ang), lw * .62, 0, Math.PI * 2); g.fill();
    return c.toDataURL('image/png');
  } catch (e) { return ''; }
}
function setupPWA() {
  try {
    const i192 = makeIcon(192, false), i512 = makeIcon(512, true);
    if (i192) { $('link[rel=icon]').href = i192; const t = document.createElement('link'); t.rel = 'apple-touch-icon'; t.href = makeIcon(180, true); document.head.appendChild(t); }
    if (/^https?:$/.test(location.protocol) && i512) {
      const calc = !!(Store.db && Store.settings.disguise === 'calc'), quiet = Store.db && hush(Store.settings), base = location.href.split('#')[0], mf = { name: calc ? 'Calculator' : quiet ? 'Daily Notes' : 'LuminaCycle Pro', short_name: calc ? 'Calculator' : quiet ? 'Notes' : 'LuminaCycle', description: quiet ? '' : 'Private, offline cycle tracker', start_url: base, scope: base.replace(/[^/]*$/, ''), display: 'standalone', orientation: 'portrait', background_color: '#0b0e14', theme_color: '#0b0e14', icons: [{ src: i192, sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: i512, sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
      const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(mf)); document.head.appendChild(l);
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* optional file */ });
    }
  } catch (e) { /* cosmetic only */ }
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); UI.installEv = e; if (Store.db && UI.tab === 'more') scheduleRender(); });
window.addEventListener('appinstalled', () => { UI.installEv = null; UI.installed = true; toast('Installed — find it on your home screen', { kind: 'ok' }); });
A.installApp = async () => { const ev = UI.installEv; if (!ev) { toast('Use your browser menu → “Add to Home screen”'); return; } ev.prompt(); try { await ev.userChoice; } catch (e) { /* ignore */ } UI.installEv = null; scheduleRender(); };

window.addEventListener('error', e => { console.error(e.error || e.message); if (!errShown && Store.db) { errShown = true; toast('Something went wrong. Your data is safe — try again.', { kind: 'bad' }); } });
window.addEventListener('unhandledrejection', e => { console.error(e.reason); });
window.addEventListener('pagehide', () => { try { if (Store.db) Store.flush(); } catch (e) { /* ignore */ } });

function enterApp() {
  applyTheme(); renderedDay = localToday();
  if (!Store.active()) { startOnboarding(); return; }
  render(); askPersist();
  const e = Store.status.error;
  if (e === 'repaired') { toast('Your data was restored from an automatic snapshot.', { ms: 6000 }); Store.status.error = ''; }
  else if (e === 'migrated') { toast('Your earlier data was migrated. Welcome to the new LuminaCycle!', { ms: 6000, kind: 'ok' }); Store.status.error = ''; }
}
async function boot() {
  let st; try { st = await Store.init(); } catch (err) { console.error(err); st = 'new'; }
  setupPWA(); bootLocale();
  if (st === 'locked') { document.documentElement.dataset.theme = mqDark && !mqDark.matches ? 'light' : 'dark'; drawVault(); return; }
  applyTheme();
  if (Store.settings.lock.on && Store.active()) { drawPin(); return; } /* the app is drawn only after the PIN is accepted */
  enterApp();
}
boot();
