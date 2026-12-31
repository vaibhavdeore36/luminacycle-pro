/* Lumi data layer: questions about the person's OWN logs are answered from the logs.
   Run: node build.js test && node test/lumidata.test.js */
const L = require('./bundle.js');
const { Lumi } = L;
let pass = 0, fail = 0;
const bad = [];
const TODAY = '2026-12-22';                    // a Tuesday

const baseMe = () => ({
  name: 'Asha', nPeriods: 4, ongoing: false, nowMin: 15 * 60 + 30,
  periods: [
    { s: '2026-12-02', e: '2026-12-06', n: 5, fl: 'Medium', len: null },
    { s: '2026-11-04', e: '2026-11-08', n: 5, fl: 'Heavy', len: 28 },
    { s: '2026-10-06', e: '2026-10-09', n: 4, fl: 'Medium', len: 29 },
    { s: '2026-09-09', e: '2026-09-13', n: 5, fl: 'Light', len: 27 }
  ],
  symLast: [['Cramps', '2026-12-04'], ['Headache', '2026-12-22'], ['Bloating', '2026-11-28'], ['Mood swings', '2026-12-01'], ['Fatigue', '2026-12-10'], ['Leg cramps', '2026-11-02']],
  days: [
    { d: '2026-12-22', fl: '', sym: ['Headache'], mood: ['Calm'], wt: '', water: 1250, meds: 1 },
    { d: '2026-12-21', fl: '', sym: [], mood: [], wt: '', water: 0, meds: 3 },
    { d: '2026-12-04', fl: 'Heavy', sym: ['Cramps', 'Bloating'], mood: ['Tired'], wt: '', water: 0, meds: 0 }
  ],
  meds: [
    {
      name: 'Amoxicillin', dose: '500 mg', amt: '1 capsule', fr: 'Three times a day', food: 'After food', by: 'Dr Rao', why: 'Throat infection', rx: true, start: '2026-12-20', end: '2026-12-24',
      times: ['08:00', '14:00', '21:00'], slots: [{ t: '08:00', s: 'ontime', at: '08:05' }, { t: '14:00', s: 'overdue', at: '' }, { t: '21:00', s: 'later', at: '' }],
      course: { day: 3, days: 5, total: 15, taken: 6, ontime: 5, late: 1, missed: 1, overdue: 1, left: 8, pct: 75, status: 'running', s: '2026-12-20', e: '2026-12-24' }
    },
    { name: 'Iron tablet', dose: '65 mg', amt: '1 tablet', fr: 'Once a day', food: 'After food', by: '', why: '', rx: false, start: '', end: '', times: ['20:00'], slots: [{ t: '20:00', s: 'later', at: '' }], course: null }
  ],
  vit: {
    bp: { n7: 2, n30: 3, avg7: '121/77 mmHg', avg30: '121/78 mmHg', hi: { d: '2026-12-19', t: '20:00', txt: '124/80 mmHg' }, lo: { d: '2026-12-21', t: '08:15', txt: '118/76 mmHg · pulse 72 bpm' },
      rows: [{ d: '2026-12-21', t: '08:15', txt: '118/76 mmHg · pulse 72 bpm' }, { d: '2026-12-19', t: '20:00', txt: '124/80 mmHg' }, { d: '2026-12-15', t: '07:50', txt: '121/78 mmHg' }] },
    glu: { n7: 1, n30: 1, avg7: '96 mg/dL', avg30: '96 mg/dL', hi: { d: '2026-12-20', t: '07:00', txt: '96 mg/dL · fasting' }, lo: { d: '2026-12-20', t: '07:00', txt: '96 mg/dL · fasting' }, rows: [{ d: '2026-12-20', t: '07:00', txt: '96 mg/dL · fasting' }] }
  },
  wt: { u: 'kg', rows: [{ d: '2026-12-20', v: 62.4, txt: '62.4 kg' }, { d: '2026-12-06', v: 63, txt: '63 kg' }] },
  ht: '165 cm (5 ft 5 in)', bmi: { v: 22.9, cat: 'Healthy range', scale: 'Asian (WHO 2004)' }, water: { ml: 1250, goal: 2000 },
  about: { ht: '165 cm', blood: 'O+', allergies: 'Penicillin', ec: 'Ravi · 9800000001', doctor: 'Dr Rao · 9800000002' }
});
const baseCtx = () => ({
  age: 28, stage: 'cycle', today: TODAY, modes: [], conds: [],
  cyc: { n: 3, avg: 28, sd: 1, min: 27, max: 29, daysLate: 0, daysTo: 8, cd: 21, avgPeriod: 4.7, margin: 2, lastStart: '2026-12-02', expected: '2026-12-30', ov: '2026-12-16', fertile: { s: '2026-12-11', e: '2026-12-16' }, predicted: false },
  phase: { id: 'luteal', name: 'Luteal', why: 'After ovulation, progesterone rises.' },
  sym: [{ id: 'cramps', label: 'Cramps', n: 6 }, { id: 'head', label: 'Headache', n: 4 }],
  labs: [{ n: 'Hemoglobin', v: 11.2, u: 'g/dL', d: '2026-12-03', f: 'below', c: '' }, { n: 'TSH', v: 2.1, u: 'mIU/L', d: '2026-11-20', f: 'within', c: '' }],
  me: baseMe()
});
const ask = (q, mod, memo) => { const c = baseCtx(); if (mod) mod(c); if (memo) c.memo = memo; return Lumi.ask(q, c); };
const txt = r => (r.text || []).join(' ') + ' ' + ((r.list && r.list.items) || []).join(' | ');
function T(q, id, re, mod, memo) {
  const r = ask(q, mod, memo), t = txt(r);
  const okId = !id || r.id === id, okRe = !re || re.test(t);
  if (okId && okRe) pass++; else { fail++; bad.push(`✗ "${q}" → ${r.k}/${r.id}${okId ? '' : ' (wanted ' + id + ')'}  ${okRe ? '' : '(text missing ' + re + ')'}\n    ${t.slice(0, 220)}`); }
  return r;
}
const NOT = (q, notId, mod) => { const r = ask(q, mod); if (r.k === 'mine' && (!notId || r.id === notId || notId === '*')) { fail++; bad.push(`✗ "${q}" should NOT be a data answer, got ${r.id}: ${txt(r).slice(0, 120)}`); } else pass++; return r; };

