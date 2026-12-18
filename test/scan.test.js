/* Scan: reading text from lab reports and medicine labels. Pure functions, no browser. */
const { Scan } = require('./bundle.js');
let ok = 0, bad = 0; const t = (n, c) => { if (!c) { bad++; console.log('FAIL', n); } else ok++; };
const by = rows => Object.fromEntries(rows.map(r => [r.key, r]));

/* 1 · a typical printed report */
const REP = `PATHOLOGY REPORT
Patient: Asha Rao   Age/Sex: 28 Y / F
Sample Collected on: 12/11/2026   Reported on: 13/11/2026
Test Name   Result   Unit   Biological Reference Interval
Hemoglobin (Hb)   11.2   g/dL   12.0 - 15.0
TSH (Ultrasensitive)   4.52   µIU/mL   0.35 - 4.94
Free T4   1.1   ng/dL   0.89 - 1.76
Vitamin D, 25 - Hydroxy   18.4   ng/mL   30 - 100
Vitamin B12   210 pg/mL   211 - 911
HbA1c   5.6 %
Glucose Fasting   92 mg/dL   70 - 100
Prolactin   18.2 ng/mL (4.8 - 23.3)
LH   5.1 mIU/mL
FSH   6.4 mIU/mL   Follicular phase 3.5 - 12.5   Mid cycle 4.7 - 21.5   Luteal 1.7 - 7.7
Ferritin   12 ng/mL
Total Cholesterol   182 mg/dL   < 200
HDL Cholesterol   44 mg/dL   > 40
Triglycerides   150 mg/dL   < 150
Platelet Count   2,50,000 /cumm   1,50,000 - 4,10,000
Vitamin D deficiency is defined as less than 20 ng/mL
Note: Results should be correlated clinically.
Serum Creatinine
0.7 mg/dL
Reference range: 0.5 - 1.1
`;
const R = by(Scan.labs(REP));
t('finds 16 results', Object.keys(R).length === 16);
t('haemoglobin value, unit and printed range', R.hb && R.hb.v === 11.2 && R.hb.u === 'g/dL' && R.hb.lo === 12 && R.hb.hi === 15);
t('TSH with µ unit and range', R.tsh && R.tsh.v === 4.52 && R.tsh.u === 'µIU/mL' && R.tsh.lo === 0.35 && R.tsh.hi === 4.94);
t('free T4 is not read as total T4', R.ft4 && R.ft4.v === 1.1 && !R.t4);
t('vitamin D “25 - Hydroxy” is not read as the number 25', R.vitd && R.vitd.v === 18.4 && R.vitd.lo === 30 && R.vitd.hi === 100);
t('vitamin B12 is not read as the number 12', R.b12 && R.b12.v === 210 && R.b12.u === 'pg/mL' && R.b12.lo === 211);
t('HbA1c with % and no printed range', R.hba1c && R.hba1c.v === 5.6 && R.hba1c.u === '%' && R.hba1c.lo == null && R.hba1c.hi == null);
t('fasting glucose', R.fbs && R.fbs.v === 92 && R.fbs.lo === 70 && R.fbs.hi === 100);
t('prolactin with the range in brackets', R.prl && R.prl.v === 18.2 && R.prl.lo === 4.8 && R.prl.hi === 23.3);
t('LH without a range has none, and no invented one', R.lh && R.lh.v === 5.1 && R.lh.lo == null && R.lh.hi == null);
t('several printed ranges (by cycle phase) are NOT guessed', R.fsh && R.fsh.v === 6.4 && R.fsh.lo == null && R.fsh.hi == null && R.fsh.multi === true);
t('“< 200” is an upper limit only; “> 40” a lower limit only', R.chol.hi === 200 && R.chol.lo == null && R.hdl.lo === 40 && R.hdl.hi == null);
t('Indian digit grouping 2,50,000', R.plt && R.plt.v === 250000 && R.plt.lo === 150000 && R.plt.hi === 410000 && R.plt.u === '/µL');
t('name on one line, value on the next, range after', R.creat && R.creat.v === 0.7 && R.creat.u === 'mg/dL' && R.creat.lo === 0.5 && R.creat.hi === 1.1);
t('interpretation and notes are not read as results', !Object.values(R).some(r => /deficiency|Note/i.test(r.raw)));
t('a missing unit falls back to the usual one and says so', (() => { const r = Scan.labs('Ferritin 12')[0]; return r.u === 'ng/mL' && r.noUnit === true; })());
t('flags compare only with the range printed on the report', Scan.flag(11.2, 12, 15) === 'below' && Scan.flag(16, 12, 15) === 'above' && Scan.flag(13, 12, 15) === 'within' && Scan.flag(5, null, null) === '' && Scan.flag(5, null, 4) === 'above' && Scan.flag(3, 4, null) === 'below');
t('every row keeps the text it was read from', Scan.labs(REP).every(r => r.raw && r.raw.length > 3));
t('report date comes from the “collected” line, dd/mm/yyyy', Scan.date(REP, '2026-12-17') === '2026-11-12');

