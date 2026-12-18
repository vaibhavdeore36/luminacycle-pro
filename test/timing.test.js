/* period start time: sanitiser, exact cycle length (days + hours), typical start time, time-based cycle day, CSV */
const L = require('./bundle.js'), { Engine, IO } = L; let ok = 0, bad = 0;
const t = (n, c) => { if (c) ok++; else { bad++; console.log('FAIL', n); } };
const dn = s => L.dnOf(s), iso = L.isoOf;
(async () => {
  t('fmtDH', L.fmtDH(28.0625) === '28 d 2 h' && L.fmtDH(27.3125) === '27 d 8 h' && L.fmtDH(28) === '28 d' && L.fmtDH(28.99) === '29 d' && L.fmtDH(0.5) === '0 d 12 h');
  t('circMedian wraps midnight', L.circMedian([23 * 60 + 30, 30, 23 * 60 + 50]) === 23 * 60 + 50 && L.circMedian([23 * 60, 23 * 60 + 30, 30, 60]) === 0);
  t('circMedian simple', L.circMedian([480, 500, 520]) === 500 && L.circMedian([1200, 1260]) === 1230);
  /* sanitiser */
  t('ft kept with real flow', L.cleanDay({ flow: 3, ft: '22:30' }).ft === '22:30');
  t('ft dropped for spotting or no flow', L.cleanDay({ flow: 1, ft: '22:30' }).ft === undefined && (L.cleanDay({ ft: '22:30', note: 'x' }) || {}).ft === undefined);
  t('ft rejects bad times', ['24:00', '7:5', '22:60', 'abc', 5, null, '22:30:00'].every(v => L.cleanDay({ flow: 3, ft: v }).ft === undefined));
  t('ft trims', L.cleanDay({ flow: 2, ft: ' 06:05 ' }).ft === '06:05');
  /* engine */
  const days = {}; const set = (d, o) => { days[d] = Object.assign(days[d] || {}, o); };
  [['2026-09-03', '21:00'], ['2026-10-01', '22:30'], ['2026-10-29', '06:00'], ['2026-11-26', '23:45']].forEach(([d, ft]) => { set(d, { flow: 3, ft }); set(iso(dn(d) + 1), { flow: 3 }); set(iso(dn(d) + 2), { flow: 2 }); set(iso(dn(d) + 3), { flow: 1 }); });
  const T = dn('2026-12-15'), P = L.cleanProfile({ id: 'p', name: 'T', days }), M = Engine.compute(P, T);
  const c = M.cycles;
  t('4 periods, start times read from the first real flow day', M.periods.length === 4 && M.periods.map(p => p.ft).join() === '21:00,22:30,06:00,23:45');
  t('exact lengths between timed starts', Math.abs(c[0].exact - 28.0625) < 1e-9 && Math.abs(c[1].exact - 27.3125) < 1e-9 && Math.abs(c[2].exact - (28 + 17.75 / 24)) < 1e-9 && c[3].exact === null);
  t('whole-day lengths unchanged', c[0].len === 28 && c[1].len === 28 && c[2].len === 28);
  t('stats: exactN, average, last', M.stats.exactN === 3 && Math.abs(M.stats.avgExact - (28.0625 + 27.3125 + 28.739583333) / 3) < 1e-6 && Math.abs(M.stats.lastExact - 28.739583333) < 1e-6);
  t('typical start time = 23:08 with 3 of 4 near it', M.stats.onsetMin === 23 * 60 + 8 && M.stats.onsetN === 4 && Math.abs(M.stats.onsetShare - 0.75) < 1e-9);
  t('blocks carry the start moment', M.blocks[3].t0 !== null && Math.abs(M.blocks[3].t0 - (dn('2026-11-26') + 1425 / 1440)) < 1e-9 && M.blocks.filter(b => b.predicted).every(b => b.t0 === undefined || b.t0 === null));
  /* cycle day from the start time */
  const cd10 = M.cdAt(T, 10 * 60), cd2350 = M.cdAt(T, 23 * 60 + 50);
  t('date-based day is 20; at 10:00 the time-based day is 19', M.at(T).cd === 20 && cd10 === 19 && cd2350 === 20);
  t('no minutes given → date-based', M.cdAt(T) === 20 && M.cdAt(T, null) === 20);
  const P2 = L.cleanProfile({ id: 'p2', name: 'U', days: Object.fromEntries(Object.entries(days).map(([k, v]) => [k, Object.assign({}, v, { ft: undefined })])) }), M2 = Engine.compute(P2, T);
  t('no start times → no exact lengths, day count unchanged', M2.stats.exactN === 0 && M2.stats.avgExact === null && M2.stats.onsetMin === null && M2.cdAt(T, 600) === M2.at(T).cd);
  /* a timed start only helps when both ends are timed */
  const days3 = JSON.parse(JSON.stringify(days)); delete days3['2026-10-29'].ft; const M3 = Engine.compute(L.cleanProfile({ id: 'p3', name: 'V', days: days3 }), T);
  t('one start untimed → neighbouring lengths are whole days only', M3.cycles[0].exact !== null && M3.cycles[1].exact === null && M3.cycles[2].exact === null && M3.stats.exactN === 1);
  /* the start-of-period day is the first REAL flow day, spotting before it carries no time */
  const days4 = { '2026-11-01': { flow: 1 }, '2026-11-02': { flow: 3, ft: '19:15' }, '2026-11-03': { flow: 3 } }; const M4 = Engine.compute(L.cleanProfile({ id: 'p4', name: 'W', days: days4 }), dn('2026-11-10'));
  t('spotting first, real flow next day: time belongs to the real start', M4.periods[0].s === dn('2026-11-02') && M4.periods[0].ft === '19:15' && M4.cdAt(dn('2026-11-02'), 23 * 60 + 59) === 1 && M4.cdAt(dn('2026-11-03'), 19 * 60) === 1 && M4.cdAt(dn('2026-11-03'), 19 * 60 + 15) === 2);
  /* CSV round trip */
  const csv = IO.csvDays(P); const hdr = csv.split('\r\n')[0].split(','); t('csv has period_start_time as a column', hdr.includes('period_start_time'));
  const row = csv.split('\r\n').find(r => r.startsWith('2026-10-29')).split(','); t('csv carries the time on the start day only', row[hdr.indexOf('period_start_time')] === '06:00' && csv.split('\r\n').find(r => r.startsWith('2026-10-30')).split(',')[hdr.indexOf('period_start_time')] === '');
  const back = await IO.normalise(IO.detect(csv, 'x.csv')); const pb = back.profiles[0]; t('csv round trip keeps the times', pb.days['2026-10-29'].ft === '06:00' && pb.days['2026-11-26'].ft === '23:45' && pb.days['2026-10-30'].ft === undefined);
  const old = 'date,flow\r\n2026-10-01,3\r\n'; const o2 = await IO.normalise(IO.detect(old, 'o.csv')); t('older csv without the column still imports', o2.profiles[0].days['2026-10-01'].flow === 3 && o2.profiles[0].days['2026-10-01'].ft === undefined);
  const evil = 'date,flow,period_start_time\r\n2026-10-01,3,"=cmd|\' /C calc\'!A0"\r\n2026-10-02,3,25:99\r\n'; const o3 = await IO.normalise(IO.detect(evil, 'e.csv')); t('hostile / invalid time cells are dropped', o3.profiles[0].days['2026-10-01'].ft === undefined && o3.profiles[0].days['2026-10-02'].ft === undefined);
  /* backup round trip */
  const bk = await IO.buildBackup({ v: 4, profiles: { p: P }, activeId: 'p', meta: {} }, { scope: 'all', settings: false }); const nb = await IO.normalise(IO.detect(JSON.stringify(bk), 'b.json')); t('backup keeps start times', nb.profiles[0].days['2026-11-26'].ft === '23:45');
  console.log(bad ? `${bad} FAILED, ${ok} ok` : `timing OK (${ok} checks)`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
