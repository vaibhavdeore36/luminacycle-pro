/* =====================================================================
   05b · FORMS — one small helper for every "fill in the details" sheet.
   A form edits a draft copy; nothing is stored until Save is pressed.
   ===================================================================== */
const DR = { d: null, s: null, o: null };
const BAD_KEY = /(^|\.)(__proto__|constructor|prototype)(\.|$)/;
const pget = (o, k) => String(k).split('.').reduce((a, p) => (a == null ? undefined : a[p]), o);
function pset(o, k, v) {
  if (BAD_KEY.test(k)) return;
  const ps = String(k).split('.'); let a = o;
  for (let i = 0; i < ps.length - 1; i++) { if (a[ps[i]] == null || typeof a[ps[i]] !== 'object') a[ps[i]] = {}; a = a[ps[i]]; }
  const last = ps[ps.length - 1];
  if (v === undefined || v === '' || (typeof v === 'number' && isNaN(v))) delete a[last]; else a[last] = v;
}
const dkA = k => `data-dk="${esc(k)}"`;
const dv = k => { const v = pget(DR.d, k); return v == null ? '' : v; };
const F = {
  text: (k, label, o = {}) => `<label class="fld"><span>${esc(label)}</span><input class="inp" type="${o.type || 'text'}" ${o.mode ? `inputmode="${o.mode}"` : ''} maxlength="${o.max || 80}" placeholder="${esc(o.ph || '')}" value="${esc(dv(k))}" ${dkA(k)} data-i="drI" autocomplete="off">${o.hint ? `<small class="tiny faint">${esc(o.hint)}</small>` : ''}</label>`,
  num: (k, label, o = {}) => `<label class="fld"><span>${esc(label)}${o.unit ? ' (' + esc(o.unit) + ')' : ''}</span><input class="inp" type="number" inputmode="decimal" ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} step="${o.step || 'any'}" placeholder="${esc(o.ph || '')}" value="${esc(dv(k))}" ${dkA(k)} data-i="drI"${o.rr ? ' data-c="drC" data-rr="1"' : ''}>${o.hint ? `<small class="tiny faint">${esc(o.hint)}</small>` : ''}</label>`,
  date: (k, label, o = {}) => `<label class="fld"><span>${esc(label)}</span><input class="inp" type="date" ${o.min ? `min="${o.min}"` : ''} ${o.max ? `max="${o.max}"` : ''} value="${esc(dv(k))}" ${dkA(k)} data-i="drI" data-c="drC" ${o.rr ? 'data-rr="1"' : ''}>${o.hint ? `<small class="tiny faint">${esc(o.hint)}</small>` : ''}</label>`,
  time: (k, label) => `<label class="fld"><span>${esc(label)}</span><input class="inp" type="time" value="${esc(dv(k))}" ${dkA(k)} data-i="drI" data-c="drC"></label>`,
  area: (k, label, o = {}) => `<label class="fld"><span>${esc(label)}</span><textarea class="inp" rows="${o.rows || 3}" maxlength="${o.max || 2000}" placeholder="${esc(o.ph || '')}" ${dkA(k)} data-i="drI">${esc(dv(k))}</textarea></label>`,
  sel: (k, label, opts, o = {}) => `<label class="fld"><span>${esc(label)}</span><select class="inp" ${dkA(k)} data-c="drC" ${o.rr ? 'data-rr="1"' : ''}>${opts.map(x => `<option value="${esc(x[0])}"${String(x[0]) === String(dv(k)) ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`,
  seg: (k, label, opts) => `<div class="fld"><span>${esc(label)}</span>${segHTML('drV', opts, dv(k), `${dkA(k)}${typeof opts[0][0] === 'number' ? ' data-t="n"' : ''}`)}</div>`,
  /* single choice as wrapping chips; opts = [value, label, emoji?] ; clr = tapping again clears */
  chips: (k, label, opts, o = {}) => `<div class="fld">${label ? `<span>${esc(label)}</span>` : ''}<div class="chips">${opts.map(x => `<button type="button" class="chip${String(dv(k)) === String(x[0]) ? ' on' : ''}" data-a="drV" ${dkA(k)} data-v="${esc(x[0])}" ${typeof x[0] === 'number' ? 'data-t="n"' : ''} ${o.clr ? 'data-clr="1"' : ''} ${o.rr ? 'data-rr="1"' : ''}>${x[2] ? `<span class="e">${x[2]}</span>` : ''}${esc(x[1])}</button>`).join('')}</div></div>`,
  /* several choices (array of values) */
  multi: (k, label, opts) => { const cur = dv(k) || []; return `<div class="fld">${label ? `<span>${esc(label)}</span>` : ''}<div class="chips">${opts.map(x => `<button type="button" class="chip${cur.includes(x[0]) ? ' on' : ''}" data-a="drM" ${dkA(k)} data-v="${esc(x[0])}">${x[2] ? `<span class="e">${x[2]}</span>` : ''}${esc(x[1])}</button>`).join('')}</div></div>`; },
  chk: (k, label, sub) => `<label class="li sw-row"><div class="li-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div><span class="sw"><input type="checkbox" ${dkA(k)} data-c="drC" data-rr="1" ${dv(k) ? 'checked' : ''}><i></i></span></label>`,
  note: (kind, html) => `<div class="note ${kind}">${ic(kind === 'bad' ? 'alert' : 'info', 18)}<div>${html}</div></div>`
};
const drRefresh = () => { if (DR.s) DR.s.refresh(); };
const drRead = el => el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? undefined : parseFloat(String(el.value).replace(',', '.'))) : el.value;
INP.drI = el => { pset(DR.d, el.dataset.dk, drRead(el)); };
const drHook = k => { if (DR.o && DR.o.onChange) DR.o.onChange(k, DR.d); };
C.drC = el => { pset(DR.d, el.dataset.dk, drRead(el)); drHook(el.dataset.dk); if (el.dataset.rr) drRefresh(); };
A.drV = el => {
  let v = el.dataset.v; if (el.dataset.t === 'n') v = +v;
  if (el.dataset.clr && pget(DR.d, el.dataset.dk) === v) v = undefined;
  pset(DR.d, el.dataset.dk, v); drHook(el.dataset.dk); drRefresh();
};
A.drM = el => {
  const k = el.dataset.dk, v = el.dataset.v, a = (pget(DR.d, k) || []).slice(), i = a.indexOf(v);
  if (i < 0) a.push(v); else a.splice(i, 1);
  pset(DR.d, k, a.length ? a : undefined); drHook(k); drRefresh();
};
/* o: { title, label, draft, render(D), save(D) → '' | error text, del(D)?, saveLabel?, cls?, done? } */
function openForm(o) {
  DR.d = deep(o.draft); DR.o = o;
  const s = DR.s = Sheet.open({
    cls: o.cls || 'tall', label: o.label || o.title, title: o.title, auto: false, render: () => o.render(DR.d),
    foot: () => `${o.del ? `<button class="btn ghost danger" data-a="drDel" aria-label="Delete" style="flex:none;width:52px">${ic('trash', 18)}</button>` : ''}<button class="btn ghost" data-a="sheetClose">Cancel</button><button class="btn primary" data-a="drSave">${esc(o.saveLabel || 'Save')}</button>`,
    onClose: () => { if (DR.s === s) { DR.s = null; DR.d = null; DR.o = null; } }
  });
  return s;
}
A.drSave = () => {
  const o = DR.o, s = DR.s; if (!o || !s) return;
  const err = o.save(DR.d); if (err) { toast(err, { kind: 'bad' }); buzz(20); return; }
  s.close(); buzz(10); if (o.done) o.done();
};
A.drDel = async () => {
  const o = DR.o, s = DR.s; if (!o || !o.del) return;
  if (!(await confirmDlg(o.delTitle || 'Delete this?', o.delText || 'You can undo right after.', 'Delete', true))) return;
  o.del(DR.d); s.close(); buzz(12); toastUndo(o.delDone || 'Deleted');
};
/* day-number helpers for forms */
const todayMax = () => isoOf(Store.today());
