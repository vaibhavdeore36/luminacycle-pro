/* =====================================================================
   12 · CALENDAR — month view and zoomable timeline (canvas)
   ===================================================================== */
/* one-letter weekday names (Sunday = 0) in the language of the screen; English gives S M T W T F S */
const WDN = (() => { let key = null, list = null; return i => { const L = I18N.loc() || ''; if (key !== L || !list) { key = L; list = ['S', 'M', 'T', 'W', 'T', 'F', 'S']; try { const f = new Intl.DateTimeFormat(L || undefined, { weekday: 'narrow', timeZone: 'UTC' }); list = [0, 1, 2, 3, 4, 5, 6].map(d => f.format(new Date(Date.UTC(2023, 0, 1 + d)))); } catch (e) { /* keep English */ } } return list[i]; }; })();
Views.calendar = function () {
  const P = Store.active(), M = Store.model(), T = Store.today();
  if (UI.calM == null) UI.calM = monthStart(T);
  if (UI.sel == null) UI.sel = T;
  const seg = `<div class="seg">${[['month', 'Month', 'calendar'], ['timeline', 'Timeline', 'pulse']].map(o => `<button class="${UI.cal === o[0] ? 'on' : ''}" data-a="calMode" data-v="${o[0]}">${ic(o[2], 16)} ${o[1]}</button>`).join('')}</div>`;
  return seg + (UI.cal === 'timeline' ? timelineHTML(M, T, P) : monthHTML(M, T, P));
};
A.calMode = el => { UI.cal = el.dataset.v; render(); };
A.calNav = el => { UI.calM = addMonths(UI.calM, +el.dataset.d); buzz(5); render(); };
A.calToday = () => { UI.calM = monthStart(Store.today()); UI.sel = Store.today(); render(); };
A.calSel = el => { UI.sel = +el.dataset.d; buzz(4); render(); };

