/* =====================================================================
   14 · MORE — profiles, tracking, reminders, appearance, privacy,
   pro tools, about
   ===================================================================== */
const relDays = ms => { const n = Math.floor((Date.now() - ms) / 864e5); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
const goalOf = P => GOALS.find(g => g.id === P.goal) || GOALS[0];
const fmtBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const swRow = (path, label, sub, on, icon, color) => `<label class="li sw-row">${icon ? `<span class="li-i ${color || ''}">${ic(icon, 19)}</span>` : ''}<span class="li-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="sw"><input type="checkbox" data-c="setS" data-k="${path}" ${on ? 'checked' : ''}><i></i></span></label>`;

Views.more = function () {
  const P = Store.active(), S = Store.settings, g = goalOf(P), lb = Store.db.meta.lastBackup, nP = Object.keys(Store.db.profiles).length;
  const row = (act, icon, color, title, sub) => `<button class="li" data-a="${act}"><span class="li-i ${color}">${ic(icon, 19)}</span><span class="li-t"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${ic('chevR', 18)}</button>`;
  let h = `<section class="card"><button class="prof" data-a="openProfiles"><span class="avatar">${esc(P.avatar)}</span><span class="li-t"><b style="font-size:1.1rem">${esc(P.name)}</b><small>${STAGE[P.stage || 'cycle'].e} ${esc(STAGE[P.stage || 'cycle'].l)} · ${plural(Object.keys(P.days).length, 'day')} logged${nP > 1 ? ' · ' + nP + ' profiles' : ''}</small></span>${ic('chevR', 18)}</button></section>`;
  h += `<div class="sec-h"><h2>My health</h2></div><section class="card list">${row('openLumi', 'wand', 'violet', 'Ask Lumi', 'Private answers about periods, body and health · works on your phone')}${row('openJourney', 'heart', 'pink', 'My journey', journeyText(P))}${row('openBody', 'users', 'pink', 'My details & body', [aboutText(P), bodyLine(P, Store.today())].filter(Boolean).join(' · '))}${row('goHealth', 'heart', 'red', 'My readings', (P.plans || []).length ? plural((P.plans || []).filter(p => Rd.running(p, Store.today())).length, 'plan') + ' running · charts and export' : 'Blood pressure, sugar, pulse… plans and charts')}${row('openMeds', 'pill', 'violet', 'My medicines', P.meds.length ? (Meds.rxGroups(P, Store.today()).filter(g => g.live).length ? plural(Meds.rxGroups(P, Store.today()).filter(g => g.live).length, 'prescription') + ' running · ' : '') + plural(P.meds.filter(m => Meds.isActive(m, Store.today())).length, 'medicine') + ' now · ' + P.meds.length + ' in history' : 'Add medicines, vitamins and pills')}${row('openLabs', 'file', 'blue', 'Lab results', labLine(P))}${row('openCare', 'calendar', 'green', 'Care calendar', careLine())}${row('openLab', 'sparkle', 'violet', 'Cycle Lab', 'Patterns in your own logs, small experiments, bleeding table')}${row('openTogether', 'share', 'pink', 'Together', togetherLine())}</section>`;
  h += `<div class="sec-h"><h2>Your data</h2></div><section class="card list">${row('openData', 'download', 'blue', 'Data & backup', lb ? 'Last backup ' + relDays(lb) : 'Not backed up yet — tap to export')}${row('openReport', 'file', 'green', 'Cycle & health report', 'Printable summary for appointments · no readings in it')}${row('openAlarms', 'bell', 'amber', 'Alarms', 'Medicines, water, readings · rings from your phone calendar')}${row('openReminders', 'bell', 'amber', 'Reminders', 'Period, fertile window, daily log, pills')}</section>`;
  h += `<div class="sec-h"><h2>Personalise</h2></div><section class="card list">${row('openTracking', 'sliders', '', 'Tracking & symptoms', 'Choose what to log; add your own symptoms')}${row('openAppearance', 'sun', 'amber', 'Appearance', 'Theme, colour, text size, units')}${row('openLang', 'globe', 'blue', 'Language & region', langSub())}</section>`;
  h += `<div class="sec-h"><h2>Privacy & security</h2></div><section class="card list">${row('openPrivacy', 'shield', 'green', 'Privacy & security', (S.lock.on ? 'PIN on' : 'PIN off') + ' · ' + (Store.vaultOn ? 'encrypted' : 'not encrypted') + (S.discreet ? ' · discreet' : ''))}</section>`;
  h += `<div class="sec-h"><h2>Pro tools</h2></div><section class="card list">${row('openPro', 'wand', 'violet', 'Branding, simulation & logs', 'Clinic branding, date simulation, activity log')}${row('goGuide', 'book', 'blue', 'Guides library', '3D body tours, hormones, life stages and rights in India')}${UI.installEv ? row('installApp', 'download', 'green', 'Install app', 'Add to your home screen') : ''}${row('openAbout', 'info', '', 'About & disclaimer', 'Version ' + APP.version)}</section>`;
  h += `<p class="tiny faint c" style="padding:6px 12px 0">${esc(brandName())} · everything stays on this device</p>`;
  return h;
};

/* ---------- generic settings setter (whitelisted) ---------- */
const SETTABLE = {
  haptics: v => !!v, reduceMotion: v => !!v, discreet: v => !!v, lumiKeep: v => !!v, quickExit: v => !!v, theme: v => ['auto', 'dark', 'light', 'amoled'].includes(v) ? v : null, accent: v => ACCENTS[v] ? v : null,
  textScale: v => [0.9, 1, 1.12, 1.25].includes(+v) ? +v : null, weekStart: v => [0, 1, 6].includes(+v) ? +v : null, 'units.temp': v => v === 'F' ? 'F' : 'C', 'units.weight': v => v === 'lb' ? 'lb' : 'kg', 'units.length': v => v === 'in' ? 'in' : 'cm', bmiScale: v => v === 'who' ? 'who' : v === 'asia' ? 'asia' : null,
  'lock.blur': v => !!v, 'lock.timeout': v => [0, 30, 60, 300, 900].includes(+v) ? +v : null,
  'reminders.period.on': v => !!v, 'reminders.fertile.on': v => !!v, 'reminders.log.on': v => !!v, 'reminders.pill.on': v => !!v,
  'reminders.log.time': v => /^\d{2}:\d{2}$/.test(v) ? v : null, 'reminders.pill.time': v => /^\d{2}:\d{2}$/.test(v) ? v : null,
  'reminders.period.lead': v => clamp(Math.round(+v), 0, 7), 'reminders.fertile.lead': v => clamp(Math.round(+v), 0, 7),
  'reminders.water.on': v => !!v, 'reminders.water.from': v => timeOk(v) || null, 'reminders.water.to': v => timeOk(v) || null, 'reminders.water.every': v => clamp(Math.round(+v), 1, 6)
};
function setSetting(path, raw, silent) {
  const f = SETTABLE[path]; if (!f) return; const val = f(raw); if (val === null || val === undefined) return;
  const keys = path.split('.'), top = keys[0], S = Store.settings;
  if (keys.length === 1) Store.setSettings({ [top]: val }, silent);
  else { const o = deep(S[top]); let t = o; for (let i = 1; i < keys.length - 1; i++) t = t[keys[i]]; t[keys[keys.length - 1]] = val; Store.setSettings({ [top]: o }, silent); }
}
C.setS = el => { setSetting(el.dataset.k, el.type === 'checkbox' ? el.checked : el.value); buzz(6); };
A.setV = el => { setSetting(el.dataset.k, el.dataset.v); buzz(6); };
STEP.set = (k, delta) => { const keys = k.split('.'); let cur = Store.settings; keys.forEach(x => { cur = cur[x]; }); setSetting(k, cur + delta); };

/* ---------- profiles ---------- */
function openProfiles() { Sheet.open({ title: 'Profiles', render: profilesHTML, foot: () => `<button class="btn" data-a="profAdd">${ic('plus', 18)} Add profile</button><button class="btn primary" data-a="profEdit">Edit current</button>` }); }
A.openProfiles = openProfiles;
function profilesHTML() {
  const db = Store.db;
  return `<div class="col">${Object.values(db.profiles).map(p => `<button class="prof-o${p.id === db.activeId ? ' on' : ''}" data-a="profSwitch" data-id="${esc(p.id)}"><span class="avatar" style="margin:0">${esc(p.avatar)}</span><span class="li-t"><b>${esc(p.name)}</b><small>${esc(goalOf(p).l)} · ${plural(Object.keys(p.days).length, 'day')}</small></span>${p.id === db.activeId ? '<span class="tag ok">Active</span>' : ''}</button>`).join('')}</div><p class="tiny faint">Profiles keep separate cycles on this device — handy for a partner, daughter or client. All profiles are included in full backups.</p>`;
}
A.profSwitch = el => { if (el.dataset.id === Store.db.activeId) return; Store.switchProfile(el.dataset.id); Sheet.closeAll(); UI.tab = 'today'; UI.calM = null; UI.sel = null; UI.tl.sel = null; UI.bbtI = null; render(); toast('Switched to ' + Store.active().name); };
A.profAdd = async () => {
  const v = await dialog({ title: 'New profile', ok: 'Create', fields: [{ id: 'n', label: 'Name', ph: 'Name or nickname', max: 40 }, { id: 'g', label: 'Goal', type: 'select', value: 'track', opts: GOALS.map(g => [g.id, g.e + ' ' + g.l]) }], validate: x => x.n.trim() ? '' : 'Please enter a name.' });
  if (!v) return; if (Object.keys(Store.db.profiles).length >= 25) { toast('Profile limit reached (25)', { kind: 'bad' }); return; }
  Store.addProfile({ name: v.n.trim(), goal: v.g, avatar: AVATARS[Object.keys(Store.db.profiles).length % AVATARS.length] }); Sheet.closeAll(); UI.tab = 'today'; UI.calM = null; UI.sel = null; UI.tl.sel = null; UI.bbtI = null; render(); toast('Profile created — add the last period to get started');
};
A.profEdit = () => Sheet.open({ cls: 'tall', title: 'Edit profile', render: profEditHTML });
function profEditHTML() {
  const P = Store.active(), lut = P.luteal;
  return `<label class="fld"><span>Name</span><input class="inp" maxlength="40" value="${esc(P.name)}" data-c="profName"></label>
    <div class="fld"><span>Avatar</span><div class="chips">${AVATARS.map(e => `<button class="chip${P.avatar === e ? ' on' : ''}" data-a="profAvatar" data-v="${e}" aria-label="Avatar ${e}"><span class="e">${e}</span></button>`).join('')}</div></div>
    <div class="fld"><span>Goal</span><div class="col">${GOALS.map(g => `<button class="opt${P.goal === g.id ? ' on' : ''}" data-a="profGoal" data-v="${g.id}"><span class="e">${g.e}</span><span><b>${esc(g.l)}</b><small>${esc(g.d)}</small></span></button>`).join('')}</div></div>
    <div class="card pad col gap14"><div class="row sp"><div><b>Typical cycle</b><div class="tiny muted">Starting estimate</div></div>${stepHTML('cycleLen', P.cycleLen, { min: 15, max: 60, step: 1, scope: 'prof', unit: 'd' })}</div>
    <div class="row sp"><div><b>Typical period</b><div class="tiny muted">Days of bleeding</div></div>${stepHTML('periodLen', P.periodLen, { min: 1, max: 14, step: 1, scope: 'prof', unit: 'd' })}</div>
    <div class="row sp"><div><b>Luteal phase</b><div class="tiny muted">${lut ? 'Fixed by you' : 'Learned from your data'}</div></div>${stepHTML('luteal', lut || 'Auto', { min: 8, max: 18, step: 1, scope: 'prof', unit: lut ? 'd' : '' })}</div></div>
    <p class="tiny faint">These numbers are only starting points — LuminaCycle learns your real cycle and period length from what you log.</p>
    <button class="btn ghost block" data-a="profDelete" style="color:var(--bad)">${ic('trash', 17)} Delete this profile</button>`;
}
C.profName = el => { const v = cleanStr(el.value, 40).trim(); if (!v) { el.value = Store.active().name; return; } Store.mutate('Edit profile', p => { p.name = v; }, { silent: true }); UI.dirty = true; renderTop(); };
A.profAvatar = el => Store.mutate('Edit profile', p => { p.avatar = el.dataset.v; });
A.profGoal = el => { const v = el.dataset.v, rec = trackFor(v); Store.mutate('Edit profile', p => { p.goal = v; TRACK_KEYS.forEach(k => { if (rec[k]) p.track[k] = true; }); }); };
STEP.prof = (k, delta) => {
  Store.mutate('Edit profile', p => {
    if (k === 'luteal') { const cur = p.luteal || 0; let v = cur === 0 ? (delta > 0 ? 12 : 0) : cur + delta; if (v < 8) v = 0; p.luteal = clamp(v, 0, 18); }
    else if (k === 'cycleLen') p.cycleLen = clamp(p.cycleLen + delta, 15, 60); else if (k === 'periodLen') p.periodLen = clamp(p.periodLen + delta, 1, 14);
  });
};
A.profDelete = async () => {
  const P = Store.active(), n = Object.keys(Store.db.profiles).length;
  if (!(await confirmDlg('Delete “' + P.name + '”?', 'All of this profile’s days and settings will be removed from this device. ' + (n === 1 ? 'This is your only profile, so you will return to setup. ' : '') + 'You can undo straight after, or restore from a backup later.', 'Delete profile', true))) return;
  await Store.snapshot('Before deleting profile'); Store.deleteProfile(P.id); Sheet.closeAll();
  if (!Store.active()) { startOnboarding(); return; } UI.tab = 'today'; UI.calM = null; UI.sel = null; UI.tl.sel = null; UI.bbtI = null; render(); toastUndo('Profile deleted');
};

/* ---------- tracking ---------- */
A.openTracking = () => Sheet.open({ cls: 'tall', title: 'Tracking & symptoms', render: trackingHTML });
function trackingHTML() {
  const P = Store.active();
  return `<p class="muted">Turn on only what you want to log — hidden items disappear from the daily log (existing entries are kept).</p>
    <section class="card list">${TRACK_KEYS.map(k => `<label class="li sw-row"><span class="li-t"><b>${esc(TRACK_LABELS[k][0])}</b><small>${esc(TRACK_LABELS[k][1])}</small></span><span class="sw"><input type="checkbox" data-c="trackTog" data-k="${k}" ${P.track[k] ? 'checked' : ''}><i></i></span></label>`).join('')}</section>
    <div class="row sp"><h3>My symptoms</h3><button class="btn sm soft" data-a="symAdd">${ic('plus', 15)} Add</button></div>
    ${P.custom.length ? `<section class="card list">${P.custom.map(c => `<div class="li"><span class="li-i">${esc(c.e)}</span><span class="li-t"><b>${esc(c.l)}</b></span><button class="icon-btn" data-a="symDel" data-id="${esc(c.id)}" aria-label="Delete ${esc(c.l)}">${ic('trash', 18)}</button></div>`).join('')}</section>` : '<p class="muted sm">Add anything personal you want to follow — “jaw tension”, “migraine aura”, “spotting after sex”…</p>'}
    <button class="btn block" data-a="trackReset">Use recommended for my goal</button>`;
}
C.trackTog = el => Store.mutate('Edit tracking', p => { p.track[el.dataset.k] = el.checked; });
A.trackReset = () => { const rec = trackFor(Store.active().goal); Store.mutate('Edit tracking', p => { TRACK_KEYS.forEach(k => { p.track[k] = rec[k]; }); }); toast('Tracking reset to recommended'); };
A.symAdd = async () => {
  const v = await dialog({ title: 'New symptom', ok: 'Add', fields: [{ id: 'l', label: 'Name', ph: 'e.g. Jaw tension', max: 30 }, { id: 'e', label: 'Emoji (optional)', ph: '🔹', max: 4 }], validate: x => x.l.trim() ? '' : 'Please enter a name.' });
  if (!v) return; Store.mutate('Add symptom', p => { if (p.custom.length < 40) p.custom.push({ id: 'c' + uid(), l: cleanStr(v.l, 30).trim(), e: cleanStr(v.e, 4).trim() || '🔹' }); });
};
A.symDel = async el => { if (!(await confirmDlg('Delete this symptom?', 'Past entries with this symptom are removed from your days too. You can undo straight after.', 'Delete', true))) return; Store.mutate('Delete symptom', p => { const id = el.dataset.id; p.custom = p.custom.filter(c => c.id !== id); Object.keys(p.days).forEach(k => { if (p.days[k].sym && p.days[k].sym[id]) { delete p.days[k].sym[id]; if (!Object.keys(p.days[k].sym).length) delete p.days[k].sym; } }); }); toastUndo('Symptom deleted'); };

/* ---------- reminders ---------- */
A.openReminders = () => Sheet.open({ cls: 'tall', title: 'Reminders', render: remindersHTML });
function remindersHTML() {
  const R = Store.settings.reminders, canN = 'Notification' in window;
  const lead = (k, label) => `<div class="li" style="padding-top:0"><span class="li-t"><small>${label}</small></span>${stepHTML('reminders.' + k + '.lead', R[k].lead, { min: 0, max: 7, step: 1, scope: 'set', unit: 'd', empty: '0' })}</div>`;
  const tm = (k, label) => `<div class="li" style="padding-top:0"><span class="li-t"><small>${label}</small></span><input class="inp sm" style="width:auto" type="time" value="${esc(R[k].time)}" data-c="setS" data-k="reminders.${k}.time"></div>`;
  return `<div class="note info">${ic('info', 18)}<div>Reminders appear on the Today screen when they’re due. For alerts while the app is closed, add them to your phone’s calendar below — there’s no server to push messages, which is exactly what keeps your data private.</div></div>
    <section class="card list">${swRow('reminders.period.on', 'Period is coming', 'A heads-up before your predicted start', R.period.on, 'drop', 'red')}${R.period.on ? lead('period', 'Days before') : ''}
    ${swRow('reminders.fertile.on', 'Fertile window', 'When your fertile window is about to open', R.fertile.on, 'sparkle', 'green')}${R.fertile.on ? lead('fertile', 'Days before') : ''}
    ${swRow('reminders.log.on', 'Daily log', 'A nudge to log your day', R.log.on, 'edit', 'blue')}${R.log.on ? tm('log', 'Remind me at') : ''}
    ${swRow('reminders.pill.on', 'Pills & supplements', 'A daily check-in reminder', R.pill.on, 'pill', 'violet')}${R.pill.on ? tm('pill', 'Remind me at') : ''}</section>
    <section class="card pad"><h3>System alerts via your calendar</h3><p class="muted sm mt8">Creates a calendar file with your predicted periods and fertile windows for the next six cycles, plus repeating daily reminders if enabled above. Open it with Google Calendar or any calendar app — alerts then fire even when this app is closed.</p><div class="btns mt12"><button class="btn primary" data-a="icsExport">${ic('download', 18)} Download .ics</button></div>${Store.settings.discreet ? '<p class="tiny faint mt8">Discreet mode is on: event titles are generic.</p>' : ''}</section>
    ${canN ? `<section class="card list"><label class="li sw-row"><span class="li-i amber">${ic('bell', 19)}</span><span class="li-t"><b>Notifications while the app is open</b><small>${Notification.permission === 'denied' ? 'Blocked in browser settings' : 'Shows a system notification for due reminders'}</small></span><span class="sw"><input type="checkbox" data-c="notifTog" ${R.notif && Notification.permission === 'granted' ? 'checked' : ''} ${Notification.permission === 'denied' ? 'disabled' : ''}><i></i></span></label></section>` : ''}`;
}
C.notifTog = async el => {
  if (!el.checked) { const R = deep(Store.settings.reminders); R.notif = false; Store.setSettings({ reminders: R }); return; }
  let perm = Notification.permission; if (perm === 'default') { try { perm = await Notification.requestPermission(); } catch (e) { perm = 'denied'; } }
  const R = deep(Store.settings.reminders); R.notif = perm === 'granted'; Store.setSettings({ reminders: R }); if (perm !== 'granted') toast('Notifications weren’t allowed', { kind: 'bad' });
};
A.icsExport = () => {
  const M = Store.model(), P = Store.active(), S = Store.settings; if (M.empty) { toast('Add a period first so there is something to schedule', { kind: 'bad' }); return; }
  const ev = IO.icsEvents(M, S, P.goal, Store.today());
  if (!ev.length) { toast('Nothing to schedule yet — turn on a reminder above', { kind: 'bad' }); return; }
  const ok = saveFile('luminacycle-reminders.ics', IO.ics(ev, hush(S) ? 'Reminders' : 'LuminaCycle'), 'text/calendar'); Store.logEvent('export', 'Calendar file (' + ev.length + ' events)');
  toast(ok ? `Saved ${ev.length} calendar events — open the file to add them` : 'Could not create the file', { kind: ok ? 'ok' : 'bad', ms: 5000 });
};
/* in-app reminder banners (Today) */
function dueReminders(M, T, P) {
  const R = Store.settings.reminders, out = [], pr = M.pred, now = new Date(), hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), todayLogged = P.days[isoOf(T)] && Object.keys(P.days[isoOf(T)]).length > 1;
  const cycSt = ['cycle', 'teen', 'peri'].includes(P.stage || 'cycle');
  if (cycSt && !M.empty && R.period.on && !pr.stale && pr.late <= 0 && pr.daysToPeriod != null && pr.daysToPeriod >= 0 && pr.daysToPeriod <= R.period.lead && !M.at(T).inP) out.push({ i: 'drop', t: pr.daysToPeriod === 0 ? 'Your period is expected today' : `Your period is expected in ${plural(pr.daysToPeriod, 'day')}` });
  if (cycSt && !M.empty && R.fertile.on && !pr.stale && pr.fertile) { const k = pr.fertile.s - T; if (k >= 0 && k <= R.fertile.lead) out.push({ i: 'sparkle', t: k === 0 ? 'Your fertile window opens today' : `Your fertile window opens in ${plural(k, 'day')}` }); }
  if (R.log.on && hm >= R.log.time && !todayLogged) out.push({ i: 'edit', t: 'Time to log your day', a: 'openToday' });
  if (R.pill.on && hm >= R.pill.time) { const left = Meds.dueOn(P, T).filter(x => x.got < x.n).length; if (left) out.push({ i: 'pill', t: left === 1 ? 'A medicine is still to be ticked off today' : left + ' medicines are still to be ticked off today', a: 'openToday' }); }
  return out;
}
const remFired = {};
function notifyDue() {
  try {
    if (!Store.db || !Store.active() || Lock.locked) return; const R = Store.settings.reminders; if (!R.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
    const T = Store.today(), P = Store.active(), M = Store.model();
    dueReminders(M, T, P).forEach(r => { const key = isoOf(T) + r.t; if (remFired[key]) return; remFired[key] = 1; const title = hush(Store.settings) ? 'Reminder' : brandName(), opt = { body: Store.settings.discreet ? 'Open the app' : r.t, tag: key, icon: undefined };
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(g => g ? g.showNotification(title, opt) : new Notification(title, opt)).catch(() => { try { new Notification(title, opt); } catch (e) { /* unsupported */ } }); else new Notification(title, opt); });
  } catch (e) { /* notifications are best-effort */ }
}
setInterval(notifyDue, 60000);

/* ---------- appearance ---------- */
A.openAppearance = () => Sheet.open({ cls: 'tall', title: 'Appearance', render: appearanceHTML });
function appearanceHTML() {
  const S = Store.settings;
  return `<div class="fld"><span>Theme</span>${segHTML('setV', [['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light'], ['amoled', 'AMOLED']], S.theme, 'data-k="theme"')}</div>
    <div class="fld"><span>Accent colour</span><div class="swatches">${Object.keys(ACCENTS).map(k => `<button class="swa${S.accent === k ? ' on' : ''}" style="background:${ACCENTS[k]}" data-a="setV" data-k="accent" data-v="${k}" aria-label="${k}">${S.accent === k ? ic('check', 18) : ''}</button>`).join('')}</div></div>
    <div class="fld"><span>Text size</span>${segHTML('setV', [[0.9, 'Small'], [1, 'Default'], [1.12, 'Large'], [1.25, 'Huge']], S.textScale, 'data-k="textScale"')}</div>
    <div class="fld"><span>Week starts on</span>${segHTML('setV', [[1, 'Monday'], [0, 'Sunday'], [6, 'Saturday']], S.weekStart, 'data-k="weekStart"')}</div>
    <div class="two"><div class="fld"><span>Temperature</span>${segHTML('setV', [['C', '°C'], ['F', '°F']], S.units.temp, 'data-k="units.temp"')}</div><div class="fld"><span>Weight</span>${segHTML('setV', [['kg', 'kg'], ['lb', 'lb']], S.units.weight, 'data-k="units.weight"')}</div></div>
    <div class="fld"><span>Body measurements</span>${segHTML('setV', [['cm', 'cm'], ['in', 'inches']], S.units.length || 'cm', 'data-k="units.length"')}</div>
    <section class="card list">${swRow('haptics', 'Haptic feedback', 'Small vibrations on taps', S.haptics)}${swRow('reduceMotion', 'Reduce motion', 'Turn off animations', S.reduceMotion)}</section>`;
}

/* ---------- privacy & security ---------- */
A.openPrivacy = () => Sheet.open({ cls: 'tall', title: 'Privacy & security', render: privacyHTML });
function privacyHTML() {
  const S = Store.settings, L = S.lock;
  return `<div class="note ok">${ic('shield', 18)}<div><b>Nothing leaves this device.</b> There are no accounts, servers or analytics, and the page’s security policy blocks every network request. Your data lives in this browser’s storage.</div></div>
    <section class="card list"><div class="li"><span class="li-i violet">${ic('lock', 19)}</span><span class="li-t"><b>PIN lock</b><small>${L.on ? `${L.len}-digit PIN is on` : 'Off — anyone who opens the app can see your data'}</small></span>${L.on ? `<button class="btn sm" data-a="lockSetup">Change</button><button class="btn sm ghost" data-a="lockOff">Off</button>` : `<button class="btn sm primary" data-a="lockSetup">Set PIN</button>`}</div>
    ${L.on ? `<div class="li" style="display:block"><div class="sm b mb8">Auto-lock</div>${segHTML('setV', [[0, 'Instantly'], [30, '30 s'], [60, '1 min'], [300, '5 min'], [900, '15 min']], L.timeout, 'data-k="lock.timeout"')}</div>` : ''}
    ${swRow('lock.blur', 'Hide screen in app switcher', 'Covers the app when you switch away', L.blur, 'eyeOff', 'blue')}${swRow('discreet', 'Discreet mode', 'Renames the app “Daily Notes” and uses generic reminder titles', S.discreet, 'moon', 'violet')}</section>
    ${safeHTML()}
    ${Store.decoy ? '' : `<section class="card pad"><div class="row sp"><div><b>Encryption vault</b><div class="tiny muted">${Store.vaultOn ? 'On — data at rest is AES-256-GCM encrypted' : 'Off — data is stored as readable text in browser storage'}</div></div><span class="tag ${Store.vaultOn ? 'ok' : 'warn'}">${Store.vaultOn ? 'ON' : 'OFF'}</span></div>
    <p class="tiny muted mt8">A PIN only blocks casual access to the app. Encryption protects the stored data itself (for example if someone copies your browser profile). You will enter the passphrase each time the app starts. A forgotten passphrase cannot be recovered.</p>
    <div class="btns mt12">${Store.vaultOn ? `<button class="btn" data-a="vaultChange">Change passphrase</button><button class="btn ghost" data-a="vaultOff">Turn off</button>` : `<button class="btn primary" data-a="vaultOn">${ic('lock', 17)} Turn on encryption</button>`}</div></section>`}
    <section class="card pad"><h3>Good to know</h3><ul class="tips mt8"><li><span>💾</span>Backups are separate files — encrypt them with a passphrase in Data &amp; backup.</li><li><span>🔄</span>Clearing site data or uninstalling the browser erases this app’s data. Export a backup first.</li><li><span>👀</span>On a shared device, set a PIN and use discreet mode.</li></ul></section>
    <button class="btn ghost block" data-a="eraseAll" style="color:var(--bad)">${ic('trash', 17)} Erase all data on this device</button>`;
}
const passFields = [{ id: 'a', label: 'Passphrase (8+ characters)', type: 'password', max: 128 }, { id: 'b', label: 'Repeat passphrase', type: 'password', max: 128 }];
const passValidate = x => x.a.length < 8 ? 'Use at least 8 characters.' : x.a !== x.b ? 'The two passphrases don’t match.' : '';
A.vaultOn = async () => {
  if (!Crypt.can()) { toast('Encryption needs a secure context (https:// or a local file).', { kind: 'bad' }); return; }
  const v = await dialog({ title: 'Encrypt your data', text: 'Your data is encrypted on this device with a passphrase. <b>If you forget it, your data cannot be recovered</b> — keep a backup and store the passphrase somewhere safe.', ok: 'Turn on', fields: passFields, validate: passValidate });
  if (!v) return; toast('Encrypting…', { ms: 1500 });
  try { await Store.enableVault(v.a); toast('Encryption is on', { kind: 'ok' }); } catch (e) { toast(e.message || 'Could not enable encryption', { kind: 'bad' }); }
  const s = Sheet.top(); if (s) s.refresh();
};
A.vaultChange = async () => {
  const v = await dialog({ title: 'Change passphrase', ok: 'Change', fields: passFields, validate: passValidate }); if (!v) return;
  try { await Store.enableVault(v.a); toast('Passphrase changed', { kind: 'ok' }); } catch (e) { toast(e.message || 'Could not change passphrase', { kind: 'bad' }); }
};
A.vaultOff = async () => { if (!(await confirmDlg('Turn off encryption?', 'Your data will be stored as readable text on this device again.', 'Turn off', true))) return; await Store.disableVault(); toast('Encryption is off'); const s = Sheet.top(); if (s) s.refresh(); };
A.eraseAll = async () => {
  const v = await dialog({ title: 'Erase everything?', danger: true, ok: 'Erase all data', text: 'This permanently deletes every profile, backup snapshot and setting from this device. <b>Export a backup first if you might want your data again.</b> Type <b>ERASE</b> to confirm.', fields: [{ id: 'c', label: 'Confirmation', ph: 'ERASE' }], validate: x => x.c.trim().toUpperCase() === 'ERASE' ? '' : 'Type ERASE to continue.' });
  if (!v) return; await Store.eraseAll(); location.reload();
};

/* ---------- pro tools ---------- */
A.openPro = () => Sheet.open({ cls: 'tall', title: 'Pro tools', render: proHTML, auto: false });
function proHTML() {
  const S = Store.settings, B = S.brand, log = Store.db.meta.log;
  return `<section class="card pad col"><h3>Branding for reports</h3><p class="muted sm">Add your clinic, practice or coaching brand to the printable report and the app header. Handy when you use LuminaCycle with clients.</p>
    <label class="fld"><span>Brand / app name</span><input class="inp" maxlength="40" placeholder="${esc(APP.name)}" value="${esc(B.name)}" data-c="brandF" data-k="name"></label>
    <label class="fld"><span>Tagline</span><input class="inp" maxlength="80" value="${esc(B.tagline)}" data-c="brandF" data-k="tagline"></label>
    <label class="fld"><span>Clinic / practitioner (shown on report)</span><input class="inp" maxlength="80" value="${esc(B.clinic)}" data-c="brandF" data-k="clinic"></label></section>
    <section class="card pad col"><h3>Date simulation</h3><p class="muted sm">Pretend it’s another day to preview forecasts or train a client. Logging is limited to the simulated “today”.</p>
    <div class="row"><input class="inp" type="date" value="${esc(S.refDate)}" aria-label="Pretend today is" data-c="simDate"><button class="btn" data-a="simReset" ${S.refDate ? '' : 'disabled'}>Reset</button></div></section>
    <section class="card pad col"><h3>Demo data</h3><p class="muted sm">Adds a separate “Demo” profile with nine cycles of realistic data. Your own profile is never touched.</p><button class="btn" data-a="demoAdd">${ic('sparkle', 17)} Add demo profile</button></section>
    <section class="card pad"><h3>This device</h3><dl class="kv mt8"><dt>Version</dt><dd>${esc(APP.version)}</dd><dt>Storage used</dt><dd>${fmtBytes(Store.usage())}</dd><dt>Profiles</dt><dd>${Object.keys(Store.db.profiles).length}</dd><dt>Persistent storage</dt><dd>${Store.status.persistent ? 'Yes' : 'No (private mode?)'}</dd><dt>Encryption</dt><dd>${Store.vaultOn ? 'On' : 'Off'}</dd></dl>
    <div class="divider mt12"></div><h4 class="mt12 sm">Activity log</h4>${log.length ? `<ul class="tips mt8">${log.slice(0, 12).map(e => `<li><span>${({ export: '📤', import: '📥', security: '🔐', setup: '✨' })[e.type] || '•'}</span><span>${esc(e.msg)} <span class="faint">· ${esc(new Date(e.t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span></span></li>`).join('')}</ul>` : '<p class="muted sm mt8">Nothing yet.</p>'}</section>`;
}
C.brandF = el => { const b = Object.assign({}, Store.settings.brand); b[el.dataset.k] = cleanStr(el.value, el.dataset.k === 'name' ? 40 : 80); Store.setSettings({ brand: b }, true); document.title = brandName(); UI.dirty = true; renderTop(); };
C.simDate = el => { if (el.value && validISO(el.value)) { Store.setSettings({ refDate: el.value }); toast('Simulating ' + fShort(dnOf(el.value))); const s = Sheet.top(); if (s) s.refresh(); } };
A.simReset = () => { Store.setSettings({ refDate: '' }); toast('Back to today'); const s = Sheet.top(); if (s) s.refresh(); };
A.demoAdd = () => { const dm = Engine.makeDemo(Store.today()); Store.addProfile({ name: 'Demo', avatar: '🧪', goal: 'conceive', cycleLen: dm.cycleLen, periodLen: dm.periodLen, days: dm.days, meds: dm.meds, track: dm.track }); Sheet.closeAll(); UI.tab = 'today'; render(); toast('Demo profile added — delete it any time in Profiles'); };

/* ---------- about ---------- */
A.openAbout = () => Sheet.open({ cls: 'tall', title: 'About', body: `<div class="c col" style="align-items:center"><div class="logo big">LC</div><h2>${esc(APP.name)}</h2><p class="muted">Version ${esc(APP.version)} · single file · zero dependencies</p></div>
  <section class="card pad"><h3>🔒 Privacy</h3><p class="muted sm mt8">No accounts, no servers, no analytics, no ads. A strict content-security policy blocks every network request. Data is kept in this browser’s storage on your device and can optionally be encrypted with AES-256-GCM. Exports leave only when you choose to share a file.</p></section>
  <section class="card pad"><h3>⚕️ Medical disclaimer</h3><p class="muted sm mt8">${esc(APP.name)} is an informational tool, not a medical device. Predictions are statistical estimates and can be wrong. <b>Do not rely on fertility estimates as contraception.</b> This app does not diagnose or treat any condition. Speak to a healthcare professional about health concerns — in an emergency, call your local emergency number.</p></section>
  <section class="card pad"><h3>🧠 How predictions work</h3><ul class="tips mt8"><li><span>1</span>Cycle length: recency-weighted average of your cycles, blended with your starting estimate until you have 3+ cycles, with an uncertainty margin.</li><li><span>2</span>Ovulation: temperature shift (three readings above the previous six, at least 0.2 °C), positive LH test, or egg-white mucus; otherwise a calendar estimate using your luteal phase.</li><li><span>3</span>Fertile window: five days before ovulation through the day after, with per-day probabilities from Wilcox et al. (NEJM, 1995) widened by the uncertainty of your ovulation date.</li><li><span>4</span>Hormone curves and forecasts are illustrative models personalised from your own logs — not lab measurements.</li></ul></section>
  <section class="card pad"><h3>📚 Guidance referenced</h3><p class="muted sm mt8">Thresholds for health notes follow general guidance from ACOG, the NHS and Mayo Clinic: cycles of 21–35 days, periods lasting 2–7 days, and seeking care for very heavy bleeding, large clots, severe pain or no period for 90 days.</p></section>` });

const journeyText = P => { const m = P.modes || {}, a = []; MODE_KEYS.forEach(k => { if (m[k]) a.push(MODE[k].l); }); (P.conds || []).forEach(c => { if (COND[c]) a.push(COND[c].l); }); return STAGE[P.stage || 'cycle'].l + (a.length ? ' · ' + a.join(' · ') : ''); };
const aboutText = P => { const a = Health.ageOf(P, Store.today()); return [a != null ? a + ' years' : 'Add your age', P.ht ? P.ht + ' cm' : '', P.bg].filter(Boolean).join(' · '); };
