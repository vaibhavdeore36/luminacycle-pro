/* =====================================================================
   18 · ASK LUMI — the chat screen
   The engine is Lumi (02f-lumi.js) and the reviewed answers are LUMI_KB (02e-kb.js). Everything runs on this phone.
   Rules this screen keeps:
   · every answer shows where it comes from; links open only for pages that were checked
   · safety cards put the call buttons first (112, Tele-MANAS 14416, Women Helpline 181, Childline 1098)
   · questions are kept only if the person turns that on (never in discreet mode, never crisis/abuse/emergency ones), and never the answers
   · “Save this question” is an explicit choice, local, at most 50, part of the backup file
   ===================================================================== */
Object.assign(IC, {
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/>'
});
const LM = { sheet: null, memo: null };
const LM_KIND = {
  emergency: ['bad', 'Get help now'], crisis: ['bad', 'You are not alone'], abuse: ['bad', 'Your safety comes first'], urgent: ['warn', 'Please act today'],
  ed: ['info', 'Care is available'], block: ['info', 'Not something I can do'], gate: ['info', 'Best asked with a trusted adult'], unknown: ['info', 'No reviewed answer yet'], clarify: ['info', 'Which did you mean?'], mine: ['info', 'From your logs'], guide: ['info', 'From a guide'], scope: ['info', 'Outside what I cover']
};
const LM_ACT = { openToday: 1, openMeds: 1, rxAdd: 1, openLabs: 1, openBody: 1, goHealth: 1, openData: 1, openAlarms: 1, openLang: 1, openPrivacy: 1, openGuide: 1 };
const LM_SEE = { now: ['bad', 'Get help now if'], soon: ['warn', 'See a doctor soon if'], routine: ['info', 'See a doctor if'] };
const LM_REVL = rev => { const m = /^(\d{4})-(\d{2})$/.exec(rev || ''); return m ? MON3[+m[2] - 1] + ' ' + m[1] : ''; };

