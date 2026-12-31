/* =====================================================================
   13b · CYCLE LAB SCREENS
   Patterns found in her OWN logs, small experiments she runs on herself, a bleeding table and two short
   mood questionnaires. Honest by design: it says "not enough data yet" whenever that is true, and every
   finding is worded as a pattern in her logs, never as proof of a cause. The maths is in 02u-lab.js.
   ===================================================================== */
const LAB = { tab: 'rhythm', q: null };
const clState = () => Store.settings.lab || { exps: [], mind: [] };
const clSave = patch => { Store.setSettings({ lab: Lab.clean(Object.assign({}, clState(), patch)) }); };
const clSyms = P => SYMPTOMS.filter(s => !s.red && !INTIM_SYM.includes(s.id)).map(s => s.id).concat((P.custom || []).map(c => c.id));
const clSym = (P, id) => { const s = SYM[id] || (P.custom || []).find(c => c.id === id); return s ? (s.e ? s.e + ' ' : '') + s.l : id; };
const LINK_TXT = { Msleep6: 'More common after a night with under 6 hours of sleep.', Mmove: 'More common after a day with 20 minutes or more of exercise.', Mwater: 'More common after one of your lowest-water days.', Lsleep6: 'Less common after a night with under 6 hours of sleep.', Lmove: 'Less common after a day with 20 minutes or more of exercise.', Lwater: 'Less common after one of your lowest-water days.' };
const lpct = x => Math.round(100 * x);
let _clMemo = null;
function clRun() {
  const P = Store.active(), M = Store.model(), T = Store.today(), key = (P.custom || []).map(c => c.id).join(',');
  if (_clMemo && _clMemo.M === M && _clMemo.T === T && _clMemo.P === P && _clMemo.key === key) return _clMemo;
  const syms = clSyms(P), o = { syms, logged: M.isLogged }, rows = M.ix || [], cyc = M.cycles || [];
  return (_clMemo = { P, M, T, key, rows, syms, rhythm: Lab.rhythm(rows, cyc, T, o), links: Lab.links(rows, cyc, T, o) });
}
/* mood questionnaires are made for adults: hidden under 18, and she is asked for her age if we do not know it */
const clAge = () => Health.ageOf(Store.active(), Store.today());
const clMindShown = () => { const a = clAge(); return a == null || a >= 18; };
const clMeter = (have, need, text) => `<div class="lab-meter"><div class="row sp tiny"><span>${esc(text)}</span><b>${have >= need ? have + ' · enough' : have + ' of ' + need + ' needed'}</b></div><div class="bar mt4"><i style="width:${Math.round(100 * Math.min(1, have / need))}%"></i></div></div>`;
const clNote = (t, cls) => `<div class="note ${cls || ''} mt12">${ic(cls === 'warn' ? 'alert' : 'info', 18)}<div>${t}</div></div>`;
const clCap = s => s.charAt(0).toUpperCase() + s.slice(1);
const clTop = () => { const s = Sheet.top(); if (s && s.body) s.body.scrollTop = 0; };

function clTabs() {
  const tabs = [['rhythm', 'Rhythm'], ['links', 'Links'], ['exp', 'Try it'], ['bleed', 'Bleeding']];
  if (clMindShown()) tabs.push(['mind', 'Mind']);
  return `<div class="seg scroll" role="group" aria-label="Cycle Lab sections">${tabs.map(t => `<button type="button" class="${LAB.tab === t[0] ? 'on' : ''}" data-a="labTab" data-v="${t[0]}" aria-pressed="${LAB.tab === t[0]}">${esc(t[1])}</button>`).join('')}</div>`;
}

