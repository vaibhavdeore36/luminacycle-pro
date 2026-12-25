/* =====================================================================
   08b · MEDICINES — full medicine list & history, add / edit with exact dose, schedule and purpose
   ===================================================================== */
const medLine = m => [m.dose, m.amt, (FQ[m.fr] || FQ.od).l.toLowerCase()].filter(Boolean).join(' · ');
function openMeds() { Sheet.open({ title: 'My medicines', label: 'Medicines', cls: 'tall', render: medsSheetHTML, foot: () => `<button class="btn soft" data-a="medScan">${ic('camera', 18)} Scan</button><button class="btn primary" data-a="medAdd">${ic('plus', 18)} Add medicine</button>` }); }
A.openMeds = openMeds;
function medRowHTML(m, T) {
  const ad = Meds.isActive(m, T) && FQ[m.fr].n ? Meds.adherence(Store.active(), T - 6, T, T, m.id) : null;
  return `<button class="li" data-a="medEdit" data-id="${esc(m.id)}"><span class="li-i violet">${MEDKIND[m.kind][2]}</span><span class="li-t"><b>${esc(m.name)}</b><small>${esc(medLine(m))}${m.purpose ? ' · ' + esc(m.purpose) : ''}</small>${m.start || m.end ? `<small class="faint">${m.start ? 'From ' + esc(fShort(dnOf(m.start))) : ''}${m.end ? ' to ' + esc(fShort(dnOf(m.end))) : ''}</small>` : ''}</span>${ad && ad.pct != null ? `<span class="tag" title="Doses ticked in the last 7 days">${ad.pct}%</span>` : ''}${ic('chevR', 18)}</button>`;
}
function medsSheetHTML() {
  const P = Store.active(), T = Store.today(), nm = nowMinutes();
  const promo = `<section class="card pad rx-promo"><h3>Prescription from your doctor?</h3><p class="sm muted">Enter each medicine once: the strength, how many times a day and for how many days. LuminaCycle lays out every dose for the whole course, so each day you only tick a dose when you take it. Type exactly what your doctor or pharmacist wrote. LuminaCycle never suggests a dose.</p><button class="btn primary" data-a="rxAdd">${ic('plus', 18)} Add a prescription</button></section>`;
  if (!P.meds.length) return promo + emptyState('💊', 'No medicines yet', 'Add anything you take: prescribed medicines, vitamins, contraceptive pills, hormone therapy or herbal remedies. You keep the full history.');
  const groups = Meds.rxGroups(P, T), loose = P.meds.filter(m => !m.rx);
  const cur = loose.filter(m => Meds.isActive(m, T)), past = loose.filter(m => !Meds.isActive(m, T));
  const grp = (t, list) => list.length ? `<div class="grp">${t}</div><div class="card list">${list.map(m => medRowHTML(m, T)).join('')}</div>` : '';
  const rx = groups.map(g => `<div class="grp">${esc(g.name || 'Prescription')} <span class="tag ${g.live ? 'ok' : g.future ? '' : 'grey'}">${g.live ? 'Running' : g.future ? 'Starts soon' : 'Finished'}</span></div><div class="card list">${g.meds.map(m => rxRowHTML(m, P, T, nm)).join('')}</div>`).join('');
  return promo + rx + grp('Taking now', cur) + grp('Past & stopped', past) + '<p class="tiny faint">Tap a medicine to edit it, stop it or change its dose. Stopped medicines stay in your history. Percentages show doses ticked in the last 7 days.</p>';
}
/* one prescription medicine: a progress bar over the whole course */
function courseText(cr) {
  if (!cr) return '';
  const bits = [];
  if (cr.status === 'upcoming') return 'Starts ' + fShort(cr.s) + ' · ' + plural(cr.total, 'dose') + ' over ' + plural(cr.days, 'day');
  if (cr.status === 'stopped') bits.push('Stopped');
  else if (cr.status === 'done') bits.push('Finished ' + fShort(cr.e));
  else bits.push('Day ' + Math.max(cr.day, 1) + ' of ' + cr.days);
  bits.push(cr.taken + ' of ' + cr.total + ' doses taken');
  if (cr.late) bits.push(cr.late + ' late'); if (cr.missed) bits.push(cr.missed + ' missed'); if (cr.overdue) bits.push(cr.overdue + ' overdue now');
  return bits.join(' · ');
}
function rxRowHTML(m, P, T, nm) {
  const cr = Meds.course(P, m, T, nm), pct = cr && cr.total ? Math.round(100 * cr.taken / cr.total) : 0;
  return `<button class="li" data-a="medEdit" data-id="${esc(m.id)}"><span class="li-i violet">${MEDKIND[m.kind][2]}</span><span class="li-t"><b>${esc(m.name)}</b><small>${esc(medLine(m))}</small>${cr ? `<span class="rx-bar" role="img" aria-label="${pct}% of the course taken"><i style="width:${pct}%"></i></span><small>${esc(courseText(cr))}</small>` : ''}</span>${ic('chevR', 18)}</button>`;
}
/* the card at the top of a course: progress, on-time counts and a day-by-day strip */
function courseCardHTML(P, m, T) {
  const nm = nowMinutes(), cr = Meds.course(P, m, T, nm); if (!cr) return '';
  const pct = cr.total ? Math.round(100 * cr.taken / cr.total) : 0;
  let strip = '';
  if (cr.days <= 62) {
    const mm = Object.assign({}, m, { active: true }); let i = 0;
    for (let d = cr.s; d <= cr.e; d++) {
      if (!Meds.onDay(mm, d)) continue; i++;
      const st = Meds.slots(P.days[isoOf(d)] || null, m).map(x => Meds.slotState(m, x, d, T, nm));
      const c = d > T ? 'fut' : st.every(x => x === 'ontime' || x === 'taken' || x === 'early') ? 'ok' : st.every(x => x === 'ontime' || x === 'taken' || x === 'early' || x === 'late') ? 'late' : st.some(x => x === 'missed') ? 'miss' : st.some(x => x === 'overdue' || x === 'due') ? 'now' : 'fut';
      strip += `<span class="rx-d ${c}${d === T ? ' today' : ''}" title="${esc(fShort(d))}"><i>${i}</i></span>`;
    }
  }
  const stat = (n, l) => `<div><b>${n}</b><span>${l}</span></div>`;
  return `<section class="card pad rx-card"><div class="row sp"><h3 style="margin:0">Course progress</h3><span class="tag ${cr.status === 'running' ? 'ok' : 'grey'}">${cr.status === 'running' ? 'Running' : cr.status === 'upcoming' ? 'Starts soon' : cr.status === 'stopped' ? 'Stopped' : 'Finished'}</span></div>
    <span class="rx-bar big" role="img" aria-label="${pct}% of the course taken"><i style="width:${pct}%"></i></span><p class="sm mt4">${esc(courseText(cr))}</p>
    <div class="rx-sum">${stat(cr.ontime + cr.unk, 'on time or taken')}${stat(cr.late + cr.early, 'late or early')}${stat(cr.missed + cr.overdue, 'missed')}${stat(Math.max(cr.left, 0), 'still to take')}</div>
    ${strip ? `<div class="rx-strip" aria-label="Each day of the course">${strip}</div><p class="tiny faint">Green: every dose taken · amber: taken late · red: a dose missed · outlined: today.</p>` : ''}
    <p class="tiny faint">A dose counts as on time when you tick it within ${Meds.win(m) === 60 ? '1 hour' : Meds.win(m) === 120 ? '2 hours' : Meds.win(m) + ' minutes'} of its time. Ticking a past day shows “taken” without a time.</p>
    <button class="btn soft mt8" data-a="openAlarms">${ic('bell', 17)} Phone alarms for this course</button></section>`;
}
const medDraft = (m, today) => m ? Object.assign({}, deep(m), { ingT: Meds.ingText(m), times: Meds.times(m).slice() }) : { kind: 'rx', form: 'tab', fr: 'od', food: 'any', start: today, active: true, times: FQ.od.t.slice() };
const medOnChange = (k, D) => { if (k === 'fr') D.times = (FQ[D.fr] || FQ.od).t.slice(); };
/* ---------- prescription form: medicine, dose, times a day and number of days, set once ---------- */
const RXDAYS = [3, 5, 7, 10, 14, 15, 21, 30];
const rxDays = D => { const v = D.dur === 'x' ? +D.durN : +D.dur; return v >= 1 && v <= 365 ? Math.round(v) : 0; };
function rxDraft(m, g) {
  if (m) {
    const d = medDraft(m, todayMax()), n = m.start && m.end ? dnOf(m.end) - dnOf(m.start) + 1 : 0;
    if (RXDAYS.indexOf(n) >= 0) d.dur = n; else { d.dur = 'x'; d.durN = n || ''; }
    d.ot = Meds.win(m); return d;
  }
  return { kind: 'rx', form: 'tab', fr: 'tds', food: 'any', start: todayMax(), dur: 5, durN: '', ot: 60, active: true, times: FQ.tds.t.slice(), by: (g && g.by) || '', rx: g && g.rx };
}
function rxSummary(D) {
  const days = rxDays(D), n = Meds.perDay(D), s = D.start && validISO(D.start) ? dnOf(D.start) : null;
  if (!days || s == null || !n) return '';
  return `<div class="note info">${ic('info', 18)}<div><b>${plural(n * days, 'dose')}</b> over ${plural(days, 'day')}: first day ${esc(fShort(s))}, last day <b>${esc(fShort(s + days - 1))}</b>. Each dose gets its own circle on Today. You only tick it when you take it.</div></div>`;
}
function rxForm(D) {
  const n = Meds.perDay(D), times = `<div class="two">${Array.from({ length: Math.min(n, 4) }, (_, i) => F.time('times.' + i, n > 1 ? 'Time of dose ' + (i + 1) : 'Time')).join('')}</div>`;
  return `${F.text('name', 'Medicine name', { ph: 'As written on the prescription', max: 60 })}
    <div class="two">${F.text('dose', 'Medicine strength', { ph: 'As printed on the pack', max: 60 })}${F.text('amt', 'How much each time', { ph: 'As written by your doctor', max: 30 })}</div>
    ${F.sel('form', 'Form', MEDFORMS)}
    ${F.chips('fr', 'Times a day', [['od', 'Once'], ['bd', 'Twice'], ['tds', '3 times'], ['qid', '4 times']])}
    ${times}
    ${F.chips('food', 'With food?', FOOD)}
    ${F.date('start', 'First day', { rr: 1 })}
    ${F.chips('dur', 'For how many days?', RXDAYS.map(x => [x, x === 30 ? '1 month' : x + ' days']).concat([['x', 'Other']]))}
    ${D.dur === 'x' ? F.num('durN', 'Number of days', { min: 1, max: 365, step: 1, hint: 'Up to 365 days.', rr: 1 }) : ''}
    ${rxSummary(D)}
    ${F.chips('ot', 'Count a dose as on time if taken within', [[30, '30 minutes'], [60, '1 hour'], [120, '2 hours']])}
    ${F.text('by', 'Prescribed by', { ph: 'Doctor or clinic (optional)', max: 60 })}
    ${F.text('purpose', 'What is it for?', { ph: 'Optional', max: 80 })}
    ${F.area('note', 'Notes', { rows: 2, max: 300, ph: 'Instructions from your doctor, side effects…' })}`;
}
let RXLAST = null;
function rxSave(D, id, oldId) {
  const name = (D.name || '').trim(); if (!name) return 'Please enter the medicine name.';
  const days = rxDays(D); if (!days) return 'Please choose how many days.';
  if (!D.start || !validISO(D.start)) return 'Please choose the first day.';
  const n = Meds.perDay(D), def = (FQ[D.fr] || FQ.od).t, ts = [];
  for (let i = 0; i < n; i++) ts.push((D.times && D.times[i]) || def[i] || '08:00');
  const end = isoOf(dnOf(D.start) + days - 1), by = (D.by || '').trim(), rx = D.rx || 'r' + uid();
  const raw = Object.assign({}, D, { id, name, kind: D.kind || 'rx', times: ts, end, rx, rxn: (by || 'Prescription') + ' · ' + fShort(dnOf(D.start)), ot: +D.ot || 60, active: D.active !== false });
  delete raw.ingT; delete raw.dur; delete raw.durN;
  const c = cleanMed(raw); if (!c) return 'Could not save this medicine.';
  Store.mutate(oldId ? 'Edit prescription medicine' : 'Add prescription medicine', p => {
    const i = p.meds.findIndex(x => x.id === id);
    if (i >= 0) p.meds[i] = c; else if (p.meds.length < 80) p.meds.push(c); else return;
  });
  RXLAST = { rx: c.rx, by: c.by || '', saved: c.name }; return '';
}
function rxOpen(m, g) {
  const id = m ? m.id : 'm' + uid();
  openForm({
    title: m ? 'Edit prescription medicine' : 'Add prescription medicine', label: m ? 'Edit prescription medicine' : 'Add prescription medicine', draft: rxDraft(m, g),
    render: D => (m ? courseCardHTML(Store.active(), m, Store.today()) : '') + rxForm(D), onChange: medOnChange, save: D => rxSave(D, id, m && m.id),
    del: m ? () => Store.mutate('Delete medicine', p => { p.meds = p.meds.filter(x => x.id !== m.id); }) : null, delTitle: 'Delete this medicine?', delText: 'Its past ticks stay in your day logs. To keep a record, stop it instead.', delDone: 'Medicine deleted',
    done: () => { if (m || !RXLAST) return; const l = RXLAST; dialog({ title: 'Medicine added', text: '<b>' + esc(l.saved) + '</b> is saved. Add another medicine from the same prescription?', ok: 'Add another', cancel: 'Done' }).then(v => { if (v) rxOpen(null, { rx: l.rx, by: l.by }); }); }
  });
}
A.rxAdd = () => rxOpen(null, null);
function medForm(D) {
  const n = Meds.perDay(D), pack = !!(FQ[D.fr] && FQ[D.fr].pack);
  const times = n ? `<div class="two">${Array.from({ length: Math.min(n, 6) }, (_, i) => F.time('times.' + i, n > 1 ? 'Time of dose ' + (i + 1) : 'Time')).join('')}</div>` : '';
  return `${F.text('name', 'Medicine name', { ph: 'e.g. Metformin, Yaz, Folic acid', max: 60 })}
    ${F.chips('kind', 'Type', MEDKINDS.map(k => [k[0], k[1], k[2]]))}
    <div class="two">${F.text('dose', 'Medicine strength', { ph: 'As printed on the pack', max: 60 })}${F.text('amt', 'Amount each time', { ph: 'As on the label', max: 30 })}</div>
    ${F.sel('form', 'Form', MEDFORMS)}
    ${F.sel('fr', 'How often', FREQ.map(f => [f.id, f.l]), { rr: 1 })}
    ${pack ? F.date('pk', 'First pill of the current pack', { max: todayMax(), hint: 'So Lumi can show which day of the pack you are on.' }) : ''}
    ${times}
    ${F.chips('food', 'With food?', FOOD)}
    <div class="two">${F.date('start', 'Started')}${F.date('end', 'Stopped / last day', { hint: 'Leave empty if ongoing' })}</div>
    ${F.text('purpose', 'What is it for?', { ph: 'e.g. PCOS, thyroid, contraception', max: 80 })}
    ${F.text('by', 'Prescribed by', { ph: 'Doctor or clinic (optional)', max: 60 })}
    ${F.text('ingT', 'Contains (optional)', { ph: 'e.g. Levonorgestrel 0.15 mg + Ethinylestradiol 0.03 mg', max: 160, hint: 'Composition from the strip or box. Helps spot double-ups.' })}
    ${F.num('stock', 'Tablets left (optional)', { min: 0, max: 10000, step: 1 })}
    ${F.area('note', 'Notes', { rows: 2, max: 300, ph: 'Side effects, reminders…' })}
    ${F.chk('active', 'Currently taking', 'Turn off if you have stopped it. History is kept.')}`;
}
function medSave(D, id, oldId) {
  const name = (D.name || '').trim(); if (!name) return 'Please enter the medicine name.';
  if (D.start && D.end && D.end < D.start) return 'The stop date is before the start date.';
  const n = Meds.perDay(D), def = (FQ[D.fr] || FQ.od).t, ts = [];
  for (let i = 0; i < n; i++) ts.push((D.times && D.times[i]) || def[i] || '08:00');
  const raw = Object.assign({}, D, { id, name, times: ts, ing: String(D.ingT || '').trim() ? Meds.parseIng(D.ingT) : [], active: D.active !== false });
  delete raw.ingT;
  const c = cleanMed(raw); if (!c) return 'Could not save this medicine.';
  Store.mutate(oldId ? 'Edit medicine' : 'Add medicine', p => {
    const i = p.meds.findIndex(x => x.id === id);
    if (i >= 0) p.meds[i] = c; else if (p.meds.length < 80) p.meds.push(c); else return;
  });
  return '';
}
A.medAdd = () => { const id = 'm' + uid(); openForm({ title: 'Add medicine', label: 'Add medicine', draft: medDraft(null, todayMax()), render: medForm, onChange: medOnChange, save: D => medSave(D, id, null) }); };
A.medEdit = el => {
  const m = Store.active().meds.find(x => x.id === el.dataset.id); if (!m) return;
  if (m.rx && m.start && m.end) { rxOpen(m, null); return; }
  openForm({
    title: 'Edit medicine', label: 'Edit medicine', draft: medDraft(m, todayMax()),
    render: D => `${(D.active !== false && !D.end) ? `<button class="btn soft block" data-a="medChange" data-id="${esc(m.id)}">Dose changed? Start a new entry</button>` : ''}${medForm(D)}`,
    onChange: medOnChange, save: D => medSave(D, m.id, m.id), del: () => Store.mutate('Delete medicine', p => { p.meds = p.meds.filter(x => x.id !== m.id); }),
    delTitle: 'Delete this medicine?', delText: 'Its past ticks stay in your day logs. Consider stopping it instead to keep your history.', delDone: 'Medicine deleted'
  });
};
/* dose or schedule changed: end the old entry yesterday and open a fresh one starting today, so the history stays accurate */
A.medChange = el => {
  const m = Store.active().meds.find(x => x.id === el.dataset.id); if (!m) return;
  const today = todayMax(), yest = isoOf(Store.today() - 1), id = 'm' + uid(), old = m.id;
  const d0 = medDraft(m, today); d0.start = today; d0.end = ''; delete d0.stock; delete d0.pk;
  Sheet.closeAll();
  openForm({
    title: 'New dose or schedule', label: 'New dose', draft: d0, render: D => `<div class="note info">${ic('info', 18)}<div>“${esc(m.name)}” will be marked as stopped yesterday, and this new entry starts today.</div></div>${medForm(D)}`,
    saveLabel: 'Save change', onChange: medOnChange, save: D => { const e = medSave(D, id, null); if (e) return e; Store.mutate('Close previous dose', p => { const t = p.meds.find(x => x.id === old); if (t) { t.end = !t.start || t.start <= yest ? yest : t.start; t.active = false; } }); return ''; }
  });
};
