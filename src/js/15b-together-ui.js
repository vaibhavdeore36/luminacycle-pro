/* =====================================================================
   15b · TOGETHER screens — what helps me, messages for people she trusts,
   ready-made words for hard moments, and a first-period kit.

   Nothing on these screens sends anything by itself. Each button opens
   WhatsApp, the messages app or the share sheet with the text already
   written, and she can still change it there. The only things kept on the
   phone are her own menu, first names for her circle (no numbers) and the
   kit ticks. Wording lives in 02x-together.js.
   ===================================================================== */
const TG = { tab: 'share', kind: 'hard', to: '', syms: [], withHelp: true, withAvoid: true };

const tgState = () => Store.settings.together || Together.defaults();
const tgSave = patch => { Store.setSettings({ together: Together.clean(Object.assign({}, tgState(), patch)) }); };
const tgAge = () => Health.ageOf(Store.active(), Store.today());
const tgLang = () => { const l = tgState().lang; if (l) return l; const a = Store.settings.lang; return Together.LANGS.includes(a) ? a : 'en'; };
const tgPriv = () => { const p = tgState().priv; return p === null ? !!hush(Store.settings) : p; };
const tgSoon = () => Together.soon(Store.model(), Store.active(), Store.today());
const tgCan = () => typeof navigator.share === 'function';
const tgNote = (t, cls) => `<div class="note ${cls || ''} mt12">${ic(cls === 'warn' ? 'alert' : 'info', 18)}<div>${t}</div></div>`;
const tgWhy = m => m.why === 'nodate' ? 'I can only say when your period is due once a few periods are logged and the last one is recent.' : m.why === 'empty' ? 'Pick a few things in My menu first, then they will show here.' : 'Nothing to share yet.';
function togetherLine() { const c = Together.count(Store.settings.together); return c.help || c.avoid ? 'Your care menu is ready · you choose every word' : 'Share what helps with someone you trust · you choose every word'; }

function tgMsg() {
  const st = tgState(), so = tgSoon(), person = st.circle.find(p => p.id === TG.to);
  return Together.message({ kind: TG.kind, lang: tgLang(), priv: tgPriv(), to: person ? person.n : '', date: so ? so.date : null, margin: so ? so.margin : 0, today: Store.today(),
    syms: TG.syms, help: st.help, avoid: st.avoid, mine: st.mine, withHelp: TG.withHelp, withAvoid: TG.withAvoid });
}

/* opens a link the way the safe-space screens do (the test build records it instead) */
function tgOpen(u) {
  if (window.__LC && window.__LC.nav) { window.__LC.nav(u); return; }
  try {
    if (/^https:/.test(u)) { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; document.body.appendChild(a); a.click(); a.remove(); return; }
  } catch (e) { /* fall through */ }
  location.href = u;
}
function tgSaveBlob(name, blob) {
  try { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); return true; } catch (e) { return false; }
}

/* ---------- the picture card: plain, soft, no app name, nothing but what she chose ---------- */
function tgWrap(ctx, text, maxW) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    par.split(' ').forEach(w => {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW) { line = test; return; }
      if (line) out.push(line);
      line = '';
      if (ctx.measureText(w).width > maxW) {
        let chunk = '';
        for (const ch of Array.from(w)) { if (chunk && ctx.measureText(chunk + ch).width > maxW) { out.push(chunk); chunk = ch; } else chunk += ch; }
        line = chunk;
      } else line = w;
    });
    out.push(line);
  });
  return out;
}
function tgCardBlob(m) {
  return new Promise((resolve, reject) => {
    try {
      const W = 1080, PAD = 64, IN = 64, FF = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Devanagari", sans-serif';
      const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), maxW = W - 2 * PAD - 2 * IN, L = [];
      if (!ctx) throw new Error('no canvas');
      let y = 0;
      const add = (text, size, weight, color, x, gap, bullet) => {
        const font = weight + ' ' + size + 'px ' + FF, lh = Math.round(size * 1.42); ctx.font = font;
        tgWrap(ctx, text, maxW - x).forEach((t, i) => { L.push({ t, font, color, x, y: y + Math.round(size * 1.08), bullet: bullet && i === 0 }); y += lh; });
        y += gap;
      };
      if (m.to) add(m.to + ',', 44, 600, '#7a6676', 0, 10);
      add(m.head, m.kind === 'menu' ? 60 : 52, 800, '#3a1d33', 0, m.sub ? 14 : 34);
      if (m.sub) add(m.sub, 36, 500, '#7a6676', 0, 34);
      m.sections.forEach(s => {
        add(s.h, 42, 800, '#c2185b', 0, 10);
        s.items.forEach(t => add(t, 40, 500, '#2e2230', 44, 8, true));
        y += 24;
      });
      if (m.foot) add(m.foot, 38, 600, '#7a6676', 0, 0);
      const H = Math.max(900, y + 2 * PAD + 2 * IN - 24);
      cv.width = W; cv.height = H;
      ctx.fillStyle = '#fde6ef'; ctx.fillRect(0, 0, W, H);
      const x0 = PAD, y0 = PAD, w0 = W - 2 * PAD, h0 = H - 2 * PAD, r = 56;
      ctx.save(); ctx.shadowColor = 'rgba(120,60,100,.16)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x0 + r, y0); ctx.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, r); ctx.arcTo(x0 + w0, y0 + h0, x0, y0 + h0, r); ctx.arcTo(x0, y0 + h0, x0, y0, r); ctx.arcTo(x0, y0, x0 + w0, y0, r); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.textBaseline = 'alphabetic';
      L.forEach(e => { ctx.font = e.font; ctx.fillStyle = e.color; if (e.bullet) ctx.fillText('\u2022', PAD + IN + 8, y0 + IN + e.y); ctx.fillText(e.t, PAD + IN + e.x, y0 + IN + e.y); });
      cv.toBlob(b => b ? resolve(b) : reject(new Error('no picture')), 'image/png');
    } catch (e) { reject(e); }
  });
}

