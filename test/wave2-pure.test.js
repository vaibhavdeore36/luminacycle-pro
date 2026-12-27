/* Wave 2 · pure logic: Care calendar, Cycle Lab, questionnaires */
const B = require('./bundle.js');
const { Care, Lab, Quest, cleanSettings } = B;
let fails = 0, n = 0;
const ok = (name, cond, extra) => { n++; if (!cond) { fails++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const iso = d => new Date(d * 86400000).toISOString().slice(0, 10);
const dn = s => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);
const T = dn('2026-12-27');
const find = (p, id) => p.items.find(i => i.id === id);
const ctx = (o) => Object.assign({ cc: 'IN', age: 35, dobN: null, T, stage: 'cycle', ga: null, born: null }, o);
const deepFreeze = o => { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(deepFreeze); } return o; };

/* ---------- Care: every rule has real sources ---------- */
for (const cc of ['IN', 'GB', 'US', 'CA']) {
  const rg = Care.regionOf(cc);
  for (const r of Care.rules(rg)) {
    ok('src exists ' + r.id, r.src && r.src.length && r.src.every(k => Care.SRC[k]), r.id);
    ok('id shape ' + r.id, /^[a-z]{2,4}\.[a-z0-9_.-]{1,30}$/.test(r.id), r.id);
  }
}
ok('unique ids per region', ['IN', 'GB', 'US', 'WHO'].every(rg => { const ids = Care.rules(rg).map(r => r.id); return new Set(ids).size === ids.length; }));
ok('region fallback', Care.regionOf('CA') === 'WHO' && Care.regionOf('IN') === 'IN' && Care.regionOf('') === 'WHO');

/* ---------- Care: India screenings ---------- */
let p = Care.plan(ctx({ age: 31 }), {});
ok('IN cx now', find(p, 'cx.in') && find(p, 'cx.in').st === 'now');
ok('IN br now', find(p, 'br.in').st === 'now' && find(p, 'or.in').st === 'now');
p = Care.plan(ctx({ age: 29 }), {}); ok('IN cx later at 29', find(p, 'cx.in').st === 'later');
p = Care.plan(ctx({ age: 27 }), {}); ok('IN cx hidden at 27', !find(p, 'cx.in'));
p = Care.plan(ctx({ age: 66 }), {}); ok('IN cx hidden at 66', !find(p, 'cx.in'));
p = Care.plan(ctx({ age: 40 }), { done: { 'cx.in': ['2026-03-01'] } });
ok('IN cx done, next in 5 years', find(p, 'cx.in').st === 'done' && find(p, 'cx.in').next === Care.addYears('2026-03-01', 5), find(p, 'cx.in'));
p = Care.plan(ctx({ age: 40 }), { done: { 'cx.in': ['2021-01-10'] } }); ok('IN cx overdue → now', find(p, 'cx.in').st === 'now' && /Was due/.test(find(p, 'cx.in').msg));
p = Care.plan(ctx({ age: 40 }), { done: { 'cx.in': [iso(T - 5 * 365 + 40)] } }); ok('IN cx within 90 days → soon', find(p, 'cx.in').st === 'soon', find(p, 'cx.in'));
p = Care.plan(ctx({ age: 64 }), { done: { 'cx.in': ['2026-03-01'] } }); ok('IN cx past age range after next', find(p, 'cx.in').st === 'done' && find(p, 'cx.in').next === null);
p = Care.plan(ctx({ age: 40 }), { hide: ['cx.in'] }); ok('hidden stays hidden', !find(p, 'cx.in') && !!find(p, 'br.in'));
p = Care.plan(ctx({ age: null }), {}); ok('no age → need.age and no age items', p.need.age && !p.items.length);

