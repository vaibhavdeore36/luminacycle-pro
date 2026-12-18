/* ===== M3D: a tiny software 3D renderer (pure maths, no DOM) =====
   Powers the simplified teaching models in the Guides. A scene is a list of parts; every part is a
   triangle mesh. Rendering = rotate, perspective-project, Lambert shading, painter's algorithm
   (triangle centroid depth, counting sort). Everything is typed arrays so it stays fast on a phone. */
const M3D = (() => {
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, NB = 1024;
  const D = 3.2;                                   // camera distance (scene is normalised to radius 1)
  const LX = -0.35, LY = 0.55, LZ = 0.75, LN = sqrt(LX * LX + LY * LY + LZ * LZ);

  /* ---- mesh builders: a mesh is { p: Float32Array(3n), t: Uint16Array(3m) } ---- */
  function quads(nu, nv, ring) {                   // triangulate a (nu+1) x (nv+1) vertex grid
    const t = new Uint16Array(nu * nv * 6); let k = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      t[k++] = a; t[k++] = b; t[k++] = c; t[k++] = b; t[k++] = d; t[k++] = c;
    }
    return t;
  }
  function grid(nu, nv, fn) {                      // fn(u,v) -> [x,y,z], u and v run 0..1
    const p = new Float32Array((nu + 1) * (nv + 1) * 3); let k = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); p[k++] = q[0]; p[k++] = q[1]; p[k++] = q[2]; }
    return { p, t: quads(nu, nv) };
  }
  function cr(P, n) {                              // Catmull-Rom spline through points P, n+1 samples
    const m = P.length - 1, out = [];
    for (let s = 0; s <= n; s++) {
      const f = s / n * m, i = Math.min(m - 1, Math.floor(f)), t = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(m, i + 2)];
      out.push(b.map((_, k) => 0.5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
    return out;
  }
  function ellipsoid(cx, cy, cz, rx, ry, rz, nu, nv, bump) {   // bump(x,y,z) -> radius multiplier (optional)
    return grid(nu || 12, nv || 8, (u, v) => {
      const th = u * TAU, ph = v * Math.PI, x = sin(ph) * cos(th), y = cos(ph), z = sin(ph) * sin(th), s = bump ? bump(x, y, z) : 1;
      return [cx + rx * s * x, cy + ry * s * y, cz + rz * s * z];
    });
  }
  /* lathe: prof = [[y, rx, rz?, cx?, cz?], ...] revolved round the Y axis between angles a0..a1 */
  function lathe(prof, nu, a0, a1) {
    a0 = a0 == null ? 0 : a0; a1 = a1 == null ? TAU : a1;
    return grid(nu || 20, prof.length - 1, (u, v) => {
      const q = prof[Math.round(v * (prof.length - 1))], th = a0 + (a1 - a0) * u, rz = q[2] == null ? q[1] : q[2];
      return [(q[3] || 0) + q[1] * cos(th), q[0], (q[4] || 0) + rz * sin(th)];
    });
  }
  /* tube along a polyline (parallel-transport frames). rad = number | array | fn(fraction) */
  function tube(path, rad, nr, cap) {
    nr = nr || 8; const n = path.length, rr = i => typeof rad === 'function' ? rad(i / (n - 1)) : Array.isArray(rad) ? rad[i] : rad;
    const p = new Float32Array((n * (nr + 1) + (cap ? 2 : 0)) * 3); let N = null, k = 0;
    for (let i = 0; i < n; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      if (!N) { N = Math.abs(ty) < 0.9 ? [-tz, 0, tx] : [1, 0, 0]; }
      let d = N[0] * tx + N[1] * ty + N[2] * tz; N = [N[0] - d * tx, N[1] - d * ty, N[2] - d * tz];
      const nl = sqrt(N[0] * N[0] + N[1] * N[1] + N[2] * N[2]) || 1; N = [N[0] / nl, N[1] / nl, N[2] / nl];
      const B = [ty * N[2] - tz * N[1], tz * N[0] - tx * N[2], tx * N[1] - ty * N[0]], r = Math.max(0.001, rr(i));
      for (let j = 0; j <= nr; j++) { const th = j / nr * TAU, c = cos(th) * r, s = sin(th) * r; p[k++] = path[i][0] + c * N[0] + s * B[0]; p[k++] = path[i][1] + c * N[1] + s * B[1]; p[k++] = path[i][2] + c * N[2] + s * B[2]; }
    }
    const t0 = quads(nr, n - 1);
    if (!cap) return { p, t: t0 };
    const f = [], vA = n * (nr + 1), vB = vA + 1;
    p[k++] = path[0][0]; p[k++] = path[0][1]; p[k++] = path[0][2]; p[k++] = path[n - 1][0]; p[k++] = path[n - 1][1]; p[k++] = path[n - 1][2];
    for (let j = 0; j < nr; j++) { f.push(vA, j + 1, j); f.push(vB, (n - 1) * (nr + 1) + j, (n - 1) * (nr + 1) + j + 1); }
    const t = new Uint16Array(t0.length + f.length); t.set(t0); t.set(f, t0.length);
    return { p, t };
  }
  function merge(list) {
    let nv = 0, nt = 0; for (const m of list) { nv += m.p.length / 3; nt += m.t.length; }
    const p = new Float32Array(nv * 3), t = new Uint16Array(nt); let vo = 0, to = 0;
    for (const m of list) { p.set(m.p, vo * 3); for (let i = 0; i < m.t.length; i++) t[to + i] = m.t[i] + vo; vo += m.p.length / 3; to += m.t.length; }
    return { p, t };
  }
  /* transform: scale (number | [x,y,z]) -> rotate Euler x,y,z (radians) -> translate */
  function xform(m, o) {
    o = o || {}; const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0], t = o.t || [0, 0, 0];
    const cx = cos(r[0]), sx = sin(r[0]), cy = cos(r[1]), sy = sin(r[1]), cz = cos(r[2]), sz = sin(r[2]), p = new Float32Array(m.p.length);
    for (let i = 0; i < m.p.length; i += 3) {
      let x = m.p[i] * s[0], y = m.p[i + 1] * s[1], z = m.p[i + 2] * s[2], q;
      q = y * cx - z * sx; z = y * sx + z * cx; y = q;            // x
      q = x * cy + z * sy; z = -x * sy + z * cy; x = q;           // y
      q = x * cz - y * sz; y = x * sz + y * cz; x = q;            // z
      p[i] = x + t[0]; p[i + 1] = y + t[1]; p[i + 2] = z + t[2];
    }
    return { p, t: m.t };
  }
  function orient(m) {                              // make triangles of a closed solid face outwards
    let cx = 0, cy = 0, cz = 0; const n = m.p.length / 3;
    for (let i = 0; i < m.p.length; i += 3) { cx += m.p[i]; cy += m.p[i + 1]; cz += m.p[i + 2]; } cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < m.t.length; i += 3) {
      const a = m.t[i] * 3, b = m.t[i + 1] * 3, c = m.t[i + 2] * 3, P = m.p;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (P[a] + P[b] + P[c]) / 3 - cx, my = (P[a + 1] + P[b + 1] + P[c + 1]) / 3 - cy, mz = (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) { const q = m.t[i + 1]; m.t[i + 1] = m.t[i + 2]; m.t[i + 2] = q; }
    }
    return m;
  }

  /* ---- scenes ----
     part: { id, name, col:[r,g,b], a:0..1, mesh, two:bool (draw both faces), solid:bool (closed shape), spec:0..1, anchor:[x,y,z] } */
  function build(parts) {
    let nv = 0, nt = 0; for (const p of parts) { if (p.solid) orient(p.mesh); nv += p.mesh.p.length / 3; nt += p.mesh.t.length / 3; }
    const P = new Float32Array(nv * 3), T = new Uint32Array(nt * 3), tp = new Uint16Array(nt); let vo = 0, to = 0;
    parts.forEach((p, pi) => {
      const m = p.mesh; P.set(m.p, vo * 3);
      for (let i = 0; i < m.t.length; i++) T[to * 3 + i] = m.t[i] + vo;
      for (let i = 0; i < m.t.length / 3; i++) tp[to + i] = pi;
      vo += m.p.length / 3; to += m.t.length / 3;
    });
    let mnx = 1e9, mny = 1e9, mnz = 1e9, mxx = -1e9, mxy = -1e9, mxz = -1e9;
    for (let i = 0; i < P.length; i += 3) { mnx = Math.min(mnx, P[i]); mxx = Math.max(mxx, P[i]); mny = Math.min(mny, P[i + 1]); mxy = Math.max(mxy, P[i + 1]); mnz = Math.min(mnz, P[i + 2]); mxz = Math.max(mxz, P[i + 2]); }
    const cx = (mnx + mxx) / 2, cy = (mny + mxy) / 2, cz = (mnz + mxz) / 2; let R = 1e-6;
    for (let i = 0; i < P.length; i += 3) R = Math.max(R, Math.hypot(P[i] - cx, P[i + 1] - cy, P[i + 2] - cz));
    const k = 1 / R;
    for (let i = 0; i < P.length; i += 3) { P[i] = (P[i] - cx) * k; P[i + 1] = (P[i + 1] - cy) * k; P[i + 2] = (P[i + 2] - cz) * k; }
    const A = parts.map(p => p.anchor ? [(p.anchor[0] - cx) * k, (p.anchor[1] - cy) * k, (p.anchor[2] - cz) * k] : [0, 0, 0]);
    return { parts, P, T, tp, nv, nt, A, k, cc: new Map(), rs: null };
  }

  function project(S, cam) {
    const w = cam.w, h = cam.h, f = 0.46 * Math.min(w, h) * D * (cam.zoom || 1), cy = cos(cam.yaw), sy = sin(cam.yaw), cp = cos(cam.pitch), sp = sin(cam.pitch);
    const { P, T, tp, nv, nt, parts } = S;
    let R = S.rs; if (!R || R.nv !== nv || R.nt !== nt) R = S.rs = { nv, nt, X: new Float32Array(nv), Y: new Float32Array(nv), Z: new Float32Array(nv), sx: new Float32Array(nv), sy: new Float32Array(nv), order: new Uint32Array(nt), q: new Uint8Array(nt), key: new Uint16Array(nt), zt: new Float32Array(nt), n: 0 };
    const { X, Y, Z, sx, sy: SY } = R;
    for (let i = 0, v = 0; v < nv; v++, i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, s = f / (D - z2);
      X[v] = x1; Y[v] = y2; Z[v] = z2; sx[v] = w / 2 + x1 * s + (cam.px || 0); SY[v] = h / 2 - y2 * s + (cam.py || 0);
    }
    const { q, key, zt } = R; let n = 0, zmin = 1e9, zmax = -1e9;
    for (let t = 0; t < nt; t++) {
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], pr = parts[tp[t]];
      if (pr.hide) continue;
      const ux = X[b] - X[a], uy = Y[b] - Y[a], uz = Z[b] - Z[a], vx = X[c] - X[a], vy = Y[c] - Y[a], vz = Z[c] - Z[a];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (X[a] + X[b] + X[c]) / 3, my = (Y[a] + Y[b] + Y[c]) / 3, mz = (Z[a] + Z[b] + Z[c]) / 3;
      const facing = nx * (-mx) + ny * (-my) + nz * (D - mz);
      if (facing < 0) { if (!pr.two) continue; nx = -nx; ny = -ny; nz = -nz; }
      const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const dif = Math.max(0, (nx * LX + ny * LY + nz * LZ) / LN);
      const hx = LX / LN, hy = LY / LN, hz = LZ / LN + 1, hl = sqrt(hx * hx + hy * hy + hz * hz), sp2 = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
      const sh = Math.min(31, Math.round((0.3 + 0.7 * dif) * 31)), spc = pr.spec ? Math.min(3, Math.round(Math.pow(sp2, 22) * pr.spec * 3.4)) : 0;
      q[n] = (sh << 2) | spc; zt[n] = mz; R.order[n] = t; if (mz < zmin) zmin = mz; if (mz > zmax) zmax = mz; n++;
    }
    // counting sort, far (small z) first
    const cnt = new Uint32Array(NB + 1), span = (zmax - zmin) || 1;
    for (let i = 0; i < n; i++) { const b = Math.min(NB - 1, ((zt[i] - zmin) / span * NB) | 0); key[i] = b; cnt[b + 1]++; }
    for (let b = 0; b < NB; b++) cnt[b + 1] += cnt[b];
    const out = new Uint32Array(n), oq = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const o = cnt[key[i]]++; out[o] = R.order[i]; oq[o] = q[i]; }
    R.order.set(out); R.q.set(oq); R.n = n;
    return R;
  }

  /* colour string for a part at a quantised shade; state: 0 normal, 1 dimmed (another part selected), 2 selected */
  function rgba(S, pi, q, state, bg) {
    const key = (pi * 256 + q) * 4 + (state || 0); let c = S.cc.get(key); if (c) return c;
    const p = S.parts[pi], sh = 0.35 + 0.65 * ((q >> 2) / 31), sp = (q & 3) / 3 * 70, B = bg || [255, 255, 255];
    let r = p.col[0] * sh + sp, g = p.col[1] * sh + sp, b = p.col[2] * sh + sp, a = p.a == null ? 1 : p.a;
    if (state === 1) { r = r * 0.35 + B[0] * 0.65; g = g * 0.35 + B[1] * 0.65; b = b * 0.35 + B[2] * 0.65; a = Math.min(a, 0.55); }
    if (state === 2) { r = Math.min(255, r * 1.08 + 14); g = Math.min(255, g * 1.08 + 14); b = Math.min(255, b * 1.08 + 14); a = Math.max(a, 0.9); }
    c = `rgba(${Math.max(0, Math.min(255, r | 0))},${Math.max(0, Math.min(255, g | 0))},${Math.max(0, Math.min(255, b | 0))},${a.toFixed(2)})`;
    S.cc.set(key, c); return c;
  }
  /* which part is under screen point (x,y)? nearest solid-enough part wins */
  function pick(S, R, x, y, minA) {
    minA = minA == null ? 0.4 : minA; const { T, tp, parts } = S;
    for (let i = R.n - 1; i >= 0; i--) {
      const t = R.order[i], pi = tp[t], p = parts[pi]; if ((p.a == null ? 1 : p.a) < minA) continue;
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2], x0 = R.sx[a], y0 = R.sy[a], x1 = R.sx[b], y1 = R.sy[b], x2 = R.sx[c], y2 = R.sy[c];
      const d0 = (x - x1) * (y0 - y1) - (x0 - x1) * (y - y1), d1 = (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2), d2 = (x - x0) * (y2 - y0) - (x2 - x0) * (y - y0);
      if (!((d0 < 0 || d1 < 0 || d2 < 0) && (d0 > 0 || d1 > 0 || d2 > 0))) return pi;
    }
    return -1;
  }
  /* screen position of each part's anchor (for the numbered markers) */
  function marks(S, cam) {
    const w = cam.w, h = cam.h, f = 0.46 * Math.min(w, h) * D * (cam.zoom || 1), cy = cos(cam.yaw), sy = sin(cam.yaw), cp = cos(cam.pitch), sp = sin(cam.pitch);
    return S.A.map(a => { const x1 = a[0] * cy + a[2] * sy, z1 = -a[0] * sy + a[2] * cy, y2 = a[1] * cp - z1 * sp, z2 = a[1] * sp + z1 * cp, s = f / (D - z2); return { x: w / 2 + x1 * s + (cam.px || 0), y: h / 2 - y2 * s + (cam.py || 0), z: z2 }; });
  }
  function check(S) {                                // for tests: no NaN, valid indices
    for (let i = 0; i < S.P.length; i++) if (!Number.isFinite(S.P[i])) return 'NaN in vertices';
    for (let i = 0; i < S.T.length; i++) if (S.T[i] >= S.nv) return 'index out of range';
    for (let i = 0; i < S.A.length; i++) for (let j = 0; j < 3; j++) if (!Number.isFinite(S.A[i][j])) return 'NaN in anchor';
    return '';
  }
  return { TAU, D, grid, cr, ellipsoid, lathe, tube, merge, xform, orient, build, project, rgba, pick, marks, check };
})();
