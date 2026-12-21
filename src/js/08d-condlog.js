/* =====================================================================
   08d · DAY-SHEET BLOCKS FOR CONDITIONS, INTIMACY DETAILS, WATER AND DRINKS
   · each long-term condition gets its own short daily log (fields live in day.x as small whole numbers)
   · intimacy details appear only after "Protected" or "Unprotected" is chosen (or when details already exist)
   · water is counted in mL; alcohol, caffeine and tobacco are entries with a type, an amount and a unit
   Nothing here diagnoses anything: it only records what you notice and measure.
   ===================================================================== */
const MIG_TRIG = [[1, 'Stress'], [2, 'Poor sleep'], [4, 'Skipped a meal'], [8, 'Period or hormones'], [16, 'Food or drink'], [32, 'Bright light or screen'], [64, 'Weather'], [128, 'Strong smell'], [256, 'Travel']];
const ENDO_LOC = [[1, 'Lower belly'], [2, 'Lower back'], [4, 'Pelvis'], [8, 'Bowel or rectum'], [16, 'Bladder'], [32, 'Thighs or legs']];
/* field kinds: sc = none / mild / moderate / severe · tg = on or off · n = counter · mask = several choices stored as bits */
const FLD = {
  acne: { t: 'sc', l: 'Acne today' }, hairR: { t: 'sc', l: 'Unwanted hair growth (new)' }, hairL: { t: 'sc', l: 'Hair thinning or hair loss' }, crave: { t: 'sc', l: 'Sugar or carb cravings' },
  fast: { t: 'tg', l: 'Fasting today', s: 'Vrat, intermittent fasting or skipped meals' },
  tired: { t: 'sc', l: 'Tiredness or low energy' }, cold: { t: 'sc', l: 'Feeling unusually cold' }, hot: { t: 'sc', l: 'Feeling unusually hot or sweaty' },
  palp: { t: 'sc', l: 'Heart racing or fluttering' }, dizz: { t: 'sc', l: 'Dizziness or light-headedness' }, breath: { t: 'sc', l: 'Breathlessness' },
  head: { t: 'sc', l: 'Headache' }, swell: { t: 'sc', l: 'Swelling in feet, ankles or hands' },
  hypoN: { t: 'n', l: 'Low-sugar episodes today', unit: 'times' }, hyper: { t: 'sc', l: 'High-sugar signs (very thirsty, passing urine often)' },
  eLoc: { t: 'mask', l: 'Where is the pain?', o: ENDO_LOC }, eBow: { t: 'sc', l: 'Bowel symptoms (pain, bloating, diarrhoea or constipation)' }, eBla: { t: 'sc', l: 'Bladder symptoms (pain or urgency passing urine)' },
  flood: { t: 'tg', l: 'Flooding or leaking through protection' }, fPress: { t: 'sc', l: 'Pelvic pressure or heaviness' }, fUri: { t: 'sc', l: 'Needing to pass urine more often' }, fBloat: { t: 'sc', l: 'Swollen or bloated belly' },
  mig: { t: 'sc', l: 'Migraine or severe headache today' }, migH: { t: 'n', l: 'How long did it last?', unit: 'hours', step: 1 },
  aura: { t: 'tg', l: 'Aura before the headache', s: 'Zigzag lights, blind spots, tingling or trouble speaking' }, mTrig: { t: 'mask', l: 'Possible triggers', o: MIG_TRIG },
  pdMood: { t: 'sc', l: 'Mood swings or crying easily' }, pdIrr: { t: 'sc', l: 'Irritability or anger' }, pdAnx: { t: 'sc', l: 'Anxious, tense or on edge' },
  pdLow: { t: 'sc', l: 'Feeling hopeless or very low' }, pdFocus: { t: 'sc', l: 'Trouble concentrating' }, pdImp: { t: 'sc', l: 'Trouble at work, study or with people' }
};
/* one log per condition: f = fields, rd = readings that belong to it (quick-add), n = small note, red = field that triggers the emergency note */
const CONDLOG = {
  pcos: { e: '🔵', t: 'PCOS / PCOD (PMOS) log', s: 'Skin, hair, cravings and waist', f: ['acne', 'hairR', 'hairL', 'crave', 'fast'], rd: ['waist'] },
  thyroid: { e: '🦋', t: 'Thyroid log', s: 'How your body feels today', f: ['tired', 'cold', 'hot', 'palp'], n: 'Blood test results such as TSH go in Lab reports.' },
  diabetes: { e: '🩸', t: 'Diabetes log', s: 'Sugar readings and symptoms', f: ['hypoN', 'hyper', 'tired'], rd: ['glu'], n: 'Tick insulin or tablets under Medicines. Your doctor sets your target range.' },
  gdm: { e: '🍬', t: 'Gestational diabetes log', s: 'Sugar readings through the day', f: ['hypoN', 'hyper'], rd: ['glu'], n: 'Log each reading with when it was taken (fasting or after a meal). Your care team sets your target range.' },
  htn: { e: '❤️', t: 'Blood pressure log', s: 'Readings and how you feel', f: ['head', 'dizz', 'swell'], rd: ['bp'] },
  anemia: { e: '🥬', t: 'Iron & anaemia log', s: 'Energy, dizziness and breathlessness', f: ['tired', 'dizz', 'breath'], n: 'Haemoglobin and ferritin results go in Lab reports. Tick iron tablets under Medicines.' },
  endo: { e: '🎯', t: 'Endometriosis log', s: 'Pain, bowel and bladder', f: ['eLoc', 'eBow', 'eBla'], n: 'Rate the pain itself under “How you feel”.' },
  fibroid: { e: '⭕', t: 'Fibroids log', s: 'Bleeding, pressure and bladder', f: ['flood', 'fPress', 'fUri', 'fBloat'], n: 'Log pads or tampons used under Period & flow.' },
  migraine: { e: '🧠', t: 'Migraine log', s: 'Attack, aura and triggers', f: ['mig', 'migH', 'aura', 'mTrig'], n: 'Tick any as-needed medicine under Medicines.' },
  pmdd: { e: '🌩️', t: 'PMS / PMDD daily ratings', s: 'Rate each day to see your pattern', f: ['pdMood', 'pdIrr', 'pdAnx', 'pdLow', 'pdFocus', 'pdImp'], n: 'Daily ratings show whether symptoms follow your cycle. Only a doctor can diagnose PMDD.', care: 1 }
};
const fldHTML = (log, k) => {
  const f = FLD[k]; if (!f) return '';
  if (f.t === 'sc') return xS(log, k, f.l, SC3);
  if (f.t === 'tg') return xT(log, k, f.l, f.s);
  if (f.t === 'n') return xN(log, k, f.l, { unit: f.unit, step: f.step });
  const cur = xv(log, k);
  return `<div class="fld"><span>${esc(f.l)}</span><div class="chips">${f.o.map(o => `<button type="button" class="chip${cur & o[0] ? ' on' : ''}" data-a="dxM" data-k="${k}" data-b="${o[0]}" aria-pressed="${!!(cur & o[0])}">${esc(o[1])}</button>`).join('')}</div></div>`;
};
const fldOn = (log, k) => !!xv(log, k);
function rdMini(P, iso, kinds) {
  return kinds.map(k => {
    const v = VITS.find(x => x[0] === k); if (!v) return '';
    const rows = (P.vit || []).filter(r => r.d === iso && r.k === k).sort((a, b) => (a.t || '').localeCompare(b.t || ''));
    return `<div class="fld"><span>${v[2]} ${esc(v[1])}</span>${rows.length ? `<div class="card list">${rows.map(r => `<button class="li" data-a="vitEdit" data-id="${esc(r.id)}"><span class="li-t"><b>${esc(vitText(r))}</b><small>${r.t ? esc(r.t) : 'time not set'}${r.n ? ' · ' + esc(r.n) : ''}</small></span></button>`).join('')}</div>` : ''}<button class="btn soft" data-a="vitAddK" data-k="${k}">${ic('plus', 16)} Add ${esc(v[1].toLowerCase())}</button></div>`;
  }).join('');
}
function condSections(P, log, iso) {
  return (P.conds || []).filter(c => CONDLOG[c]).map(cid => {
    const c = CONDLOG[cid];
    let inner = '';
    if (c.red && xv(log, c.red)) inner += `<div class="note bad">${ic('alert', 18)}<div><b>Chest pain can be an emergency.</b> If it feels tight or squeezing, spreads to your arm, neck or jaw, or you are struggling to breathe, call <b>112</b> now. Do not drive yourself. <small class="faint">Source: NHS (emergency number changed for India)</small></div></div>`;
    inner += c.f.map(k => fldHTML(log, k)).join('');
    if (c.rd) inner += rdMini(P, iso, c.rd);
    if (c.care) inner += `<div class="note info">${ic('info', 18)}<div>If you ever think about harming yourself, call <b>Tele-MANAS 14416</b> (free, 24×7) or <b>112</b>.</div></div>`;
    if (c.n) inner += `<p class="tiny faint">${esc(c.n)}</p>`;
    const n = c.f.filter(k => fldOn(log, k)).length + (c.rd ? (P.vit || []).filter(r => r.d === iso && c.rd.includes(r.k)).length : 0);
    return secHTML('x_' + cid, c.e, c.t, c.s, inner, n || '');
  }).join('');
}
A.dxM = el => { const k = el.dataset.k, b = +el.dataset.b; dset(d => { d.x = d.x || {}; const cur = d.x[k] || 0, n = cur & b ? cur & ~b : cur | b; if (n) d.x[k] = n; else delete d.x[k]; }); buzz(6); };
A.dxClr = el => { const k = el.dataset.k; dset(d => { if (d.x) { delete d.x[k]; if (!Object.keys(d.x).length) delete d.x; } }); };
A.vitAddK = el => openVital(DaySheet.iso || todayISO(), null, { k: el.dataset.k });