/* what Lumi may know about this person: only things she has entered, and only what an answer needs */
function lumiCtx() {
  const P = Store.active(), S = Store.settings; if (!P) return {};
  const T = Store.today(), c = { age: Health.ageOf(P, T), stage: P.stage || 'cycle', modes: Object.keys(P.modes || {}), conds: (P.conds || []).slice(), today: isoOf(T), discreet: !!S.discreet };
  try {
    const M = Store.model();
    if (M && !M.empty) {
      const st = M.stats, pr = M.pred, a = M.at(T), last = M.cycles[M.cycles.length - 1];
      c.cyc = {
        n: st.nCycles, avg: st.avg, sd: st.sd, min: st.min, max: st.max, avgPeriod: st.avgPeriod, daysLate: pr.late || 0, margin: pr.margin,
        lastStart: last ? isoOf(last.s) : '', expected: pr.expected != null ? isoOf(pr.expected) : '', ov: pr.ov != null ? isoOf(pr.ov) : '',
        fertile: pr.fertile ? { s: isoOf(pr.fertile.s), e: isoOf(pr.fertile.e) } : null, cd: a ? a.cd : null, predicted: !!(a && a.pred)
      };
      if (a && PHASES[a.ph]) c.phase = { id: a.ph, name: PHASES[a.ph].n, why: PHASES[a.ph].d };
    }
  } catch (e) { /* answers still work without the cycle numbers */ }
  try {
    const cnt = {}; for (let d = T - 59; d <= T; d++) { const dl = P.days[isoOf(d)]; if (dl && dl.sym) Object.keys(dl.sym).forEach(k => { if (dl.sym[k] > 0) cnt[k] = (cnt[k] || 0) + 1; }); }
    c.sym = Object.keys(cnt).map(id => { const s = SYMPTOMS.find(x => x.id === id) || (P.custom || []).find(x => x.id === id); return s ? { id, label: s.l, n: cnt[id] } : null; }).filter(Boolean).sort((x, y) => y.n - x.n).slice(0, 6);
  } catch (e) { /* ignore */ }
  try { c.meds = (P.meds || []).filter(m => Meds.isActive(m, T)).slice(0, 20).map(m => ({ name: m.name, detail: [m.dose, (FQ[m.fr] || {}).l].filter(Boolean).join(' · '), note: '' })); } catch (e) { /* ignore */ }
  try {
    const tests = labByTest(P), out = [];
    tests.forEach(list => { const e = list[list.length - 1], x = e.x; out.push({ n: labName(x), v: x.v, u: x.u, d: e.rep.d, f: labFlag(x), c: x.c || '' }); });
    c.labs = out.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0).slice(0, 12);
  } catch (e) { /* ignore */ }
  try {
    const rows = Rd.range(P, 'bp', isoOf(T - 29), isoOf(T));
    if (rows.length) { const st = Rd.stats(rows), l = rows[rows.length - 1]; c.bp = { n: rows.length, days: 30, avgS: st.a && st.a.avg, avgD: st.b && st.b.avg, avgP: st.p && st.p.avg, last: { s: l.a, d: l.b, date: l.d } }; }
  } catch (e) { /* ignore */ }
  try {
    const sc = bodyScale(), B = Body.summary(P, T, sc);
    if (B.bmi != null) c.body = { bmi: B.bmi, catLabel: B.cat ? B.cat.label : '', scaleName: sc === 'who' ? 'WHO' : 'Asian (WHO 2004)', rangeTxt: B.range ? fmtWt(B.range[0]) + ' to ' + fmtWt(B.range[1]) : '', numbersOnly: !B.cat };
  } catch (e) { /* ignore */ }
  try { if (P.stage === 'preg' && P.preg) { const g = Preg.ga(P.preg, T); if (g) c.preg = { w: g.w, d: g.d, due: isoOf(g.edd) }; } } catch (e) { /* ignore */ }
  try { c.me = lumiMe(P, S, T); } catch (e) { /* data answers say “I can’t see anything logged” instead */ }
  return c;
}

/* a compact snapshot of what the person has logged, for questions like “when was my last period?”.
   Pure copies of her own entries: Lumi (02g) reads them back and never adds to them. */