/* ---------- Rhythm: symptoms that keep coming back at the same point of her cycle ---------- */
function clRhythm(L) {
  const r = L.rhythm;
  let h = `<p class="muted sm">Does the same symptom keep showing up at the same time in your cycle? This looks at what you logged over ${r.need} or more complete cycles.</p>${clMeter(r.nCycles, r.need, 'Complete cycles logged')}`;
  if (!r.ready) return h + clNote('<b>Not enough data yet.</b> Keep logging your periods and how you feel. After ' + r.need + ' full cycles this page can start to look for patterns.');
  if (!r.found.length) return h + clNote('<b>No clear pattern yet.</b> That is common and does not mean anything is wrong. Symptoms often change from month to month, and a pattern is only shown when it repeats in most of your cycles.') + `<p class="tiny muted mt12">Checked ${r.tested} symptom and timing combinations.</p>`;
  h += r.found.map(f => `<section class="card pad mt12"><div class="row sp" style="align-items:flex-start"><h3 class="care-t">${esc(clSym(L.P, f.id))}</h3><span class="tag info">${f.w === 'P' ? 'During your period' : 'Before your period'}</span></div>
    <p class="sm mt8">Logged in ${f.kC} of ${f.nC} cycles ${f.w === 'P' ? 'on period days' : 'in the 5 days before your period'}.</p>
    <div class="tiny mt8">${f.w === 'P' ? 'On period days' : 'In those 5 days'}: <b>${lpct(f.rin)}%</b> of days <span class="faint">(${f.a} of ${f.A})</span></div><div class="bar mt4"><i style="width:${lpct(f.rin)}%"></i></div>
    <div class="tiny mt8">On all other days: <b>${lpct(f.rout)}%</b> of days <span class="faint">(${f.b} of ${f.O})</span></div><div class="bar mt4"><i style="width:${lpct(f.rout)}%;--c:var(--tx2)"></i></div></section>`).join('');
  return h + `<p class="tiny muted mt12">Checked ${r.tested} symptom and timing combinations.</p><p class="tiny muted mt4">A pattern is shown only when it repeats in most of your cycles and is very unlikely to be chance. It is a pattern in your own logs, not proof of a cause. If it bothers you, you can show it to a doctor.</p>`;
}

/* ---------- Links: does a symptom go with sleep, movement or water? ---------- */
function clLinks(L) {
  const r = L.links;
  let h = `<p class="muted sm">Does a symptom show up more or less often after a short night, a day of exercise, or a low-water day? Days are compared within the same part of your cycle, so the cycle itself does not fool the result.</p>${clMeter(r.logged, r.need, 'Days logged')}`;
  if (!r.ready) return h + clNote('<b>Not enough data yet.</b> Log how you feel, and your sleep, exercise or water, on at least ' + r.need + ' days. Then this page can look for links.');
  if (!r.found.length) return h + clNote('<b>No clear link yet.</b> That is common. A link is shown only when it is strong, repeats, and is very unlikely to be chance.') + `<p class="tiny muted mt12">Checked ${r.tested} possible links.</p>`;
  h += r.found.map(f => `<section class="card pad mt12"><h3 class="care-t">${esc(clSym(L.P, f.id))}</h3><p class="sm mt4"><b>${esc(LINK_TXT[(f.dir === 'more' ? 'M' : 'L') + f.f] || '')}</b></p>
    <div class="tiny mt8">After that: <b>${lpct(f.rF)}%</b> of days <span class="faint">(${f.a} of ${f.nF})</span></div><div class="bar mt4"><i style="width:${lpct(f.rF)}%"></i></div>
    <div class="tiny mt8">Other days, same part of the cycle: <b>${lpct(f.rN)}%</b> <span class="faint">(${f.c} of ${f.nN})</span></div><div class="bar mt4"><i style="width:${lpct(f.rN)}%;--c:var(--tx2)"></i></div></section>`).join('');
  return h + `<p class="tiny muted mt12">Checked ${r.tested} possible links.</p><p class="tiny muted mt4">This is a link in your own logs. It can hint at something worth trying, but it cannot prove that one thing causes the other. To test it properly, use the Try it tab.</p>`;
}

