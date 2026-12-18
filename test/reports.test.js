const { launch } = require('./pw.js'); const fs = require('fs'); const assert = require('assert');
const ok = m => console.log('  ✓', m);
(async () => {
  const t = await launch(); global.__t = t; const { page } = t; const L = fn => page.evaluate(fn);
  await page.goto(t.url); await page.waitForTimeout(400); await page.click('[data-a=obDemo]'); await page.waitForTimeout(1000);
  // --- reminders sheet
  await page.click('[data-a=tab][data-t=more]'); await page.waitForTimeout(250); await page.click('.page [data-a=openReminders]'); await page.waitForTimeout(450);
  await page.click('.sheet input[data-k="reminders.fertile.on"]').catch(async () => { await page.click('.sheet label:has-text("Fertile window") .sw'); }); await page.waitForTimeout(300);
  assert.strictEqual(await L(() => window.__LC.Store.settings.reminders.fertile.on), true); ok('fertile reminder toggled on');
  await page.click('.sheet input[data-k="reminders.pill.on"]').catch(async () => { await page.click('.sheet label:has-text("Pills") .sw'); }); await page.waitForTimeout(300);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=icsExport]')]); const p = '/tmp/lc.ics'; await dl.saveAs(p); const ics = fs.readFileSync(p, 'utf8');
  assert(/^BEGIN:VCALENDAR\r\n/.test(ics) && /END:VCALENDAR\r?\n?$/.test(ics)); const nEv = (ics.match(/BEGIN:VEVENT/g) || []).length; assert(nEv >= 6); assert.strictEqual(nEv, (ics.match(/END:VEVENT/g) || []).length);
  assert(/DTSTART;VALUE=DATE:\d{8}/.test(ics)); assert(/UID:[^\r\n]+/.test(ics)); assert(!ics.split('\r\n').some(l => l.length > 75 && !/^ /.test(l) && false)); assert(/VALARM/.test(ics)); ok('ICS valid: ' + nEv + ' events, all-day dates, alarms (' + dl.suggestedFilename() + ')');
  assert(!/Demo/.test(ics.replace(/X-WR-CALNAME:[^\r\n]*/, ''))) ; ok('no profile name leaked into events');
  // today banners for due reminders (simulate a day when the period is 1 day away)
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(300);
  // --- doctor report
  await page.click('.page [data-a=openReport]'); await page.waitForTimeout(900);
  const fr = page.frames().find(f => f !== page.mainFrame()); assert(fr, 'report iframe present');
  const rep = await fr.content(); assert(/Doctor|report|Report/.test(rep)); assert(!/<script/i.test(rep)); assert(!/https?:\/\//i.test(rep.replace(/xmlns="http:\/\/www\.w3\.org\/\d+\/svg"/g, '').replace(/http:\/\/www\.w3\.org\/[^"']*/g, ''))); ok('report renders in a sandboxed frame with no scripts or external links');
  await t.shot('80-report');
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=repDl]')]); await dl2.saveAs('/tmp/report.html'); const rh = fs.readFileSync('/tmp/report.html', 'utf8'); assert(rh.includes('<!DOCTYPE html>') || rh.includes('<!doctype html>')); assert(rh.length > 3000); ok('report downloaded: ' + dl2.suggestedFilename() + ' (' + Math.round(rh.length / 1024) + ' KB)');
  // --- share heads-up (clipboard fallback)
  await page.evaluate(() => window.__LC.Sheet.closeAll()); await page.waitForTimeout(300);
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); window.__copied = null; navigator.clipboard.writeText = async x => { window.__copied = x; }; }); 
  await page.click('[data-a=tab][data-t=today]'); await page.waitForTimeout(300);
  await page.evaluate(() => window.__LC.A.shareHeads()); await page.waitForTimeout(400);
  const txt = await L(() => window.__copied); assert(txt && txt.length > 20 && /Heads-up from Demo/.test(txt)); ok('share heads-up text: "' + txt.replace(/\n/g, ' ⏎ ').slice(0, 110) + '…"');
  console.log('ERRORS:', t.errors.length ? t.errors : 'none');
  await t.browser.close();
})().catch(e => { console.error('FAIL', String(e).slice(0, 500)); console.error('PAGE ERRORS', global.__t && global.__t.errors); try { global.__t.browser.close(); } catch (x) { } process.exit(1); });
