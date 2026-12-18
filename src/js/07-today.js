/* =====================================================================
   07 · TODAY — cycle ring, predictions, forecast, quick log
   ===================================================================== */
const symInfo = (id, P) => SYM[id] || (() => { const c = P && P.custom.find(x => x.id === id); return c ? { id, l: c.l, e: c.e } : { id, l: id, e: '🔹' }; })();
const OVSRC = { bbt: 'temperature shift', lh: 'LH test', mucus: 'cervical mucus', est: 'calendar estimate' };
const CONF = { high: 'High', med: 'Medium', low: 'Learning' };

function arcPath(cx, cy, r, a0, a1) {
  const x0 = cx + r * Math.sin(a0), y0 = cy - r * Math.cos(a0), x1 = cx + r * Math.sin(a1), y1 = cy - r * Math.cos(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
function ringSVG(M, T, a, cdv) {
  const b = M.pred.curBlock; if (!b) return '';
  const len = Math.max(b.len, 1), S = 252, c = S / 2, r = 104, w = 17, step = 2 * Math.PI / len, segs = [];
  for (let i = 0; i < len; i++) {
    const d = b.s + i, x = M.at(d), ph = x ? x.ph : 'luteal', fut = d > T, last = segs[segs.length - 1];
    if (last && last.ph === ph && last.fut === fut) last.n++; else segs.push({ ph, fut, i, n: 1 });
  }
  const gap = Math.min(0.035, step * 0.4);
  let g = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--card2)" stroke-width="${w}"/>`;
  segs.forEach(s => { g += `<path d="${arcPath(c, c, r, s.i * step + gap / 2, (s.i + s.n) * step - gap / 2)}" fill="none" stroke="${PHASES[s.ph].c}" stroke-width="${w}" stroke-linecap="round" opacity="${s.fut ? .32 : 1}"/>`; });
  const ovI = b.ov - b.s; if (ovI >= 0 && ovI < len) { const an = (ovI + .5) * step; g += `<circle cx="${(c + (r + 17) * Math.sin(an)).toFixed(1)}" cy="${(c - (r + 17) * Math.cos(an)).toFixed(1)}" r="3.4" fill="${PHASES.ovulation.c}"/>`; }
  const cd = clamp(cdv || (T - b.s + 1), 1, len), an = (cd - .5) * step, mx = c + r * Math.sin(an), my = c - r * Math.cos(an), col = PHASES[a.ph].c;
  g += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="15" fill="${col}" opacity=".25"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="10.5" fill="var(--bg2)" stroke="var(--tx)" stroke-width="3"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.5" fill="${col}"/>`;
  return `<svg viewBox="0 0 ${S} ${S}" class="ring" role="img" aria-label="Cycle day ${cdv || a.cd}, ${PHASES[a.ph].n} phase">${g}</svg>`;
}

function heroHTML(M, T, P) {
  const pr = M.pred, st = M.stats, a = M.at(T), iso = isoOf(T), log = P.days[iso] || {};
  if (M.empty || !a) {
    return `<section class="card pad hero-empty"><div class="hero-e">🌸</div><h3>Let’s start with your last period</h3><p class="muted">Add when your last period started and LuminaCycle will estimate your cycle, fertile window and next period. The more you log, the smarter it gets.</p><div class="btns mt12"><button class="btn primary" data-a="openRange">${ic('plus', 18)} Add last period</button><button class="btn" data-a="openToday">Log today</button></div></section>`;
  }
  const ph = PHASES[a.ph], lines = TODAY_LINES[a.ph], line = lines[(T + (P.name || '').length) % lines.length];
  const nowD = new Date(), nowMin = T === localToday() ? nowD.getHours() * 60 + nowD.getMinutes() : null, cdv = M.cdAt(T, nowMin) || a.cd, timed = nowMin != null && a.b.t0 != null && !a.b.predicted;
  let center, msg, tone = '';
  center = `<small>CYCLE DAY</small><b>${cdv}</b><span>${pr.late > 0 ? (pr.stale ? 'paused' : plural(pr.late, 'day') + ' late') : 'of ~' + pr.len}</span>`;
  if (pr.stale) { msg = `It has been ${plural(T - pr.curBlock.s, 'day')} since your last period started, so predictions are paused. Log your period when it arrives, or update your last period.`; tone = 'warn'; }
  else if (pr.late > 0) { msg = `Your period is ${plural(pr.late, 'day')} later than expected. Cycles shift with stress, travel and illness — if pregnancy is possible, consider a test.`; tone = 'warn'; }
  else if (pr.dueToday) msg = 'Your period is expected today (give or take ' + pr.margin + ' days).';
  else if (a.inP) msg = `Period day ${cdv}. ${line}`;
  else msg = `${line}`;
  const flowChips = (a.inP || pr.late > 0 || pr.dueToday || log.flow) ? `<div class="hero-flow"><span class="tiny faint">Flow today</span><div class="chips">${[1, 2, 3, 4, 5].map(v => `<button class="chip${log.flow === v ? ' on' : ''}" data-a="qFlow" data-v="${v}">${ic('drop', 15)}${FLOW[v].replace('Very heavy', 'V. heavy')}</button>`).join('')}</div></div>` : '';
  const startBtn = !a.inP && !log.flow ? `<button class="btn soft sm" data-a="periodNow">${ic('drop', 16)} Log period start</button>` : '';
  return `<section class="card hero" style="--hc:${ph.c}"><div class="ring-w">${ringSVG(M, T, a, cdv)}<div class="ring-c">${center}</div></div>
    <div class="hero-t"><span class="phase-pill" style="--hc:${ph.c}">${ph.e} ${ph.n}${a.pred ? ' · est.' : ''}</span><p class="${tone === 'warn' ? 'warn-t' : ''}">${esc(msg)}</p>${timed && a.b.ft ? `<p class="tiny faint">Days count from your period start, ${esc(hm12(a.b.ft))} on ${esc(fShort(a.b.s))}.</p>` : ''}${startBtn}</div>${flowChips}</section>`;
}

function factsHTML(M, T) {
  const pr = M.pred, st = M.stats, a = M.at(T); if (M.empty || !a) return '';
  let nx;
  if (pr.stale) nx = ['—', 'Log your period'];
  else if (pr.late > 0) nx = ['Late', 'Expected ' + fShort(pr.expected)];
  else if (pr.dueToday) nx = ['Today', '± ' + pr.margin + ' days'];
  else if (pr.nextStart != null) nx = [fShort(pr.nextStart), 'in ' + plural(pr.daysToPeriod, 'day') + ' · ± ' + pr.margin];
  else nx = ['—', 'Log a period'];
  const fw = pr.fertile; let fr;
  if (pr.stale) fr = ['—', 'Waiting for data'];
  else if (fw && T >= fw.s && T <= fw.e) fr = ['Open now', 'until ' + fShort(fw.e)];
  else if (fw) fr = [fShort(fw.s) + ' – ' + fShort(fw.e), 'in ' + plural(fw.s - T, 'day')];
  else fr = ['—', 'Not enough data'];
  let fsub;
  if (pr.ovCur != null && pr.ovCur <= T && pr.ovCurSrc && pr.ovCurSrc !== 'est') fsub = 'Ovulation ' + fShort(pr.ovCur) + ' ✓ ' + OVSRC[pr.ovCurSrc];
  else if (a.dov >= -5 && a.dov <= 1) fsub = 'Ovulation ~' + fShort(a.b.ov) + (pr.conf === 'low' ? ' · estimate' : '');
  else if (a.dov > 1) fsub = a.fl.k >= 2 ? 'Ovulation timing is uncertain' : 'Past estimated ovulation';
  else fsub = a.fl.k >= 2 ? 'Window could open early — timing uncertain' : 'Before your fertile window';
  const meter = `<span class="meter" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= a.fl.k ? 'on l' + a.fl.k : ''}"></i>`).join('')}</span>`;
  return `<div class="facts">
    <div class="fact" data-a="goCal"><small>${ic('drop', 14)} Next period</small><b>${esc(nx[0])}</b><span>${esc(nx[1])}</span></div>
    <div class="fact" data-a="goTimeline"><small>${ic('sparkle', 14)} Fertile window</small><b>${esc(fr[0])}</b><span>${esc(fr[1])}</span></div>
    <div class="fact"><small>${ic('heart', 14)} Fertility today</small><b>${a.fl.l}</b><span>${meter} ${esc(fsub)}</span></div>
    <div class="fact"><small>${ic('pulse', 14)} Prediction</small><b>${CONF[pr.conf]}</b><span>${st.nCycles ? plural(st.nCycles, 'cycle') + ' · ' + esc(st.regLabel.toLowerCase()) : 'Based on your settings'}</span></div></div>`;
}

/* the desire forecast belongs with the intimacy theme: hidden when intimacy tracking is off or the person is under 18 */
const showDesire = (P, T) => { const a = Health.ageOf(P, T); return (P.track || {}).intimacy !== false && !(a !== null && a < 18); };
function forecastHTML(M, T, P) {
  const a = M.at(T), c = a && M.curves(T); if (!c) return '';
  const log = P.days[isoOf(T)] || {};
  const sd = showDesire(P, T), G = [['energy', 'Energy', '#34d399'], ['desire', 'Desire', '#f472b6'], ['sens', 'Sensitivity', '#fbbf24']].filter(g => g[0] !== 'desire' || sd);
  const gauges = G.map(g => { const logged = isNum(log[g[0]]), v = logged ? log[g[0]] : c[g[0]]; return `<div class="gcell">${gaugeSVG(v, g[2], 84, g[1], logged ? 'you logged' : 'predicted')}</div>`; }).join('');
  const f = M.forecast(T); let likely = '';
  if (f && f.n >= 2 && (f.syms.length || f.moods.length)) {
    likely = `<div class="divider mt12"></div><div class="mt12"><div class="row sp"><b class="sm">Often at this point in your cycle</b><span class="tiny faint">${f.n} past cycles</span></div><div class="chips mt8">${f.syms.slice(0, 5).map(s => { const i = symInfo(s.id, P); return `<span class="chip ro"><span class="e">${i.e}</span>${esc(i.l)} <small class="faint">${Math.round(s.p * 100)}%</small></span>`; }).join('')}${f.moods.slice(0, 3).map(m => `<span class="chip ro"><span class="e">${MOOD[m.id].e}</span>${MOOD[m.id].l} <small class="faint">${Math.round(m.p * 100)}%</small></span>`).join('')}</div></div>`;
  }
  return `<section class="card pad"><div class="row sp"><h3>Today’s forecast</h3><button class="link" data-a="goTimeline">Timeline ${ic('chevR', 14)}</button></div><div class="gauges mt12">${gauges}</div>${likely}${c.nEff < 4 ? `<p class="tiny faint mt12">${ic('info', 13)} Forecasts start generic and personalise as you log ${sd ? 'energy, desire and sensitivity' : 'energy and sensitivity'}.</p>` : ''}</section>`;
}

function quickLogHTML(M, T, P) {
  const iso = isoOf(T), log = P.days[iso] || {}, f = M.empty ? null : M.forecast(T);
  const likely = f && f.n >= 2 ? f.syms.map(s => s.id).filter(id => !INTIM_SYM.includes(id)) : [];
  const tg = Health.tagsOf(P, T), focus = SYMPTOMS.filter(s => s.f && !s.red && !INTIM_SYM.includes(s.id) && s.f.some(t => tg.has(t))).map(s => s.id).slice(0, 5);
  const defaults = ['cramps', 'bloat', 'head', 'fatigue', 'mood', 'crave', 'breast', 'skin', 'sleep', 'back'];
  const ids = [...new Set([...likely, ...focus, ...defaults])].slice(0, 9);
  const symChips = ids.map(id => { const i = symInfo(id, P), v = (log.sym && log.sym[id]) || 0; return symChip(i, v, 'qSym'); }).join('');
  const moods = MOODS.slice(0, 8).map(m => `<button class="chip${log.moods && log.moods.includes(m.id) ? ' on' : ''}" data-a="qMood" data-id="${m.id}"><span class="e">${m.e}</span>${m.l}</button>`).join('');
  return `<section class="card pad"><div class="row sp"><h3>Quick log</h3><button class="link" data-a="openToday">Full log ${ic('chevR', 14)}</button></div>
    <p class="tiny faint mt4">Tap a symptom again to raise its intensity; a fourth tap clears it.</p>
    <div class="chips mt8">${symChips}</div><div class="divider mt12"></div><div class="chips mt12">${moods}</div><div class="divider mt12"></div><div class="chips mt12"><button class="chip" data-a="qVit"><span class="e">🩺</span>Add a reading</button><button class="chip" data-a="qEv"><span class="e">📝</span>Add a life event</button><button class="chip" data-a="medAdd"><span class="e">💊</span>Add a medicine</button></div></section>`;
}
const symChip = (s, v, act) => `<button class="chip s${v}${v ? ' on' : ''}" data-a="${act}" data-id="${esc(s.id)}"><span class="e">${s.e}</span>${esc(s.l)}${v ? `<span class="sv"><i class="on"></i><i class="${v > 1 ? 'on' : ''}"></i><i class="${v > 2 ? 'on' : ''}"></i></span>` : ''}</button>`;

function medsHTML(T, P) {
  const log = P.days[isoOf(T)] || {}, due = Meds.dueOn(P, T), rows = medRows(P, log, T, 'qMedN', 'qMedP');
  if (!rows) return '';
  const tot = due.reduce((a, x) => a + x.n, 0), got = due.reduce((a, x) => a + Math.min(x.n, x.got), 0);
  return `<section class="card pad"><div class="row sp"><h3>Medicines today</h3>${tot ? `<span class="tag ${got === tot ? 'ok' : 'grey'}">${got}/${tot}</span>` : ''}</div><div class="mt8">${rows}</div><button class="link mt8" data-a="openMeds">Manage medicines</button></section>`;
}

/* ---------- life-stage heroes ---------- */
const journeyStrip = P => `<section class="card pad jr"><div class="row sp" style="align-items:flex-start"><div class="jr-chips" style="margin-top:0">${journeyChips(P)}</div><button class="link" data-a="openJourney">Edit</button></div></section>`;
function ringProgress(frac, color, aria) {
  const S = 252, c = S / 2, r = 104, w = 17, C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${S} ${S}" class="ring" role="img" aria-label="${esc(aria)}"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--card2)" stroke-width="${w}"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(C * clamp(frac, 0, 1)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/></svg>`;
}
const emptyHero = (e, t, p, btn) => `<section class="card pad hero-empty"><div class="hero-e">${e}</div><h3>${t}</h3><p class="muted">${p}</p>${btn}</section>`;
function pregHero(P, T) {
  const g = Preg.ga(P.preg, T);
  if (!g) return emptyHero('🤰', 'Add your due date', 'Add your last period or due date to see your week, trimester and countdown.', `<button class="btn primary" data-a="openJourney">Add dates</button>`);
  const msg = g.left > 0 ? `${plural(g.left, 'day')} until your due date, ${fShort(g.edd)}.` : g.left === 0 ? 'Your due date is today.' : `${plural(-g.left, 'day')} past your due date. Stay in touch with your doctor or midwife.`;
  return `<section class="card hero" style="--hc:#ec4899"><div class="ring-w">${ringProgress(g.days / 280, '#ec4899', 'Week ' + g.w + ' of pregnancy')}<div class="ring-c"><small>WEEK</small><b>${g.w}</b><span>+${plural(g.d, 'day')}</span></div></div>
    <div class="hero-t"><span class="phase-pill" style="--hc:#ec4899">🤰 Trimester ${g.tri}</span><p>${esc(msg)}</p></div></section>`;
}
function ppHero(P, T) {
  const n = Preg.ppDays(P.pp, T);
  if (n == null) return emptyHero('🍼', 'Add your delivery date', 'This lets Lumi follow your recovery week by week.', `<button class="btn primary" data-a="openJourney">Add date</button>`);
  if (n < 0) return emptyHero('🍼', 'Delivery date is in the future', 'Check the date in My journey.', `<button class="btn primary" data-a="openJourney">Open My journey</button>`);
  return `<section class="card hero" style="--hc:#f59e0b"><div class="ring-w">${ringProgress((n + 1) / 42, '#f59e0b', 'Day ' + (n + 1) + ' after birth')}<div class="ring-c"><small>DAY</small><b>${n + 1}</b><span>after birth</span></div></div>
    <div class="hero-t"><span class="phase-pill" style="--hc:#f59e0b">🍼 Week ${Math.floor(n / 7) + 1}</span><p>Rest when you can, drink water and eat regularly. Log how you are healing, feeding and feeling. It helps your doctor too.</p></div></section>`;
}
const menoHero = () => `<section class="card pad hero-empty"><div class="hero-e">🌙</div><h3>Menopause</h3><p class="muted">There is no cycle to track. Log hot flushes, sleep, mood and readings to see what helps.</p><button class="btn primary" data-a="openToday">Log today</button></section>`;
function pregFacts(P, T) {
  const g = Preg.ga(P.preg, T); if (!g) return '';
  const log = P.days[isoOf(T)] || {}, k = xv(log, 'kick');
  return `<div class="facts"><div class="fact"><small>${ic('calendar', 14)} Due date</small><b>${esc(fShort(g.edd))}</b><span>${g.left >= 0 ? 'in ' + plural(g.left, 'day') : plural(-g.left, 'day') + ' ago'}</span></div>
    <div class="fact"><small>${ic('heart', 14)} Trimester</small><b>${g.tri} of 3</b><span>Week ${g.w} of 40</span></div>
    <button class="fact" data-a="openToday"><small>${ic('pulse', 14)} Baby movements</small><b>${k ? k : '–'}</b><span>${k ? 'counted today' : 'Tap to log'}</span></button></div>`;
}

