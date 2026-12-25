/* v4.2: reading plans, Today circles, Health tab, charts, readings-only exports */
const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => { const d = new Date(Date.now() + 5.5 * 36e5 + o * 864e5); return d.toISOString().slice(0, 10); };
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 740 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  const today = iso(0);
  const setup = async prof => { await page.evaluate(p => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings({ introSeen: true }, true); document.getElementById('ob') && document.getElementById('ob').remove(); L.render(); }, prof); await page.waitForTimeout(250); };
  const P = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__LC.Store.active())));
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(250); };
  const sheet = sel => page.locator('.sheet-body ' + sel);
  const tab = async t => { await page.evaluate(t => { window.__LC.UI.tab = t; window.__LC.render(); }, t); await page.waitForTimeout(200); };
  const dlgOk = async () => { await page.locator('.dlg button[type=submit]').click(); await page.waitForTimeout(250); };

  /* the 52-year-old who was asked to note BP and pulse 3 times a day for 6 months: menopause, no plan yet */
  await setup({ name: 'Asha', stage: 'meno', age: 52, conds: ['htn'], days: { [iso(-2)]: { x: { hotN: 4 }, moods: ['low'] } } });
  await tab('health');
  ok(await page.locator('[data-a=planAdd]').count() >= 1 && /You track blood pressure/.test(await page.locator('#view').innerText()), 'Health tab invites a plan (blood-pressure condition noticed)');
  ok((await page.locator('#nav .nav-b').count()) === 4 && (await page.locator('#nav .nav-log').count()) === 1 && (await page.locator('#nav [data-t=health]').count()) === 0, 'navigation: four tabs and the Log button, no Health tab');
  await tab('more'); await page.locator('[data-a=goHealth]').click(); await page.waitForTimeout(300);
  ok((await page.locator('#view[data-tab=health]').count()) === 1 && /My readings/.test(await page.locator('#top h1').innerText()) && (await page.locator('#nav .nav-b.on').innerText()).trim() === 'More', 'My readings opens from More, with More still highlighted');
  await page.locator('#top [aria-label="Back to More"]').click(); await page.waitForTimeout(250); ok((await page.locator('#view[data-tab=more]').count()) === 1, 'the back button returns to More');
  ok(!/Weight, BMI|My medicines/.test(await (async () => { await tab('health'); return page.locator('#view').innerText(); })()), 'the readings page no longer repeats My body and My medicines');
  const navBox = await page.evaluate(() => [...document.querySelectorAll('#nav .nav-b')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }));
  ok(navBox.every(b => b[0] >= 0 && b[1] <= 360), 'navigation fits 360 px ' + JSON.stringify(navBox));

  /* create the plan: BP + pulse, 3 times a day, 6 months */
  await page.locator('[data-a=planAdd]').first().click(); await page.waitForTimeout(350);
  ok(await sheet('[data-dk=t0]').count() === 1 && await sheet('[data-dk=t1]').count() === 1 && await sheet('[data-dk=t2]').count() === 0, 'new plan starts flexible: two reading times, not a fixed 3 a day');
  ok((await sheet('[data-dk=end]').inputValue()) === iso(6), 'new plan defaults to one week (ends ' + iso(6) + ')');
  const lens = (await sheet('[data-a=drV][data-dk=len]').allTextContents()).map(x => x.trim()); ok(['3 days', '1 week', '2 weeks', '1 month', '3 months', '6 months', 'No end date'].every(x => lens.includes(x)), 'length choices from a few days to no end date: ' + lens.join(' | '));
  await sheet('[data-a=drV][data-dk=per][data-v="3"]').click(); await page.waitForTimeout(150); await sheet('[data-a=drV][data-dk=len][data-v="182"]').click(); await page.waitForTimeout(150);
  ok(await sheet('[data-dk=t0]').count() === 1 && await sheet('[data-dk=t2]').count() === 1 && await sheet('[data-dk=t3]').count() === 0, 'plan form shows three time fields');
  ok((await sheet('[data-dk=t0]').inputValue()) === '08:00' && (await sheet('[data-dk=t1]').inputValue()) === '14:00' && (await sheet('[data-dk=t2]').inputValue()) === '20:00', 'default times 8 AM, 2 PM, 8 PM');
  const endV = await sheet('[data-dk=end]').inputValue(); ok(endV === iso(181), '6 months by default ends ' + iso(181) + ' (' + endV + ')');
  await sheet('[data-dk=ah]').fill('130'); await sheet('[data-dk=bh]').fill('80'); await sheet('[data-dk=pl]').fill('50'); await sheet('[data-dk=ph]').fill('100');
  await sheet('[data-dk=by]').fill('Dr Rao'); await sheet('[data-dk=note]').fill('Doctor asked for 6 months');
  await page.locator('[data-a=drSave]').click(); await page.waitForTimeout(400);
  let p = await P(); ok(p.plans.length === 1 && p.plans[0].k === 'bp' && p.plans[0].per === 3 && p.plans[0].end === iso(181) && p.plans[0].t.a[1] === 130 && p.plans[0].t.b[1] === 80 && p.plans[0].t.p[0] === 50 && p.plans[0].by === 'Dr Rao', 'plan saved ' + JSON.stringify(p.plans[0]));
  ok(/Day 1 of 182/.test(await page.locator('#view').innerText()) && await page.locator('.rd-slots .rd-s').count() === 3, 'Health tab shows day 1 of 182 and three circles');

  /* Today shows the circles */
  await tab('today');
  ok(await page.locator('.rd-card .rd-s').count() === 3 && /0 of 3 today/.test(await page.locator('.rd-card').first().innerText()), 'Today card: 0 of 3');

  /* log a reading from a circle (the form opens with the time prefilled) */
  await page.locator('.rd-card .rd-s').first().click(); await page.waitForTimeout(400);
  ok(await sheet('[data-dk=a]').count() === 1 && await sheet('[data-dk=p]').count() === 1 && await sheet('[data-dk=c]').count() === 5, 'reading form: BP, pulse and five "when taken" chips');
  ok(/How to measure at home/.test(await sheet('.how').innerText()), 'measuring tips present');
  await sheet('[data-dk=a]').fill('128'); await sheet('[data-dk=b]').fill('82'); await sheet('[data-dk=p]').fill('74');
  await sheet('[data-dk=c][data-v=rest]').click(); await page.locator('[data-a=drSave]').click(); await page.waitForTimeout(400);
  p = await P(); ok(p.vit.length === 1 && p.vit[0].a === 128 && p.vit[0].b === 82 && p.vit[0].p === 74 && p.vit[0].c === 'rest' && /^\d\d:\d\d$/.test(p.vit[0].t) && p.vit[0].d === today, 'reading saved with context and time ' + JSON.stringify(p.vit[0]));
  ok(/1 of 3 today/.test(await page.locator('.rd-card').first().innerText()) && await page.locator('.rd-card .rd-s.done').count() === 1, 'Today: 1 of 3 and one filled circle');
  ok(await page.locator('.dlg').count() === 0, 'no safety dialog for a normal reading');
  /* two more, a high one among them */
  for (const [a, b, pu, t] of [[135, 86, 80, '14:10'], [142, 91, 90, '20:05']]) {
    await page.evaluate(([a, b, pu, t]) => window.__LC.A.rdNow({ dataset: { k: 'bp' } }), [a, b, pu, t]); await page.waitForTimeout(350);
    await sheet('[data-dk=a]').fill(String(a)); await sheet('[data-dk=b]').fill(String(b)); await sheet('[data-dk=p]').fill(String(pu)); await sheet('[data-dk=t]').fill(t); await sheet('[data-dk=t]').dispatchEvent('change');
    await page.locator('[data-a=drSave]').click(); await page.waitForTimeout(350);
  }
  p = await P(); ok(p.vit.length === 3, 'three readings in the day');
  ok(/3 of 3 today/.test(await page.locator('.rd-card').first().innerText()) && /All done for today/.test(await page.locator('.rd-card').first().innerText()), 'Today: all three done');
  /* very high reading → safety dialog */
  await page.evaluate(() => window.__LC.A.rdNow({ dataset: { k: 'bp' } })); await page.waitForTimeout(350);
  await sheet('[data-dk=a]').fill('185'); await sheet('[data-dk=b]').fill('95'); await page.locator('[data-a=drSave]').click(); await page.waitForTimeout(500);
  const dl = await page.locator('.dlg').innerText().catch(() => '');
  ok(/very high/.test(dl) && /measure again/.test(dl) && /call emergency services now/.test(dl) && /112/.test(dl) && /American Heart Association/.test(dl), 'above 180/120: re-check, doctor, emergency 112, source shown');
  await dlgOk();
  /* extra reading shows up as extra, not as a fourth circle */
  await tab('today'); ok(await page.locator('.rd-card .rd-s').count() === 3 && /1 extra reading today/.test(await page.locator('.rd-card').first().innerText()), 'a fourth reading is an extra, not a fourth circle');

  /* charts and history */
  await tab('health'); await page.locator('[data-a=openReadings][data-k=bp]').last().click(); await page.waitForTimeout(450);
  const body = await page.locator('.sheet-body').innerText();
  ok(await sheet('.rd-ch svg').count() === 2 && /Blood pressure \(mmHg\)/.test(body) && /Pulse \(bpm\)/.test(body), 'two charts: blood pressure and pulse');
  ok(/outside the limits you entered/.test(body) && await sheet('.rd-ch svg circle[fill="#ef4444"]').count() >= 2, 'readings above the doctor’s limit are red dots');
  ok(!/General reference \(NHS\)/.test(body), 'no general reference when the doctor’s limits exist');
  ok(/By time of day/.test(body) && /Morning/.test(body) && /Evening/.test(body), 'time-of-day table');
  ok(await sheet('[data-a=rdEdit]').count() === 4, 'history lists 4 readings');
  await sheet('[data-a=rdEdit]').last().click(); await page.waitForTimeout(350); ok(await sheet('[data-a=drDel]').count() >= 0 && (await page.locator('.sheet-body [data-dk=a]').count()) === 1, 'tapping a reading opens it to edit'); await close();
  await close();

  /* exports: readings-only CSV and report; women's health CSV has no readings */
  await page.evaluate(() => { window.__dl = []; const o = window.__LC; });
  await page.evaluate(() => { const orig = URL.createObjectURL; window.__blobs = []; URL.createObjectURL = b => { window.__blobs.push(b); return orig.call(URL, b); }; HTMLAnchorElement.prototype.click = function () { window.__dl.push(this.download); }; });
  await page.evaluate(() => window.__LC.A.openReadingsExport()); await page.waitForTimeout(350);
  let ex = await page.locator('.sheet-body').innerText();
  ok(/only your readings/.test(ex) && /4 readings/.test(ex) && /Plan so far/.test(ex) && /Nothing from your cycle, menopause/.test(ex), 'export sheet explains readings-only and counts 4');
  await page.locator('[data-a=rxCsv]').click(); await page.waitForTimeout(400);
  const csv = await page.evaluate(async () => { const b = window.__blobs[window.__blobs.length - 1]; return b ? await b.text() : ''; });
  const names = await page.evaluate(() => window.__dl.slice());
  ok(names.some(x => /^luminacycle-readings-\d{4}-\d\d-\d\d\.csv$/.test(x)), 'file name ' + names.join('|'));
  ok(/Systolic \(mmHg\)/.test(csv) && /128,82,74/.test(csv) && /Resting/.test(csv) && csv.trim().split(/\r?\n/).length === 5, 'readings CSV has the 4 readings');
  ok(!/hot|flush|mood|low|menopause|Asha|period|flow|sex/i.test(csv.replace(/Time of day|Low/g, '')), 'readings CSV has no women’s-health data and no name');
  await page.locator('[data-a=rxReport]').click(); await page.waitForTimeout(700);
  const frame = page.frameLocator('#repf'); const rep = await frame.locator('body').innerText();
  ok(/Home readings/.test(rep) && /Plan from Dr Rao/.test(rep) && /3 times a day/.test(rep) && /185/.test(rep) && !/Asha/.test(rep) && !/hot flush|mood|menopause/i.test(rep), 'report: readings, plan line, no name, no women’s-health data');
  await close(); await close();
  const wcsv = await page.evaluate(() => window.__LC.IO.csvDays(window.__LC.Store.active()));
  ok(/hot|flush|mood/i.test(wcsv) && !/Systolic|128|185|mmHg/.test(wcsv), 'women’s-health CSV has the menopause log and none of the readings');

  /* alarms (.ics) */
  await tab('health'); await page.locator('[data-a=planAlarms]').first().click(); await page.waitForTimeout(300);
  ok(/lock screen/.test(await page.locator('.dlg').innerText()), 'alarm dialog warns the text shows on the lock screen');
  await page.locator('.dlg input[data-f=t]').fill('Take my reading'); await dlgOk();
  const ics = await page.evaluate(async () => { const b = window.__blobs[window.__blobs.length - 1]; return b ? await b.text() : ''; });
  ok(/SUMMARY:Take my reading/.test(ics) && (ics.match(/BEGIN:VEVENT/g) || []).length === 3 && /RRULE:FREQ=DAILY;COUNT=182/.test(ics) && /DTSTART:\d{8}T080000/.test(ics), 'three repeating alarms, custom text');

  /* layout and accessible names on the narrowest phones */
  const noName = () => page.evaluate(() => [...document.querySelectorAll('#view button, #view input, #view select, .sheet-wrap button, .sheet-wrap input, .sheet-wrap select, .sheet-wrap textarea')].filter(e => { if (e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return false; const lab = e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].innerText) || e.innerText || e.getAttribute('title') || e.placeholder; return !(lab || '').trim(); }).map(e => e.outerHTML.slice(0, 80)));
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  for (const w of [320, 360]) {
    await page.setViewportSize({ width: w, height: 700 }); await page.waitForTimeout(150);
    await tab('health'); ok((await wide()) <= 0, 'Health tab fits ' + w + ' px'); ok((await noName()).length === 0, 'Health tab: every control has a name ' + JSON.stringify(await noName()));
    await tab('today'); ok((await wide()) <= 0, 'Today with plan fits ' + w + ' px');
    const navR = await page.evaluate(() => Math.max(...[...document.querySelectorAll('#nav > *')].map(b => b.getBoundingClientRect().right))); ok(navR <= w + 0.5, 'six-slot navigation fits ' + w + ' px (' + Math.round(navR) + ')');
    const navTxt = await page.evaluate(() => [...document.querySelectorAll('#nav .nav-b small')].every(s => s.scrollWidth <= s.parentElement.clientWidth + 1)); ok(navTxt, 'tab labels are not cut off at ' + w + ' px');
    await page.evaluate(() => window.__LC.A.openReadings({ dataset: { k: 'bp' } })); await page.waitForTimeout(350); ok((await wide()) <= 0, 'readings sheet fits ' + w + ' px'); ok((await noName()).length === 0, 'readings sheet names ' + JSON.stringify(await noName())); await close();
    await page.evaluate(() => window.__LC.A.planEdit({ dataset: { id: window.__LC.Store.active().plans[0].id } })); await page.waitForTimeout(350); ok((await wide()) <= 0, 'plan form fits ' + w + ' px'); ok((await noName()).length === 0, 'plan form names ' + JSON.stringify(await noName())); await close();
    await page.evaluate(() => window.__LC.A.openReadingsExport()); await page.waitForTimeout(350); ok((await wide()) <= 0, 'export sheet fits ' + w + ' px'); ok((await noName()).length === 0, 'export sheet names ' + JSON.stringify(await noName())); await close();
  }
  await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(150); await tab('health');

  /* edit and pause the plan, delete it */
  await page.locator('[data-a=planEdit]').first().click(); await page.waitForTimeout(350);
  ok((await sheet('[data-dk=ah]').inputValue()) === '130' && (await sheet('[data-dk=pl]').inputValue()) === '50', 'plan edit shows the saved limits');
  await sheet('[data-a=drV][data-dk=per][data-v="2"]').click(); await page.waitForTimeout(150);
  ok(await sheet('[data-dk=t2]').count() === 0 && (await sheet('[data-dk=t1]').inputValue()) === '20:00', 'two a day → 8 AM and 8 PM');
  await page.locator('[data-a=drSave]').click(); await page.waitForTimeout(300); p = await P(); ok(p.plans[0].per === 2 && p.plans[0].at.join() === '08:00,20:00', 'plan changed to twice a day');
  await page.locator('[data-a=planEdit]').first().click(); await page.waitForTimeout(300); await page.locator('[data-a=drDel]').click(); await page.waitForTimeout(250); await dlgOk(); await page.waitForTimeout(300);
  p = await P(); ok(p.plans.length === 0 && p.vit.length === 4, 'plan deleted, readings kept');

  /* a second person: no plan → nothing on Today; More row; sugar plan with a limit */
  await tab('more'); ok(/My readings/.test(await page.locator('#view').innerText()) && /Cycle & health report/.test(await page.locator('#view').innerText()), 'More has My readings and the renamed report');
  await page.evaluate(() => window.__LC.A.openData()); await page.waitForTimeout(300);
  const dt = await page.locator('.sheet-body').innerText(); ok(/Readings for my doctor/.test(dt) && /women’s health log/.test(dt) && /never in it/.test(dt), 'Data sheet separates the two exports');
  await page.locator('[data-a=expCsvDays]').click(); await page.waitForTimeout(250);
  ok(/never included/.test(await page.locator('.dlg').innerText()) && await page.locator('.dlg select[data-f=i]').count() === 1 && (await page.locator('.dlg select[data-f=i]').inputValue()) === '0', 'health-log export says readings are never included and leaves intimacy out by default');
  await dlgOk(); ok((await page.evaluate(() => window.__dl.slice())).some(x => /^luminacycle-health-log-\d{4}-\d\d-\d\d\.csv$/.test(x)), 'health-log file saved');
  await close();
  await tab('today'); ok(await page.locator('.rd-card').count() === 0, 'no plan, no card');

  ok(errors.filter(e => !/accounts.google|agent-proxy|Failed to load resource/.test(e)).length === 0, 'no console errors ' + JSON.stringify(errors.slice(0, 3)));
  await browser.close();
  console.log(bad ? bad + ' FAILED of ' + n : 'V42 ALL OK (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 4).join(' | ')); process.exit(1); });
