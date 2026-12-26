/* Safe space: calculator disguise + decoy PIN + quick exit + safety card.   run: node build.js test && LC_DEBUG=1 node build.js html && node test/safespace.test.js */
const assert = require('assert');
const B = require('./bundle.js');
const ok = m => console.log('  ✓', m);

/* ---------------- pure logic ---------------- */
(function unit() {
  const { Calc, Safe, cleanSettings, cleanDay, isoOf, dnOf } = B;
  const run = (keys, st) => { let s = st || Calc.init(); for (const k of [...keys]) s = Calc.press(s, k); return s; };
  const show = keys => Calc.shown(run(keys));

  assert.strictEqual(run('2468=').unlock, '2468'); assert.strictEqual(Calc.shown(run('2468=')), '2468'); ok('digits then = report the digits for the PIN check');
  assert.strictEqual(run('2468').unlock, ''); ok('digits alone never unlock (only "=" does)');
  assert.strictEqual(run('2468==').unlock, ''); ok('a second = does not repeat the unlock');
  assert.strictEqual(run('2468+1=').unlock, ''); assert.strictEqual(show('2468+1='), '2469'); ok('2468+1= is just arithmetic');
  assert.strictEqual(run('24.68=').unlock, ''); ok('a decimal point makes it arithmetic, not a PIN');
  assert.strictEqual(show('12+5='), '17'); assert.strictEqual(show('7−10='), '-3'); assert.strictEqual(show('2×3×4='), '24'); assert.strictEqual(show('9÷3='), '3'); ok('plain arithmetic works: + − × ÷ and chains');
  assert.strictEqual(show('0.1+0.2='), '0.3'); assert.strictEqual(show('50+10%='), '55'); assert.strictEqual(show('200%'), '2'); ok('decimals and percent behave like a real calculator');
  assert.strictEqual(show('9÷0='), 'Error'); assert.strictEqual(show('9÷0=5'), '5'); assert.strictEqual(show('9÷0=C'), '0'); ok('division by zero → Error, then recovers');
  assert.strictEqual(show('12⌫3'), '13'); assert.strictEqual(show('5±'), '-5'); assert.strictEqual(show('5±±'), '5'); assert.strictEqual(show('1234567890123'), '123456789012'); ok('backspace, sign change and the 12-digit limit');
  assert.strictEqual(run('12=').unlock, '12'); ok('any digit run is reported; the lock screen decides if the length fits');
  const s0 = Calc.init(), snap = JSON.stringify(s0); Calc.press(s0, '5'); assert.strictEqual(JSON.stringify(s0), snap); ok('a key press never changes the old state');
  assert.strictEqual(Calc.KEYS.length, 5); assert(Calc.KEYS.every(r => r.length === 4)); ok('4 × 5 key layout');

  assert.strictEqual(Safe.phoneClean('+91 98765-43210'), '+919876543210'); assert.strictEqual(Safe.phoneClean('(0808) 2000 247'), '08082000247'); assert.strictEqual(Safe.phoneClean(null), ''); ok('phone numbers are cleaned to digits (with a leading +)');
  assert(Safe.phoneOk('+919876543210') && Safe.phoneOk('112') === false && Safe.phoneOk('181') === false && Safe.phoneOk('98765 43210') && !Safe.phoneOk('abc') && !Safe.phoneOk('+') && !Safe.phoneOk('1234567890123456')); ok('phone numbers need 5–15 digits');
  assert.strictEqual(Safe.telLink('+91 98765 43210'), 'tel:+919876543210'); ok('tel: link');
  const sms = Safe.smsLink('+91 98765 43210', 'Help & come now: 100%'); assert(sms.startsWith('sms:+919876543210?&body=')); assert.strictEqual(decodeURIComponent(sms.split('body=')[1]), 'Help & come now: 100%'); assert(!/[ &]100/.test(sms.split('body=')[1])); ok('sms: link carries an encoded message');
  assert.strictEqual(Safe.mapLink(18.5204, 73.8567), 'https://maps.google.com/?q=18.52040,73.85670'); assert.strictEqual(Safe.mapLink(200, 0), ''); assert.strictEqual(Safe.mapLink('x', 1), ''); assert.strictEqual(Safe.mapLink(NaN, 1), ''); ok('map link only for real coordinates');
  assert.strictEqual(Safe.helpText('', ''), Safe.DEFAULT_MSG); assert.strictEqual(Safe.helpText('  Call me ', 'https://x.y/z'), 'Call me My location: https://x.y/z'); ok('help message: default, custom, with location');
  const cs = Safe.cleanContacts([{ n: ' Sister ', p: '+91 98765 43210' }, { n: '', p: '+919876543210' }, { n: 'Bad', p: '12' }, null, 'x', { n: 'Mum', p: '98765 11111' }, { n: 'Doc', p: '+442071234567' }, { n: 'Fourth', p: '+15551234567' }]);
  assert.deepStrictEqual(cs.map(c => c.n), ['Sister', 'Mum', 'Doc']); assert.strictEqual(cs[0].p, '+919876543210'); ok('contacts: cleaned, invalid dropped, at most 3');
  assert.deepStrictEqual(Safe.cleanSafety(null), { contacts: [], msg: '' }); assert.strictEqual(Safe.cleanSafety({ msg: 'x'.repeat(500) }).msg.length, 200); ok('safety settings are normalised');

  const today = dnOf('2026-12-25'), a = Safe.decoyDays(today, 7), b = Safe.decoyDays(today, 7), c = Safe.decoyDays(today, 8);
  assert.deepStrictEqual(a, b); assert.notDeepStrictEqual(a.days, c.days); ok('decoy tracker is repeatable for one seed and differs for another');
  const keys = Object.keys(a.days).sort(); assert(keys.length >= 20 && keys.length <= 40); assert(keys.every(k => /^\d{4}-\d\d-\d\d$/.test(k) && dnOf(k) <= today)); ok('decoy days: ' + keys.length + ' real dates, none in the future');
  const allowed = new Set(['flow', 'sym', 'moods']); assert(keys.every(k => Object.keys(a.days[k]).every(f => allowed.has(f)))); assert(keys.every(k => Object.keys(a.days[k].sym || {}).every(s => s === 'cramps'))); assert(keys.every(k => (a.days[k].moods || ['tired']).every(m => m === 'tired'))); ok('decoy holds nothing sensitive: only flow, cramps and "tired"');
  let periods = 0, prev = -9; keys.forEach(k => { const n = dnOf(k); if (n !== prev + 1) periods++; prev = n; }); assert.strictEqual(periods, 6); assert(a.cycleLen >= 28 && a.cycleLen <= 30); ok('six regular periods, cycle ' + a.cycleLen + ' days');
  assert(keys.every(k => cleanDay(a.days[k]).flow === a.days[k].flow)); ok('decoy days survive the normal day cleaner unchanged');

  const cs1 = cleanSettings({ quickExit: true, disguise: 'calc', safety: { contacts: [{ n: 'Mum', p: '+91 98765 43210' }, { n: 'x', p: '1' }], msg: ' hi ' } });
  assert.strictEqual(cs1.quickExit, true); assert.strictEqual(cs1.disguise, 'calc'); assert.deepStrictEqual(cs1.safety, { contacts: [{ n: 'Mum', p: '+919876543210' }], msg: 'hi' }); ok('settings: quickExit, disguise and safety are kept and cleaned');
  const cs2 = cleanSettings({ disguise: 'evil', quickExit: 'yes' }); assert(!cs2.disguise || cs2.disguise === 'off'); ok('settings: an unknown disguise value is ignored');
})();

