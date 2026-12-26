/* =====================================================================
   05 · UI CORE — icons, helpers, theme, toast, dialogs, sheets,
   top bar / nav, render loop
   ===================================================================== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const A = {}, C = {}, INP = {}, Views = {};            // click / change / input handlers, tab views
const UI = { tab: 'today', cal: 'month', calM: null, sel: null, ins: 'overview', scroll: {}, post: [], rq: 0, secOpen: { flow: true, sym: true, mood: true, note: true, body: false, sex: false, meds: true, life: false }, tl: { px: 32, curves: { desire: true, energy: true, estrogen: true, progesterone: false, sens: true, lh: false, band: true }, sel: null } };

/* ---------- icons (24×24, stroke) ---------- */
const IC = {
  today: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  insights: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  more: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>', chevL: '<path d="M15 5l-7 7 7 7"/>', chevD: '<path d="M5 9l7 7 7-7"/>', chevU: '<path d="M5 15l7-7 7 7"/>',
  drop: '<path d="M12 3c3.6 4.2 6 7.4 6 10.5a6 6 0 0 1-12 0C6 10.400 8.400 7.200 12 3z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8.500 7.500h7M8.500 12h.01M12 12h.01M15.500 12h.01M8.500 16h.01M12 16h.01M15.500 16h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="9.500" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="9.500" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 7.500-1.900"/>',
  shield: '<path d="M12 3l7 3v5.500c0 4.500-3 7.700-7 9.500-4-1.800-7-5-7-9.500V6z"/>',
  eye: '<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.600 5.700A10 10 0 0 1 12 5.500c6.500 0 10 6.500 10 6.500a17 17 0 0 1-3.200 4M6.500 6.800C3.800 8.600 2 12 2 12s3.500 6.500 10 6.500c1.700 0 3.200-.4 4.500-1.100"/><path d="M9.900 9.900a3 3 0 0 0 4.200 4.200"/>',
  download: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>', upload: '<path d="M12 16V5M7.500 9L12 4.500 16.500 9M5 20h14"/>',
  share: '<circle cx="6" cy="12" r="2.500"/><circle cx="18" cy="6" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M8.200 10.800l7.600-3.600M8.200 13.200l7.600 3.600"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.1"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2H4.500zM10 21h4"/>',
  sparkle: '<path d="M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900z"/><path d="M19 17v4M17 19h4"/>',
  heart: '<path d="M12 20.500s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 7.500 2.700c0 5.600-7.500 10.200-7.500 10.200z"/>',
  moon: '<path d="M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.500a3.500 3.500 0 0 1 0 7M18 14a6.500 6.500 0 0 1 3.500 6"/>',
  book: '<path d="M5 4.500A2.500 2.500 0 0 1 7.500 2H19v16H7.500A2.500 2.500 0 0 0 5 20.500z"/><path d="M5 20.500A2.500 2.500 0 0 0 7.500 23H19v-5"/>',
  file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  therm: '<path d="M14 14.800V5a2 2 0 0 0-4 0v9.800a4 4 0 1 0 4 0z"/>', pulse: '<path d="M3 12h4l2.500-6 4 12 2.500-6H21"/>',
  star: '<path d="M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/>', flame: '<path d="M12 3c1 3.500 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
  pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M9.800 8.700l4.400 6.600" transform="rotate(0)"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/>',
  wand: '<path d="M5 19L17 7M14 4l1 2.500L17.500 7.500 15 8.500 14 11l-1-2.500L10.500 7.500 13 6.500zM19 13l.6 1.400L21 15l-1.400.6L19 17l-.6-1.400L17 15l1.400-.6z"/>',
  alert: '<path d="M12 3.500l9.500 16.500h-19z"/><path d="M12 10v4.500M12 17.500v.1"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 4 19V8.500A1.500 1.500 0 0 1 5.500 7H10"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.500 2.700 3.800 5.700 3.800 9s-1.300 6.300-3.800 9c-2.500-2.700-3.800-5.700-3.800-9S9.500 5.700 12 3z"/>',
  filter: '<path d="M4 5h16l-6 7.500V19l-4 1.500v-8z"/>', sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.500"/><circle cx="15" cy="17" r="2.500"/>'
};
const ic = (n, s) => `<svg class="ic" viewBox="0 0 24 24" width="${s || 20}" height="${s || 20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ---------- small helpers ---------- */
const buzz = ms => { try { if (Store.db && Store.settings.haptics && navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) { /* ignore */ } };
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); };
const brandName = () => Store.settings.disguise === 'calc' ? 'Calculator' : Store.settings.discreet ? 'Daily Notes' : (Store.settings.brand.name || APP.name);
/* a quiet app: the calculator disguise and discreet mode both use plain names and generic reminder titles */
const hush = S => !!(S && (S.discreet || S.disguise === 'calc'));
const tempOut = c => Store.settings.units.temp === 'F' ? cToF(c) : c;
const tempIn = v => Store.settings.units.temp === 'F' ? fToC(v) : v;
const tempU = () => '°' + Store.settings.units.temp;
const wtOut = k => Store.settings.units.weight === 'lb' ? kgToLb(k) : k;
const wtIn = v => Store.settings.units.weight === 'lb' ? lbToKg(v) : v;
const pct = v => Math.round(v) + '%';
const levelCls = k => ['l0', 'l1', 'l2', 'l3', 'l4'][k];

function saveFile(name, text, mime) {
  try {
    const blob = new Blob([text], { type: mime || 'text/plain' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch (e) { return false; }
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* fallback */ }
  try { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
}

/* ---------- press guard ----------
   On a phone, tapping a button while a text field has focus blurs the field first. Its `change`
   handler then asks for a re-render, and the tap lands on a node that no longer exists (the
   "first tap does nothing" bug). Store-driven redraws therefore wait until the press is over. */
const Press = (() => {
  let down = false, wd = 0; const q = new Map();
  const flush = () => { down = false; clearTimeout(wd); const fns = Array.from(q.values()); q.clear(); fns.forEach(f => { try { f(); } catch (e) { console.error(e); } }); };
  document.addEventListener('pointerdown', () => { down = true; clearTimeout(wd); wd = setTimeout(flush, 1500); }, true);
  document.addEventListener('click', () => { if (down) setTimeout(flush, 0); }, true);
  document.addEventListener('pointerup', () => { if (down) setTimeout(flush, 120); }, true);
  document.addEventListener('pointercancel', flush, true);
  return { later(key, fn) { if (!down) fn(); else q.set(key, fn); }, get active() { return down; } };
})();

/* ---------- global event delegation ---------- */
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const f = A[el.dataset.a]; if (f) f(el, e); });
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) C[el.dataset.c](el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && INP[el.dataset.i]) INP[el.dataset.i](el, e); });

/* ---------- theme ---------- */
const mqDark = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const s = Store.settings, r = document.documentElement;
  const mode = s.theme === 'auto' ? (mqDark && !mqDark.matches ? 'light' : 'dark') : s.theme;
  r.dataset.theme = mode;
  const acc = ACCENTS[s.accent] || ACCENTS.rose; r.style.setProperty('--accent', acc); r.style.setProperty('--accent-rgb', hexRgb(acc)); r.style.setProperty('--fs', s.textScale);
  r.classList.toggle('rm', !!s.reduceMotion);
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = { dark: '#0b0e14', light: '#f6f3f8', amoled: '#000000' }[mode];
  document.title = brandName() + (hush(s) ? '' : ' — Private cycle intelligence');
}
if (mqDark && mqDark.addEventListener) mqDark.addEventListener('change', () => { if (Store.db && Store.settings.theme === 'auto') applyTheme(); });
function applyPhaseTheme() {
  const M = Store.model(), r = document.documentElement.style; let c = '#fb7185';
  if (M && !M.empty) { const a = M.at(Store.today()); if (a) c = PHASES[a.ph].c; } else c = ACCENTS[Store.settings.accent] || c;
  r.setProperty('--phase', c); r.setProperty('--phase-rgb', hexRgb(c));
}

/* ---------- toast ---------- */
let toastT = 0;
function toast(msg, o) {
  o = o || {}; const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>` + (o.action ? `<button data-a="toastAct">${esc(o.action)}</button>` : '');
  t._fn = o.fn || null; t.className = 'toast show' + (o.kind ? ' ' + o.kind : ''); clearTimeout(toastT);
  toastT = setTimeout(() => { t.className = 'toast'; }, o.ms || 3800);
}
A.toastAct = () => { const t = $('#toast'), f = t._fn; t.className = 'toast'; if (f) f(); };
function toastUndo(msg) { toast(msg, { action: 'Undo', fn: () => { const l = Store.undo(); if (l) { buzz(8); toast('Undone'); } }, ms: 5200 }); }

