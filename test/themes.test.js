// Theme / layout visual pass: light, amoled, accent colours, desktop rail, large text, plus console-error check.
const { launch } = require('./pw.js'); const assert = require('assert');
(async () => {
  const t = await launch({ scheme: 'light' }); const { page } = t; const L = fn => page.evaluate(fn);
  await page.goto(t.url); await page.waitForTimeout(400); await page.click('[data-a=obDemo]'); await page.waitForTimeout(1200);
  await page.evaluate(() => { document.querySelector('#toast').className = 'toast'; });
  // follows system (light) when theme=auto
  assert.strictEqual(await L(() => document.documentElement.dataset.theme), 'light'); console.log('  ✓ auto theme follows the system (light)');
  await t.shot('70-light-today');
  await page.evaluate(() => { const S = window.__LC.Store; S.setSettings({ theme: 'amoled', accent: 'teal' }); window.__LC.render(); }); await page.waitForTimeout(400); await t.shot('71-amoled-teal');
  assert.strictEqual(await L(() => document.documentElement.dataset.theme), 'amoled'); console.log('  ✓ amoled theme applies');
  await page.evaluate(() => { const S = window.__LC.Store; S.setSettings({ theme: 'light', accent: 'violet', textScale: 1.25 }); window.__LC.render(); }); await page.waitForTimeout(400); await t.shot('72-light-violet-large');
  await page.click('[data-a=tab][data-t=calendar]'); await page.waitForTimeout(500); await t.shot('73-light-calendar');
  await page.click('[data-a=tab][data-t=insights]'); await page.waitForTimeout(500); await t.shot('74-light-insights');
  console.log('  ERRORS (phone):', t.errors.length ? t.errors : 'none');
  await t.browser.close();
  // desktop / tablet
  const d = await launch({ viewport: { width: 1200, height: 820 }, mobile: false, scheme: 'dark', dpr: 1 }); const dp = d.page;
  await dp.goto(d.url); await dp.waitForTimeout(400); await dp.click('[data-a=obDemo]'); await dp.waitForTimeout(1200); await dp.evaluate(() => { document.querySelector('#toast').className = 'toast'; });
  await d.shot('75-desktop-today'); await dp.click('[data-a=tab][data-t=calendar]'); await dp.waitForTimeout(500); await d.shot('76-desktop-calendar');
  await dp.click('[data-a=tab][data-t=insights]'); await dp.waitForTimeout(500); await d.shot('77-desktop-insights');
  await dp.click('[data-a=tab][data-t=more]'); await dp.waitForTimeout(300); await dp.click('.page [data-a=openData]'); await dp.waitForTimeout(500); await d.shot('78-desktop-sheet');
  const sw = await dp.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth); assert(sw); console.log('  ✓ desktop: no horizontal scroll');
  console.log('  ERRORS (desktop):', d.errors.length ? d.errors : 'none');
  await d.browser.close();
})().catch(e => { console.error('FAIL', String(e).slice(0, 400)); process.exit(1); });
