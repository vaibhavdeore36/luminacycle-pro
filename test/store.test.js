// Store harness: stubbed localStorage, no DOM.
const assert = require('assert');
function makeLS(limit) {
  const m = new Map();
  return { getItem: k => m.has(k) ? m.get(k) : null, setItem(k, v) { v = String(v); let n = v.length; m.forEach((x, key) => { if (key !== k) n += x.length; }); if (limit && n > limit) { const e = new Error('quota'); e.name = 'QuotaExceededError'; throw e; } m.set(k, v); }, removeItem: k => m.delete(k), key: i => [...m.keys()][i], get length() { return m.size; }, _m: m };
}
(async () => {
  const LS = makeLS(); const orig = globalThis.localStorage; Object.defineProperty(globalThis, 'localStorage', { value: LS, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'Object', { value: Object });
  const B = require('./bundle.js'); const { Store, Engine, APP, dnOf, isoOf, localToday, Crypt } = B;
  const ok = m => console.log('  ✓', m);
  // --- init → new
  assert.strictEqual(await Store.init(), 'new'); ok('init → new');
  const p = Store.addProfile({ name: 'Test', goal: 'conceive' }); assert(p.id && Store.active().name === 'Test'); ok('addProfile');
  assert(Store.active().track.bbt === true, 'conceive tracks bbt'); ok('goal → tracking defaults');
  // --- setDay
  const T = Store.today(), iso = isoOf(T), future = isoOf(T + 1);
  assert.strictEqual(Store.setDay(future, d => { d.flow = 3; }), null); ok('future day refused');
  Store.setDay(iso, d => { d.flow = 3; d.sym = { cramps: 2 }; d.note = '<b>x</b>'; });
  assert.strictEqual(Store.active().days[iso].flow, 3); ok('setDay writes');
  Store.setDay(iso, d => { d.flow = 2; });
  Store.setDay(iso, d => { d.flow = 4; });
  assert.strictEqual(Store.active().days[iso].flow, 4);
  assert.strictEqual(Store.undo(), 'Edit ' + iso + ' flow'); // the two rapid flow edits are ONE undo step
  assert.strictEqual(Store.active().days[iso].flow, 3);
  assert.strictEqual(Store.undo(), 'Edit ' + iso + ' flow,note,sym.cramps'); // a different field set stays separate
  assert.strictEqual(Store.active().days[iso], undefined); ok('undo: same-field edits coalesce, different fields stay separate');
  Store.setDay(iso, d => { d.sym = { cramps: 1 }; }); Store.setDay(iso, d => { d.sym = { cramps: 2 }; }); Store.setDay(iso, d => { d.sym = { cramps: 2, bloat: 1 }; });
  assert.strictEqual(Store.undo(), 'Edit ' + iso + ' sym.bloat'); assert.deepStrictEqual(Store.active().days[iso].sym, { cramps: 2 });
  assert.strictEqual(Store.undo(), 'Edit ' + iso + ' sym.cramps'); assert.strictEqual(Store.active().days[iso], undefined); ok('undo: severity cycling of one symptom coalesces; another symptom is its own step');
  assert.strictEqual(Store.canUndo(), false); ok('canUndo false after undo');
  Store.setDay(iso, d => { d.flow = 3; }); Store.setDay(iso, d => { d.flow = 0; delete d.sym; delete d.note; });
  assert.strictEqual(Store.active().days[iso], undefined); ok('empty day removed');
  // --- model cache
  const m1 = Store.model(), m2 = Store.model(); assert.strictEqual(m1, m2); Store.setDay(iso, d => { d.flow = 2; }); assert.notStrictEqual(Store.model(), m1); ok('model cache invalidates on mutate');
  // --- persistence
  await Store.flush(); const saved = JSON.parse(LS.getItem(APP.key)); assert(saved.profiles[p.id]); assert.strictEqual(saved.profiles[p.id].days[iso].flow, 2); ok('persisted to localStorage');
  // --- re-init from storage
  const B2 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  assert.strictEqual(await B2.Store.init(), 'ready'); assert.strictEqual(B2.Store.active().name, 'Test'); ok('reload → ready, data intact');
  // --- corrupt data → snapshot repair or new + corrupt copy kept
  await Store.snapshot('test'); LS.setItem(APP.key, '{not json');
  const B3 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  const st = await B3.Store.init(); assert.strictEqual(st, 'ready'); assert.strictEqual(B3.Store.status.error, 'repaired'); assert([...LS._m.keys()].some(k => k.includes('_corrupt_'))); ok('corrupt storage → repaired from snapshot, corrupt copy kept');
  // --- legacy v2
  LS._m.clear();
  LS.setItem(APP.legacyKey, JSON.stringify({ cycles: [{ start: '2026-10-28', end: '2026-10-30', logs: {} }, { start: '2026-11-24', end: '2026-11-26' }], settings: {} }));
  const B4 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  assert.strictEqual(await B4.Store.init(), 'ready'); assert(Object.keys(B4.Store.active().days).length >= 4); assert.strictEqual(B4.Store.status.error, 'migrated'); ok('legacy v2 migrated');
  // --- profiles + undo delete
  const a = B4.Store.addProfile({ name: 'Second' }); B4.Store.deleteProfile(a.id); assert(!B4.Store.db.profiles[a.id]); assert.strictEqual(B4.Store.undo(), 'Delete profile'); assert(B4.Store.db.profiles[a.id]); ok('delete profile + undo');
  // --- normalizeDB hostility
  const bad = B4.Store.normalizeDB(JSON.parse('{"profiles":{"__proto__":{"name":"x"},"ok1":{"name":"<img src=x onerror=alert(1)>","days":{"2026-01-01":{"flow":99,"sym":{"__proto__":{"a":1}}}}}},"activeId":"nope","settings":{"theme":"hax","lock":{"on":true,"hash":""}}}'));
  assert.strictEqual(({}).a, undefined); assert.deepStrictEqual(Object.keys(bad.profiles), ['ok1']); assert.strictEqual(bad.profiles.ok1.days['2026-01-01'].flow, 5); assert.strictEqual(bad.settings.theme, 'auto'); assert.strictEqual(bad.settings.lock.on, false); ok('hostile DB normalised');
  // --- vault (needs WebCrypto in Node: globalThis.crypto exists in Node 22)
  const V = B4.Store; await V.enableVault('correct horse'); await V.flush();
  const raw = LS.getItem(B4.APP.key); const pkg = JSON.parse(raw); assert.strictEqual(pkg.lc, 'enc1'); assert(!raw.includes('Second')); ok('vault: ciphertext at rest, no plaintext names');
  await V.snapshot('sealed'); const sn = V.snapList()[0]; assert(sn.sealed); ok('sealed snapshot');
  V.setSettings({ accent: 'violet' }); await V.restoreSnapshot(sn.id); ok('sealed snapshot restores with vault key');
  const B5 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  assert.strictEqual(await B5.Store.init(), 'locked'); let bad1 = false; try { await B5.Store.unlock('wrong'); } catch (e) { bad1 = true; } assert(bad1); await B5.Store.unlock('correct horse'); assert(B5.Store.active()); ok('vault: locked on boot, wrong pass rejected, right pass opens');
  await B5.Store.disableVault(); assert(JSON.parse(LS.getItem(B5.APP.key)).profiles); ok('vault disabled → plaintext again');
  // --- quota
  const small = makeLS(3000); Object.defineProperty(globalThis, 'localStorage', { value: small, configurable: true, writable: true });
  const B6 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  await B6.Store.init(); B6.Store.addProfile({ name: 'Q' }); for (let i = 1; i < 60; i++) { const d = isoOf(B6.Store.today() - i); B6.Store.setDay(d, x => { x.flow = 2; x.note = 'n'.repeat(60); }, { silent: true }); }
  await B6.Store.flush(); assert.strictEqual(B6.Store.status.error, 'quota'); ok('quota exceeded surfaces status.error=quota (data stays in memory)');
  // --- erase all is final: nothing is written back afterwards (e.g. by a pagehide flush)
  const LS8 = makeLS(); Object.defineProperty(globalThis, 'localStorage', { value: LS8, configurable: true, writable: true });
  const B8 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  await B8.Store.init(); B8.Store.addProfile({ name: 'Gone' }); await B8.Store.flush(); await B8.Store.snapshot('x'); assert(LS8.getItem(B8.APP.key));
  await B8.Store.eraseAll(); B8.Store.setDay(B8.isoOf(B8.Store.today()), x => { x.flow = 2; }); await B8.Store.flush(); B8.Store.flush();
  assert.strictEqual(LS8.getItem(B8.APP.key), null); assert.strictEqual(LS8.getItem('lc_snapshots_v1'), null); ok('erase all removes everything and blocks later write-backs');
  // --- no localStorage at all
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('denied'); }, configurable: true });
  const B7 = (() => { delete require.cache[require.resolve('./bundle.js')]; return require('./bundle.js'); })();
  assert.strictEqual(await B7.Store.init(), 'new'); B7.Store.addProfile({ name: 'NoLS' }); await B7.Store.flush(); assert.strictEqual(B7.Store.status.persistent, false); ok('no storage → in-memory fallback flagged');
  console.log('STORE ALL OK');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
