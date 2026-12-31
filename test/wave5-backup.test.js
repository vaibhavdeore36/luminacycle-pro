/* Wave 5 — no-setup backup: "Send backup to myself" (share sheet, locked file), restore on a fresh install,
   one-tap backup banner, quiet "keep my data" request, Hindi. */
const { launch } = require('./pw.js'); const assert = require('assert');
const ok = m => console.log('  ✓', m);
const PASS = 'correct horse battery';
const stubs = () => {
  window.__shared = []; window.__persistCalls = 0; window.__shareMode = 'ok';
  if (navigator.storage) navigator.storage.persist = async () => { window.__persistCalls++; return false; };
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: d => !!(d && d.files && d.files.length) && window.__shareMode !== 'none' });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async d => {
    if (window.__shareMode === 'cancel') { const e = new Error('cancelled'); e.name = 'AbortError'; throw e; }
    if (window.__shareMode === 'blockOnce') { window.__shareMode = 'ok'; const e = new Error('needs a tap'); e.name = 'NotAllowedError'; throw e; }
    const f = d.files[0]; window.__shared.push({ name: f.name, type: f.type, text: await f.text(), title: d.title });
  } });
};
(async () => {
  const t = await launch(); global.__t = t; const { page } = t;
  const L = (fn, a) => page.evaluate(fn, a), wait = ms => page.waitForTimeout(ms);
  await page.addInitScript(stubs);
  await page.goto(t.url); await wait(400); await page.click('[data-a=obDemo]'); await wait(900);
  const days = await L(() => Object.keys(window.__LC.Store.active().days).length), name = await L(() => window.__LC.Store.active().name);
  assert(days > 3); ok('demo data loaded: ' + name + ', ' + days + ' days');

  /* ---- the Data screen shows the new button first ---- */
  await page.click('[data-a=tab][data-t=more]'); await wait(250); await page.click('.page [data-a=openData]'); await wait(500);
  assert.strictEqual(await page.locator('.sheet [data-a=shareBackup]').count(), 1); assert(/Send backup to myself/.test(await page.locator('.sheet [data-a=shareBackup]').innerText()));
  assert(await page.locator('.sheet [data-a=expBackup]').count() === 1 && await page.locator('.sheet [data-a=expEnc]').count() === 1); ok('Data screen: Send backup to myself, plus Download and Encrypted still there');

  /* ---- send: passphrase rules, then the file goes to the share sheet, locked ---- */
  await page.click('.sheet [data-a=shareBackup]'); await wait(300);
  assert(/Send backup to myself/.test(await page.locator('.dlg').innerText()));
  await page.fill('.dlg input[data-f=a]', 'short'); await page.fill('.dlg input[data-f=b]', 'short'); await page.click('.dlg button[type=submit]'); await wait(250);
  assert(await page.locator('.dlg').count() === 1 && (await L(() => window.__shared.length)) === 0); ok('a short passphrase is refused, nothing is shared');
  await page.fill('.dlg input[data-f=a]', PASS); await page.fill('.dlg input[data-f=b]', PASS); await page.click('.dlg button[type=submit]'); await wait(1800);
  const sh = await L(() => window.__shared); assert.strictEqual(sh.length, 1);
  assert(/^luminacycle-backup-\d{4}-\d{2}-\d{2}\.txt$/.test(sh[0].name) && sh[0].type === 'text/plain'); ok('shared file: ' + sh[0].name + ' (' + sh[0].type + ')');
  const pkg = JSON.parse(sh[0].text); assert.strictEqual(pkg.lc, 'enc1'); assert(!sh[0].text.includes(name) || name.length < 3); ok('the shared file is locked: no readable data in it');
  const plain = JSON.parse(await L(async p => window.__LC.Crypt.open(JSON.parse(window.__shared[0].text), p), PASS)); assert.strictEqual(plain.kind, 'backup'); assert.strictEqual(plain.counts.days, days); ok('it opens with the passphrase and holds all ' + days + ' days');
  assert((await L(() => window.__LC.Store.db.meta.sinceBackup)) === 0 && (await L(() => window.__LC.Store.db.meta.lastBackup)) > 0); ok('backup counted as done');
  assert(/Shared\./.test(await page.locator('.toast.show').last().innerText())); ok('toast tells her to check her email or Drive');

  /* ---- she closes the share sheet: nothing is counted ---- */
  await L(() => { window.__LC.Store.db.meta.sinceBackup = 99; window.__shareMode = 'cancel'; });
  await page.click('.sheet [data-a=shareBackup]'); await wait(300); await page.fill('.dlg input[data-f=a]', PASS); await page.fill('.dlg input[data-f=b]', PASS); await page.click('.dlg button[type=submit]'); await wait(1800);
  assert((await L(() => window.__LC.Store.db.meta.sinceBackup)) === 99 && (await L(() => window.__shared.length)) === 1 && /Not sent/.test(await page.locator('.toast.show').last().innerText())); ok('closing the share sheet: not counted, nothing saved');

  /* ---- the browser asks for a tap first: she gets a "ready" box and the second try works ---- */
  await L(() => { window.__shareMode = 'blockOnce'; });
  await page.click('.sheet [data-a=shareBackup]'); await wait(300); await page.fill('.dlg input[data-f=a]', PASS); await page.fill('.dlg input[data-f=b]', PASS); await page.click('.dlg button[type=submit]'); await wait(1800);
  assert(/Your backup is ready/.test(await page.locator('.dlg').innerText())); await page.click('.dlg button[type=submit]'); await wait(700);
  assert((await L(() => window.__shared.length)) === 2 && (await L(() => window.__LC.Store.db.meta.sinceBackup)) === 0); ok('"Your backup is ready" box, then it is shared');

  /* ---- a phone that cannot share files: it is saved to Downloads instead ---- */
  await L(() => { window.__LC.Store.db.meta.sinceBackup = 99; window.__shareMode = 'none'; });
  await page.click('.sheet [data-a=shareBackup]'); await wait(300); await page.fill('.dlg input[data-f=a]', PASS); await page.fill('.dlg input[data-f=b]', PASS);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.dlg button[type=submit]')]); assert(/\.txt$/.test(dl.suggestedFilename())); await wait(500);
  assert(/Downloads/.test(await page.locator('.toast.show').last().innerText()) && (await L(() => window.__LC.Store.db.meta.sinceBackup)) === 0); ok('no share menu: saved to Downloads (' + dl.suggestedFilename() + ')');
  await L(() => { window.__shareMode = 'ok'; window.__LC.Sheet.closeAll(); }); await wait(300);

  /* ---- the Today banner starts the same flow in one tap ---- */
  await L(() => { window.__LC.Store.db.meta.sinceBackup = 99; window.__LC.UI.tab = 'today'; window.__LC.render(); }); await wait(400);
  assert.strictEqual(await page.locator('.page [data-a=shareBackup]').count(), 1); await page.click('.page [data-a=shareBackup]'); await wait(300);
  assert(/Send backup to myself/.test(await page.locator('.dlg').innerText())); await page.click('.dlg button[data-r="0"]'); await wait(300); ok('Today banner "Time for a backup" opens Send backup to myself');

  /* ---- restore on a brand-new install with only that file ---- */
  const t2 = await launch(); const p2 = t2.page; const L2 = (fn, a) => p2.evaluate(fn, a);
  await p2.goto(t2.url); await p2.waitForTimeout(500);
  const [fc] = await Promise.all([p2.waitForEvent('filechooser'), p2.click('[data-a=pickImport]')]);
  await fc.setFiles({ name: sh[0].name, mimeType: 'text/plain', buffer: Buffer.from(sh[0].text) }); await p2.waitForTimeout(500);
  await p2.fill('.dlg input[data-f=p]', 'wrong passphrase'); await p2.click('.dlg button[type=submit]'); await p2.waitForTimeout(1500);
  assert(/Wrong passphrase/.test(await p2.locator('.dlg').innerText())); ok('fresh install: a wrong passphrase is refused');
  await p2.fill('.dlg input[data-f=p]', PASS); await p2.click('.dlg button[type=submit]'); await p2.waitForTimeout(1800);
  assert(/Import preview/.test(await p2.locator('.sheet').last().innerText())); await p2.click('[data-a=impApply]'); await p2.waitForTimeout(1200);
  assert.strictEqual(await L2(() => window.__LC.Store.active().name), name); assert.strictEqual(await L2(() => Object.keys(window.__LC.Store.active().days).length), days);
  assert.strictEqual(await p2.locator('#ob').count(), 0); ok('fresh install: the file brings back "' + name + '" with all ' + days + ' days');
  await t2.browser.close();

  /* ---- quietly asks the browser to keep her data (and gives up after a few tries) ---- */
  await page.reload(); await wait(900);
  assert((await L(() => window.__persistCalls)) >= 1 && (await L(() => localStorage.getItem('lc.persistTry'))) === '1'); ok('on start the app asks the browser to keep her data');
  await L(() => localStorage.setItem('lc.persistTry', '6')); await page.reload(); await wait(900);
  assert.strictEqual(await L(() => window.__persistCalls), 0); ok('after six refusals it stops asking');

  /* ---- Hindi ---- */
  await L(() => window.__LC.A.setLang({ dataset: { v: 'hi' } })); await wait(900);
  await L(() => window.__LC.A.openData()); await wait(600);
  const btn = await page.locator('.sheet [data-a=shareBackup]').innerText(); assert(/[\u0900-\u097F]/.test(btn) && !/[A-Za-z]{3,}/.test(btn)); ok('Hindi button: ' + btn.trim());
  const hint = await page.locator('.sheet [data-a=shareBackup] + p').innerText(); assert(/[\u0900-\u097F]/.test(hint) && !/Gmail|Google|WhatsApp/.test(hint)); ok('Hindi hint has no English left');
  await L(() => window.__LC.A.setLang({ dataset: { v: 'mr' } })); await wait(900);
  const mb = await page.locator('.sheet [data-a=shareBackup]').innerText(); assert(/[\u0900-\u097F]/.test(mb) && !/[A-Za-z]{3,}/.test(mb)); ok('Marathi button: ' + mb.trim());

  console.log('ERRORS:', t.errors.length ? t.errors : 'none'); assert.strictEqual(t.errors.length, 0);
  await t.browser.close(); console.log('WAVE5 BACKUP ALL OK');
})().catch(async e => { console.error('FAIL', e.message); try { await global.__t.shot('fail-wave5'); } catch (x) { /* ignore */ } process.exit(1); });
