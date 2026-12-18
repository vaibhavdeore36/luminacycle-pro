/* =====================================================================
   08b · MEDICINES — full medicine list & history, add / edit with exact dose, schedule and purpose
   ===================================================================== */
const medLine = m => [m.dose, m.amt, (FQ[m.fr] || FQ.od).l.toLowerCase()].filter(Boolean).join(' · ');
function openMeds() { Sheet.open({ title: 'My medicines', label: 'Medicines', cls: 'tall', render: medsSheetHTML, foot: () => `<button class="btn soft" data-a="medScan">${ic('camera', 18)} Scan label</button><button class="btn primary" data-a="medAdd">${ic('plus', 18)} Add medicine</button>` }); }
A.openMeds = openMeds;
function medRowHTML(m, T) {
  const ad = Meds.isActive(m, T) && FQ[m.fr].n ? Meds.adherence(Store.active(), T - 6, T, T, m.id) : null;
  return `<button class="li" data-a="medEdit" data-id="${esc(m.id)}"><span class="li-i violet">${MEDKIND[m.kind][2]}</span><span class="li-t"><b>${esc(m.name)}</b><small>${esc(medLine(m))}${m.purpose ? ' · ' + esc(m.purpose) : ''}</small>${m.start || m.end ? `<small class="faint">${m.start ? 'From ' + esc(fShort(dnOf(m.start))) : ''}${m.end ? ' to ' + esc(fShort(dnOf(m.end))) : ''}</small>` : ''}</span>${ad && ad.pct != null ? `<span class="tag" title="Doses ticked in the last 7 days">${ad.pct}%</span>` : ''}${ic('chevR', 18)}</button>`;
}
function medsSheetHTML() {
  const P = Store.active(), T = Store.today();
  if (!P.meds.length) return emptyState('💊', 'No medicines yet', 'Add anything you take: prescribed medicines, vitamins, contraceptive pills, hormone therapy or herbal remedies. You keep the full history.');
  const cur = P.meds.filter(m => Meds.isActive(m, T)), past = P.meds.filter(m => !Meds.isActive(m, T));
  const grp = (t, list) => list.length ? `<div class="grp">${t}</div><div class="card list">${list.map(m => medRowHTML(m, T)).join('')}</div>` : '';
  return grp('Taking now', cur) + grp('Past & stopped', past) + '<p class="tiny faint">Tap a medicine to edit it, stop it or change its dose. Stopped medicines stay in your history. Percentages show doses ticked in the last 7 days.</p>';
}
const medDraft = (m, today) => m ? Object.assign({}, deep(m), { ingT: Meds.ingText(m), times: Meds.times(m).slice() }) : { kind: 'rx', form: 'tab', fr: 'od', food: 'any', start: today, active: true, times: FQ.od.t.slice() };
const medOnChange = (k, D) => { if (k === 'fr') D.times = (FQ[D.fr] || FQ.od).t.slice(); };
function medForm(D) {
  const n = Meds.perDay(D), pack = !!(FQ[D.fr] && FQ[D.fr].pack);
  const times = n ? `<div class="two">${Array.from({ length: Math.min(n, 6) }, (_, i) => F.time('times.' + i, n > 1 ? 'Time of dose ' + (i + 1) : 'Time')).join('')}</div>` : '';
  return `${F.text('name', 'Medicine name', { ph: 'e.g. Metformin, Yaz, Folic acid', max: 60 })}
    ${F.chips('kind', 'Type', MEDKINDS.map(k => [k[0], k[1], k[2]]))}
    <div class="two">${F.text('dose', 'Strength', { ph: 'e.g. 500 mg', max: 60 })}${F.text('amt', 'Amount each time', { ph: 'e.g. 1 tablet', max: 30 })}</div>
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
