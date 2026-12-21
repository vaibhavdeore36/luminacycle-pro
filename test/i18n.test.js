/* Language engine: packs, patterns, validation, country help, built-in pack hygiene (no browser) */
const { execSync } = require('child_process'); execSync('node build.js test', { cwd: __dirname + '/..', stdio: 'pipe' });
const fs = require('fs'), path = require('path'), vm = require('vm');
const B = require('./bundle.js'); const { I18N, LANG_INFO, Locale, LOCAL_HELP, COUNTRY_INFO, PACK_FORMAT, GUIDES } = B;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL: ' + m); } };
const root = path.join(__dirname, '..'), core = fs.readFileSync(root + '/src/js/01-core.js', 'utf8');
const listOf = name => eval(new RegExp('const ' + name + ' = (\\[[^\\]]*\\])').exec(core)[1]);
const LANGS = listOf('LANGS'), COUNTRIES = listOf('COUNTRIES');
const T = s => I18N.t(s);

/* ---- the language and country lists agree everywhere ---- */
ok(LANGS.length === 23 && LANGS[0] === 'en', 'English plus the 22 scheduled languages: ' + LANGS.length);
ok(JSON.stringify(LANGS.slice().sort()) === JSON.stringify(Object.keys(LANG_INFO).sort()), 'LANG_INFO matches the settings list');
ok(JSON.stringify(COUNTRIES.slice().sort()) === JSON.stringify(Object.keys(COUNTRY_INFO).sort()) && JSON.stringify(COUNTRIES.slice().sort()) === JSON.stringify(Object.keys(LOCAL_HELP).concat('IN').sort()), 'countries match: ' + COUNTRIES);
for (const l of LANGS) { const i = LANG_INFO[l]; ok(typeof i.e === 'string' && i.e.length > 1, l + ' has an English name'); ok(typeof i.n === 'string', l + ' has a native name field'); ok(l === 'mni' || l === 'sat' ? i.n === '' : i.n.length > 0, l + ' native name'); ok(!!i.rtl === ['ks', 'sd', 'ur'].includes(l), l + ' direction'); }
ok(LANG_INFO.hi.loc === 'hi-IN' && LANG_INFO.mr.loc === 'mr-IN', 'date locales for Hindi and Marathi');

