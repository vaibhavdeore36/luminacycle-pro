/* Prescriptions: set a course once (medicine, dose, times a day, days), then only tick each dose.
   Part A: engine rules in Node. Part B: the screens in a browser. */
const g = require('./bundle.js');
const { Meds, cleanMed, cleanDay, FQ, dnOf, isoOf } = g;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL: ' + m); } };

/* ---------- A. engine ---------- */
const m0 = { id: 'mA', name: 'Amoxicillin', kind: 'rx', fr: 'tds', times: ['08:00', '14:00', '20:00'], start: '2026-12-20', end: '2026-12-24', rx: 'r1', rxn: 'Dr Rao · Dec 20', ot: 60 };
const c0 = cleanMed(m0);
ok(c0 && c0.rx === 'r1' && c0.rxn === 'Dr Rao · Dec 20' && c0.end === '2026-12-24', 'a prescription keeps its group and last day');
ok(!cleanMed(Object.assign({}, m0, { rx: 'a b' })).rx, 'an unsafe group id is dropped');
ok(cleanMed(Object.assign({}, m0, { ot: 30 })).ot === 30 && cleanMed(m0).ot === undefined && cleanMed(Object.assign({}, m0, { ot: 7 })).ot === undefined, 'on-time window: 15/30/120 kept, 60 is the default, others dropped');

const day = (meds, mtk) => cleanDay({ meds, mtk }, { meds: new Set(['mA']) });
const d1 = day({ mA: 99 }, { mA: ['08:05', '14:10', '20:05'] });
ok(d1.meds.mA === 3 && d1.mtk.mA.join() === '08:05,14:10,20:05', 'dose times are kept and the count follows the ticks');
const d2 = day({}, { mA: ['bad', '*', '25:99', '14:00'] });
ok(d2.mtk.mA.join() === ',*,,14:00' && d2.meds.mA === 2, 'bad times are dropped, the star means taken without a time');
ok(!(day({}, { mZ: ['08:00'] }) || {}).mtk, 'ticks for a medicine that does not exist are dropped');
ok(day({}, { mA: new Array(30).fill('08:00') }).mtk.mA.length === 12, 'at most 12 doses a day');
ok(!(cleanDay({ mtk: { mA: ['', ''] } }, { meds: new Set(['mA']) }) || {}).mtk, 'an all-empty tick list disappears');

const T = dnOf('2026-12-22'), P = { meds: [c0], days: {} };
P.days['2026-12-20'] = day({}, { mA: ['08:05', '14:10', '20:05'] });
P.days['2026-12-21'] = day({}, { mA: ['09:30', '14:00'] });          /* 1st dose 90 min late, 3rd one missed */
P.days['2026-12-22'] = day({}, { mA: ['*'] });                         /* today: 1st dose ticked, time unknown */
let cr = Meds.course(P, c0, T, 15 * 60);
ok(cr.days === 5 && cr.day === 3 && cr.total === 15 && cr.status === 'running', 'course: 5 days, today is day 3, 15 doses');
ok(cr.taken === 6 && cr.ontime === 4 && cr.late === 1 && cr.unk === 1 && cr.missed === 1 && cr.overdue === 0, 'course counts at 15:00: ' + JSON.stringify(cr));
ok(cr.due === 7 && cr.left === 8 && cr.pct === 86, 'due so far 7, 8 still to take, 86% taken');
cr = Meds.course(P, c0, T, 16 * 60);
ok(cr.overdue === 1 && cr.due === 8 && cr.pct === 75, 'at 16:00 the 14:00 dose is overdue: ' + cr.overdue + '/' + cr.due + '/' + cr.pct);
ok(Meds.course(P, c0, dnOf('2026-12-19'), 600).status === 'upcoming' && Meds.course(P, c0, dnOf('2026-12-25'), 600).status === 'done', 'upcoming before the first day, done after the last');
ok(Meds.course(P, c0, dnOf('2026-12-25'), 600).missed === 9 && Meds.course(P, c0, dnOf('2026-12-25'), 600).day === 5, 'after the course every untaken dose counts as missed');
ok(Meds.onDay(c0, dnOf('2026-12-24')) && !Meds.onDay(c0, dnOf('2026-12-25')) && !Meds.onDay(c0, dnOf('2026-12-19')), 'the last day is included, the next day is not');
ok(Meds.course(P, Object.assign({}, c0, { end: '' }), T, 600) === null, 'a medicine without a last day is not a course');

const sl = { t: '08:00', st: '' };
const S = (st, o, d, nm) => Meds.slotState(Object.assign({}, c0, o || {}), Object.assign({}, sl, { st }), d == null ? T : d, T, nm);
ok(S('08:00') === 'ontime' && S('09:00') === 'ontime' && S('07:00') === 'ontime', 'within an hour either side is on time');
ok(S('09:01') === 'late' && S('06:59') === 'early' && S('*') === 'taken', 'late, early, and taken without a time');
ok(S('08:40', { ot: 30 }) === 'late' && S('08:40', { ot: 120 }) === 'ontime', 'the on-time window can be 30 minutes or 2 hours');
ok(S('', null, T - 1, 600) === 'missed' && S('', null, T + 1, 600) === 'later', 'an untaken past dose is missed, a future one is later');
ok(S('', null, T, 6 * 60) === 'later' && S('', null, T, 7 * 60) === 'due' && S('', null, T, 9 * 60) === 'due' && S('', null, T, 9 * 60 + 1) === 'overdue', 'today: later, then due from an hour before, overdue an hour after');

