const { launch } = require('./pw.js'); const assert = require('assert');
const ok = m => console.log('  ✓', m);
(async () => {
  const t = await launch(); global.__t = t; const { page } = t; const L = fn => page.evaluate(fn);
  const pin = async d => { for (const c of d) await page.click(`#lock [data-a=pk][data-k="${c}"]`); await page.waitForTimeout(400); };
  const privacy = async () => { await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(250); await page.click('.page [data-a=openPrivacy]'); await page.waitForTimeout(450); };
  await page.goto(t.url); await page.waitForTimeout(400);
  await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
  assert(await L(() => window.isSecureContext)); ok('file:// is a secure context (WebCrypto available)');

  // ---- PIN lock
  await privacy(); await page.click('.sheet [data-a=lockSetup]'); await page.waitForTimeout(300);
  await page.fill('.dlg input[data-f=a]', '24'); await page.fill('.dlg input[data-f=b]', '24'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(300);
  assert(await page.isVisible('.dlg .dlg-err')); ok('too-short PIN rejected');
  await page.fill('.dlg input[data-f=a]', '2468'); await page.fill('.dlg input[data-f=b]', '2469'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(300);
  assert(await page.isVisible('.dlg .dlg-err')); ok('mismatching PINs rejected');
  await page.fill('.dlg input[data-f=b]', '2468'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(900);
  assert.strictEqual(await L(() => window.__LC.Store.settings.lock.on), true); ok('PIN lock enabled');
  const raw = await L(() => localStorage.getItem('luminacycle_pro_v3')); assert(!raw.includes('"2468"') && !raw.includes(':2468')); assert(raw.includes('"hash"')); ok('only a salted hash of the PIN is stored');
  await page.reload(); await page.waitForTimeout(700);
  assert(await page.isVisible('#lock .pad-grid')); assert.strictEqual(await page.locator('#view').innerText().then(x => x.trim().length), 0); ok('app starts locked; nothing rendered behind the lock');
  await t.shot('50-lock');
  await pin('1111'); assert((await page.innerText('#lk-m')).includes('Incorrect')); ok('wrong PIN rejected: "' + (await page.innerText('#lk-m')) + '"');
  await pin('2468'); await page.waitForTimeout(500); assert(await page.isHidden('#lock')); assert((await page.innerText('#view')).length > 50); ok('right PIN unlocks');
  // lock now → relock, then lockout after 5 failures
  await L(() => window.__LC.Lock && 0); await page.evaluate(() => document.querySelector('[data-a=lockNow]') ? 0 : 0);
  await page.evaluate(() => window.__LC.A.lockNow()); await page.waitForTimeout(500); assert(await page.isVisible('#lock .pad-grid')); ok('"Lock now" shows the PIN pad');
  for (let i = 0; i < 5; i++) await pin('0000'); assert(/Too many attempts/.test(await page.innerText('#lk-m'))); ok('5 wrong PINs → delay: "' + (await page.innerText('#lk-m')) + '"');
  await pin('2468'); assert(await page.isVisible('#lock .pad-grid')); ok('correct PIN is refused during the delay');
  // forgot → erase
  await page.click('#lock [data-a=pForgot]'); await page.waitForTimeout(300); await page.fill('.dlg input[data-f=c]', 'nope'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(250);
  assert(await page.isVisible('.dlg .dlg-err')); ok('erase needs the word ERASE');
  await page.fill('.dlg input[data-f=c]', 'erase'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(1200);
  assert(await page.isVisible('#ob')); assert.strictEqual(await L(() => localStorage.getItem('luminacycle_pro_v3')), null); ok('"Forgot PIN" erases everything and returns to setup');

  // ---- encryption vault
  await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
  await privacy(); await page.click('.sheet [data-a=vaultOn]'); await page.waitForTimeout(300);
  await page.fill('.dlg input[data-f=a]', 'short'); await page.fill('.dlg input[data-f=b]', 'short'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(250); assert(await page.isVisible('.dlg .dlg-err')); ok('short passphrase rejected');
  await page.fill('.dlg input[data-f=a]', 'purple-giraffe-42'); await page.fill('.dlg input[data-f=b]', 'purple-giraffe-42'); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(2500);
  assert.strictEqual(await L(() => window.__LC.Store.vaultOn), true); ok('vault enabled');
  const enc = await L(() => Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])); const all = enc.map(x => x[1]).join('\n');
  assert(!/Demo|cramps|"flow"|purple-giraffe/.test(all)); assert(enc.some(x => /"enc1"|"lc":"enc1"|ct/.test(x[1]))); ok('localStorage holds ciphertext only (no names, symptoms or passphrase, including snapshots)');
  await page.reload(); await page.waitForTimeout(700);
  assert(await page.isVisible('#vp')); assert.strictEqual((await page.locator('#view').innerText()).trim().length, 0); ok('reload → passphrase screen, nothing rendered');
  await page.fill('#vp', 'wrong-passphrase!'); await page.click('#vb'); await page.waitForTimeout(2200); assert.strictEqual(await page.innerText('#lk-m'), 'Wrong passphrase.'); ok('wrong passphrase rejected');
  await page.fill('#vp', 'purple-giraffe-42'); await page.click('#vb'); await page.waitForTimeout(2500);
  assert(await page.isHidden('#lock')); assert((await page.innerText('#view')).length > 50); assert.strictEqual(await L(() => window.__LC.Store.active().name), 'Demo'); ok('right passphrase unlocks with data intact');
  await page.click('[data-a=tab][data-t=calendar]'); await page.waitForTimeout(300); await page.click('[data-a=tab][data-t=today]'); await page.waitForTimeout(300);
  await page.click('[data-a=qMood][data-id=happy]').catch(() => { }); await page.waitForTimeout(900);
  const enc2 = await L(() => Object.keys(localStorage).map(k => localStorage.getItem(k)).join('\n')); assert(!/Demo|"flow"/.test(enc2)); ok('edits after unlock are still stored encrypted');
  // privacy shield
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(200);
  const shield = await page.isVisible('#shield'); await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(200);
  console.log('  ·', 'privacy shield on app switch (blur setting default):', shield, '→ hidden again:', await page.isHidden('#shield'));
  // vault off
  await privacy(); await page.click('.sheet [data-a=vaultOff]'); await page.waitForTimeout(300); await page.click('.dlg button[type=submit]'); await page.waitForTimeout(1500);
  assert.strictEqual(await L(() => window.__LC.Store.vaultOn), false); assert(/Demo/.test(await L(() => localStorage.getItem('luminacycle_pro_v3')))); ok('vault turned off → plaintext again');
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', String(e).slice(0, 600)); console.error('PAGE ERRORS', global.__t && global.__t.errors); try { global.__t.browser.close(); } catch (x) { } process.exit(1); });
