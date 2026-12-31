/* =====================================================================
   15 · DATA & BACKUP — export, import (preview / merge), snapshots,
   doctor report
   ===================================================================== */
UI.dScope = 'all'; UI.dSettings = true; UI.persisted = null;
const stamp = () => isoOf(localToday());
const MIME = { json: 'application/json', csv: 'text/csv;charset=utf-8', ics: 'text/calendar', html: 'text/html;charset=utf-8' };
function download(name, text, kind) { const ok = saveFile(name, text, MIME[kind] || 'text/plain'); if (!ok) toast('Could not create the file in this browser', { kind: 'bad' }); return ok; }

A.openData = () => {
  const s = Sheet.open({ cls: 'tall', title: 'Data & backup', render: dataHTML });
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(v => { UI.persisted = v; if (Sheet.top() === s) s.refresh(); }).catch(() => { /* optional */ });
};
function dataHTML() {
  const db = Store.db, meta = db.meta, nP = Object.keys(db.profiles).length, snaps = Store.snapList(), P = Store.active();
  const due = Store.backupDue(), use = Store.usage();
  const row = (act, icon, color, t, sub) => `<button class="li" data-a="${act}"><span class="li-i ${color}">${ic(icon, 19)}</span><span class="li-t"><b>${esc(t)}</b><small>${esc(sub)}</small></span>${ic('chevR', 18)}</button>`;
  let h = `<section class="card pad"><div class="row sp"><div><b>${meta.lastBackup ? 'Last backup ' + relDays(meta.lastBackup) : 'No backup yet'}</b><div class="tiny muted">${plural(meta.sinceBackup, 'change')} since${meta.lastBackup ? '' : ' you started'}</div></div><span class="tag ${due || !meta.lastBackup ? 'warn' : 'ok'}">${due || !meta.lastBackup ? 'Back up soon' : 'Up to date'}</span></div>
    ${nP > 1 ? `<div class="fld mt12"><span>What to include</span>${segHTML('dScope', [['all', 'All ' + nP + ' profiles'], ['active', P.name]], UI.dScope)}</div>` : ''}
    <label class="li sw-row" style="padding-left:0;padding-right:0"><span class="li-t"><b>Include app settings</b><small>Theme, units, reminders, branding</small></span><span class="sw"><input type="checkbox" data-c="dSet" ${UI.dSettings ? 'checked' : ''}><i></i></span></label>
    <button class="btn primary block mt8" data-a="shareBackup">${ic('share', 18)} Send backup to myself</button>
    <p class="tiny faint mt8">Opens your phone’s share menu. Pick Gmail, Google Drive, WhatsApp or Files. The file is locked with a passphrase only you know.</p>
    <div class="btns mt8"><button class="btn" data-a="expBackup">${ic('download', 18)} Download backup</button><button class="btn" data-a="expEnc">${ic('lock', 17)} Encrypted…</button></div>
    <p class="tiny faint mt8">A backup is a single .json file with everything — keep it somewhere safe (cloud drive, email to yourself). Encrypted backups need your passphrase to open.</p></section>`;
  h += `<div class="sec-h"><h2>Export for other tools</h2></div><section class="card list">${row('openReadingsExport', 'heart', 'red', 'Readings for my doctor', 'Blood pressure, pulse, sugar… readings only (CSV or report)')}${row('expCsvDays', 'file', 'green', 'Spreadsheet — women’s health log (CSV)', 'Cycle, symptoms, mood, lifestyle · your readings are never in it')}${row('expCsvPeriods', 'drop', 'red', 'Spreadsheet — periods (CSV)', 'Start, end and length of each period')}${row('expCsvLabs', 'file', 'blue', 'Spreadsheet — lab results (CSV)', 'Test results only · nothing from your cycle log or readings')}${row('openReminders', 'bell', 'amber', 'Calendar reminders (.ics)', 'Predicted periods and fertile windows')}${row('openReport', 'file', 'blue', 'Cycle & health report', 'Printable summary for a doctor · no readings in it')}${row('shareHeads', 'share', 'violet', 'Share a heads-up', 'A short text for a partner or friend')}</section>`;
  h += `<div class="sec-h"><h2>Import & restore</h2></div><section class="card pad"><button class="drop" data-a="pickImport" id="dropz">${ic('upload', 26)}<b>Choose a file to import</b><span class="tiny">LuminaCycle backup (.json, encrypted or not), CSV, or an earlier version’s export</span></button><div class="btns mt12"><button class="btn" data-a="pasteImport">${ic('copy', 17)} Paste text instead</button></div><p class="tiny faint mt8">You’ll see a preview first and choose to merge, add as a new profile or replace. A safety snapshot is taken automatically.</p></section>`;
  h += `<div class="sec-h"><h2>Safety net</h2></div><section class="card">${snaps.length ? snaps.map(x => `<div class="snap"><span class="li-i amber">${ic('clock', 18)}</span><span class="li-t grow"><b class="sm">${esc(x.reason || 'Snapshot')}</b><small class="muted">${esc(new Date(x.t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }))} · ${plural(x.days, 'day')}${x.sealed ? ' · sealed' : ''}</small></span><button class="btn sm" data-a="snapRestore" data-id="${esc(x.id)}">Restore</button></div>`).join('') : `<div class="pad muted sm">Automatic snapshots appear here before imports, restores and deletions (the last 3 are kept).</div>`}</section>`;
  h += `<div class="sec-h"><h2>Storage</h2></div><section class="card pad"><div class="row sp"><b>${fmtBytes(use)} used</b><span class="tiny muted">${plural(Object.values(db.profiles).reduce((n, p) => n + Object.keys(p.days).length, 0), 'logged day')}</span></div><div class="bar mt8"><i style="width:${Math.min(100, Math.max(2, use / 50000))}%"></i></div>
    ${navigator.storage && navigator.storage.persist ? `<div class="row sp mt12"><span class="sm">${UI.persisted ? '✅ The browser will keep this data' : 'The browser may clear data when space is low'}</span>${UI.persisted ? '' : `<button class="btn sm" data-a="persistAsk">Protect</button>`}</div>` : ''}</section>`;
  return h;
}
A.dScope = el => { UI.dScope = el.dataset.v; Sheet.top() && Sheet.top().refresh(); };
C.dSet = el => { UI.dSettings = el.checked; };
A.persistAsk = async () => { try { const ok = await navigator.storage.persist(); UI.persisted = ok; toast(ok ? 'Your data is now protected from automatic clean-up' : 'The browser didn’t grant it — keep regular backups', { kind: ok ? 'ok' : '' }); } catch (e) { toast('Not supported here'); } const s = Sheet.top(); if (s) s.refresh(); };

