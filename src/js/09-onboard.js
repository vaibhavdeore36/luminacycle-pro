/* =====================================================================
   09 · ONBOARDING — welcome, profile, last period, privacy
   ===================================================================== */
const OB0 = () => ({ step: 0, name: '', avatar: '🌸', age: '', stage: 'cycle', stageSet: false, modes: {}, cm: 'copc', conds: [], last: '', prev: '', plen: 5, clen: 28, pregM: 'lmp', pregDate: '', ppDate: '', ppMode: 'vag', pin: false, remind: true });
const OB = OB0();
const AVATARS = ['🌸', '🌙', '🦋', '🌿', '🔥', '💜', '🍑', '⭐', '🌊', '🦄'];
function startOnboarding() {
  Object.assign(OB, OB0());
  let el = $('#ob'); if (!el) { el = document.createElement('div'); el.id = 'ob'; el.className = 'ob'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Welcome'); document.body.appendChild(el); }
  drawOB();
}
const obClose = () => { const el = $('#ob'); if (el) el.remove(); };
function drawOB() {
  const el = $('#ob'); if (!el) return; const T = isoOf(Store.today()), keep = $('.ob-in', el) ? $('.ob-in', el).scrollTop : 0;
  const prog = OB.step > 0 ? `<div class="dots-p">${[1, 2, 3, 4].map(i => `<i class="${OB.step >= i ? 'on' : ''}"></i>`).join('')}</div>` : '';
  let body = '', foot = '';
  if (OB.step === 0) {
    body = `<div class="logo big">LC</div><h1>Your cycle.<br>Your data.<br><span class="grad">Only yours.</span></h1>
      <p class="muted">LuminaCycle Pro learns your rhythm, predicts your period and fertile window, and spots patterns in how you feel — without an account, a cloud or any tracking.</p>
      <div class="col gap14 mt8">
        <div class="feat"><span class="e">🔒</span><div><b>Private by design</b><span>Everything stays on this device. The app can’t reach the internet.</span></div></div>
        <div class="feat"><span class="e">🧠</span><div><b>Gets smarter every cycle</b><span>Learns your cycle length, ovulation timing and symptom patterns.</span></div></div>
        <div class="feat"><span class="e">💾</span><div><b>Export, import, encrypt</b><span>Backups, spreadsheets, calendar reminders and a doctor-ready report.</span></div></div>
      </div>`;
    foot = `<button class="btn primary block" data-a="obNext">Get started</button><div class="btns"><button class="btn ghost" data-a="pickImport">${ic('upload', 17)} Restore backup</button><button class="btn ghost" data-a="obDemo">${ic('sparkle', 17)} Try demo data</button></div>`;
  } else if (OB.step === 1) {
    body = `${prog}<h1>Let’s personalise it</h1><label class="fld"><span>What should I call you? (optional)</span><input class="inp" maxlength="40" autocomplete="off" placeholder="Your name or nickname" value="${esc(OB.name)}" data-c="obF" data-k="name"></label>
      <div class="fld"><span>Pick an avatar</span><div class="chips">${AVATARS.map(e => `<button class="chip${OB.avatar === e ? ' on' : ''}" data-a="obAvatar" data-v="${e}" aria-label="Avatar ${e}"><span class="e">${e}</span></button>`).join('')}</div></div>`;
    foot = `<button class="btn primary block" data-a="obNext">Continue</button><button class="btn ghost block" data-a="obBack">Back</button>`;
  } else if (OB.step === 2) {
    const allowed = STAGE_MODES[OB.stage] || [];
    body = `${prog}<h1>About you</h1><p class="muted">This tailors what you log and what Lumi shows you. You can change it any time in <b>My journey</b>.</p>
      <label class="fld"><span>Your age</span><input class="inp" type="number" inputmode="numeric" min="8" max="99" placeholder="e.g. 28" value="${esc(OB.age)}" data-c="obAge"></label>
      <div class="fld"><span>Where are you right now?</span><div class="col">${STAGES.map(s => `<button class="opt${OB.stage === s.id ? ' on' : ''}" data-a="obStage" data-v="${s.id}"><span class="e">${s.e}</span><span><b>${esc(s.l)}</b><small>${esc(s.d)}</small></span></button>`).join('')}</div></div>
      ${allowed.length ? `<div class="fld"><span>Also (optional)</span><div class="chips">${allowed.map(m => `<button class="chip${OB.modes[m] ? ' on' : ''}" data-a="obMode" data-v="${m}"><span class="e">${MODE[m].e}</span>${esc(MODE[m].l)}</button>`).join('')}</div></div>` : ''}
      ${OB.modes.contra ? `<label class="fld"><span>Which method?</span><select class="inp" data-c="obCm">${CONTRA.map(c => `<option value="${c.id}"${OB.cm === c.id ? ' selected' : ''}>${esc(c.l)}</option>`).join('')}</select></label>` : ''}
      <div class="fld"><span>Health conditions (optional)</span><div class="chips">${CONDS.filter(c => c.id !== 'gdm' || OB.stage === 'preg' || OB.stage === 'pp').map(c => `<button class="chip${OB.conds.includes(c.id) ? ' on' : ''}" data-a="obCond" data-v="${c.id}"><span class="e">${c.e}</span>${esc(c.l)}</button>`).join('')}</div></div>
      <div class="note">${ic('shield', 18)}<div>Everything stays on this device. Lumi shares general health information, not a diagnosis.</div></div>`;
    foot = `<button class="btn primary block" data-a="obNext">Continue</button><button class="btn ghost block" data-a="obBack">Back</button>`;
  } else if (OB.step === 3 && OB.stage === 'preg') {
    const pg = obPreg(), g = pg && Preg.ga(pg, Store.today()), bad = pg && (g.days < 0 || g.days > 300);
    body = `${prog}<h1>Your pregnancy</h1><p class="muted">Dates let Lumi show your week and due date. A due date from a scan, if you have one, is more accurate.</p>
      <div class="fld"><span>I know my…</span>${segHTML('obPregM', [['lmp', 'Last period date'], ['edd', 'Due date']], OB.pregM)}</div>
      <label class="fld"><span>${OB.pregM === 'edd' ? 'Due date' : 'First day of last period'}</span><input class="inp" type="date" ${OB.pregM === 'lmp' ? `max="${T}"` : ''} value="${esc(OB.pregDate)}" data-c="obF" data-k="pregDate"></label>
      ${pg ? (bad ? `<div class="note warn">${ic('alert', 18)}<div>That date doesn’t look right for a current pregnancy.</div></div>` : `<div class="note ok">${ic('check', 18)}<div>About <b>week ${g.w}</b> · trimester ${g.tri} · due <b>${esc(fShort(g.edd))}</b></div></div>`) : ''}`;
    foot = `<button class="btn primary block" data-a="obNext">Continue</button><div class="btns"><button class="btn ghost" data-a="obBack">Back</button><button class="btn ghost" data-a="obSkipDates">I’ll add it later</button></div>`;
  } else if (OB.step === 3 && OB.stage === 'pp') {
    body = `${prog}<h1>Your baby’s birth</h1><p class="muted">Congratulations. This lets Lumi follow your recovery week by week.</p>
      <label class="fld"><span>Date of delivery</span><input class="inp" type="date" max="${T}" value="${esc(OB.ppDate)}" data-c="obF" data-k="ppDate"></label>
      <div class="fld"><span>How was your baby born? (optional)</span>${segHTML('obPpM', [['vag', 'Vaginal'], ['cs', 'C-section'], ['asst', 'Assisted'], ['', 'Skip']], OB.ppMode)}</div>`;
    foot = `<button class="btn primary block" data-a="obNext">Continue</button><div class="btns"><button class="btn ghost" data-a="obBack">Back</button><button class="btn ghost" data-a="obSkipDates">I’ll add it later</button></div>`;
  } else if (OB.step === 3) {
    const derived = validISO(OB.last) && validISO(OB.prev) && dnOf(OB.prev) < dnOf(OB.last) ? dnOf(OB.last) - dnOf(OB.prev) : 0;
    body = `${prog}<h1>Your last period</h1><p class="muted">Dates make predictions possible. Don’t remember exactly? An estimate is fine — you can edit it any time.</p>
      <div class="two"><label class="fld"><span>Last period started</span><input class="inp" type="date" max="${T}" value="${esc(OB.last)}" data-c="obF" data-k="last"></label><label class="fld"><span>The one before (optional)</span><input class="inp" type="date" max="${T}" value="${esc(OB.prev)}" data-c="obF" data-k="prev"></label></div>
      ${derived ? (derived >= 15 && derived <= 60 ? `<div class="note ok">${ic('check', 18)}<div>That gives a cycle length of <b>${derived} days</b> — I’ll use it as your starting estimate.</div></div>` : `<div class="note warn">${ic('alert', 18)}<div>Those dates are ${derived} days apart, which is unusual — double-check them, or leave the second one blank.</div></div>`) : ''}
      <div class="card pad col gap14"><div class="row sp"><div><b>Period length</b><div class="tiny muted">Days of bleeding</div></div>${stepHTML('plen', OB.plen, { min: 1, max: 14, step: 1, scope: 'ob', unit: 'd' })}</div>
      <div class="row sp"><div><b>Cycle length</b><div class="tiny muted">${derived >= 15 && derived <= 60 ? 'Taken from your dates' : 'Typical: 21–35 days'}</div></div>${stepHTML('clen', derived >= 15 && derived <= 60 ? derived : OB.clen, { min: 15, max: 60, step: 1, scope: 'ob', unit: 'd' })}</div></div>`;
    foot = `<button class="btn primary block" data-a="obNext">Continue</button><div class="btns"><button class="btn ghost" data-a="obBack">Back</button><button class="btn ghost" data-a="obSkipDates">I’m not sure</button></div>`;
  } else {
    body = `${prog}<h1>Keep it yours</h1><p class="muted">Optional extras — you can change all of this later in <b>More</b>.</p>
      <div class="card list"><button class="li" data-a="lockSetup"><span class="li-i violet">${ic('lock', 19)}</span><span class="li-t"><b>PIN lock</b><small>${OB.pin ? 'PIN is set ✓' : 'Keep the app private on a shared or unlocked phone'}</small></span>${ic('chevR', 18)}</button>
      <label class="li sw-row"><span class="li-i amber">${ic('bell', 19)}</span><span class="li-t"><b>Period heads-up</b><small>A reminder in the app a couple of days before</small></span><span class="sw"><input type="checkbox" data-c="obRemind" ${OB.remind ? 'checked' : ''}><i></i></span></label></div>
      <div class="note">${ic('shield', 18)}<div><b>Your data lives only on this device.</b> Make a backup now and then (More → Data &amp; backup) so you never lose it — there’s no cloud copy.</div></div>
      <div class="note warn">${ic('info', 18)}<div>Predictions are estimates and <b>not a contraceptive</b> or medical advice.</div></div>`;
    foot = `<button class="btn primary block" data-a="obFinish">Start tracking</button><button class="btn ghost block" data-a="obBack">Back</button>`;
  }
  el.innerHTML = `<div class="ob-in">${body}</div><div class="ob-ft">${foot}</div>`;
  const inn = $('.ob-in', el); if (inn) inn.scrollTop = keep;
}
A.obNext = () => {
  buzz(8); const T = Store.today();
  if (OB.step === 2 && OB.age !== '' && (+OB.age < 8 || +OB.age > 99)) { toast('Please enter an age between 8 and 99', { kind: 'bad' }); return; }
  if (OB.step === 3 && OB.stage !== 'preg' && OB.stage !== 'pp' && validISO(OB.last) && dnOf(OB.last) > T) { toast('The last period can’t be in the future', { kind: 'bad' }); return; }
  if (OB.step === 3 && OB.stage === 'pp' && validISO(OB.ppDate) && dnOf(OB.ppDate) > T) { toast('The delivery date can’t be in the future', { kind: 'bad' }); return; }
  if (OB.step === 3 && OB.stage === 'preg' && obPreg()) { const g = Preg.ga(obPreg(), T); if (g.days < 0 || g.days > 300) { toast('That pregnancy date doesn’t look right', { kind: 'bad' }); return; } }
  OB.step = OB.step === 2 && OB.stage === 'meno' ? 4 : OB.step + 1; drawOB();
};
A.obBack = () => { OB.step = OB.step === 4 && OB.stage === 'meno' ? 2 : Math.max(0, OB.step - 1); drawOB(); };
const obPreg = () => validISO(OB.pregDate) ? { m: OB.pregM, lmp: OB.pregM === 'lmp' ? OB.pregDate : '', edd: OB.pregM === 'edd' ? OB.pregDate : '' } : null;
A.obStage = el => { OB.stage = el.dataset.v; OB.stageSet = true; const ok = STAGE_MODES[OB.stage] || []; Object.keys(OB.modes).forEach(m => { if (!ok.includes(m)) delete OB.modes[m]; }); if (OB.stage !== 'preg' && OB.stage !== 'pp') OB.conds = OB.conds.filter(c => c !== 'gdm'); drawOB(); };
A.obMode = el => { const m = el.dataset.v; if (OB.modes[m]) delete OB.modes[m]; else OB.modes[m] = true; drawOB(); };
A.obCond = el => { const c = el.dataset.v, i = OB.conds.indexOf(c); if (i < 0) OB.conds.push(c); else OB.conds.splice(i, 1); drawOB(); };
A.obPregM = el => { OB.pregM = el.dataset.v; OB.pregDate = ''; drawOB(); };
A.obPpM = el => { OB.ppMode = el.dataset.v; drawOB(); };
C.obAge = el => { OB.age = el.value === '' ? '' : String(clamp(Math.round(+el.value) || 0, 0, 120)); const n = +OB.age; if (!OB.stageSet && n) OB.stage = n < 20 ? 'teen' : (OB.stage === 'teen' ? 'cycle' : OB.stage); Press.later('ob', drawOB); };
C.obCm = el => { OB.cm = el.value; };
A.obAvatar = el => { OB.avatar = el.dataset.v; drawOB(); };
A.obSkipDates = () => { OB.last = ''; OB.prev = ''; OB.pregDate = ''; OB.ppDate = ''; OB.step = 4; drawOB(); };
C.obF = el => { OB[el.dataset.k] = el.value; if (el.dataset.k !== 'name') Press.later('ob', drawOB); };
C.obRemind = el => { OB.remind = el.checked; };
STEP.ob = (k, delta) => { const lim = { plen: [1, 14], clen: [15, 60] }[k]; OB[k] = clamp(OB[k] + delta, lim[0], lim[1]); if (k === 'clen') OB.prev = ''; drawOB(); };
async function obFinish(demo) {
  const T = Store.today();
  let p;
  if (demo) { const dm = Engine.makeDemo(T); p = Store.addProfile({ name: 'Demo', avatar: '🧪', goal: 'conceive', cycleLen: dm.cycleLen, periodLen: dm.periodLen, days: dm.days, meds: dm.meds, track: dm.track }); }
  else {
    const cyc = OB.stage === 'cycle' || OB.stage === 'teen' || OB.stage === 'peri', days = {}, add = iso => { for (let i = 0; i < OB.plen; i++) { const d = dnOf(iso) + i; if (d <= T) days[isoOf(d)] = { flow: i === OB.plen - 1 && OB.plen >= 4 ? 2 : 3 }; } };
    let clen = OB.clen;
    if (cyc && validISO(OB.prev) && validISO(OB.last) && dnOf(OB.prev) < dnOf(OB.last)) { const g = dnOf(OB.last) - dnOf(OB.prev); if (g >= 15 && g <= 60) { add(OB.prev); clen = g; } }
    if (cyc && validISO(OB.last) && dnOf(OB.last) <= T) add(OB.last);
    const td = isoOf(T), modes = {};
    if (OB.modes.ttc) modes.ttc = { since: td };
    if (OB.modes.contra) modes.contra = { m: OB.cm, since: '' };
    if (OB.modes.delay) modes.delay = { from: '', to: '', med: '' };
    if (OB.modes.bf) modes.bf = { since: '' };
    const goal = OB.modes.ttc ? 'conceive' : (OB.modes.contra && OB.cm === 'fam') ? 'avoid' : (OB.stage === 'peri' || OB.stage === 'meno') ? 'peri' : 'track';
    const pr = { name: OB.name.trim() || 'Me', avatar: OB.avatar, goal, cycleLen: clen, periodLen: OB.plen, days, stage: OB.stage, modes, conds: OB.conds.slice() };
    if (OB.age !== '' && +OB.age >= 5) pr.age = { v: +OB.age, on: td };
    if (OB.stage === 'preg' && obPreg()) pr.preg = Object.assign({ mult: false }, obPreg());
    if (OB.stage === 'pp' && validISO(OB.ppDate)) pr.pp = { date: OB.ppDate, mode: OB.ppMode };
    p = Store.addProfile(pr);
  }
  Store.settings.reminders.period.on = demo ? true : OB.remind; Store.setSettings({ introSeen: true }, true); Store.logEvent('setup', demo ? 'Loaded demo data' : 'Profile created');
  obClose(); UI.tab = 'today'; render(); await Store.flush();
  if (demo) toast('Demo data loaded — explore, then delete the “Demo” profile in More → Profiles', { ms: 6500 });
}
A.obFinish = () => obFinish(false);
A.obDemo = () => obFinish(true);