/* ---------- screens ---------- */
const tgTog = (k, title, sub, on) => `<label class="li sw-row"><span class="li-t"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="sw"><input type="checkbox" data-c="tgOpt" data-k="${k}" ${on ? 'checked' : ''}><i></i></span></label>`;
const tgSeg = (label, cur, act, list) => `<div class="seg mt12" role="group" aria-label="${esc(label)}">${list.map(k => `<button type="button" class="${cur === k[0] ? 'on' : ''}" data-a="${act}" data-v="${k[0]}" aria-pressed="${cur === k[0]}"${k[2] ? ` lang="${k[0]}"` : ''}>${esc(k[1])}</button>`).join('')}</div>`;
function tgLangSeg() {
  const cur = tgLang();
  return tgSeg('Message language', cur, 'tgLang', Together.LANGS.map(l => [l, Together.LANG_NAME[l], 1]))
    + (cur !== 'en' ? `<p class="tiny faint mt8">Hindi and Marathi wording is machine-assisted (Beta). Please read it, and change anything that doesn’t sound like you, before you send.</p>` : '');
}
function tgTabs() { return tgSeg('Together sections', TG.tab, 'tgTab', [['share', 'Share'], ['menu', 'My menu'], ['words', 'Words']]).replace('seg mt12', 'seg'); }

