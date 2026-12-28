// Layout audit: no horizontal overflow / clipped content on any tab or sheet at common Android widths.
const { launch } = require('./pw.js'); const assert = require('assert');
(async () => {
  let bad = 0;
  for (const [w, h] of [[320, 640], [360, 740], [412, 860], [600, 900]]) {
    const t = await launch({ viewport: { width: w, height: h } }); const { page } = t; const L = fn => page.evaluate(fn);
    await page.goto(t.url); await page.waitForTimeout(300); await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
    const audit = async tag => {
      const r = await L(() => { const de = document.documentElement, W = innerWidth;
        const off = [...document.querySelectorAll('#view *, #top *, #nav *, .sheet *')].filter(e => { if (e.closest('svg') && e.tagName !== 'svg') return false; const b = e.getBoundingClientRect(); if (!b.width || !b.height) return false; if (e.closest('.strip,.scroll-x,[data-scroll],.tl-wrap,.tl-sp,.tl-scroll,.heat,.chips.scroll,.seg.scroll,.tbl-w,table,.dcard')) return false; const cs = getComputedStyle(e); if (cs.position === 'fixed') return false; return b.right > W + 1 || b.left < -1; }).slice(0, 5).map(e => e.tagName + '.' + (typeof e.className === 'string' ? e.className : '') + ' [' + Math.round(e.getBoundingClientRect().left) + ',' + Math.round(e.getBoundingClientRect().right) + ']');
        return { scrolls: de.scrollWidth > de.clientWidth, sw: de.scrollWidth, W, off }; });
      if (r.scrolls || r.off.length) { bad++; console.log('  ✗', w + 'px', tag, JSON.stringify(r)); }
    };
    await audit('today');
    await page.click('[data-a=qMood][data-id=happy]').catch(() => { }); await page.waitForTimeout(500); await audit('today+mood');
    await page.evaluate(() => { document.querySelector('#view').scrollTop = 99999; }); await page.waitForTimeout(150); await audit('today bottom');
    await page.click('[data-a=tab][data-t=calendar]'); await page.waitForTimeout(400); await audit('calendar');
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-a]')].find(x => /calMode|calView/.test(x.dataset.a) && x.dataset.v === 'timeline'); if (b) b.click(); }); await page.waitForTimeout(500); await audit('timeline');
    await page.click('[data-a=tab][data-t=insights]'); await page.waitForTimeout(400);
    for (const sub of ['overview', 'patterns', 'body', 'guide']) { await page.evaluate(s => { const b = [...document.querySelectorAll('[data-a]')].find(x => /insTab|insSub|ins/.test(x.dataset.a) && x.dataset.v === s); if (b) b.click(); }, sub); await page.waitForTimeout(400); await audit('insights/' + sub); }
    await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(400); await audit('more');
    for (const a of ['openProfiles', 'openTracking', 'openReminders', 'openAppearance', 'openPrivacy', 'openPro', 'openAbout', 'openData']) {
      await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(250);
      const el = await page.$(`.page [data-a=${a}]`); if (!el) { console.log('  (no row for ' + a + ')'); continue; }
      await el.click(); await page.waitForTimeout(450); await audit('sheet ' + a);
    }
    /* Wave 2 screens */
    await page.evaluate(() => { window.__LC.Sheet.closeAll(); window.__LC.Store.mutate('t', P => { P.dob = '1994-03-10'; }); }); await page.waitForTimeout(250);
    await page.click('.page [data-a=openCare]'); await page.waitForTimeout(450); await audit('care calendar (IN)');
    await page.evaluate(() => window.__LC.A.setCC({ dataset: { v: 'US' } })); await page.waitForTimeout(450); await audit('care calendar (US)');
    await page.evaluate(() => window.__LC.A.setCC({ dataset: { v: 'IN' } })); await page.waitForTimeout(300);
    await page.click('.sheet [data-a=careVisit]'); await page.waitForTimeout(600); await audit('doctor notes');
    await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(250);
    await page.click('.page [data-a=openLab]'); await page.waitForTimeout(450);
    for (const tab of ['rhythm', 'links', 'exp', 'bleed', 'mind']) { await page.click(`.sheet [data-a=labTab][data-v=${tab}]`); await page.waitForTimeout(300); await audit('lab/' + tab); }
    await page.click('.sheet [data-a=labStartQ][data-v=phq9]'); await page.waitForTimeout(250); await audit('questionnaire');
    for (let i = 0; i < 9; i++) { await page.click(`.sheet [data-a=labAns][data-v="${i === 8 ? 3 : 1}"]`); await page.waitForTimeout(120); } await audit('support card');
    await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(250);
    /* Wave 3 screens: Together, with the longest possible content in all three languages */
    await page.evaluate(() => { const T = window.__LC.Together; window.__LC.Store.setSettings({ together: T.clean({ help: T.HELP.map(x => x.id), avoid: T.AVOID.map(x => x.id), mine: { help: ['x'.repeat(60), 'Wörds with ünï', 'a b c', 'd'], avoid: ['y'.repeat(60)] }, circle: [{ n: 'N'.repeat(30), r: 'other' }, { n: 'Priya', r: 'friend' }], kit: ['pads'] }) }); }); await page.waitForTimeout(200);
    await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(300); await audit('more (with Together row)');
    await page.click('.page [data-a=openTogether]'); await page.waitForTimeout(450); await audit('together/share');
    await page.click('.sheet [data-a=tgKind][data-v=hard]'); await page.waitForTimeout(200);
    for (const id of ['cramps', 'back', 'tired', 'low', 'head', 'bloat', 'anx']) await page.click(`.sheet [data-a=tgSym][data-id=${id}]`);
    await page.waitForTimeout(200); await audit('together/hard day');
    for (const l of ['hi', 'mr', 'en']) { await page.click(`.sheet [data-a=tgLang][data-v=${l}]`); await page.waitForTimeout(250); await audit('together/share ' + l); }
    await page.click('.sheet [data-a=tgKind][data-v=menu]'); await page.waitForTimeout(250); await audit('together/care menu');
    await page.click('.sheet [data-a=tgTab][data-v=menu]'); await page.waitForTimeout(300); await audit('together/my menu');
    await page.click('.sheet [data-a=tgTab][data-v=words]'); await page.waitForTimeout(300); await audit('together/words en');
    for (const l of ['hi', 'mr']) { await page.click(`.sheet [data-a=tgLang][data-v=${l}]`); await page.waitForTimeout(250); await audit('together/words ' + l); }
    await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(250);
    await page.evaluate(() => window.__LC.openDay(new Date().toISOString().slice(0, 10))); await page.waitForTimeout(450);
    for (const id of ['body', 'sex', 'life']) { await page.evaluate(i => { const b = document.querySelector('[data-a=secTog][data-id=' + i + ']'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }, id); await page.waitForTimeout(150); }
    await audit('day sheet (all sections)');
    await t.browser.close();
  }
  console.log(bad ? 'OVERFLOW ISSUES: ' + bad : 'NO OVERFLOW at 320/360/412/600');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FAIL', String(e).slice(0, 400)); process.exit(1); });
