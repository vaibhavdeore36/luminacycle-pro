/* =====================================================================
   16 · HEALTH TAB — reading plans ("blood pressure and pulse 3 times a day for 6 months"),
   today's progress, charts and history, and exports that contain READINGS ONLY.
   Readings live in profile.vit and plans in profile.plans. They are never part of the women's-health
   log exports (daily CSV, doctor report), and those never travel with the readings export.
   ===================================================================== */
UI.rdK = 'bp'; UI.rdR = 30; UI.rdN = 40; UI.rx = null;
const kindOf = k => VITS.find(v => v[0] === k) || VITS[0];
const PLAN_KINDS = ['bp', 'glu', 'pulse', 'spo2', 'temp'];
const perText = n => n === 1 ? 'once a day' : n + ' times a day';
const nowMinFor = T => { if (T !== localToday()) return null; const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const rdLatest = (P, k) => (P.vit || []).filter(v => v.k === k).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.t || '').localeCompare(a.t || ''))[0] || null;
const relDate = (iso, T) => { const n = T - dnOf(iso); return n === 0 ? 'today' : n === 1 ? 'yesterday' : fShort(dnOf(iso)); };
const valShort = r => r.k === 'bp' ? r.a + '/' + r.b : String(r.k === 'temp' ? (+tempOut(r.a).toFixed(1)) : r.a);

/* ---------- the day's circles: one per planned reading ---------- */
function slotsHTML(P, pl, T) {
  const x = Rd.slots(P, pl, isoOf(T), nowMinFor(T));
  return `<div class="rd-slots">${x.slots.map((s, i) => {
    const st = s.r ? 'done' : s.due ? 'due' : 'wait', lab = hm12(s.t);
    return `<button class="rd-s ${st}" data-a="rdSlot" data-id="${esc(pl.id)}" data-n="${i}" aria-label="${esc(lab + ': ' + (s.r ? vitText(s.r) + ', tap to edit' : s.due ? 'due, tap to log' : 'later, tap to log'))}"><span class="rd-c">${s.r ? ic('check', 22) : ''}</span><b>${esc(lab)}</b><small>${s.r ? esc(valShort(s.r)) : s.due ? 'Due' : 'Later'}</small></button>`;
  }).join('')}</div>${x.extra.length ? `<p class="tiny muted c">+ ${plural(x.extra.length, 'extra reading')} today</p>` : ''}`;
}
A.rdSlot = el => {
  const P = Store.active(), pl = (P.plans || []).find(p => p.id === el.dataset.id); if (!pl) return;
  const T = Store.today(), iso = isoOf(T), now = nowMinFor(T), s = Rd.slots(P, pl, iso, now).slots[+el.dataset.n]; if (!s) return;
  if (s.r) { openVital(iso, s.r.id); return; }
  /* a reading logged close to its planned time is stamped "now"; a late catch-up keeps the planned time (editable) */
  const t = now == null || Math.abs(now - minOf(s.t)) > 120 ? s.t : nowHM();
  openVital(iso, null, { k: pl.k, t, title: hm12(s.t) + ' reading' });
};
A.rdNow = el => openVital(todayISO(), null, { k: (el && el.dataset && el.dataset.k) || 'bp' });
A.rdEdit = el => openVital(todayISO(), el.dataset.id);

/* ---------- Today: a card for every plan that is running ---------- */
function readingsTodayHTML(P, T) {
  return (P.plans || []).filter(pl => Rd.running(pl, T)).map(pl => {
    const kk = kindOf(pl.k), pr = Rd.progress(pl, T), x = Rd.slots(P, pl, isoOf(T), nowMinFor(T)), all = x.done >= x.total, due = x.slots.filter(s => s.due).length;
    const msg = all ? '✓ All done for today' : due ? plural(due, 'reading') + ' due' + (x.next ? ' · next at ' + hm12(x.next) : '') : x.next ? 'Next reading at ' + hm12(x.next) : 'Tap a circle to log a reading';
    return `<section class="card pad rd-card"><div class="row sp"><div class="row"><span class="rd-i">${kk[2]}</span><div><b>${esc(kk[1])}</b><div class="tiny muted">${esc(perText(pl.per))} · day ${pr.day}${pr.total ? ' of ' + pr.total : ''}</div></div></div><span class="tag ${all ? 'ok' : 'grey'}">${x.done} of ${x.total} today</span></div>
      ${slotsHTML(P, pl, T)}
      <div class="row sp mt8"><span class="tiny muted">${esc(msg)}</span><button class="link" data-a="openReadings" data-k="${pl.k}">Charts ${ic('chevR', 14)}</button></div></section>`;
  }).join('');
}