function tgShareTab() {
  const st = tgState(), so = tgSoon(), m = tgMsg(), anyHelp = st.help.length + st.mine.help.length > 0, anyAvoid = st.avoid.length + st.mine.avoid.length > 0;
  const age = tgAge(), minor = age != null && age < 18;
  let h = tgNote('<b>You choose every word.</b> The app never sends anything itself. Each button opens WhatsApp, your messages or the share sheet with this text ready, and you can still change it there.' + (minor ? ' Only share with people you know and trust — family, a close friend, a teacher or the school nurse.' : ''), 'info');
  h += tgSeg('What to share', TG.kind, 'tgKind', [['soon', 'Coming up'], ['hard', 'A hard day'], ['menu', 'My care menu']]);
  if (TG.kind === 'soon' && !so) h += tgNote('I can only say when your period is due once a few periods are logged and the last one is recent. You can still share a hard day or your care menu.');
  if (TG.kind === 'hard') h += `<div class="sec-h mt16"><h2>How today feels</h2></div><p class="tiny faint">Optional — tap any that fit.</p><div class="chips mt8">${Together.SYMS.map(s => `<button type="button" class="chip ${TG.syms.includes(s.id) ? 'on' : ''}" data-a="tgSym" data-id="${s.id}" aria-pressed="${TG.syms.includes(s.id)}"><span class="e">${s.e}</span>${esc(s.en)}</button>`).join('')}</div>`;
  h += `<div class="sec-h mt16"><h2>Language</h2></div>` + tgLangSeg().replace('seg mt12', 'seg');
  if (st.circle.length) h += `<div class="sec-h mt16"><h2>Start with a name</h2></div><div class="chips"><button type="button" class="chip ${!TG.to ? 'on' : ''}" data-a="tgTo" data-v="" aria-pressed="${!TG.to}">No one in particular</button>${st.circle.map(p => `<button type="button" class="chip tgr-chip ${TG.to === p.id ? 'on' : ''}" data-a="tgTo" data-v="${esc(p.id)}" aria-pressed="${TG.to === p.id}" data-nt><span>${esc(p.n)}</span></button>`).join('')}</div>`;
  const tg = [];
  if (anyHelp) tg.push(tgTog('withHelp', 'Add what helps me', '', TG.withHelp));
  if (anyAvoid) tg.push(tgTog('withAvoid', 'Add what to avoid', '', TG.withAvoid));
  tg.push(tgTog('priv', 'Private wording', 'Avoids the word “period” in the message', tgPriv()));
  h += `<section class="card list mt16">${tg.join('')}</section>`;
  if (!anyHelp && !anyAvoid) h += `<p class="tiny faint mt8">Tip: fill in <b>My menu</b> once — what helps you and what to avoid — and it is added to your messages.</p>`;
  h += `<div class="sec-h mt16"><h2>Preview</h2></div>` + (m.ok ? `<div class="tgr-prev" lang="${m.lang}" data-nt>${esc(m.text)}</div>` : `<div class="tgr-prev dis">${esc(tgWhy(m))}</div>`);
  const d = m.ok ? '' : ' disabled';
  h += `<div class="tgr-btns mt12"><button type="button" class="btn primary wide" data-a="tgWa"${d}>${ic('share', 16)} WhatsApp</button><button type="button" class="btn" data-a="tgSms"${d}>${ic('user', 16)} Messages</button><button type="button" class="btn" data-a="tgCopy"${d}>${ic('copy', 16)} Copy</button>${tgCan() ? `<button type="button" class="btn wide" data-a="tgShare"${d}>${ic('share', 16)} Share…</button>` : ''}<button type="button" class="btn wide" data-a="tgPic"${d}>${ic('download', 16)} Save as a picture</button></div>`;
  h += `<p class="tiny faint mt12">The picture is plain — no app name, no logo — so it can go in any chat. WhatsApp and Messages let you pick the person; no phone numbers are kept here.</p>`;
  return h;
}

function tgOptList(g) {
  const st = tgState(), list = g === 'help' ? Together.HELP : Together.AVOID, on = st[g], own = st.mine[g];
  return `<div class="tgr-opts">${list.map(x => `<button type="button" class="tgr-opt ${on.includes(x.id) ? 'on' : ''}" data-a="tgPick" data-g="${g}" data-id="${x.id}" aria-pressed="${on.includes(x.id)}"><span class="e" aria-hidden="true">${x.e}</span><span class="t">${esc(x.en)}</span><span class="tgr-chk">${ic('check', 14)}</span></button>`).join('')}`
    + own.map((t, i) => `<div class="tgr-own"><span class="e" aria-hidden="true">✏️</span><span data-nt>${esc(t)}</span><button type="button" class="tgr-x" data-a="tgOwnDel" data-g="${g}" data-i="${i}" aria-label="Remove ${esc(t)}">${ic('close', 16)}</button></div>`).join('')
    + (own.length < Together.MAX.custom ? `<button type="button" class="btn sm ghost" data-a="tgOwn" data-g="${g}">${ic('plus', 16)} Add my own</button>` : '') + '</div>';
}
function tgMenuTab() {
  const st = tgState();
  let h = `<p class="tiny faint">This stays on your phone and in your backup. Nobody sees it until you share it — and you can leave any of it out of a message.</p>`;
  h += `<div class="sec-h mt16"><h2>What helps me</h2></div>` + tgOptList('help');
  h += `<div class="sec-h mt16"><h2>Please avoid</h2></div>` + tgOptList('avoid');
  h += `<div class="sec-h mt16"><h2>People I trust</h2></div><section class="card list">` + (st.circle.length
    ? st.circle.map(p => `<div class="tgr-person"><span class="tgr-av" aria-hidden="true">${esc((Array.from(p.n)[0] || '?').toUpperCase())}</span><span class="li-t"><b data-nt>${esc(p.n)}</b><small>${esc((Together.ROLES.find(r => r[0] === p.r) || [0, 'Someone else'])[1])}</small></span><button type="button" class="tgr-x" data-a="tgDelPerson" data-id="${esc(p.id)}" aria-label="Remove ${esc(p.n)}">${ic('close', 16)}</button></div>`).join('')
    : `<div class="pad tiny faint">Add someone so a message can start with their name. Only a first name is kept — never a phone number.</div>`) + `</section>`;
  if (st.circle.length < Together.MAX.circle) h += `<button type="button" class="btn sm mt8" data-a="tgAddPerson">${ic('plus', 16)} Add a person</button>`;
  return h;
}