/* ---------- exports ---------- */
async function backupText() {
  const db = Store.db, all = UI.dScope === 'all' && Object.keys(db.profiles).length > 1;
  const pkg = await IO.buildBackup(db, { scope: all ? 'all' : 'active', settings: UI.dSettings });
  return { text: JSON.stringify(pkg), n: pkg.counts };
}
A.expBackup = async () => {
  try {
    const b = await backupText(); if (!download(`luminacycle-backup-${stamp()}.json`, b.text, 'json')) return;
    Store.markBackup(); Store.logEvent('export', `Backup: ${plural(b.n.profiles, 'profile')}, ${plural(b.n.days, 'day')}`);
    toast('Backup saved — keep the file somewhere safe', { kind: 'ok', ms: 5000 }); const s = Sheet.top(); if (s) s.refresh(); scheduleRender();
  } catch (e) { toast('Backup failed: ' + (e.message || e), { kind: 'bad' }); }
};
A.expEnc = async () => {
  if (!Crypt.can()) { toast('Encrypted backups need a secure context (https:// or a local file).', { kind: 'bad' }); return; }
  const v = await dialog({ title: 'Encrypted backup', text: 'Choose a passphrase. <b>Without it the file cannot be opened</b> — there is no recovery.', ok: 'Encrypt & save', fields: passFields, validate: passValidate }); if (!v) return;
  toast('Encrypting…', { ms: 1500 });
  try {
    const b = await backupText(), pkg = await Crypt.encrypt(b.text, v.a, 250000);
    if (!download(`luminacycle-backup-${stamp()}-encrypted.json`, JSON.stringify(pkg), 'json')) return;
    Store.markBackup(); Store.logEvent('export', `Encrypted backup: ${plural(b.n.profiles, 'profile')}`); toast('Encrypted backup saved', { kind: 'ok' }); const s = Sheet.top(); if (s) s.refresh(); scheduleRender();
  } catch (e) { toast('Backup failed: ' + (e.message || e), { kind: 'bad' }); }
};
/* send a locked copy to herself through the phone's share menu (Gmail, Drive, WhatsApp, Files) — no account, nothing is uploaded by the app */
const tryShare = async data => { try { await navigator.share(data); return 'sent'; } catch (e) { return e && e.name === 'AbortError' ? 'cancelled' : 'blocked'; } };
A.shareBackup = async () => {
  if (!Crypt.can()) { toast('Encrypted backups need a secure context (https:// or a local file).', { kind: 'bad' }); return; }
  const v = await dialog({ title: 'Send backup to myself', text: 'Choose a passphrase. <b>Without it the file cannot be opened</b> — there is no recovery.', ok: 'Lock and send', fields: passFields, validate: passValidate }); if (!v) return;
  toast('Encrypting…', { ms: 1500 });
  try {
    const b = await backupText(), pkg = await Crypt.encrypt(b.text, v.a, 250000), text = JSON.stringify(pkg), name = `luminacycle-backup-${stamp()}.txt`;
    const data = { files: [new File([text], name, { type: 'text/plain' })], title: 'LuminaCycle backup', text: 'LuminaCycle backup. Keep this file. You need your passphrase to open it.' };
    let r = typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare(data) ? await tryShare(data) : 'unsupported';
    if (r === 'blocked') r = (await confirmDlg('Your backup is ready', 'Tap the button to choose where to send it, such as Gmail or Google Drive.', 'Choose where to send')) ? await tryShare(data) : 'cancelled';
    if (r === 'cancelled') { toast('Not sent. Your backup was not saved anywhere.'); return; }
    if (r !== 'sent' && !download(name, text, 'text')) return;
    Store.markBackup(); Store.logEvent('export', `Backup sent: ${plural(b.n.profiles, 'profile')}`);
    toast(r === 'sent' ? 'Shared. Check that it reached your email or Drive, and remember your passphrase.' : 'Your phone can’t open the share menu here, so the backup was saved to Downloads.', { kind: 'ok', ms: 6000 });
    const s = Sheet.top(); if (s) s.refresh(); scheduleRender();
  } catch (e) { toast('Backup failed: ' + (e.message || e), { kind: 'bad' }); }
};
/* ask the browser (quietly, a few times at most) not to clear her data when the phone is low on space */
function askPersist() {
  try {
    const n = +(localStorage.getItem('lc.persistTry') || 0);
    if (n >= 6 || !navigator.storage || !navigator.storage.persist || !navigator.storage.persisted) return;
    navigator.storage.persisted().then(p => { if (p) { UI.persisted = true; return null; } return navigator.storage.persist().then(v => { UI.persisted = v; if (!v) localStorage.setItem('lc.persistTry', String(n + 1)); }); }).catch(() => { /* optional */ });
  } catch (e) { /* optional */ }
}
A.expCsvDays = async () => {
  const P = Store.active(); if (!Object.keys(P.days).length) { toast('Nothing to export yet', { kind: 'bad' }); return; }
  const v = await dialog({ title: 'Women’s health log', ok: 'Save spreadsheet', text: 'Your cycle, symptoms, mood and lifestyle log. <b>Blood pressure, sugar and other readings are never included</b>; they have their own export.', fields: [{ id: 'i', type: 'select', label: 'Intimacy details (protected or not, desire, intimate symptoms)', value: '0', opts: [['0', 'Leave out'], ['1', 'Include']] }] });
  if (!v) return;
  if (download(`luminacycle-health-log-${stamp()}.csv`, '﻿' + IO.csvDays(P, { intimacy: v.i === '1' }), 'csv')) { Store.logEvent('export', 'CSV health log' + (v.i === '1' ? ' with intimacy details' : '')); toast('Spreadsheet saved', { kind: 'ok' }); }
};
A.expCsvPeriods = () => { const M = Store.model(); if (M.empty) { toast('No periods to export yet', { kind: 'bad' }); return; } if (download(`luminacycle-periods-${stamp()}.csv`, '﻿' + IO.csvPeriods(M), 'csv')) { Store.logEvent('export', 'CSV periods'); toast('Spreadsheet saved', { kind: 'ok' }); } };