/* 2 · other layouts and spellings */
const L2 = by(Scan.labs(`Haemoglobin: 9.8 gm/dl (12-16)\nS. TSH 6.1 uIU/ml 0.4-4.0\nGlycosylated Hemoglobin (HbA1c) 6.1 % 4.0 - 5.6\nFasting Blood Sugar 101 mg/dL\nPost Prandial Blood Sugar 142 mg/dL\nAMH 0.6 ng/mL\nTotal Testosterone 62 ng/dL\nFree Testosterone 1.9 pg/mL\n17-OH Progesterone 1.1 ng/mL\nSerum Ferritin 8.4 ng/mL\nSGPT 22 U/L\nBeta HCG 1250 mIU/mL\nEstradiol (E2) 48 pg/mL\nProgesterone 12.5 ng/mL\nDHEAS 210 ug/dL\nSHBG 31 nmol/L`));
t('Hb with gm/dl, colon after the name', L2.hb && L2.hb.v === 9.8 && L2.hb.u === 'g/dL' && L2.hb.lo === 12 && L2.hb.hi === 16);
t('TSH with uIU/ml', L2.tsh && L2.tsh.v === 6.1 && L2.tsh.u === 'µIU/mL' && L2.tsh.hi === 4);
t('HbA1c named “Glycosylated Hemoglobin”, and the “1” in A1c is not the value', L2.hba1c && L2.hba1c.v === 6.1 && L2.hba1c.hi === 5.6);
t('fasting and post-meal glucose stay apart', L2.fbs && L2.fbs.v === 101 && L2.ppbs && L2.ppbs.v === 142);
t('AMH, testosterone (total and free), 17-OHP, ferritin, SGPT, hCG, E2, progesterone, DHEAS, SHBG', L2.amh.v === 0.6 && L2.testo.v === 62 && L2.ftesto.v === 1.9 && L2.ohp17.v === 1.1 && L2.ferritin.v === 8.4 && L2.alt.v === 22 && L2.hcg.v === 1250 && L2.e2.v === 48 && L2.prog.v === 12.5 && L2.dheas.v === 210 && L2.dheas.u === 'µg/dL' && L2.shbg.v === 31);
t('17-OH progesterone is not read as plain progesterone with value 17', L2.prog.v === 12.5);
t('“< 0.5” keeps its sign', (() => { const r = Scan.labs('Prolactin < 0.5 ng/mL')[0]; return r && r.v === 0.5 && r.cmp === '<'; })());
t('lipid names do not collide', (() => { const r = by(Scan.labs('Cholesterol - Total 180 mg/dL\nCholesterol - HDL 50 mg/dL\nCholesterol - LDL 110 mg/dL\nTriglycerides 120 mg/dL')); return r.chol && r.chol.v === 180 && r.hdl.v === 50 && r.ldl.v === 110 && r.tg.v === 120; })());
t('platelets in lakhs', (() => { const r = Scan.labs('Platelets 1.8 lakhs/cumm')[0]; return r.v === 1.8 && r.u === 'lakhs/cumm'; })());

