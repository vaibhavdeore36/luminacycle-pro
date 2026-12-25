/* =====================================================================
   08 · LOGGING — the day sheet (stage-, condition- and mode-aware) and the period range sheet
   ===================================================================== */
const STEP = {};
A.step = el => { const f = STEP[el.dataset.s || 'day']; if (f) { f(el.dataset.k, +el.dataset.d, el); buzz(6); } };
const DaySheet = { s: null, iso: null };
const r2 = v => Math.round(v * 100) / 100;

function openDay(iso) {
  if (!validISO(iso)) return;
  DaySheet.iso = iso;
  if (DaySheet.s && Sheet.top() === DaySheet.s) { DaySheet.s.refresh(); DaySheet.s.body.scrollTop = 0; return; }
  DaySheet.s = Sheet.open({ cls: 'tall', label: 'Daily log', title: () => dayTitle(), render: () => dayHTML(), foot: () => '<button class="btn primary" data-a="sheetClose">Done</button>', onClose: () => { DaySheet.s = null; } });
}
A.openToday = () => openDay(todayISO());
A.openDay = el => openDay(el.dataset.iso);
function dayTitle() {
  const d = dnOf(DaySheet.iso), T = Store.today();
  return `<span class="day-nav"><button class="icon-btn" data-a="dayNav" data-d="-1" aria-label="Previous day">${ic('chevL', 20)}</button><span>${esc(d === T ? 'Today' : d === T - 1 ? 'Yesterday' : d === T + 1 ? 'Tomorrow' : fShort(d))}</span><button class="icon-btn" data-a="dayNav" data-d="1" aria-label="Next day" ${d >= T + 60 ? 'disabled' : ''}>${ic('chevR', 20)}</button></span>`;
}
A.dayNav = el => { DaySheet.iso = isoOf(dnOf(DaySheet.iso) + (+el.dataset.d)); DaySheet.s.refresh(); DaySheet.s.body.scrollTop = 0; buzz(5); };
/* sections whose id starts with x_ (stage / condition / mode extras) start open the first time */
const secIsOpen = id => UI.secOpen[id] !== undefined ? !!UI.secOpen[id] : String(id).startsWith('x_');
A.secTog = el => { UI.secOpen[el.dataset.id] = !secIsOpen(el.dataset.id); const s = Sheet.top(); if (s) s.refresh(); };
UI.symAll = false; UI.bodyAll = false;
A.symAll = () => { UI.symAll = !UI.symAll; DaySheet.s && DaySheet.s.refresh(); };
A.bodyAll = () => { UI.bodyAll = !UI.bodyAll; DaySheet.s && DaySheet.s.refresh(); };

const secHTML = (id, e, title, sub, inner, n) => `<section class="card sec${secIsOpen(id) ? ' open' : ''}"><button class="sec-b" data-a="secTog" data-id="${id}" aria-expanded="${secIsOpen(id)}"><span class="sec-e">${e}</span><span class="grow"><b>${title}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${n ? `<span class="tag">${n}</span>` : ''}${ic('chevD', 18)}</button><div class="sec-c"${secIsOpen(id) ? '' : ' hidden'}>${inner}</div></section>`;
const sliderHTML = (k, label, color, val, hint) => `<div class="sl"><div class="row sp"><b class="sm">${label}</b><span class="val" data-v="${k}">${val == null ? 'not set' : val + '%'}</span></div><input class="rng${val == null ? ' unset' : ''}" type="range" min="0" max="100" step="5" value="${val == null ? 50 : val}" data-i="slide" data-c="slideC" data-k="${k}" style="--c:${color};--p:${val == null ? 50 : val}%" aria-label="${label}"><div class="row sp tiny faint"><span>${hint[0]}</span>${val != null ? `<button class="link tiny" data-a="dClear" data-k="${k}">Clear</button>` : ''}<span>${hint[1]}</span></div></div>`;
const optChips = (act, opts, cur) => `<div class="chips">${opts.map(o => `<button class="chip${cur === o[0] ? ' on' : ''}" data-a="${act}" data-v="${o[0]}">${o[2] ? `<span class="e">${o[2]}</span>` : ''}${esc(o[1])}</button>`).join('')}</div>`;

/* ---------- small field builders for the extras stored in day.x ---------- */
const SC3 = [[0, 'None'], [1, 'Mild'], [2, 'Moderate'], [3, 'Severe']];
const LOCHIA = [[0, 'None'], [1, 'Spotting'], [2, 'Light'], [3, 'Moderate'], [4, 'Heavy']];
const LOCHIA_C = [['red', 'Red'], ['pink', 'Pink'], ['brown', 'Brown'], ['yellow', 'Yellow'], ['white', 'White']];
const NSW = [[0, 'None'], [1, 'Light'], [2, 'Moderate'], [3, 'Soaking']];
const xv = (log, k) => (log.x && log.x[k]) || 0;
const xN = (log, k, label, o = {}) => `<div class="row sp"><span>${label}</span>${stepHTML(k, xv(log, k) || null, { min: 0, max: XKEYS[k][1], step: o.step || 1, unit: o.unit, scope: 'dx', empty: 'not set' })}</div>`;
const xS = (log, k, label, opts) => `<div class="fld"><span>${label}</span>${segHTML('dxS', opts, xv(log, k), `data-k="${k}"`)}</div>`;
const xT = (log, k, label, sub) => toggleRow('dxT', k, label, sub, xv(log, k));
const tempStep = () => Store.settings.units.temp === 'F';