/* ---------- intimacy: None / Protected / Unprotected. Desire is always there; details only after Protected or Unprotected ---------- */
const INTIM_SYM = ['libido', 'painsex', 'postcoital'];
const intimHas = log => !!(log.sex || isNum(log.desire) || (log.sym && INTIM_SYM.some(id => log.sym[id])));
/* the emergency-contraception toggle is relevant for a few days after unprotected sex */
const ecRelevant = (P, d) => { for (let i = 0; i <= 5; i++) { const l = P.days[isoOf(d - i)]; if (l && l.sex === 'unprotected') return true; } return !!xv(P.days[isoOf(d)] || {}, 'ec'); };
function intimBlock(P, log) {
  const sx = log.sex || '', sy = log.sym || {};
  let h = segHTML('dSex', [['', 'None'], ['protected', 'Protected'], ['unprotected', 'Unprotected']], sx);
  h += sliderHTML('desire', 'Desire', '#f472b6', log.desire, ['Low', 'High']);
  if (!sx && !INTIM_SYM.some(id => sy[id])) return h + '<p class="tiny faint mt8">Choose Protected or Unprotected to add more details.</p>';
  if (sx === 'unprotected') h += `<div class="note info">${ic('info', 18)}<div>If you do not want a pregnancy, a pharmacist or doctor can explain emergency contraception. It works best the sooner it is used.</div></div>`;
  h += `<div class="fld"><span>Intimate health</span><div class="chips">${INTIM_SYM.map(id => SYM[id]).map(s => symChip(s, sy[s.id] || 0, 'dSym')).join('')}</div></div>`;
  if (sy.postcoital) h += `<div class="note bad">${ic('alert', 18)}<div><b>Bleeding after sex should be checked.</b> Please see your doctor.</div></div>`;
  return h;
}