/* 3 · it must not make things up */
t('empty / noise gives no rows', [null, undefined, '', '   ', '\n\n', 'hello world', 'Patient Name: Asha', 'Page 1 of 3', 'Mfg. Lic. No. 12345', '12345 67890'].every(x => Scan.labs(x).length === 0));
t('a header or reference line alone gives no row', Scan.labs('Hemoglobin Reference Range 12 - 15 g/dL').length === 0 && Scan.labs('TSH normal range 0.4 to 4.0').length === 0);
t('prose that mentions a test is ignored', Scan.labs('Vitamin D levels below 20 ng/mL are considered deficient in most guidelines. Please consult your doctor.').length === 0 && Scan.labs('Please note that HbA1c values above 6.5 % may indicate diabetes. Interpret in clinical context.').length === 0);
t('a test with no number is not given one', Scan.labs('TSH\nFree T4\nProlactin').length === 0);
t('the same test twice is listed once', Scan.labs('Hemoglobin 11.2 g/dL\nHemoglobin 11.3 g/dL').length === 1);
t('IDs, phone numbers and dates are not read as values', Scan.labs('Reg No 20261112 Hemoglobin\nSample ID 4455 TSH\nCollected 12/11/2026').length === 0);
t('catalogue holds no normal ranges (they depend on lab, age and cycle day)', Scan.LABS.every(l => !('lo' in l) && !('hi' in l) && !('ref' in l) && !('range' in l)));
t('catalogue is tidy: unique keys, known groups, units', (() => { const ks = new Set(); return Scan.LABS.every(l => { const f = !ks.has(l.k); ks.add(l.k); return f && Scan.LAB_GROUPS.indexOf(l.g) >= 0 && l.u.length >= 1 && l.n && l.re instanceof RegExp; }); })());
t('hostile input is handled fast', (() => { const t0 = Date.now(); [ 'a'.repeat(200000), '1-'.repeat(50000), ' '.repeat(100000), 'Hemoglobin ' + '1'.repeat(30000), ('TSH 1.2 ' + '9,99,'.repeat(40) + '\n').repeat(2000), '(' .repeat(30000), '0-0-'.repeat(20000), '17-OH '.repeat(20000)].forEach(x => { Scan.labs(x); Scan.meds(x); Scan.date(x, '2026-12-17'); Scan.freq(x.slice(0, 300)); }); return Date.now() - t0 < 2500; })());

/* 4 · dates */
t('dates: dd-mm-yyyy, yyyy-mm-dd, 12 Nov 2026', Scan.date('Date: 03-04-2026', '2026-12-17') === '2026-04-03' && Scan.date('Collected 2026-11-05', '2026-12-17') === '2026-11-05' && Scan.date('Reported: 12 Nov 2026', '2026-12-17') === '2026-11-12' && Scan.date('Sample drawn 5th Dec, 2026', '2026-12-17') === '2026-12-05');
t('dates in the future or impossible are ignored', Scan.date('Collected 31/02/2026', '2026-12-17') === '' && Scan.date('Collected 01/01/2030', '2026-12-17') === '' && Scan.date('no date here', '2026-12-17') === '');
t('a collection date wins over a printed licence date', Scan.date('Mfg. Date 01/01/2025\nSample Collected 12/11/2026', '2026-12-17') === '2026-11-12');

/* 5 · medicines: prescriptions */
const RX = Scan.meds(`Rx
1) Tab. Metformin 500 mg 1-0-1 after food x 30 days
2. Cap Folic Acid 5mg OD
3) Tab Norethisterone 5 mg TDS for 10 days
4) Syp. Iron Folic 5 ml BD
Tab Paracetamol 650 mg SOS
Review after 2 weeks`);
const M = Object.fromEntries(RX.map(m => [m.name, m]));
t('five medicines found, no more', RX.length === 5);
t('metformin: form, strength, twice a day, after food, 30 days', M.Metformin && M.Metformin.form === 'tab' && M.Metformin.strength === '500 mg' && M.Metformin.fr === 'bd' && M.Metformin.food === 'after' && M.Metformin.dur === '30 days');
t('folic acid capsule 5 mg once a day', M['Folic Acid'] && M['Folic Acid'].form === 'cap' && M['Folic Acid'].strength === '5 mg' && M['Folic Acid'].fr === 'od');
t('norethisterone three times a day for 10 days', M.Norethisterone && M.Norethisterone.fr === 'tds' && M.Norethisterone.dur === '10 days');
t('syrup in ml', M['Iron Folic'] && M['Iron Folic'].form === 'syr' && M['Iron Folic'].strength === '5 ml' && M['Iron Folic'].fr === 'bd');
t('“SOS” means only when needed', M.Paracetamol && M.Paracetamol.fr === 'prn');
t('“Review after 2 weeks” is not a medicine', !RX.some(m => /review/i.test(m.name)));
t('schedules: 1-0-1, 1-1-1, 0-0-1, 1-0-0, 1-1-1-1', Scan.freq('1-0-1') === 'bd' && Scan.freq('1-1-1') === 'tds' && Scan.freq('0-0-1') === 'hs' && Scan.freq('1-0-0') === 'od' && Scan.freq('1-1-1-1') === 'qid' && Scan.freq('0-1-0') === 'od');
t('schedule words', Scan.freq('BD') === 'bd' && Scan.freq('twice a day') === 'bd' && Scan.freq('TDS') === 'tds' && Scan.freq('QID') === 'qid' && Scan.freq('at bedtime') === 'hs' && Scan.freq('once a week') === 'w1' && Scan.freq('OD') === 'od' && Scan.freq('daily') === 'od' && Scan.freq('if needed') === 'prn' && Scan.freq('alternate day') === 'alt' && Scan.freq('') === '' && Scan.freq('take it') === '');
t('food timing', Scan.food('before food') === 'before' && Scan.food('after meals') === 'after' && Scan.food('with food') === 'with' && Scan.food('on an empty stomach') === 'empty' && Scan.food('') === '');
t('duration', Scan.dur('x 5 days') === '5 days' && Scan.dur('for 1 month') === '1 month' && Scan.dur('for 2 weeks') === '2 weeks' && Scan.dur('') === '');