function alertsHTML(M, P, T) {
  const out = [], st = M.stats;
  if (M.pregnant && (P.stage || 'cycle') !== 'preg') out.push(`<button class="note info left" data-a="openJourney">${ic('heart', 18)}<div><b>Positive pregnancy test logged.</b> Predictions are paused. Please confirm with a healthcare provider. <span class="muted">Tap to set up your pregnancy dates.</span></div></button>`);
  const care = M.empty ? [] : M.flags().filter(f => f.lv === 'care' || f.id === 'late');
  if (care.length) out.push(`<button class="note warn left" data-a="goInsights">${ic('alert', 18)}<div><b>${esc(care[0].t)}</b><br><span class="muted">Tap for details and what to discuss with a clinician.</span></div></button>`);
  dueReminders(M, T, P).forEach(r => out.push(r.a ? `<button class="note left" data-a="${r.a}">${ic(r.i, 18)}<div><b>${esc(r.t)}</b></div></button>` : `<div class="note">${ic(r.i, 18)}<div><b>${esc(r.t)}</b></div></div>`));
  if (Store.backupDue()) out.push(`<button class="note left" data-a="openData">${ic('download', 18)}<div><b>Time for a backup.</b> <span class="muted">You have unsaved changes since your last export. Backups are the only way to recover data if this device is lost.</span></div></button>`);
  if (Store.status.error === 'quota') out.push(`<div class="note bad">${ic('alert', 18)}<div><b>Storage is full.</b> New changes may not be saved. Export a backup and remove old snapshots or profiles.</div></div>`);
  else if (!Store.status.persistent) out.push(`<div class="note bad">${ic('alert', 18)}<div><b>Private browsing detected.</b> Data may be lost when you close the browser. Use a normal tab or install the app, and export backups.</div></div>`);
  return out.join('');
}

