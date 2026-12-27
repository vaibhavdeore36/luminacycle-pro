/* =====================================================================
   14b · CARE CALENDAR SCREENS
   Check-ups, screenings and vaccines that official health services usually offer for her age, country and
   stage (pregnancy / after birth). She ticks them off herself; nothing is sent anywhere. Reminders are a
   calendar file she saves and opens in her own calendar app. Rules and sources live in 02v-care.js.
   ===================================================================== */
const careState = () => Store.settings.care || { done: {}, hide: [], pick: {} };
const careSave = patch => { Store.setSettings({ care: Care.clean(Object.assign({}, careState(), patch)) }); };
function careCtx() {
  const P = Store.active(), T = Store.today(), st = P.stage || 'cycle';
  return { cc: Locale.cc(), age: Health.ageOf(P, T), dobN: P.dob && validISO(P.dob) ? dnOf(P.dob) : null, T, stage: st,
    ga: st === 'preg' && P.preg ? Health.Preg.ga(P.preg, T) : null, born: st === 'pp' && P.pp && validISO(P.pp.date) ? dnOf(P.pp.date) : null };
}
const carePlan = () => { const ctx = careCtx(); return { ctx, plan: Care.plan(ctx, careState()) }; };
const careYear = d => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' });
/* how many checks need her now: used by the More tab row */
function careCount() { try { return Care.counts(carePlan().plan); } catch (e) { return { now: 0, soon: 0 }; } }

const CARE_TAG = { now: ['warn', 'Due now'], late: ['warn', 'Time has passed'], soon: ['info', 'Coming up'], later: ['', 'Later'], info: ['', 'Good to know'], done: ['ok', 'Done'] };

function careItemHTML(i) {
  const tg = CARE_TAG[i.st] || ['', ''];
  const win = i.win ? `<div class="tiny mt4"><b>Best time:</b> ${esc(fShort(i.win[0]))} to ${esc(fShort(i.win[1]))}</div>` : '';
  const marks = i.marks && i.marks.length ? `<div class="care-marks mt8">${i.marks.map(d => `<span class="chip mark">${ic('check', 14)} ${esc(careYear(dnOf(d)))}<button type="button" class="care-x" data-a="careUnmark" data-id="${esc(i.id)}" data-d="${esc(d)}" aria-label="Remove ${esc(careYear(dnOf(d)))}">${ic('close', 14)}</button></span>`).join('')}</div>` : '';
  const pickRow = i.opts ? `<div class="row sp mt8"><span class="tiny muted">${i.pk ? 'Your test: <b>' + esc((i.opts.find(o => o.k === i.pk) || { l: '' }).l) + '</b>' : 'The repeat time depends on the test type.'}</span><button class="btn sm ghost" data-a="carePick" data-id="${esc(i.id)}">${i.pk ? 'Change' : 'Choose test'}</button></div>` : '';
  const act = i.st === 'info' ? '' : `<button class="btn sm ${i.st === 'done' ? '' : 'primary'}" data-a="careDone" data-id="${esc(i.id)}">${i.st === 'done' ? 'Add a date' : 'Mark done'}</button>`;
  const hid = i.st === 'info' ? '' : `<button class="btn sm ghost" data-a="careHide" data-id="${esc(i.id)}">Not for me</button>`;
  return `<section class="card pad care-it st-${esc(i.st)}" data-id="${esc(i.id)}"><div class="tiny muted">${esc(i.grp)}</div>
    <div class="row sp mt4" style="align-items:flex-start"><h3 class="care-t">${esc(i.t)}</h3>${tg[1] ? `<span class="tag ${tg[0]}">${esc(tg[1])}</span>` : ''}</div>
    ${i.when ? `<div class="tiny mt4"><b>${esc(i.when)}</b></div>` : ''}${win}
    ${i.what ? `<p class="sm mt8">${esc(i.what)}</p>` : ''}
    ${i.msg ? `<p class="sm mt8 care-msg">${esc(i.msg)}</p>` : ''}
    ${pickRow}${marks}
    ${act || hid ? `<div class="btns mt12">${act}${hid}</div>` : ''}
    ${i.src && i.src.length ? `<div class="tiny faint mt8">${i.src.map(s => '🔗 ' + esc(s.t)).join('<br>')}</div>` : ''}</section>`;
}