const newestFirst = (a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : ((b.t || '') < (a.t || '') ? -1 : (b.t || '') > (a.t || '') ? 1 : 0);
function lumiMe(P, S, T) {
  const me = { name: String(P.name || '').slice(0, 40), nowMin: nowMinutes() }, iso = x => isoOf(x);
  try {
    const M = Store.model();
    if (M && !M.empty && M.cycles && M.cycles.length) {
      const cs = M.cycles, last = cs[cs.length - 1];
      me.nPeriods = cs.length;
      me.periods = cs.slice(-12).reverse().map(c => ({ s: iso(c.p.s), e: iso(c.p.e), n: c.p.len, fl: FLOW[Math.round(c.p.peak)] || '', len: c.len }));
      me.ongoing = (T - last.p.e) <= 1 && (T - last.p.s) < 14;
    }
  } catch (e) { /* ignore */ }
  try {
    const sl = {}; SYMPTOMS.concat(P.custom || []).forEach(x => { if (x && x.id) sl[x.id] = x.l; });
    const lastSeen = {}, days = [];
    for (let d = T; d >= T - 399; d--) {
      const k = iso(d), dl = P.days[k]; if (!dl) continue;
      const syms = dl.sym ? Object.keys(dl.sym).filter(id => dl.sym[id] > 0 && sl[id]).map(id => sl[id]) : [];
      syms.forEach(l => { if (!(l in lastSeen)) lastSeen[l] = k; });
      if (d >= T - 44) {
        const moods = (dl.moods || []).map(id => (MOOD[id] || {}).l).filter(Boolean), nm = dl.meds ? Object.keys(dl.meds).reduce((a, id) => a + (dl.meds[id] | 0), 0) : 0;
        const rec = { d: k, fl: dl.flow > 0 ? (FLOW[Math.round(dl.flow)] || '') : '', sym: syms.slice(0, 14), mood: moods.slice(0, 8), wt: isNum(dl.weight) ? fmtWt(dl.weight) : '', water: dl.waterMl || 0, meds: nm };
        if (rec.fl || rec.sym.length || rec.mood.length || rec.wt || rec.water || rec.meds) days.push(rec);
      }
    }
    me.symLast = Object.keys(lastSeen).slice(0, 80).map(l => [l, lastSeen[l]]); me.days = days.slice(0, 60);
  } catch (e) { /* ignore */ }
  try {
    const log = P.days[iso(T)] || null;
    me.meds = (P.meds || []).filter(m => Meds.isActive(m, T)).slice(0, 20).map(m => {
      const c = Meds.course(P, m, T, me.nowMin), today = Meds.onDay(m, T);
      return {
        name: m.name, dose: m.dose || '', amt: m.amt || '', fr: (FQ[m.fr] || {}).l || '', food: (FOOD.find(f => f[0] === m.food) || [])[1] || '', by: m.by || '', why: m.purpose || '', rx: !!(m.rx && m.start && m.end), start: m.start || '', end: m.end || '',
        times: Meds.times(m).slice(0, 6),
        slots: today ? Meds.slots(log, m).map(sl => ({ t: sl.t, s: Meds.slotState(m, sl, T, T, me.nowMin), at: /^\d/.test(sl.st) ? sl.st : '' })) : [],
        course: c ? { day: c.day, days: c.days, total: c.total, taken: c.taken, ontime: c.ontime, late: c.late, missed: c.missed, overdue: c.overdue, left: c.left, pct: c.pct, status: c.status, s: iso(c.s), e: iso(c.e) } : null
      };
    });
  } catch (e) { /* ignore */ }
  try {
    me.vit = {};
    ['bp', 'glu', 'pulse', 'spo2', 'temp'].forEach(k => {
      const all = (P.vit || []).filter(v => v.k === k && v.d <= iso(T)).sort(newestFirst); if (!all.length) return;
      const r30 = Rd.range(P, k, iso(T - 29), iso(T)), r7 = Rd.range(P, k, iso(T - 6), iso(T)), u = (VITS.find(x => x[0] === k) || [])[3] || '';
      const avg = rows => { if (!rows.length) return ''; const st = Rd.stats(rows), a = st.a && st.a.avg; if (!isNum(a)) return ''; if (k === 'bp') return st.b && isNum(st.b.avg) ? Math.round(a) + '/' + Math.round(st.b.avg) + ' mmHg' : ''; if (k === 'temp') return (S.units.temp === 'F' ? tempOut(a).toFixed(1) : String(Math.round(a * 10) / 10)) + ' ' + tempU(); return Math.round(a * 10) / 10 + ' ' + u; };
      const row = v => ({ d: v.d, t: v.t || '', txt: vitText(v), vh: k === 'bp' && (v.a > 180 || v.b > 120) });
      const hi = r30.length ? r30.reduce((m, v) => (v.a > m.a ? v : m)) : null, lo = r30.length ? r30.reduce((m, v) => (v.a < m.a ? v : m)) : null;
      me.vit[k] = { n7: r7.length, n30: r30.length, avg7: avg(r7), avg30: avg(r30), hi: hi && row(hi), lo: lo && row(lo), rows: all.slice(0, 30).map(row) };
    });
  } catch (e) { /* ignore */ }
  try {
    const ws = Body.series(P, 'weight').filter(x => dnOf(x.d) <= T);
    if (ws.length) me.wt = { u: S.units.weight === 'lb' ? 'lb' : 'kg', rows: ws.slice(-14).reverse().map(x => ({ d: x.d, v: r1b(wtOut(x.v)), txt: fmtWt(x.v) })) };
    if (P.ht) me.ht = fmtLen(P.ht) + (lenU() === 'in' ? '' : ' (' + ftIn(P.ht) + ')');
    const B = Body.summary(P, T, bodyScale());
    if (B && B.bmi != null) me.bmi = { v: B.bmi, cat: B.cat ? B.cat.label : '', scale: bodyScale() === 'who' ? 'WHO' : 'Asian (WHO 2004)' };
  } catch (e) { /* ignore */ }
  try { const dl = P.days[iso(T)] || {}; me.water = { ml: dl.waterMl || 0, goal: S.waterGoal || (S.glassMl || 250) * 8 }; } catch (e) { /* ignore */ }
  try { const ec = P.ec || {}, dr = P.dr || {}, who = o => [o.n, o.ph].filter(Boolean).join(' · '); me.about = { ht: P.ht ? fmtLen(P.ht) : '', blood: P.bg || '', allergies: P.allg || '', ec: who(ec), doctor: who(dr) }; } catch (e) { /* ignore */ }
  return me;
}

/* ---------- drawing an answer ---------- */
const lmChips = (list, extra) => list && list.length ? `<div class="lm-chips" data-nt>${list.map(x => `<button type="button" class="chip" data-a="lumiAsk" data-id="${esc(x.id)}" data-t="${esc(x.t)}">${esc(x.t)}</button>`).join('')}${extra || ''}</div>` : '';
function lmCard(r) {
  if (!Locale.india()) r = lmLocal(r);
  const k = LM_KIND[r.k], loud = /^(emergency|crisis|abuse)$/.test(r.k);
  let h = `<article class="lm bot k-${esc(r.k)}"${loud ? ' role="alert"' : ''} data-nt>${k ? `<span class="tag ${k[0]}">${esc(k[1])}</span>` : ''}${r.title ? `<h4>${esc(r.title)}</h4>` : ''}`;
  if (loud && r.help && r.help.length) h += lmHelp(r.help);
  (r.text || []).forEach(t => { h += `<p>${esc(t)}</p>`; });
  if (r.because && r.because.length) h += `<div class="lm-b"><b>From what you logged</b><ul>${r.because.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (r.list && r.list.items && r.list.items.length) h += `<div class="lm-b"><b>${esc(r.list.h || 'Details')}</b><ul>${r.list.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (r.see && r.see.t && r.see.t.length) { const v = LM_SEE[r.see.lv] || LM_SEE.routine; h += `<div class="lm-see ${v[0]}"><b>${esc(v[1])}</b><ul>${r.see.t.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`; }
  if (!loud && r.help && r.help.length) h += lmHelp(r.help);
  if (r.ageNote) h += `<p class="lm-n">Add your age in <button type="button" class="lk" data-a="openDetails">About me</button> and I can match my answers to it.</p>`;
  if (r.id === 'lab-what') h += `<div class="lm-chips"><button type="button" class="chip" data-a="openLabs">${ic('file', 15)} Open my lab results</button><button type="button" class="chip" data-a="labScan">${ic('camera', 15)} Scan or paste a report</button></div>`;
  if (r.act && r.act.length) h += `<div class="lm-chips" data-nt>${r.act.filter(a => LM_ACT[a.a]).map(a => `<button type="button" class="chip act" data-a="lumiGo" data-go="${esc(a.a)}"${a.id ? ` data-id="${esc(a.id)}"` : ''}>${esc(a.t)}</button>`).join('')}</div>`;
  h += lmChips(r.choices) + lmChips(r.follow);
  if (r.save && r.q) h += `<div class="lm-chips"><button type="button" class="chip" data-a="lumiSave" data-q="${esc(r.q)}">${ic('plus', 15)} Save this question for my doctor</button></div>`;
  if (r.src && r.src.length) h += `<div class="lm-src" aria-label="Sources">${r.src.map(s => s.u ? `<a class="src" href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.l)} ${ic('ext', 12)}</a>` : `<span class="src">${esc(s.l)}</span>`).join('')}</div>`;
  if (/^(answer|gate|block|urgent|guide)$/.test(r.k)) h += `<small class="lm-rev">Checked against official sources${LM_REVL(r.rev) ? ', ' + esc(LM_REVL(r.rev)) : ''}. Information, not a diagnosis.</small>`;
  return h + '</article>';
}
const lmHelp = list0 => { const list = Locale.help(list0); return list && list.length ? `<div class="lm-help">${list.map((x, i) => `<a class="btn ${i === 0 ? 'primary' : 'soft'}" href="tel:${esc(x.n)}">${ic('phone', 18)}<span><b>Call ${esc(x.d || x.n)}</b> · ${esc(x.l)}</span></a>`).join('')}</div>` : ''; };
const LM_IN_HELP = [{ n: '112', l: 'Emergency' }, { n: '14416', l: 'Tele-MANAS counselling' }, { n: '181', l: 'Women Helpline' }, { n: '1098', l: 'Childline (under 18)' }];
function lmLocal(r) {
  const f = x => Locale.fix(x), o = Object.assign({}, r);
  if (r.title) o.title = f(r.title); if (r.text) o.text = r.text.map(f); if (r.see && r.see.t) o.see = Object.assign({}, r.see, { t: r.see.t.map(f) });
  if (r.src) { const tele = r.src.some(x => /Tele-?MANAS/.test(x.l || '')); o.src = (tele ? (LOCAL_HELP[Locale.cc()].src || []) : []).concat(r.src.filter(x => !/Tele-?MANAS/.test(x.l || ''))); }
  if (r.id === 'in-schemes') { o.text = ['These are government health services in India. Where you live, ask your doctor, midwife or local health service what is offered.']; o.src = []; }
  return o;
}