function guideCardHTML(M, T) {
  const a = M.at(T); if (!a) return '';
  const g = PHASE_COPY[a.ph], ph = PHASES[a.ph];
  return `<section class="card pad" style="--hc:${ph.c}"><div class="row sp"><h3>${ph.e} Today’s guide</h3><button class="link" data-a="goGuide">Full guide ${ic('chevR', 14)}</button></div>
    <p class="mt8"><b>${esc(g.head)}</b></p><ul class="tips mt8"><li><span>🥗</span>${esc(g.eat[0])}</li><li><span>🏃</span>${esc(g.move[0])}</li><li><span>🧠</span>${esc(g.mind[0])}</li></ul>
    <div class="btns mt12"><button class="btn sm" data-a="shareHeads">${ic('share', 16)} Share a heads-up</button></div></section>`;
}

function streakHTML(M, P) {
  const st = M.stats, B = badgeList(M, Store.db), next = B.filter(b => !b.got).sort((x, y) => (y.v / y.n) - (x.v / x.n))[0], got = B.filter(b => b.got);
  return `<section class="card pad"><div class="row sp"><div class="row"><span class="flame">${st.streak > 0 ? '🔥' : '🌱'}</span><div><b>${st.streak > 0 ? plural(st.streak, 'day') + ' streak' : 'Start a streak'}</b><div class="tiny muted">${st.loggedDays} days logged · ${st.logRate30}% of last 30</div></div></div><button class="link" data-a="openBadges">Badges ${ic('chevR', 14)}</button></div>
    ${next ? `<div class="mt12"><div class="row sp tiny"><span>${next.e} ${esc(next.t)}</span><span class="muted">${next.v}/${next.n}</span></div><div class="bar mt4"><i style="width:${Math.round(100 * next.v / next.n)}%"></i></div></div>` : ''}
    ${got.length ? `<div class="bdg mt12">${got.map(b => `<span title="${esc(b.t)}">${b.e}</span>`).join('')}</div>` : ''}</section>`;
}