/* ---------------- in the browser ---------------- */
const { launch } = require('./pw.js');
(async () => {
  const t = await launch(); global.__t = t; const { page } = t; const L = fn => page.evaluate(fn);
  const REAL = 'luminacycle_pro_v3', DECOY = REAL + '_decoy';
  const ck = async keys => { for (const k of keys) await page.click(`#lock [data-a=ck][data-k="${k}"]`); await page.waitForTimeout(700); };      // 700 ms: the PIN check is two slow hashes
  const privacy = async () => { await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(250); await page.click('.page [data-a=openPrivacy]'); await page.waitForTimeout(450); };
  const dlgOk = async () => { await page.click('.dlg button[type=submit]'); await page.waitForTimeout(350); };
  const fill = async o => { for (const k in o) await page.fill(`.dlg input[data-f=${k}]`, o[k]); };
  const locked = () => page.isVisible('#lock .calc');
  await page.goto(t.url); await page.waitForTimeout(400);
  await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);

  // ---- before a PIN exists the safe-space switches explain what is missing
  await privacy();
  assert(await page.isVisible('#safe-space')); assert(!(await page.locator('#safe-space [data-a=disguiseOn]').count())); assert(/Turn on PIN lock first/.test(await page.innerText('#safe-space'))); ok('without a PIN the disguise and decoy are not offered ("Turn on PIN lock first")');

  // ---- PIN, decoy PIN, calculator disguise
  await page.click('.sheet [data-a=lockSetup]'); await page.waitForTimeout(300); await fill({ a: '2468', b: '2468' }); await dlgOk(); await page.waitForTimeout(700);
  assert(await page.isVisible('#safe-space [data-a=disguiseOn]')); ok('PIN lock on → disguise switch appears');
  await page.click('#safe-space [data-a=decoySet]'); await page.waitForTimeout(300); await fill({ p: '2468' }); await dlgOk(); await page.waitForTimeout(700);
  await fill({ a: '135', b: '135' }); await dlgOk(); assert(/exactly 4 digits/.test(await page.innerText('.dlg .dlg-err'))); ok('decoy PIN must have the same number of digits as the real PIN');
  await fill({ a: '2468', b: '2468' }); await dlgOk(); await page.waitForTimeout(500); assert(/different/.test(await page.innerText('.dlg .dlg-err'))); ok('decoy PIN cannot equal the real PIN');
  await fill({ a: '1357', b: '1357' }); await dlgOk(); await page.waitForTimeout(900);
  assert(await L(() => !!window.__LC.Store.settings.lock.dHash)); assert(!(await L(() => localStorage.getItem('luminacycle_pro_v3'))).includes('1357')); ok('decoy PIN saved as a salted hash only');
  await page.click('#safe-space [data-a=disguiseOn]'); await page.waitForTimeout(300); await dlgOk(); await page.waitForTimeout(400);
  assert.strictEqual(await L(() => window.__LC.Store.settings.disguise), 'calc'); ok('calculator disguise on');
  await page.click('#safe-space .sw-row'); await page.waitForTimeout(300);
  assert.strictEqual(await L(() => window.__LC.Store.settings.quickExit), true); await page.waitForTimeout(300); assert(await page.isVisible('#qx')); ok('quick-exit switch on → the round button shows');
  assert(!/LuminaCycle/i.test(await L(() => document.title))); ok('browser tab title no longer says LuminaCycle: "' + (await L(() => document.title)) + '"');

  // ---- cold start shows a calculator and nothing else
  await page.reload(); await page.waitForTimeout(800);
  assert(await locked()); assert.strictEqual((await page.locator('#view').innerText()).trim().length, 0); assert.strictEqual(await page.isVisible('#lock .pad-grid'), false); ok('app starts as a calculator; nothing rendered behind it');
  assert.strictEqual(await L(() => document.title), 'Calculator'); ok('browser tab title is "Calculator"');
  const lockText = await page.innerText('#lock'); assert(!/LuminaCycle|period|cycle|PIN|LC\b/i.test(lockText)); assert(await page.isHidden('#qx')); ok('calculator screen has no app words, and no quick-exit button while locked');
  await t.shot('60-calc');
  await ck('12+5='); assert.strictEqual(await page.innerText('#cv'), '17'); assert(await locked()); ok('12+5= really calculates 17');
  await ck('C'); await ck('9÷0='); assert.strictEqual(await page.innerText('#cv'), 'Error'); await ck('C');
  // ---- wrong PIN: silence, and a pause after five tries
  const f0 = await L(() => window.__LC.Lock.fails);
  await ck('246='); assert.strictEqual(await L(() => window.__LC.Lock.fails), f0); ok('a number of the wrong length is just a sum, not a PIN try');
  for (let i = 0; i < 5; i++) await ck('0000=');
  assert(await locked()); assert(!/wrong|incorrect|attempt|wait|PIN/i.test(await page.innerText('#lock'))); assert(await L(() => window.__LC.Lock.until > Date.now())); ok('5 wrong PINs: no message at all, then a silent pause');
  await ck('2468='); assert(await locked()); ok('even the right PIN is ignored during the pause');
  await L(() => { window.__LC.Lock.until = 0; });
  await ck('2468='); await page.waitForTimeout(500);
  assert(await page.isHidden('#lock')); assert.strictEqual(await L(() => window.__LC.Store.active().name), 'Demo'); assert.strictEqual(await L(() => window.__LC.Store.decoy), false); assert((await page.innerText('#view')).length > 50); ok('real PIN + = opens the real app');
  assert(await page.isVisible('#qx')); ok('quick-exit button is on screen after unlocking');

  // ---- quick exit: the button, and a double tap on the app name
  await page.click('#qx'); await page.waitForTimeout(500); assert(await locked()); assert.strictEqual((await page.locator('#view').innerText()).trim().length, 0); ok('quick-exit button → calculator at once, screen cleared');
  await ck('2468='); await page.waitForTimeout(500); assert(await page.isHidden('#lock'));
  await page.dblclick('.brand'); await page.waitForTimeout(600); assert(await locked()); ok('double-tapping the app name does the same');

  // ---- decoy PIN opens a harmless tracker and leaves the real data alone
  await page.reload(); await page.waitForTimeout(800);
  await page.waitForTimeout(900); const realBefore = await L(() => localStorage.getItem('luminacycle_pro_v3')); assert(!(await L(() => localStorage.getItem('luminacycle_pro_v3_decoy'))));
  await ck('1357='); await page.waitForTimeout(700);
  assert(await page.isHidden('#lock')); assert.strictEqual(await L(() => window.__LC.Store.decoy), true); ok('decoy PIN + = opens the decoy');
  const dn = await L(() => ({ name: window.__LC.Store.active().name, days: Object.keys(window.__LC.Store.active().days).length, lock: window.__LC.Store.settings.lock.on, safety: window.__LC.Store.settings.safety.contacts.length, dh: !!window.__LC.Store.settings.lock.dHash }));
  assert(dn.days >= 20 && dn.lock && dn.safety === 0 && !dn.dh); assert.notStrictEqual(dn.name, 'Demo'); ok('decoy is a different, believable tracker (' + dn.days + ' days logged, name "' + dn.name + '"); no safety contacts, no decoy-of-decoy');
  assert((await page.innerText('#view')).length > 50); await t.shot('61-decoy-today');
  await privacy(); assert(!(await page.locator('#safe-space').count())); assert(!(await page.locator('.sheet [data-a=vaultOn]').count())); assert(!/Safe space|decoy|disguise/i.test(await page.innerText('.sheet'))); ok('inside the decoy there is no trace of Safe space, the decoy PIN or the vault');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(iso => window.__LC.Store.setDay(iso, d => { d.flow = 2; }), new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  await page.waitForTimeout(600);
  assert.strictEqual(await L(() => localStorage.getItem('luminacycle_pro_v3')), realBefore); assert(await L(() => !!localStorage.getItem('luminacycle_pro_v3_decoy'))); ok('writes in the decoy go to the decoy store; the real store is byte-for-byte unchanged');
  const ex = await L(async () => { await window.__LC.Store.eraseAll(); return { real: localStorage.getItem('luminacycle_pro_v3'), dec: localStorage.getItem('luminacycle_pro_v3_decoy') }; });
  assert.strictEqual(ex.real, realBefore); assert.strictEqual(ex.dec, null); ok('"Erase all data" inside the decoy only erases the decoy');
  await page.reload(); await page.waitForTimeout(800); await ck('2468='); await page.waitForTimeout(600);
  assert.strictEqual(await L(() => window.__LC.Store.active().name), 'Demo'); assert((await L(() => Object.keys(window.__LC.Store.active().days).length)) > 30); ok('real PIN afterwards still opens the full real data');

  // ---- safety card
  await privacy(); await page.click('.sheet [data-a=openSafety]'); await page.waitForTimeout(500);
  assert.strictEqual(await L(() => window.__LC.Locale.cc()), 'IN'); const cardHTML = await page.locator('.sheet').last().innerHTML();
  assert(cardHTML.includes('href="tel:112"') && cardHTML.includes('href="tel:181"')); ok('India: emergency 112 and Women Helpline 181 are one-tap call buttons');
  assert(/Sources/.test(await page.locator('.sheet').last().innerText())); ok('helpline sources are listed on the card');
  await page.click('.sheet [data-a=safeAdd]'); await page.waitForTimeout(300); await fill({ n: 'Sister', p: '12' }); await dlgOk(); assert(/valid phone/.test(await page.innerText('.dlg .dlg-err'))); ok('a bad phone number is rejected');
  await fill({ n: 'Sister', p: '+91 98765 43210' }); await dlgOk(); await page.waitForTimeout(400);
  assert.deepStrictEqual(await L(() => window.__LC.Store.settings.safety.contacts), [{ n: 'Sister', p: '+919876543210' }]); assert(await page.locator('.sheet').last().locator('a[href="tel:+919876543210"]').count()); ok('trusted contact saved with a Call button');
  await L(() => { window.__navs = []; window.__LC.nav = u => window.__navs.push(u); navigator.geolocation.getCurrentPosition = ok => ok({ coords: { latitude: 18.5204, longitude: 73.8567 } }); });
  await page.click('.sheet [data-a=safeSend][data-loc="0"]'); await page.waitForTimeout(200);
  let navs = await L(() => window.__navs); assert.strictEqual(navs.length, 1); assert(navs[0].startsWith('sms:+919876543210?&body=')); assert.strictEqual(decodeURIComponent(navs[0].split('body=')[1]), 'I need help. Please call me or come to me as soon as you can.'); ok('"Send help message" opens the messaging app with the default text');
  await page.click('.sheet [data-a=safeSend][data-loc="1"]'); await page.waitForTimeout(400);
  navs = await L(() => window.__navs); assert.strictEqual(navs.length, 2); assert(decodeURIComponent(navs[1]).includes('My location: https://maps.google.com/?q=18.52040,73.85670')); ok('"Send with my location" adds a map link');
  await page.click('.sheet [data-a=safeMsg]'); await page.waitForTimeout(300); await fill({ m: 'Come to the front gate now' }); await dlgOk(); await page.waitForTimeout(300);
  assert.strictEqual(await L(() => window.__LC.Store.settings.safety.msg), 'Come to the front gate now'); assert(/front gate/.test(await page.innerText('#sf-msg'))); ok('help message can be edited');
  await page.click('.sheet [data-a=safeEdit][data-i="0"]'); await page.waitForTimeout(300); await fill({ n: 'Didi' }); await dlgOk(); await page.waitForTimeout(300);
  assert.strictEqual(await L(() => window.__LC.Store.settings.safety.contacts[0].n), 'Didi'); ok('contact can be edited');
  const bk = await L(async () => JSON.stringify(await window.__LC.IO.buildBackup(window.__LC.Store.db, { scope: 'all', settings: true })));
  assert(!/Didi|front gate|dHash|"disguise"|"safety"|98765/.test(bk)); ok('backup files never contain contacts, the help message, the decoy PIN or the disguise');
  await page.click('.sheet [data-a=safeDel][data-i="0"]'); await page.waitForTimeout(300); await dlgOk(); await page.waitForTimeout(300);
  assert.strictEqual(await L(() => window.__LC.Store.settings.safety.contacts.length), 0); ok('contact can be removed');
  await page.click('.sheet [data-a=lockNow]'); await page.waitForTimeout(600); assert(await locked()); ok('"Hide the app now" on the safety card locks to the calculator');

  // ---- PIN change drops the decoy; turning the disguise off brings the normal PIN pad back
  await ck('2468='); await page.waitForTimeout(500); await privacy();
  await page.click('#safe-space [data-a=disguiseOff]'); await page.waitForTimeout(300);
  assert.strictEqual(await L(() => window.__LC.Store.settings.disguise), 'off'); await page.keyboard.press('Escape');
  await page.reload(); await page.waitForTimeout(800); assert(await page.isVisible('#lock .pad-grid')); assert.strictEqual(await page.isVisible('#lock .calc'), false); ok('disguise off → the ordinary PIN pad is back');
  for (const c of '1357') await page.click(`#lock [data-a=pk][data-k="${c}"]`); await page.waitForTimeout(900);
  assert.strictEqual(await L(() => window.__LC.Store.decoy), true); ok('the decoy PIN also works on the ordinary PIN pad');
  await page.reload(); await page.waitForTimeout(800); for (const c of '2468') await page.click(`#lock [data-a=pk][data-k="${c}"]`); await page.waitForTimeout(900);
  assert.strictEqual(await L(() => window.__LC.Store.decoy), false);
  await privacy(); await page.click('.sheet [data-a=lockSetup]'); await page.waitForTimeout(300); await fill({ p: '2468' }); await dlgOk(); await page.waitForTimeout(700); await fill({ a: '8642', b: '8642' }); await dlgOk(); await page.waitForTimeout(900);
  const after = await L(() => ({ dh: window.__LC.Store.settings.lock.dHash, dk: localStorage.getItem('luminacycle_pro_v3_decoy') })); assert.strictEqual(after.dh, ''); assert.strictEqual(after.dk, null); ok('changing the real PIN also removes the decoy PIN and its data');
  await page.click('.sheet [data-a=lockOff]'); await page.waitForTimeout(300); await fill({ p: '8642' }); await dlgOk(); await page.waitForTimeout(900);
  const off = await L(() => ({ d: window.__LC.Store.settings.disguise, q: window.__LC.Store.settings.quickExit })); assert.strictEqual(off.d, 'off'); assert.strictEqual(off.q, false); ok('turning the PIN off also turns off the disguise and quick exit');

  assert.deepStrictEqual(t.errors, [], 'console errors: ' + t.errors.join(' | ')); ok('no console errors or warnings');

  // ---- install name and icon (only exist on http/https pages, so serve the test build locally)
  const http = require('http'), fs = require('fs'), path = require('path');
  const srv = http.createServer((q, r) => { const f = q.url.startsWith('/sw.js') ? 'sw.js' : 'debug.html'; r.writeHead(200, { 'content-type': f === 'sw.js' ? 'text/javascript' : 'text/html; charset=utf-8' }); r.end(fs.readFileSync(path.join(__dirname, '..', 'out', f))); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const ctx2 = await t.browser.newContext({ viewport: { width: 412, height: 860 }, serviceWorkers: 'block' }); const p2 = await ctx2.newPage();
  const pwa = () => p2.evaluate(() => { const m = document.querySelector('link[rel=manifest]'); return { mf: m ? JSON.parse(decodeURIComponent(m.href.replace(/^data:[^,]*,/, ''))) : null, icon: document.querySelector('link[rel=icon]').href, touch: (document.querySelector('link[rel=apple-touch-icon]') || {}).href, title: document.title }; });
  await p2.goto(base); await p2.waitForTimeout(500); await p2.click('[data-a=obDemo]'); await p2.waitForTimeout(900); await p2.reload(); await p2.waitForTimeout(700);
  const plain = await pwa(); assert(plain.mf && /Lumina/i.test(plain.mf.name)); ok('normal install name: "' + plain.mf.name + '"');
  await p2.evaluate(() => window.__LC.Store.setSettings({ disguise: 'calc' })); await p2.reload(); await p2.waitForTimeout(700);
  const disg = await pwa(); assert.strictEqual(disg.mf.name, 'Calculator'); assert.strictEqual(disg.mf.short_name, 'Calculator'); assert(!/lumina|cycle|period|women|health/i.test(JSON.stringify(disg.mf))); assert(disg.icon.startsWith('data:image/png') && disg.icon !== plain.icon && disg.touch !== plain.touch); ok('disguised install: name "Calculator", no app words in the manifest, a calculator icon instead of the app icon');
  assert(!/lumina|cycle/i.test(disg.title)); await ctx2.close(); srv.close(); ok('page title carries no app name');
  await t.browser.close(); console.log('SAFESPACE ALL OK');
})().catch(async e => { console.error('FAIL', e); try { console.error((global.__t && global.__t.errors || []).join('\n')); await global.__t.shot('FAIL-safespace'); } catch (_) { } process.exit(1); });
