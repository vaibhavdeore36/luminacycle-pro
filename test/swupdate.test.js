// Service-worker update behaviour, modelled on GitHub Pages (the browser keeps files for 10 minutes: Cache-Control max-age=600, ETag).
// Reproduces the report "I still see the old version on the site" and proves the fix.
//   A. The phone holds the OLD worker (saved copy first). A release is published together with the new worker.
//      Control: the old strategy (only its cache name changed) still shows the previous release.
//      Fix: once the new worker is installed, the next open shows the new release.
//   B. With the new worker in charge: one open shows a release; no signal, a server error and a very slow
//      network open the saved copy instead of failing or making the person wait.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const http = require('http'); const crypto = require('crypto'); const fs = require('fs'); const path = require('path'); const assert = require('assert');
const ok = m => console.log('  ✓', m);
const OLD_SW = fs.readFileSync(path.join(__dirname, 'fixtures', 'sw-swr-old.js'), 'utf8');
const NEW_SW = fs.readFileSync(process.env.SW_UNDER_TEST || path.join(__dirname, '..', 'out', 'sw.js'), 'utf8');
// The old strategy under a new cache name = what people had until now. Its start-page copy was taken when the worker
// installed (through the browser's 10-minute cache) and never refreshed afterwards, so a release did not show.
const CONTROL_SW = OLD_SW.replace("'lcp-6'", "'lcp-7'");
assert(/'lcp-7'/.test(CONTROL_SW) && /'lcp-7'/.test(NEW_SW), 'both candidate workers use cache lcp-7');
assert(/'lcp-6'/.test(OLD_SW), 'fixture is the lcp-6 worker');

const pageHtml = v => `<!doctype html><html><head><meta charset="utf-8"><title>t</title></head><body><div id="v">${v}</div><script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');</script></body></html>`;
const S = { html: '', sw: '', delay: 0, status: 200, drop: false };
const tag = s => '"' + crypto.createHash('md5').update(s).digest('hex') + '"';
const srv = http.createServer((q, r) => {
  const p = q.url.split('?')[0], isSw = p === '/app/sw.js', isPage = p === '/app/' || p === '/app/index.html', isOther = p === '/app/other.html';
  if (!isSw && !isPage && !isOther) { r.writeHead(404); r.end('not found'); return; }
  const send = () => {
    if (isPage && S.drop) { q.socket.destroy(); return; }                                          // the phone has no signal
    if (isPage && S.status !== 200) { r.writeHead(S.status, { 'Content-Type': 'text/plain' }); r.end('server error'); return; }
    const body = isSw ? S.sw : isOther ? pageHtml('OTHER') : S.html, et = tag(body);
    const h = { 'Content-Type': isSw ? 'text/javascript' : 'text/html; charset=utf-8', 'Cache-Control': 'max-age=600', ETag: et };   // what GitHub Pages sends
    if (q.headers['if-none-match'] === et) { r.writeHead(304, h); r.end(); return; }
    r.writeHead(200, h); r.end(body);
  };
  if (isPage && S.delay) setTimeout(send, S.delay); else send();
});

let browser, url;
const shown = pg => pg.innerText('#v').then(s => s.trim());
// like tapping the app icon again: a fresh visit (not a reload, which makes the browser re-check by itself)
const open = async (pg, u = url) => { await pg.goto('about:blank'); await pg.goto(u); return shown(pg); };

