/* Wave 3 screens: Together (share what helps, words for hard moments, first-period kit).
   run: node build.js test && LC_DEBUG=1 node build.js html && node test/wave3-ui.test.js */
const assert = require('assert'), fs = require('fs'), path = require('path');
const { launch } = require('./pw.js');
const ok = m => console.log('  ✓', m);

(async () => {
  const t = await launch(); global.__t = t; const { page } = t, L = fn => page.evaluate(fn);
  let alerted = false; page.on('dialog', d => { alerted = true; d.dismiss(); });
  const wait = ms => page.waitForTimeout(ms);
  const top = () => page.locator('.sheet').last();
  const txt = async () => (await top().innerText()).replace(/\s+/g, ' ');
  const prev = async () => (await top().locator('.tgr-prev').innerText());
  const closeAll = async () => { await L(() => { let s; while ((s = window.__LC.Sheet.top())) s.close(); }); await wait(350); };
  const openTog = async () => { await closeAll(); await page.click('[data-a=tab][data-t=more]'); await wait(300); await page.click('.page [data-a=openTogether]'); await wait(450); };
  const tab = async v => { await top().locator('[data-a=tgTab][data-v=' + v + ']').click(); await wait(250); };
  const kind = async v => { await top().locator('[data-a=tgKind][data-v=' + v + ']').click(); await wait(250); };
  const lang = async v => { await top().locator('[data-a=tgLang][data-v=' + v + ']').first().click(); await wait(250); };
  const tg = () => L(() => JSON.parse(JSON.stringify(window.__LC.Store.settings.together)));
  const dlgOk = async () => { await page.click('.dlg button[type=submit]'); await wait(400); };
  const inView = () => L(() => { const s = window.__LC.Sheet.top(), r = s.panel.getBoundingClientRect(); return [...s.body.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1) && !e.closest('.seg.scroll,.sheet-grip'); }).length; });
  const setNav = () => L(() => { window.__navs = []; window.__LC.nav = u => window.__navs.push(u); });
  const navs = () => L(() => window.__navs.slice());
  const stubClip = () => L(() => { window.__copied = null; navigator.clipboard.writeText = async x => { window.__copied = x; }; });

  await page.goto(t.url); await wait(500);
  await page.click('[data-a=obDemo]'); await wait(1000);
  await L(() => { window.__LC.Store.setSettings({ lang: 'en' }); });

  /* ---------------- entry point ---------------- */
  await page.click('[data-a=tab][data-t=more]'); await wait(300);
  const row = page.locator('.page [data-a=openTogether]');
  assert.strictEqual(await row.count(), 1, 'More tab has the Together row'); ok('More tab has a Together row');
  assert(/Together/.test(await row.innerText()) && /you choose every word/.test(await row.innerText())); ok('row says you choose every word');
  await row.click(); await wait(450);
  assert(/Together/.test(await top().locator('.sheet-t').innerText())); ok('Together opens as a sheet');
  assert.strictEqual(await top().locator('[data-a=tgTab]').count(), 3); ok('three tabs: Share, My menu, Words');
  assert(/never sends anything itself/.test(await txt())); ok('says plainly that the app sends nothing itself');

  /* the Today card's "Share a heads-up" button now opens this screen */
  await closeAll(); await page.click('[data-a=tab][data-t=today]'); await wait(500);
  const tb = page.locator('.tg [data-a=openTogether]'); assert.strictEqual(await tb.count(), 1, 'Today card has the button'); await tb.click(); await wait(450);
  assert(/Together/.test(await top().locator('.sheet-t').innerText()) && await top().locator('[data-a=tgTab]').count() === 3); ok('Today card "Share a heads-up" opens Together');
  await openTog();

  /* ---------------- Share tab: coming up (demo has a fresh prediction) ---------------- */
  const so = await L(() => window.__LC.Together.soon(window.__LC.Store.model(), window.__LC.Store.active(), window.__LC.Store.today()));
  assert(so && so.date > 0, 'demo profile has a usable prediction ' + JSON.stringify(so)); ok('demo profile has a usable prediction');
  assert(await top().locator('[data-a=tgKind][data-v=soon].on').count() === 1, 'opens on "Coming up" when a date is known'); ok('opens on "Coming up" when a date is known');
  let p = await prev();
  assert(/Heads-up: my period is likely to start around \w{3} \d{1,2} \w{3}/.test(p) && /give or take \d+ days?/.test(p), p); ok('preview shows the date and margin: "' + p.split('\n')[0].slice(0, 90) + '"');
  assert(!/What helps me|Please avoid/.test(p)); ok('no lists until she fills in her menu');
  assert(/Tip: fill in/.test(await txt())); ok('tip points to My menu');
  await t.shot('w3ui-share-soon');

  /* ---------------- hard day, symptoms, languages ---------------- */
  await kind('hard');
  assert(/Today is a hard day for me\./.test(await prev())); ok('hard day with no symptoms');
  await top().locator('[data-a=tgSym][data-id=cramps]').click(); await wait(200); await top().locator('[data-a=tgSym][data-id=tired]').click(); await wait(200);
  assert(/\(tummy cramps, feeling very tired\)\./.test(await prev())); ok('chosen symptoms appear in the message');
  assert.strictEqual(await top().locator('[data-a=tgSym].on').count(), 2); ok('chips show what is chosen');
  await top().locator('[data-a=tgSym][data-id=cramps]').click(); await wait(200);
  assert(!/cramps/.test(await prev())); ok('tapping again removes it');
  await top().locator('[data-a=tgSym][data-id=cramps]').click(); await wait(200);
  await lang('hi');
  p = await prev(); assert(/आज मेरा दिन थोड़ा मुश्किल है \(पेट में दर्द, बहुत थकान\)।/.test(p), p); ok('Hindi message');
  assert(/machine-assisted/.test(await txt())); ok('Hindi/Marathi note says machine-assisted (Beta)');
  assert.strictEqual(await top().locator('.tgr-prev').getAttribute('lang'), 'hi'); ok('preview is marked lang=hi');
  await lang('mr'); p = await prev(); assert(/आज माझा दिवस थोडा कठीण आहे \(पोटदुखी, खूप थकवा\)\./.test(p), p); ok('Marathi message');
  assert.strictEqual((await tg()).lang, 'mr'); ok('language choice is remembered');
  await lang('en');
  await kind('soon'); await lang('hi'); p = await prev();
  assert(/मेरे पीरियड्स .* के आसपास शुरू होने की संभावना है/.test(p) && !/undefined|NaN/.test(p), p); ok('Hindi "coming up" has a Hindi date');
  await lang('mr'); p = await prev(); assert(/माझी पाळी .*च्या आसपास सुरू होण्याची शक्यता आहे/.test(p), p); ok('Marathi "coming up" has a Marathi date');
  await lang('en');

  /* ---------------- My menu ---------------- */
  await tab('menu');
  assert(await top().locator('[data-a=tgPick][data-g=help]').count() === 14 && await top().locator('[data-a=tgPick][data-g=avoid]').count() === 7); ok('14 things that help and 7 to avoid are listed');
  await top().locator('[data-a=tgPick][data-g=help][data-id=warm]').click(); await wait(200);
  await top().locator('[data-a=tgPick][data-g=help][data-id=quiet]').click(); await wait(200);
  await top().locator('[data-a=tgPick][data-g=avoid][data-id=jokes]').click(); await wait(200);
  let s = await tg(); assert.deepStrictEqual(s.help, ['warm', 'quiet']); assert.deepStrictEqual(s.avoid, ['jokes']); ok('choices are saved in order');
  assert.strictEqual(await top().locator('.tgr-opt.on').count(), 3); assert.strictEqual(await top().locator('.tgr-opt[aria-pressed=true]').count(), 3); ok('selected rows are marked (and announced)');
  /* own words */
  await top().locator('[data-a=tgOwn][data-g=help]').click(); await wait(350);
  await page.fill('.dlg input[data-f=t]', ''); await dlgOk();
  assert(/Please type something/.test(await page.locator('.dlg .dlg-err').innerText())); ok('empty own words are refused');
  await page.fill('.dlg input[data-f=t]', '<img src=x onerror="window.__x=1">'); await dlgOk(); await wait(200);
  assert.strictEqual(await L(() => window.__x), undefined); assert(await top().locator('.tgr-own img').count() === 0); assert(/<img src=x/.test(await top().locator('.tgr-own').innerText())); ok('own words are shown as text — HTML is never run');
  for (const w of ['Chai at 5', 'A call from Aai', 'Soft music']) { if (await top().locator('[data-a=tgOwn][data-g=help]').count() === 0) break; await top().locator('[data-a=tgOwn][data-g=help]').click(); await wait(350); await page.fill('.dlg input[data-f=t]', w); await dlgOk(); await wait(150); }
  s = await tg(); assert.strictEqual(s.mine.help.length, 4); assert.strictEqual(await top().locator('[data-a=tgOwn][data-g=help]').count(), 0); ok('up to four of her own words; the add button goes away at four');
  await top().locator('[data-a=tgOwnDel][data-g=help][data-i="1"]').click(); await wait(200);
  s = await tg(); assert.strictEqual(s.mine.help.length, 3); assert.strictEqual(await top().locator('[data-a=tgOwn][data-g=help]').count(), 1); ok('own words can be removed');
  await top().locator('[data-a=tgOwn][data-g=avoid]').click(); await wait(350); await page.fill('.dlg input[data-f=t]', 'Talking about work'); await dlgOk();
  assert.deepStrictEqual((await tg()).mine.avoid, ['Talking about work']); ok('own "please avoid" words');
  /* people */
  assert(/Only a first name is kept/.test(await txt())); ok('says no phone number is kept');
  await top().locator('[data-a=tgAddPerson]').click(); await wait(350);
  assert(/No phone number is saved/.test(await page.locator('.dlg').innerText())); ok('dialog says no phone number is saved');
  await dlgOk(); assert(/Please type a name/.test(await page.locator('.dlg .dlg-err').innerText())); ok('name is required');
  await page.fill('.dlg input[data-f=n]', '<b>Rohan</b>'); await page.selectOption('.dlg select[data-f=r]', 'partner'); await dlgOk(); await wait(200);
  assert(await top().locator('.tgr-person b').count() === 1 && /<b>Rohan<\/b>/.test(await top().locator('.tgr-person b').innerText()) && await top().locator('.tgr-person b b').count() === 0); ok('a person is added; their name is plain text');
  assert(/Partner/.test(await top().locator('.tgr-person').innerText())); ok('role is shown');
  assert.strictEqual(JSON.stringify((await tg()).circle.map(x => [x.n, x.r])), JSON.stringify([['<b>Rohan</b>', 'partner']])); ok('only name and role are saved — no number field exists');
  await top().locator('[data-a=tgAddPerson]').click(); await wait(300); await page.fill('.dlg input[data-f=n]', 'Priya'); await page.selectOption('.dlg select[data-f=r]', 'friend'); await dlgOk(); await wait(200);
  assert.strictEqual((await tg()).circle.length, 2); ok('a second person');
  await t.shot('w3ui-menu');
  assert.strictEqual(await inView(), 0); ok('nothing sticks out of the screen on My menu');

  /* ---------------- back on Share: lists, name, toggles ---------------- */
  await tab('share'); await kind('hard');
  p = await prev();
  assert(/What helps me:\n• a warm drink\n• some quiet time\n• <img src=x onerror="window.__x=1">\n• Chai at 5/.test(p) || /What helps me:\n• a warm drink\n• some quiet time\n• /.test(p), p); ok('her menu is added to the message');
  assert(/Please avoid:\n• jokes about my mood or my period\n• Talking about work/.test(p)); ok('"please avoid" is added');
  await top().locator('[data-a=tgTo][data-v]').nth(1).click(); await wait(200);
  assert(/^<b>Rohan<\/b>,\n/.test(await prev())); ok('picking a person starts the message with their name');
  await top().locator('[data-a=tgTo][data-v=""]').click(); await wait(200);
  assert(!/^<b>Rohan/.test(await prev())); ok('"No one in particular" removes it');
  await top().locator('input[data-k=withHelp]').evaluate(e => e.click()); await wait(200);
  assert(!/What helps me/.test(await prev()) && /Please avoid/.test(await prev())); ok('she can leave "what helps me" out of this message');
  await top().locator('input[data-k=withAvoid]').evaluate(e => e.click()); await wait(200);
  assert(!/Please avoid/.test(await prev())); ok('…and "please avoid" too');
  await top().locator('input[data-k=withHelp]').evaluate(e => e.click()); await top().locator('input[data-k=withAvoid]').evaluate(e => e.click()); await wait(200);
  await kind('soon'); await top().locator('input[data-k=priv]').evaluate(e => e.click()); await wait(200);
  assert(!/period/i.test((await prev()).split('\n\n')[0]) && /my cycle is due around/.test(await prev())); ok('private wording avoids the word "period"');
  assert.strictEqual((await tg()).priv, true); ok('private wording is remembered');
  await top().locator('input[data-k=priv]').evaluate(e => e.click()); await wait(200);
  assert(/my period is likely/.test(await prev()) && (await tg()).priv === false); ok('and can be turned off');
  assert.strictEqual(await inView(), 0); ok('nothing sticks out of the screen on Share');

  /* ---------------- sending: nothing happens until she taps, then the right link opens ---------------- */
  await setNav(); await stubClip();
  assert.deepStrictEqual(await navs(), []); ok('nothing was opened or sent on its own');
  await kind('hard'); const body = await prev();
  await top().locator('[data-a=tgWa]').click(); await wait(200);
  let nv = await navs(); assert.strictEqual(nv.length, 1); assert(nv[0].startsWith('https://wa.me/?text=') && decodeURIComponent(nv[0].slice('https://wa.me/?text='.length)) === body, nv[0]); ok('WhatsApp opens with exactly the previewed text and no phone number');
  await top().locator('[data-a=tgSms]').click(); await wait(200);
  nv = await navs(); assert(nv[1].startsWith('sms:?&body=') && decodeURIComponent(nv[1].slice('sms:?&body='.length)) === body); ok('Messages opens with the same text');
  await top().locator('[data-a=tgCopy]').click(); await wait(300);
  assert.strictEqual(await L(() => window.__copied), body); assert(await page.locator('.toast.show').count() === 1); ok('Copy puts the same text on the clipboard');
  assert.strictEqual(await top().locator('[data-a=tgShare]').count(), 0); ok('no Share… button on a device without a share sheet');
  await L(() => { window.__shared = null; navigator.share = async d => { window.__shared = d; }; });
  await refreshTop();
  await top().locator('[data-a=tgShare]').click(); await wait(250);
  assert.strictEqual((await L(() => window.__shared)).text, body); ok('Share… passes the text to the share sheet when the phone has one');
  await L(() => { navigator.share = async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; }; window.__copied = null; });
  await top().locator('[data-a=tgShare]').click(); await wait(250);
  assert.strictEqual(await L(() => window.__copied), null); ok('cancelling the share sheet does not copy anything');
  await L(() => { navigator.share = async () => { throw new Error('nope'); }; });
  await top().locator('[data-a=tgShare]').click(); await wait(300);
  assert.strictEqual(await L(() => window.__copied), body); ok('if sharing fails the text is copied instead');
  await L(() => { navigator.share = undefined; });
  async function refreshTop() { await L(() => { const x = window.__LC.Sheet.top(); if (x) x.refresh(); }); await wait(250); }

  /* ---------------- the picture card ---------------- */
  await L(() => { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); });
  const dir = path.join(__dirname, '..', 'shots'); fs.mkdirSync(dir, { recursive: true });
  const grab = async name => { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), top().locator('[data-a=tgPic]').click()]); const f = path.join(dir, name); await dl.saveAs(f); return { dl, buf: fs.readFileSync(f) }; };
  let g = await grab('w3-card-hard.png');
  assert(/\.png$/.test(g.dl.suggestedFilename()) && g.buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a'); ok('the picture is a real PNG file');
  const wd = g.buf.readUInt32BE(16), ht = g.buf.readUInt32BE(20); assert(wd === 1080 && ht >= 900 && ht < 3000 && g.buf.length > 8000, [wd, ht, g.buf.length]); ok('picture is 1080 px wide and ' + ht + ' px tall — ' + Math.round(g.buf.length / 1024) + ' KB');
  assert(!/LuminaCycle/.test(g.buf.toString('latin1'))); ok('the picture file carries no app name');
  await lang('hi'); g = await grab('w3-card-hi.png'); assert(g.buf.readUInt32BE(16) === 1080); ok('a Hindi picture is made too');
  await lang('en'); await kind('menu'); g = await grab('w3-card-menu.png'); assert(g.buf.readUInt32BE(20) >= 900); ok('the care-menu picture is made');
  await L(() => { window.__shared = null; Object.defineProperty(navigator, 'canShare', { value: d => !!(d && d.files && d.files.length), configurable: true }); navigator.share = async d => { window.__shared = { n: d.files[0].name, type: d.files[0].type, size: d.files[0].size }; }; });
  await top().locator('[data-a=tgPic]').click(); await page.waitForFunction(() => window.__shared, null, { timeout: 8000 }).catch(() => { });
  const sh = await L(() => window.__shared); assert(sh && sh.type === 'image/png' && sh.n === 'together-note.png' && sh.size > 5000, JSON.stringify(sh)); ok('phones that can share files get the picture straight into the share sheet');
  await L(() => { navigator.share = undefined; Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); });
  await t.shot('w3ui-share-menu');

  /* ---------------- empty and impossible cases ---------------- */
  await L(() => window.__LC.Store.setSettings({ together: window.__LC.Together.defaults() })); await refreshTop();
  await kind('menu');
  assert(/Pick a few things in My menu first/.test(await top().locator('.tgr-prev').innerText())); assert.strictEqual(await top().locator('[data-a=tgWa]').isDisabled(), true); ok('an empty care menu cannot be shared — buttons are off and it says why');
  await setNav(); await top().locator('[data-a=tgWa]').click({ force: true, timeout: 2000 }).catch(() => { }); await wait(200);
  assert.deepStrictEqual(await navs(), []); ok('and nothing opens');
  await L(() => window.__LC.Store.mutate('test', P => { P.stage = 'meno'; }));
  await kind('soon');
  assert(/once a few periods are logged/.test(await txt()) && await top().locator('[data-a=tgWa]').isDisabled()); ok('no "coming up" without a date (no made-up date)');
  await L(() => window.__LC.Store.mutate('test', P => { P.stage = 'cycle'; }));

  /* ---------------- Words and first-period kit ---------------- */
  await tab('words'); await lang('en');
  assert.strictEqual(await top().locator('.tgr-word').count(), 7); ok('seven ready-made messages for adults');
  assert(/Mum, I think my period has started/.test(await txt())); ok('English words shown');
  await lang('mr'); assert(/आई, मला वाटतं माझी पाळी सुरू झाली आहे/.test(await txt())); await lang('hi'); assert(/मम्मी, मुझे लगता है मेरे पीरियड्स शुरू हो गए हैं/.test(await txt())); ok('Hindi and Marathi words');
  await lang('en');
  await setNav(); await stubClip();
  await top().locator('[data-a=tgWordWa][data-id=mum]').click(); await wait(200);
  nv = await navs(); assert(nv.length === 1 && decodeURIComponent(nv[0].split('text=')[1]) === 'Mum, I think my period has started. Can you help me? I might need some pads.'); ok('WhatsApp opens with that exact message');
  await top().locator('[data-a=tgWordCopy][data-id=school]').click(); await wait(300);
  assert(/nurse’s room/.test(await L(() => window.__copied))); ok('Copy works for each message');
  assert.strictEqual(await top().locator('[data-a=tgKit]').count(), 9); ok('nine kit items');
  assert(/0 of 9 ready/.test(await txt())); await top().locator('[data-a=tgKit][data-id=pads]').click(); await wait(200); await top().locator('[data-a=tgKit][data-id=wipes]').click(); await wait(200);
  assert(/2 of 9 ready/.test(await txt()) && (await tg()).kit.join() === 'pads,wipes'); ok('kit ticks are counted and saved');
  assert.strictEqual(await top().locator('.tgr-bar').getAttribute('aria-valuenow'), '2'); ok('progress bar is announced');
  assert(await top().locator('[data-a=openGuide][data-id=puberty]').count() === 1 && await top().locator('[data-a=openLumi]').count() === 1); ok('kit links to the puberty guide and Ask Lumi (medical facts stay there)');
  await top().locator('[data-a=openGuide][data-id=puberty]').click(); await wait(500);
  assert(await page.locator('.sheet .art').count() === 1); ok('the guide opens on top'); await L(() => window.__LC.Sheet.top().close()); await wait(350);
  assert(!/mg|tablet|dose|paracetamol/i.test(await txt())); ok('no doses or medicines on the screen');
  await t.shot('w3ui-words');
  assert.strictEqual(await inView(), 0); ok('nothing sticks out of the screen on Words');

  /* ---------------- persistence, More subtitle, backup ---------------- */
  await L(() => window.__LC.Store.setSettings({ together: window.__LC.Together.clean({ help: ['warm'], circle: [{ n: 'Asha', r: 'sister' }], kit: ['pads'] }) }));
  await closeAll(); await page.click('[data-a=tab][data-t=more]'); await wait(300);
  assert(/Your care menu is ready/.test(await page.locator('.page [data-a=openTogether]').innerText())); ok('More subtitle changes once a menu exists');
  await page.reload(); await wait(900);
  s = await tg(); assert(s && s.help[0] === 'warm' && s.circle[0].n === 'Asha' && s.kit[0] === 'pads'); ok('menu, people and kit survive a reload');
  const bk = await L(async () => { const st = window.__LC.Store, db = { activeId: st.active().id, profiles: { [st.active().id]: st.active() }, settings: st.settings }; const pkg = await window.__LC.IO.buildBackup(db, { scope: 'all', settings: true }); return JSON.stringify(pkg.data.settings.together); });
  assert(/Asha/.test(bk) && /sister/.test(bk) && /pads/.test(bk)); ok('the menu, people and kit are part of the backup');

  /* ---------------- discreet mode, under-18, unknown age ---------------- */
  await L(() => { window.__LC.Store.setSettings({ discreet: true, together: window.__LC.Together.defaults() }); });
  await openTog(); await kind('soon');
  assert(!/period/i.test(await prev()) && /my cycle is due around/.test(await prev())); ok('discreet mode defaults to private wording');
  await L(() => window.__LC.Store.setSettings({ discreet: false }));
  const age15 = await L(() => { const y = new Date().getUTCFullYear() - 15; window.__LC.Store.mutate('test', P => { P.dob = y + '-03-15'; P.age = null; P.stage = 'cycle'; }); return window.__LC.Health.ageOf(window.__LC.Store.active(), window.__LC.Store.today()); });
  assert(age15 >= 14 && age15 <= 15); await openTog(); await tab('words');
  assert.strictEqual(await top().locator('.tgr-word').count(), 6); assert(!/company, not fixing/.test(await txt())); ok('under 18: the partner message is not offered');
  await tab('share'); assert(/school nurse/.test(await txt())); ok('under 18: a plain reminder to share only with people she knows and trusts'); await tab('words');
  await tab('menu'); await top().locator('[data-a=tgAddPerson]').click(); await wait(300);
  const roles = await page.locator('.dlg select[data-f=r] option').allInnerTexts(); assert(!roles.some(r => /Partner/.test(r)) && roles.some(r => /Mum/.test(r))); ok('under 18: "Partner" is not a choice for her circle');
  await page.click('.dlg button[data-r="0"]'); await wait(300);
  await closeAll();
  await L(() => window.__LC.Store.mutate('test', P => { P.dob = ''; P.age = null; }));
  await openTog(); await tab('words'); assert.strictEqual(await top().locator('.tgr-word').count(), 7); ok('unknown age: treated as an adult, nothing breaks');

  /* ---------------- small screen and no errors ---------------- */
  await closeAll(); await page.setViewportSize({ width: 320, height: 640 });
  await L(() => window.__LC.Store.setSettings({ together: window.__LC.Together.clean({ help: window.__LC.Together.HELP.map(x => x.id), avoid: window.__LC.Together.AVOID.map(x => x.id), mine: { help: ['x'.repeat(60), 'Wörds with ünï', 'a b c', 'd'], avoid: ['y'.repeat(60)] }, circle: [{ n: 'N'.repeat(30), r: 'other' }, { n: 'Priya', r: 'friend' }], kit: ['pads'] }) }));
  await openTog(); await kind('hard'); for (const id of ['cramps', 'back', 'tired', 'low', 'head', 'bloat', 'anx']) await top().locator('[data-a=tgSym][data-id=' + id + ']').click();
  await lang('hi'); assert.strictEqual(await inView(), 0, 'share tab at 320'); await t.shot('w3ui-320-share');
  await tab('menu'); assert.strictEqual(await inView(), 0, 'menu tab at 320'); await tab('words'); assert.strictEqual(await inView(), 0, 'words tab at 320'); ok('nothing sticks out at 320 px with the longest content');
  assert.strictEqual(alerted, false); ok('no browser pop-ups');
  const errs = t.errors.filter(e => !/favicon|Failed to load resource/.test(e)); assert.deepStrictEqual(errs, []); ok('no console errors');
  console.log('ALL OK'); await t.browser.close();
})().catch(e => { console.error('FAIL', String(e && e.stack || e).slice(0, 900)); console.error('PAGE ERRORS', global.__t && global.__t.errors); try { global.__t.browser.close(); } catch (x) { } process.exit(1); });
