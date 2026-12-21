/* every stage / mode / condition renders its day-sheet extras and its handlers write to the day */
const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const openSec = async (page, id) => { const b = page.locator('[data-a=secTog][data-id=' + id + ']'); if (!(await b.count())) return false; if ((await b.getAttribute('aria-expanded')) !== 'true') { await b.click(); await page.waitForTimeout(100); } return true; };
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  const td = iso(0);
  const setup = async (prof) => { await page.evaluate(p => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, prof); await page.waitForTimeout(250); };
  const day = () => page.evaluate(t => { const p = window.__LC.Store.active(); return p.days[t] || {}; }, td);
  const open = async () => { await page.evaluate(() => window.__LC.A.openToday()); await page.waitForTimeout(350); };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); };
  const txt = async s => page.locator('.sheet-body >> text=' + s).first().isVisible().catch(() => false);

  // --- pregnancy: counters via steppers
  await setup({ name: 'P', stage: 'preg', preg: { m: 'lmp', lmp: iso(-130) }, days: {} }); await open();
  ok(await txt('Pregnancy log') && await txt('no “normal” number'), 'preg: log + NHS movements note');
  await page.click('[data-a=step][data-k=kick][data-d="1"]'); await page.click('[data-a=step][data-k=kick][data-d="1"]'); await page.waitForTimeout(200);
  let d = await day(); ok(d.x && d.x.kick === 2, 'preg: kick stepper -> 2 ' + JSON.stringify(d.x));
  await page.click('[data-a=step][data-k=kickMin][data-d="5"]'); await page.waitForTimeout(150); d = await day(); ok(d.x.kickMin === 5, 'preg: minutes step 5');
  await openSec(page, 'feel'); await page.click('[data-a=step][data-k=pain][data-d="1"]'); await page.waitForTimeout(150); d = await day(); ok(d.x.pain === 1, 'pain stepper');
  await page.click('[data-a=dxS][data-k=wellb][data-v="4"]'); await page.waitForTimeout(150); d = await day(); ok(d.x.wellb === 4, 'wellbeing 4');
  await page.click('[data-a=dFlow][data-v="2"]').catch(() => {}); await page.waitForTimeout(150);
  ok(await txt('Bleeding in pregnancy is not always serious'), 'preg: bleeding advice appears when flow logged');
  await close();
  // --- after birth: lochia + colour + bf
  await setup({ name: 'B', stage: 'pp', pp: { date: iso(-10), mode: 'vag' }, modes: { bf: { since: iso(-10) } }, days: {} }); await open();
  ok(await txt('Bleeding after birth (lochia)') && await txt('Breastfeeding') && await txt('Day 11 after birth'), 'pp: lochia, breastfeeding, day count');
  await page.click('[data-a=dxS][data-k=lochia][data-v="2"]'); await page.click('[data-a=dLc][data-v=pink]'); await page.click('[data-a=step][data-k=bf][data-d="1"]'); await page.waitForTimeout(250);
  d = await day(); ok(d.x.lochia === 2 && d.lc === 'pink' && d.x.bf === 1, 'pp: lochia/colour/feeds saved ' + JSON.stringify(d));
  await close();
  // --- perimenopause & menopause
  await setup({ name: 'M', stage: 'peri', days: {} }); await open();
  ok(await txt('Midlife log'), 'peri: midlife log'); await page.click('[data-a=step][data-k=hotN][data-d="1"]'); await page.click('[data-a=dxS][data-k=nsw][data-v="2"]'); await page.waitForTimeout(200);
  d = await day(); ok(d.x.hotN === 1 && d.x.nsw === 2, 'peri: hot flush + night sweats'); await close();
  await setup({ name: 'M2', stage: 'meno', days: {} }); await open();
  ok(await txt('Menopause log') && await txt('Any bleeding'), 'meno: log + bleeding section'); await close();
  const tab = await page.locator('.hero-empty >> text=Menopause').first().isVisible().catch(() => false); ok(tab, 'meno: Today shows menopause card');
  // --- PCOS, contraception, delay, ttc
  await setup({ name: 'C', stage: 'cycle', conds: ['pcos'], modes: { contra: { m: 'copc' }, delay: { med: 'Norethisterone', from: iso(-2), to: iso(3) } }, days: {} }); await open();
  ok(await txt('PCOS / PCOD (PMOS) log') && await txt('Contraception') && await txt('Period delay'), 'pcos/contra/delay sections');
  ok(await txt('days left including today') || await txt('left including today'), 'delay: countdown shown');
  await page.click('[data-a=dxS][data-k=acne][data-v="2"]'); await page.locator('[data-c=dxT][data-k=fast]').check(); ok(!(await page.locator('[data-c=dxT][data-k=ec]').count()), 'EC toggle hidden until unprotected intimacy is logged'); await openSec(page, 'sex'); await page.click('[data-a=dSex][data-v=unprotected]'); await page.waitForTimeout(250); await page.locator('[data-c=dxT][data-k=ec]').check(); await page.waitForTimeout(250);
  d = await day(); ok(d.x.acne === 2 && d.x.fast === 1 && d.x.ec === 1, 'pcos acne, fasting, emergency contraception saved ' + JSON.stringify(d.x));
  // symptom focus: PCOS-specific symptoms visible without "show all"
  await openSec(page, 'sym'); const pcosSym = await page.evaluate(() => { const L = window.__LC; return [...document.querySelectorAll('.sheet-body [data-a=dSym]')].map(b => b.dataset.id); });
  const expectF = await page.evaluate(() => window.__LC.C ? 0 : 0); ok(pcosSym.length >= 8, 'symptoms visible: ' + pcosSym.length);
  await page.click('[data-a=symAll]'); await page.waitForTimeout(150);
  const all = await page.evaluate(() => document.querySelectorAll('.sheet-body [data-a=dSym]').length); ok(all > pcosSym.length, 'show all symptoms reveals more (' + pcosSym.length + ' -> ' + all + ')');
  await close();
  // --- warning sign note
  await setup({ name: 'W', stage: 'pp', pp: { date: iso(-3) }, days: {} }); await open(); await page.click('[data-a=symAll]'); await page.waitForTimeout(150);
  const red = await page.evaluate(() => { const L = window.__LC; return ''; });
  const redId = await page.evaluate(() => { const b = [...document.querySelectorAll('.sheet-body [data-a=dSym]')].map(x => x.dataset.id); return b; });
  ok(redId.length > 20, 'many symptoms after show all (' + redId.length + ')');
  await close();
  ok(errors.filter(e => !/accounts.google|agent-proxy|403/.test(e)).length === 0, 'no console errors: ' + errors.join(' | ').slice(0, 400));
  await browser.close();
  console.log(bad ? bad + ' FAILED of ' + n : 'V4C ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
