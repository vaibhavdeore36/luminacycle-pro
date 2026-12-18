const { launch } = require('./pw.js'); const fs = require('fs'); const path = require('path'); const assert = require('assert');
const ok = m => console.log('  ✓', m); const S = p => path.join(__dirname, '..', 'shots', p);
(async () => {
  const t = await launch(); global.__t = t; const { page } = t; const L = fn => page.evaluate(fn);
  const nDays = () => L(() => Object.values(window.__LC.Store.db.profiles).reduce((n, p) => n + Object.keys(p.days).length, 0));
  const nProf = () => L(() => Object.keys(window.__LC.Store.db.profiles).length);
  const pick = async file => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a=pickImport]')]); await fc.setFiles(file); await page.waitForTimeout(500); };
  const openData = async () => { await page.evaluate(() => { window.__LC.Sheet.closeAll(); }); await page.waitForTimeout(300); await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(250); await page.click('.page [data-a=openData]'); await page.waitForTimeout(450); };
  await page.goto(t.url); await page.waitForTimeout(400);

  // A. restore straight from the welcome screen
  await pick(S('backup.json'));
  let txt = await page.locator('.sheet').last().innerText(); assert(txt.includes('Priya') && txt.includes('Verified')); ok('preview shows profile and verified checksum');
  assert(!(await page.$('.sheet [data-a=impMode][data-v=replace]'))); ok('no "replace" option when there is no data yet');
  await t.shot('40-import-preview');
  await page.click('[data-a=impApply]'); await page.waitForTimeout(700);
  assert.strictEqual(await L(() => window.__LC.Store.active().name), 'Priya'); assert(!(await page.$('#ob'))); const n0 = await nDays(); assert(n0 >= 6); ok('restored from welcome screen (' + n0 + ' days), onboarding dismissed');
  assert((await page.innerText('#toast')).includes('Imported')); ok('toast confirms import');
  await t.shot('41-after-restore');

  // B. merge the same file again → nothing changes
  await openData(); await pick(S('backup.json'));
  txt = await page.locator('.sheet').last().innerText(); assert(/same/.test(txt) && /\+0/.test(txt)); ok('merge preview: +0 new, all same');
  await page.click('[data-a=impApply]'); await page.waitForTimeout(600);
  assert.strictEqual(await nDays(), n0); assert.strictEqual(await nProf(), 1); ok('merging an identical backup changes nothing');

  // C. encrypted import: wrong passphrase, then right passphrase → add as new profile
  await openData(); const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-a=pickImport]')]); await fc.setFiles(S('backup-enc.json')); await page.waitForTimeout(400);
  await page.fill('.dlg input[data-f=p]', 'wrong wrong wrong'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(1500);
  assert(await page.isVisible('.dlg .dlg-err')); ok('wrong passphrase is rejected inline');
  await page.fill('.dlg input[data-f=p]', 'correct horse battery'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(1500);
  assert((await page.locator('.sheet').last().innerText()).includes('Priya')); ok('right passphrase decrypts → preview');
  await page.click('[data-a=impMode][data-v=new]'); await page.waitForTimeout(150); await page.click('[data-a=impApply]'); await page.waitForTimeout(700);
  assert.strictEqual(await nProf(), 2); ok('encrypted backup added as a second profile');

  // D. Undo from the toast restores the pre-import snapshot
  await page.click('#toast [data-a=toastAct]'); await page.waitForTimeout(900);
  assert.strictEqual(await nProf(), 1); ok('toast Undo restored the snapshot (1 profile again)');

  // E. replace everything (with confirmation)
  await openData(); await pick(S('backup.json')); await page.click('[data-a=impMode][data-v=replace]'); await page.waitForTimeout(150); await page.click('[data-a=impApply]'); await page.waitForTimeout(300);
  assert(await page.isVisible('.dlg')); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(800);
  assert.strictEqual(await nProf(), 1); assert.strictEqual(await nDays(), n0); ok('replace requires confirmation and works');

  // F. CSV days import → merge into the active profile
  await openData(); await pick(S('days.csv'));
  txt = await page.locator('.sheet').last().innerText(); assert(/CSV/.test(txt)); await t.shot('42-csv-preview'); ok('CSV recognised');
  await page.click('[data-a=impApply]'); await page.waitForTimeout(600); assert.strictEqual(await nDays(), n0); ok('CSV merge is idempotent');

  // G. paste import with hostile content
  const evil = JSON.stringify({ app: 'LuminaCycle Pro', kind: 'backup', schema: 3, version: '9.9.9', data: { activeId: '__proto__', profiles: {
    '__proto__': { name: '<img src=x onerror=window.__pwned=1>', days: { '2026-01-01': { note: '<script>window.__pwned=2</script>', flow: 99, sym: { '__proto__': 3, constructor: 2, cramps: 99 } } } },
    'evil1': { id: 'evil1', name: '<img src=x onerror=window.__pwned=3>', avatar: '<b>x</b>', goal: 'conceive', cycleLen: 'abc', days: { '2026-02-30': { flow: 1 }, '2026-01-05': { flow: 3, note: '=HYPERLINK("http://x")'.repeat(400) } }, custom: [{ id: '<x>', label: '<img src=x onerror=window.__pwned=4>', emoji: '<svg>' }] } } } });
  await openData(); await page.click('[data-a=pasteImport]'); await page.waitForTimeout(300); await page.fill('#pastebox', evil); await page.click('[data-a=pasteGo]'); await page.waitForTimeout(700);
  assert.strictEqual(await page.locator('.sheet img, .sheet script, .sheet [onerror], .sheet svg[onload]').count(), 0); assert((await page.locator('.sheet').last().innerText()).includes('<img src=x')); ok('hostile names are shown as inert text in the preview');
  const stillPreview = await page.$('.sheet [data-a=impApply]');
  if (stillPreview) { await page.click('[data-a=impMode][data-v=new]'); await page.waitForTimeout(150); await page.click('[data-a=impApply]'); await page.waitForTimeout(800); }
  assert.strictEqual(await L(() => window.__pwned), undefined); ok('no script executed');
  const protoOk = await L(() => ({}).cramps === undefined && Object.prototype.polluted === undefined && ({}).flow === undefined); assert(protoOk); ok('no prototype pollution');
  await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(300); await page.click('[data-a=tab][data-t=today]'); await page.waitForTimeout(300);
  assert.strictEqual(await page.locator('body img[src=x], body [onerror]').count(), 0); assert.strictEqual(await L(() => window.__pwned), undefined); ok('app still renders; nothing injected into the DOM');
  const sane = await L(() => { const db = window.__LC.Store.db; return Object.values(db.profiles).every(p => /^[\w-]{1,40}$/.test(p.id) && p.cycleLen >= 15 && p.cycleLen <= 60 && Object.values(p.days).every(d => d.flow === undefined || (d.flow >= 0 && d.flow <= 4)) && Object.keys(p.days).every(k => /^\d{4}-\d\d-\d\d$/.test(k) && k !== '2026-02-30')); });
  assert(sane); ok('imported values are clamped / validated');

  // H. garbage file
  await openData(); fs.writeFileSync('/tmp/garbage.json', '{"hello": "world", "x": [1,2,3]}'); await pick('/tmp/garbage.json');
  assert((await page.innerText('#toast')).length > 5 && !(await page.$('.sheet [data-a=impApply]'))); ok('unrecognised file → friendly error, no preview: "' + (await page.innerText('#toast')).slice(0, 70) + '"');
  fs.writeFileSync('/tmp/garbage.txt', 'not data at all \u0000\u0001'); await pick('/tmp/garbage.txt');
  assert(!(await page.$('.sheet [data-a=impApply]'))); ok('binary-ish file handled');
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', String(e).slice(0, 500)); console.error('PAGE ERRORS', global.__t && global.__t.errors); process.exit(1); });