/* ---------- Health tab ---------- */
function planCardHTML(P, pl, T) {
  const kk = kindOf(pl.k), pr = Rd.progress(pl, T), run = pr.state === 'on' && pl.on;
  const when = !pl.on ? 'Paused' : pr.state === 'soon' ? 'Starts in ' + plural(pr.startsIn, 'day') : pr.state === 'done' ? 'Finished · ' + plural(pr.total, 'day') : `Day ${pr.day}${pr.total ? ' of ' + pr.total + ' · ' + plural(pr.left, 'day') + ' left' : ''}`;
  const ad = pr.state === 'soon' ? null : Rd.adherence(P, pl, T);
  const targets = pl.t ? Object.keys(pl.t).map(c => { const t = pl.t[c], nm = c === 'p' ? 'pulse' : pl.k === 'bp' ? (c === 'a' ? 'upper' : 'lower') : 'value'; return (t[0] != null ? nm + ' ≥ ' + t[0] : '') + (t[0] != null && t[1] != null ? ', ' : '') + (t[1] != null ? nm + ' ≤ ' + t[1] : ''); }).join(' · ') : '';
  return `<section class="card pad rd-card"><div class="row sp"><div class="row"><span class="rd-i">${kk[2]}</span><div><b>${esc(kk[1])}</b><div class="tiny muted">${esc(perText(pl.per))} · ${esc(Rd.times(pl).map(hm12).join(', '))}</div></div></div><button class="icon-btn" data-a="planEdit" data-id="${esc(pl.id)}" aria-label="Edit ${esc(kk[1])} plan">${ic('edit', 18)}</button></div>
    ${pl.by || pl.note || targets ? `<p class="tiny muted mt8">${[pl.by ? 'From ' + esc(pl.by) : '', targets ? 'Limits: ' + esc(targets) : '', pl.note ? esc(pl.note) : ''].filter(Boolean).join(' · ')}</p>` : ''}
    <div class="row sp mt8 tiny"><span>${esc(when)}</span><span class="muted">${pl.end ? 'until ' + esc(fFull(dnOf(pl.end))) : 'no end date'}</span></div>
    ${pr.state === 'on' && pr.total ? `<div class="bar mt4"><i style="width:${Math.max(2, pr.pct)}%"></i></div>` : ''}
    ${run ? slotsHTML(P, pl, T) : ''}
    ${ad && ad.exp ? `<p class="tiny muted mt8">Logged so far: <b>${ad.got} of ${ad.exp}</b> readings (${ad.pct}%) · ${ad.full} full ${ad.full === 1 ? 'day' : 'days'}</p>` : ''}
    <div class="btns mt12"><button class="btn primary" data-a="rdNow" data-k="${pl.k}">${ic('plus', 17)} Log a reading</button><button class="btn" data-a="openReadings" data-k="${pl.k}">${ic('insights', 17)} Charts</button></div>
    ${pr.state !== 'done' ? `<button class="link mt8" data-a="planAlarms" data-id="${esc(pl.id)}">${ic('bell', 14)} Phone alarms for these times</button>` : ''}</section>`;
}
Views.health = function () {
  const P = Store.active(), T = Store.today(), plans = (P.plans || []).slice().sort((a, b) => (Rd.running(b, T) ? 1 : 0) - (Rd.running(a, T) ? 1 : 0));
  const vits = VITS.filter(v => (P.vit || []).some(r => r.k === v[0]));
  let h = '';
  if (plans.length) h += plans.map(pl => planCardHTML(P, pl, T)).join('') + `<button class="btn soft" data-a="planAdd">${ic('plus', 17)} Add another plan</button>`;
  else {
    const hint = (P.conds || []).includes('htn') ? 'You track blood pressure, so a plan may help you. ' : '';
    h += `<section class="card pad"><h3 style="margin:0 0 6px">Readings your doctor asked for</h3><p class="muted sm">${hint}For example: <b>blood pressure and pulse twice a day for a week</b>, or sugar before meals for a month. Choose any number of times a day and any length. Lumi shows each day’s progress, keeps charts, and makes a readings-only file for your doctor.</p><div class="btns mt12"><button class="btn primary" data-a="planAdd">${ic('plus', 17)} Set up a reading plan</button><button class="btn" data-a="rdNow" data-k="bp">Log one reading</button></div></section>`;
  }
  if (vits.length) {
    h += `<div class="sec-h"><h2>My readings</h2></div><section class="card list">${vits.map(v => {
      const last = rdLatest(P, v[0]), a7 = Rd.stats(Rd.range(P, v[0], isoOf(T - 6), isoOf(T)));
      const avg = a7.n > 1 ? ' · 7-day average ' + (v[0] === 'bp' ? Math.round(a7.a.avg) + '/' + Math.round(a7.b ? a7.b.avg : 0) : v[0] === 'temp' ? (+tempOut(a7.a.avg).toFixed(1)) : Math.round(a7.a.avg * 10) / 10) : '';
      return `<button class="li" data-a="openReadings" data-k="${v[0]}"><span class="li-i">${v[2]}</span><span class="li-t"><b>${esc(v[1])}</b><small>${esc(vitText(last))} · ${esc(relDate(last.d, T))}${esc(avg)}</small></span>${ic('chevR', 18)}</button>`;
    }).join('')}</section><button class="btn soft" data-a="rdNow" data-k="${UI.rdK}">${ic('plus', 17)} Add a reading</button>`;
  }
  h += `<div class="sec-h"><h2>My body</h2></div><section class="card list"><button class="li" data-a="openBody"><span class="li-i pink">${ic('users', 19)}</span><span class="li-t"><b>Weight, BMI &amp; measurements</b><small>${esc(bodyLine(P, T))}</small></span>${ic('chevR', 18)}</button></section>`;
  h += `<div class="sec-h"><h2>Share with my doctor</h2></div><section class="card list"><button class="li" data-a="openReadingsExport"><span class="li-i red">${ic('download', 19)}</span><span class="li-t"><b>Export my readings</b><small>Spreadsheet or printable report · readings only, nothing from your cycle log</small></span>${ic('chevR', 18)}</button></section>`;
  h += `<div class="sec-h"><h2>More</h2></div><section class="card list"><button class="li" data-a="openMeds"><span class="li-i violet">${ic('pill', 19)}</span><span class="li-t"><b>My medicines</b><small>${P.meds.length ? plural(P.meds.filter(m => Meds.isActive(m, T)).length, 'medicine') + ' now' : 'Add medicines, vitamins and pills'}</small></span>${ic('chevR', 18)}</button><button class="li" data-a="openLabs"><span class="li-i blue">${ic('file', 19)}</span><span class="li-t"><b>Lab results</b><small>${esc(labLine(P))}</small></span>${ic('chevR', 18)}</button><button class="li" data-a="openAlarms"><span class="li-i amber">${ic('bell', 19)}</span><span class="li-t"><b>Alarms</b><small>Medicines, water and readings, rung by your phone calendar</small></span>${ic('chevR', 18)}</button></section>`;
  h += `<p class="tiny faint c" style="padding:6px 12px">Readings are kept apart from your women’s-health log. Exporting one never includes the other. Lumi shows your numbers; only your doctor can tell you what they mean for you.</p>`;
  return h;
};
A.goHealth = () => { UI.tab = 'health'; render(); };

