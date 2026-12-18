const { launch } = require('./pw.js'); const assert = require('assert');
const ok = m => console.log('  ✓', m);
(async () => {
  const t = await launch(); global.__t = t; const { page } = t; const L = fn => page.evaluate(fn);
  await page.goto(t.url); await page.waitForTimeout(400);
  await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
  const url0 = page.url(), len0 = await L(() => history.length), cnt = () => L(() => window.__LC.Sheet.count());
  const sameApp = () => assert.strictEqual(page.url(), url0, 'still on the app page');
  const back = async () => { await page.goBack().catch(() => { }); await page.waitForTimeout(450); };
  // 1. stacked sheets use ONE history entry
  await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(250); await page.click('.page [data-a=openData]'); await page.waitForTimeout(450);
  const len1 = await L(() => history.length); assert.strictEqual(len1, len0 + 1);
  await page.click('[data-a=pasteImport]'); await page.waitForTimeout(400); assert.strictEqual(await cnt(), 2); assert.strictEqual(await L(() => history.length), len1); ok('two stacked sheets add a single history entry');
  // 2. back closes the top sheet only, and keeps protecting the one beneath it
  await back(); assert.strictEqual(await cnt(), 1); sameApp(); ok('back press closes the top sheet only');
  await back(); assert.strictEqual(await cnt(), 0); sameApp(); ok('second back press closes the next sheet; app stays open');
  // 3. closing with the X then opening something immediately afterwards (history race)
  await page.click('.page [data-a=openData]'); await page.waitForTimeout(400); await page.click('.sheet-hd [data-a=sheetClose]'); await page.waitForTimeout(30);
  await page.click('.page [data-a=openAbout]').catch(() => page.click('.page [data-a=openPrivacy]')); await page.waitForTimeout(700);
  assert.strictEqual(await cnt(), 1); sameApp(); ok('re-opening right after closing works');
  await back(); assert.strictEqual(await cnt(), 0); sameApp(); ok('back closes the re-opened sheet (no stray entries)');
  // 4. closeAll with several sheets leaves no stale entries behind
  await page.evaluate(() => { const S = window.__LC.Sheet; S.open({ title: 'A', body: 'a' }); S.open({ title: 'B', body: 'b' }); S.open({ title: 'C', body: 'c' }); }); await page.waitForTimeout(300);
  assert.strictEqual(await cnt(), 3); await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(700); assert.strictEqual(await cnt(), 0);
  await page.evaluate(() => window.__LC.Sheet.open({ title: 'D', body: 'd' })); await page.waitForTimeout(300); await back(); assert.strictEqual(await cnt(), 0); sameApp(); ok('closeAll then reopen then back: still in the app');
  // 5. dialog above a sheet: back closes the dialog first
  await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(250); await page.click('.page [data-a=openData]'); await page.waitForTimeout(450); await page.click('[data-a=expEnc]'); await page.waitForTimeout(400);
  assert(await page.isVisible('.dlg')); await back(); await page.waitForTimeout(300); assert(!(await page.$('.dlg.in, .dlg-wrap.in'))); assert.strictEqual(await cnt(), 1); sameApp(); ok('back closes a dialog before the sheet beneath it');
  await back(); assert.strictEqual(await cnt(), 0); sameApp(); ok('then closes the sheet');
  // 6. Escape key still closes sheets
  await page.click('.page [data-a=openData]'); await page.waitForTimeout(450); await page.keyboard.press('Escape'); await page.waitForTimeout(500); assert.strictEqual(await cnt(), 0); sameApp(); ok('Escape closes the top sheet');
  await page.click('.page [data-a=openData]'); await page.waitForTimeout(450); await back(); assert.strictEqual(await cnt(), 0); sameApp(); ok('sheet opened after Escape-close still obeys back');
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', String(e).slice(0, 500)); console.error('PAGE ERRORS', global.__t && global.__t.errors); try { global.__t.browser.close(); } catch (x) { } process.exit(1); });
