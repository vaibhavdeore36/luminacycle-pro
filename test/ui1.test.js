const { launch } = require('./pw.js');
(async () => {
  const t = await launch(); const { page } = t;
  await page.goto(t.url); await page.waitForTimeout(400);
  await page.click('[data-a=obDemo]'); await page.waitForTimeout(800);
  const tabs = ['calendar', 'insights', 'more', 'today'];
  for (const tb of tabs) { await page.click(`[data-a=tab][data-t=${tb}]`); await page.waitForTimeout(350); }
  // insights subtabs
  await page.click('[data-a=tab][data-t=insights]');
  for (const v of ['overview', 'patterns', 'body', 'guide']) { await page.click(`[data-a=insTab][data-v=${v}]`); await page.waitForTimeout(350); await t.shot('20-ins-' + v); }
  // more → each sheet
  await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(300); await t.shot('21-more');
  for (const a of ['openProfiles', 'profEdit', 'openTracking', 'openReminders', 'openAppearance', 'openPrivacy', 'openPro', 'openAbout', 'openData', 'openReport']) {
    if (a === 'profEdit') { await page.click('[data-a=openProfiles]'); await page.waitForTimeout(300); await page.click('[data-a=profEdit]'); }
    else { if (!(await page.$(`[data-a=${a}]`))) { console.log('missing trigger', a); continue; } await page.click(`.page [data-a=${a}]`).catch(async () => { await page.evaluate(x => document.querySelector(`[data-a=${x}]`).click(), a); }); }
    await page.waitForTimeout(500); await t.shot('22-sheet-' + a);
    // close all sheets
    await page.evaluate(() => { const L = window.__LC; L.Sheet.closeAll(); }); await page.waitForTimeout(350);
  }
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
