/* Lists English UI strings found in the source that a language pack does not translate yet.
   Usage: node build.js test && node tools/i18n/uncovered.js hi > /tmp/unc.txt */
const fs = require('fs'), path = require('path'), vm = require('vm');
const lang = process.argv[2] || 'hi', root = path.join(__dirname, '..', '..');
const B = require(path.join(root, 'test', 'bundle.js'));
const ctx = { PACKS: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, 'src/js/21-pack-' + lang + '.js'), 'utf8'), ctx);
const pk = ctx.PACKS[lang]; B.I18N.add(lang, pk.strings, pk.meta); B.I18N.use(lang);
const dir = path.join(root, 'src', 'js');
const SKIP = /^(02e-kb|02f-lumi|02h-guides|02i-m3d|02j-scenes|02k-scenes2|02l-sceneinfo|02m-g|02n-g|02o-g|02p-g|02q-g|02r-figs|02-engine|03-io|04-store|21-pack|00-locale)/;
const found = new Map(); const add = (s, f) => { s = s.replace(/\s+/g, ' ').trim(); if (s.length < 3 || s.length > 200 || !/[A-Za-z]{3}/.test(s) || /[{}$<>`\\]|^[a-z-]+$|^[A-Za-z]+\.[a-z]+/.test(s)) return; if (!found.has(s)) found.set(s, f); };
for (const f of fs.readdirSync(dir).sort()) {
  if (SKIP.test(f)) continue; const src = fs.readFileSync(path.join(dir, f), 'utf8'); let m;
  const re1 = />([^<>`{}$\\]{3,200})</g; while ((m = re1.exec(src))) add(m[1], f);
  const re2 = /(?:placeholder|aria-label|title|alt)="([^"$<>]{3,120})"/g; while ((m = re2.exec(src))) add(m[1], f);
  const re3 = /(?:toast|toastUndo|dialog|confirmDlg|alertDlg)\(\s*'([^'$\\]{3,200})'/g; while ((m = re3.exec(src))) add(m[1], f);
  const re4 = /\b(?:title|label|t|l|n|hint|ph|placeholder|btn|ok|cancel|text|head|sub|d)\s*:\s*'([^'$\\]{3,160})'/g; while ((m = re4.exec(src))) add(m[1], f);
}
const miss = [...found].filter(([s]) => B.I18N.t(s) === s);
console.error(found.size + ' strings, ' + miss.length + ' not translated');
const by = {}; miss.forEach(([s, f]) => (by[f] = by[f] || []).push(s));
Object.keys(by).forEach(f => { console.log('## ' + f + ' (' + by[f].length + ')'); by[f].forEach(s => console.log(s)); });