/* ---------- readings detail: summary, charts, time of day, history ---------- */
function openReadings(k) { UI.rdK = k || UI.rdK; UI.rdN = 40; Sheet.open({ cls: 'tall', title: kindOf(UI.rdK)[1], label: kindOf(UI.rdK)[1] + ' readings', render: readingsHTML, foot: () => `<button class="btn" data-a="rdExport">${ic('download', 17)} Export</button><button class="btn primary" data-a="rdNow" data-k="${UI.rdK}">${ic('plus', 17)} Add reading</button>` }); }
A.openReadings = el => openReadings(el && el.dataset && el.dataset.k);
A.rdRange = el => { UI.rdR = +el.dataset.v; UI.rdN = 40; const s = Sheet.top(); if (s) s.refresh(); };
A.rdMore = () => { UI.rdN += 40; const s = Sheet.top(); if (s) s.refresh(); };
A.rdExport = () => openReadingsExport([UI.rdK]);
function readingsHTML() {
  const P = Store.active(), T = Store.today(), k = UI.rdK, kk = kindOf(k), bp = k === 'bp', pl = Rd.planFor(P, k, T), span = UI.rdR;
  const d0 = span ? isoOf(T - span + 1) : '0000-01-01', rows = Rd.range(P, k, d0, isoOf(T));
  let h = `<div class="fld">${segHTML('rdRange', [[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All']], span, '')}</div>`;
  if (!rows.length) return h + emptyState(kk[2], 'No readings in this period', 'Add a reading and it will appear here with a chart.', `<button class="btn primary" data-a="rdNow" data-k="${k}">${ic('plus', 17)} Add reading</button>`);
  const st = Rd.stats(rows), un = k === 'temp' ? tempU() : kk[3], f = v => k === 'temp' ? (+tempOut(v).toFixed(1)) : Math.round(v * 10) / 10;
  h += `<div class="rd-sum">${bp ? `<div><b>${Math.round(st.a.avg)}/${st.b ? Math.round(st.b.avg) : '–'}</b><span>average (mmHg)</span></div><div><b>${st.p ? Math.round(st.p.avg) : '–'}</b><span>average pulse (bpm)</span></div>` : `<div><b>${f(st.a.avg)}</b><span>average (${esc(un)})</span></div><div><b>${f(st.a.min)}–${f(st.a.max)}</b><span>lowest–highest</span></div>`}<div><b>${st.n}</b><span>readings</span></div></div>`;
  if (bp) h += `<p class="tiny muted mt8">Lowest–highest: upper ${st.a.min}–${st.a.max}${st.b ? ', lower ' + st.b.min + '–' + st.b.max : ''}${st.p ? ', pulse ' + st.p.min + '–' + st.p.max : ''}.</p>`;
  if (pl && pl.t) { const bad = rows.filter(r => Rd.outOf(pl, r).length).length; h += `<div class="note ${bad ? 'warn' : 'info'}">${ic('info', 18)}<div>${bad ? `<b>${bad} of ${rows.length}</b> readings were outside the limits you entered (red dots on the chart).` : `All ${rows.length} readings were within the limits you entered.`} Those limits are the numbers from your doctor; Lumi only compares against them.</div></div>`; }
  const daily = rows.length > 90, ch = Rd.chartFor(rows, k, pl, Object.assign({ w: 340, h: 190, halo: 'var(--card)', daily }, span ? { x0: T - span + 1, x1: T + 1 } : {}));
  h += `<section class="card pad rd-ch"><h4>${esc(bp ? 'Blood pressure (mmHg)' : kk[1] + ' (' + un + ')')}${daily ? ' <small class="muted">daily average</small>' : ''}</h4>${bp ? `<div class="rd-leg"><span><i class="dot" style="background:#e11d48"></i>Upper (systolic)</span><span><i class="dot" style="background:#2563eb"></i>Lower (diastolic)</span></div>` : ''}${ch[0]}</section>`;
  if (ch[1]) h += `<section class="card pad rd-ch"><h4>Pulse (bpm)${daily ? ' <small class="muted">daily average</small>' : ''}</h4>${ch[1]}</section>`;
  const bs = Rd.bySlot(rows), keys = SLOT_ID.concat('none').filter(s => bs[s]);
  if (keys.length > 1) h += `<section class="card pad"><h4>By time of day</h4><table class="rd-t"><thead><tr><th></th><th>Readings</th><th>${bp ? 'Average' : 'Average'}</th>${bp ? '<th>Pulse</th>' : ''}</tr></thead><tbody>${keys.map(s => { const x = bs[s]; return `<tr><td>${s === 'none' ? 'No time' : esc(SLOT_L[s])}</td><td>${x.n}</td><td>${bp ? Math.round(x.a.avg) + '/' + (x.b ? Math.round(x.b.avg) : '–') : f(x.a.avg)}</td>${bp ? `<td>${x.p ? Math.round(x.p.avg) : '–'}</td>` : ''}</tr>`; }).join('')}</tbody></table></section>`;
  if (bp && !(pl && pl.t)) h += `<div class="note info">${ic('info', 18)}<div><b>General reference (NHS):</b> ideal blood pressure is usually between 90/60 and 120/80. High blood pressure is 140/90 or more measured at a clinic, or an average of 135/85 or more at home. Below 90/60 is low. Your own doctor’s target comes first, and only a doctor can say what a reading means for you. <span class="tiny faint">Source: NHS</span></div></div>`;
  const list = rows.slice().reverse(), shown = list.slice(0, UI.rdN);
  h += `<div class="sec-h"><h2>History</h2></div><section class="card list">${shown.map(r => `<button class="li" data-a="rdEdit" data-id="${esc(r.id)}"><span class="li-t"><b>${esc(vitText(r))}</b><small>${esc(fShort(dnOf(r.d)))}${r.t ? ' · ' + esc(hm12(r.t)) : ''}${r.n ? ' · ' + esc(r.n) : ''}</small></span>${pl && Rd.outOf(pl, r).length ? '<span class="tag bad">outside limit</span>' : ''}${ic('chevR', 16)}</button>`).join('')}</section>`;
  if (list.length > shown.length) h += `<button class="btn soft" data-a="rdMore">Show ${Math.min(40, list.length - shown.length)} more</button>`;
  return h;
}

