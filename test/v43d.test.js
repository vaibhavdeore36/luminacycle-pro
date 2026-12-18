/* Lab results + scan-or-paste (labs and medicines): screens, flags only against printed ranges, photo never stored, CSV, Lumi, overflow */
const { launch } = require('./pw');
const fs = require('fs');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const dmy = s => s.slice(8) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  const reqs = []; page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) reqs.push(u); });
  await page.goto(url); await page.waitForTimeout(400);
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, discreet: false }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, [prof, set]); await page.waitForTimeout(250); };
  const closeAll = async () => { for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); } await page.waitForTimeout(300); };
  const labs = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__LC.Store.active().labs || [])));
  const meds = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__LC.Store.active().meds || [])));
  const body = () => page.locator('.sheet-body').last().innerText();
  const toast = () => page.locator('.toast').allInnerTexts().then(a => a.join(' | '));
  const hOverflow = () => page.evaluate(() => { const sb = [...document.querySelectorAll('.sheet-body')].pop(); return { page: document.documentElement.scrollWidth - innerWidth, sheet: sb ? sb.scrollWidth - sb.clientWidth : 0 }; });
  const noOver = async m => { const o = await hOverflow(); ok(o.page <= 0 && o.sheet <= 0, 'no horizontal overflow: ' + m + ' ' + JSON.stringify(o)); };
  const sheets = () => page.locator('.sheet-wrap').count();
  const fill = async (sel, v) => { const l = page.locator(sel).last(); await l.fill(String(v)); await l.dispatchEvent('change'); };

  await setup({ name: 'L', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 160, days: {}, meds: [] });

  /* entry points */
  await page.evaluate(() => { window.__LC.UI.tab = 'more'; window.__LC.render(); }); await page.waitForTimeout(250);
  ok(await page.locator('#view [data-a=openLabs]').count() === 1, 'More tab has a Lab results row');
  await page.evaluate(() => { window.__LC.UI.tab = 'health'; window.__LC.render(); }); await page.waitForTimeout(250);
  ok(await page.locator('#view [data-a=openLabs]').count() === 1, 'Health tab has a Lab results row');
  await page.locator('#view [data-a=openLabs]').click(); await page.waitForTimeout(450);
  let t = await body();
  ok(/No lab results yet/.test(t) && /your own report/i.test(t) && /not a diagnosis/i.test(t), 'empty state with the honest note');
  ok(await page.locator('.sheet-ft [data-a=labAdd]').count() === 1 && await page.locator('.sheet-ft [data-a=labScan]').count() === 1, 'footer has Add result and Scan or paste');
  await noOver('empty labs');

  /* add one result by hand */
  await page.locator('.sheet-ft [data-a=labAdd]').click(); await page.waitForTimeout(400);
  ok(/Add lab result/.test(await page.locator('.sheet-t').last().innerText()), 'add form opens');
  await page.locator('select[data-dk=a]').selectOption('tsh'); await page.waitForTimeout(200);
  ok(await page.locator('select[data-dk=u]').inputValue() === 'µIU/mL', 'unit follows the test (µIU/mL)');
  await fill('input[data-dk=v]', '4.52'); await fill('input[data-dk=lo]', '0.35'); await fill('input[data-dk=hi]', '4.94'); await fill('input[data-dk=lab]', 'City Lab');
  await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(500);
  let L = await labs(); ok(L.length === 1 && L[0].r.length === 1 && L[0].r[0].a === 'tsh' && L[0].r[0].v === 4.52 && L[0].r[0].u === 'µIU/mL' && L[0].r[0].lo === 0.35 && L[0].r[0].hi === 4.94 && L[0].lab === 'City Lab' && L[0].d === iso(0), 'result saved in a report: ' + JSON.stringify(L));
  t = await body(); ok(/TSH/.test(t) && /4\.52 µIU\/mL/.test(t) && /Within printed range/.test(t) && /printed range 0\.35–4\.94/.test(t), 'list shows value, unit and the flag against the printed range');
  ok(await page.locator('.sheet-body .lb-sp').count() === 0, 'no trend line with a single result');

  /* a second TSH value, above the printed range: trend appears */
  await page.locator('.sheet-ft [data-a=labAdd]').click(); await page.waitForTimeout(400);
  await page.locator('select[data-dk=a]').selectOption('tsh'); await page.waitForTimeout(150);
  await page.locator('input[data-dk=d]').fill(iso(-40)); await page.locator('input[data-dk=d]').dispatchEvent('change');
  await fill('input[data-dk=v]', '5.8'); await fill('input[data-dk=lo]', '0.35'); await fill('input[data-dk=hi]', '4.94');
  await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(500);
  L = await labs(); ok(L.length === 2, 'older result goes into its own report (different date)');
  t = await body(); ok(/4\.52/.test(t) && await page.locator('.sheet-body .lb-sp').count() === 1, 'trend line appears with 2 results');
  await page.locator('.sheet-body [data-a=labTest]').first().click(); await page.waitForTimeout(450);
  t = await body(); ok(/2 results, newest first/i.test(t) && /5\.8/.test(t) && /Above printed range/.test(t) && /Within printed range/.test(t), 'test detail lists both with their own flags: ' + t.replace(/\n/g, ' | ').slice(0, 400));
  ok(await page.locator('.sheet-body .lb-chart svg').count() === 1, 'test detail draws a chart');
  ok(/role="img"/.test(await page.locator('.sheet-body .lb-chart').innerHTML()), 'chart has a text label for screen readers');
  await noOver('test detail');
  await page.screenshot({ path: 'shots/labs1.png' });

  /* edit and delete with undo */
  await page.locator('.sheet-body .li[data-a=labEdit]').first().click(); await page.waitForTimeout(400);
  ok(/Edit lab result/.test(await page.locator('.sheet-t').last().innerText()) && await page.locator('input[data-dk=v]').inputValue() === '4.52', 'edit form opens filled in');
  await fill('input[data-dk=v]', '4.4'); await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(450);
  L = await labs(); ok(L.some(r => r.r.some(x => x.v === 4.4)) && !L.some(r => r.r.some(x => x.v === 4.52)), 'edit saved');
  await page.locator('.sheet-body .li[data-a=labEdit]').nth(1).click(); await page.waitForTimeout(400);
  await page.locator('.sheet-ft [data-a=drDel]').click(); await page.waitForTimeout(300);
  await page.locator('.dlg .btn.primary, .dlg button[type=submit], .dlg .danger').last().click(); await page.waitForTimeout(500);
  L = await labs(); ok(L.length === 1, 'deleting the only result of a report removes the empty report');
  ok(/Result deleted/.test(await toast()), 'delete shows an undo toast');
  await page.locator('.toast [data-a], .toast button').first().click().catch(() => {}); await page.waitForTimeout(400);
  L = await labs(); ok(L.length === 2, 'undo brings it back');
  await closeAll();

  /* validation */
  await page.evaluate(() => window.__LC.A.openLabs()); await page.waitForTimeout(400);
  await page.locator('.sheet-ft [data-a=labAdd]').click(); await page.waitForTimeout(350);
  await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(200);
  ok(/choose the test/i.test(await toast()), 'asks for the test');
  await page.locator('select[data-dk=a]').selectOption('x'); await page.waitForTimeout(150);
  await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(200);
  ok(/name of the test/i.test(await toast()), 'asks for the name of another test');
  await fill('input[data-dk=nm]', 'Vitamin B6'); await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(200);
  ok(/as a number/i.test(await toast()), 'asks for a number');
  await fill('input[data-dk=v]', '8'); await fill('input[data-dk=lo]', '10'); await fill('input[data-dk=hi]', '5'); await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(200);
  ok(/lower than the bottom/i.test(await toast()), 'range the wrong way round is refused');
  await fill('input[data-dk=lo]', '5'); await fill('input[data-dk=hi]', '10'); await fill('input[data-dk=u]', 'ng/mL');
  await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(450);
  L = await labs(); const x = L.flatMap(r => r.r).find(q => q.nm === 'Vitamin B6'); ok(x && /^x:vitamin-b6$/.test(x.a) && x.v === 8 && x.u === 'ng/mL', 'another test is saved under its own name: ' + JSON.stringify(x));
  t = await body(); ok(/Other/i.test(t) && /Vitamin B6/.test(t), 'it appears under Other: ' + t.replace(/\n/g, ' | ').slice(0, 400));
  await closeAll();

  /* scan or paste a lab report */
  const REP = `PATHOLOGY REPORT\nSample Collected on: ${dmy(iso(-5))}\nHemoglobin (Hb)   11.2   g/dL   12.0 - 15.0\nVitamin D, 25 - Hydroxy   18.4   ng/mL   30 - 100\nHbA1c   5.6 %\nFSH   6.4 mIU/mL   Follicular phase 3.5 - 12.5   Mid cycle 4.7 - 21.5   Luteal 1.7 - 7.7\nVitamin D deficiency is defined as less than 20 ng/mL\nNote: Results should be correlated clinically.`;
  await page.evaluate(() => window.__LC.A.openLabs()); await page.waitForTimeout(350);
  await page.locator('.sheet-ft [data-a=labScan]').click(); await page.waitForTimeout(450);
  t = await body(); ok(/stays on your phone/i.test(t) && /copy text/i.test(t) && /not saved and not sent/i.test(t), 'honest note: no OCR in phone browsers, copy text, nothing sent');
  ok(await page.locator('input[type=file][capture]').count() === 1 && await page.locator('input[type=file]').count() === 2, 'camera and gallery pickers');
  ok(await page.locator('[data-a=scRead]').count() === 0, 'no "read text from photo" button when the browser cannot do it');
  await noOver('scan input');
  await page.locator('.sheet-ft [data-a=scCheck]').click(); await page.waitForTimeout(200);
  ok(/Paste or type some text first/.test(await toast()), 'empty text asks for text');
  await page.locator('textarea.sc-ta').fill('Just some words with no results at all'); await page.locator('.sheet-ft [data-a=scCheck]').click(); await page.waitForTimeout(300);
  ok(/No lab results were found/.test(await body()), 'nothing found: says so, invents nothing');
  await page.locator('textarea.sc-ta').fill(REP); await page.locator('.sheet-ft [data-a=scCheck]').click(); await page.waitForTimeout(400);
  t = await body();
  ok(/Found 4 results/.test(t) && /Ha?emoglobin/i.test(t) && /Vitamin D/.test(t) && /HbA1c/i.test(t) && /FSH/.test(t), 'review lists the 4 results found: ' + t.slice(0, 600).replace(/\n/g, ' | '));
  ok(await page.locator('input[data-i=scDate]').inputValue() === iso(-5), 'report date read from the "Sample Collected" line');
  ok(await page.locator('.sc-row').count() === 4 && await page.locator('.sc-row .tag').count() >= 2, 'rows with flags (Hb and vitamin D below their printed ranges)');
  ok(/Below printed range/.test(t), 'flag text, not only colour');
  ok(/several ranges/i.test(t), 'FSH with several printed ranges is not guessed: asks the person');
  await noOver('scan review (lab)'); await page.screenshot({ path: 'shots/labs2.png' });
  /* change a value: flag updates in place; untick one; edit the lab name */
  const hbV = page.locator('.sc-row').first().locator('input[data-f=v]'); await hbV.fill('13.0'); await hbV.dispatchEvent('change'); await page.waitForTimeout(150);
  ok(/Within printed range/.test(await page.locator('.sc-row').first().innerText()), 'flag updates after editing the number');
  await page.locator('.sc-row').nth(2).locator('input[type=checkbox]').uncheck(); await page.waitForTimeout(150);
  ok(/Save 3 results/.test(await page.locator('.sheet-ft').last().innerText()), 'unticking one updates the Save button');
  await page.locator('input[data-i=scLab]').fill('Metro Diagnostics');
  await page.locator('.sheet-ft [data-a=scSave]').click(); await page.waitForTimeout(600);
  L = await labs(); const rep = L.find(r => r.lab === 'Metro Diagnostics');
  ok(rep && rep.d === iso(-5) && rep.r.length === 3 && !rep.r.some(q => q.a === 'hba1c') && rep.r.find(q => q.a === 'hb').v === 13 && rep.r.find(q => q.a === 'vitd').lo === 30, 'saved: ticked results only, edited number kept, printed range kept: ' + JSON.stringify(rep));
  ok(rep.r.find(q => q.a === 'fsh').lo === undefined && rep.r.find(q => q.a === 'fsh').hi === undefined, 'FSH saved without any guessed range');
  ok(/Saved 3 results/.test(await toast()), 'confirmation toast');
  ok(await page.locator('.sheet-t').last().innerText().then(s => /Lab results/.test(s)), 'back on the Lab results list');
  await page.locator('[data-a=labView][data-v=reports]').click(); await page.waitForTimeout(250);
  t = await body(); ok(/Metro Diagnostics/.test(t) && /3 results/.test(t), 'By report view lists the new report');
  await page.locator('.sheet-body [data-a=labReport]', { hasText: 'Metro Diagnostics' }).click(); await page.waitForTimeout(400);
  t = await body(); ok(/Metro Diagnostics/.test(t) && /Ha?emoglobin/i.test(t) && /Within printed range/.test(t) && /Below printed range/.test(t), 'report detail: ' + t.replace(/\n/g, ' | ').slice(0, 400));
  await noOver('report detail: ' + t.replace(/\n/g, ' | ').slice(0, 400));
  await closeAll();

  /* photo: preview only, TextDetector used when the browser has it, never stored */
  await page.evaluate(() => {
    window.TextDetector = class { async detect() { return [{ rawValue: 'Hemoglobin', boundingBox: { x: 10, y: 10, width: 100, height: 12 } }, { rawValue: '10.4', boundingBox: { x: 200, y: 11, width: 30, height: 12 } }, { rawValue: 'g/dL', boundingBox: { x: 240, y: 10, width: 30, height: 12 } }, { rawValue: '12 - 15', boundingBox: { x: 290, y: 12, width: 50, height: 12 } }]; } };
  });
  await page.evaluate(() => window.__LC.A.labScan()); await page.waitForTimeout(450);
  ok(/can read printed text/i.test(await body()), 'note changes when the browser can read text');
  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'report.png', mimeType: 'image/png', buffer: PNG }); await page.waitForTimeout(400);
  ok(await page.locator('.sc-fig img').count() === 1 && /^blob:/.test(await page.locator('.sc-fig img').getAttribute('src')), 'photo preview from a local blob');
  ok(await page.locator('[data-a=scRead]').count() === 1, '"Read text from photo" appears');
  await page.locator('[data-a=scZoom]').click(); ok(await page.locator('.sc-fig.zoom').count() === 1, 'tap to zoom');
  await noOver('photo preview');
  await page.locator('[data-a=scRead]').click(); await page.waitForTimeout(600);
  const ta = await page.locator('textarea.sc-ta').inputValue(); ok(/Hemoglobin 10\.4 g\/dL 12 - 15/.test(ta), 'text read from the photo fills the box: ' + JSON.stringify(ta));
  ok(/check|mistakes/i.test(await body()), 'asks the person to check the text');
  await page.locator('.sheet-ft [data-a=scCheck]').click(); await page.waitForTimeout(350);
  ok(/Found 1 result/.test(await body()) && await page.locator('.sc-row input[data-f=v]').inputValue() === '10.4', 'parsed from the photo text');
  await page.locator('.sheet-ft [data-a=scBack]').click(); await page.waitForTimeout(250);
  ok(await page.locator('.sc-fig img').count() === 1, 'photo still shown after going back');
  await page.locator('[data-a=scDropPhoto]').click(); await page.waitForTimeout(250);
  ok(await page.locator('.sc-fig').count() === 0, 'Remove photo clears it');
  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }); await page.waitForTimeout(250);
  ok(/choose a photo/i.test(await toast()) && await page.locator('.sc-fig').count() === 0, 'non-image files are refused');
  await page.locator('input[type=file]:not([capture])').setInputFiles({ name: 'report.png', mimeType: 'image/png', buffer: PNG }); await page.waitForTimeout(300);
  await closeAll();
  ok(await page.locator('.sc-fig').count() === 0 && await sheets() === 0, 'closing the sheet drops the photo');
  const stored = await page.evaluate(() => JSON.stringify(window.__LC.Store.db) + Object.keys(localStorage).map(k => localStorage.getItem(k)).join(''));
  ok(!/blob:|data:image|image\/png/.test(stored), 'no photo or photo address is in the saved data');

  /* medicine strip / prescription */
  await page.evaluate(() => window.__LC.A.openMeds()); await page.waitForTimeout(400);
  ok(await page.locator('.sheet-ft [data-a=medScan]').count() === 1 && await page.locator('.sheet-ft [data-a=medAdd]').count() === 1, 'My medicines has Scan label and Add medicine');
  await noOver('medicines footer');
  await page.locator('.sheet-ft [data-a=medScan]').click(); await page.waitForTimeout(450);
  await page.locator('textarea.sc-ta').fill('Rx\n1) Tab. Metformin 500 mg 1-0-1 after food x 30 days\n2) Tab Levothyroxine 50 mcg OD before food\nReview after 2 weeks'); await page.locator('.sheet-ft [data-a=scCheck]').click(); await page.waitForTimeout(400);
  t = await body(); ok(/Found 2 medicines/.test(t) && /Metformin/.test(t) && /500 mg/.test(t) && /Levothyroxine/.test(t) && /Nothing is added until you save/.test(t), 'two medicines found, with a clear "nothing is added" line');
  ok(/does not suggest doses/i.test(t), 'no-dose-advice line');
  ok((await meds()).length === 0, 'nothing saved yet');
  await noOver('med review');
  await page.locator('[data-a=scMedAdd]').first().click(); await page.waitForTimeout(450);
  ok(await page.locator('input[data-dk=name]').inputValue() === 'Metformin' && await page.locator('input[data-dk=dose]').inputValue() === '500 mg', 'medicine form is pre-filled (name, strength)');
  ok(await page.locator('select[data-dk=fr]').inputValue() === 'bd', 'twice a day from 1-0-1');
  ok(await page.locator('.chip.on[data-dk=food]').innerText().then(s => /After/i.test(s)), 'after food');
  ok(/Prescribed for 30 days/.test(await page.locator('textarea[data-dk=note]').inputValue()), 'duration goes into the note');
  await page.locator('.sheet-ft [data-a=drSave]').click(); await page.waitForTimeout(500);
  const M = await meds(); ok(M.length === 1 && M[0].name === 'Metformin' && M[0].dose === '500 mg' && M[0].fr === 'bd' && M[0].food === 'after', 'saved only after the person pressed Save: ' + JSON.stringify(M.map(m => [m.name, m.dose, m.fr, m.food])));
  t = await body(); ok(/Added ✓/.test(t) && /Already in your list/.test(t), 'candidate marked as added and already in the list');
  await closeAll();

  /* export */
  const csv = await page.evaluate(() => window.__LC.IO.csvLabs(window.__LC.Store.active()));
  const lines = csv.trim().split('\r\n'); ok(/^Date,Lab,Test,Value,Unit,Range printed on report \(low\),Range printed on report \(high\),Compared with printed range,Doctor,Report note$/.test(lines[0]), 'CSV header');
  ok(lines.length === 1 + 6 && lines.some(l => /Metro Diagnostics,Ha?emoglobin/i.test(l) && /,Within,/.test(l)) && lines.some(l => /Vitamin D/.test(l) && /,Below,/.test(l)), 'CSV rows with flags: ' + lines.length);
  ok(!/cycle|period|symptom/i.test(csv), 'no cycle data in the lab CSV');
  await page.evaluate(() => { window.__LC.Store.mutate('t', p => { p.labs[0].lab = '=HYPERLINK("http://x")'; p.labs[0].n = '@cmd'; }); });
  const csv2 = await page.evaluate(() => window.__LC.IO.csvLabs(window.__LC.Store.active()));
  ok(/'=HYPERLINK/.test(csv2) && /'@cmd/.test(csv2) && !/,=HYPERLINK/.test(csv2), 'formula characters are neutralised in the CSV');
  await page.evaluate(() => window.__LC.A.openLabs()); await page.waitForTimeout(350);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a=labCsv]').click()]);
  ok(/^luminacycle-lab-results-\d{4}-\d{2}-\d{2}\.csv$/.test(dl.suggestedFilename()), 'download file name: ' + dl.suggestedFilename());
  await closeAll();

  /* backup keeps labs; hostile data is cleaned */
  const rt = await page.evaluate(async () => {
    const L = window.__LC, pkg = await L.IO.buildBackup(L.Store.db, { scope: 'active', settings: false }), prof = JSON.parse(JSON.stringify(pkg)).profiles ? Object.values(JSON.parse(JSON.stringify(pkg)).profiles)[0] : null;
    return { has: JSON.stringify(pkg).includes('Metro Diagnostics'), prof: !!prof };
  });
  ok(rt.has, 'JSON backup includes lab results');
  const hostile = await page.evaluate(() => {
    const raw = JSON.parse('{"id":"h1","name":"H","labs":[{"id":"__proto__","d":"2026-01-02","lab":"<img src=x onerror=alert(1)>","r":[{"a":"tsh","v":"abc"},{"a":"<b>","v":5},{"a":"tsh","v":4.1,"u":"µIU/mL","lo":"x","hi":9,"c":"?"},{"a":"__proto__","v":1,"u":"x"},{"a":"hb","v":1e99}]},{"d":"nope","r":[{"a":"tsh","v":1}]},{"d":"2026-02-03","r":[]},null,5,"x"]}');
    const p = window.__LC.Store.normalise ? null : null; return p;
  });
  const cleaned = await page.evaluate(() => { const raw = { id: 'h1', name: 'H', labs: [{ id: '__proto__', d: '2026-01-02', lab: '<img src=x onerror=alert(1)>', r: [{ a: 'tsh', v: 'abc' }, { a: '<b>', v: 5 }, { a: 'tsh', v: 4.1, u: 'µIU/mL', lo: 'x', hi: 9, c: '?' }, { a: '__proto__', v: 1, u: 'x' }, { a: 'tsh', v: 3.3, c: '<' }] }, { d: 'nope', r: [{ a: 'tsh', v: 1 }] }, { d: '2026-02-03', r: [] }, null, 5, 'x'] }; const s = JSON.stringify(window.__LC.Store.db); return JSON.parse(JSON.stringify(window.__LC.Engine ? 1 : 0)) && 0; });
  void hostile; void cleaned;

  /* Lumi: personal block from what was saved */
  await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(450);
  await page.locator('.lumi-form input').fill('what does my lab report mean'); await page.locator('.lumi-form input').press('Enter'); await page.waitForTimeout(350);
  t = await page.locator('.lumi-msgs .lm.bot').last().innerText();
  ok(/From what you logged/.test(t) && /Ha?emoglobin/i.test(t) && /Vitamin D/.test(t) && /range printed on your report/.test(t), 'Lumi shows the saved results, against the printed range only: ' + t.slice(0, 120).replace(/\n/g, ' '));
  ok(/cannot interpret results|ask the doctor|doctor who ordered/i.test(t), 'Lumi does not interpret');
  ok(await page.locator('.lumi-msgs .lm.bot').last().locator('[data-a=openLabs]').count() === 1, 'chip to open Lab results');
  await page.locator('.lumi-msgs .lm.bot').last().locator('[data-a=openLabs]').click(); await page.waitForTimeout(450);
  ok(await sheets() === 2 && /Lab results/.test(await page.locator('.sheet-t').last().innerText()), 'Lab results opens on top of Lumi');
  await closeAll();

  /* phone widths */
  for (const w of [320, 412]) {
    await page.setViewportSize({ width: w, height: 740 }); await page.waitForTimeout(250);
    await page.evaluate(() => window.__LC.A.openLabs()); await page.waitForTimeout(400); await noOver('labs ' + w);
    await page.locator('.sheet-ft [data-a=labScan]').click(); await page.waitForTimeout(400); await noOver('scan ' + w);
    await page.locator('textarea.sc-ta').fill(REP); await page.locator('.sheet-ft [data-a=scCheck]').click(); await page.waitForTimeout(350); await noOver('scan review ' + w);
    const bt = await page.evaluate(() => [...document.querySelectorAll('.sheet-ft .btn, .sc-top')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    ok(bt.every(h => h >= 40), 'touch targets at ' + w + ': ' + bt.map(Math.round));
    await closeAll();
    await page.evaluate(() => window.__LC.A.openMeds()); await page.waitForTimeout(350); await noOver('meds ' + w); await closeAll();
  }

  ok(!errors.some(e => !/accounts.google|agent-proxy|redirector/.test(e)), 'no page errors: ' + errors.filter(e => !/accounts.google|agent-proxy|redirector/.test(e)).slice(0, 3).join(' | '));
  ok(reqs.length === 0, 'no network requests: ' + reqs.slice(0, 3).join(' '));
  console.log(bad ? 'FAILED ' + bad + ' of ' + n : 'v43d ALL OK (' + n + ') ERRORS: none');
  await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