/* ---------- the screen ---------- */
const lumiSavedN = () => ((Store.active().lumi || {}).saved || []).length;
const lumiShell = () => `<div class="lumi"><div class="lm-bar"><button type="button" class="chip" data-a="lumiSaved">Saved questions<span class="lm-sn">${lumiSavedN() ? ' · ' + lumiSavedN() : ''}</span></button><button type="button" class="chip" data-a="lumiAbout">How Lumi works</button><button type="button" class="chip" data-a="lumiClear">Clear chat</button>${lmEmChip()}</div><div class="lumi-msgs" role="log" aria-live="polite" aria-label="Chat with Lumi"></div></div>`;
const lumiFoot = () => `<form class="lumi-form" autocomplete="off"><input class="inp" type="text" maxlength="500" placeholder="Type your question" aria-label="Ask Lumi a question" enterkeyhint="send" autocapitalize="sentences" autocomplete="off" spellcheck="true"><button class="btn primary" type="submit" aria-label="Send">${ic('send', 20)}</button></form>`;
/* the first questions offered: two or three about her own logs, then the usual starters */
function lumiStarters(c) {
  const me = c.me || {}, own = [{ id: '', t: 'When was my last period?' }];
  if (me.meds && me.meds.length) own.push({ id: '', t: 'Did I take my medicines today?' });
  if (me.vit && me.vit.bp) own.push({ id: '', t: 'What was my last blood pressure?' });
  const seen = {}, all = own.concat(Lumi.starters(c));
  return all.filter(x => { if (seen[x.t]) return false; seen[x.t] = 1; return true; }).slice(0, 5);
}
function lumiGreet() {
  const S = Store.settings, st = lumiStarters(lumiCtx());
  return `<article class="lm bot k-hello"><h4>Hi, I am Lumi</h4><p>Ask me about your own logs, like “When was my last period?”, or about women’s health: periods, PCOS, pregnancy, contraception, menopause, tests and more. I use checked health information and what you have logged. Everything happens on this phone, and nothing is sent anywhere.</p><p>I am not a doctor and I cannot diagnose. If something worries you, please see one.</p>${Locale.india() ? '' : '<p class="lm-n">Lumi is written for India, so laws and schemes it mentions may differ where you live.</p>' + (Locale.cc() === 'ZZ' ? '<p class="lm-n">In an emergency, call your local emergency number.</p>' : '')}${I18N.cur() === 'en' ? '' : '<p class="lm-n">Lumi’s answers are in English. Please type your question in English.</p>'}${lmChips(st)}
    <label class="li sw-row lm-keep"><div class="li-t"><b>Keep my chats on this phone</b><small>${S.discreet ? 'Off while discreet mode is on.' : 'Only your questions are kept, never my answers, and they are in your backup file. Off by default.'}</small></div><span class="sw"><input type="checkbox" data-c="lumiKeep" ${S.lumiKeep && !S.discreet ? 'checked' : ''} ${S.discreet ? 'disabled' : ''}><i></i></span></label></article>`;
}
function openLumi(o) {
  o = o || {};
  if (LM.sheet) { if (o.id) lumiSay(o.t || '', o.id); else if (o.q) lumiSay(o.q); return LM.sheet; }
  const s = Sheet.open({ cls: 'tall lumi-sheet', title: 'Lumi', label: 'Lumi, your private health helper', auto: false, render: lumiShell, foot: lumiFoot(), onClose: () => { LM.sheet = null; LM.memo = null; } });
  LM.sheet = s;
  const box = $('.lumi-msgs', s.el); box.innerHTML = lumiGreet();
  const P = Store.active(), S = Store.settings, h = S.lumiKeep && !S.discreet ? ((P.lumi || {}).hist || []).slice(-8) : [];
  if (h.length) { box.insertAdjacentHTML('beforeend', '<div class="lm-div">Earlier on this phone</div>'); h.forEach(x => lumiSay(x.q, null, true)); box.insertAdjacentHTML('beforeend', '<div class="lm-div">Now</div>'); }
  if (o.id) lumiSay(o.t || '', o.id); else if (o.q) lumiSay(o.q);
  return s;
}
A.openLumi = el => openLumi(el && el.dataset ? { q: el.dataset.q, id: el.dataset.id, t: el.dataset.t } : {});
A.askLumi = A.openLumi;

