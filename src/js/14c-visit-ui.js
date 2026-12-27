/* =====================================================================
   14c · NOTES FOR MY DOCTOR
   A one-page summary for an appointment. She chooses what goes in; it is built on her phone, shown to her
   first, and only leaves if she prints it or saves the file and shares it herself.
   ===================================================================== */
const VISIT = { due: true, cyc: true, bleed: true, pat: true, mind: false, why: '', ask: '' };
let visitTimer = 0;

function visitData() {
  const P = Store.active(), M = Store.model(), S = Store.settings, T = Store.today(), L = clRun();
  return { P, M, S, T, plan: carePlan().plan, rhythm: L.rhythm, links: L.links, mind: (S.lab && S.lab.mind) || [], adult: Health.ageOf(P, T) != null && Health.ageOf(P, T) >= 18 };
}

function visitDoc(d, embed) {
  const { P, M, S, T, plan, rhythm, links, mind } = d, v = VISIT, st = M.stats || {}, brand = (S.brand && S.brand.name) || APP.name;
  const num = (x, n) => x == null || isNaN(x) ? '—' : x.toFixed(n == null ? 1 : n);
  const sec = (t, body) => `<h2>${esc(t)}</h2>${body}`;
  const para = s => `<p style="white-space:pre-wrap">${esc(s)}</p>`;
  const yr = x => fShort(x) + ' ' + fmt(x, { year: 'numeric' });
  let b = '';
  if (v.why.trim()) b += sec('What I would like to talk about', para(v.why.trim()));
  if (v.ask.trim()) b += sec('Questions I want to ask', para(v.ask.trim()));
  if (v.due) {
    const due = plan.items.filter(i => i.st === 'now' || i.st === 'late' || i.st === 'soon');
    b += sec('Check-ups and vaccines', due.length ? `<ul>${due.map(i => `<li><b>${esc(i.t)}</b> — ${esc((CARE_TAG[i.st] || ['', ''])[1].toLowerCase())}${i.marks && i.marks.length ? '; last recorded ' + esc(careYear(dnOf(i.marks[i.marks.length - 1]))) : '; no date recorded yet'}${i.win ? '; best time ' + esc(fShort(i.win[0])) + ' to ' + esc(fShort(i.win[1])) : ''}<br><small class="muted">${(i.src || []).map(x => esc(x.t)).join(' · ')}</small></li>`).join('')}</ul>` : '<p class="muted">Nothing is due right now, going by the official guidance for my age and country.</p>');
  }
  if (v.cyc) {
    b += sec('My cycle at a glance', M.empty ? '<p class="muted">No periods logged yet.</p>' : `<div class="kpi"><div><b>${st.nPeriods || 0}</b><span class="small muted">periods logged · ${st.nCycles || 0} full cycles</span></div><div><b>${num(st.avg, 1)} d</b><span class="small muted">average cycle (range ${st.min == null ? '—' : st.min + '–' + st.max})</span></div><div><b>${st.avgPeriod || '—'} d</b><span class="small muted">average period length</span></div><div><b>${st.regularity == null ? '—' : st.regularity + '/100'}</b><span class="small muted">regularity · ${esc(st.regLabel || '')}</span></div></div>`);
  }
  if (v.bleed) {
    const rows = Lab.bleedRows(M.periods || [], 6);
    b += sec('Recent periods', rows.length ? `<table><tr><th>Started</th><th>Days</th><th>Heaviest flow</th><th>Most pads or tampons in a day</th><th>Clots</th><th>Notes</th></tr>${rows.map(r => `<tr><td>${esc(yr(r.s))}</td><td>${r.len}</td><td>${esc(FLOW[r.peak] || '—')}</td><td>${r.maxPads || '—'}</td><td>${r.clots === 2 ? 'Large (over 2.5 cm)' : r.clots === 1 ? 'Small' : 'None logged'}</td><td>${r.signs.map(x => esc(x.l)).join('; ')}</td></tr>`).join('')}</table>` : '<p class="muted">No periods logged yet.</p>');
  }
  if (v.pat) {
    const li = [];
    rhythm.found.forEach(f => li.push(`${esc(clSym(P, f.id))}: logged in ${f.kC} of ${f.nC} cycles, ${f.w === 'P' ? 'during my period' : 'in the 5 days before my period'}`));
    links.found.forEach(f => li.push(`${esc(clSym(P, f.id))} was ${f.dir === 'more' ? 'more' : 'less'} common after ${esc(LINK_TXT[f.f] || '')} (${Math.round(f.rF * 100)}% of those days, compared with ${Math.round(f.rN * 100)}% of other days)`));
    b += sec('Patterns in my own logs', li.length ? `<ul>${li.map(x => `<li>${x}</li>`).join('')}</ul><p class="small muted">Found by counting my own logged days. These are patterns, not proof of a cause.</p>` : '<p class="muted">No clear pattern yet in what I have logged.</p>');
  }
  if (v.mind && d.adult && mind.length) {
    b += sec('Mood and worry questionnaires', `<table><tr><th>Date</th><th>Questionnaire</th><th>Score</th></tr>${mind.slice(-6).reverse().map(m => { const K = Quest.KIND[m.t], sc = Quest.score(m.t, m.a); return `<tr><td>${esc(yr(dnOf(m.d)))}</td><td>${esc(K.t)}</td><td>${m.s} of ${K.max}${sc ? ' (' + esc(sc.band) + ')' : ''}</td></tr>`; }).join('')}</table><p class="small muted">Screening questionnaires only. They are not a diagnosis.</p>`);
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Notes for my appointment — ${esc(P.name)}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@page{margin:14mm}*{box-sizing:border-box}body{font:13px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1d2433;margin:0;padding:22px;max-width:820px;margin:auto}
h1{font-size:22px;margin:0}h2{font-size:14px;margin:22px 0 8px;padding-bottom:4px;border-bottom:2px solid #e9ecf5;text-transform:uppercase;letter-spacing:.05em;color:#4b5675}
.hd{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:3px solid #6c8cf5;padding-bottom:10px}.muted{color:#6b7488}.small,small{font-size:11px}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.kpi div{border:1px solid #e1e5f0;border-radius:10px;padding:8px 10px}.kpi b{display:block;font-size:18px;white-space:nowrap}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:5px 7px;border-bottom:1px solid #e9ecf5;vertical-align:top}th{background:#f4f6fb;font-weight:600}li{margin:4px 0}
.btn{display:inline-block;margin:0 6px 14px 0;padding:8px 14px;border-radius:8px;background:#6c8cf5;color:#fff;font-weight:600;border:0;font-size:13px;cursor:pointer}
@media print{.noprint{display:none}body{padding:0}}</style></head><body>
${embed ? '' : '<div class="noprint"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>'}
<div class="hd"><div><h1>Notes for my appointment</h1><div class="muted">${esc(P.name)} · prepared ${esc(fFull(T))}</div></div><div style="text-align:right"><b>${esc(brand)}</b></div></div>
${b || '<p class="muted">Nothing selected yet.</p>'}
<p class="small muted" style="margin-top:22px">Prepared by me from my own logs in ${esc(APP.name)}. It is not a medical diagnosis. Dates for check-ups follow official health guidance and may differ from what my doctor advises.</p>
</body></html>`;
}

function visitHTML(s) {
  const d = visitData(), due = d.plan.items.filter(i => i.st === 'now' || i.st === 'late' || i.st === 'soon').length;
  if (!d.adult) VISIT.mind = false;
  s.report = visitDoc(d, false); s.repName = 'notes-for-my-doctor'; s.repLabel = 'Notes for my doctor';
  const tg = (k, title, sub, dis) => `<label class="li sw-row"><span class="li-t"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="sw"><input type="checkbox" data-c="visitTog" data-k="${k}" ${VISIT[k] && !dis ? 'checked' : ''} ${dis ? 'disabled' : ''}><i></i></span></label>`;
  return `<p class="muted sm">Choose what goes into a one-page summary for your appointment. It is made on your phone and is not sent anywhere. You can print it or save it, and share it yourself.</p>
    <section class="card pad mt12"><h3>In your own words</h3>
      <label class="fld mt8"><span>What I would like to talk about</span><textarea class="inp sy-ta" rows="3" maxlength="600" data-i="visitWhy" autocomplete="off" placeholder="For example: very heavy periods for 3 months">${esc(VISIT.why)}</textarea></label>
      <label class="fld mt12"><span>Questions I want to ask</span><textarea class="inp sy-ta" rows="3" maxlength="600" data-i="visitAsk" autocomplete="off">${esc(VISIT.ask)}</textarea></label></section>
    <section class="card list mt12">${tg('due', 'Check-ups and vaccines', due ? plural(due, 'check') + ' due or coming up' : 'Nothing due right now')}${tg('cyc', 'My cycle at a glance', 'Average cycle and period length')}${tg('bleed', 'Recent periods', 'Length, flow, pads or tampons, clots')}${tg('pat', 'Patterns in my logs', 'Only clear patterns from Cycle Lab')}${tg('mind', 'Mood and worry scores', d.adult ? (d.mind.length ? 'Off unless you turn it on' : 'None saved yet') : 'Not available under 18', !d.adult || !d.mind.length)}</section>
    <h3 class="mt16">Preview</h3><iframe class="rep" id="repf" title="Notes for my doctor preview" sandbox="allow-same-origin allow-modals" srcdoc="${esc(visitDoc(d, true))}"></iframe>`;
}
const visitFoot = () => `<button class="btn" data-a="repDl">${ic('download', 17)} Download</button><button class="btn primary" data-a="repPrint">${ic('file', 17)} Print / PDF</button>`;
A.careVisit = () => { VISIT.why = ''; VISIT.ask = ''; VISIT.mind = false; const s = Sheet.open({ cls: 'tall', title: 'Notes for my doctor', render: visitHTML, foot: visitFoot }); s.isVisit = true; };

function visitPaint() {
  const s = Sheet.top(); if (!s || !s.isVisit) return;
  const d = visitData(); s.report = visitDoc(d, false); const f = $('#repf', s.el); if (f) f.srcdoc = visitDoc(d, true);
}
C.visitTog = el => { if (el.dataset.k in VISIT && typeof VISIT[el.dataset.k] === 'boolean') { VISIT[el.dataset.k] = el.checked; visitPaint(); } };
const visitLater = () => { clearTimeout(visitTimer); visitTimer = setTimeout(visitPaint, 350); };
INP.visitWhy = el => { VISIT.why = el.value; visitLater(); };
INP.visitAsk = el => { VISIT.ask = el.value; visitLater(); };
