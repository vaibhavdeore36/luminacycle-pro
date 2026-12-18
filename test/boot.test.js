const { launch } = require('./pw.js');
(async () => {
  const t = await launch(); const { page } = t;
  await page.goto(t.url); await page.waitForTimeout(600);
  console.log('secure context:', await page.evaluate(() => window.isSecureContext), 'subtle:', await page.evaluate(() => !!(crypto && crypto.subtle)));
  await t.shot('01-welcome');
  await page.click('[data-a=obNext]'); await page.waitForTimeout(150); await t.shot('02-about');
  await page.fill('input[data-k=name]', 'Asha'); await page.click('[data-a=obNext]'); await page.click('[data-a=obMode][data-v=ttc]'); await page.click('[data-a=obNext]'); await page.waitForTimeout(150);
  const T = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 16); return d.toISOString().slice(0, 10); });
  await page.fill('input[data-k=last]', T); await page.dispatchEvent('input[data-k=last]', 'change'); await page.waitForTimeout(150); await t.shot('03-dates');
  await page.click('[data-a=obNext]'); await page.waitForTimeout(150); await t.shot('04-privacy');
  await page.click('[data-a=obFinish]'); await page.waitForTimeout(700); await t.shot('05-today');
  console.log('view text:', (await page.innerText('#view')).slice(0, 400).replace(/\n+/g, ' | '));
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