function lumiSay(text, id, replay) {
  const s = LM.sheet; if (!s) { openLumi(id ? { id, t: text } : { q: text }); return; }
  const ctx = lumiCtx(); let r;
  if (id) { r = Lumi.byId(id, ctx); if (!r) return; text = text || r.title; }
  else { text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 500); if (!text) return; ctx.memo = LM.memo; r = Lumi.ask(text, ctx); }
  LM.memo = r.memo || null;
  r.q = text;
  const box = $('.lumi-msgs', s.el), me = document.createElement('div'); me.className = 'lm me'; me.setAttribute('data-nt', ''); me.textContent = text; box.appendChild(me);
  const tmp = document.createElement('div'); tmp.innerHTML = lmCard(r); const card = tmp.firstElementChild; box.appendChild(card);
  if (!replay) { const sb = s.body; sb.scrollTop += me.getBoundingClientRect().top - sb.getBoundingClientRect().top - 8; keepQ(text, r); }
  else s.body.scrollTop = s.body.scrollHeight;
}
function keepQ(text, r) {
  const S = Store.settings; if (!S.lumiKeep || S.discreet || /^(crisis|abuse|emergency|ed|urgent|hello|thanks|empty)$/.test(r.k)) return;
  Store.mutate('Lumi', p => { const l = p.lumi || (p.lumi = { saved: [], hist: [] }); l.hist.push({ q: text.slice(0, 300), d: isoOf(Store.today()) }); if (l.hist.length > 40) l.hist.splice(0, l.hist.length - 40); }, { silent: true, noUndo: true });
}
A.lumiAsk = el => lumiSay(el.dataset.t || '', el.dataset.id || null);
A.lumiGo = el => { const a = el.dataset.go; if (!LM_ACT[a] || typeof A[a] !== 'function') return; if (a === 'goHealth') Sheet.closeAll(); A[a](el); };
document.addEventListener('submit', e => {
  const f = e.target.closest ? e.target.closest('.lumi-form') : null; if (!f) return;
  e.preventDefault(); const i = $('input', f), v = i.value.trim(); if (!v) return; i.value = ''; lumiSay(v); i.focus({ preventScroll: true });
});