Views.today = function () {
  const P = Store.active(), M = Store.model(), T = Store.today(), a = M.at(T), st = P.stage || 'cycle', cyc = st === 'cycle' || st === 'teen' || st === 'peri';
  let h = alertsHTML(M, P, T) + journeyStrip(P) + readingsTodayHTML(P, T);
  if (cyc) {
    h += heroHTML(M, T, P);
    if (!M.empty && a) h += factsHTML(M, T) + `<div class="grid2">${forecastHTML(M, T, P)}${quickLogHTML(M, T, P)}</div>` + medsHTML(T, P) + `<div class="grid2">${guideCardHTML(M, T)}${streakHTML(M, P)}</div>`;
    else h += quickLogHTML(M, T, P) + medsHTML(T, P) + streakHTML(M, P);
  } else {
    h += (st === 'preg' ? pregHero(P, T) + pregFacts(P, T) : st === 'pp' ? ppHero(P, T) : menoHero()) + quickLogHTML(M, T, P) + medsHTML(T, P) + streakHTML(M, P);
  }
  h += `<p class="tiny faint c mt8" style="padding:0 10px 6px">Lumi shares general health information based on your logs. It is not a diagnosis and does not replace your doctor.${cyc ? ' Predictions are estimates and not a contraceptive.' : ''} <button class="link" data-a="openAbout">About &amp; disclaimer</button></p>`;
  return h;
};

