const { launch } = require('./pw');
const iso = o => new Date(Date.now() + 5.5 * 36e5 + o * 864e5).toISOString().slice(0, 10);
(async () => {
  const { browser, page, url, shot } = await launch({ viewport: { width: 360, height: 760 }, file: 'debug.html', scheme: 'light' });
  await page.goto(url); await page.waitForTimeout(400);
  await page.evaluate(([d0]) => {
    const L = window.__LC, vit = [], base = Date.UTC(+d0.slice(0, 4), +d0.slice(5, 7) - 1, +d0.slice(8)) ;
    const T = ['08:05', '14:20', '20:10'], A = [128, 135, 140, 126, 132, 138, 124, 130, 142, 127, 133, 139, 129, 136, 134, 125, 131, 141, 128, 135, 137];
    for (let i = 20; i >= 1; i--) { const d = new Date(base - i * 864e5).toISOString().slice(0, 10); for (let j = 0; j < 3; j++) { if (i % 7 === 3 && j === 1) continue; const a = A[(i * 3 + j) % A.length] + (j === 2 ? 4 : 0); vit.push({ id: 'v' + i + j, d, k: 'bp', a, b: Math.round(a * 0.63), p: 66 + ((i + j * 5) % 18), t: T[j], c: j === 0 ? 'rest' : undefined }); } }
    L.Store.addProfile({ name: 'Asha', stage: 'meno', age: 52, conds: ['heart'], days: {}, vit, plans: [{ id: 'pl1', k: 'bp', per: 3, start: new Date(base - 20 * 864e5).toISOString().slice(0, 10), end: new Date(base + 161 * 864e5).toISOString().slice(0, 10), at: [], by: 'Dr Rao', t: { a: [null, 135], b: [null, 85], p: [50, 100] } }] });
    L.Store.setSettings({ introSeen: true }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render();
  }, [iso(0)]);
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__LC.Store.db.profiles && Object.keys(window.__LC.Store.db.profiles).forEach(id => { if (window.__LC.Store.db.profiles[id].name !== 'Asha') window.__LC.Store.deleteProfile(id); }); window.__LC.render(); }); await page.waitForTimeout(200);
  await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); }); await page.waitForTimeout(250); await shot('r22-today');
  await page.evaluate(() => { window.__LC.UI.tab = 'health'; window.__LC.render(); }); await page.waitForTimeout(250); await shot('r22-health');
  await page.evaluate(() => window.__LC.A.openReadings({ dataset: { k: 'bp' } })); await page.waitForTimeout(400); await shot('r22-readings');
  await page.locator('.sheet-body').evaluate(e => { e.scrollTop = 700; }); await page.waitForTimeout(150); await shot('r22-readings2'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  await page.evaluate(() => window.__LC.A.planEdit({ dataset: { id: 'pl1' } })); await page.waitForTimeout(400); await shot('r22-plan'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  await page.evaluate(() => window.__LC.A.openReadingsExport()); await page.waitForTimeout(400); await shot('r22-export'); await page.evaluate(() => window.__LC.A.rxReport()); await page.waitForTimeout(900); await shot('r22-report'); await page.keyboard.press('Escape'); await page.waitForTimeout(250); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  await page.evaluate(() => window.__LC.A.rdNow({ dataset: { k: 'bp' } })); await page.waitForTimeout(400); await shot('r22-form');
  await browser.close();
})();