// phone with the old worker and release V4 saved → release V5 + new worker published → what shows on the next open?
async function transition(newSw) {
  const ctx = await browser.newContext({ serviceWorkers: 'allow' }), pg = await ctx.newPage();
  Object.assign(S, { html: pageHtml('V4'), sw: OLD_SW, delay: 0, status: 200, drop: false });
  assert.strictEqual(await open(pg), 'V4');                                                        // first visit installs the old worker
  assert(await pg.evaluate(() => navigator.serviceWorker.ready.then(r => !!r.active)));
  assert.strictEqual(await open(pg), 'V4');                                                        // now it answers from its saved copy
  assert((await pg.evaluate(() => caches.keys())).includes('lcp-6'), 'old worker cache present');
  Object.assign(S, { html: pageHtml('V5'), sw: newSw });                                           // the release is published
  await open(pg);                                                                                  // first open after it: the old worker still answers
  await pg.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())).catch(() => { /* the browser does this by itself on navigation */ });
  await pg.waitForFunction(() => caches.keys().then(k => k.includes('lcp-7') && !k.includes('lcp-6')), null, { timeout: 15000 });
  await pg.waitForTimeout(400);                                                                    // activation → claim
  return { ctx, pg, next: await open(pg) };
}

(async () => {
  await new Promise(res => srv.listen(0, '127.0.0.1', res)); url = `http://127.0.0.1:${srv.address().port}/app/`;
  browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });

  // ---------- A. the report, and the fix
  const c = await transition(CONTROL_SW);
  console.log('   control (old strategy, only the cache name changed): the open after the release shows', c.next);
  assert.strictEqual(c.next, 'V4', 'control must reproduce the reported problem');
  ok('control: the old "saved copy first" strategy still shows the previous release (V4)');
  await c.ctx.close();

  const t = await transition(NEW_SW), pg = t.pg;
  assert.strictEqual(t.next, 'V5', 'new worker must show the new release'); ok('new worker: the open right after it installs shows the new release (V5), even though the browser held V4 for 10 minutes');
  const keys = await pg.evaluate(() => caches.keys()); assert.deepStrictEqual(keys, ['lcp-7']); ok('old cache removed, only lcp-7 left');

  // ---------- B. behaviour of the new worker
  S.html = pageHtml('V6');
  assert.strictEqual(await open(pg), 'V6'); ok('a release shows on the very next open (V6): no second visit needed');
  assert.strictEqual(await open(pg, url + 'index.html'), 'V6'); ok('same for /index.html');
  assert.strictEqual(await open(pg, url + 'other.html'), 'OTHER'); ok('another page of the site opens normally');

  S.html = pageHtml('V6-server-copy'); S.drop = true;
  let t0 = Date.now(); assert.strictEqual(await open(pg), 'V6'); const dOff = Date.now() - t0; assert(dOff < 3000, 'no signal must not wait: ' + dOff);
  assert.strictEqual(await open(pg, url + '?utm=1'), 'V6'); ok(`no signal: the last release that was opened (V6) opens at once (${dOff} ms), also with a ?query; the other page did not replace it`);

  S.drop = false; S.status = 500;
  assert.strictEqual(await open(pg), 'V6'); ok('server error (500): the saved copy opens, not the error page');

  S.status = 200; S.html = pageHtml('V7'); S.delay = 8000; t0 = Date.now();
  const slow = await open(pg), dt = Date.now() - t0;
  assert.strictEqual(slow, 'V6'); assert(dt >= 3000 && dt < 7500, 'slow network falls back after about 3.5 s, took ' + dt);
  ok(`very slow network (8 s): the saved copy opens after ${dt} ms instead of waiting`);
  await pg.waitForTimeout(5500);                                                                   // the late answer arrives (8 s after it was asked)
  const saved = await pg.evaluate(() => caches.open('lcp-7').then(c => c.match('./index.html')).then(r => r.text()));
  assert(/V7/.test(saved), 'late answer saved'); ok('the late answer (V7) was still saved in the background for next time');
  S.delay = 0; S.html = pageHtml('V8');
  assert.strictEqual(await open(pg), 'V8'); ok('the next normal open shows the newest release (V8)');

  await t.ctx.close(); await browser.close(); srv.close();
  console.log('SWUPDATE ALL OK'); process.exit(0);
})().catch(e => { console.error('FAIL', String(e).slice(0, 800)); process.exit(1); });