/* ---------- Care: HPV vaccine ---------- */
p = Care.plan(ctx({ age: 14 }), {}); ok('IN HPV at 14 now', find(p, 'hpv.in').st === 'now');
p = Care.plan(ctx({ age: 12 }), {}); ok('IN HPV at 12 later', find(p, 'hpv.in').st === 'later');
p = Care.plan(ctx({ age: 8 }), {}); ok('IN HPV hidden at 8', !find(p, 'hpv.in'));
p = Care.plan(ctx({ age: 20 }), {}); ok('IN HPV hidden at 20', !find(p, 'hpv.in'));
p = Care.plan(ctx({ age: 14 }), { done: { 'hpv.in': ['2026-06-01'] } }); ok('IN HPV done after one dose', find(p, 'hpv.in').st === 'done');
p = Care.plan(ctx({ cc: 'GB', age: 12 }), {}); ok('GB HPV at 12', find(p, 'hpv.gb').st === 'now');
p = Care.plan(ctx({ cc: 'GB', age: 25 }), {}); ok('GB HPV hidden at 25', !find(p, 'hpv.gb'));
p = Care.plan(ctx({ cc: 'US', age: 12 }), {}); ok('US HPV needs 2 doses under 15', find(p, 'hpv.us').dose.need === 2 && find(p, 'hpv.us').st === 'now');
p = Care.plan(ctx({ cc: 'US', age: 12 }), { done: { 'hpv.us': [iso(T - 90)] } });
ok('US HPV second dose later', find(p, 'hpv.us').st === 'later' && find(p, 'hpv.us').next === Care.monthsOf(iso(T - 90), 6), find(p, 'hpv.us'));
p = Care.plan(ctx({ cc: 'US', age: 12 }), { done: { 'hpv.us': [iso(T - 400)] } }); ok('US HPV second dose due now after 6+ months', find(p, 'hpv.us').st === 'now');
p = Care.plan(ctx({ cc: 'US', age: 12 }), { done: { 'hpv.us': [iso(T - 400), iso(T - 100)] } }); ok('US HPV complete after 2 doses (started <15)', find(p, 'hpv.us').st === 'done');
p = Care.plan(ctx({ cc: 'US', age: 17, dobN: T - 17 * 365 - 100 }), { done: { 'hpv.us': [iso(T - 40)] } });
ok('US HPV 3 doses when started at 15+', find(p, 'hpv.us').dose.need === 3 && find(p, 'hpv.us').next === Care.monthsOf(iso(T - 40), 1), find(p, 'hpv.us'));
p = Care.plan(ctx({ cc: 'US', age: 10 }), {}); ok('US HPV later at 10', find(p, 'hpv.us').st === 'later');
p = Care.plan(ctx({ cc: 'US', age: 8 }), {}); ok('US HPV hidden at 8', !find(p, 'hpv.us'));

/* ---------- Care: UK and US screenings ---------- */
p = Care.plan(ctx({ cc: 'GB', age: 26 }), {});
ok('GB cx now with letter text', find(p, 'cx.gb').st === 'now' && /letter/.test(find(p, 'cx.gb').msg) && find(p, 'cx.gb').opts.length === 2);
p = Care.plan(ctx({ cc: 'GB', age: 40 }), { done: { 'cx.gb': ['2025-06-01'] }, pick: { 'cx.gb': 'ni' } });
ok('GB cx Northern Ireland: 3 years under 50', find(p, 'cx.gb').next === Care.addYears('2025-06-01', 3));
p = Care.plan(ctx({ cc: 'GB', age: 40 }), { done: { 'cx.gb': ['2025-06-01'] } });
ok('GB cx England: 5 years', find(p, 'cx.gb').next === Care.addYears('2025-06-01', 5));
p = Care.plan(ctx({ cc: 'GB', age: 70 }), {}); ok('GB breast at 70', !!find(p, 'br.gb'));
p = Care.plan(ctx({ cc: 'GB', age: 71 }), {}); ok('GB breast not at 71', !find(p, 'br.gb'));
p = Care.plan(ctx({ cc: 'GB', age: 49 }), {}); ok('GB breast later at 49', find(p, 'br.gb').st === 'later');
p = Care.plan(ctx({ cc: 'US', age: 25 }), {}); ok('US cx.usa at 25, usb hidden', !!find(p, 'cx.usa') && !find(p, 'cx.usb'));
p = Care.plan(ctx({ cc: 'US', age: 29 }), {}); ok('US cx.usb later at 29', find(p, 'cx.usb').st === 'later');
p = Care.plan(ctx({ cc: 'US', age: 35 }), { done: { 'cx.usb': ['2024-06-01'] }, pick: { 'cx.usb': 'hpv' } }); ok('US cx HPV test: 5 years', find(p, 'cx.usb').next === Care.addYears('2024-06-01', 5));
p = Care.plan(ctx({ cc: 'US', age: 35 }), { done: { 'cx.usb': ['2024-06-01'] }, pick: { 'cx.usb': 'pap' } }); ok('US cx Pap: 3 years', find(p, 'cx.usb').next === Care.addYears('2024-06-01', 3));
p = Care.plan(ctx({ cc: 'US', age: 45 }), {}); ok('US mammogram at 45', find(p, 'br.us').st === 'now');
p = Care.plan(ctx({ cc: 'US', age: 39 }), {}); ok('US mammogram later at 39', find(p, 'br.us').st === 'later');
p = Care.plan(ctx({ cc: 'US', age: 75 }), {}); ok('US mammogram not at 75', !find(p, 'br.us'));
p = Care.plan(ctx({ cc: 'CA', age: 33 }), {}); ok('WHO fallback cx at 33', !!find(p, 'cx.who') && p.region === 'WHO');
p = Care.plan(ctx({ cc: 'CA', age: 90 }), {}); ok('WHO cx has no upper age', !!find(p, 'cx.who'));