/* ---- translating: exact, pattern, number pattern, recursion, rows, emoji ---- */
ok(T('Save') === 'Save', 'English is untouched before a pack is chosen');
ok(I18N.add('hi', { 'Save': 'सहेजें', 'Peak': 'चरम', 'Good morning, {0}': 'सुप्रभात, {0}', '{#0} days': '{#0} दिन', 'in {#0} days': '{#0} दिन में', 'Fertility: {0}': 'प्रजनन: {0}', 'Sources: {0}': 'स्रोत: {0}', 'until {0}': '{0} तक', 'Cycle day {#0}': 'चक्र का दिन {#0}', '{#0} of {#1} unlocked': '{#1} में से {#0} खुले' }, { by: 'tester', rev: 'native' }) === 10, 'pack added with 10 strings');
ok(T('Save') === 'Save', 'a pack that is added but not chosen changes nothing');
ok(I18N.use('hi') === 'hi' && I18N.cur() === 'hi', 'switch to Hindi');
ok(T('Save') === 'सहेजें', 'exact key');
ok(T('  Save \n') === '  सहेजें \n', 'surrounding whitespace is kept');
ok(T('Save\n   ') === 'सहेजें\n   ', 'trailing whitespace is kept');
ok(T('Good morning, Asha') === 'सुप्रभात, Asha', 'pattern keeps the name');
ok(T('Good morning, A.  B.') === 'सुप्रभात, A. B.', 'whitespace inside is normalised for matching');
ok(T('3 days') === '3 दिन' && T('2.5 days') === '2.5 दिन' && T('2,5 days') === '2,5 दिन', 'number pattern');
ok(T('in 16 days') === '16 दिन में', 'longer pattern wins over the shorter one');
ok(T('Log this days') === 'Log this days' && T('x days') === 'x days' && T('a day') === 'a day', 'a number pattern does not match words');
ok(T('Cycle day 13') === 'चक्र का दिन 13', 'number pattern with prefix');
ok(T('2 of 10 unlocked') === '10 में से 2 खुले', 'placeholders can swap places');
ok(T('Fertility: Peak') === 'प्रजनन: चरम', 'a captured phrase is translated too');
ok(T('Fertility: Unknown') === 'प्रजनन: Unknown', 'an unknown captured phrase stays');
ok(T('Sources: ' + 'a'.repeat(80)) === 'स्रोत: ' + 'a'.repeat(80), 'a capture of 80 characters matches');
ok(T('Sources: ' + 'a'.repeat(81)) === 'Sources: ' + 'a'.repeat(81), 'a longer capture does not (sentences are not rewritten)');
ok(T('until the end of the day and then some more words that go on') === 'until the end of the day and then some more words that go on' && T('until the cycle ends') === 'until the cycle ends' && T('until 22 Dec') === '22 Dec तक', 'a sentence is not rewritten by a pattern; a date is');
ok(T('Peak · 3 days') === 'चरम · 3 दिन', 'a row joined by a dot is translated part by part');
ok(T('Peak · Unknown') === 'चरम · Unknown', 'a row with an unknown part keeps it');
ok(T('Peak, 3 days') === 'Peak, 3 days', 'commas are not split in ordinary text');
ok(I18N.trText('Peak, 3 days', true) === 'चरम, 3 दिन', 'commas are split in labels');
ok(T('🌿 Peak') === '🌿 चरम' && T('+ Save') === '+ सहेजें' && T('· 3 days') === '· 3 दिन', 'a leading emoji or sign is kept');
ok(T('Nothing here') === 'Nothing here', 'unknown text is unchanged');
ok(T(12) === 12 && T(null) === null && T(undefined) === undefined, 'non-strings pass through');
const t0 = Date.now(); for (let i = 0; i < 300; i++) T('until ' + 'x'.repeat(230) + ' ' + i); T('a'.repeat(5000) + ' days'); ok(Date.now() - t0 < 500, 'long text is quick: ' + (Date.now() - t0) + ' ms');
ok(I18N.use('xx') === 'en' && T('Save') === 'Save', 'an unknown language falls back to English');
ok(I18N.use('constructor') === 'en' && I18N.use('__proto__') === 'en', 'inherited property names are not languages');
I18N.use('hi'); ok(I18N.use('') === 'en' && I18N.use(null) === 'en', 'empty means English');
ok(I18N.loc() === undefined, 'English uses the device date format');
I18N.use('hi'); ok(I18N.loc() === undefined || /^hi-IN/.test(I18N.loc()), 'Hindi date format: ' + I18N.loc());
ok(I18N.info('hi').by === 'tester' && I18N.info('hi').rev === 'native' && I18N.info('hi').src === 'built-in', 'built-in info');
ok(I18N.has('hi') && !I18N.has('ta') && !I18N.has('en') && I18N.langs().includes('hi'), 'has / langs');
ok(I18N.auto('hi') === 'hi' && I18N.auto('ta') === 'en' && I18N.auto('') === 'en', 'auto: explicit choice only if a pack exists; no device language in node');
const setNav = v => Object.defineProperty(globalThis, 'navigator', { value: v, configurable: true, writable: true }); setNav({ languages: ['ta-IN', 'hi-IN'] }); ok(I18N.auto('') === 'hi', 'auto: first device language that has a pack'); setNav({ languages: ['en-GB'] }); ok(I18N.auto('') === 'en', 'auto: English device'); setNav({ languages: ['mr'], language: 'mr' }); ok(I18N.auto('hi') === 'hi' && I18N.auto('') === 'en', 'auto: an explicit choice beats the phone language (mr has no pack yet here)'); setNav({}); ok(I18N.auto('') === 'en', 'auto: no language list'); delete globalThis.navigator;
ok(I18N.remove('hi') === false && I18N.has('hi'), 'built-in packs cannot be removed');

