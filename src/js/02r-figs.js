/* ===== FIG: SVG teaching diagrams (pure strings; static text only) ===== */
const FIG = (() => {
  const f1 = n => (Math.round(n * 10) / 10).toString();
  /* Catmull-Rom through points -> cubic Bezier path */
  function smooth(P) {
    let d = 'M' + f1(P[0][0]) + ' ' + f1(P[0][1]);
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], e = P[Math.min(P.length - 1, i + 2)];
      d += ` C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
    }
    return d;
  }
  const defs = '<defs><marker id="fgA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ar"/></marker></defs>';
  const wrap = (vb, title, desc, body) => `<svg class="fg-svg" viewBox="${vb}" role="img" aria-label="${title}. ${desc}" xmlns="http://www.w3.org/2000/svg"><title>${title}</title><desc>${desc}</desc>${defs}${body}</svg>`;
  const box = (x, y, w, h, cls, t1, t2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" class="bx ${cls}"/><text x="${x + w / 2}" y="${y + (t2 ? 22 : h / 2 + 5)}" text-anchor="middle" class="t1">${t1}</text>${t2 ? `<text x="${x + w / 2}" y="${y + 40}" text-anchor="middle" class="t2">${t2}</text>` : ''}`;
  const arrow = (x1, y1, x2, y2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ln${dash ? ' dsh' : ''}" marker-end="url(#fgA)"/>`;

  function hpg() {
    const b = box(112, 8, 186, 54, 'c1', 'Hypothalamus', 'GnRH pulses (KNDy neurons)') + box(112, 128, 186, 54, 'c2', 'Pituitary gland', 'FSH and LH') + box(112, 248, 186, 62, 'c3', 'Ovary', 'estradiol, progesterone, inhibin');
    const a = arrow(205, 62, 205, 126) + arrow(205, 182, 205, 246) + '<text x="214" y="98" class="t2">GnRH tells the pituitary</text><text x="214" y="216" class="t2">FSH grows follicles</text><text x="214" y="231" class="t2">LH triggers ovulation</text>';
    const fb = '<path d="M298 279 H322 V155 H302" class="ln dsh" fill="none" marker-end="url(#fgA)"/><path d="M322 155 V35 H302" class="ln dsh" fill="none" marker-end="url(#fgA)"/>' +
      '<text x="334" y="215" class="t3" text-anchor="middle" transform="rotate(-90 334 215)">feedback to the brain</text>' +
      '<text x="6" y="40" class="t3">Estradiol speeds</text><text x="6" y="55" class="t3">the pulses, then</text><text x="6" y="70" class="t3">triggers the surge</text>' +
      '<text x="6" y="158" class="t3">Progesterone slows</text><text x="6" y="173" class="t3">the pulses;</text><text x="6" y="188" class="t3">inhibin B: less FSH</text>';
    return wrap('0 0 344 322', 'The brain and ovary hormone loop', 'The hypothalamus sends GnRH to the pituitary, the pituitary sends FSH and LH to the ovary, and the ovary sends estradiol, progesterone and inhibin back to the brain.', a + b + fb);
  }

  const X = d => 34 + (d - 1) * (296 / 27), Y = v => 150 - v * 112, LY = v => 206 - v * 28;
  const CURVES = {
    e2: { n: 'Estradiol', c: '#e0457b', p: [[1, .12], [5, .12], [9, .35], [12, .8], [13, 1], [14, .8], [16, .35], [19, .5], [21, .62], [24, .45], [27, .18], [28, .12]] },
    p4: { n: 'Progesterone', c: '#8b5cf6', p: [[1, .04], [13, .04], [15, .1], [18, .6], [21, 1], [24, .7], [26, .3], [28, .06]] },
    lh: { n: 'LH', c: '#f59e0b', p: [[1, .1], [11, .12], [12, .3], [13, .85], [14, 1], [15, .5], [16, .18], [20, .12], [28, .1]] },
    fsh: { n: 'FSH', c: '#0ea5e9', p: [[1, .55], [4, .6], [7, .4], [10, .2], [12, .25], [14, .45], [16, .2], [20, .12], [28, .2]] }
  };
  function cycle() {
    let s = `<rect x="${X(1)}" y="14" width="${X(6) - X(1)}" height="140" class="band m"/><rect x="${X(6)}" y="14" width="${X(14) - X(6)}" height="140" class="band f"/><rect x="${X(14)}" y="14" width="${X(28) - X(14)}" height="140" class="band l"/>`;
    s += `<text x="${(X(1) + X(6)) / 2}" y="26" class="t3" text-anchor="middle">Period</text><text x="${(X(6) + X(14)) / 2}" y="26" class="t3" text-anchor="middle">Follicular</text><text x="${(X(14) + X(28)) / 2}" y="26" class="t3" text-anchor="middle">Luteal</text>`;
    s += `<line x1="34" y1="150" x2="330" y2="150" class="ax"/><line x1="${X(14)}" y1="14" x2="${X(14)}" y2="150" class="ln dsh"/><text x="${X(14)}" y="10" class="t3" text-anchor="middle">Ovulation</text>`;
    s += `<text x="8" y="92" class="t3" transform="rotate(-90 8 92)" text-anchor="middle">relative level</text>`;
    for (const k of Object.keys(CURVES)) { const c = CURVES[k]; s += `<g data-k="${k}"><path d="${smooth(c.p.map(q => [X(q[0]), Y(q[1])]))}" fill="none" stroke="${c.c}" stroke-width="2.6" stroke-linecap="round"/></g>`; }
    const lin = [[1, .35], [5, .15], [9, .35], [13, .55], [16, .75], [21, 1], [26, .9], [28, .6]].map(q => [X(q[0]), LY(q[1])]);
    s += `<g data-k="lin"><path d="${smooth(lin)} L${f1(X(28))} 206 L${f1(X(1))} 206 Z" fill="#e0457b" fill-opacity=".28" stroke="#e0457b" stroke-width="1.6"/><text x="34" y="222" class="t3">Womb lining (thickness, typical shape)</text></g>`;
    for (const d of [1, 7, 14, 21, 28]) s += `<text x="${X(d)}" y="164" class="t3" text-anchor="middle">${d}</text>`;
    return wrap('0 0 340 232', 'Typical hormone pattern across a 28-day cycle', 'Estradiol rises to a peak before ovulation, LH surges just before ovulation, progesterone rises in the second half, FSH is highest at the start of the cycle, and the womb lining thickens through the cycle.', s);
  }
  function togglesHTML() {
    const ch = Object.keys(CURVES).map(k => `<button type="button" class="chip on" data-a="figTog" data-k="${k}" aria-pressed="true"><i style="background:${CURVES[k].c}"></i>${CURVES[k].n}</button>`).join('') + '<button type="button" class="chip on" data-a="figTog" data-k="lin" aria-pressed="true"><i style="background:#e0457b"></i>Lining</button>';
    return `<div class="fg-tg" role="group" aria-label="Show or hide hormones">${ch}</div>`;
  }

  function steroid() {
    const reg = '<rect x="6" y="140" width="328" height="92" rx="14" class="reg t"/><rect x="6" y="264" width="328" height="92" rx="14" class="reg g"/>' +
      '<text x="100" y="156" class="t3">Theca cell: LH acts here</text><text x="16" y="280" class="t3">Granulosa cell:</text><text x="16" y="292" class="t3">FSH acts here</text>';
    const bx = box(100, 8, 140, 34, 'c0', 'Cholesterol') + box(100, 78, 140, 34, 'c1', 'Pregnenolone') + box(14, 166, 130, 54, 'c2', 'Progesterone', '21 carbons') + box(196, 166, 130, 54, 'c4', 'Androgens', '19 carbons') +
      box(14, 306, 130, 44, 'c3', 'Estrone', '18 carbons') + box(196, 306, 130, 44, 'c3', 'Estradiol', '18 carbons');
    const ar = arrow(170, 42, 170, 76) + arrow(150, 112, 80, 164) + arrow(190, 112, 262, 164) + arrow(261, 220, 261, 304) + arrow(230, 220, 100, 304);
    const lb = '<text x="178" y="62" class="t2">StAR + CYP11A1 (P450scc)</text><text x="70" y="132" class="t3" text-anchor="middle">HSD3B2</text><text x="276" y="132" class="t3" text-anchor="middle">CYP17, via DHEA</text><text x="268" y="246" class="t3">aromatase</text><text x="268" y="257" class="t3">(CYP19A1)</text>';
    return wrap('0 0 340 364', 'How the ovary builds estrogen from cholesterol', 'Cholesterol becomes pregnenolone, then progesterone or androgens in the theca cell. Androgens such as androstenedione and testosterone move to the granulosa cell, where the enzyme aromatase converts them to estrone and estradiol.', reg + ar + bx + lb);
  }

  const MAP = { hpg, cycle, steroid }, CAP = {
    hpg: 'Simplified: the real system has many more signals. Sources: StatPearls (GnRH, FSH, LH), Endotext.',
    cycle: 'A typical shape for a 28-day cycle, drawn to show the order of events. It is not your own levels and has no units. Source: StatPearls, Physiology, Menstrual Cycle.',
    steroid: 'Only the main steps are shown. Source: review of steroid hormone synthesis (PMC) and StatPearls.'
  };
  const html = id => MAP[id] ? `<figure class="fg fg-${id}">${MAP[id]()}${id === 'cycle' ? togglesHTML() : ''}<figcaption class="tiny faint">${CAP[id]}</figcaption></figure>` : '';
  return { hpg, cycle, steroid, html, ids: Object.keys(MAP), smooth };
})();