/* ---------- Try it: a small experiment on herself ---------- */
function clExpCard(L, e, r) {
  const hb = Lab.HABITS[e.h], sy = clSym(L.P, e.out), name = hb.l + (e.h === 'water' ? ' (' + e.tg + ' ml)' : '');
  let body = '';
  if (r.state === 'planned') body = `<p class="sm mt8">Starts on ${esc(careYear(dnOf(e.st)))}.</p>`;
  else {
    body = `<div class="row sp tiny mt8"><span>Day ${r.day} of ${r.of}</span><span>Habit done on ${r.achieved || 0} of ${plural(r.day, 'day')}</span></div><div class="bar mt4"><i style="width:${Math.round(100 * r.day / r.of)}%"></i></div>`;
    if (r.state === 'result') {
      const txt = { lower: 'less often', higher: 'more often', same: 'about as often' }[r.verdict];
      body += `<div class="note ${r.verdict === 'same' ? '' : 'ok'} mt12">${ic('sparkle', 18)}<div>${r.finished ? '' : '<b>Early look.</b> '}It was logged on ${r.trial.k} of ${r.trial.n} days during the experiment, compared with ${r.base.k} of ${r.base.n} days in the 4 weeks before. So it showed up ${txt}${r.verdict === 'same' ? ' (no clear difference)' : ''}.<div class="tiny mt8">${r.finished ? 'One try is not proof. Stress, illness and your cycle change from month to month.' : 'The final comparison is on day ' + r.of + '.'}</div></div></div>`;
    } else body += (r.why || []).map(w => `<p class="tiny muted mt8">${esc(w)}</p>`).join('');
  }
  return `<section class="card pad mt12"><div class="row sp" style="align-items:flex-start"><div><h3 class="care-t">${esc(name)}</h3><div class="tiny muted mt4">Watching: <b>${esc(sy)}</b> · ${plural(e.n, 'day')} from ${esc(careYear(dnOf(e.st)))}</div></div>${r.finished ? '<span class="tag">Finished</span>' : '<span class="tag info">Running</span>'}</div>${body}
    <div class="btns mt12"><button class="btn sm ghost" data-a="labExpDel" data-id="${esc(e.id)}">${ic('trash', 16)} Delete</button></div></section>`;
}
function clExps(L) {
  const exps = clState().exps;
  let h = `<p class="muted sm">Try one small habit for 2 to 6 weeks and see whether a symptom shows up less or more often than in the 4 weeks before. Log your sleep, exercise or water each day so LuminaCycle can count the days you did it. It is a test on yourself: it can hint, never prove.</p>`;
  h += exps.length ? exps.slice().reverse().map(e => clExpCard(L, e, Lab.experiment(L.rows, e, L.T, L.M.isLogged))).join('') : emptyState('🧪', 'No experiments yet', 'Pick a habit and a symptom you want to watch. LuminaCycle does the counting.');
  return h + `<button class="btn primary block mt12" data-a="labNewExp">${ic('plus', 17)} Start an experiment</button>`;
}
A.labNewExp = async () => {
  const L = clRun(), P = L.P, ex = clState().exps, T = L.T;
  if (ex.length >= 6) { toast('Delete an old experiment first', { kind: 'bad' }); return; }
  if (ex.filter(e => T <= dnOf(e.st) + e.n - 1).length >= 2) { toast('Two at a time works best. Finish or delete one first.', { kind: 'bad', ms: 4500 }); return; }
  const cnt = {}; Object.keys(P.days || {}).forEach(k => { const sy = P.days[k] && P.days[k].sym; if (sy) for (const id in sy) if (sy[id] >= 1) cnt[id] = (cnt[id] || 0) + 1; });
  const cand = Object.keys(cnt).filter(id => L.syms.includes(id)).sort((a, b) => cnt[b] - cnt[a]).slice(0, 12);
  if (!cand.length) { toast('Log a few symptoms first, then come back to choose one to watch', { kind: 'bad', ms: 4500 }); return; }
  const v = await dialog({ title: 'Start an experiment', text: 'Pick one small habit and one symptom to watch. Log how you feel on most days, before and during the experiment, to make the comparison fair.', ok: 'Next',
    fields: [{ id: 'h', label: 'Habit to try', type: 'select', opts: Object.keys(Lab.HABITS).map(k => [k, Lab.HABITS[k].l]), value: 'sleep7' },
      { id: 'out', label: 'Symptom to watch', type: 'select', opts: cand.map(id => [id, clSym(P, id)]), value: cand[0] },
      { id: 'n', label: 'For how long', type: 'select', opts: [['14', '2 weeks'], ['28', '4 weeks'], ['42', '6 weeks']], value: '28' }] });
  if (!v) return;
  let tg = 0;
  if (v.h === 'water') {
    const w = await dialog({ title: 'Water goal', text: 'How much will you try to drink each day? Log your water in the Log tab.', ok: 'Start', fields: [{ id: 'tg', label: 'Water each day', type: 'select', opts: [['1500', '1.5 litres'], ['2000', '2 litres'], ['2500', '2.5 litres'], ['3000', '3 litres']], value: '2000' }] });
    if (!w) return; tg = +w.tg;
  }
  const id = Math.random().toString(36).slice(2, 10).padEnd(8, 'x');
  clSave({ exps: clState().exps.concat([{ id, h: v.h, tg, out: v.out, st: isoOf(T), n: +v.n }]) });
  LAB.tab = 'exp'; toast('Experiment started', { kind: 'ok' }); refreshSheet();
};
A.labExpDel = async el => {
  if (!(await confirmDlg('Delete this experiment?', 'Your daily logs stay. Only the experiment is removed.', 'Delete', true))) return;
  clSave({ exps: clState().exps.filter(e => e.id !== el.dataset.id) }); refreshSheet();
};

