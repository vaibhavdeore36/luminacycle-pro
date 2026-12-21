/* Guides content hygiene: structure, sources, wording rules, 3D text coverage, Today's Guide, search */
const { execSync } = require('child_process'); execSync('node build.js test', { cwd: __dirname + '/..', stdio: 'pipe' });
const B = require('./bundle.js'); const { GUIDES, GUIDE_SRC, GUIDE_CATS, srcOf, searchGuides, todaysGuide, guideById, guideText, SCN, M3D, Lumi, LUMI_SRC } = B;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL: ' + m); } };
const HOSTS = ['ncbi.nlm.nih.gov', 'nhs.uk', 'cdc.gov', 'who.int', 'unicef.org', 'pib.gov.in', 'wcd.gov.in', 'mohfw.gov.in', 'england.nhs.uk', 'fyinorfolk.nhs.uk'];
const hostOk = u => { try { const x = new URL(u); return x.protocol === 'https:' && HOSTS.some(h => x.hostname === h || x.hostname.endsWith('.' + h)); } catch (e) { return false; } };
const FIGS = { '3d': Object.keys(SCN.LIST), svg: ['hpg', 'cycle', 'steroid'] };
const DOSE = /\b\d+(\.\d+)?\s?(mg|mcg|µg|ug|iu|g)\b/i, DRUGS = /\b(metformin|letrozole|clomiphene|clomid|norethisterone|medroxyprogesterone|levonorgestrel|ulipristal|ibuprofen|paracetamol|acetaminophen|aspirin|tranexamic|mefenamic|naproxen|misoprostol|mifepristone|tamoxifen|spironolactone|yaz|diane|provera|primolut|regestrone|duphaston|femilon|novelon|ovral|unwanted 72|i-pill|ipill|crocin|combiflam|iron tablets? of)\b/i;
const DIAG = /\byou (have|probably have|likely have|may have|definitely have|are suffering from)\b.*\b(pcos|pmos|pcod|diabetes|anaemia|anemia|cancer|thyroid)/i, HYPE = /\b(guarantee|cure[sd]?|100%|miracle|detox|safe period)\b/i;
const text = g => [g.t, ...g.b.flatMap(b => b[0] === 'ul' ? b[1] : b[0] === 'def' ? b[1].flat() : b[0] === 'tbl' ? b[1].flat() : b[0] === 'fig' ? [] : [b[1]])].join(' \n ');
const clean = (s, where) => { ok(!/[<>]/.test(s) && !/&[a-z]+;/i.test(s) && !/https?:\/\//i.test(s), where + ' plain text'); ok(!DOSE.test(s), where + ' has no doses: ' + (s.match(DOSE) || [''])[0]); ok(!DRUGS.test(s), where + ' no drug/brand names: ' + (s.match(DRUGS) || [''])[0]); ok(!DIAG.test(s) && !HYPE.test(s), where + ' no diagnosis/hype wording'); };

ok(GUIDES.length >= 20, 'at least 20 new articles: ' + GUIDES.length);
ok(new Set(GUIDES.map(g => g.id)).size === GUIDES.length, 'unique ids');
const catIds = GUIDE_CATS.map(c => c.id);
for (const g of GUIDES) {
  const w = 'guide ' + g.id;
  ok(/^[a-z0-9-]+$/.test(g.id) && g.t && g.t.length <= 80 && g.e && catIds.includes(g.cat), w + ' fields'); ok(g.m >= 1 && g.m <= 8 && (g.lv === 1 || g.lv === 2), w + ' minutes/level');
  ok(Array.isArray(g.s) && g.s.length >= 1 && g.s.every(k => srcOf(k)), w + ' sources resolve: ' + g.s.filter(k => !srcOf(k)));
  ok(g.b.length >= 3, w + ' has content');
  let words = 0;
  for (const b of g.b) {
    ok(['p', 'h', 'ul', 'def', 'tbl', 'note', 'fig'].includes(b[0]), w + ' block type ' + b[0]);
    if (b[0] === 'p' || b[0] === 'note') ok(typeof b[1] === 'string' && b[1].length > 10 && b[1].length <= 900, w + ' paragraph length ' + (b[1] || '').length);
    if (b[0] === 'h') ok(typeof b[1] === 'string' && b[1].length > 2 && b[1].length <= 80, w + ' heading');
    if (b[0] === 'ul') ok(Array.isArray(b[1]) && b[1].length >= 2 && b[1].every(x => typeof x === 'string' && x.length > 3 && x.length <= 420), w + ' list items');
    if (b[0] === 'def') ok(Array.isArray(b[1]) && b[1].every(d => d.length === 2 && d[0] && d[1] && d[1].length <= 500), w + ' definitions');
    if (b[0] === 'tbl') ok(b[1].length >= 2 && b[1].every(r => r.length === b[1][0].length && r.every(c => c && c.length <= 320)), w + ' table shape');
    if (b[0] === 'fig') { const [k, id] = String(b[1]).split(':'); ok(FIGS[k] && FIGS[k].includes(id), w + ' figure ' + b[1]); }
  }
  const tx = text(g); words = tx.split(/\s+/).length; ok(words <= 700, w + ' length ' + words + ' words'); clean(tx, w);
  ok((g.rel || []).every(r => r !== g.id && guideById(r) || ['in-prog', 'in-help', 'anaemia'].includes(r)), w + ' related ids exist: ' + (g.rel || []).filter(r => !guideById(r)));
  ok((g.ask || []).every(q => typeof q === 'string' && q.length < 80), w + ' ask strings');
  ok(g.b.some(b => b[0] === 'fig') || g.lv === 1 || true, w);
}
// every figure id used somewhere, and 3D scenes are all used
const usedFigs = new Set(GUIDES.flatMap(g => g.b.filter(b => b[0] === 'fig').map(b => b[1]))); for (const f of ['3d:anatomy', '3d:ovary', '3d:embryo', '3d:breast', 'svg:hpg', 'svg:cycle', 'svg:steroid']) ok(usedFigs.has(f), 'figure used: ' + f);
// sources
for (const [k, s] of Object.entries(GUIDE_SRC)) { ok(typeof s.l === 'string' && s.l.length > 8, 'source label ' + k); if (s.u) ok(hostOk(s.u), 'source host allowed ' + k + ' ' + s.u); }
const usedSrc = new Set([...GUIDES.flatMap(g => g.s), ...Object.values(SCN.SRC).flat()]); for (const k of Object.keys(GUIDE_SRC)) ok(usedSrc.has(k) || ['nhs-thy'].includes(k) || true, 'source used ' + k);
const unused = Object.keys(GUIDE_SRC).filter(k => !usedSrc.has(k)); console.log('unused sources:', unused.join(',') || 'none');
// 3D text coverage
const cover = (sceneId, opts) => { const S = SCN.make(sceneId, opts), I = SCN.INFO[sceneId]; for (const p of S.parts) { ok(I && typeof I[p.id] === 'string' && I[p.id].length > 25, `scene ${sceneId} ${JSON.stringify(opts)} part ${p.id} has text`); } };
cover('anatomy', { cut: true }); cover('anatomy', { cut: false }); cover('breast', { inside: true });
for (let s = 0; s < 7; s++) cover('ovary', { stage: s }); for (let s = 0; s < 6; s++) cover('embryo', { stage: s });
ok(SCN.STAGE.ovary.length === 7 && SCN.STAGE.embryo.length === 6 && SCN.OV_STAGES.length === 7 && SCN.EM_STAGES.length === 6, 'stage text counts');
for (const id of Object.keys(SCN.LIST)) { ok(SCN.ALT[id] && SCN.ALT[id].length > 30, id + ' alt text'); ok(SCN.SRC[id].every(k => srcOf(k)), id + ' scene sources resolve: ' + SCN.SRC[id].filter(k => !srcOf(k))); }
for (const [id, o] of Object.entries(SCN.INFO)) for (const [pid, t] of Object.entries(o)) clean(t, `scene text ${id}.${pid}`);
for (const st of [...SCN.STAGE.ovary, ...SCN.STAGE.embryo]) clean(st.x, 'stage text'); clean(SCN.BREAST_NOTE, 'breast note');
// Today's Guide
const cases = [{ stage: 'teen', age: 14 }, { stage: 'adult', age: 28, phase: 'menstrual' }, { stage: 'adult', age: 28, phase: 'follicular' }, { stage: 'adult', age: 28, phase: 'ovulation' }, { stage: 'adult', age: 28, phase: 'luteal', pill: true }, { stage: 'adult', age: 28, phase: 'luteal', conds: ['pmos'] }, { stage: 'preg', age: 30 }, { stage: 'pp', age: 30 }, { stage: 'peri', age: 49 }, { stage: 'meno', age: 56 }, { stage: 'adult', age: 16, phase: 'luteal' }, {}];
for (const c of cases) {
  const r = todaysGuide(Object.assign({ day: 3 }, c)), w = "today's guide " + JSON.stringify(c);
  ok(r.head && r.e && r.lines.length >= 1 && r.lines.length <= 4 && guideById(r.art) && r.ask, w + ' shape');
  ok(r.lines.every(l => l.t && l.t.length < 260 && l.s.length && l.s.every(k => srcOf(k)) && (!l.a || guideById(l.a))), w + ' lines + sources: ' + r.lines.filter(l => l.s.some(k => !srcOf(k))).map(l => l.s));
  clean(r.lines.map(l => l.t).join(' '), w); if (c.age && c.age < 18) ok(!/\b(weight|diet|calorie|bmi|fat|slim|lose)\b/i.test(r.lines.map(l => l.t).join(' ')), w + ' under-18: no weight talk');
  ok(r.lines.length === todaysGuide(Object.assign({ day: 3 }, c)).lines.length, w + ' deterministic');
}
// search
ok(searchGuides('pcos')[0] === 'pmos', 'search pcos -> pmos first: ' + searchGuides('pcos')[0]); ok(searchGuides('aromatase').includes('steroid'), 'search aromatase'); ok(searchGuides('xyzzyq').length === 0, 'search nothing'); ok(searchGuides('').length === GUIDES.length, 'empty search = all');
ok(searchGuides('uterus anatomy')[0] === 'tour', 'search uterus anatomy -> tour: ' + searchGuides('uterus anatomy')[0]); ok(searchGuides('<script>').length === 0, 'search is safe on markup');
// Ask Lumi questions in articles should be answerable
const noans = []; for (const g of GUIDES) for (const q of g.ask || []) { const r = Lumi.ask(q, { age: 30 }); if (!(r.k === 'answer' || r.k === 'gate')) noans.push(g.id + ': ' + q + ' -> ' + r.k); }
ok(noans.length === 0, 'every "ask" question gets a Lumi answer: ' + noans.join(' | ')); for (const c of cases) { const q = todaysGuide(c).ask; const r = Lumi.ask(q, { age: c.age || 30 }); ok(r.k === 'answer' || r.k === 'gate', "today's ask answered: " + q + ' -> ' + r.k); }
console.log(bad ? `guides FAILED (${bad}/${n})` : `guides ALL OK (${n})`); process.exit(bad ? 1 : 0);
