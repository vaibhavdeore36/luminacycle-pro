/* Wave 3 · pure logic: Together (care menu, circle, messages in en/hi/mr, ready-made words, share links) */
const B = require('./bundle.js');
const { Together, cleanSettings, IO, Engine, dnOf } = B;
let fails = 0, n = 0;
const ok = (name, cond, extra) => { n++; if (!cond) { fails++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const dn = s => Math.round(Date.parse(s + 'T00:00:00Z') / 86400000);
const T = dn('2026-12-27');
const DEV = /[\u0900-\u097F]/;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  /* ---------- the lists are complete and honest ---------- */
  for (const [nm, list] of [['HELP', Together.HELP], ['AVOID', Together.AVOID], ['SYMS', Together.SYMS]]) {
    ok(nm + ' ids are unique', new Set(list.map(x => x.id)).size === list.length);
    ok(nm + ' has English, Hindi and Marathi for every item', list.every(x => x.en && x.hi && x.mr), list.filter(x => !(x.en && x.hi && x.mr)).map(x => x.id));
    ok(nm + ' Hindi and Marathi are in Devanagari', list.every(x => DEV.test(x.hi) && DEV.test(x.mr)));
    ok(nm + ' items are short enough to read on a card', list.every(x => x.en.length <= 70 && x.hi.length <= 80 && x.mr.length <= 80));
  }
  ok('WORDS ids unique and all three languages present', new Set(Together.WORDS.map(w => w.id)).size === Together.WORDS.length && Together.WORDS.every(w => w.en && DEV.test(w.hi) && DEV.test(w.mr) && w.t));
  ok('ready-made words stay short (a text, not an essay)', Together.WORDS.every(w => w.en.length <= 160 && w.hi.length <= 170 && w.mr.length <= 170));
  ok('KIT ids unique, everyday items only', new Set(Together.KIT.map(k => k.id)).size === Together.KIT.length && Together.KIT.every(k => k.t && k.t.length <= 80));
  const everything = JSON.stringify([Together.HELP, Together.AVOID, Together.SYMS, Together.WORDS, Together.KIT, Together.ROLES]);
  ok('no doses, brands or diagnoses anywhere in the new content', !/\b\d+\s?(mg|mcg|ml|iu)\b|tablet|capsule|paracetamol|ibuprofen|mefenamic|naproxen|diagnos|prescrib(e|ing) |you have |you should take/i.test(everything));
  ok('the only medicine line is a reminder of her own doctor\u2019s advice', Together.HELP.filter(x => /medicine|औषध|दवा/.test(x.en + x.hi + x.mr)).map(x => x.id).join() === 'remind' && /my doctor advised/.test(Together.HELP.find(x => x.id === 'remind').en));

  /* ---------- clean: hostile and odd input ---------- */
  const d0 = Together.clean(undefined);
  ok('defaults are empty and safe', eq(d0, Together.defaults()) && d0.lang === '' && d0.priv === null && d0.circle.length === 0 && d0.kit.length === 0);
  ok('junk types fall back to defaults', ['x', 5, [], true, null].every(j => eq(Together.clean(j), Together.defaults())));
  const hostile = {
    help: ['warm', 'bogus', 'warm', '<img src=x onerror=alert(1)>', 5, null, 'quiet'], avoid: 'jokes', kit: ['pads', 'pads', 'nope'],
    mine: { help: ['  my   own   thing  ', 'MY OWN THING', '', '<b>x</b>', 'a'.repeat(200), 'e\u0000vil\u202E', 7, 'four', 'five', 'six'], avoid: { a: 1 } },
    circle: [{ id: 'abc', n: ' Rohan ', r: 'partner' }, { id: 'abc', n: 'Dup id', r: 'wizard' }, { n: '' }, null, 'str', { n: 'x'.repeat(99), r: 'mum' }, { n: 'E', r: 'friend' }, { n: 'F' }, { n: 'G' }, { n: 'H' }],
    lang: 'fr', priv: 'yes'
  };
  const hc = Together.clean(hostile);
  ok('unknown ids, duplicates and non-strings are dropped from the menu', eq(hc.help, ['warm', 'quiet']) && eq(hc.avoid, []) && eq(hc.kit, ['pads']));
  ok('own words: trimmed, de-duplicated, capped at 4 of 60 characters, control characters removed', hc.mine.help.length === 4 && hc.mine.help[0] === 'my own thing' && hc.mine.help.every(s => s.length <= 60 && !/[\u0000-\u001F\u202E]/.test(s)) && eq(hc.mine.avoid, []), hc.mine);
  ok('HTML in own words is kept as plain text, never executed (the screens escape it)', hc.mine.help.includes('<b>x</b>'));
  ok('circle: at most five, names capped at 30, unknown roles become "other", ids made unique', hc.circle.length === 5 && hc.circle[0].n === 'Rohan' && hc.circle[0].r === 'partner' && hc.circle[1].r === 'other' && new Set(hc.circle.map(p => p.id)).size === 5 && hc.circle.every(p => p.n.length <= 30 && /^[a-z0-9]{1,12}$/.test(p.id)), hc.circle);
  ok('bad language and non-boolean privacy flag are reset', hc.lang === '' && hc.priv === null);
  ok('clean is idempotent', eq(Together.clean(hc), hc));
  ok('clean never mutates its input', (() => { const x = Object.freeze({ help: Object.freeze(['warm']), circle: Object.freeze([Object.freeze({ n: 'A' })]) }); try { Together.clean(x); return true; } catch (e) { return false; } })());
  ok('good values survive unchanged', eq(Together.clean({ help: ['quiet', 'warm'], lang: 'mr', priv: true }), Object.assign(Together.defaults(), { help: ['warm', 'quiet'], lang: 'mr', priv: true })));
  const sur = Together.clean({ mine: { help: ['ok\uD83D', '\uDE00bad', 'fine \u{1F600} end', 'x'.repeat(59) + '\u{1F600}'] }, circle: [{ n: 'Mo\uD83D\uDE00nica\uD800' }] });
  ok('lone surrogate halves are removed so links can always be built', sur.mine.help.every(s => { try { encodeURIComponent(s); return true; } catch (e) { return false; } }) && sur.mine.help.includes('fine \u{1F600} end') && (() => { try { encodeURIComponent(sur.circle[0].n); return true; } catch (e) { return false; } })());

  /* ---------- dates in each language ---------- */
  const w30 = new Date('2026-12-30T00:00:00Z').getUTCDay();
  ok('English date has weekday, day and month', Together.dateText('en', dn('2026-12-30'), T).plain === ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][w30] + ' 30 Dec' && w30 === 3);
  ok('Hindi date uses Hindi weekday and month', Together.dateText('hi', dn('2026-12-30'), T).plain === 'बुधवार, 30 दिसंबर');
  ok('Marathi date takes the "च्या" ending right after the month', Together.dateText('mr', dn('2026-12-30'), T).gen === 'बुधवार, 30 डिसेंबरच्या' && Together.dateText('mr', dn('2026-12-30'), T).plain === 'बुधवार, 30 डिसेंबर');
  ok('the year appears only when it is not this year', !/2026/.test(Together.dateText('en', dn('2026-12-30'), T).plain) && /Sat 2 Jan 2027/.test(Together.dateText('en', dn('2027-01-02'), T).plain) && Together.dateText('mr', dn('2027-01-02'), T).gen.endsWith('2027 च्या'));
  ok('all twelve months and seven weekdays exist in every language', Together.LANGS.every(l => Together.MON[l].length === 12 && Together.WD[l].length === 7 && Together.MON[l].every(Boolean)));

  /* ---------- "coming up" is only offered when the app has a fresh prediction ---------- */
  const pr = o => ({ pred: Object.assign({ nextStart: T + 5, margin: 2, stale: false, daysToPeriod: 5 }, o) });
  ok('soon: fresh prediction is offered with its margin', eq(Together.soon(pr(), { stage: 'cycle' }, T), { date: T + 5, days: 5, margin: 2 }));
  ok('soon: due today is fine', Together.soon(pr({ nextStart: T }), { stage: 'teen' }, T).days === 0);
  ok('soon: stale, missing, past or far-off predictions are not offered', [pr({ stale: true }), pr({ nextStart: null }), pr({ nextStart: T - 1 }), pr({ nextStart: T + 61 }), pr({ nextStart: NaN }), {}, null].every(m => Together.soon(m, { stage: 'cycle' }, T) === null));
  ok('soon: not offered in pregnancy or after menopause', Together.soon(pr(), { stage: 'preg' }, T) === null && Together.soon(pr(), { stage: 'meno' }, T) === null);
  ok('soon: margin is capped and never negative', Together.soon(pr({ margin: 40 }), { stage: 'cycle' }, T).margin === 14 && Together.soon(pr({ margin: -3 }), { stage: 'cycle' }, T).margin === 0 && Together.soon(pr({ margin: 0 }), { stage: 'cycle' }, T).margin === 0);

  /* ---------- messages ---------- */
  const D = T + 3, base = { kind: 'soon', lang: 'en', date: D, margin: 2, today: T };
  const en = Together.message(base);
  ok('soon (English): date, margin and a thank-you, no name', en.ok && /my period is likely to start around \w{3} \d+ \w{3} \(give or take 2 days\)\./.test(en.text) && /Thank you for understanding/.test(en.text) && !/undefined|null|\{|\}/.test(en.text), en.text);
  ok('soon: margin of 1 is singular, 0 is left out', /give or take 1 day\)/.test(Together.message(Object.assign({}, base, { margin: 1 })).text) && !/give or take/.test(Together.message(Object.assign({}, base, { margin: 0 })).text) && !/give or take/.test(Together.message(Object.assign({}, base, { margin: null })).text));
  ok('soon without a date says so instead of inventing one', eq(Together.message({ kind: 'soon', lang: 'en' }), { ok: false, why: 'nodate', kind: 'soon', lang: 'en' }) && Together.message({ kind: 'soon', date: NaN }).why === 'nodate');
  const hi = Together.message(Object.assign({}, base, { lang: 'hi' })), mr = Together.message(Object.assign({}, base, { lang: 'mr' }));
  ok('Hindi and Marathi messages are in Devanagari with the date in their own words', hi.ok && mr.ok && DEV.test(hi.text) && DEV.test(mr.text) && /दिसंबर/.test(hi.text) && /डिसेंबरच्या/.test(mr.text) && /2 दिन आगे-पीछे/.test(hi.text) && /2 दिवस पुढे-मागे/.test(mr.text), [hi.text, mr.text]);
  ok('Hindi ends with a danda and Marathi with a full stop', /\)।\n/.test(hi.text) && /आहे \(2 दिवस पुढे-मागे होऊ शकते\)\.\n/.test(mr.text), mr.text);
  ok('private wording avoids the word "period" in all three languages', !/period/i.test(Together.message(Object.assign({}, base, { priv: true })).text) && !/पीरियड/.test(Together.message(Object.assign({}, base, { lang: 'hi', priv: true })).text) && !/पाळी/.test(Together.message(Object.assign({}, base, { lang: 'mr', priv: true })).text) && /वो दिन/.test(Together.message(Object.assign({}, base, { lang: 'hi', priv: true })).text) && /ते दिवस/.test(Together.message(Object.assign({}, base, { lang: 'mr', priv: true })).text));
  ok('private wording still carries the date', /around \w{3} \d+ \w{3}/.test(Together.message(Object.assign({}, base, { priv: true })).text));
  const hard0 = Together.message({ kind: 'hard', lang: 'en' }), hard2 = Together.message({ kind: 'hard', lang: 'en', syms: ['cramps', 'tired', 'zzz'] });
  ok('symptoms always read in the same order, whatever order she tapped them', Together.message({ kind: 'hard', lang: 'en', syms: ['tired', 'cramps', 'tired'] }).text === Together.message({ kind: 'hard', lang: 'en', syms: ['cramps', 'tired'] }).text);
  ok('hard day: plain line with no symptoms, list with chosen symptoms, unknown ones ignored', /^\u{1F497} Today is a hard day for me\./u.test(hard0.text) && /hard day for me \(tummy cramps, feeling very tired\)\./.test(hard2.text) && !/zzz/.test(hard2.text), hard2.text);
  ok('hard day in Hindi and Marathi', /आज मेरा दिन थोड़ा मुश्किल है \(पेट में दर्द, बहुत थकान\)।/.test(Together.message({ kind: 'hard', lang: 'hi', syms: ['cramps', 'tired'] }).text) && /आज माझा दिवस थोडा कठीण आहे \(पोटदुखी, खूप थकवा\)\./.test(Together.message({ kind: 'hard', lang: 'mr', syms: ['cramps', 'tired'] }).text));
  const lists = Together.message({ kind: 'hard', lang: 'en', help: ['quiet', 'warm'], avoid: ['jokes'], mine: { help: ['Chai at 5'], avoid: ['Talking about work'] } });
  ok('help and avoid lists: her chosen items in menu order, then her own words, as bullets', /What helps me:\n\u2022 a warm drink\n\u2022 some quiet time\n\u2022 Chai at 5\n\nPlease avoid:\n\u2022 jokes about my mood or my period\n\u2022 Talking about work\n\nThank you/.test(lists.text), lists.text);
  ok('lists come back structured for the picture card', lists.sections.length === 2 && lists.sections[0].items.length === 3 && lists.head && lists.foot);
  ok('she can leave the lists out of a message', !/What helps me|Please avoid/.test(Together.message({ kind: 'hard', lang: 'en', help: ['quiet'], avoid: ['jokes'], withHelp: false, withAvoid: false }).text) && /What helps me/.test(Together.message({ kind: 'hard', lang: 'en', help: ['quiet'], avoid: ['jokes'], withAvoid: false }).text) && !/Please avoid/.test(Together.message({ kind: 'hard', lang: 'en', help: ['quiet'], avoid: ['jokes'], withAvoid: false }).text));
  ok('lists are translated, her own words are not', /एक गरम पेय/.test(Together.message({ kind: 'hard', lang: 'hi', help: ['warm'], mine: { help: ['Chai at 5'] } }).text) && /Chai at 5/.test(Together.message({ kind: 'hard', lang: 'mr', mine: { help: ['Chai at 5'] } }).text) && /मला यांनी बरे वाटते:/.test(Together.message({ kind: 'hard', lang: 'mr', help: ['quiet'] }).text));
  const menu = Together.message({ kind: 'menu', lang: 'en', help: ['hug'], avoid: ['relax'] });
  ok('care menu card: title, intro, both lists, no date and no thank-you line', menu.ok && /How to look after me/.test(menu.text) && /Thank you for caring/.test(menu.text) && /a hug/.test(menu.text) && /just relax/.test(menu.text) && menu.foot === '' && !/Heads-up|period/.test(menu.text), menu.text);
  ok('an empty care menu is not shared', Together.message({ kind: 'menu', lang: 'en' }).why === 'empty' && Together.message({ kind: 'menu', lang: 'en', help: ['hug'], withHelp: false }).why === 'empty');
  ok('menu in Hindi and Marathi has translated titles', /मेरा ख़याल कैसे रखें/.test(Together.message({ kind: 'menu', lang: 'hi', help: ['hug'] }).text) && /माझी काळजी कशी घ्यावी/.test(Together.message({ kind: 'menu', lang: 'mr', help: ['hug'] }).text));
  const to = Together.message(Object.assign({}, base, { to: '  Rohan ' }));
  ok('picking someone adds their name on the first line only', to.text.startsWith('Rohan,\n\u{1F497} Heads-up') && to.to === 'Rohan' && (to.text.match(/Rohan/g) || []).length === 1);
  ok('bad kind and bad language fall back to English "coming up"', /Heads-up: my period/.test(Together.message({ kind: 'zzz', lang: 'xx', date: D, today: T }).text));
  ok('message never mutates or depends on its input object shape', (() => { const o = Object.freeze({ kind: 'hard', syms: Object.freeze(['back']), mine: Object.freeze({ help: Object.freeze(['x']) }) }); try { return Together.message(o).ok; } catch (e) { return false; } })());
  /* every combination builds, has no leftovers, and its links can be encoded */
  let combos = 0, bad = [];
  for (const lang of Together.LANGS) for (const kind of ['soon', 'hard', 'menu']) for (const priv of [false, true]) {
    const m = Together.message({ kind, lang, priv, date: D, margin: 3, today: T, syms: Together.SYMS.map(s => s.id), help: Together.HELP.map(x => x.id), avoid: Together.AVOID.map(x => x.id), mine: { help: ['a', 'b', 'c', 'd'], avoid: ['e', 'f', 'g', 'h'] }, to: 'Anu' });
    combos++; if (!m.ok || /undefined|null|\{\w+\}|NaN/.test(m.text) || !Together.waUrl(m.text).startsWith('https://wa.me/?text=') || !Together.smsUrl(m.text).startsWith('sms:?&body=')) bad.push([lang, kind, priv]);
  }
  ok('all ' + combos + ' language × kind × wording combinations build cleanly with the longest possible lists', bad.length === 0, bad);
  ok('the longest message stays under a sensible length for a text', Together.message({ kind: 'hard', lang: 'hi', syms: Together.SYMS.map(s => s.id), help: Together.HELP.map(x => x.id), avoid: Together.AVOID.map(x => x.id), mine: { help: ['x'.repeat(60), 'y'.repeat(60), 'z'.repeat(60), 'w'.repeat(60)], avoid: ['x'.repeat(60)] } }).text.length < 1800);

  /* ---------- share links ---------- */
  const wl = Together.waUrl('Hello & welcome #1\n\u2022 \u{1F497}');
  ok('WhatsApp link opens the chooser (no number stored) and encodes everything', wl === 'https://wa.me/?text=Hello%20%26%20welcome%20%231%0A%E2%80%A2%20%F0%9F%92%97', wl);
  ok('SMS link works on phones that need "&body"', Together.smsUrl('Hi there') === 'sms:?&body=Hi%20there');
  ok('links survive text that would break encodeURIComponent', Together.waUrl('bad\uD83D') !== '' && Together.smsUrl(undefined) === 'sms:?&body=' && Together.waUrl(null) === 'https://wa.me/?text=');

  /* ---------- who can see what ---------- */
  ok('"partner" is not offered under 18, but is for adults and when age is unknown', !Together.rolesFor(15).some(r => r[0] === 'partner') && Together.rolesFor(18).some(r => r[0] === 'partner') && Together.rolesFor(null).some(r => r[0] === 'partner'));
  ok('the partner words are adult-only; everything else is for everyone', !Together.wordsFor(16).some(w => w.id === 'partner') && Together.wordsFor(16).length === Together.WORDS.length - 1 && Together.wordsFor(30).length === Together.WORDS.length && Together.wordsFor(null).length === Together.WORDS.length);
  ok('ready-made words resolve per language, unknown language falls back to English', Together.wordText('mum', 'hi') === Together.WORDS[0].hi && Together.wordText('mum', 'zz') === Together.WORDS[0].en && Together.wordText('nope', 'en') === '');
  ok('count() summarises her menu', eq(Together.count({ help: ['warm', 'quiet'], mine: { help: ['x'] }, avoid: ['jokes'], circle: [{ n: 'A' }], kit: ['pads', 'wipes'] }), { help: 3, avoid: 1, people: 1, kit: 2 }) && eq(Together.count(null), { help: 0, avoid: 0, people: 0, kit: 0 }));

  /* ---------- settings: restore and backup ---------- */
  const cs = cleanSettings({ together: { help: ['warm', 'zzz'], circle: [{ n: 'Asha', r: 'sister' }], lang: 'hi', priv: true, mine: { help: ['Tea'] } } }, {});
  ok('restore keeps a good Together menu', eq(cs.together.help, ['warm']) && cs.together.circle[0].n === 'Asha' && cs.together.lang === 'hi' && cs.together.priv === true && cs.together.mine.help[0] === 'Tea');
  ok('restore ignores junk Together data', cleanSettings({ together: 'x' }, {}).together === undefined && eq(cleanSettings({ together: [1] }, {}).together, Together.defaults()));
  ok('a junk value for Together does not break the other settings', cleanSettings({ together: 7, theme: 'dark' }, {}).theme === 'dark');
  const today = dnOf('2026-12-09'), demo = Engine.makeDemo(today), prof = B.cleanProfile(Object.assign({ id: 'p1', name: 'Test' }, demo));
  const sbase = { theme: 'dark', accent: 'rose', textScale: 1, units: { temp: 'C', weight: 'kg' }, weekStart: 1, haptics: true, reduceMotion: false, discreet: false, brand: { name: 'Acme', tagline: '', clinic: '' } };
  const tg = Together.clean({ help: ['warm', 'hug'], avoid: ['jokes'], mine: { help: ['Chai at 5'] }, circle: [{ id: 'a1', n: 'Rohan', r: 'partner' }], lang: 'mr', priv: false, kit: ['pads'] });
  const pkg = await IO.buildBackup({ activeId: 'p1', profiles: { p1: prof }, settings: Object.assign({}, sbase, { together: tg }) }, { scope: 'all', settings: true });
  const nrm = await IO.normalise(IO.detect(JSON.stringify(pkg)));
  ok('backup with a Together menu verifies and brings it back', nrm.checksumOk === true && nrm.settings.together && eq(Together.clean(nrm.settings.together), tg) && nrm.settings.together.circle[0].n === 'Rohan');
  const tam = JSON.parse(JSON.stringify(pkg)); tam.data.settings.together.circle[0].n = 'Someone else';
  ok('editing the saved menu is detected', (await IO.normalise(IO.detect(JSON.stringify(tam)))).checksumOk === false);
  const pkg0 = await IO.buildBackup({ activeId: 'p1', profiles: { p1: prof }, settings: Object.assign({}, sbase) }, { scope: 'all', settings: true });
  ok('older settings without Together still verify', (await IO.normalise(IO.detect(JSON.stringify(pkg0)))).checksumOk === true);

  console.log(fails ? `WAVE3 PURE FAILED ${fails} of ${n}` : `WAVE3 PURE ALL OK (${n} checks)`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
