/* ===== SCN: the 3D teaching scenes (pure geometry; text lives next to each part) =====
   Every scene is a simplified teaching model - not to scale, real bodies vary. Part text only states facts
   from the verified source list (StatPearls / NHS / Endotext); see GUIDE_SRC. */
const SCN = (() => {
  const cr = M3D.cr, TAU = M3D.TAU, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
  const part = (id, name, col, a, mesh, o) => Object.assign({ id, name, col, a, mesh, two: true, spec: 0.5, grp: id }, o || {});
  const fib = (n, r) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), th = i * 2.399963; return [r * rr * Math.cos(th), r * y, r * rr * Math.sin(th)]; });
  const ball = (p, r, nu, nv, bump) => M3D.ellipsoid(p[0], p[1], p[2], r, r, r, nu || 8, nv || 6, bump);

  /* wall(rows): rows are [y, rxOut, rzOut, rxIn, rzIn]; returns outer / inner surfaces and, when cut, the two cut faces */
  function wall(rows, n, nu, cut) {
    const S = cr(rows, n), a0 = cut ? PI : 0, mx = v => Math.max(0.02, v);
    const outer = M3D.lathe(S.map(q => [q[0], mx(q[1]), mx(q[2])]), nu, a0, TAU), inner = M3D.lathe(S.map(q => [q[0], mx(q[3]), mx(q[4])]), nu, a0, TAU), faces = [];
    if (cut) for (const a of [a0, TAU]) faces.push(M3D.grid(1, S.length - 1, (u, v) => { const q = S[Math.round(v * (S.length - 1))]; return [lerp(mx(q[1]), mx(q[3]), u) * Math.cos(a), q[0], lerp(mx(q[2]), mx(q[4]), u) * Math.sin(a)]; }));
    return { outer, inner, faces };
  }

  /* ---------- 1. pelvic anatomy ---------- */
  const A_BODY = [[3.9, .05, .05, .02, .02], [3.7, 1.35, .85, .70, .12], [3.2, 2.15, 1.25, 1.35, .18], [2.4, 2.5, 1.4, 1.3, .2], [1.4, 2.3, 1.3, .95, .18], [.4, 1.9, 1.1, .62, .15], [-.4, 1.5, .95, .35, .12], [-1, 1.3, .9, .15, .1]];
  const A_CERV = [[-1, 1.3, .9, .15, .1], [-1.6, 1.22, .9, .17, .12], [-2.4, 1.18, .88, .18, .13], [-3.2, 1.1, .84, .2, .14], [-3.7, .8, .62, .16, .12], [-3.95, .12, .1, .02, .02]];
  const A_VAG = [[-2.6, 1.16, .88, 1.1, .82], [-3, 1.9, 1.15, 1.7, .95], [-3.8, 1.85, 1.1, 1.62, .9], [-4.8, 1.5, .93, 1.26, .7], [-6.2, 1.4, .9, 1.15, .66], [-7.6, 1.4, .9, 1.15, .66], [-8.3, 1.45, .92, 1.2, .68]];
  function anatomy(o) {
    const cut = o.cut !== false, parts = [];
    const b = wall(A_BODY, 16, 22, cut), c = wall(A_CERV, 10, 22, cut), v = wall(A_VAG, 12, 22, cut);
    parts.push(part('myo', 'Uterus wall (myometrium)', [214, 112, 128], 1, M3D.merge([b.outer, ...b.faces, ...(cut ? [] : [])]), { anchor: cut ? [-2.1, 2.3, 0] : [0, 1.6, 1.3], spec: 0.35 }));
    if (cut) parts.push(part('endo', 'Womb lining (endometrium)', [231, 64, 100], 1, b.inner, { anchor: [0, 2.6, -0.17], spec: 0.2 }));
    parts.push(part('cx', 'Cervix', [190, 84, 108], 1, M3D.merge([c.outer, ...c.faces, ...(cut ? [c.inner] : [])]), { anchor: cut ? [-0.7, -2.3, 0] : [0, -2.3, 0.88], spec: 0.3 }));
    const tubes = [], fims = [], ovs = [];
    for (const s of [-1, 1]) {
      const pts = cr([[s * 2.1, 3.1, 0.1], [s * 3.5, 3.65, 0.35], [s * 5, 3.95, 0.4], [s * 6.5, 3.6, 0.35], [s * 7.5, 2.6, 0.2], [s * 7.9, 1.5, 0.15], [s * 7.7, 0.55, 0.15]], 26);
      tubes.push(M3D.tube(pts, f => f < 0.28 ? 0.2 : f < 0.7 ? lerp(0.2, 0.36, (f - 0.28) / 0.42) : f < 0.9 ? lerp(0.36, 0.5, (f - 0.7) / 0.2) : lerp(0.5, 0.95, (f - 0.9) / 0.1), 8));
      const E = [s * 7.7, 0.55, 0.15], d = [-s * 0.45, -0.89, 0], e1 = [0, 0, 1], e2 = [d[1], -d[0], 0];
      for (let i = 0; i < 6; i++) { const ph = i / 6 * TAU, off = [0.7 * (Math.cos(ph) * e1[0] + Math.sin(ph) * e2[0]), 0.7 * (Math.cos(ph) * e1[1] + Math.sin(ph) * e2[1]), 0.7 * (Math.cos(ph) * e1[2] + Math.sin(ph) * e2[2])];
        const p0 = [E[0] + off[0], E[1] + off[1], E[2] + off[2]]; fims.push(M3D.tube([p0, [p0[0] + 0.55 * (d[0] + off[0]), p0[1] + 0.55 * (d[1] + off[1]), p0[2] + 0.55 * (d[2] + off[2])], [p0[0] + 1.1 * (d[0] + 1.2 * off[0]), p0[1] + 1.1 * (d[1] + 1.2 * off[1]), p0[2] + 1.1 * (d[2] + 1.2 * off[2])]], f => 0.15 * (1 - f) + 0.03, 4, true)); }
      ovs.push(M3D.xform(M3D.ellipsoid(0, 0, 0, 1, 1.7, 0.72, 16, 12, (x, y, z) => 1 + 0.06 * Math.sin(5 * x + 2 * y) * Math.cos(4 * z)), { r: [0, 0, -s * 0.3], t: [s * 6, 0.9, -0.6] }));
    }
    parts.push(part('tube', 'Fallopian tubes', [236, 150, 138], 1, M3D.merge(tubes), { anchor: [4.4, 3.95, 0.4], spec: 0.4 }));
    parts.push(part('fim', 'Fimbriae (fringe at the tube end)', [245, 178, 160], 1, M3D.merge(fims), { anchor: [7.6, -0.2, 0.15], solid: false }));
    parts.push(part('ov', 'Ovaries', [232, 192, 168], 1, M3D.merge(ovs), { anchor: [-6.2, 1.3, 0.2], solid: true, spec: 0.3 }));
    parts.push(part('vag', 'Vagina', [232, 150, 162], cut ? 0.95 : 0.5, M3D.merge([v.outer, ...v.faces, ...(cut ? [v.inner] : [])]), { anchor: cut ? [-1.5, -5.6, 0] : [0, -5.6, 0.9], spec: 0.25 }));
    const S = M3D.build(parts); S.zoom0 = 1.22; return S;
  }

  /* ---------- 2. the ovary through one cycle ---------- */
  const OV_STAGES = [
    { k: 'rest', n: 'Resting follicles' }, { k: 'grow', n: 'Growing follicles' }, { k: 'antral', n: 'Antral follicle' },
    { k: 'dom', n: 'Dominant follicle' }, { k: 'ovul', n: 'Ovulation' }, { k: 'cl', n: 'Corpus luteum' }, { k: 'ca', n: 'Corpus albicans' }
  ];
  function ovary(o) {
    const st = Math.max(0, Math.min(6, o.stage | 0)), parts = [], R = 4.2;
    parts.push(part('shell', 'Ovary (see-through view)', [236, 170, 160], 0.22, M3D.ellipsoid(0, 0, 0, R, R * 0.78, R * 0.7, 20, 14), { anchor: [-R * 0.78, -R * 0.4, R * 0.35], spec: 0.2 }));
    const rest = fib(st >= 4 ? 8 : 16, 1).map(p => [p[0] * R * 0.84, p[1] * R * 0.62, p[2] * R * 0.55]);
    parts.push(part('prim', 'Resting follicles', [250, 232, 200], 1, M3D.merge(rest.map(p => ball(p, 0.14, 6, 4))), { anchor: rest[0], solid: true }));
    const wall = (c, r, bump) => M3D.ellipsoid(c[0], c[1], c[2], r, r, r, 14, 10, bump);
    if (st === 1) {
      const g = [[-2, 1.3, 0.8, 0.48], [1.6, -1.3, 1.1, 0.42], [0.4, 1.9, -1.3, 0.55], [-0.8, -1.8, -1.1, 0.4]];
      parts.push(part('grow', 'Growing follicles', [247, 214, 150], 1, M3D.merge(g.map(q => ball(q, q[3], 10, 7))), { anchor: g[0], solid: true }));
    }
    if (st === 2) {
      const c = [0.6, 0.3, 1.0];
      parts.push(part('fw', 'Follicle wall', [244, 196, 110], 0.38, wall(c, 1.3)));
      parts.push(part('fl', 'Fluid-filled space (antrum)', [190, 225, 248], 0.55, wall(c, 0.95), { anchor: [c[0], c[1], c[2] + 0.9] }));
      parts.push(part('egg', 'Egg (oocyte)', [255, 244, 196], 1, ball([c[0] - 0.45, c[1] - 0.2, c[2] + 0.5], 0.24, 8, 6), { solid: true, anchor: [c[0] - 0.45, c[1] - 0.2, c[2] + 0.75] }));
    }
    if (st === 3) {
      const c = [1.2, 0.5, 0.9], sm = [[-2.2, -0.8, 0.5, 0.55], [-1.2, 1.7, -1.1, 0.5]];
      parts.push(part('fw', 'Dominant follicle wall', [244, 196, 110], 0.38, wall(c, 2.0)));
      parts.push(part('fl', 'Fluid-filled space (antrum)', [190, 225, 248], 0.55, wall(c, 1.65), { anchor: [c[0], c[1], c[2] + 1.6] }));
      parts.push(part('egg', 'Egg (oocyte)', [255, 244, 196], 1, ball([c[0] - 0.9, c[1] - 0.5, c[2] + 0.9], 0.3, 8, 6), { solid: true, anchor: [c[0] - 0.9, c[1] - 0.5, c[2] + 1.25] }));
      parts.push(part('atr', 'Smaller follicles that stop growing', [230, 200, 150], 0.9, M3D.merge(sm.map(q => ball(q, q[3], 10, 7))), { solid: true, anchor: sm[0] }));
    }
    if (st === 4) {
      const c = [2.0, 0.3, 0.6], Rr = 1.45, cup = M3D.xform(M3D.grid(18, 10, (u, v) => { const th = u * TAU, ph = 0.8 + v * (PI - 0.8); return [Rr * Math.sin(ph) * Math.cos(th), Rr * Math.cos(ph), Rr * Math.sin(ph) * Math.sin(th)]; }), { r: [0.8947, 0, -1.0724], t: c });
      parts.push(part('fw', 'Ruptured follicle', [244, 196, 110], 0.8, cup, { anchor: [c[0] - 0.9, c[1] - 0.9, c[2] + 0.9] }));
      parts.push(part('egg', 'Egg released', [255, 244, 196], 1, ball([c[0] + 0.55 * 2.05, c[1] + 0.3 * 2.05, c[2] + 0.78 * 2.05], 0.32, 8, 6), { solid: true, anchor: [c[0] + 1.3, c[1] + 0.9, c[2] + 2.0] }));
    }
    if (st === 5) {
      const c = [0.8, 0.2, 0.8];
      parts.push(part('cl', 'Corpus luteum', [240, 192, 62], 1, M3D.ellipsoid(c[0], c[1], c[2], 1.55, 1.45, 1.4, 16, 12, (x, y, z) => 1 + 0.09 * Math.sin(5 * x + 3 * y) * Math.cos(4 * z + x)), { solid: true, anchor: [c[0], c[1] + 0.2, c[2] + 1.45] }));
    }
    if (st === 6) {
      const c = [0.9, 0.1, 0.7];
      parts.push(part('ca', 'Corpus albicans (scar)', [226, 220, 208], 1, M3D.ellipsoid(c[0], c[1], c[2], 0.75, 0.6, 0.6, 14, 10, (x, y, z) => 1 + 0.16 * Math.sin(7 * x + 2 * z) * Math.cos(6 * y)), { solid: true, anchor: [c[0], c[1], c[2] + 0.7] }));
    }
    return M3D.build(parts);
  }

  return { anatomy, ovary, OV_STAGES, part, fib, ball, wall };
})();
