const B = require('./bundle.js');
const { Engine, dnOf, isoOf, fShort } = B;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FAIL:', m); } else console.log('  ✓', m); };

console.log('\n[1] Original draft data (user screenshots): today = 2026-12-09');
const mk = (s, e, extra) => { const days = {}; for (let d = dnOf(s); d <= dnOf(e); d++) days[isoOf(d)] = Object.assign({ flow: 2, pads: 3, ts: 1 }, extra); return days; };
const P1 = { days: Object.assign({}, mk('2026-10-28', '2026-10-30'), mk('2026-11-24', '2026-11-26')), cycleLen: 28, periodLen: 3 };
const today = dnOf('2026-12-09');
const M = Engine.compute(P1, today);
const a = M.at(today);
ok(M.pred.len === 27, 'predicted cycle length = 27 (got ' + M.pred.len + ')');
ok(a.cd === 16, 'today is cycle day 16 (got ' + a.cd + ')');
ok(a.ph === 'luteal', 'phase = luteal (got ' + a.ph + ')');
ok(isoOf(M.pred.nextStart) === '2026-12-21', 'next period Dec 21 (got ' + isoOf(M.pred.nextStart) + ')');
ok(isoOf(M.pred.ovCur) === '2026-12-06', 'current-cycle ovulation Dec 6 (got ' + isoOf(M.pred.ovCur) + ')');
ok(isoOf(M.pred.ov) === '2027-01-02', 'next ovulation Jan 2 (got ' + isoOf(M.pred.ov) + ')');
const ovcd = M.pred.ovBlock ? M.pred.ovBlock.ov - M.pred.ovBlock.s + 1 : null;
console.log('   ov cycle-day', ovcd, '| cur block', M.blocks[1] && [isoOf(M.blocks[1].s), M.blocks[1].len], '| conf', M.pred.conf);
const c = M.curves(today);
console.log('   curves today:', JSON.stringify(c));

console.log('\n[2] Demo data');
const D = Engine.makeDemo(today);
const P2 = Object.assign({ cycleLen: 28, periodLen: 5, luteal: 0 }, D);
// run through sanitizer to make sure demo survives cleaning
const clean = B.cleanProfile(Object.assign({ id: 'p1', name: 'Demo', goal: 'conceive' }, D));
ok(Object.keys(clean.days).length === Object.keys(D.days).length, 'sanitizer keeps all demo days (' + Object.keys(clean.days).length + '/' + Object.keys(D.days).length + ')');
const t0 = Date.now(); const M2 = Engine.compute(clean, today); const dt = Date.now() - t0;
console.log('   compute ms:', dt, '| days:', Object.keys(clean.days).length);
console.log('   periods', M2.periods.length, 'cycles lens', JSON.stringify(M2.stats.lens), 'avg', M2.stats.avg.toFixed(1), 'sd', M2.stats.sd.toFixed(2), 'reg', M2.stats.regularity, M2.stats.regLabel);
console.log('   luteal auto', M2.stats.lutAuto, 'n', M2.stats.lutN, '| pred len', M2.pred.len, 'conf', M2.pred.conf);
const cur = M2.at(today);
console.log('   today', cur.cd, cur.ph, 'ovCur', isoOf(M2.pred.ovCur), M2.pred.ovCurSrc, 'ovNext', isoOf(M2.pred.ov), 'next period', isoOf(M2.pred.nextStart), 'in', M2.pred.daysToPeriod);
ok(M2.periods.length >= 8, 'detected ≥8 periods (' + M2.periods.length + ')');
ok(M2.cycles.filter(c => c.ovSrc === 'bbt').length >= 5, 'BBT shift detected in most cycles (' + M2.cycles.filter(c => c.ovSrc === 'bbt').length + ')');
ok(M2.stats.lutAuto >= 12 && M2.stats.lutAuto <= 16, 'personal luteal learned ≈14 (' + M2.stats.lutAuto + ')');
ok(M2.cycles[M2.cycles.length - 1].ovSrc === 'bbt', 'current cycle ovulation confirmed by BBT (' + M2.cycles[M2.cycles.length - 1].ovSrc + ')');
const bt = M2.backtest(); console.log('   backtest', JSON.stringify(bt));
const f = M2.forecast(today + 8); console.log('   forecast +8d n=', f && f.n, f && f.syms.map(s => s.id + ':' + s.p.toFixed(2)).join(','), '| moods', f && f.moods.map(s => s.id).join(','));
const f2 = M2.forecast(today + 1); console.log('   forecast +1d n=', f2 && f2.n, f2 && f2.syms.map(s => s.id + ':' + s.p.toFixed(2)).join(','));
console.log('   flags:', M2.flags().map(x => x.id).join(',') || '(none)');
console.log('   streak', M2.stats.streak, 'best', M2.stats.bestStreak, 'logRate30', M2.stats.logRate30);
const pf = M2.phaseFreq(); console.log('   phaseFreq tot', JSON.stringify(pf.tot));
const m = M2.metricByPhase('energy'); console.log('   energy by phase', Object.entries(m).map(([k, v]) => k + ':' + v.v.toFixed(0)).join(' '));
let fertTot = 0; for (let d = cur.b.s; d <= cur.b.e; d++) { fertTot += M2.at(d).fert; }
console.log('   sum of daily fertility over current cycle (should be ~<1):', fertTot.toFixed(2));

