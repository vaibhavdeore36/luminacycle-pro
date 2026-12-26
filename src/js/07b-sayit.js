/* =====================================================================
   07b · SAY HOW YOU FEEL
   One sentence in, a short list of what was understood out. Nothing is saved until the person taps Save.
   The words are read on this phone only (see 02t-sayit.js). Lumi's safety check runs on the same words, so a message about
   self-harm, abuse or an emergency is answered with help first and is never just filed away as a symptom.
   ===================================================================== */
const SAYST = { text: '', date: '', off: new Set(), sev: {}, flow: 0, sheet: null, t: 0 };
const emNum = () => { const H = LOCAL_HELP[Locale.cc()]; return H ? H.em : '112'; };
const syKey = it => it.k === 'sym' || it.k === 'mood' ? it.k + ':' + it.id : it.k;
const syWhen = iso => { const d = dnOf(iso), T = Store.today(); return d === T ? 'today' : d === T - 1 ? 'yesterday' : fShort(d); };

function syRes() {
  const S = Store.settings, today = isoOf(Store.today());
  const r = SayIt.parse(SAYST.text, { today, dmy: Locale.cc() !== 'US', glassMl: S.glassMl, bottleMl: S.bottleMl });
  if (SAYST.date && validISO(SAYST.date) && dnOf(SAYST.date) <= dnOf(today)) r.date = SAYST.date;
  r.items = r.items.filter(it => !SAYST.off.has(syKey(it))).map(it => {
    if (it.k === 'sym' && SAYST.sev[it.id]) return Object.assign({}, it, { sev: SAYST.sev[it.id], assumed: false });
    if (it.k === 'flow' && SAYST.flow) return Object.assign({}, it, { v: SAYST.flow, assumed: false });
    return it;
  });
  r.red = r.red.filter(id => r.items.some(it => it.k === 'sym' && it.id === id));
  r.screen = null;
  if (SAYST.text.trim().length > 3) {
    try { const lr = Lumi.ask(SAYST.text, lumiCtx()); if (/^(crisis|emergency|abuse|urgent|ed)$/.test(lr.k)) r.screen = lr; } catch (e) { /* the list still works without the safety check */ }
  }
  return r;
}

function syChip(it, R) {
  const k = syKey(it), P = Store.active();
  let lab, cls = 'chip on', cyc = '';
  if (it.k === 'flow') { lab = `🩸 Period flow: ${FLOW[it.v]}${it.assumed ? ' (assumed, tap to change)' : ''}`; cyc = 1; }
  else if (it.k === 'pads') lab = `🩹 ${it.v} ${it.v === 1 ? 'pad' : 'pads'} used`;
  else if (it.k === 'sym') { const s = SYM[it.id]; lab = `${s.e || ''} ${s.l} · ${SEV[it.sev]}${it.assumed ? ' (assumed, tap to change)' : ''}`; cyc = 1; if (it.red) cls += ' s3'; }
  else if (it.k === 'mood') { const m = MOOD[it.id]; lab = `${m.e || ''} ${m.l}`; }
  else if (it.k === 'sleep') lab = `🌙 Sleep: ${it.v} h`;
  else if (it.k === 'water') { const have = (P && P.days[R.date] && P.days[R.date].waterMl) || 0; lab = `💧 Water: +${it.ml} mL${have ? ` (adds to ${have} mL)` : ''}`; }
  else { const x = EXTYPES.find(e => e.id === it.type) || EXTYPES[8]; lab = `${x.e} ${x.l}${it.min ? ' · ' + it.min + ' min' : ''}`; }
  return `<div class="sy-it"><${cyc ? 'button type="button" data-a="syCycle"' : 'span'} class="${cls}" data-k="${esc(k)}">${esc(lab)}</${cyc ? 'button' : 'span'}><button type="button" class="sy-x" data-a="syOff" data-k="${esc(k)}" aria-label="Remove ${esc(lab)}">${ic('close', 16)}</button></div>`;
}

