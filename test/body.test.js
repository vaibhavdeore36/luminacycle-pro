const L = require('./bundle.js'), { Body } = L; let ok = 0, bad = 0;
const t = (n, c) => { if (!c) { bad++; console.log('FAIL', n); } else ok++; };
const near = (a, b, e) => Math.abs(a - b) <= e;
const T = L.dnOf('2026-12-15'), iso = L.isoOf;
/* BMI and scales */
t('BMI 60 kg / 165 cm = 22.04', near(Body.bmi(60, 165), 22.038, 0.001));
t('no BMI without both numbers', Body.bmi(null, 165) === null && Body.bmi(60, 0) === null);
const cs = (sc, v) => Body.cat(sc, v).label;
t('WHO cut-offs 18.5 / 25 / 30', cs('who', 18.49) === 'Underweight' && cs('who', 18.5) === 'Healthy range' && cs('who', 24.99) === 'Healthy range' && cs('who', 25) === 'Overweight' && cs('who', 29.99) === 'Overweight' && cs('who', 30) === 'Obesity');
t('Asian cut-offs 18.5 / 23 / 27.5', cs('asia', 22.99) === 'Healthy range' && cs('asia', 23) === 'Increased risk' && cs('asia', 27.49) === 'Increased risk' && cs('asia', 27.5) === 'High risk' && cs('asia', 18.4) === 'Underweight');
t('healthy weight for 165 cm: WHO 50.4–67.8, Asian 50.4–62.3', Body.healthyKg(165, 'who').join() === '50.4,67.8' && Body.healthyKg(165, 'asia').join() === '50.4,62.3');
t('BMI Prime and new BMI', Body.prime(22.038) === 0.88 && Body.newBmi(60, 165) === 22.3);
/* waist measures */
t('waist-to-height zones (NICE)', Body.whtr(78, 165).zone === 'healthy' && Body.whtr(78, 165).v === 0.47 && Body.whtr(66, 165).zone === 'healthy' && Body.whtr(65.9, 165).zone === 'below' && Body.whtr(82.5, 165).zone === 'increased' && Body.whtr(81.7, 165).zone === 'healthy' && Body.whtr(99, 165).zone === 'high');
t('waist circumference for women (NHS): 80 and 88', Body.waistZone(79.9) === 'low' && Body.waistZone(80) === 'high' && Body.waistZone(87.9) === 'high' && Body.waistZone(88) === 'veryhigh');
t('waist-hip ratio above 0.85 (WHO)', !Body.whr(80, 100).high && !Body.whr(85, 100).high && Body.whr(86, 100).high && Body.whr(86, 100).v === 0.86);
/* body fat */
const navyCm = (h, w, hp, n) => 495 / (1.29579 - 0.35004 * Math.log10(w + hp - n) + 0.221 * Math.log10(h)) - 450;
t('Navy: 165 cm, waist 80, hip 100, neck 32 ≈ 32.5 %, agrees with the metric form', near(Body.navy(165, 80, 100, 32), 32.5, 0.4) && near(Body.navy(165, 80, 100, 32), navyCm(165, 80, 100, 32), 0.5));
t('Navy: another case agrees with the metric form', near(Body.navy(158, 72, 96, 31), navyCm(158, 72, 96, 31), 0.5) && near(Body.navy(172, 90, 108, 34), navyCm(172, 90, 108, 34), 0.5));
t('RFM = 76 − 20 × height ÷ waist', Body.rfm(165, 78) === 33.7 && Body.rfm(160, 70) === 30.3);
t('Deurenberg adult women', Body.deurenberg(22.038, 30) === 27.9 && Body.deurenberg(22.038, 17) === null);
t('nonsense inputs give nothing', Body.navy(165, 40, 40, 60) === null && Body.rfm(165, 0) === null && Body.navy(165, null, 100, 32) === null);
t('body-fat ranges by age (Gallagher)', Body.fatRange(30).join() === '21,32' && Body.fatRange(45).join() === '23,33' && Body.fatRange(65).join() === '24,35' && Body.fatRange(19) === null && Body.fatRange(null) === null);
/* shape */
t('shapes', Body.shape(92, 70, 94) === 'hourglass' && Body.shape(90, 80, 92) === 'rectangle' && Body.shape(88, 70, 104) === 'pear' && Body.shape(102, 78, 92) === 'inverted triangle' && Body.shape(95, 92, 96) === 'apple' && Body.shape(90, null, 92) === null);
/* modes */
const prof = (o) => L.cleanProfile(Object.assign({ id: 'p', name: 'T', ht: 165, age: { v: 30, on: iso(T) } }, o));
t('modes', Body.mode(prof({}), T) === 'full' && Body.mode(prof({ age: { v: 15, on: iso(T) }, stage: 'teen' }), T) === 'teen' && Body.mode(prof({ age: null }), T) === 'noage' && Body.mode(prof({ stage: 'preg', preg: { m: 'lmp', lmp: iso(T - 100) } }), T) === 'preg' && Body.mode(prof({ stage: 'pp' }), T) === 'pp' && Body.mode(prof({ modes: { bf: 1 } }), T) === 'pp');
/* summary from a profile */
const P = prof({ days: { [iso(T - 20)]: { weight: 64 }, [iso(T - 2)]: { weight: 60 } }, meas: [{ d: iso(T - 30), waist: 84, hip: 100, neck: 32, bust: 92 }, { d: iso(T - 2), waist: 78, hip: 99, neck: 32, bust: 92 }], vit: [{ id: 'v1', k: 'waist', d: iso(T - 60), t: '08:00', a: 90 }] });
const S = Body.summary(P, T, 'asia');
t('summary: latest weight, BMI, category, range', S.weight.v === 60 && S.bmi === 22 && S.cat.label === 'Healthy range' && S.range.join() === '50.4,62.3' && S.prime === 0.88 && S.newBmi === 22.3);
t('summary: waist from the latest entry; older waist readings join the series', S.m.waist.v === 78 && Body.series(P, 'waist').length === 3 && Body.series(P, 'waist')[0].v === 90);
t('summary: whtr, whr, three fat estimates, range, shape', S.whtr.v === 0.47 && S.whr.v === 0.79 && S.fat.navy > 25 && S.fat.rfm === 33.7 && S.fat.deur === 27.9 && S.fatRange.join() === '21,32' && S.shape);
t('WHO scale on the same person', Body.summary(P, T, 'who').range.join() === '50.4,67.8');
const Pt = prof({ age: { v: 15, on: iso(T) }, stage: 'teen', days: { [iso(T - 1)]: { weight: 50 } }, meas: [{ d: iso(T - 1), waist: 70, hip: 90 }] }), St = Body.summary(Pt, T, 'asia');
t('under 18: numbers only (no category, range, fat, shape, ratios)', St.bmi === 18.4 && St.cat === undefined && St.range === undefined && St.fat === undefined && St.shape === undefined && St.whtr === undefined && St.mode === 'teen');
const Pn = prof({ age: null, days: { [iso(T - 1)]: { weight: 60 } } }); t('unknown age: numbers only', Body.summary(Pn, T, 'asia').cat === undefined && Body.summary(Pn, T, 'asia').bmi === 22);
const Pg = prof({ stage: 'preg', preg: { m: 'lmp', lmp: iso(T - 100) }, days: { [iso(T - 1)]: { weight: 70 } } }); t('pregnancy: no category', Body.summary(Pg, T, 'asia').cat === undefined);
/* planner */
const g0 = { type: 'loss', from: 70, target: 62, pace: 0.5, start: iso(T), scale: 'asia' };
let G = Body.goal(P, T, g0); t('loss plan: 8 kg at 0.5 kg/week = 16 weeks, 112 days', G.ok && G.diff === 8 && G.weeks === 16 && G.days === 112 && G.end === iso(T + 112) && G.pct === 11.4 && G.bmiTarget === 22.8 && !G.fast);
t('loss plan refused when already underweight', Body.goal(P, T, { type: 'loss', from: 48, target: 45, pace: 0.5, start: iso(T) }).why === 'under');
G = Body.goal(P, T, { type: 'loss', from: 60, target: 48, pace: 0.5, start: iso(T) }); t('loss target below BMI 18.5 refused with the minimum weight', !G.ok && G.why === 'target-under' && G.min === 50.4);
G = Body.goal(P, T, { type: 'gain', from: 45, target: 55, pace: 0.25, start: iso(T), scale: 'asia' }); t('gain plan 10 kg at 0.25/week = 40 weeks', G.ok && G.weeks === 40 && G.days === 280 && G.type === 'gain');
G = Body.goal(P, T, { type: 'gain', from: 50, target: 70, pace: 0.25, start: iso(T), scale: 'asia' }); t('gain target above the healthy range refused', !G.ok && G.why === 'target-over' && G.max === 62.3);
t('planner closed for teens, pregnancy, postpartum, unknown age', Body.goal(Pt, T, g0).why === 'teen' && Body.goal(Pg, T, g0).why === 'preg' && Body.goal(prof({ stage: 'pp' }), T, g0).why === 'pp' && Body.goal(Pn, T, g0).why === 'noage');
t('no height → asks for it', Body.goal(prof({ ht: undefined }), T, g0).why === 'height');
t('plan line: weekly drop, never past the target', Body.planAt(g0, iso(T + 14)) === 69 && Body.planAt(g0, iso(T + 700)) === 62 && Body.planAt(g0, iso(T)) === 70);
/* sanitisers (profile level) */
const bad1 = L.cleanProfile({ id: 'x', name: 'x', meas: [{ d: '2026-13-40', waist: 80 }, { d: '2026-01-01', waist: 5 }, { d: '2026-01-02', waist: 80, hip: 9999 }, { d: '2026-01-03' }], wplan: { type: 'loss', from: 60, target: 70, pace: 0.5, start: '2026-01-01' } });
t('measurement sanitiser: bad date, out-of-range, empty entries dropped; impossible plan dropped', bad1.meas.length === 1 && bad1.meas[0].waist === 80 && bad1.meas[0].hip === undefined && !bad1.wplan);
t('plan sanitiser keeps a valid plan', !!L.cleanProfile({ id: 'x', name: 'x', wplan: { type: 'gain', from: 45, target: 52, pace: 0.25, start: '2026-01-01' } }).wplan);
console.log(bad ? `${bad} FAILED, ${ok} ok` : `body OK (${ok} checks)`); process.exit(bad ? 1 : 0);