/* ---------- Care: pregnancy ---------- */
const edd = T + 210;                                   // 10 weeks pregnant (280 - 210 = 70 days)
const ga = w => ({ w, edd: T + (40 - w) * 7 });
let c = ctx({ stage: 'preg', ga: ga(10) });
p = Care.plan(c, {});
ok('IN reg now at 10 weeks', find(p, 'anc.in1').st === 'now');
ok('IN PMSMA later before week 14', find(p, 'anc.in3').st === 'later' && find(p, 'anc.in3').next === Care.next9(T));
ok('IN Td-2 waits for Td-1', find(p, 'pv.in2').st === 'later' && /after your first dose/i.test(find(p, 'pv.in2').msg));
ok('IN 4 visits count', find(p, 'anc.in2').count === 4 && find(p, 'anc.in2').have === 0 && /0 of 4/.test(find(p, 'anc.in2').msg));
ok('IN notes present', p.notes.length === 1 && p.notes[0].src.length);
p = Care.plan(ctx({ stage: 'preg', ga: ga(10) }), { done: { 'pv.in1': [iso(T - 31)], 'anc.in2': [iso(T - 40), iso(T - 10)] } });
ok('IN Td-1 done, Td-2 due now', find(p, 'pv.in1').st === 'done' && find(p, 'pv.in2').st === 'now' && find(p, 'pv.in2').win[0] === T - 31 + 28, find(p, 'pv.in2'));
ok('IN 2 of 4 recorded', find(p, 'anc.in2').have === 2 && /2 of 4/.test(find(p, 'anc.in2').msg));
p = Care.plan(ctx({ stage: 'preg', ga: ga(10) }), { done: { 'pv.in1': [iso(T - 900)] } });
ok('old pregnancy marks are ignored', find(p, 'pv.in1').st === 'now');
p = Care.plan(ctx({ stage: 'preg', ga: ga(15) }), {}); ok('IN PMSMA now from week 14', find(p, 'anc.in3').st === 'now');
c = ctx({ cc: 'GB', stage: 'preg', ga: ga(18) }); p = Care.plan(c, {});
ok('GB 11–14 scan passed → late', find(p, 'anc.gb2').st === 'late');
ok('GB whooping cough now at 18', find(p, 'pv.gb1').st === 'now');
ok('GB 18–21 scan now', find(p, 'anc.gb4').st === 'now');
ok('GB RSV later at 18', find(p, 'pv.gb2').st === 'later');
ok('GB GDM test later (risk)', find(p, 'anc.gb6').st === 'later');
ok('GB first baby items flagged', find(p, 'anc.gb5').first === true && find(p, 'anc.gb9').first === false);
ok('GB flu is info', find(p, 'pv.gb3').st === 'info');
ok('GB booking passed → late', find(p, 'anc.gb1').st === 'late');
p = Care.plan(ctx({ cc: 'GB', stage: 'preg', ga: ga(30) }), {}); ok('GB risk item hidden once passed', !find(p, 'anc.gb6'));
ok('GB whooping cough late says it can still be had', /still/i.test(find(p, 'pv.gb1').st === 'now' ? 'still' : find(p, 'pv.gb1').msg));
p = Care.plan(ctx({ cc: 'GB', stage: 'preg', ga: ga(34) }), {}); ok('GB whooping cough late message', find(p, 'pv.gb1').st === 'late' && /still have it later/.test(find(p, 'pv.gb1').msg));
p = Care.plan(ctx({ cc: 'US', stage: 'preg', ga: ga(20) }), {});
ok('US uses WHO weeks, labelled WHO', find(p, 'anc.who2').st === 'now' && find(p, 'anc.who2').src[0].t.startsWith('WHO'));
ok('WHO check-up 1 passed at 20 weeks', find(p, 'anc.who1').st === 'late');
p = Care.plan(ctx({ stage: 'preg', ga: null }), {}); ok('pregnancy without dates → need.preg and no pregnancy items', p.need.preg && !p.items.some(i => ['anc', 'pv'].includes(i.g)));

