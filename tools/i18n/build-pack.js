/* Builds src/js/21-pack-<lang>.js from tools/i18n/<lang>*.tsv and reports keys that are not found in the source. */
const fs = require('fs'), path = require('path');
const lang = process.argv[2] || 'hi', dir = __dirname, root = path.join(dir, '..', '..');
const files = fs.readdirSync(dir).filter(f => f.startsWith(lang) && f.endsWith('.tsv')).sort();
const src = fs.readdirSync(path.join(root, 'src/js')).filter(f => !/^21-pack-/.test(f)).map(f => fs.readFileSync(path.join(root, 'src/js', f), 'utf8')).join('\n').replace(/&amp;/g, '&');
const meta = { hi: { by: 'LuminaCycle team (machine-assisted draft)', rev: 'none' }, mr: { by: 'LuminaCycle team (machine-assisted draft)', rev: 'none' } }[lang] || { by: '', rev: 'none' };
const out = {}, miss = [], dup = [];
files.forEach(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach(l => {
  if (!l.trim()) return; const i = l.indexOf('\t'); if (i < 1) { console.error('bad line:', l.slice(0, 60)); return; }
  const k = l.slice(0, i).trim(), v = l.slice(i + 1).trim(); if (!v) return;
  if (k in out) dup.push(k); out[k] = v;
  const chunks = k.split(/\{[#@]?\d\}/).map(x => x.trim()).filter(x => x.length > 2); if (chunks.some(c => !src.includes(c))) miss.push(k);
}));
const body = Object.keys(out).map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(out[k])).join(',\n');
fs.writeFileSync(path.join(root, 'src/js/21-pack-' + lang + '.js'), `/* Built-in ${lang} language pack: menus, buttons and labels only. Not yet checked by a native speaker. Built by tools/i18n/build-pack.js */\nPACKS.${lang} = { meta: ${JSON.stringify(meta)}, strings: {\n${body}\n} };\n`);
console.log(lang, Object.keys(out).length, 'strings; not found in source:', miss.length, '; duplicates:', dup.length);
if (miss.length) console.log('MISSING:\n' + miss.join('\n')); if (dup.length) console.log('DUP:', dup.join(' | '));
