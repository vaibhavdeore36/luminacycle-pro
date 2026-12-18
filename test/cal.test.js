const { launch } = require('./pw.js');
(async () => {
  const t = await launch(); const { page } = t;
  await page.goto(t.url); await page.waitForTimeout(400);
  // demo data through the UI
  await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
  await t.shot('10-today-demo');
  await page.click('[data-a=tab][data-t=calendar]'); await page.waitForTimeout(500); await t.shot('11-calendar');
  await page.click('[data-a=calMode][data-v=timeline]'); await page.waitForTimeout(700); await t.shot('12-timeline');
  await page.click('[data-a=tlCurve][data-k=progesterone]'); await page.click('[data-a=tlZoom][data-d="-1"]'); await page.waitForTimeout(400); await t.shot('13-timeline-zoom');
  // open a day sheet from calendar
  await page.click('[data-a=calMode][data-v=month]'); await page.waitForTimeout(300);
  await page.click('[data-a=openDay]'); await page.waitForTimeout(600); await t.shot('14-daysheet');
  await page.evaluate(() => document.querySelector('.sheet-body').scrollTo(0, 700)); await page.waitForTimeout(300); await t.shot('15-daysheet-scrolled');
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
