/* ===== Guides: library, reader, figures, Today's Guide card ===== */
const GS = { cat: 'all', q: '', lv: 0 };
const LEARN_SRC = { phases: ['sp-cycle', 'nhs-per'], normal: ['nhs-per', 'nhs-start'], fertile: ['nhs-fert'], bbt: ['nhs-fert'], mucus: ['nhs-fert'], lh: ['sp-lh', 'nhs-fert'], pain: ['nhs-pain'], pms: ['nhs-pms'], irregular: ['nhs-late', 'sp-anov'], doctor: ['nhs-per', 'nhs-hvy', 'nhs-late'], peri: ['nhs-meno', 'sp-meno'], privacy: [] };
const allGuides = () => GUIDES.concat(LEARN.map(x => ({ id: x.id, cat: 'basics', e: x.e, t: x.t, m: x.m, lv: 1, s: LEARN_SRC[x.id] || [], b: x.b, old: true })));
const visGuides = () => allGuides().filter(g => Locale.india() || g.cat !== 'india');
const guideHas3D = g => g.b.some(b => b[0] === 'fig' && String(b[1]).startsWith('3d:'));

const orgOf = l => String(l).split(' · ')[0].replace(/\s*\(.*$/, '');
const srcList = keys => [...new Map((keys || []).map(srcOf).filter(Boolean).map(x => [x.l, x])).values()];
const srcLink = x => x.u ? `<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.l)} ${ic('ext', 11)}</a>` : `<span>${esc(x.l)}</span>`;
function srcLine(keys, compact) {
  const L = srcList(keys); if (!L.length) return '';
  if (compact) return `<details class="gs-d"><summary>Sources: ${esc([...new Set(L.map(x => orgOf(x.l)))].join(', '))} ${ic('chevD', 14)}</summary><div class="gs-l gs">${L.map(srcLink).join('')}</div></details>`;
  return `<span class="gs">Sources: ${L.map(srcLink).join('; ')}</span>`;
}
function figHTML(f) {
  const [k, id] = String(f).split(':');
  return k === '3d' && SCN.LIST[id] ? M3V.html(id) : k === 'svg' ? FIG.html(id) : '';
}
function tblHTML(rows) {
  const H = rows[0], first = c => H.length === 2 && /^\d{3,5}$/.test(c) ? `<a class="tel" href="tel:${c}" aria-label="Call ${c}"><b>${c}</b><span class="tiny">Tap to call</span></a>` : `<b>${esc(c)}</b>`;
  return `<div class="gtbl">${rows.slice(1).map(r => `<div>${first(r[0])}${r.slice(1).map((c, i) => `<div>${H.length > 2 ? `<span class="tiny faint">${esc(H[i + 1])}</span>` : ''}${esc(c)}</div>`).join('')}</div>`).join('')}</div>`;
}
function blocksHTML(g) {
  return g.b.map(b => b[0] === 'p' ? `<p>${esc(b[1])}</p>` : b[0] === 'h' ? `<h4>${esc(b[1])}</h4>` : b[0] === 'ul' ? `<ul>${b[1].map(i => `<li>${esc(i)}</li>`).join('')}</ul>`
    : b[0] === 'def' ? `<dl class="gdef">${b[1].map(d => `<dt>${esc(d[0])}</dt><dd>${esc(d[1])}</dd>`).join('')}</dl>`
    : b[0] === 'tbl' ? tblHTML(b[1]) : b[0] === 'note' ? `<div class="note info">${ic('info', 18)}<div>${esc(b[1])}</div></div>` : b[0] === 'fig' ? figHTML(b[1]) : '').join('');
}
const gItem = g => `<button class="li" data-a="openGuide" data-id="${esc(g.id)}"><span class="li-i">${g.e}</span><span class="li-t"><b>${esc(g.t)}</b><small>${g.m} min · ${g.lv === 2 ? 'Detailed' : 'Basics'}${guideHas3D(g) ? ' · 3D' : ''}</small></span>${ic('chevR', 18)}</button>`;

function openGuide(id) {
  const g = allGuides().find(x => x.id === id); if (!g) return null;
  const cat = GUIDE_CATS.find(c => c.id === g.cat) || GUIDE_CATS[0], all = allGuides(), rel = (g.rel || []).map(r => all.find(x => x.id === r)).filter(Boolean);
  const body = `<article class="art"><h2 class="g-h" data-nt>${esc(g.t)}</h2><div class="g-meta"><span class="tag info">${cat.e} ${esc(cat.t)}</span><span class="tag">${g.m} min · ${g.lv === 2 ? 'Detailed' : 'Basics'}</span></div><div class="g-txt" data-nt>${blocksHTML(g)}</div>
    <div class="g-src">${g.s.length ? `<h4>${g.old ? 'Related official pages' : 'Sources'}</h4><p class="gs" data-nt>${srcList(g.s).map(srcLink).join('; ')}</p>` : ''}<p class="tiny faint">${g.old ? 'A plain-language summary.' : 'Written from the sources above and checked in December 2026.'} A named clinician has not reviewed these guides yet.</p></div>
    ${(g.ask || []).length ? `<div class="g-ask"><b>Ask Lumi</b><div class="chips mt8" data-nt>${g.ask.map(q => `<button type="button" class="chip" data-a="openLumi" data-q="${esc(q)}">${ic('wand', 14)} ${esc(q)}</button>`).join('')}</div></div>` : ''}
    ${rel.length ? `<div class="sec-h"><h2>Read next</h2></div><section class="card list">${rel.map(gItem).join('')}</section>` : ''}
    <div class="note warn">${ic('info', 18)}<div>General information, not medical advice. If something worries you, speak to a healthcare professional.</div></div></article>`;
  const s = Sheet.open({ cls: 'tall', title: g.e + ' Guide', label: g.t, auto: false, body, onClose: () => M3V.unmount(s.el) });
  M3V.mount(s.body); return s;
}
A.openGuide = el => openGuide(el.dataset.id);
A.openArticle = A.openGuide;
A.figTog = el => { const f = el.closest('.fg'); if (!f) return; const g = f.querySelector(`svg g[data-k="${el.dataset.k}"]`), on = el.classList.toggle('on'); el.setAttribute('aria-pressed', String(on)); if (g) g.style.display = on ? '' : 'none'; };

/* ---- library ---- */
const GPH = { menstrual: 'menstrual', follicular: 'follicular', fertile: 'ovulation', ovulation: 'ovulation', luteal: 'luteal', premenstrual: 'luteal' };
function guideCtx() {
  const c = lumiCtx(), st = c.stage || 'cycle', d = Store.today(), y = new Date(d * DAY).getUTCFullYear();
  return { stage: st === 'cycle' ? 'adult' : st, age: c.age, phase: GPH[c.phase && c.phase.id], conds: (c.conds || []).map(x => x === 'pcos' ? 'pmos' : x), pill: (c.modes || []).includes('contra'), cc: Locale.cc(), day: d - Math.round(Date.UTC(y, 0, 1) / DAY) };
}
function gsCats() {
  const all = visGuides(), chip = (id, label, n) => `<button type="button" class="chip${GS.cat === id ? ' on' : ''}" data-a="gsCat" data-id="${id}" aria-pressed="${GS.cat === id}">${label} <span class="tiny">${n}</span></button>`;
  return chip('all', 'All', all.length) + GUIDE_CATS.filter(c => Locale.india() || c.id !== 'india').map(c => chip(c.id, c.e + ' ' + esc(c.t), all.filter(g => g.cat === c.id).length)).join('');
}
function gsList() {
  const all = visGuides(), ids = GS.q.trim() ? searchGuides(GS.q, all) : all.map(g => g.id);
  const L = ids.map(id => all.find(g => g.id === id)).filter(g => g && (GS.cat === 'all' || g.cat === GS.cat) && (!GS.lv || g.lv === GS.lv));
  if (!L.length) return emptyState('🔎', 'No guides match', 'Try a different word, or clear the filters.');
  if (GS.q.trim() || GS.cat !== 'all') return `<section class="card list">${L.map(gItem).join('')}</section>`;
  return GUIDE_CATS.map(c => { const x = L.filter(g => g.cat === c.id); return x.length ? `<div class="sec-h"><h2>${c.e} ${esc(c.t)}</h2></div><section class="card list">${x.map(gItem).join('')}</section>` : ''; }).join('');
}
function gsRefresh() { const a = document.getElementById('gs-chips'), b = document.getElementById('gs-list'); if (a) a.innerHTML = gsCats(); if (b) b.innerHTML = gsList(); }
function openGuides() {
  let pick = ''; try { const r = todaysGuide(guideCtx()), g = visGuides().find(x => x.id === r.art); if (g) pick = `<section class="card pad gs-pick"><span class="tiny faint b">SUGGESTED FOR YOU TODAY</span><button class="li" data-a="openGuide" data-id="${esc(g.id)}"><span class="li-i">${g.e}</span><span class="li-t"><b>${esc(g.t)}</b><small>${g.m} min${guideHas3D(g) ? ' · 3D' : ''}</small></span>${ic('chevR', 18)}</button></section>`; } catch (e) { /* optional */ }
  return Sheet.open({ cls: 'tall', title: 'Guides', label: 'Guides library', auto: false, body: `<div class="gs-top"><label class="gs-search">${ic('search', 18)}<input type="search" data-i="gsQ" value="${esc(GS.q)}" maxlength="60" placeholder="Search guides, e.g. iron" aria-label="Search guides" autocomplete="off" enterkeyhint="search"></label><div class="chips gs-cats" id="gs-chips">${gsCats()}</div></div>${pick}<div id="gs-list">${gsList()}</div><p class="tiny faint c" style="padding:6px 12px">${visGuides().length} guides. Written from official sources, with the source shown on each one. General information, not medical advice.</p>` });
}
A.openGuides = A.goGuide = () => openGuides();
A.gsCat = el => { GS.cat = el.dataset.id; gsRefresh(); };
INP.gsQ = el => { GS.q = el.value.slice(0, 60); const b = document.getElementById('gs-list'); if (b) b.innerHTML = gsList(); };

/* ---- Today's Guide card (every life stage) ---- */
function todayGuideHTML(share) {
  let r; try { r = todaysGuide(guideCtx()); } catch (e) { return ''; }
  const L = r.lines.slice(0, 3), g = allGuides().find(x => x.id === r.art), keys = L.flatMap(l => l.s);
  return `<section class="card pad tg"><div class="row sp"><div><h3>Today’s guide</h3><div class="tiny muted">${r.e} ${esc(r.head)}</div></div><button class="link nw" data-a="openGuides">All guides ${ic('chevR', 14)}</button></div>
    <ul class="tips mt12">${L.map(l => `<li><span>${l.e}</span><div>${esc(l.t)}${l.a ? ` <button type="button" class="link" data-a="openGuide" data-id="${esc(l.a)}">Read</button>` : ''}</div></li>`).join('')}</ul>
    <div class="mt8">${srcLine(keys, true)}</div>
    <div class="btns mt12">${g ? `<button class="btn sm primary" data-a="openGuide" data-id="${esc(g.id)}">${g.e} ${esc(g.t)}</button>` : ''}<button class="btn sm" data-a="openLumi" data-q="${esc(r.ask)}">${ic('wand', 16)} Ask Lumi</button>${share ? `<button class="btn sm ghost" data-a="openTogether">${ic('share', 16)} Share a heads-up</button>` : ''}</div></section>`;
}

/* ---- teaser inside Insights > Guide ---- */
function libraryTeaser() {
  const all = visGuides(), L = ['tour', 'h-cycle', 'pmos', Locale.india() ? 'in-help' : 'contra'].map(id => all.find(g => g.id === id)).filter(Boolean);
  return `<div class="sec-h"><h2>Guides library</h2><button class="link" data-a="openGuides">Browse all ${all.length} ${ic('chevR', 14)}</button></div><section class="card list">${L.map(gItem).join('')}</section><p class="tiny faint c" style="padding:0 12px">Plain-language guides with 3D body tours, hormone charts and official sources. General information only, not medical advice.</p>`;
}
