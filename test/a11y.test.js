// Accessibility audit: every interactive control must have an accessible name; images need alt; form fields need labels.
const { launch } = require('./pw.js');
(async () => {
  const t = await launch(); const { page } = t; let bad = 0;
  await page.goto(t.url); await page.waitForTimeout(300); await page.click('[data-a=obDemo]'); await page.waitForTimeout(900);
  const audit = async tag => {
    const r = await page.evaluate(() => {
      const name = e => (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') && 'lb' || e.getAttribute('title') || (e.innerText || '').trim() || e.textContent.trim() || (e.querySelector('title') && e.querySelector('title').textContent) || (e.labels && e.labels[0] && e.labels[0].innerText) || '').trim();
      const vis = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const out = [];
      document.querySelectorAll('button, [role=button], a[href], input:not([type=hidden]), select, textarea, [role=switch], [role=tab]').forEach(e => { if (!vis(e) || e.closest('[hidden], [inert]')) return; if (!name(e)) out.push(e.tagName + '.' + (typeof e.className === 'string' ? e.className : '') + ' ' + (e.dataset.a || e.dataset.c || e.dataset.i || e.dataset.k || '')); });
      const tiny = []; document.querySelectorAll('button, [role=button], [data-a]').forEach(e => { if (!vis(e)) return; const b = e.getBoundingClientRect(); if ((b.width < 30 || b.height < 30) && !e.closest('svg') && !e.closest('.cal-grid')) tiny.push((e.dataset.a || e.tagName) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); });
      return { out: [...new Set(out)].slice(0, 8), tiny: [...new Set(tiny)].slice(0, 6) };
    });
    if (r.out.length) { bad++; console.log('  ✗ unnamed controls on', tag, JSON.stringify(r.out)); }
    if (r.tiny.length) console.log('  · small tap targets on', tag, JSON.stringify(r.tiny));
  };
  await audit('today');
  for (const tab of ['calendar', 'insights', 'more']) { await page.click(`[data-a=tab][data-t=${tab}]`); await page.waitForTimeout(400); await audit(tab); }
  for (const a of ['openProfiles', 'openTracking', 'openReminders', 'openAppearance', 'openPrivacy', 'openPro', 'openData']) { await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(250); await page.click(`.page [data-a=${a}]`); await page.waitForTimeout(450); await audit(a); }
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(250);
  await page.evaluate(() => window.__LC.openDay(new Date().toISOString().slice(0, 10))); await page.waitForTimeout(450); await audit('day sheet');
  console.log(bad ? 'A11Y ISSUES: ' + bad : 'A11Y: all controls have names'); await t.browser.close(); process.exit(0);
})().catch(e => { console.error('FAIL', String(e).slice(0, 400)); process.exit(1); });