/* ---------- doctor report ---------- */
A.openReport = () => {
  const M = Store.model(), P = Store.active(); if (M.empty) { toast('Add a period first — the report summarises your cycles', { kind: 'bad' }); return; }
  const ctx = { profile: P, model: M, settings: Store.settings, today: Store.today() }, html = IO.reportHTML(ctx), preview = IO.reportHTML(Object.assign({ embed: true }, ctx));
  const s = Sheet.open({ cls: 'tall', title: 'Doctor report', body: `<p class="muted sm">A concise summary of your cycles, symptoms and flags. Print it or save as PDF from your browser, or download it to share. It contains personal health information — share thoughtfully.</p><iframe class="rep" id="repf" title="Doctor report preview" sandbox="allow-same-origin allow-modals"></iframe>`, foot: `<button class="btn" data-a="repDl">${ic('download', 17)} Download</button><button class="btn primary" data-a="repPrint">${ic('file', 17)} Print / PDF</button>` });
  s.report = html; const f = $('#repf', s.el); if (f) f.srcdoc = preview;
};
A.repDl = () => { const s = Sheet.top(); if (s && s.report && download(`${s.repName || 'luminacycle-report'}-${stamp()}.html`, s.report, 'html')) { Store.logEvent('export', s.repLabel || 'Doctor report'); toast('Report saved — open it in a browser to print', { kind: 'ok' }); } };
A.repPrint = () => {
  const s = Sheet.top(), f = s && $('#repf', s.el);
  try { f.contentWindow.focus(); f.contentWindow.print(); Store.logEvent('export', (s.repLabel || 'Doctor report') + ' printed'); } catch (e) { if (s && s.report) { try { const w = window.open(URL.createObjectURL(new Blob([s.report], { type: 'text/html' })), '_blank'); if (!w) A.repDl(); } catch (x) { A.repDl(); } } }
};

