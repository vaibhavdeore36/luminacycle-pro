/* Backups carry the Care calendar ticks and the Cycle Lab data, and still verify their checksum. */
const B = require('./bundle.js');
const { Engine, IO, dnOf } = B;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ FAIL:', m); } else console.log('  ✓', m); };
const today = dnOf('2026-12-09');
const demo = Engine.makeDemo(today);
const prof = B.cleanProfile(Object.assign({ id: 'p1', name: 'Test', goal: 'conceive' }, demo));
const base = { theme: 'dark', accent: 'rose', textScale: 1, units: { temp: 'C', weight: 'kg' }, weekStart: 1, haptics: true, reduceMotion: false, discreet: false, brand: { name: 'Acme', tagline: '', clinic: '' }, reminders: { period: { on: true, lead: 2 }, fertile: { on: false, lead: 1 }, log: { on: true, time: '21:00' }, pill: { on: true, time: '08:00' }, notif: true } };

(async () => {
  /* 1 · with data */
  const care = { done: { 'cx.in': ['2026-11-02'], 'br.in': ['2026-11-02', '2026-12-01'] }, hide: ['or.in'], pick: { 'cx.usb': 'hpv' } };
  const labD = { exps: [{ id: 'abc12345', h: 'water', tg: 2500, out: 'cramps', st: '2026-12-01', n: 28 }], mind: [{ t: 'phq9', d: '2026-12-02', a: [1, 1, 1, 1, 1, 1, 1, 1, 2], s: 10, df: 1 }] };
  const db = { activeId: 'p1', profiles: { p1: prof }, settings: Object.assign({}, base, { care, lab: labD }) };
  const pkg = await IO.buildBackup(db, { scope: 'all', settings: true });
  const n = await IO.normalise(IO.detect(JSON.stringify(pkg)));
  ok(n.checksumOk === true, 'backup with care + lab data verifies its checksum');
  ok(n.settings && n.settings.care && n.settings.care.done['br.in'].length === 2 && n.settings.care.hide[0] === 'or.in' && n.settings.care.pick['cx.usb'] === 'hpv', 'care ticks, hidden checks and test type come back');
  ok(n.settings.lab && n.settings.lab.exps.length === 1 && n.settings.lab.exps[0].tg === 2500 && n.settings.lab.mind.length === 1 && n.settings.lab.mind[0].s === 10 && n.settings.lab.mind[0].df === 1, 'experiments and mood scores come back');
  const cs = B.cleanSettings(n.settings, {});
  ok(cs.care.done['cx.in'][0] === '2026-11-02' && cs.lab.mind[0].a.length === 9, 'and they survive the restore clean-up');
  /* 2 · tampering with a mood score is caught */
  const tam = JSON.parse(JSON.stringify(pkg)); tam.data.settings.lab.mind[0].s = 0;
  const n2 = await IO.normalise(IO.detect(JSON.stringify(tam)));
  ok(n2.checksumOk === false, 'editing a saved score is detected');
  /* 3 · older settings without these keys (undefined) still verify */
  const db2 = { activeId: 'p1', profiles: { p1: prof }, settings: Object.assign({}, base) };
  const pkg2 = await IO.buildBackup(db2, { scope: 'all', settings: true });
  const n3 = await IO.normalise(IO.detect(JSON.stringify(pkg2)));
  ok(n3.checksumOk === true, 'settings without care/lab (older data) still verify');
  /* 4 · a hostile file cannot smuggle odd things into care / lab */
  const evil = { care: { done: { '__proto__': ['2026-01-01'], 'cx.in': ['<img onerror=1>', '2026-02-30', '2026-03-01'] }, hide: ['x'.repeat(500), 'br.in'], pick: { 'cx.usb': '<b>' } }, lab: { exps: [{ id: '../x', h: 'evil', tg: 1e9, out: '<x>', st: 'nope', n: 9999 }], mind: [{ t: 'phq9', d: '2026-01-01', a: [9, 9, 9], s: 99 }, { t: 'gad7', d: '2026-01-01', a: [3, 3, 3, 3, 3, 3, 3] }] } };
  const ce = B.cleanSettings(evil, {});
  ok(!Object.prototype.hasOwnProperty.call(ce.care.done, '__proto__') && ce.care.done['cx.in'].length === 1 && ce.care.done['cx.in'][0] === '2026-03-01', 'hostile care ticks are dropped, the one valid date stays');
  ok(ce.care.hide.length === 1 && ce.care.hide[0] === 'br.in' && !ce.care.pick['cx.usb'], 'hostile hide / pick entries are dropped');
  ok(ce.lab.exps.length === 0 && ce.lab.mind.length === 1 && ce.lab.mind[0].t === 'gad7' && ce.lab.mind[0].s === 21, 'hostile experiments are dropped; scores are recomputed from the answers');
  console.log(fails ? fails + ' FAILURES' : 'WAVE2 BACKUP ALL OK'); process.exit(fails ? 1 : 0);
})();