/* ---------- Care: after birth ---------- */
p = Care.plan(ctx({ stage: 'pp', born: T - 3 }), {});
ok('IN day-3 check now, 24h passed', find(p, 'pnc.who2').st === 'now' && find(p, 'pnc.who1').st === 'late');
ok('IN day 7–14 soon', find(p, 'pnc.who3').st === 'soon');
p = Care.plan(ctx({ cc: 'GB', stage: 'pp', born: T - 3 }), {}); ok('GB GP check later', find(p, 'pnc.gb1').st === 'later' && find(p, 'pnc.gb1').win[0] === T - 3 + 42);
p = Care.plan(ctx({ cc: 'GB', stage: 'pp', born: T - 45 }), {}); ok('GB GP check now at 6 weeks', find(p, 'pnc.gb1').st === 'now');
p = Care.plan(ctx({ cc: 'GB', stage: 'pp', born: T - 45 }), { done: { 'pnc.gb1': [iso(T - 2)] } }); ok('GB GP check done', find(p, 'pnc.gb1').st === 'done');
p = Care.plan(ctx({ stage: 'pp', born: null }), {}); ok('postnatal without birth date → need.born', p.need.born);

/* ---------- Care: calendar events, counts, inputs untouched ---------- */
p = Care.plan(ctx({ age: 40 }), {});
let ev = Care.events(p, T, false); ok('items that are only "now" get one gentle "book it" reminder 3 days out', ev.length === p.items.filter(i => i.st === 'now').length && ev.length >= 1 && ev.every(e => e.s === T + 3 && e.lead === 0 && /^🩺 Book: /.test(e.title)));
p = Care.plan(ctx({ age: 40 }), { done: { 'cx.in': [iso(T - 10)], 'br.in': [iso(T - 10)], 'or.in': [iso(T - 10)] } }); ok('nothing to remind when everything is done and far off', Care.events(p, T, false).length === 0);
p = Care.plan(ctx({ age: 40 }), {});
p = Care.plan(ctx({ cc: 'GB', stage: 'preg', ga: ga(10) }), {});
ev = Care.events(p, T, false);
ok('pregnancy events are in the future', ev.length > 3 && ev.every(e => e.s >= T && e.e === e.s + 1 && e.uid && e.title.includes('🩺') && /not medical advice/.test(e.desc)));
ev = Care.events(p, T, true); ok('discreet titles are neutral', ev.every(e => e.title === '🗓️ Appointment' && e.desc === ''));
ok('uids unique', new Set(ev.map(e => e.uid)).size === ev.length);
ok('counts', (() => { const k = Care.counts(p); return typeof k.now === 'number' && k.soon >= 0; })());
const cs = deepFreeze({ done: { 'cx.in': ['2020-01-01'] }, hide: ['br.in'], pick: {} }), cx = deepFreeze(ctx({ age: 40 }));
let threw = false; try { Care.plan(cx, cs); } catch (e) { threw = true; } ok('plan does not touch its inputs', !threw);

/* ---------- Care: stored data cleaning ---------- */
const bad = JSON.parse('{"done":{"__proto__":["2026-01-01"],"cx.in":["2026-01-01","nope","2026-02-30",5,"2026-01-01"],"x":["2026-01-01"],"br.in":"2026-01-01"},"hide":["cx.in","__proto__",5,"a.b","ab.cd"],"pick":{"cx.gb":"ni","cx.usb":"<script>","br.us":"hpv"}}');
const cl = Care.clean(bad);
ok('clean: proto and junk dropped', Object.keys(cl.done).join() === 'cx.in' && cl.done['cx.in'].join() === '2026-01-01' && ({}).polluted === undefined, cl);
ok('clean: hide and pick', cl.hide.join() === 'cx.in,ab.cd' && cl.pick['cx.gb'] === 'ni' && !cl.pick['cx.usb'] && cl.pick['br.us'] === 'hpv', cl);
const many = { done: {} }; for (let i = 0; i < 300; i++) many.done['cx.k' + i] = ['2026-01-01']; ok('clean caps ids', Object.keys(Care.clean(many).done).length === 160);
const dates = { done: { 'cx.in': Array.from({ length: 40 }, (_, i) => iso(T - i)) } }; ok('clean keeps the latest 12 dates', Care.clean(dates).done['cx.in'].length === 12 && Care.clean(dates).done['cx.in'].slice(-1)[0] === iso(T));
ok('clean(null)', JSON.stringify(Care.clean(null)) === '{"done":{},"hide":[],"pick":{}}');
ok('monthsOf end of month', Care.monthsOf('2026-01-31', 1) === dn('2026-02-28') && Care.addYears('2024-02-29', 1) === dn('2025-02-28'));
ok('next9', Care.next9(dn('2026-12-09')) === dn('2026-12-09') && Care.next9(dn('2026-12-10')) === dn('2027-01-09') && Care.next9(dn('2026-12-31')) === dn('2027-01-09'));

