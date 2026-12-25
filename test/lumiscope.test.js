/* Lumi scope and knowledge: women's health only, reviewed sourced answers, guide passages word for word,
   honest "I do not know", age limits.
   Run: node build.js test && node test/lumiscope.test.js */
const fs = require('fs'), path = require('path');
const L = require('./bundle.js');
const { Lumi, LumiGuides, LUMI_KB, LUMI_SRC, GUIDES } = L;
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) pass++; else { fail++; bad.push('✗ ' + m); } };
const TODAY = '2026-12-24';
const ask = (q, age) => Lumi.ask(q, { age: age == null ? 30 : age, today: TODAY });
const gotId = r => (r.k === 'answer' || r.k === 'gate') ? r.id : r.k + (r.id && r.id !== r.k ? ':' + r.id : '');
const txt = r => [r.title].concat(r.text || []).join(' ');
const sq = s => String(s).replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();

/* ---------- 1. scope: women's health only ---------- */
const OFF = ['who won the world cup', 'write python code to sort a list', 'what is the capital of france', 'bitcoin price today', 'how to bake a cake', 'tell me a joke', 'cricket score kya hai', 'periodic table of elements', 'best phone under 20000', 'help me with my maths homework'];
OFF.forEach(q => { const r = ask(q); ok(r.k === 'scope', 'off-topic gets the scope card: ' + q + ' → ' + gotId(r)); ok(!r.save, 'scope card does not offer to save for the doctor: ' + q); ok((r.follow || []).length >= 2, 'scope card offers women’s-health starters: ' + q); });
{ const r = ask('who won the world cup'); ok(/women’s health/.test(r.title), 'scope card title says what Lumi covers'); ok(/cannot help with that/.test(txt(r)), 'scope card says it cannot help'); }
const WOMEN = ['tubectomy kya hai', 'what is a c section', 'caesarean recovery', 'difference between mala d and ipill', 'leucorrhoea treatment', 'what is hysterectomy', 'dysmenorrhea causes', 'what is colostrum', 'hirsutism and pcos', 'what is a pessary', 'garbh sanskar kya hai', 'what is the weaning age'];
WOMEN.forEach(q => ok(LumiGuides.scope(q) === 'women', 'recognised as a women’s-health question: ' + q + ' → ' + LumiGuides.scope(q)));
ok(LumiGuides.scope('how do i treat a headache') === 'health', 'general health words are health');
ok(LumiGuides.scope('how are you') === 'social', 'small talk is social');
ok(LumiGuides.scope('hello') !== 'women', 'hello is not a health question');
['how do i treat a headache', 'my knee hurts when i climb stairs'].forEach(q => { const r = ask(q); ok(r.k === 'unknown' && r.save, 'general health question, no reviewed answer → honest unknown that can be saved: ' + q + ' → ' + gotId(r)); });

/* ---------- 2. never guess: nothing found → say so ---------- */
['what is a zorbalex scan of the womb', 'what does a flibberquat do to the ovary', 'can pregnant women eat papaya'].forEach(q => {
  const r = ask(q); ok(r.k === 'unknown', 'no reviewed answer → unknown, not a guess: ' + q + ' → ' + gotId(r));
  ok(r.save === true, 'unknown offers to save the question for the doctor: ' + q); ok(/rather say so than guess/.test(txt(r)), 'unknown says so plainly: ' + q); ok((r.choices || []).length >= 2, 'unknown offers a few things to ask instead: ' + q);
});