/* ---------- import ---------- */
const IMP = { norm: null, name: '', kind: '', mode: 'merge', settings: false, target: null, det: null };
A.pickImport = () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.csv,.txt,.lcb,application/json,text/csv,text/plain';
  inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; if (f.size > 30e6) { toast('That file is too large (30 MB max)', { kind: 'bad' }); return; } let t = ''; try { t = await f.text(); } catch (e) { toast('Could not read that file', { kind: 'bad' }); return; } runImport(t, f.name); };
  inp.click();
};
A.pasteImport = () => Sheet.open({ title: 'Paste data', auto: false, body: `<p class="muted sm">Paste the contents of a LuminaCycle backup (JSON) or a CSV export.</p><textarea class="inp paste" id="pastebox" placeholder="Paste here…" spellcheck="false" autocomplete="off"></textarea>`, foot: `<button class="btn primary" data-a="pasteGo">Preview import</button>` });
A.pasteGo = () => { const t = $('#pastebox').value; if (!t.trim()) { toast('Nothing pasted yet', { kind: 'bad' }); return; } Sheet.close(Sheet.top()); runImport(t, 'pasted text'); };
document.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
document.addEventListener('drop', async e => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f || !Store.db || Lock.locked) return; e.preventDefault(); if (f.size > 30e6) { toast('That file is too large', { kind: 'bad' }); return; } runImport(await f.text(), f.name); });