function daySummary(P, a, d, st) {
  let l1 = '', pill = '';
  if (st === 'preg') {
    const g = Preg.ga(P.preg, d);
    if (g) { l1 = `Week ${g.w}+${g.d} · Trimester ${g.tri}`; pill = `<span class="phase-pill" style="--hc:#ec4899">🤰 ${g.left >= 0 ? plural(g.left, 'day') + ' to go' : 'Past due date'}</span>`; } else l1 = 'Add your pregnancy dates in My journey';
  } else if (st === 'pp') {
    const n = Preg.ppDays(P.pp, d); l1 = n == null ? 'Add your delivery date in My journey' : n < 0 ? 'Before your delivery date' : `Day ${n + 1} after birth`;
    if (n != null && n >= 0) pill = `<span class="phase-pill" style="--hc:#f59e0b">🍼 Week ${Math.floor(n / 7) + 1}</span>`;
  } else if (st === 'meno') l1 = 'Menopause';
  else {
    const ph = a ? PHASES[a.ph] : null;
    l1 = a ? `Cycle day ${a.cd}${a.pred ? ' (projected)' : ''}` : 'Before your first logged period';
    if (ph) pill = `<span class="phase-pill" style="--hc:${ph.c}">${ph.e} ${ph.n}</span>`;
  }
  return `<div class="day-sum"><div><b>${esc(fFull(d))}</b><div class="tiny muted">${esc(l1)}</div></div>${pill}</div>`;
}

function symBlock(P, log, tg) {
  const on = log.sym || {}, all = UI.symAll, vis = s => !INTIM_SYM.includes(s.id) && (all || on[s.id] || !s.f || s.f.some(t => tg.has(t)));
  const groups = SYM_GROUPS.map(g => { const it = SYMPTOMS.filter(s => s.g === g && vis(s)); return it.length ? `<div><div class="grp">${g}</div><div class="chips">${it.map(s => symChip(s, on[s.id] || 0, 'dSym')).join('')}</div></div>` : ''; }).join('');
  const cust = `<div><div class="grp">My symptoms</div><div class="chips">${P.custom.map(c => symChip({ id: c.id, l: c.l, e: c.e }, on[c.id] || 0, 'dSym')).join('')}<button class="chip" data-a="addCustomSym">${ic('plus', 15)} Add</button></div></div>`;
  const hid = SYMPTOMS.filter(s => !INTIM_SYM.includes(s.id) && !vis(s)).length;
  const reds = Object.keys(on).filter(id => SYM[id] && SYM[id].red && !INTIM_SYM.includes(id));
  return (reds.length ? `<div class="note bad">${ic('alert', 18)}<div><b>You logged a warning sign.</b> If it is severe, sudden or getting worse, contact your doctor or go to the nearest hospital now.</div></div>` : '') + groups + cust +
    (hid || all ? `<button class="link" data-a="symAll">${all ? 'Show fewer symptoms' : 'Show all symptoms (' + hid + ' more)'}</button>` : '');
}

function bodyBlock(P, log, st) {
  const U = Store.settings.units, F_ = U.temp === 'F';
  const f = {
    bbt: `<div class="fld"><span>Basal body temperature (${tempU()})</span><div class="row"><input class="inp" type="number" inputmode="decimal" step="0.01" min="${F_ ? 93 : 34}" max="${F_ ? 104 : 40}" placeholder="${F_ ? '97.70' : '36.50'}" value="${log.bbt != null ? (F_ ? tempOut(log.bbt).toFixed(2) : log.bbt.toFixed(2)) : ''}" data-c="dBBT"><button class="icon-btn" data-a="dClear" data-k="bbt" aria-label="Clear temperature">${ic('close', 18)}</button></div><small class="tiny faint">Measure on waking, before getting up.</small></div>`,
    mucus: `<div class="fld"><span>Cervical mucus</span>${optChips('dMucus', MUCUS.map(m => [m.id, m.l, m.e]), log.mucus)}</div>`,
    lh: `<div class="fld"><span>Ovulation (LH) test</span>${segHTML('dLH', [['', 'Not done'], ['neg', 'Negative'], ['faint', 'Faint'], ['pos', 'Positive']], log.lh || '')}</div>`,
    preg: `<div class="fld"><span>Pregnancy test</span>${segHTML('dPreg', [['', 'Not done'], ['neg', 'Negative'], ['faint', 'Faint line'], ['pos', 'Positive']], log.preg || '')}</div>`,
    wt: `<div class="fld"><span>Weight (${U.weight})</span><div class="row"><input class="inp" type="number" inputmode="decimal" step="0.1" min="20" max="400" value="${log.weight != null ? wtOut(log.weight).toFixed(1) : ''}" placeholder="–" data-c="dWeight"><button class="icon-btn" data-a="dClear" data-k="weight" aria-label="Clear weight">${ic('close', 18)}</button></div></div>`
  };
  const order = { preg: ['preg', 'wt', 'bbt'], meno: ['wt', 'bbt'] }[st] || ['bbt', 'mucus', 'lh', 'preg', 'wt'];
  const rest = ['bbt', 'mucus', 'lh', 'preg', 'wt'].filter(k => !order.includes(k));
  const lg = { bbt: log.bbt != null, mucus: !!log.mucus, lh: !!log.lh, preg: !!log.preg, wt: log.weight != null };
  const show = k => order.includes(k) || UI.bodyAll || lg[k];
  const html = ['bbt', 'mucus', 'lh', 'preg', 'wt'].filter(show).map(k => f[k]).join('');
  const more = rest.filter(k => !lg[k]).length;
  return html + (more || UI.bodyAll ? `<button class="link" data-a="bodyAll">${UI.bodyAll ? 'Show fewer' : 'More signs & tests'}</button>` : '');
}

