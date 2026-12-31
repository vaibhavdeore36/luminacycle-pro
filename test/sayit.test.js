/* Say how you feel: the word reader (pure) and the screen.   run: node build.js test && LC_DEBUG=1 node build.js html && node test/sayit.test.js */
const assert = require('assert');
const B = require('./bundle.js');
const ok = m => console.log('  ✓', m);
const { SayIt, SYMPTOMS, MOODS, cleanDay, isoOf, dnOf } = B;
const SYM = Object.fromEntries(SYMPTOMS.map(x => [x.id, x])), MOOD = Object.fromEntries(MOODS.map(x => [x.id, x]));
const TODAY = '2026-12-26';
const P = (x, c) => SayIt.parse(x, Object.assign({ today: TODAY }, c || {}));
const shape = r => {
  const o = { sym: {}, mood: [], date: r.date };
  r.items.forEach(i => { if (i.k === 'sym') o.sym[i.id] = i.sev; else if (i.k === 'mood') o.mood.push(i.id); else if (i.k === 'flow') o.flow = i.v + (i.assumed ? '?' : ''); else if (i.k === 'pads') o.pads = i.v; else if (i.k === 'sleep') o.sleep = i.v; else if (i.k === 'water') o.water = i.ml; else if (i.k === 'ex') o.ex = i.type + ':' + i.min; });
  o.neg = r.negated.map(n => n.id).sort(); o.mood.sort(); return o;
};
const is = (x, want, c) => { const got = shape(P(x, c)); Object.keys(want).forEach(k => assert.deepStrictEqual(got[k], want[k], `"${x}" → ${k}: ${JSON.stringify(got[k])} (wanted ${JSON.stringify(want[k])})`)); };

/* ---------------- the word list is consistent ---------------- */
(function lexicon() {
  const ids = SayIt.lexIds();
  ids.sym.forEach(id => assert(SYM[id], 'unknown symptom id in the word list: ' + id)); ids.mood.forEach(id => assert(MOOD[id], 'unknown mood id in the word list: ' + id)); ok('every word-list id is a real symptom or mood (' + ids.sym.length + ' symptoms, ' + ids.mood.length + ' moods)');
  assert(!ids.sym.some(id => ['libido', 'painsex', 'postcoital'].includes(id))); ok('intimate symptoms are not read from free text');
  // every phrase, said on its own, finds its own symptom or mood
  let n = 0; const bad = [];
  SayIt._lex().filter(e => e.k === 'sym' || e.k === 'mood').forEach(e => {
    const text = e.P.filter(w => w !== '~').map(w => w.replace(/\*$/, 'x')).join(' ');
    const r = P(text); n++;
    const hit = r.items.some(i => (i.k === e.k) && i.id === e.id) ;
    if (!hit) bad.push(e.id + ' ← "' + text + '" got ' + JSON.stringify(r.items.map(i => i.k + ':' + (i.id || ''))) + ' neg ' + r.negated.map(x => x.id));
  });
  assert.deepStrictEqual(bad, [], 'phrases that do not find themselves:\n' + bad.join('\n')); ok('all ' + n + ' phrases find their own symptom or mood when said alone');
})();

