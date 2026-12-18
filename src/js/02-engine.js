/* =====================================================================
   02 · ENGINE — period detection, predictions, ovulation, phases,
   hormone curves, symptom patterns, flags, demo data, legacy migration
   ===================================================================== */
const Engine = (() => {
  /* Per-day probability of conception relative to ovulation day (Wilcox et al., NEJM 1995) */
  const WIL = { '-5': .10, '-4': .16, '-3': .14, '-2': .27, '-1': .31, '0': .33 };
  const W = r => WIL[r] || 0;
  const ag = (x, mu, sl, sr) => { const z = (x - mu) / (x < mu ? sl : sr); return Math.exp(-z * z); };
  function fertProb(rel, sd) {
    if (sd < 0.35) return W(rel);
    let s = 0, ws = 0; const K = Math.ceil(2.5 * sd);
    for (let k = -K; k <= K; k++) { const w = Math.exp(-(k * k) / (2 * sd * sd)); s += w * W(rel - k); ws += w; }
    return s / ws;
  }
  const fertLevel = p => p < .02 ? { k: 0, l: 'Very low' } : p < .06 ? { k: 1, l: 'Low' } : p < .12 ? { k: 2, l: 'Medium' } : p < .2 ? { k: 3, l: 'High' } : { k: 4, l: 'Peak' };

  const isLogged = l => !!l && (l.flow > 0 || l.pads > 0 || hasKeys(l.sym) || (l.moods && l.moods.length > 0) || isNum(l.energy) || isNum(l.desire) || isNum(l.sens) ||
    isNum(l.bbt) || !!l.mucus || !!l.lh || !!l.preg || !!l.sex || isNum(l.sleepH) || l.waterMl > 0 || l.exMin > 0 || isNum(l.weight) || hasKeys(l.meds) || !!l.note || hasKeys(l.x) || !!l.drk || !!l.caf || !!l.tbc || !!(l.ev && l.ev.length));
  function buildIndex(days) {
    const a = [];
    for (const k in days) { const d = dnOf(k); if (isFinite(d)) a.push({ d, k, l: days[k] }); }
    a.sort((x, y) => x.d - y.d); return a;
  }

  /* ---- periods: runs of flow days (gap ≤ 1 day tolerated); spotting-only runs are not periods ---- */
  function detectPeriods(ix) {
    const groups = []; let cur = null;
    for (const r of ix) {
      if (!(r.l.flow >= 1)) continue;
      if (cur && r.d - cur.last <= 2) { cur.rows.push(r); cur.last = r.d; } else { cur = { rows: [r], last: r.d }; groups.push(cur); }
    }
    const periods = [], spots = [];
    for (const g of groups) {
      const real = g.rows.filter(r => r.l.flow >= 2);
      if (!real.length) { spots.push({ s: g.rows[0].d, e: g.last, n: g.rows.length }); continue; }
      const s = real[0].d, e = real[real.length - 1].d, ft = real[0].l.ft || '', t0 = ft ? s + hmMin(ft) / 1440 : null;
      let peak = 0, fsum = 0, pads = 0, nPads = 0, clots = 0;
      real.forEach(r => { peak = Math.max(peak, r.l.flow); fsum += r.l.flow; if (r.l.pads > 0) { pads += r.l.pads; nPads++; } clots = Math.max(clots, r.l.clots | 0); });
      periods.push({ s, e, ft, t0, len: e - s + 1, peak, avgFlow: fsum / real.length, pads: nPads ? pads / nPads : 0, maxPads: real.reduce((m, r) => Math.max(m, r.l.pads | 0), 0), clots, rows: real });
    }
    return { periods, spots };
  }

  /* ---- BBT: "three over six" rule with the 0.2 °C check ---- */
  function bbtShift(series) {
    const n = series.length;
    for (let i = 6; i + 2 < n; i++) {
      const prev = series.slice(i - 6, i);
      if (series[i].d - prev[0].d > 12) continue;
      const cover = Math.max(...prev.map(x => x.t));
      const a = series[i], b = series[i + 1], c = series[i + 2];
      if (!(a.t > cover && b.t > cover && c.t > cover)) continue;
      if (c.d - a.d > 4) continue;
      const d4 = series[i + 3];
      if (!(c.t - cover >= 0.2 - 1e-9 || (d4 && d4.t > cover && d4.d - a.d <= 5))) continue;
      const after = series.slice(i, i + 10).filter(x => x.d - a.d <= 12);
      if (after.length >= 5 && after.filter(x => x.t > cover).length / after.length < 0.7) continue;
      return { first: a.d, cover, ov: a.d - 1, rise: mean([a.t, b.t, c.t]) - mean(prev.map(x => x.t)) };
    }
    return null;
  }
  function observeOv(ix, s, to) {
    const bb = [], lh = [], eg = [];
    for (const r of ix) {
      if (r.d < s) continue; if (r.d > to) break;
      const l = r.l, cd = r.d - s + 1;
      if (isNum(l.bbt) && cd >= 3) bb.push({ d: r.d, t: l.bbt });
      if (l.lh === 'pos' && cd >= 6) lh.push(r.d);
      if (l.mucus === 'eggwhite' && cd >= 5) eg.push(r.d);
    }
    const shift = bbtShift(bb);
    let ov = null, src = null;
    if (shift) { ov = shift.ov; src = 'bbt'; }
    else if (lh.length) { ov = lh[0] + 1; src = 'lh'; }
    else if (eg.length) { let last = null; for (const d of eg) { if (last === null || d - last <= 2) last = d; else break; } ov = last; src = 'mucus'; }
    return { ov, src, bbN: bb.length, shift, lh, eg };
  }

  const PMS = ['mood', 'irritable', 'anxious', 'sad', 'bloat', 'breast', 'crave', 'fatigue', 'head', 'skin', 'sleep', 'foggy'];
  const MOODSYM = ['mood', 'irritable', 'anxious', 'sad'];

  function compute(P, today) {
    const ix = buildIndex(P.days || {}).filter(r => r.d <= today);
    const { periods, spots } = detectPeriods(ix);
    const defCycle = clamp(P.cycleLen || 28, 15, 60), defPeriod = clamp(P.periodLen || 5, 1, 14);
    const cycles = periods.map((p, i) => { const n = periods[i + 1]; return { i, s: p.s, p, pLen: p.len, nextS: n ? n.s : null, len: n ? n.s - p.s : null, complete: !!n, ft: p.ft, t0: p.t0, exact: p.t0 != null && n && n.t0 != null ? n.t0 - p.t0 : null }; });

    /* --- lengths & prediction --- */
    const lensAll = cycles.filter(c => c.complete).map(c => c.len);
    const lens = lensAll.filter(l => l >= 15 && l <= 60);
    const recent = lens.slice(-6);
    let predLen, sd;
    if (recent.length) {
      let ws = 0, acc = 0;
      recent.forEach((l, i) => { ws += i + 1; acc += (i + 1) * l; });
      if (recent.length < 3) { ws += 0.6; acc += 0.6 * defCycle; }
      predLen = Math.round(acc / ws); sd = recent.length >= 2 ? sdev(recent) : 2.5;
    } else { predLen = defCycle; sd = 3; }
    const conf = recent.length >= 4 && sd <= 2.2 ? 'high' : recent.length >= 2 && sd <= 4.5 ? 'med' : 'low';
    const lastP = periods[periods.length - 1] || null;
    const ongoingNow = !!lastP && (today - lastP.e) <= 1 && (today - lastP.s + 1) <= 10;
    const perLens = periods.filter(p => !(p === lastP && ongoingNow)).slice(-6).map(p => p.len).filter(l => l >= 1 && l <= 14);
    const avgPeriod = perLens.length
      ? clamp(Math.round((sum(perLens) + (perLens.length < 3 ? 0.5 * defPeriod : 0)) / (perLens.length + (perLens.length < 3 ? 0.5 : 0))), 1, 14)
      : (lastP && ongoingNow ? Math.max(defPeriod, lastP.len) : defPeriod);

    /* --- observed ovulation & personal luteal length --- */
    cycles.forEach(c => {
      const to = Math.min(c.complete ? c.nextS - 1 : today, today);
      const o = observeOv(ix, c.s, to);
      let ov = o.ov, src = o.src;
      if (ov != null) { if (ov - c.s < 5) ov = null; else if (c.complete && c.nextS - ov < 8) ov = null; }
      if (ov == null) src = null;
      c.obs = o; c.ov = ov; c.ovSrc = src; c.lut = ov != null && c.complete ? c.nextS - ov - 1 : null;
    });
    const lutObs = cycles.filter(c => c.lut != null && c.lut >= 8 && c.lut <= 18).map(c => c.lut);
    const lutAuto = lutObs.length >= 2 ? Math.round(median(lutObs.slice(-6))) : null;
    const lut = P.luteal > 0 ? P.luteal : (lutAuto || 14);

    /* --- late / due state --- */
    const lastC = cycles[cycles.length - 1] || null;
    let nextStart = null, late = 0, dueToday = false, stale = false;
    if (lastC) {
      nextStart = lastC.s + predLen;
      if (today > nextStart) { late = today - nextStart; stale = late > 10; } else if (today === nextStart) dueToday = true;
    }

    /* --- cycle blocks (actual + projected) --- */
    const blocks = [];
    cycles.forEach(c => {
      const isLast = !c.complete;
      let len = c.complete ? c.len : predLen;
      if (isLast && late > 0) len = today - c.s + 1;
      const estLen = isLast ? predLen : len;
      const ov = c.ov != null ? c.ov : Math.max(c.s + 5, c.s + estLen - lut - 1);
      const ongoing = isLast && ongoingNow;
      blocks.push({ i: c.i, s: c.s, len, e: c.s + len - 1, pLen: ongoing ? Math.max(c.pLen, avgPeriod) : c.pLen, pReal: c.pLen, ov, ovSrc: c.ov != null ? c.ovSrc : 'est', predicted: false, k: 0, sd: isLast ? sd : 0, complete: c.complete, ft: c.ft, t0: c.t0, exact: c.exact });
    });
    const horizon = today + 150;
    if (lastC && !stale) {
      let s = late > 0 ? today + 1 : nextStart, k = 1;
      while (s <= horizon) {
        blocks.push({ i: cycles.length - 1 + k, s, len: predLen, e: s + predLen - 1, pLen: avgPeriod, pReal: avgPeriod, ov: Math.max(s + 5, s + predLen - lut - 1), ovSrc: 'est', predicted: true, k, sd: clamp(sd * Math.sqrt(1 + 0.6 * (k - 1)), 0.8, 9), complete: false });
        s += predLen; k++;
      }
    }
    function blockFor(d) {
      if (!blocks.length || d < blocks[0].s) return null;
      let lo = 0, hi = blocks.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (blocks[mid].s <= d) lo = mid; else hi = mid - 1; }
      return d <= blocks[lo].e ? blocks[lo] : null;
    }
    const atCache = new Map();
    function at(d) {
      if (atCache.has(d)) return atCache.get(d);
      const b = blockFor(d); let r = null;
      if (b) {
        const cd = d - b.s + 1, dov = d - b.ov, dtp = b.s + b.len - d;
        const inP = cd <= (d < today ? b.pReal : b.pLen);
        let ph;
        if (inP) ph = 'menstrual';
        else if (dov === 0 || dov === 1) ph = 'ovulation';
        else if (dov >= -5 && dov < 0) ph = 'fertile';
        else if (dov < -5) ph = 'follicular';
        else ph = dtp <= 5 ? 'premenstrual' : 'luteal';
        const sdOv = b.ovSrc === 'bbt' ? 0.5 : b.ovSrc === 'lh' ? 0.8 : b.ovSrc === 'mucus' ? 1.3 : clamp(0.8 + b.sd * 0.9, 1.2, 4.5);
        const fert = fertProb(dov, sdOv);
        r = { d, b, cd, dov, dtp, ph, inP, pred: b.predicted || (inP && cd > b.pReal), fert, fl: fertLevel(fert) };
      }
      atCache.set(d, r); return r;
    }
    const zoneOf = a => a.inP ? ['M', a.cd] : a.dtp <= 7 ? ['P', a.dtp] : (a.dov >= -6 && a.dov <= 3) ? ['O', a.dov] : a.dov < -6 ? ['F', a.cd] : ['L', a.dov];

    /* --- personal profile used to shape the curves --- */
    const recentP = periods.slice(-3);
    const painN = recentP.length ? mean(recentP.map(p => Math.max(0, ...p.rows.map(r => (r.l.sym && r.l.sym.cramps) || 0)))) / 3 : 0.15;
    const flowN = recentP.length ? clamp(mean(recentP.map(p => (p.avgFlow + (p.pads || 3) / 3) / 7.5)), 0.15, 1) : 0.45;
    const pmsScores = [];
    cycles.filter(c => c.complete).slice(-4).forEach(c => {
      const mx = {}; let seen = 0;
      for (const r of ix) {
        if (r.d < c.nextS - 7) continue; if (r.d >= c.nextS) break;
        if (isLogged(r.l)) seen++;
        if (r.l.sym) PMS.forEach(k => { if (r.l.sym[k]) mx[k] = Math.max(mx[k] || 0, r.l.sym[k]); });
      }
      if (seen >= 2) pmsScores.push(clamp(sum(Object.values(mx)) / (3 * PMS.length * 0.35), 0, 1));
    });
    const burden = pmsScores.length ? mean(pmsScores) : 0.3;
    const pers = { desire: {}, energy: {}, sens: {} };
    ix.forEach(r => {
      const a = at(r.d); if (!a || a.pred) return;
      const z = zoneOf(a), key = z[0] + z[1];
      ['desire', 'energy', 'sens'].forEach(m => { if (isNum(r.l[m])) { const e = pers[m][key] || (pers[m][key] = { s: 0, n: 0 }); e.s += r.l[m]; e.n++; } });
    });
    function blend(metric, val, a) {
      const z = zoneOf(a); let s = 0, n = 0;
      for (let o = -1; o <= 1; o++) { const e = pers[metric][z[0] + (z[1] + o)]; if (e) { s += e.s; n += e.n; } }
      if (n < 2) return { v: val, n };
      const w = 0.7 * n / (n + 4); return { v: val * (1 - w) + (s / n) * w, n };
    }
    const curveCache = new Map();
    function curves(d) {
      if (curveCache.has(d)) return curveCache.get(d);
      const a = at(d); if (!a) { curveCache.set(d, null); return null; }
      const { b, cd, dov, dtp, inP } = a, ovCD = b.ov - b.s + 1;
      const estrogen = clamp(20 + 80 * ag(dov, -1.2, 4.6, 1.4) + 50 * ag(dov, 6.5, 4.2, 3.8) - (inP ? 4 : 0), 8, 100);
      const u = dov > 0 ? dov / Math.max(8, b.len - ovCD) : 0;
      const progesterone = dov <= 0 || u > 1 ? 6 : 6 + 94 * Math.pow(Math.sin(Math.PI * u), 1.2);
      const lh = 8 + 92 * ag(dov, -1.0, 0.7, 0.9);
      const fade = 1 - (cd - 1) / (b.pLen + 2) * 0.6;
      const d0 = 24 + 70 * ag(dov, -0.6, 3.2, 2.6) + 9 * ag(dtp, 2, 2.2, 2.2) - (inP ? (9 * painN + 6 * flowN) * (cd <= 2 ? 1 : 0.5) : 0);
      const e0 = 63 + 30 * ag(dov, -0.5, 6.5, 4.5) - (inP ? (10 + 20 * painN + 12 * flowN) * fade : 0) - (dtp <= 4 && !inP ? (6 + 18 * burden) * (1 - (dtp - 1) / 5) : 0);
      const s0 = 20 + 50 * (0.4 + 0.8 * burden) * Math.pow(clamp((7 - dtp) / 6, 0, 1), 1.2) + (cd <= 2 ? 14 * burden : 0) + (inP ? 4 : 0);
      const bd = blend('desire', d0, a), be = blend('energy', e0, a), bs = blend('sens', s0, a);
      const nEff = Math.max(bd.n, be.n, bs.n);
      const margin = Math.round(clamp(4 + (b.predicted ? 2 * Math.min(b.sd, 5) + 1.2 * b.k : (b.complete ? 0 : 1.5)) - Math.min(3, nEff / 4), 3, 22));
      const r = {
        estrogen: Math.round(estrogen), progesterone: Math.round(clamp(progesterone, 5, 100)), lh: Math.round(clamp(lh, 5, 100)),
        desire: Math.round(clamp(bd.v, 8, 100)), energy: Math.round(clamp(be.v, 10, 100)), sens: Math.round(clamp(bs.v, 8, 100)), margin, nEff
      };
      curveCache.set(d, r); return r;
    }
    const logOf = d => P.days[isoOf(d)] || null;

    /* --- pattern engine --- */
    let _pidx = null;
    function patternIndex() {
      if (_pidx) return _pidx;
      const map = {};
      ix.forEach(r => {
        if (!isLogged(r.l)) return;
        const a = at(r.d); if (!a || a.pred) return;
        const z = zoneOf(a), key = z[0] + z[1];
        const m = map[key] || (map[key] = {});
        const slot = m[a.b.i] || (m[a.b.i] = { sym: {}, moods: {} });
        if (r.l.sym) for (const k in r.l.sym) slot.sym[k] = Math.max(slot.sym[k] || 0, r.l.sym[k]);
        if (r.l.moods) r.l.moods.forEach(x => { slot.moods[x] = 1; });
      });
      return (_pidx = map);
    }
    function forecast(d) {
      const a = at(d); if (!a) return null;
      const z = zoneOf(a), idx = patternIndex(), merged = {};
      for (let k = -1; k <= 1; k++) {
        const slots = idx[z[0] + (z[1] + k)]; if (!slots) continue;
        for (const ci in slots) {
          if (+ci >= a.b.i) continue;
          const m = merged[ci] || (merged[ci] = { sym: {}, moods: {} }), s = slots[ci];
          for (const id in s.sym) m.sym[id] = Math.max(m.sym[id] || 0, s.sym[id]);
          for (const id in s.moods) m.moods[id] = 1;
        }
      }
      const cs = Object.keys(merged), n = cs.length, sc = {}, mc = {};
      cs.forEach(ci => { for (const id in merged[ci].sym) { const e = sc[id] || (sc[id] = { n: 0, sev: 0 }); e.n++; e.sev += merged[ci].sym[id]; } for (const id in merged[ci].moods) mc[id] = (mc[id] || 0) + 1; });
      const syms = Object.keys(sc).map(id => ({ id, p: sc[id].n / n, sev: sc[id].sev / sc[id].n, n: sc[id].n })).filter(x => x.p >= 0.5).sort((x, y) => y.p - x.p || y.sev - x.sev);
      const moods = Object.keys(mc).map(id => ({ id, p: mc[id] / n, n: mc[id] })).filter(x => x.p >= 0.5).sort((x, y) => y.p - x.p);
      return { n, syms, moods, a };
    }
    function phaseFreq() {
      const tot = {}, cnt = {}, mcnt = {};
      ix.forEach(r => {
        if (!isLogged(r.l)) return;
        const a = at(r.d); if (!a || a.pred) return;
        tot[a.ph] = (tot[a.ph] || 0) + 1;
        if (r.l.sym) for (const k in r.l.sym) { (cnt[k] || (cnt[k] = {}))[a.ph] = (cnt[k][a.ph] || 0) + 1; }
        if (r.l.moods) r.l.moods.forEach(m => { (mcnt[m] || (mcnt[m] = {}))[a.ph] = (mcnt[m][a.ph] || 0) + 1; });
      });
      return { tot, cnt, mcnt };
    }
    function metricByPhase(m) {
      const acc = {};
      ix.forEach(r => { const v = r.l[m]; if (!isNum(v)) return; const a = at(r.d); if (!a || a.pred) return; (acc[a.ph] || (acc[a.ph] = [])).push(v); });
      const out = {}; for (const k in acc) out[k] = { v: mean(acc[k]), n: acc[k].length }; return out;
    }

    /* --- statistics --- */
    const lastSix = lens.slice(-6);
    const rangeSix = lastSix.length ? Math.max(...lastSix) - Math.min(...lastSix) : 0;
    const sdSix = lastSix.length > 1 ? sdev(lastSix) : null;
    const regularity = lastSix.length >= 3 ? clamp(Math.round(100 - sdSix * 11), 0, 100) : null;
    const regLabel = regularity == null ? 'Learning' : sdSix <= 1.5 ? 'Very regular' : sdSix <= 3 ? 'Regular' : sdSix <= 5 ? 'Somewhat variable' : 'Irregular';
    const loggedSet = new Set(ix.filter(r => isLogged(r.l)).map(r => r.d));
    let streak = 0; { let d = loggedSet.has(today) ? today : today - 1; while (loggedSet.has(d)) { streak++; d--; } }
    let bestStreak = 0, run = 0, prev = null;
    [...loggedSet].sort((a, b) => a - b).forEach(d => { run = prev !== null && d - prev === 1 ? run + 1 : 1; bestStreak = Math.max(bestStreak, run); prev = d; });
    const first = ix.length ? ix[0].d : null;
    const span = first != null ? Math.max(1, today - first + 1) : 0;
    /* exact lengths (days, with hours) where both period starts have a time; start-time habit */
    const timed = cycles.filter(c => c.complete && c.exact != null && c.len >= 15 && c.len <= 60), lensX = timed.map(c => c.exact);
    const startMins = periods.filter(p => p.ft).map(p => hmMin(p.ft)), onsetMin = startMins.length >= 3 ? circMedian(startMins) : null;
    const onsetShare = onsetMin == null ? null : startMins.filter(m => circDist(m, onsetMin) <= 180).length / startMins.length;
    const stats = {
      exactN: lensX.length, avgExact: lensX.length ? mean(lensX) : null, lastExact: lensX.length ? lensX[lensX.length - 1] : null, onsetMin, onsetN: startMins.length, onsetShare,
      nPeriods: periods.length, nCycles: lens.length, lens, lensAll, avg: lens.length ? mean(lens) : null, med: lens.length ? median(lens) : null,
      sd: lens.length > 1 ? sdev(lens) : null, min: lens.length ? Math.min(...lens) : null, max: lens.length ? Math.max(...lens) : null,
      last: lens.length ? lens[lens.length - 1] : null, avgPeriod, sdSix, rangeSix, regularity, regLabel, streak, bestStreak,
      loggedDays: loggedSet.size, logRate30: Math.round(100 * [...loggedSet].filter(d => d > today - 30).length / 30), span,
      trend: lens.length >= 4 ? mean(lens.slice(-3)) - mean(lens.slice(-6, -3).length ? lens.slice(-6, -3) : lens.slice(0, -3)) : null,
      painN, flowN, burden, lut, lutAuto, lutN: lutObs.length
    };
    function backtest() {
      const errs = [];
      for (let i = 3; i < lens.length; i++) {
        const prevL = lens.slice(Math.max(0, i - 6), i); let ws = 0, acc = 0;
        prevL.forEach((l, j) => { ws += j + 1; acc += (j + 1) * l; });
        errs.push(Math.abs(Math.round(acc / ws) - lens[i]));
      }
      return errs.length ? { n: errs.length, mae: mean(errs), w1: errs.filter(e => e <= 1).length / errs.length, w2: errs.filter(e => e <= 2).length / errs.length } : null;
    }

    /* --- prediction summary for the UI --- */
    const nextBlock = blocks.find(b => b.predicted && b.s >= today) || null;
    const ovBlock = blocks.find(b => b.ov + 1 >= today) || null;
    const curBlock = blockFor(today);
    const pred = {
      len: predLen, sd, conf, margin: clamp(Math.round(sd * 1.2), 1, 7), nextStart: nextBlock ? nextBlock.s : null, expected: nextStart, late, dueToday, stale,
      avgPeriod, lut, daysToPeriod: nextBlock ? nextBlock.s - today : null,
      ov: ovBlock ? ovBlock.ov : null, ovSrc: ovBlock ? ovBlock.ovSrc : null, ovBlock,
      fertile: ovBlock ? { s: ovBlock.ov - 5, e: ovBlock.ov + 1 } : null,
      curBlock, ovCur: curBlock ? curBlock.ov : null, ovCurSrc: curBlock ? curBlock.ovSrc : null
    };

    /* --- health flags (gentle, non-diagnostic) --- */
    function flags() {
      const F = [];
      const add = (id, lv, t, x) => F.push({ id, lv, t, x });
      if (lastSix.length >= 2) {
        const avg = mean(lastSix);
        if (avg < 21) add('short', 'note', 'Cycles shorter than 21 days', `Your recent cycles average ${avg.toFixed(0)} days. Cycles under 21 days are worth mentioning to a clinician, especially if this is new for you.`);
        if (avg > 35) add('long', 'note', 'Cycles longer than 35 days', `Your recent cycles average ${avg.toFixed(0)} days. Longer cycles are common with stress, PCOS or thyroid changes — a clinician can help find the cause.`);
        if (lastSix.length >= 3 && rangeSix >= 9) add('var', 'note', 'Cycle length varies a lot', `Your last ${lastSix.length} cycles ranged from ${Math.min(...lastSix)} to ${Math.max(...lastSix)} days. Changes of more than about a week from month to month are worth discussing.`);
      }
      if (late >= 7) add('late', 'note', `Period is ${late} days late`, 'Stress, travel, illness, hormonal conditions or pregnancy can all delay a period. If pregnancy is possible, consider a test; if this keeps happening, talk to a clinician.');
      if (lastC && today - lastC.s >= 90) add('amen', 'care', 'No period for 90 days or more', 'Three months without a period (when not pregnant or breastfeeding) is worth a check-up.');
      const longP = periods.slice(-3).filter(p => p.len > 7);
      if (longP.length) add('longp', 'care', 'Bleeding longer than 7 days', 'A period lasting more than 7 days is worth mentioning to a clinician.');
      const heavy = periods.slice(-3).filter(p => p.clots === 2 || p.peak === 5 || p.maxPads >= 8);
      if (heavy.length) add('heavy', 'care', 'Signs of heavy bleeding', 'You logged very heavy flow, frequent clots or many pads in a day. If you soak through a pad or tampon every hour or two, pass clots larger than a quarter, or feel dizzy or breathless, contact a clinician.');
      const pain = periods.slice(-3).filter(p => Math.max(0, ...p.rows.map(r => (r.l.sym && r.l.sym.cramps) || 0)) >= 3);
      if (pain.length >= 2) add('pain', 'care', 'Severe period pain repeating', 'Severe cramps in several recent periods are common but should not be dismissed — conditions such as endometriosis or fibroids are treatable.');
      const recentSpots = spots.filter(s => s.s > today - 100);
      if (recentSpots.length >= 2) add('spot', 'note', 'Bleeding between periods', 'You logged spotting between periods more than once. It often has simple causes, but mention it to a clinician if it continues.');
      // PMDD-style cluster
      const cyc3 = cycles.filter(c => c.complete).slice(-3);
      if (cyc3.length === 3) {
        let hits = 0;
        cyc3.forEach(c => {
          let late = 0, early = 0;
          for (const r of ix) { if (r.d < c.s) continue; if (r.d >= c.nextS) break; const sy = r.l.sym; if (!sy) continue; const v = Math.max(0, ...MOODSYM.map(k => sy[k] || 0)); const dtp = c.nextS - r.d; if (dtp <= 7) late = Math.max(late, v); else if (dtp > 12 && r.d - c.s > c.pLen) early = Math.max(early, v); }
          if (late >= 2 && early <= 1) hits++;
        });
        if (hits === 3) add('pmdd', 'note', 'Strong mood symptoms before your period', 'Moderate-to-severe mood symptoms in the week before your period, three cycles running, may be PMS or PMDD. Both are treatable — consider talking with a clinician if it affects daily life.');
      }
      // anovulatory hint from BBT
      const done = cycles.filter(c => c.complete).slice(-3);
      const anov = done.filter(c => c.obs.bbN >= 14 && !c.obs.shift && c.obs.lh.length === 0);
      if (anov.length) add('anov', 'info', 'No temperature shift detected', `In ${plural(anov.length, 'recent cycle')} with plenty of BBT readings no clear post-ovulation rise was found. This can happen occasionally (illness, poor sleep, inconsistent timing); if it repeats, discuss it with a clinician.`);
      const shortLut = cycles.filter(c => c.lut != null && c.lut < 10).slice(-3);
      if (shortLut.length >= 2) add('lut', 'info', 'Short luteal phase pattern', 'Your observed post-ovulation phase was under 10 days in more than one cycle. If you are trying to conceive, this is worth discussing.');
      const preg = ix.filter(r => r.l.preg === 'pos' && today - r.d <= 21).pop();
      if (preg) add('preg', 'info', 'Positive pregnancy test logged', 'Congratulations if this is welcome news! Please confirm with a healthcare provider and ask about prenatal care. Cycle predictions are paused until you log a period.');
      return F;
    }

    /* cycle day for "now": counted in 24-hour steps from the logged start time when there is one (min = minutes since midnight today) */
    function cdAt(d, min) {
      const a = at(d); if (!a) return null;
      if (min == null || a.b.predicted || a.b.t0 == null) return a.cd;
      return Math.max(1, Math.floor(d + min / 1440 - a.b.t0) + 1);
    }
    return {
      today, ix, periods, spots, cycles, blocks, stats, pred, empty: !cycles.length, lut,
      at, cdAt, curves, logOf, forecast, phaseFreq, metricByPhase, flags, backtest, blockFor, zoneOf, isLogged,
      loggedSet, pregnant: ix.some(r => r.l.preg === 'pos' && today - r.d <= 21 && (!lastC || r.d >= lastC.s))
    };
  }

  /* ---- deterministic demo data ---- */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function makeDemo(today) {
    const R = rng(7081), gauss = () => (R() + R() + R() - 1.5) * 1.15;
    const meds = [{ id: 'm_vitd', name: 'Vitamin D3', kind: 'supp', dose: '1000 IU', time: '08:00', active: true }, { id: 'm_iron', name: 'Iron', kind: 'supp', dose: '27 mg', time: '09:00', active: true }];
    const starts = [today - 16];
    for (let i = 0; i < 8; i++) { let L = Math.round(28 + gauss() * 1.6); if (i === 3) L = 32; if (i === 5) L = 26; starts.unshift(starts[0] - clamp(L, 24, 33)); }
    const days = {};
    const pick = (arr, n) => { const a = [...arr], o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(R() * a.length), 1)[0]); return o; };
    for (let j = 0; j < starts.length; j++) {
      const s = starts[j], complete = j < starts.length - 1, len = complete ? starts[j + 1] - s : 28, lastDay = complete ? starts[j + 1] - 1 : today;
      const pLen = 4 + Math.floor(R() * 3), ov = s + len - 15 + Math.round(gauss() * 0.8), lhPos = R() < 0.8;
      const FL = [3, R() < .5 ? 4 : 3, 3, 2, 2, 2], PD = [3, 4, 4, 3, 2, 2];
      for (let d = s - 1; d <= lastDay; d++) {
        const cd = d - s + 1, dov = d - ov, dtp = s + len - d, inP = cd >= 1 && cd <= pLen, o = {};
        if (cd === 0) { if (j > 0 && R() < 0.35) days[isoOf(d)] = Object.assign(days[isoOf(d)] || {}, { flow: 1 }); continue; }
        if (!inP && R() > 0.86) continue;
        const sym = {}, add = (id, p, lo, hi) => { if (R() < p) sym[id] = lo + Math.floor(R() * (hi - lo + 1)); };
        if (inP) { o.flow = FL[cd - 1]; o.pads = PD[cd - 1]; if (cd === 2 && R() < 0.4) o.clots = 1; if (cd <= 2) add('cramps', .8, 1, 2); else if (cd === 3) add('cramps', .35, 1, 1); add('fatigue', cd <= 2 ? .5 : .2, 1, 2); add('back', cd <= 2 ? .35 : .08, 1, 2); add('head', .1, 1, 2); }
        if (!inP && dtp <= 8) { add('breast', dtp <= 5 ? .55 : .3, 1, 2); add('bloat', dtp <= 4 ? .6 : .25, 1, 2); add('crave', dtp <= 5 ? .6 : .2, 1, 3); add('mood', dtp <= 4 ? .4 : .08, 1, 1); add('irritable', dtp <= 3 ? .35 : .06, 1, 1); add('skin', .3, 1, 2); add('sleep', dtp <= 3 ? .3 : .06, 1, 2); add('fatigue', dtp <= 3 ? .35 : .08, 1, 2); add('head', dtp <= 2 ? .3 : .06, 1, 2); }
        if (dov === 0) add('pelvic', .5, 1, 2);
        if (dov >= -2 && dov <= 1) add('oily', .3, 1, 1);
        if (hasKeys(sym)) o.sym = sym;
        const pool = inP ? ['tired', 'cozy', 'sensitive', 'calm'] : dtp <= 5 ? ['sensitive', 'tired', 'stressed', 'cozy'] : (dov >= -3 && dov <= 1) ? ['confident', 'loving', 'passionate', 'happy', 'playful'] : dov < -3 ? ['happy', 'energetic', 'motivated', 'focused'] : ['calm', 'cozy', 'focused', 'loving'];
        if (R() < 0.8) o.moods = pick(pool, 1 + Math.floor(R() * 2));
        if (R() < 0.7) {
          o.energy = Math.round(clamp(63 + 30 * ag(dov, -.5, 6.5, 4.5) - (inP ? 28 * (1 - (cd - 1) / 8) : 0) - (dtp <= 4 && !inP ? 16 * (1 - (dtp - 1) / 5) : 0) + gauss() * 7, 8, 100));
          o.desire = Math.round(clamp(24 + 70 * ag(dov, -.6, 3.2, 2.6) + 9 * ag(dtp, 2, 2.2, 2.2) - (inP ? 12 : 0) + gauss() * 8, 8, 100));
          o.sens = Math.round(clamp(20 + 50 * Math.pow(clamp((7 - dtp) / 6, 0, 1), 1.2) + gauss() * 7, 8, 100));
        }
        if (R() < 0.85) { const base = dov <= 0 ? 36.28 : 36.66; o.bbt = Math.round((base + (dov === 0 ? -0.08 : 0) + gauss() * 0.07 + (inP && cd === 1 ? 0.05 : 0)) * 100) / 100; }
        if (dov >= -4 && dov <= 0 && R() < 0.8) o.lh = (dov === -1 && lhPos) || (dov === 0 && lhPos && R() < .3) ? 'pos' : 'neg';
        if (!inP) o.mucus = dov < -7 ? (R() < .5 ? 'dry' : 'sticky') : dov < -5 ? 'sticky' : dov < -3 ? 'creamy' : dov < -1 ? 'watery' : dov <= 0 ? 'eggwhite' : dov < 3 ? 'sticky' : 'dry';
        if (R() < 0.12) o.sex = R() < 0.25 ? 'unprotected' : 'protected';
        const m = {}; if (R() < 0.88) m.m_vitd = true; if (inP && R() < 0.9) m.m_iron = true; if (hasKeys(m)) o.meds = m;
        o.waterMl = (4 + Math.floor(R() * 6)) * 250; o.sleepH = Math.round((6.2 + R() * 2.2 - (dtp <= 3 ? 0.5 : 0)) * 2) / 2; o.sleepQ = clamp(Math.round(3.6 + gauss() - (dtp <= 3 ? 0.8 : 0)), 1, 5);
        if (R() < 0.35) { o.exType = ['walk', 'yoga', 'gym', 'run', 'dance'][Math.floor(R() * 5)]; o.exMin = 20 + 10 * Math.floor(R() * 5); }
        if (R() < 0.1) o.note = ['Felt really productive today.', 'Long day, early night.', 'Treated myself to chocolate.', 'Great workout!'][Math.floor(R() * 4)];
        o.ts = Date.now();
        days[isoOf(d)] = Object.assign(days[isoOf(d)] || {}, o);
      }
    }
    return { days, meds, track: Object.assign(trackFor('conceive'), { weight: false }), cycleLen: 28, periodLen: 5 };
  }

  /* ---- migrate data from the original draft app (schema v2) ---- */
  function fromLegacy(old) {
    const map = { pain: 'cramps', fatigue: 'fatigue', mood: 'mood', bloat: 'bloat', head: 'head', back: 'back', breast: 'breast', crave: 'crave', sleep: 'sleep', skin: 'skin' };
    const tagMap = { 'Upbeat & Confident': ['happy', 'confident'], 'Calm & Affectionate': ['calm', 'loving'], 'High Desire / Passionate': ['passionate', 'loving'], 'Cozy & Low-Key': ['cozy', 'calm'], 'Emotionally Sensitive': ['sensitive'], 'Tired / Low Battery': ['tired'] };
    const days = {};
    (old.cycles || []).forEach(c => {
      if (!validISO(c.start)) return;
      const s = dnOf(c.start), e = validISO(c.end) && dnOf(c.end) >= s ? Math.min(dnOf(c.end), s + 13) : s;
      const sym = {}; for (const k in map) { const v = Number(c[k]); if (v >= 1) sym[map[k]] = clamp(Math.round(v), 1, 3); }
      for (let d = s; d <= e; d++) {
        const o = { flow: clamp(Math.round(Number(c.flowLevel) || 2), 2, 5), pads: clamp(Math.round(Number(c.padsPerDay) || 0), 0, 40), ts: Date.now() };
        if (Number(c.clots) > 0) o.clots = clamp(Math.round(Number(c.clots)), 1, 2);
        if (hasKeys(sym)) o.sym = Object.assign({}, sym);
        if (d === s && c.notes) o.note = cleanStr(c.notes, 500);
        days[isoOf(d)] = o;
      }
    });
    (old.checkins || []).forEach(ch => {
      if (!validISO(ch.date)) return;
      const o = days[ch.date] || {};
      ['arousal:desire', 'energy:energy', 'sensitivity:sens'].forEach(p => { const [a, b] = p.split(':'); const v = num(ch[a], 0, 100, 0); if (v !== undefined) o[b] = v; });
      if (tagMap[ch.moodTag]) o.moods = tagMap[ch.moodTag];
      o.ts = Date.now(); days[ch.date] = o;
    });
    return { days };
  }

  return { compute, makeDemo, fromLegacy, detectPeriods, buildIndex, bbtShift, fertProb, fertLevel, isLogged, rng, ag };
})();
