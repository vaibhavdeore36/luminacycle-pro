/* =====================================================================
   08c · HEALTH LIFE EVENTS & READINGS — detailed, day-specific entries Lumi learns from
   ===================================================================== */
function evForm() {
  return `${F.sel('ty', 'What kind of event?', EVTYPES.map(e => [e[0], e[2] + ' ' + e[1]]))}
    ${F.text('t', 'Title (optional)', { ph: 'e.g. Fever with body ache', max: 60 })}
    ${F.area('x', 'Describe what happened', { rows: 6, max: 2000, ph: 'What happened, how you felt, what you took or did. The more detail, the better Lumi understands your patterns.' })}
    ${F.seg('sv', 'How much did it affect you?', [[0, 'Not set'], [1, 'Mild'], [2, 'Moderate'], [3, 'Severe']])}`;
}
function openEvent(iso, id) {
  const log = Store.active().days[iso] || {}, e = id ? (log.ev || []).find(x => x.id === id) : null;
  openForm({
    title: e ? 'Edit life event' : 'Add a life event', label: 'Life event', draft: e ? Object.assign({ sv: 0 }, e) : { ty: 'stress', t: '', x: '', sv: 0 }, render: evForm,
    save: D => {
      if (!(D.t || '').trim() && !(D.x || '').trim()) return 'Add a title or a few words about what happened.';
      const r = { id: e ? e.id : uid(), ty: D.ty, t: D.t || '', x: D.x || '' }; if (D.sv) r.sv = D.sv;
      Store.setDay(iso, d => { d.ev = d.ev || []; const i = d.ev.findIndex(z => z.id === r.id); if (i >= 0) d.ev[i] = r; else d.ev.push(r); }); return '';
    },
    del: e ? () => Store.setDay(iso, d => { d.ev = (d.ev || []).filter(z => z.id !== e.id); }) : null, delTitle: 'Delete this event?', delText: 'You can undo right after.', delDone: 'Event deleted'
  });
}
A.evAdd = () => openEvent(DaySheet.iso);
A.evEdit = el => openEvent(DaySheet.iso, el.dataset.id);

/* ---------- readings ---------- */
const nowHM = () => { const d = new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
/* how to measure at home: American Heart Association guidance, paraphrased */
const BP_HOW = `<details class="how"><summary>How to measure at home</summary><ul><li>Sit with your back supported and your feet flat on the floor.</li><li>Rest quietly for about 5 minutes first.</li><li>No caffeine, smoking or exercise for 30 minutes before.</li><li>Empty your bladder before you start.</li><li>Take at least two readings, 1 minute apart.</li></ul><p class="tiny faint">Source: American Heart Association. If your doctor gave you other instructions, follow those.</p></details>`;
function vitForm(D) {
  const k = D.k, def = VITS.find(v => v[0] === k) || VITS[0];
  let f = F.chips('k', 'What did you measure?', VITS.map(v => [v[0], v[1], v[2]]), { rr: 1 });
  if (k === 'bp') f += `<div class="two">${F.num('a', 'Upper (systolic)', { unit: 'mmHg', min: 40, max: 300, step: 1 })}${F.num('b', 'Lower (diastolic)', { unit: 'mmHg', min: 20, max: 200, step: 1 })}</div>${F.num('p', 'Pulse (optional)', { unit: 'bpm', min: 20, max: 250, step: 1 })}${F.chips('c', 'When was it taken? (optional)', BP_CTX, { clr: 1 })}${BP_HOW}`;
  else if (k === 'glu') f += F.num('a', 'Blood sugar', { unit: 'mg/dL', min: 10, max: 900, step: 1 }) + F.chips('c', 'When was it taken?', GLUC_CTX, { clr: 1 });
  else if (k === 'temp') f += F.num('av', 'Temperature', { unit: tempU(), step: 0.1 });
  else f += F.num('a', def[1], { unit: def[3], step: k === 'waist' ? 0.5 : 1 });
  return f + `<div class="two">${F.date('d', 'Date', { max: todayMax() })}${F.time('t', 'Time of reading')}</div>${F.text('n', 'Note (optional)', { max: 120, ph: 'e.g. after a walk' })}`;
}
/* Above 180/120: American Heart Association says re-check after about 5 minutes, call the doctor if it stays high,
   and call emergency services if there are warning signs. Lumi never decides whether something is an emergency. */
function bpAlert() {
  return dialog({ title: 'That reading is very high', cancel: false, ok: 'I understand', text: `<b>Sit quietly for 5 minutes, then measure again.</b> If it is still above 180/120, contact your doctor right away.<br><br><b>If you also have chest pain, shortness of breath, back pain, numbness, weakness, a change in vision or trouble speaking, call emergency services now (112 in India).</b><br><br><small>Source: American Heart Association. Lumi cannot tell whether this is an emergency. When in doubt, get help.</small>` });
}
function openVital(iso, id, preset) {
  const e = id ? (Store.active().vit || []).find(x => x.id === id) : null, pre = Object.assign({}, preset || {}), ttl = pre.title; delete pre.title;
  const d0 = e ? Object.assign({}, e) : Object.assign({ k: 'bp', d: iso, t: iso === isoOf(localToday()) ? nowHM() : '' }, pre);
  if (e && e.k === 'temp') d0.av = +tempOut(e.a).toFixed(1);
  let saved = null;
  openForm({
    title: e ? 'Edit reading' : ttl || 'Add a reading', label: 'Reading', draft: d0, render: vitForm,
    onChange: (k, D) => { if (k === 'k') { ['a', 'b', 'p', 'c', 'av'].forEach(x => delete D[x]); } },
    save: D => {
      const raw = { id: e ? e.id : uid(), d: D.d, k: D.k, a: D.k === 'temp' ? (isFinite(D.av) ? r2(tempIn(D.av)) : undefined) : D.a, b: D.b, p: D.p, t: D.t, c: D.c, n: D.n };
      const c = cleanVit(raw); if (!c) return D.k === 'bp' ? 'Enter both blood-pressure numbers (they look out of range or missing).' : 'Please enter a valid number.';
      if (dnOf(c.d) > Store.today()) return 'The date can’t be in the future.';
      if (!e && (Store.active().vit || []).length >= 4000) return 'You have reached the limit of 4000 readings. Export them, then delete the oldest.';
      Store.mutate(e ? 'Edit reading' : 'Add reading', p => { p.vit = p.vit || []; const i = p.vit.findIndex(x => x.id === c.id); if (i >= 0) p.vit[i] = c; else p.vit.push(c); });
      saved = c; return '';
    },
    done: () => { if (saved && Rd.veryHigh(saved)) bpAlert(); else toast('Reading saved', { kind: 'ok' }); },
    del: e ? () => Store.mutate('Delete reading', p => { p.vit = (p.vit || []).filter(x => x.id !== e.id); }) : null, delTitle: 'Delete this reading?', delDone: 'Reading deleted'
  });
}
A.vitAdd = () => openVital(DaySheet.iso || todayISO());
A.vitEdit = el => openVital(DaySheet.iso || todayISO(), el.dataset.id);