/* ---------- medicines on the day sheet: dose circles for scheduled items, a counter for "as needed" ---------- */
function medRows(P, log, d, aN, aP) {
  const due = Meds.dueOn(P, d), dueIds = new Set(due.map(x => x.m.id)), got = id => (log.meds && log.meds[id]) || 0;
  const info = m => `<small>${esc([m.dose, m.amt].filter(Boolean).join(' · '))}${m.food && m.food !== 'any' ? ' · ' + esc((FOOD.find(f => f[0] === m.food) || [])[1] || '') : ''}</small>`;
  const T0 = Store.today(), nowM = nowMinutes();
  const STL = { ontime: 'on time', late: 'late', early: 'early', taken: 'taken', missed: 'missed', overdue: 'overdue', due: 'due now', later: '' };
  let h = due.map(x => {
    const sl = Meds.slots(log, x.m), sts = sl.map(s => Meds.slotState(x.m, s, d, T0, nowM)), cr = x.m.end ? Meds.course(P, x.m, T0, nowM) : null;
    const cnt = k => sts.filter(s => s === k).length, bits = [];
    [['ontime', 'on time'], ['late', 'late'], ['early', 'early'], ['taken', 'taken'], ['overdue', 'overdue'], ['missed', 'missed']].forEach(([k, w]) => { if (cnt(k)) bits.push(cnt(k) + ' ' + w); });
    const course = cr && cr.days ? `<small class="rx-day">${esc(x.m.rxn || 'Prescription')} · day ${Math.min(Math.max(cr.day, 1), cr.days)} of ${cr.days}</small>` : '';
    return `<div class="med-r"><div class="med-i"><b>${MEDKIND[x.m.kind][2]} ${esc(x.m.name)}</b>${info(x.m)}${course}${bits.length ? `<small class="rx-st">${esc(bits.join(' · '))}</small>` : ''}</div><div class="doses">${sl.map((s, i) => `<button type="button" class="dose ${sts[i]}${s.st ? ' on' : ''}" data-a="${aN}" data-id="${esc(x.m.id)}" data-n="${i + 1}" aria-pressed="${!!s.st}" aria-label="${esc(x.m.name)} dose ${i + 1} of ${x.n}, ${esc(s.t)}${STL[sts[i]] ? ', ' + STL[sts[i]] : ''}">${s.st ? ic('check', 16) : esc(s.t)}</button>`).join('')}</div></div>`;
  }).join('');
  P.meds.forEach(m => {
    if (m.active === false || dueIds.has(m.id)) return;
    const pk = Meds.pack(m, d), g = got(m.id);
    if (pk && !pk.active && Meds.isActive(m, d)) h += `<div class="med-r"><div class="med-i"><b>${MEDKIND[m.kind][2]} ${esc(m.name)}</b><small>Pill-free break · next pack starts in ${plural(pk.left, 'day')}</small></div></div>`;
    else if (FQ[m.fr].n === 0 && Meds.isActive(m, d)) h += `<div class="med-r"><div class="med-i"><b>${MEDKIND[m.kind][2]} ${esc(m.name)}</b>${info(m)}<small class="faint">Only when needed</small></div><div class="step"><button type="button" data-a="${aP}" data-id="${esc(m.id)}" data-d="-1" aria-label="One less">${ic('minus', 18)}</button><output>${g}</output><button type="button" data-a="${aP}" data-id="${esc(m.id)}" data-d="1" aria-label="One more">${ic('plus', 18)}</button></div></div>`;
    else if (g) h += `<div class="med-r"><div class="med-i"><b>${MEDKIND[m.kind][2]} ${esc(m.name)}</b><small>Logged today (not on schedule)</small></div><div class="doses"><button type="button" class="dose on" data-a="${aP}" data-id="${esc(m.id)}" data-d="-1" aria-label="Remove">${ic('check', 16)}</button></div></div>`;
  });
  return h;
}
function medsBlock(P, log, d) {
  if (!P.meds.length) return `<p class="muted">Add your medicines, vitamins or contraceptive pills to tick them off each day.</p><button class="btn soft" data-a="medAdd">${ic('plus', 18)} Add a medicine</button>`;
  const h = medRows(P, log, d, 'dMedN', 'dMedP') || '<p class="muted">Nothing scheduled for this day.</p>';
  return h + `<div class="row sp mt8"><button class="link" data-a="openMeds">Manage medicines</button><button class="link" data-a="medAdd">${ic('plus', 14)} Add</button></div>`;
}