function careHTML() {
  const { ctx, plan } = carePlan(), st = careState(), cn = COUNTRY_INFO[ctx.cc] || COUNTRY_INFO.IN;
  const by = k => plan.items.filter(i => k.includes(i.st));
  const sec = (title, list) => list.length ? `<div class="sec-h"><h2>${esc(title)}</h2></div>${list.map(careItemHTML).join('')}` : '';
  const cnt = Care.counts(plan);
  let h = `<div class="note info">${ic('info', 18)}<div>Check-ups, screenings and vaccines that official health services usually offer. It is a <b>general guide, not medical advice</b>, and your own doctor may suggest a different plan for you. Ticks are saved only on this phone.</div></div>
    <div class="row sp mt12"><span class="tiny muted">${plan.region === 'WHO' ? 'Showing the World Health Organization’s global guidance' : 'Showing guidance for <b>' + esc(cn.n) + '</b>'}</span><button class="btn sm ghost" data-a="openLang">Change country</button></div>`;
  if (plan.need.age) h += `<div class="note warn mt12">${ic('alert', 18)}<div><b>Add your age</b> (or date of birth) to see the screenings and vaccines for your age.<div class="mt8"><button class="btn sm primary" data-a="careNeed" data-v="body">Add my age</button></div></div></div>`;
  if (plan.need.preg) h += `<div class="note warn mt12">${ic('alert', 18)}<div><b>Add your due date</b> (or the first day of your last period) to see pregnancy check-ups and vaccines.<div class="mt8"><button class="btn sm primary" data-a="careNeed" data-v="journey">Open My journey</button></div></div></div>`;
  if (plan.need.born) h += `<div class="note warn mt12">${ic('alert', 18)}<div><b>Add your baby’s birth date</b> to see the check-ups after birth.<div class="mt8"><button class="btn sm primary" data-a="careNeed" data-v="journey">Open My journey</button></div></div></div>`;
  if (cnt.now || cnt.soon) h += `<p class="sm mt12"><b>${cnt.now ? plural(cnt.now, 'check') + ' to think about now' : 'Nothing due right now'}</b>${cnt.soon ? ' · ' + cnt.soon + ' coming up soon' : ''}</p>`;
  h += sec('Due now', by(['now', 'late'])) + sec('Coming up', by(['soon', 'later'])) + sec('Good to know', by(['info'])) + sec('Done', by(['done']));
  (plan.notes || []).forEach(n => { h += `<div class="note mt12">${ic('info', 18)}<div>${esc(n.t)}${n.src && n.src.length ? `<div class="tiny faint mt4">${n.src.map(s => '🔗 ' + esc(s.t)).join('<br>')}</div>` : ''}</div></div>`; });
  if (!plan.items.length && !plan.need.age && !plan.need.preg && !plan.need.born) h += emptyState('🗓️', 'Nothing to list', 'No routine checks are listed for your age and stage right now. If you have a worry about your health, talk to a doctor any time.');
  const hid = st.hide.map(id => Care.rules(plan.region).find(r => r.id === id)).filter(Boolean);
  if (hid.length) h += `<div class="sec-h"><h2>Hidden (${hid.length})</h2></div><section class="card list">${hid.map(r => `<div class="li"><span class="li-t"><b>${esc(r.t)}</b></span><button class="btn sm" data-a="careShow" data-id="${esc(r.id)}">Show again</button></div>`).join('')}</section>`;
  h += `<p class="tiny faint c mt16">Sources are named under each item. Dates and ages follow the official pages checked in December 2026. Programmes change, so ask your clinic what applies to you.</p>`;
  return h;
}
const careFoot = () => `<button class="btn" data-a="careIcs">${ic('bell', 17)} Save reminders</button><button class="btn primary" data-a="careVisit">${ic('file', 17)} Doctor notes</button>`;
A.openCare = () => Sheet.open({ cls: 'tall', title: 'Care calendar', render: careHTML, foot: careFoot });

/* ---- she is missing a detail: close this screen and open the one where she adds it ---- */
A.careNeed = el => { const s = Sheet.top(); if (s) s.close(); setTimeout(() => { if (el.dataset.v === 'body') A.openBody(); else A.openJourney(); }, 280); };