/* 6 · medicines: strips and boxes */
const ST = Scan.meds(`METFORMIN HYDROCHLORIDE TABLETS IP 500 mg
Each film coated tablet contains:
Metformin Hydrochloride IP 500 mg
Store below 25°C. Protect from light.
Batch No. A123  Mfg. Date 05/2026 Exp. Date 04/2028
MRP Rs. 45.00 for 10 tablets
Manufactured by: Some Pharma Ltd`);
t('strip: one medicine, name in title case, strength as printed', ST.length === 1 && ST[0].name === 'Metformin Hydrochloride' && ST[0].strength === '500 mg' && ST[0].form === 'tab');
t('strip: price, batch, store, manufacturer lines are not medicines', !ST.some(m => /mrp|batch|store|manufactured/i.test(m.name)));
const CP = Scan.meds('Each film-coated tablet contains: Levonorgestrel 0.15 mg + Ethinylestradiol 0.03 mg');
t('combination: ingredients kept together, no single strength guessed', CP.length === 1 && CP[0].ing === 'Levonorgestrel 0.15 mg + Ethinylestradiol 0.03 mg' && CP[0].strength === '');
t('capsule label', (() => { const r = Scan.meds('Each hard gelatin capsule contains: Doxycycline Hydrochloride IP equivalent to Doxycycline 100 mg'); return r.length >= 1 && r[0].form === 'cap' && /Doxycycline/.test(r[0].name) && r[0].strength === '100 mg'; })());
t('mcg and µg strengths', (() => { const r = Scan.meds('Tab. Levothyroxine 50 mcg OD before food'); return r[0].strength === '50 mcg' && r[0].food === 'before' && r[0].fr === 'od'; })());
t('no medicine in non-medicine text', ['', null, 'Store in a cool dry place', 'Dr. Mehta, Gynaecology Clinic, Phone 9999', 'Name: Asha  Age: 28  Weight: 60 kg', 'Follow up next week'].every(x => Scan.meds(x).length === 0));
t('doses are only what was printed: nothing is added to a medicine without a strength', (() => { const r = Scan.meds('Tab. Mystery OD'); return r.length === 1 && r[0].strength === ''; })());
t('at most 8 medicines', Scan.meds(Array.from({ length: 30 }, (_, i) => 'Tab. Drug' + String.fromCharCode(65 + (i % 26)) + String.fromCharCode(97 + i) + ' 10 mg OD').join('\n')).length <= 8);

/* 7 · text from TextDetector blocks */
t('layout: blocks become lines in reading order', Scan.layout([{ rawValue: '11.2', boundingBox: { x: 300, y: 12, width: 40, height: 12 } }, { rawValue: 'Hemoglobin', boundingBox: { x: 10, y: 10, width: 120, height: 12 } }, { rawValue: 'TSH', boundingBox: { x: 10, y: 40, width: 40, height: 12 } }, { rawValue: '4.52', boundingBox: { x: 300, y: 41, width: 40, height: 12 } }]) === 'Hemoglobin 11.2\nTSH 4.52');
t('layout copes with junk', Scan.layout(null) === '' && Scan.layout([null, {}, { rawValue: 5 }, { rawValue: 'x' }]) === '' && Scan.layout([{ rawValue: ' ', boundingBox: {} }]) === '');
t('layout then labs works end to end', (() => { const txt = Scan.layout([{ rawValue: 'Hemoglobin', boundingBox: { x: 10, y: 10, width: 120, height: 12 } }, { rawValue: '11.2', boundingBox: { x: 200, y: 11, width: 40, height: 12 } }, { rawValue: 'g/dL', boundingBox: { x: 250, y: 10, width: 40, height: 12 } }, { rawValue: '12.0 - 15.0', boundingBox: { x: 300, y: 12, width: 80, height: 12 } }]); const r = Scan.labs(txt)[0]; return r && r.v === 11.2 && r.u === 'g/dL' && r.lo === 12 && r.hi === 15; })());

