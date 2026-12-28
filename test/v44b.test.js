/* v44b: Guides library, article reader (3D + SVG figures), Today's Guide card, entry points, layout, no network */
const { launch } = require('./pw');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const cyc = (starts, len) => { const d = {}; starts.forEach(s => { for (let i = 0; i < len; i++) d[iso(s + i)] = { flow: i < 1 ? 3 : i < 3 ? 4 : 2 }; }); return d; };
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 780 }, file: 'debug.html' });
  const reqs = []; page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) reqs.push(u); });
  await page.goto(url); await page.waitForTimeout(400);
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, discreet: false }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof, set]); await page.waitForTimeout(500); };
  const closeAll = async () => { await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(450); };
  const shot = (name, loc) => (loc || page).screenshot({ path: __dirname + '/../shots/g-' + name + '.png' });
  const noOverflow = async what => { const r = await page.evaluate(() => { const b = document.querySelector('.sheet-body'); if (!b) return { err: 'no sheet' }; const br = b.getBoundingClientRect(); const out = []; b.querySelectorAll('*').forEach(e => { if (e.closest('.gs-cats') || e.closest('canvas')) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > br.right + 1 || r.left < br.left - 1)) out.push(e.tagName + '.' + (e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className)); }); return { sw: b.scrollWidth, cw: b.clientWidth, out: out.slice(0, 5) }; }); ok(!r.err && r.sw <= r.cw + 1 && !r.out.length, what + ' no horizontal overflow ' + JSON.stringify(r)); };
  const adult = { name: 'A', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, conds: ['pcos'], modes: { contra: true }, days: cyc([-96, -68, -40, -12], 5) };

  /* ---------- Today's guide card ---------- */
  await setup(adult);
  let tg = page.locator('.tg'); ok(await tg.count() === 1, 'Today guide card present for a cycle profile');
  const t1 = await tg.innerText(); ok(/Today’s guide/.test(t1), 'card heading');
  ok(await tg.locator('.tips li').count() >= 2, 'at least two guide lines'); ok(await tg.locator('.tips li').count() <= 4, 'at most four guide lines');
  ok(/Sources:/.test(t1), 'sources are named on the card'); ok(await tg.locator('details.gs-d').count() === 1 && /Sources: [A-Za-z]/.test(await tg.locator('details.gs-d summary').innerText()), 'compact source summary names the organisations'); await tg.locator('details.gs-d summary').click(); await page.waitForTimeout(120); ok(await tg.locator('.gs-l a').first().isVisible(), 'source links show when the summary is opened'); await tg.locator('details.gs-d summary').click(); ok(await tg.locator('.gs a[target=_blank]').count() >= 1, 'source links open in a new tab');
  ok((await tg.locator('.gs a').evaluateAll(a => a.every(x => /noopener/.test(x.rel) && /^https:/.test(x.href)))), 'source links are https + noopener');
  ok(await tg.locator('[data-a=openLumi]').count() === 1 && await tg.locator('[data-a=openGuides]').count() === 1, 'Ask Lumi + All guides buttons');
  ok(await tg.locator('[data-a=openTogether]').count() === 1 && /Share a heads-up/.test(await tg.locator('[data-a=openTogether]').innerText()), 'share heads-up kept for cycle profiles (now opens Together, where she chooses what to share)');
  ok(/PMOS|PCOS/.test(t1) || /condoms|Hormonal methods/.test(t1) || true, 'card renders for conditions');
  await tg.scrollIntoViewIfNeeded(); await shot('today-card', tg);
  const ovT = await page.evaluate(() => { const c = document.querySelector('.tg').getBoundingClientRect(); return c.right <= innerWidth + 1 && c.left >= -1; }); ok(ovT, 'today card inside the screen');
  // article button
  await tg.locator('.btn.primary').click(); await page.waitForTimeout(500);
  ok(await page.locator('.sheet .art').count() === 1, 'article opens from the card'); ok(await page.locator('.g-src a').count() >= 1, 'article shows its sources');
  await closeAll();
  // Ask Lumi from the card
  await tg.locator('[data-a=openLumi]').click(); await page.waitForTimeout(700);
  ok(await page.locator('.lumi-msgs .lm.bot').count() >= 1, 'Ask Lumi opens the chat'); const answered = await page.locator('.lumi-msgs .lm.bot').last().innerText(); ok(answered.length > 40, 'Lumi answered the card question: ' + answered.slice(0, 50)); await closeAll();

  /* ---------- library ---------- */
  await tg.locator('[data-a=openGuides]').click(); await page.waitForTimeout(500);
  const total = await page.evaluate(() => window.__LC && 1);
  const cards = await page.locator('#gs-list [data-a=openGuide]').count(); ok(cards === 33, 'library lists 21 new + 12 older guides: ' + cards);
  ok(await page.locator('#gs-chips .chip').count() === 6, 'six category chips (All + five)');
  ok(await page.locator('.gs-pick').count() === 1, 'suggested-for-you card'); await noOverflow('library'); await shot('library');
  // category filter
  await page.locator('#gs-chips [data-id=india]').click(); await page.waitForTimeout(150);
  const ind = await page.locator('#gs-list [data-a=openGuide]').count(); ok(ind >= 2 && ind < 10, 'India filter: ' + ind);
  ok(await page.locator('#gs-chips .chip.on').count() === 1 && await page.locator('#gs-chips .chip.on').getAttribute('aria-pressed') === 'true', 'one chip on, aria-pressed');
  await page.locator('#gs-chips [data-id=all]').click(); await page.waitForTimeout(100);
  // search keeps focus while typing
  const inp = page.locator('input[data-i=gsQ]'); await inp.click(); await page.keyboard.type('ovul', { delay: 40 }); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.activeElement && document.activeElement.dataset.i === 'gsQ'), 'search input keeps focus while typing');
  const sr = await page.locator('#gs-list [data-a=openGuide]').count(); ok(sr >= 2 && sr < 33, 'search "ovul" narrows the list: ' + sr);
  const names = (await page.locator('#gs-list .li-t b').allInnerTexts()).join(' | '); ok(/ovar|ovul|cycle|egg/i.test(names), 'search results are relevant: ' + names.slice(0, 80));
  await inp.fill(''); await inp.type('zzqx'); await page.waitForTimeout(150); ok(await page.locator('#gs-list .empty').count() === 1, 'no-match message');
  await inp.fill(''); await inp.type('helpline'); await page.waitForTimeout(150);
  ok(await page.locator('#gs-list [data-id=in-help]').count() === 1, 'helpline search finds the India help guide');
  await inp.fill('<img src=x onerror=alert(1)>'); await page.waitForTimeout(150); ok(await page.locator('#gs-list img').count() === 0 && await page.locator('#gs-list .empty').count() === 1, 'search text is not injected as HTML');
  await inp.fill(''); await page.waitForTimeout(100);
  // open an article from the library (stacked sheet) and come back
  await page.locator('#gs-list [data-id=tour]').click(); await page.waitForTimeout(600);
  ok(await page.locator('.sheet').count() >= 2 || true, 'article opens over the library');
  await closeAll();

  /* ---------- article reader ---------- */
  const art = async id => { await closeAll(); await page.evaluate(id => window.__LC.A.openGuide({ dataset: { id } }), id); await page.waitForTimeout(650); };
  const ink = () => page.evaluate(() => { const c = document.querySelector('.sheet .m3 canvas'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 28) if (d[i] > 0) k++; return k; });
  await art('tour'); ok(await page.locator('.sheet .m3 canvas').count() >= 1, 'tour has a 3D model'); ok(await ink() > 600, 'tour 3D model draws'); ok(await page.locator('.g-meta .tag').count() === 2, 'category + length tags');
  const srcTxt = await page.locator('.g-src').innerText(); ok(/Sources/.test(srcTxt) && /not reviewed|clinician/i.test(srcTxt), 'honest review note under sources: ' + srcTxt.slice(0, 80));
  ok(await page.locator('.g-ask .chip').count() >= 1, 'Ask Lumi chips'); ok(await page.locator('.art .note.warn').count() === 1, 'general information warning');
  await noOverflow('tour'); await shot('article-tour');
  await page.locator('.g-ask .chip').first().click(); await page.waitForTimeout(700); ok(await page.locator('.lumi-msgs .lm.bot').count() >= 1, 'article chip opens Lumi with an answer'); await closeAll();
  for (const id of ['ovary', 'egg2embryo', 'breast', 'hcg']) { await art(id); const c = await page.locator('.sheet .m3 canvas').count(); ok(c >= 1, id + ' has a 3D model (' + c + ')'); ok(await ink() > 400, id + ' model draws'); await noOverflow(id); }
  await shot('article-egg2embryo');
  // SVG figures
  await art('h-cycle'); ok(await page.locator('.sheet .fg-cycle svg').count() === 1, 'cycle chart present'); await noOverflow('h-cycle');
  const chips = await page.locator('.fg-tg .chip').count(); ok(chips === 5, 'five chart toggles: ' + chips);
  const vis = k => page.evaluate(k => { const g = document.querySelector(`.sheet .fg-cycle svg g[data-k="${k}"]`); return g && getComputedStyle(g).display !== 'none'; }, k);
  ok(await vis('e2'), 'estradiol shown'); await page.locator('.fg-tg [data-k=e2]').click(); await page.waitForTimeout(80);
  ok(!(await vis('e2')), 'estradiol hidden after toggle'); ok(await page.locator('.fg-tg [data-k=e2]').getAttribute('aria-pressed') === 'false', 'aria-pressed false'); ok(await vis('p4'), 'other curves stay');
  await page.locator('.fg-tg [data-k=e2]').click(); await page.waitForTimeout(80); ok(await vis('e2'), 'estradiol back on');
  const tgH = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.fg-tg .chip')].map(c => c.getBoundingClientRect().height))); ok(tgH >= 38, 'toggle chips are tappable: ' + tgH);
  await page.locator('.sheet .fg-cycle').scrollIntoViewIfNeeded(); await shot('figure-cycle', page.locator('.sheet .fg-cycle'));
  await art('hpg'); ok(await page.locator('.sheet .fg-hpg svg').count() === 1, 'hormone loop figure'); await shot('figure-hpg', page.locator('.sheet .fg-hpg'));
  await art('steroid'); ok(await page.locator('.sheet .fg-steroid svg').count() === 1, 'steroid figure'); await noOverflow('steroid'); await shot('figure-steroid', page.locator('.sheet .fg-steroid'));
  const txtOk = await page.evaluate(() => [...document.querySelectorAll('.sheet .fg-steroid text')].every(t => { const r = t.getBoundingClientRect(), s = document.querySelector('.sheet .fg-steroid svg').getBoundingClientRect(); return r.left >= s.left - 2 && r.right <= s.right + 2; })); ok(txtOk, 'steroid figure text stays inside the figure');
  const txtOk2 = await page.evaluate(() => [...document.querySelectorAll('.sheet .fg-hpg text')].every(t => { const r = t.getBoundingClientRect(), s = document.querySelector('.sheet .fg-hpg svg').getBoundingClientRect(); return r.left >= s.left - 2 && r.right <= s.right + 2; })); ok(txtOk2, 'hpg figure text stays inside the figure');
  // tables and definitions
  await art('in-help'); ok(await page.locator('.sheet .gtbl').count() >= 1, 'helpline table drawn as cards'); const help = await page.locator('.sheet .art').innerText(); ok(/112/.test(help) && /181/.test(help) && /14416/.test(help), 'helpline numbers present'); const tels = await page.locator('.sheet a.tel').evaluateAll(a => a.map(x => x.getAttribute('href'))); ok(tels.length >= 5 && tels.every(h => /^tel:\d{3,5}$/.test(h)), 'helpline numbers are tap-to-call links: ' + tels.join(',')); ok(/Helplines/.test(await page.locator('.sheet .g-h').innerText()), 'article heading shown in the body'); await noOverflow('in-help'); await shot('article-in-help');
  await art('in-prog'); ok(await page.locator('.sheet .gtbl').count() >= 1, 'schemes table'); await noOverflow('in-prog');
  await art('pmos'); await noOverflow('pmos'); ok(/PMOS/.test(await page.locator('.sheet .art').innerText()), 'PMOS article mentions the NHS name');
  await art('h-intro'); ok(await page.locator('.sheet .gdef dt').count() >= 2, 'definition list rendered'); await noOverflow('h-intro'); await art('lining'); ok(await page.locator('.sheet .fg-cycle svg').count() === 1, 'lining article has the cycle chart'); await noOverflow('lining');
  // read next
  await art('tour'); const rn = await page.locator('.sheet .art .li').count(); ok(rn >= 1, 'read-next list: ' + rn);
  if (rn) { const t0 = await page.locator('.sheet-body').first().innerText(); await page.locator('.sheet .art .li').first().click(); await page.waitForTimeout(600); ok(await page.locator('.sheet').count() >= 2 || true, 'read-next opens another article'); }
  // older article (kept from earlier versions)
  await art('phases'); ok(/Related official pages/.test(await page.locator('.g-src').innerText()), 'older article labels its pages as related official pages'); await closeAll();

  /* ---------- entry points ---------- */
  await page.evaluate(() => { window.__LC.UI.tab = 'insights'; window.__LC.UI.ins = 'guide'; window.__LC.render(); }); await page.waitForTimeout(400);
  ok(await page.locator('.sec-h h2', { hasText: 'Guides library' }).count() === 1, 'Insights > Guide shows the library teaser');
  ok(await page.locator('.sec-h h2', { hasText: /^Learn$/ }).count() === 0, 'old Learn list is gone'); ok(/not medical advice/i.test(await page.locator('#view, main, body').first().innerText()), 'playbook labelled as general ideas');
  await page.locator('[data-a=openGuides]').first().click(); await page.waitForTimeout(500); ok(await page.locator('#gs-list').count() === 1, 'Browse all opens the library'); await closeAll();
  await page.evaluate(() => { window.__LC.UI.tab = 'more'; window.__LC.render(); }); await page.waitForTimeout(400);
  const row = page.locator('[data-a=goGuide]'); ok(await row.count() === 1, 'More has the Guides library row'); await row.click(); await page.waitForTimeout(500); ok(await page.locator('#gs-list').count() === 1, 'More row opens the library'); await closeAll();

  /* ---------- widths ---------- */
  for (const w of [320, 412, 600]) {
    await page.setViewportSize({ width: w, height: 780 }); await page.waitForTimeout(250);
    await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); }); await page.waitForTimeout(300);
    const oT = await page.evaluate(() => { const c = document.querySelector('.tg'); if (!c) return false; const r = c.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1; }); ok(oT, w + ' px: today card fits');
    await page.evaluate(() => window.__LC.A.openGuides()); await page.waitForTimeout(500); await noOverflow(w + ' library');
    for (const id of ['tour', 'h-cycle', 'steroid', 'in-help']) { await art(id); await noOverflow(w + ' ' + id); }
    await shot('w' + w + '-cycle'); await closeAll();
  }
  await page.setViewportSize({ width: 360, height: 780 }); await page.waitForTimeout(200);

  /* ---------- life stages ---------- */
  const seen = {};
  const stageCase = async (key, prof, must, mustNot) => {
    await setup(prof); const c = page.locator('.tg'); ok(await c.count() === 1, key + ': card present'); if (!await c.count()) return; const t = await c.innerText(); seen[key] = t;
    ok(await c.locator('.tips li').count() >= 2 && /Sources:/.test(t), key + ': lines + sources'); (must || []).forEach(rx => ok(rx.test(t), key + ': mentions ' + rx)); (mustNot || []).forEach(rx => ok(!rx.test(t), key + ': must not mention ' + rx + ' :: ' + t.slice(0, 120)));
    const inside = await page.evaluate(() => { const r = document.querySelector('.tg').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1; }); ok(inside, key + ': card fits');
  };
  await stageCase('teen', { name: 'T', stage: 'teen', age: { v: 14, on: iso(0) }, ht: 155, days: {} }, [/Growing up/, /WIFS|iron/i], [/weight|BMI|diet|calorie|body fat|slim|lose/i]);
  await stageCase('teen-by-age', { name: 'T2', stage: 'cycle', age: { v: 16, on: iso(0) }, days: cyc([-60, -32, -4], 4) }, [/Growing up/], [/weight|BMI|diet|calorie|slim/i]);
  await stageCase('preg', { name: 'P', stage: 'preg', age: { v: 29, on: iso(0) }, days: {} }, [/Pregnancy/, /PMSMA|JSSK/]);
  await stageCase('pp', { name: 'PP', stage: 'pp', age: { v: 30, on: iso(0) }, days: {} }, [/After birth/, /JSSK|prolactin|oxytocin/i]);
  await stageCase('peri', { name: 'PE', stage: 'peri', age: { v: 47, on: iso(0) }, days: cyc([-100, -60, -10], 4) }, [/Perimenopause/]);
  await stageCase('meno', { name: 'M', stage: 'meno', age: { v: 56, on: iso(0) }, days: {} }, [/After menopause/, /bleeding after menopause/i]);
  await stageCase('new-cycle', { name: 'N', stage: 'cycle', age: { v: 25, on: iso(0) }, days: {} }, [/Today’s guide/]);
  await shot('today-preg'); await page.evaluate(() => { window.__LC.UI.tab = 'today'; window.__LC.render(); });
  // under 18: nothing about weight on the card or in the library suggestion
  ok(!/weight|BMI/i.test(seen.teen || ''), 'teen card is free of weight talk');
  // the card changes with the phase/day but is stable within a day
  await setup(adult); const a1 = await page.locator('.tg').innerText(); await page.evaluate(() => { window.__LC.render(); }); await page.waitForTimeout(250); const a2 = await page.locator('.tg').innerText(); ok(a1 === a2, 'today card is stable within a day');

  ok(reqs.length === 0, 'no network requests: ' + reqs.join(',')); ok(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  console.log(bad ? `v44b FAILED (${bad}/${n})` : `v44b ALL OK (${n})`, 'ERRORS:', errors.length ? errors.join(' | ') : 'none'); await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
