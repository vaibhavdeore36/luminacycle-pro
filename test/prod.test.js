// Final checks on the PRODUCTION file (out/index.html): no debug hooks, no external requests,
// a real onboarding → logging → all tabs walk-through, then served over http for PWA/offline behaviour.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const http = require('http'); const fs = require('fs'); const path = require('path'); const assert = require('assert');
const ok = m => console.log('  ✓', m); const OUT = path.join(__dirname, '..', 'out');
const mk = async (extra = {}) => { const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files'] });
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'Asia/Kolkata', colorScheme: 'dark' }, extra)); const page = await ctx.newPage(); const errors = [], reqs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); }); page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('request', r => reqs.push(r.url()));
  return { browser, ctx, page, errors, reqs }; };
(async () => {
  // ---------- file:// walk-through
  let t = await mk(); let { page } = t; global.__t = t;
  await page.goto('file://' + path.join(OUT, 'index.html')); await page.waitForTimeout(500);
  assert.strictEqual(await page.evaluate(() => typeof window.__LC), 'undefined'); ok('no debug hook in the production file');
  assert.strictEqual(await page.evaluate(() => window.isSecureContext), true);
  await page.click('[data-a=obNext]'); await page.fill('input[data-k=name]', 'Asha'); await page.click('[data-a=obNext]'); await page.click('[data-a=obNext]');
  const last = new Date(Date.now() - 10 * 864e5 + 5.5 * 36e5).toISOString().slice(0, 10); await page.fill('input[data-k=last]', last); await page.dispatchEvent('input[data-k=last]', 'change'); await page.click('[data-a=obNext]'); await page.click('[data-a=obFinish]'); await page.waitForTimeout(700);
  assert((await page.innerText('#view')).includes('CYCLE DAY') || /cycle day/i.test(await page.innerText('#view'))); ok('onboarding → Today');
  await page.click('[data-a=qSym][data-id=cramps]'); await page.click('[data-a=qMood][data-id=calm]'); await page.waitForTimeout(300); ok('quick log works');
  for (const tab of ['calendar', 'insights', 'more', 'today']) { await page.click(`[data-a=tab][data-t=${tab}]`); await page.waitForTimeout(350); }
  for (const a of ['openProfiles', 'openTracking', 'openReminders', 'openAppearance', 'openPrivacy', 'openPro', 'openAbout', 'openData', 'openReport']) {
    await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(200); const el = await page.$(`.page [data-a=${a}]`); assert(el, 'row ' + a); await el.click(); await page.waitForTimeout(400); await page.click('.sheet-hd [data-a=sheetClose]'); await page.waitForTimeout(250);
  }
  ok('all 4 tabs and 9 sheets open and close');
  await page.click('[data-a=tab][data-t=today]'); await page.waitForTimeout(200);
  const bad = t.reqs.filter(u => !/^(file:|data:|blob:|about:)/.test(u)); assert.strictEqual(bad.length, 0, 'external requests: ' + bad); ok('zero network requests (' + t.reqs.length + ' local)');
  assert.deepStrictEqual(t.errors.filter(e => !/accounts.google/.test(e)), []); ok('no console errors or warnings');
  await page.reload(); await page.waitForTimeout(600); assert(/Asha/.test(await page.innerText('#top'))); ok('data persists across reload on file://');
  await t.browser.close();

  // ---------- http://localhost: PWA + offline
  const srv = http.createServer((q, r) => { const f = q.url.split('?')[0] === '/sw.js' ? 'sw.js' : 'index.html'; r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); r.end(fs.readFileSync(path.join(OUT, f))); });
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); const port = srv.address().port, base = `http://127.0.0.1:${port}/index.html`;
  t = await mk({ serviceWorkers: 'allow' }); page = t.page; global.__t = t;
  await page.goto(base); await page.waitForTimeout(700);
  const mf = await page.evaluate(() => { const l = document.querySelector('link[rel=manifest]'); return l && decodeURIComponent(l.href.replace('data:application/manifest+json,', '')); }); assert(mf, 'manifest link'); const m = JSON.parse(mf);
  assert.strictEqual(m.display, 'standalone'); assert.strictEqual(m.start_url, base); assert(m.icons.length >= 2 && m.icons.every(i => /^data:image\/png/.test(i.src))); ok('manifest: standalone, start_url ok, ' + m.icons.length + ' generated PNG icons');
  const swOk = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }); assert(swOk); ok('service worker active');
  await page.reload(); await page.waitForTimeout(600); const keys = await page.evaluate(() => caches.keys()); assert(keys.some(k => /^lcp-/.test(k))); ok('app shell cached: ' + keys.join(','));
  await page.click('[data-a=obNext]'); await page.fill('input[data-k=name]', 'Offline Olga'); await page.click('[data-a=obNext]'); await page.click('[data-a=obNext]'); await page.fill('input[data-k=last]', last); await page.dispatchEvent('input[data-k=last]', 'change'); await page.click('[data-a=obNext]'); await page.click('[data-a=obFinish]'); await page.waitForTimeout(700);
  await t.ctx.setOffline(true); await page.reload(); await page.waitForTimeout(900);
  assert(/Good (morning|afternoon|evening), Offline/.test(await page.innerText('#top'))); ok('reload with the network OFF → app and data still there');
  const bad2 = t.reqs.filter(u => !u.startsWith('http://127.0.0.1:' + port) && !/^(data:|blob:|about:)/.test(u)); assert.strictEqual(bad2.length, 0, 'external: ' + bad2); ok('only same-origin requests over http');
  assert.deepStrictEqual(t.errors.filter(e => !/accounts.google|net::ERR_INTERNET_DISCONNECTED/.test(e)), [], 'errors'); ok('no console errors over http / offline');
  await t.browser.close(); srv.close();
  console.log('PROD ALL OK');
})().catch(e => { console.error('FAIL', String(e).slice(0, 600)); console.error('PAGE ERRORS', global.__t && global.__t.errors); process.exit(1); });