function tgWordsTab() {
  const lang = tgLang(), age = tgAge(), kit = tgState().kit, n = kit.length, tot = Together.KIT.length;
  let h = `<p class="tiny faint">Short messages for moments that are hard to say out loud. Choose the language, then send or copy — change any word you like before you send.</p>` + tgLangSeg();
  h += Together.wordsFor(age).map(w => `<section class="card pad tgr-word"><div class="row"><span aria-hidden="true">${w.e}</span><b>${esc(w.t)}</b></div><p lang="${lang}" data-nt>${esc(Together.wordText(w.id, lang))}</p><div class="tgr-btns"><button type="button" class="btn sm primary" data-a="tgWordWa" data-id="${w.id}">${ic('share', 16)} WhatsApp</button><button type="button" class="btn sm" data-a="tgWordCopy" data-id="${w.id}">${ic('copy', 16)} Copy</button>${tgCan() ? `<button type="button" class="btn sm wide" data-a="tgWordShare" data-id="${w.id}">${ic('share', 16)} Share…</button>` : ''}</div></section>`).join('');
  h += `<div class="sec-h mt16"><h2>First-period kit</h2></div><section class="card pad"><p class="tiny faint">For a first period — yours, your daughter’s or your sister’s. Everyday things only. For what is normal, read the guide or ask Lumi.</p><div class="tgr-bar" role="progressbar" aria-label="Kit ready" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${n}"><i style="width:${Math.round(100 * n / tot)}%"></i></div><p class="tiny muted">${n} of ${tot} ready</p>`
    + `<div class="tgr-opts">${Together.KIT.map(k => `<button type="button" class="tgr-opt ${kit.includes(k.id) ? 'on' : ''}" data-a="tgKit" data-id="${k.id}" aria-pressed="${kit.includes(k.id)}"><span class="e" aria-hidden="true">${k.e}</span><span class="t">${esc(k.t)}</span><span class="tgr-chk">${ic('check', 14)}</span></button>`).join('')}</div>`
    + `<div class="btns mt12"><button type="button" class="btn sm primary" data-a="openGuide" data-id="puberty">🌱 Puberty and first periods</button><button type="button" class="btn sm" data-a="openLumi" data-q="What happens at my first period?">${ic('wand', 16)} Ask Lumi</button></div></section>`;
  return h;
}
const tgHTML = () => tgTabs() + `<div>${TG.tab === 'menu' ? tgMenuTab() : TG.tab === 'words' ? tgWordsTab() : tgShareTab()}</div>`;

/* ---------- actions ---------- */
A.openTogether = () => {
  const st = tgState(); TG.tab = 'share'; TG.to = ''; TG.syms = []; TG.withHelp = true; TG.withAvoid = true;
  TG.kind = tgSoon() ? 'soon' : (st.help.length + st.mine.help.length + st.avoid.length + st.mine.avoid.length ? 'menu' : 'hard');
  Sheet.open({ cls: 'tall', title: 'Together', render: tgHTML });
};
A.tgTab = el => { TG.tab = el.dataset.v === 'menu' || el.dataset.v === 'words' ? el.dataset.v : 'share'; refreshSheet(); const s = Sheet.top(); if (s && s.body) s.body.scrollTop = 0; };
A.tgKind = el => { TG.kind = Together.KINDS.includes(el.dataset.v) ? el.dataset.v : 'hard'; refreshSheet(); };
A.tgLang = el => { if (Together.LANGS.includes(el.dataset.v)) { tgSave({ lang: el.dataset.v }); refreshSheet(); } };
A.tgTo = el => { TG.to = el.dataset.v || ''; refreshSheet(); };
A.tgSym = el => { const id = el.dataset.id; TG.syms = TG.syms.includes(id) ? TG.syms.filter(x => x !== id) : TG.syms.concat([id]); refreshSheet(); };
C.tgOpt = el => { const k = el.dataset.k; if (k === 'priv') tgSave({ priv: !!el.checked }); else if (k === 'withHelp') TG.withHelp = !!el.checked; else if (k === 'withAvoid') TG.withAvoid = !!el.checked; refreshSheet(); };