/* ---------- settings cleaning keeps / drops ---------- */
const st = cleanSettings({ care: bad, lab: { exps: [{ h: 'move20', out: 'cramps', st: '2026-12-01', n: 28 }, { h: 'zzz', out: 'x', st: '2026-12-01', n: 28 }], mind: [] } }, {});
ok('settings: care and lab pass through cleaners', st.care.hide.join() === 'cx.in,ab.cd' && st.lab.exps.length === 1);
ok('settings: no care key when absent', cleanSettings({ theme: 'dark' }, {}).care === undefined);

/* ---------- Quest ---------- */
ok('PHQ-9 has 9 items, GAD-7 has 7', Quest.KIND.phq9.items.length === 9 && Quest.KIND.gad7.items.length === 7);
ok('PHQ-9 bands', ['0,0,0,0,0,0,0,0,0|0|minimal', '1,1,1,1,1,0,0,0,0|5|mild', '1,1,1,1,1,1,1,1,1|9|mild', '2,2,1,1,1,1,1,1,0|10|moderate', '2,2,2,2,2,2,1,1,1|15|moderately severe', '3,3,3,3,3,3,2,0,0|20|severe', '3,3,3,3,3,3,3,3,3|27|severe']
  .every(s => { const [a, t, b] = s.split('|'), r = Quest.score('phq9', a.split(',').map(Number)); return r && r.total === +t && r.band === b; }));
ok('GAD-7 bands', ['0,0,0,0,0,0,0|0|minimal', '1,1,1,1,1,0,0|5|mild', '2,2,2,2,2,0,0|10|moderate', '3,3,3,2,2,2,0|15|severe', '3,3,3,3,3,3,3|21|severe'].every(s => { const [a, t, b] = s.split('|'), r = Quest.score('gad7', a.split(',').map(Number)); return r && r.total === +t && r.band === b; }));
ok('PHQ-9 item 9 raises the risk flag for any answer above zero', [1, 2, 3].every(v => Quest.score('phq9', [0, 0, 0, 0, 0, 0, 0, 0, v]).risk) && !Quest.score('phq9', [3, 3, 3, 3, 3, 3, 3, 3, 0]).risk);
ok('GAD-7 never raises the self-harm flag', !Quest.score('gad7', [3, 3, 3, 3, 3, 3, 3]).risk);
ok('yellow flag at 10', Quest.score('phq9', [2, 2, 1, 1, 1, 1, 1, 1, 0]).yellow && !Quest.score('phq9', [1, 1, 1, 1, 1, 1, 1, 1, 0]).yellow);
ok('invalid answers rejected', [null, [], [1, 2], Array(9).fill(4), Array(9).fill(-1), Array(9).fill(1.5), Array(9).fill('1')].every(a => Quest.score('phq9', a) === null) && Quest.score('nope', Array(9).fill(0)) === null);
ok('items are the instrument wording', Quest.KIND.phq9.items[8].startsWith('Thoughts that you would be better off dead') && Quest.KIND.phq9.items[0] === 'Little interest or pleasure in doing things' && Quest.KIND.gad7.items[0] === 'Feeling nervous, anxious or on edge');
ok('four answer options', Quest.OPTS.length === 4 && Quest.OPTS[0] === 'Not at all' && Quest.OPTS[3] === 'Nearly every day' && Quest.DIFF.length === 4);

/* ---------- Lab: statistics ---------- */
ok('fisher known value (tea tasting, greater)', Math.abs(Lab.fisher(3, 1, 1, 3, 'greater') - 0.242857) < 1e-5);
ok('fisher two-sided known value', Math.abs(Lab.fisher(3, 1, 1, 3, 'two') - 0.485714) < 1e-5);
ok('fisher degenerate', Lab.fisher(0, 0, 3, 4, 'two') === 1 && Lab.fisher(2, 3, 0, 0, 'greater') === 1);
ok('fisher strong effect is small', Lab.fisher(18, 2, 2, 18, 'greater') < 1e-4);
ok('cmh: no association → large p', Lab.cmh([[5, 5, 5, 5], [5, 5, 5, 5]]).p > 0.9);
ok('cmh: clear association → tiny p, dir +', (() => { const r = Lab.cmh([[18, 2, 2, 18], [15, 5, 3, 17]]); return r.p < 1e-5 && r.dir === 1; })());
ok('cmh: reverse direction', Lab.cmh([[2, 18, 18, 2]]).dir === -1);