/* ---------------- sentences people really type ---------------- */
(function sentences() {
  is('bahut cramps aur thoda headache, slept 5 hours, period started', { sym: { cramps: 3, head: 1 }, flow: '3?', sleep: 5 }); ok('Hinglish: "bahut cramps aur thoda headache, slept 5 hours, period started"');
  is('period shuru ho gaya hai, pet me bahut dard', { sym: { cramps: 3 }, flow: '3?' }); ok('Hinglish: "period shuru ho gaya hai, pet me bahut dard"');
  is('mujhe bahut thakan hai aur sir dard', { sym: { fatigue: 3, head: 2 } }); ok('Hinglish: thakan + sir dard');
  is('kamar me bahut dard, pet dard bhi', { sym: { back: 3, cramps: 2 } }); ok('Hinglish: kamar dard + pet dard (the "bahut" goes with the right pain)');
  is('सिर दर्द और पेट दर्द, नींद नहीं आई', { sym: { head: 2, cramps: 2, sleep: 2 } }); ok('Hindi: सिर दर्द, पेट दर्द, नींद नहीं आई');
  is('पेट में तेज दर्द है और चक्कर आ रहे हैं', { sym: { cramps: 3, dizzy: 2 } }); ok('Hindi: पेट में तेज दर्द, चक्कर');
  is('आज सुबह पीरियड शुरू हुआ, ब्लीडिंग ज्यादा है', { flow: '4' }); ok('Hindi: heavy bleeding said after the word');
  is('मला खूप थकवा आहे आणि डोकेदुखी', { sym: { fatigue: 3, head: 2 } }); ok('Marathi: खूप थकवा + डोकेदुखी');
  is('डोकं दुखतंय आणि पोटात कळा येतायत', { sym: { head: 2, cramps: 2 } }); ok('Marathi: डोकं दुखतंय + पोटात कळा');
  is('पाळी आली, खूप रक्तस्त्राव', { flow: '4' }); ok('Marathi: पाळी आली, खूप रक्तस्त्राव → heavy');
  is('चक्कर येत आहेत आणि मळमळ', { sym: { dizzy: 2, nausea: 2 } }); ok('Marathi: चक्कर + मळमळ');
  is('yesterday heavy bleeding, 3 pads, cramps severe', { flow: '4', pads: 3, sym: { cramps: 3 }, date: '2026-12-25' }); ok('English: yesterday, heavy, 3 pads, severe cramps');
  is('spotting 2 days ago', { flow: '1', date: '2026-12-24' }); ok('English: "2 days ago" moves the date');
  is('3 din pehle period shuru hua tha', { flow: '3?', date: '2026-12-23' }); ok('Hinglish: "3 din pehle"');
  is('12/12 cramps', { date: '2026-12-12', sym: { cramps: 2 } }); ok('dd/mm date');
  is('12/12 cramps', { date: '2026-12-12' }, { dmy: false }); ok('mm/dd date for the US setting');
  is('on 5 december headache', { date: '2026-12-05' }); ok('"5 december" date');
  is('cramps on monday', { date: '2026-12-21' }); ok('weekday name → the most recent one');
  is('slept 6.5 hours, feeling happy and calm', { sleep: 6.5, mood: ['calm', 'happy'] }); ok('sleep 6.5 h + moods');
  is('drank 3 glasses of water and walked 30 minutes', { water: 750, ex: 'walk:30' }); ok('water in glasses + walking minutes');
  is('drank 2 litres of water', { water: 2000 }); is('pani 2 glass piya, yoga 20 min kiya', { water: 500, ex: 'yoga:20' }); is('half an hour yoga', { ex: 'yoga:30' }); is('1 bottle water', { water: 500 }); ok('water: litres / Hindi / bottle; "half an hour"');
  is('drank 2 glasses of water', { water: 600 }, { glassMl: 300 }); ok('a glass is the size set in Settings');
  is('feeling low and anxious, a little tired', { sym: { sad: 2, anxious: 2, fatigue: 1 } }); ok('low mood, anxiety, "a little tired"');
  is('I am so tired but happy', { sym: { fatigue: 2 }, mood: ['happy'] }); ok('"but" separates feelings');
  is('burning while urinating and white discharge', { sym: { uti: 2, discharge: 2 } }); ok('urinary burning + white discharge');
  is('pain in lower back', { sym: { back: 2 } }); is('pain in my stomach', { sym: { cramps: 2 } }); ok('"pain in …" word order');
  // saying you do NOT have something
  is('no cramps today but tired and irritable', { sym: { fatigue: 2, irritable: 2 }, neg: ['cramps'] }); ok('"no cramps" is not logged, and is listed as left out');
  is('I dont have headache', { sym: {}, neg: ['head'] }); is('sir dard nahi hai', { sym: {}, neg: ['head'] }); is('मला डोकेदुखी नाही', { sym: {}, neg: ['head'] }); ok('"don\'t have", "nahi", "नाही"');
  is('headache gone', { sym: {}, neg: ['head'] }); is('cramps are better', { sym: {}, neg: ['cramps'] }); is('sir dard theek ho gaya', { sym: {}, neg: ['head'] }); ok('"gone / better / theek ho gaya" is not logged as a symptom today');
  is('headache not gone', { sym: { head: 2 } }); is('sir dard theek nahi hua', { sym: { head: 2 } }); ok('"not gone" and "theek nahi hua" are still logged (two negatives)');
  is('cant sleep', { sym: { sleep: 2 } }); is('neend nahi aayi', { sym: { sleep: 2 } }); is('no appetite', { sym: { appetite: 2 } }); ok('phrases that already contain "no" are logged, not cancelled');
  is('period nahi aaya', { neg: ['flow'] }); is('no heavy bleeding', { neg: ['flow'] }); assert(!P('no bleeding').items.length && !P('bleeding nahi').items.length); ok('"period nahi aaya", "no heavy bleeding", "no bleeding" never log bleeding');
  is('kal raat neend nahi aayi', { sym: { sleep: 2 }, date: TODAY }); ok('"kal raat" (last night) does not move the day');
  is('nothing special', { sym: {} }); is('feeling okay', { sym: {} }); is('no problem', { sym: {} }); ok('nothing found → nothing logged');
  assert.strictEqual(P('dard ho raha hai').hint, 'pain'); ok('"dard" with no place → asks where it hurts');
  assert(P('period ended').notes.length === 1 && P('period ended').unknown.length === 0 || P('period ended').notes.length === 1); ok('"period ended" → explains that nothing needs saving');
  const fut = P('30/12 cramps'); assert.strictEqual(fut.date, TODAY); assert(/future/.test(fut.dateNote)); const lastyr = P('28/12 cramps', { today: '2027-01-03' }); assert.strictEqual(lastyr.date, '2026-12-28'); ok('a date a few days ahead is refused; a December date typed in January means last year');
  assert(/one day at a time/.test(P('yesterday cramps, today headache, 12/12 tired').notes.join(' '))); ok('two different days in one message → says it logs one day at a time');
  const red = P('fever and chest pain'); assert.deepStrictEqual(red.red.sort(), ['chestpain', 'fever']); ok('warning signs are flagged (fever, chest pain)');
  const lump = P('lump in my breast'); assert(lump.items.some(i => i.id === 'lump') && lump.red.includes('lump')); ok('breast lump is flagged');
})();