/* ---------- dialogs (confirm / prompt) ---------- */
function dialog(o) {
  return new Promise(res => {
    const host = $('#dlg'), el = document.createElement('div'); el.className = 'dlg-wrap';
    const fields = (o.fields || []).map(f => f.type === 'select'
      ? `<label class="fld"><span>${esc(f.label)}</span><select class="inp" data-f="${f.id}">${f.opts.map(x => `<option value="${esc(x[0])}"${x[0] === f.value ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`
      : `<label class="fld"><span>${esc(f.label)}</span><input class="inp" data-f="${f.id}" type="${f.type || 'text'}" value="${esc(f.value || '')}" placeholder="${esc(f.ph || '')}" ${f.max ? 'maxlength="' + f.max + '"' : ''} ${f.mode ? 'inputmode="' + f.mode + '"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('');
    el.innerHTML = `<div class="dlg-bd"></div><form class="dlg" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><h3>${esc(o.title)}</h3>${o.text ? `<p class="muted">${o.text}</p>` : ''}${fields}<div class="dlg-err" hidden></div><div class="dlg-act">${o.cancel === false ? '' : `<button type="button" class="btn ghost" data-r="0">${esc(o.cancel || 'Cancel')}</button>`}<button type="submit" class="btn ${o.danger ? 'danger' : 'primary'}">${esc(o.ok || 'OK')}</button></div></form>`;
    host.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    const form = $('form', el), first = $('input,select', el); if (first) setTimeout(() => first.focus(), 60); else $('button[type=submit]', el).focus();
    const done = v => { el.classList.remove('in'); setTimeout(() => el.remove(), 200); document.removeEventListener('keydown', onKey, true); res(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
    document.addEventListener('keydown', onKey, true);
    $('.dlg-bd', el).onclick = () => done(null);
    const cancel = $('[data-r="0"]', el); if (cancel) cancel.onclick = () => done(null);
    form.onsubmit = async ev => {
      ev.preventDefault(); const vals = {}; $$('[data-f]', el).forEach(i => { vals[i.dataset.f] = i.value; });
      if (o.validate) { const err = await o.validate(vals); if (err) { const b = $('.dlg-err', el); b.textContent = err; b.hidden = false; return; } }
      done(o.fields && o.fields.length ? vals : true);
    };
  });
}
const confirmDlg = (title, text, ok, danger) => dialog({ title, text, ok: ok || 'Confirm', danger }).then(v => !!v);

/* ---------- bottom sheets (stacked, Android back-button aware) ---------- */
const Sheet = (() => {
  const stack = []; let hist = false, settling = 0;
  /* One sentinel history entry stands for "a sheet is open", so the Android back button closes sheets instead of leaving
     the app. Traversal is asynchronous, so a new entry is never pushed while our own back() is still pending. */
  function sync() {
    if (settling) return;
    if (stack.length && !hist) { try { history.pushState({ lc: 1 }, ''); hist = true; } catch (e) { /* sandboxed */ } }
    else if (!stack.length && hist) {
      hist = false;
      try { settling = setTimeout(() => { settling = 0; sync(); }, 600); history.back(); } catch (e) { clearTimeout(settling); settling = 0; }
    }
  }
  function open(o) {
    const el = document.createElement('div'); el.className = 'sheet-wrap';
    el.innerHTML = `<div class="sheet-bd" data-a="sheetClose"></div><section class="sheet ${o.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(typeof o.title === 'string' ? o.title : (o.label || 'Panel'))}" tabindex="-1"><div class="sheet-grip" aria-hidden="true"></div><div class="sheet-hd"><div class="sheet-t"></div><button class="icon-btn" data-a="sheetClose" aria-label="Close">${ic('close', 20)}</button></div><div class="sheet-body"></div><div class="sheet-ft" hidden></div></section>`;
    $('#sheets').appendChild(el);
    const s = { el, o, panel: $('.sheet', el), body: $('.sheet-body', el), ft: $('.sheet-ft', el), prevFocus: document.activeElement,
      setTitle(t) { $('.sheet-t', el).innerHTML = t; }, setBody(h, keep) { const st = s.body.scrollTop; s.body.innerHTML = h; if (keep) s.body.scrollTop = st; },
      setFoot(h) { h = h || ''; if (s._foot === h) return; s._foot = h; s.ft.hidden = !h; s.ft.innerHTML = h; }, close() { close(s); } };
    s.refresh = () => {
      const t = typeof o.title === 'function' ? o.title(s) : (o.title ? esc(o.title) : ''); s.setTitle(t);
      s.setBody(o.render ? o.render(s) : (o.body || ''), true); const f = typeof o.foot === 'function' ? o.foot(s) : (o.foot || ''); s.setFoot(f);
    };
    s.refresh();
    stack.push(s); sync();
    requestAnimationFrame(() => { el.classList.add('in'); s.panel.focus({ preventScroll: true }); });
    drag(s); return s;
  }
  function close(s, fromPop) {
    const i = stack.indexOf(s); if (i < 0) return; stack.splice(i, 1);
    s.el.classList.remove('in'); s.el.classList.add('out'); setTimeout(() => s.el.remove(), 260);
    sync();
    try { if (s.prevFocus && s.prevFocus.focus) s.prevFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    if (s.o.onClose) s.o.onClose();
    if (!stack.length && UI.dirty) { UI.dirty = false; scheduleRender(); }
  }
  function drag(s) {
    let y0 = 0, dy = 0, on = false, t0 = 0;
    const grab = e => { if (e.target.closest('button')) return; on = true; y0 = e.clientY; dy = 0; t0 = Date.now(); s.panel.style.transition = 'none'; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } };
    const move = e => { if (!on) return; dy = Math.max(0, e.clientY - y0); s.panel.style.transform = `translateY(${dy}px)`; };
    const end = () => { if (!on) return; on = false; s.panel.style.transition = ''; const v = dy / Math.max(1, Date.now() - t0); if (dy > 120 || (dy > 40 && v > 0.6)) { s.panel.style.transform = ''; close(s); } else s.panel.style.transform = ''; };
    [$('.sheet-grip', s.el), $('.sheet-hd', s.el)].forEach(h => { h.addEventListener('pointerdown', grab); h.addEventListener('pointermove', move); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end); });
  }
  window.addEventListener('popstate', () => {
    if (settling) { clearTimeout(settling); settling = 0; sync(); return; }
    hist = false; /* the person's back press used up our entry */
    if ($('#dlg').children.length) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    else { const s = stack[stack.length - 1]; if (s) close(s, true); }
    sync();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && stack.length && !$('#dlg').children.length) close(stack[stack.length - 1]); });
  return { open, close, top: () => stack[stack.length - 1] || null, count: () => stack.length, closeAll() { while (stack.length) close(stack[stack.length - 1]); }, refreshAll() { stack.slice().forEach(s => { if (s.o.render && s.o.auto !== false) Press.later(s, () => { if (stack.indexOf(s) >= 0) s.refresh(); }); }); } };
})();
A.sheetClose = el => { const w = el.closest('.sheet-wrap'); const s = w && Sheet.top(); if (s && s.el === w) s.close(); else if (s) s.close(); };

/* ---------- top bar & navigation ---------- */
const TABS = [['today', 'Today', 'today'], ['calendar', 'Calendar', 'calendar'], ['log', 'Log', 'plus'], ['insights', 'Insights', 'insights'], ['more', 'More', 'more']];
function renderNav() {
  const cur = UI.tab === 'health' ? 'more' : UI.tab;      /* My readings is a page inside More, not a tab */
  $('#nav').innerHTML = TABS.map(t => t[0] === 'log'
    ? `<button class="nav-log" data-a="openToday" aria-label="Log today"><span>${ic('plus', 26)}</span></button>`
    : `<button class="nav-b${cur === t[0] ? ' on' : ''}" data-a="tab" data-t="${t[0]}" ${cur === t[0] ? 'aria-current="page"' : ''}>${ic(t[2], 22)}<small>${t[1]}</small></button>`).join('');
}
function renderTop() {
  if (Lock.locked) return;
  const p = Store.active(), S = Store.settings, T = Store.today();
  const titles = { today: 'Today', calendar: 'Calendar', insights: 'Insights', health: 'My readings', more: 'More' };
  const hr = new Date().getHours(), greet = hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const sim = S.refDate ? `<span class="sim" title="Simulated date">⏱ ${esc(fShort(T))}</span>` : '';
  $('#top').innerHTML = `<div class="top-in"><div class="brand">${UI.tab === 'health' ? `<button class="icon-btn" data-a="tab" data-t="more" aria-label="Back to More">${ic('chevL', 20)}</button>` : `<div class="logo">${brandMark()}</div>`}<div><h1>${UI.tab === 'today' && p ? esc(greet + (p.name && p.name !== 'Me' ? ', ' + p.name.split(' ')[0] : '')) : esc(titles[UI.tab] || '')}</h1><p>${esc(UI.tab === 'today' ? fLong(T) : UI.tab === 'health' ? 'Plans, charts and export' : brandName())} ${sim}</p></div></div>
    <div class="top-act">${Store.canUndo() ? `<button class="icon-btn" data-a="undoNow" aria-label="Undo last change">${ic('undo', 19)}</button>` : ''}
    <button class="icon-btn" data-a="shieldNow" aria-label="Hide screen">${ic('eyeOff', 19)}</button>${S.lock.on || Store.vaultOn ? `<button class="icon-btn" data-a="lockNow" aria-label="Lock app">${ic('lock', 19)}</button>` : ''}
    ${p ? `<button class="avatar" data-a="openProfiles" aria-label="Profile: ${esc(p.name)}">${esc(p.avatar)}</button>` : ''}</div></div>`;
  syncQx();
}
A.tab = el => { const v = $('#view'); UI.scroll[UI.tab] = v.scrollTop; UI.tab = el.dataset.t; buzz(6); render(); };
A.undoNow = () => { const l = Store.undo(); if (l) { buzz(8); toast('Undid: ' + l.replace(/^Edit /, 'edit of ')); } };

/* ---------- render loop ---------- */
function render() {
  const v = $('#view'); if (Lock.locked || !Store.db || !Store.active()) { return; } /* nothing is drawn behind the lock screen */
  const key = UI.tab, prev = v.dataset.tab, st = v.scrollTop;
  let html = ''; try { html = Views[key](); } catch (e) { console.error(e); html = `<div class="card pad"><h3>Something went wrong</h3><p class="muted">${esc(e.message)}</p><button class="btn" data-a="reloadApp">Reload</button></div>`; }
  v.innerHTML = '<div class="page">' + html + '</div>'; v.dataset.tab = key;
  v.scrollTop = prev === key ? st : (UI.scroll[key] || 0);
  renderTop(); renderNav(); applyPhaseTheme();
  UI.post.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } });
}
function scheduleRender() { if (UI.rq) return; UI.rq = requestAnimationFrame(() => { UI.rq = 0; Press.later('render', render); }); }
A.reloadApp = () => location.reload();
Store.on(kind => {
  if (kind === 'save') return;
  if (kind !== 'data') applyTheme();
  Sheet.refreshAll();
  if (Sheet.count() && kind === 'data') { UI.dirty = true; renderTop(); return; }
  scheduleRender();
});