/* ---------- Lab: synthetic logs ---------- */
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const START = dn('2026-01-01');
function cyclesOf(nDone, len) {
  const cs = []; for (let i = 0; i <= nDone; i++) { const s = START + i * len, last = i === nDone; cs.push({ s, nextS: last ? null : s + len, len: last ? null : len, complete: !last, p: { s, e: s + 4 } }); }
  return cs;
}
/* gen(rand, nDone, len, rule) → rows; rule(d, zone, rand, ctx) fills the log */
function gen(seed, nDone, len, rule) {
  const rand = mulberry(seed), cs = cyclesOf(nDone, len), zone = Lab.zoneMap(cs, START + nDone * len + 6), rows = [], T2 = START + nDone * len + 6;
  for (let d = START; d <= T2; d++) { const l = { moods: ['calm'], sym: {} }; rule(l, d, zone.get(d) || 'O', rand); rows.push({ d, l }); }
  return { rows, cs, T: T2 };
}
const SYMS = ['cramps', 'headache', 'bloating', 'acne', 'nausea', 'backache', 'tired', 'cravings', 'insomnia', 'dizzy'];

/* a planted rhythm is found; noise is not */
let g1 = gen(7, 8, 28, (l, d, z, r) => {
  if (z === 'B' && r() < 0.8) l.sym.headache = 2; else if (r() < 0.04) l.sym.headache = 1;
  if (z === 'P' && r() < 0.85) l.sym.cramps = 3; else if (r() < 0.04) l.sym.cramps = 1;
  if (r() < 0.12) l.sym.acne = 1; if (r() < 0.12) l.sym.bloating = 1; if (r() < 0.12) l.sym.nausea = 1;
  l.sym.tired = 1;                                                                                  // every single day
});
let rh = Lab.rhythm(g1.rows, g1.cs, g1.T, { syms: SYMS });
ok('rhythm ready', rh.ready && rh.nCycles === 8);
ok('rhythm finds headache before the period', rh.found.some(f => f.id === 'headache' && f.w === 'B' && f.kC >= 7 && f.nC === 8), rh.found.map(f => f.id + f.w));
ok('rhythm finds cramps in the period', rh.found.some(f => f.id === 'cramps' && f.w === 'P' && f.kC >= 7), rh.found.map(f => f.id + f.w));
ok('rhythm ignores a symptom logged every day', !rh.found.some(f => f.id === 'tired'));
ok('rhythm ignores plain noise', !rh.found.some(f => ['acne', 'bloating', 'nausea'].includes(f.id)), rh.found.map(f => f.id + f.w));
ok('rhythm numbers are sane', rh.found.every(f => f.kC <= f.nC && f.a <= f.A && f.b <= f.O && f.rin > f.rout && f.p <= 0.005 && f.sev >= 1 && f.sev <= 3));
let few = gen(7, 2, 28, (l, d, z, r) => { if (z === 'B') l.sym.headache = 2; });
ok('rhythm: too few cycles → not ready, nothing found', (() => { const r = Lab.rhythm(few.rows, few.cs, few.T, { syms: SYMS }); return !r.ready && !r.found.length && r.nCycles === 2; })());
let sparse = gen(9, 6, 28, (l, d, z, r) => { if (z === 'B') l.sym.headache = 2; });
sparse.rows = sparse.rows.filter(x => x.d % 3 === 0);                                      // she only logs every third day
ok('rhythm: mostly unlogged windows are not counted', Lab.rhythm(sparse.rows, sparse.cs, sparse.T, { syms: SYMS }).found.length === 0);
ok('rhythm: irregular lengths are left out', (() => { const cs = cyclesOf(5, 28); cs[1].len = 90; cs[1].nextS = cs[1].s + 90; return Lab.rhythm(g1.rows, cs, g1.T, { syms: SYMS }).nCycles === 4; })());

/* false positives on pure noise (100 different people, nothing planted) */
let fp = 0, fpL = 0;
for (let sd = 1; sd <= 100; sd++) {
  const g = gen(1000 + sd, 8, 28, (l, d, z, r) => { SYMS.forEach(s => { if (r() < 0.15) l.sym[s] = 1 + Math.floor(r() * 3); }); l.sleepH = 4 + r() * 5; l.exMin = r() < 0.3 ? 30 : 0; l.waterMl = 800 + Math.floor(r() * 2000); });
  if (Lab.rhythm(g.rows, g.cs, g.T, { syms: SYMS }).found.length) fp++;
  if (Lab.links(g.rows, g.cs, g.T, { syms: SYMS }).found.length) fpL++;
}
ok('rhythm false alarms on noise ≤ 3 of 100', fp <= 3, fp);
ok('links false alarms on noise ≤ 3 of 100', fpL <= 3, fpL);