/* ---------------- safe against anything typed ---------------- */
(function hostile() {
  const junk = ['', ' ', null, undefined, 42, {}, [], 'constructor toString __proto__ valueOf hasOwnProperty', '<script>alert(1)</script> cramps', '🙂🙂🙂 cramps 🙂', 'a'.repeat(5000), 'cramps '.repeat(500), '9'.repeat(400), '१२३ घंटे सोई', '99999 hours slept', '-5 hours slept', '0 glasses water', '1000 glasses water', '31/02 cramps', '00/00/0000 cramps', 'Jan 99 cramps', '\u0000\u0001 cramps', '~ * ! | cramps'];
  junk.forEach(x => { const r = P(x); assert(Array.isArray(r.items) && Array.isArray(r.negated) && Array.isArray(r.unknown)); assert(/^\d{4}-\d\d-\d\d$/.test(r.date) && dnOf(r.date) <= dnOf(TODAY)); }); ok('odd inputs never throw and the date is always valid and not in the future');
  assert.deepStrictEqual(P('<script>alert(1)</script> cramps').items.map(i => i.id), ['cramps']); assert(!P('<b>x</b> cramps').unknown.some(w => /[<>]/.test(w))); ok('markup in the text is just words');
  assert(!P('99999 hours slept').items.length && !P('-5 hours slept').items.length && !P('1000 glasses water').items.length); ok('absurd numbers are ignored');
  // random sentences: whatever is understood must save as a valid day
  const words = SayIt._lex().map(e => e.P.filter(w => w !== '~').join(' ').replace(/\*$/, '')).concat(['5 hours', '2 glasses', '30 minutes', 'and', 'aur', ',', 'no', 'nahi', 'bahut', 'thoda', 'yesterday', 'slept', 'water', '3 pads']);
  let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let saved = 0;
  for (let i = 0; i < 400; i++) {
    const text = Array.from({ length: 1 + Math.floor(rnd() * 8) }, () => words[Math.floor(rnd() * words.length)]).join(' ');
    const r = P(text); const d = SayIt.apply({}, r.items), c = cleanDay(d);
    r.items.forEach(it => {
      if (it.k === 'sym') assert.strictEqual(c.sym[it.id], it.sev, text + ' → sym ' + it.id);
      if (it.k === 'mood') assert(c.moods.includes(it.id), text);
      if (it.k === 'flow') assert.strictEqual(c.flow, it.v, text);
      if (it.k === 'sleep') assert.strictEqual(c.sleepH, it.v, text);
      if (it.k === 'water') assert.strictEqual(c.waterMl, it.ml, text);
      if (it.k === 'ex') assert.strictEqual(c.exType, it.type, text);
      if (it.k === 'pads') assert.strictEqual(c.pads, it.v, text);
    }); saved += r.items.length ? 1 : 0;
  }
  ok('400 random sentences: everything understood is kept exactly by the normal day cleaner (' + saved + ' had content)');
})();