function monthHTML(M, T, P) {
  const ms = UI.calM, n = daysInMonth(ms), ws = Store.settings.weekStart, off = (wdOf(ms) - ws + 7) % 7, cells = [];
  for (let i = 0; i < off; i++) cells.push('<div class="cell blank"></div>');
  for (let i = 0; i < n; i++) {
    const d = ms + i, a = M.at(d), log = P.days[isoOf(d)], cls = ['cell'];
    let st = '', mark = '';
    if (a) {
      cls.push('ph'); if (a.inP) cls.push('per'); st = `--c:${PHASES[a.ph].c}`;
      if (a.pred) cls.push('pred');
      if (a.dov === 0 && a.b) mark = '<i class="ovm">✦</i>';
    }
    if (d === T) cls.push('today'); if (d === UI.sel) cls.push('sel'); if (d > T) cls.push('fut');
    const dots = log ? [log.sym ? 's' : '', log.moods ? 'm' : '', log.note ? 'n' : '', log.sex ? 'x' : '', log.bbt != null || log.lh || log.mucus ? 'b' : ''].filter(Boolean).slice(0, 4).map(k => `<i class="dt dt-${k}"></i>`).join('') : '';
    cells.push(`<button class="${cls.join(' ')}" style="${st}" data-a="calSel" data-d="${d}" aria-label="${esc(fFull(d))}${a ? ', ' + PHASES[a.ph].n : ''}${log ? ', has entries' : ''}"><span class="dn">${i + 1}</span>${mark}<span class="dts">${dots}</span></button>`);
  }
  const wd = [...Array(7)].map((_, i) => `<span>${WDN((ws + i) % 7)}</span>`).join('');
  const selD = UI.sel, sa = M.at(selD), slog = P.days[isoOf(selD)];
  let sel = `<section class="card pad"><div class="row sp"><div><b>${esc(fFull(selD))}</b><div class="tiny muted">${rel(selD, T)}${sa ? ' · cycle day ' + sa.cd + (sa.pred ? ' (projected)' : '') : ''}</div></div>${sa ? `<span class="phase-pill" style="--hc:${PHASES[sa.ph].c}">${PHASES[sa.ph].e} ${PHASES[sa.ph].n}</span>` : ''}</div>`;
  if (sa) sel += `<div class="row wrap gap6 mt12"><span class="tag grey">Fertility: ${sa.fl.l}</span>${sa.dov === 0 ? '<span class="tag ok">Ovulation est.</span>' : ''}${sa.b && sa.b.s === selD ? `<span class="tag bad">Cycle starts</span>` : ''}</div>`;
  if (slog) {
    const bits = [];
    if (slog.flow) bits.push(`🩸 ${FLOW[slog.flow]}`); if (slog.sym) bits.push(Object.keys(slog.sym).slice(0, 4).map(k => symInfo(k, P).e).join('') + ' ' + plural(Object.keys(slog.sym).length, 'symptom'));
    if (slog.moods) bits.push(slog.moods.slice(0, 4).map(m => MOOD[m].e).join(''));
    if (slog.bbt != null) bits.push(`🌡️ ${tempOut(slog.bbt).toFixed(2)}${tempU()}`); if (slog.lh) bits.push('🧪 LH ' + (slog.lh === 'pos' ? 'positive' : 'negative')); if (slog.mucus) bits.push('💧 ' + MUCUS.find(m => m.id === slog.mucus).l);
    if (slog.sex) bits.push('💞'); if (slog.note) bits.push('📝 ' + esc(slog.note.slice(0, 60)) + (slog.note.length > 60 ? '…' : ''));
    sel += `<div class="chips mt12">${bits.map(b => `<span class="chip ro">${b}</span>`).join('')}</div>`;
  } else if (selD <= T) sel += `<p class="muted sm mt12">Nothing logged for this day.</p>`;
  sel += `<div class="btns mt12"><button class="btn primary" data-a="openDay" data-iso="${isoOf(selD)}">${selD > T ? 'See forecast' : slog ? 'Edit log' : 'Log this day'}</button>${selD <= T ? `<button class="btn" data-a="rangeFrom" data-iso="${isoOf(selD)}">${ic('drop', 16)} Period from here</button>` : ''}</div></section>`;
  return `<section class="card pad"><div class="row sp cal-h"><button class="icon-btn" data-a="calNav" data-d="-1" aria-label="Previous month">${ic('chevL', 22)}</button><button class="cal-t" data-a="calToday" aria-label="Jump to today"><b>${esc(fMonth(ms))}</b></button><button class="icon-btn" data-a="calNav" data-d="1" aria-label="Next month">${ic('chevR', 22)}</button></div>
    <div class="cal-w">${wd}</div><div class="cal-g" id="calg">${cells.join('')}</div>
    <div class="cal-leg"><span><i class="lg per"></i>Period</span><span><i class="lg fer"></i>Fertile</span><span><i class="lg ovu"></i>Ovulation</span><span><i class="lg prd"></i>Predicted</span></div></section>${sel}
    <button class="btn block" data-a="openRange">${ic('plus', 18)} Add a period (date range)</button>`;
}
A.rangeFrom = el => openRange(el.dataset.iso, isoOf(Math.min(Store.today(), dnOf(el.dataset.iso) + Math.max(0, Store.active().periodLen - 1))));
/* swipe between months */
(() => { let x0 = 0, y0 = 0, on = false;
  document.addEventListener('touchstart', e => { const g = e.target.closest && e.target.closest('#calg'); on = !!g; if (g) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
  document.addEventListener('touchend', e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dy) < 45) A.calNav({ dataset: { d: dx < 0 ? 1 : -1 } }); }, { passive: true });
})();