/* ---------- plan: create / edit ---------- */
function planDraft(e) {
  const T = Store.today();
  if (!e) { const d = { k: 'bp', per: 2, start: isoOf(T), len: 7, _def: 1, on: true }; d.end = isoOf(T + 6); DEF_TIMES[2].forEach((t, i) => { d['t' + i] = t; }); return d; }
  const d = { id: e.id, k: e.k, per: e.per, start: e.start, end: e.end, on: !!e.on, by: e.by, note: e.note };
  d._def = Rd.times(e).join() === (DEF_TIMES[e.per] || []).join() ? 1 : 0; /* untouched default times follow the number of readings */
  Rd.times(e).forEach((t, i) => { d['t' + i] = t; });
  if (e.end) { const n = dnOf(e.end) - dnOf(e.start) + 1; if (PLAN_LEN.some(x => x[0] === n)) d.len = n; } else d.len = 0;
  if (e.t) { if (e.t.a) { d[e.k === 'bp' ? 'ah' : 'al'] = e.t.a[1]; if (e.k !== 'bp') d.al = e.t.a[0]; } if (e.t.b) d.bh = e.t.b[1]; if (e.t.p) { d.pl = e.t.p[0]; d.ph = e.t.p[1]; } }
  Object.keys(d).forEach(x => { if (d[x] == null) delete d[x]; });
  return d;
}
function planForm(D) {
  const bp = D.k === 'bp', kk = kindOf(D.k), per = D.per || 3, two = (a, b) => `<div class="two">${a}${b}</div>`;
  let f = D.id ? `<div class="fld"><span>Checking</span><b>${kk[2]} ${esc(kk[1])}</b></div>` : F.chips('k', 'What do you need to check?', PLAN_KINDS.map(k => [k, kindOf(k)[1], kindOf(k)[2]]), { rr: 1 });
  f += F.seg('per', 'How many times a day?', [1, 2, 3, 4, 5, 6].map(n => [n, String(n)]));
  f += `<div class="fld"><span>At what times?</span></div><div class="two">${Array.from({ length: per }, (_, i) => F.time('t' + i, 'Reading ' + (i + 1))).join('')}</div>`;
  f += F.date('start', 'Starts on', { rr: 1 }) + F.chips('len', 'For how long?', PLAN_LEN.map(x => [x[0], x[1]])) + F.date('end', 'Or pick the last day', { min: validISO(D.start) ? D.start : undefined, hint: 'Any length works: a few days, a month or longer. Leave empty if there is no end date.' });
  if (D.k !== 'temp') {
    f += `<div class="fld"><span>Limits from your doctor (optional)</span><small class="tiny faint">If your doctor gave you numbers to stay within, enter them. Lumi marks readings outside them on your charts. Leave empty if you were not given any.</small></div>`;
    f += bp ? two(F.num('ah', 'Upper (systolic): at most', { unit: 'mmHg', min: 0, max: 300 }), F.num('bh', 'Lower (diastolic): at most', { unit: 'mmHg', min: 0, max: 200 })) + two(F.num('pl', 'Pulse: at least', { unit: 'bpm', min: 0, max: 250 }), F.num('ph', 'Pulse: at most', { unit: 'bpm', min: 0, max: 250 }))
      : two(F.num('al', kk[1] + ': at least', { unit: kk[3], min: 0 }), F.num('ah', kk[1] + ': at most', { unit: kk[3], min: 0 }));
  }
  f += F.text('by', 'Prescribed by (optional)', { max: 60, ph: 'e.g. Dr Rao, City Hospital' }) + F.area('note', 'Note (optional)', { rows: 2, max: 200, ph: 'e.g. Bring this log to every visit' });
  return f + F.chk('on', 'Plan is active', 'Turn off to pause it. Your readings are kept.');
}
function openPlan(id) {
  const P = Store.active(), e = id ? (P.plans || []).find(x => x.id === id) : null; let saved = null;
  openForm({
    title: e ? 'Edit reading plan' : 'New reading plan', label: 'Reading plan', draft: planDraft(e), render: planForm, saveLabel: e ? 'Save' : 'Start plan',
    onChange: (k, D) => {
      if (k === 'k') ['al', 'ah', 'bl', 'bh', 'pl', 'ph'].forEach(x => delete D[x]);
      if (k === 'per') { const def = DEF_TIMES[D.per] || []; for (let i = 0; i < 6; i++) { if (i >= D.per) delete D['t' + i]; else if (D._def || !D['t' + i]) D['t' + i] = def[i]; } }
      if (/^t\d$/.test(k)) D._def = 0;
      if ((k === 'len' || k === 'start') && D.len != null && validISO(D.start)) { if (D.len) D.end = isoOf(dnOf(D.start) + D.len - 1); else delete D.end; }
      if (k === 'end') delete D.len;
    },
    save: D => {
      const per = D.per || 3, def = DEF_TIMES[per], at = []; for (let i = 0; i < per; i++) at.push(timeOk(D['t' + i]) || def[i]);
      if (new Set(at).size < at.length) return 'Each reading needs its own time of day.';
      if (!validISO(D.start)) return 'Choose the day the plan starts.';
      if (D.end && D.end < D.start) return 'The end date can’t be before the start date.';
      const t = {}, pair = (c, lo, hi) => { const a = D[lo], b = D[hi]; if (a != null && b != null && a > b) return false; if (a != null || b != null) t[c] = [a == null ? null : a, b == null ? null : b]; return true; };
      if (D.k !== 'temp' && !(D.k === 'bp' ? pair('a', 'al', 'ah') && pair('b', 'bl', 'bh') && pair('p', 'pl', 'ph') : pair('a', 'al', 'ah'))) return 'The lowest limit can’t be above the highest.';
      const c = cleanPlan({ id: e ? e.id : uid(), k: D.k, per, start: D.start, at, end: D.end || '', on: D.on === false ? 0 : 1, by: D.by, note: D.note, t });
      if (!c) return 'Please check the plan details.';
      if (!e && (P.plans || []).length >= 12) return 'You can keep up to 12 plans. Delete an old one first.';
      Store.mutate(e ? 'Edit plan' : 'Add plan', p => { p.plans = p.plans || []; const i = p.plans.findIndex(x => x.id === c.id); if (i >= 0) p.plans[i] = c; else p.plans.push(c); });
      saved = c; return '';
    },
    done: () => { toast(e ? 'Plan saved' : 'Plan started. Tap “Phone alarms” on its card for reminders.', { kind: 'ok', ms: 4200 }); if (saved && !e) { UI.tab = 'health'; render(); } },
    del: e ? () => Store.mutate('Delete plan', p => { p.plans = (p.plans || []).filter(x => x.id !== e.id); }) : null, delTitle: 'Delete this plan?', delText: 'Your logged readings are kept. You can undo right after.', delDone: 'Plan deleted'
  });
}
A.planAdd = () => openPlan();
A.planEdit = el => openPlan(el.dataset.id);
A.planAlarms = async el => {
  const P = Store.active(), pl = (P.plans || []).find(p => p.id === el.dataset.id); if (!pl) return;
  if (!Rd.icsEvents(pl, Store.today(), {}).length) { toast('This plan has ended, so there are no alarms to create', { kind: 'bad' }); return; }
  const v = await dialog({ title: 'Phone alarms', ok: 'Create file', text: 'This makes a calendar file with one repeating alarm for each reading time. Open it on your phone and your calendar app adds them. <b>The alarm text shows on your lock screen</b>, so choose words you are comfortable with.', fields: [{ id: 't', label: 'Alarm text', value: 'Check ' + kindOf(pl.k)[1].toLowerCase(), max: 60 }] });
  if (!v) return;
  const ev = Rd.icsEvents(pl, Store.today(), { title: (v.t || '').trim() || 'Health check' });
  if (download(`luminacycle-reading-alarms-${stamp()}.ics`, IO.ics(ev, 'Reading reminders'), 'ics')) { Store.logEvent('export', 'Reading alarms'); toast('Calendar file saved. Open it to add the alarms.', { kind: 'ok', ms: 5000 }); }
};

