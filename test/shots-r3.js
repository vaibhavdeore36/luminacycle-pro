/* Release-3 screenshots at 360 px: node test/shots-r3.js [lang]  (needs out/debug.html) */
const { launch } = require('./pw');
const lang = process.argv[2] || 'en';
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { browser, page, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html', dpr: 2 });
  await page.goto(url); await W(400);
  const days = {}; [-76, -48, -20].forEach(o => { for (let i = 0; i < 5; i++) days[iso(o + i)] = { flow: 3 }; });
  const prof = { name: 'Asha', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, wt: [{ d: iso(-3), v: 58 }], days,
    meds: [{ id: 'm1', name: 'Amoxicillin', kind: 'rx', fr: 'tds', times: ['06:00', '07:00', '23:00'], start: iso(-2), end: iso(2), rx: 'r1', rxn: 'Dr Rao · ' + iso(-2), ot: 60 }] };
  await page.evaluate(([p, l]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true, discreet: false, lang: l }, true); L.I18N.use(l); document.getElementById('ob') && document.getElementById('ob').remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof, lang]);
  await W(500);
  const shot = n => page.screenshot({ path: 'shots/r3-' + lang + '-' + n + '.png' });
  const tab = async (t, i) => { await page.evaluate(([t, i]) => { const L = window.__LC; L.Sheet.closeAll(); L.UI.tab = t; if (i) L.UI.ins = i; L.render(); }, [t, i]); await W(450); };
  await tab('more'); await shot('more');
  await tab('insights', 'body'); await shot('details');
  await tab('today'); await page.evaluate(() => window.__LC.A.medEdit({ dataset: { id: 'm1' }, closest: () => null, getAttribute: () => '' }, {})); await W(600); await shot('rx');
  await page.evaluate(() => window.__LC.Sheet.closeAll());
  await page.evaluate(() => window.__LC.A.openLumi({})); await W(500);
  const ask = async q => { await page.fill('.lumi-form input', q); await page.locator('.lumi-form button[type=submit]').click(); await W(350); };
  const scroll = () => page.evaluate(() => { const m = document.querySelector('.lumi-msgs'); if (m) m.scrollTop = m.scrollHeight; });
  await ask('what is progesterone'); await scroll(); await shot('lumi-guide');
  await ask('who won the world cup'); await scroll(); await shot('lumi-scope');
  await ask('what is endometriosis'); await scroll(); await shot('lumi-answer');
  await ask('what is a zorbalex scan of the womb'); await scroll(); await shot('lumi-unknown');
  await browser.close();
})();