/* ---- the user's complaint: last period ---- */
const LASTRE = /Wednesday 2 December/;
['when was my last period', 'When was my last period?', 'when did my last period start', 'when did I last have my period', 'last period date', 'my last period', 'last period',
  'what was the date of my last period', 'what date was my last period', 'which day did my period start last', 'when did my period start', 
  'wen was my lst periood', 'when wass my last perod', 'whn was my last period', 'when was my lastt period', 'when was my latest period', 'when was my most recent period', 'tell me my last period date',
  'when did i get my last period', 'when did i have my last period', 'when did my last period come', 'mera last period kab hua tha', 'meri last period kab aayi thi', 'pichla period kab hua tha', 'last period kab aaya tha',
  'मेरा आखिरी पीरियड कब हुआ था', 'मेरा पिछला पीरियड कब आया था', 'show me my last period', 'what day was my last period', 'date of my last period', 'my last period date please'
].forEach(q => T(q, 'p-last', LASTRE));
T('when was my last period', 'p-last', /20 days ago/);
T('when was my last period', 'p-last', /lasted 5 days|5 days, until Sunday 6 December/);
T('how many days since my last period', 'p-since', /20 days/);
T('how many days ago was my last period', 'p-since', /20 days/);
T('days since my last period', 'p-since', /20 days/);
T('when did my last period end', 'p-last', /ended on Sunday 6 December/);
T('when did my previous period start', 'p-last', /Wednesday 4 November/);
T('when was my previous period start date', 'p-last', /Wednesday 4 November/);
T('previous period', 'p-last', /Wednesday 4 November/);
T('when was the period before that', 'p-last', /4 November/);
/* ongoing */
const ongoing = c => { c.me.ongoing = true; c.me.periods[0] = { s: '2026-12-20', e: '2026-12-22', n: 3, fl: 'Medium', len: null }; c.cyc.lastStart = '2026-12-20'; c.cyc.cd = 3; };
T('when was my last period', 'p-last', /started on Sunday 20 December.*day 3/, ongoing);
T('am i on my period', 'p-now', /Yes.*day 3/, ongoing);
T('am i on my period', 'p-now', /Not by your log/);
T('how long did my last period last', 'p-len', /day 3.*still going/, ongoing);
/* lengths */
T('how long did my last period last', 'p-len', /lasted 5 days/);
T('how many days was my last period', 'p-len', /lasted 5 days/);
T('how long do my periods last', 'p-len', /on average/);
T('how long are my periods usually', 'p-len', /on average/);
T('how long is my cycle', 'c-len', /28 days/);
T('what is my cycle length', 'c-len', /28 days/);
T('my average cycle length', 'c-len', /average 28/);
T('cycle length', 'c-len', /28 days/);
T('how many periods have i logged', 'p-count', /4 periods/);
T('show my last 3 periods', 'p-hist', /Dec/);
T('my period history', 'p-hist', /Dec/);
T('list my last two periods', 'p-hist', /Dec/);
/* next, late */
['when is my next period', 'when will i get my next period', 'when is my period due', 'next period date', 'next period', 'when will my period come', 'when do i get my next period', 'agla period kab aayega', 'अगला पीरियड कब आएगा', 'whn is my nxt periood'
].forEach(q => T(q, 'p-next', /Wednesday 30 December/));
T('how many days until my next period', 'p-next', /8 days/);
T('is my period late', 'p-late', /Not by your logs/);
T('is my period late', 'p-late', /later than expected/, c => { c.cyc.daysLate = 4; c.cyc.expected = '2026-12-18'; });
T('when is my next period', 'p-next', /preg/i, c => { c.stage = 'preg'; });
T('when is my next period', 'p-next', /at least 2 logged periods/, c => { c.cyc = null; c.me.periods = [c.me.periods[0]]; });
/* cycle/ovulation */
T('which day of my cycle am i on', 'c-now', /day 21/);
T('what phase am i in', 'c-now', /Luteal/i);
T('when do i ovulate', 'ov', /Wednesday 16 December/);
T('when is my fertile window', 'ov', /11 Dec to 16 Dec/);
T('am i fertile today', 'ov', /passed/);
T('are my periods regular', 'p-reg', /28 days/);
T('is my cycle regular', 'p-reg', null);
/* flow */
T('how heavy was my last period', 'p-flow', /medium/);
/* follow-ups */
T('and the one before?', 'p-last', /4 November/, null, { e: 'period', i: 0 });
T('the one before that', 'p-last', /6 October|Tuesday 6 October/, null, { e: 'period', i: 1 });
T('how long did it last?', 'p-len', /lasted 5 days/, null, { e: 'period', i: 0 });
T('how long did it last', 'p-len', /lasted 5 days/, null, { e: 'period', i: 1 });
T('when did it end', 'p-last', /ended on Sunday 6 December/, null, { e: 'period', i: 0 });

