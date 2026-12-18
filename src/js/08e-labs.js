/* =====================================================================
   08e · LAB RESULTS and SCANNING
   · Results from blood tests and scans are kept per report (date, lab, results). Every result is compared ONLY with the range printed on
     the person's own report; the app has no reference ranges of its own, because they differ between labs, ages and days of the cycle.
   · "Scan or paste" reads text with Scan (02g-scan.js). A phone browser cannot read the words in a photo by itself, so the photo is only
     shown beside the text box (never stored, never sent), TextDetector is used where the browser has it, and otherwise the person pastes
     the text from their phone's own "copy text" feature. Everything found is shown for checking; nothing is saved until she says so.
   ===================================================================== */
Object.assign(IC, { camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' });
const LB = { view: 'tests' };
const labName = x => x.nm || (Scan.LABK[x.a] && Scan.LABK[x.a].n) || x.a;
const labDay = iso => fmt(dnOf(iso), { day: 'numeric', month: 'short', year: 'numeric' });
const labVal = x => (x.c || '') + x.v;
const labFlag = x => x.c ? '' : Scan.flag(x.v, x.lo, x.hi);
const labRange = x => x.lo != null && x.hi != null ? x.lo + '–' + x.hi : x.hi != null ? 'up to ' + x.hi : x.lo != null ? 'from ' + x.lo : '';
const labFlagTag = f => f === 'below' ? '<span class="tag warn">↓ Below printed range</span>' : f === 'above' ? '<span class="tag warn">↑ Above printed range</span>' : f === 'within' ? '<span class="tag ok">Within printed range</span>' : '';
const labOrder = a => { const i = Scan.LABS.findIndex(l => l.k === a); return i < 0 ? 999 : i; };
const labSlug = n => 'x:' + (String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'test');
const labByTest = P => {
  const m = new Map();
  (P.labs || []).forEach(rep => (rep.r || []).forEach((x, n) => { if (!m.has(x.a)) m.set(x.a, []); m.get(x.a).push({ rep, x, n }); }));
  m.forEach(l => l.sort((p, q) => p.rep.d < q.rep.d ? -1 : p.rep.d > q.rep.d ? 1 : 0));
  return m;
};
const labN = P => (P.labs || []).reduce((n, r) => n + r.r.length, 0);
const labLine = P => (P.labs || []).length ? plural(labN(P), 'result') + ' · latest ' + labDay((P.labs || []).map(r => r.d).sort().pop()) : 'Keep blood-test results · scan or paste a report';

/* small trend line for a list row */
function labSpark(vals, w, h) {
  if (vals.length < 2) return '';
  const lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo;
  const xy = vals.map((v, i) => [3 + i * (w - 6) / (vals.length - 1), sp ? h - 3 - (v - lo) * (h - 6) / sp : h / 2]);
  const e = xy[xy.length - 1];
  return `<svg class="lb-sp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Trend over ${vals.length} results"><polyline points="${xy.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="3"/></svg>`;
}
/* larger chart for one test: points by date, the printed range of the latest result as a band */
function labChart(list) {
  const W = 320, H = 150, L = 38, R = 10, T = 10, B = 24, last = list[list.length - 1].x;
  const pts = list.map(e => ({ t: dnOf(e.rep.d), v: e.x.v })), band = last.lo != null && last.hi != null && !last.c ? [last.lo, last.hi] : null;
  let vmin = Math.min(...pts.map(p => p.v)), vmax = Math.max(...pts.map(p => p.v));
  if (band) { vmin = Math.min(vmin, band[0]); vmax = Math.max(vmax, band[1]); }
  const nonNeg = vmin >= 0, pad = (vmax - vmin) * 0.12 || Math.abs(vmax) * 0.1 || 1; vmin -= pad; vmax += pad; if (nonNeg && vmin < 0) vmin = 0;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t, X = t => L + (t1 === t0 ? (W - L - R) / 2 : (t - t0) * (W - L - R) / (t1 - t0)), Y = v => T + (vmax - v) * (H - T - B) / (vmax - vmin);
  const nf = v => String(+v.toFixed(2)), dshort = t => fmt(t, { day: 'numeric', month: 'short', year: '2-digit' });
  const line = pts.map(p => X(p.t).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart of ${pts.length} results, from ${esc(dshort(t0))} to ${esc(dshort(t1))}">
    ${band ? `<rect class="band" x="${L}" y="${Y(band[1]).toFixed(1)}" width="${W - L - R}" height="${(Y(band[0]) - Y(band[1])).toFixed(1)}"/>` : ''}
    <line class="ax" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/><line class="ax" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>
    <text x="${L - 4}" y="${T + 8}" text-anchor="end">${esc(nf(vmax))}</text><text x="${L - 4}" y="${H - B}" text-anchor="end">${esc(nf(vmin))}</text>
    <text x="${L}" y="${H - 8}">${esc(dshort(t0))}</text>${t1 !== t0 ? `<text x="${W - R}" y="${H - 8}" text-anchor="end">${esc(dshort(t1))}</text>` : ''}
    <polyline class="ln" points="${line}"/>${pts.map(p => `<circle class="pt" cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4"/>`).join('')}</svg>`;
}

/* ---------- the Lab results sheet ---------- */
function openLabs() {
  Sheet.open({
    title: 'Lab results', label: 'Lab results', cls: 'tall', render: labsHTML,
    foot: () => `<button class="btn soft" data-a="labAdd">${ic('plus', 18)} Add result</button><button class="btn primary" data-a="labScan">${ic('camera', 18)} Scan or paste</button>`
  });
}
A.openLabs = openLabs;
function labsHTML() {
  const P = Store.active(), reps = P.labs || [];
  const note = `<div class="note info">${ic('info', 18)}<div>Each result is compared only with the range printed on <b>your own report</b>. Ranges differ between labs, ages and days of the cycle. This is for keeping track, not a diagnosis. Please ask your doctor what your results mean.</div></div>`;
  if (!reps.length) return note + emptyState('🧪', 'No lab results yet', 'Add results from a blood test or scan to keep them in one place and see how they change. Scanning or pasting a report saves typing.');
  let h = note + `<div class="fld mt12">${segHTML('labView', [['tests', 'By test'], ['reports', 'By report']], LB.view)}</div><div class="mt12"></div>`;
  if (LB.view === 'reports') {
    h += `<div class="card list">${reps.slice().sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0).map(rep => {
      const out = rep.r.filter(x => { const f = labFlag(x); return f === 'below' || f === 'above'; }).length;
      return `<button class="li" data-a="labReport" data-id="${esc(rep.id)}"><span class="li-i blue">${ic('file', 19)}</span><span class="li-t"><b>${esc(labDay(rep.d))}</b><small>${rep.lab ? esc(rep.lab) + ' · ' : ''}${plural(rep.r.length, 'result')}${out ? ' · ' + out + ' outside the printed range' : ''}</small></span>${ic('chevR', 18)}</button>`;
    }).join('')}</div>`;
  } else {
    const tests = labByTest(P), groups = {};
    tests.forEach((list, a) => { const g = (Scan.LABK[a] && Scan.LABK[a].g) || 'Other'; (groups[g] = groups[g] || []).push(a); });
    Scan.LAB_GROUPS.concat(groups.Other && Scan.LAB_GROUPS.indexOf('Other') < 0 ? ['Other'] : []).forEach(g => {
      if (!groups[g]) return;
      const keys = groups[g].sort((a, b) => labOrder(a) - labOrder(b) || labName(tests.get(a)[0].x).localeCompare(labName(tests.get(b)[0].x)));
      h += `<div class="grp">${esc(g)}</div><div class="card list">${keys.map(a => {
        const list = tests.get(a), e = list[list.length - 1], x = e.x, same = list.every(q => q.x.u === x.u);
        return `<button class="li" data-a="labTest" data-k="${esc(a)}"><span class="li-t"><b>${esc(labName(x))}</b><small>${esc(labVal(x))} ${esc(x.u)} · ${esc(labDay(e.rep.d))}${labRange(x) ? ' · printed range ' + esc(labRange(x)) : ''}</small>${labFlagTag(labFlag(x))}</span>${same ? labSpark(list.map(q => q.x.v), 64, 26) : ''}${ic('chevR', 18)}</button>`;
      }).join('')}</div>`;
    });
  }
  h += `<div class="sec-h"><h2>Export</h2></div><section class="card pad"><button class="btn block" data-a="labCsv">${ic('download', 17)} Download lab results (CSV)</button><p class="tiny faint mt8">Lab results only. Nothing from your cycle log or readings is included.</p></section>`;
  return h;
}
A.labView = el => { LB.view = el.dataset.v === 'reports' ? 'reports' : 'tests'; const s = Sheet.top(); if (s) s.refresh(); };
A.labCsv = () => {
  const P = Store.active(); if (!(P.labs || []).length) { toast('No lab results to export yet', { kind: 'bad' }); return; }
  if (download(`luminacycle-lab-results-${stamp()}.csv`, '\ufeff' + IO.csvLabs(P), 'csv')) { Store.logEvent('export', 'CSV lab results'); toast('Spreadsheet saved', { kind: 'ok' }); }
};
A.expCsvLabs = A.labCsv;

/* ---------- one test over time ---------- */
function labTestHTML(a) {
  const list = labByTest(Store.active()).get(a) || [];
  if (!list.length) return emptyState('🧪', 'No results for this test', 'Add a result to start a trend.');
  const e = list[list.length - 1], x = e.x, units = new Set(list.map(q => q.x.u));
  let h = `<section class="card pad"><div class="row sp wrap"><div><b class="lb-big">${esc(labVal(x))} <small>${esc(x.u)}</small></b><div class="tiny muted">${esc(labDay(e.rep.d))}${labRange(x) ? ' · printed range ' + esc(labRange(x)) : ''}</div></div>${labFlagTag(labFlag(x))}</div>`;
  h += list.length > 1 && units.size === 1 ? `<div class="lb-chart">${labChart(list)}</div>` : '';
  h += list.length > 1 && units.size > 1 ? `<p class="tiny faint mt8">The units differ between these results, so no chart is drawn.</p>` : '';
  h += `</section><div class="grp">${plural(list.length, 'result')}, newest first</div><div class="card list">${list.slice().reverse().map(q => {
    const f = labFlag(q.x);
    return `<button class="li" data-a="labEdit" data-id="${esc(q.rep.id)}" data-n="${q.n}"><span class="li-t"><b>${esc(labVal(q.x))} ${esc(q.x.u)}</b><small>${esc(labDay(q.rep.d))}${q.rep.lab ? ' · ' + esc(q.rep.lab) : ''}${labRange(q.x) ? ' · printed range ' + esc(labRange(q.x)) : ''}</small>${labFlagTag(f)}</span>${ic('chevR', 18)}</button>`;
  }).join('')}</div><p class="tiny faint">Each result is compared only with the range printed on that report. Tap a result to change or delete it.</p>`;
  return h;
}
A.labTest = el => {
  const a = el.dataset.k, P = Store.active(), l = labByTest(P).get(a); if (!l) return;
  Sheet.open({ title: esc(labName(l[0].x)), label: 'Lab test', cls: 'tall', render: () => labTestHTML(a), foot: () => `<button class="btn primary" data-a="labAdd" data-k="${esc(a)}">${ic('plus', 18)} Add a result</button>` });
};

/* ---------- one report ---------- */
function labReportHTML(id) {
  const rep = (Store.active().labs || []).find(r => r.id === id);
  if (!rep) return emptyState('🧪', 'This report is no longer here', 'It may have been deleted.');
  const rows = rep.r.map((x, n) => ({ x, n })).sort((p, q) => labOrder(p.x.a) - labOrder(q.x.a));
  return `<section class="card pad"><div class="row sp"><div class="grow"><b>${esc(labDay(rep.d))}</b><div class="tiny muted">${[rep.lab, rep.dr ? 'Dr ' + rep.dr : ''].filter(Boolean).map(esc).join(' · ') || 'No lab name added'}</div></div><button class="btn sm" data-a="labRepEdit" data-id="${esc(rep.id)}">${ic('edit', 16)} Edit</button></div>${rep.n ? `<p class="sm mt8">${esc(rep.n)}</p>` : ''}</section>
    <div class="grp">${plural(rows.length, 'result')}</div><div class="card list">${rows.map(({ x, n }) => `<button class="li" data-a="labEdit" data-id="${esc(rep.id)}" data-n="${n}"><span class="li-t"><b>${esc(labName(x))}</b><small>${esc(labVal(x))} ${esc(x.u)}${labRange(x) ? ' · printed range ' + esc(labRange(x)) : ''}</small>${labFlagTag(labFlag(x))}</span>${ic('chevR', 18)}</button>`).join('')}</div>`;
}
A.labReport = el => {
  const id = el.dataset.id; if (!(Store.active().labs || []).some(r => r.id === id)) return;
  Sheet.open({ title: 'Lab report', label: 'Lab report', cls: 'tall', render: () => labReportHTML(id), foot: () => `<button class="btn ghost danger" data-a="labRepDel" data-id="${esc(id)}" aria-label="Delete this report" style="flex:none;width:52px">${ic('trash', 18)}</button><button class="btn primary" data-a="labAdd" data-id="${esc(id)}">${ic('plus', 18)} Add a result</button>` });
};
A.labRepEdit = el => {
  const rep = (Store.active().labs || []).find(r => r.id === el.dataset.id); if (!rep) return;
  openForm({
    title: 'Report details', label: 'Report details', draft: { d: rep.d, lab: rep.lab, dr: rep.dr, n: rep.n }, cls: '',
    render: () => `${F.date('d', 'Date of the report', { max: todayMax() })}${F.text('lab', 'Lab or hospital', { max: 60 })}${F.text('dr', 'Doctor who asked for it', { max: 60 })}${F.area('n', 'Note', { rows: 3, max: 200, ph: 'Anything you want to remember about this report' })}`,
    save: D => {
      if (!validISO(D.d) || D.d > todayMax()) return 'Please pick the date of the report (not in the future).';
      Store.mutate('Edit lab report', p => { const r = (p.labs || []).find(x => x.id === rep.id); if (r) { r.d = D.d; r.lab = cleanStr(D.lab, 60).trim(); r.dr = cleanStr(D.dr, 60).trim(); r.n = cleanStr(D.n, 200).trim(); } });
      return '';
    }
  });
};
A.labRepDel = async el => {
  const id = el.dataset.id; if (!(Store.active().labs || []).some(r => r.id === id)) return;
  if (!(await confirmDlg('Delete this report?', 'All the results in it will be removed. You can undo right after.', 'Delete', true))) return;
  Store.mutate('Delete lab report', p => { p.labs = (p.labs || []).filter(r => r.id !== id); });
  const s = Sheet.top(); if (s && s.o.label === 'Lab report') s.close();
  buzz(12); toastUndo('Report deleted');
};

/* ---------- add or edit one result ---------- */
const LAB_OPTS = Scan.LABS.map(l => [l.k, l.g + ' · ' + l.n]).sort((a, b) => a[1].localeCompare(b[1]));
function labFormHTML(D) {
  const cat = Scan.LABK[D.a], other = D.a === 'x', units = cat ? cat.u.slice() : [];
  if (cat && D.u && units.indexOf(D.u) < 0) units.push(D.u);
  return `${F.date('d', 'Date of the test', { max: todayMax() })}
    ${F.sel('a', 'Test', [['', 'Choose a test…']].concat(LAB_OPTS, [['x', 'Another test (type its name)']]), { rr: 1 })}
    ${other ? F.text('nm', 'Name of the test', { ph: 'e.g. Vitamin B6', max: 40 }) : ''}
    <div class="two">${F.num('v', 'Result', { ph: 'e.g. 11.2' })}${cat ? F.sel('u', 'Unit', units.map(u => [u, u])) : F.text('u', 'Unit', { ph: 'e.g. ng/mL', max: 16 })}</div>
    ${F.chips('c', 'The report shows it as', [['', 'A number'], ['<', 'Less than (<)'], ['>', 'More than (>)']])}
    <div class="two">${F.num('lo', 'Printed range: from', { ph: 'optional' })}${F.num('hi', 'Printed range: up to', { ph: 'optional' })}</div>
    <small class="tiny faint">Copy the range printed next to the result on your report. Ranges differ between labs, so leave these empty if none was printed.</small>
    ${F.text('lab', 'Lab or hospital (optional)', { max: 60 })}`;
}
const labOnChange = (k, D) => { if (k === 'a') { const c = Scan.LABK[D.a]; D.u = c ? c.u[0] : ''; } };
/* put one result into the report with the same date and lab (or start a new report); `from` = the place it is moving from */
function labPut(row, d, lab, from, label) {
  Store.mutate(label, p => {
    p.labs = p.labs || [];
    if (from) { const r0 = p.labs.find(r => r.id === from.id); if (r0) { r0.r.splice(from.n, 1); if (!r0.r.length) p.labs = p.labs.filter(r => r !== r0); } }
    let rep = p.labs.find(r => r.d === d && String(r.lab || '').toLowerCase() === lab.toLowerCase());
    if (!rep) { rep = { id: 'l' + uid(), d, lab, dr: '', n: '', r: [] }; p.labs.push(rep); }
    const j = rep.r.findIndex(x => x.a === row.a);
    if (j >= 0) rep.r[j] = row; else if (rep.r.length < 80) rep.r.push(row);
  });
}
function labSave(D, from) {
  if (!D.a) return 'Please choose the test.';
  const name = cleanStr(D.nm, 40).trim(); if (D.a === 'x' && !name) return 'Please type the name of the test.';
  if (!validISO(D.d)) return 'Please pick the date of the test.'; if (D.d > todayMax()) return 'That date is in the future.';
  const v = rng(D.v, -1e6, 1e7, 3); if (v === undefined) return 'Please enter the result as a number.';
  const lo = rng(D.lo, -1e6, 1e7, 3), hi = rng(D.hi, -1e6, 1e7, 3);
  if ((D.lo !== undefined && D.lo !== '' && lo === undefined) || (D.hi !== undefined && D.hi !== '' && hi === undefined)) return 'Please enter the printed range as numbers, or leave it empty.';
  if (lo !== undefined && hi !== undefined && hi < lo) return 'The top of the range is lower than the bottom.';
  const lab = cleanStr(D.lab, 60).trim(), P = Store.active();
  if (!from && (P.labs || []).length >= 300 && !(P.labs || []).some(r => r.d === D.d && String(r.lab || '').toLowerCase() === lab.toLowerCase())) return 'You have reached the limit of 300 lab reports. Delete an old one first.';
  const row = { a: D.a === 'x' ? labSlug(name) : D.a, v, u: cleanStr(D.u, 16).trim() };
  if (D.a === 'x') row.nm = name; if (lo !== undefined) row.lo = lo; if (hi !== undefined) row.hi = hi; if (D.c === '<' || D.c === '>') row.c = D.c;
  labPut(row, D.d, lab, from, from ? 'Edit lab result' : 'Add lab result');
  return '';
}
A.labAdd = el => {
  const P = Store.active(), D = { d: todayMax() };
  if (el && el.dataset && el.dataset.k) { const l = labByTest(P).get(el.dataset.k); if (l) { const x = l[l.length - 1].x; if (Scan.LABK[x.a]) { D.a = x.a; D.u = x.u; } else { D.a = 'x'; D.nm = x.nm || x.a; D.u = x.u; } } }
  if (el && el.dataset && el.dataset.id) { const rep = (P.labs || []).find(r => r.id === el.dataset.id); if (rep) { D.d = rep.d; D.lab = rep.lab; } }
  openForm({ title: 'Add lab result', label: 'Add lab result', draft: D, render: labFormHTML, onChange: labOnChange, save: F2 => labSave(F2, null) });
};
A.labEdit = el => {
  const rep = (Store.active().labs || []).find(r => r.id === el.dataset.id), n = +el.dataset.n, x = rep && rep.r[n]; if (!x) return;
  const cat = Scan.LABK[x.a], D = { d: rep.d, a: cat ? x.a : 'x', nm: cat ? undefined : (x.nm || x.a), v: x.v, u: x.u, lo: x.lo, hi: x.hi, c: x.c, lab: rep.lab };
  openForm({
    title: 'Edit lab result', label: 'Edit lab result', draft: D, render: labFormHTML, onChange: labOnChange, save: F2 => labSave(F2, { id: rep.id, n }),
    del: () => Store.mutate('Delete lab result', p => { const r0 = (p.labs || []).find(r => r.id === rep.id); if (!r0) return; r0.r.splice(n, 1); if (!r0.r.length) p.labs = p.labs.filter(r => r !== r0); }),
    delTitle: 'Delete this result?', delText: 'You can undo right after.', delDone: 'Result deleted'
  });
};

/* =====================================================================
   SCAN OR PASTE — shared by lab reports and medicine strips / prescriptions
   ===================================================================== */
const SC = { kind: 'lab', stage: 'in', text: '', file: null, url: '', busy: '', note: '', date: '', lab: '', rows: [], meds: [], added: {}, s: null };
const scCanRead = () => typeof window.TextDetector === 'function';
function scDropPhoto() { if (SC.url) { try { URL.revokeObjectURL(SC.url); } catch (e) { /* ignore */ } } SC.url = ''; SC.file = null; }
function openScan(kind) {
  scDropPhoto();
  Object.assign(SC, { kind, stage: 'in', text: '', busy: '', note: '', date: '', lab: '', rows: [], meds: [], added: {} });
  const s = SC.s = Sheet.open({
    title: kind === 'lab' ? 'Scan or paste a lab report' : 'Scan a strip or prescription', label: kind === 'lab' ? 'Scan lab report' : 'Scan medicine', cls: 'tall', auto: false,
    render: scHTML, foot: scFoot, onClose: () => { scDropPhoto(); if (SC.s === s) SC.s = null; }
  });
}
A.labScan = () => openScan('lab');
A.medScan = () => openScan('med');
const scRefresh = () => { if (SC.s) SC.s.refresh(); };
function scFoot() {
  if (SC.stage === 'in') return `<button class="btn ghost" data-a="sheetClose">Cancel</button><button class="btn primary" data-a="scCheck">Check the text</button>`;
  if (SC.kind === 'lab') { const n = SC.rows.filter(r => r.on).length; return `<button class="btn ghost" data-a="scBack">Back</button><button class="btn primary" data-a="scSave"${n ? '' : ' disabled'}>Save ${esc(plural(n, 'result'))}</button>`; }
  return `<button class="btn ghost" data-a="scBack">Back</button><button class="btn primary" data-a="sheetClose">Done</button>`;
}
function scHTML() {
  if (SC.stage === 'review') return SC.kind === 'lab' ? scLabHTML() : scMedHTML();
  const lab = SC.kind === 'lab', can = scCanRead();
  return `<div class="note info">${ic('info', 18)}<div><b>Your photo stays on your phone.</b> It is only shown here so you can read it. It is not saved and not sent anywhere. ${can ? 'This browser can read printed text from a photo, but it can make mistakes, so check every number.' : 'Phone browsers cannot read the words in a photo by themselves. Open the photo in your gallery and use your phone’s <b>copy text</b> feature, then paste the text below. On iPhone: touch and hold the words, then tap Copy All. On Android: use Google Lens or Google Photos, then Select text and Copy.'}</div></div>
    <div class="btns sc-pick"><label class="btn soft sc-file">${ic('camera', 17)} Take photo<input class="vh" type="file" accept="image/*" capture="environment" data-c="scFile" aria-label="Take a photo"></label><label class="btn soft sc-file">${ic('upload', 17)} Choose photo<input class="vh" type="file" accept="image/*" data-c="scFile" aria-label="Choose a photo"></label></div>
    ${SC.url ? `<figure class="sc-fig"><button type="button" class="sc-zoom" data-a="scZoom" aria-label="Zoom the photo in or out"><img src="${esc(SC.url)}" alt="The photo you chose"></button><figcaption class="tiny faint">Tap the photo to zoom. It is shown only here.</figcaption></figure><div class="btns">${can ? `<button class="btn" data-a="scRead">Read text from photo</button>` : ''}<button class="btn ghost" data-a="scDropPhoto">Remove photo</button></div>` : ''}
    ${SC.busy ? `<p class="sc-n" role="status">${esc(SC.busy)}</p>` : ''}${SC.note ? `<div class="note" role="status">${ic('info', 18)}<div>${esc(SC.note)}</div></div>` : ''}
    <label class="fld"><span>${lab ? 'Text from your lab report' : 'Text from the strip, box or prescription'}</span><textarea class="inp sc-ta" rows="8" maxlength="8000" data-i="scText" placeholder="${esc(lab ? 'Paste or type here, one test per line, for example:\nHemoglobin 11.2 g/dL 12.0 - 15.0\nTSH 4.52 µIU/mL 0.35 - 4.94' : 'Paste or type here, for example:\nTab. Metformin 500 mg 1-0-1 after food x 30 days')}">${esc(SC.text)}</textarea></label>
    <p class="tiny faint">${lab ? 'You will see everything that was found and can fix it before anything is saved.' : 'Only what is printed on the label or prescription is picked up. Nothing is added until you check it and tap Save.'}</p>`;
}
INP.scText = el => { SC.text = el.value.slice(0, 8000); };
C.scFile = el => {
  const f = el.files && el.files[0]; el.value = '';
  if (!f) return;
  if (!/^image\//.test(f.type || '')) { toast('Please choose a photo', { kind: 'bad' }); return; }
  if (f.size > 25e6) { toast('That photo is too large. Try a smaller one.', { kind: 'bad' }); return; }
  scDropPhoto(); SC.file = f; try { SC.url = URL.createObjectURL(f); } catch (e) { SC.url = ''; }
  SC.note = scCanRead() ? '' : 'Photo added. Now use your phone’s “copy text” feature on it and paste the text below.'; scRefresh();
};
A.scDropPhoto = () => { scDropPhoto(); SC.note = ''; scRefresh(); };
A.scZoom = el => { const f = el.closest('.sc-fig'); if (f) f.classList.toggle('zoom'); };
A.scRead = async () => {
  if (!SC.file || !scCanRead()) return;
  SC.busy = 'Reading the photo…'; SC.note = ''; scRefresh();
  try {
    const bmp = await createImageBitmap(SC.file), blocks = await new window.TextDetector().detect(bmp); if (bmp && bmp.close) bmp.close();
    const txt = Scan.layout(blocks);
    if (txt) { SC.text = (SC.text ? SC.text.replace(/\s+$/, '') + '\n' : '') + txt; SC.note = 'Text was read from the photo. Please read it through and fix any mistakes before you continue.'; }
    else SC.note = 'No text could be read from this photo. Try a clearer, straighter photo, or use your phone’s “copy text” feature and paste it here.';
  } catch (e) { SC.note = 'This browser could not read the photo. Use your phone’s “copy text” feature on it and paste the text here.'; }
  SC.busy = ''; SC.text = SC.text.slice(0, 8000); scRefresh();
};
const scNum = s => { const t = String(s == null ? '' : s).trim().replace(',', '.'); return t === '' ? undefined : rng(t, -1e6, 1e7, 3); };
A.scCheck = () => {
  const text = SC.text.trim(); if (!text) { toast('Paste or type some text first'); return; }
  if (SC.kind === 'lab') {
    const rows = Scan.labs(text);
    if (!rows.length) { SC.note = 'No lab results were found in this text. Each line needs the test name and its number, for example “Hemoglobin 11.2 g/dL”. You can also add results by hand.'; scRefresh(); return; }
    SC.rows = rows.map(r => ({ on: true, a: r.key, name: r.name, v: String(r.v), u: r.u, lo: r.lo == null ? '' : String(r.lo), hi: r.hi == null ? '' : String(r.hi), cmp: r.cmp || '', multi: !!r.multi, noUnit: !!r.noUnit }));
    SC.date = Scan.date(text, todayMax()) || todayMax(); SC.lab = '';
  } else {
    const ms = Scan.meds(text);
    if (!ms.length) { SC.note = 'No medicines were found in this text. A line like “Tab. Metformin 500 mg 1-0-1 after food” works best. You can also add a medicine by hand.'; scRefresh(); return; }
    SC.meds = ms; SC.added = {};
  }
  SC.stage = 'review'; SC.note = ''; scRefresh();
  if (SC.s) SC.s.body.scrollTop = 0;
};
A.scBack = () => { SC.stage = 'in'; scRefresh(); };

/* review: lab results */
function scRowFlag(r) { if (!r.on || r.cmp) return ''; const v = scNum(r.v); return v === undefined ? '' : labFlagTag(Scan.flag(v, scNum(r.lo) === undefined ? null : scNum(r.lo), scNum(r.hi) === undefined ? null : scNum(r.hi))); }
function scLabHTML() {
  let h = `<p class="sm">Found <b>${plural(SC.rows.length, 'result')}</b>. Check each one against your report and untick any that are wrong.</p>
    <div class="two"><label class="fld"><span>Date of the report</span><input class="inp" type="date" max="${esc(todayMax())}" value="${esc(SC.date)}" data-i="scDate"></label><label class="fld"><span>Lab (optional)</span><input class="inp" type="text" maxlength="60" value="${esc(SC.lab)}" data-i="scLab" autocomplete="off"></label></div>`;
  SC.rows.forEach((r, i) => {
    const fld = (f, label, o = {}) => `<label class="fld"><span>${esc(label)}</span><input class="inp" type="text" ${o.u ? '' : 'inputmode="decimal"'} maxlength="${o.u ? 16 : 14}" value="${esc(r[f])}" data-i="scRow" data-c="scRow" data-n="${i}" data-f="${f}" autocomplete="off"></label>`;
    h += `<div class="sc-row${r.on ? '' : ' off'}"><label class="sc-top"><input type="checkbox" data-c="scTick" data-n="${i}"${r.on ? ' checked' : ''}><b>${esc(r.name)}</b></label>
      <div class="two">${fld('v', 'Result' + (r.cmp ? (r.cmp === '<' ? ' (less than)' : ' (more than)') : ''))}${fld('u', 'Unit', { u: 1 })}</div>
      <div class="two">${fld('lo', 'Printed range: from')}${fld('hi', 'Printed range: up to')}</div>
      <div class="sc-fl">${scRowFlag(r)}</div>
      ${r.multi ? `<small class="tiny faint">This report prints several ranges (for example by phase of the cycle). Type the one that applies to you, or leave the range empty.</small>` : ''}${r.noUnit ? `<small class="tiny faint">No unit was found, so the usual one is filled in. Please check it.</small>` : ''}</div>`;
  });
  return h + `<p class="tiny faint">Only what you see here is saved. A flag appears only when a range is printed on your report.</p>`;
}
INP.scDate = el => { SC.date = el.value; };
INP.scLab = el => { SC.lab = el.value.slice(0, 60); };
INP.scRow = el => { const r = SC.rows[+el.dataset.n], f = el.dataset.f; if (r && /^(v|u|lo|hi)$/.test(f)) r[f] = el.value.slice(0, 16); };
C.scRow = el => { INP.scRow(el); const r = SC.rows[+el.dataset.n], box = el.closest('.sc-row'), fl = box && box.querySelector('.sc-fl'); if (r && fl) fl.innerHTML = scRowFlag(r); };
C.scTick = el => { const r = SC.rows[+el.dataset.n]; if (!r) return; r.on = el.checked; const box = el.closest('.sc-row'); if (box) { box.classList.toggle('off', !r.on); const fl = box.querySelector('.sc-fl'); if (fl) fl.innerHTML = scRowFlag(r); } if (SC.s) SC.s.setFoot(scFoot()); };
A.scSave = () => {
  const on = SC.rows.filter(r => r.on); if (!on.length) { toast('Tick at least one result to save'); return; }
  if (!validISO(SC.date) || SC.date > todayMax()) { toast('Please pick the date of the report (not in the future)', { kind: 'bad' }); return; }
  const out = [];
  for (const r of on) {
    const v = scNum(r.v); if (v === undefined) { toast('Check the number for ' + r.name, { kind: 'bad' }); return; }
    const lo = scNum(r.lo), hi = scNum(r.hi);
    if ((String(r.lo).trim() && lo === undefined) || (String(r.hi).trim() && hi === undefined)) { toast('Check the printed range for ' + r.name, { kind: 'bad' }); return; }
    if (lo !== undefined && hi !== undefined && hi < lo) { toast('The range for ' + r.name + ' is the wrong way round', { kind: 'bad' }); return; }
    const row = { a: r.a, v, u: cleanStr(r.u, 16).trim() }; if (lo !== undefined) row.lo = lo; if (hi !== undefined) row.hi = hi; if (r.cmp) row.c = r.cmp;
    out.push(row);
  }
  const lab = cleanStr(SC.lab, 60).trim(), d = SC.date, P = Store.active();
  if ((P.labs || []).length >= 300 && !(P.labs || []).some(x => x.d === d && String(x.lab || '').toLowerCase() === lab.toLowerCase())) { toast('You have reached the limit of 300 lab reports. Delete an old one first.', { kind: 'bad' }); return; }
  Store.mutate('Add lab report', p => {
    p.labs = p.labs || [];
    let rep = p.labs.find(x => x.d === d && String(x.lab || '').toLowerCase() === lab.toLowerCase());
    if (!rep) { rep = { id: 'l' + uid(), d, lab, dr: '', n: '', r: [] }; p.labs.push(rep); }
    out.forEach(row => { const j = rep.r.findIndex(x => x.a === row.a); if (j >= 0) rep.r[j] = row; else if (rep.r.length < 80) rep.r.push(row); });
  });
  if (SC.s) SC.s.close(); buzz(10); toast('Saved ' + plural(out.length, 'result'), { kind: 'ok' });
  const t = Sheet.top(); if (!t || t.o.label !== 'Lab results') openLabs();
};

/* review: medicines. Each one opens the usual medicine form, filled in, to be checked and saved by the person. */
function scMedHTML() {
  const have = new Set((Store.active().meds || []).map(m => m.name.toLowerCase()));
  const nm = (list, v) => (list.find(x => x[0] === v) || [])[1] || '';
  let h = `<p class="sm">Found <b>${plural(SC.meds.length, 'medicine')}</b>. Tap <b>Add</b> to check the details and save each one. Nothing is added until you save it.</p>`;
  SC.meds.forEach((m, i) => {
    const bits = [m.strength, nm(MEDFORMS, m.form), m.fr && (FQ[m.fr] || {}).l, m.food && m.food !== 'any' ? nm(FOOD, m.food) : '', m.dur ? 'for ' + m.dur : ''].filter(Boolean);
    h += `<div class="sc-row"><div class="row sp"><b class="grow">${esc(m.name)}</b>${have.has(m.name.toLowerCase()) ? '<span class="tag info">Already in your list</span>' : ''}</div>
      <div class="tiny muted">${esc(bits.join(' · ') || 'No strength or schedule found')}</div>${m.ing ? `<div class="tiny faint">Contains: ${esc(m.ing)}</div>` : ''}
      <button class="btn ${SC.added[i] ? 'ghost' : 'soft'} sm" data-a="scMedAdd" data-n="${i}">${SC.added[i] ? 'Added ✓ · add again' : ic('plus', 16) + ' Add to my medicines'}</button></div>`;
  });
  return h + `<p class="tiny faint">Strengths and schedules are copied exactly as printed. This app does not suggest doses. If something looks wrong, check the original or ask your pharmacist.</p>`;
}
A.scMedAdd = el => {
  const i = +el.dataset.n, m = SC.meds[i]; if (!m) return;
  const D = medDraft(null, todayMax()), id = 'm' + uid();
  Object.assign(D, { name: m.name, form: m.form || 'tab', fr: m.fr || 'od', food: m.food || 'any' });
  if (m.strength) D.dose = m.strength; if (m.ing) D.ingT = m.ing; if (m.dur) D.note = 'Prescribed for ' + m.dur;
  D.times = (FQ[D.fr] || FQ.od).t.slice();
  openForm({ title: 'Add medicine', label: 'Add medicine', draft: D, render: medForm, onChange: medOnChange, save: F2 => medSave(F2, id, null), done: () => { SC.added[i] = true; scRefresh(); } });
};