async function runImport(text, name) {
  let det;
  try { det = IO.detect(text); } catch (e) { toast(e.message, { kind: 'bad', ms: 6500 }); return; }
  if (det.type === 'encrypted') {
    const v = await dialog({ title: 'Encrypted backup', text: 'Enter the passphrase used when this backup was created.', ok: 'Decrypt', fields: [{ id: 'p', label: 'Passphrase', type: 'password', max: 128 }],
      validate: async x => { try { const t = await Crypt.open(det.pkg, x.p); det = IO.detect(t); return ''; } catch (e) { return e && /Not an encrypted/.test(e.message) ? e.message : 'Wrong passphrase, or the file is damaged.'; } } });
    if (!v) return; if (det.type === 'encrypted') { toast('That file contains another encrypted layer — not supported', { kind: 'bad' }); return; }
  }
  let norm; try { norm = await IO.normalise(det); } catch (e) { toast(e.message || 'Could not read that data', { kind: 'bad', ms: 6500 }); return; }
  Object.assign(IMP, { norm, name, kind: det.type, mode: 'merge', settings: false, target: Store.active() ? Store.active().id : null });
  openImportPreview();
}
const KIND_L = { backup: 'LuminaCycle backup', legacy: 'Earlier version export', 'csv-days': 'CSV (daily log)', 'csv-periods': 'CSV (periods)' };
function openImportPreview() { Sheet.open({ cls: 'tall', title: 'Import preview', render: importHTML, foot: () => `<button class="btn ghost" data-a="sheetClose">Cancel</button><button class="btn ${IMP.mode === 'replace' ? 'danger' : 'primary'}" data-a="impApply">${IMP.mode === 'replace' ? 'Replace data' : IMP.mode === 'new' ? (Store.db && Object.keys(Store.db.profiles).length ? 'Add as new' : 'Restore') : 'Import'}</button>`, auto: false }); }
function importHTML() {
  const N = IMP.norm, db = Store.db, isBackup = IMP.kind === 'backup', act = Store.active(), hasData = !!act;
  const nDays = N.profiles.reduce((n, p) => n + Object.keys(p.days).length, 0);
  let h = `<section class="card pad"><div class="row sp"><div><b>${esc(KIND_L[IMP.kind] || 'Data')}</b><div class="tiny muted">${esc(IMP.name)}</div></div>${N.checksumOk === true ? '<span class="tag ok">✓ Verified</span>' : N.checksumOk === false ? '<span class="tag bad">Checksum mismatch</span>' : '<span class="tag grey">No checksum</span>'}</div>
    <div class="imp-s mt12"><div><b>${N.profiles.length}</b><span>${N.profiles.length === 1 ? 'profile' : 'profiles'}</span></div><div><b>${nDays}</b><span>logged days</span></div><div><b>${N.profiles.reduce((n, p) => n + p.meds.length, 0)}</b><span>pills/supps</span></div></div></section>`;
  if (N.warnings.length) h += N.warnings.map(w => `<div class="note ${/checksum|newer/.test(w) ? 'warn' : 'info'}">${ic('alert', 18)}<div>${esc(w)}</div></div>`).join('');
  h += `<section class="card list">${N.profiles.map(p => {
    const cur = isBackup ? db.profiles[p.id] : (IMP.mode === 'merge' || IMP.mode === 'replace' ? act : null), d = IO.diff(cur && IMP.mode !== 'new' ? cur : null, p);
    return `<div class="li"><span class="avatar" style="margin:0">${esc(p.avatar)}</span><span class="li-t"><b>${esc(p.name)}</b><small>${plural(Object.keys(p.days).length, 'day')}${d.from ? ` · ${esc(fShort(dnOf(d.from)))} → ${esc(fShort(dnOf(d.to)))}` : ''}</small><small>${IMP.mode === 'merge' && cur ? `<b>+${d.add}</b> new · ${d.upd} updated · ${d.same} same · ${d.keep} kept (yours is newer)` : IMP.mode === 'replace' ? 'Will replace existing data' : 'Will be added as a new profile'}</small></span></div>`;
  }).join('')}</section>`;
  const opts = isBackup ? [['merge', 'Merge into my data', 'Adds new days and updates older ones. The most recent edit wins. Nothing is deleted.'], ['new', 'Add as new profile' + (N.profiles.length > 1 ? 's' : ''), 'Keeps your current profiles untouched.'], ['replace', 'Replace everything', 'Your current profiles are removed first (a snapshot is saved).']]
    : [['merge', hasData ? 'Merge into “' + act.name + '”' : 'Add as a new profile', 'Adds new days and updates older ones; nothing is deleted.'], ['new', 'Add as new profile', 'Keeps your current data untouched.'], ['replace', 'Replace “' + (act ? act.name : 'profile') + '” data', 'Removes this profile’s days first (a snapshot is saved).']];
  /* with no data yet there is nothing to merge into or replace — just restore */
  const avail = hasData ? opts : opts.filter(o => o[0] === 'new').map(o => [o[0], 'Restore', isBackup ? 'Brings back ' + (N.profiles.length > 1 ? 'these profiles' : 'this profile') + ' exactly as saved.' : 'Creates a profile from this file.']);
  if (!hasData) IMP.mode = 'new';
  h += `<div class="fld"><span>How should it be imported?</span><div class="col">${avail.map(o => `<button class="opt${IMP.mode === o[0] ? ' on' : ''}" data-a="impMode" data-v="${o[0]}"><span><b>${o[1]}</b><small>${o[2]}</small></span></button>`).join('')}</div></div>`;
  if (N.settings) h += `<label class="li sw-row card" style="border:1px solid var(--line);border-radius:16px"><span class="li-t"><b>Also apply app settings</b><small>Theme, units, reminders & branding from the file (PIN and encryption are never imported)</small></span><span class="sw"><input type="checkbox" data-c="impSet" ${IMP.settings ? 'checked' : ''}><i></i></span></label>`;
  return h;
}
A.impMode = el => { IMP.mode = el.dataset.v; Sheet.top().refresh(); };
C.impSet = el => { IMP.settings = el.checked; };
A.impApply = async () => {
  const N = IMP.norm, isBackup = IMP.kind === 'backup', mode = IMP.mode;
  if (mode === 'replace' && Store.active() && !(await confirmDlg('Replace your current data?', isBackup ? 'All current profiles will be replaced by the contents of this file. A snapshot is saved first, so you can restore it from Data & backup.' : 'This profile’s days will be replaced by the file’s contents. A snapshot is saved first.', 'Replace', true))) return;
  try {
    await Store.snapshot('Before import'); const sid = (Store.snapList()[0] || {}).id, before = Object.values(Store.db.profiles).reduce((n, p) => n + Object.keys(p.days).length, 0);
    if (mode === 'replace' && isBackup) {
      const db = Store.blankDB(); db.settings = deep(Store.db.settings); db.meta = deep(Store.db.meta); N.profiles.forEach(p => { db.profiles[p.id] = p; }); db.activeId = N.activeId && db.profiles[N.activeId] ? N.activeId : N.profiles[0].id;
      if (IMP.settings && N.settings) Object.assign(db.settings, N.settings, { lock: db.settings.lock, refDate: '' });
      await Store.replaceAll(db, 'Before import (replace)');
    } else {
      Store.importProfiles(N.profiles, mode, isBackup ? null : (mode === 'new' ? null : Store.active() && Store.active().id));
      if (IMP.settings && N.settings) Store.setSettings(Object.assign({}, N.settings, { lock: Store.settings.lock, refDate: '' }));
    }
    const after = Object.values(Store.db.profiles).reduce((n, p) => n + Object.keys(p.days).length, 0);
    Store.logEvent('import', `${KIND_L[IMP.kind] || 'Data'}: ${mode}, ${plural(N.profiles.length, 'profile')}`); await Store.flush();
    Sheet.closeAll(); const ob = $('#ob'); if (ob) ob.remove(); UI.tab = 'today'; UI.calM = null; UI.sel = null; UI.tl.sel = null; UI.bbtI = null; applyTheme(); render();
    toast(`Imported ${plural(Math.abs(after - before) || N.profiles.reduce((n, p) => n + Object.keys(p.days).length, 0), 'day')}`, { kind: 'ok', action: 'Undo', ms: 8000, fn: async () => { try { await Store.restoreSnapshot(sid); applyTheme(); render(); toast('Import undone'); } catch (e) { toast('Could not undo: ' + e.message, { kind: 'bad' }); } } });
  } catch (e) { console.error(e); toast('Import failed: ' + (e.message || e), { kind: 'bad', ms: 6000 }); }
};
A.snapRestore = async el => {
  if (!(await confirmDlg('Restore this snapshot?', 'Your current data is replaced by the snapshot (we snapshot the present state first).', 'Restore', true))) return;
  try { await Store.restoreSnapshot(el.dataset.id); Sheet.closeAll(); applyTheme(); if (!Store.active()) startOnboarding(); else render(); toast('Snapshot restored', { kind: 'ok' }); } catch (e) { toast(e.message || 'Could not restore', { kind: 'bad', ms: 6000 }); }
};
