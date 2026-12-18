const L = require('./bundle.js'), { IO, Meds, Rd, FQ } = L; let ok = 0, bad = 0;
const t = (n, c) => { if (c) ok++; else { bad++; console.log('FAIL', n); } };
const T = L.dnOf('2026-12-15'), iso = d => L.isoOf(d);
const med = (o) => Object.assign({ id: 'm1', name: 'Metformin', kind: 'rx', dose: '500 mg', form: 'tab', fr: 'bd', times: [], food: 'with', start: '2026-12-01', end: '', active: true }, o);
const P = (o) => Object.assign({ meds: [], plans: [], goal: 'track' }, o);
const S = (w) => ({ reminders: { period: { on: false, lead: 2 }, fertile: { on: false, lead: 1 }, log: { on: false, time: '21:00' }, pill: { on: false, time: '08:00' }, water: Object.assign({ on: true, from: '08:00', to: '21:00', every: 2 }, w || {}), notif: false }, discreet: false });
// medicines
let e = IO.alarmEvents(P({ meds: [med({})] }), S(), T, { med: 1, names: true });
t('bd gives 2 events', e.length === 2); t('default times 08:00 + 20:00', e[0].time === '08:00' && e[1].time === '20:00');
t('daily rrule, no until', e[0].rrule === 'FREQ=DAILY'); t('names on: title has name', /Metformin/.test(e[0].title)); t('names on: dose in desc', /500 mg/.test(e[0].desc) && /With food/.test(e[0].desc));
e = IO.alarmEvents(P({ meds: [med({})] }), S(), T, { med: 1, names: false });
t('names off: generic title', e[0].title === '💊 Medicine time' && !/Metformin/.test(JSON.stringify(e)) && !/500/.test(JSON.stringify(e)));
e = IO.alarmEvents(P({ meds: [med({ end: '2026-12-31', times: ['07:30'], fr: 'od' })] }), S(), T, { med: 1 });
t('own time + UNTIL', e.length === 1 && e[0].time === '07:30' && e[0].rrule === 'FREQ=DAILY;UNTIL=20261231T235959');
t('ended med: none', IO.alarmEvents(P({ meds: [med({ end: '2026-12-10' })] }), S(), T, { med: 1 }).length === 0);
t('inactive med: none', IO.alarmEvents(P({ meds: [med({ active: false })] }), S(), T, { med: 1 }).length === 0);
t('as-needed: none', IO.alarmEvents(P({ meds: [med({ fr: 'prn' })] }), S(), T, { med: 1 }).length === 0);
e = IO.alarmEvents(P({ meds: [med({ fr: 'alt', start: '2026-12-10', times: [] })] }), S(), T, { med: 1 });
t('every other day: interval 2, starts on a due day', e[0].rrule === 'FREQ=DAILY;INTERVAL=2' && (e[0].s - L.dnOf('2026-12-10')) % 2 === 0 && e[0].s >= T);
e = IO.alarmEvents(P({ meds: [med({ fr: 'w1', start: '2026-12-09' })] }), S(), T, { med: 1 });
t('weekly: same weekday', e[0].rrule === 'FREQ=WEEKLY' && (e[0].s - L.dnOf('2026-12-09')) % 7 === 0);
e = IO.alarmEvents(P({ meds: [med({ fr: 'm1', start: '2026-11-20' })] }), S(), T, { med: 1 });
t('monthly: same date of month', e[0].rrule === 'FREQ=MONTHLY' && iso(e[0].s) === '2026-12-20');
e = IO.alarmEvents(P({ meds: [med({ fr: 'q3m', start: '2026-12-01' })] }), S(), T, { med: 1 });
t('3-monthly = every 84 days', e[0].rrule === 'FREQ=DAILY;INTERVAL=84' && (e[0].s - L.dnOf('2026-12-01')) % 84 === 0);
// pill pack 21 on / 7 off: pack started 2026-12-01 -> day 15 of pack on 12-15; 21 on => ends 12-21, break 12-22..12-28, next pack 12-29
e = IO.alarmEvents(P({ meds: [med({ fr: 'cyc21', start: '2026-12-01', pk: '2026-12-01', times: [] })] }), S(), T, { med: 1 });
t('pack: first run starts today and covers rest of pack (7 days)', e[0].s === T && e[0].rrule === 'FREQ=DAILY;COUNT=7');
t('pack: next run starts after the 7-day break with 21 days', e[1].s === L.dnOf('2026-12-29') && e[1].rrule === 'FREQ=DAILY;COUNT=21');
t('pack: several packs, unique uids', e.length >= 5 && new Set(e.map(x => x.uid)).size === e.length);
e = IO.alarmEvents(P({ meds: [med({ fr: 'cyc24', start: '2026-12-01', pk: '2026-12-01', times: [] })] }), S(), T, { med: 1 });
t('24/4 pack: 4 placebo days skipped', e[0].rrule === 'FREQ=DAILY;COUNT=10' && e[1].s === L.dnOf('2026-12-29'));
// water
e = IO.alarmEvents(P(), S(), T, { water: 1 });
t('water 8-21 every 2h = 7 alarms', e.length === 7 && e[0].time === '08:00' && e[6].time === '20:00');
t('water repeats 90 days', e.every(x => x.rrule === 'FREQ=DAILY;COUNT=90') && e.every(x => x.s === T));
t('water every 6h', IO.waterTimes({ from: '08:00', to: '21:00', every: 6 }).join() === '08:00,14:00,20:00');
t('water every 1h capped at 12', IO.waterTimes({ from: '00:00', to: '23:59', every: 1 }).length === 12);
t('water to before from = none', IO.waterTimes({ from: '21:00', to: '08:00', every: 2 }).length === 0);
t('water off option = none', IO.alarmEvents(P(), S(), T, {}).length === 0);
// readings
const plan = { id: 'p1', k: 'bp', per: 2, start: '2026-12-10', at: ['08:00', '20:00'], end: '2026-12-20', on: 1 };
e = IO.alarmEvents(P({ plans: [plan] }), S(), T, { read: 1, names: false });
t('plan: 2 alarms, COUNT = days left', e.length === 2 && e[0].rrule === 'FREQ=DAILY;COUNT=6' && e[0].title === '🩺 Health check' && e[0].desc === '');
e = IO.alarmEvents(P({ plans: [plan] }), S(), T, { read: 1, names: true });
t('plan names on', /blood pressure/i.test(e[0].title) && !/LuminaCycle/.test(JSON.stringify(e)));
t('ended plan: none', IO.alarmEvents(P({ plans: [Object.assign({}, plan, { end: '2026-12-12' })] }), S(), T, { read: 1 }).length === 0);
// ics output
const all = IO.alarmEvents(P({ meds: [med({})], plans: [plan] }), S(), T, { med: 1, water: 1, read: 1, names: false });
const ics = IO.ics(all, 'Reminders');
t('ics: one VEVENT per event + VALARM at start', (ics.match(/BEGIN:VEVENT/g) || []).length === all.length && (ics.match(/TRIGGER:PT0S/g) || []).length === all.length);
t('ics: lines folded <= 75 bytes', ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
t('ics: no medicine/dose text leaks when names off', !/Metformin|500 mg|blood pressure/i.test(ics.replace(/Reminders/g, '')));
// settings sanitising
const cs = L.cleanSettings({ reminders: { water: { on: 1, from: '99:99', to: '7:5', every: 99 } } }, {});
t('settings: bad water times fall back, every clamps', cs.reminders.water.on === true && cs.reminders.water.from === '08:00' && cs.reminders.water.to === '21:00' && cs.reminders.water.every === 6);
const cs2 = L.cleanSettings({ reminders: { water: { on: 0, from: '06:30', to: '22:15', every: 3 } } }, {});
t('settings: valid water times kept', cs2.reminders.water.from === '06:30' && cs2.reminders.water.to === '22:15' && cs2.reminders.water.every === 3 && cs2.reminders.water.on === false);
const cs3 = L.cleanSettings({ reminders: {} }, {});
t('settings: defaults when missing', cs3.reminders.water.every === 2 && cs3.reminders.water.from === '08:00');
console.log(bad ? `${bad} FAILED, ${ok} ok` : `alarms OK (${ok} checks)`); process.exit(bad ? 1 : 0);