/* ---------- Bleeding: what she logged for her last periods, in a table a doctor can read ---------- */
function clBleed(L) {
  const M = L.M, rows = Lab.bleedRows(M.periods || [], 6).reverse(), fl = (M.flags ? M.flags() : []).filter(f => ['longp', 'heavy', 'spot', 'pain'].includes(f.id));
  let h = `<p class="muted sm">What you logged for your last periods, side by side. It can help you describe your bleeding to a doctor.</p>`;
  h += rows.length ? rows.map(r => `<section class="card pad mt12"><div class="row sp"><b>${esc(fShort(r.s))}${r.e != null && r.e !== r.s ? ' to ' + esc(fShort(r.e)) : ''}</b><span class="tag">${plural(r.len, 'day')}</span></div>
      <div class="tiny muted mt8">Heaviest: <b>${esc(FLOW[r.peak] || '—')}</b> · Most pads or tampons in a day: <b>${r.maxPads || '—'}</b> · Clots: <b>${r.clots === 2 ? 'large (over 2.5 cm)' : r.clots === 1 ? 'small' : 'none logged'}</b></div>
      ${r.signs.length ? `<div class="mt8">${r.signs.map(x => `<span class="tag warn">${esc(x.l)}</span>`).join(' ')}</div>` : ''}</section>`).join('') : emptyState('🩸', 'No periods logged yet', 'Log your period days and the table will appear here.');
  h += fl.map(f => clNote(`<b>${esc(f.t)}</b><br>${esc(f.x)}`, f.lv === 'care' ? 'warn' : '')).join('');
  h += `<section class="card pad mt12"><h3>When bleeding may be heavier than usual</h3><ul class="tips sm mt8"><li>Changing a pad or tampon every 1 to 2 hours</li><li>Using two products together, such as a pad and a tampon</li><li>A period that lasts longer than 7 days</li><li>Clots bigger than about 2.5 cm (a 10 pence coin or a large coin)</li><li>Bleeding through clothes or bedding</li></ul><p class="sm mt8">See a doctor if bleeding gets in the way of your daily life, if it has been like this for some time, or if you have severe pain, bleeding between periods or bleeding after sex. If you ever feel faint, dizzy or very weak with heavy bleeding, get medical help urgently.</p><div class="tiny faint mt8" data-nt>🔗 NHS · Heavy periods</div></section>`;
  return h;
}