const m30 = cleanMed({ id: 'mB', name: 'Iron', fr: 'tds', start: '2026-12-22', end: '2027-01-20', rx: 'r2' });
const c30 = Meds.course({ meds: [m30], days: {} }, m30, T, 600);
ok(c30.days === 30 && c30.total === 90, 'one month = 30 days = 90 doses at three a day');
const mOnce = cleanMed({ id: 'mC', name: 'Folic acid', fr: 'od', start: '2026-12-22', end: '2026-12-26', rx: 'r1' });
const grp = Meds.rxGroups({ meds: [c0, mOnce, m30], days: {} }, T);
ok(grp.length === 2 && grp[0].id === 'r2' && grp[1].meds.length === 2, 'medicines of one visit are grouped, running or newest first');

/* ---------- B. screens ---------- */
const { launch } = require('./pw');
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
(async () => {
  const { browser, page, url } = await launch({ viewport: { width: 360, height: 780 }, file: 'debug.html' });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const W = ms => page.waitForTimeout(ms), L = () => page.evaluate(() => window.__LC.Store.active().meds.map(m => ({ id: m.id, n: m.name, fr: m.fr, t: m.times, s: m.start, e: m.end, rx: m.rx, rxn: m.rxn, by: m.by })));
  await page.goto(url); await W(400);
  await page.evaluate(([p]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [{ name: 'Asha', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, days: {} }]);

  await page.evaluate(() => window.__LC.A.openMeds()); await W(450);
  ok(/Prescription from your doctor/.test(await page.locator('.sheet').last().innerText()), 'the medicines screen offers “Add a prescription”');
  await page.locator('[data-a=rxAdd]').click(); await W(450);
  await page.fill('input[data-dk=name]', 'Amoxicillin'); await page.fill('input[data-dk=dose]', '500 mg'); await page.fill('input[data-dk=amt]', '1 capsule'); await page.fill('input[data-dk=by]', 'Dr Rao');
  await page.fill('input[data-dk=start]', iso(-2));
  ok(/15 doses over 5 days/.test(await page.locator('.sheet').last().innerText()), 'the form shows 15 doses over 5 days by default');
  await page.locator('[data-a=drV][data-dk=dur][data-v="x"]').click(); await W(150); await page.fill('input[data-dk=durN]', '7'); await page.locator('input[data-dk=durN]').blur(); await W(250);
  ok(/21 doses over 7 days/.test(await page.locator('.sheet').last().innerText()), 'another number of days works: 7 days = 21 doses');
  await page.locator('[data-a=drV][data-dk=dur][data-v="5"]').click(); await W(150);
  await page.locator('[data-a=drSave]').click(); await W(600);
  ok(/Medicine added/.test(await page.locator('.dlg').innerText()), 'after saving, it offers to add another medicine from the same prescription');
  await page.locator('.dlg .btn.primary').click(); await W(600);
  ok((await page.inputValue('input[data-dk=by]')) === 'Dr Rao', 'the next medicine starts with the same doctor');
  await page.fill('input[data-dk=name]', 'Paracetamol'); await page.fill('input[data-dk=start]', iso(-2));
  await page.locator('[data-a=drV][data-dk=fr][data-v=od]').click(); await W(150);
  await page.locator('[data-a=drV][data-dk=dur][data-v="3"]').click(); await W(150);
  await page.locator('[data-a=drSave]').click(); await W(600); await page.locator('.dlg [data-r="0"]').click(); await W(450);
  let meds = await L(); const A = meds.find(m => m.n === 'Amoxicillin'), B = meds.find(m => m.n === 'Paracetamol');
  ok(meds.length === 2 && A.rx && A.rx === B.rx, 'both medicines belong to one prescription');
  ok(A.fr === 'tds' && A.t.join() === '08:00,14:00,20:00' && A.s === iso(-2) && A.e === iso(2), 'Amoxicillin: three times a day, 5 days, last day ' + iso(2) + ' (got ' + A.e + ')');
  ok(B.fr === 'od' && B.t.length === 1 && B.e === iso(0), 'Paracetamol: once a day for 3 days ends today');
  const sheet = await page.locator('.sheet').last().innerText();
  ok(/Dr Rao/i.test(sheet) && /Running/i.test(sheet) && (await page.locator('.sheet .rx-bar').count()) === 2, 'rx list ' + sheet.length + ' bars ' + (await page.locator('.sheet .rx-bar').count()) + ' · ' + 'the list groups them under the doctor with a progress bar each');
  ok(/Day 3 of 5/.test(sheet) && /6 missed/.test(sheet) && /0 of 15 doses taken/.test(sheet), 'Amoxicillin: day 3 of 5, the 6 doses of the first two days are missed: ' + sheet.replace(/\n/g, ' ').slice(220, 420));
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await W(450);

  /* Today: tick on time, late, and past days */
  await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); }); await W(300);
  ok((await page.locator('#view .dose').count()) === 4, 'Today shows a circle for every dose: 3 + 1');
  const now = new Date(), nm = now.getHours() * 60 + now.getMinutes(), hm = x => String(Math.floor(((x % 1440) + 1440) % 1440 / 60)).padStart(2, '0') + ':' + String(((x % 1440) + 1440) % 60).padStart(2, '0');
  await page.evaluate(([id, t0, t1]) => window.__LC.Store.mutate('test times', p => { const m = p.meds.find(x => x.id === id); m.times = [t0, t1, '23:59']; }), [A.id, hm(nm), hm(nm + 300)]);
  await page.evaluate(() => window.__LC.render()); await W(250);
  await page.locator(`#view .dose[data-id="${A.id}"][data-n="1"]`).click(); await W(250);
  let day = await page.evaluate(() => window.__LC.Store.active().days[window.__LC.isoOf ? window.__LC.isoOf(window.__LC.Store.today()) : new Date().toISOString().slice(0, 10)]);
  ok(day && day.mtk && /^\d\d:\d\d$/.test(day.mtk[A.id][0]) && day.meds[A.id] === 1, 'ticking a dose records the time it was taken');
  ok((await page.locator(`#view .dose[data-id="${A.id}"][data-n="1"]`).getAttribute('class')).includes('ontime'), 'a dose ticked at its time shows as on time');
  await page.locator(`#view .dose[data-id="${A.id}"][data-n="1"]`).click(); await W(250);
  ok(!(await page.evaluate(() => { const d = window.__LC.Store.active().days; return Object.values(d).some(x => x.meds); })), 'ticking again removes it, nothing else is left behind');
  if (nm >= 200 && nm < 1300) {
    await page.evaluate(([id, t0]) => window.__LC.Store.mutate('test times', p => { const m = p.meds.find(x => x.id === id); m.times = [t0, '23:50', '23:59']; }), [A.id, hm(nm - 180)]);
    await page.evaluate(() => window.__LC.render()); await W(250);
    await page.locator(`#view .dose[data-id="${A.id}"][data-n="1"]`).click(); await W(250);
    ok((await page.locator(`#view .dose[data-id="${A.id}"][data-n="1"]`).getAttribute('class')).includes('late'), 'three hours after its time it shows as late');
  } else console.log('(late check skipped near midnight)');

  await page.evaluate(i => window.__LC.openDay(i), iso(-1)); await W(500);
  await page.locator(`.sheet .dose[data-id="${A.id}"][data-n="2"]`).click(); await W(300);
  day = await page.evaluate(i => window.__LC.Store.active().days[i], iso(-1));
  ok(day && day.mtk[A.id][1] === '*' && day.meds[A.id] === 1, 'ticking a past day records “taken” without inventing a time');
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await W(450);

  /* course card, editing the length, alarms */
  await page.evaluate(id => window.__LC.A.medEdit({ dataset: { id } }), A.id); await W(500);
  const card = await page.locator('.sheet .rx-card').innerText();
  ok(/Course progress/.test(card) && (await page.locator('.sheet .rx-strip .rx-d').count()) === 5 && (await page.locator('.sheet .rx-strip .rx-d.miss').count()) >= 1, 'the course card shows 5 days, with missed days in red');
  await page.locator('[data-a=drV][data-dk=dur][data-v="7"]').click(); await W(200);
  await page.locator('[data-a=drSave]').click(); await W(500);
  meds = await L(); ok(meds.find(m => m.n === 'Amoxicillin').e === iso(4), 'changing 5 to 7 days moves the last day to ' + iso(4));
  const ev = await page.evaluate(id => { const L = window.__LC, P = L.Store.active(); return L.IO.alarmEvents(P, L.Store.settings, L.Store.today(), { med: 1 }).filter(e => e.uid.includes(id)).map(e => e.rrule); }, A.id);
  const until = iso(4).replace(/-/g, '');
  ok(ev.length === 3 && ev.every(r => r.includes('UNTIL=' + until)), 'phone alarms: 3 a day, stopping on the last day (' + JSON.stringify(ev) + ')');

  /* export and import keep the course and the tick times */
  const back = await page.evaluate(async () => { const L = window.__LC; return await L.IO.buildBackup(L.Store.db, { scope: 'active', settings: false }); });
  const txt = JSON.stringify(back);
  ok(txt.includes('"rx"') && txt.includes('"mtk"'), 'the backup contains prescriptions and tick times');
  ok(errs.length === 0, 'no script errors: ' + errs.join(' | ').slice(0, 200));
  await browser.close();
  console.log(bad ? `RX FAILED (${bad}/${n})` : `RX ALL OK (${n})`); process.exit(bad ? 1 : 0);
})();