/* ---------- quick actions ---------- */
const todayISO = () => isoOf(Store.today());
A.qFlow = el => { const v = +el.dataset.v, iso = todayISO(), cur = (Store.active().days[iso] || {}).flow || 0; Store.setDay(iso, d => { if (cur === v) delete d.flow; else d.flow = v; }); buzz(10); };
A.periodNow = () => { const hm = nowHM(); Store.setDay(todayISO(), d => { d.flow = d.flow >= 2 ? d.flow : 3; if (!d.ft) d.ft = hm; }); buzz(14); toastUndo('Period start logged for today at ' + hm12(hm) + '. Change the time in today’s log.'); };
A.qSym = el => { const id = el.dataset.id, iso = todayISO(); Store.setDay(iso, d => { d.sym = d.sym || {}; const n = ((d.sym[id] || 0) + 1) % 4; if (n) d.sym[id] = n; else delete d.sym[id]; }); buzz(8); };
A.qMood = el => { const id = el.dataset.id, iso = todayISO(); Store.setDay(iso, d => { const m = new Set(d.moods || []); if (m.has(id)) m.delete(id); else m.add(id); d.moods = [...m]; }); buzz(8); };
A.qMedN = el => { Store.setDay(todayISO(), d => medN(d, el.dataset.id, +el.dataset.n)); buzz(10); };
A.qMedP = el => { Store.setDay(todayISO(), d => medP(d, el.dataset.id, +el.dataset.d)); buzz(10); };
A.qVit = () => openVital(todayISO());
A.qEv = () => openEvent(todayISO());
A.qMed = el => { const id = el.dataset.id, iso = todayISO(); Store.setDay(iso, d => { d.meds = d.meds || {}; if (d.meds[id]) delete d.meds[id]; else d.meds[id] = true; }); buzz(10); };
A.goCal = () => { UI.cal = 'month'; UI.calM = null; UI.tab = 'calendar'; render(); };
A.goTimeline = () => { UI.cal = 'timeline'; UI.tab = 'calendar'; render(); };
A.goInsights = () => { UI.ins = 'overview'; UI.tab = 'insights'; render(); };
A.goGuide = () => { UI.ins = 'guide'; UI.tab = 'insights'; render(); };
A.shareHeads = async () => {
  const M = Store.model(), P = Store.active(), text = IO.shareText(M, P, {});
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  toast((await copyText(text)) ? 'Heads-up copied — paste it anywhere' : 'Could not copy', { kind: 'ok' });
};