/* ---------- clear, keep, save ---------- */
function lumiClearHist() { const P = Store.active(); if (P.lumi && P.lumi.hist && P.lumi.hist.length) Store.mutate('Lumi', p => { p.lumi.hist = []; }, { silent: true, noUndo: true }); }
A.lumiClear = () => {
  const s = LM.sheet; if (!s) return;
  const box = $('.lumi-msgs', s.el); box.innerHTML = lumiGreet(); s.body.scrollTop = 0; lumiClearHist(); LM.memo = null; toast('Chat cleared');
};
C.lumiKeep = el => {
  setSetting('lumiKeep', el.checked);
  if (!el.checked) { lumiClearHist(); toast('Chats are no longer kept, and earlier ones were deleted'); } else toast('Your questions will be kept on this phone. Answers are never stored.');
};
A.lumiSave = el => {
  const q = String(el.dataset.q || '').trim().slice(0, 300); if (!q) return;
  const P = Store.active(), have = ((P.lumi || {}).saved || []);
  if (have.some(x => x.q.toLowerCase() === q.toLowerCase())) { toast('Already saved'); return; }
  if (have.length >= 50) { toast('You can save up to 50 questions. Delete one first.'); return; }
  Store.mutate('Save question', p => { const l = p.lumi || (p.lumi = { saved: [], hist: [] }); l.saved.push({ q, d: isoOf(Store.today()) }); }, { silent: true, noUndo: true });
  el.disabled = true; el.innerHTML = ic('check', 15) + ' Saved';
  const n = $('.lm-sn', LM.sheet ? LM.sheet.el : document); if (n) n.textContent = ' · ' + lumiSavedN();
  toast('Saved. Find it under Saved questions.');
};
A.lumiSaved = () => Sheet.open({
  title: 'Saved questions', label: 'Saved questions',
  render: () => {
    const l = (Store.active().lumi || {}).saved || [];
    if (!l.length) return emptyState('📝', 'Nothing saved yet', 'When I cannot answer something, tap “Save this question for my doctor”. It stays on this phone, and you can bring the list to an appointment.');
    return `<p class="muted tiny">Saved by you, on this phone only. They are part of your backup file.</p><section class="card list">${l.map((x, i) => `<div class="li"><span class="li-t"><b>${esc(x.q)}</b>${x.d ? `<small>Saved ${esc(fShort(dnOf(x.d)))}</small>` : ''}</span><button type="button" class="btn sm soft" data-a="lumiAskSaved" data-i="${i}">Ask</button><button type="button" class="icon-btn" data-a="lumiDelSaved" data-i="${i}" aria-label="Delete this saved question">${ic('trash', 18)}</button></div>`).join('')}</section>`;
  }
});
A.lumiAskSaved = el => { const x = ((Store.active().lumi || {}).saved || [])[+el.dataset.i]; if (!x) return; const top = Sheet.top(); if (top && LM.sheet && top !== LM.sheet) top.close(); if (LM.sheet) lumiSay(x.q); else openLumi({ q: x.q }); };
A.lumiDelSaved = el => {
  const i = +el.dataset.i; Store.mutate('Delete saved question', p => { if (p.lumi && p.lumi.saved[i]) p.lumi.saved.splice(i, 1); }, { silent: true, noUndo: true });
  const t = Sheet.top(); if (t) t.refresh(); const n = LM.sheet && $('.lm-sn', LM.sheet.el); if (n) n.textContent = lumiSavedN() ? ' · ' + lumiSavedN() : '';
};

