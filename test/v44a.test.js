/* v44a: 3D viewer in the browser (anatomy, ovary, embryo, breast): render, rotate, pick, controls, layout, no network */
const { launch } = require('./pw');
(async () => {
  const L = await launch({ viewport: { width: 360, height: 780 } }); const { page, errors } = L; let n = 0, bad = 0;
  const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL: ' + m); } };
  const reqs = []; page.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) reqs.push(u); });
  await page.goto(L.url); await page.waitForTimeout(500);
  await page.evaluate(() => { const { Store, render } = window.__LC; Store.setSettings({ introSeen: true }, true); document.querySelector('#ob')?.remove(); render(); });
  const open = async id => { await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(450); return page.evaluate(id => { const { Sheet, M3V } = window.__LC; const s = Sheet.open({ cls: 'tall', title: 'Viewer test', auto: false, body: '<div id="vt">' + M3V.html(id) + '</div>', onClose: () => M3V.unmount(document.body) }); M3V.mount(s.body); return true; }, id); };
  const ink = () => page.evaluate(() => { const c = document.querySelector('.m3 canvas'); const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4 * 7) if (d[i] > 20) k++; return k; });
  const hash = () => page.evaluate(() => { const c = document.querySelector('.m3 canvas'); return c.toDataURL().length + ':' + c.toDataURL().slice(-60); });
  for (const id of ['anatomy', 'ovary', 'embryo', 'breast']) {
    await open(id); await page.waitForTimeout(350);
    ok(await page.locator('.m3 canvas').count() === 1, id + ' canvas');
    const k = await ink(); ok(k > 600, id + ' canvas has drawing: ' + k);
    const legend = await page.locator('.m3-lg').count(); ok(legend >= 1, id + ' legend items ' + legend);
    await page.screenshot({ path: __dirname + '/../shots/m3-' + id + '.png' });
    // box overflow
    const ov = await page.evaluate(() => { const f = document.querySelector('.m3').getBoundingClientRect(), b = document.querySelector('.sheet-body').getBoundingClientRect(); return f.right <= b.right + 1 && f.left >= b.left - 1; }); ok(ov, id + ' fits sheet width');
    // rotate with a mouse drag => canvas changes
    const h0 = await hash(); const box = await page.locator('.m3 canvas').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 70, box.y + box.height / 2 + 10, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(150);
    ok(await hash() !== h0, id + ' drag rotates');
    // tool buttons
    const h1 = await hash(); await page.locator('.m3-tools button[data-d=zi]').click(); await page.waitForTimeout(120); ok(await hash() !== h1, id + ' zoom in changes view');
    await page.locator('.m3-tools button[data-d=reset]').click(); await page.waitForTimeout(120);
    // legend select shows info and highlights
    await page.locator('.m3-lg').first().click(); await page.waitForTimeout(150);
    ok(await page.locator('.m3-lg.on').count() === 1, id + ' legend select');
    const txt = await page.locator('.m3-info').innerText(); ok(txt.length > 60, id + ' info text for selected part: ' + txt.slice(0, 50));
    await page.locator('.m3-lg').first().click(); await page.waitForTimeout(100); ok(await page.locator('.m3-lg.on').count() === 0, id + ' legend toggles off');
    // touch targets
    const small = await page.evaluate(() => [...document.querySelectorAll('.m3 button, .m3 input')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 34 || r.height < 38; }).map(b => b.dataset.a || b.className));
    ok(small.length === 0, id + ' touch targets ok: ' + small.join(','));
  }
  // stage slider (ovary): changes parts and text
  await open('ovary'); await page.waitForTimeout(300);
  const t0 = await page.locator('.m3-info').innerText(); const parts0 = await page.locator('.m3-lg').count();
  await page.locator('.m3-steps [data-d="1"]').click(); await page.locator('.m3-steps [data-d="1"]').click(); await page.locator('.m3-steps [data-d="1"]').click(); await page.waitForTimeout(150);
  const t3 = await page.locator('.m3-info').innerText(); ok(t3 !== t0 && /dominant/i.test(t3), 'ovary stage 3 text: ' + t3.slice(0, 60));
  ok(await page.locator('.m3-sn b').innerText() === 'Dominant follicle', 'stage name shown');
  await page.evaluate(() => { const r = document.querySelector('.m3-range'); r.value = 6; r.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(150);
  ok(/corpus albicans/i.test(await page.locator('.m3-sn b').innerText()), 'range input moves to stage 6');
  await page.screenshot({ path: __dirname + '/../shots/m3-ovary6.png' });
  // embryo last stage has the lining
  await open('embryo'); await page.waitForTimeout(250); await page.evaluate(() => { const r = document.querySelector('.m3-range'); r.value = 5; r.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(150);
  ok(/lining/i.test(await page.locator('.m3-leg').innerText()), 'embryo implantation shows the lining');
  await page.screenshot({ path: __dirname + '/../shots/m3-embryo5.png' });
  // anatomy toggle closed
  await open('anatomy'); await page.waitForTimeout(250); const legCut = await page.locator('.m3-lg').count(); await page.locator('.m3 .seg button').first().click(); await page.waitForTimeout(150);
  ok(await page.locator('.m3-lg').count() === legCut - 1, 'closed view hides the lining part'); await page.screenshot({ path: __dirname + '/../shots/m3-anatomy-closed.png' });
  // tap on the canvas selects something
  await page.locator('.m3 .seg button').nth(1).click(); await page.waitForTimeout(150); const b2 = await page.locator('.m3 canvas').boundingBox();
  await page.mouse.click(b2.x + b2.width * 0.5, b2.y + b2.height * 0.38); await page.waitForTimeout(200); ok(await page.locator('.m3-lg.on').count() === 1, 'tap on the model selects a part');
  // close the sheet: viewers unmounted
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(400); ok(await page.evaluate(() => window.__LC.M3V.live()) === 0, 'viewers cleaned up on close');
  ok(reqs.length === 0, 'no network requests: ' + reqs.join(',')); ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  console.log(bad ? `v44a FAILED (${bad}/${n})` : `v44a ALL OK (${n})`, 'ERRORS:', errors.length ? errors.join(' | ') : 'none'); await L.browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
