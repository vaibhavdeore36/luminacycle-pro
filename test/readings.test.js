/* readings engine: plans, slots, progress, statistics, exports (pure) */
const L = require('./bundle.js'); const { Rd, IO } = L; let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const dn = L.dnOf;
(async () => {
  // sanitiser
  const pl = L.cleanPlan({ id: 'pl1', k: 'bp', per: 3, start: '2026-12-14', end: '2027-06-14', at: ['20:00', '08:00', '14:00', '23:00', '08:00', 'x'], by: 'Dr A', t: { a: [null, 130], b: [null, 80], p: [50, 100] }, note: 'after heart attack' });
  ok(pl && pl.at.join() === '08:00,14:00,20:00' && pl.per === 3 && pl.end === '2027-06-14' && pl.t.a[1] === 130 && pl.t.a[0] === null && pl.t.p[0] === 50 && pl.on === 1, 'plan cleaned ' + JSON.stringify(pl));
  ok(!L.cleanPlan({ k: '__proto__', per: 3, start: '2026-12-14' }) && !L.cleanPlan({ k: 'bp', per: 3, start: 'nope' }) && !L.cleanPlan(null) && !L.cleanPlan({ k: 'bp', per: 0, start: '2026-12-14' }), 'bad plans rejected');
  ok(L.cleanPlan({ k: 'bp', per: 2, start: '2026-12-14', end: '2026-12-01' }).end === '', 'end before start dropped');
  ok(L.cleanPlan({ k: 'bp', per: 2, start: '2026-12-14', at: ['08:00', '09:00', '10:00'] }).at.length === 2, 'times capped to per');
  const P = L.cleanProfile({ id: 'p', name: 'Asha', plans: [pl], vit: [
    { d: '2026-12-14', k: 'bp', a: 128, b: 82, p: 74, t: '08:05' }, { d: '2026-12-14', k: 'bp', a: 135, b: 85, p: 78, t: '14:30' }, { d: '2026-12-14', k: 'bp', a: 142, b: 90, p: 88, t: '20:10', n: '=1+1' },
    { d: '2026-12-15', k: 'bp', a: 120, b: 78, p: 70, t: '09:00' }, { d: '2026-12-15', k: 'bp', a: 118, b: 76, t: '03:00' }, { d: '2026-12-16', k: 'bp', a: 125, b: 80 },
    { d: '2026-12-16', k: 'glu', a: 110, c: 'fasting', t: '07:00' }], days: { '2026-12-14': { flow: 2, x: { hotN: 3 } }, '2026-12-15': { sex: 'protected' } } });
  ok(P.plans.length === 1 && P.vit.length === 7, 'profile keeps plans and readings');
  // slots
  let x = Rd.slots(P, P.plans[0], '2026-12-14', 14 * 60 + 40);
  ok(x.done === 3 && x.total === 3 && x.slots.every(s => s.r) && x.extra.length === 0, 'three readings fill three slots');
  x = Rd.slots(P, P.plans[0], '2026-12-15', 12 * 60);
  ok(x.done === 1 && x.slots[0].r.a === 120 && x.extra.length === 1 && x.extra[0].t === '03:00', '09:00 takes the 08:00 slot; 03:00 is extra ' + JSON.stringify(x.slots.map(s => !!s.r)));
  ok(x.slots[1].due === false && x.next === '14:00', 'at noon nothing is due yet, next is 14:00: ' + x.next);
  x = Rd.slots(P, P.plans[0], '2026-12-15', 15 * 60); ok(x.slots[1].due === true && x.slots[2].due === false && x.next === '20:00', 'at 3 pm the 2 pm reading is due, next 8 pm');
  x = Rd.slots(P, P.plans[0], '2026-12-16', null); ok(x.done === 1 && x.slots[0].r.a === 125, 'untimed reading takes first free slot');
  // progress
  let pr = Rd.progress(P.plans[0], dn('2026-12-14')); ok(pr.state === 'on' && pr.day === 1 && pr.total === 183 && pr.left === 182 && pr.pct === 1, 'day 1 of 183: ' + JSON.stringify(pr));
  pr = Rd.progress(P.plans[0], dn('2027-06-14')); ok(pr.day === 183 && pr.left === 0 && pr.pct === 100, 'last day');
  ok(Rd.progress(P.plans[0], dn('2027-06-15')).state === 'done' && Rd.progress(P.plans[0], dn('2026-12-10')).state === 'soon' && Rd.progress(P.plans[0], dn('2026-12-10')).startsIn === 4, 'done / soon');
  ok(Rd.running(P.plans[0], dn('2026-12-20')) && !Rd.running(P.plans[0], dn('2027-07-01')) && !Rd.running(Object.assign({}, P.plans[0], { on: 0 }), dn('2026-12-20')), 'running window and paused');
  const ad = Rd.adherence(P, P.plans[0], dn('2026-12-16'));
  ok(ad.days === 3 && ad.exp === 9 && ad.got === 5 && ad.full === 1 && ad.some === 2 && ad.none === 0 && ad.pct === 56, 'adherence ' + JSON.stringify(ad));
  // statistics
  const rows = Rd.range(P, 'bp', '2026-12-14', '2026-12-16'); ok(rows.length === 6 && rows[0].t === '08:05' && rows[5].d === '2026-12-16', 'range sorted');
  const st = Rd.stats(rows); ok(st.n === 6 && st.a.min === 118 && st.a.max === 142 && st.b.max === 90 && st.p.n === 4, 'stats ' + JSON.stringify(st.a));
  const bs = Rd.bySlot(rows); ok(bs.morning.n === 2 && bs.afternoon.n === 1 && bs.evening.n === 1 && bs.night.n === 1 && bs.none.n === 1, 'by time of day ' + Object.keys(bs));
  ok(Math.abs(bs.morning.a.avg - 124) < 1e-9, 'morning average (128+120)/2');
  // targets and safety
  ok(Rd.outOf(P.plans[0], { a: 142, b: 90, p: 88 }).join() === 'a,b' && Rd.outOf(P.plans[0], { a: 120, b: 78, p: 40 }).join() === 'p' && Rd.outOf(null, { a: 300 }).length === 0, 'out-of-target parts');
  ok(Rd.veryHigh({ k: 'bp', a: 181, b: 80 }) && Rd.veryHigh({ k: 'bp', a: 150, b: 121 }) && !Rd.veryHigh({ k: 'bp', a: 180, b: 120 }) && !Rd.veryHigh({ k: 'glu', a: 500 }), 'above 180/120 only');
  ok(Rd.planFor(P, 'bp', dn('2026-12-20')).id === 'pl1' && Rd.planFor(P, 'glu', dn('2026-12-20')) === null, 'plan lookup');
  // chart
  const ch = Rd.chartFor(rows, 'bp', P.plans[0], { w: 400, h: 200 });
  ok(ch.length === 2 && /<polyline/.test(ch[0]) && /<svg/.test(ch[1]) && /your limit 130/.test(ch[0]) && /#ef4444/.test(ch[0]), 'bp chart + pulse chart with limit line and flagged points');
  ok(Rd.lineSVG({ series: [{ pts: [], color: '#000' }] }) === '', 'no points, no chart');
  // calendar alarms
  const ev = Rd.icsEvents(P.plans[0], dn('2026-12-14'), { title: 'Health check' });
  ok(ev.length === 3 && ev[0].time === '08:00' && ev[0].rrule === 'FREQ=DAILY;COUNT=183' && ev[2].time === '20:00' && ev[0].title === 'Health check', 'alarms: one per time ' + ev[0].rrule);
  const ics = IO.ics(ev, 'Readings'); ok(/DTSTART:20261214T080000/.test(ics) && /RRULE:FREQ=DAILY;COUNT=183/.test(ics) && (ics.match(/BEGIN:VALARM/g) || []).length === 3 && /\r\n/.test(ics), 'ics text');
  ok(Rd.icsEvents(P.plans[0], dn('2027-06-20'), {}).length === 0, 'no alarms after the plan ended');
  // CSV: readings only
  const csv = IO.csvReadings(P, ['bp'], '2026-12-01', '2026-12-31');
  const lines = csv.trim().split('\r\n'); ok(lines.length === 7 && /^Date,Time,Time of day,Reading,Systolic \(mmHg\)/.test(lines[0]), 'csv header + 6 readings');
  ok(/2026-12-14,08:05,Morning,Blood pressure,128,82,74,,mmHg/.test(csv) && /'=1\+1/.test(csv), 'csv row and formula guard');
  ok(!/flow|hot|sex|menopause|intimacy|symptom|2026-12-16,07:00/i.test(csv.replace(/Time of day/g, '')), 'csv has nothing but blood pressure readings');
  const csv2 = IO.csvReadings(P, ['glu', 'bp'], '2026-12-16', '2026-12-16', { notes: false }); ok(/Blood sugar,,,,110,mg\/dL,Fasting/.test(csv2) && csv2.trim().split('\r\n').length === 3, 'sugar row with its unit and context');
  // report
  const html = IO.readingsReportHTML({ profile: P, kinds: ['bp', 'glu'], d0: '2026-12-14', d1: '2026-12-16', today: dn('2026-12-16'), name: 'Asha <b>', age: 52 });
  ok(/Home readings/.test(html) && /Plan from Dr A: 3 times a day at 8 AM, 2 PM, 8 PM/.test(html) && /<svg/.test(html) && /Day by day/.test(html) && /Blood sugar/.test(html), 'report content');
  ok(!/&lt;script|<script/.test(html) && /Asha &lt;b&gt;/.test(html) && !/menopause|period|flow|intimacy|Hot flush/i.test(html.replace(/<style[\s\S]*?<\/style>/, '')), 'report escapes names and has no women-health data');
  ok(/outside the doctor/.test(html) && /class="hi"/.test(html), 'report marks readings outside the limits');
  const empty = IO.readingsReportHTML({ profile: P, kinds: ['bp'], d0: '2026-01-01', d1: '2026-01-02', today: dn('2026-12-16') }); ok(/No readings in this period/.test(empty), 'empty report');
  // women's health CSV: readings never in it; intimacy cells empty when asked
  const PW = L.cleanProfile({ id: 'w', name: 'W', vit: P.vit, plans: P.plans, days: { '2026-12-14': { flow: 2, sex: 'unprotected', desire: 4, sym: { cramps: 2, libido: 3, painsex: 1 }, x: { hotN: 3, ec: 1, pm: 1, slip: 1 } } } });
  ok(!('pm' in PW.days['2026-12-14'].x) && !('slip' in PW.days['2026-12-14'].x) && PW.days['2026-12-14'].x.ec === 1, 'old condom-method and slip keys are dropped on load');
  const wAll = IO.csvDays(PW), wNo = IO.csvDays(PW, { intimacy: false });
  ok(!/mmHg|Systolic|128|185/.test(wAll), 'women’s health CSV never carries readings');
  const hdr = wAll.split('\r\n')[0].split(','), r1 = wAll.split('\r\n')[1].split(','), r2 = wNo.split('\r\n')[1].split(',');
  const col = n => hdr.indexOf(n);
  ok(r1[col('intimacy')] === 'unprotected' && r1[col('desire')] === '4' && r1[col('libido')] === '3' && r1[col('x_ec')] === '1', 'intimacy kept by default');
  ok(r2[col('intimacy')] === '' && r2[col('desire')] === '' && r2[col('libido')] === '' && r2[col('painsex')] === '' && r2[col('x_ec')] === '', 'intimacy cells empty when left out');
  ok(col('x_pm') < 0 && col('x_slip') < 0, 'no condom-method or slip columns any more');
  ok(r2[col('flow')] === '2' && r2[col('cramps')] === '2' && r2[col('x_hotN')] === '3', 'everything else kept');
  ok(wNo.split('\r\n')[0] === wAll.split('\r\n')[0], 'same columns, so the file still re-imports');
  // merge keeps plans once
  const cur = L.cleanProfile({ id: 'c', name: 'C' }); IO.mergeInto(cur, P); IO.mergeInto(cur, P); ok(cur.plans.length === 1 && cur.vit.length === 7, 'merge plans and readings once');
  console.log(bad ? bad + ' FAILED of ' + n : 'READINGS ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})();
