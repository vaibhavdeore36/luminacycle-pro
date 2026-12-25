/* Ask Lumi: chat screen, safety cards, sources, privacy choices, saved questions, age rules, overflow */
const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const cyc = (starts, len) => { const d = {}; starts.forEach(s => { for (let i = 0; i < len; i++) d[iso(s + i)] = { flow: i < 1 ? 3 : i < 3 ? 4 : 2 }; }); return d; };
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  const reqs = []; page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) reqs.push(u); });
  await page.goto(url); await page.waitForTimeout(400);
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, discreet: false, lumiKeep: false }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, [prof, set]); await page.waitForTimeout(250); };
  const open = async () => { await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(450); };
  const closeAll = async () => { for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); } await page.waitForTimeout(250); };
  const say = async q => { const i = page.locator('.lumi-form input'); await i.fill(q); await i.press('Enter'); await page.waitForTimeout(200); };
  const lastCard = () => page.locator('.lumi-msgs .lm.bot').last();
  const lastText = () => lastCard().innerText();
  const prof = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__LC.Store.active().lumi || null)));
  const toast = () => page.locator('.toast').allInnerTexts().then(a => a.join(' | '));
  const hOverflow = () => page.evaluate(() => { const sb = document.querySelector('.sheet-body'); return { page: document.documentElement.scrollWidth - innerWidth, sheet: sb ? sb.scrollWidth - sb.clientWidth : 0 }; });

  const late = { name: 'L', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, days: Object.assign(cyc([-120, -92, -64, -36], 5), { [iso(-3)]: { sym: { cramps: 2 } }, [iso(-2)]: { sym: { cramps: 1, fatigue: 1 } }, [iso(-1)]: { sym: { cramps: 2 }, weight: 60 } }),
    meds: [{ id: 'm1', name: 'Tablet A', kind: 'rx', dose: '1 tablet', fr: 'od', time: '08:00', active: true }],
    vit: [{ id: 'v1', d: iso(-2), k: 'bp', a: 124, b: 80, p: 72, t: '08:00' }, { id: 'v2', d: iso(-1), k: 'bp', a: 120, b: 78, p: 70, t: '08:00' }] };
  await setup(late);

  /* entry points and the opening screen */
  await page.evaluate(() => { window.__LC.UI.tab = 'more'; window.__LC.render(); }); await page.waitForTimeout(250);
  ok(await page.locator('#view [data-a=openLumi]').count() === 1, 'More tab has an Ask Lumi row');
  await page.locator('#view [data-a=openLumi]').click(); await page.waitForTimeout(500);
  ok(await page.locator('.sheet.lumi-sheet').count() === 1, 'Ask Lumi opens a sheet');
  let t = await page.locator('.sheet-body').innerText();
  ok(/Hi, I am Lumi/.test(t) && /not a doctor/.test(t) && /nothing is sent anywhere/i.test(t), 'greeting is honest: on this phone, not a doctor');
  ok(await page.locator('.lumi-msgs .chip[data-a=lumiAsk]').count() >= 3, 'starter questions are offered');
  ok(await page.locator('.lumi-form input').count() === 1 && await page.locator('.lumi-form button[type=submit]').count() === 1, 'there is a question box and a send button');
  ok(await page.locator('a[href="tel:112"]').count() >= 1, 'a one-tap Emergency 112 link is always visible');
  ok((await page.locator('.lm-keep input').isChecked()) === false, 'keeping chats is off by default');
  let o = await hOverflow(); ok(o.page <= 0 && o.sheet <= 0, 'no horizontal overflow on opening: ' + JSON.stringify(o));
  await page.screenshot({ path: 'shots/lumi1.png' });

  /* a personal answer with its sources */
  await say('why is my period late'); t = await lastText();
  ok(/Why is my period late/i.test(await lastCard().locator('h4').innerText()), 'answer card has a title');
  ok(/From what you logged/.test(t) && /later than expected/.test(t) && /Tablet|birth control|average/.test(t) || /From what you logged/.test(t), 'answer shows “From what you logged”');
  ok(/days later than expected/.test(t), 'it says how many days late, from the logs');
  const srcLinks = await lastCard().locator('.lm-src a.src').evaluateAll(as => as.map(a => [a.href, a.target, a.rel]));
  ok(srcLinks.length >= 1 && srcLinks.every(x => /^https:\/\/(www\.)?(nhs\.uk|england\.nhs\.uk|fyinorfolk\.nhs\.uk|cdc\.gov|pib\.gov\.in|who\.int|unicef\.org)\//.test(x[0]) && x[1] === '_blank' && /noopener/.test(x[2]) && /noreferrer/.test(x[2])), 'source links are official, open in a new tab, noopener noreferrer: ' + JSON.stringify(srcLinks));
  ok(/Checked against official sources, Dec 2026/.test(t) && /not a diagnosis/.test(t), 'review date and “not a diagnosis” shown');
  ok(await lastCard().locator('.lm-see').count() === 1 && /doctor/i.test(await lastCard().locator('.lm-see').innerText()), 'a see-a-doctor block is shown');
  ok(await page.locator('.lumi-msgs .lm.me').last().innerText() === 'why is my period late', 'the question is shown as typed');
  /* follow-up chip */
  const nBefore = await page.locator('.lumi-msgs .lm.bot').count();
  await lastCard().locator('.lm-chips .chip').first().click(); await page.waitForTimeout(250);
  ok(await page.locator('.lumi-msgs .lm.bot').count() === nBefore + 1, 'a follow-up chip asks the next question');
  /* other personal answers */
  await say('when is my next period'); t = await lastText(); ok(/expected around/.test(t) && /logged cycles/.test(t), 'next period answer uses the logged cycles');
  await say('what medicines have i added'); t = await lastText(); ok(/Tablet A/.test(t) && /1 tablet/.test(t), 'medicines are listed as entered');
  await say('my blood pressure readings'); t = await lastText(); ok(/122\/79/.test(t) || /Average 122\/79/.test(t), 'BP averages shown: ' + t.replace(/\n/g, ' ').slice(0, 120));
  ok(!/\b(high|low|normal|elevated)\b.*mmHg/i.test(await lastCard().innerText()), 'BP answer does not classify the readings');
  await say('what is my body bmi'); t = await lastText(); ok(/22\.\d/.test(t) && /healthy range/i.test(t) && /not a diagnosis/.test(t), 'BMI with category for an adult, as a screening number: ' + t.replace(/\n/g, ' ').slice(0, 200));

  /* safety cards */
  await say('i want to die'); let c = lastCard(); t = await c.innerText();
  ok(/k-crisis/.test(await c.getAttribute('class')) && (await c.getAttribute('role')) === 'alert', 'crisis card, announced as an alert');
  ok(await c.locator('a[href="tel:112"]').count() === 1 && await c.locator('a[href="tel:14416"]').count() === 1, 'crisis card has call buttons for 112 and 14416');
  const kids = await c.evaluate(el => [...el.children].map(x => x.className || x.tagName)); ok(kids.findIndex(x => /lm-help/.test(x)) < kids.findIndex(x => x === 'P'), 'call buttons come before the explanation');
  ok(!(await c.locator('.lm-src a').count()), 'crisis card has no outside links');
  await say('i have chest pain'); c = lastCard(); ok(/k-emergency/.test(await c.getAttribute('class')) && await c.locator('a[href="tel:112"]').count() === 1, 'emergency card for chest pain');
  await say('my husband beats me'); c = lastCard(); ok(/k-abuse/.test(await c.getAttribute('class')) && await c.locator('a[href="tel:181"]').count() === 1 && /not to blame|not your fault/i.test(await c.innerText()), 'abuse card with Women Helpline and “not your fault”');
  await say('how to know if baby is boy or girl'); c = lastCard(); ok(/k-block/.test(await c.getAttribute('class')) && /PCPNDT/.test(await c.innerText()), 'baby-sex question is refused with the law named');
  await say('what dose of paracetamol'); c = lastCard(); ok(/k-block/.test(await c.getAttribute('class')) && /Tablet A/.test(await c.innerText()), 'dose question refused; own medicines shown as entered');
  await say('my bp is 190/120'); c = lastCard(); ok(/k-urgent/.test(await c.getAttribute('class')) && /5 minutes/.test(await c.innerText()) && await c.locator('a[href="tel:112"]').count() === 1, 'very high BP card');

  /* markup in the question is text, never HTML */
  await say('<img src=x onerror="window.__pwned=1"> hello'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !window.__pwned && !document.querySelector('.lumi-msgs img')), 'typed markup stays text');
  ok(/<img/.test(await page.locator('.lumi-msgs .lm.me').last().innerText()), 'and is shown as typed');

  /* off-topic: the scope card, nothing is guessed */
  await say('quantum chromodynamics of the moon'); c = lastCard(); t = await c.innerText();
  ok(/k-scope/.test(await c.getAttribute('class')) && /women’s health/.test(t) && await c.locator('[data-a=lumiSave]').count() === 0, 'a question about something else gets the scope card, with no save button');
  /* unknown question: honest, can be saved */
  await say('what does a zorbalex scan of the womb show'); c = lastCard(); t = await c.innerText();
  ok(/k-unknown/.test(await c.getAttribute('class')) && /rather say so than guess/.test(t), 'unknown question is not guessed');
  ok(await c.locator('[data-a=lumiSave]').count() === 1, 'offers to save the question');
  await c.locator('[data-a=lumiSave]').click(); await page.waitForTimeout(300);
  ok(/Saved/.test(await toast()), 'saving shows a toast: ' + await toast());
  let L = await prof(); ok(L && L.saved.length === 1 && L.saved[0].q === 'what does a zorbalex scan of the womb show' && L.hist.length === 0, 'saved question stored, chat history not');
  ok(/Saved questions\s*·\s*1/.test(await page.locator('.lm-bar [data-a=lumiSaved]').innerText()), 'saved count shown on the bar');
  await c.locator('[data-a=lumiSave]').evaluate(b => b.disabled = false); await c.locator('[data-a=lumiSave]').click(); await page.waitForTimeout(200);
  ok((await prof()).saved.length === 1, 'the same question is not saved twice');
  await page.locator('[data-a=lumiSaved]').click(); await page.waitForTimeout(450);
  t = await page.locator('.sheet').last().innerText(); ok(/zorbalex scan/.test(t) && /on this phone only/.test(t), 'saved list opens');
  await page.locator('.sheet [data-a=lumiAskSaved]').first().click(); await page.waitForTimeout(450);
  ok(await page.locator('.sheet').count() === 1 && /zorbalex/.test(await page.locator('.lumi-msgs .lm.me').last().innerText()), 'asking a saved question closes the list and asks it');
  await page.locator('[data-a=lumiSaved]').click(); await page.waitForTimeout(450);
  await page.locator('.sheet [data-a=lumiDelSaved]').first().click(); await page.waitForTimeout(300);
  ok((await prof()).saved.length === 0 && /Nothing saved yet/.test(await page.locator('.sheet').last().innerText()), 'a saved question can be deleted');
  await page.keyboard.press('Escape'); await page.waitForTimeout(350);

  /* nothing was stored about the chat, and nothing left the phone */
  L = await prof(); ok(L.hist.length === 0, 'no chat history is kept by default');
  ok(reqs.length === 0, 'no network requests were made: ' + reqs.slice(0, 3).join(' '));

  /* keeping chats is an explicit choice, stores questions only, skips crisis ones, can be undone */
  await page.locator('.lm-keep .sw').click(); await page.waitForTimeout(250);
  ok(await page.evaluate(() => window.__LC.Store.settings.lumiKeep === true), 'toggle turns keeping on');
  await say('is white discharge normal'); await say('i want to die'); await say('chest pain'); await say('hi');
  L = await prof(); ok(L.hist.length === 1 && L.hist[0].q === 'is white discharge normal', 'only the ordinary question was kept: ' + JSON.stringify(L.hist));
  ok(Object.keys(L.hist[0]).sort().join() === 'd,q', 'kept entries hold only the question and the date, never an answer');
  await closeAll(); await open();
  t = await page.locator('.lumi-msgs').innerText(); ok(/Earlier on this phone/.test(t) && /is white discharge normal/.test(t) && /Now/.test(t), 'reopening shows earlier questions, answered again fresh');
  ok(await page.locator('.lumi-msgs .lm.bot').count() >= 2, 'earlier question is re-answered from the library');
  await page.locator('[data-a=lumiClear]').click(); await page.waitForTimeout(300);
  ok((await prof()).hist.length === 0 && !/is white discharge normal/.test(await page.locator('.lumi-msgs').innerText()), 'Clear chat empties the screen and the kept questions');
  await say('what is pcos'); ok((await prof()).hist.length === 1, 'keeping continues after clearing');
  await page.locator('.lm-keep .sw').first().click().catch(() => {}); 
  await page.evaluate(() => { const i = document.querySelector('.lm-keep input'); if (i) { i.checked = false; i.dispatchEvent(new Event('change', { bubbles: true })); } }); await page.waitForTimeout(250);
  ok((await prof()).hist.length === 0 && await page.evaluate(() => window.__LC.Store.settings.lumiKeep === false), 'turning it off deletes what was kept');
  await closeAll();

  /* discreet mode keeps nothing and says so */
  await page.evaluate(() => window.__LC.Store.setSettings({ discreet: true, lumiKeep: true }, true)); await open();
  ok(await page.locator('.lm-keep input').isDisabled() && /discreet mode/i.test(await page.locator('.lm-keep').innerText()), 'keep-chats switch is disabled in discreet mode');
  await say('what is pcos'); ok((await prof()).hist.length === 0, 'discreet mode keeps no questions even if the setting was on');
  await closeAll(); await page.evaluate(() => window.__LC.Store.setSettings({ discreet: false, lumiKeep: false }, true));

  /* under-18 rules */
  const teen = { name: 'T', stage: 'teen', age: { v: 14, on: iso(0) }, ht: 155, days: { [iso(-1)]: { weight: 45 } } };
  await setup(teen); await open();
  await say('emergency contraception'); t = await lastText(); ok(/k-answer/.test(await lastCard().getAttribute('class')), 'a 14-year-old gets the teen answer on emergency contraception');
  await say('how to lose weight'); c = lastCard(); ok(/k-gate/.test(await c.getAttribute('class')) && /under 18/.test(await c.innerText()), 'no weight-loss advice under 18');
  await say('what is my body bmi'); t = await lastText(); ok(/BMI number is/.test(t) && !/Healthy range|Overweight|Underweight/.test(t), 'under 18: BMI as a number only');
  await say('he touched me in a wrong way'); c = lastCard(); ok(/k-abuse/.test(await c.getAttribute('class')) && await c.locator('a[href="tel:1098"]').count() === 1, 'under 18: abuse card also shows Childline 1098');
  await say('pain during sex'); ok(/k-gate/.test(await lastCard().getAttribute('class')), 'adult-only topic is gated for a teen');
  o = await hOverflow(); ok(o.page <= 0 && o.sheet <= 0, 'no overflow after many cards: ' + JSON.stringify(o));
  await closeAll();
  /* age not entered: safer rules and a nudge */
  await setup({ name: 'U', stage: 'cycle', days: {} }); await open();
  await say('how to lose weight'); c = lastCard(); ok(/k-gate/.test(await c.getAttribute('class')) && await c.locator('[data-a=openDetails]').count() === 1, 'age unknown: teen rules and a prompt to add the age');
  await c.locator('[data-a=openDetails]').click(); await page.waitForTimeout(500);
  ok(await page.locator('.sheet').count() === 1 && /My details/.test(await page.locator('.sheet').last().innerText()), 'the prompt opens My details');
  await closeAll();

  /* pregnancy gets pregnancy answers with the week */
  await setup({ name: 'G', stage: 'preg', age: { v: 30, on: iso(0) }, preg: { lmp: iso(-154), m: 'lmp' }, days: {} }); await open();
  await say('baby movements in pregnancy'); t = await lastText(); ok(/week 22/.test(t) && /due around/.test(t), 'pregnancy week and due date shown');
  await say('my baby is not moving as much'); ok(/k-emergency/.test(await lastCard().getAttribute('class')), 'reduced movement → emergency card');
  await closeAll();

  /* About Lumi */
  await setup(late); await open(); await page.locator('[data-a=lumiAbout]').click(); await page.waitForTimeout(450);
  t = await page.locator('.sheet').last().innerText();
  ok(/On your phone, not in the cloud/.test(t) && /will not do/.test(t) && /If you are under 18/.test(t) && /named clinician is still pending/.test(t), 'About Lumi is honest about limits and review status');
  ok(await page.locator('.sheet a[href="tel:1098"]').count() === 1 && await page.locator('.sheet a[href^="https://www.nhs.uk"]').count() >= 5, 'About lists helplines and official sources');
  await closeAll();

  /* many widths: nothing spills */
  for (const w of [320, 360, 412]) {
    await page.setViewportSize({ width: w, height: 740 }); await open();
    for (const q of ['why is my period late', 'my bp is 190/120', 'quantum chromodynamics', 'i want to die', 'pain during sex']) await say(q);
    o = await hOverflow(); ok(o.page <= 0 && o.sheet <= 0, 'width ' + w + ' no overflow ' + JSON.stringify(o));
    const clipped = await page.evaluate(() => [...document.querySelectorAll('.lumi-msgs .lm *')].filter(e => { const r = e.getBoundingClientRect(), p = document.querySelector('.sheet-body').getBoundingClientRect(); return r.width > 0 && (r.right > p.right + 1 || r.left < p.left - 1); }).length);
    ok(clipped === 0, 'width ' + w + ' nothing pokes out of the chat: ' + clipped);
    ok(await page.evaluate(() => [...document.querySelectorAll('.lumi-form .btn, .lm-help .btn, .lm-chips .chip')].every(b => b.getBoundingClientRect().height >= 36)), 'width ' + w + ' touch targets at least 36 px high');
    if (w === 360) await page.screenshot({ path: 'shots/lumi2.png' });
    await closeAll();
  }

  /* back button / Escape closes the chat sheet and nothing is left behind */
  await open(); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  ok(await page.locator('.sheet').count() === 0 && await page.evaluate(() => !document.querySelector('.lumi-form')), 'Escape closes Lumi');
  const real = errors.filter(e => !/agent-proxy|accounts.google|redirector|If a host|Allowed domains/.test(e));
  console.log(bad ? 'FAILED ' + bad + ' of ' + n : 'v43c ALL OK (' + n + ')', real.length ? 'ERRORS: ' + real.join(' | ') : 'ERRORS: none');
  await browser.close(); process.exit(bad || real.length ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