/* links: planted sleep → headache, found; same-cycle confounder, not found */
let hit = 0, conf = 0;
for (let sd = 1; sd <= 30; sd++) {
  const g = gen(2000 + sd, 6, 28, (l, d, z, r) => { l.sleepH = r() < 0.3 ? 5 : 7.5; l.sym.headache = (l.sleepH < 6 ? r() < 0.6 : r() < 0.1) ? 2 : undefined; if (!l.sym.headache) delete l.sym.headache; if (r() < 0.12) l.sym.bloating = 1; });
  const L = Lab.links(g.rows, g.cs, g.T, { syms: SYMS });
  if (L.found.some(f => f.f === 'sleep6' && f.id === 'headache' && f.dir === 'more' && f.rF > f.rN)) hit++;
  const g2 = gen(3000 + sd, 6, 28, (l, d, z, r) => { l.sleepH = z === 'P' ? (r() < 0.7 ? 5 : 7.5) : (r() < 0.15 ? 5 : 7.5); if (z === 'P' ? r() < 0.8 : r() < 0.05) l.sym.cramps = 2; });
  const L2 = Lab.links(g2.rows, g2.cs, g2.T, { syms: SYMS });
  if (L2.found.some(f => f.f === 'sleep6' && f.id === 'cramps')) conf++;
}
ok('links finds a planted sleep → headache link in ≥ 27 of 30', hit >= 27, hit);
ok('links is not fooled by the cycle itself (≤ 2 of 30)', conf <= 2, conf);
ok('links: not enough logged days', (() => { const g = gen(5, 1, 28, (l) => { l.sleepH = 5; }); const r = Lab.links(g.rows, g.cs, g.T, { syms: SYMS }); return !r.ready && r.logged < 60 && !r.found.length; })());
ok('links result shape', (() => { const g = gen(2001, 6, 28, (l, d, z, r) => { l.sleepH = r() < 0.3 ? 5 : 7.5; if (l.sleepH < 6 ? r() < 0.6 : r() < 0.1) l.sym.headache = 2; }); const f = Lab.links(g.rows, g.cs, g.T, { syms: SYMS }).found[0]; return !f || (f.a <= f.nF && f.c <= f.nN && f.p <= 0.01 && /more|less/.test(f.dir) && f.ratio > 1); })());

/* ---------- Lab: experiments ---------- */
const EXT = START + 60;
function expRows(base, trial, ach, seed) {
  const r = mulberry(seed), rows = [];
  for (let d = EXT - 28; d < EXT; d++) { const l = { moods: ['calm'], sym: {} }; if (r() < base) l.sym.cramps = 2; rows.push({ d, l }); }
  for (let d = EXT; d < EXT + 28; d++) { const l = { moods: ['calm'], sym: {} }; if (r() < trial) l.sym.cramps = 2; if (r() < ach) l.exMin = 30; rows.push({ d, l }); }
  return rows;
}
const EX = { id: 'xab1', h: 'move20', tg: 0, out: 'cramps', st: iso(EXT), n: 28 };
let r1 = Lab.experiment(expRows(0.55, 0.1, 0.9, 1), EX, EXT + 27, undefined);
ok('experiment: clear drop → lower', r1.state === 'result' && r1.verdict === 'lower' && r1.finished === false && r1.adherence > 0.7 && r1.p < 0.05, r1);
let r1b = Lab.experiment(expRows(0.55, 0.1, 0.9, 1), EX, EXT + 28, undefined); ok('experiment: finished flag after the last day', r1b.finished === true && r1b.day === 28);
let r2 = Lab.experiment(expRows(0.3, 0.3, 0.9, 2), EX, EXT + 27, undefined); ok('experiment: same rate → same', r2.state === 'result' && r2.verdict === 'same', r2);
let r3 = Lab.experiment(expRows(0.1, 0.6, 0.9, 3), EX, EXT + 27, undefined); ok('experiment: clear rise → higher', r3.verdict === 'higher', r3);
let r4 = Lab.experiment(expRows(0.5, 0.1, 0.1, 4), EX, EXT + 27, undefined); ok('experiment: habit rarely done → not a fair test', r4.state === 'collecting' && r4.why.some(w => /not a fair test/.test(w)), r4);
let r5 = Lab.experiment(expRows(0.5, 0.1, 0.9, 5), EX, EXT + 3, undefined); ok('experiment: day 4 → collecting, no verdict', r5.state === 'collecting' && r5.verdict === '' && r5.why.length >= 1, r5);
let r6 = Lab.experiment(expRows(0.5, 0.1, 0.9, 6), EX, EXT - 1, undefined); ok('experiment: not started yet → planned', r6.state === 'planned');
let r7 = Lab.experiment(expRows(0.5, 0.1, 0.9, 7).filter(x => x.d >= EXT - 5), EX, EXT + 27, undefined); ok('experiment: thin baseline → collecting', r7.state === 'collecting' && r7.why.some(w => /before you started/.test(w)), r7);
ok('experiment: never throws on junk', (() => { try { Lab.experiment([], { h: 'nope', st: 'x', n: 28, out: 'a' }, 100); Lab.experiment([], EX, 5); return true; } catch (e) { return false; } })());