/* ---- medicines ---- */
T('did i take my medicine today', 'med-today', /1 of 4 doses/);
T('have i taken my tablets today', 'med-today', /1 of 4 doses/);
T('did i take my medicines today', 'med-today', /Still to take/);
T('did i take my amoxicillin today', 'med-today', /1 of 3 doses/);
T('what medicines do i have to take today', 'med-today', /Still to take/);
T('aaj meri dawai li kya', 'med-today', null);
T('what time is my next dose', 'med-next', /Overdue: Amoxicillin.*2:00 pm|Next/);
T('when is my next medicine', 'med-next', /Next: Iron tablet at 8:00 pm|Next: Amoxicillin at 9:00 pm/);
T('how many days are left in my antibiotic course', 'med-end', /day 3 of 5.*Thursday 24 December/);
T('when does my course end', 'med-end', /Thursday 24 December/);
T('how many days of amoxicillin are left', 'med-end', /2 days from now/);
T('did i miss any doses', 'med-adh', /6 of 8 doses/);
T('was i on time with my antibiotics', 'med-adh', /5 on time/);
T('what medicines am i taking', 'med-list', /Amoxicillin 500 mg/);
T('my medicines', 'med-list', /Iron tablet/);
T('my prescription', 'med-list', /Amoxicillin/);
T('what is my dose of amoxicillin', 'med-dose', /500 mg/);
T('what dose am i on', 'med-dose', /exactly what you typed/);
T('how many times a day do i take my amoxicillin', 'med-dose', /three times a day/);
T('what time do i take my iron tablet', 'med-dose', /8:00 pm/);
NOT('can i double my dose of amoxicillin', '*');
NOT('can i take amoxicillin with alcohol', '*');
NOT('should i stop my antibiotics early', '*');
NOT('what should i do if i miss a dose', '*');
NOT('can i take iron with calcium', '*');
T('how many days are left', 'med-end', /Thursday 24 December/, c => { c.me.meds.pop(); });

