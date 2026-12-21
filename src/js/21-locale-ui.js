/* =====================================================================
   21 · LANGUAGE & REGION screen, language-pack import/export, boot hook
   ===================================================================== */
const LK = { cc: 'lcp_cc', lang: 'lcp_lang', pack: 'lcp_pack_' };
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } };
Locale._cc = () => { try { return (Store.db && Store.settings.cc) || lsGet(LK.cc) || 'IN'; } catch (e) { return 'IN'; } };
const langPref = () => { try { return Store.db ? (Store.settings.lang || '') : (lsGet(LK.lang) || ''); } catch (e) { return ''; } };

function addBuiltIn(l) { const b = PACKS[l]; if (b) I18N.add(l, b.strings, b.meta); }
function bootLocale() {
  Object.keys(PACKS).forEach(addBuiltIn);
  LANGS.forEach(l => {
    if (l === 'en') return; const raw = lsGet(LK.pack + l); if (!raw) return;
    try { const r = I18N.parse(JSON.parse(raw)); if (r.err || r.lang !== l) { lsDel(LK.pack + l); return; } I18N.add(l, Object.assign({}, (PACKS[l] || {}).strings, r.strings), r.meta); } catch (e) { lsDel(LK.pack + l); }
  });
  I18N.use(I18N.auto(langPref()));
}
function applyLang() { I18N.use(I18N.auto(langPref())); render(); Sheet.refreshAll(); }

A.setLang = el => {
  const v = el.dataset.v || ''; if (v && v !== 'en' && !I18N.has(v)) { const sel = document.getElementById('packLang'); if (sel && LANG_INFO[v]) sel.value = v; toast('There is no ' + LANG_INFO[v].e + ' translation yet. You can add one with a language pack.', { ms: 4500 }); return; }
  Store.setSettings({ lang: v }); lsSet(LK.lang, v); applyLang();
};
A.setCC = el => { const v = el.dataset.v; if (!COUNTRY_INFO[v]) return; Store.setSettings({ cc: v }); lsSet(LK.cc, v); GS.cat = 'all'; render(); Sheet.refreshAll(); };

function packTag(l) {
  if (l === 'en') return '<span class="tag ok">Complete</span>'; const i = I18N.info(l);
  if (!i) return '<span class="tag">Not translated yet</span>';
  return `<span class="tag ${i.rev === 'none' ? 'warn' : 'ok'}">${i.rev === 'none' ? 'Beta' : 'Reviewed'}</span>${i.src === 'imported' ? ' <span class="tag info">Added by you</span>' : ''}`;
}
const langRow = (v, nat, eng, tag, on, off) => `<button type="button" class="li${off ? ' off' : ''}" data-a="setLang" data-v="${v}" role="radio" aria-checked="${on}"${off ? ' aria-disabled="true"' : ''}><span class="li-t"><b>${nat ? `<span lang="${v || 'en'}"${LANG_INFO[v] && LANG_INFO[v].rtl ? ' dir="rtl"' : ''}>${esc(nat)}</span> · ` : ''}${esc(eng)}</b><small>${tag}</small></span>${on ? ic('check', 20) : ''}</button>`;
function langBody() {
  const pref = langPref(), cc = Locale.cc(), cur = I18N.cur(), d = I18N.info(cur);
  const order = ['hi', 'mr'].concat(LANGS.filter(l => l !== 'en' && l !== 'hi' && l !== 'mr').sort((a, b) => LANG_INFO[a].e.localeCompare(LANG_INFO[b].e)));
  return `<div class="col">
    <section class="card pad"><h3>Country</h3><p class="muted sm">Sets the emergency and crisis numbers Lumi shows, and which guides are listed. India has the most complete content.</p>
      <div class="card list mt8" role="radiogroup" aria-label="Country">${Object.keys(COUNTRY_INFO).map(k => `<button type="button" class="li" data-a="setCC" data-v="${k}" role="radio" aria-checked="${cc === k}"><span class="li-i">${COUNTRY_INFO[k].f}</span><span class="li-t"><b>${esc(COUNTRY_INFO[k].n)}</b>${k === 'IN' ? '<small>Full content</small>' : '<small>Emergency and crisis numbers only</small>'}</span>${cc === k ? ic('check', 20) : ''}</button>`).join('')}</div>
      ${cc === 'IN' ? '' : `<div class="note warn mt12">${ic('info', 18)}<div>Lumi’s answers and guides are written for India. Laws, government schemes and some advice may differ in ${esc(COUNTRY_INFO[cc].n)}. India-only guides are hidden. Numbers shown come from ${LOCAL_HELP[cc].src.length ? LOCAL_HELP[cc].src.map(x => `<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.l.split(' · ')[0])}</a>`).join(', ') : 'your local services (none are listed here)'}.</div></div>`}</section>
    <section class="card pad"><h3>Language</h3><p class="muted sm">Menus, buttons and labels can be translated. Health guides and Lumi’s answers stay in English until a reviewed translation exists. A translation shown as Beta has not been checked by a native speaker yet.</p>
      <div class="card list mt8" role="radiogroup" aria-label="Language">${langRow('', '', 'Same as my phone', cur === 'en' ? 'English' : esc((LANG_INFO[cur] || {}).e || ''), pref === '')}${langRow('en', '', 'English', packTag('en'), pref === 'en')}${order.map(l => langRow(l, LANG_INFO[l].n, LANG_INFO[l].e, packTag(l), pref === l, !I18N.has(l))).join('')}</div>
      ${d && d.by ? `<p class="tiny faint mt8">Translation by ${esc(d.by)}.</p>` : ''}</section>
    <section class="card pad"><h3>Add or improve a language</h3><p class="muted sm">A translator can fill in a language pack file and you can load it here. The pack changes only the words on screen. It is stored on this phone and never sent anywhere.</p>
      <label class="fld mt12"><span>Language to translate</span><select class="inp" id="packLang">${order.map(l => `<option value="${l}"${l === (cur !== 'en' ? cur : order.find(x => !I18N.has(x))) ? ' selected' : ''}>${esc(LANG_INFO[l].n ? LANG_INFO[l].n + ' · ' : '')}${esc(LANG_INFO[l].e)}</option>`).join('')}</select></label>
      <div class="btns mt12"><button type="button" class="btn soft" data-a="packImport">${ic('upload', 18)} Load a language pack</button><button type="button" class="btn soft" data-a="packExport">${ic('download', 18)} Get a pack file</button></div>
      ${Object.keys(LANG_INFO).some(l => I18N.info(l) && I18N.info(l).src === 'imported') ? `<div class="btns mt8">${Object.keys(LANG_INFO).filter(l => I18N.info(l) && I18N.info(l).src === 'imported').map(l => `<button type="button" class="btn ghost sm" data-a="packRemove" data-v="${l}">Remove ${esc(LANG_INFO[l].e)} pack</button>`).join('')}</div>` : ''}</section></div>`;
}
const openLang = () => Sheet.open({ title: 'Language & region', label: 'Language and region', cls: 'tall', render: langBody });
A.openLang = openLang;

