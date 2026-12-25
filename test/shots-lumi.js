const { launch } = require('./pw');
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { browser, page, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html', dpr: 2 });
  await page.goto(url); await W(400);
  const days = {}; [-76, -48, -20].forEach(o => { for (let i = 0; i < 5; i++) days[iso(o + i)] = { flow: 3 }; });
  days[iso(0)] = { waterMl: 750 };
  const prof = { name: 'Asha', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, days,
    vit: [{ id: 'v1', d: iso(-1), t: '08:15', k: 'bp', a: 118, b: 76, p: 72 }],
    meds: [{ id: 'm1', name: 'Amoxicillin', kind: 'rx', form: 'cap', dose: '500 mg', amt: '1 capsule', fr: 'tds', times: ['08:00', '14:00', '20:00'], start: iso(-2), end: iso(2), food: 'after', by: 'Dr Rao', rx: 'rxA', active: true }] };
  await page.evaluate(([p]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true }, true); const ob = document.getElementById('ob'); if (ob) ob.remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof]);
  await W(300);
  await page.evaluate(() => window.__LC.A.openLumi({})); await W(500);
  await page.screenshot({ path: 'shots/lumi-greet.png' });
  const ask = async q => { await page.fill('.lumi-form input', q); await page.locator('.lumi-form button[type=submit]').click(); await W(300); };
  await ask('when was my last period'); await ask('did i take my medicine today'); await ask('how many days are left in my course');
  await page.screenshot({ path: 'shots/lumi-ans.png' });
  await browser.close();
})();