/* ---- readings ---- */
T('what was my last bp', 'vit-bp', /118\/76 mmHg.*Monday 21 December.*8:15 am/);
T('my last blood pressure', 'vit-bp', /118\/76/);
T('what is my latest blood pressure reading', 'vit-bp', /118\/76/);
T('whats my bp', 'vit-bp', /118\/76/);
T('average bp this week', 'vit-bp', /7 days is 121\/77 mmHg/);
T('what is my average blood pressure', 'vit-bp', /30 days is 121\/78 mmHg/);
T('highest bp this month', 'vit-bp', /124\/80/);
T('my bp yesterday', 'vit-bp', /can’t see a blood pressure reading on Monday 21 December|118\/76/);
T('what was my bp on 19 december', 'vit-bp', /124\/80/);
T('what was my blood pressure on 21/12', 'vit-bp', /118\/76/);
T('how many bp readings did i log', 'vit-bp', /2 readings in the last 7 days/);
T('what was my last blood sugar', 'vit-glu', /96 mg\/dL/);
T('my last pulse', 'vit-pulse', /haven|not logged any pulse/);
T('what was my last temperature', 'vit-temp', /not logged any temperature/);
T('my blood pressure', 'vit-bp', /118\/76/);
{ const r = ask('what was my last bp', c => { c.me.vit.bp.rows[0].vh = true; c.me.vit.bp.rows[0].txt = '190/125 mmHg'; }); if (r.id === 'vit-bp' && r.see && r.see.lv === 'now' && r.help && r.help.some(h => h.n === '112')) pass++; else { fail++; bad.push('✗ very high bp readback must show the urgent box: ' + JSON.stringify(r.see)); } }
NOT('is my bp normal', '*');
NOT('what is a normal blood pressure', '*');
NOT('why is my blood pressure high in pregnancy', '*');

/* ---- body ---- */
T('what is my weight', 'wt', /62.4 kg.*Sunday 20 December/);
T('what was my last weight', 'wt', /62.4 kg/);
T('how much do i weigh', 'wt', /62.4 kg/);
T('have i gained weight', 'wt', /down 0.6 kg/);
T('what was my weight on 6 december', 'wt', /63 kg/);
T('what is my weight', 'wt', /62.4 kg/, c => { c.age = 15; });
T('have i gained weight', 'wt', /last two logged weights/, c => { c.age = 15; });
{ const r = ask('have i gained weight', c => { c.age = 15; }); if (/up|down/.test(txt(r))) { fail++; bad.push('✗ teen weight change must not compute a difference: ' + txt(r)); } else pass++; }
{ const r = ask('have i gained weight', c => { c.stage = 'preg'; }); if (/up |down /.test(txt(r))) { fail++; bad.push('✗ pregnancy weight change must not compute a difference: ' + txt(r)); } else pass++; }
T('what is my height', 'ht', /165 cm/);
T('what is my bmi', 'bmi', /22.9/);
NOT('what is my bmi', 'bmi', c => { c.age = 15; });
NOT('how to lose weight', '*');
NOT('how much water should i drink', '*');
T('how much water did i drink today', 'water', /1250 ml.*63%/);
T('water goal', 'water', null);

/* ---- symptoms / day log / labs / profile ---- */
T('when did i last have cramps', 'sym-last', /Friday 4 December/);
T('when was my last headache', 'sym-last', /today/);
T('when did i last feel tired', 'sym-last', /fatigue.*10 December|Thursday 10 December/);
T('when did i last have bloating', 'sym-last', /28 November/);
T('what symptoms do i log most', 'sym-top', /Cramps/);
T('what did i log yesterday', 'log-day', /Medicine doses ticked: 3|Nothing is logged/);
T('what did i log today', 'log-day', /Headache/i);
T('what did i log on 4 december', 'log-day', /Flow: heavy/);
T('what was my latest hemoglobin', 'lab', /11.2 g\/dL.*below the range printed on your report/);
T('what is my tsh result', 'lab', /2.1 mIU\/L.*within/);
T('my lab results', 'lab', /Hemoglobin/);
T('how old am i', 'about-age', /28 years/);
T('what is my blood group', 'about-blood', /O\+/);
T('what allergies did i save', 'about-allergies', /Penicillin/);
T('who is my doctor', 'about-doctor', /Dr Rao/);
T('what is my emergency contact', 'about-ec', /Ravi/);
T('what is my name', 'about-name', /Asha/);
T('what is todays date', 'today', /Tuesday 22 December 2026/);

