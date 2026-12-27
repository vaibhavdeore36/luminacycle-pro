/* =====================================================================
   02u · LAB — what her own logs say, with honest limits. Pure functions.

   Three kinds of finding, each with a sample-size gate and a statistical
   gate, so that a quiet month never produces a made-up "pattern":
     rhythm      symptoms that cluster in her period days or the 5 days
                 before the next period, in most of her cycles
     links       a habit (sleep, movement, water) that goes with a symptom,
                 compared inside the same part of the cycle
     experiment  her own "try this for a cycle" with a before / during count
   Nothing here says one thing causes another, gives a diagnosis or
   recommends a treatment. When there is not enough data it says so.
   ===================================================================== */
const Lab = (() => {
  /* ---------- tiny statistics, no libraries ---------- */
  const LF = [0, 0];
  const lfact = n => { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n]; };
  const lchoose = (n, k) => lfact(n) - lfact(k) - lfact(n - k);
  const hyp = (x, N, K, n) => Math.exp(lchoose(K, x) + lchoose(N - K, n - x) - lchoose(N, n));
  /* Fisher exact test on [[a,b],[c,d]]; row 1 = exposed. side: 'greater' | 'less' | 'two' */
  function fisher(a, b, c, d, side) {
    const n1 = a + b, n2 = c + d, K = a + c, N = n1 + n2;
    if (!(N > 0 && n1 > 0 && n2 > 0 && K > 0 && K < N)) return 1;
    const lo = Math.max(0, K - n2), hi = Math.min(K, n1);
    let p = 0;
    if (side === 'greater') { for (let x = a; x <= hi; x++) p += hyp(x, N, K, n1); }
    else if (side === 'less') { for (let x = lo; x <= a; x++) p += hyp(x, N, K, n1); }
    else { const pa = hyp(a, N, K, n1); for (let x = lo; x <= hi; x++) { const px = hyp(x, N, K, n1); if (px <= pa * (1 + 1e-7)) p += px; } }
    return Math.min(1, p);
  }
  const erfc = x => { const t = 1 / (1 + 0.3275911 * x); return Math.min(1, ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
  /* Cochran–Mantel–Haenszel test over strata of [a,b,c,d] (compares inside each part of the cycle) */
  function cmh(strata) {
    let sA = 0, sE = 0, sV = 0;
    for (const t of strata) {
      const a = t[0], b = t[1], c = t[2], d = t[3], n = a + b + c + d; if (n < 2) continue;
      const r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
      sA += a; sE += r1 * c1 / n; sV += r1 * r2 * c1 * c2 / (n * n * (n - 1));
    }
    if (!(sV > 0)) return { p: 1, dir: 0 };
    const x = Math.max(0, Math.abs(sA - sE) - 0.5);
    return { p: erfc(Math.sqrt(x * x / sV / 2)), dir: sA > sE ? 1 : sA < sE ? -1 : 0 };
  }

  const num = v => typeof v === 'number' && isFinite(v);
  const symOf = l => (l && l.sym) || {};
  const defLogged = l => (typeof Engine !== 'undefined' && Engine.isLogged) ? Engine.isLogged(l) : !!l;

  /* her complete, ordinary-length cycles (15–60 days) and the two windows inside each */
  function usable(cycles) { return (cycles || []).filter(c => c && c.complete && c.nextS != null && c.len >= 15 && c.len <= 60); }
  const pEnd = c => (c.p && num(c.p.e)) ? c.p.e : c.s + 4;
  function windows(c) {
    const pe = pEnd(c), b0 = c.nextS - 5;
    return { P: [c.s, pe], B: b0 > pe ? [b0, c.nextS - 1] : null };
  }

  /* ================= 1 · rhythm ================= */
  const R_GATE = { cycles: 3, covered: 0.6, inDays: 9, outDays: 20, hits: 3, rin: 0.3, gap: 0.2, ratio: 2, alpha: 0.005 };
  function rhythm(rows, cycles, T, opts) {
    const lg = (opts && opts.logged) || defLogged, syms = (opts && opts.syms) || [], by = new Map();
    for (const r of rows) if (r.d <= T) by.set(r.d, r.l);
    const cyc = usable(cycles), res = { nCycles: cyc.length, need: R_GATE.cycles, ready: cyc.length >= R_GATE.cycles, found: [], tested: 0 };
    if (!res.ready) return res;
    const days = []; for (const c of cyc) for (let d = c.s; d < c.nextS; d++) days.push({ d, c });
    for (const wk of ['P', 'B']) {
      const inW = new Set(), skip = new Set(), counted = [];
      for (const c of cyc) {
        const w = windows(c)[wk]; if (!w) continue;
        let n = 0; const tot = w[1] - w[0] + 1, ds = [];
        for (let d = w[0]; d <= w[1]; d++) { ds.push(d); if (by.has(d) && lg(by.get(d))) n++; }
        if (n >= 2 && n / tot >= R_GATE.covered) { counted.push(c); ds.forEach(d => inW.add(d)); } else ds.forEach(d => skip.add(d));
      }
      if (counted.length < R_GATE.cycles) continue;
      let A = 0, O = 0; const outD = [];
      for (const x of days) { const l = by.get(x.d); if (!l || !lg(l)) continue; if (inW.has(x.d)) A++; else if (!skip.has(x.d)) { O++; outD.push(l); } }
      if (A < R_GATE.inDays || O < R_GATE.outDays) continue;
      for (const id of syms) {
        let a = 0, sevN = 0, sevS = 0, k = 0;
        for (const c of counted) {
          const w = windows(c)[wk]; let hit = false;
          for (let d = w[0]; d <= w[1]; d++) { const l = by.get(d); if (l && lg(l) && symOf(l)[id] >= 1) { a++; hit = true; sevN++; sevS += symOf(l)[id]; } }
          if (hit) k++;
        }
        let b = 0; for (const l of outD) if (symOf(l)[id] >= 1) b++;
        if (a < R_GATE.hits) continue;
        res.tested++;
        const rin = a / A, rout = b / O, p = fisher(a, A - a, b, O - b, 'greater');
        if (k >= Math.max(R_GATE.hits, Math.ceil(0.6 * counted.length)) && rin >= R_GATE.rin && rin - rout >= R_GATE.gap && (rout === 0 || rin >= R_GATE.ratio * rout) && p <= R_GATE.alpha) {
          res.found.push({ id, w: wk, nC: counted.length, kC: k, a, A, b, O, rin, rout, sev: sevN ? sevS / sevN : 0, p });
        }
      }
    }
    res.found.sort((x, y) => (y.kC / y.nC - x.kC / x.nC) || ((y.rin - y.rout) - (x.rin - x.rout)));
    return res;
  }

  /* ================= 2 · links ================= */
  const L_GATE = { logged: 60, factor: 8, other: 15, events: 8, gap: 0.15, ratio: 1.5, alphaMax: 0.01 };
  const FACTORS = {
    sleep6: { l: 'a short night (under 6 hours of sleep)' },
    move: { l: 'exercise for 20 minutes or more the day before' },
    water: { l: 'one of your lowest-water days, the day before' }
  };
  function zoneMap(cycles, T) {
    const z = new Map(), cs = (cycles || []).slice().sort((x, y) => x.s - y.s);
    for (const c of cs) {
      const end = c.nextS != null ? c.nextS - 1 : T;
      if (c.complete && (c.len < 15 || c.len > 60)) { for (let d = c.s; d <= end; d++) z.set(d, 'X'); continue; }
      const pe = pEnd(c), b0 = c.nextS != null ? c.nextS - 5 : null;
      for (let d = c.s; d <= end; d++) z.set(d, d <= pe ? 'P' : (b0 != null && d >= b0 && b0 > pe) ? 'B' : 'O');
    }
    return z;
  }
  function links(rows, cycles, T, opts) {
    const lg = (opts && opts.logged) || defLogged, syms = (opts && opts.syms) || [], by = new Map();
    for (const r of rows) if (r.d <= T) by.set(r.d, r.l);
    const zone = zoneMap(cycles, T), loggedN = [...by.values()].filter(lg).length;
    const res = { logged: loggedN, need: L_GATE.logged, ready: loggedN >= L_GATE.logged, found: [], tested: 0 };
    if (!res.ready) return res;
    const wm = []; by.forEach(l => { if (num(l.waterMl)) wm.push(l.waterMl); });
    wm.sort((x, y) => x - y);
    const q25 = wm.length >= 20 ? wm[Math.floor((wm.length - 1) * 0.25)] : null;
    const fn = {
      sleep6: d => { const l = by.get(d); return l && num(l.sleepH) ? l.sleepH < 6 : null; },
      move: d => { const p = by.get(d - 1); return p && lg(p) ? (p.exMin | 0) >= 20 : null; },
      water: d => { const p = by.get(d - 1); return q25 != null && p && num(p.waterMl) ? p.waterMl <= q25 : null; }
    };
    const days = []; zone.forEach((zn, d) => { if (zn !== 'X' && by.has(d) && lg(by.get(d))) days.push(d); });
    const outcomes = syms.filter(id => days.reduce((n, d) => n + (symOf(by.get(d))[id] >= 1 ? 1 : 0), 0) >= L_GATE.events);
    const cand = [];
    for (const f of Object.keys(FACTORS)) {
      const st = { P: [0, 0, 0, 0], B: [0, 0, 0, 0], O: [0, 0, 0, 0] };
      const fv = new Map(); let nF = 0, nN = 0;
      for (const d of days) { const v = fn[f](d); if (v === null) continue; fv.set(d, v); if (v) nF++; else nN++; }
      if (nF < L_GATE.factor || nN < L_GATE.other) continue;
      for (const id of outcomes) {
        const T4 = { P: [0, 0, 0, 0], B: [0, 0, 0, 0], O: [0, 0, 0, 0] };
        fv.forEach((v, d) => { const hit = symOf(by.get(d))[id] >= 1, t = T4[zone.get(d)]; if (t) t[(v ? 0 : 2) + (hit ? 0 : 1)]++; });
        const a = T4.P[0] + T4.B[0] + T4.O[0], b = T4.P[1] + T4.B[1] + T4.O[1], c = T4.P[2] + T4.B[2] + T4.O[2], d0 = T4.P[3] + T4.B[3] + T4.O[3];
        cand.push({ f, id, a, nF: a + b, c, nN: c + d0, strata: [T4.P, T4.B, T4.O] });
      }
    }
    res.tested = cand.length;
    const alpha = Math.min(L_GATE.alphaMax, 0.05 / Math.max(1, cand.length));
    for (const x of cand) {
      if (x.a + x.c < L_GATE.events || x.nF < L_GATE.factor || x.nN < L_GATE.other) continue;
      const rF = x.a / x.nF, rN = x.c / x.nN, gap = rF - rN, m = cmh(x.strata);
      const ratio = rN > 0 ? rF / rN : Infinity, more = gap > 0;
      if (Math.abs(gap) < L_GATE.gap || !(m.p <= alpha) || (more ? m.dir <= 0 : m.dir >= 0)) continue;
      if (more ? ratio < L_GATE.ratio : (rF > 0 && rN / rF < L_GATE.ratio)) continue;
      res.found.push({ f: x.f, id: x.id, a: x.a, nF: x.nF, c: x.c, nN: x.nN, rF, rN, ratio: more ? ratio : (rF > 0 ? rN / rF : Infinity), dir: more ? 'more' : 'less', p: m.p });
    }
    res.found.sort((x, y) => x.p - y.p);
    return res;
  }

  /* ================= 3 · experiments ================= */
  const HABITS = {
    sleep7: { l: 'Sleep 7 hours or more', ok: l => !!l && num(l.sleepH) && l.sleepH >= 7 },
    move20: { l: 'Move for 20 minutes or more', ok: l => !!l && (l.exMin | 0) >= 20 },
    water: { l: 'Drink the amount of water I choose', ok: (l, tg) => !!l && (l.waterMl | 0) >= tg }
  };
  const X_GATE = { base: 14, trial: 10, adherence: 0.5, gap: 0.15, alpha: 0.05, baseDays: 28 };
  function experiment(rows, ex, T, logged) {
    const lg = logged || defLogged, by = new Map(), s = dnOf(ex.st), h = HABITS[ex.h];
    for (const r of rows) by.set(r.d, r.l);
    const end = s + ex.n - 1, last = Math.min(T, end);
    const out = { state: 'planned', finished: T > end, day: Math.max(0, last - s + 1), of: ex.n, adherence: 0, trial: { n: 0, k: 0 }, base: { n: 0, k: 0 }, p: null, verdict: '', why: [] };
    if (!h || !isFinite(s) || T < s) return out;
    let ach = 0; for (let d = s; d <= last; d++) {
      const l = by.get(d); if (h.ok(l, ex.tg)) ach++;
      if (l && lg(l)) { out.trial.n++; if (symOf(l)[ex.out] >= 1) out.trial.k++; }
    }
    for (let d = s - X_GATE.baseDays; d < s; d++) { const l = by.get(d); if (l && lg(l)) { out.base.n++; if (symOf(l)[ex.out] >= 1) out.base.k++; } }
    out.adherence = out.day ? ach / out.day : 0; out.achieved = ach;
    out.state = 'collecting';
    if (out.base.n < X_GATE.base) out.why.push('Not enough logged days before you started (' + out.base.n + ' of ' + X_GATE.base + ' needed). Log symptoms on more days.');
    if (out.trial.n < X_GATE.trial) out.why.push('Log a few more days during the experiment (' + out.trial.n + ' of ' + X_GATE.trial + ' needed).');
    if (out.day >= 7 && out.adherence < X_GATE.adherence) out.why.push('You did the habit on ' + ach + ' of ' + out.day + ' days, so this is not a fair test yet.');
    if (!out.why.length) {
      const rT = out.trial.k / out.trial.n, rB = out.base.k / out.base.n, p = fisher(out.trial.k, out.trial.n - out.trial.k, out.base.k, out.base.n - out.base.k, 'two');
      out.p = p; out.state = 'result';
      out.verdict = (p <= X_GATE.alpha && Math.abs(rT - rB) >= X_GATE.gap) ? (rT < rB ? 'lower' : 'higher') : 'same';
    }
    return out;
  }

  /* ================= 4 · period table (what she logged for each recent period) ================= */
  function bleedRows(periods, n) {
    return (periods || []).slice(-(n || 6)).map(p => {
      const signs = [];
      if (p.len > 7) signs.push({ k: 'long', l: 'Lasted more than 7 days' });
      if (p.maxPads >= 8) signs.push({ k: 'pads', l: '8 or more pads or tampons in one day' });
      if (p.clots === 2) signs.push({ k: 'clots', l: 'Large clots (over 2.5 cm)' });
      return { s: p.s, e: p.e, len: p.len, peak: p.peak, maxPads: p.maxPads, clots: p.clots, veryHeavy: p.peak === 5, signs };
    });
  }

  /* ================= storage ================= */
  const KINDS = ['phq9', 'gad7'];
  function clean(raw) {
    const o = { exps: [], mind: [] };
    if (!raw || typeof raw !== 'object') return o;
    if (Array.isArray(raw.exps)) {
      for (const e of raw.exps.slice(0, 6)) {
        if (!e || typeof e !== 'object' || !HABITS[e.h] || !validISO(e.st) || ![14, 28, 42].includes(e.n)) continue;
        const out = typeof e.out === 'string' && /^[a-z0-9_]{1,24}$/i.test(e.out) ? e.out : null; if (!out) continue;
        const tg = e.h === 'water' ? Math.max(500, Math.min(6000, Math.round(+e.tg / 250) * 250 || 2000)) : 0;
        const id = typeof e.id === 'string' && /^[a-z0-9]{3,12}$/i.test(e.id) ? e.id : ('x' + dnOf(e.st).toString(36) + o.exps.length);
        if (o.exps.some(x => x.id === id)) continue;
        o.exps.push({ id, h: e.h, tg, out, st: e.st, n: e.n });
      }
    }
    if (Array.isArray(raw.mind)) {
      for (const m of raw.mind.slice(-60)) {
        if (!m || typeof m !== 'object' || !KINDS.includes(m.t) || !validISO(m.d) || !Array.isArray(m.a)) continue;
        const len = m.t === 'phq9' ? 9 : 7;
        if (m.a.length !== len || !m.a.every(v => Number.isInteger(v) && v >= 0 && v <= 3)) continue;
        const e = { t: m.t, d: m.d, a: m.a.slice(), s: m.a.reduce((x, y) => x + y, 0) };
        if (Number.isInteger(m.df) && m.df >= 0 && m.df <= 3) e.df = m.df;
        o.mind.push(e);
      }
    }
    return o;
  }

  return { fisher, cmh, rhythm, links, experiment, bleedRows, zoneMap, clean, HABITS, FACTORS, GATE: { R_GATE, L_GATE, X_GATE } };
})();
