/* Wave 2 screens: Care calendar, Cycle Lab, Notes for my doctor.
   run: node build.js test && LC_DEBUG=1 node build.js html && node test/wave2-ui.test.js */
const assert = require('assert'), fs = require('fs');
const { launch } = require('./pw.js');
const ok = m => console.log('  ✓', m);

(async () => {
  const t = await launch(); global.__t = t; const { page } = t, L = fn => page.evaluate(fn);
  let alerted = false; page.on('dialog', d => { alerted = true; d.dismiss(); });
  const wait = ms => page.waitForTimeout(ms);
  const top = () => page.locator('.sheet').last();
  const txt = async () => (await top().innerText()).replace(/\s+/g, ' ');
  const more = async () => { await page.click('[data-a=tab][data-t=more]'); await wait(300); };
  const closeAll = async () => { await L(() => { let s; while ((s = window.__LC.Sheet.top())) s.close(); }); await wait(350); };
  const openCare = async () => { await closeAll(); await more(); await page.click('.page [data-a=openCare]'); await wait(450); };
  const openLab = async () => { await closeAll(); await more(); await page.click('.page [data-a=openLab]'); await wait(450); };
  const refresh = async () => { await L(() => { const s = window.__LC.Sheet.top(); if (s) s.refresh(); }); await wait(250); };
  const dlgOk = async () => { await page.click('.dlg button[type=submit]'); await wait(400); };
  const care = () => L(() => JSON.parse(JSON.stringify(window.__LC.Store.settings.care)));
  const lab = () => L(() => JSON.parse(JSON.stringify(window.__LC.Store.settings.lab)));
  const mutDob = d => page.evaluate(v => window.__LC.Store.mutate('test', P => { P.dob = v; P.age = null; P.stage = 'cycle'; }), d);
  const setCC = cc => page.evaluate(v => window.__LC.A.setCC({ dataset: { v } }), cc);
  const today = async () => L(() => new Date(window.__LC.Store.today() * 86400000).toISOString().slice(0, 10));
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

  await page.goto(t.url); await wait(500);
  await page.click('[data-a=obDemo]'); await wait(1000);
  const TD = await today();

  /* ---------------- entry points ---------------- */
  await more();
  assert(await page.locator('.page [data-a=openCare]').count() === 1 && await page.locator('.page [data-a=openLab]').count() === 1); ok('More tab has "Care calendar" and "Cycle Lab"');

  /* ---------------- care calendar: no age yet ---------------- */
  await openCare();
  assert(/Add your age/.test(await txt())); assert(!/Mark done/.test(await txt())); ok('without an age it asks for the age and lists no screenings');
  await page.click('.sheet [data-a=careNeed][data-v=body]'); await wait(800);
  assert(!/Care calendar/.test(await txt()) && await L(() => !!window.__LC.Sheet.top())); ok('"Add my age" leaves the calendar and opens her details');

  /* ---------------- India, age 32 ---------------- */
  await mutDob('1994-03-10'); await openCare();
  let s = await txt();
  assert(/3 checks to think about now/.test(s) && /Cervical screening \(VIA test\)/.test(s) && /Breast check/.test(s) && /Mouth check/.test(s)); ok('India, age 32: VIA, breast check and mouth check are due now');
  assert(/MoHFW/.test(s) && /Showing guidance for India/.test(s)); ok('sources and country are named on screen');
  assert(!/HPV vaccine/.test(s)); ok('no HPV vaccine card at 32');
  await t.shot('w2ui-care-in');
  await closeAll(); await more();
  assert(/3 checks to think about now/.test(await page.innerText('.page [data-a=openCare]'))); ok('the More row says how many checks are due');

  /* ---------------- mark done / validation / remove ---------------- */
  await openCare();
  await page.click('.sheet [data-a=careDone][data-id="cx.in"]'); await wait(350);
  await page.fill('.dlg input[data-f=d]', addDays(TD, 1)); await dlgOk();
  assert(/cannot be in the future/.test(await page.innerText('.dlg .dlg-err'))); assert(!(await care()).done['cx.in']); ok('a future date is refused and nothing is saved');
  await page.fill('.dlg input[data-f=d]', TD); await dlgOk();
  assert.deepStrictEqual((await care()).done['cx.in'], [TD]); ok('mark done saves the date');
  s = await txt(); const nextY = new Date(TD).getUTCFullYear() + 5;
  assert(new RegExp('Next due .*' + nextY).test(s) && /2 checks to think about now/.test(s)); ok('next due date shows the year (' + nextY + ') and the due count drops to 2');
  assert(await page.locator('.care-it[data-id="cx.in"].st-done').count() === 1 && /Done/.test(await page.locator('.care-it[data-id="cx.in"] .tag').innerText())); ok('the finished check moves to Done');
  await page.click('.care-it[data-id="cx.in"] .care-x'); await wait(350); await dlgOk();
  assert(!(await care()).done['cx.in'] && await page.locator('.care-it[data-id="cx.in"].st-now').count() === 1); ok('removing the date puts it back to due');

  /* ---------------- hide / show again ---------------- */
  await page.click('.sheet [data-a=careHide][data-id="or.in"]'); await wait(300);
  assert(await page.locator('.care-it[data-id="or.in"]').count() === 0 && /Hidden \(1\)/i.test(await txt()) && (await care()).hide[0] === 'or.in'); ok('"Not for me" hides a check and lists it under Hidden');
  await page.click('.sheet [data-a=careShow][data-id="or.in"]'); await wait(300);
  assert(await page.locator('.care-it[data-id="or.in"]').count() === 1 && (await care()).hide.length === 0); ok('"Show again" brings it back');

  /* ---------------- reminders (calendar file) ---------------- */
  let [dl] = await Promise.all([page.waitForEvent('download'), page.click('.sheet [data-a=careIcs]')]);
  await dl.saveAs('/tmp/care1.ics'); let ics = fs.readFileSync('/tmp/care1.ics', 'utf8');
  assert(/BEGIN:VCALENDAR/.test(ics) && (ics.match(/BEGIN:VEVENT/g) || []).length === 3 && /Book: Cervical screening/.test(ics) && /not medical advice/.test(ics)); ok('reminders file: 3 "Book: …" events with the disclaimer');
  await L(() => window.__LC.Store.setSettings({ discreet: true })); await wait(300);
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('.sheet [data-a=careIcs]')]);
  await dl.saveAs('/tmp/care2.ics'); ics = fs.readFileSync('/tmp/care2.ics', 'utf8');
  assert(/Appointment/.test(ics) && !/Cervical|screening|Breast|Mouth|VIA/i.test(ics)); ok('discreet mode: reminders say only "Appointment"');
  await L(() => window.__LC.Store.setSettings({ discreet: false })); await wait(300);

  /* ---------------- UK, US (test type) ---------------- */
  await setCC('GB'); await wait(500);
  s = await txt(); assert(/Showing guidance for United Kingdom/.test(s) && /Cervical screening/.test(s) && /25–64/.test(s) && /NHS|nhs/i.test(s)); ok('UK: NHS cervical screening 25–64');
  await setCC('US'); await wait(500);
  assert(/Showing guidance for United States/.test(await txt()) && /USPSTF/.test(await txt())); ok('US: USPSTF guidance');
  await page.click('.sheet [data-a=careDone][data-id="cx.usb"]'); await wait(350);
  assert(await page.locator('.dlg select[data-f=k]').count() === 1); await page.selectOption('.dlg select[data-f=k]', 'hpv'); await page.fill('.dlg input[data-f=d]', TD); await dlgOk();
  const c2 = await care(); assert.strictEqual(c2.pick['cx.usb'], 'hpv'); assert.deepStrictEqual(c2.done['cx.usb'], [TD]);
  assert(/Your test:\s*HPV test/.test(await txt()) && new RegExp('Next due .*' + nextY).test(await txt())); ok('US: she picks the test type; the repeat time follows it (5 years)');
  await setCC('IN'); await wait(400);

  /* ---------------- pregnancy ---------------- */
  await page.evaluate(([l, e]) => window.__LC.Store.mutate('test', P => { P.stage = 'preg'; P.preg = { lmp: l, edd: e, m: 'lmp' }; }), [addDays(TD, -19 * 7 - 2), addDays(TD, -19 * 7 - 2 + 280)]);
  await openCare(); s = await txt();
  assert(/Pregnancy|antenatal|Antenatal/.test(s) && /9th of every month|PMSMA/.test(s) && !/Add your due date/.test(s)); ok('India, 19 weeks: antenatal check-ups and the free check-up on the 9th');
  await setCC('GB'); await wait(500); s = await txt();
  assert(/Whooping cough|whooping cough/.test(s) && /scan/i.test(s)); ok('UK, 19 weeks: whooping-cough vaccine and the 20-week scan are listed');
  const ancId = await page.locator('.sheet .care-it[data-id^="anc.gb"] [data-a=careDone]').first().getAttribute('data-id');
  await page.click(`.sheet [data-a=careDone][data-id="${ancId}"]`); await wait(350);
  await page.fill('.dlg input[data-f=d]', addDays(TD, -400)); await dlgOk();
  assert(/outside this pregnancy/.test(await page.innerText('.dlg .dlg-err'))); await page.click('.dlg [data-a=dlgCancel], .dlg button:not([type=submit])'); await wait(300); ok('a date from before this pregnancy is refused');
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('.sheet [data-a=careIcs]')]);
  await dl.saveAs('/tmp/care3.ics'); ics = fs.readFileSync('/tmp/care3.ics', 'utf8'); assert((ics.match(/BEGIN:VEVENT/g) || []).length >= 4); ok('pregnancy reminders: ' + (ics.match(/BEGIN:VEVENT/g) || []).length + ' events');
  await page.evaluate(() => window.__LC.Store.mutate('test', P => { P.preg = null; })); await refresh();
  assert(/Add your due date/.test(await txt())); ok('pregnancy without dates asks for the due date');
  /* after birth */
  await page.evaluate(d => window.__LC.Store.mutate('test', P => { P.stage = 'pp'; P.pp = { date: d, mode: 'vaginal' }; }), addDays(TD, -20));
  await refresh(); s = await txt(); assert(/After birth|check after birth|Postnatal|postnatal|6.8 weeks/i.test(s) && !/Add your baby/.test(s)); ok('UK, 20 days after birth: postnatal check-ups appear');
  await t.shot('w2ui-care-pp');
  await page.evaluate(() => window.__LC.Store.mutate('test', P => { P.stage = 'cycle'; P.pp = null; })); await setCC('IN'); await wait(300);

  /* ---------------- teen ---------------- */
  const teen = addDays(TD, -365 * 14 - 40); await mutDob(teen); await openCare(); s = await txt();
  assert(/HPV vaccine/.test(s) && !/Cervical screening/.test(s)); ok('age 14 in India: HPV vaccine card, no cervical screening');

  /* ---------------- visit notes ---------------- */
  await mutDob('1994-03-10'); await openCare();
  await page.click('.sheet [data-a=careVisit]'); await wait(600);
  assert(/Notes for my doctor/.test(await txt()) && await page.locator('#repf').count() === 1); ok('doctor notes sheet opens on top of the calendar');
  let doc = await L(() => document.querySelector('#repf').srcdoc);
  assert(/Notes for my appointment/.test(doc) && /My cycle at a glance/.test(doc) && /Recent periods/.test(doc) && /Check-ups and vaccines/.test(doc) && /Patterns in my own logs/.test(doc)); ok('the preview has the cycle summary, period table, check-ups and patterns');
  assert(!/Mood and worry/.test(doc)); ok('mood scores are off by default');
  assert(await page.locator('.sheet [data-k=mind]').last().isDisabled()); ok('the mood-score switch is off and unavailable until she has saved a score');
  await page.fill('.sheet [data-i=visitWhy]', '<img src=x onerror=alert(1)> very heavy periods'); await wait(700);
  doc = await L(() => document.querySelector('#repf').srcdoc);
  assert(/&lt;img src=x onerror=alert\(1\)&gt; very heavy periods/.test(doc) && !/<img src=x/.test(doc)); assert(!alerted); ok('her own words are escaped (no markup, no alert)');
  await page.locator('.sheet [data-k=cyc]').last().evaluate(el => el.click()); await wait(500);
  doc = await L(() => document.querySelector('#repf').srcdoc); assert(!/My cycle at a glance/.test(doc) && /very heavy periods/.test(doc)); ok('switching a section off removes it and keeps her typed text');
  [dl] = await Promise.all([page.waitForEvent('download'), page.click('.sheet [data-a=repDl]')]);
  await dl.saveAs('/tmp/visit.html'); const vh = fs.readFileSync('/tmp/visit.html', 'utf8');
  assert(/<!doctype html>/i.test(vh) && /window\.print\(\)/.test(vh) && /very heavy periods/.test(vh)); ok('download gives a standalone page with a print button');
  await t.shot('w2ui-visit');

  /* ---------------- Cycle Lab ---------------- */
  await openLab(); s = await txt();
  assert(/Rhythm/.test(s) && /Links/.test(s) && /Try it/.test(s) && /Bleeding/.test(s) && /Mind/.test(s)); ok('Cycle Lab has five tabs');
  assert(/Before your period/.test(s) && /Complete cycles logged/.test(s) && /not proof of a cause/.test(s)); ok('Rhythm finds the planted pre-period patterns and says it is not proof');
  await t.shot('w2ui-lab-rhythm');
  await page.click('.sheet [data-a=labTab][data-v=links]'); await wait(300); assert(/Days logged/.test(await txt())); ok('Links tab shows its data meter');
  await page.click('.sheet [data-a=labTab][data-v=bleed]'); await wait(300); s = await txt();
  assert(/Heaviest/.test(s) && /Most pads or tampons in a day/.test(s) && /NHS · Heavy periods/.test(s)); ok('Bleeding tab: period cards and the NHS "when to see a doctor" box');
  await t.shot('w2ui-lab-bleed');

  /* experiments */
  await page.click('.sheet [data-a=labTab][data-v=exp]'); await wait(300);
  assert(/No experiments yet/.test(await txt())); await page.click('.sheet [data-a=labNewExp]'); await wait(400);
  assert(await page.locator('.dlg select[data-f=h]').count() === 1 && await page.locator('.dlg select[data-f=out] option').count() >= 3); await page.selectOption('.dlg select[data-f=h]', 'sleep7'); await page.selectOption('.dlg select[data-f=n]', '28'); await dlgOk();
  let lb = await lab(); assert.strictEqual(lb.exps.length, 1); assert.strictEqual(lb.exps[0].h, 'sleep7'); assert.strictEqual(lb.exps[0].n, 28); assert.strictEqual(lb.exps[0].st, TD); ok('experiment saved: sleep 7 h, 28 days, starts today');
  s = await txt(); assert(/Running/.test(s) && /Day 1 of 28/.test(s) && /Habit done on/.test(s)); ok('experiment card shows day 1 of 28');
  await page.click('.sheet [data-a=labNewExp]'); await wait(400); await page.selectOption('.dlg select[data-f=h]', 'water'); await dlgOk();
  assert(await page.locator('.dlg select[data-f=tg]').count() === 1); await page.selectOption('.dlg select[data-f=tg]', '2500'); await dlgOk();
  lb = await lab(); assert.strictEqual(lb.exps.length, 2); assert.strictEqual(lb.exps[1].tg, 2500); ok('water experiment asks for a goal (2500 ml)');
  await page.click('.sheet [data-a=labNewExp]'); await wait(400); assert(await page.locator('.dlg').count() === 0 && /Two at a time/.test(await page.locator('.toast.show').last().innerText())); ok('a third running experiment is refused');
  await t.shot('w2ui-lab-exp');
  await page.click('.sheet [data-a=labExpDel]'); await wait(300); await dlgOk();
  assert.strictEqual((await lab()).exps.length, 1); ok('experiment deleted after confirming');

  /* mind: PHQ-9 with a "more than half the days" answer to question 9 → support card */
  await page.click('.sheet [data-a=labTab][data-v=mind]'); await wait(300);
  assert(/screening questions, not a diagnosis/.test(await txt())); await page.click('.sheet [data-a=labStartQ][data-v=phq9]'); await wait(300);
  for (let i = 0; i < 9; i++) {
    assert(new RegExp('Question ' + (i + 1) + ' of 9').test(await txt()));
    if (i === 8) assert.strictEqual(await page.locator('.sheet .lm.k-crisis').count(), 0);
    await page.click(`.sheet [data-a=labAns][data-v="${i === 8 ? 2 : 1}"]`); await wait(180);
  }
  assert(/Last question/.test(await txt()) && await page.locator('.sheet .lm.k-crisis').count() === 1); ok('PHQ-9: answering question 9 above "not at all" shows the support card straight away');
  assert.strictEqual(await page.locator('.sheet [data-a=labTab]').count(), 0); ok('while answering, the tabs are out of the way (the questionnaire has the whole screen)');
  await t.shot('w2ui-lab-support');
  await page.click('.sheet [data-a=labDiff][data-v=skip]'); await wait(300); s = await txt();
  assert(/10\s*of 27/.test(s) && /Moderate/.test(s) && /talk with a doctor/.test(s) && await page.locator('.sheet .lm.k-crisis').count() === 1); ok('PHQ-9 result: 10 of 27, moderate, "talk with a doctor", support card still shown');
  lb = await lab(); assert.strictEqual(lb.mind.length, 1); assert.strictEqual(lb.mind[0].s, 10); assert.deepStrictEqual(lb.mind[0].a, [1, 1, 1, 1, 1, 1, 1, 1, 2]); ok('score saved with her answers');
  await t.shot('w2ui-lab-result');
  await page.click('.sheet [data-a=labQDone]'); await wait(300); assert.strictEqual(await page.locator('.sheet [data-a=labTab]').count(), 5);
  /* PHQ-9 total ≥ 10 but question 9 = 0 → no support card */
  await page.click('.sheet [data-a=labStartQ][data-v=phq9]'); await wait(250);
  for (let i = 0; i < 9; i++) { await page.click(`.sheet [data-a=labAns][data-v="${i < 5 ? 2 : 0}"]`); await wait(150); }
  assert.strictEqual(await page.locator('.sheet .lm.k-crisis').count(), 0); await page.click('.sheet [data-a=labDiff][data-v="1"]'); await wait(300);
  assert(/10\s*of 27/.test(await txt()) && await page.locator('.sheet .lm.k-crisis').count() === 0); lb = await lab(); assert.strictEqual(lb.mind[1].df, 1); ok('question 9 = not at all → no support card; the difficulty answer is saved');
  await page.click('.sheet [data-a=labQDone]'); await wait(250);
  /* GAD-7 all zero */
  await page.click('.sheet [data-a=labStartQ][data-v=gad7]'); await wait(250);
  for (let i = 0; i < 7; i++) { await page.click('.sheet [data-a=labAns][data-v="0"]'); await wait(130); }
  await page.click('.sheet [data-a=labDiff][data-v=skip]'); await wait(300); assert(/0\s*of 21/.test(await txt()) && /Minimal/.test(await txt()) && /below the level/.test(await txt())); ok('GAD-7 all zero: 0 of 21, minimal, calm wording');
  await page.click('.sheet [data-a=labQDone]'); await wait(250);
  assert.strictEqual(await page.locator('.sheet [data-a=labMindDel]').count(), 3); ok('history lists the three saved scores');
  /* back button */
  await page.click('.sheet [data-a=labStartQ][data-v=gad7]'); await wait(200); await page.click('.sheet [data-a=labAns][data-v="3"]'); await wait(150); await page.click('.sheet [data-a=labQBack]'); await wait(200);
  assert(/Question 1 of 7/.test(await txt()) && await page.locator('.sheet .lab-opt.on').count() === 1); await page.click('.sheet [data-a=labQBack]'); await wait(200); assert(/Worry check/.test(await txt()) && !/Question 1/.test(await txt())); ok('Back keeps her earlier answer; Cancel leaves the questionnaire');
  /* visit pack can include scores (never the answers) */
  await page.click('.sheet [data-a=careVisit]'); await wait(600);
  assert(!(await page.locator('.sheet [data-k=mind]').last().isDisabled())); await page.locator('.sheet [data-k=mind]').last().evaluate(el => el.click()); await wait(500);
  doc = await L(() => document.querySelector('#repf').srcdoc);
  assert(/Mood and worry questionnaires/.test(doc) && /Mood check \(PHQ-9\)/.test(doc) && /10 of 27/.test(doc) && !/Little interest/.test(doc) && !/thoughts that you would be better off/i.test(doc)); ok('doctor notes include the scores only when she switches them on, never the answers');
  await L(() => window.__LC.Sheet.top().close()); await wait(350);
  /* delete one / all */
  await page.click('.sheet [data-a=labMindDel] >> nth=0'); await wait(300); await dlgOk(); assert.strictEqual((await lab()).mind.length, 2); ok('one score deleted');
  await page.click('.sheet [data-a=labMindClear]'); await wait(300); await dlgOk(); assert.strictEqual((await lab()).mind.length, 0); ok('all scores deleted');

  /* backups carry the new data */
  const pref = await L(() => window.__LC.IO.prefsOnly(window.__LC.Store.settings));
  assert(pref.care && pref.care.done && pref.lab && Array.isArray(pref.lab.exps)); ok('backup settings include care ticks and Cycle Lab data');

  /* ---------------- under 18: no mood questionnaires; unknown age: asked for it ---------------- */
  await mutDob(addDays(TD, -365 * 16 - 100)); await openLab();
  assert.strictEqual(await page.locator('.sheet [data-a=labTab][data-v=mind]').count(), 0); ok('age 16: the Mind tab is not offered');
  await mutDob(addDays(TD, -365 * 18 - 30)); await openLab(); assert.strictEqual(await page.locator('.sheet [data-a=labTab][data-v=mind]').count(), 1); ok('age 18: the Mind tab is offered');
  await mutDob(''); await openLab(); await page.click('.sheet [data-a=labTab][data-v=mind]'); await wait(300);
  assert(/Add your age first/.test(await txt()) && await page.locator('.sheet [data-a=labStartQ]').count() === 0); ok('unknown age: asked for the age before any questionnaire');

  /* ---------------- honest empty states ---------------- */
  await mutDob('1994-03-10');
  await page.evaluate(() => window.__LC.Store.mutate('test', P => { P.days = {}; })); await openLab(); s = await txt();
  assert(/Not enough data yet/.test(s) && !/Before your period|During your period/.test(s)); ok('no logs: "Not enough data yet", no invented patterns');
  await page.click('.sheet [data-a=labTab][data-v=bleed]'); await wait(300); assert(/No periods logged yet/.test(await txt())); ok('no periods: the Bleeding tab says so');

  assert(!alerted); assert.deepStrictEqual(t.errors.filter(e => !/accounts\.google|fonts\.g/.test(e)), []); ok('no console errors, no alerts');
  await t.browser.close(); console.log('WAVE2 UI ALL OK');
})().catch(async e => { console.error('FAIL', e); try { await global.__t.shot('w2ui-fail'); } catch (x) { } try { console.error('errors', JSON.stringify(global.__t.errors)); await global.__t.browser.close(); } catch (x) { } process.exit(1); });