/* ---- pregnancy ---- */
T('how many weeks pregnant am i', 'preg-w', /24 weeks and 3 days.*second trimester.*Friday 5 March/, c => { c.stage = 'preg'; c.preg = { w: 24, d: 3, due: '2027-03-05' }; });
T('when is my due date', 'preg-w', /Friday 5 March/, c => { c.stage = 'preg'; c.preg = { w: 24, d: 3, due: '2027-03-05' }; });
T('how many weeks pregnant am i', 'preg-w', /not marked a pregnancy/);

/* ---- help ---- */
T('how do i log my period', 'help', /Period flow/);
T('how to add a prescription', 'help', /Add a prescription/);
T('how do i add a medicine', 'help', /My medicines/);
T('how do i back up my data', 'help', /Data & backup/);
T('how to change language', 'help', /Open More → Language|Language/);
T('how do i set an alarm for my tablets', 'help', /Alarms/);
T('how do i export my readings', 'help', /My readings/);
T('how do i add my bp reading', 'help', /Readings/);
T('what can you do', 'help-what', /logs/);
T('help', 'help-what', null);
T('summary', 'summary', /Last period/);

/* ---- things that must NOT be answered from the logs (the reviewed library handles them) ---- */
NOT('when does a girl get her first period', '*');
NOT('why is my period late', '*');
NOT('my period is 10 days late what should i do', '*');
NOT('is it normal for my last period to be heavy', '*');
NOT('why do i get period pain', '*');
NOT('what is a normal cycle length', '*');
NOT('when can i take a pregnancy test', '*');
NOT('how are periods predicted', '*');
NOT('what is pcos', '*');
NOT('what happens to my period after stopping the pill', '*');
NOT('can i get pregnant on my period', '*');
NOT('is it safe to take ibuprofen for period pain', '*');
NOT('my last period was very heavy should i worry', '*');

/* ---- hostile / odd input never throws ---- */
['', ' ', '???', '<script>alert(1)</script> last period', 'when was my last period'.repeat(30), '😀 my period', '\u0000 my last period'].forEach(q => { try { Lumi.ask(q, baseCtx()); pass++; } catch (e) { fail++; bad.push('✗ threw on ' + JSON.stringify(q.slice(0, 40)) + ': ' + e.message); } });
[null, undefined, {}, { me: 'x' }, { me: { periods: 'x', meds: [null, 5, {}], vit: { bp: 5 }, days: [{ d: 'bad' }] }, today: TODAY }, { me: { periods: [{ s: '2026-13-45' }] }, today: TODAY }, { today: 'nope', me: baseMe() }].forEach((c, i) => {
  try { Lumi.ask('when was my last period', c); Lumi.ask('did i take my medicine today', c); Lumi.ask('what was my last bp', c); pass++; } catch (e) { fail++; bad.push('✗ threw on bad ctx #' + i + ': ' + e.message); }
});
/* no data at all: honest, and says where to log */
{ const r = Lumi.ask('when was my last period', { today: TODAY, age: 28 }); if (r.k === 'mine' && /can’t see any period/.test(txt(r)) && r.act && r.act.length) pass++; else { fail++; bad.push('✗ no-data answer wrong: ' + txt(r)); } }
{ const r = Lumi.ask('what was my last bp', { today: TODAY, age: 28 }); if (/not logged any blood pressure/.test(txt(r))) pass++; else { fail++; bad.push('✗ no-data bp wrong: ' + txt(r)); } }
{ const r = Lumi.ask('did i take my medicine today', { today: TODAY, age: 28 }); if (/not added any medicine/.test(txt(r))) pass++; else { fail++; bad.push('✗ no-data meds wrong: ' + txt(r)); } }

console.log(bad.join('\n'));
console.log((fail ? 'LUMIDATA FAIL' : 'LUMIDATA ALL OK') + ` (${pass} ok, ${fail} failed)`);
process.exit(fail ? 1 : 0);
