/* Lumi in the real app: it answers from the person's own logs ("when was my last period?") */
const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const dayN = o => Math.floor(Date.now() / 864e5) + o;                       // UTC day number (the app runs on a UTC calendar of local dates)
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const longD = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/,/g, '');
const W = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await W(400);
  const days = {};
  // three periods: started 76, 48 and 20 days ago, five days each (medium flow)
  [-76, -48, -20].forEach(o => { for (let i = 0; i < 5; i++) days[iso(o + i)] = { flow: 3 }; });
  days[iso(-3)] = { weight: 62.4, sym: { head: 1 } }; days[iso(-10)] = { weight: 63 }; days[iso(-9)] = { sym: { cramps: 2 } }; days[iso(0)] = { waterMl: 750 };
  const prof = {
    name: 'Asha', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, bg: 'O+', allg: 'Penicillin', ec: { n: 'Ravi', ph: '9800000001' }, dr: { n: 'Dr Rao', ph: '' }, days,
    vit: [{ id: 'v1', d: iso(-1), t: '08:15', k: 'bp', a: 118, b: 76, p: 72 }, { id: 'v2', d: iso(-3), t: '20:00', k: 'bp', a: 124, b: 80 }, { id: 'v3', d: iso(-2), t: '07:00', k: 'glu', a: 96, c: 'fasting' }],
    meds: [{ id: 'm1', name: 'Amoxicillin', kind: 'rx', form: 'cap', dose: '500 mg', amt: '1 capsule', fr: 'tds', times: ['08:00', '14:00', '20:00'], start: iso(-2), end: iso(2), food: 'after', by: 'Dr Rao', rx: 'rxA', active: true }]
  };
  await page.evaluate(([p]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true }, true); const ob = document.getElementById('ob'); if (ob) ob.remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof]);
  await W(300);

  const ask = async q => {
    const before = await page.locator('.lumi-msgs article.lm.bot').count();
    await page.fill('.lumi-form input', q); await page.locator('.lumi-form button[type=submit]').click(); await W(250);
    ok((await page.locator('.lumi-msgs article.lm.bot').count()) === before + 1, 'one answer for “' + q + '”');
    return page.locator('.lumi-msgs article.lm.bot').last().innerText();
  };
  await page.evaluate(() => window.__LC.A.openLumi({})); await W(500);
  const greet = await page.locator('.lumi-msgs').innerText();
  ok(/When was my last period/.test(greet) && /Did I take my medicines today/.test(greet) && /last blood pressure/.test(greet), 'the first chips are about her own logs: ' + greet.slice(150, 420).replace(/\n/g, ' '));

  const lp = await ask('when was my last period');
  ok(new RegExp(longD(iso(-20))).test(lp) && /20 days ago/.test(lp) && /flow for 5 days/.test(lp), 'last period answered from the log: ' + lp.replace(/\n/g, ' ').slice(0, 260));
  ok(/From your logs/i.test(lp) && /Your logs on this phone/.test(lp) && !/Checked against official sources/.test(lp), 'tagged as coming from her logs, no “official sources” line');
  ok(!/next period/i.test(lp.split('\n').slice(0, 6).join(' ')) || /20 days ago/.test(lp), 'it answers the question asked, not the next-period question');
  const typo = await ask('wen was my lst periood'); ok(new RegExp(longD(iso(-20))).test(typo), 'typos are fine: ' + typo.slice(0, 120).replace(/\n/g, ' '));
  const hi = await ask('mera last period kab hua tha'); ok(new RegExp(longD(iso(-20))).test(hi), 'Hinglish is fine: ' + hi.slice(0, 120).replace(/\n/g, ' '));
  /* follow-up chips and memory */
  await page.locator('.lumi-msgs article.lm.bot').nth(1).locator('.lm-chips .chip', { hasText: 'How long did it last' }).click(); await W(250);
  const len = await page.locator('.lumi-msgs article.lm.bot').last().innerText(); ok(/lasted 5 days/.test(len), 'follow-up chip: how long did it last → ' + len.slice(0, 100).replace(/\n/g, ' '));
  const prev = await ask('and the one before?'); ok(new RegExp(longD(iso(-48))).test(prev), '“and the one before?” uses the memory of the last answer: ' + prev.slice(0, 140).replace(/\n/g, ' '));
  const nx = await ask('when is my next period'); ok(/next period is expected around/.test(nx) || /at least 2/.test(nx), 'next period: ' + nx.slice(0, 160).replace(/\n/g, ' '));
  /* medicines */
  const md = await ask('did i take my medicine today'); ok(/ticked 0 of 3 doses/.test(md) && /Amoxicillin/.test(md), 'medicine today from the real course: ' + md.slice(0, 200).replace(/\n/g, ' '));
  const me = await ask('how many days are left in my antibiotic course'); ok(/day 3 of 5/.test(me) && new RegExp(longD(iso(2))).test(me), 'days left in the course: ' + me.slice(0, 220).replace(/\n/g, ' '));
  const dose = await ask('what is my dose of amoxicillin'); ok(/500 mg/.test(dose) && /never suggests a dose/.test(dose), 'dose is read back exactly as entered: ' + dose.slice(0, 160).replace(/\n/g, ' '));
  const dbl = await ask('can i double my dose of amoxicillin'); ok(/cannot advise on doses/i.test(dbl) && !/From your logs/.test(dbl), 'a dose-change question is still refused: ' + dbl.slice(0, 120).replace(/\n/g, ' '));
  await page.locator('.lumi-msgs article.lm.bot').nth(await page.locator('.lumi-msgs article.lm.bot').count() - 4).locator('.chip.act').first().click().catch(() => {}); await W(100);
  /* readings, weight, symptoms, profile */
  const bp = await ask('what was my last bp'); ok(/118\/76 mmHg/.test(bp) && new RegExp(longD(iso(-1))).test(bp) && /8:15 am/.test(bp), 'last BP: ' + bp.slice(0, 200).replace(/\n/g, ' '));
  const wt = await ask('what is my weight'); ok(/62\.4 kg/.test(wt), 'weight: ' + wt.slice(0, 120).replace(/\n/g, ' '));
  const cr = await ask('when did i last have cramps'); ok(new RegExp(longD(iso(-9))).test(cr), 'last cramps: ' + cr.slice(0, 140).replace(/\n/g, ' '));
  const bg = await ask('what is my blood group'); ok(/O\+/.test(bg), 'blood group');
  const wa = await ask('how much water did i drink today'); ok(/750 ml/.test(wa), 'water: ' + wa.slice(0, 100).replace(/\n/g, ' '));
  /* an action chip opens the real screen on top of the chat */
  await page.locator('.lumi-msgs article.lm.bot').last().evaluate(() => { });
  const sheetsBefore = await page.locator('.sheet').count();
  const medAns = await ask('what medicines am i taking'); ok(/Amoxicillin 500 mg/.test(medAns), 'medicine list');
  await page.locator('.lumi-msgs article.lm.bot').last().locator('.chip.act', { hasText: 'My medicines' }).click(); await W(500);
  ok((await page.locator('.sheet').count()) === sheetsBefore + 1 && /Prescription|Amoxicillin/.test(await page.locator('.sheet').last().innerText()), 'the “Open My medicines” chip opens the real screen over the chat');
  await page.keyboard.press('Escape'); await W(300);
  /* the questions asked are not stored unless she turned that on; answers never */
  const stored = await page.evaluate(() => JSON.stringify(window.__LC.Store.active().lumi || {}));
  ok(!/last period|Wednesday|118\/76/.test(stored), 'nothing from the chat is stored by default: ' + stored.slice(0, 80));
  /* no data: honest */
  await page.evaluate(() => { const L = window.__LC; L.Store.addProfile({ name: 'New', stage: 'cycle', age: { v: 25, on: new Date().toISOString().slice(0, 10) }, days: {} }); });
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await W(300);
  await page.evaluate(() => window.__LC.A.openLumi({})); await W(400);
  const nd = await ask('when was my last period'); ok(/can’t see any period in your log yet/.test(nd) && /Log today/.test(nd), 'no data: says so and offers to log: ' + nd.slice(0, 160).replace(/\n/g, ' '));
  await page.screenshot({ path: 'shots/lumidata-1.png' });
  const real = errors.filter(e => !/accounts.google|agent-proxy|redirector/.test(e)); ok(!real.length, 'no console errors: ' + real.slice(0, 2).join(' | '));
  await browser.close();
  console.log(bad ? 'LUMIDATA-UI FAIL (' + bad + ' of ' + n + ')' : 'LUMIDATA-UI ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
