/* v4.1 smart logging: intimacy details hidden until chosen, exact mL, drink entries, one log per condition */
const { launch } = require('./pw');
const L = require('./bundle.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const openSec = async (page, id) => { const b = page.locator('[data-a=secTog][data-id=' + id + ']'); if (!(await b.count())) return false; if ((await b.getAttribute('aria-expanded')) !== 'true') { await b.click(); await page.waitForTimeout(100); } return true; };

/* ---- pure: sanitiser, formulas, CSV round trip ---- */
(async () => {
  const c1 = L.cleanDay({ water: 4 }); ok(c1 && c1.waterMl === 1000 && c1.water === undefined, 'older glasses → 1000 mL');
  ok(L.cleanDay({ waterMl: 99999 }).waterMl === 20000, 'water capped at 20 L');
  const c2 = L.cleanDay({ drk: [{ k: 'beer', ml: 330, abv: 5 }, { k: '__proto__', ml: 1, abv: 1 }, 'x', { k: 'wine', ml: 'a', abv: 12 }, { k: 'spirit', ml: 60, abv: 40 }], caf: [{ k: 'tea', ml: 150 }, { k: 'zzz', ml: 100 }], tbc: [{ k: 'bidi', n: 5 }, { k: 'cig', n: 0 }] });
  ok(c2.drk.length === 2 && c2.drk[1].k === 'spirit' && c2.caf.length === 1 && c2.tbc.length === 1 && c2.tbc[0].n === 5, 'lists keep only valid entries ' + JSON.stringify(c2));
  ok(L.alcG({ ml: 500, abv: 5 }) === 19.7 && L.alcG({ ml: 60, abv: 40 }) === 18.9 && L.alcG({ ml: 250, abv: 13.5 }) === 26.6, 'pure alcohol grams (ml × abv × 0.789)');
  ok(L.cleanDay({ exMin: 30, exType: 'walk', exInt: 2 }).exInt === 2 && L.cleanDay({ exType: 'walk', exInt: 2 }) && !L.cleanDay({ exType: 'walk', exInt: 2 }).exInt, 'intensity only with minutes');
  const x = L.cleanDay({ x: { mTrig: 10, eLoc: 63, mig: 2, migH: 5, pdLow: 3, palp: 1, junk: 5, hypoN: 99 } }).x;
  ok(x.mTrig === 10 && x.eLoc === 63 && x.mig === 2 && x.migH === 5 && x.pdLow === 3 && x.palp === 1 && x.junk === undefined && x.hypoN === 10, 'condition keys kept, unknown dropped, capped ' + JSON.stringify(x));
  ok(!L.COND.heart && L.CONDS.length === 10, 'no heart condition: ten condition logs');
  const td = '2026-12-10';
  const p = L.cleanProfile({ id: 'p1', name: 'T', conds: ['htn', 'migraine'], days: { [td]: { waterMl: 1750, drk: [{ k: 'beer', ml: 500, abv: 5 }], caf: [{ k: 'coffee', ml: 150 }], tbc: [{ k: 'bidi', n: 3 }], exType: 'walk', exMin: 40, exInt: 2, x: { mTrig: 10, palp: 2 } } } });
  const csv = L.IO.csvDays(p); ok(/water_ml/.test(csv) && /beer:500:5/.test(csv) && /coffee:150/.test(csv) && /bidi:3/.test(csv), 'csv has mL, drinks, tobacco');
  const nrm = await L.IO.normalise(L.IO.detect(csv, 'x.csv')); const q = nrm.profiles[0].days[td];
  ok(q && q.waterMl === 1750 && q.drk[0].ml === 500 && q.drk[0].abv === 5 && q.caf[0].k === 'coffee' && q.tbc[0].n === 3 && q.exInt === 2 && q.x.mTrig === 10, 'csv round trip ' + JSON.stringify(q));
  const old = 'date,water_glasses\r\n2026-12-01,6\r\n'; const o2 = await L.IO.normalise(L.IO.detect(old, 'o.csv')); ok(o2.profiles[0].days['2026-12-01'].waterMl === 1500, 'old csv glasses → mL');

  /* ---- browser ---- */
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  const today = iso(0);
  const setup = async prof => { await page.evaluate(p => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true, glassMl: 250, bottleMl: 500, waterGoal: 0 }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, prof); await page.waitForTimeout(250); };
  const day = () => page.evaluate(t => window.__LC.Store.active().days[t] || {}, today);
  const open = async () => { await page.evaluate(() => window.__LC.A.openToday()); await page.waitForTimeout(350); };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); };
  const cnt = sel => page.locator('.sheet-body ' + sel).count();
  const txt = async s => page.locator('.sheet-body >> text=' + s).first().isVisible().catch(() => false);

  /* intimacy: None / Protected / Unprotected; desire always visible; details only after Protected or Unprotected */
  await setup({ name: 'A', stage: 'cycle', days: {} }); await open(); await openSec(page, 'sex');
  ok(await cnt('[data-a=dSex]') === 3 && (await page.locator('.sheet-body [data-a=dSex]').allTextContents()).map(x => x.trim()).join('|') === 'None|Protected|Unprotected', 'intimacy: only None, Protected, Unprotected');
  ok(await cnt('input[data-k=desire]') === 1, 'desire slider is visible even when intimacy is None');
  ok(await cnt('[data-a=dSym][data-id=painsex]') === 0 && await cnt('[data-a=dSym][data-id=libido]') === 0 && await cnt('[data-a=dxS][data-k=pm]') === 0 && await cnt('[data-c=dxT][data-k=slip]') === 0, 'None: no intimate-health chips, no method, no slipped option');
  ok(await txt('Choose Protected or Unprotected to add more details'), 'None: hint about adding details');
  await page.evaluate(() => { const el = document.querySelector('.sheet-body input[data-k=desire]'); el.value = 70; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }); await page.waitForTimeout(250);
  let d = await day(); ok(d.desire === 70 && !d.sex, 'desire saved while intimacy is None ' + JSON.stringify(d));
  await page.click('[data-a=symAll]'); await page.waitForTimeout(150);
  ok(await cnt('[data-a=dSym][data-id=painsex]') === 0 && await cnt('[data-a=dSym][data-id=postcoital]') === 0 && await cnt('[data-a=dSym]') > 20, 'intimate symptoms stay out of the symptom list even with "show all"');
  await page.click('[data-a=symAll]'); await page.waitForTimeout(100);
  await openSec(page, 'feel'); ok(await cnt('input[data-k=desire]') === 1, 'desire slider is only under Intimacy, not under "How you feel"');
  await page.click('[data-a=dSex][data-v=protected]'); await page.waitForTimeout(250);
  ok(await cnt('input[data-k=desire]') === 1 && await cnt('[data-a=dSym][data-id=painsex]') === 1 && await cnt('[data-a=dSym][data-id=postcoital]') === 1 && await cnt('[data-a=dSym][data-id=libido]') === 1, 'protected: desire and intimate-health chips appear');
  ok(await cnt('[data-a=dxS][data-k=pm]') === 0 && await cnt('[data-c=dxT][data-k=slip]') === 0 && !(await txt('Protection used')) && !(await txt('Female condom')), 'protected: no method list and no slipped/broke option');
  ok(!(await txt('emergency contraception')), 'protected: no emergency-contraception note');
  await page.click('[data-a=dSex][data-v=unprotected]'); await page.waitForTimeout(250);
  ok(await txt('emergency contraception') && await cnt('[data-c=dxT][data-k=slip]') === 0, 'unprotected: emergency-contraception information and still no slipped option');
  d = await day(); ok(d.sex === 'unprotected' && d.desire === 70 && !(d.x && ('pm' in d.x || 'slip' in d.x)), 'saved ' + JSON.stringify(d));
  await page.click('[data-a=dSym][data-id=postcoital]'); await page.waitForTimeout(200); ok(await txt('Bleeding after sex should be checked'), 'bleeding after sex → check-up note');
  await page.click('[data-a=dSym][data-id=postcoital]'); await page.click('[data-a=dSym][data-id=postcoital]'); await page.click('[data-a=dSym][data-id=postcoital]'); await page.waitForTimeout(150);
  await page.click('[data-a=dSex][data-v=""]'); await page.waitForTimeout(250);
  ok(await cnt('input[data-k=desire]') === 1, 'None again: desire stays visible');
  await close();
  await setup({ name: 'B', stage: 'cycle', days: {} }); await open(); await openSec(page, 'sex'); await page.click('[data-a=dSex][data-v=protected]'); await page.waitForTimeout(200); await page.click('[data-a=dSex][data-v=""]'); await page.waitForTimeout(250);
  ok(await cnt('[data-a=dSym][data-id=painsex]') === 0 && await cnt('input[data-k=desire]') === 1 && await txt('Choose Protected or Unprotected'), 'protected → None with no details: details hidden again, desire still there'); await close();
  await setup({ name: 'C', stage: 'cycle', track: { intimacy: false }, days: {} }); await open(); ok(await cnt('[data-id=sex]') === 0, 'intimacy tracking off → no section'); await close();
  /* emergency contraception only after unprotected sex or a slip in the last few days */
  await setup({ name: 'D', stage: 'cycle', modes: { contra: { m: 'copc' } }, days: { [iso(-1)]: { sex: 'protected' } } }); await open(); ok(await cnt('[data-c=dxT][data-k=ec]') === 0, 'EC toggle hidden after protected intimacy'); await close();
  await setup({ name: 'E', stage: 'cycle', modes: { contra: { m: 'copc' } }, days: { [iso(-2)]: { sex: 'unprotected' } } }); await open(); ok(await cnt('[data-c=dxT][data-k=ec]') === 1, 'EC toggle offered two days after unprotected sex'); await close();
  await setup({ name: 'F', stage: 'cycle', modes: { contra: { m: 'copc' } }, days: { [iso(-9)]: { sex: 'unprotected' } } }); await open(); ok(await cnt('[data-c=dxT][data-k=ec]') === 0, 'EC toggle gone after 9 days'); await close();

  /* the desire forecast follows the same rule: hidden for under-18s and when intimacy tracking is off */
  const hist = {}; [-70, -69, -68, -42, -41, -40, -14, -13, -12].forEach(o => { hist[iso(o)] = { flow: 2 }; });
  await setup({ name: 'Ad', stage: 'cycle', age: { v: 30, on: today }, days: hist }); ok(await page.locator('.gcell').count() === 3, 'adult: three forecast gauges');
  await setup({ name: 'Te', stage: 'teen', age: { v: 15, on: today }, days: hist }); ok(await page.locator('.gcell').count() === 2, 'age 15: no desire gauge');
  await setup({ name: 'Of', stage: 'cycle', age: { v: 30, on: today }, track: { intimacy: false }, days: hist }); ok(await page.locator('.gcell').count() === 2, 'intimacy tracking off: no desire gauge');

  /* water in mL */
  await setup({ name: 'W', stage: 'cycle', days: {} }); await open(); await openSec(page, 'life');
  ok(await txt('0 mL'), 'water starts at 0 mL');
  await page.click('[data-a=dWater][data-d="250"]'); await page.click('[data-a=dWater][data-d="500"]'); await page.waitForTimeout(200);
  d = await day(); ok(d.waterMl === 750 && await txt('750 mL'), 'glass + bottle = 750 mL');
  await page.click('[data-a=dWater][data-d="-250"]'); await page.waitForTimeout(200); d = await day(); ok(d.waterMl === 500, 'minus a glass = 500 mL');
  await page.click('[data-a=waterSet]'); await page.waitForTimeout(300);
  await page.fill('input[data-dk=ml]', '1200'); await page.fill('input[data-dk=g]', '200'); await page.fill('input[data-dk=b]', '750'); await page.fill('input[data-dk=goal]', '2000'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  d = await day(); const S = await page.evaluate(() => window.__LC.Store.settings);
  ok(d.waterMl === 1200 && S.glassMl === 200 && S.bottleMl === 750 && S.waterGoal === 2000, 'exact amount, glass, bottle and goal saved ' + JSON.stringify([d.waterMl, S.glassMl, S.bottleMl, S.waterGoal]));
  ok(await txt('+ Glass 200 mL') && await txt('+ Bottle 750 mL') && await txt('Your goal: 2,000 mL'), 'buttons and goal use the new sizes');
  ok(await page.locator('.sheet-body .bar[aria-valuenow="60"]').count() === 1, 'goal bar at 60%');
  await page.click('[data-a=dClear][data-k=waterMl]'); await page.waitForTimeout(200); d = await day(); ok(d.waterMl === undefined, 'clear water');

  /* alcohol, caffeine, tobacco, exercise intensity */
  await page.click('[data-a=intakeAdd][data-g=drk]'); await page.waitForTimeout(300);
  ok(await page.locator('input[data-dk=ml]').inputValue() === '330' && await page.locator('input[data-dk=abv]').inputValue() === '5', 'beer defaults 330 mL, 5%');
  await page.click('[data-a=drV][data-dk=k][data-v=wine]'); await page.waitForTimeout(250);
  ok(await page.locator('input[data-dk=ml]').inputValue() === '150' && await page.locator('input[data-dk=abv]').inputValue() === '12', 'choosing wine fills 150 mL, 12%');
  await page.click('[data-a=drV][data-dk=ml][data-v="250"]'); await page.waitForTimeout(200); await page.fill('input[data-dk=abv]', '13.5'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  d = await day(); ok(d.drk && d.drk.length === 1 && d.drk[0].k === 'wine' && d.drk[0].ml === 250 && d.drk[0].abv === 13.5, 'wine saved ' + JSON.stringify(d.drk));
  ok(await txt('250 mL · 13.5% alcohol · 26.6 g pure alcohol') && await txt('Total 250 mL · 26.6 g pure alcohol'), 'entry and total show mL, strength and grams');
  ok(!(await txt('safest approach is not to drink alcohol')), 'no pregnancy note when not pregnant');
  await page.click('[data-a=intakeAdd][data-g=drk]'); await page.waitForTimeout(300); await page.fill('input[data-dk=ml]', '5'); await page.click('[data-a=drSave]'); await page.waitForTimeout(200);
  ok(await txt('Enter the amount in mL') || await page.locator('.toast').first().isVisible().catch(() => false), 'too-small amount is refused'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  await page.click('[data-a=intakeAdd][data-g=caf]'); await page.waitForTimeout(300); await page.click('[data-a=drV][data-dk=k][data-v=coffee]'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  d = await day(); ok(d.caf && d.caf[0].k === 'coffee' && d.caf[0].ml === 150, 'coffee 150 mL saved');
  await page.click('[data-a=intakeAdd][data-g=tbc]'); await page.waitForTimeout(300); await page.click('[data-a=drV][data-dk=k][data-v=bidi]'); await page.fill('input[data-dk=n]', '4'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  d = await day(); ok(d.tbc && d.tbc[0].k === 'bidi' && d.tbc[0].n === 4 && await txt('4 bidis'), 'bidis counted with its unit');
  await page.click('[data-a=dEx][data-id=walk]'); await page.waitForTimeout(200); await page.click('[data-a=dExI][data-v="2"]'); await page.waitForTimeout(200);
  d = await day(); ok(d.exType === 'walk' && d.exMin === 30 && d.exInt === 2, 'exercise: type, minutes, intensity');
  ok(await txt('Sleep') && await page.locator('.sheet-body .step small:text("minutes")').count() >= 1 && await page.locator('.sheet-body .step small:text("hours")').count() === 0, 'units shown on steppers');
  await page.click('[data-a=intakeEdit][data-g=drk][data-n="0"]'); await page.waitForTimeout(300); await page.click('[data-a=drDel]'); await page.waitForTimeout(300);
  await page.click('.dlg button[type=submit]'); await page.waitForTimeout(450);
  d = await day(); ok(!d.drk, 'delete a drink entry');
  await close();
  /* pregnancy notes (NHS) */
  await setup({ name: 'G', stage: 'preg', preg: { m: 'lmp', lmp: iso(-100) }, days: { [today]: { drk: [{ k: 'beer', ml: 330, abv: 5 }], caf: [{ k: 'tea', ml: 150 }] } } }); await open(); await openSec(page, 'life');
  ok(await txt('safest approach is not to drink alcohol at all') && await txt('200 mg a day or less') && await txt('Source: NHS'), 'pregnancy: alcohol and caffeine notes with source');
  await close();

  /* one log per condition */
  const conds = ['pcos', 'thyroid', 'diabetes', 'htn', 'anemia', 'endo', 'fibroid', 'migraine', 'pmdd', 'gdm'];
  await setup({ name: 'K', stage: 'cycle', conds, days: {} }); await open();
  const heads = ['PCOS / PCOD (PMOS) log', 'Thyroid log', 'Diabetes log', 'Blood pressure log', 'Iron & anaemia log', 'Endometriosis log', 'Fibroids log', 'Migraine log', 'PMS / PMDD daily ratings', 'Gestational diabetes log'];
  for (const h of heads) ok(await txt(h), 'section: ' + h);
  await page.click('[data-a=dxS][data-k=hairL][data-v="2"]'); await page.click('[data-a=dxS][data-k=pdLow][data-v="3"]'); await page.click('[data-a=dxS][data-k=fPress][data-v="1"]'); await page.click('[data-a=dxM][data-k=mTrig][data-b="2"]'); await page.click('[data-a=dxM][data-k=mTrig][data-b="8"]'); await page.click('[data-a=dxM][data-k=eLoc][data-b="1"]'); await page.waitForTimeout(250);
  d = await day(); ok(d.x.hairL === 2 && d.x.pdLow === 3 && d.x.fPress === 1 && d.x.mTrig === 10 && d.x.eLoc === 1, 'fields saved ' + JSON.stringify(d.x));
  await page.click('[data-a=dxM][data-k=mTrig][data-b="2"]'); await page.waitForTimeout(150); d = await day(); ok(d.x.mTrig === 8, 'toggle a trigger off');
  ok(await txt('Tele-MANAS 14416'), 'PMDD log shows the helpline');
  ok(!(await txt('Heart log')) && !(await txt('Chest pain or tightness')), 'no heart log any more');
  /* readings from the condition logs */
  await page.locator('[data-a=vitAddK][data-k=glu]').first().click(); await page.waitForTimeout(350);
  ok(await page.locator('input[data-dk=a]').count() === 1 && await txt('When was it taken?'), 'blood-sugar form opens already set to sugar');
  await page.fill('input[data-dk=a]', '110'); await page.click('[data-a=drV][data-dk=c][data-v=fasting]'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  const vit = await page.evaluate(() => window.__LC.Store.active().vit); ok(vit.length === 1 && vit[0].k === 'glu' && vit[0].a === 110 && vit[0].c === 'fasting', 'sugar reading saved ' + JSON.stringify(vit));
  ok(await txt('110 mg/dL'), 'reading listed under the diabetes log');
  await page.locator('[data-a=vitAddK][data-k=bp]').first().click(); await page.waitForTimeout(350);
  await page.fill('input[data-dk=a]', '128'); await page.fill('input[data-dk=b]', '82'); await page.fill('input[data-dk=p]', '74'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  ok((await page.evaluate(() => window.__LC.Store.active().vit)).some(v => v.k === 'bp' && v.a === 128 && v.b === 82 && v.p === 74), 'BP + pulse saved from the blood pressure log');
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('.sheet')].some(s => s.scrollWidth > s.clientWidth + 1)); ok(!over, 'no horizontal overflow at 360 px with 10 condition logs');
  await page.screenshot({ path: '/home/claude/lumina/shots/v41-conds.png' });
  await close();
  ok(errors.filter(e => !/accounts.google|agent-proxy|403/.test(e)).length === 0, 'no console errors: ' + errors.join(' | ').slice(0, 400));
  await browser.close();
  console.log(bad ? bad + ' FAILED of ' + n : 'V41 ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', String(e).slice(0, 400)); process.exit(1); });