/* ---------- water in mL ---------- */
const fmtMl = n => (Math.round(n) || 0).toLocaleString('en-IN') + ' mL';
function waterBlock(log) {
  const S = Store.settings, g = S.glassMl || 250, b = S.bottleMl || 500, custom = S.waterGoal || 0, goal = custom || g * 8, ml = log.waterMl || 0;
  const pct = Math.min(100, Math.round(ml / goal * 100)), gl = Math.round(ml / g * 10) / 10;
  return `<div class="fld"><div class="row sp"><span>Water</span><b class="big-n">${esc(fmtMl(ml))}</b></div>
    <div class="bar water" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Water so far today: ${pct} percent of your goal"><i style="width:${pct}%"></i></div>
    <div class="row sp tiny"><span><b>${pct >= 100 ? '✓ Goal reached' : pct + '% of your goal'}</b> · ${gl} ${gl === 1 ? 'glass' : 'glasses'}</span><span class="faint">${custom ? 'Your goal' : 'Goal'}: ${esc(fmtMl(goal))}</span></div>
    ${custom ? '' : '<p class="tiny faint">The NHS suggests 6 to 8 glasses of fluid a day (all drinks count). You may need more in hot weather, when active, pregnant or breastfeeding. Set your own goal below.</p>'}
    <div class="chips mt4"><button type="button" class="chip" data-a="dWater" data-d="${-g}" ${ml ? '' : 'disabled'}>− ${g} mL</button><button type="button" class="chip" data-a="dWater" data-d="${g}">+ Glass ${g} mL</button><button type="button" class="chip" data-a="dWater" data-d="${b}">+ Bottle ${b} mL</button></div>
    <div class="row sp tiny"><button class="link" data-a="waterSet">Exact amount, glass size or goal</button>${ml ? '<button class="link" data-a="dClear" data-k="waterMl">Clear</button>' : ''}</div>
    <div class="tiny"><button class="link" data-a="openAlarms">${ic('bell', 13)} Set water alarms</button></div></div>`;
}
A.dWater = el => { const dl = +el.dataset.d; dset(d => { const n = clamp((d.waterMl || 0) + dl, 0, 20000); if (n > 0) d.waterMl = n; else delete d.waterMl; }); buzz(8); };
A.waterSet = () => {
  const iso = DaySheet.iso, S = Store.settings, log = Store.active().days[iso] || {};
  openForm({
    title: 'Water', label: 'Water', cls: '', saveLabel: 'Save', draft: { ml: log.waterMl || '', g: S.glassMl || 250, b: S.bottleMl || 500, goal: S.waterGoal || '' },
    render: () => `${F.num('ml', 'Water so far on this day', { unit: 'mL', min: 0, max: 20000, step: 50 })}<div class="two">${F.num('g', 'One glass', { unit: 'mL', min: 50, max: 1000, step: 10 })}${F.num('b', 'One bottle', { unit: 'mL', min: 100, max: 3000, step: 50 })}</div>${F.num('goal', 'Daily goal (optional)', { unit: 'mL', min: 0, max: 10000, step: 50, hint: 'Leave empty to use about 8 glasses a day. If your doctor limits your fluids, enter that limit.' })}`,
    save: D => {
      const ok = (v, lo, hi) => v === undefined || v === '' || (v >= lo && v <= hi);
      if (!ok(D.ml, 0, 20000) || !ok(D.g, 50, 1000) || !ok(D.b, 100, 3000) || !ok(D.goal, 0, 10000)) return 'One of the amounts is out of range.';
      Store.setSettings({ glassMl: Math.round(D.g) || 250, bottleMl: Math.round(D.b) || 500, waterGoal: Math.round(D.goal) || 0 });
      Store.setDay(iso, d => { const n = Math.round(D.ml) || 0; if (n > 0) d.waterMl = n; else delete d.waterMl; });
      return '';
    }
  });
};