/* ---------- reusable fragments ---------- */
const toggleRow = (act, id, label, sub, on) => `<label class="li sw-row"><div class="li-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div><span class="sw"><input type="checkbox" data-c="${act}" data-k="${id}" ${on ? 'checked' : ''}><i></i></span></label>`;
const segHTML = (act, opts, cur, extra) => `<div class="seg" role="group">${opts.map(o => `<button type="button" class="${String(o[0]) === String(cur) ? 'on' : ''}" data-a="${act}" data-v="${esc(o[0])}" ${extra || ''}>${esc(o[1])}</button>`).join('')}</div>`;
const stepHTML = (k, val, o) => `<div class="step"><button type="button" data-a="step" data-k="${k}" data-d="-${o.step || 1}" data-min="${o.min}" data-max="${o.max}" ${o.scope ? 'data-s="' + o.scope + '"' : ''} aria-label="Decrease">${ic('minus', 18)}</button><output>${val == null || val === '' ? (o.empty || '–') : val}${o.unit && val != null && val !== '' ? '<small>' + o.unit + '</small>' : ''}</output><button type="button" data-a="step" data-k="${k}" data-d="${o.step || 1}" data-min="${o.min}" data-max="${o.max}" ${o.scope ? 'data-s="' + o.scope + '"' : ''} aria-label="Increase">${ic('plus', 18)}</button></div>`;
const emptyState = (icon, title, text, btn) => `<div class="empty"><div class="empty-i">${icon}</div><h3>${esc(title)}</h3><p class="muted">${text}</p>${btn || ''}</div>`;
function gaugeSVG(v, color, size, label, sub) {
  const r = size / 2 - 6, c = 2 * Math.PI * r, f = clamp(v, 0, 100) / 100;
  return `<div class="gauge" style="width:${size}px"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line)" stroke-width="6"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${Math.round(v)}<small>%</small></b></div><span class="g-l">${esc(label)}</span>${sub ? `<span class="g-s">${esc(sub)}</span>` : ''}`;
}