/* ---- mark as done ---- */
A.careDone = async el => {
  const id = el.dataset.id, { ctx, plan } = carePlan(), it = plan.items.find(x => x.id === id); if (!it) return;
  const T = ctx.T, st = careState(), fields = [];
  if (it.opts && !it.pk) fields.push({ id: 'k', label: 'Which test was it?', type: 'select', opts: it.opts.map(o => [o.k, o.l]), value: it.opts[0].k });
  fields.push({ id: 'd', label: 'Date it was done', type: 'date', value: isoOf(T) });
  let lo = T - 36525, hi = T;
  if (it.kind === 'preg' && ctx.ga) { lo = ctx.ga.edd - 280 - 14; hi = Math.min(T, ctx.ga.edd + 70); }
  if (it.kind === 'pnc' && ctx.born != null) { lo = ctx.born - 1; hi = Math.min(T, ctx.born + 120); }
  const v = await dialog({
    title: it.st === 'done' ? 'Add another date' : 'Mark as done', text: `<b>${esc(it.t)}</b><br>Choose the day it was done.`, ok: 'Save', fields,
    validate: async x => { if (!validISO(x.d)) return 'Choose the date.'; const d = dnOf(x.d); return d > T ? 'The date cannot be in the future.' : d < lo ? (it.kind === 'preg' || it.kind === 'pnc' ? 'This date is outside this pregnancy or birth.' : 'This date is too long ago.') : d > hi ? 'This date is outside this pregnancy or birth.' : ''; }
  });
  if (!v) return;
  const done = Object.assign({}, st.done), arr = (done[id] || []).slice(); if (!arr.includes(v.d)) arr.push(v.d); done[id] = arr.sort();
  const patch = { done }; if (v.k) patch.pick = Object.assign({}, st.pick, { [id]: v.k });
  careSave(patch); toast('Saved', { kind: 'ok' }); refreshSheet();
};
A.careUnmark = async el => {
  const id = el.dataset.id, d = el.dataset.d, st = careState();
  if (!(await confirmDlg('Remove this date?', esc(careYear(dnOf(d))) + ' will be removed from this check.', 'Remove', true))) return;
  const done = Object.assign({}, st.done); done[id] = (done[id] || []).filter(x => x !== d); if (!done[id].length) delete done[id];
  careSave({ done }); refreshSheet();
};
A.carePick = async el => {
  const id = el.dataset.id, { plan } = carePlan(), it = plan.items.find(x => x.id === id); if (!it || !it.opts) return;
  const v = await dialog({ title: 'Which test do you have?', text: 'How often the test is repeated depends on the type of test.', ok: 'Save', fields: [{ id: 'k', label: 'Test type', type: 'select', opts: it.opts.map(o => [o.k, o.l]), value: it.pk || it.opts[0].k }] });
  if (!v) return; careSave({ pick: Object.assign({}, careState().pick, { [id]: v.k }) }); refreshSheet();
};
A.careHide = el => { const st = careState(); if (!st.hide.includes(el.dataset.id)) careSave({ hide: st.hide.concat(el.dataset.id) }); toast('Hidden. You can bring it back at the bottom of this screen.'); refreshSheet(); };
A.careShow = el => { careSave({ hide: careState().hide.filter(x => x !== el.dataset.id) }); refreshSheet(); };

/* ---- reminders: a calendar file she saves and opens herself ---- */
A.careIcs = () => {
  const { ctx, plan } = carePlan(), disc = hush(Store.settings), ev = Care.events(plan, ctx.T, disc);
  if (!ev.length) { toast('Nothing to remind you about right now', { kind: 'bad' }); return; }
  if (download(`luminacycle-care-reminders-${stamp()}.ics`, IO.ics(ev, disc ? 'Reminders' : 'Care reminders'), 'ics')) { Store.logEvent('export', 'Care reminders (' + ev.length + ')'); toast('Calendar file saved. Open it to add the reminders.', { kind: 'ok', ms: 5000 }); }
};

/* ---- the More-tab subtitle ---- */
function careLine() { const c = careCount(); return c.now ? (c.now === 1 ? '1 check to think about now' : c.now + ' checks to think about now') : c.soon ? c.soon + ' coming up soon' : 'Screenings, vaccines and check-ups for your age'; }