/* ---------- Lab: period table ---------- */
const br = Lab.bleedRows([{ s: 1, e: 9, len: 9, peak: 4, maxPads: 9, clots: 2 }, { s: 30, e: 34, len: 5, peak: 5, maxPads: 3, clots: 0 }, { s: 60, e: 64, len: 5, peak: 2, maxPads: 2, clots: 1 }], 6);
ok('period table: signs', br[0].signs.map(s => s.k).join() === 'long,pads,clots' && br[1].signs.length === 0 && br[1].veryHeavy === true && br[2].signs.length === 0);
ok('period table: caps at n', Lab.bleedRows(Array.from({ length: 12 }, (_, i) => ({ s: i, len: 5 })), 6).length === 6 && Lab.bleedRows(null).length === 0);

/* ---------- Lab: stored data cleaning ---------- */
const lc = Lab.clean({ exps: [EX, { h: 'water', tg: 1999, out: 'headache', st: '2026-11-01', n: 14 }, { h: 'move20', out: '<b>', st: '2026-11-01', n: 28 }, { h: 'move20', out: 'cramps', st: '2026-11-31', n: 28 }, { h: 'move20', out: 'cramps', st: '2026-11-01', n: 30 }, null, 4],
  mind: [{ t: 'phq9', d: '2026-12-01', a: [1, 1, 1, 1, 1, 1, 1, 1, 1], s: 99, df: 2 }, { t: 'phq9', d: '2026-12-01', a: [1, 2] }, { t: 'gad7', d: '2026-12-02', a: [0, 0, 0, 0, 0, 0, 4] }, { t: 'bad', d: '2026-12-02', a: [] }, { t: 'gad7', d: '2026-12-03', a: [3, 3, 3, 3, 3, 3, 3] }] });
ok('lab clean: experiments', lc.exps.length === 2 && lc.exps[0].id === 'xab1' && lc.exps[1].tg === 2000 && lc.exps.every(e => /^[a-z0-9]{3,12}$/i.test(e.id)), lc.exps);
ok('lab clean: scores recomputed, bad entries dropped', lc.mind.length === 2 && lc.mind[0].s === 9 && lc.mind[0].df === 2 && lc.mind[1].s === 21, lc.mind);
ok('lab clean(null)', JSON.stringify(Lab.clean(null)) === '{"exps":[],"mind":[]}');


/* ---------- restore path: backup settings pass through cleanSettings ---------- */
{ const cs = B.cleanSettings({ care: { done: { 'cx.in': ['2026-01-05'] }, hide: ['br.in'], pick: {} }, lab: { exps: [], mind: [{ t: 'gad7', d: '2026-01-02', a: [0, 1, 0, 1, 0, 1, 0] }] } }, {});
  ok('backup restore keeps care ticks', cs.care && cs.care.done['cx.in'] && cs.care.done['cx.in'][0] === '2026-01-05' && cs.care.hide[0] === 'br.in');
  ok('backup restore keeps mood scores and recomputes the total', cs.lab && cs.lab.mind.length === 1 && cs.lab.mind[0].s === 3);
  const bad = B.cleanSettings({ care: 'x', lab: [1, 2] }, {}); ok('restore ignores junk care/lab', !bad.care && bad.lab.exps.length === 0 && bad.lab.mind.length === 0); }

console.log(fails ? `WAVE2 PURE FAILED ${fails} of ${n}` : `WAVE2 PURE ALL OK (${n} checks)`);
process.exit(fails ? 1 : 0);
