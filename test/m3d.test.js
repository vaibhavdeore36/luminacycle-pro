/* M3D / SCN: geometry validity, budgets, projection, sorting, picking (node, no DOM) */
const { execSync } = require('child_process'); execSync('node build.js test', { cwd: __dirname + '/..', stdio: 'pipe' });
const { M3D, SCN } = require('./bundle.js');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL: ' + m); } };
const cam = { yaw: 0.5, pitch: 0.25, zoom: 1, w: 340, h: 300 };

// primitives
const e = M3D.ellipsoid(0, 0, 0, 1, 2, 3, 12, 8);
ok(e.p.length === 13 * 9 * 3 && e.t.length === 12 * 8 * 6, 'ellipsoid sizes');
const sp = M3D.build([SCN.part('s', 'Sphere', [255, 0, 0], 1, M3D.ellipsoid(0, 0, 0, 1, 1, 1, 14, 10), { solid: true, two: false })]);
ok(M3D.check(sp) === '', 'sphere valid');
let R = M3D.project(sp, cam);
ok(R.n > 0 && R.n <= sp.nt, 'one-sided sphere culls back faces: ' + R.n + '/' + sp.nt);
ok(R.n < sp.nt * 0.7, 'about half the triangles are culled');
for (let i = 1; i < R.n; i++) { const a = R.order[i - 1], b = R.order[i]; }   // order must be a permutation of visible ids
const seen = new Set(); for (let i = 0; i < R.n; i++) seen.add(R.order[i]); ok(seen.size === R.n, 'order has no duplicates');
// normalised to unit radius
let mr = 0; for (let i = 0; i < sp.P.length; i += 3) mr = Math.max(mr, Math.hypot(sp.P[i], sp.P[i + 1], sp.P[i + 2])); ok(Math.abs(mr - 1) < 1e-4, 'scene normalised to radius 1, got ' + mr);
// screen coordinates stay inside the canvas for a unit scene at zoom 1
let inside = true; for (let v = 0; v < sp.nv; v++) if (R.sx[v] < 0 || R.sx[v] > cam.w || R.sy[v] < 0 || R.sy[v] > cam.h) inside = false; ok(inside, 'unit scene fits canvas at zoom 1');
// painter order: far first
let mono = true, last = -1e9; for (let i = 0; i < R.n; i++) { const t = R.order[i], z = (R.Z[sp.T[t * 3]] + R.Z[sp.T[t * 3 + 1]] + R.Z[sp.T[t * 3 + 2]]) / 3; if (z < last - 0.01) mono = false; last = Math.max(last, z); } ok(mono, 'triangles sorted far to near');
// picking: centre of the sphere hits part 0; a corner misses
ok(M3D.pick(sp, R, cam.w / 2, cam.h / 2) === 0, 'pick centre');
ok(M3D.pick(sp, R, 2, 2) === -1, 'pick outside');
// translucent parts are skipped by pick
const two = M3D.build([SCN.part('back', 'Back', [0, 0, 255], 1, M3D.ellipsoid(0, 0, -0.2, 0.6, 0.6, 0.3, 12, 8), { solid: true, two: false }), SCN.part('glass', 'Glass', [200, 200, 200], 0.2, M3D.ellipsoid(0, 0, 0.6, 1, 1, 0.3, 12, 8), { solid: true, two: false })]);
R = M3D.project(two, { yaw: 0, pitch: 0, zoom: 1, w: 300, h: 300 });
ok(M3D.pick(two, R, 150, 150) === 0, 'pick sees through glass to the solid part');
ok(M3D.pick(two, R, 150, 150, 0.1) === 1, 'pick min alpha parameter');
// hide flag
two.parts[1].hide = true; R = M3D.project(two, { yaw: 0, pitch: 0, zoom: 1, w: 300, h: 300 }); let anyGlass = false; for (let i = 0; i < R.n; i++) if (two.tp[R.order[i]] === 1) anyGlass = true; ok(!anyGlass, 'hidden parts are not drawn');
// colours
const c1 = M3D.rgba(sp, 0, (20 << 2) | 1, 0), c2 = M3D.rgba(sp, 0, (20 << 2) | 1, 1, [255, 255, 255]), c3 = M3D.rgba(sp, 0, (20 << 2) | 1, 2);
ok(/^rgba\(\d+,\d+,\d+,[\d.]+\)$/.test(c1) && c1 !== c2 && c1 !== c3, 'colour strings: ' + c1 + ' ' + c2 + ' ' + c3);
// tube + lathe
const tb = M3D.tube(M3D.cr([[0, 0, 0], [1, 1, 0], [2, 1, 1], [3, 0, 1]], 20), f => 0.2 + 0.1 * f, 8, true);
ok(tb.p.every(Number.isFinite) && Math.max(...tb.t) < tb.p.length / 3, 'tube valid');
const lt = M3D.lathe([[0, 0.1], [1, 1], [2, 0.1]], 12, Math.PI, Math.PI * 2); ok(lt.p.every(Number.isFinite), 'half lathe valid');

