const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const openSec = async (page, id) => { const b = page.locator('[data-a=secTog][data-id=' + id + ']'); if ((await b.getAttribute('aria-expanded')) !== 'true') { await b.click(); await page.waitForTimeout(120); } };
(async () => {
  const { browser, page, errors, url, shot } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  // set up a profile directly, then drive the UI
  await page.evaluate(() => { const L = window.__LC; L.Store.addProfile({ name: 'Mira', stage: 'cycle', age: { v: 27, on: new Date().toISOString().slice(0, 10) }, days: {} }); L.Store.setSettings({ introSeen: true }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); });
  await page.waitForTimeout(300);
  // ---- medicine: add with dose, twice a day
  await page.evaluate(() => window.__LC.A.medAdd()); await page.waitForTimeout(400);
  await page.fill('[data-dk=name]', 'Metformin'); await page.fill('[data-dk=dose]', '500 mg'); await page.fill('[data-dk=amt]', '1 tablet');
  await page.selectOption('[data-dk=fr]', 'bd'); await page.waitForTimeout(150);
  ok(await page.locator('[data-dk="times.1"]').count() === 1, 'second dose time field appears for twice a day');
  await page.fill('[data-dk=purpose]', 'PCOS'); await page.fill('[data-dk=ingT]', 'Metformin 500 mg');
  await page.click('[data-a=drSave]'); await page.waitForTimeout(400);
  let P = await page.evaluate(() => window.__LC.Store.active());
  ok(P.meds.length === 1 && P.meds[0].name === 'Metformin' && P.meds[0].dose === '500 mg' && P.meds[0].amt === '1 tablet' && P.meds[0].fr === 'bd' && P.meds[0].times.length === 2 && P.meds[0].ing && P.meds[0].ing[0].s === 500, 'medicine saved with exact dose ' + JSON.stringify(P.meds[0]));
  // Today shows dose circles; tick first dose
  await page.waitForSelector('.dose'); const nDose = await page.locator('.dose').count(); ok(nDose === 2, 'two dose circles on Today (' + nDose + ')');
  await page.locator('.dose').first().click(); await page.waitForTimeout(250);
  P = await page.evaluate(() => window.__LC.Store.active()); const td = iso(0);
  ok(P.days[td] && P.days[td].meds && P.days[td].meds[P.meds[0].id] === 1, 'first dose ticked -> 1');
  await page.locator('.dose').nth(1).click(); await page.waitForTimeout(250);
  P = await page.evaluate(() => window.__LC.Store.active()); ok(P.days[td].meds[P.meds[0].id] === 2, 'second dose ticked -> 2');
  await page.locator('.dose').nth(1).click(); await page.waitForTimeout(250);
  P = await page.evaluate(() => window.__LC.Store.active()); ok(P.days[td].meds[P.meds[0].id] === 1, 'tap second again -> back to 1');
  // ---- life event via day sheet
  await page.evaluate(() => window.__LC.A.openToday()); await page.waitForTimeout(400);
  await openSec(page, 'note');
  await page.click('[data-a=evAdd]'); await page.waitForTimeout(350);
  await page.selectOption('[data-dk=ty]', 'fever'); await page.fill('[data-dk=t]', 'Fever with body ache'); await page.fill('[data-dk=x]', 'Started in the evening, took rest and fluids.');
  await page.click('[data-a=drV][data-dk=sv][data-v="2"]'); await page.waitForTimeout(100);
  await page.click('[data-a=drSave]'); await page.waitForTimeout(400);
  P = await page.evaluate(() => window.__LC.Store.active());
  ok(P.days[td].ev && P.days[td].ev.length === 1 && P.days[td].ev[0].ty === 'fever' && P.days[td].ev[0].sv === 2 && /rest and fluids/.test(P.days[td].ev[0].x), 'life event saved ' + JSON.stringify(P.days[td].ev));
  ok(await page.locator('.sheet-body >> text=Fever with body ache').first().isVisible(), 'event listed in day sheet');
  ok(await page.locator('text=Health life events').first().isVisible(), 'section renamed to Health life events');
  // ---- reading: BP
  await openSec(page, 'vit');
  await page.click('[data-a=vitAdd]'); await page.waitForTimeout(350);
  await page.fill('[data-dk=a]', '118'); await page.fill('[data-dk=b]', '76'); await page.fill('[data-dk=p]', '72'); await page.click('[data-a=drSave]'); await page.waitForTimeout(400);
  P = await page.evaluate(() => window.__LC.Store.active());
  ok(P.vit.length === 1 && P.vit[0].k === 'bp' && P.vit[0].a === 118 && P.vit[0].b === 76 && P.vit[0].p === 72 && P.vit[0].d === td, 'blood pressure saved ' + JSON.stringify(P.vit));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // ---- journey: pregnancy
  await page.evaluate(() => window.__LC.A.openJourney()); await page.waitForTimeout(400);
  await page.click('[data-a=drV][data-dk=stage][data-v=preg]'); await page.waitForTimeout(200);
  ok(await page.locator('text=Your pregnancy').first().isVisible(), 'pregnancy fields appear');
  const lmp = iso(-100); await page.fill('[data-dk="preg.lmp"]', lmp); await page.waitForTimeout(100);
  await page.click('[data-a=drM][data-dk=conds][data-v=gdm]'); await page.waitForTimeout(100);
  await page.click('[data-a=drSave]'); await page.waitForTimeout(500);
  P = await page.evaluate(() => window.__LC.Store.active());
  ok(P.stage === 'preg' && P.preg && P.preg.lmp === lmp && P.conds.includes('gdm'), 'journey saved: ' + JSON.stringify({ s: P.stage, p: P.preg, c: P.conds }));
  ok(await page.locator('text=Trimester').first().isVisible() && await page.locator('.ring-c b').first().innerText() === '14', 'Today shows pregnancy hero, week 14 (100 days)');
  await shot('v4b-today-preg');
  // day sheet is stage aware
  await page.evaluate(() => window.__LC.A.openToday()); await page.waitForTimeout(400);
  ok(await page.locator('.sheet-body >> text=Pregnancy log').first().isVisible(), 'pregnancy log section');
  ok(await page.locator('.sheet-body >> text=Bleeding or spotting').first().isVisible(), 'flow section reworded for pregnancy');
  await openSec(page, 'body');
  ok(await page.locator('.sheet-body >> text=Pregnancy test').first().isVisible() && await page.locator('.sheet-body >> text=More signs & tests').first().isVisible(), 'pregnancy: test visible, more signs reachable');
  await page.click('[data-a=bodyAll]'); await page.waitForTimeout(120);
  ok(await page.locator('.sheet-body >> text=Cervical mucus').first().isVisible(), 'mucus reachable in pregnancy via More signs');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  ok(errors.filter(e => !/accounts.google|agent-proxy|403/.test(e)).length === 0, 'no console errors: ' + errors.join(' | ').slice(0, 400));
  await browser.close();
  console.log(bad ? bad + ' FAILED of ' + n : 'V4B ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
