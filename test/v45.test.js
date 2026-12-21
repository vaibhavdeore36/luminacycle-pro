/* v45: languages and countries — Hindi / Marathi switch, health text stays English, imported packs (right-to-left, bad files, unsafe names),
   pack export, device language, country help numbers (India / UK / US / other), India-only guides, layout, no network */
const { launch } = require('./pw'); const fs = require('fs');
let bad = 0, n = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const cyc = (starts, len) => { const d = {}; starts.forEach(s => { for (let i = 0; i < len; i++) d[iso(s + i)] = { flow: i < 1 ? 3 : i < 3 ? 4 : 2 }; }); return d; };
const DEV = /[\u0900-\u097F]/, ARAB = /[\u0600-\u06FF]/;
(async () => {
  const { browser, page, errors, url } = await launch({ viewport: { width: 360, height: 780 }, file: 'debug.html' });
  const reqs = []; page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) reqs.push(u); });
  await page.goto(url); await page.waitForTimeout(400);
  const adult = { name: 'Asha', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, days: cyc([-96, -68, -40, -12], 5) };
  const preg = { name: 'Asha', stage: 'preg', age: { v: 29, on: iso(0) }, preg: { due: iso(120) }, days: {} };
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, discreet: false }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof, set]); await page.waitForTimeout(500); };
  const closeAll = async () => { await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(450); };
  const go = async tab => { await page.evaluate(t => { window.__LC.UI.tab = t; window.__LC.render(); }, tab); await page.waitForTimeout(350); };
  const openLang = async () => { await go('more'); await page.locator('[data-a=openLang]').click(); await page.waitForTimeout(500); };
  const pick = async v => { await page.locator(`[data-a=setLang][data-v="${v}"]`).click({ force: true }); await page.waitForTimeout(700); };
  const html = () => page.evaluate(() => document.documentElement.lang + '/' + document.documentElement.dir + '/' + window.__LC.I18N.cur());
  const toastText = async () => (await page.locator('#toast').innerText()).trim();
  const tabs = () => page.evaluate(() => [...document.querySelectorAll('nav button')].map(b => b.innerText.trim()).filter(Boolean));
  const leaks = () => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.getElementById('app') || document.body, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) { const t = x.nodeValue.trim(); if (t.length > 2 && /[A-Za-z]{3}/.test(t) && !/[\u0900-\u097F\u0600-\u06FF]/.test(t) && !x.parentElement.closest('script,style,svg,.art,.tips,.lumi-msgs,[data-nt],[style*="system-ui"]')) out.push(t.slice(0, 70)); } return out; });
  const overflow = () => page.evaluate(() => { const W = innerWidth, out = []; document.querySelectorAll('#app *, .sheet *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 2 || r.left < -2)) { let p = e, sc = false; while ((p = p.parentElement) && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { sc = true; break; } } if (!sc) out.push((e.className || e.tagName) + ':' + (e.innerText || '').slice(0, 20)); } }); return out.slice(0, 4); });
  const ask = async q => { const inp = page.locator('.sheet input[type=text], .sheet input:not([type]), .sheet textarea').last(); await inp.fill(q); await inp.press('Enter'); await page.waitForTimeout(900); return (await page.locator('.lumi-msgs .lm.bot').last().innerText()); };
  const importJson = async (text, name) => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-a=packImport]').click()]); await fc.setFiles({ name: name || 'pack.json', mimeType: 'application/json', buffer: Buffer.isBuffer(text) ? text : Buffer.from(text) }); await page.waitForTimeout(500); };
  const shot = name => page.screenshot({ path: __dirname + '/../shots/v45-' + name + '.png' });

  /* ---------- English baseline and the language sheet ---------- */
  await setup(adult);
  ok(await html() === 'en/ltr/en', 'starts in English: ' + await html());
  const eng0 = await page.evaluate(() => document.getElementById('app').innerText);
  await go('more'); ok(/English · India/.test(await page.locator('[data-a=openLang]').innerText()), 'More row shows the language and country: ' + (await page.locator('[data-a=openLang]').innerText()).replace(/\n/g, ' | '));
  await page.locator('[data-a=openLang]').click(); await page.waitForTimeout(500);
  ok(/Language & region/.test(await page.locator('.sheet .sheet-t').last().innerText()), 'sheet title');
  ok(await page.locator('[data-a=setLang]').count() === 24, 'Same as my phone + English + 22 languages: ' + await page.locator('[data-a=setLang]').count());
  ok(await page.locator('[data-a=setCC]').count() === 4 && await page.locator('[data-a=setCC][data-v=IN]').getAttribute('aria-checked') === 'true', 'four countries, India selected');
  const row = v => page.locator(`[data-a=setLang][data-v="${v}"]`).innerText();
  ok(/Complete/.test(await row('en')) && /Beta/.test(await row('hi')) && /Beta/.test(await row('mr')) && /Not translated yet/.test(await row('ta')), 'status tags: ' + [await row('hi'), await row('ta')].join(' || ').replace(/\n/g, ' '));
  const sheetTxt = await page.locator('.sheet').last().innerText();
  ok(!/Reviewed/.test(sheetTxt.replace(/Reviewed by/g, '')) && /not been checked by a native speaker/.test(sheetTxt) && /Health guides and Lumi’s answers stay in English/.test(sheetTxt), 'honest wording: nothing is shown as reviewed; guides and Lumi stay English');
  ok(await page.locator('#packLang option').count() === 22 && await page.locator('#packLang').inputValue() === 'as', 'pack language picker lists 22 languages (first untranslated selected): ' + await page.locator('#packLang').inputValue());
  await pick('as'); ok(/There is no Assamese translation yet/.test(await toastText()) && await html() === 'en/ltr/en' && await page.locator('#packLang').inputValue() === 'as', 'tapping an untranslated language explains and preselects it for a pack file: ' + await toastText());

  /* ---------- Hindi ---------- */
  await pick('hi');
  ok(await html() === 'hi/ltr/hi', 'html lang is hi: ' + await html());
  ok(await page.locator('[data-a=setLang][data-v=hi]').getAttribute('aria-checked') === 'true', 'Hindi is selected');
  ok(DEV.test(await page.locator('.sheet .sheet-t').last().innerText()), 'the open sheet is translated at once: ' + await page.locator('.sheet .sheet-t').last().innerText());
  ok(/बीटा/.test(await row('hi')) && /अभी अनुवाद नहीं हुआ/.test(await row('ta')), 'tags are translated: ' + (await row('ta')).replace(/\n/g, ' '));
  await closeAll();
  const tb = await tabs(); ok(tb.length === 5 && tb.every(t => DEV.test(t)), 'bottom navigation in Hindi: ' + tb.join(','));
  const ml = await leaks(); const mlx = ml.filter(t => !/^(LuminaCycle Pro|Asha|[A-Z]{2,5}|Lumi)$/.test(t)); ok(mlx.length <= 2, 'More screen has almost no English left: ' + mlx.join(' | '));
  ok(/हिन्दी · भारत/.test(await page.locator('[data-a=openLang]').innerText()), 'More row in Hindi: ' + (await page.locator('[data-a=openLang]').innerText()).replace(/\n/g, ' | '));
  await go('today');
  const tt = await page.evaluate(() => document.getElementById('app').innerText);
  ok(/सुप्रभात|शुभ दोपहर|शुभ संध्या|शुभ रात्रि/.test(tt) && /Asha/.test(tt), 'greeting in Hindi keeps the name: ' + tt.slice(0, 60).replace(/\n/g, ' | '));
  ok(DEV.test(await page.locator('.tg').first().locator('h3, h2, .tg-h').first().innerText().catch(() => '')), 'Today’s guide heading is translated');
  const tips = await page.locator('.tg .tips li').allInnerTexts(); ok(tips.length >= 2 && tips.every(t => !DEV.test(t)), 'the health lines on the card stay English: ' + tips.join(' // ').slice(0, 90));
  ok(/Lumi आपके लॉग के आधार पर/.test(tt), 'the disclaimer under the Today screen is translated');
  const tl = (await leaks()).filter(t => !/^(LuminaCycle Pro|Asha|[A-Z]{2,5}|Lumi)$/.test(t) && t.split(' ').length <= 3); ok(tl.length <= 4, 'few short English labels left on Today: ' + tl.join(' | '));
  await go('calendar'); const cal = await page.evaluate(() => document.getElementById('app').innerText);
  const mon = await page.evaluate(() => new Intl.DateTimeFormat('hi-IN-u-nu-latn', { month: 'long' }).format(new Date()));
  ok(cal.includes(mon), 'calendar month name in Hindi (' + mon + ')'); ok(await page.locator('.cal-wd span, .wd span').first().innerText().then(t => DEV.test(t), () => false) || DEV.test(cal.split('\n').slice(0, 25).join('')), 'weekday letters in Hindi');
  await closeAll();
  await page.evaluate(() => window.__LC.openDay(new Date().toISOString().slice(0, 10))); await page.waitForTimeout(600);
  const logChips = await page.locator('.sheet .chip').allInnerTexts(); const logDev = logChips.filter(t => DEV.test(t)).length;
  ok(logChips.length > 20 && logDev / logChips.length >= 0.6, 'log sheet chips are mostly translated: ' + logDev + '/' + logChips.length + ' · English: ' + logChips.filter(t => !DEV.test(t)).slice(0, 12).join(','));
  ok(await overflow().then(o => o.length === 0), 'log sheet fits in Hindi'); await closeAll();
  await page.evaluate(() => window.__LC.toast('Profile deleted')); await page.waitForTimeout(150); ok(await toastText() === 'प्रोफ़ाइल हटा दी गई', 'a toast shown later is translated: ' + await toastText());
  await page.evaluate(() => window.__LC.A.openGuide({ dataset: { id: 'tour' } })); await page.waitForTimeout(700);
  const art = await page.locator('.sheet .g-txt').first().innerText(); ok(art.length > 400 && !DEV.test(art), 'a guide article stays in English (health content)'); ok(DEV.test(await page.locator('.sheet .g-ask b, .sheet .art .note.warn').first().innerText()) || DEV.test(await page.locator('.sheet .art .note.warn').innerText()), 'the general-information warning under the guide is translated');
  ok(DEV.test(await page.locator('.sheet .g-src').first().innerText()), 'the Sources heading around it is translated: ' + (await page.locator('.sheet .g-src').first().innerText()).slice(0, 40).replace(/\n/g, ' ')); await closeAll();
  await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(700);
  const lt = await page.locator('.sheet').last().innerText(); ok(/मैं डॉक्टर नहीं हूँ/.test(lt) && /Lumi के जवाब अंग्रेज़ी में हैं/.test(lt) && !/Lumi भारत के लिए/.test(lt), 'Lumi’s disclaimers are translated (India profile): ' + lt.slice(0, 60).replace(/\n/g, ' '));
  ok(!/I am not a doctor|Hi, I am Lumi/.test(lt), 'no English greeting left in the Lumi panel');
  const ans = await ask('What is a normal cycle length?'); ok(ans.length > 60 && !DEV.test(ans), 'Lumi’s answer stays in English: ' + ans.slice(0, 50).replace(/\n/g, ' ')); await shot('lumi-hi'); await closeAll();
  for (const w of [320, 360, 412]) { await page.setViewportSize({ width: w, height: 780 }); for (const t of ['today', 'calendar', 'insights', 'health', 'more']) { await go(t); const o = await overflow(); ok(o.length === 0, `Hindi ${t} fits at ${w}px: ${o.join(' | ')}`); } }
  await page.setViewportSize({ width: 360, height: 780 }); await go('more'); await shot('more-hi'); await go('today'); await shot('today-hi');

  /* ---------- back to English ---------- */
  await openLang(); await pick('en'); ok(await html() === 'en/ltr/en', 'English again'); await closeAll(); await go('today');
  const eng1 = await page.evaluate(() => document.getElementById('app').innerText); ok(eng0 === eng1, 'switching back restores every English word' + (eng0 === eng1 ? '' : ' (differs)'));
  ok((await tabs()).join() === 'Today,Calendar,Insights,Health,More', 'English navigation: ' + (await tabs()).join());

  /* ---------- Marathi ---------- */
  await openLang(); await pick('mr'); ok(await html() === 'mr/ltr/mr', 'Marathi: ' + await html()); await closeAll();
  const tbm = await tabs(); ok(tbm.length === 5 && tbm.every(t => DEV.test(t)) && tbm[0] === 'आज', 'Marathi navigation: ' + tbm.join(','));
  await go('calendar'); const monm = await page.evaluate(() => new Intl.DateTimeFormat('mr-IN-u-nu-latn', { month: 'long' }).format(new Date())); ok((await page.evaluate(() => document.getElementById('app').innerText)).includes(monm), 'calendar month in Marathi (' + monm + ')');
  await go('today'); const mt = await page.evaluate(() => document.getElementById('app').innerText); ok(/शुभ (प्रभात|दुपार|संध्या|रात्री), Asha/.test(mt), 'Marathi greeting: ' + mt.slice(0, 40).replace(/\n/g, ' | '));
  await openLang(); ok(/Beta|बीटा/.test(await row('mr')) && /अजून भाषांतर नाही/.test(await row('as')), 'Marathi sheet tags: ' + (await row('as')).replace(/\n/g, ' '));
  const mrSheet = await page.locator('.sheet').last().innerText(); ok(/मूळ भाषकाने तपासलेले नाही/.test(mrSheet), 'the honesty note is shown in Marathi');
  await pick('en'); await closeAll();

  /* ---------- imported pack: right-to-left, bad files, unsafe names, export round trip ---------- */
  await openLang();
  const urdu = { format: 'luminacycle-language-pack', version: 1, lang: 'ur', translator: '<img src=x onerror="window.__xss=1">', reviewed: 'clinician', strings: { 'Today': 'آج', 'Calendar': 'کیلنڈر', 'Insights': 'بصیرت', 'Health': 'صحت', 'More': 'مزید', 'Language & region': 'زبان اور علاقہ', 'Language and region': 'زبان اور علاقہ', 'Save': 'محفوظ کریں', 'Cancel': 'منسوخ کریں' } };
  const bads = [['not JSON', Buffer.from('this is { not json')], ['wrong format', Buffer.from(JSON.stringify({ format: 'x', version: 1, lang: 'ur', strings: {} }))], ['English', Buffer.from(JSON.stringify(Object.assign({}, urdu, { lang: 'en' })))], ['too few', Buffer.from(JSON.stringify(Object.assign({}, urdu, { strings: { Today: 'آج' } })))], ['too large', Buffer.alloc(3.2e6, 32)]];
  for (const [what, buf] of bads) { await importJson(buf); const tx = await toastText(); ok(tx.length > 10 && /pack|language|file|few|large|readable/i.test(tx) && !(await page.locator('.dlg').count()), 'bad file refused (' + what + '): ' + tx); }
  ok(await html() === 'en/ltr/en' && !(await page.evaluate(() => window.__LC.I18N.has('ur'))), 'nothing changed after bad files');
  await importJson(JSON.stringify(urdu)); await page.waitForTimeout(300);
  const dlg = await page.locator('.dlg').innerText(); ok(/Use this Urdu pack\?/.test(dlg) && /9 translations/.test(dlg) && /<img/.test(dlg) && /not been checked/.test(dlg), 'the file asks before it is used; the translator name is shown as plain text: ' + dlg.slice(0, 80).replace(/\n/g, ' '));
  ok(await page.locator('.dlg img').count() === 0 && !(await page.evaluate(() => window.__xss)), 'a translator name cannot inject markup or script');
  await page.locator('.dlg .btn.primary').click(); await page.waitForTimeout(900);
  ok(await html() === 'ur/rtl/ur', 'Urdu pack in use, right-to-left: ' + await html());
  ok(await page.evaluate(() => getComputedStyle(document.body).direction) === 'rtl', 'the page direction is right-to-left');
  ok(ARAB.test(await page.locator('.sheet .sheet-t').last().innerText()), 'open sheet title now in Urdu');
  ok(/Added by you/.test(await row('ur')) && !/Reviewed/.test(await row('ur')), 'an added pack is labelled "Added by you", never "Reviewed", even though the file claimed a clinician: ' + (await row('ur')).replace(/\n/g, ' '));
  ok(/Translation by <img/.test(await page.locator('.sheet').last().innerText()), 'the translator line is shown as text');
  await closeAll(); const tbu = await tabs(); ok(tbu[0] === 'آج' && tbu[4] === 'مزید' && tbu[1] === 'کیلنڈر', 'Urdu navigation: ' + tbu.join(','));
  for (const t of ['today', 'calendar', 'more']) { await go(t); const o = await overflow(); ok(o.length === 0, 'right-to-left ' + t + ' fits: ' + o.join(' | ')); } await go('today'); await shot('today-rtl');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lcp_pack_ur') || 'null')); ok(stored && stored.lang === 'ur' && Object.keys(stored.strings).length === 9 && stored.version === 1, 'the pack is kept on this phone only');
  await page.reload(); await page.waitForTimeout(700); ok(await html() === 'ur/rtl/ur', 'the pack and the choice survive a reload: ' + await html());
  await page.evaluate(() => { document.getElementById('ob') && document.getElementById('ob').remove(); window.__LC.Sheet.closeAll(); window.__LC.UI.tab = 'more'; window.__LC.render(); }); await page.waitForTimeout(400);
  await page.locator('[data-a=openLang]').click(); await page.waitForTimeout(500);
  await page.locator('[data-a=packRemove][data-v=ur]').click(); await page.waitForTimeout(300); ok(/Urdu|اردو|Remove/i.test(await page.locator('.dlg h3').innerText()), 'removal asks first'); await page.locator('.dlg .btn.danger').click(); await page.waitForTimeout(900);
  ok(await html() === 'en/ltr/en' && !(await page.evaluate(() => localStorage.getItem('lcp_pack_ur'))), 'removing the pack brings English back and deletes it: ' + await html());
  /* export → fill in → import round trip */
  await page.selectOption('#packLang', 'ta'); const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-a=packExport]').click()]);
  ok(dl.suggestedFilename() === 'luminacycle-language-pack-ta.json', 'file name: ' + dl.suggestedFilename());
  const tpl = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); ok(tpl.format === 'luminacycle-language-pack' && tpl.version === 1 && tpl.lang === 'ta' && tpl.english === 'Tamil' && tpl.dir === 'ltr', 'template header');
  const keys = Object.keys(tpl.strings); ok(keys.length >= 1200 && keys.every(k => tpl.strings[k] === ''), 'template has every key, blank: ' + keys.length); ok(keys.includes('Today') && keys.includes('Good morning, {0}') && keys.includes('{#0} days'), 'template includes phrases and number patterns');
  await importJson(JSON.stringify(tpl)); ok(/fewer than 5/.test(await toastText()), 'a blank pack is refused: ' + await toastText());
  ['Today', 'Calendar', 'Insights', 'Health', 'More', 'Save'].forEach((k, i) => { tpl.strings[k] = 'த' + i; }); tpl.translator = 'Priya'; await importJson(JSON.stringify(tpl));
  ok(/6 translations by Priya/.test(await page.locator('.dlg').innerText()), 'filled pack: 6 translations by Priya'); await page.locator('.dlg .btn.primary').click(); await page.waitForTimeout(900);
  ok(await html() === 'ta/ltr/ta', 'Tamil pack in use'); await closeAll(); ok((await tabs()).join() === 'த0,த1,த2,த3,த4', 'Tamil navigation: ' + (await tabs()).join());
  await openLang(); await page.locator('[data-a=packRemove][data-v=ta]').click(); await page.waitForTimeout(300); await page.locator('.dlg .btn.danger').click(); await page.waitForTimeout(900); ok(await html() === 'en/ltr/en', 'Tamil removed'); await closeAll();
  /* improving a built-in language keeps the rest of it, and removing the improvement restores the built-in pack */
  await openLang(); const hiPack = { format: 'luminacycle-language-pack', version: 1, lang: 'hi', translator: 'Reviewer', strings: { Today: 'आज (परीक्षण)', Calendar: 'कैलेंडर', Insights: 'विश्लेषण', Health: 'सेहत', More: 'और' } }; await importJson(JSON.stringify(hiPack)); await page.locator('.dlg .btn.primary').click(); await page.waitForTimeout(900);
  await closeAll(); const t2 = await tabs(); ok(t2[0] === 'आज (परीक्षण)' && DEV.test(t2[1]), 'an improved Hindi pack is merged with the built-in one: ' + t2.join(','));
  await go('more'); ok((await leaks()).length <= 6, 'the rest of Hindi is still there after improving it');
  await openLang(); await page.locator('[data-a=packRemove][data-v=hi]').click(); await page.waitForTimeout(300); await page.locator('.dlg .btn.danger').click(); await page.waitForTimeout(900);
  ok(await html() === 'hi/ltr/hi' && (await tabs())[0] === 'आज', 'removing the improvement restores the built-in Hindi: ' + (await tabs()).join(',')); await pick('en'); await closeAll();

  /* ---------- countries ---------- */
  await setup(preg);
  const tels = () => page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="tel:"]')].map(a => a.getAttribute('href').replace('tel:', '')))].sort());
  const indiaText = /Tele-?MANAS|14416|1098|\b181\b|\b112\b|Janani|JSSK|PMSMA|Pradhan Mantri/;
  await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(700);
  let lt0 = await page.locator('.sheet').last().innerText(); ok(/Emergency 112/.test(lt0) && /Lumi is written for India/.test(lt0) === false, 'India: Emergency 112, no country note: ' + (lt0.match(/Emergency \d+/) || [])[0]);
  const ans112 = await ask('I have severe chest pain'); ok(/112/.test(ans112), 'India chest pain answer mentions 112'); await closeAll();
  await openLang(); await page.locator('[data-a=setCC][data-v=GB]').click(); await page.waitForTimeout(500);
  const warn = await page.locator('.sheet .note.warn').last().innerText(); ok(/United Kingdom/.test(warn) && /India-only guides are hidden/.test(warn), 'UK note: ' + warn.slice(0, 60)); ok(await page.locator('.sheet .note.warn a[href^="https://www.merseycare.nhs.uk/"]').count() === 1, 'the UK numbers link to the NHS trust page they came from');
  ok(await page.evaluate(() => window.__LC.Store.settings.cc) === 'GB' && /United Kingdom/.test(await page.locator('[data-a=setCC][data-v=GB]').innerText()) && await page.locator('[data-a=setCC][data-v=GB]').getAttribute('aria-checked') === 'true', 'UK selected and saved'); await closeAll();
  await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(700);
  lt0 = await page.locator('.sheet').last().innerText(); ok(/Emergency 999/.test(lt0) && /Lumi is written for India, so laws and schemes/.test(lt0), 'UK Lumi: Emergency 999 and the India note: ' + (lt0.match(/Emergency \d+/) || [])[0]);
  ok(!indiaText.test(lt0), 'no Indian numbers or schemes in the UK Lumi panel: ' + (lt0.match(indiaText) || [])[0]);
  ok(JSON.stringify(await tels()) === JSON.stringify(['999']), 'UK call buttons: ' + await tels());
  const chestGB = await ask('I have severe chest pain'); ok(/999/.test(chestGB) && !/\b112\b/.test(chestGB), 'UK chest pain answer says 999, not 112: ' + chestGB.slice(0, 120).replace(/\n/g, ' '));
  ok(JSON.stringify(await tels()) === JSON.stringify(['999']), 'UK call button on the answer: ' + await tels());
  const sch = await ask('free delivery in government hospital'); ok(!indiaText.test(sch) && /where you live|local health service/i.test(sch), 'UK: the India schemes answer is replaced: ' + sch.slice(0, 120).replace(/\n/g, ' '));
  const hopeGB = await ask('I feel hopeless and want to die'); ok(/116 123|Samaritans/.test(hopeGB) && !/14416|Tele-?MANAS/.test(hopeGB), 'UK crisis answer points to Samaritans: ' + hopeGB.slice(0, 160).replace(/\n/g, ' ')); ok((await tels()).every(t => ['999', '116123', '08001111'].includes(t)) && (await tels()).includes('116123'), 'UK crisis call buttons only use verified numbers: ' + await tels()); await closeAll();
  await page.evaluate(() => window.__LC.A.openGuides()); await page.waitForTimeout(600);
  const cardsGB = await page.locator('#gs-list [data-a=openGuide]').count(), chipsGB = await page.locator('#gs-chips .chip').allInnerTexts(); ok(cardsGB === 31 && chipsGB.length === 5 && !chipsGB.some(c => /India/.test(c)), 'UK library hides the India guides: ' + cardsGB + ' cards, ' + chipsGB.length + ' chips');
  await page.locator('#gs-q, [data-i=gsQ]').first().fill('JSSK'); await page.waitForTimeout(400); ok(await page.locator('#gs-list [data-a=openGuide]').count() === 0, 'searching for an India scheme finds nothing in the UK'); await closeAll();
  await go('today'); const todayGB = (await page.locator('.tg .tips').first().innerText()); ok(!indiaText.test(todayGB), 'Today’s guide has no India-only lines in the UK: ' + todayGB.slice(0, 60).replace(/\n/g, ' '));
  await openLang(); await page.locator('[data-a=setCC][data-v=US]').click(); await page.waitForTimeout(500); ok(/988lifeline\.org/.test(await page.locator('.sheet .note.warn a').first().getAttribute('href') + await page.locator('.sheet .note.warn a').last().getAttribute('href')), 'US numbers link to 988lifeline.org / CDC'); await closeAll();
  await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(700); lt0 = await page.locator('.sheet').last().innerText(); ok(/Emergency 911/.test(lt0) && !indiaText.test(lt0), 'US Lumi: Emergency 911');
  const hopeUS = await ask('I feel hopeless and want to die'); ok(/988/.test(hopeUS) && !/14416|Tele-?MANAS|Samaritans/.test(hopeUS), 'US crisis answer points to 988: ' + hopeUS.slice(0, 140).replace(/\n/g, ' ')); ok((await tels()).every(t => ['911', '988'].includes(t)) && (await tels()).includes('988'), 'US call buttons: ' + await tels()); await closeAll();
  await openLang(); await page.locator('[data-a=setCC][data-v=ZZ]').click(); await page.waitForTimeout(500); await closeAll();
  await page.evaluate(() => window.__LC.A.openLumi()); await page.waitForTimeout(700); lt0 = await page.locator('.sheet').last().innerText();
  ok(!/Emergency \d/.test(lt0) && !indiaText.test(lt0) && /local emergency number/.test(lt0) && (await tels()).length === 0, 'other country: no number is invented, no call buttons: ' + (lt0.match(/.{20}local emergency number.{10}/) || [''])[0] + ' · ' + await tels());
  const chestZZ = await ask('I have severe chest pain'); ok(/local emergency number/.test(chestZZ) && !/\b(112|999|911)\b/.test(chestZZ), 'other country chest pain answer: ' + chestZZ.slice(0, 120).replace(/\n/g, ' ')); await closeAll();
  await page.reload(); await page.waitForTimeout(700); await page.evaluate(() => { document.getElementById('ob') && document.getElementById('ob').remove(); window.__LC.Sheet.closeAll(); }); ok(await page.evaluate(() => window.__LC.Store.settings.cc) === 'ZZ', 'the country survives a reload');
  await openLang(); await page.locator('[data-a=setCC][data-v=IN]').click(); await page.waitForTimeout(500); await closeAll();
  await page.evaluate(() => window.__LC.A.openGuides()); await page.waitForTimeout(600); ok(await page.locator('#gs-list [data-a=openGuide]').count() === 33 && await page.locator('#gs-chips .chip').count() === 6, 'India shows all 33 guides again'); await closeAll();

  /* ---------- device language on a fresh phone ---------- */
  const f = await launch({ viewport: { width: 360, height: 780 }, file: 'debug.html', locale: 'hi-IN' }); await f.page.goto(f.url); await f.page.waitForTimeout(700);
  ok(await f.page.evaluate(() => document.documentElement.lang + '/' + window.__LC.I18N.cur()) === 'hi/hi', 'a Hindi phone starts in Hindi: ' + await f.page.evaluate(() => document.documentElement.lang));
  const onb = await f.page.evaluate(() => (document.getElementById('ob') || document.body).innerText); ok(DEV.test(onb), 'the first-run screen is in Hindi: ' + onb.slice(0, 80).replace(/\n/g, ' | '));
  await f.page.evaluate(() => { window.__LC.Store.setSettings({ lang: 'en' }); window.__LC.Locale && 0; }); await f.page.reload(); await f.page.waitForTimeout(700);
  ok(await f.page.evaluate(() => window.__LC.I18N.cur()) === 'en', 'an explicit English choice beats the phone language');
  await f.browser.close();
  const m = await launch({ viewport: { width: 360, height: 780 }, file: 'debug.html', locale: 'ta-IN' }); await m.page.goto(m.url); await m.page.waitForTimeout(600);
  ok(await m.page.evaluate(() => document.documentElement.lang + '/' + window.__LC.I18N.cur()) === 'en/en', 'a phone language without a pack gives English'); await m.browser.close();

  ok(reqs.length === 0, 'no network requests: ' + reqs.join(',')); const realErr = errors.filter(e => !/accounts\.google|agent-proxy/.test(e)); ok(realErr.length === 0, 'no page errors: ' + realErr.join(' | '));
  console.log(bad ? `v45 FAILED (${bad}/${n})` : `v45 ALL OK (${n})`, 'ERRORS:', realErr.length ? realErr.join(' | ') : 'none'); await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
