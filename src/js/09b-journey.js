/* =====================================================================
   09b · MY JOURNEY & MY DETAILS — life stage, short-term modes, conditions; age and basics
   Stage = where she is now (one). Modes = situational and time-bound (can stack). Conditions = long-term.
   ===================================================================== */
const MODE_KEYS = ['ttc', 'contra', 'delay', 'bf'];
function journeyDraft(P) {
  const m = P.modes || {};
  return {
    stage: P.stage || 'cycle', conds: (P.conds || []).slice(),
    m_ttc: !!m.ttc, m_contra: !!m.contra, m_delay: !!m.delay, m_bf: !!m.bf,
    ttc: { since: m.ttc ? m.ttc.since : '' }, contra: { m: m.contra ? m.contra.m : 'copc', since: m.contra ? m.contra.since : '' },
    delay: { med: m.delay ? m.delay.med : '', from: m.delay ? m.delay.from : '', to: m.delay ? m.delay.to : '' }, bf: { since: m.bf ? m.bf.since : '' },
    preg: P.preg ? deep(P.preg) : { m: 'lmp', lmp: '', edd: '', mult: false }, pp: P.pp ? deep(P.pp) : { date: '', mode: '' }
  };
}
function modeBlock(m, D) {
  const on = D['m_' + m]; let h = F.chk('m_' + m, MODE[m].l, MODE[m].d);
  if (!on) return h;
  if (m === 'ttc') h += F.date('ttc.since', 'Trying since', { max: todayMax() });
  if (m === 'contra') h += F.sel('contra.m', 'Method', CONTRA.map(c => [c.id, c.l])) + F.date('contra.since', 'Using since', { max: todayMax() }) + `<p class="tiny faint">Add your pill, patch or ring under <b>My medicines</b> to get daily ticks and pack days.</p>`;
  if (m === 'delay') h += F.text('delay.med', 'Medicine prescribed', { ph: 'As on your prescription', max: 40 }) + `<div class="two">${F.date('delay.from', 'First dose')}${F.date('delay.to', 'Last dose')}</div><p class="tiny faint">Use only as your doctor or pharmacist advised.</p>`;
  if (m === 'bf') h += F.date('bf.since', 'Breastfeeding since', { max: todayMax() });
  return `<div class="card pad col gap14" style="padding-top:4px">${h}</div>`;
}
function journeyForm(D) {
  const st = D.stage, allowed = STAGE_MODES[st] || [], T = Store.today();
  let h = `<div class="fld"><span>Where are you right now?</span><div class="card list">${STAGES.map(s => `<button type="button" class="li choice${st === s.id ? ' on' : ''}" data-a="drV" data-dk="stage" data-v="${s.id}" aria-pressed="${st === s.id}"><span class="li-i">${s.e}</span><span class="li-t"><b>${esc(s.l)}</b><small>${esc(s.d)}</small></span><i class="radio"></i></button>`).join('')}</div></div>`;
  if (st === 'preg') {
    const pg = D.preg, k = pg.m === 'lmp' ? 'preg.lmp' : 'preg.edd', g = Preg.ga({ m: pg.m, lmp: pg.lmp, edd: pg.edd }, T);
    h += `<div class="card pad col gap14"><b>Your pregnancy</b>${F.seg('preg.m', 'I know my…', [['lmp', 'Last period date'], ['edd', 'Due date']])}
      ${F.date(k, pg.m === 'lmp' ? 'First day of last period' : 'Due date (from your doctor or scan)', pg.m === 'lmp' ? { max: todayMax() } : {})}
      ${g ? (g.days < 0 || g.days > 300 ? `<div class="note warn">${ic('alert', 18)}<div>That date doesn’t look right for a current pregnancy.</div></div>` : `<div class="note ok">${ic('check', 18)}<div>Week <b>${g.w}+${g.d}</b> · trimester ${g.tri} · due <b>${esc(fShort(g.edd))}</b></div></div>`) : ''}
      ${F.chk('preg.mult', 'Expecting twins or more')}</div>`;
  }
  if (st === 'pp') h += `<div class="card pad col gap14"><b>Your baby’s birth</b>${F.date('pp.date', 'Date of delivery', { max: todayMax() })}${F.chips('pp.mode', 'How was your baby born? (optional)', [['vag', 'Vaginal'], ['cs', 'C-section'], ['asst', 'Assisted']], { clr: 1 })}</div>`;
  if (allowed.length) h += `<div class="grp">Also happening now</div>${allowed.map(m => modeBlock(m, D)).join('')}`;
  h += F.multi('conds', 'Long-term health conditions (tick any)', CONDS.filter(c => c.id !== 'gdm' || st === 'preg' || st === 'pp').map(c => [c.id, c.l, c.e]));
  return h + `<p class="tiny faint">Your choices tune the symptoms, tips and guides you see. Lumi shares general health information. It is not a diagnosis and does not replace your doctor.</p>`;
}
function journeySave(D) {
  const st = D.stage, ok = STAGE_MODES[st] || [], T = Store.today(), modes = {};
  if (st === 'preg') { const g = Preg.ga({ m: D.preg.m, lmp: D.preg.lmp, edd: D.preg.edd }, T); if (g && (g.days < 0 || g.days > 300)) return 'Please check your pregnancy date.'; }
  if (st === 'pp' && validISO(D.pp.date) && dnOf(D.pp.date) > T) return 'The delivery date can’t be in the future.';
  if (D.m_delay && validISO(D.delay.from) && validISO(D.delay.to) && D.delay.to < D.delay.from) return 'The last dose is before the first dose.';
  MODE_KEYS.forEach(k => { if (D['m_' + k] && ok.includes(k)) modes[k] = deep(D[k]); });
  const conds = D.conds.filter(c => c !== 'gdm' || st === 'preg' || st === 'pp');
  const c = cleanProfile({ stage: st, modes, conds, preg: st === 'preg' ? D.preg : null, pp: st === 'pp' ? D.pp : null });
  const P = Store.active(), goal = modes.ttc ? 'conceive' : (modes.contra && modes.contra.m === 'fam') ? 'avoid' : (st === 'peri' || st === 'meno') ? 'peri' : (['conceive', 'avoid', 'peri'].includes(P.goal) ? 'track' : P.goal);
  Store.mutate('Update my journey', p => { p.stage = c.stage; p.modes = c.modes; p.conds = c.conds; p.preg = c.preg; p.pp = c.pp; p.goal = goal; });
  return '';
}
function openJourney() {
  Sheet.closeAll();
  openForm({ title: 'My journey', label: 'My journey', draft: journeyDraft(Store.active()), render: journeyForm, save: journeySave, onChange: (k, D) => { if (k === 'stage') MODE_KEYS.forEach(m => { if (!(STAGE_MODES[D.stage] || []).includes(m)) D['m_' + m] = false; }); } });
}
A.openJourney = openJourney;