A.packExport = () => {
  const cur = I18N.cur(), sel = document.getElementById('packLang'), lang = sel && sel.value && sel.value !== 'en' && LANG_INFO[sel.value] ? sel.value : cur !== 'en' ? cur : 'hi', ok = saveFile('luminacycle-language-pack-' + lang + '.json', JSON.stringify(I18N.template(lang), null, 1), 'application/json');
  toast(ok ? 'Saved. Fill in the empty strings, then load the file here.' : 'Could not create the file in this browser', { kind: ok ? 'ok' : 'bad', ms: 5000 });
};
A.packImport = () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 3e6) { toast('That file is too large for a language pack', { kind: 'bad' }); return; }
    let obj; try { obj = JSON.parse(await f.text()); } catch (e) { toast('That is not a readable language pack file', { kind: 'bad' }); return; }
    await usePack(obj);
  };
  inp.click();
};
async function usePack(obj) {
  const r = I18N.parse(obj); if (r.err) { toast(r.err, { kind: 'bad', ms: 6000 }); return false; }
  const nm = LANG_INFO[r.lang].e, by = r.meta.by ? ' by ' + esc(String(r.meta.by).slice(0, 80)) : '';
  if (!(await confirmDlg('Use this ' + nm + ' pack?', r.n + ' translations' + by + '. It changes the words on screen. It has not been checked by us, so please look it over. Health guides and Lumi’s answers stay in English.', 'Use pack'))) return false;
  const merged = Object.assign({}, (PACKS[r.lang] || {}).strings, r.strings);
  if (!lsSet(LK.pack + r.lang, JSON.stringify({ format: PACK_FORMAT, version: 1, lang: r.lang, dir: r.meta.dir, translator: r.meta.by, reviewed: r.meta.rev, strings: r.strings }))) { toast('Not enough storage to keep this pack', { kind: 'bad' }); return false; }
  I18N.add(r.lang, merged, r.meta); Store.setSettings({ lang: r.lang }); lsSet(LK.lang, r.lang); applyLang(); toast(nm + ' pack loaded', { kind: 'ok' }); return true;
}
A.packRemove = async el => {
  const l = el.dataset.v; if (!l || !(I18N.info(l) || {}).src || I18N.info(l).src !== 'imported') return;
  if (!(await confirmDlg('Remove the ' + LANG_INFO[l].e + ' pack?', 'The words you loaded are removed from this phone.', 'Remove', true))) return;
  lsDel(LK.pack + l); if (PACKS[l]) addBuiltIn(l); else I18N.remove(l);
  if (langPref() === l && !I18N.has(l)) { Store.setSettings({ lang: '' }); lsSet(LK.lang, ''); } applyLang();
};

const langSub = () => { const c = I18N.cur(), cn = COUNTRY_INFO[Locale.cc()].n; return c === 'en' ? 'English · ' + cn : (LANG_INFO[c].n || LANG_INFO[c].e) + ' · ' + cn + ' · Language'; };
