/* ---------- Alarms: medicines, water, readings and cycle dates as phone-calendar alarms ---------- */
const alSel = () => UI.al || (UI.al = { med: true, read: true, cyc: false, names: false });
const alRow = (k, label, sub, on, icon, color, dis) => `<label class="li sw-row"><span class="li-i ${color}">${ic(icon, 19)}</span><span class="li-t"><b>${esc(label)}</b><small>${esc(sub)}</small></span><span class="sw"><input type="checkbox" data-c="alT" data-k="${k}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><i></i></span></label>`;
function alState() {
  const P = Store.active(), S = Store.settings, T = Store.today(), M = Store.model(), a = alSel(), W = S.reminders.water, disc = !!S.discreet;
  const names = a.names && !disc;
  const meds = P.meds.filter(m => IO.alarmEvents({ meds: [m] }, S, T, { med: 1 }).length);
  const plans = (P.plans || []).filter(pl => Rd.icsEvents(pl, T, {}).length);
  const wt = IO.waterTimes(W), cycN = M.empty ? 0 : IO.alarmEvents(P, S, T, { cyc: 1, model: M }).length;
  const o = { med: a.med && meds.length, water: W.on && wt.length, read: a.read && plans.length, cyc: a.cyc && cycN, names, model: M };
  const ev = IO.alarmEvents(P, S, T, o);
  return { P, S, T, M, a, W, disc, names, meds, plans, wt, cycN, ev };
}
function alarmsHTML() {
  const { S, a, W, disc, names, meds, plans, wt, cycN, T } = alState(), R = S.reminders;
  const tm = (k, label, v) => `<div class="li" style="padding-top:0"><span class="li-t"><small>${label}</small></span><input class="inp sm" style="width:auto" type="time" value="${esc(v)}" data-c="setS" data-k="reminders.water.${k}" aria-label="${label}"></div>`;
  const empty = (title, sub, act, btn) => `<div class="li"><span class="li-i">${ic('plus', 19)}</span><span class="li-t"><b>${title}</b><small>${sub}</small></span><button class="btn soft sm" data-a="${act}">${btn}</button></div>`;
  let h = `<div class="note info">${ic('info', 18)}<div><b>Your phone’s calendar rings these alarms</b>, even when this app is closed. A web app can’t ring by itself and nothing is sent to any server, which is what keeps your data private. Tap <b>Create</b>, open the file, and let your calendar add the events.</div></div><section class="card list">`;
  h += meds.length ? alRow('med', 'Medicines & supplements', plural(meds.length, 'medicine') + ' with times', a.med, 'pill', 'violet') : empty('Medicines & supplements', 'Add a medicine with its times first', 'openMeds', 'Add');
  if (a.med && meds.length) h += meds.slice(0, 8).map(m => `<div class="li" style="padding-top:0"><span class="li-t"><small>${esc(m.name)} · ${esc(Meds.times(m).join(', '))} · ${esc((FQ[m.fr] || FQ.od).l.toLowerCase())}</small></span></div>`).join('') + (meds.length > 8 ? `<div class="li" style="padding-top:0"><span class="li-t"><small>and ${meds.length - 8} more</small></span></div>` : '');
  h += swRow('reminders.water.on', 'Drink water', W.on ? (wt.length ? 'Every ' + W.every + ' h, ' + W.from + ' to ' + W.to + ' · ' + plural(wt.length, 'alarm') + ' a day' : 'Choose an end time after the start time') : 'A regular nudge through the day', W.on, 'drop', 'blue');
  if (W.on) h += tm('from', 'First alarm', W.from) + tm('to', 'Last alarm', W.to) + `<div class="li" style="padding-top:0"><span class="li-t"><small>Every</small></span>${stepHTML('reminders.water.every', W.every, { min: 1, max: 6, step: 1, scope: 'set', unit: 'h' })}</div>` + (wt.length ? `<div class="li" style="padding-top:0"><span class="li-t"><small>Rings at ${esc(wt.join(', '))} for 90 days</small></span></div>` : '');
  h += plans.length ? alRow('read', 'Reading plans', plural(plans.length, 'plan') + ' running (blood pressure, sugar…)', a.read, 'heart', 'red') : empty('Reading plans', 'Start a plan in My readings (under More) to get reading alarms', 'alHealth', 'Open');
  h += cycN ? alRow('cyc', 'Period & fertile window', 'Dates and the daily nudges you turned on in Reminders', a.cyc, 'calendar', 'pink') : empty('Period & fertile window', 'Turn on a reminder first, after you have logged a period', 'openReminders', 'Open');
  h += `</section><section class="card list">${alRow('names', 'Show names on the lock screen', disc ? 'Discreet mode is on, so names stay hidden' : names ? 'Alarm text includes medicine and reading names' : 'Off: alarms only say “Medicine time” or “Health check”', names, 'shield', 'green', disc)}</section>
    <p class="tiny faint">If you change a time later, delete the old events in your calendar and create a new file. If your calendar doesn’t ring for imported events, set that calendar’s default reminder to “At time of event”. These alarms are reminders, not medical advice: follow the schedule your doctor or pharmacist gave you.</p>`;
  return h;
}
function openAlarms() { Sheet.open({ cls: 'tall', title: 'Alarms', render: alarmsHTML, foot: () => { const n = alState().ev.length; return `<button class="btn primary" data-a="alMake" ${n ? '' : 'disabled'}>${ic('bell', 17)} Create calendar file${n ? ' · ' + plural(n, 'event') : ''}</button>`; } }); }
A.openAlarms = openAlarms;
A.alHealth = () => { Sheet.closeAll(); UI.tab = 'health'; render(); };
C.alT = el => { alSel()[el.dataset.k] = el.checked; Sheet.top().refresh(); };
A.alMake = () => {
  const st = alState(); if (!st.ev.length) { toast('Nothing to schedule yet. Turn on an alarm that has something to schedule.', { kind: 'bad' }); return; }
  if (download(`luminacycle-alarms-${stamp()}.ics`, IO.ics(st.ev, st.disc ? 'Reminders' : 'LuminaCycle alarms'), 'ics')) { Store.logEvent('export', 'Alarms (' + st.ev.length + ' events)'); toast('Calendar file saved. Open it to add your alarms.', { kind: 'ok', ms: 5000 }); }
};