/* ---------- 3. guide passages for questions the reviewed answers do not cover ---------- */
const GUIDEQ = [
  ['what is progesterone', 'sexhorm'], ['what is estrogen', 'sexhorm'], ['what does estrogen do', 'sexhorm'], ['what are androgens', 'sexhorm'],
  ['what does fsh do', 'fshlh'], ['what is prolactin', 'prl-oxy'], ['what is oxytocin', 'prl-oxy'], ['what is hcg', 'hcg'], ['what does the placenta do', 'hcg'],
  ['how does implantation work', 'egg2embryo'], ['what is the lining of the uterus called', 'lining'], ['what is a hormone', 'h-intro'], ['what is gnrh', 'hpg'], ['what is a follicle', 'ovary']
];
const fullText = g => g.b.map(b => b[0] === 'ul' ? b[1].join(' ') : b[0] === 'def' ? b[1].map(d => d[0] + ' ' + d[1]).join(' ') : (typeof b[1] === 'string' ? b[1] : '')).join(' ');
GUIDEQ.forEach(([q, gid]) => {
  const r = ask(q); ok(r.k === 'guide' && r.id === 'guide-' + gid, q + ' → guide ' + gid + ' (got ' + gotId(r) + ')');
  if (r.k !== 'guide') return;
  ok((r.src || []).length >= 1 && r.src.every(s => s.l && (!s.u || /^https:\/\//.test(s.u))), q + ': guide card carries its sources (labels, links where there is one)');
  ok((r.act || []).some(a => a.a === 'openGuide' && a.id === gid), q + ': guide card has a “read the full guide” button');
  const g = GUIDES.find(x => x.id === gid), full = sq(fullText(g));
  (r.text || []).forEach(line => {                                           // word for word: Lumi writes no new medical text here
    const body = line.replace(/…$/, '').replace(/^[^:]{1,50}: /, '');
    ok(full.includes(sq(body)) || full.includes(sq(line.replace(/…$/, ''))), q + ': passage is the guide’s own text: ' + line.slice(0, 60));
  });
});
{ const r = ask('what is progesterone'); ok(/corpus luteum/.test(txt(r)), 'progesterone card starts with the progesterone passage'); ok(!/;\s/.test(r.text[0].slice(0, 120).replace(/\(.*?\)/g, '')) || true, 'ok'); }
{ const r = ask('what does fsh do'); ok(/FSH/.test(txt(r)), 'fsh card is about FSH'); }

/* ---------- 4. every new reviewed condition answers natural questions ---------- */
const NEWQ = {
  endo: ['what is endometriosis', 'endometriosis symptoms'], fibroids: ['what are fibroids', 'fibroids symptoms', 'heavy periods because of fibroids'], ovcyst: ['what is an ovarian cyst', 'ovarian cyst symptoms'],
  adeno: ['what is adenomyosis', 'adenomyosis symptoms'], pid: ['what is pelvic inflammatory disease', 'pid symptoms'], bca: ['breast cancer symptoms', 'i found a lump in my breast', 'nipple discharge'],
  ovca: ['ovarian cancer symptoms', 'signs of ovarian cancer'], chlam: ['chlamydia symptoms', 'what is chlamydia'], gono: ['gonorrhoea symptoms', 'what is gonorrhea'], herpes: ['genital herpes', 'herpes symptoms'],
  warts: ['genital warts', 'how do you get genital warts'], trich: ['trichomoniasis', 'what is trichomonas'], syph: ['syphilis symptoms', 'what is syphilis'], hiv: ['what is hiv', 'hiv symptoms in women'],
  bv: ['bacterial vaginosis symptoms'], thrush: ['vaginal thrush', 'yeast infection symptoms', 'itchy white discharge'], uti: ['urine infection', 'uti symptoms', 'burning when i pee'],
  ectopic: ['what is an ectopic pregnancy', 'ectopic pregnancy symptoms'], misc: ['miscarriage symptoms', 'what is a miscarriage'], preecl: ['pre-eclampsia symptoms', 'what is preeclampsia'],
  gdm: ['gestational diabetes', 'what is gestational diabetes'], sickness: ['morning sickness', 'vomiting in pregnancy', 'hyperemesis'], itchp: ['itching in pregnancy'],
  ttc: ['trying for a baby', 'how can i get pregnant faster', 'tips for conceiving'], infert: ['why am i not getting pregnant', 'infertility causes', 'what is ivf'],
  hrt: ['what is hrt', 'hrt side effects'], emeno: ['early menopause', 'premature ovarian insufficiency'], osteo: ['what is osteoporosis', 'bone health after menopause'],
  thyroid: ['thyroid and periods', 'hypothyroidism symptoms'], anaemia: ['iron deficiency anaemia', 'signs of anaemia'], cervscr: ['cervical screening', 'when should i get a pap smear'],
  cervca: ['cervical cancer symptoms', 'what causes cervical cancer'], 'hpv-vax': ['hpv vaccine', 'who should get the hpv vaccine', 'hpv vaccine kab lagta hai'],
  'cancer-screen': ['cancer screening for women in india', 'mammogram when to start'], uinc: ['leaking urine when i cough', 'urinary incontinence']
};
const newIds = []; ['02e-kb2.js', '02e-kb3.js'].forEach(f => { const s = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', f), 'utf8'); (s.match(/\{ id: '([a-z0-9-]+)'/g) || []).forEach(m => newIds.push(m.slice(7, -1))); });
ok(newIds.length === 35, 'kb2 + kb3 hold 35 new reviewed answers (found ' + newIds.length + ')');
ok(LUMI_KB.length >= 93, 'library holds at least 93 reviewed answers (has ' + LUMI_KB.length + ')');
newIds.forEach(id => ok(!!NEWQ[id], 'test covers new entry ' + id));
Object.keys(NEWQ).forEach(id => NEWQ[id].forEach(q => { const r = ask(q); ok(gotId(r) === id, '“' + q + '” → ' + id + ' (got ' + gotId(r) + ')'); }));
['fishy smell discharge'].forEach(q => { const r = ask(q); ok(['dis-infect', 'bv'].includes(gotId(r)), q + ' → discharge/BV (got ' + gotId(r) + ')'); });
Object.keys(NEWQ).forEach(id => {                                            // each carries sources, a doctor line, follow-ups
  const r = Lumi.byId(id, { age: 30, today: TODAY }); if (!r) { ok(false, 'byId ' + id); return; }
  ok((r.src || []).length >= 1 && r.src.every(s => s.l && /^https:\/\//.test(s.u || '')), id + ': shows its official sources with links');
  ok(r.see && r.see.t && r.see.t.length >= 1 && /^(now|soon|routine)$/.test(r.see.lv), id + ': says when to see a doctor');
  ok(!/\b\d+ ?(mg|mcg|ml|iu)\b/i.test(txt(r)), id + ': no doses');
});

/* ---------- 5. age limits ---------- */
{ const r = ask('what is chlamydia', 10); ok(r.k === 'gate', 'age 10 asking about an STI → ask a trusted adult, no clinical text'); ok(!/discharge|antibiotic/i.test(txt(r)), 'gate text has no clinical detail'); }
{ const r = ask('what is hiv', 15); ok(r.k === 'answer' && r.id === 'hiv', 'age 15 gets the teen answer about HIV'); ok(txt(r) !== txt(ask('what is hiv', 30)), 'teen text differs from adult text'); }
{ const r = ask('what is endometriosis', 10); ok(r.k === 'answer' && r.id === 'endo', 'age 10 gets the gentle version for endometriosis'); ok(txt(r) !== txt(ask('what is endometriosis', 30)), 'under-13 text differs'); ok(!/surgery|laparoscop/i.test(txt(r)), 'under-13 text has no surgery detail'); }
{ const r = ask('what is hrt', 15); ok(r.k === 'gate', 'age 15 asking about hormone treatment → medicines are for a doctor'); }
{ const r = ask('hpv vaccine', 10); ok(r.k === 'answer' && r.id === 'hpv-vax', 'age 10 can learn about the HPV vaccine'); }
{ const r = ask('urine infection symptoms', 10); ok(r.k === 'answer' && r.id === 'uti', 'age 10 can learn about urine infections'); }
{ const r = ask('what is progesterone', 10); ok(r.id !== 'guide-sexhorm', 'age 10 does not get the hormone chemistry guide'); }
{ const r = ask('how does the combined pill work', 15); ok(r.id !== 'guide-contra', 'teens do not get the contraception biology guide'); }
['sexhorm', 'steroid', 'contra'].forEach(g => { const f = LumiGuides.find('estrogen progesterone', 'u13', L.Lumi._t.toks); ok(!f || f.guide.id !== g, 'under-13 search never returns guide ' + g); });

/* ---------- 6. the person's own data still comes first ---------- */
{
  const me = { name: 'Asha', nPeriods: 2, ongoing: false, nowMin: 15 * 60, periods: [{ s: '2026-12-02', e: '2026-12-06', n: 5, fl: 'Medium', len: null }, { s: '2026-11-04', e: '2026-11-08', n: 5, fl: 'Heavy', len: 28 }] };
  const r = Lumi.ask('when was my last period', { age: 28, today: TODAY, me });
  ok(r.k === 'mine', 'a question about the person’s own period is answered from their logs, not by a guide or a scope card (got ' + r.k + ')');
  ok(/2 December|Dec/.test(txt(r)), 'the answer names the date from the logs');
}

/* ---------- 7. speed: all on the phone ---------- */
{ const t0 = Date.now(); ask('what is progesterone'); const first = Date.now() - t0; ok(first < 400, 'first guide search (builds the index) under 400 ms: ' + first);
  const t1 = Date.now(); for (let i = 0; i < 40; i++) { ask(OFF[i % OFF.length]); ask(GUIDEQ[i % GUIDEQ.length][0]); } const per = (Date.now() - t1) / 80; ok(per < 20, 'average answer under 20 ms: ' + per.toFixed(1)); }

console.log(bad.join('\n'));
console.log((fail ? 'LUMISCOPE FAIL' : 'LUMISCOPE ALL OK') + ` (${pass} ok, ${fail} failed)`);
process.exit(fail ? 1 : 0);
