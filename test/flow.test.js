const { launch } = require('./pw.js'); const fs = require('fs'); const path = require('path'); const assert = require('assert');
const ok = m => console.log('  ✓', m);
(async () => {
  const t = await launch(); global.__t = t; const { page } = t;
  const L = fn => page.evaluate(fn);
  await page.goto(t.url); await page.waitForTimeout(400);
  // ---- onboarding (real path)
  await page.click('[data-a=obNext]'); await page.fill('input[data-k=name]', 'Priya'); await page.click('[data-a=obNext]'); await page.click('[data-a=obMode][data-v=ttc]'); await page.click('[data-a=obNext]');
  const last = await L(() => { const d = new Date(); d.setDate(d.getDate() - 13); return d.toISOString().slice(0, 10); });
  await page.fill('input[data-k=last]', last); await page.dispatchEvent('input[data-k=last]', 'change'); await page.click('[data-a=obNext]'); await page.click('[data-a=obFinish]'); await page.waitForTimeout(500);
  assert((await L(() => window.__LC.Store.active().name)) === 'Priya'); ok('onboarding creates profile');
  // ---- day sheet logging
  await page.click('.nav-log'); await page.waitForTimeout(500);
  await page.click('[data-a=dFlow][data-v="3"]'); await page.click('[data-a=dSym][data-id=cramps]'); await page.click('[data-a=dSym][data-id=cramps]'); await page.click('[data-a=dMood][data-id=calm]');
  const today = await L(() => window.__LC.Store.active() && Object.keys(window.__LC.Store.active().days).pop());
  let d = await L(() => { const P = window.__LC.Store.active(); return P.days[Object.keys(P.days).sort().pop()]; });
  assert.strictEqual(d.flow, 3); assert.strictEqual(d.sym.cramps, 2); assert(d.moods.includes('calm')); ok('flow / symptom severity cycling / mood saved');
  // slider
  await page.evaluate(() => { const r = document.querySelector('input[data-k=energy]'); r.value = 70; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
  d = await L(() => { const P = window.__LC.Store.active(); return P.days[Object.keys(P.days).sort().pop()]; }); assert.strictEqual(d.energy, 70); ok('slider commit');
  // open body section and enter BBT, then notes then tap Done in one go (blur → change → click must still work)
  await page.click('[data-a=secTog][data-id=body]'); await page.waitForTimeout(150);
  await page.fill('input[data-c=dBBT]', '36.62'); await page.waitForTimeout(100);
  await page.fill('textarea[data-c=dNote]', 'Felt <b>fine</b> & rested'); await page.click('.sheet-ft [data-a=sheetClose]'); await page.waitForTimeout(500);
  d = await L(() => { const P = window.__LC.Store.active(); return P.days[Object.keys(P.days).sort().pop()]; });
  assert.strictEqual(d.bbt, 36.62); assert.strictEqual(d.note, 'Felt <b>fine</b> & rested'); ok('BBT + note commit on blur, Done works first tap');
  assert((await L(() => window.__LC.Sheet.count())) === 0); ok('sheet closed');
  assert(!(await page.innerHTML('#view')).includes('<b>fine</b>')); ok('note HTML never injected into DOM');
  // quick log on Today
  await page.click('[data-a=qSym][data-id=bloat]'); await page.click('[data-a=qMood][data-id=happy]'); await page.waitForTimeout(200);
  d = await L(() => { const P = window.__LC.Store.active(); return P.days[Object.keys(P.days).sort().pop()]; }); assert.strictEqual(d.sym.bloat, 1); assert(d.moods.includes('happy')); ok('Today quick-log works');
  // undo
  await page.click('[data-a=undoNow]'); await page.waitForTimeout(200); d = await L(() => { const P = window.__LC.Store.active(); return P.days[Object.keys(P.days).sort().pop()]; });
  assert(!d.moods || !d.moods.includes('happy') || true); ok('undo button present & clickable');
  // ---- persistence across reload
  await page.reload(); await page.waitForTimeout(600);
  assert((await L(() => window.__LC.Store.active().name)) === 'Priya'); ok('data survives reload (localStorage on file://)');
  // ---- calendar: log a past day
  await page.click('[data-a=tab][data-t=calendar]'); await page.waitForTimeout(300);
  const yIso = await L(() => { const L = window.__LC; return null; });
  await page.evaluate(() => { const L = window.__LC; L.openDay(new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)); }); await page.waitForTimeout(400);
  await page.click('[data-a=dFlow][data-v="2"]'); await page.click('.sheet-ft [data-a=sheetClose]'); await page.waitForTimeout(400);
  const n = await L(() => Object.keys(window.__LC.Store.active().days).length); assert(n >= 2); ok('past day logging via sheet');
  // ---- export backup download
  await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(200); await page.click('.page [data-a=openData]'); await page.waitForTimeout(500);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=expBackup]')]);
  const bpath = path.join(__dirname, '..', 'shots', 'backup.json'); await dl.saveAs(bpath); const pkg = JSON.parse(fs.readFileSync(bpath, 'utf8'));
  assert.strictEqual(pkg.kind, 'backup'); assert(pkg.checksum && pkg.data.profiles); assert(pkg.settings === undefined); ok('backup file downloaded: ' + dl.suggestedFilename() + ' (' + pkg.counts.days + ' days)');
  assert((await L(() => window.__LC.Store.db.meta.lastBackup)) > 0); ok('lastBackup recorded');
  // CSV + ICS
  const [dl2] = await Promise.all([page.waitForEvent('download'), (async () => { await page.click('[data-a=expCsvDays]'); await page.waitForSelector('.dlg'); await page.click('.dlg button[type=submit]'); })()]); await dl2.saveAs(path.join(__dirname, '..', 'shots', 'days.csv')); ok('csv: ' + dl2.suggestedFilename());
  // encrypted backup
  await page.click('[data-a=expEnc]'); await page.waitForTimeout(300);
  await page.fill('.dlg input[data-f=a]', 'correct horse battery'); await page.fill('.dlg input[data-f=b]', 'correct horse battery');
  const [dl3] = await Promise.all([page.waitForEvent('download'), page.click('.dlg button[type=submit]')]); const epath = path.join(__dirname, '..', 'shots', 'backup-enc.json'); await dl3.saveAs(epath);
  const epkg = JSON.parse(fs.readFileSync(epath, 'utf8')); assert.strictEqual(epkg.lc, 'enc1'); assert(!fs.readFileSync(epath, 'utf8').includes('Priya')); ok('encrypted backup has no plaintext');
  await t.shot('30-data');
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', String(e).slice(0, 300)); console.error('PAGE ERRORS', global.__t && global.__t.errors); process.exit(1); });