/* ---------- readings-only export ---------- */
function rxRange(P) {
  const T = Store.today(), rx = UI.rx; let d0, d1 = isoOf(T);
  const pls = (P.plans || []).filter(p => rx.kinds.includes(p.k));
  if (rx.span === 'plan' && pls.length) { d0 = isoOf(Math.min.apply(null, pls.map(p => dnOf(p.start)))); d1 = isoOf(Math.min(T, pls.some(p => !p.end) ? T : Math.max.apply(null, pls.map(p => dnOf(p.end))))); }
  else d0 = rx.span === 'all' ? '0000-01-01' : isoOf(T - (+rx.span || 90) + 1);
  return [d0, d1];
}
function openReadingsExport(kinds) {
  const P = Store.active(); if (!(P.vit || []).length) { toast('Log a reading first, then you can export it', { kind: 'bad' }); return; }
  const have = VITS.map(v => v[0]).filter(k => P.vit.some(v => v.k === k)), planned = have.filter(k => (P.plans || []).some(p => p.k === k));
  const ks = (kinds || (planned.length ? planned : have)).filter(k => have.includes(k));
  UI.rx = { kinds: ks.length ? ks : have, span: (P.plans || []).some(p => ks.includes(p.k)) ? 'plan' : '90', name: false, age: false, notes: true };
  Sheet.open({ cls: 'tall', title: 'Export my readings', render: rxHTML, foot: () => `<button class="btn" data-a="rxCsv">${ic('file', 17)} Spreadsheet</button><button class="btn primary" data-a="rxReport">${ic('file', 17)} Report</button>`, auto: false });
}
A.openReadingsExport = () => openReadingsExport();
function rxHTML() {
  const P = Store.active(), rx = UI.rx, have = VITS.filter(v => P.vit.some(r => r.k === v[0])), hasPlan = (P.plans || []).some(p => rx.kinds.includes(p.k));
  if (rx.span === 'plan' && !hasPlan) rx.span = '90';
  const [d0, d1] = rxRange(P), n = rx.kinds.reduce((s, k) => s + Rd.range(P, k, d0, d1).length, 0);
  return `<p class="muted sm">A file with <b>only your readings</b>. Nothing from your cycle, menopause, symptom or other health logs is included.</p>
    <div class="fld"><span>Include</span><div class="chips">${have.map(v => `<button type="button" class="chip${rx.kinds.includes(v[0]) ? ' on' : ''}" data-a="rxKind" data-k="${v[0]}"><span class="e">${v[2]}</span>${esc(v[1])}</button>`).join('')}</div></div>
    <div class="fld"><span>Period</span>${segHTML('rxSpan', (hasPlan ? [['plan', 'Plan so far']] : []).concat([['30', '30 days'], ['90', '90 days'], ['all', 'All']]), rx.span)}</div>
    <div class="note info">${ic('info', 18)}<div><b>${plural(n, 'reading')}</b>${n ? ' from ' + esc(fShort(dnOf(d0 < '1900' ? (rx.kinds.map(k => (Rd.range(P, k, d0, d1)[0] || {}).d).filter(Boolean).sort()[0] || d1) : d0))) + ' to ' + esc(fShort(dnOf(d1))) : ' in this period'}</div></div>
    <section class="card list">${toggleRow('rxOpt', 'notes', 'Include my notes on readings', 'For example “after a walk”', rx.notes)}${toggleRow('rxOpt', 'name', 'Include my name', 'Off by default', rx.name)}${toggleRow('rxOpt', 'age', 'Include my age', 'Off by default', rx.age)}</section>
    <p class="tiny faint">These files contain personal health information. Share them only with people you trust.</p>`;
}
A.rxKind = el => { const k = el.dataset.k, a = UI.rx.kinds, i = a.indexOf(k); if (i >= 0) { if (a.length > 1) a.splice(i, 1); } else a.push(k); Sheet.top().refresh(); };
A.rxSpan = el => { UI.rx.span = el.dataset.v; Sheet.top().refresh(); };
C.rxOpt = el => { UI.rx[el.dataset.k] = el.checked; };
A.rxCsv = () => {
  const P = Store.active(), [d0, d1] = rxRange(P), n = UI.rx.kinds.reduce((s, k) => s + Rd.range(P, k, d0, d1).length, 0);
  if (!n) { toast('No readings in this period', { kind: 'bad' }); return; }
  if (download(`luminacycle-readings-${stamp()}.csv`, '﻿' + IO.csvReadings(P, UI.rx.kinds, d0, d1, { notes: UI.rx.notes }), 'csv')) { Store.logEvent('export', 'Readings CSV'); toast('Readings spreadsheet saved', { kind: 'ok' }); }
};
A.rxReport = () => {
  const P = Store.active(), T = Store.today(), [d0, d1] = rxRange(P), n = UI.rx.kinds.reduce((s, k) => s + Rd.range(P, k, d0, d1).length, 0);
  if (!n) { toast('No readings in this period', { kind: 'bad' }); return; }
  const ctx = { profile: P, kinds: UI.rx.kinds, d0, d1, today: T, name: UI.rx.name ? P.name : '', age: UI.rx.age ? (Health.ageOf(P, T) || '') : '', notes: UI.rx.notes, brand: brandName() };
  const s = Sheet.open({ cls: 'tall', title: 'Readings report', body: `<p class="muted sm">Your readings only: a table, averages and charts. Print it or save it as a PDF from your browser, or download it to share.</p><iframe class="rep" id="repf" title="Readings report preview" sandbox="allow-same-origin allow-modals"></iframe>`, foot: `<button class="btn" data-a="repDl">${ic('download', 17)} Download</button><button class="btn primary" data-a="repPrint">${ic('file', 17)} Print / PDF</button>` });
  s.report = IO.readingsReportHTML(ctx); s.repName = 'luminacycle-readings-report'; s.repLabel = 'Readings report'; const f = $('#repf', s.el); if (f) f.srcdoc = IO.readingsReportHTML(Object.assign({ embed: true }, ctx));
};