const lmEmChip = () => { const n = Locale.india() ? '112' : LOCAL_HELP[Locale.cc()].em; return /^\d+$/.test(n) ? `<a class="chip em" href="tel:${n}">${ic('phone', 14)} Emergency ${n}</a>` : ''; };
const lmCountryNote = () => Locale.india() ? '' : `<div class="note warn">${ic('info', 18)}<div><b>Lumi is written for India.</b> Laws, government schemes and some advice may be different in ${esc(COUNTRY_INFO[Locale.cc()].n)}. Emergency and crisis numbers follow your country setting. Please ask a local doctor or midwife about anything that matters.</div></div>`;
const lmHelpPanel = () => { const h = lmHelp(LM_IN_HELP); return `<section class="card pad"><h3>Free help, any time</h3>${h || '<p class="muted">Use your local emergency number in an emergency. Lumi does not have local helpline numbers for your country yet.</p>'}</section>`; };
A.lumiAbout = () => Sheet.open({
  cls: 'tall', title: 'How Lumi works', label: 'How Lumi works',
  render: () => {
    const links = Object.keys(LUMI_SRC).filter(k => k !== 'charter').map(k => { const s = LUMI_SRC[k]; return s.u ? `<li><a href="${esc(s.u)}" target="_blank" rel="noopener noreferrer">${esc(s.l)}</a></li>` : `<li>${esc(s.l)}</li>`; }).join('');
    return `<div class="c col">${lmCountryNote()}<div class="note"><b>On your phone, not in the cloud.</b> Lumi is a small helper made for this app. It looks up what you have logged, a library of reviewed answers and the guides in this app. It uses rules and searching, not a cloud AI or a chat model. Nothing you type or log leaves this device.</div>
      <section class="card pad"><h3>What Lumi covers</h3><p class="muted">Periods and cycles, PCOS and other conditions (such as endometriosis, fibroids, thyroid problems and anaemia), pregnancy and birth, contraception, sexual health and infections, menopause, cancer screening and vaccines, tests, and your own logs.</p><p class="muted">Questions about other subjects get a polite “I can only help with women’s health”.</p><p class="muted">When Lumi has no reviewed answer it says so and offers to save your question for your doctor. It never guesses and never makes up medical text, so it cannot answer every question a gynaecologist can.</p></section>
      <section class="card pad"><h3>What Lumi will not do</h3><ul class="plain"><li>Diagnose, or say that anything is normal or wrong for you. A doctor can.</li><li>Give doses, or tell you to start, stop or mix medicines.</li><li>Find out or choose a baby’s sex${Locale.india() ? ' (against the law in India)' : ''}, or give ways to end a pregnancy.</li><li>Give weight-loss targets to anyone under 18, or during pregnancy or after a birth.</li><li>Replace emergency care. In an emergency call ${esc(Locale.india() ? '112' : LOCAL_HELP[Locale.cc()].em)}.</li></ul></section>
      <section class="card pad"><h3>If you are under 18</h3><p class="muted">Answers are matched to your age. Some topics are best talked through with a parent, a doctor or another adult you trust. Add your age under About me (in My details & body) so Lumi can do this. If your age is missing, Lumi uses the safer 13 to 17 rules.</p></section>
      <section class="card pad"><h3>Where the answers come from</h3><p class="muted">Each answer lists its sources. They were checked against these official pages in ${esc(LM_REVL(LUMI_REV))}. A review by a named clinician is still pending, and the app says so rather than pretending otherwise.</p><ul class="plain src-l">${links}</ul></section>
      ${lmHelpPanel()}</div>`;
  }
});