/* ---------- caffeine, alcohol and tobacco entries ---------- */
const INTAKE = {
  caf: { cat: CAFT, title: 'Caffeinated drink', add: 'Add a tea, coffee or other drink', head: 'Tea, coffee and other caffeinated drinks', max: 1500, sizes: t => t[4] },
  drk: { cat: ALCT, title: 'Alcoholic drink', add: 'Add an alcoholic drink', head: 'Alcoholic drinks', max: 3000, sizes: t => t[5] },
  tbc: { cat: TOBT, title: 'Tobacco or nicotine', add: 'Add tobacco or nicotine', head: 'Tobacco and nicotine' }
};
const intakeLine = (g, e) => {
  const t = INTAKE[g].cat.find(c => c[0] === e.k) || INTAKE[g].cat[0];
  const sub = g === 'drk' ? `${e.ml} mL · ${e.abv}% alcohol · ${alcG(e)} g pure alcohol` : g === 'caf' ? `${e.ml} mL` : `${e.n} ${t[3]}`;
  return { e: t[2], b: t[1], s: sub };
};
function intakeGroup(log, g, st, P) {
  const list = log[g] || [], I = INTAKE[g];
  const rows = list.map((e, i) => { const r = intakeLine(g, e); return `<button class="li" data-a="intakeEdit" data-g="${g}" data-n="${i}"><span class="li-i">${r.e}</span><span class="li-t"><b>${esc(r.b)}</b><small>${esc(r.s)}</small></span></button>`; }).join('');
  let tot = '';
  if (list.length && g === 'drk') tot = `Total ${list.reduce((s, e) => s + e.ml, 0)} mL · ${Math.round(list.reduce((s, e) => s + alcG(e), 0) * 10) / 10} g pure alcohol`;
  if (list.length && g === 'caf') tot = `Total ${list.reduce((s, e) => s + e.ml, 0)} mL`;
  const legacy = { caf: ['caff', 'cups'], drk: ['alc', 'drinks'], tbc: ['tob', 'sticks'] }[g];
  const lg = xv(log, legacy[0]) ? `<div class="note info">${ic('info', 18)}<div>Earlier entry: ${xv(log, legacy[0])} ${legacy[1]} with no size recorded. Add exact entries to replace it. <button class="link" data-a="dxClr" data-k="${legacy[0]}">Remove it</button></div></div>` : '';
  let warn = '';
  if (g === 'drk' && list.length && (st === 'preg' || (P.modes || {}).ttc)) warn = `<div class="note warn">${ic('info', 18)}<div>The UK Chief Medical Officers advise that if you are pregnant or planning a pregnancy, the safest approach is not to drink alcohol at all. There is no known safe level. <small class="faint">Source: NHS</small></div></div>`;
  if (g === 'caf' && list.length && st === 'preg') warn = `<div class="note warn">${ic('info', 18)}<div>In pregnancy, keep caffeine to 200 mg a day or less. A cup of instant coffee has about 100 mg, a cup of tea 75 mg, a can of cola 40 mg and a 250 mL can of energy drink 80 mg. <small class="faint">Source: NHS</small></div></div>`;
  return `<div class="fld"><span>${esc(I.head)}</span>${rows ? `<div class="card list">${rows}</div>` : ''}${tot ? `<div class="tiny muted">${esc(tot)}</div>` : ''}${lg}${warn}<button class="btn soft" data-a="intakeAdd" data-g="${g}" ${list.length >= (g === 'tbc' ? 8 : 12) ? 'disabled' : ''}>${ic('plus', 16)} ${esc(I.add)}</button></div>`;
}
function openIntake(g, idx) {
  const iso = DaySheet.iso, I = INTAKE[g], log = Store.active().days[iso] || {}, e = idx != null ? (log[g] || [])[idx] : null, first = I.cat[0];
  const draft = e ? Object.assign({}, e) : g === 'drk' ? { k: first[0], ml: first[3], abv: first[4] } : g === 'caf' ? { k: first[0], ml: first[3] } : { k: first[0], n: 1 };
  openForm({
    title: (e ? 'Edit: ' : 'Add: ') + I.title, label: I.title, draft,
    render: D => {
      const t = I.cat.find(c => c[0] === D.k) || first;
      let f = F.chips('k', g === 'tbc' ? 'What was it?' : 'What was it?', I.cat.map(c => [c[0], c[1], c[2]]), { rr: 1 });
      if (g === 'tbc') return f + F.num('n', 'How many', { unit: t[3], min: 1, max: 99, step: 1 });
      f += F.chips('ml', 'Usual sizes', I.sizes(t).map(v => [v, v + ' mL']), { rr: 1 }) + F.num('ml', 'Exact amount', { unit: 'mL', min: 10, max: I.max, step: 5 });
      if (g === 'drk') f += F.num('abv', 'Alcohol strength', { unit: '% ABV', min: 0.5, max: 95, step: 0.5, hint: 'Printed on the bottle as “ABV” or “% vol”. The usual strength is filled in for you.' });
      return f;
    },
    onChange: (k, D) => { if (k === 'k' && !e && g !== 'tbc') { const t = I.cat.find(c => c[0] === D.k); if (t) { D.ml = t[3]; if (g === 'drk') D.abv = t[4]; } } },
    save: D => {
      let r;
      if (g === 'tbc') { if (!(D.n >= 1 && D.n <= 99)) return 'Enter how many (1 to 99).'; r = { k: D.k, n: Math.round(D.n) }; }
      else {
        if (!(D.ml >= 10 && D.ml <= I.max)) return `Enter the amount in mL (10 to ${I.max}).`;
        r = { k: D.k, ml: Math.round(D.ml) };
        if (g === 'drk') { if (!(D.abv >= 0.5 && D.abv <= 95)) return 'Enter the strength as a percentage (0.5 to 95).'; r.abv = Math.round(D.abv * 10) / 10; }
      }
      Store.setDay(iso, d => { d[g] = d[g] || []; if (e) d[g][idx] = r; else d[g].push(r); });
      return '';
    },
    del: e ? () => Store.setDay(iso, d => { d[g].splice(idx, 1); if (!d[g].length) delete d[g]; }) : null, delTitle: 'Delete this entry?', delDone: 'Entry deleted'
  });
}
A.intakeAdd = el => openIntake(el.dataset.g, null);
A.intakeEdit = el => openIntake(el.dataset.g, +el.dataset.n);
A.dExI = el => { const v = +el.dataset.v; dset(d => { if (v) d.exInt = v; else delete d.exInt; }); };