/* 8 · saved lab data is cleaned like everything else that comes in (backups, imports) */
const { cleanLab, cleanProfile, IO } = require('./bundle.js');
const hostile = { id: '__proto__', d: '2026-01-02', lab: '<img src=x onerror=alert(1)>', dr: 'D'.repeat(200), n: 'N'.repeat(500), r: [{ a: 'tsh', v: 'abc' }, { a: '<b>', v: 5 }, { a: 'tsh', v: 4.1, u: 'µIU/mL'.repeat(9), lo: 'x', hi: 9, c: '?' }, { a: '__proto__', v: 1, u: 'x' }, { a: 'hb', v: 3.3, c: '<', lo: 1, hi: 2 }, null, 5, { a: 'x:abc', nm: 'Name'.repeat(30), v: 1 }, { a: 'hb', v: 1e99 }] };
const cl = cleanLab(hostile);
t('lab report: unsafe id replaced, text capped, text kept as plain text', cl && cl.id !== '__proto__' && /^[a-z0-9_-]{1,40}$/i.test(cl.id) && cl.d === '2026-01-02' && cl.dr.length === 60 && cl.n.length === 200 && cl.lab.indexOf('<img') === 0);
t('lab rows: bad names, bad numbers, out-of-range numbers and junk dropped; comparator only < or >', cl.r.length === 3 && cl.r.every(x => /^[a-z0-9_:\- ]{1,28}$/i.test(x.a) && typeof x.v === 'number') && !!cl.r.find(x => x.a === 'hb' && x.c === '<') && !cl.r.some(x => x.c === '?') && !cl.r.some(x => x.a === '<b>' || x.a === '__proto__'));
t('lab rows: unit capped, range kept only when numeric', cl.r[0].u.length <= 16 && cl.r[0].lo === undefined && cl.r[0].hi === 9 && cl.r.find(x => x.nm).nm.length <= 40);
t('lab report: bad date, no rows, non-objects → nothing', [null, 5, 'x', {}, { d: 'nope', r: [{ a: 'tsh', v: 1 }] }, { d: '2026-02-03', r: [] }, { d: '2026-02-03', r: [{ a: 'tsh', v: 'x' }] }, { d: '2026-02-30', r: [{ a: 'tsh', v: 1 }] }].every(x => cleanLab(x) === null));
t('lab report: at most 80 rows each', cleanLab({ d: '2026-01-02', r: Array.from({ length: 200 }, (_, i) => ({ a: 'k' + i, v: i })) }).r.length === 80);
t('profile: at most 300 lab reports, none shared with the prototype', (() => { const p = cleanProfile({ id: 'p1', name: 'x', labs: Array.from({ length: 400 }, (_, i) => ({ d: '2026-01-02', r: [{ a: 'tsh', v: i }] })) }); return p.labs.length === 300 && Object.getPrototypeOf(p.labs[0]) === Object.prototype && ({}).polluted === undefined; })());
t('profile with no labs gets an empty list', Array.isArray(cleanProfile({ id: 'p1', name: 'x' }).labs) && cleanProfile({ id: 'p1', name: 'x' }).labs.length === 0);
t('a comparator survives a round trip through the cleaner', (() => { const c = cleanLab({ d: '2026-01-02', r: [{ a: 'prl', v: 0.5, u: 'ng/mL', c: '<' }] }); return c.r[0].c === '<' && cleanLab(JSON.parse(JSON.stringify(c))).r[0].c === '<'; })());
t('CSV: formulas, quotes and commas in lab, doctor, note and test names are safe', (() => {
  const csv = IO.csvLabs({ labs: [{ id: 'a', d: '2026-01-02', lab: '=HYPERLINK("x")', dr: '+cmd', n: 'a,b "c"', r: [{ a: 'x:t', nm: '@x', v: 1, u: 'u', c: '<' }, { a: 'tsh', v: 4.52, u: 'µIU/mL', lo: 0.35, hi: 4.94 }] }] });
  const L = csv.split('\r\n');
  return csv.indexOf("'=HYPERLINK") >= 0 && csv.indexOf("'+cmd") >= 0 && csv.indexOf("'@x") >= 0 && csv.indexOf('"a,b ""c"""') >= 0 && L[1].split(',').pop() !== undefined && /,<1,u,/.test(csv) && /,Within,/.test(csv);
})());

console.log(bad ? 'FAILED ' + bad + ' of ' + (ok + bad) : 'scan ALL OK (' + ok + ')');
process.exit(bad ? 1 : 0);