/* ---------- readings (blood pressure, sugar, pulse, SpO2, temperature, waist) kept per day ---------- */
function vitText(v) {
  const u = (VITS.find(x => x[0] === v.k) || [])[3] || '';
  if (v.k === 'bp') { const cx = BP_CTX.find(c => c[0] === v.c); return `${v.a}/${v.b} mmHg${v.p ? ' · pulse ' + v.p + ' bpm' : ''}${cx ? ' · ' + cx[1].toLowerCase() : ''}`; }
  if (v.k === 'temp') return `${(Store.settings.units.temp === 'F' ? tempOut(v.a).toFixed(1) : v.a)} ${tempU()}`;
  if (v.k === 'glu') return `${v.a} mg/dL${v.c && GLUC_CTX.find(c => c[0] === v.c) ? ' · ' + GLUC_CTX.find(c => c[0] === v.c)[1].toLowerCase() : ''}`;
  return `${v.a} ${u}`;
}
function vitBlock(P, iso, tg) {
  const rows = (P.vit || []).filter(v => v.d === iso).sort((a, b) => (a.t || '').localeCompare(b.t || ''));
  const list = rows.map(v => { const k = VITS.find(x => x[0] === v.k); return `<button class="li" data-a="vitEdit" data-id="${esc(v.id)}"><span class="li-i">${k[2]}</span><span class="li-t"><b>${esc(k[1])}</b><small>${esc(vitText(v))}${v.t ? ' · ' + esc(v.t) : ''}</small></span></button>`; }).join('');
  return (list ? `<div class="card list">${list}</div>` : '<p class="muted">Blood pressure, blood sugar, pulse, oxygen, temperature or waist.</p>') + `<button class="btn soft mt8" data-a="vitAdd">${ic('plus', 18)} Add a reading</button>`;
}

/* ---------- health life events (and the free-text day note) ---------- */
function evBlock(log) {
  const ev = log.ev || [], sv = ['', 'Mild', 'Moderate', 'Severe'];
  const list = ev.map(e => { const t = EVT[e.ty] || EVT.other || ['other', 'Other', '📌']; return `<button class="li" data-a="evEdit" data-id="${esc(e.id)}"><span class="li-i">${t[2]}</span><span class="li-t"><b>${esc(e.t || t[1])}</b><small>${esc(t[1])}${e.sv ? ' · ' + sv[e.sv] : ''}${e.x ? ' — ' + esc(e.x.slice(0, 70)) + (e.x.length > 70 ? '…' : '') : ''}</small></span></button>`; }).join('');
  return `<p class="muted tiny">Fever, travel, stress, a new medicine, a doctor visit — anything that may affect your body. Lumi reads these to understand your patterns.</p>${list ? `<div class="card list">${list}</div>` : ''}
    <button class="btn soft" data-a="evAdd" ${ev.length >= 12 ? 'disabled' : ''}>${ic('plus', 18)} Add a life event</button>
    <div class="fld"><span>Day notes</span><textarea class="inp" rows="3" maxlength="2000" placeholder="How was your day?" aria-label="Notes for this day" data-c="dNote">${esc(log.note || '')}</textarea></div>`;
}

