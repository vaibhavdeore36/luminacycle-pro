const B = require('./bundle.js');
const { Engine, IO, dnOf, isoOf } = B;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FAIL:', m); } else console.log('  ✓', m); };
const today = dnOf('2026-12-09');
const demo = Engine.makeDemo(today);
const prof = B.cleanProfile(Object.assign({ id: 'p1', name: 'Test <b>User</b>', goal: 'conceive' }, demo));
prof.days['2026-12-01'] = Object.assign({ ts: 5 }, prof.days['2026-12-01'] || {}, { note: '=HYPERLINK("http://evil","x"), with comma' });
const settings = { theme: 'dark', accent: 'rose', textScale: 1, units: { temp: 'C', weight: 'kg' }, weekStart: 1, haptics: true, reduceMotion: false, discreet: false, brand: { name: 'Acme Clinic', tagline: '', clinic: '' }, reminders: { period: { on: true, lead: 2 }, fertile: { on: false, lead: 1 }, log: { on: true, time: '21:00' }, pill: { on: true, time: '08:00' }, notif: true } };
const db = { activeId: 'p1', profiles: { p1: prof }, settings };

(async () => {
  console.log('\n[1] Backup round-trip + checksum');
  const pkg = await IO.buildBackup(db, { scope: 'all', settings: true });
  const text = JSON.stringify(pkg);
  const det = IO.detect(text); ok(det.type === 'backup', 'detected as backup');
  const n = await IO.normalise(det);
  ok(n.profiles.length === 1 && Object.keys(n.profiles[0].days).length === Object.keys(prof.days).length, 'all days survive (' + Object.keys(n.profiles[0].days).length + ')');
  ok(n.checksumOk === true, 'checksum verifies');
  ok(n.settings && n.settings.brand.name === 'Acme Clinic' && n.settings.reminders.notif === false, 'settings imported, notif permission flag not carried over');
  ok(IO.canon(n.profiles[0].days) === IO.canon(prof.days), 'days identical after round-trip');
  const tam = JSON.parse(text); tam.data.profiles.p1.days['2026-12-01'].flow = 5;
  const n2 = await IO.normalise(IO.detect(JSON.stringify(tam))); ok(n2.checksumOk === false && n2.warnings.length === 1, 'tampering detected');

  console.log('\n[2] CSV round-trip');
  const csv = IO.csvDays(prof);
  const lines = csv.trim().split('\r\n'); console.log('   rows', lines.length - 1, 'cols', lines[0].split(',').length);
  ok(/'=HYPERLINK/.test(csv), 'formula injection neutralised in export');
  const dc = IO.detect(csv); ok(dc.type === 'csv-days', 'csv detected');
  const nc = await IO.normalise(dc);
  const ip = nc.profiles[0];
  ok(Object.keys(ip.days).length === Object.keys(prof.days).length, 'csv day count matches (' + Object.keys(ip.days).length + ')');
  const k = Object.keys(prof.days).find(x => prof.days[x].sym && prof.days[x].bbt && prof.days[x].meds);
  const a = prof.days[k], b = ip.days[k];
  ok(IO.canon(a.sym) === IO.canon(b.sym) && a.bbt === b.bbt && IO.canon(a.moods || []) === IO.canon(b.moods || []) && a.flow === b.flow && a.mucus === b.mucus, 'symptoms/bbt/moods/flow/mucus survive CSV (' + k + ')');
  ok(ip.meds.length === 2 && Object.keys(b.meds || {}).length === Object.keys(a.meds || {}).length, 'meds re-created by name');
  const perCsv = IO.csvPeriods(Engine.compute(prof, today)); console.log('   periods csv:\n' + perCsv.split('\r\n').slice(0, 3).join('\n'));
  const pp = await IO.normalise(IO.detect('start,end\n2026-10-28,2026-10-30\n2026-11-24,2026-11-26\nbad,x\n'));
  ok(Object.keys(pp.profiles[0].days).length === 6 && pp.warnings.length === 1, 'simple periods CSV import (6 days, 1 warning)');
  const semi = await IO.normalise(IO.detect('date;flow;notes\n2026-12-01;heavy;"a;b"\n2026-12-02;light;x\n'));
  ok(Object.keys(semi.profiles[0].days).length === 2 && semi.profiles[0].days['2026-12-01'].flow === 4 && semi.profiles[0].days['2026-12-01'].note === 'a;b', 'semicolon CSV + text flow names');

  console.log('\n[3] Legacy v2 draft data');
  const legacy = { refDate: '2026-12-09', cycles: [
    { start: '2026-10-28', end: '2026-10-30', padsPerDay: 3, flowLevel: 2, clots: 0, pain: 0, fatigue: 1, mood: 1, bloat: 0, head: 0, back: 0, breast: 0, crave: 0, sleep: 0, skin: 0, notes: 'Pain-free 3-day period' },
    { start: '2026-11-24', end: '2026-11-26', padsPerDay: 3, flowLevel: 2, clots: 0, pain: 0, fatigue: 1, mood: 1, bloat: 0, head: 0, back: 0, breast: 0, crave: 0, sleep: 0, skin: 0, notes: 'x' }],
    checkins: [{ date: '2026-12-08', moodTag: 'Calm & Affectionate', arousal: 65, energy: 72, sensitivity: 44 }] };
  const ln = await IO.normalise(IO.detect(JSON.stringify(legacy)));
  const lp = ln.profiles[0]; const LM = Engine.compute(lp, today);
  ok(Object.keys(lp.days).length === 7, 'legacy → 7 day logs (' + Object.keys(lp.days).length + ')');
  ok(lp.days['2026-12-08'].desire === 65 && lp.days['2026-12-08'].moods.includes('calm'), 'check-in mapped (desire/moods)');
  ok(LM.pred.len === 27 && LM.at(today).cd === 16, 'engine on migrated data: 27-day cycle, day 16');
  ok(lp.days['2026-10-28'].sym.fatigue === 1 && lp.days['2026-10-28'].sym.mood === 1, 'symptoms mapped');

  console.log('\n[4] Merge / diff');
  const cur = deep(prof), inc = deep(prof);
  const kk = Object.keys(inc.days); inc.days[kk[0]].note = 'edited later'; inc.days[kk[0]].ts = Date.now() + 5000; delete cur.days[kk[1]]; inc.days['2026-12-05'] = { flow: 2, ts: 1 }; cur.days['2026-12-05'] = { flow: 3, ts: 99 };
  function deep(o) { return JSON.parse(JSON.stringify(o)); }
  const df = IO.diff(cur, inc); console.log('   diff', JSON.stringify(df));
  ok(df.add === 1 && df.upd === 1 && df.keep === 1, 'diff: 1 added, 1 updated (newer), 1 kept (older)');
  IO.mergeInto(cur, inc); ok(cur.days[kk[0]].note === 'edited later' && cur.days['2026-12-05'].flow === 3 && cur.days[kk[1]], 'merge: newest wins');

  console.log('\n[5] ICS + report + share');
  const M = Engine.compute(prof, today);
  const ev = IO.icsEvents(M, settings, 'conceive', today);
  const ics = IO.ics(ev, 'Cycle');
  ok(/^BEGIN:VCALENDAR\r\n/.test(ics) && /END:VCALENDAR\r\n$/.test(ics), 'VCALENDAR envelope');
  ok((ics.match(/BEGIN:VEVENT/g) || []).length === ev.length && ev.length > 10, 'events: ' + ev.length);
  ok(/TRIGGER:-P1DT15H/.test(ics) && /RRULE:FREQ=DAILY/.test(ics), 'alarm trigger + daily rule present');
  ok(ics.split('\r\n').every(l => unescape(encodeURIComponent(l)).length <= 75), 'all lines ≤ 75 octets');
  console.log('   sample:\n' + ics.split('\r\n').slice(7, 21).join('\n'));
  const html = IO.reportHTML({ profile: prof, model: M, settings, today });
  ok(html.includes('Menstrual health summary') && !/undefined|NaN/.test(html), 'report renders without undefined/NaN (' + html.length + ' chars)');
  ok(!html.includes('<b>User</b>') && html.includes('Test &lt;b&gt;User&lt;/b&gt;'), 'report escapes names');
  require('fs').writeFileSync('/home/claude/lumina/test/report-sample.html', html);
  const st = IO.shareText(M, prof, {}); console.log('   share text:\n' + st.split('\n').map(x => '     ' + x).join('\n'));
  ok(st.length > 60, 'share text built');

  console.log('\n[6] Bad inputs');
  for (const bad of ['', '{"foo":1}', '[1,2]', 'hello world', '{broken', 'a,b\n1,2']) { let e = null; try { IO.detect(bad); } catch (x) { e = x.message; } ok(!!e, 'rejects ' + JSON.stringify(bad).slice(0, 20) + ' → ' + (e || '').slice(0, 55)); }
  console.log(fails ? '\n' + fails + ' FAILURES' : '\nALL OK'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
