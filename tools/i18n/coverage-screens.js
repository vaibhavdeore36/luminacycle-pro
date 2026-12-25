/* Release-3 screens (prescriptions, course card, My details & body, Lumi About, readings) in a language: lists text still in English. Usage: node tools/i18n/coverage-screens.js hi  (needs out/debug.html) */
const { launch } = require('../../test/pw');
const lang = process.argv[2] || 'hi';
const iso = o => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const cyc = (starts, len) => { const d = {}; starts.forEach(s => { for (let i = 0; i < len; i++) d[iso(s + i)] = { flow: i < 1 ? 3 : i < 3 ? 4 : 2, sym: i < 2 ? { cramps: 2 } : {} }; }); return d; };
(async () => {
  const { browser, page, url } = await launch({ viewport: { width: 360, height: 800 }, file: 'debug.html' });
  await page.goto(url); await page.waitForTimeout(400);
  const seen = new Map(); const add = (screen, arr) => arr.forEach(t => { if (!seen.has(t)) seen.set(t, screen); });
  const grab = () => page.evaluate(() => {
    const out = [], skip = 'svg,script,style,canvas,textarea,[data-nt],.lumi-msgs,.art,.tg .tips,.m3-info';
    const root = [document.getElementById('app') || document.body, ...document.querySelectorAll('.sheet')];
    root.forEach(r => { const tw = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) { const p = n.parentElement; if (!p || p.closest(skip)) continue; const t = n.data.replace(/\s+/g, ' ').trim(); if (/[A-Za-z]{3,}/.test(t) && t.length < 700) out.push(t); }
      r.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (e.closest(skip)) return; ['placeholder', 'aria-label', 'title'].forEach(a => { const t = (e.getAttribute(a) || '').trim(); if (/[A-Za-z]{3,}/.test(t)) out.push(t); }); }); });
    return [...new Set(out)];
  });
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, discreet: false }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof, set]); await page.waitForTimeout(500); };
  const tab = async (t, ins) => { await page.evaluate(([t, i]) => { const L = window.__LC; L.Sheet.closeAll(); L.UI.tab = t; if (i) L.UI.ins = i; L.render(); }, [t, ins]); await page.waitForTimeout(450); };
  const act = async (name, id) => { await page.evaluate(([n, i]) => { const el = { dataset: { id: i || '', v: '', q: '', d: '' }, closest: () => null, getAttribute: () => '' }; try { window.__LC.A[n](el, {}); } catch (e) { console.error('ERR', n, e.message); } }, [name, id]); await page.waitForTimeout(600); };
  const prof = { name: 'A', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, conds: ['pcos', 'thyroid'], modes: { contra: true }, days: cyc([-96, -68, -40, -12], 5),
    meds: [{ id: 'mA', name: 'Amoxicillin', kind: 'rx', fr: 'tds', times: ['06:00', '07:00', '23:00'], start: iso(-2), end: iso(2), rx: 'r1', rxn: 'Dr Rao · ' + iso(-2), ot: 60 }, { id: 'm1', name: 'Iron', freq: 'daily', start: iso(-30) }] };
  await setup(prof); await page.evaluate(l => { window.__LC.Store.setSettings({ lang: l }); window.__LC.I18N.use(l); window.__LC.render(); }, lang); await page.waitForTimeout(500);
  add('today', await grab());
  await act('openMeds'); add('meds-sheet', await grab());
  await act('medEdit', 'mA'); add('rx-edit', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await act('rxAdd'); add('rx-add', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await act('openAlarms'); add('alarms', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll());
  await tab('more'); add('more', await grab());
  await tab('health'); add('readings', await grab());
  await tab('insights', 'body'); add('details-body', await grab());
  await tab('today'); await act('openLumi'); add('lumi-open', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await act('lumiAbout'); add('lumi-about', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await act('openJourney'); add('journey', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await act('openBody'); add('body-sheet', await grab());
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await act('openLabs'); add('labs', await grab());
  const list = [...seen.entries()]; console.log(list.length + ' untranslated strings'); const by = {};
  list.forEach(([t, s]) => { (by[s] = by[s] || []).push(t); });
  Object.keys(by).forEach(s => console.log('## ' + s + '\n' + by[s].join('\n')));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
