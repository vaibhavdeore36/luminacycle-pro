#!/usr/bin/env node
/* Validates LuminaCycle content/data JSON files against content/SCHEMA.md.
   usage: node tools/validate-content.js <file.json> [more files…]   (exit 1 on ERROR) */
const fs = require('fs'), path = require('path');
const V = {
  stage: ['teen', 'cycle', 'preg', 'pp', 'peri', 'meno'], mode: ['ttc', 'contra', 'delay', 'bf'],
  cond: ['pcos', 'thyroid', 'diabetes', 'htn', 'anemia', 'endo', 'fibroid', 'migraine', 'pmdd', 'gdm'],
  phase: ['men', 'fol', 'fert', 'ovu', 'lut', 'pms'], tri: ['1', '2', '3', 1, 2, 3], ppw: ['early', 'mid', 'late'],
  sym: 'cramps head back breast pelvic joint dizzy pelvicpain legcramp swelling migraine bloat nausea vomit crave appetite constip diarr heartburn thirst pica skin oily hairfall hirsut darkpatch drysk itch hairthin fatigue sleep vivid hot chills nightsweat breathless palpit cold restless mood irritable anxious sad foggy panic bodyimg overwhelm babyblues libido dryness painsex discharge itchvag uti freqpee leak postcoital braxton ligament reducedmove leakfluid vision severehead itchpalm afterpain stitch cswound engorge nipple lochiaodor fever chestpain faint lump wtloss wtgain'.split(' '),
  ev: 'stress exam travel illness fever infection injury surgery hospital vaccine diet fasting weight exercise sleep medchange alcohol smoking grief conflict sexual doctor test move festival pain covid ayush supplement other'.split(' '),
  cat: 'basics periods teen conditions contra ttc preg pp meno mind food sexual meds labs rights myths'.split(' '),
  tipcat: 'eat move mind sleep care watch learn'.split(' '), scope: ['global', 'IN', 'GB', 'US']
};
const E = [], W = [];
let cur = '';
const err = m => E.push(cur + ': ' + m), warn = m => W.push(cur + ': ' + m);
const isStr = (s, max, min) => typeof s === 'string' && s.trim().length >= (min || 1) && s.length <= max;
const words = s => (String(s).match(/\S+/g) || []).length;
const url = u => typeof u === 'string' && /^https:\/\/[^\s]+\.[^\s]+$/.test(u);
const tagsOK = (t, where) => {
  if (t == null) return; if (typeof t !== 'object' || Array.isArray(t)) return err(where + ' tags must be an object');
  for (const k of Object.keys(t)) {
    if (k === 'age') { if (!(Array.isArray(t.age) && t.age.length === 2 && t.age.every(Number.isFinite) && t.age[0] <= t.age[1])) err(where + ' tags.age must be [min,max]'); continue; }
    if (!V[k] || ['cat', 'tipcat', 'scope'].includes(k)) { err(where + ' unknown tag key "' + k + '"'); continue; }
    if (!Array.isArray(t[k])) { err(where + ' tags.' + k + ' must be an array'); continue; }
    t[k].forEach(v => { if (!V[k].includes(v)) err(where + ' tags.' + k + ' has unknown value "' + v + '"'); });
  }
};
const doseRe = /\b\d+(\.\d+)?\s?(mg|mcg|µg|ug|iu|ml|g)\b/i;
const noHtml = (s, where) => { if (/<[a-z\/][^>]*>/i.test(s) || /\*\*|^#+\s/m.test(s)) err(where + ' contains HTML/markdown'); };

function articles(a) {
  if (!Array.isArray(a)) return err('must be an array');
  const ids = new Set();
  a.forEach((x, i) => {
    const w = '#' + i + ' ' + (x && x.id);
    if (!x || typeof x !== 'object') return err(w + ' not an object');
    if (!/^(g|in|gb|us)-[a-z0-9-]{3,40}$/.test(x.id || '')) err(w + ' bad id');
    if (ids.has(x.id)) err(w + ' duplicate id'); ids.add(x.id);
    const pre = (x.id || '').split('-')[0], sc = { g: 'global', in: 'IN', gb: 'GB', us: 'US' }[pre];
    if (x.scope !== sc) err(w + ' scope "' + x.scope + '" does not match id prefix (' + sc + ')');
    if (!V.cat.includes(x.cat)) err(w + ' bad cat "' + x.cat + '"');
    if (!isStr(x.title, 80, 6)) err(w + ' title missing or > 80 chars');
    if (!isStr(x.lead, 220, 20)) err(w + ' lead missing or > 220 chars');
    if (!Array.isArray(x.secs) || x.secs.length < 3 || x.secs.length > 6) err(w + ' needs 3-6 secs');
    let wc = words(x.title) + words(x.lead);
    (x.secs || []).forEach((s, j) => {
      const sw = w + ' sec' + j;
      if (!isStr(s.h, 60)) err(sw + ' h missing or > 60 chars');
      if (!s.p && !s.ul) err(sw + ' needs p or ul');
      if (s.p != null) { if (!isStr(s.p, 600)) err(sw + ' p empty or > 600 chars'); wc += words(s.p); noHtml(s.p, sw); }
      if (s.ul != null) { if (!Array.isArray(s.ul) || s.ul.length < 2 || s.ul.length > 7) err(sw + ' ul needs 2-7 items'); (s.ul || []).forEach(u => { if (!isStr(u, 180)) err(sw + ' ul item empty or > 180 chars'); else { wc += words(u); noHtml(u, sw); } }); }
      if (s.p && doseRe.test(s.p) || (s.ul || []).some(u => doseRe.test(u))) warn(sw + ' contains a dose-like number — only OK for official programme schedules');
    });
    if (x.see != null) { if (!Array.isArray(x.see) || x.see.length > 8) err(w + ' see must be an array ≤ 8'); (x.see || []).forEach(u => { if (!isStr(u, 200)) err(w + ' see item empty or > 200'); else wc += words(u); }); }
    if (wc < 200 || wc > 560) warn(w + ' word count ' + wc + ' (target 250-480)');
    tagsOK(x.tags, w);
    if (!Array.isArray(x.src) || x.src.length < 1 || x.src.length > 4 || !x.src.every(url)) err(w + ' src needs 1-4 https URLs');
    if (x.mins != null && !(x.mins >= 1 && x.mins <= 12)) err(w + ' mins out of range');
    if (!(x.see && x.see.length) && ['preg', 'pp', 'conditions', 'periods', 'mind', 'meno'].includes(x.cat)) warn(w + ' has no "see" (when to get help) — recommended for this category');
  });
  console.log(cur + ': ' + a.length + ' articles');
}
function tips(a) {
  if (!Array.isArray(a)) return err('must be an array'); const ids = new Set();
  a.forEach((x, i) => {
    const w = '#' + i + ' ' + (x && x.id);
    if (!/^tp\d{3,4}$/.test(x.id || '')) err(w + ' bad id'); if (ids.has(x.id)) err(w + ' duplicate id'); ids.add(x.id);
    if (!isStr(x.txt, 140, 12)) err(w + ' txt missing or > 140 chars'); else { noHtml(x.txt, w); if (doseRe.test(x.txt)) warn(w + ' dose-like number'); }
    if (!V.tipcat.includes(x.cat)) err(w + ' bad cat'); if (![1, 2, 3].includes(x.pri)) err(w + ' pri must be 1-3');
    if (x.w) { if (typeof x.w !== 'object') err(w + ' w must be an object'); else tagsOK(x.w, w); }
    if (x.art != null && !/^g-[a-z0-9-]{3,40}$/.test(x.art)) err(w + ' art must be a global article id');
  });
  console.log(cur + ': ' + a.length + ' tips'); if (a.length < 250) warn('only ' + a.length + ' tips (target ≥ 250)');
  const by = {}; a.forEach(t => { by[t.cat] = (by[t.cat] || 0) + 1; }); console.log('  by cat:', JSON.stringify(by));
}
function kb(a) {
  if (!Array.isArray(a)) return err('must be an array'); const ids = new Set();
  a.forEach((x, i) => {
    const w = '#' + i + ' ' + (x && x.id);
    if (!/^k\d{3,4}$/.test(x.id || '')) err(w + ' bad id'); if (ids.has(x.id)) err(w + ' duplicate id'); ids.add(x.id);
    if (!Array.isArray(x.q) || x.q.length < 3 || x.q.length > 8 || !x.q.every(q => isStr(q, 100))) err(w + ' q needs 3-8 strings');
    else x.q.forEach(q => { if (/[?.!,;:]/.test(q) || q !== q.toLowerCase()) warn(w + ' q variant should be lowercase without punctuation: "' + q + '"'); });
    if (!isStr(x.a, 450, 30)) err(w + ' a missing or > 450 chars'); else noHtml(x.a, w);
    if (x.art != null && !/^(g|in|gb|us)-[a-z0-9-]{3,40}$/.test(x.art)) err(w + ' bad art id');
    if (x.w) tagsOK(x.w, w);
  });
  console.log(cur + ': ' + a.length + ' kb entries'); if (a.length < 100) warn('only ' + a.length + ' entries (target ≥ 120)');
}
function lex(o) {
  if (!o || !Array.isArray(o.tags)) return err('needs {tags:[…]}'); const seen = new Set();
  o.tags.forEach(t => {
    const w = t && t.id; if (!V.ev.includes(w)) err(w + ' not a valid ev tag'); seen.add(w);
    if (!isStr(t.l, 30)) err(w + ' l missing'); if (!isStr(t.e, 8)) err(w + ' e (emoji) missing');
    const kw = t.kw || {}; [['en', 8], ['hi', 5], ['hing', 5]].forEach(([k, n]) => { if (!Array.isArray(kw[k]) || kw[k].length < n) err(w + ' kw.' + k + ' needs ≥ ' + n); else kw[k].forEach(s => { if (!isStr(s, 40) || s !== s.toLowerCase()) err(w + ' kw.' + k + ' "' + s + '" must be lowercase ≤ 40 chars'); }); });
  });
  V.ev.forEach(e => { if (!seen.has(e)) err('missing tag ' + e); });
  console.log(cur + ': ' + o.tags.length + ' tags');
}
function pregWeeks(o) {
  if (!o || !Array.isArray(o.preg) || !Array.isArray(o.pp)) return err('needs {preg:[…],pp:[…]}');
  const need = []; for (let w = 4; w <= 42; w++) need.push(w); const have = new Set(o.preg.map(x => x.w));
  need.forEach(w => { if (!have.has(w)) err('preg week ' + w + ' missing'); });
  o.preg.forEach(x => { const w = 'preg w' + x.w; if (!isStr(x.size, 40)) err(w + ' size'); if (!isStr(x.baby, 220)) err(w + ' baby (≤ 220 chars)'); if (!isStr(x.you, 220)) err(w + ' you (≤ 220 chars)'); if (!isStr(x['do'], 180)) err(w + ' do (≤ 180 chars)'); });
  const hp = new Set(o.pp.map(x => x.w)); for (let w = 0; w <= 12; w++) if (!hp.has(w)) err('pp week ' + w + ' missing');
  o.pp.forEach(x => { const w = 'pp w' + x.w; if (!isStr(x.you, 300)) err(w + ' you'); if (!isStr(x.baby, 220)) err(w + ' baby'); if (!isStr(x['do'], 180)) err(w + ' do'); });
  console.log(cur + ': ' + o.preg.length + ' pregnancy weeks, ' + o.pp.length + ' postpartum weeks');
}
function myths(a) {
  if (!Array.isArray(a)) return err('must be an array'); const ids = new Set();
  a.forEach((x, i) => { const w = '#' + i + ' ' + (x && x.id);
    if (!/^my-(g|in)\d{2,3}$/.test(x.id || '')) err(w + ' bad id'); if (ids.has(x.id)) err(w + ' duplicate'); ids.add(x.id);
    if (!isStr(x.myth, 120)) err(w + ' myth > 120'); if (!isStr(x.fact, 300)) err(w + ' fact > 300'); if (!V.scope.includes(x.scope)) err(w + ' scope'); tagsOK(x.tags, w);
    if (!Array.isArray(x.src) || !x.src.length || !x.src.every(url)) err(w + ' src needs https URLs'); });
  console.log(cur + ': ' + a.length + ' myths');
}
function meds(o) {
  if (!o || !Array.isArray(o.meds)) return err('needs {meds:[…]}'); const ids = new Set(), all = new Set(o.meds.map(m => m.id));
  const lvl = ['usual', 'ask', 'avoid'];
  o.meds.forEach(m => { const w = m && m.id;
    if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(w || '')) err(w + ' bad id'); if (ids.has(w)) err(w + ' duplicate'); ids.add(w);
    if (!Array.isArray(m.names) || !m.names.length || !m.names.every(n => isStr(n, 50) && n === n.toLowerCase())) err(w + ' names: lowercase strings, ≥ 1');
    if (!isStr(m.cls, 80)) err(w + ' cls'); if (!Array.isArray(m.use) || !m.use.length || m.use.length > 6) err(w + ' use needs 1-6 items');
    if (!['rx', 'otc', 'supp', 'herb', 'horm', 'contra', 'vacc'].includes(m.kind)) err(w + ' bad kind');
    if (!Array.isArray(m.forms) || !m.forms.length) err(w + ' forms'); if (m.str != null && !(Array.isArray(m.str) && m.str.every(Number.isFinite))) err(w + ' str must be numbers');
    if (!isStr(m.act, 260)) err(w + ' act missing/> 260'); if (m.tip != null && !isStr(m.tip, 200, 0)) err(w + ' tip > 200');
    ['preg', 'bf', 'ttc'].forEach(k => { if (!lvl.includes(m[k])) err(w + ' ' + k + ' must be usual|ask|avoid'); });
    if (m.combo) { if (!Array.isArray(m.ing) || m.ing.length < 2) err(w + ' combo needs ing[]'); else m.ing.forEach(i => { if (!all.has(i)) err(w + ' ing "' + i + '" is not an entry in this file'); }); }
  });
  console.log(cur + ': ' + o.meds.length + ' medicine entries');
}
function labs(o) {
  if (!o || !Array.isArray(o.labs)) return err('needs {labs:[…]}'); const ids = new Set();
  o.labs.forEach(l => { const w = l && l.id;
    if (!/^[a-z0-9][a-z0-9_]{1,24}$/.test(w || '')) err(w + ' bad id'); if (ids.has(w)) err(w + ' duplicate'); ids.add(w);
    if (!Array.isArray(l.names) || !l.names.length || !l.names.every(n => isStr(n, 60) && n === n.toLowerCase())) err(w + ' names lowercase ≥ 1');
    if (!isStr(l.cat, 20)) err(w + ' cat'); if (!isStr(l.u, 20)) err(w + ' u (unit)');
    if (l.ref != null && !(l.ref && (Number.isFinite(l.ref.lo) || Number.isFinite(l.ref.hi)))) err(w + ' ref needs lo and/or hi');
    if (!Array.isArray(l.plaus) || l.plaus.length !== 2 || !(l.plaus[0] < l.plaus[1])) err(w + ' plaus [min,max] (physiologically possible range, for OCR sanity)');
    if (!['range', 'lowbad', 'highbad', 'info'].includes(l.dir)) err(w + ' dir');
    ['what', 'low', 'high'].forEach(k => { if (l[k] != null && !isStr(l[k], 260, 0)) err(w + ' ' + k + ' > 260'); }); if (!isStr(l.what, 260)) err(w + ' what required');
    if (l.alt != null && !(Array.isArray(l.alt) && l.alt.every(a => isStr(a.u, 20) && Number.isFinite(a.f) && a.f > 0))) err(w + ' alt [{u,f}] f = multiply alt-unit value by f to get u');
    if (!isStr(l.refSrc || '', 200)) warn(w + ' no refSrc');
  });
  console.log(cur + ': ' + o.labs.length + ' lab analytes');
}
function country(o, main) {
  if (!o || !/^[A-Z]{2}$/.test(o.cc || '')) return err('needs cc'); if (!isStr(o.name, 40)) err('name');
  const chkSrc = (x, w) => { if (!url(x.src) && !(Array.isArray(x.src) && x.src.every(url) && x.src.length)) err(w + ' needs src (https URL)'); };
  const numRe = /^[\d+\-\s()*#]{2,20}$/;
  (o.emergency || []).forEach(x => { const w = 'emergency ' + x.n; if (!numRe.test(x.n || '')) err(w + ' bad number'); if (!isStr(x.t, 120)) err(w + ' t'); chkSrc(x, w); });
  if (main && !(o.emergency && o.emergency.length)) err('emergency[] required');
  const hid = new Set(); (o.helplines || []).forEach(x => { const w = 'helpline ' + x.id; if (!/^[a-z0-9-]{2,30}$/.test(x.id || '')) err(w + ' id'); if (hid.has(x.id)) err(w + ' dup'); hid.add(x.id);
    if (!numRe.test(x.n || '')) err(w + ' bad number "' + x.n + '"'); if (x.alt && !numRe.test(x.alt)) err(w + ' bad alt'); if (!isStr(x.name, 60)) err(w + ' name'); if (!isStr(x.what, 160)) err(w + ' what ≤ 160'); if (!isStr(x.hrs || '', 60, 0)) err(w + ' hrs');
    if (!['mental', 'women', 'health', 'child', 'legal', 'ambulance', 'pregnancy', 'violence', 'general'].includes(x.cat)) err(w + ' cat'); chkSrc(x, w); });
  (o.schemes || []).forEach(x => { const w = 'scheme ' + x.id; if (!isStr(x.name, 100)) err(w + ' name'); if (!isStr(x.who, 160)) err(w + ' who ≤ 160'); if (!isStr(x.what, 300)) err(w + ' what ≤ 300'); if (!isStr(x.how || '', 200, 0)) err(w + ' how ≤ 200'); chkSrc(x, w); });
  (o.anc || []).forEach(x => { const w = 'anc ' + x.id; if (!(x.fromW >= 0 && x.toW <= 42 && x.fromW <= x.toW)) err(w + ' weeks'); if (!Array.isArray(x.what) || !x.what.length) err(w + ' what[]'); chkSrc(x, w); });
  (o.supp || []).forEach(x => { const w = 'supp ' + x.id; if (!isStr(x.txt, 240)) err(w + ' txt ≤ 240'); chkSrc(x, w); });
  (o.vaccBaby || []).forEach(x => { const w = 'vaccBaby ' + x.id; if (!(Number.isFinite(x.atDays) && x.atDays >= 0)) err(w + ' atDays'); if (!isStr(x.name, 80)) err(w + ' name'); chkSrc(x, w); });
  (o.vaccWoman || []).forEach(x => { const w = 'vaccWoman ' + x.id; if (!isStr(x.name, 80)) err(w + ' name'); if (!isStr(x.when, 200)) err(w + ' when'); chkSrc(x, w); });
  (o.screen || []).forEach(x => { const w = 'screen ' + x.id; if (!isStr(x.name, 80)) err(w + ' name'); if (!(x.ageFrom >= 9 && x.ageFrom <= 90)) err(w + ' ageFrom'); if (!isStr(x.every, 120)) err(w + ' every'); chkSrc(x, w); });
  (o.legal || []).forEach(x => { const w = 'legal ' + x.id; if (!isStr(x.name, 100)) err(w + ' name'); if (!isStr(x.txt, 420)) err(w + ' txt ≤ 420'); chkSrc(x, w); });
  console.log(cur + ': ' + [['emergency', o.emergency], ['helplines', o.helplines], ['schemes', o.schemes], ['anc', o.anc], ['supp', o.supp], ['vaccBaby', o.vaccBaby], ['vaccWoman', o.vaccWoman], ['screen', o.screen], ['legal', o.legal]].map(([k, v]) => k + ':' + ((v || []).length)).join(' '));
}

const files = process.argv.slice(2); if (!files.length) { console.log('usage: validate-content.js <file.json>…'); process.exit(2); }
files.forEach(f => {
  cur = path.basename(f); let j;
  try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { err('invalid JSON: ' + e.message); return; }
  const b = cur.replace(/\.json$/, '');
  if (/^articles-/.test(b)) articles(j); else if (b === 'tips') tips(j); else if (b === 'kb') kb(j); else if (b === 'lex') lex(j); else if (b === 'preg-weeks') pregWeeks(j);
  else if (/^myths-/.test(b)) myths(j); else if (b === 'meds') meds(j); else if (b === 'labs') labs(j); else if (/^(in|gb|us|global)(-[a-z0-9]+)?$/.test(b)) country(j, /^[a-z]+$/.test(b)); else warn('no validator for this file name');
});
W.forEach(x => console.log('WARN  ' + x)); E.forEach(x => console.log('ERROR ' + x));
console.log(E.length ? '\n' + E.length + ' ERROR(S), ' + W.length + ' warning(s)' : '\nOK — 0 errors, ' + W.length + ' warning(s)');
process.exit(E.length ? 1 : 0);
