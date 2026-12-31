/* Wave 4: Hindi and Marathi for the Care calendar, Cycle Lab, Together, Safe space and Say it.
   Part 1 (pure): the language engine rules this wave added (short dates, nested labels, lists) and the wording that must stay English.
   Part 2 (browser): opens every state of the new screens in both languages and fails if English text is left over.
   run: node build.js test && LC_DEBUG=1 node build.js html && node test/wave4-i18n.test.js */
const { execSync } = require('child_process'); execSync('node build.js test', { cwd: __dirname + '/..', stdio: 'pipe' });
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const B = require('./bundle.js'); const { I18N, Quest, SayIt, Safe } = B;
const { launch } = require('./pw.js');
const ok = m => console.log('  ✓', m);
const root = path.join(__dirname, '..');
const loadPack = l => { const ctx = { PACKS: {} }; vm.runInNewContext(fs.readFileSync(root + '/src/js/21-pack-' + l + '.js', 'utf8'), ctx); return ctx.PACKS[l]; };
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const DEV = /[\u0900-\u097F]/;

/* ================= Part 1: the engine and the wording that must not be translated ================= */
const T = s => I18N.t(s);
const counts = {};
for (const l of ['hi', 'mr']) { const pk = loadPack(l); counts[l] = I18N.add(l, pk.strings, pk.meta); }
assert(counts.hi >= 2000 && counts.mr >= 900, 'pack sizes ' + JSON.stringify(counts)); ok('packs loaded: Hindi ' + counts.hi + ', Marathi ' + counts.mr + ' strings');

const digits = s => (String(s).match(/\d+/g) || []).sort().join(',');
const SAMPLES = ['Check-up 2 · around 20 weeks', 'Complete — 2 doses recorded.', '2 more doses to go. Next one from 12 Mar.', '1 more dose to go. Next one from 12 Mar.', 'Was due 3 Feb (last done 5 Jan).',
  'Logged in 5 of 8 cycles on period days.', 'Mood: 12 of 27', 'Call 112', 'Use exactly 4 digits.', 'Decoy PIN (4 digits)', 'Day 3 of 14', 'Habit done on 9 of 14 days', 'Checked 12 possible links.',
  'Checked 6 symptom and timing combinations.', '🩸 Period flow: Heavy (assumed, tap to change)', '💧 Water: +250 mL (adds to 500 mL)', '🩹 3 pads used', '🩹 1 pad used', 'Saved to today: 3 things', 'Saved to 12 Jan: 1 thing',
  'Remove Chai', 'Sleep: 6 h', 'Water: +750 mL', 'Next due 3 Feb (last done 5 Jan).'];
for (const l of ['hi', 'mr']) {
  I18N.use(l);
  const name = l === 'hi' ? 'Hindi' : 'Marathi', bad = [];
  for (const s of SAMPLES) { const o = T(s); if (o === s || !DEV.test(o) || digits(o) !== digits(s)) bad.push(s + ' → ' + o); }
  assert.deepStrictEqual(bad, [], name + ' sentences with numbers and dates:\n' + bad.join('\n')); ok(name + ': ' + SAMPLES.length + ' sentences with numbers are translated and keep their numbers');
  /* short dates: a date range is translated; plain "N to M" text and health wording is not */
  const dr = l === 'hi' ? ['15 अग॰ to 28 मई', '15 अग॰ से 28 मई'] : ['१५ ऑग to २८ मे', '१५ ऑग ते २८ मे'];
  assert.strictEqual(T(dr[0]), dr[1]); ok(name + ': a date range "' + dr[0] + '" → "' + dr[1] + '"');
  for (const s of ['Skip to content', '21 to 35 days', '5 to 10 seconds', '2 weeks to 3 months', 'Starts on 5 days.', 'Go back to the menu', '3 to 5 days']) assert.strictEqual(T(s), s, s);
  ok(name + ': text that only looks like a date range is left alone');
  /* nested labels: each word inside is translated, in both the visible text and the screen-reader label */
  const lat = s => (s.replace(/“[^”]*”/g, '').match(/[A-Za-z]{3,}/g) || []).join(' ');
  for (const s of ['🩸 Period flow: Heavy (assumed, tap to change)', 'Remove 🩸 Period flow: Very heavy', '🤕 Cramps · Mild (assumed, tap to change)', 'Remove ⚡ Cramps · Severe', 'Remove 💧 Water: +750 mL', '🚶 Walk · 20 min',
    'You mentioned a warning sign (fever, fluid leaking).', 'You mentioned a warning sign (blurred vision / flashing spots, fever, fainting).', 'I can save one kind of exercise per day, so I kept walk.'])
    assert.strictEqual(lat(T(s)), '', name + ' leaves English in "' + s + '" → ' + T(s));
  ok(name + ': labels made of several parts (flow, symptoms, exercise, lists, lower case) are translated part by part');
  /* wording that is validated or quoted is never machine translated */
  const stay = [];
  for (const k of Object.keys(Quest.KIND)) { const q = Quest.KIND[k]; stay.push(q.lead, ...q.items); }
  stay.push(...Quest.OPTS, ...Quest.DIFF, Quest.DIFF_Q, ...SayIt.EXAMPLES, Safe.DEFAULT_MSG);
  const moved = stay.filter(x => T(x) !== x); assert.deepStrictEqual(moved, [], name + ' changed text that must stay English: ' + moved.slice(0, 2)); ok(name + ': the ' + stay.length + ' questionnaire sentences, the Say-it examples and the default help message stay English');
}
I18N.use('en');

