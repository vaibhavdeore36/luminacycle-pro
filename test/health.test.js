const L = require('./bundle.js'); const { Health, Preg, Meds } = L; let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const dn = L.dnOf, T = dn('2026-12-12');
// age keeps itself current
ok(Health.ageOf({ age: { v: 29, on: '2025-12-12' } }, T) === 30, 'age +1 after a year');
ok(Health.ageOf({ age: { v: 29, on: '2026-06-01' } }, T) === 29, 'age same within year');
ok(Health.ageOf({ dob: '2000-12-13', age: { v: 1, on: '' } }, T) === 25 && Health.ageOf({ dob: '2000-12-12' }, T) === 26, 'dob wins, birthday exact');
ok(Health.ageOf({}, T) === null, 'no age');
// pregnancy dating
const pg = { lmp: '2026-06-01', m: 'lmp' }; const g = Preg.ga(pg, dn('2026-12-12'));
ok(Preg.edd(pg) === dn('2027-03-08'), 'EDD = LMP+280 (' + L.isoOf(Preg.edd(pg)) + ')');
ok(g.w === 27 && g.d === 5 && g.tri === 2, 'week 27+5 trimester 2: ' + JSON.stringify(g));
ok(Preg.ga(pg, dn('2026-12-14')).w === 28 && Preg.ga(pg, dn('2026-12-14')).tri === 3, 'week 28+0 is trimester 3');
ok(Preg.ga(pg, dn('2027-03-08')).days === 280 && Preg.ga(pg, dn('2027-03-09')).days === 281, 'on EDD = 40+0');
ok(Preg.ga({ lmp: '2026-06-01' }, dn('2026-08-30')).tri === 1 && Preg.ga({ lmp: '2026-06-01' }, dn('2026-08-30')).w === 12, 'wk12 tri1');
ok(Preg.ga({ lmp: '2026-06-01' }, dn('2026-09-07')).tri === 2, 'wk14 tri2');
ok(Preg.ga({ edd: '2027-01-01', m: 'edd' }, dn('2027-01-01')).days === 280, 'edd mode');
ok(Preg.ga(null, T) === null, 'no preg');
// IOM 2009
ok(Preg.wgRange(22).lo === 11.5 && Preg.wgRange(22).hi === 16, 'normal bmi 11.5-16');
ok(Preg.wgRange(17).cat === 'under' && Preg.wgRange(27).cat === 'over' && Preg.wgRange(32).cat === 'obese', 'bmi cats');
const b40 = Preg.wgBand(22, 40); ok(b40.lo === 11.5 && b40.hi === 16, 'band at 40 = total'); ok(Preg.wgBand(22, 13).hi === 2, 'band at 13 = 2kg');
ok(Math.abs(Preg.bmi(60, 160) - 23.4) < 0.1, 'bmi');
// medicines
const m = { id: 'm1', fr: 'bd', start: '2026-12-01', end: '', active: true };
ok(Meds.perDay(m) === 2, 'bd=2'); ok(Meds.onDay(m, dn('2026-12-05')) && !Meds.onDay(m, dn('2026-11-30')), 'start respected');
ok(!Meds.onDay(Object.assign({}, m, { end: '2026-12-03' }), dn('2026-12-04')), 'end respected');
ok(!Meds.onDay(Object.assign({}, m, { fr: 'prn' }), dn('2026-12-05')), 'prn never due');
const w = { fr: 'w1', start: '2026-12-01', active: true }; ok(Meds.onDay(w, dn('2026-12-08')) && !Meds.onDay(w, dn('2026-12-09')), 'weekly');
const pill = { id: 'p', fr: 'cyc21', start: '2026-12-01', active: true };
ok(Meds.onDay(pill, dn('2026-12-21')) && !Meds.onDay(pill, dn('2026-12-22')) && Meds.onDay(pill, dn('2026-12-29')), 'pack 21/7 cycle');
ok(Meds.pack(pill, dn('2026-12-25')).active === false && Meds.pack(pill, dn('2026-12-25')).left === 4, 'pack break left');
const P = { meds: [m], days: { '2026-12-10': { meds: { m1: 2 } }, '2026-12-11': { meds: { m1: 1 } } } };
const ad = Meds.adherence(P, dn('2026-12-10'), dn('2026-12-12'), dn('2026-12-12')); ok(ad.exp === 6 && ad.got === 3 && ad.pct === 50, 'adherence ' + JSON.stringify(ad));
const P2 = { meds: [m, { id: 'm9', fr: 'od', start: '2026-12-01', active: true }], days: { '2026-12-11': { meds: { m1: 2, m9: 1 } } } };
const a1 = Meds.adherence(P2, dn('2026-12-11'), dn('2026-12-11'), dn('2026-12-12'), 'm1'); ok(a1.exp === 2 && a1.got === 2, 'adherence per medicine id ' + JSON.stringify(a1));
const ing = Meds.parseIng('Metformin 500 mg + Glimepiride 1mg'); ok(ing.length === 2 && ing[0].s === 500 && ing[1].u === 'mg', 'parseIng ' + JSON.stringify(ing));
const tg = Health.tagsOf({ stage: 'preg', conds: ['gdm'], modes: { bf: {} }, preg: pg, age: { v: 18, on: '2026-12-01' } }, T); ok(tg.has('preg') && tg.has('gdm') && tg.has('tri2') && tg.has('bf'), 'tags');
// ---- v4 data survives export / import / merge
(async function () {
  const IO = L.IO, td = '2026-12-10';
  const p = L.cleanProfile({ id: 'p1', name: 'T', stage: 'pp', modes: { bf: { since: '2026-11-01' } }, conds: ['pcos', 'thyroid'], age: { v: 31, on: td }, ht: 160, bg: 'B+', preg: null, pp: { date: '2026-11-20', mode: 'cs' },
    meds: [{ id: 'm1', name: 'Levothyroxine', kind: 'rx', dose: '50 mcg', amt: '1 tablet', fr: 'od', times: ['06:30'], food: 'empty', start: '2026-10-01', purpose: 'Thyroid', ing: [{ n: 'Levothyroxine', s: 50, u: 'mcg' }] }, { id: 'm2', name: 'Iron', kind: 'supp', fr: 'bd', times: ['09:00', '21:00'] }],
    vit: [{ id: 'v1', d: td, k: 'bp', a: 118, b: 76, p: 70, t: '08:30' }, { id: 'v2', d: td, k: 'glu', a: 92, c: 'fast' }],
    days: { [td]: { flow: 2, lochia: undefined, lc: 'pink', meds: { m1: 1, m2: 2 }, lh: 'faint', preg: 'faint', x: { lochia: 2, bf: 8, pain: 4, hotN: 3 }, ev: [{ id: 'e1', ty: 'fever', t: 'Fever', x: 'Evening fever, took rest', sv: 2 }], note: 'tired' } } });
  ok(p.stage === 'pp' && p.pp.mode === 'cs' && p.conds.length === 2 && p.vit.length === 2 && p.meds[0].amt === '1 tablet', 'profile v4 fields sanitised');
  const d = p.days[td]; ok(d.lh === 'faint' && d.meds.m2 === 2 && d.x.bf === 8 && d.ev.length === 1 && d.lc === 'pink', 'day v4 fields kept ' + JSON.stringify(d));
  const csv = IO.csvDays(p); ok(/x_kick/.test(csv.split('\n')[0]) && /Iron\*2/.test(csv) && /Fever/.test(csv) && /faint/.test(csv), 'csv has extras, dose counts, events');
  const det = IO.detect(csv, 'x.csv'); ok(det.type === 'csv-days', 'csv detected as days: ' + det.type);
  const nrm = await IO.normalise(det); const q = nrm.profiles[0].days[td];
  ok(q && q.lh === 'faint' && q.preg === 'faint' && q.x && q.x.bf === 8 && q.x.pain === 4 && q.lc === 'pink' && q.ev && q.ev[0].ty === 'fever' && q.ev[0].sv === 2, 'csv round trip ' + JSON.stringify(q));
  const im = nrm.profiles[0].meds.find(m => m.name === 'Iron'); ok(im && q.meds[im.id] === 2, 'dose count round trip');
  // merge brings in vitals, lists and basics without duplicating
  const cur = L.cleanProfile({ id: 'p2', name: 'Cur', days: {} }); IO.mergeInto(cur, p); IO.mergeInto(cur, p);
  ok(cur.vit.length === 2 && cur.meds.length === 2 && cur.age && cur.age.v === 31 && cur.ht === 160, 'merge adds lists once ' + cur.vit.length + '/' + cur.meds.length);
  // backup JSON round trip keeps every v4 field
  const db = { activeId: 'p1', profiles: { p1: p }, settings: L.defSettings ? L.defSettings() : {} };
  const pkg = await IO.buildBackup(db, { scope: 'all', settings: false }), det2 = IO.detect(JSON.stringify(pkg)); ok(det2.type === 'backup', 'backup detected');
  const back = await IO.normalise(det2), bp = back.profiles[0];
  ok(bp.stage === 'pp' && bp.pp.date === '2026-11-20' && bp.conds.includes('thyroid') && bp.vit.length === 2 && bp.meds[0].ing[0].s === 50 && bp.days[td].ev[0].x.includes('Evening') && bp.days[td].x.pain === 4 && bp.age.v === 31 && back.checksumOk !== false, 'backup round trip keeps v4 data');
  console.log(bad ? bad + ' FAILED of ' + n : 'HEALTH+IO ALL OK (' + n + ')');
})();