/* ---- imported packs: validation ---- */
const good = () => ({ format: PACK_FORMAT, version: 1, lang: 'ta', name: 'Tamil', strings: { Save: 'x1', Cancel: 'x2', Delete: 'x3', Edit: 'x4', Today: 'x5', Menu: 'x6' } });
const P = o => I18N.parse(o);
ok(!P(good()).err && P(good()).n === 6 && P(good()).lang === 'ta', 'a good pack is accepted');
for (const [m, o] of [['null', null], ['array', []], ['string', 'x'], ['no format', {}], ['wrong format', Object.assign(good(), { format: 'other' })], ['version 2', Object.assign(good(), { version: 2 })], ['version text', Object.assign(good(), { version: '1' })], ['English', Object.assign(good(), { lang: 'en' })], ['unknown language', Object.assign(good(), { lang: 'xx' })], ['__proto__ language', Object.assign(good(), { lang: '__proto__' })], ['constructor language', Object.assign(good(), { lang: 'constructor' })], ['array language', Object.assign(good(), { lang: ['ta'] })], ['no strings', Object.assign(good(), { strings: null })], ['array strings', Object.assign(good(), { strings: ['a', 'b', 'c', 'd', 'e', 'f'] })], ['too few', Object.assign(good(), { strings: { a: 'b', c: 'd' } })]]) ok(!!P(o).err, 'rejected: ' + m);
const big = {}; for (let i = 0; i < 6001; i++) big['k' + i] = 'v'; ok(!!P(Object.assign(good(), { strings: big })).err, 'rejected: more than 6000 strings');
const nasty = good(); nasty.strings = JSON.parse('{"__proto__":"x","constructor":"y","prototype":"z","A1":"ok1","A2":"ok2","A3":"ok3","A4":"ok4","A5":"ok5","long":"' + 'v'.repeat(641) + '","num":5,"obj":{"a":1}}'); nasty.strings[('k'.repeat(321))] = 'v';
const pn = P(nasty); ok(!pn.err && pn.n === 5 && !Object.prototype.hasOwnProperty.call(pn.strings, '__proto__') && !Object.prototype.hasOwnProperty.call(pn.strings, 'constructor') && Object.keys(pn.strings).every(k => /^A\d$/.test(k)), 'unsafe, oversize and non-text entries are dropped: ' + (pn.n || pn.err));
ok(Object.getPrototypeOf(pn.strings) === Object.prototype && ({}).x === undefined && ({}).polluted === undefined, 'no prototype pollution');
const ctl = good(); ctl.strings.Save = 'a\u0000b\u202ec\u2066d\u001fe'; const pc = P(ctl); ok(pc.strings.Save === 'a\u0000b\u202ec\u2066d\u001fe', 'parse keeps the raw text; it is cleaned when added');
I18N.add('ta', pc.strings, pc.meta); I18N.use('ta'); ok(T('Save') === 'abcde', 'control and direction-override characters are removed when a pack is used: ' + JSON.stringify(T('Save')));
ok(I18N.info('ta').src === 'imported' && I18N.info('ta').rev === 'none', 'imported packs are never shown as reviewed even if the file says so');
const rv = good(); rv.reviewed = 'clinician'; rv.translator = 'Dr X'; const pr = P(rv); I18N.add('ta', pr.strings, pr.meta); ok(I18N.info('ta').rev === 'none' && I18N.info('ta').by === 'Dr X', 'a self-declared review is ignored; the translator name is kept');
const rtl = good(); rtl.lang = 'ur'; const pu = P(rtl); I18N.add('ur', pu.strings, pu.meta); ok(I18N.info('ur').dir === 'rtl', 'Urdu is right-to-left'); const rt2 = good(); rt2.lang = 'ur'; rt2.dir = 'ltr'; const pu2 = P(rt2); I18N.add('ur', pu2.strings, pu2.meta); ok(I18N.info('ur').dir === 'ltr', 'a pack may say ltr');
ok(I18N.remove('ta') === true && !I18N.has('ta') && I18N.cur() === 'en', 'an imported pack can be removed (and English returns when it was in use)');
ok(I18N.add('ta', { a: 'b' }) === 1 && I18N.add('en', { a: 'b' }) === 0 && I18N.add('zz', { a: 'b' }) === 0 && I18N.add('__proto__', { a: 'b' }) === 0 && I18N.add('ta', null) === 0, 'add() only accepts supported languages'); I18N.remove('ta');
/* patterns from a file: too many placeholders, broken regex characters, oversized keys */
I18N.add('ta', { '{0}{1}{2}{3}{4} x': 'bad', 'a(b|c)* [x] {0} $': '{0}!', 'Plain (x) {#0}': '{#0}?', '{0}': 'catch-all', ['x'.repeat(321)]: 'no' }, { src: 'imported' }); I18N.use('ta');
ok(T('a(b|c)* [x] hello $') === 'hello!', 'regex characters in keys are literal: ' + T('a(b|c)* [x] hello $')); ok(T('zzz') === 'zzz' && T('hello') === 'hello', 'a key that is only placeholders (a catch-all) is ignored'); ok(T('Plain (x) 5') === '5?' && T('Plain (x) five') === 'Plain (x) five', 'brackets and number placeholders'); ok(T('abcde x') !== 'bad', 'keys with more than 4 placeholders are ignored');
I18N.remove('ta'); I18N.use('en');