/* ================= Part 2: every state of the new screens, in both languages ================= */
const ALLOW = new Set(('hpv via pap phq gad who mohfw nhs nice cdc uspstf anm gp td tt rsv brca pib whatsapp luminacycle lumi pmsma pdf pin english hinglish sms ics ml bmi chai asha daily notes myscheme icmr acog nhm start').split(' '));
const EXACT = new Set();
for (const k of Object.keys(Quest.KIND)) { const q = Quest.KIND[k]; EXACT.add(norm(q.lead)); q.items.forEach(x => EXACT.add(norm(x))); }
[...Quest.OPTS, ...Quest.DIFF, Quest.DIFF_Q, ...SayIt.EXAMPLES, Safe.DEFAULT_MSG].forEach(x => EXACT.add(norm(x)));
const leaks = s => { if (EXACT.has(norm(s))) return ''; const w = (s.replace(/“[^”]*”/g, ' ').match(/[A-Za-z]{3,}/g) || []).filter(x => !ALLOW.has(x.toLowerCase())); return w.join(' '); };

async function run(lang) {
  const t = await launch(); const { page } = t;
  page.on('dialog', d => d.dismiss());
  const wait = ms => page.waitForTimeout(ms), ev = (f, a) => page.evaluate(f, a);
  const seen = {}, fails = [], extra = [];
  const step = async (name, fn) => { try { await fn(); } catch (e) { fails.push(lang + ' ' + name + ': ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); } };
  const collect = async name => {
    await wait(350);
    seen[name] = await ev(() => {
      const NOT = 'svg,script,style,canvas,textarea,code,pre,[data-nt],.tg .tips,iframe';
      const eng = new Set(), dev = new Set(), add = s => { const x = String(s).replace(/\s+/g, ' ').trim(); if (!x) return; if (/[A-Za-z]{2}/.test(x)) eng.add(x); if (/[\u0900-\u097F]/.test(x)) dev.add(x); };
      const roots = [...document.querySelectorAll('.sheet')].slice(-1).concat([...document.querySelectorAll('.dlg,.toast.show')]);
      for (const r of roots) {
        const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest(NOT)) continue; add(n.nodeValue); }
        r.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (e.closest(NOT)) return; ['placeholder', 'aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (v) add(v); }); });
      }
      return { eng: [...eng], dev: dev.size };
    });
  };
  const txt = () => ev(() => { const s = window.__LC.Sheet.top(); return s ? s.panel.innerText.replace(/\s+/g, ' ') : ''; });
  const cancelDlg = async () => { await ev(() => document.querySelectorAll('.dlg button[data-r="0"]').forEach(b => b.click())); await wait(250); };
  const closeAll = async () => { await ev(() => { document.querySelectorAll('.dlg button[data-r="0"]').forEach(b => b.click()); let s; while ((s = window.__LC.Sheet.top())) s.close(); }); await wait(250); };
  const click = async (sel, n) => { const l = page.locator(sel); assert(await l.count() > (n || 0), 'missing ' + sel); await l.nth(n || 0).click(); await wait(200); };
  const has = async sel => (await page.locator(sel).count()) > 0;
  const dlgOk = async () => { await page.click('.dlg button[type=submit]'); await wait(450); };
  const prof = o => ev(o => window.__LC.Store.mutate('t', P => { Object.keys(o).forEach(k => { P[k] = o[k]; }); }), o);
  const TD = () => ev(() => window.__LC.Store.today());
  const dob = a => new Date(Date.now() - a * 365.25 * 864e5).toISOString().slice(0, 10);

  await page.goto(t.url); await wait(500); await page.click('[data-a=obDemo]'); await wait(1000);
  await ev(l => window.__LC.A.setLang({ dataset: { v: l } }), lang); await wait(900);
  const today = await TD(), addDays = n => new Date((today + n) * 864e5).toISOString().slice(0, 10);
  const openCare = async () => { await closeAll(); await ev(() => window.__LC.A.openCare()); };

  /* ---- Care calendar (India): adult, teen, 50+, pregnant, after birth ---- */
  for (const [nm, age] of [['adult35', 35], ['teen14', 14], ['adult52', 52]]) await step('care/' + nm, async () => { await prof({ dob: dob(age), age: null, stage: 'cycle', preg: null, pp: null }); await openCare(); await collect('care/' + nm); });
  await step('care/preg', async () => { await prof({ dob: '', age: { v: 30, on: '2026-01-01' }, stage: 'preg', preg: { lmp: addDays(-19 * 7 - 2), edd: addDays(-19 * 7 - 2 + 280), m: 'lmp' }, pp: null }); await openCare(); await collect('care/preg'); });
  await step('care/pp', async () => { await prof({ stage: 'pp', pp: { date: addDays(-20), mode: 'vaginal' }, preg: null }); await openCare(); await collect('care/pp'); });
  await prof({ stage: 'cycle', pp: null, preg: null });
  /* ---- Care calendar: empty states, marking things done, hiding, notes for the doctor ---- */
  await step('care/no-age', async () => { await prof({ dob: '', age: null, stage: 'cycle' }); await openCare(); await collect('care/no-age'); });
  await step('care/preg-no-date', async () => { await prof({ stage: 'preg', preg: null }); await openCare(); await collect('care/preg-no-date'); });
  await step('care/pp-no-date', async () => { await prof({ stage: 'pp', pp: null, preg: null }); await openCare(); await collect('care/pp-no-date'); });
  await step('care/done-flow', async () => {
    await prof({ dob: '', age: { v: 30, on: '2026-01-01' }, stage: 'preg', preg: { lmp: addDays(-12 * 7), edd: addDays(-12 * 7 + 280), m: 'lmp' }, pp: null });
    await openCare();
    for (let i = 0; i < 4; i++) {
      if (!(await has('.sheet [data-a=careDone]'))) break;
      await click('.sheet [data-a=careDone]'); if (i === 0) await collect('care/done-dialog');
      await dlgOk(); await collect('care/done-' + (i + 1));
    }
    assert(await has('.sheet [data-a=careUnmark]'), 'something is marked done');
    await click('.sheet [data-a=careUnmark]'); await wait(300); await collect('care/unmark');
    await cancelDlg();
  });
  await step('care/hide', async () => {
    await prof({ dob: dob(35), age: null, stage: 'cycle', preg: null, pp: null }); await openCare();
    await click('.sheet [data-a=careHide]'); await collect('care/hidden-1');
    await click('.sheet [data-a=careHide]'); await collect('care/hidden-2');
    await click('.sheet [data-a=careShow]'); await collect('care/shown-again');
  });
  await step('care/doctor-notes', async () => {
    await openCare(); await click('.sheet [data-a=careVisit]'); await collect('care/doctor-notes');
    const boxes = page.locator('.sheet input[data-c=visitTog]'), n = await boxes.count();
    for (let i = 0; i < n; i++) { if (await boxes.nth(i).isEnabled() && !(await boxes.nth(i).isChecked())) { await boxes.nth(i).click(); await wait(80); } }
    await collect('care/doctor-notes-all-on');
    await page.fill('.sheet [data-i=visitWhy]', 'cramps and tiredness for 3 months'); await wait(500); await collect('care/doctor-notes-typed');
  });

  /* ---- Cycle Lab ---- */
  await step('lab/tabs', async () => {
    await prof({ dob: dob(32), age: null, stage: 'cycle' }); await closeAll(); await ev(() => window.__LC.A.openLab());
    for (const tab of ['rhythm', 'links', 'exp', 'bleed', 'mind']) { await click('.sheet [data-a=labTab][data-v=' + tab + ']'); await collect('lab/' + tab); }
  });
  await step('lab/stubbed-results', async () => {
    await ev(() => {
      const L = window.__LC.Lab; window.__origLab = { r: L.rhythm, l: L.links, x: L.experiment };
      L.rhythm = () => ({ ready: true, nCycles: 8, need: 4, tested: 30, found: [{ id: 'cramps', w: 'P', kC: 6, nC: 8, rin: 0.6, rout: 0.2, a: 12, A: 20, b: 15, O: 100 }, { id: 'head', w: 'B', kC: 5, nC: 8, rin: 0.5, rout: 0.15, a: 10, A: 20, b: 12, O: 90 }] });
      L.links = () => ({ ready: true, logged: 40, need: 20, tested: 12, found: [{ id: 'head', dir: 'more', f: 'sleep6', rF: 0.5, rN: 0.2, a: 5, nF: 10, c: 8, nN: 40 }, { id: 'cramps', dir: 'less', f: 'move', rF: 0.1, rN: 0.4, a: 1, nF: 10, c: 16, nN: 40 }, { id: 'bloat', dir: 'less', f: 'water', rF: 0.1, rN: 0.4, a: 1, nF: 10, c: 16, nN: 40 }, { id: 'fatigue', dir: 'more', f: 'water', rF: 0.6, rN: 0.3, a: 6, nF: 10, c: 12, nN: 40 }, { id: 'back', dir: 'less', f: 'sleep6', rF: 0.1, rN: 0.4, a: 1, nF: 10, c: 16, nN: 40 }, { id: 'head', dir: 'less', f: 'move', rF: 0.1, rN: 0.4, a: 1, nF: 10, c: 16, nN: 40 }] });
    });
    await closeAll(); await ev(() => window.__LC.A.openLab());
    await click('.sheet [data-a=labTab][data-v=rhythm]'); await collect('lab/rhythm-found');
    await click('.sheet [data-a=labTab][data-v=links]'); await collect('lab/links-found');
    /* seeded experiments in every state */
    await ev(() => {
      const L = window.__LC.Lab, hs = Object.keys(L.HABITS), T = window.__LC.Store.today(), iso = n => new Date((T + n) * 864e5).toISOString().slice(0, 10);
      const mk = (id, i, st, n, out) => ({ id, h: hs[i % hs.length], tg: hs[i % hs.length] === 'water' ? 2000 : 0, out, st: iso(st), n });
      const exps = [mk('xrun', 0, -5, 14, 'cramps'), mk('xlow', 1, -30, 14, 'head'), mk('xhigh', 2, -12, 28, 'bloat'), mk('xsame', 0, -40, 14, 'fatigue'), mk('xplan', 1, 6, 28, 'back')];
      const mind = [{ t: 'phq9', d: iso(-40), a: [1, 1, 1, 1, 1, 1, 1, 1, 0] }, { t: 'phq9', d: iso(-12), a: [2, 2, 2, 2, 2, 2, 2, 2, 0], df: 2 }, { t: 'gad7', d: iso(-6), a: [1, 1, 1, 1, 1, 1, 1] }];
      window.__LC.Store.setSettings({ lab: L.clean({ exps, mind }) });
      const R = { xrun: { state: 'running', day: 5, of: 14, achieved: 4, why: ['Not enough logged days before you started (12 of 20 needed). Log symptoms on more days.', 'Log a few more days during the experiment (2 of 5 needed).', 'You did the habit on 3 of 8 days, so this is not a fair test yet.'] }, xplan: { state: 'planned' },
        xlow: { state: 'result', finished: true, day: 14, of: 14, achieved: 12, trial: { k: 3, n: 14 }, base: { k: 9, n: 28 }, verdict: 'lower', why: [] },
        xhigh: { state: 'result', finished: false, day: 12, of: 28, achieved: 9, trial: { k: 8, n: 12 }, base: { k: 4, n: 28 }, verdict: 'higher', why: [] },
        xsame: { state: 'result', finished: true, day: 14, of: 14, achieved: 10, trial: { k: 5, n: 14 }, base: { k: 10, n: 28 }, verdict: 'same', why: [] } };
      L.experiment = (rows, e) => R[e.id];
    });
    await closeAll(); await ev(() => window.__LC.A.openLab()); await click('.sheet [data-a=labTab][data-v=exp]'); await collect('lab/experiments');
    await click('.sheet [data-a=labNewExp]'); await collect('lab/new-experiment-toast-6');
    await click('.sheet [data-a=labExpDel]'); await collect('lab/delete-experiment'); await cancelDlg();
    await click('.sheet [data-a=labTab][data-v=mind]'); await collect('lab/mind-scores');
    await click('.sheet [data-a=labMindDel]'); await collect('lab/delete-score'); await cancelDlg();
    await click('.sheet [data-a=labMindClear]'); await collect('lab/clear-scores'); await cancelDlg();
  });
  await ev(() => { const L = window.__LC.Lab, o = window.__origLab; if (o) { L.rhythm = o.r; L.links = o.l; L.experiment = o.x; } });
  await step('lab/questionnaires', async () => {
    await ev(() => { window.__LC.Store.setSettings({ lab: window.__LC.Lab.clean({ exps: [], mind: [] }) }); });
    await closeAll(); await ev(() => window.__LC.A.openLab()); await click('.sheet [data-a=labTab][data-v=mind]'); await collect('lab/mind-empty');
    assert(/अंग्रेज़ी|इंग्रजी/.test(await txt()), 'the mood intro says the questions are in English');
    for (const kind of ['phq9', 'gad7']) {
      await click('.sheet [data-a=labStartQ][data-v=' + kind + ']'); await collect('lab/' + kind + '-q1');
      assert((await txt()).includes(Quest.KIND[kind].items[0]), kind + ': the validated question stays English');
      const n = Quest.KIND[kind].items.length;
      for (let i = 0; i < n; i++) { await click('.sheet [data-a=labAns][data-v="' + (i % 4) + '"]'); if (i === 1) await collect('lab/' + kind + '-q3'); }
      await collect('lab/' + kind + '-difficulty');
      await click('.sheet [data-a=labDiff]', 1); await collect('lab/' + kind + '-result');
      await click('.sheet [data-a=labQDone]'); await collect('lab/' + kind + '-saved');
    }
  });
  await step('lab/teen', async () => {
    await prof({ dob: dob(14), age: null }); await closeAll(); await ev(() => window.__LC.A.openLab()); await collect('lab/teen');
    assert(!(await has('.sheet [data-a=labTab][data-v=mind]')), 'no mood tab under 18');
    await prof({ dob: dob(32), age: null });
  });
  await step('lab/new-experiment', async () => {
    await ev(() => {
      const L = window.__LC.Lab; const P = window.__LC.Store.active(); const T = window.__LC.Store.today();
      window.__LC.Store.mutate('t', P => { for (let i = 1; i <= 12; i++) { const d = new Date((T - i) * 864e5).toISOString().slice(0, 10); P.days[d] = Object.assign(P.days[d] || {}, { sym: { cramps: 2, head: 1 } }); } });
      window.__LC.Store.setSettings({ lab: L.clean({ exps: [], mind: [] }) });
    });
    await closeAll(); await ev(() => window.__LC.A.openLab()); await click('.sheet [data-a=labTab][data-v=exp]');
    await click('.sheet [data-a=labNewExp]'); await collect('lab/new-experiment');
    await ev(() => { const s = document.querySelector('.dlg select[data-f=h]'); s.value = 'water'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await dlgOk(); await collect('lab/water-goal'); await dlgOk(); await collect('lab/experiment-started');
    await click('.sheet [data-a=labNewExp]'); await collect('lab/new-experiment-limit');
  });

  /* ---- Together ---- */
  await step('together', async () => {
    await closeAll();
    await ev(() => { const T = window.__LC.Together; window.__LC.Store.setSettings({ together: T.clean({ help: ['warm'], avoid: ['jokes'], mine: { help: ['Chai'] }, circle: [{ n: 'Asha', r: 'sister' }] }) }); window.__LC.A.openTogether(); });
    await collect('together/share-soon');
    for (const k of ['hard', 'menu']) { await click('.sheet [data-a=tgKind][data-v=' + k + ']'); await collect('together/share-' + k); }
    await click('.sheet [data-a=tgKind][data-v=hard]');
    await click('.sheet [data-a=tgSym]', 0); await click('.sheet [data-a=tgSym]', 1); await collect('together/symptoms-picked');
    if (await has('.sheet [data-a=tgTo]')) { await click('.sheet [data-a=tgTo]', 1); await collect('together/person-picked'); }
    await ev(() => { window.__copied = null; try { navigator.clipboard.writeText = async x => { window.__copied = x; }; } catch (e) { /* the page falls back */ } });
    await click('.sheet [data-a=tgCopy]'); await collect('together/copied-toast');
    await click('.sheet [data-a=tgTab][data-v=menu]'); await collect('together/menu');
    await click('.sheet [data-a=tgOwn][data-g=help]'); await collect('together/dlg-own'); await dlgOk(); await collect('together/dlg-own-empty'); await cancelDlg();
    await click('.sheet [data-a=tgOwn][data-g=avoid]'); await collect('together/dlg-own-avoid'); await cancelDlg();
    await click('.sheet [data-a=tgAddPerson]'); await collect('together/dlg-person'); await dlgOk(); await collect('together/dlg-person-empty'); await cancelDlg();
    await click('.sheet [data-a=tgDelPerson]'); await collect('together/person-removed');
    await click('.sheet [data-a=tgTab][data-v=words]'); await collect('together/words');
    if (await has('.sheet [data-a=tgKit]')) { await click('.sheet [data-a=tgKit]'); await collect('together/kit'); }
    await prof({ dob: dob(13), age: null }); await closeAll(); await ev(() => window.__LC.A.openTogether()); await click('.sheet [data-a=tgTab][data-v=words]'); await collect('together/words-teen');
    await prof({ dob: dob(32), age: null });
  });

  /* ---- Safe space: safety card, privacy sheet, PIN-dependent switches ---- */
  await step('safe/card', async () => { await closeAll(); await ev(() => window.__LC.A.openSafety()); await collect('safe/card'); });
  await step('safe/contacts', async () => {
    await closeAll(); await ev(() => window.__LC.A.openSafety());
    await click('.sheet [data-a=safeAdd]'); await collect('safe/add-contact'); await dlgOk(); await collect('safe/add-contact-empty');
    await page.fill('.dlg input[data-f=n]', 'Chai'); await page.fill('.dlg input[data-f=p]', '+91 98765 43210'); await dlgOk(); await collect('safe/contact-saved');
    await click('.sheet [data-a=safeEdit]'); await collect('safe/edit-contact'); await cancelDlg();
    await click('.sheet [data-a=safeMsg]'); await collect('safe/help-message'); await cancelDlg();
    assert.strictEqual(await ev(() => { const e = document.querySelector('#sf-msg'); return e ? e.textContent.trim() : null; }), Safe.DEFAULT_MSG, 'the help message text is what is really sent (English)');
    await ev(() => { window.__navs = []; window.__LC.nav = u => window.__navs.push(u); });
    await click('.sheet [data-a=safeSend]'); await wait(300);
    assert((await ev(() => window.__navs.length)) >= 1, 'the send button opens the message app');
    await click('.sheet [data-a=safeDel]'); await collect('safe/remove-contact'); await cancelDlg();
  });
  await step('safe/privacy', async () => { await closeAll(); await ev(() => window.__LC.A.openPrivacy()); await collect('safe/privacy-no-pin'); });
  await step('safe/pin', async () => {
    await ev(async () => { const C = window.__LC.Crypt, S = window.__LC.Store, salt = C.randSalt(), hash = await C.pinHash('2468', salt); S.setSettings({ lock: Object.assign({}, S.settings.lock, { on: true, len: 4, salt, hash }) }); });
    await closeAll(); await ev(() => window.__LC.A.openPrivacy()); await collect('safe/privacy-pin');
    await click('.sheet [data-a=disguiseOn]'); await collect('safe/disguise-confirm'); await cancelDlg();
    await click('.sheet [data-a=decoySet]'); await collect('safe/decoy-ask-pin');
    await page.fill('.dlg input', '2468'); await dlgOk(); await wait(1200); await collect('safe/decoy-dialog');
    const inputs = page.locator('.dlg input'); await inputs.nth(0).fill('135'); await inputs.nth(1).fill('135'); await dlgOk(); await collect('safe/decoy-too-short');
    await inputs.nth(0).fill('2468'); await inputs.nth(1).fill('2468'); await dlgOk(); await wait(900); await collect('safe/decoy-same-as-real');
    await cancelDlg();
  });

  /* ---- Say how you feel: typed sentences in every state ---- */
  const SAY = ['bahut cramps aur thoda headache, slept 5 hours, period started', 'heavy bleeding, 3 pads, cramps severe, soaking through', 'tired and irritable, drank 3 glasses of water, walked 20 minutes',
    'yesterday I felt sad and anxious, no headache, mild back pain', 'slept 7.5 hours, yoga 30 minutes, drank 2 litres of water', 'gibberish zzz qqq', 'pain', 'fever and feeling faint, vision blurred', 'chest pain and a lump',
    'period ended', 'walked 20 minutes and yoga 30 minutes', 'period started on 3 jan and cramps on 5 jan', 'cramps tomorrow', 'slept 7 hours, 2 tampons, spotting', 'baby moving less, leaking fluid',
    'period started 3 days ago, light flow, cramps', 'mood swings, bloating, nausea, 1 pad', 'I want to end my life'];
  await step('say/open', async () => { await closeAll(); await ev(() => window.__LC.A.sayOpen()); await wait(400); await collect('say/open'); });
  for (let i = 0; i < SAY.length; i++) await step('say/' + i, async () => {
    await closeAll(); await ev(() => window.__LC.A.sayOpen()); await wait(350);
    await page.fill('#sy-t', SAY[i]); await wait(450); await collect('say/' + i + ' ' + SAY[i].slice(0, 24));
  });
  await step('say/save', async () => {
    await closeAll(); await ev(() => window.__LC.A.sayOpen()); await wait(350); await page.fill('#sy-t', 'cramps, tired, drank 2 glasses of water'); await wait(450);
    await click('.sheet [data-a=sySave]'); await wait(400); await collect('say/saved-toast');
  });

  const errs = t.errors.filter(e => !/favicon|Failed to load resource|accounts\.google/.test(e));
  await t.browser.close();
  return { seen, fails, errs };
}

(async () => {
  const [hi, mr] = await Promise.all([run('hi'), run('mr')]);
  const problems = [];
  for (const [l, r] of [['hi', hi], ['mr', mr]]) {
    const name = l === 'hi' ? 'Hindi' : 'Marathi', names = Object.keys(r.seen);
    if (r.fails.length) problems.push(name + ' scenarios that failed to run:\n  ' + r.fails.join('\n  '));
    const thin = names.filter(n => r.seen[n].dev < 2 && !/-toast|toast-|empty|saved|started|limit|removed|copied|open/.test(n)); if (thin.length) problems.push(name + ' states with almost no translated text (is the page really in ' + name + '?): ' + thin.join(', '));
    const by = {}; for (const n of names) for (const s of r.seen[n].eng) { const w = leaks(s); if (w) (by[s] = by[s] || { w, at: [] }).at.push(n); }
    const texts = Object.keys(by); if (texts.length) problems.push(name + ' English left on screen (' + texts.length + ' different texts):\n  ' + texts.slice(0, 40).map(s => s.slice(0, 110) + '   [' + by[s].w + '] in ' + by[s].at[0] + (by[s].at.length > 1 ? ' +' + (by[s].at.length - 1) : '')).join('\n  '));
    if (r.errs.length) problems.push(name + ' console errors: ' + r.errs.slice(0, 3).join(' | '));
    if (!problems.length) { ok(name + ': ' + names.length + ' screen states opened, no English left except the validated questionnaires, quoted examples and official source names'); ok(name + ': no console errors'); }
  }
  assert.deepStrictEqual(problems, [], '\n' + problems.join('\n'));
  console.log('ALL OK');
})().catch(e => { console.error('FAIL', String(e && e.stack || e).slice(0, 4000)); process.exit(1); });