/* a one-line summary used on Today and in More */
function journeyChips(P) {
  const st = STAGE[P.stage || 'cycle'], m = P.modes || {}, out = [`<span class="chip ro">${st.e} ${esc(st.l)}</span>`];
  MODE_KEYS.forEach(k => { if (m[k]) out.push(`<span class="chip ro">${MODE[k].e} ${esc(MODE[k].l)}</span>`); });
  (P.conds || []).forEach(c => { if (COND[c]) out.push(`<span class="chip ro">${COND[c].e} ${esc(COND[c].l)}</span>`); });
  return out.join('');
}

/* ---------- my details: age, height, blood group, allergies, emergency contact, doctor ---------- */
function openDetails(keep) {
  const P = Store.active(), T = Store.today(), a = Health.ageOf(P, T);
  if (!keep) Sheet.closeAll();
  openForm({
    title: 'About me', label: 'About me', draft: { age: a == null ? '' : a, dob: P.dob || '', ht: P.ht || '', bg: P.bg || '', allg: P.allg || '', ecn: (P.ec || {}).n || '', ecp: (P.ec || {}).ph || '', drn: (P.dr || {}).n || '', drp: (P.dr || {}).ph || '' },
    render: () => `${F.num('age', 'Age', { unit: 'years', min: 5, max: 110, step: 1, hint: 'Lumi keeps this up to date for you.' })}
      ${F.date('dob', 'Date of birth (optional)', { max: todayMax(), hint: 'If you add this, your age is worked out from it.' })}
      <div class="two">${F.num('ht', 'Height', { unit: 'cm', min: 80, max: 230, step: 1 })}${F.sel('bg', 'Blood group', [['', 'Not sure']].concat(BLOOD.map(b => [b, b])))}</div>
      <p class="sm muted">Weight and measurements are in <b>My details &amp; body</b>: ${esc(bodyLine(P, T))}.</p>
      ${F.text('allg', 'Allergies (medicines, food…)', { ph: 'e.g. Penicillin', max: 200 })}
      <div class="grp">Emergency contact</div><div class="two">${F.text('ecn', 'Name', { max: 40 })}${F.text('ecp', 'Phone', { max: 20, type: 'tel', mode: 'tel' })}</div>
      <div class="grp">My doctor</div><div class="two">${F.text('drn', 'Name', { max: 40 })}${F.text('drp', 'Phone', { max: 20, type: 'tel', mode: 'tel' })}</div>
      <p class="tiny faint">These stay on this device. They appear in your doctor report only if you include them.</p>`,
    save: D => {
      if (D.age !== '' && D.age != null && (D.age < 5 || D.age > 110)) return 'Please enter an age between 5 and 110.';
      if (D.dob && dnOf(D.dob) > T) return 'Date of birth can’t be in the future.';
      const c = cleanProfile({ age: D.age !== '' && D.age != null ? { v: D.age, on: isoOf(T) } : null, dob: D.dob || '', ht: D.ht, bg: D.bg, allg: D.allg, ec: { n: D.ecn, ph: D.ecp }, dr: { n: D.drn, ph: D.drp } });
      Store.mutate('Update my details', p => { p.age = c.age; p.dob = c.dob; p.ht = c.ht; p.bg = c.bg; p.allg = c.allg; p.ec = c.ec; p.dr = c.dr; });
      return '';
    }
  });
}
A.openDetails = el => openDetails(!!(el && el.dataset && el.dataset.keep));