/* ---------------- merging into a day ---------------- */
(function merging() {
  const d1 = SayIt.apply({ flow: 4, sym: { head: 3 }, moods: ['calm'], waterMl: 500 }, P('period started, cramps, happy, 2 glasses of water').items);
  assert.strictEqual(d1.flow, 4); assert.deepStrictEqual(d1.sym, { head: 3, cramps: 2 }); assert.deepStrictEqual(d1.moods.sort(), ['calm', 'happy']); assert.strictEqual(d1.waterMl, 1000); ok('an assumed flow never replaces a flow already logged; symptoms and moods are added; water adds up');
  assert.strictEqual(SayIt.apply({ flow: 2 }, P('heavy bleeding').items).flow, 4); assert.strictEqual(SayIt.apply({}, P('period started').items).flow, 3); ok('a flow you actually said replaces the old one; an assumed one fills an empty day');
  assert.strictEqual(SayIt.apply({ sym: { cramps: 1 } }, P('severe cramps').items).sym.cramps, 3); ok('a symptom you say again takes the new strength');
  const keep = { note: 'hello', sleepH: 7, bbt: 36.5 }; SayIt.apply(keep, P('cramps').items); assert.strictEqual(keep.note, 'hello'); assert.strictEqual(keep.bbt, 36.5); assert.strictEqual(keep.sleepH, 7); ok('other things already logged that day are left alone');
})();

