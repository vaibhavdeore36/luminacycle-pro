/* My body: BMI scales, waist/fat panels, body map, units, forms, goal planner, age/pregnancy guards */
const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, bmiScale: 'asia', units: { temp: 'C', weight: 'kg', length: 'cm' } }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, [prof, set]); await page.waitForTimeout(250); };
  const body = async () => { await page.evaluate(() => window.__LC.A.openBody()); await page.waitForTimeout(450); };
  const sb = () => page.locator('.sheet-body').first().innerText();
  const closeAll = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.keyboard.press('Escape'); await page.waitForTimeout(200); };
  const clickSheet = async sel => { try { await page.locator('.sheet-body ' + sel).first().click({ timeout: 6000 }); } catch (e) { console.log('CLICK FAILED', sel, 'sheets:', await page.locator('.sheet').count(), (await page.locator('.sheet-body').first().innerText()).slice(0, 120).replace(/\n/g, ' | ')); throw e; } await page.waitForTimeout(350); };
  const toastText = () => page.locator('.toast').allInnerTexts().then(a => a.join(' | '));
  const adult = { name: 'B', stage: 'cycle', age: { v: 30, on: iso(0) }, ht: 165, days: { [iso(-20)]: { weight: 64 }, [iso(-2)]: { weight: 60 } },
    meas: [{ d: iso(-30), waist: 84, hip: 100, neck: 32, bust: 92 }, { d: iso(-2), waist: 78, hip: 99, neck: 32, bust: 92 }] };
  /* Health tab entry */
  await setup(adult); await page.evaluate(() => { window.__LC.UI.tab = 'health'; window.__LC.render(); }); await page.waitForTimeout(300);
  ok(/60 kg · BMI 22\.0 · Healthy range/.test(await page.locator('#view').innerText()), 'Health tab row shows weight, BMI and category');
  await page.evaluate(() => { window.__LC.UI.tab = 'more'; window.__LC.render(); }); await page.waitForTimeout(250); ok(await page.locator('#view [data-a=openBody]').count() === 1, 'More tab has a My body row');
  /* BMI card */
  await body(); let t = await sb();
  ok(/22\.0/.test(t) && /Healthy range/.test(t) && /Body mass index/.test(t), 'BMI 22.0, healthy range');
  ok(/50\.4 to 62\.3 kg/.test(t), 'Asian scale healthy weight 50.4 to 62.3 kg');
  ok(/Source: WHO 2004 expert consultation on Asian populations/.test(t), 'source label shown');
  ok(await page.locator('.sheet-body .rb[role=img]').first().getAttribute('aria-label').then(a => /BMI 22\.0: Healthy range on the Asian scale/.test(a)), 'range bar has a text alternative');
  ok(/below 18\.5/.test(t) && /23 to 27\.4/.test(t) && /27\.5 or more/.test(t), 'ranges written out, not just coloured');
  ok(/BMI Prime/i.test(t) && /0\.88/.test(t) && /New BMI/i.test(t) && /22\.3/.test(t), 'BMI Prime and New BMI');
  await clickSheet('[data-a=setV][data-k=bmiScale][data-v=who]'); t = await sb();
  ok(/50\.4 to 67\.8 kg/.test(t) && /Source: WHO adult BMI classification/.test(t) && /18\.5 to 24\.9/.test(t), 'switching to the WHO scale changes the range, cut-offs and source');
  ok(await page.evaluate(() => window.__LC.Store.settings.bmiScale) === 'who', 'scale saved in settings');
  await clickSheet('[data-a=setV][data-k=bmiScale][data-v=asia]');
  /* waist and fat */
  t = await sb();
  ok(/Waist-to-height ratio/.test(t) && /0\.47/.test(t) && /Healthy range/.test(t) && /NICE guideline NG246/.test(t), 'waist-to-height 0.47 healthy, NICE source');
  ok(/Waist measurement/.test(t) && /78 cm/.test(t) && /Lower risk/.test(t) && /NHS/.test(t), 'waist 78 cm lower risk');
  ok(/Waist-to-hip ratio/.test(t) && /0\.79/.test(t) && /WHO \(2008\)/.test(t), 'waist-hip 0.79');
  ok(/US Navy method/.test(t) && /Relative Fat Mass/.test(t) && /BMI and age/.test(t) && /about 21 to 32 %/.test(t) && /Gallagher/.test(t), 'three body-fat estimates with the usual range for age 30');
  ok(await page.locator('.sheet-body .rb-m[data-t]').count() === 3, 'three labelled markers on the body-fat bar');
  ok(/Body shape from bust, waist and hips: \w/.test(t) && /says nothing about health or beauty/.test(t), 'shape described with a disclaimer');
  /* body map */
  ok(await page.locator('.sheet-body svg.bodymap').count() === 1, 'body map drawn');
  const map = await page.locator('.sheet-body svg.bodymap').innerHTML(); ok(/Waist 78 cm/.test(map) && /Lower risk \(under 80 cm\)/.test(map) && /Hips 99 cm/.test(map) && /Bust 92 cm/.test(map) && /stroke-dasharray/.test(map), 'map labels the measurements, colours by zone text, shows the earlier outline');
  ok(/isn’t an ideal/.test(t) && /Dashed outline/.test(t), 'map caption: not an ideal; dashed = earlier');
  const box = await page.locator('.sheet-body svg.bodymap').boundingBox(); ok(box.width > 200 && box.width <= 360 && box.height > 250, 'map size ' + Math.round(box.width) + 'x' + Math.round(box.height));
  await page.locator('.sheet-body svg.bodymap').scrollIntoViewIfNeeded(); await page.screenshot({ path: '/home/claude/lumina/shots/v43b-map.png' });
  /* charts */
  ok(await page.locator('.sheet-body svg[aria-label="Weight over time"]').count() === 1 && await page.locator('.sheet-body svg[aria-label="Waist over time"]').count() === 1, 'weight and waist charts');
  /* units */
  await closeAll(); await page.evaluate(() => window.__LC.Store.setSettings({ units: { temp: 'C', weight: 'lb', length: 'in' } }, true)); await body(); t = await sb();
  ok(/132\.3 lb/.test(t) && /30\.7 in/.test(t) && /Lower risk \(under 31\.5 in\)|below 31\.5 in/.test(t + map.replace(/<[^>]+>/g, ' ')) , 'pounds and inches: 132.3 lb, waist 30.7 in');
  ok(/5 ft 5 in/.test(t), 'height also shown in feet and inches');
  await closeAll(); await page.evaluate(() => window.__LC.Store.setSettings({ units: { temp: 'C', weight: 'kg', length: 'cm' } }, true));
  /* add measurements */
  await body(); await page.locator('.sheet-ft [data-a=measAdd]').first().click(); await page.waitForTimeout(400); ok(await page.locator('.sheet-body input[data-dk=wt]').count() === 1 && await page.locator('.sheet-body input[data-dk=waist]').count() === 1 && await page.locator('.sheet-body input[data-dk=ht]').count() === 0, 'form: weight and measurements; no height field because it is known');
  ok(/How to measure/.test(await page.locator('.sheet-body').last().innerText()) && /midpoint between your lowest rib/.test(await page.locator('.sheet-body details').last().textContent()), 'measuring guidance');
  await page.fill('.sheet-body input[data-dk=waist]', '5'); await page.click('[data-a=drSave]'); await page.waitForTimeout(300);
  ok(/Waist should be between 40 and 200 cm/.test(await toastText()), 'out-of-range waist refused: ' + (await toastText()));
  await page.fill('.sheet-body input[data-dk=waist]', ''); await page.click('[data-a=drSave]'); await page.waitForTimeout(300); ok(/Enter a weight or at least one measurement/.test(await toastText()), 'empty form refused');
  await page.fill('.sheet-body input[data-dk=wt]', '59.4'); await page.fill('.sheet-body input[data-dk=waist]', '76.5'); await page.click('[data-a=drSave]'); await page.waitForTimeout(500);
  const st = await page.evaluate(() => { const P = window.__LC.Store.active(), d = new Date().toISOString().slice(0, 10); return { w: (P.days[d] || {}).weight, m: P.meas.filter(m => m.d === d).map(m => m.waist), n: P.meas.length }; });
  ok(st.w === 59.4 && st.m[0] === 76.5 && st.n === 3, 'saved weight to the day log and a measurement entry ' + JSON.stringify(st));
  t = await sb(); ok(/59\.4 kg/.test(t) && /76\.5 cm/.test(t), 'sheet refreshed with the new numbers');
  /* edit and delete */
  await clickSheet('[data-a=measEdit]'); ok(await page.locator('.sheet-body input[data-dk=waist]').inputValue() === '76.5', 'edit form prefilled'); 
  await page.fill('.sheet-body input[data-dk=waist]', '77'); await page.click('[data-a=drSave]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__LC.Store.active().meas.length) === 3, 'editing the same date keeps one entry per date');
  await clickSheet('[data-a=measEdit]'); await page.click('[data-a=drDel]'); await page.waitForTimeout(300); await page.locator('.dlg button[type=submit]').click(); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__LC.Store.active().meas.length) === 2, 'entry deleted'); await closeAll();
  /* goal planner */
  await setup(adult); await body(); await clickSheet('[data-a=goalEdit]'); await page.waitForTimeout(200);
  ok(/Weight goal/.test(await page.locator('.sheet-body').last().innerText()) && await page.locator('.sheet-body input[data-dk=from]').inputValue() === '60', 'goal form opens with today’s weight as the start');
  await page.fill('.sheet-body input[data-dk=target]', '55'); await page.locator('.sheet-body input[data-dk=target]').press('Tab'); await page.waitForTimeout(250);
  let pv = await page.locator('#goal-prev').innerText(); ok(/5 kg to lose/.test(pv) && /0\.5 kg a week/.test(pv) && /about 10 weeks/.test(pv) && /8\.3 %/.test(pv) && /BMI would go from 22 to 20\.2/.test(pv) && /NHS/.test(pv), 'preview: 5 kg at 0.5/week = 10 weeks: ' + pv.replace(/\s+/g, ' ').slice(0, 220));
  await page.fill('.sheet-body input[data-dk=target]', '48'); await page.locator('.sheet-body input[data-dk=target]').press('Tab'); await page.waitForTimeout(250);
  pv = await page.locator('#goal-prev').innerText(); ok(/underweight/.test(pv) && /50\.4 kg/.test(pv), 'target below BMI 18.5 → refused with the lowest healthy weight: ' + pv.replace(/\s+/g, ' ').slice(0, 160));
  await page.click('[data-a=drSave]'); await page.waitForTimeout(300); ok(/underweight/i.test(await toastText()) && !(await page.evaluate(() => window.__LC.Store.active().wplan)), 'cannot save an underweight target');
  await page.fill('.sheet-body input[data-dk=target]', '55'); await page.fill('.sheet-body input[data-dk=pace]', '2'); await page.locator('.sheet-body input[data-dk=pace]').press('Tab'); await page.waitForTimeout(250);
  ok(/Faster than that needs a doctor/.test(await page.locator('#goal-prev').innerText()), 'pace over 1 kg a week → warning'); await page.click('[data-a=drSave]'); await page.waitForTimeout(300);
  ok(/Choose a pace between 0\.05 and 1 kg a week/.test(await toastText()) && !(await page.evaluate(() => window.__LC.Store.active().wplan)), 'pace over 1 kg a week cannot be saved: ' + (await toastText()).slice(0, 120));
  await page.fill('.sheet-body input[data-dk=pace]', '0.5'); await page.click('[data-a=drSave]'); await page.waitForTimeout(500);
  const wp = await page.evaluate(() => window.__LC.Store.active().wplan); ok(wp && wp.type === 'loss' && wp.from === 60 && wp.target === 55 && wp.pace === 0.5, 'goal saved ' + JSON.stringify(wp));
  t = await sb(); ok(/Lose 0\.5 kg\/week/.test(t) && /60 kg → 55 kg/.test(t) && /5 kg<\/b> to go|5 kg to go/.test(t) && /not medical advice/.test(t), 'goal card shows the plan');
  ok(await page.locator('.sheet-body .bar[role=img]').count() === 1, 'goal progress bar'); 
  /* gain plan guard */
  await clickSheet('[data-a=goalEdit]'); await page.click('.sheet-body [data-a=drV][data-dk=type][data-v=gain]'); await page.waitForTimeout(250);
  await page.fill('.sheet-body input[data-dk=from]', '45'); await page.fill('.sheet-body input[data-dk=target]', '70'); await page.fill('.sheet-body input[data-dk=pace]', '0.25'); await page.locator('.sheet-body input[data-dk=pace]').press('Tab'); await page.waitForTimeout(250);
  pv = await page.locator('#goal-prev').innerText(); ok(/above the healthy range/.test(pv) && /62\.3 kg/.test(pv), 'gain target above the healthy range refused: ' + pv.replace(/\s+/g, ' ').slice(0, 140));
  await page.fill('.sheet-body input[data-dk=target]', '52'); await page.locator('.sheet-body input[data-dk=target]').press('Tab'); await page.waitForTimeout(250);
  pv = await page.locator('#goal-prev').innerText(); ok(/7 kg to gain/.test(pv) && /about 28 weeks/.test(pv) && /no single safe pace for gaining/.test(pv), 'gain preview says there is no one safe pace: ' + pv.replace(/\s+/g, ' ').slice(0, 200));
  await page.screenshot({ path: '/home/claude/lumina/shots/v43b-goal.png' }); await closeAll();
  /* teen: numbers only */
  await setup({ name: 'Teen', stage: 'teen', age: { v: 15, on: iso(0) }, ht: 160, days: { [iso(-3)]: { weight: 48 } }, meas: [{ d: iso(-3), waist: 66, hip: 88 }] });
  await body(); t = await sb();
  ok(/18\.[78]/.test(t) && /growth charts/.test(t) && !/Healthy range|Underweight|Increased risk|BMI Prime|Waist and body fat|Lumi Body Map|Waist-to-height|Body-fat/.test(t), 'under 18: BMI number and a growth-chart note only');
  ok(/aren’t offered under 18/.test(t) && await page.locator('.sheet-body [data-a=goalEdit]').count() === 0, 'under 18: no weight goal');
  await page.locator('.sheet-ft [data-a=measAdd]').first().click(); await page.waitForTimeout(400); ok(await page.locator('.sheet-body input[data-dk=neck]').count() === 0 && await page.locator('.sheet-body input[data-dk=bust]').count() === 0 && await page.locator('.sheet-body input[data-dk=waist]').count() === 1, 'under 18: form limited to weight, height, waist and hips'); await closeAll();
  /* pregnancy and postpartum */
  await setup({ name: 'Pg', stage: 'preg', age: { v: 28, on: iso(0) }, ht: 160, preg: { m: 'lmp', lmp: iso(-120) }, days: { [iso(-3)]: { weight: 62 } } });
  await body(); t = await sb(); ok(/BMI ranges don’t apply during pregnancy/.test(t) && !/Waist and body fat|Healthy range/.test(t) && /aren’t offered during pregnancy/.test(t), 'pregnancy: no ranges, no goal');
  await closeAll();
  await setup({ name: 'Pp', stage: 'pp', age: { v: 28, on: iso(0) }, ht: 160, days: { [iso(-3)]: { weight: 62 } }, meas: [{ d: iso(-3), waist: 80 }] });
  await body(); t = await sb(); ok(/Healthy range/.test(t) && /postpartum or breastfeeding/.test(t) && await page.locator('.sheet-body [data-a=goalEdit]').count() === 0, 'postpartum: ranges shown but no weight goal'); await closeAll();
  /* age unknown */
  await setup({ name: 'NoAge', stage: 'cycle', ht: 160, days: { [iso(-3)]: { weight: 62 } } });
  await body(); t = await sb(); ok(/Add your age in My details/.test(t) && !/Healthy range|Underweight/.test(t), 'no age: number only and a prompt'); await closeAll();
  /* empty */
  await setup({ name: 'Empty', stage: 'cycle', age: { v: 30, on: iso(0) } }); await body(); t = await sb(); ok(/Start with your height and weight/.test(t) && await page.locator('.sheet-body [data-a=openDetails]').count() === 1, 'empty state invites height and weight'); 
  await clickSheet('[data-a=openDetails]'); await page.waitForTimeout(200); await closeAll();
  await page.evaluate(() => { window.__LC.Sheet.closeAll(); });
  /* layout at 320 and 360 for a full profile */
  for (const w of [320, 360]) {
    await page.setViewportSize({ width: w, height: 700 }); await setup(adult); await body(); await page.waitForTimeout(300);
    const ov = await page.evaluate(() => { const b = document.querySelector('.sheet-body'); return { sw: b.scrollWidth, cw: b.clientWidth, doc: document.documentElement.scrollWidth, iw: innerWidth }; });
    ok(ov.sw <= ov.cw + 1 && ov.doc <= ov.iw + 1, 'no horizontal overflow at ' + w + ' px ' + JSON.stringify(ov)); await closeAll();
  }
  ok(errors.filter(e => !/accounts.google|agent-proxy|403/.test(e)).length === 0, 'no console errors: ' + errors.join(' | ').slice(0, 300));
  await browser.close(); console.log(bad ? bad + ' FAILED of ' + n : 'V43b ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n')[0], (e.stack.match(/v43b.test.js:(\d+)/) || [])[0]); process.exit(1); });
