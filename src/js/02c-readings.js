/* =====================================================================
   02c · READINGS ENGINE (pure, no DOM)
   Monitoring plans ("blood pressure and pulse 3 times a day for 6 months"), the day's expected
   times, progress, averages by time of day, line charts as SVG, and calendar alarms.
   Nothing here interprets a reading medically except two things, both from published guidance:
   a reading above the person's own target range is marked, and BP above 180/120 gets a safety note.
   ===================================================================== */
const SLOT_ID = ['morning', 'afternoon', 'evening', 'night'], SLOT_L = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' };
const slotOf = t => { if (!timeOk(t)) return ''; const h = +t.slice(0, 2); return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 16 ? 'afternoon' : h >= 16 && h < 21 ? 'evening' : 'night'; };
const PLAN_LEN = [[3, '3 days'], [7, '1 week'], [14, '2 weeks'], [30, '1 month'], [91, '3 months'], [182, '6 months'], [0, 'No end date']];
const DEF_TIMES = { 1: ['08:00'], 2: ['08:00', '20:00'], 3: ['08:00', '14:00', '20:00'], 4: ['07:00', '12:00', '17:00', '21:00'], 5: ['07:00', '10:00', '13:00', '17:00', '21:00'], 6: ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'] };
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const minOf = t => +t.slice(0, 2) * 60 + +t.slice(3);
const dLab = dn => { const s = isoOf(dn); return +s.slice(8) + ' ' + MON3[+s.slice(5, 7) - 1]; };
const hm12 = t => { const h = +t.slice(0, 2), m = t.slice(3); return (h % 12 || 12) + (m === '00' ? '' : ':' + m) + ' ' + (h < 12 ? 'AM' : 'PM'); };

const Rd = (() => {
  const byT = (a, b) => (a.t || '99:99').localeCompare(b.t || '99:99');
  const summ = xs => xs.length ? { avg: Math.round(sum(xs) / xs.length * 10) / 10, min: Math.min(...xs), max: Math.max(...xs), n: xs.length } : null;
  const running = (pl, T) => !!pl.on && T >= dnOf(pl.start) && (!pl.end || T <= dnOf(pl.end));
  const times = pl => (pl.at.length === pl.per ? pl.at : DEF_TIMES[pl.per] || DEF_TIMES[3]);
  const dayRows = (P, iso, k) => (P.vit || []).filter(v => v.d === iso && v.k === k).sort(byT);
  /* match the day's readings to the plan's expected times: a timed reading takes the nearest free time within 3 hours,
     an untimed one takes the first free time; the rest are "extra" readings */
  function slots(P, pl, iso, nowMin) {
    const S = times(pl).map(t => ({ t, r: null, due: false })), extra = [];
    dayRows(P, iso, pl.k).forEach(r => {
      let best = -1, bd = 1e9;
      if (r.t) S.forEach((s, i) => { if (!s.r) { const d = Math.abs(minOf(s.t) - minOf(r.t)); if (d < bd) { bd = d; best = i; } } }); else best = S.findIndex(s => !s.r);
      if (best >= 0 && (!r.t || bd <= 180)) S[best].r = r; else extra.push(r);
    });
    if (nowMin != null) S.forEach(s => { s.due = !s.r && minOf(s.t) <= nowMin; });
    const nx = nowMin != null ? S.find(s => !s.r && minOf(s.t) > nowMin) : null;
    return { slots: S, extra, done: S.filter(s => s.r).length, total: S.length, next: nx ? nx.t : '' };
  }
  function progress(pl, T) {
    const s = dnOf(pl.start), e = pl.end ? dnOf(pl.end) : null;
    if (T < s) return { state: 'soon', startsIn: s - T };
    if (e != null && T > e) return { state: 'done', total: e - s + 1 };
    const total = e == null ? null : e - s + 1, day = T - s + 1;
    return { state: 'on', day, total, left: total == null ? null : total - day, pct: total ? Math.round(day / total * 100) : null };
  }
  function adherence(P, pl, T) {
    const s = dnOf(pl.start), e = Math.min(T, pl.end ? dnOf(pl.end) : T); let days = 0, full = 0, some = 0, got = 0, exp = 0;
    for (let d = s; d <= e; d++) { const x = slots(P, pl, isoOf(d)); days++; exp += x.total; got += Math.min(x.total, x.done); if (x.done >= x.total) full++; else if (x.done > 0) some++; }
    return { days, full, some, none: Math.max(0, days - full - some), got, exp, pct: exp ? Math.round(got / exp * 100) : 0 };
  }
  const stats = rows => ({ n: rows.length, a: summ(rows.map(r => r.a)), b: summ(rows.filter(r => r.b != null).map(r => r.b)), p: summ(rows.filter(r => r.p != null).map(r => r.p)) });
  function bySlot(rows) {
    const o = {}; SLOT_ID.forEach(s => { const r = rows.filter(x => slotOf(x.t) === s); if (r.length) o[s] = stats(r); });
    const nt = rows.filter(x => !slotOf(x.t)); if (nt.length) o.none = stats(nt); return o;
  }
  const range = (P, k, d0, d1) => (P.vit || []).filter(v => v.k === k && v.d >= d0 && v.d <= d1).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : byT(a, b));
  /* the components of a reading that fall outside the person's own target range for the plan: a (top/main), b (bottom), p (pulse) */
  function outOf(pl, v) {
    const o = []; if (!pl || !pl.t) return o;
    ['a', 'b', 'p'].forEach(c => { const t = pl.t[c], x = v[c]; if (t && x != null && ((t[0] != null && x < t[0]) || (t[1] != null && x > t[1]))) o.push(c); });
    return o;
  }
  /* American Heart Association: readings above 180/120 need a re-check and, with symptoms, emergency help */
  const veryHigh = v => !!v && v.k === 'bp' && (v.a > 180 || v.b > 120);
  /* a plan for the kind (running today first, then any) */
  const planFor = (P, k, T) => { const L = (P.plans || []).filter(p => p.k === k); return L.find(p => running(p, T)) || L[0] || null; };

  /* ---------- line chart (inline SVG, used in the app and in the printable report) ---------- */
  const niceStep = (span, n) => { const raw = Math.max(span, 1e-6) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
  function lineSVG(o) {
    const W = o.w || 340, H = o.h || 190, m = { l: 34, r: 8, t: 10, b: 22 }, ink = o.ink || 'currentColor', halo = o.halo || '#fff';
    const all = o.series.flatMap(s => s.pts); if (!all.length) return '';
    let x0 = o.x0 != null ? o.x0 : Math.min(...all.map(p => p[0])), x1 = o.x1 != null ? o.x1 : Math.max(...all.map(p => p[0])); if (x1 <= x0) x1 = x0 + 1;
    const ys = all.map(p => p[1]).concat((o.lines || []).map(l => l.y)); let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = Math.max(2, (y1 - y0) * .12); y0 -= pad; y1 += pad;
    const st = niceStep(y1 - y0, 5); y0 = Math.floor(y0 / st) * st; y1 = Math.ceil(y1 / st) * st;
    const X = x => m.l + (x - x0) / (x1 - x0) * (W - m.l - m.r), Y = y => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b), f1 = v => Math.round(v * 10) / 10;
    let g = '';
    (o.bands || []).forEach(b => { const a = Y(Math.min(y1, b.hi)), c = Y(Math.max(y0, b.lo)); if (c > a) g += `<rect x="${m.l}" y="${f1(a)}" width="${W - m.l - m.r}" height="${f1(c - a)}" fill="${b.color || '#34d399'}" fill-opacity=".13"/>`; });
    for (let y = y0; y <= y1 + 1e-9; y += st) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${f1(Y(y))}" y2="${f1(Y(y))}" stroke="${ink}" stroke-opacity=".14"/><text x="${m.l - 5}" y="${f1(Y(y)) + 3}" text-anchor="end" font-size="9" fill="${ink}" fill-opacity=".72">${f1(y)}</text>`;
    (o.lines || []).forEach(l => { g += `<line x1="${m.l}" x2="${W - m.r}" y1="${f1(Y(l.y))}" y2="${f1(Y(l.y))}" stroke="${l.color || '#f59e0b'}" stroke-dasharray="4 3" stroke-width="1.3"/><text x="${W - m.r}" y="${f1(Y(l.y)) - 3}" text-anchor="end" font-size="8.5" fill="${l.color || '#f59e0b'}" style="paint-order:stroke;stroke:${halo};stroke-width:3px;stroke-linejoin:round">${esc(l.label || '')}</text>`; });
    for (let i = 0; i <= 4; i++) { const x = x0 + (x1 - x0) * i / 4; g += `<text x="${f1(X(x))}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}" font-size="9" fill="${ink}" fill-opacity=".72">${esc(dLab(Math.round(x)))}</text>`; }
    o.series.forEach(s => {
      const pts = s.pts.slice().sort((a, b) => a[0] - b[0]);
      if (pts.length > 1) g += `<polyline fill="none" stroke="${s.color}" stroke-width="1.6" stroke-linejoin="round" stroke-opacity=".85" points="${pts.map(p => f1(X(p[0])) + ',' + f1(Y(p[1]))).join(' ')}"/>`;
      pts.forEach(p => { g += `<circle cx="${f1(X(p[0]))}" cy="${f1(Y(p[1]))}" r="${pts.length > 80 ? 1.5 : 2.6}" fill="${p[2] ? '#ef4444' : s.color}"/>`; });
    });
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.label || 'Chart')}">${g}</svg>`;
  }
  /* readings → chart series (x = day number + time of day as a fraction) */
  const xOf = v => dnOf(v.d) + (v.t ? minOf(v.t) / 1440 : 0.5);
  /* one point per day (average) for long periods, so a 6-month chart stays readable */
  function perDay(rows) {
    const g = {}, o = []; rows.forEach(v => { (g[v.d] = g[v.d] || []).push(v); });
    Object.keys(g).sort().forEach(d => { const L = g[d], av = c => { const x = L.filter(v => v[c] != null).map(v => v[c]); return x.length ? Math.round(sum(x) / x.length * 10) / 10 : undefined; }; o.push({ d, k: L[0].k, a: av('a'), b: av('b'), p: av('p') }); });
    return o;
  }
  function chartFor(rows, k, pl, opt) {
    if (opt && opt.daily) rows = perDay(rows);
    const flag = v => (pl ? outOf(pl, v) : []);
    const mk = (c, name, color, kk) => ({ name, color, pts: rows.filter(v => v[c] != null).map(v => [xOf(v), v[c], flag(v).includes(c)]) });
    const o = Object.assign({ x0: undefined }, opt || {});
    const lines = (comp, color) => { const t = pl && pl.t && pl.t[comp]; const L = []; if (t) { if (t[1] != null) L.push({ y: t[1], label: 'your limit ' + t[1], color }); if (t[0] != null) L.push({ y: t[0], label: 'your minimum ' + t[0], color }); } return L; };
    if (k === 'bp') return [
      lineSVG(Object.assign({ series: [mk('a', 'Systolic', o.c1 || '#e11d48'), mk('b', 'Diastolic', o.c2 || '#2563eb')], lines: lines('a', '#e11d48').concat(lines('b', '#2563eb')), label: 'Blood pressure in mmHg' }, o)),
      rows.some(v => v.p != null) ? lineSVG(Object.assign({ series: [mk('p', 'Pulse', o.c3 || '#059669')], lines: lines('p', '#059669'), label: 'Pulse in beats per minute' }, o, { h: Math.min(o.h || 150, 150) })) : ''
    ];
    return [lineSVG(Object.assign({ series: [mk('a', 'Value', o.c1 || '#7c3aed')], lines: lines('a', '#f59e0b'), label: 'Readings' }, o))];
  }

  /* ---------- phone-calendar alarms: one repeating daily event per reading time ---------- */
  function icsEvents(pl, T, o) {
    const s = Math.max(dnOf(pl.start), T), e = pl.end ? dnOf(pl.end) : s + 364; if (e < s) return [];
    const days = e - s + 1, k = VITS.find(x => x[0] === pl.k) || ['', 'Reading'], title = (o && o.title) || ('Check ' + k[1].toLowerCase());
    return times(pl).map((t, i) => ({ uid: 'plan-' + pl.id + '-' + i, s, e: s, time: t, rrule: 'FREQ=DAILY;COUNT=' + days, title, desc: 'Take your reading and log it in LuminaCycle Pro.' + (pl.by ? ' Plan from ' + pl.by + '.' : '') }));
  }
  return { running, times, dayRows, slots, progress, adherence, stats, bySlot, range, outOf, veryHigh, planFor, lineSVG, chartFor, perDay, icsEvents, summ };
})();
