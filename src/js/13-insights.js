/* =====================================================================
   13 · INSIGHTS — overview, patterns, body signs, guide & learn library
   ===================================================================== */
const INS_TABS = [['overview', 'Overview'], ['patterns', 'Patterns'], ['body', 'Body'], ['guide', 'Guide']];
Views.insights = function () {
  const M = Store.model(), P = Store.active(), T = Store.today();
  const tabs = `<div class="seg scroll">${INS_TABS.map(t => `<button class="${UI.ins === t[0] ? 'on' : ''}" data-a="insTab" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`;
  let body = '';
  if (UI.ins === 'guide') body = guideHTML(M, T, P);
  else if (M.empty) body = `<section class="card">${emptyState('📈', 'Insights grow with your data', 'Add your last period to unlock cycle statistics, ovulation history, symptom patterns and prediction accuracy.', `<button class="btn primary" data-a="openRange">${ic('plus', 18)} Add a period</button>`)}</section>`;
  else body = UI.ins === 'patterns' ? patternsHTML(M, T, P) : UI.ins === 'body' ? bodyHTML(M, T, P) : overviewHTML(M, T, P);
  return tabs + body;
};
A.insTab = el => { UI.ins = el.dataset.v; render(); };

const tile = (label, big, sub, ico) => `<div class="fact"><small>${ic(ico, 14)} ${label}</small><b>${big}</b><span>${sub}</span></div>`;
const fmt1 = v => v == null ? '–' : (Math.round(v * 10) / 10).toString();

function lenChart(M) {
  const C = M.cycles.filter(c => c.complete && c.len).slice(-12), n = C.length; if (n < 2) return '';
  const W = 340, H = 168, pl = 26, pb = 22, pt = 14, mx = Math.max(40, ...C.map(c => c.len)) + 2, bw = (W - pl) / n, y = v => pt + (H - pt - pb) * (1 - v / mx);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Cycle lengths for the last ${n} cycles"><rect x="${pl}" y="${y(35)}" width="${W - pl}" height="${y(21) - y(35)}" fill="rgba(52,211,153,.12)" rx="4"/>`;
  [0, 21, 35].forEach(v => { s += `<line x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-dasharray="${v ? '3 4' : '0'}"/><text x="${pl - 4}" y="${y(v) + 3}" text-anchor="end" font-size="9" fill="var(--tx3)">${v}</text>`; });
  const mons = C.map(c => fmt(c.s, { month: 'short' })), lab = (c, i) => (mons[i] === mons[i - 1] || mons[i] === mons[i + 1]) ? fmt(c.s, { month: 'short', day: 'numeric' }) : mons[i]; /* two cycles starting in one month get the day too */
  C.forEach((c, i) => { const x = pl + i * bw + bw * .18, w = bw * .64, ok = c.len >= 21 && c.len <= 35; s += `<rect x="${x.toFixed(1)}" y="${y(c.len).toFixed(1)}" width="${w.toFixed(1)}" height="${(H - pb - y(c.len)).toFixed(1)}" rx="5" fill="${ok ? 'var(--accent)' : 'var(--warn)'}" opacity=".9"/><text x="${(x + w / 2).toFixed(1)}" y="${(y(c.len) - 4).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--tx)">${c.len}</text><text x="${(x + w / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="${n > 9 ? 8 : 9}" fill="var(--tx3)">${esc(lab(c, i))}</text>`; });
  return s + '</svg>';
}
function overviewHTML(M, T, P) {
  const st = M.stats, bt = M.backtest(), fl = M.flags(), B = badgeList(M, Store.db);
  let h = `<div class="facts">${tile('Average cycle', st.avg != null ? (st.exactN >= 2 ? fmtDH(st.avgExact) : fmt1(st.avg) + ' d') : '—', st.min != null ? `range ${st.min}–${st.max} d${st.exactN >= 2 ? ' · with start times' : ''}` : 'Need 2 periods', 'pulse')}${tile('Period length', fmt1(st.avgPeriod) + ' d', st.nPeriods + ' logged', 'drop')}${tile('Regularity', st.regularity != null ? st.regularity + '/100' : '—', esc(st.regLabel), 'star')}${tile('Luteal phase', M.lut + ' d', st.lutAuto ? 'learned from ' + plural(st.lutN, 'cycle') : 'assumed (typical 12–14)', 'moon')}</div>`;
  if (st.onsetMin != null && st.onsetShare >= 0.6) h += `<div class="note info mt8">${ic('clock', 18)}<div>Your periods usually start around <b>${esc(hm12(pad2(Math.floor(st.onsetMin / 60)) + ':' + pad2(st.onsetMin % 60)))}</b> (${st.onsetN} timed starts). Start times let the app count cycle days from the real start and show cycle length in days and hours.</div></div>`;
  else if (st.nPeriods >= 2 && !st.onsetN) h += '<p class="tiny faint mt8">Tip: add the time your period started in that day’s log to see cycle length in days and hours.</p>';
  const ch = lenChart(M);
  h += `<section class="card pad"><div class="row sp"><h3>Cycle length</h3><span class="tiny faint">last ${Math.min(12, st.nCycles)} cycles</span></div>${ch ? `<div class="mt12">${ch}</div><p class="tiny faint mt8"><i class="lg fer" style="width:10px;height:10px;vertical-align:-1px"></i> Shaded band = typical range (21–35 days). Amber bars fall outside it.</p>` : '<p class="muted sm mt8">Log at least two periods to see how your cycle length varies.</p>'}${st.trend != null && Math.abs(st.trend) >= 1.5 ? `<div class="note ${Math.abs(st.trend) >= 4 ? 'warn' : 'info'} mt12">${ic('info', 18)}<div>Your last 3 cycles were on average <b>${Math.abs(st.trend).toFixed(1)} days ${st.trend > 0 ? 'longer' : 'shorter'}</b> than the 3 before.</div></div>` : ''}</section>`;
  h += `<div class="grid2"><section class="card pad"><h3>Prediction accuracy</h3>${bt ? `<div class="acc mt12"><div><b>${Math.round(bt.w1 * 100)}%</b><span>within ±1 day</span></div><div><b>${Math.round(bt.w2 * 100)}%</b><span>within ±2 days</span></div><div><b>${bt.mae.toFixed(1)}</b><span>avg error (days)</span></div></div><p class="tiny faint mt8">Back-tested on ${plural(bt.n, 'past cycle')}: each cycle predicted using only the cycles before it.</p>` : `<p class="muted sm mt8">Needs four completed cycles to measure how well predictions match what really happened.</p>`}</section>
    <section class="card pad"><div class="row sp"><h3>Achievements</h3><button class="link" data-a="openBadges">All ${ic('chevR', 14)}</button></div><div class="bdg mt12">${B.map(b => `<span class="${b.got ? '' : 'dim'}" title="${esc(b.t)}">${b.e}</span>`).join('')}</div><p class="tiny muted mt8">${B.filter(b => b.got).length} of ${B.length} unlocked</p></section></div>`;
  if (fl.length) h += `<section class="card pad"><div class="row sp"><h3>Worth knowing</h3><span class="tag grey">${fl.length}</span></div><div class="col mt12">${fl.map(f => `<div class="note ${f.lv === 'care' ? 'warn' : 'info'}">${ic(f.lv === 'care' ? 'alert' : 'info', 18)}<div><b>${esc(f.t)}</b><br><span class="muted">${esc(f.x)}</span></div></div>`).join('')}</div><p class="tiny faint mt12">These are gentle prompts based on general guidance — not a diagnosis. Share the doctor report with a clinician if you’re unsure.</p><button class="btn sm mt12" data-a="openReport">${ic('file', 16)} Doctor report</button></section>`;
  else h += `<div class="note ok">${ic('check', 18)}<div><b>No unusual patterns flagged.</b> <span class="muted">Based on what you’ve logged, nothing stands out against general guidance.</span></div></div>`;
  const C = M.cycles.slice(-10).reverse();
  h += `<section class="card pad"><h3>Cycle history</h3><div class="scroll-x mt8"><table class="tbl"><thead><tr><th>Started</th><th>Cycle</th><th>Period</th><th>Ovulation</th><th></th></tr></thead><tbody>${C.map(c => { const per = M.periods.find(p => p.s === c.s); return `<tr><td>${esc(fmt(c.s, { month: 'short', day: 'numeric', year: '2-digit' }))}${c.ft ? ` <small class="faint">${esc(hm12(c.ft))}</small>` : ''}</td><td>${c.complete ? (c.exact != null ? fmtDH(c.exact) : c.len + ' d') : '<span class="tag info">now</span>'}</td><td>${c.pLen} d</td><td>${c.ov != null ? 'day ' + (c.ov - c.s + 1) + (c.ovSrc && c.ovSrc !== 'est' ? ' <small class="faint">' + ({ bbt: 'temp', lh: 'LH', mucus: 'mucus' }[c.ovSrc] || '') + '</small>' : '') : '–'}</td><td>${per ? `<button class="icon-btn" style="width:30px;height:30px" data-a="delPeriod" data-s="${isoOf(per.s)}" aria-label="Delete this period">${ic('trash', 16)}</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  return h;
}
A.delPeriod = async el => {
  const iso = el.dataset.s, per = Store.model().periods.find(p => isoOf(p.s) === iso); if (!per) return;
  if (!(await confirmDlg('Delete this period?', `Flow entries for ${esc(fShort(per.s))} – ${esc(fShort(per.e))} will be removed. Other notes for those days stay. You can undo right after.`, 'Delete', true))) return;
  Store.mutate('Delete period', p => { const ctx = Store.ctxOf(p); for (let d = per.s; d <= per.e; d++) { const k = isoOf(d); if (!p.days[k]) continue; const cur = deep(p.days[k]); delete cur.flow; delete cur.pads; delete cur.clots; const c = cleanDay(cur, ctx); if (c) p.days[k] = c; else delete p.days[k]; } });
  toastUndo('Period deleted');
};

/* ---------------- patterns ---------------- */
function patternsHTML(M, T, P) {
  const pf = M.phaseFreq(), st = M.stats, PH = ['menstrual', 'follicular', 'fertile', 'ovulation', 'luteal', 'premenstrual'];
  const tot = Object.values(pf.tot).reduce((a, b) => a + b, 0);
  const symTot = Object.keys(pf.cnt).map(k => [k, Object.values(pf.cnt[k]).reduce((a, b) => a + b, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 10);
  let h = '';
  if (tot < 7) h += `<div class="note info">${ic('info', 18)}<div><b>Patterns need a little more data.</b> Log symptoms and moods for a couple of weeks and this page fills in automatically.</div></div>`;
  /* next 7 days */
  h += `<section class="card pad"><div class="row sp"><h3>Next 7 days</h3><span class="tiny faint">forecast</span></div><div class="strip mt12">${[...Array(7)].map((_, i) => { const d = T + i, a = M.at(d), f = a && M.forecast(d); if (!a) return `<div class="dcard"><b>${esc(fWD(d))}</b><small>${esc(fmt(d, { day: 'numeric' }))}</small></div>`; const top = f && f.n >= 2 ? f.syms.slice(0, 2).map(s => symInfo(s.id, P).e).join('') : ''; return `<button class="dcard" data-a="openDay" data-iso="${isoOf(d)}" style="--hc:${PHASES[a.ph].c}"><b>${i === 0 ? 'Today' : esc(fWD(d))}</b><small>${esc(fmt(d, { day: 'numeric' }))}</small><span class="e">${PHASES[a.ph].e}</span><span class="meter">${[0, 1, 2, 3, 4].map(k => `<i class="${k <= a.fl.k ? 'on l' + a.fl.k : ''}"></i>`).join('')}</span><span class="sy">${top || '·'}</span></button>`; }).join('')}</div></section>`;
  /* heatmap */
  if (symTot.length) {
    h += `<section class="card pad"><h3>Symptoms by phase</h3><p class="tiny faint mt4">Share of your logged days in each phase on which you noted the symptom.</p><div class="heat mt12"><div class="hr hh"><span></span>${PH.map(p => `<span title="${PHASES[p].n}">${PHASES[p].e}</span>`).join('')}</div>${symTot.map(([k]) => { const i = symInfo(k, P); return `<div class="hr"><span class="hl">${i.e} ${esc(i.l)}</span>${PH.map(p => { const n = pf.tot[p] || 0, c = (pf.cnt[k] || {})[p] || 0, v = n >= 3 ? c / n : null; return `<span class="hc" style="${v ? `background:rgba(var(--accent-rgb),${(.12 + v * .8).toFixed(2)})` : ''}">${v == null ? '·' : v >= .01 ? Math.round(v * 100) : ''}</span>`; }).join('')}</div>`; }).join('')}</div><p class="tiny faint mt8">${PH.map(p => PHASES[p].e + ' ' + PHASES[p].n).join(' · ')}. “·” = fewer than 3 logged days.</p></section>`;
  }
  /* metrics by phase */
  const mets = [['energy', 'Energy', '#34d399'], ['desire', 'Desire', '#f472b6'], ['sens', 'Sensitivity', '#fbbf24']].filter(m => m[0] !== 'desire' || showDesire(P, T)).map(m => [m, M.metricByPhase(m[0])]).filter(x => Object.keys(x[1]).length);
  if (mets.length) h += `<section class="card pad"><h3>How you feel across your cycle</h3><p class="tiny faint mt4">Averages of what you logged, by phase.</p>${mets.map(([m, d]) => `<div class="mt12"><b class="sm">${m[1]}</b><div class="vb mt8">${PH.map(p => { const e = d[p]; return `<div><i style="height:${e ? Math.max(4, e.v) : 0}%;background:${m[2]}" title="${PHASES[p].n}: ${e ? Math.round(e.v) + '% (' + e.n + ' days)' : 'no data'}"></i><span>${PHASES[p].e}</span></div>`; }).join('')}</div></div>`).join('')}</section>`;
  /* moods */
  const moodTop = PH.map(p => [p, Object.keys(pf.mcnt).map(m => [m, (pf.mcnt[m] || {})[p] || 0]).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 3)]).filter(x => x[1].length);
  if (moodTop.length) h += `<section class="card pad"><h3>Typical moods by phase</h3><div class="list mt8">${moodTop.map(([p, ms]) => `<div class="li" style="padding-left:0;padding-right:0"><span class="li-i" style="background:color-mix(in srgb,${PHASES[p].c} 18%,transparent)">${PHASES[p].e}</span><span class="li-t"><b>${PHASES[p].n}</b><small>${ms.map(m => MOOD[m[0]].e + ' ' + MOOD[m[0]].l).join(' · ')}</small></span></div>`).join('')}</div></section>`;
  /* lifestyle */
  const sl = M.metricByPhase('sleepH'); if (Object.keys(sl).length >= 3) h += `<section class="card pad"><h3>Sleep by phase</h3><div class="vb mt12">${PH.map(p => { const e = sl[p]; return `<div><i style="height:${e ? Math.max(4, Math.min(100, e.v / 10 * 100)) : 0}%;background:#818cf8" title="${PHASES[p].n}: ${e ? e.v.toFixed(1) + ' h' : 'no data'}"></i><span>${e ? e.v.toFixed(1) : '·'}</span></div>`; }).join('')}</div><p class="tiny faint mt8">Average hours logged · ${PH.map(p => PHASES[p].e).join(' ')}</p></section>`;
  return h;
}

/* ---------------- body signs ---------------- */
function bbtChart(M, P, c) {
  const end = c.complete ? c.nextS - 1 : M.today, pts = [];
  for (let d = c.s; d <= end; d++) { const l = P.days[isoOf(d)]; if (l && l.bbt != null) pts.push({ d, cd: d - c.s + 1, v: l.bbt }); }
  if (pts.length < 3) return null;
  const n = Math.max(end - c.s + 1, 14), W = 340, H = 190, pl = 34, pb = 38, pt = 12, lo = Math.min(...pts.map(p => p.v)) - .15, hi = Math.max(...pts.map(p => p.v)) + .15, x = cd => pl + (cd - .5) / n * (W - pl - 6), y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Basal body temperature chart">`;
  for (let d = c.s; d <= end; d++) { const a = M.at(d); if (a && a.inP) s += `<rect x="${(x(d - c.s + 1) - (W - pl) / n / 2).toFixed(1)}" y="${pt}" width="${((W - pl - 6) / n).toFixed(1)}" height="${H - pt - pb}" fill="rgba(251,113,133,.14)"/>`; }
  const tk = 4; for (let i = 0; i <= tk; i++) { const v = lo + (hi - lo) * i / tk; s += `<line x1="${pl}" x2="${W - 4}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${pl - 4}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--tx3)">${tempOut(v).toFixed(Store.settings.units.temp === 'F' ? 1 : 2)}</text>`; }
  if (c.ov != null && c.ovSrc === 'bbt') { const base = pts.filter(p => p.d <= c.ov && p.d > c.ov - 6).map(p => p.v); if (base.length) { const cv = Math.max(...base); s += `<line x1="${pl}" x2="${W - 4}" y1="${y(cv).toFixed(1)}" y2="${y(cv).toFixed(1)}" stroke="var(--info)" stroke-width="1.5" stroke-dasharray="6 3"/><text x="${W - 6}" y="${(y(cv) - 4).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--info)">coverline</text>`; } }
  if (c.ov != null) { const ox = x(c.ov - c.s + 1); s += `<line x1="${ox.toFixed(1)}" x2="${ox.toFixed(1)}" y1="${pt}" y2="${H - pb}" stroke="#2dd4bf" stroke-width="1.5" stroke-dasharray="3 3"/><text x="${ox.toFixed(1)}" y="${pt + 9}" text-anchor="middle" font-size="9" font-weight="700" fill="#2dd4bf">✦ ov</text>`; }
  s += `<polyline fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round" points="${pts.map(p => x(p.cd).toFixed(1) + ',' + y(p.v).toFixed(1)).join(' ')}"/>`;
  pts.forEach(p => { s += `<circle cx="${x(p.cd).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.4" fill="var(--bg2)" stroke="var(--accent)" stroke-width="2"/>`; });
  for (let d = c.s; d <= end; d++) { const l = P.days[isoOf(d)], cd = d - c.s + 1; if (l && l.lh === 'pos') s += `<text x="${x(cd).toFixed(1)}" y="${H - 22}" text-anchor="middle" font-size="11">🧪</text>`; if (l && l.mucus === 'eggwhite') s += `<text x="${x(cd).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10">💧</text>`; if (cd === 1 || cd % 7 === 0) s += `<text x="${x(cd).toFixed(1)}" y="${H - pb + 13}" text-anchor="middle" font-size="9" fill="var(--tx3)">${cd}</text>`; }
  return s + '</svg>';
}
function bodyHTML(M, T, P) {
  const C = M.cycles; if (UI.bbtI == null || UI.bbtI >= C.length) UI.bbtI = C.length - 1;
  const c = C[UI.bbtI], ch = c ? bbtChart(M, P, c) : null;
  let h = `<section class="card pad"><div class="row sp"><h3>Temperature</h3><div class="row gap6"><button class="icon-btn" data-a="bbtNav" data-d="-1" ${UI.bbtI <= 0 ? 'disabled' : ''} aria-label="Previous cycle">${ic('chevL', 20)}</button><span class="tiny muted">${c ? esc(fShort(c.s)) + (c.complete ? '' : ' · now') : ''}</span><button class="icon-btn" data-a="bbtNav" data-d="1" ${UI.bbtI >= C.length - 1 ? 'disabled' : ''} aria-label="Next cycle">${ic('chevR', 20)}</button></div></div>`;
  h += ch ? `<div class="mt8">${ch}</div><p class="tiny faint mt8">X-axis = cycle day · red = period · ✦ = estimated ovulation · 🧪 = positive LH test · 💧 = egg-white mucus.${Store.settings.units.temp === 'C' ? '' : ' Values in °F.'}</p>` : `<div class="empty" style="padding:22px 6px"><div class="empty-i">🌡️</div><h3>No temperature curve yet</h3><p class="muted">Log your basal body temperature each morning (at least 3 readings in a cycle) to see the post-ovulation rise.</p>${P.track.bbt ? '' : `<button class="btn soft" data-a="trackBBT">Turn on temperature tracking</button>`}</div>`;
  h += '</section>';
  const rows = C.filter(x => x.ov != null).slice(-8).reverse();
  h += `<section class="card pad"><h3>Ovulation history</h3>${rows.length ? `<div class="scroll-x mt8"><table class="tbl"><thead><tr><th>Cycle</th><th>Ovulation</th><th>Signal</th><th>Luteal</th></tr></thead><tbody>${rows.map(x => `<tr><td>${esc(fShort(x.s))}</td><td>${esc(fShort(x.ov))} <small class="faint">(day ${x.ov - x.s + 1})</small></td><td>${esc(({ bbt: 'Temperature', lh: 'LH test', mucus: 'Mucus', est: 'Estimate' })[x.ovSrc] || '–')}</td><td>${x.lut != null ? x.lut + ' d' : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted sm mt8">Ovulation is detected from temperature shifts, positive LH tests or egg-white mucus. Until then it is estimated from the calendar.</p>'}<p class="tiny faint mt8">Your luteal phase: <b>${M.lut} days</b> ${M.stats.lutAuto ? '(learned from ' + plural(M.stats.lutN, 'cycle') + ')' : '(assumed — it personalises after two cycles with detected ovulation)'}.</p></section>`;
  h += `<div class="note">${ic('info', 18)}<div><b>Good to know:</b> temperature rises <i>after</i> ovulation, so it confirms rather than predicts it. Combine it with cervical mucus and LH tests for the best fertile-window accuracy. Calendar-only estimates are not reliable contraception.</div></div>`;
  return h;
}
A.bbtNav = el => { UI.bbtI = Math.max(0, UI.bbtI + (+el.dataset.d)); render(); };
A.trackBBT = () => { Store.mutate('Turn on BBT', p => { p.track.bbt = true; }); toast('Temperature tracking is on — find it in the day log', { kind: 'ok' }); };

/* ---------------- guide & learn ---------------- */
function guideHTML(M, T, P) {
  const a = !M.empty && M.at(T), cur = a ? a.ph : null; let h = '';
  const card = (ph, open) => { const g = PHASE_COPY[ph], i = PHASES[ph]; return `<details class="card phase-d"${open ? ' open' : ''} style="--hc:${i.c}"><summary><span class="phase-pill" style="--hc:${i.c}">${i.e} ${i.n}</span><span class="grow muted sm">${esc(g.head)}</span>${ic('chevD', 18)}</summary><div class="pd-b"><p class="muted">${esc(g.body)}</p>${[['🥗', 'Eat', g.eat], ['🏃', 'Move', g.move], ['🧠', 'Mind', g.mind], ['💼', 'Work', g.work]].map(s => `<div class="mt12"><b class="sm">${s[0]} ${s[1]}</b><ul class="tips mt8">${s[2].map(t => `<li><span>•</span>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div></details>`; };
  if (cur) h += `<section class="card pad" style="--hc:${PHASES[cur].c}"><span class="tiny faint b">YOU ARE HERE</span><h2 class="mt4" style="font-size:1.35rem">${PHASES[cur].e} ${PHASES[cur].n} phase</h2><p class="muted mt8">${esc(PHASE_COPY[cur].body)}</p></section>`;
  h += `<div class="sec-h"><h2>${cur ? 'Your playbook' : 'Phase guide'}</h2></div>` + (cur ? card(cur, true) : '') + Object.keys(PHASES).filter(p => p !== cur).map(p => card(p, false)).join('');
  h += `<div class="sec-h"><h2>Learn</h2></div><section class="card list">${LEARN.map(x => `<button class="li" data-a="openArticle" data-id="${x.id}"><span class="li-i">${x.e}</span><span class="li-t"><b>${esc(x.t)}</b><small>${x.m} min read</small></span>${ic('chevR', 18)}</button>`).join('')}</section><p class="tiny faint c" style="padding:0 12px">General information only — not medical advice. Talk to a clinician about personal concerns.</p>`;
  return h;
}
A.openArticle = el => {
  const x = LEARN.find(a => a.id === el.dataset.id); if (!x) return;
  const body = x.b.map(b => b[0] === 'p' ? `<p>${esc(b[1])}</p>` : b[0] === 'h' ? `<h4>${esc(b[1])}</h4>` : `<ul>${b[1].map(i => `<li>${esc(i)}</li>`).join('')}</ul>`).join('');
  Sheet.open({ cls: 'tall', title: x.e + ' ' + x.t, body: `<article class="art">${body}</article><div class="note warn">${ic('info', 18)}<div>General information, not medical advice. If something worries you, speak to a healthcare professional.</div></div>` });
};
A.openBadges = () => { const B = badgeList(Store.model(), Store.db); Sheet.open({ title: 'Achievements', render: () => `<div class="col">${badgeList(Store.model(), Store.db).map(b => `<div class="card pad row ${b.got ? '' : 'dim'}"><span class="flame">${b.e}</span><div class="grow"><b>${esc(b.t)}</b><div class="tiny muted">${esc(b.d)}</div>${b.got ? '' : `<div class="bar mt8"><i style="width:${Math.round(100 * b.v / b.n)}%"></i></div>`}</div>${b.got ? `<span class="tag ok">Unlocked</span>` : `<span class="tiny muted">${b.v}/${b.n}</span>`}</div>`).join('')}</div>` }); };
