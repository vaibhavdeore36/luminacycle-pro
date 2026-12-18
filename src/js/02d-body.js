/* ---------- body: BMI on two scales, waist measures, body-fat estimates, healthy ranges and a weight-goal planner ----------
   Pure functions (no DOM). Sources: WHO BMI cut-offs (18.5 / 25 / 30); WHO 2004 expert consultation, Asian cut-offs
   (23 / 27.5); NICE NG246 (2025) waist-to-height ratio (0.4–0.49 healthy, 0.5–0.59 increased, 0.6+ high);
   NHS / NICE CG43 waist for women (below 80 cm, 80–88 cm, over 88 cm); WHO 2008 waist-hip ratio (women above 0.85);
   US Navy body-fat formula; Relative Fat Mass (Woolcott & Bergman 2018); Deurenberg 1991 (adults);
   Gallagher 2000 healthy body-fat ranges; NHS 12-week plan (0.5–1 kg a week). All are screening aids, not diagnoses. */
const Body = (() => {
  const log10 = Math.log10, r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, isN = x => typeof x === 'number' && isFinite(x);
  const SCALES = {
    who: { n: 'WHO', cuts: [18.5, 25, 30], labels: ['Underweight', 'Healthy range', 'Overweight', 'Obesity'], src: 'WHO adult BMI classification' },
    asia: { n: 'Asian', cuts: [18.5, 23, 27.5], labels: ['Underweight', 'Healthy range', 'Increased risk', 'High risk'], src: 'WHO 2004 expert consultation on Asian populations' }
  };
  const bmi = (kg, cm) => isN(kg) && isN(cm) && kg > 0 && cm > 0 ? kg / Math.pow(cm / 100, 2) : null;
  function cat(scale, v) {
    const S = SCALES[scale] || SCALES.asia; if (!isN(v)) return null;
    let i = 0; while (i < S.cuts.length && v >= S.cuts[i]) i++;
    return { i, label: S.labels[i], scale: S.n };
  }
  /* weights (kg) that give a BMI inside the healthy range at this height */
  function healthyKg(cm, scale) {
    const S = SCALES[scale] || SCALES.asia, m2 = Math.pow(cm / 100, 2);
    return [r1(S.cuts[0] * m2), r1((S.cuts[1] - 0.1) * m2)];
  }
  const prime = v => isN(v) ? r2(v / 25) : null;                                         /* BMI Prime: BMI ÷ 25 */
  const newBmi = (kg, cm) => isN(kg) && isN(cm) ? r1(1.3 * kg / Math.pow(cm / 100, 2.5)) : null;   /* Trefethen's "new BMI" */
  /* ratios and circumferences */
  function whtr(waist, cm) {
    if (!isN(waist) || !isN(cm) || waist <= 0 || cm <= 0) return null;
    const x = waist / cm; return { v: r2(x), zone: x < 0.4 ? 'below' : x < 0.5 ? 'healthy' : x < 0.6 ? 'increased' : 'high' };
  }
  const waistZone = w => !isN(w) ? null : w < 80 ? 'low' : w < 88 ? 'high' : 'veryhigh';
  function whr(waist, hip) { if (!isN(waist) || !isN(hip) || hip <= 0) return null; const x = waist / hip; return { v: r2(x), high: x > 0.85 }; }
  /* body-fat estimates (women). All three are rough: typical error is several percentage points. */
  const navy = (cm, waist, hip, neck) => {
    if (![cm, waist, hip, neck].every(isN) || waist + hip - neck <= 0) return null;
    const IN = 2.54, v = 163.205 * log10((waist + hip - neck) / IN) - 97.684 * log10(cm / IN) - 78.387; return isN(v) && v > 2 && v < 65 ? r1(v) : null;
  };
  const rfm = (cm, waist) => { if (!isN(cm) || !isN(waist) || waist <= 0) return null; const v = 76 - 20 * cm / waist; return v > 2 && v < 65 ? r1(v) : null; };
  const deurenberg = (b, age) => { if (!isN(b) || !isN(age) || age < 18) return null; const v = 1.2 * b + 0.23 * age - 5.4; return v > 2 && v < 65 ? r1(v) : null; };
  /* healthy body-fat ranges for women by age (Gallagher 2000, approximate) */
  const fatRange = age => !isN(age) || age < 20 ? null : age < 40 ? [21, 32] : age < 60 ? [23, 33] : age < 80 ? [24, 35] : [24, 35];
  /* a descriptive shape label from bust, waist and hip (a style-guide idea, not a health measure) */
  function shape(bust, waist, hip) {
    if (![bust, waist, hip].every(isN)) return null;
    const mx = Math.max(bust, hip), diff = Math.abs(bust - hip) / mx;
    if (waist >= mx * 0.9) return 'apple';
    if (diff <= 0.05) return waist / mx <= 0.75 ? 'hourglass' : 'rectangle';
    return hip > bust ? 'pear' : 'inverted triangle';
  }
  /* who gets which features */
  function mode(P, T) {
    const age = Health.ageOf(P, T), st = P.stage || 'cycle', m = P.modes || {};
    if (age == null) return 'noage';                  /* ranges need a known adult age: nothing is judged until you add it */
    if (age < 18) return 'teen';
    if (st === 'preg') return 'preg';
    if (st === 'pp' || m.bf) return 'pp';
    return 'full';
  }
  /* series: weight comes from the daily log (kg), the rest from measurement entries (+ older waist readings) */
  function series(P, k) {
    const out = [];
    if (k === 'weight') Object.keys(P.days || {}).forEach(d => { const w = P.days[d].weight; if (isN(w)) out.push({ d, v: w }); });
    else {
      (P.meas || []).forEach(m => { if (isN(m[k])) out.push({ d: m.d, v: m[k] }); });
      if (k === 'waist') (P.vit || []).forEach(v => { if (v.k === 'waist' && isN(v.a) && !out.some(o => o.d === v.d)) out.push({ d: v.d, v: v.a }); });
    }
    return out.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  }
  const lastOf = (P, k, T) => { const s = series(P, k).filter(x => dnOf(x.d) <= T); return s.length ? s[s.length - 1] : null; };
  /* everything the screens need, from the latest entries */
  function summary(P, T, scale) {
    const age = Health.ageOf(P, T), cm = P.ht || null, w = lastOf(P, 'weight', T), md = mode(P, T), o = { age, cm, mode: md, scale: scale || 'asia', weight: w };
    const b = w && cm ? bmi(w.v, cm) : null; o.bmi = b == null ? null : r1(b);
    if (md === 'teen' || md === 'noage' || md === 'preg') return o;     /* numbers only: no ranges for under-18s, unknown age, or pregnancy */
    const sc = o.scale; o.cat = b == null ? null : cat(sc, b); o.range = cm ? healthyKg(cm, sc) : null; o.prime = prime(b); o.newBmi = w && cm ? newBmi(w.v, cm) : null;
    const m = {}; ['waist', 'hip', 'neck', 'bust', 'thigh', 'arm'].forEach(k => { const x = lastOf(P, k, T); if (x) m[k] = x; }); o.m = m;
    const wa = m.waist ? m.waist.v : null, hi = m.hip ? m.hip.v : null, ne = m.neck ? m.neck.v : null, bu = m.bust ? m.bust.v : null;
    o.whtr = whtr(wa, cm); o.waistZone = waistZone(wa); o.whr = whr(wa, hi);
    o.fat = { navy: age != null && age < 18 ? null : navy(cm, wa, hi, ne), rfm: age != null && age < 18 ? null : rfm(cm, wa), deur: deurenberg(b, age) };
    o.fatRange = fatRange(age); o.shape = shape(bu, wa, hi);
    return o;
  }
  /* weight goal planner: guards first, then the arithmetic */
  function goal(P, T, g) {
    const md = mode(P, T); if (md !== 'full') return { ok: false, why: md };
    const cm = P.ht, from = g.from, target = g.target, pace = g.pace, type = g.type;
    if (!cm) return { ok: false, why: 'height' };
    const bf = bmi(from, cm), bt = bmi(target, cm), S = SCALES[g.scale || 'asia'];
    if (type === 'loss') {
      if (bf < 18.5) return { ok: false, why: 'under' };
      if (bt < 18.5) return { ok: false, why: 'target-under', min: healthyKg(cm, g.scale || 'asia')[0] };
    } else if (bt >= S.cuts[1]) return { ok: false, why: 'target-over', max: healthyKg(cm, g.scale || 'asia')[1] };
    const diff = Math.abs(from - target), weeks = diff / pace, days = Math.ceil(weeks * 7), startN = dnOf(g.start), pct = r1(diff / from * 100);
    return { ok: true, type, diff: r1(diff), weeks: r1(weeks), days, end: isoOf(startN + days), pct, bmiFrom: r1(bf), bmiTarget: r1(bt), fast: type === 'loss' && pace > 1, slow: pace < 0.25 };
  }
  /* where the plan line says you would be on day d */
  const planAt = (g, d) => { const wk = (dnOf(d) - dnOf(g.start)) / 7, s = g.type === 'loss' ? -1 : 1, v = g.from + s * g.pace * wk; return g.type === 'loss' ? Math.max(g.target, v) : Math.min(g.target, v); };
  return { SCALES, bmi, cat, healthyKg, prime, newBmi, whtr, waistZone, whr, navy, rfm, deurenberg, fatRange, shape, mode, series, lastOf, summary, goal, planAt };
})();