function dayHTML() {
  const iso = DaySheet.iso, d = dnOf(iso), P = Store.active(), M = Store.model(), T = Store.today(), log = P.days[iso] || {}, a = M.at(d), fut = d > T;
  const st = P.stage || 'cycle', tg = Health.tagsOf(P, d), md = P.modes || {};
  let h = daySummary(P, a, d, st);
  if (fut) {
    if (st === 'cycle' || st === 'teen' || st === 'peri') {
      const c = a && M.curves(d), f = a && M.forecast(d), ph = a ? PHASES[a.ph] : null;
      h += `<div class="card pad"><h3>Forecast</h3>${a ? `<div class="gauges mt12">${[['energy', 'Energy', '#34d399'], ['desire', 'Desire', '#f472b6'], ['sens', 'Sensitivity', '#fbbf24']].map(g => `<div class="gcell">${gaugeSVG(c[g[0]], g[2], 78, g[1], 'predicted')}</div>`).join('')}</div>
        <dl class="kv mt12"><dt>Fertility</dt><dd>${a.fl.l}</dd><dt>Phase</dt><dd>${ph.n}</dd>${a.dtp <= 1 || a.cd === 1 ? '<dt>Period</dt><dd>Expected around here</dd>' : ''}</dl>
        ${f && f.n >= 2 && (f.syms.length || f.moods.length) ? `<div class="chips mt12">${f.syms.slice(0, 6).map(s => { const i = symInfo(s.id, P); return `<span class="chip ro"><span class="e">${i.e}</span>${esc(i.l)} <small class="faint">${Math.round(s.p * 100)}%</small></span>`; }).join('')}</div>` : ''}` : '<p class="muted mt8">Log a period to see forecasts.</p>'}</div>`;
    }
    const dueF = Meds.dueOn(P, d);
    if (dueF.length) h += `<div class="card pad"><h3>Medicines planned</h3><div class="chips mt8">${dueF.map(x => `<span class="chip ro"><span class="e">${MEDKIND[x.m.kind][2]}</span>${esc(x.m.name)}${x.n > 1 ? ' ×' + x.n : ''}</span>`).join('')}</div></div>`;
    return h + `<div class="note info">${ic('info', 18)}<div>Future days can’t be logged yet.${a && (st === 'cycle' || st === 'teen' || st === 'peri') ? ` Forecasts are estimates (± ${M.curves(d).margin} days at this distance).` : ''}</div></div>`;
  }
  /* --- flow (wording follows the life stage) --- */
  const fT = { preg: ['Bleeding or spotting', 'Any bleeding in pregnancy: tell your doctor'], pp: ['Bleeding & periods', 'Lochia now, periods when they return'], meno: ['Any bleeding', 'Bleeding after menopause should be checked'] }[st] || ['Period & flow', a && a.inP ? 'Period day ' + a.cd : 'Log bleeding or spotting'];
  let flowIn = '';
  if (st === 'pp') flowIn += xS(log, 'lochia', 'Bleeding after birth (lochia)', LOCHIA) + `<div class="fld"><span>Colour</span><div class="chips">${LOCHIA_C.map(c => `<button class="chip${log.lc === c[0] ? ' on' : ''}" data-a="dLc" data-v="${c[0]}">${c[1]}</button>`).join('')}</div></div><div class="grp">Period (once it returns)</div>`;
  flowIn += `${optChips('dFlow', [0, 1, 2, 3, 4, 5].map(v => [v, FLOW[v]]), log.flow || 0)}
    ${log.flow ? `<div class="row sp mt4"><span>Pads or tampons used</span>${stepHTML('pads', log.pads || 0, { min: 0, max: 40, step: 1, unit: 'pads / tampons' })}</div>
    <div class="fld"><span>Clots</span>${segHTML('dClot', [[0, 'None'], [1, 'Small'], [2, 'Large (> 2.5 cm)']], log.clots || 0)}</div>` : ''}`;
  if (a && a.cd === 1 && !a.b.predicted && log.flow >= 2 && st !== 'preg' && st !== 'meno') flowIn += `<div class="fld"><span>What time did it start? <small class="faint">(optional)</small></span><div class="row" style="gap:8px;flex-wrap:wrap"><input class="inp sm" style="width:auto" type="time" value="${esc(log.ft || '')}" data-c="dFt" aria-label="Time the period started">${d === T ? `<button type="button" class="chip" data-a="dFtNow">${ic('clock', 14)} Now</button>` : ''}${log.ft ? '<button type="button" class="link" data-a="dFtClear">Clear</button>' : ''}</div><small class="tiny faint">Periods can start late in the evening or at night. With a start time, today’s cycle day counts from that moment and your cycle length is shown in days and hours.</small></div>`;
  if ((st === 'preg' || st === 'meno') && (log.flow || log.pads)) flowIn += `<div class="note bad">${ic('alert', 18)}<div>${st === 'preg' ? 'Bleeding in pregnancy is not always serious, but get advice from your doctor or maternity unit. If it is heavy, or comes with pain or dizziness, get urgent medical help.' : 'Any bleeding after menopause, even a small amount or only once, should be checked by a doctor.'} <small class="faint">Source: NHS</small></div></div>`;
  h += secHTML('flow', '🩸', fT[0], fT[1], flowIn, log.flow ? FLOW[log.flow] : (log.x && log.x.lochia ? LOCHIA[log.x.lochia][1] : ''));
  h += secHTML('sym', '🤒', 'Symptoms', 'Tap to cycle mild → moderate → severe', symBlock(P, log, tg), log.sym ? Object.keys(log.sym).length : 0);
  h += secHTML('mood', '😊', 'Mood', 'Pick any that fit', `<div class="chips">${MOODS.map(m => `<button class="chip${log.moods && log.moods.includes(m.id) ? ' on' : ''}" data-a="dMood" data-id="${m.id}"><span class="e">${m.e}</span>${m.l}</button>`).join('')}</div>`, log.moods ? log.moods.length : 0);
  /* --- how you feel --- */
  const feel = sliderHTML('energy', 'Energy', '#34d399', log.energy, ['Drained', 'Energised']) + sliderHTML('sens', 'Sensitivity', '#fbbf24', log.sens, ['Calm', 'Very sensitive']) +
    `<div class="fld"><span>Overall wellbeing</span><div class="chips">${['😫', '😕', '😐', '🙂', '😄'].map((e, i) => `<button class="chip${xv(log, 'wellb') === i + 1 ? ' on' : ''}" data-a="dxS" data-k="wellb" data-v="${xv(log, 'wellb') === i + 1 ? 0 : i + 1}" aria-label="Wellbeing ${i + 1} of 5"><span class="e">${e}</span></button>`).join('')}</div></div>` + xN(log, 'pain', 'Pain (0–10)') + xN(log, 'stress', 'Stress (0–10)');
  h += secHTML('feel', '🎚️', 'How you feel', 'Teaches your personal forecast', feel, ['energy', 'sens'].filter(k => isNum(log[k])).length + (xv(log, 'wellb') ? 1 : 0) + (xv(log, 'pain') ? 1 : 0) + (xv(log, 'stress') ? 1 : 0));
  /* --- fertility & body signs: always available --- */
  h += secHTML('body', '🌡️', st === 'preg' || st === 'meno' ? 'Body signs & tests' : 'Fertility & body signs', 'Temperature, mucus, ovulation & pregnancy tests, weight', bodyBlock(P, log, st), ['bbt', 'mucus', 'lh', 'preg', 'weight'].filter(k => log[k] != null).length);
  /* --- extras by stage, mode and condition --- */
  if (st === 'preg') {
    const g = Preg.ga(P.preg, d);
    h += secHTML('x_preg', '🤰', 'Pregnancy log', g ? `Week ${g.w}+${g.d}` : 'Baby movements', (g ? '' : `<div class="note info">${ic('info', 18)}<div>Add your last period or due date in <button class="link" data-a="openJourney">My journey</button> to see your week.</div></div>`) +
      `<div class="note warn">${ic('info', 18)}<div>There is no “normal” number of movements. Get to know your baby’s usual pattern. If movements slow down, stop or change, contact your doctor, midwife or maternity unit straight away. Don’t wait until the next day. <small class="faint">Source: NHS</small></div></div>` + xN(log, 'kick', 'Movements counted (optional)', { unit: 'movements' }) + xN(log, 'kickMin', '…over how many minutes', { step: 5, unit: 'min' }), xv(log, 'kick') || '');
  }
  if (st === 'peri' || st === 'meno') h += secHTML('x_peri', '🍂', st === 'meno' ? 'Menopause log' : 'Midlife log', 'Hot flushes and night sweats', xN(log, 'hotN', 'Hot flushes today', { unit: 'times' }) + xS(log, 'nsw', 'Night sweats last night', NSW), xv(log, 'hotN') || '');
  h += condSections(P, log, iso);
  if (md.contra) h += secHTML('x_contra', '🛡️', 'Contraception', (CONTRA.find(c => c.id === md.contra.m) || {}).l || '', ecRelevant(P, d) ? xT(log, 'ec', 'Took emergency contraception today') : '<p class="muted">Your method is on file. Log pills under Medicines.</p>', xv(log, 'ec') ? '✓' : '');
  if (md.delay) { const dl = md.delay, left = validISO(dl.to) ? dnOf(dl.to) - d : null; h += secHTML('x_delay', '⏳', 'Period delay', dl.med || 'Delay course', `<p class="muted">${validISO(dl.from) ? 'From ' + esc(fShort(dnOf(dl.from))) : ''}${validISO(dl.to) ? ' to ' + esc(fShort(dnOf(dl.to))) : ''}${left != null ? (left >= 0 ? ` · ${plural(left + 1, 'day')} left including today` : ' · course has ended') : ''}</p><p class="tiny faint">Log each dose in Medicines below. Follow the prescription label or your doctor’s advice.</p>`, ''); }
  if (md.bf) h += secHTML('x_bf', '🤱', 'Breastfeeding', 'Feeds today', xN(log, 'bf', 'Feeds today', { unit: 'feeds' }), xv(log, 'bf') || '');
  h += secHTML('meds', '💊', 'Medicines', P.meds.length ? 'Tick off each dose' : 'Add what you take', medsBlock(P, log, d), log.meds ? Object.keys(log.meds).length : 0);
  h += secHTML('vit', '🩺', 'Readings', 'Blood pressure, sugar, pulse…', vitBlock(P, iso, tg), (P.vit || []).filter(v => v.d === iso).length);
  if (Store.active().track.intimacy !== false) h += secHTML('sex', '💞', 'Intimacy', 'Private to this device', intimBlock(P, log), log.sex || isNum(log.desire) ? '✓' : '');
  const life = `<div class="row sp"><span>Sleep (hours)</span>${stepHTML('sleepH', log.sleepH, { min: 0, max: 24, step: 0.5, unit: 'hours', empty: 'not set' })}</div>
    <div class="fld"><span>Sleep quality</span><div class="chips">${['😫', '😕', '😐', '🙂', '😴'].map((e, i) => `<button class="chip${log.sleepQ === i + 1 ? ' on' : ''}" data-a="dSleepQ" data-v="${i + 1}" aria-label="Sleep quality ${i + 1} of 5"><span class="e">${e}</span></button>`).join('')}</div></div>
    ${waterBlock(log)}
    <div class="fld"><span>Exercise</span><div class="chips">${EXTYPES.map(x => `<button class="chip${log.exType === x.id ? ' on' : ''}" data-a="dEx" data-id="${x.id}"><span class="e">${x.e}</span>${x.l}</button>`).join('')}</div></div>
    ${log.exType ? `<div class="row sp"><span>Time</span>${stepHTML('exMin', log.exMin || 0, { min: 0, max: 720, step: 5, unit: 'minutes' })}</div><div class="fld"><span>How hard did it feel?</span>${segHTML('dExI', [[0, 'Not set']].concat(EXINT), log.exInt || 0)}</div>` : ''}
    ${intakeGroup(log, 'caf', st, P)}${intakeGroup(log, 'drk', st, P)}${intakeGroup(log, 'tbc', st, P)}`;
  h += secHTML('life', '🌙', 'Sleep, water & habits', 'Hours, mL and amounts', life, [log.sleepH != null, log.waterMl, log.exType, log.caf, log.drk, log.tbc, xv(log, 'caff'), xv(log, 'alc'), xv(log, 'tob')].filter(Boolean).length);
  h += secHTML('note', '📝', 'Health life events', 'Describe your day — Lumi learns from it', evBlock(log), (log.ev ? log.ev.length : 0) + (log.note ? 1 : 0));
  if (Object.keys(log).length > 1 || (P.vit || []).some(v => v.d === iso)) h += `<button class="btn ghost sm" data-a="dWipe" style="align-self:center;color:var(--bad)">${ic('trash', 16)} Clear everything for this day</button>`;
  return h;
}