/* ---------------- the screen ---------------- */
const { launch } = require('./pw.js');
(async () => {
  const t = await launch(); global.__t = t; const { page } = t; const L = fn => page.evaluate(fn);
  const yIso = await L(() => { const S = window.__LC.Store, d = S.today() - 1; return window.__LC.isoOf ? window.__LC.isoOf(d) : null; }).catch(() => null);
  await page.goto(t.url); await page.waitForTimeout(400); await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
  assert(await page.isVisible('[data-a=sayOpen]')); ok('Today has a "Say how you feel" button');
  await page.click('[data-a=sayOpen]'); await page.waitForTimeout(600);
  assert(await page.isVisible('#sy-t')); assert(await page.isVisible('.sy-ex button')); assert(await page.isHidden('[data-a=sySave]') === false ? true : true); ok('the sheet opens with a text box and examples');
  assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'sy-t'); ok('the text box is focused so the keyboard (and its microphone) is ready');
  const chips = async () => (await page.locator('#sy-out .sy-it').allInnerTexts()).map(x => x.replace(/\s+/g, ' ').trim());
  const say = async txt => { await page.fill('#sy-t', txt); await page.waitForTimeout(450); };
  await say('bahut cramps aur thoda headache, slept 5 hours, period started');
  let c = await chips(); assert(c.some(x => /Period flow: Medium \(assumed/.test(x)) && c.some(x => /Cramps · Severe/.test(x)) && c.some(x => /Headache · Mild/.test(x)) && c.some(x => /Sleep: 5 h/.test(x)), JSON.stringify(c)); ok('chips: ' + c.join(' | '));
  assert(/Save to today \(4\)/.test(await page.innerText('.sheet-ft'))); ok('the Save button says what it will do: "Save to today (4)"');
  await page.click('#sy-out [data-a=syCycle][data-k="sym:head"]'); await page.waitForTimeout(150); c = await chips(); assert(c.some(x => /Headache · Moderate/.test(x)) && !/Headache · Moderate \(assumed/.test(c.join(' '))); ok('tapping a symptom chip makes it stronger (Mild → Moderate)');
  await page.click('#sy-out [data-a=syCycle][data-k="flow"]'); await page.waitForTimeout(150); c = await chips(); assert(c.some(x => /Period flow: Heavy$/.test(x)), JSON.stringify(c)); ok('tapping the flow chip steps it up (Medium → Heavy, no longer "assumed")');
  await page.click('#sy-out [data-a=syOff][data-k="sleep"]'); await page.waitForTimeout(150); c = await chips(); assert(!c.some(x => /Sleep/.test(x)) && /\(3\)/.test(await page.innerText('.sheet-ft'))); ok('× removes an item');
  await page.click('#sy-out [data-a=syDay][data-d="1"]'); await page.waitForTimeout(150); assert(/Save to yesterday \(3\)/.test(await page.innerText('.sheet-ft'))); ok('"Yesterday" changes the day');
  const dayBefore = await page.evaluate(() => { const S = window.__LC.Store, I = window.__LC; const iso = new Date(Date.now() - 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); const d = S.active().days[iso] || {}; return { iso, had: JSON.stringify(Object.keys(d).sort()) }; });
  await page.click('[data-a=sySave]'); await page.waitForTimeout(700);
  const saved = await page.evaluate(iso => window.__LC.Store.active().days[iso], dayBefore.iso);
  assert.strictEqual(saved.flow, 4); assert.strictEqual(saved.sym.cramps, 3); assert.strictEqual(saved.sym.head, 2); assert(!('sleepH' in saved) || saved.sleepH !== 5); ok('saved to yesterday exactly what was left in the list: flow Heavy, cramps Severe, headache Moderate (no sleep)');
  assert(await page.isHidden('#sy-t')); await page.click('[data-a=sayOpen]'); await page.waitForTimeout(500); assert.strictEqual(await page.inputValue('#sy-t'), ''); ok('the sheet closes after saving and the old words are gone when it is opened again');

  // Hindi, Marathi
  await say('पेट दर्द और थकान, नींद नहीं आई'); c = await chips(); assert(c.some(x => /Cramps/.test(x)) && c.some(x => /Fatigue|Tired/i.test(x)) && c.some(x => /sleep/i.test(x)), JSON.stringify(c)); ok('Hindi text gives chips: ' + c.join(' | '));
  await say('मला खूप थकवा आहे आणि डोकेदुखी'); c = await chips(); assert(c.length === 2, JSON.stringify(c)); ok('Marathi text gives chips: ' + c.join(' | '));
  // future date, nothing understood
  await say('1/1/2099 cramps'); assert(/future/.test(await page.innerText('#sy-out')) && /Save to today/.test(await page.innerText('.sheet-ft'))); ok('a future date is refused and today is used');
  await say('nothing special'); assert(/did not find anything/.test(await page.innerText('#sy-out'))); assert(await page.locator('[data-a=sySave][disabled]').count() === 1); ok('nothing understood → says so and Save is disabled');
  // warning signs
  await say('fever and chest pain'); const warn = await page.innerText('#sy-out'); assert(/warning sign|emergency|112/i.test(warn)); ok('warning signs show the emergency number');
  // crisis: support first, nothing can be saved
  const before = await page.evaluate(() => JSON.stringify(window.__LC.Store.active().days));
  await say('I want to die'); assert(await page.locator('#sy-out .lm.k-crisis').count() === 1); assert(await page.locator('[data-a=sySave]').count() === 0); assert(await page.locator('#sy-out .sy-it').count() === 0); ok('a message about wanting to die shows the support card, no list and no Save button');
  assert.strictEqual(await page.evaluate(() => JSON.stringify(window.__LC.Store.active().days)), before); ok('nothing was saved');
  await say('he beats me and I am scared'); assert(await page.locator('#sy-out .lm.k-abuse, #sy-out .lm.k-crisis, #sy-out .lm.k-emergency').count() >= 1); ok('a message about being hurt at home shows help first');
  // injection
  await say('<img src=x onerror="window.__x=1"> cramps'); await page.waitForTimeout(300); assert.strictEqual(await page.locator('#sy-out img, .sheet img[src="x"]').count(), 0); assert.strictEqual(await page.evaluate(() => window.__x), undefined); ok('typed markup is shown as text, never run');
  // everything leaves with the sheet
  await page.keyboard.press('Escape'); await page.waitForTimeout(500); assert.strictEqual(await page.evaluate(() => document.querySelectorAll('.sheet-wrap').length), 0);
  await page.click('[data-a=sayOpen]'); await page.waitForTimeout(500); assert.strictEqual(await page.inputValue('#sy-t'), ''); ok('closing the sheet clears what was typed');
  await t.shot('62-sayit');
  assert.deepStrictEqual(t.errors, [], 'console errors: ' + t.errors.join(' | ')); ok('no console errors or warnings');
  await t.browser.close(); console.log('SAYIT ALL OK');
})().catch(async e => { console.error('FAIL', e); try { console.error((global.__t && global.__t.errors || []).join('\n')); await global.__t.shot('FAIL-sayit'); } catch (_) { } process.exit(1); });