const tgText = () => { const m = tgMsg(); if (!m.ok) { toast(tgWhy(m)); return null; } return m.text; };
const tgCopied = async t => toast((await copyText(t)) ? 'Copied — paste it anywhere' : 'Could not copy', { kind: 'ok' });
A.tgWa = () => { const t = tgText(); if (t) tgOpen(Together.waUrl(t)); };
A.tgSms = () => { const t = tgText(); if (t) tgOpen(Together.smsUrl(t)); };
A.tgCopy = async () => { const t = tgText(); if (t) await tgCopied(t); };
A.tgShare = async () => { const t = tgText(); if (!t) return; try { await navigator.share({ text: t }); } catch (e) { if (!e || e.name !== 'AbortError') await tgCopied(t); } };
A.tgPic = async () => {
  const m = tgMsg(); if (!m.ok) { toast(tgWhy(m)); return; }
  toast('Making your picture…', { ms: 1500 });
  let blob; try { blob = await tgCardBlob(m); } catch (e) { toast('Could not make the picture on this phone', { kind: 'bad' }); return; }
  try { const f = new File([blob], 'together-note.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  toast(tgSaveBlob('together-note.png', blob) ? 'Picture saved — send it from your downloads or gallery' : 'Could not save the picture', { kind: 'ok' });
};

A.tgPick = el => { const g = el.dataset.g === 'avoid' ? 'avoid' : 'help', st = tgState(), id = el.dataset.id; tgSave({ [g]: st[g].includes(id) ? st[g].filter(x => x !== id) : st[g].concat([id]) }); refreshSheet(); };
A.tgOwn = async el => {
  const g = el.dataset.g === 'avoid' ? 'avoid' : 'help', st = tgState(), mine = { help: st.mine.help.slice(), avoid: st.mine.avoid.slice() };
  if (mine[g].length >= Together.MAX.custom) { toast('You can keep up to ' + Together.MAX.custom + ' of your own'); return; }
  const v = await dialog({ title: g === 'help' ? 'Something that helps me' : 'Something to avoid', text: 'It is added to every message exactly as you type it — it is not translated.',
    fields: [{ id: 't', label: 'In your words', type: 'text', max: Together.MAX.customLen, ph: g === 'help' ? 'e.g. a call from my sister' : 'e.g. talking about work' }],
    validate: async x => Together.tidy(x.t, Together.MAX.customLen) ? '' : 'Please type something.', ok: 'Add' });
  if (!v) return;
  mine[g].push(v.t); tgSave({ mine }); refreshSheet();
};
A.tgOwnDel = el => {
  const g = el.dataset.g === 'avoid' ? 'avoid' : 'help', st = tgState(), mine = { help: st.mine.help.slice(), avoid: st.mine.avoid.slice() };
  mine[g].splice(+el.dataset.i, 1); tgSave({ mine }); refreshSheet();
};
A.tgAddPerson = async () => {
  const st = tgState(); if (st.circle.length >= Together.MAX.circle) { toast('You can keep up to ' + Together.MAX.circle + ' people here'); return; }
  const v = await dialog({ title: 'Add someone you trust', text: 'Just a first name to start a message with. No phone number is saved.',
    fields: [{ id: 'n', label: 'Name', type: 'text', max: Together.MAX.nameLen, ph: 'e.g. Aai, Rohan, Priya' }, { id: 'r', label: 'Who are they to you?', type: 'select', opts: Together.rolesFor(tgAge()), value: 'friend' }],
    validate: async x => Together.tidy(x.n, Together.MAX.nameLen) ? '' : 'Please type a name.', ok: 'Add' });
  if (!v) return;
  tgSave({ circle: st.circle.concat([{ n: v.n, r: v.r }]) }); refreshSheet();
};
A.tgDelPerson = el => { const st = tgState(); tgSave({ circle: st.circle.filter(p => p.id !== el.dataset.id) }); if (TG.to === el.dataset.id) TG.to = ''; refreshSheet(); toast('Removed'); };

const tgWord = el => Together.wordText(el.dataset.id, tgLang());
A.tgWordWa = el => { const t = tgWord(el); if (t) tgOpen(Together.waUrl(t)); };
A.tgWordCopy = async el => { const t = tgWord(el); if (t) await tgCopied(t); };
A.tgWordShare = async el => { const t = tgWord(el); if (!t) return; try { await navigator.share({ text: t }); } catch (e) { if (!e || e.name !== 'AbortError') await tgCopied(t); } };
A.tgKit = el => { const st = tgState(), id = el.dataset.id; tgSave({ kit: st.kit.includes(id) ? st.kit.filter(x => x !== id) : st.kit.concat([id]) }); refreshSheet(); };