/* ---------- handlers (all write through Store.setDay, which sanitises) ---------- */
const dset = fn => { Store.setDay(DaySheet.iso, fn); };
const dquiet = fn => { Store.setDay(DaySheet.iso, fn, { silent: true }); UI.dirty = true; renderTop(); };   // text fields: don't rebuild the sheet mid-tap
STEP.day = (k, delta, el) => {
  const min = +el.dataset.min, max = +el.dataset.max, def = { sleepH: 7.5, pads: 1, exMin: 30 }[k];
  dset(d => { const cur = d[k]; let n = cur == null ? (def != null ? def : min) : r2(cur + delta); n = clamp(n, min, max); if (n <= min && k !== 'sleepH') delete d[k]; else d[k] = n; });
};
STEP.dx = (k, delta, el) => { const mx = +el.dataset.max; dset(d => { d.x = d.x || {}; const n = clamp((d.x[k] || 0) + delta, 0, mx); if (n) d.x[k] = n; else delete d.x[k]; }); };
A.dxS = el => { const k = el.dataset.k, v = +el.dataset.v; dset(d => { d.x = d.x || {}; if (v) d.x[k] = v; else delete d.x[k]; }); buzz(6); };
C.dxT = el => { const k = el.dataset.k, on = el.checked; dset(d => { d.x = d.x || {}; if (on) d.x[k] = 1; else delete d.x[k]; }); };
A.dLc = el => { const v = el.dataset.v; dset(d => { if (d.lc === v) delete d.lc; else d.lc = v; }); };
A.dFlow = el => { const v = +el.dataset.v; dset(d => { if (!v) { delete d.flow; delete d.pads; delete d.clots; delete d.ft; } else { d.flow = v; if (v < 2) delete d.ft; } }); buzz(8); };
C.dFt = el => { const v = timeOk(el.value); dset(d => { if (v) d.ft = v; else delete d.ft; }); };
A.dFtNow = () => { dset(d => { d.ft = nowHM(); }); buzz(8); };
A.dFtClear = () => { dset(d => { delete d.ft; }); buzz(6); };
A.dClot = el => { const v = +el.dataset.v; dset(d => { if (v) d.clots = v; else delete d.clots; }); };
A.dSym = el => { const id = el.dataset.id; dset(d => { d.sym = d.sym || {}; const n = ((d.sym[id] || 0) + 1) % 4; if (n) d.sym[id] = n; else delete d.sym[id]; }); buzz(8); };
A.dMood = el => { const id = el.dataset.id; dset(d => { const m = new Set(d.moods || []); if (m.has(id)) m.delete(id); else m.add(id); d.moods = [...m]; }); buzz(8); };
A.dMucus = el => { const v = el.dataset.v; dset(d => { if (d.mucus === v) delete d.mucus; else d.mucus = v; }); };
A.dLH = el => { const v = el.dataset.v; dset(d => { if (v) d.lh = v; else delete d.lh; }); };
A.dPreg = el => { const v = el.dataset.v; dset(d => { if (v) d.preg = v; else delete d.preg; }); };
A.dSex = el => { const v = el.dataset.v; dset(d => { if (v) d.sex = v; else delete d.sex; }); };
const nowMinutes = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
/* tick or untick dose number n (1-based) of a medicine; hm is the time it was ticked ("*" when unknown, as for a past day) */
const medN = (d, id, n, hm) => {
  d.meds = d.meds || {}; d.mtk = d.mtk || {};
  let tk = d.mtk[id]; const cnt = d.meds[id] || 0;
  if (!tk) { tk = []; for (let i = 0; i < Math.max(cnt, n); i++) tk[i] = i < cnt ? '*' : ''; }
  while (tk.length < n) tk.push('');
  tk[n - 1] = tk[n - 1] ? '' : (hm || '*');
  while (tk.length && !tk[tk.length - 1]) tk.pop();
  const c = tk.filter(Boolean).length;
  if (c > 0) { d.meds[id] = c; d.mtk[id] = tk; } else { delete d.meds[id]; delete d.mtk[id]; }
  if (!hasKeys(d.mtk)) delete d.mtk;
};
const medP = (d, id, dl) => { d.meds = d.meds || {}; const nn = clamp((d.meds[id] || 0) + dl, 0, 12); if (nn > 0) d.meds[id] = nn; else delete d.meds[id]; };
A.dMedN = el => { const hm = DaySheet.iso === isoOf(Store.today()) ? nowHM() : '*'; dset(d => medN(d, el.dataset.id, +el.dataset.n, hm)); buzz(10); };
A.dMedP = el => { dset(d => medP(d, el.dataset.id, +el.dataset.d)); buzz(10); };
A.dSleepQ = el => { const v = +el.dataset.v; dset(d => { if (d.sleepQ === v) delete d.sleepQ; else d.sleepQ = v; }); };
A.dEx = el => { const id = el.dataset.id; dset(d => { if (d.exType === id) { delete d.exType; delete d.exMin; } else { d.exType = id; if (!d.exMin) d.exMin = 30; } }); };
A.dClear = el => { const k = el.dataset.k; dset(d => { delete d[k]; }); };
INP.slide = el => { const v = +el.value, row = el.closest('.sl'); el.style.setProperty('--p', v + '%'); el.classList.remove('unset'); const o = $('.val', row); if (o) o.textContent = v + '%'; };
C.slideC = el => { const k = el.dataset.k, v = +el.value; dquiet(d => { d[k] = v; }); const sl = el.closest('.sl'); if (sl && !$('[data-a=dClear]', sl)) { const r = $('.row.tiny', sl); if (r) { const b = document.createElement('button'); b.className = 'link tiny'; b.dataset.a = 'dClear'; b.dataset.k = k; b.textContent = 'Clear'; r.insertBefore(b, r.lastElementChild); } } };
C.dBBT = el => { const raw = parseFloat(String(el.value).replace(',', '.')); dquiet(d => { if (!isFinite(raw)) { delete d.bbt; return; } const c = r2(tempIn(raw)); if (c >= 34 && c <= 40) d.bbt = c; else { delete d.bbt; toast('That temperature looks out of range', { kind: 'bad' }); } }); };
C.dWeight = el => { const raw = parseFloat(String(el.value).replace(',', '.')); dquiet(d => { if (!isFinite(raw)) { delete d.weight; return; } const k = Math.round(wtIn(raw) * 10) / 10; if (k >= 20 && k <= 400) d.weight = k; else delete d.weight; }); };
C.dNote = el => { const v = el.value; dquiet(d => { if (v.trim()) d.note = v; else delete d.note; }); };
A.dWipe = async () => {
  if (!(await confirmDlg('Clear this day?', 'Everything logged for ' + esc(fShort(dnOf(DaySheet.iso))) + ' will be removed. You can undo right after.', 'Clear', true))) return;
  Store.mutate('Clear day', p => { delete p.days[DaySheet.iso]; p.vit = (p.vit || []).filter(v => v.d !== DaySheet.iso); }); toastUndo('Day cleared');
};
A.addCustomSym = async () => {
  const v = await dialog({ title: 'New symptom', text: 'Add something you want to track.', ok: 'Add', fields: [{ id: 'l', label: 'Name', ph: 'e.g. Jaw tension', max: 30 }, { id: 'e', label: 'Emoji (optional)', ph: '🔹', max: 4 }], validate: x => x.l.trim() ? '' : 'Please enter a name.' });
  if (!v) return;
  const id = 'c' + uid(); Store.mutate('Add symptom', p => { if (p.custom.length < 40) p.custom.push({ id, l: cleanStr(v.l, 30).trim(), e: cleanStr(v.e, 4).trim() || '🔹' }); });
  dset(d => { d.sym = d.sym || {}; d.sym[id] = 1; });
};

