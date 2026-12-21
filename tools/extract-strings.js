/* Lists English UI strings found in the source (labels, buttons, headings). Usage: node tools/extract-strings.js > strings.txt */
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'src', 'js');
const SKIP = /^(02e-kb|02f-lumi|02h-guides|02i-m3d|02j-scenes|02k-scenes2|02l-sceneinfo|02m-g|02n-g|02o-g|02p-g|02q-g|02r-figs|02-engine|03-io|04-store)/;
const found = new Map(); const add = (s, f) => { s = s.replace(/\s+/g, ' ').trim(); if (s.length < 2 || s.length > 110 || !/[A-Za-z]{2}/.test(s) || /[{}$<>`\\]|^https?:|\.js$|^[a-z]+[A-Z]/.test(s)) return; if (!found.has(s)) found.set(s, f); };
for (const f of fs.readdirSync(dir).sort()) {
  if (SKIP.test(f)) continue; const src = fs.readFileSync(path.join(dir, f), 'utf8');
  let m; const re1 = />([^<>`{}$\\]{2,110})</g; while ((m = re1.exec(src))) add(m[1], f);
  const re2 = /(?:placeholder|aria-label|title|alt)="([^"$<>]{2,90})"/g; while ((m = re2.exec(src))) add(m[1], f);
  const re3 = /(?:toast|toastUndo)\('([^'$\\]{3,110})'/g; while ((m = re3.exec(src))) add(m[1], f);
  const re4 = /\b(?:title|label|t|l|n|hint|ph|placeholder|btn|ok|cancel|text|head|sub|d)\s*:\s*'([^'$\\]{2,80})'/g; while ((m = re4.exec(src))) add(m[1], f);
}
const out = [...found.entries()]; console.error(out.length + ' strings'); console.log(out.map(x => x[0]).join('\n'));
