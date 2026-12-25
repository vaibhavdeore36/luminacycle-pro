/* ---------- My body: weight, BMI on two scales, measurements, body map and a weight goal ----------
   All maths lives in Body (02d-body.js). Ranges are screening aids with their sources shown; nothing here diagnoses. */
const lenU = () => (Store.settings.units.length === 'in' ? 'in' : 'cm');
const lenOut = c => (lenU() === 'in' ? Math.round(c / 2.54 * 10) / 10 : c);
const lenIn = v => (lenU() === 'in' ? v * 2.54 : v);
const fmtLen = c => lenOut(c) + ' ' + lenU();
const r1b = x => Math.round(x * 10) / 10;
const fmtWt = k => r1b(wtOut(k)) + ' ' + Store.settings.units.weight;
const ftIn = cm => { const t = Math.round(cm / 2.54), f = Math.floor(t / 12); return f + ' ft ' + (t - f * 12) + ' in'; };
const bodyScale = () => (Store.settings.bmiScale === 'who' ? 'who' : 'asia');
const ZC = { sky: '#38bdf8', ok: '#22c55e', warn: '#f59e0b', bad: '#ef4444' };
const ZT = ['info', 'ok', 'warn', 'bad'];
const SC_TXT = { who: ['below 18.5', '18.5 to 24.9', '25 to 29.9', '30 or more'], asia: ['below 18.5', '18.5 to 22.9', '23 to 27.4', '27.5 or more'] };
const GOAL_WHY = {
  teen: 'Weight goals aren’t offered under 18. Growing bodies change quickly, and a doctor or school nurse can help with any worry about weight.',
  noage: 'Add your age under About me to unlock weight goals.',
  preg: 'Weight goals aren’t offered during pregnancy. Gaining weight is expected, and your midwife or doctor can tell you what is healthy for you.',
  pp: 'Weight goals aren’t offered while you are postpartum or breastfeeding. Please talk to your doctor or midwife before changing how you eat or exercise.'
};
/* a coloured range bar with a marker, with the ranges also written out (never colour alone) */
function rbar(o) {
  const span = o.hi - o.lo, pc = x => Math.max(0, Math.min(100, (x - o.lo) / span * 100)), e = [o.lo].concat(o.cuts, [o.hi]);
  const segs = o.names.map((n, i) => `<i style="width:${(pc(e[i + 1]) - pc(e[i])).toFixed(2)}%;background:${o.colors[i]}"></i>`).join('');
  const marks = (o.marks || (o.v != null ? [{ v: o.v }] : [])).map(m => `<b class="rb-m" ${m.t ? `data-t="${esc(m.t)}"` : ''} style="left:${pc(m.v).toFixed(2)}%"></b>`).join('');
  const ticks = o.cuts.map(c => `<small style="left:${pc(c).toFixed(2)}%">${esc(o.fmt ? o.fmt(c) : c)}</small>`).join('');
  const key = o.names.map((n, i) => `<span><i style="background:${o.colors[i]}"></i>${esc(n)}${o.ranges && o.ranges[i] ? ' <small>' + esc(o.ranges[i]) + '</small>' : ''}</span>`).join('');
  return `<div class="rb" role="img" aria-label="${esc(o.label)}"><div class="rb-t">${segs}${marks}</div><div class="rb-k">${ticks}</div></div><div class="rb-l">${key}</div>`;
}
function bodyLine(P, T) {
  const S = Body.summary(P, T, bodyScale());
  if (!P.ht && !S.weight) return 'Add your height and weight';
  if (!S.weight) return 'Add your weight to see your BMI';
  if (!P.ht) return fmtWt(S.weight.v) + ' · add your height to see BMI';
  return fmtWt(S.weight.v) + ' · BMI ' + S.bmi.toFixed(1) + (S.cat ? ' · ' + S.cat.label : '');
}
/* ---- the body map: a simple front-view drawing built from the measurements ---- */
function smoothPath(p) {
  const n = p.length, f = v => v.toFixed(1); let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
function bodyShape(ms, ht, cx, y0, H) {
  const kx = H / ht, hw = c => c / (2 * Math.PI) * 1.12 * kx;
  const hip = ms.hip || (ms.waist ? ms.waist * 1.27 : 98), waist = ms.waist || hip * 0.78, bust = ms.bust || Math.min(hip * 0.97, waist * 1.22);
  const bw = hw(bust), ww = hw(waist), hp = hw(hip), nw = ms.neck ? hw(ms.neck) * 0.95 : H * 0.026, sw = H * 0.112, lc = hp * 0.5, Y = f => y0 + f * H;
  const R = [[nw, .132], [nw * 1.08, .176], [sw, .205], [bw * 1.04, .26], [(bw + ww) / 2 * 0.97, .325], [ww, .385], [(ww + hp) / 2 * 1.02, .445], [hp, .50], [lc + hp * .40, .575], [lc + hp * .34, .65], [lc + hp * .22, .735], [lc + hp * .22, .82], [lc + hp * .12, .955], [lc + hp * .14, 1], [lc - hp * .14, 1], [lc - hp * .12, .955], [lc - hp * .22, .82], [lc - hp * .22, .735], [lc - hp * .34, .65], [lc - hp * .40, .575], [hp * .05, .535]];
  const pts = R.map(([dx, f]) => [cx + dx, Y(f)]).concat(R.slice().reverse().map(([dx, f]) => [cx - dx, Y(f)]));
  return { d: smoothPath(pts), sw, hp, ww, bw, armW: Math.max(9, (ms.arm || 26) / Math.PI * kx * 0.9), Y };
}
function bodyMapSVG(P, S, prev) {
  const ht = P.ht, W = 300, H = 300, y0 = 14, cx = 88, ms = {}; MEAS_K.forEach(k => { if (S.m[k]) ms[k] = S.m[k].v; });
  const B = bodyShape(ms, ht, cx, y0, H), Y = B.Y, hx = H * 0.045, hy = H * 0.062;
  const arms = (g, w) => [-1, 1].map(s => `<line x1="${(cx + s * (B.sw - 5)).toFixed(1)}" y1="${Y(.215).toFixed(1)}" x2="${(cx + s * (B.hp + 9)).toFixed(1)}" y2="${Y(.50).toFixed(1)}" stroke-width="${w}"/>`).join('');
  const pass = (fill, extra, wArm) => `<g fill="${fill}" stroke="${fill}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${extra}"><ellipse cx="${cx}" cy="${Y(.068).toFixed(1)}" rx="${hx.toFixed(1)}" ry="${hy.toFixed(1)}"/><path d="${B.d}"/>${arms(fill, wArm)}</g>`;
  let g = pass('var(--tx3)', 4.4, B.armW + 4.4) + pass('var(--card2)', 0, B.armW);
  if (prev) { const P0 = bodyShape(prev, ht, cx, y0, H); g += `<path d="${P0.d}" fill="none" stroke="var(--accent)" stroke-width="1.6" stroke-dasharray="5 4"/>`; }
  const rows = [['bust', .26, 'Bust', null], ['waist', .385, 'Waist', S.waistZone], ['hip', .50, 'Hips', null]], lx = cx + 64; let lab = '';
  const zc = { low: ZC.ok, high: ZC.warn, veryhigh: ZC.bad }, zt = { low: 'Lower risk (under ' + fmtLen(80) + ')', high: 'Higher risk (' + fmtLen(80) + ' or more)', veryhigh: 'Very high risk (' + fmtLen(88) + ' or more)' };
  rows.forEach(([k, f, name, z]) => {
    if (!ms[k]) return; const col = z ? zc[z] : ZC.sky, y = Y(f), half = (k === 'waist' ? B.ww : k === 'hip' ? B.hp : B.bw) + 9;
    g += `<line x1="${(cx - half).toFixed(1)}" x2="${lx - 5}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/><circle cx="${(cx - half).toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${col}"/>`;
    lab += `<text x="${lx}" y="${(y - 1).toFixed(1)}" font-size="12" font-weight="700" fill="var(--tx)">${esc(name)} ${esc(fmtLen(ms[k]))}</text>${z ? `<text x="${lx}" y="${(y + 12).toFixed(1)}" font-size="9.5" fill="var(--tx2)">${esc(zt[z])}</text>` : ''}`;
  });
  const al = ['Body map from your latest measurements' + (S.m.waist ? ': waist ' + fmtLen(ms.waist) : '')].concat(ms.hip ? ['hips ' + fmtLen(ms.hip)] : [], ms.bust ? ['bust ' + fmtLen(ms.bust)] : []).join(', ');
  return `<svg class="bodymap" viewBox="0 0 ${W} ${H + y0 + 8}" role="img" aria-label="${esc(al)}">${g}${lab}</svg>`;
}
/* ---- the My body sheet ---- */
/* ---- the “About me” card at the top of the combined sheet (age, height, blood group, allergies, contacts) ---- */
function aboutCardHTML(P, T) {
  const a = Health.ageOf(P, T), ec = P.ec || {}, dr = P.dr || {};
  const line = (k, v) => `<div class="row sp ab-r"><span class="muted">${k}</span><b>${v ? esc(v) : '<span class="faint">Not added</span>'}</b></div>`;
  const who = o => [o.n, o.ph].filter(Boolean).join(' · ');
  return `<section class="card pad"><div class="row sp"><h3 style="margin:0">About me</h3></div>
    ${line('Age', a != null ? a + ' years' : '')}${line('Height', P.ht ? P.ht + ' cm' : '')}${line('Blood group', P.bg || '')}${line('Allergies', P.allg || '')}${line('Emergency contact', who(ec))}${line('My doctor', who(dr))}
    <button class="btn soft mt8" data-a="openDetails" data-keep="1">${ic('edit', 17)} Edit about me</button></section>`;
}
function bodyHTML() {
  const P = Store.active(), T = Store.today(), sc = bodyScale(), S = Body.summary(P, T, sc), md = S.mode, adult = md === 'full' || md === 'pp', SCN = Body.SCALES[sc], U = Store.settings.units.weight;
  const wr = x => r1b(wtOut(x));
  let h = aboutCardHTML(P, T);
  if (!P.ht || !S.weight) h += `<div class="note info">${ic('info', 18)}<div><b>Start with your height and weight.</b> They give your BMI. Add a waist (and hip and neck) measurement for the waist-to-height ratio and body-fat estimates. Everything stays on this phone.</div></div>${!P.ht ? `<button class="btn soft" data-a="openDetails" data-keep="1">${ic('edit', 17)} Add my height</button>` : ''}`;
  /* BMI */
  if (S.bmi != null) {
    h += `<section class="card pad"><div class="row sp"><div><small class="tiny faint">Body mass index (BMI)</small><div class="bm-big">${S.bmi.toFixed(1)}</div></div>${S.cat ? `<span class="tag ${ZT[S.cat.i]}">${esc(S.cat.label)}</span>` : ''}</div>
      <p class="sm muted mt4">${esc(fmtWt(S.weight.v))} · ${esc(relDate(S.weight.d, T))} · height ${P.ht} cm (${esc(ftIn(P.ht))})</p>`;
    if (S.cat) {
      h += rbar({ lo: 14, hi: 40, cuts: SCN.cuts, names: SCN.labels, colors: [ZC.sky, ZC.ok, ZC.warn, ZC.bad], ranges: SC_TXT[sc], v: Math.max(14, Math.min(40, S.bmi)), label: `BMI ${S.bmi.toFixed(1)}: ${S.cat.label} on the ${SCN.n} scale` });
      h += `<div class="fld mt12"><span>BMI scale</span>${segHTML('setV', [['asia', 'Asian'], ['who', 'WHO standard']], sc, 'data-k="bmiScale"')}</div>
        <p class="sm mt8">Healthy weight for your height on this scale: <b>${wr(S.range[0])} to ${wr(S.range[1])} ${U}</b>.</p>
        <p class="tiny faint mt8">Source: ${esc(SCN.src)}.${sc === 'asia' ? ' The WHO expert group found that health risks can start at a lower BMI in many Asian populations.' : ''} BMI is a screening number. It doesn’t measure body fat and can mislead for very muscular people, older adults and some groups. Only a doctor can say what it means for you.</p>`;
    } else if (md === 'teen') h += `<p class="sm mt8">For under-18s a BMI is read against growth charts for age and sex, so this app only shows the number. A doctor or school nurse can read it for you.</p>`;
    else if (md === 'noage') h += `<p class="sm mt8">Add your age under About me to see where your BMI falls.</p><button class="btn soft mt8" data-a="openDetails" data-keep="1">${ic('edit', 17)} Add my age</button>`;
    else if (md === 'preg') h += `<p class="sm mt8">BMI ranges don’t apply during pregnancy. Ask your midwife or doctor how much weight gain is healthy for you.</p>`;
    h += `</section>`;
    if (adult) h += `<div class="facts">${tile('BMI Prime', S.prime.toFixed(2), '1.00 = BMI 25, top of the WHO healthy range', 'insights')}${tile('New BMI', S.newBmi.toFixed(1), 'Another formula · no official ranges', 'insights')}</div>`;
  }
  /* waist and fat */
  if (adult && P.ht) {
    const m = S.m; h += `<section class="card pad"><h3>Waist and body fat</h3>`;
    if (!m.waist) h += `<p class="muted sm mt4">Add your waist to see your waist-to-height ratio. Add hip and neck for a body-fat estimate.</p><button class="btn soft mt8" data-a="measAdd">${ic('plus', 17)} Add measurements</button>`;
    else {
      const wz = S.whtr, zi = { below: 0, healthy: 1, increased: 2, high: 3 }[wz.zone], zl = ['Below 0.4', 'Healthy range', 'Increased risk', 'High risk'][zi];
      h += `<div class="mt8"><div class="row sp"><b class="sm">Waist-to-height ratio</b><span class="tag ${ZT[zi]}">${wz.v.toFixed(2)} · ${zl}</span></div>
        ${rbar({ lo: 0.3, hi: 0.7, cuts: [0.4, 0.5, 0.6], names: ['Below 0.4', 'Healthy', 'Increased', 'High'], colors: [ZC.sky, ZC.ok, ZC.warn, ZC.bad], ranges: ['', '0.4 to 0.49', '0.5 to 0.59', '0.6 or more'], v: Math.max(0.3, Math.min(0.7, wz.v)), fmt: x => x.toFixed(1), label: `Waist-to-height ratio ${wz.v.toFixed(2)}: ${zl}` })}
        <p class="tiny faint">Keep your waist to less than half your height. Source: NICE guideline NG246 (2025), for adults with a BMI under 35.</p></div>`;
      const z = S.waistZone, zk = { low: 1, high: 2, veryhigh: 3 }[z], zn = { low: 'Lower risk', high: 'Higher risk', veryhigh: 'Very high risk' }[z];
      h += `<div class="mt16"><div class="row sp"><b class="sm">Waist measurement</b><span class="tag ${ZT[zk]}">${esc(fmtLen(m.waist.v))} · ${zn}</span></div>
        ${rbar({ lo: 60, hi: 110, cuts: [80, 88], names: ['Lower risk', 'Higher risk', 'Very high risk'], colors: [ZC.ok, ZC.warn, ZC.bad], ranges: ['below ' + fmtLen(80), fmtLen(80) + ' to ' + fmtLen(87.9), fmtLen(88) + ' or more'], v: Math.max(60, Math.min(110, m.waist.v)), fmt: x => lenOut(x), label: `Waist ${fmtLen(m.waist.v)}: ${zn}` })}
        <p class="tiny faint">For women, the NHS (from NICE CG43) counts ${esc(fmtLen(80))} or more as higher risk and ${esc(fmtLen(88))} or more as very high. Measured on ${esc(fFull(dnOf(m.waist.d)))}.</p></div>`;
      if (S.whr) h += `<div class="mt16"><div class="row sp"><b class="sm">Waist-to-hip ratio</b><span class="tag ${S.whr.high ? 'warn' : 'ok'}">${S.whr.v.toFixed(2)} · ${S.whr.high ? 'Above 0.85' : '0.85 or below'}</span></div>
        ${rbar({ lo: 0.6, hi: 1.1, cuts: [0.85], names: ['0.85 or below', 'Above 0.85'], colors: [ZC.ok, ZC.warn], v: Math.max(0.6, Math.min(1.1, S.whr.v)), fmt: x => x.toFixed(2), label: `Waist-to-hip ratio ${S.whr.v.toFixed(2)}` })}
        <p class="tiny faint">WHO (2008): a ratio above 0.85 in women points to abdominal fat. Waist at the midpoint between the lowest rib and the hip bone; hips at the widest part.</p></div>`;
      const f = S.fat, est = [['N', 'US Navy method', f.navy, 'height, waist, hip and neck'], ['R', 'Relative Fat Mass', f.rfm, 'height and waist'], ['B', 'BMI and age', f.deur, 'weight, height and age']].filter(e => e[2] != null);
      if (est.length) {
        h += `<div class="mt16"><b class="sm">Body-fat estimates</b>
          ${S.fatRange ? rbar({ lo: 10, hi: 50, cuts: S.fatRange, names: ['Below usual', 'Usual range', 'Above usual'], colors: [ZC.sky, ZC.ok, ZC.warn], ranges: ['', S.fatRange[0] + ' to ' + S.fatRange[1] + ' %', ''], marks: est.map(e => ({ v: Math.max(10, Math.min(50, e[2])), t: e[0] })), fmt: x => x + '%', label: 'Body-fat estimates ' + est.map(e => e[2] + ' percent').join(', ') }) : ''}
          <div class="mt8">${est.map(e => `<div class="row sp sm" style="padding:3px 0"><span><b>${e[0]}</b> · ${esc(e[1])} <small class="faint">uses ${esc(e[3])}</small></span><b>${e[2]} %</b></div>`).join('')}</div>
          <p class="tiny faint mt8">${S.fatRange ? `Usual range for women aged ${S.age}: about ${S.fatRange[0]} to ${S.fatRange[1]} % (Gallagher et al., 2000). ` : ''}These are rough estimates and can be several points off. A DEXA scan or a clinician’s measurement is more accurate. Methods: US Navy; Woolcott &amp; Bergman 2018; Deurenberg 1991.</p></div>`;
      } else h += `<p class="tiny faint mt12">Add your hip and neck for the US Navy body-fat estimate.</p>`;
      if (S.shape) h += `<p class="sm mt12">Body shape from bust, waist and hips: <b>${esc(S.shape)}</b> <small class="faint">(just a description, it says nothing about health or beauty)</small></p>`;
    }
    h += `</section>`;
    if (m.waist) {
      const early = (P.meas || []).find(x => x.waist != null && x.d !== m.waist.d && x.d < m.waist.d), prev = early ? { waist: early.waist, hip: early.hip, bust: early.bust, neck: early.neck } : null;
      h += `<section class="card pad"><h3>Lumi Body Map</h3>${bodyMapSVG(P, S, prev)}<p class="tiny faint">${prev ? `Dashed outline: your ${esc(fShort(dnOf(early.d)))} measurements. ` : ''}A simple drawing made from your numbers. It isn’t to scale and it isn’t an ideal. Every body is different.</p></section>`;
    }
  }
  /* trends */
  const ws = Body.series(P, 'weight'), wcs = Body.series(P, 'waist'), g = P.wplan, ink = 'var(--tx)';
  if (ws.length >= 2 || wcs.length >= 2) {
    h += `<section class="card pad"><h3>Over time</h3>`;
    if (ws.length >= 2) {
      const gp = g && md === 'full' ? [{ color: '#94a3b8', pts: [[dnOf(g.start), wtOut(g.from)], [dnOf(g.start) + Math.ceil(Math.abs(g.from - g.target) / g.pace * 7), wtOut(g.target)]] }] : [];
      h += `<div class="mt8"><b class="sm">Weight (${U})</b>${Rd.lineSVG({ w: 340, h: 170, ink, halo: 'var(--card)', label: 'Weight over time', series: [{ color: '#0ea5e9', pts: ws.map(p => [dnOf(p.d), r1b(wtOut(p.v))]) }].concat(gp), lines: g && md === 'full' ? [{ y: r1b(wtOut(g.target)), color: '#22c55e', label: 'target' }] : [] })}${gp.length ? '<p class="tiny faint">Grey line: your plan. Blue: your logged weight.</p>' : ''}</div>`;
    }
    if (wcs.length >= 2) h += `<div class="mt12"><b class="sm">Waist (${lenU()})</b>${Rd.lineSVG({ w: 340, h: 150, ink, halo: 'var(--card)', label: 'Waist over time', series: [{ color: '#f59e0b', pts: wcs.map(p => [dnOf(p.d), lenOut(p.v)]) }], lines: [] })}</div>`;
    h += `</section>`;
  }
  /* goal */
  h += goalCard(P, T, S);
  /* measurement history */
  const ms = (P.meas || []).slice().sort((a, b) => a.d < b.d ? 1 : -1);
  h += `<div class="sec-h"><h2>Measurements</h2></div>`;
  h += ms.length ? `<section class="card list">${ms.slice(0, 12).map(m => `<button class="li" data-a="measEdit" data-id="${esc(m.id)}"><span class="li-t"><b>${esc(fFull(dnOf(m.d)))}</b><small>${MEAS_K.filter(k => m[k] != null).map(k => esc(MEAS[k][0]) + ' ' + esc(fmtLen(m[k]))).join(' · ')}</small></span>${ic('chevR', 18)}</button>`).join('')}</section>` : `<p class="muted sm">No measurements yet.</p>`;
  h += `<p class="tiny faint">Weights are saved in your daily log. To fix an old weight, open that day in the calendar.</p>`;
  return h;
}
function goalCard(P, T, S) {
  const g = P.wplan, md = S.mode, U = Store.settings.units.weight;
  if (md !== 'full') return `<section class="card pad"><h3>Weight goal</h3><p class="muted sm mt4">${GOAL_WHY[md]}</p>${g ? `<button class="link mt8" data-a="goalDel">Remove my saved goal</button>` : ''}</section>`;
  if (!g) return `<section class="card pad"><h3>Weight goal</h3><p class="muted sm mt4">Plan a steady change and see where you would be week by week. You choose the target and the pace, and Lumi checks them against safe limits.</p><button class="btn soft mt8" data-a="goalEdit" ${S.weight && P.ht ? '' : 'disabled'}>${ic('plus', 17)} Set a weight goal</button>${S.weight && P.ht ? '' : '<p class="tiny faint mt4">Add your height and weight first.</p>'}</section>`;
  const now = S.weight ? S.weight.v : g.from, tot = Math.abs(g.from - g.target), done = Math.max(0, Math.min(tot, g.type === 'loss' ? g.from - now : now - g.from)), pct = Math.round(done / tot * 100);
  const R = Body.goal(P, T, Object.assign({}, g, { scale: bodyScale() })), planNow = Body.planAt(g, isoOf(T)), left = g.type === 'loss' ? now - g.target : g.target - now;
  return `<section class="card pad"><div class="row sp"><h3>Weight goal</h3><span class="tag info">${g.type === 'loss' ? 'Lose' : 'Gain'} ${esc(r1b(wtOut(g.pace)))} ${U}/week</span></div>
    <p class="sm mt4"><b>${esc(fmtWt(g.from))} → ${esc(fmtWt(g.target))}</b> · started ${esc(fFull(dnOf(g.start)))}</p>
    <div class="bar mt8" role="img" aria-label="${pct} percent of the way to your target"><i style="width:${Math.max(2, pct)}%"></i></div>
    <p class="sm mt8">${esc(fmtWt(now))} now. ${left > 0 ? `<b>${esc(fmtWt(left))}</b> to go.` : '<b>You have reached your target.</b>'} ${R.ok ? `The plan reaches the target around <b>${esc(fFull(dnOf(R.end)))}</b>; it expects about ${esc(fmtWt(planNow))} today.` : ''}</p>
    ${!R.ok ? `<p class="sm warn-t mt8">${esc(goalWhy(R))}</p>` : ''}
    ${g.note ? `<p class="tiny muted mt4">${esc(g.note)}</p>` : ''}
    <p class="tiny faint mt8">A simple calculation to help you track, not medical advice. Your doctor or dietitian can tell you what is right for your body.</p>
    <div class="btns mt8"><button class="btn" data-a="goalEdit">${ic('edit', 17)} Edit goal</button></div></section>`;
}
function goalWhy(R) {
  return R.why === 'under' ? 'Your weight is already in the underweight range, so a weight-loss plan isn’t offered. If you are worried about your weight, please talk to a doctor.'
    : R.why === 'target-under' ? `That target would be underweight (BMI under 18.5). The lowest healthy weight for your height is ${fmtWt(R.min)}.`
    : R.why === 'target-over' ? `That target is above the healthy range for your height (up to ${fmtWt(R.max)}).`
    : R.why === 'height' ? 'Add your height under About me first.' : 'This plan can’t be used.';
}
function openBody() { Sheet.open({ cls: 'tall', title: 'My details & body', render: bodyHTML, foot: () => `<button class="btn primary" data-a="measAdd">${ic('plus', 17)} Add weight &amp; measurements</button>` }); }
A.openBody = openBody;
/* ---- add / edit measurements ---- */
function openMeasure(id) {
  const P = Store.active(), T = Store.today(), U = Store.settings.units, md = Body.mode(P, T), teen = md === 'teen';
  const ex = id ? (P.meas || []).find(m => m.id === id) : null, d0 = ex ? ex.d : isoOf(T), wk = (P.days[d0] || {}).weight;
  const keys = teen ? ['waist', 'hip'] : MEAS_K, draft = { d: d0, wt: wk != null ? r1b(wtOut(wk)) : '', ht: P.ht || '' };
  MEAS_K.forEach(k => { draft[k] = ex && ex[k] != null ? lenOut(ex[k]) : ''; });
  openForm({
    title: ex ? 'Edit measurements' : 'Add weight & measurements', label: 'Add weight and measurements', draft, saveLabel: 'Save',
    del: ex ? () => Store.mutate('Delete measurements', p => { p.meas = (p.meas || []).filter(m => m.id !== id); }) : null, delTitle: 'Delete these measurements?', delText: 'Your weights in the daily log are not affected.', delDone: 'Measurements deleted',
    render: () => `${F.date('d', 'Date', { max: todayMax() })}
      <div class="two">${F.num('wt', 'Weight', { unit: U.weight, step: 0.1, min: 20 })}${!P.ht ? F.num('ht', 'Height', { unit: 'cm', step: 1, min: 80, max: 230 }) : '<div></div>'}</div>
      <div class="grp">Measurements <small class="faint">(${lenU() === 'in' ? 'inches' : 'centimetres'}, all optional)</small></div>
      <div class="two">${keys.map(k => F.num(k, MEAS[k][0], { unit: lenU(), step: 0.1, min: lenOut(MEAS[k][1]), max: lenOut(MEAS[k][2]) })).join('')}</div>
      <details class="mt8"><summary class="sm">How to measure</summary><ul class="sm muted" style="padding-left:18px;margin:6px 0">
        <li><b>Waist:</b> stand relaxed, breathe out, and wrap the tape level around the midpoint between your lowest rib and the top of your hip bone. Snug, not squeezing.</li>
        <li><b>Hips:</b> around the widest part of your buttocks, with the tape level.</li>
        ${teen ? '' : '<li><b>Neck:</b> just below the voice box, with the tape sloping slightly down at the front.</li><li><b>Bust or chest:</b> around the fullest part, tape level and not tight.</li><li><b>Thigh and upper arm:</b> around the widest part of the thigh; halfway between shoulder and elbow for the arm.</li>'}
      </ul><p class="tiny faint">Waist and hip method: WHO. For steadier numbers, measure at the same time of day, ideally in the morning.</p></details>`,
    save: D => {
      const wt = D.wt === '' || D.wt == null || isNaN(D.wt) ? null : wtIn(+D.wt);
      if (wt != null && (wt < 20 || wt > 400)) return 'Please enter a weight between ' + r1b(wtOut(20)) + ' and ' + r1b(wtOut(400)) + ' ' + U.weight + '.';
      const ent = { d: D.d }; keys.forEach(k => { if (D[k] !== '' && D[k] != null && !isNaN(D[k])) ent[k] = lenIn(+D[k]); });
      const c = cleanMeas(ent);
      for (const k of keys) if (ent[k] != null && (!c || c[k] === undefined)) return MEAS[k][0] + ' should be between ' + lenOut(MEAS[k][1]) + ' and ' + lenOut(MEAS[k][2]) + ' ' + lenU() + '.';
      const ht = !P.ht && D.ht !== '' && D.ht != null ? Math.round(+D.ht) : 0;
      if (ht && (ht < 80 || ht > 230)) return 'Please enter a height between 80 and 230 cm.';
      if (!D.d || !validISO(D.d) || dnOf(D.d) > T) return 'Please choose a date that is not in the future.';
      if (wt == null && !c && !ht) return 'Enter a weight or at least one measurement.';
      if (c) Store.mutate('Add measurements', p => {
        p.meas = p.meas || []; const i = p.meas.findIndex(m => m.d === c.d);
        if (i >= 0) Object.assign(p.meas[i], c, { id: p.meas[i].id }); else p.meas.push(c);
        p.meas.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
      });
      if (ht) Store.mutate('Add height', p => { p.ht = ht; });
      if (wt != null) Store.setDay(D.d, d => { d.weight = Math.round(wt * 10) / 10; });
      return '';
    }
  });
}
A.measAdd = () => openMeasure();
A.measEdit = el => openMeasure(el.dataset.id);
/* ---- weight goal ---- */
function goalPreview(D) {
  const P = Store.active(), T = Store.today(), U = Store.settings.units.weight, sc = bodyScale();
  const from = wtIn(+D.from), target = wtIn(+D.target), pace = wtIn(+D.pace);
  if (!D.from || !D.target || !D.pace || !D.start || !validISO(D.start)) return '<p class="muted sm">Enter your weights and a pace to see the plan.</p>';
  if (D.type === 'loss' ? target >= from : target <= from) return `<p class="sm warn-t">${D.type === 'loss' ? 'A weight-loss target must be lower than your starting weight.' : 'A weight-gain target must be higher than your starting weight.'}</p>`;
  const R = Body.goal(P, T, { type: D.type, from, target, pace, start: D.start, scale: sc });
  if (!R.ok) return `<p class="sm warn-t">${esc(goalWhy(R))}</p>`;
  const wks = R.weeks < 1 ? 'less than a week' : 'about ' + Math.round(R.weeks) + ' weeks';
  let h = `<p class="sm"><b>${esc(fmtWt(R.diff))} to ${D.type === 'loss' ? 'lose' : 'gain'}</b> at ${esc(r1b(wtOut(pace)))} ${U} a week takes ${wks}, to around <b>${esc(fFull(dnOf(R.end)))}</b>. That is ${R.pct} % of your starting weight. Your BMI would go from ${R.bmiFrom} to ${R.bmiTarget}.</p>`;
  if (pace > 1) h += `<p class="sm warn-t mt4">The NHS suggests 0.5 to 1 kg (1 to 2 lb) a week for weight loss. Faster than that needs a doctor’s supervision.</p>`;
  else if (D.type === 'loss') h += `<p class="tiny faint mt4">NHS: aiming to lose 0.5 to 1 kg (1 to 2 lb) a week is a safe, steady pace, and losing 5 to 10 % of your weight over 3 to 6 months is realistic.${R.slow ? ' Your pace is very gradual, which is fine.' : ''}</p>`;
  else h += `<p class="tiny faint mt4">There is no single safe pace for gaining weight, so choose a pace you can keep. A doctor or dietitian can tell you what suits you.</p>`;
  return h;
}
function openGoal() {
  const P = Store.active(), T = Store.today(), S = Body.summary(P, T, bodyScale()), U = Store.settings.units.weight, g = P.wplan;
  if (S.mode !== 'full') { toast(GOAL_WHY[S.mode] || 'Weight goals aren’t available right now.', { kind: 'bad', ms: 6000 }); return; }
  const draft = g ? { type: g.type, from: r1b(wtOut(g.from)), target: r1b(wtOut(g.target)), pace: Math.round(wtOut(g.pace) * 100) / 100, start: g.start, waist: g.waist != null ? lenOut(g.waist) : '', note: g.note || '' }
    : { type: 'loss', from: S.weight ? r1b(wtOut(S.weight.v)) : '', target: '', pace: Math.round(wtOut(0.5) * 100) / 100, start: isoOf(T), waist: '', note: '' };
  const live = (k, label, o) => F.num(k, label, o).replace('data-i="drI"', 'data-i="drI" data-c="drC"');
  openForm({
    title: 'Weight goal', label: 'Weight goal', draft, saveLabel: 'Save goal',
    del: g ? () => Store.mutate('Remove weight goal', p => { p.wplan = null; }) : null, delTitle: 'Remove your weight goal?', delText: 'Your weights stay in your log.', delDone: 'Goal removed',
    onChange: (k, D) => { const el = document.getElementById('goal-prev'); if (el) el.innerHTML = goalPreview(D); },
    render: D => `${F.seg('type', 'I want to', [['loss', 'Lose weight'], ['gain', 'Gain weight']])}
      <div class="two">${live('from', 'Starting weight', { unit: U, step: 0.1 })}${live('target', 'Target weight', { unit: U, step: 0.1 })}</div>
      ${live('pace', 'Pace', { unit: U + ' per week', step: 0.05, hint: D.type === 'loss' ? 'NHS suggests 0.5 to 1 kg (1 to 2 lb) a week.' : 'Choose a pace you can keep. A doctor or dietitian can advise.' })}
      ${F.date('start', 'Start date', { max: todayMax() })}
      ${live('waist', 'Waist target (optional)', { unit: lenU(), step: 0.1 })}
      ${F.text('note', 'Note (optional)', { ph: 'e.g. Agreed with my doctor', max: 200 })}
      <div class="note info mt8">${ic('info', 18)}<div id="goal-prev">${goalPreview(D)}</div></div>
      <p class="tiny faint">Weight goals are only for adults who are not pregnant or breastfeeding. A simple calculation, not medical advice.</p>`,
    save: D => {
      const from = wtIn(+D.from), target = wtIn(+D.target), pace = wtIn(+D.pace);
      if (!D.from || !D.target || !D.pace) return 'Enter your starting weight, target and pace.';
      if (pace < 0.05 || pace > 1) return 'Choose a pace between ' + Math.round(wtOut(0.05) * 100) / 100 + ' and ' + r1b(wtOut(1)) + ' ' + U + ' a week. The NHS suggests 0.5 to 1 kg (1 to 2 lb) a week for weight loss.';
      if (!D.start || !validISO(D.start) || dnOf(D.start) > T) return 'Choose a start date that is not in the future.';
      const R = Body.goal(P, T, { type: D.type, from, target, pace, start: D.start, scale: bodyScale() }); if (!R.ok) return goalWhy(R);
      const c = cleanWPlan({ type: D.type, from, target, pace, start: D.start, waist: D.waist !== '' && D.waist != null && !isNaN(D.waist) ? lenIn(+D.waist) : undefined, note: D.note });
      if (!c) return D.type === 'loss' ? 'A weight-loss target must be lower than your starting weight.' : 'A weight-gain target must be higher than your starting weight.';
      Store.mutate('Weight goal', p => { p.wplan = c; }); return '';
    }
  });
}
A.goalEdit = openGoal;
A.goalDel = async () => { if (await confirmDlg('Remove your weight goal?', 'Your weights stay in your log.', 'Remove', true)) Store.mutate('Remove weight goal', p => { p.wplan = null; }); };