function syOutHTML(R) {
  if (R.screen && R.screen.k === 'crisis') return lmCard(R.screen);
  let h = R.screen ? lmCard(R.screen) : '';
  if (R.red.length) h += `<div class="note bad">${ic('alert', 18)}<div><b>You mentioned a warning sign (${esc(R.red.map(id => SYM[id].l.toLowerCase()).join(', '))}).</b> If it is severe, sudden or getting worse, contact your doctor or go to the nearest hospital now. Emergency number: <b>${esc(emNum())}</b>.</div></div>`;
  if (!SAYST.text.trim()) {
    return h + `<p class="tiny faint mt8">Try one of these (tap to fill it in):</p><div class="sy-ex">${SayIt.EXAMPLES.map((x, i) => `<button type="button" data-a="syEx" data-n="${i}">${esc(x)}</button>`).join('')}</div>`;
  }
  if (!R.items.length) h += `<div class="note info">${ic('info', 18)}<div>I did not find anything to log in that. Try words like “cramps”, “headache”, “tired”, “period started”, “slept 6 hours” or “drank 3 glasses of water”.</div></div>`;
  else h += `<p class="tiny faint mt8">This is what I understood. Tap a flow or symptom to change how strong it is, or tap × to remove it.</p><div class="sy-list">${R.items.map(it => syChip(it, R)).join('')}</div>`;
  if (R.negated.length) h += `<p class="tiny faint mt8">Left out, because you said you do not have it or it is better: ${esc(R.negated.map(n => n.l).join(', '))}.</p>`;
  if (R.unknown.length) h += `<p class="tiny faint">Not understood: ${esc(R.unknown.join(', '))}</p>`;
  if (R.hint === 'pain') h += `<p class="tiny faint">Say where it hurts, for example “head”, “back” or “stomach”.</p>`;
  R.notes.forEach(n => { h += `<p class="tiny faint">${esc(n)}</p>`; });
  if (R.dateNote) h += `<p class="tiny faint">${esc(R.dateNote)}</p>`;
  const T = Store.today(), d = dnOf(R.date);
  h += `<div class="sy-day mt12"><span class="tiny muted">Day:</span><button type="button" class="chip${d === T ? ' on' : ''}" data-a="syDay" data-d="0">Today</button><button type="button" class="chip${d === T - 1 ? ' on' : ''}" data-a="syDay" data-d="1">Yesterday</button><label class="chip${d !== T && d !== T - 1 ? ' on' : ''}">${ic('calendar', 15)}<input type="date" class="sy-date" data-i="syDate" max="${esc(isoOf(T))}" value="${esc(R.date)}" aria-label="Pick another day"></label></div>`;
  return h;
}

function syFoot(R) {
  if (R.screen && R.screen.k === 'crisis') return '';
  return `<button type="button" class="btn primary block" data-a="sySave"${R.items.length ? '' : ' disabled'}>${R.items.length ? `Save to ${esc(syWhen(R.date))} (${R.items.length})` : 'Save'}</button>`;
}

function syHTML() {
  const R = syRes();
  return `<div class="note info">${ic('mic', 18)}<div><b>Type, or tap the microphone on your keyboard to speak.</b> The words are read on this phone only. Nothing is sent anywhere, and nothing is saved until you tap Save.</div></div>
    <label class="fld mt12"><span>How are you feeling?</span><textarea id="sy-t" class="inp sy-ta" rows="3" maxlength="600" data-i="syText" autocomplete="off" autocapitalize="sentences" placeholder="For example: bahut cramps, thoda headache, slept 5 hours">${esc(SAYST.text)}</textarea></label>
    <p class="tiny faint">Works in English, Hinglish, हिन्दी and मराठी. Hindi and Marathi are still being improved, so check the list before you save.</p>
    <div id="sy-out" aria-live="polite">${syOutHTML(R)}</div>`;
}

function syPaint() {
  const out = $('#sy-out'); if (!out || !SAYST.sheet) return;
  const R = syRes(); out.innerHTML = syOutHTML(R); SAYST.sheet.setFoot(syFoot(R));
}

INP.syText = el => {
  SAYST.text = el.value.slice(0, 600); SAYST.off = new Set(); SAYST.sev = {}; SAYST.flow = 0;
  clearTimeout(SAYST.t); SAYST.t = setTimeout(syPaint, 160);
};
INP.syDate = el => { if (validISO(el.value) && dnOf(el.value) <= Store.today()) { SAYST.date = el.value; syPaint(); } };

A.sayOpen = () => {
  Object.assign(SAYST, { text: '', date: '', off: new Set(), sev: {}, flow: 0 });
  SAYST.sheet = Sheet.open({ cls: 'tall', title: 'Say how you feel', render: syHTML, foot: () => syFoot(syRes()), onClose: () => { clearTimeout(SAYST.t); SAYST.sheet = null; SAYST.text = ''; } });
  setTimeout(() => { const t = $('#sy-t'); if (t) t.focus(); }, 380);
};
A.syEx = el => { SAYST.text = SayIt.EXAMPLES[+el.dataset.n] || ''; SAYST.off = new Set(); SAYST.sev = {}; SAYST.flow = 0; const t = $('#sy-t'); if (t) t.value = SAYST.text; syPaint(); };
A.syOff = el => { SAYST.off.add(el.dataset.k); syPaint(); };
A.syDay = el => { SAYST.date = isoOf(Store.today() - (+el.dataset.d || 0)); syPaint(); };
A.syCycle = el => {
  const k = el.dataset.k, R = syRes(), it = R.items.find(x => syKey(x) === k); if (!it) return;
  if (it.k === 'flow') SAYST.flow = (it.v % 5) + 1;
  else if (it.k === 'sym') SAYST.sev[it.id] = (it.sev % 3) + 1;
  buzz(8); syPaint();
};
A.sySave = () => {
  const R = syRes(); if (!R.items.length || (R.screen && R.screen.k === 'crisis')) return;
  const done = Store.setDay(R.date, d => SayIt.apply(d, R.items));
  if (!done) { toast('That day could not be saved.', { kind: 'bad' }); return; }
  buzz(12); toast(`Saved to ${syWhen(R.date)}: ${R.items.length} ${R.items.length === 1 ? 'thing' : 'things'}`, { kind: 'ok' });
  if (SAYST.sheet) SAYST.sheet.close();
};