// scenes: valid, within triangle budget, every part has a name/colour, anchors finite
const budget = 6500, scenes = [];
for (const cut of [true, false]) scenes.push(['anatomy cut=' + cut, SCN.anatomy({ cut })]);
for (let s = 0; s < 7; s++) scenes.push(['ovary ' + s, SCN.ovary({ stage: s })]);
for (let s = 0; s < 6; s++) scenes.push(['embryo ' + s, SCN.embryo({ stage: s })]);
for (const inside of [true, false]) scenes.push(['breast inside=' + inside, SCN.breast({ inside })]);
for (const [name, S] of scenes) {
  ok(M3D.check(S) === '', name + ' valid: ' + M3D.check(S));
  ok(S.nt > 100 && S.nt <= budget, name + ' triangles ' + S.nt);
  ok(S.parts.every(p => p.id && p.name && p.col.length === 3 && p.col.every(c => c >= 0 && c <= 255) && p.mesh.t.length > 0 && p.grp), name + ' part fields');
  ok(new Set(S.parts.map(p => p.id)).size === S.parts.length, name + ' unique part ids');
  const r = M3D.project(S, cam); ok(r.n > 50, name + ' something visible');
  // each visible part can be picked somewhere on a coarse screen grid
  const hit = new Set(); for (let x = 0; x < cam.w; x += 5) for (let y = 0; y < cam.h; y += 5) { const p = M3D.pick(S, r, x, y); if (p >= 0) hit.add(p); }
  const pickable = S.parts.map((p, i) => [p, i]).filter(([p]) => (p.a == null ? 1 : p.a) >= 0.4 && p.id !== 'prim' && p.id !== 'egg' && p.id !== 'fim').map(([, i]) => i);
  const need = name === 'breast inside=false' ? [S.parts.findIndex(p => p.id === 'skin')] : pickable;
  ok(need.every(i => hit.has(i)), name + ' every solid part can be picked: missing ' + need.filter(i => !hit.has(i)).map(i => S.parts[i].id));
  const mk = M3D.marks(S, cam); ok(mk.length === S.parts.length && mk.every(m => Number.isFinite(m.x) && Number.isFinite(m.y)), name + ' markers finite');
}
// registry
for (const id of Object.keys(SCN.LIST)) { const L = SCN.LIST[id]; ok(L.t && L.ctl && L.ctl.k && L.build && L.ctl.labels.length >= 2, id + ' registry entry'); const d = L.ctl.def; const S2 = SCN.make(id, { [L.ctl.k]: d }); ok(M3D.check(S2) === '', id + ' default scene valid'); }
// rotating never produces NaN and stays fast
const S = SCN.anatomy({ cut: true }); const t0 = Date.now(); for (let i = 0; i < 60; i++) M3D.project(S, { yaw: i / 10, pitch: -1.2 + i / 25, zoom: 1.3, w: 360, h: 320 }); const ms = (Date.now() - t0) / 60;
ok(ms < 25, 'project time per frame ' + ms.toFixed(1) + ' ms');
console.log(bad ? `m3d FAILED (${bad}/${n})` : `m3d ALL OK (${n})`, scenes.map(([nm, s]) => nm + ':' + s.nt).join(' '));
process.exit(bad ? 1 : 0);
