/* ===== SCN part 2: embryo (first week) and breast ===== */
(() => {
  const cr = M3D.cr, TAU = M3D.TAU, part = SCN.part, ball = SCN.ball, fib = SCN.fib;
  const EM_STAGES = [{ k: 'zy', n: 'Fertilised egg' }, { k: 'c2', n: '2 cells' }, { k: 'c8', n: '4 to 8 cells' }, { k: 'mor', n: 'Ball of cells' }, { k: 'bl', n: 'Blastocyst' }, { k: 'imp', n: 'Implanting' }];
  const CELL = [250, 205, 215];

  const halfBall = (c, r, nu, nv, bump) => M3D.grid(nu, nv, (u, v) => { const th = Math.PI + u * Math.PI, ph = v * Math.PI, x = Math.sin(ph) * Math.cos(th), y = Math.cos(ph), z = Math.sin(ph) * Math.sin(th), k = bump ? bump(x, y, z) : 1; return [c[0] + r * k * x, c[1] + r * k * y, c[2] + r * k * z]; });
  function blast(parts, c, half) {                       // blastocyst centred at c (half = cut in two, back half kept)
    const bump = (x, y, z) => 1 + 0.05 * Math.sin(10 * x) * Math.sin(10 * y) * Math.sin(10 * z);
    parts.push(part('troph', 'Outer cells (trophoblast)', [110, 170, 235], 0.38, half ? halfBall(c, 1.05, 16, 12, bump) : M3D.ellipsoid(c[0], c[1], c[2], 1.05, 1.05, 1.05, 16, 12, bump), { anchor: [c[0] - 0.92, c[1] + 0.3, c[2] + 0.45] }));
    parts.push(part('cav', 'Fluid-filled cavity', [190, 225, 250], 0.14, (half ? halfBall(c, 0.95, 12, 8) : M3D.ellipsoid(c[0], c[1], c[2], 0.95, 0.95, 0.95, 12, 8)), { anchor: [c[0] + 0.3, c[1] - 0.55, c[2] + 0.35] }));
    const d = [0.5, 0.78, half ? -0.35 : 0.1], l = Math.hypot(d[0], d[1], d[2]), ctr = [c[0] + 0.66 * d[0] / l, c[1] + 0.66 * d[1] / l, c[2] + 0.66 * d[2] / l];
    const offs = [[0, 0, 0], [0.2, 0.05, 0.1], [-0.18, 0.1, 0.05], [0.05, -0.18, 0.12], [0.02, 0.2, -0.12], [-0.1, -0.1, -0.15], [0.22, -0.12, -0.05]];
    parts.push(part('icm', 'Inner cell mass', [248, 140, 165], 1, M3D.merge(offs.map(o => ball([ctr[0] + o[0], ctr[1] + o[1], ctr[2] + o[2]], 0.2, 8, 6))), { solid: true, anchor: [ctr[0] + 0.1, ctr[1] + 0.3, ctr[2] + 0.2] }));
  }
  function embryo(o) {
    const st = Math.max(0, Math.min(5, o.stage | 0)), parts = [];
    if (st === 0) parts.push(part('cells', 'Fertilised egg (zygote)', CELL, 1, M3D.ellipsoid(0, 0, 0, 1, 1, 1, 18, 12), { solid: true, anchor: [-0.5, 0.4, 0.8] }));
    if (st === 1) parts.push(part('cells', 'Cells (2)', CELL, 1, M3D.merge([-1, 1].map(s => ball([s * 0.62, 0, 0], 0.62, 14, 10))), { solid: true, anchor: [-0.9, 0.3, 0.55] }));
    if (st === 2) { const q = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) q.push(ball([x * 0.45, y * 0.45, z * 0.45], 0.45, 12, 8)); parts.push(part('cells', 'Cells (8)', CELL, 1, M3D.merge(q), { solid: true, anchor: [-0.5, 0.5, 0.9] })); }
    if (st === 3) { const pts = fib(22, 0.7).concat(fib(5, 0.3)); parts.push(part('cells', 'Ball of cells (morula)', CELL, 1, M3D.merge(pts.map(p => ball(p, 0.31, 7, 5))), { solid: true, anchor: [-0.3, 0.45, 0.85] })); }
    if (st === 4) blast(parts, [0, 0, 0]);
    if (st === 5) {
      const E = 2.0, Y0 = -1.0, DEP = 2.0, h = (x, z) => Y0 - 0.95 * Math.exp(-(x * x + z * z) / 1.2), lin = [];
      lin.push(M3D.grid(22, 10, (u, v) => { const x = (u - 0.5) * 2 * E, z = -E + v * E; return [x, h(x, z), z]; }));
      lin.push(M3D.grid(22, 1, (u, v) => { const x = (u - 0.5) * 2 * E; return [x, h(x, -E) + (Y0 - DEP - h(x, -E)) * v, -E]; }));
      lin.push(M3D.grid(22, 1, (u, v) => { const x = (u - 0.5) * 2 * E; return [x, h(x, 0) + (Y0 - DEP - h(x, 0)) * v, 0]; }));
      for (const sx of [-1, 1]) lin.push(M3D.grid(10, 1, (u, v) => { const z = -E + u * E; return [sx * E, h(sx * E, z) + (Y0 - DEP - h(sx * E, z)) * v, z]; }));
      parts.push(part('lin', 'Womb lining (endometrium)', [226, 100, 120], 1, M3D.merge(lin), { anchor: [-1.6, -1.0, -0.8], spec: 0.2 }));
      blast(parts, [0, -0.8, 0], true);
    }
    const S = M3D.build(parts); S.zoom0 = st === 5 ? 1.5 : 1; return S;
  }

  /* breast: chest wall at z=0, nipple towards +z */
  function breast(o) {
    const inside = o.inside !== false, parts = [], A = 4, B = 4.2, C = 3;
    parts.push(part('skin', 'Fatty tissue and skin', [240, 190, 165], inside ? 0.2 : 0.97, M3D.grid(26, 10, (u, v) => { const th = u * TAU, ph = v * Math.PI / 2; return [A * Math.sin(ph) * Math.cos(th), B * Math.sin(ph) * Math.sin(th) - 0.3 * Math.sin(ph), C * Math.cos(ph)]; }), { anchor: [-2.6, -2.2, 1.7], spec: 0.25 }));
    parts.push(part('muscle', 'Chest muscle (pectoral)', [186, 72, 72], 1, M3D.ellipsoid(0, 0, -0.55, 4.8, 5, 0.5, 20, 10), { solid: true, anchor: [3.6, 3.4, -0.45], spec: 0.2 }));
    parts.push(part('nip', 'Nipple and areola', [205, 128, 118], 1, M3D.xform(M3D.lathe([[0, 1.05], [0.1, 1], [0.16, 0.45], [0.5, 0.34], [0.66, 0.2], [0.7, 0.02]], 18), { r: [Math.PI / 2, 0, 0], t: [0, -0.02, C - 0.05] }), { anchor: [0.3, 0.2, C + 0.7], spec: 0.2 }));
    const N0 = [0, -0.05, C - 0.3], ducts = [], lobes = [], K = 7;
    for (let i = 0; i < K; i++) {
      const a = i / K * TAU + 0.3, R = 2.3 + 0.5 * ((i * 3) % 4) / 3, z = 0.9 + 0.35 * ((i * 5) % 3), E = [R * Math.cos(a), R * Math.sin(a) - 0.2, z];
      ducts.push(M3D.tube(cr([N0, [E[0] * 0.35, E[1] * 0.35, (N0[2] + z) / 2 + 0.5], E], 8), f => 0.14 - 0.06 * f, 5, true));
      for (const s of [-1, 1]) { const b = [E[0] * 1.2 + s * -Math.sin(a) * 0.55, E[1] * 1.2 + s * Math.cos(a) * 0.55, z - 0.2]; ducts.push(M3D.tube([E, b], 0.06, 4, true)); lobes.push(ball(b, 0.26, 7, 5), ball([b[0] + 0.12, b[1] + 0.1, b[2] - 0.22], 0.2, 7, 5)); }
      lobes.push(ball([E[0], E[1], E[2] - 0.05], 0.27, 7, 5));
    }
    parts.push(part('duct', 'Milk ducts', [250, 243, 225], 1, M3D.merge(ducts), { anchor: [N0[0] + 0.1, N0[1], 2.4] }));
    parts.push(part('lob', 'Lobules and alveoli (milk-making units)', [246, 150, 172], 1, M3D.merge(lobes), { solid: true, anchor: [-2.6, 1.2, 0.9] }));
    return M3D.build(parts);
  }

  const LIST = {
    anatomy: { t: 'Pelvic anatomy', yaw: 0.45, pitch: 0.18, ctl: { k: 'cut', type: 'toggle', labels: ['Closed', 'Cut open'], def: true }, build: SCN.anatomy },
    ovary: { t: 'The ovary through one cycle', yaw: 0.5, pitch: 0.2, ctl: { k: 'stage', type: 'steps', labels: SCN.OV_STAGES.map(s => s.n), def: 0 }, build: SCN.ovary },
    embryo: { t: 'The first week after fertilisation', yaw: 0.4, pitch: 0.42, ctl: { k: 'stage', type: 'steps', labels: EM_STAGES.map(s => s.n), def: 0 }, build: embryo },
    breast: { t: 'Breast anatomy', yaw: 1.05, pitch: 0.12, ctl: { k: 'inside', type: 'toggle', labels: ['Outside', 'See inside'], def: true }, build: breast }
  };
  const make = (id, o) => LIST[id].build(o || {});
  Object.assign(SCN, { embryo, breast, EM_STAGES, LIST, make });
})();
