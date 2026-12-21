const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
(async () => {
  for (const w of [320, 360, 412, 768]) {
    const { browser, page, errors, url, shot } = await launch({ viewport: { width: w, height: w > 500 ? 1000 : 740 }, mobile: w < 500, file: 'debug.html' });
    await page.goto(url); await page.waitForTimeout(500);
    // onboarding
    await page.click('[data-a=obNext]'); await page.waitForTimeout(100);
    await page.fill('[data-c=obF][data-k=name]', 'Asha'); await page.dispatchEvent('[data-c=obF][data-k=name]', 'change');
    await page.click('[data-a=obNext]'); await page.waitForTimeout(100);
    ok(await page.isVisible('text=Where are you right now?'), w + ' about-you step visible');
    await page.fill('[data-c=obAge]', '24'); await page.dispatchEvent('[data-c=obAge]', 'change'); await page.waitForTimeout(150);
    await page.click('[data-a=obCond][data-v=pcos]'); await page.waitForTimeout(80);
    await page.click('[data-a=obNext]'); await page.waitForTimeout(100);
    const d = new Date(Date.now() - 12 * 864e5).toISOString().slice(0, 10);
    await page.fill('[data-c=obF][data-k=last]', d); await page.dispatchEvent('[data-c=obF][data-k=last]', 'change'); await page.waitForTimeout(150);
    await page.click('[data-a=obNext]'); await page.waitForTimeout(100);
    await page.click('[data-a=obFinish]'); await page.waitForTimeout(500);
    const P = await page.evaluate(() => { const p = window.__LC.Store.active(); return { stage: p.stage, conds: p.conds, age: p.age, goal: p.goal, days: Object.keys(p.days).length }; });
    ok(P.stage === 'cycle' && P.conds.join() === 'pcos' && P.age && P.age.v === 24 && P.days >= 5, w + ' profile created ' + JSON.stringify(P));
    // day sheet: fertility signs must always be visible
    await page.evaluate(() => window.__LC.A.openToday()); await page.waitForTimeout(500);
    await page.click('[data-a=secTog][data-id=body]'); await page.waitForTimeout(150);
    for (const t of ['Cervical mucus', 'Ovulation (LH) test', 'Pregnancy test', 'Basal body temperature']) {
      const loc = page.locator('.sheet-body >> text=' + t).first(); const vis = await loc.isVisible().catch(() => false);
      ok(vis, w + ' visible: ' + t);
      if (vis) { const bb = await loc.boundingBox(); ok(bb && bb.x >= 0 && bb.x + bb.width <= w + 1, w + ' within width: ' + t + ' ' + JSON.stringify(bb)); }
    }
    ok(await page.locator('.sheet-body >> text=Faint line').first().isVisible(), w + ' faint line option');
    ok(await page.locator('.sheet-body >> text=PCOS / PCOD (PMOS) log').first().isVisible(), w + ' pcos section');
    const sw = await page.evaluate(() => { const b = document.querySelector('.sheet-body'); return b.scrollWidth - b.clientWidth; });
    ok(sw <= 1, w + ' no horizontal overflow in sheet (' + sw + ')');
    if (w === 360) await shot('v4a-day-360');
    ok(errors.filter(e => !/accounts.google|agent-proxy|403/.test(e)).length === 0, w + ' no console errors: ' + errors.join(' | ').slice(0, 300));
    await browser.close();
  }
  console.log(bad ? bad + ' FAILED of ' + n : 'V4A ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n')[0]); process.exit(1); });