/* ---------------------------- timeline ---------------------------- */
const TLC = [['energy', 'Energy', '#34d399'], ['desire', 'Desire', '#f472b6'], ['sens', 'Sensitivity', '#fbbf24'], ['estrogen', 'Estrogen', '#60a5fa'], ['progesterone', 'Progesterone', '#a78bfa'], ['lh', 'LH surge', '#2dd4bf']];
const TL = { d0: 0, d1: 0, W: 0, H: 292, G: 34, sel: null };
function timelineHTML(M, T, P) {
  if (M.empty) return `<section class="card">${emptyState('🌊', 'Your timeline starts with a period', 'Add your last period and this view will show your estimated hormone-linked energy, desire and sensitivity curves, your fertile window and your phases — past and future.', `<button class="btn primary" data-a="openRange">${ic('plus', 18)} Add a period</button>`)}</section>`;
  UI.post.push(initTimeline);
  const on = UI.tl.curves;
  return `<section class="card tl-card"><div class="row sp tl-top"><div><b>Timeline</b><div class="tiny muted">Swipe sideways · tap a day for details</div></div><div class="row gap6"><button class="icon-btn" data-a="tlZoom" data-d="-1" aria-label="Zoom out">${ic('minus', 18)}</button><button class="icon-btn" data-a="tlZoom" data-d="1" aria-label="Zoom in">${ic('plus', 18)}</button><button class="btn sm soft" data-a="tlToday">Today</button></div></div>
    <div class="tl" id="tl" tabindex="0" role="img" aria-label="Cycle timeline chart"><canvas id="tlc"></canvas><div class="tl-sp" id="tlsp"></div></div>
    <div class="chips tl-chips">${TLC.map(c => `<button class="chip${on[c[0]] ? ' on' : ''}" data-a="tlCurve" data-k="${c[0]}"><i class="swatch" style="background:${c[2]}"></i>${c[1]}</button>`).join('')}</div>
    <div class="tl-leg tiny faint"><span><i class="lg fer"></i>Fertile window</span><span><i class="lg per"></i>Period</span><span>Dashed = forecast</span><span>● = logged by you</span></div></section><div id="tl-detail"></div>`;
}
A.tlCurve = el => { UI.tl.curves[el.dataset.k] = !UI.tl.curves[el.dataset.k]; $$('[data-a=tlCurve]').forEach(b => b.classList.toggle('on', !!UI.tl.curves[b.dataset.k])); drawTL(); };
A.tlZoom = el => { const z = [24, 32, 44, 60, 80], i = z.indexOf(UI.tl.px), n = clamp(i + (+el.dataset.d), 0, z.length - 1), box = $('#tl'); const mid = box ? tlDayAt(box.scrollLeft + TL.W / 2) : Store.today(); UI.tl.px = z[n]; initTimeline(mid); buzz(5); };
A.tlToday = () => { const box = $('#tl'); if (box) box.scrollTo({ left: tlX(Store.today()) - TL.W / 2 + TL.G, behavior: 'smooth' }); UI.tl.sel = Store.today(); tlDetail(); drawTL(); };
const tlX = d => (d - TL.d0) * UI.tl.px;                       // content x
const tlDayAt = x => TL.d0 + Math.floor(x / UI.tl.px);
function initTimeline(centerDay) {
  const box = $('#tl'), cv = $('#tlc'); if (!box || !cv) return;
  const M = Store.model(), T = Store.today(), first = M.ix.length ? M.ix[0].d : T - 30;
  TL.d0 = Math.max(first - 3, T - 150); TL.d1 = T + 150; TL.W = box.clientWidth || 360;
  const dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(TL.W * dpr); cv.height = Math.round(TL.H * dpr); cv.style.width = TL.W + 'px'; cv.style.height = TL.H + 'px';
  cv._dpr = dpr; $('#tlsp').style.width = ((TL.d1 - TL.d0 + 1) * UI.tl.px + TL.G) + 'px';
  if (UI.tl.sel == null) UI.tl.sel = T;
  box.onscroll = () => { if (!box._r) box._r = requestAnimationFrame(() => { box._r = 0; drawTL(); }); };
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left; if (x < TL.G) return; const d = tlDayAt(x - TL.G + box.scrollLeft); if (d >= TL.d0 && d <= TL.d1) { UI.tl.sel = d; tlDetail(); drawTL(); buzz(4); } };
  box.scrollLeft = tlX(centerDay != null ? centerDay : T) - TL.W / 2 + TL.G + UI.tl.px / 2;
  drawTL(); tlDetail();
}
function drawTL() {
  const box = $('#tl'), cv = $('#tlc'); if (!box || !cv || !Store.active()) return;
  const g = cv.getContext('2d'), dpr = cv._dpr || 1, W = TL.W, H = TL.H, G = TL.G, px = UI.tl.px, sl = box.scrollLeft, M = Store.model(), T = Store.today(), P = Store.active();
  const cs = getComputedStyle(document.documentElement), col = n => cs.getPropertyValue(n).trim() || '#888';
  const tx2 = col('--tx2'), tx3 = col('--tx3'), line = col('--line'), card = col('--card'), accent = col('--accent'), txc = col('--tx');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const top = 40, bot = 226, ch = bot - top, yv = v => bot - (v / 100) * ch, X = d => G + (d - TL.d0) * px - sl;
  const dA = Math.max(TL.d0, tlDayAt(sl - 2) - 1), dB = Math.min(TL.d1, tlDayAt(sl + W - G) + 2);
  g.font = '600 10px system-ui,sans-serif'; g.textBaseline = 'middle';
  /* bands */
  for (let d = dA; d <= dB; d++) {
    const a = M.at(d); if (!a) continue; const x = X(d);
    if (a.inP) { g.fillStyle = 'rgba(251,113,133,' + (a.pred ? .1 : .2) + ')'; g.fillRect(x, top, px, ch); }
    else if (a.ph === 'fertile' || a.ph === 'ovulation') { g.fillStyle = 'rgba(52,211,153,' + (a.pred ? .1 : .16) + ')'; g.fillRect(x, top, px, ch); }
  }
  /* grid */
  g.strokeStyle = line; g.lineWidth = 1; g.fillStyle = tx3; g.textAlign = 'left';
  [0, 25, 50, 75, 100].forEach(v => { const y = Math.round(yv(v)) + .5; g.beginPath(); g.setLineDash(v === 50 ? [4, 4] : []); g.moveTo(G, y); g.lineTo(W, y); g.stroke(); });
  g.setLineDash([]);
  /* curves */
  const on = UI.tl.curves, drawCurve = (k, color, area) => {
    for (const pass of [0, 1]) {                           // 0 = past/today solid, 1 = future dashed
      const lo = pass === 0 ? dA : Math.max(dA, T), hi = pass === 0 ? Math.min(dB, T) : dB; if (hi < lo) continue;
      g.beginPath(); let started = false;
      for (let d = lo; d <= hi; d++) { const c = M.curves(d); if (!c) { started = false; continue; } const x = X(d) + px / 2, y = yv(c[k]); if (!started) { g.moveTo(x, y); started = true; } else { const pc = M.curves(d - 1), px0 = X(d - 1) + px / 2, py0 = pc ? yv(pc[k]) : y; g.quadraticCurveTo(px0, py0, (px0 + x) / 2, (py0 + y) / 2); } }
      g.lineWidth = 2.6; g.strokeStyle = color; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash(pass ? [5, 5] : []); g.globalAlpha = pass ? .8 : 1; g.stroke(); g.globalAlpha = 1; g.setLineDash([]);
    }
  };
  TLC.forEach(c => { if (on[c[0]]) drawCurve(c[0], c[2]); });
  /* logged values */
  ['energy', 'desire', 'sens'].forEach(k => { if (!on[k]) return; const color = TLC.find(c => c[0] === k)[2]; for (let d = dA; d <= Math.min(dB, T); d++) { const l = P.days[isoOf(d)]; if (l && isNum(l[k])) { g.beginPath(); g.arc(X(d) + px / 2, yv(l[k]), 4.2, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 1.8; g.strokeStyle = card; g.stroke(); } } });
  /* ribbon + labels */
  for (let d = dA; d <= dB; d++) {
    const a = M.at(d), x = X(d); if (a) { g.globalAlpha = a.pred || d > T ? .42 : 1; g.fillStyle = PHASES[a.ph].c; g.fillRect(x + .5, 234, px - 1, 14); g.globalAlpha = 1; if (a.dov === 0) { g.fillStyle = txc; g.font = '700 11px system-ui'; g.textAlign = 'center'; g.fillText('✦', x + px / 2, 241); g.font = '600 10px system-ui,sans-serif'; } }
    const dt = new Date(d * DAY), dn = dt.getUTCDate(); g.textAlign = 'center'; g.fillStyle = d === T ? accent : tx2;
    if (px >= 30 || dn % 2 === 1 || dn === 1) { g.font = (d === T ? '800 ' : '600 ') + '11px system-ui'; g.fillText(String(dn), x + px / 2, 262); g.font = '600 9px system-ui'; g.fillStyle = tx3; if (px >= 30) g.fillText(WDN(dt.getUTCDay()), x + px / 2, 275); }
    if (dn === 1 || d === dA) { g.textAlign = 'left'; g.fillStyle = txc; g.font = '800 11px system-ui'; g.fillText(fmt(d, { month: 'short', year: dn === 1 && dt.getUTCMonth() === 0 ? 'numeric' : undefined }), Math.max(G + 4, x + 3), 14); g.strokeStyle = line; g.beginPath(); g.moveTo(x + .5, 24); g.lineTo(x + .5, 280); g.stroke(); }
  }
  /* today & selection */
  const mark = (d, color, label) => { const x = X(d); if (x < G - px || x > W) return; g.fillStyle = color; g.globalAlpha = .13; g.fillRect(x, top - 4, px, bot - top + 8); g.globalAlpha = 1; g.fillStyle = color; g.fillRect(x + px / 2 - 1, top - 4, 2, bot - top + 8); if (label) { g.textAlign = 'center'; g.font = '800 9px system-ui'; g.fillText(label, x + px / 2, 28); } };
  if (T >= dA && T <= dB) mark(T, accent, 'TODAY');
  if (UI.tl.sel != null && UI.tl.sel !== T && UI.tl.sel >= dA && UI.tl.sel <= dB) mark(UI.tl.sel, txc);
  /* y-axis gutter (fixed) */
  g.fillStyle = card; g.fillRect(0, 0, G, H); g.fillStyle = tx3; g.font = '600 10px system-ui'; g.textAlign = 'right';
  [0, 50, 100].forEach(v => g.fillText(v + '%', G - 5, yv(v)));
  g.strokeStyle = line; g.beginPath(); g.moveTo(G - .5, top - 6); g.lineTo(G - .5, 280); g.stroke();
}
function tlDetail() {
  const el = $('#tl-detail'); if (!el) return; const M = Store.model(), P = Store.active(), T = Store.today(), d = UI.tl.sel != null ? UI.tl.sel : T, a = M.at(d), c = a && M.curves(d), log = P.days[isoOf(d)] || {};
  if (!a) { el.innerHTML = `<section class="card pad"><b>${esc(fFull(d))}</b><p class="muted sm mt4">This day is before your first logged period.</p></section>`; return; }
  const f = M.forecast(d), ph = PHASES[a.ph];
  el.innerHTML = `<section class="card pad"><div class="row sp"><div><b>${esc(fFull(d))}</b><div class="tiny muted">Cycle day ${a.cd}${a.pred || d > T ? ' · forecast' : ''}</div></div><span class="phase-pill" style="--hc:${ph.c}">${ph.e} ${ph.n}</span></div>
    <div class="vals mt12">${TLC.slice(0, 3).map(k => { const lg = isNum(log[k[0]]), v = lg ? log[k[0]] : c[k[0]]; return `<div><small>${k[1]}</small><b style="color:${k[2]}">${v}%</b><span>${lg ? 'logged' : 'est.'}</span></div>`; }).join('')}<div><small>Fertility</small><b>${a.fl.l}</b><span>${a.dov === 0 ? 'ovulation est.' : a.dov >= -5 && a.dov < 0 ? 'fertile window' : ''}</span></div></div>
    ${f && f.n >= 2 && f.syms.length ? `<div class="chips mt12">${f.syms.slice(0, 5).map(s => { const i = symInfo(s.id, P); return `<span class="chip ro"><span class="e">${i.e}</span>${esc(i.l)} <small class="faint">${Math.round(s.p * 100)}%</small></span>`; }).join('')}</div>` : ''}
    ${d <= T ? `<button class="btn sm mt12" data-a="openDay" data-iso="${isoOf(d)}">${Object.keys(log).length > 1 ? 'Edit log' : 'Log this day'}</button>` : ''}<p class="tiny faint mt12">Curves are illustrative models shaped by your own logs — not lab measurements.</p></section>`;
}