/* ---- built-in packs ---- */
const loadPack = l => { const ctx = { PACKS: {} }; vm.runInNewContext(fs.readFileSync(root + '/src/js/21-pack-' + l + '.js', 'utf8'), ctx); return ctx.PACKS[l]; };
const NEED = { hi: 1200, mr: 200 }, SCRIPT = /[\u0900-\u097F]/;
const PH = s => (s.match(/\{#?\d\}/g) || []).map(x => x.replace('#', '')).sort().join('');
const files = fs.readdirSync(root + '/src/js').filter(f => /^21-pack-/.test(f)).map(f => f.slice(8, -3));
ok(files.join() === 'hi,mr', 'built-in packs: ' + files);
for (const l of files) {
  const pk = loadPack(l), S = pk.strings, ks = Object.keys(S);
  ok(ks.length >= NEED[l], l + ' has enough strings: ' + ks.length);
  ok(pk.meta && /machine-assisted draft/.test(pk.meta.by) && pk.meta.rev === 'none', l + ' is honestly labelled as an unreviewed draft: ' + JSON.stringify(pk.meta));
  let nonScript = [], badPh = [], html = [], longK = [], proto = 0, equal = [];
  for (const k of ks) { const v = S[k]; if (typeof v !== 'string' || !v.trim()) { html.push('empty:' + k); continue; } if (k.length > 320) longK.push(k.slice(0, 30)); if (v.length > 640) longK.push('v:' + k.slice(0, 30)); if (/[<>]|javascript:/i.test(v) || (/https?:/i.test(v) && !/https?:/i.test(k))) html.push(k.slice(0, 40)); if (/^(__proto__|constructor|prototype)$/.test(k)) proto++; if (PH(k) !== PH(v)) badPh.push(k.slice(0, 50)); if (!SCRIPT.test(v)) nonScript.push(k); if (k === v) equal.push(k); }
  ok(!longK.length, l + ' key and value sizes: ' + longK.slice(0, 3)); ok(!html.length, l + ' values are plain text: ' + html.slice(0, 3)); ok(!proto, l + ' no unsafe keys'); ok(!badPh.length, l + ' placeholders match: ' + badPh.slice(0, 3).join(' | '));
  ok(nonScript.length <= ks.length * 0.02, l + ' nearly every value uses the native script (' + nonScript.length + ' do not): ' + nonScript.slice(0, 5).join(' | '));
  ok(equal.length === 0, l + ' no value equal to its key: ' + equal.slice(0, 3));
  /* health content must NOT be translated by a UI pack: guide titles, paragraphs, bullets and sentences from them all stay English */
  I18N.add(l, S, pk.meta); I18N.use(l);
  const sample = []; for (const g of GUIDES) { sample.push(g.t); for (const b of g.b) { if (b[0] === 'ul') sample.push(...b[1]); else if (b[0] === 'def' || b[0] === 'tbl') b[1].forEach(r => sample.push(...r)); else if (b[0] !== 'fig') sample.push(b[1]); } }
  const changed = sample.filter(x => typeof x === 'string' && x.length > 30 && T(x) !== x);
  ok(sample.length > 300 && changed.length === 0, l + ' guide text stays English (' + sample.length + ' strings; changed: ' + changed.slice(0, 3).map(x => x.slice(0, 50)).join(' | ') + ')');
  const lumi = ['What is a normal cycle length?', 'Is it normal to have cramps?', 'When should I see a doctor?', 'Phase playbook: Make the most of high-energy days', 'Focus-heavy, solo and administrative work often suits this phase', 'Hormones fall in the days before a period.', 'until the cycle ends and the results come back', 'Weight goals are only for adults'].filter(x => T(x) !== x);
  ok(lumi.length === 0, l + ' no accidental pattern matches on sentences: ' + lumi.join(' | '));
  I18N.use('en');
}
const hi = loadPack('hi').strings;
for (const [k, v] of [['Today', 'आज'], ['Calendar', 'कैलेंडर'], ['Health', 'सेहत'], ['More', 'और'], ['Menstrual', 'माहवारी'], ['Fertile window', 'उपजाऊ अवधि'], ['Cancel', 'रद्द करें']]) ok(!(k in hi) || hi[k] === v || SCRIPT.test(hi[k]), 'Hindi ' + k + ' → ' + hi[k]);
const hiSafety = ['Emergency 112', 'I am not a doctor and I cannot diagnose. If something worries you, please see one.', 'Lumi shares general health information based on your logs. It is not a diagnosis and does not replace your doctor.', 'This app does not diagnose or treat any condition. Speak to a healthcare professional about health concerns — in an emergency, call your local emergency number.', 'Give doses, or tell you to start, stop or mix medicines.'];
ok(hiSafety.every(k => k === 'Emergency 112' || (k in hi && SCRIPT.test(hi[k]))) && 'Emergency {#0}' in hi, 'the disclaimers and the emergency chip are translated into Hindi');
const tpl = (() => { const pk = loadPack('hi'); I18N.add('hi', pk.strings, pk.meta); return I18N.template('hi'); })();
ok(tpl.format === PACK_FORMAT && tpl.version === 1 && tpl.lang === 'hi' && tpl.dir === 'ltr' && tpl.reviewed === 'none' && Object.keys(tpl.strings).length >= 1200, 'template: ' + Object.keys(tpl.strings).length + ' keys');
ok('Good morning, {0}' in tpl.strings && '{#0} days' in tpl.strings, 'the template lists the pattern keys too');
ok(I18N.template('ta') && Object.keys(I18N.template('ta').strings).length === Object.keys(tpl.strings).length && Object.values(I18N.template('ta').strings).filter(Boolean).length === 0, 'a language without a pack gets a blank template (same keys, no values)');
ok(I18N.template('ur').dir === 'rtl' && I18N.template('ur').name === LANG_INFO.ur.n, 'template direction and name');
const filled = JSON.parse(JSON.stringify(I18N.template('ta'))); ok(!!P(filled).err, 'a blank pack cannot be loaded (nothing translated)'); ['Save', 'Cancel', 'Delete', 'Edit', 'Today'].forEach((k, i) => { filled.strings[k] = 'tr' + i; }); ok(!P(filled).err && P(filled).n === 5, 'a pack with five translations can be loaded');
ok(!JSON.stringify(tpl).includes('"__proto__"'), 'template has no unsafe keys');

/* ---- country help: only verified numbers, written for India otherwise ---- */
const verified = new Set(['24', '999', '116', '123', '0800', '1111', '911', '988', '116123', '08001111']);
const digits = JSON.stringify(LOCAL_HELP).replace(/https?:\/\/[^"]+/g, '').match(/\d+/g) || [];
ok(digits.every(d => verified.has(d)), 'GB / US help lists only verified numbers: ' + digits.filter(d => !verified.has(d)));
ok(LOCAL_HELP.GB.em === '999' && LOCAL_HELP.US.em === '911' && LOCAL_HELP.ZZ.em === 'your local emergency number', 'emergency numbers');
ok(LOCAL_HELP.GB.btn.crisis.n === '116123' && LOCAL_HELP.GB.btn.child.n === '08001111' && LOCAL_HELP.US.btn.crisis.n === '988' && !LOCAL_HELP.US.btn.child && !LOCAL_HELP.GB.btn.women && !LOCAL_HELP.ZZ.btn.crisis, 'only the verified call buttons exist');
for (const cc of ['GB', 'US']) ok(LOCAL_HELP[cc].src.length > 0 && LOCAL_HELP[cc].src.every(s => /^https:\/\/(www\.merseycare\.nhs\.uk|988lifeline\.org|www\.cdc\.gov)\//.test(s.u)), cc + ' numbers come with official sources');
Locale._cc = () => 'IN'; ok(Locale.india() && Locale.cc() === 'IN' && !Locale.indiaOnly(), 'India by default');
ok(Locale.fix('Call 112 now.', 'IN') === 'Call 112 now.', 'India text is untouched');
Locale._cc = () => 'GB'; ok(!Locale.india() && Locale.indiaOnly() && Locale.cc() === 'GB', 'country switch');
ok(Locale.fix('Call 112 now.') === 'Call 999 now.', 'GB emergency number');
ok(/112|14416|181|1098|India/.test(Locale.fix('Tele-MANAS 14416, Women Helpline 181, Childline 1098 and 112', 'GB')) === false, 'no Indian numbers are left in GB text: ' + Locale.fix('Tele-MANAS 14416, Women Helpline 181, Childline 1098 and 112', 'GB'));
ok(Locale.fix('Tele-MANAS (14416) is free and any time.', 'GB').startsWith('Samaritans on 116 123 is free'), 'verified claim kept for Samaritans: ' + Locale.fix('Tele-MANAS (14416) is free and any time.', 'GB'));
ok(!/free/.test(Locale.fix('Women Helpline 181 is free, confidential and open 24 hours.', 'GB')) && Locale.fix('Women Helpline 181 is free, confidential and open 24 hours.', 'GB') === 'A local women’s helpline can help.', 'unverified "free" claims are dropped: ' + Locale.fix('Women Helpline 181 is free, confidential and open 24 hours.', 'GB'));
ok(Locale.fix('Childline 1098 is free and any time.', 'GB') === 'Childline on 0800 1111 is free and any time.' || Locale.fix('Childline 1098 is free and any time.', 'GB') === 'Childline on 0800 1111 can help.', 'GB Childline: ' + Locale.fix('Childline 1098 is free and any time.', 'GB'));
ok(Locale.fix('Childline 1098 is free and any time.', 'US') === 'A local child helpline can help.' || /^A local child helpline/.test(Locale.fix('Childline 1098 is free and any time.', 'US')), 'US has no verified child line: ' + Locale.fix('Childline 1098 is free and any time.', 'US'));
ok(Locale.fix('Tele-MANAS 14416 is free and any time.', 'US').startsWith('The 988 Suicide & Crisis Lifeline (call or text 988)'), 'US crisis line, capitalised at the start of a sentence: ' + Locale.fix('Tele-MANAS 14416 is free and any time.', 'US'));
ok(Locale.fix('Call 112 (112 in India).', 'ZZ') === 'Call your local emergency number.' || /your local emergency number/.test(Locale.fix('Call 112 (112 in India).', 'ZZ')), 'ZZ: ' + Locale.fix('Call 112 (112 in India).', 'ZZ'));
ok(Locale.fix('See 112.', 'ZZ') === 'See your local emergency number.' && Locale.fix('112 works everywhere.', 'ZZ').startsWith('Your local emergency number'), 'ZZ wording and capital letters');
ok(Locale.fix(5, 'GB') === 5 && Locale.fix(null, 'GB') === null && Locale.fix('x', 'XX') === 'x', 'odd input passes through');
const L = [{ n: '112', l: 'Emergency' }, { n: '14416', l: 'Tele-MANAS' }, { n: '1098', l: 'Childline' }, { n: '181', l: 'Women' }];
ok(JSON.stringify(Locale.help(L, 'IN')) === JSON.stringify(L), 'India buttons unchanged');
ok(JSON.stringify(Locale.help(L, 'GB').map(x => x.n)) === '["999","116123","08001111"]', 'GB buttons: ' + JSON.stringify(Locale.help(L, 'GB').map(x => x.n)));
ok(JSON.stringify(Locale.help(L, 'US').map(x => x.n)) === '["911","988"]', 'US buttons');
ok(Locale.help(L, 'ZZ').length === 0, 'ZZ has no call buttons (none are verified)');
ok(Locale.help(null, 'GB') === null && Locale.help([], 'GB').length === 0, 'help() with nothing');
Locale._cc = () => 'XX'; ok(Locale.cc() === 'IN', 'an unknown country means India'); Locale._cc = () => 'IN';

console.log(bad ? `i18n FAILED (${bad}/${n})` : `i18n ALL OK (${n})`); process.exit(bad ? 1 : 0);
