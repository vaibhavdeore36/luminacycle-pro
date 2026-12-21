/* Lists screen text that is still English with a language active. Usage: node tools/i18n/coverage.js hi  (needs out/debug.html) */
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
    root.forEach(r => { const tw = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) { const p = n.parentElement; if (!p || p.closest(skip)) continue; const t = n.data.replace(/\s+/g, ' ').trim(); if (/[A-Za-z]{3,}/.test(t) && t.length < 160) out.push(t); }
      r.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (e.closest(skip)) return; ['placeholder', 'aria-label', 'title'].forEach(a => { const t = (e.getAttribute(a) || '').trim(); if (/[A-Za-z]{3,}/.test(t)) out.push(t); }); }); });
    return [...new Set(out)];
  });
  const setup = async (prof, set) => { await page.evaluate(([p, s]) => { const L = window.__LC; Object.keys(L.Store.db.profiles).forEach(id => { if (Object.keys(L.Store.db.profiles).length > 1) L.Store.deleteProfile(id); }); L.Store.addProfile(p); L.Store.setSettings(Object.assign({ introSeen: true, discreet: false }, s || {}), true); document.getElementById('ob') && document.getElementById('ob').remove(); L.Sheet.closeAll(); L.UI.tab = 'today'; L.render(); }, [prof, set]); await page.waitForTimeout(500); };
  const tab = async (t, ins) => { await page.evaluate(([t, i]) => { const L = window.__LC; L.Sheet.closeAll(); L.UI.tab = t; if (i) L.UI.ins = i; L.render(); }, [t, ins]); await page.waitForTimeout(450); };
  const profs = {
    adult: { name: 'A', stage: 'cycle', age: { v: 28, on: iso(0) }, ht: 165, conds: ['pcos', 'thyroid'], modes: { contra: true }, days: cyc([-96, -68, -40, -12], 5), meds: [{ id: 'm1', name: 'Iron', freq: 'daily', start: iso(-30) }] },
    teen: { name: 'T', stage: 'teen', age: { v: 14, on: iso(0) }, ht: 155, days: {} },
    preg: { name: 'P', stage: 'preg', age: { v: 29, on: iso(0) }, days: {} }, pp: { name: 'PP', stage: 'pp', age: { v: 30, on: iso(0) }, days: {} },
    peri: { name: 'PE', stage: 'peri', age: { v: 47, on: iso(0) }, days: cyc([-100, -60, -10], 4) }, meno: { name: 'M', stage: 'meno', age: { v: 56, on: iso(0) }, days: {} }
  };
  await setup(profs.adult); await page.evaluate(l => { window.__LC.Store.setSettings({ lang: l }); window.__LC.I18N.use(l); window.__LC.render(); }, lang); await page.waitForTimeout(500);
  for (const [k, p] of Object.entries(profs)) { await setup(p); await page.evaluate(l => { window.__LC.I18N.use(l); window.__LC.render(); }, lang); await page.waitForTimeout(500); add('today-' + k, await grab()); }
  await setup(profs.adult); await page.evaluate(l => { window.__LC.I18N.use(l); }, lang);
  for (const [t, i] of [['calendar'], ['insights', 'overview'], ['insights', 'patterns'], ['insights', 'body'], ['insights', 'guide'], ['health'], ['more']]) { await tab(t, i); add(t + (i ? '-' + i : ''), await grab()); }
  const names = await page.evaluate(() => { const set = new Set(); document.querySelectorAll('[data-a]').forEach(e => set.add(e.dataset.a)); return [...set]; });
  const OPEN = (await page.evaluate(() => Object.keys(window.__LC.A).filter(k => /^(open|go|add|new|edit|show)/.test(k) && !/Delete|Erase|Wipe|Reset|Clear|Import|Restore|Lock|Remove|Pick|Paste|Camera|Scan/i.test(k)))).filter(k => !['openGuide', 'openArticle'].includes(k));
  for (const name of OPEN) {
    await tab('today'); try { await page.evaluate(n => { try { window.__LC.A[n]({ dataset: { id: '', v: '', q: '' }, closest: () => null, getAttribute: () => '' }, {}); } catch (e) { /* needs data */ } }, name); } catch (e) { continue; }
    await page.waitForTimeout(550); if (await page.locator('.sheet').count()) add('sheet:' + name, await grab());
  }
  await page.evaluate(() => window.__LC.Sheet.closeAll());
  const list = [...seen.entries()]; console.log(list.length + ' untranslated strings'); const by = {};
  list.forEach(([t, s]) => { (by[s] = by[s] || []).push(t); });
  Object.keys(by).forEach(s => console.log('## ' + s + '\n' + by[s].join('\n')));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
