/* =====================================================================
   00 · LOCALE — languages and translation packs (India only).
   Pure code (no DOM work at load). Menus, buttons and labels can be translated.
   Health guides and Lumi answers stay in English until a reviewed translation exists.
   ===================================================================== */
const LANG_INFO = {
  en: { n: 'English', e: 'English' },
  hi: { n: 'हिन्दी', e: 'Hindi', loc: 'hi-IN' }, as: { n: 'অসমীয়া', e: 'Assamese', loc: 'as-IN' }, bn: { n: 'বাংলা', e: 'Bengali', loc: 'bn-IN' },
  brx: { n: 'बड़ो', e: 'Bodo', loc: 'brx-IN' }, doi: { n: 'डोगरी', e: 'Dogri', loc: 'doi-IN' }, gu: { n: 'ગુજરાતી', e: 'Gujarati', loc: 'gu-IN' },
  kn: { n: 'ಕನ್ನಡ', e: 'Kannada', loc: 'kn-IN' }, ks: { n: 'کٲشُر', e: 'Kashmiri', loc: 'ks-IN', rtl: 1 }, kok: { n: 'कोंकणी', e: 'Konkani', loc: 'kok-IN' },
  mai: { n: 'मैथिली', e: 'Maithili', loc: 'mai-IN' }, ml: { n: 'മലയാളം', e: 'Malayalam', loc: 'ml-IN' }, mni: { n: '', e: 'Manipuri (Meitei)', loc: 'mni-IN' },
  mr: { n: 'मराठी', e: 'Marathi', loc: 'mr-IN' }, ne: { n: 'नेपाली', e: 'Nepali', loc: 'ne-IN' }, or: { n: 'ଓଡ଼ିଆ', e: 'Odia', loc: 'or-IN' },
  pa: { n: 'ਪੰਜਾਬੀ', e: 'Punjabi', loc: 'pa-IN' }, sa: { n: 'संस्कृतम्', e: 'Sanskrit', loc: 'sa-IN' }, sat: { n: '', e: 'Santali', loc: 'sat-IN' },
  sd: { n: 'سنڌي', e: 'Sindhi', loc: 'sd-IN', rtl: 1 }, ta: { n: 'தமிழ்', e: 'Tamil', loc: 'ta-IN' }, te: { n: 'తెలుగు', e: 'Telugu', loc: 'te-IN' },
  ur: { n: 'اردو', e: 'Urdu', loc: 'ur-IN', rtl: 1 }
};
const PACK_FORMAT = 'luminacycle-language-pack';
const PACKS = {}; /* built-in packs register themselves here: PACKS.hi = { meta, strings } */
const I18N = (() => {
  const hasLang = l => typeof l === 'string' && Object.prototype.hasOwnProperty.call(LANG_INFO, l);
  const packs = Object.create(null), BAD = /^(__proto__|constructor|prototype)$/;
  let cur = 'en', P = null, obs = null, raf = 0, queue = new Set(), locCache = null;
  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const clean = s => String(s).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  /* a {0} stands for a name, date or short label, never for a sentence: text with ordinary English function words is left alone */
  const PROSE = /(?:^| )(?:the|and|of|to|is|are|was|were|you|your|an?|in|on|for|with|that|this|it|be|or|as|at|by|from|can|will|not|if|when|then|than|but)(?= |$|[,.;:!?])/;
  const NOT = 'svg,script,style,canvas,textarea,code,pre,[data-nt],.tg .tips';

  /* ---- packs ---- */
  function build(strings) {
    const m = new Map(), p = []; let n = 0;
    for (const k of Object.keys(strings)) {
      if (BAD.test(k)) continue; const v = strings[k]; if (typeof v !== 'string') continue;
      const key = norm(k), val = clean(v); if (!key || key.length > 320 || !val || val.length > 640) continue;
      if (/\{[#@]?\d\}/.test(key)) {
        /* {0} = any text, {#0} = a number, {@0} = a short date such as "15 Aug" or "15 अग॰ 2026" (a day, a month and maybe a year; "5 days" or "2 weeks" is not a date). The n-th placeholder in the key is capture group n+1. */
        const order = [], text = []; let lit = 0, re = null;
        const src = key.split(/(\{[#@]?\d\})/).map(part => { const q = /^\{([#@]?)(\d)\}$/.exec(part); if (!q) { lit += part.length; return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); } order.push(+q[2]); text.push(!q[1]); return q[1] === '#' ? '(\\d+(?:[.,]\\d+)?)' : q[1] === '@' ? '((?:\\d{1,2}|[\\u0966-\\u096F]{1,2}) (?!(?:days?|weeks?|months?|years?|hours?|mins?|minutes?|seconds?|doses?|times?)\\b)[^\\s\\d\\u0966-\\u096F]{2,10}(?: (?:\\d{4}|[\\u0966-\\u096F]{4}))?)' : '(.{1,80}?)'; }).join('');
        if (order.length > 4 || lit < 3 || key.length > 200) continue;
        try { re = new RegExp('^' + src + '$'); } catch (e) { continue; }
        p.push({ re, to: val, order, text, lit, key });
      } else m.set(key, val);
      n++;
    }
    p.sort((a, b) => b.lit - a.lit);
    return { m, p, n };
  }
  function add(lang, strings, meta) {
    if (!hasLang(lang) || lang === 'en' || !strings || typeof strings !== 'object') return 0;
    const b = build(strings), mt = meta || {};
    packs[lang] = { m: b.m, p: b.p, n: b.n, dir: mt.dir === 'rtl' || (mt.dir !== 'ltr' && LANG_INFO[lang].rtl) ? 'rtl' : 'ltr', by: clean(mt.by || '').slice(0, 80), rev: mt.src !== 'imported' && /^(native|clinician|both)$/.test(mt.rev) ? mt.rev : 'none', src: mt.src === 'imported' ? 'imported' : 'built-in' };
    if (cur === lang) use(lang); return b.n;
  }
  function parse(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { err: 'This is not a language pack file.' };
    if (obj.format !== PACK_FORMAT) return { err: 'This file is not a LuminaCycle language pack.' };
    if (obj.version !== 1) return { err: 'This language pack has a version this app does not know.' };
    if (!hasLang(obj.lang) || obj.lang === 'en') return { err: 'The language code in this pack is not one of the supported languages.' };
    const s = obj.strings; if (!s || typeof s !== 'object' || Array.isArray(s)) return { err: 'The pack has no text to use.' };
    const keys = Object.keys(s); if (keys.length > 6000) return { err: 'The pack is too large.' };
    const ok = {}; let n = 0; keys.forEach(k => { if (!BAD.test(k) && typeof s[k] === 'string' && clean(s[k]) && k.length <= 320 && s[k].length <= 640) { ok[k] = s[k]; n++; } });
    if (n < 5) return { err: 'The pack has fewer than 5 usable translations.' };
    return { lang: obj.lang, strings: ok, n, meta: { dir: obj.dir === 'rtl' ? 'rtl' : obj.dir === 'ltr' ? 'ltr' : '', by: obj.translator, rev: obj.reviewed, src: 'imported' } };
  }
  function remove(lang) { if (packs[lang] && packs[lang].src === 'imported') { delete packs[lang]; if (cur === lang) use('en'); return true; } return false; }

  /* ---- translating ---- */
  /* one phrase: exact key, else a pattern. Captured {0} text is itself translated when it is a known phrase, so "Fertility: Peak" works.
     A capture may be a list ("Headache, Fatigue", "Cramps · Mild") or start in lower case ("fever"); each item is looked up on its own. */
  function cap1(v, depth) {
    const w = one(v, depth); if (w !== null) return w;
    return /^[a-z]/.test(v) ? one(v.charAt(0).toUpperCase() + v.slice(1), depth) : null;
  }
  function cap(v, depth) {
    const w = cap1(v, depth); if (w !== null) return w;
    if (v.length > 160) return null;
    for (const sep of [' \u00b7 ', ', ']) {
      if (v.indexOf(sep) < 0) continue;
      let hit = 0; const out = v.split(sep).map(x => { const y = x ? cap1(x, depth) : null; if (y === null) return x; hit++; return y; });
      if (hit) return out.join(sep);
    }
    return null;
  }
  function one(core, depth) {
    let r = P.m.get(core); if (r !== undefined) return r;
    if (core.length > 240) return null;
    for (const q of P.p) {
      const x = q.re.exec(core); if (!x) continue;
      if (q.text.some((t, g) => t && PROSE.test(x[g + 1]))) continue;
      return q.to.replace(/\{([#@]?)(\d)\}/g, (_, h, i) => { const g = q.order.indexOf(+i); if (g < 0 || x[g + 1] === undefined) return ''; const v = x[g + 1]; if (h || depth > 3) return v; const w = cap(v, depth + 1); return w === null ? v : w; });
    }
    /* a leading emoji or symbol ("🌿 Fertile window", "+ Glass 250 mL") is kept; the words after it are translated */
    const e = depth < 4 && /^([^\p{L}\p{N}]+)([\p{L}\p{N}][\s\S]*)$/u.exec(core);
    if (e) { const w = one(e[2], depth + 1); if (w !== null) return e[1] + w; }
    return null;
  }
  /* a whole text: one phrase, or a row of phrases joined by " · " (and ", " in labels), each translated on its own */
  function tx(core, attr) {
    if (!P) return null; const r = one(core, 0); if (r !== null) return r;
    for (const sep of attr ? [' · ', ', '] : [' · ']) {
      if (core.indexOf(sep) < 0 || core.length > 300) continue;
      let hit = 0; const out = core.split(sep).map(x => { const y = x ? one(x, 1) : null; if (y === null) return x; hit++; return y; });
      if (hit) return out.join(sep);
    }
    return null;
  }
  function trText(s, attr) { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2].replace(/\s+/g, ' '); if (!core) return null; const r = tx(core, attr); return r === null ? null : m[1] + r + m[3]; }
  const t = s => { const r = typeof s === 'string' ? trText(s) : null; return r === null ? s : r; };
  const ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
  function fixEl(el) { for (const a of ATTR) { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = trText(v, true); if (r !== null && r !== v) el.setAttribute(a, r); } } }
  function apply(root) {
    if (!P || !root) return;
    if (root.nodeType === 3) { if (root.parentElement && !root.parentElement.closest(NOT)) { const r = trText(root.data); if (r !== null && r !== root.data) root.data = r; } return; }
    if (root.nodeType !== 1 || root.closest(NOT)) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && !n.parentElement.closest(NOT) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const r = trText(n.data); if (r !== null && r !== n.data) n.data = r; }
    fixEl(root); root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => { if (!e.closest(NOT)) fixEl(e); });
  }
  function flush() { raf = 0; const items = [...queue]; queue.clear(); items.forEach(n => { if (n.isConnected) { if (n.nodeType === 1 && !n.firstChild && !n.getAttribute) return; apply(n); } }); if (obs) obs.takeRecords(); }
  function attach() {
    if (obs || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'childList') m.addedNodes.forEach(n => queue.add(n)); else queue.add(m.target); } if (!raf) raf = requestAnimationFrame(flush); });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  function detach() { if (obs) { obs.disconnect(); obs = null; } queue.clear(); }

  /* ---- choosing ---- */
  function use(lang) {
    cur = lang && packs[lang] ? lang : 'en'; P = cur === 'en' ? null : packs[cur]; locCache = null;
    if (typeof document !== 'undefined') { const h = document.documentElement; h.lang = cur; h.dir = P && P.dir === 'rtl' ? 'rtl' : 'ltr'; if (P) { attach(); apply(document.body); } else detach(); }
    return cur;
  }
  function auto(pref) {
    if (pref) return packs[pref] ? pref : 'en';
    const L = typeof navigator !== 'undefined' ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : [];
    for (const l of L) { const b = String(l || '').toLowerCase().split('-')[0]; if (packs[b]) return b; }
    return 'en';
  }
  function loc() {
    if (!P || !LANG_INFO[cur].loc) return undefined; if (locCache !== null) return locCache || undefined;
    let r = ''; try { const c = LANG_INFO[cur].loc + '-u-nu-latn'; if (Intl.DateTimeFormat.supportedLocalesOf([c]).length) r = c; } catch (e) { /* use the device default */ }
    locCache = r; return r || undefined;
  }
  const keys = () => { const s = new Set(); Object.keys(packs).forEach(l => { packs[l].m.forEach((v, k) => s.add(k)); packs[l].p.forEach(q => s.add(q.key)); }); return [...s].sort(); };
  function template(lang) {
    if (!hasLang(lang) || lang === 'en') return null;
    const pk = packs[lang], st = {}, pt = {}; if (pk) pk.p.forEach(q => { pt[q.key] = q.to; }); keys().forEach(k => { st[k] = pk && (pk.m.get(k) || pt[k]) || ''; });
    return { format: PACK_FORMAT, version: 1, lang, name: LANG_INFO[lang].n, english: LANG_INFO[lang].e, dir: LANG_INFO[lang].rtl ? 'rtl' : 'ltr', translator: '', reviewed: 'none', note: 'Fill in the empty strings. Keep any {0} marks. Leave a string empty to keep English.', strings: st };
  }
  const info = lang => { const p = packs[lang]; return p ? { n: p.n, by: p.by, rev: p.rev, src: p.src, dir: p.dir } : null; };
  return { add, parse, remove, use, auto, loc, t, trText, apply, keys, template, info, has: l => !!packs[l], cur: () => cur, langs: () => Object.keys(packs) };
})();

/* LuminaCycle Pro is made for India: one country, one set of helplines (112, Tele-MANAS 14416, Women Helpline 181, Childline 1098). */
const COUNTRY_INFO = { IN: { n: 'India', f: '🇮🇳' } };
const Locale = { cc: () => 'IN', india: () => true };