/* ---------- Mind: PHQ-9 and GAD-7, two short questionnaires doctors use ---------- */
function clSupportCard() {
  let r = null; try { r = Lumi.ask('I want to die', lumiCtx()); } catch (e) { r = null; }
  if (r && r.k === 'crisis') return `<div class="mt12">${lmCard(r)}</div>`;
  return clNote(`<b>You are not alone.</b> If you are thinking about harming yourself or ending your life, please call <b>${esc(emNum())}</b> now or tell someone close to you right away.`, 'warn');
}
function clMind(L) {
  if (clAge() == null) return clNote('<b>Add your age first.</b> These questionnaires are made for adults, so LuminaCycle needs to know your age.<div class="mt8"><button class="btn sm primary" data-a="careNeed" data-v="body">Add my age</button></div>', 'warn');
  if (LAB.q) return clQ(LAB.q);
  const mind = clState().mind;
  let h = `<p class="muted sm">Two short questionnaires that doctors use to check how you have been feeling over the last 2 weeks. They are screening questions, not a diagnosis. Your answers stay on this phone. They are also in your backup file if you make one, and you can delete them any time.</p>
    <div class="btns mt12"><button class="btn primary" data-a="labStartQ" data-v="phq9">${ic('moon', 17)} Mood check</button><button class="btn primary" data-a="labStartQ" data-v="gad7">${ic('heart', 17)} Worry check</button></div>`;
  if (mind.length) {
    h += `<div class="sec-h"><h2>My scores</h2></div><section class="card list">${mind.map((m, i) => ({ m, i })).reverse().slice(0, 12).map(x => { const K = Quest.KIND[x.m.t], sc = Quest.score(x.m.t, x.m.a); return `<div class="li"><span class="li-t"><b>${esc(K.short)}: ${x.m.s} of ${K.max}</b><small>${esc(careYear(dnOf(x.m.d)))}${sc ? ' · ' + esc(sc.band) : ''}</small></span><button class="btn sm ghost" data-a="labMindDel" data-i="${x.i}" aria-label="Delete this score">${ic('trash', 16)}</button></div>`; }).join('')}</section>
      <div class="btns mt12"><button class="btn sm ghost" data-a="labMindClear">Delete all my scores</button></div>`;
  }
  return h + `<div class="tiny faint mt12">The Mood check is the PHQ-9 and the Worry check is the GAD-7, both free to use. If you are worried about how you feel, please talk to a doctor or someone you trust, whatever the score.</div>`;
}
function clQ(q) {
  const K = Quest.KIND[q.t], n = K.items.length;
  if (q.stage === 'result') {
    const sc = q.sc;
    return (sc.risk ? clSupportCard() : '') + `<section class="card pad mt12"><div class="tiny muted">${esc(K.t)}</div><div class="lab-score mt8"><b>${sc.total}</b> <span>of ${sc.max}</span></div><div class="mt8"><span class="tag ${sc.yellow ? 'warn' : 'ok'}">${esc(clCap(sc.band))}</span></div>
      <p class="sm mt12">${sc.yellow ? 'A score at this level is usually a good reason to talk with a doctor or a counsellor about how you have been feeling. You do not have to wait for it to get worse.' : 'This score is below the level where doctors usually suggest talking about it. If you are still worried about how you feel, it is always fine to talk to a doctor.'}</p>
      <p class="tiny muted mt8">This is a screening questionnaire. It cannot say what is wrong, and a low score does not rule anything out. The score is saved on this phone.</p></section>
      <div class="btns mt12"><button class="btn primary" data-a="labQDone">Done</button></div>`;
  }
  const alert = q.t === 'phq9' && q.a[K.risk] > 0 ? clSupportCard() : '';
  if (q.stage === 'diff') return alert + `<div class="row sp mt12"><b>${esc(K.t)}</b><span class="tiny muted">Last question</span></div><div class="bar mt8"><i style="width:100%"></i></div><h3 class="mt12">${esc(Quest.DIFF_Q)}</h3>
    <div class="lab-opts mt12">${Quest.DIFF.map((o, k) => `<button type="button" class="chip lab-opt" data-a="labDiff" data-v="${k}">${esc(o)}</button>`).join('')}<button type="button" class="chip lab-opt ghost" data-a="labDiff" data-v="skip">Skip this question</button></div>
    <div class="btns mt12"><button class="btn sm ghost" data-a="labQBack">Back</button></div>`;
  return alert + `<div class="row sp mt12"><b>${esc(K.t)}</b><span class="tiny muted">Question ${q.i + 1} of ${n}</span></div><div class="bar mt8"><i style="width:${Math.round(100 * q.i / n)}%"></i></div>
    <p class="sm muted mt12">${esc(K.lead)}</p><h3 class="mt8">${esc(K.items[q.i])}</h3>
    <div class="lab-opts mt12">${Quest.OPTS.map((o, k) => `<button type="button" class="chip lab-opt ${q.a[q.i] === k ? 'on' : ''}" data-a="labAns" data-v="${k}">${esc(o)}</button>`).join('')}</div>
    <div class="btns mt12"><button class="btn sm ghost" data-a="labQBack">${q.i ? 'Back' : 'Cancel'}</button></div>`;
}
A.labStartQ = el => { const k = el.dataset.v; if (!Quest.KIND[k]) return; LAB.q = { t: k, stage: 'items', i: 0, a: [], df: null }; refreshSheet(); clTop(); };
A.labAns = el => {
  const q = LAB.q, v = +el.dataset.v; if (!q || q.stage !== 'items' || !(v >= 0 && v <= 3)) return;
  q.a[q.i] = v; if (q.i < Quest.KIND[q.t].items.length - 1) q.i++; else q.stage = 'diff'; refreshSheet(); clTop();
};
A.labQBack = () => {
  const q = LAB.q; if (!q) return;
  if (q.stage === 'diff') { q.stage = 'items'; q.i = Quest.KIND[q.t].items.length - 1; } else if (q.i > 0) q.i--; else LAB.q = null;
  refreshSheet(); clTop();
};
A.labDiff = el => {
  const q = LAB.q; if (!q || q.stage !== 'diff') return;
  const df = el.dataset.v === 'skip' ? null : +el.dataset.v, sc = Quest.score(q.t, q.a); if (!sc) { LAB.q = null; refreshSheet(); return; }
  const e = { t: q.t, d: isoOf(Store.today()), a: q.a.slice(), s: sc.total }; if (df != null && df >= 0 && df <= 3) e.df = df;
  clSave({ mind: clState().mind.concat([e]) });
  LAB.q = { t: q.t, stage: 'result', sc }; refreshSheet(); clTop();
};
A.labQDone = () => { LAB.q = null; refreshSheet(); };
A.labMindDel = async el => {
  if (!(await confirmDlg('Delete this score?', 'It will be removed from this phone.', 'Delete', true))) return;
  const i = +el.dataset.i; clSave({ mind: clState().mind.filter((_, k) => k !== i) }); refreshSheet();
};
A.labMindClear = async () => {
  if (!(await confirmDlg('Delete all my scores?', 'All saved mood and worry scores will be removed from this phone.', 'Delete all', true))) return;
  clSave({ mind: [] }); refreshSheet();
};

/* ---------- the sheet ---------- */
function clHTML() {
  const L = clRun();
  if (LAB.tab === 'mind' && !clMindShown()) LAB.tab = 'rhythm';
  if (LAB.tab === 'mind' && LAB.q && clAge() != null) return clQ(LAB.q);      /* a questionnaire in progress gets the whole screen */
  const view = { rhythm: clRhythm, links: clLinks, exp: clExps, bleed: clBleed, mind: clMind }[LAB.tab] || clRhythm;
  return `<div class="note">${ic('sparkle', 18)}<div>Your own cycle laboratory. It looks for patterns in what you have logged and says “not enough data yet” whenever that is the honest answer. Nothing here is a diagnosis.</div></div><div class="mt12">${clTabs()}</div>${view(L)}`;
}
const clFoot = () => `<button class="btn primary block" data-a="careVisit">${ic('file', 17)} Notes for my doctor</button>`;
A.openLab = () => { LAB.tab = 'rhythm'; LAB.q = null; Sheet.open({ cls: 'tall', title: 'Cycle Lab', render: clHTML, foot: clFoot, onClose: () => { LAB.q = null; } }); };
A.labTab = el => { LAB.tab = el.dataset.v; LAB.q = null; refreshSheet(); };