/* ---------- add a period (date range) ---------- */
const RG = { s: '', e: '', flow: 3 };
function openRange(s, e) {
  const T = Store.today(), M = Store.model();
  RG.e = e || isoOf(T); RG.s = s || isoOf(Math.max(0, T - Math.max(0, Store.active().periodLen - 1))); RG.flow = 3;
  Sheet.open({ title: 'Add a period', render: rangeHTML, foot: () => `<button class="btn ghost" data-a="sheetClose">Cancel</button><button class="btn primary" data-a="rangeSave" ${rangeErr() ? 'disabled' : ''}>Save period</button>`, auto: false });
}
A.openRange = () => openRange();
function rangeErr() {
  const T = Store.today();
  if (!validISO(RG.s) || !validISO(RG.e)) return 'Choose both dates.';
  const s = dnOf(RG.s), e = dnOf(RG.e);
  if (e < s) return 'The end date is before the start date.';
  if (e > T) return 'Dates can’t be in the future.';
  if (e - s + 1 > 14) return 'A period longer than 14 days can’t be added here — log those days individually.';
  return '';
}
function rangeHTML() {
  const T = isoOf(Store.today()), err = rangeErr(), n = !err ? dnOf(RG.e) - dnOf(RG.s) + 1 : 0, P = Store.active();
  let overlap = 0; if (!err) for (let d = dnOf(RG.s); d <= dnOf(RG.e); d++) { const l = P.days[isoOf(d)]; if (l && l.flow) overlap++; }
  return `<p class="muted">Pick the first and last day of bleeding. You can refine each day’s flow afterwards.</p>
    <div class="two"><label class="fld"><span>First day</span><input class="inp" type="date" max="${T}" value="${esc(RG.s)}" data-c="rangeF" data-k="s"></label><label class="fld"><span>Last day</span><input class="inp" type="date" max="${T}" value="${esc(RG.e)}" data-c="rangeF" data-k="e"></label></div>
    <div class="fld"><span>Typical flow</span>${segHTML('rangeFlow', [[2, 'Light'], [3, 'Medium'], [4, 'Heavy']], RG.flow)}</div>
    ${err ? `<div class="note bad">${ic('alert', 18)}<div>${esc(err)}</div></div>` : `<div class="note ok">${ic('check', 18)}<div><b>${plural(n, 'day')}</b> · ${esc(fShort(dnOf(RG.s)))} → ${esc(fShort(dnOf(RG.e)))}${overlap ? ` · ${overlap} already logged (flow will be kept if higher)` : ''}</div></div>`}`;
}
C.rangeF = el => { RG[el.dataset.k] = el.value; const s = Sheet.top(); if (s) s.refresh(); };
A.rangeFlow = el => { RG.flow = +el.dataset.v; const s = Sheet.top(); if (s) s.refresh(); };
A.rangeSave = () => {
  if (rangeErr()) return; const s = dnOf(RG.s), e = dnOf(RG.e), fl = RG.flow;
  Store.mutate('Add period', p => { const ctx = Store.ctxOf(p); for (let d = s; d <= e; d++) { const k = isoOf(d), cur = p.days[k] ? deep(p.days[k]) : {}; cur.flow = Math.max(cur.flow || 0, fl); cur.ts = Date.now(); const c = cleanDay(cur, ctx); if (c) p.days[k] = c; } });
  Sheet.closeAll(); buzz(14); toastUndo('Period added (' + plural(e - s + 1, 'day') + ')');
};
