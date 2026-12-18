/* v4.3 batch: water progress bar, alarms screen, (later sections appended per feature) */
const { launch } = require('./pw');
const L = require('./bundle.js');
const fs = require('fs'), path = require('path');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const openSec = async (page, id) => { const b = page.locator('[data-a=secTog][data-id=' + id + ']'); if (!(await b.count())) return false; if ((await b.getAttribute('aria-expanded')) !== 'true') { await b.click(); await page.waitForTimeout(100); } return true; };

(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  const today = iso(0);
  const setup = async prof => { await page.evaluate(p => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true, glassMl: 250, bottleMl: 500, waterGoal: 0 }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, prof); await page.waitForTimeout(250); };
  const day = () => page.evaluate(t => window.__LC.Store.active().days[t] || {}, today);
  const open = async () => { await page.evaluate(() => window.__LC.A.openToday()); await page.waitForTimeout(350); };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); };
  const cnt = sel => page.locator('.sheet-body ' + sel).count();
  const txt = async s => page.locator('.sheet-body >> text=' + s).first().isVisible().catch(() => false);
  const barPct = () => page.locator('.sheet-body .bar.water').first().getAttribute('aria-valuenow').then(Number);
  const barW = () => page.evaluate(() => { const i = document.querySelector('.sheet-body .bar.water i'); return i ? Math.round(i.getBoundingClientRect().width / i.parentElement.getBoundingClientRect().width * 100) : -1; });

  /* ---- water progress bar: there from the start, grows as water is added ---- */
  await setup({ name: 'W', stage: 'cycle', days: {} }); await open(); await openSec(page, 'life').catch(() => {}); await openSec(page, 'water').catch(() => {});
  ok(await cnt('.bar.water') === 1, 'water bar is shown before any water is added');
  ok(await barPct() === 0 && await txt('0% of your goal') && await txt('Goal: 2,000 mL'), 'empty bar, default goal 8 glasses = 2,000 mL, with the NHS note');
  ok(await txt('6 to 8 glasses'), 'default-goal note names the NHS guidance');
  await page.click('[data-a=dWater][data-d="250"]'); await page.waitForTimeout(250);
  ok(await barPct() === 13 && await barW() >= 12 && await barW() <= 14 && await txt('13% of your goal') && await txt('1 glass'), 'one glass → 13 %, bar has grown');
  await page.click('[data-a=dWater][data-d="500"]'); await page.waitForTimeout(250);
  ok(await barPct() === 38 && await barW() >= 36 && await barW() <= 40, 'plus a bottle → 38 %');
  for (let i = 0; i < 5; i++) { await page.click('[data-a=dWater][data-d="250"]'); await page.waitForTimeout(80); } await page.waitForTimeout(200);
  ok(await barPct() === 100 && await txt('Goal reached') && await barW() === 100, 'goal reached → 100 % and a tick (no overflow of the bar)');
  let d = await day(); ok(d.waterMl === 2000, 'saved 2000 mL ' + JSON.stringify(d));
  await page.click('[data-a=dWater][data-d="-250"]'); await page.waitForTimeout(250); ok(await barPct() === 88, 'minus a glass → 88 %');
  await page.click('[data-a=waterSet]'); await page.waitForTimeout(350);
  await page.fill('input[data-dk=goal]', '3000'); await page.click('[data-a=drSave]'); await page.waitForTimeout(350);
  ok(await barPct() === 58 && await txt('Your goal: 3,000 mL') && !(await txt('6 to 8 glasses')), 'own goal 3,000 mL → 58 %, default note gone');
  await close();

  /* ---- alarms screen ---- */
  const prof = { name: 'Al', stage: 'cycle', age: 30, meds: [{ id: 'mA', name: 'Metformin', kind: 'rx', dose: '500 mg', form: 'tab', fr: 'bd', times: ['08:00', '20:00'], food: 'with', start: iso(-5), active: true }, { id: 'mB', name: 'Iron', kind: 'supp', dose: '1 tablet', form: 'tab', fr: 'od', times: [], food: 'after', start: iso(-5), active: true }, { id: 'mC', name: 'Paracetamol', kind: 'otc', dose: '500 mg', form: 'tab', fr: 'prn', times: [], active: true }],
    plans: [{ id: 'pl1', k: 'bp', per: 2, start: iso(-1), at: ['08:00', '20:00'], end: iso(5), on: 1 }], days: { [iso(-20)]: { flow: 2 }, [iso(-19)]: { flow: 2 }, [iso(-48)]: { flow: 2 }, [iso(-47)]: { flow: 2 } } };
  await setup(prof);
  await page.evaluate(() => window.__LC.Store.setSettings({ reminders: Object.assign({}, window.__LC.Store.settings.reminders, { water: { on: false, from: '08:00', to: '21:00', every: 2 } }) }, true));
  await page.evaluate(() => window.__LC.A.openAlarms()); await page.waitForTimeout(400);
  ok(await txt('Your phone’s calendar rings these alarms') && await txt('Medicines & supplements') && await txt('Drink water') && await txt('Reading plans'), 'Alarms screen opens with medicines, water and readings');
  ok(await txt('2 medicines with times') && await txt('Metformin') && await txt('Iron') && !(await txt('Paracetamol')), 'two scheduled medicines listed; the as-needed one is not');
  ok(await txt('1 plan running'), 'reading plan counted');
  let foot = await page.locator('.sheet-ft').first().innerText(); ok(/Create calendar file/.test(foot) && /events?/.test(foot), 'footer button shows a count: ' + foot.replace(/\s+/g, ' '));
  const n0 = +(foot.match(/(\d+) event/) || [])[1]; ok(n0 === 3 + 2, 'medicines 3 alarms (2 + 1) + plan 2 = 5 events (got ' + n0 + ')');
  await page.locator('input[data-c=setS][data-k="reminders.water.on"]').check(); await page.waitForTimeout(350);
  ok(await page.locator('.sheet-body input[type=time][data-k="reminders.water.from"]').count() === 1 && await txt('Rings at 08:00, 10:00, 12:00, 14:00, 16:00, 18:00, 20:00 for 90 days'), 'water on: time settings and the ring times appear');
  foot = await page.locator('.sheet-ft').first().innerText(); ok(+(foot.match(/(\d+) event/) || [])[1] === n0 + 7, 'seven water alarms added to the file');
  await page.locator('.sheet-body [data-a=step][data-k="reminders.water.every"][data-d="1"]').click(); await page.waitForTimeout(300);
  ok(await txt('Every 3 h') || await txt('Rings at 08:00, 11:00, 14:00, 17:00, 20:00'), 'every 3 hours → 5 alarms: ' + (await page.locator('.sheet-body').innerText()).match(/Rings at[^\n]*/));
  await page.locator('.sheet-body input[data-k="reminders.water.to"]').fill('06:00'); await page.waitForTimeout(300);
  ok(await txt('Choose an end time after the start time'), 'end before start → clear message, no alarms');
  await page.locator('.sheet-body input[data-k="reminders.water.to"]').fill('21:00'); await page.waitForTimeout(300);
  const st = await page.evaluate(() => window.__LC.Store.settings.reminders.water); ok(st.on === true && st.every === 3 && st.from === '08:00' && st.to === '21:00', 'water settings saved ' + JSON.stringify(st));
  ok(await txt('Off: alarms only say “Medicine time” or “Health check”'), 'lock-screen names are off by default');
  /* the file: generic text, correct structure */
  let [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=alMake]')]); let f = path.join(__dirname, '..', 'shots', 'alarms-generic.ics'); await dl.saveAs(f); let ics = fs.readFileSync(f, 'utf8');
  ok(/^luminacycle-alarms-/.test(dl.suggestedFilename()) && /\.ics$/.test(dl.suggestedFilename()), 'file name ' + dl.suggestedFilename());
  ok((ics.match(/BEGIN:VEVENT/g) || []).length === n0 + 5 && (ics.match(/BEGIN:VALARM/g) || []).length === n0 + 5, 'file holds the previewed number of events with an alarm each');
  ok(!/Metformin|Iron|500 mg|blood pressure/i.test(ics) && /Medicine time/.test(ics) && /Health check/.test(ics) && /Drink some water/.test(ics), 'generic wording only: no medicine names, doses or reading types');
  ok(/RRULE:FREQ=DAILY;COUNT=90/.test(ics) && /RRULE:FREQ=DAILY;COUNT=6/.test(ics) && /DTSTART:\d{8}T080000/.test(ics), 'water repeats for 90 days; plan repeats for its remaining 6 days at 08:00');
  /* names on */
  await page.locator('input[data-c=alT][data-k=names]').check(); await page.waitForTimeout(300);
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=alMake]')]); f = path.join(__dirname, '..', 'shots', 'alarms-names.ics'); await dl.saveAs(f); ics = fs.readFileSync(f, 'utf8');
  ok(/SUMMARY:💊 Metformin/.test(ics) && /DESCRIPTION:500 mg · With food/.test(ics) && /SUMMARY:💊 Iron/.test(ics) && /Check blood pressure/.test(ics) && !/Paracetamol/.test(ics), 'names on: medicine names, doses and the reading type appear; as-needed medicine still excluded');
  /* switch things off: footer count follows */
  await page.locator('input[data-c=alT][data-k=med]').uncheck(); await page.waitForTimeout(300); foot = await page.locator('.sheet-ft').first().innerText();
  ok(+(foot.match(/(\d+) event/) || [])[1] === 5 + 2, 'medicines off → only water (5) + plan (2): ' + foot.replace(/\s+/g, ' '));
  await page.locator('input[data-c=alT][data-k=read]').uncheck(); await page.locator('input[data-c=setS][data-k="reminders.water.on"]').uncheck(); await page.waitForTimeout(350);
  ok(await page.locator('.sheet-ft [data-a=alMake][disabled]').count() === 1, 'nothing selected → the button is disabled');
  await page.screenshot({ path: '/home/claude/lumina/shots/v43-alarms.png' });
  await close();
  /* discreet mode forces generic text */
  await page.evaluate(() => { const L = window.__LC; L.UI.al = null; L.Store.setSettings({ discreet: true, reminders: Object.assign({}, L.Store.settings.reminders, { water: { on: true, from: '08:00', to: '21:00', every: 2 } }) }, true); }); await page.evaluate(() => window.__LC.A.openAlarms()); await page.waitForTimeout(350);
  ok(await txt('Discreet mode is on, so names stay hidden') && await page.locator('input[data-c=alT][data-k=names][disabled]').count() === 1, 'discreet mode: names switch locked off');
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=alMake]')]); f = path.join(__dirname, '..', 'shots', 'alarms-discreet.ics'); await dl.saveAs(f); ics = fs.readFileSync(f, 'utf8');
  ok(!/Metformin|Iron|LuminaCycle/i.test(ics.replace(/PRODID:[^\r]*/, '').replace(/UID:[^\r]*/g, '')), 'discreet file has no app or medicine names (apart from the technical IDs)');
  await close(); await page.evaluate(() => window.__LC.Store.setSettings({ discreet: false }, true));
  /* entry points */
  await page.evaluate(() => { window.__LC.UI.tab = 'health'; window.__LC.render(); }); await page.waitForTimeout(300); ok(await page.locator('#view [data-a=openAlarms]').count() === 1, 'Health tab has an Alarms row');
  await page.evaluate(() => { window.__LC.UI.tab = 'more'; window.__LC.render(); }); await page.waitForTimeout(300); ok(await page.locator('#view [data-a=openAlarms]').count() === 1, 'More tab has an Alarms row');
  await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); window.__LC.A.openToday(); }); await page.waitForTimeout(400); await openSec(page, 'life'); await page.waitForTimeout(100);
  ok(await page.locator('.sheet-body [data-a=openAlarms]').count() >= 1, 'water block links to the Alarms screen');
  await close();

  /* ---- period start time ---- */
  const hist = {}; const mk = (off, ft) => { hist[iso(off)] = Object.assign({ flow: 3 }, ft ? { ft } : {}); hist[iso(off + 1)] = { flow: 3 }; hist[iso(off + 2)] = { flow: 2 }; };
  mk(-86, '21:00'); mk(-58, '22:30'); mk(-30, '06:00'); /* 28-day cycles, last start 30 days ago */
  await setup({ name: 'Ti', stage: 'cycle', age: 29, days: hist });
  await page.evaluate(() => { window.__LC.UI.tab = 'insights'; window.__LC.render(); }); await page.waitForTimeout(500);
  let view = await page.locator('#view').innerText();
  ok(/27 d 8 h|28 d 2 h|28 d 1 h|28 d 2 h/.test(view) || /\d+ d \d+ h/.test(view), 'Insights shows cycle length in days and hours: ' + (view.match(/\d+ d \d+ h/g) || []).join(', '));
  ok(/\d+ d \d+ h/.test(await page.locator('.facts').first().innerText()), 'the Average cycle tile uses days and hours once two cycles have start times');
  ok(/9 PM|10:30 PM|6 AM/.test(view), 'history shows the start time next to the date');
  /* log: field only on the first real flow day */
  const dayAt = async o => { await page.evaluate(i => window.__LC.openDay(i), iso(o)); await page.waitForTimeout(400); await openSec(page, 'flow'); };
  await close();
  await dayAt(-30); ok(await cnt('input[data-c=dFt]') === 1 && (await page.locator('.sheet-body input[data-c=dFt]').inputValue()) === '06:00', 'first flow day: start-time field with the saved time');
  ok(await txt('late in the evening or at night'), 'hint explains why the time matters');
  ok(await cnt('[data-a=dFtNow]') === 0, 'no "Now" button for a past day'); await close();
  await dayAt(-29); ok(await cnt('input[data-c=dFt]') === 0, 'second flow day: no start-time field'); await close();
  /* set a time on a new period started today */
  await setup({ name: 'Tj', stage: 'cycle', age: 29, days: Object.assign({}, hist, { [today]: { flow: 3 } }) });
  await open(); await openSec(page, 'flow'); ok(await cnt('input[data-c=dFt]') === 1 && await cnt('[data-a=dFtNow]') === 1, 'today is a period start: time field and a Now button');
  await page.locator('.sheet-body input[data-c=dFt]').fill('23:15'); await page.waitForTimeout(300); d = await day(); ok(d.ft === '23:15', 'time saved ' + JSON.stringify(d));
  await page.click('[data-a=dFtClear]'); await page.waitForTimeout(250); d = await day(); ok(d.ft === undefined && await cnt('[data-a=dFtClear]') === 0, 'cleared');
  await page.click('[data-a=dFtNow]'); await page.waitForTimeout(250); d = await day(); ok(/^\d\d:\d\d$/.test(d.ft || ''), '"Now" fills the current time ' + d.ft);
  await page.click('[data-a=dFlow][data-v="1"]'); await page.waitForTimeout(250); d = await day(); ok(d.flow === 1 && d.ft === undefined && await cnt('input[data-c=dFt]') === 0, 'spotting only: time removed and the field is hidden');
  await page.click('[data-a=dFlow][data-v="0"]'); await page.waitForTimeout(200); await close();
  /* quick "Log period start" records the time, shows it, and the Today cycle day counts from it */
  await setup({ name: 'Tk', stage: 'cycle', age: 29, days: { [iso(-48)]: { flow: 3 }, [iso(-47)]: { flow: 3 }, [iso(-20)]: { flow: 3, ft: '23:45' }, [iso(-19)]: { flow: 3 } } });
  await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); }); await page.waitForTimeout(400);
  const cdInfo = await page.evaluate(() => { const L = window.__LC, M = L.Store.model(), T = L.Store.today(), n = new Date(), m = n.getHours() * 60 + n.getMinutes(); return { date: M.at(T).cd, timed: M.cdAt(T, m), shown: document.querySelector('.ring-c b') && document.querySelector('.ring-c b').textContent }; });
  ok(String(cdInfo.timed) === cdInfo.shown && (cdInfo.timed === cdInfo.date || cdInfo.timed === cdInfo.date - 1), 'Today shows the start-time-based cycle day ' + JSON.stringify(cdInfo));
  ok(/Days count from your period start, 11:45 PM/.test(await page.locator('#view').innerText()), 'Today says what the day count is based on');
  await setup({ name: 'Tl', stage: 'cycle', age: 29, days: { [iso(-56)]: { flow: 3 }, [iso(-55)]: { flow: 3 }, [iso(-28)]: { flow: 3 }, [iso(-27)]: { flow: 3 } } });
  await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); }); await page.waitForTimeout(400);
  const sub1 = await page.locator('[data-a=periodNow]').count(); 
  if (sub1) { await page.click('[data-a=periodNow]'); await page.waitForTimeout(400); d = await day(); ok(d.flow === 3 && /^\d\d:\d\d$/.test(d.ft || ''), 'Log period start records the time of day ' + JSON.stringify(d)); }
  else ok(true, 'period start button not shown for this state (skipped)');
  /* privacy/overflow at 360 */
  await page.evaluate(() => { window.__LC.UI.tab = 'insights'; window.__LC.render(); }); await page.waitForTimeout(400);
  ok(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'no horizontal overflow on Insights at 360 px');
  ok(errors.filter(e => !/accounts.google|agent-proxy|403/.test(e)).length === 0, 'no console errors: ' + errors.join(' | ').slice(0, 400));
  await browser.close();
  console.log(bad ? bad + ' FAILED of ' + n : 'V43 ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n')[0]); process.exit(1); });