console.log('\n[3] Late period + edge cases');
const P3 = { days: mk('2026-10-28', '2026-10-31'), cycleLen: 28, periodLen: 4 };
const M3 = Engine.compute(P3, dnOf('2026-12-09'));
console.log('   late', M3.pred.late, 'stale', M3.pred.stale, 'flags', M3.flags().map(x => x.id).join(','), 'next', M3.pred.nextStart && isoOf(M3.pred.nextStart));
ok(M3.pred.stale === true, '42 days after start with 28d cycle ⇒ stale');
const M4 = Engine.compute({ days: {}, cycleLen: 28, periodLen: 5 }, today);
ok(M4.empty && M4.at(today) === null, 'empty profile handled');
const M5 = Engine.compute({ days: mk('2026-12-07', '2026-12-08') , cycleLen: 28, periodLen: 5 }, today);
const a5 = M5.at(today); console.log('   ongoing period: today cd', a5.cd, a5.ph, 'inP', a5.inP, 'pred', a5.pred, '| tomorrow', M5.at(today + 1).ph, M5.at(today + 1).pred, '| +4', M5.at(today + 4).ph);
ok(a5.ph === 'menstrual', 'ongoing period today is menstrual');

console.log('\n[4] Sanitizer & security');
const evil = JSON.parse('{"id":"__proto__","name":"<img src=x onerror=alert(1)>","days":{"2026-01-01":{"flow":99,"sym":{"__proto__":3,"cramps":9,"nope":2},"note":"<script>x</script>","meds":{"__proto__":true}},"__proto__":{"x":1},"2026-02-30":{"flow":2}},"goal":"hack","cycleLen":"abc"}');
const ep = B.cleanProfile(evil);
ok(ep.id !== '__proto__', 'proto id rejected (' + ep.id + ')');
ok(ep.days['2026-01-01'] && ep.days['2026-01-01'].flow === 5, 'flow clamped to 5');
ok(JSON.stringify(ep.days['2026-01-01'].sym) === '{"cramps":3}', 'unknown/proto symptoms dropped: ' + JSON.stringify(ep.days['2026-01-01'].sym));
ok(!('2026-02-30' in ep.days), 'invalid date dropped');
ok(ep.goal === 'track' && ep.cycleLen === 28, 'bad enums/defaults fixed');
ok(({}).x === undefined, 'no prototype pollution');
ok(B.esc(ep.name).indexOf('<') < 0, 'esc() neutralises markup');

console.log('\n[5] Date helpers');
ok(isoOf(dnOf('2026-12-09')) === '2026-12-09', 'iso roundtrip');
ok(B.wdOf(dnOf('2026-12-09')) === 3, 'Dec 9 2026 is Wednesday (' + B.wdOf(dnOf('2026-12-09')) + ')');
ok(B.validISO('2024-02-29') && !B.validISO('2025-02-29'), 'leap day validation');
ok(B.daysInMonth(dnOf('2026-02-10')) === 28, 'days in Feb 2026');

(async () => {
  console.log('\n[6] Crypto');
  const pkg = await B.Crypt.encrypt('hello 💗 world', 'pass1234', 20000);
  ok((await B.Crypt.open(pkg, 'pass1234')) === 'hello 💗 world', 'AES-GCM roundtrip');
  let bad = false; try { await B.Crypt.open(pkg, 'wrong'); } catch (e) { bad = true; } ok(bad, 'wrong passphrase rejected');
  const h1 = await B.Crypt.pinHash('1234', B.Crypt.randSalt()); ok(h1.length === 64, 'pin hash length');
  console.log(fails ? '\n' + fails + ' FAILURES' : '\nALL OK'); process.exit(fails ? 1 : 0);
})();
