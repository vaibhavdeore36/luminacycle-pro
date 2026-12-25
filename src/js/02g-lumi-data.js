/* =====================================================================
   02g · LUMI DATA — answers that come from the person’s OWN logs
   Why this file exists: “when was my last period?” must be answered with the date
   from the log, never with a suggestion about the next period. This layer reads the
   question the way people really type it (typos, Hinglish, “yesterday”, “the one
   before”) and answers from `ctx.me`, a snapshot the screen builds from what the
   person entered.
   Rules it keeps:
   · it reads back what was entered, does simple arithmetic on it, and nothing else:
     it never invents, never diagnoses and never suggests a dose
   · no data? it says so and says where to log it
   · “is this normal?” and other questions about meaning are left to the reviewed library
   · under 18, pregnancy and after a birth: weight is shown as numbers only, no BMI categories
   Pure functions: no DOM, no storage. Lumi.ask() calls LumiData.answer().
   ===================================================================== */
const LumiData = (() => {
  const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dow = d => (((d + 4) % 7) + 7) % 7;
  const SRC = [{ k: 'mine', l: 'Your logs on this phone', u: '' }];
  const ACT = {
    log: { a: 'openToday', t: 'Log today' }, meds: { a: 'openMeds', t: 'Open My medicines' }, rx: { a: 'rxAdd', t: 'Add a prescription' },
    labs: { a: 'openLabs', t: 'Open Lab results' }, body: { a: 'openBody', t: 'Open My details & body' }, read: { a: 'goHealth', t: 'Open My readings' },
    data: { a: 'openData', t: 'Open Data & backup' }, alarms: { a: 'openAlarms', t: 'Open Alarms' }, lang: { a: 'openLang', t: 'Open Language & region' },
    privacy: { a: 'openPrivacy', t: 'Open Privacy & security' }
  };

  /* ---------- dates in plain English, whatever language the phone is set to ---------- */
  const longD = (d, T) => { const s = isoOf(d); return DOWL[dow(d)] + ' ' + (+s.slice(8)) + ' ' + MONL[+s.slice(5, 7) - 1] + (s.slice(0, 4) !== isoOf(T).slice(0, 4) ? ' ' + s.slice(0, 4) : ''); };
  const shortD = d => { const s = isoOf(d); return (+s.slice(8)) + ' ' + MONS[+s.slice(5, 7) - 1]; };
  const agoTxt = (d, T) => { const k = T - d; if (k === 0) return 'today'; if (k === 1) return 'yesterday'; if (k === -1) return 'tomorrow'; if (k > 0) return k < 60 ? k + ' days ago' : 'about ' + Math.round(k / 30.4) + ' months ago'; return k > -60 ? 'in ' + (-k) + ' days' : 'in about ' + Math.round(-k / 30.4) + ' months'; };
  const t12 = hm => { const x = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); if (!x) return ''; const h = +x[1]; return (h % 12 || 12) + ':' + x[2] + ' ' + (h >= 12 ? 'pm' : 'am'); };
  const lst = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const ord = k => k + (['th', 'st', 'nd', 'rd'][(k % 100 > 10 && k % 100 < 14) ? 0 : (k % 10 < 4 ? k % 10 : 0)]);
  const r1 = x => Math.round(x * 10) / 10;
  const NUMW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const nOf = s => /^\d+$/.test(s) ? +s : (NUMW[s] || 0);
  const MIDX = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
  const WKD = { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6 };
  const mkDay = (y, mo, d) => { if (mo < 0 || mo > 11 || d < 1 || d > 31) return null; const x = Math.round(Date.UTC(y, mo, d) / 86400000), s = isoOf(x); return (+s.slice(5, 7) === mo + 1 && +s.slice(8) === d) ? x : null; };

  /* which day does the question mean? returns a day number, or null */
  function parseDay(m, T) {
    let x;
    if (/\bday before yesterday\b/.test(m)) return T - 2;
    if (/\b(yesterday|yday)\b/.test(m)) return T - 1;
    if (/\b(today|tonight|this morning|this evening|this afternoon)\b/.test(m)) return T;
    if ((x = /\b(\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten) days? ago\b/.exec(m)) && nOf(x[1])) return T - nOf(x[1]);
    if ((x = /\b(\d{4}-\d{2}-\d{2})\b/.exec(m))) { const d = dnOf(x[1]); if (isNum(d)) return d; }
    const ty = +isoOf(T).slice(0, 4); let mo = null, dd = null, yy = null;
    if ((x = /\b(\d{1,2})(?:st|nd|rd|th)? ?(?:of )?(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*(?: (\d{4}))?\b/.exec(m))) { dd = +x[1]; mo = MIDX[x[2]]; yy = x[3] ? +x[3] : null; }
    else if ((x = /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]* (\d{1,2})(?:st|nd|rd|th)?\b(?: (\d{4}))?/.exec(m))) { mo = MIDX[x[1]]; dd = +x[2]; yy = x[3] ? +x[3] : null; }
    else if ((x = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(m)) && +x[1] <= 31 && +x[2] <= 12) { dd = +x[1]; mo = +x[2] - 1; yy = x[3] ? (+x[3] < 100 ? 2000 + +x[3] : +x[3]) : null; }
    if (mo != null) { let d = mkDay(yy || ty, mo, dd); if (d != null && !yy && d > T) d = mkDay(ty - 1, mo, dd); return d; }
    if ((x = /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thu|thur|thurs|fri|sat)\b/.exec(m)) && WKD[x[1]] != null) {
      let back = (dow(T) - WKD[x[1]] + 7) % 7; if (back === 0 && /\blast\b/.test(m)) back = 7; return T - back;
    }
    return null;
  }

  /* ---------- reading the question: Hinglish, then typos ---------- */
  const HM = [
    [/मेरा|मेरी|मेरे|मुझे/g, ' my '], [/आखिरी|आख़िरी|पिछला|पिछली|पिछले/g, ' last '], [/अगला|अगली|अगले/g, ' next '], [/कब/g, ' when '],
    [/हुआ था|हुई थी|आया था|आई थी/g, ' was '], [/आएगा|आएगी|होगा|होगी|आने वाला/g, ' will '], [/दवाई|दवा|गोलियां|गोली|टैबलेट/g, ' medicine '],
    [/मासिक धर्म|माहवारी|पीरियड्स|पीरियड/g, ' period '], [/आज/g, ' today '], [/कितने दिन/g, ' how many days '], [/बीपी/g, ' bp '], [/वज़न|वजन/g, ' weight '], [/पानी/g, ' water '],
    [/\b(li thi|lithi|khayi|kha li|khali|liya|li|khaya|khai)\b/g, ' took '],
    [/\b(mera|meri|mere)\b/g, ' my '], [/\bkab\b/g, ' when '], [/\b(pichla|pichli|pichhla|pichhli|pichle|aakhri|aakhiri)\b/g, ' last '], [/\b(agla|agli|agle)\b/g, ' next '],
    [/\b(hua|hui|hue|aaya|aayi|aaye|ayi|aya|tha|thi)\b/g, ' was '], [/\b(aayega|aayegi|aaega|aaegi|hoga|hogi|aane wala|aane wali)\b/g, ' will '],
    [/\b(dawai|dawa|davai|goli|golia)\b/g, ' medicine '], [/\baaj\b/g, ' today '], [/\bkitne din\b/g, ' how many days '], [/\b(pani|paani)\b/g, ' water '], [/\b(vajan|wazan)\b/g, ' weight ']
  ];
  const hm = s => { HM.forEach(([re, to]) => { s = s.replace(re, to); }); if (/\bkal\b/.test(s)) s = s.replace(/\bkal\b/g, /\b(was|took|did)\b/.test(s) ? ' yesterday ' : ' tomorrow '); return s.replace(/\s+/g, ' ').trim(); };
  const SHORT = { lst: 'last', wen: 'when', wn: 'when', whn: 'when', prd: 'period', prds: 'periods', prev: 'previous', meds: 'medicines', med: 'medicine', preg: 'pregnant', dr: 'doctor', wt: 'weight', ht: 'height', sym: 'symptom', syms: 'symptoms', yday: 'yesterday', yest: 'yesterday', wats: 'whats', wat: 'what', hw: 'how', mnth: 'month', wk: 'week', wks: 'weeks', pls: '', plz: '', nxt: 'next', nex: 'next', prd: 'period', tab: 'tablet', tabs: 'tablets', kya: '' };
  const VOCAB = ('period periods cycle cycles last latest previous recent when next upcoming ovulation ovulate ovulating fertile fertility medicine medicines medication tablet tablets capsule capsules antibiotic antibiotics prescription prescriptions ' +
    'dose doses taken missed pressure sugar glucose pulse oxygen temperature weight height water yesterday today symptom symptoms headache headaches cramps cramping bleeding average regular irregular pregnant pregnancy trimester allergies allergy doctor emergency contact ' +
    'backup export language reminder reminders alarm alarms remaining course started finished ended length lasted duration logged history bloating nausea tired fatigue spotting flow heavy readings reading result results report days week weeks month months drink drank ' +
    'blood group delayed late since between often usually date what which show list latest recently ago many much long how have did does was were').split(' ');
  const VSET = new Set(VOCAB), COMMON = new Set(['later', 'lately', 'data', 'dates', 'lost', 'right', 'night', 'might', 'token', 'heart', 'weigh', 'weighed', 'whale', 'whole', 'whom', 'whose', 'dosa', 'hows', 'show', 'shows', 'shown', 'long', 'lung', 'lungs', 'water', 'waters']);
  const fixWords = (s, lev) => s.split(' ').map(w => {
    if (Object.prototype.hasOwnProperty.call(SHORT, w)) return SHORT[w];
    if (w.length < 5 || w.length > 14 || !/^[a-z]+$/.test(w) || VSET.has(w) || COMMON.has(w)) return w;
    const lim = w.length >= 9 ? 2 : 1;
    for (const v of VOCAB) if (v[0] === w[0] && Math.abs(v.length - w.length) <= lim && lev(v, w, lim)) return v;
    return w;
  }).filter(Boolean).join(' ');

  /* ---------- cleaning what the screen hands over: trust none of it ---------- */
  const S_ = (x, n) => typeof x === 'string' ? x.replace(/[\u0000-\u001f<>]/g, ' ').slice(0, n || 60).trim() : '';
  const I_ = (x, lo, hi) => (isNum(x) && x >= lo && x <= hi) ? Math.round(x) : null;
  const N_ = (x, lo, hi) => (isNum(x) && x >= lo && x <= hi) ? x : null;
  const D_ = x => (typeof x === 'string' && validISO(x)) ? x : '';
  const H_ = x => (typeof x === 'string' && /^\d{1,2}:\d{2}$/.test(x)) ? x : '';
  const A_ = (x, n) => Array.isArray(x) ? x.slice(0, n) : [];
  const OB = x => (x && typeof x === 'object') ? x : {};
  const STATES = ['ontime', 'late', 'early', 'taken', 'missed', 'overdue', 'due', 'later'];
  const EMPTY = { name: '', periods: [], nPeriods: 0, ongoing: false, symLast: [], days: [], meds: [], vit: {}, wt: null, ht: '', bmi: null, water: null, about: {}, nowMin: null };
  function clean(me) {
    if (!me || typeof me !== 'object') return null;
    const o = { name: S_(me.name, 40), nPeriods: I_(me.nPeriods, 0, 9999) || 0, ongoing: !!me.ongoing, nowMin: I_(me.nowMin, 0, 1439) };
    o.periods = A_(me.periods, 12).map(p => { p = OB(p); return D_(p.s) ? { s: p.s, e: D_(p.e) || p.s, n: I_(p.n, 1, 60) || 1, fl: S_(p.fl, 14), len: I_(p.len, 1, 400) } : null; }).filter(Boolean);
    o.symLast = A_(me.symLast, 80).filter(x => Array.isArray(x) && typeof x[0] === 'string' && D_(x[1])).map(x => [S_(x[0], 40), x[1]]);
    o.days = A_(me.days, 60).map(d => { d = OB(d); return D_(d.d) ? { d: d.d, fl: S_(d.fl, 14), sym: A_(d.sym, 14).map(x => S_(x, 40)).filter(Boolean), mood: A_(d.mood, 8).map(x => S_(x, 20)).filter(Boolean), wt: S_(d.wt, 16), water: I_(d.water, 0, 20000), meds: I_(d.meds, 0, 99) } : null; }).filter(Boolean);
    o.meds = A_(me.meds, 20).map(m => {
      m = OB(m); if (typeof m.name !== 'string' || !m.name) return null;
      const c = m.course && typeof m.course === 'object' ? m.course : null;
      return {
        name: S_(m.name, 60), dose: S_(m.dose, 40), amt: S_(m.amt, 30), fr: S_(m.fr, 30), food: S_(m.food, 20), by: S_(m.by, 60), why: S_(m.why, 60), rx: !!m.rx, start: D_(m.start), end: D_(m.end),
        times: A_(m.times, 6).map(H_).filter(Boolean), slots: A_(m.slots, 8).map(s => { s = OB(s); return { t: H_(s.t), s: STATES.indexOf(s.s) >= 0 ? s.s : 'later', at: H_(s.at) }; }),
        course: c ? { day: I_(c.day, 0, 999), days: I_(c.days, 0, 999), total: I_(c.total, 0, 9999), taken: I_(c.taken, 0, 9999), ontime: I_(c.ontime, 0, 9999), late: I_(c.late, 0, 9999), missed: I_(c.missed, 0, 9999), overdue: I_(c.overdue, 0, 9999), left: I_(c.left, 0, 9999), pct: I_(c.pct, 0, 100), status: /^(upcoming|running|done|stopped)$/.test(c.status) ? c.status : 'running', e: D_(c.e), s: D_(c.s) } : null
      };
    }).filter(Boolean);
    o.vit = {};
    ['bp', 'glu', 'pulse', 'spo2', 'temp'].forEach(k => {
      const v = me.vit && me.vit[k]; if (!v || typeof v !== 'object') return;
      const row = r => { r = OB(r); return D_(r.d) && typeof r.txt === 'string' ? { d: r.d, t: H_(r.t), txt: S_(r.txt, 70), vh: !!r.vh } : null; };
      o.vit[k] = { n7: I_(v.n7, 0, 999) || 0, n30: I_(v.n30, 0, 999) || 0, avg7: S_(v.avg7, 40), avg30: S_(v.avg30, 40), hi: row(v.hi), lo: row(v.lo), rows: A_(v.rows, 30).map(row).filter(Boolean) };
    });
    const w = OB(me.wt);
    o.wt = Array.isArray(w.rows) && w.rows.length ? { rows: w.rows.slice(0, 14).map(r => { r = OB(r); return D_(r.d) ? { d: r.d, v: N_(r.v, 0, 2000), txt: S_(r.txt, 16) } : null; }).filter(Boolean), u: w.u === 'lb' ? 'lb' : 'kg' } : null;
    o.ht = S_(me.ht, 30); const b = OB(me.bmi); o.bmi = isNum(b.v) && b.v > 5 && b.v < 90 ? { v: r1(b.v), cat: S_(b.cat, 40), scale: S_(b.scale, 30), range: S_(b.range, 40) } : null;
    const wa = OB(me.water); o.water = isNum(wa.ml) ? { ml: I_(wa.ml, 0, 20000) || 0, goal: I_(wa.goal, 0, 20000) || 0 } : null;
    const ab = OB(me.about); o.about = { ht: S_(ab.ht, 30), blood: S_(ab.blood, 8), allergies: S_(ab.allergies, 120), ec: S_(ab.ec, 80), doctor: S_(ab.doctor, 80) };
    return o;
  }
  const cleanMemo = m => { m = OB(m); return /^(period|med)$/.test(m.e) && isNum(m.i) && m.i >= 0 && m.i < 20 ? { e: m.e, i: Math.round(m.i) } : null; };

  /* ---------- building a card ---------- */
  let H = null;                                   // helpers handed in by Lumi (base, lev, PERS, HELP)
  const mk = (id, title, text, o) => {
    o = o || {}; const r = H.base('mine', id, title);
    r.text = text.filter(Boolean); r.src = SRC; r.follow = (o.f || []).slice(0, 3).map(t => ({ id: '', t }));
    if (o.list) r.list = o.list; if (o.memo) r.memo = o.memo; if (o.see) r.see = o.see; if (o.help) r.help = o.help; if (o.act) r.act = o.act;
    return r;
  };
  const nodata = (id, title, what, how, act, f) => mk(id, title, [what, how], { act: act || [], f: f || [] });
  const pDur = p => plural(p.n, 'day');
  const NEED2 = 'I need at least 2 logged periods to estimate that. Tap + at the bottom and log the first day of each period.';

  /* ---------- periods and cycle ---------- */
  function pLast(S, i, fromMemo, focus) {
    const me = S.me, T = S.T, p = me.periods[i];
    if (!p) {
      if (!me.periods.length) return nodata('p-last', 'Your last period', 'I can’t see any period in your log yet.', 'Once you log the first day of a period (tap + at the bottom, then Period flow), I can tell you your last period, your cycle length and when the next one is expected.', [ACT.log]);
      return mk('p-last', 'Earlier periods', ['I only have ' + plural(me.periods.length, 'period') + ' in your log, so there is nothing further back.'], { memo: { e: 'period', i: me.periods.length - 1 }, f: ['Show my last 3 periods', 'When is my next period?'] });
    }
    const sd = dnOf(p.s), ed = dnOf(p.e), cur = i === 0 && me.ongoing, t = [];
    const who = i === 0 ? (cur ? 'Your current period' : 'Your last period') : i === 1 ? (fromMemo ? 'The period before that' : 'Your previous period') : 'Your ' + ord(i + 1) + ' most recent period';
    if (focus === 'end') {
      if (cur) t.push('Your current period started on ' + longD(sd, T) + ' and you are on day ' + (T - sd + 1) + ' of it. It has not ended in your log yet.');
      else t.push(who + ' ended on ' + longD(ed, T) + ' (' + agoTxt(ed, T) + '). It started on ' + longD(sd, T) + ' and lasted ' + pDur(p) + '.');
    } else if (cur) {
      t.push('Your period started on ' + longD(sd, T) + ' (' + agoTxt(sd, T) + ') and today is day ' + (T - sd + 1) + ' of it.');
      if (p.n > 1) t.push('You have logged flow for ' + pDur(p) + ' so far.');
    } else {
      t.push(who + ' started on ' + longD(sd, T) + ' (' + agoTxt(sd, T) + ').');
      t.push(p.n > 1 ? 'You logged flow for ' + pDur(p) + ', until ' + longD(ed, T) + '.' + (p.fl ? ' The heaviest flow you logged was ' + p.fl.toLowerCase() + '.' : '') : 'You logged flow for 1 day.' + (p.fl ? ' (' + p.fl + ')' : ''));
      if (p.len && i > 0) t.push('The cycle that began then lasted ' + plural(p.len, 'day') + '.');
    }
    return mk('p-last', i === 0 ? (cur ? 'Your current period' : 'Your last period') : 'An earlier period', t, { memo: { e: 'period', i }, f: i === 0 ? ['How long did it last?', 'When is my next period?', 'Show my last 3 periods'] : ['And the one before that?', 'When is my next period?'] });
  }
  function pSince(S) {
    const p = S.me.periods[0]; if (!p) return pLast(S, 0);
    const sd = dnOf(p.s), k = S.T - sd;
    return mk('p-since', 'Days since your last period', [k <= 0 ? 'Your last period started today.' : 'It has been ' + plural(k, 'day') + ' since your last period started (on ' + longD(sd, S.T) + ').'], { memo: { e: 'period', i: 0 }, f: ['When is my next period?', 'How long is my cycle?'] });
  }
  function pHist(S, cnt) {
    const ps = S.me.periods; if (!ps.length) return pLast(S, 0);
    const k = Math.min(ps.length, cnt || 3);
    const items = ps.slice(0, k).map((p, i) => { const sd = dnOf(p.s), ed = dnOf(p.e); return shortD(sd) + (p.n > 1 ? ' to ' + shortD(ed) : '') + ' · ' + pDur(p) + (i === 0 && S.me.ongoing ? ' so far' : '') + (p.fl ? ' · ' + p.fl.toLowerCase() : '') + (i > 0 && p.len ? ' · cycle ' + p.len + ' days' : ''); });
    return mk('p-hist', 'Your recent periods', ['Here ' + (k === 1 ? 'is your latest period' : 'are your last ' + k + ' periods') + ', newest first.' + (ps.length < (cnt || 3) ? ' That is all I have logged so far.' : '')], { list: { h: 'Periods you logged', items }, memo: { e: 'period', i: 0 }, f: ['How long is my cycle?', 'Are my periods regular?'] });
  }
  function pLen(S, i, avg) {
    const ps = S.me.periods; if (!ps.length) return pLast(S, 0);
    const done = ps.filter((p, j) => !(j === 0 && S.me.ongoing));
    if (avg && done.length >= 2) {
      const ns = done.map(p => p.n), mn = Math.min(...ns), mx = Math.max(...ns), av = r1(ns.reduce((a, b) => a + b, 0) / ns.length);
      return mk('p-len', 'How long your periods last', ['Across your last ' + done.length + ' periods, they lasted ' + av + ' days on average (shortest ' + mn + ', longest ' + mx + ').'], { memo: { e: 'period', i: 0 }, f: ['When was my last period?', 'Are my periods regular?'] });
    }
    const p = ps[i || 0]; if (!p) return pLast(S, 0);
    const cur = (i || 0) === 0 && S.me.ongoing, sd = dnOf(p.s), ed = dnOf(p.e);
    const t = cur ? ['Your current period is on day ' + (S.T - sd + 1) + ' (started ' + shortD(sd) + '), so it is still going in your log.'] : [(i ? 'That period' : 'Your last period') + ' lasted ' + pDur(p) + (p.n > 1 ? ' (' + shortD(sd) + ' to ' + shortD(ed) + ')' : ' (' + shortD(sd) + ')') + '.'];
    if (!i && done.length >= 2 && !cur) { const ns = done.map(q => q.n); t.push('Your periods usually last about ' + Math.round(ns.reduce((a, b) => a + b, 0) / ns.length) + ' days.'); }
    return mk('p-len', 'How long it lasted', t, { memo: { e: 'period', i: i || 0 }, f: ['When is my next period?', 'Show my last 3 periods'] });
  }
  function pFlow(S, i) {
    const p = S.me.periods[i || 0]; if (!p) return pLast(S, 0);
    return mk('p-flow', 'Flow', [p.fl ? 'The heaviest flow you logged in that period was ' + p.fl.toLowerCase() + ' (started ' + longD(dnOf(p.s), S.T) + ').' : 'I do not see a flow level logged for that period. Flow is logged under Period flow in the daily log.'], { memo: { e: 'period', i: i || 0 }, f: ['How long did it last?', 'Show my last 3 periods'] });
  }
  function pNext(S) {
    const c = S.ctx, y = c.cyc, T = S.T;
    if (c.stage === 'preg') return mk('p-next', 'Your next period', ['You have marked that you are pregnant, so no period is expected.']);
    if (c.stage === 'meno') return mk('p-next', 'Your next period', ['You have marked menopause, so no period is expected. Bleeding after menopause should be checked by a doctor.']);
    if (!y || !y.expected) return nodata('p-next', 'Your next period', 'I can’t estimate your next period yet.', S.me.periods.length ? 'I can see ' + plural(S.me.periods.length, 'logged period') + '. ' + NEED2 : NEED2, [ACT.log]);
    const e = dnOf(y.expected), t = [];
    if (y.daysLate > 0) { t.push('Your next period was expected around ' + longD(e, T) + ', so it is ' + plural(y.daysLate, 'day') + ' later than expected.'); t.push('A late period has many possible causes. If there is any chance you could be pregnant, a pregnancy test is the quickest way to know.'); }
    else t.push('Your next period is expected around ' + longD(e, T) + ' (' + agoTxt(e, T) + ')' + (y.margin ? ', give or take ' + plural(y.margin, 'day') : '') + '.');
    if (y.n >= 2 && y.avg) t.push('This is an estimate from ' + plural(y.n, 'logged cycle') + ' averaging ' + Math.round(y.avg) + ' days.' + (y.min != null && y.max != null && y.max - y.min >= 8 ? ' Your cycles have ranged from ' + y.min + ' to ' + y.max + ' days, so the date is less certain.' : ''));
    return mk('p-next', 'Your next period', t, { f: y.daysLate > 0 ? ['Why is my period late?', 'When was my last period?'] : ['When is my fertile window?', 'When was my last period?', 'Are my periods regular?'] });
  }
  function pLate(S) {
    const c = S.ctx, y = c.cyc;
    if (c.stage === 'preg') return mk('p-late', 'Is your period late?', ['You have marked that you are pregnant, so no period is expected.']);
    if (c.stage === 'meno') return mk('p-late', 'Is your period late?', ['You have marked menopause, so no period is expected.']);
    if (!y || !y.expected) return nodata('p-late', 'Is your period late?', 'I can’t tell yet, because I don’t have enough periods logged.', NEED2, [ACT.log]);
    const e = dnOf(y.expected), T = S.T, t = [];
    if (y.daysLate > 0) { t.push('By your logs, yes: your period is ' + plural(y.daysLate, 'day') + ' later than expected. It was expected around ' + longD(e, T) + '.'); t.push('If there is any chance you could be pregnant, a pregnancy test is the quickest way to know.'); }
    else t.push('Not by your logs. Your next period is expected around ' + longD(e, T) + ' (' + agoTxt(e, T) + ')' + (y.margin ? ', give or take ' + plural(y.margin, 'day') : '') + '.');
    if (S.me.periods[0]) t.push('Your last period started on ' + longD(dnOf(S.me.periods[0].s), T) + '.');
    return mk('p-late', 'Is your period late?', t, { f: y.daysLate > 0 ? ['Why is my period late?', 'When is a pregnancy test accurate?'] : ['When is my next period?', 'Are my periods regular?'] });
  }
  function pNow(S) {
    const me = S.me, p = me.periods[0], T = S.T;
    if (!p) return nodata('p-now', 'Are you on your period?', 'I can’t see any period in your log yet.', 'Tap + at the bottom and log your flow for today if it has started.', [ACT.log]);
    if (me.ongoing) return mk('p-now', 'Are you on your period?', ['Yes, by your log: it started on ' + longD(dnOf(p.s), T) + ' and today is day ' + (T - dnOf(p.s) + 1) + '.'], { memo: { e: 'period', i: 0 }, f: ['How long do my periods last?', 'When is my next period?'] });
    return mk('p-now', 'Are you on your period?', ['Not by your log: there is no flow logged for today or yesterday. Your last period started on ' + longD(dnOf(p.s), T) + ' (' + agoTxt(dnOf(p.s), T) + ').', 'If it has started, tap + at the bottom and log your flow for today.'], { act: [ACT.log], memo: { e: 'period', i: 0 } });
  }
  function cLen(S) {
    const y = S.ctx.cyc, ps = S.me.periods, t = [];
    if (ps.length < 2 && !(y && y.avg)) return nodata('c-len', 'Your cycle length', 'I can’t measure a cycle yet.', 'A cycle runs from the first day of one period to the first day of the next, so I need at least 2 logged periods. ' + NEED2.replace('I need at least 2 logged periods to estimate that. ', ''), [ACT.log]);
    if (ps.length >= 2 && ps[1].len) t.push('Your last complete cycle was ' + plural(ps[1].len, 'day') + ' long (from ' + shortD(dnOf(ps[1].s)) + ' to ' + shortD(dnOf(ps[0].s)) + ').');
    if (y && y.n >= 1 && y.avg) t.push('Your recent cycles average ' + Math.round(y.avg) + ' days' + (y.min != null && y.max != null && y.n >= 2 ? ' (shortest ' + y.min + ', longest ' + y.max + ', over ' + plural(y.n, 'cycle') + ')' : '') + '.');
    return mk('c-len', 'Your cycle length', t, { memo: { e: 'period', i: 0 }, f: ['Are my periods regular?', 'When is my next period?'] });
  }
  function cNow(S) {
    const c = S.ctx, y = c.cyc;
    if (c.stage === 'preg' || c.stage === 'meno') return mk('c-now', 'Your cycle today', ['Cycle days and phases do not apply to the stage you have marked.']);
    if (!y || !y.cd) return nodata('c-now', 'Your cycle today', 'I can’t tell which day of your cycle it is yet.', NEED2, [ACT.log]);
    const t = ['Today is day ' + y.cd + ' of your cycle' + (c.phase && c.phase.name ? ', in your ' + c.phase.name.toLowerCase() + ' phase' : '') + (y.predicted ? ' (estimated).' : '.')];
    if (c.phase && c.phase.why) t.push(c.phase.why);
    return mk('c-now', 'Your cycle today', t, { f: ['When is my next period?', 'When is my fertile window?'] });
  }
  function ovWhen(S) {
    const c = S.ctx, y = c.cyc, T = S.T;
    if (c.stage === 'preg' || c.stage === 'meno') return mk('ov', 'Ovulation', ['Ovulation estimates do not apply to the stage you have marked.']);
    if (!y || !y.ov) return nodata('ov', 'Ovulation and fertile window', 'I can’t estimate ovulation yet.', NEED2, [ACT.log]);
    const o = dnOf(y.ov), f = y.fertile, t = ['By your cycle lengths, ovulation is estimated around ' + longD(o, T) + ' (' + agoTxt(o, T) + ').'];
    if (f) { const fs = dnOf(f.s), fe = dnOf(f.e); t.push('Your estimated fertile window is ' + shortD(fs) + ' to ' + shortD(fe) + (T >= fs && T <= fe ? ', so today falls inside it.' : T < fs ? ', starting ' + agoTxt(fs, T) + '.' : ', and it has passed for this cycle.')); }
    t.push('This is a calendar estimate. Real ovulation can come earlier or later.');
    return mk('ov', 'Ovulation and fertile window', t, { f: ['How do I know when I ovulate?', 'When is my next period?'] });
  }

  /* ---------- pregnancy ---------- */
  function pregAns(S) {
    const g = S.ctx.preg;
    if (!g || g.w == null) return mk('preg-w', 'Your pregnancy', ['You have not marked a pregnancy in the app. If you are pregnant, you can add it in My journey (under More) and I can show your week and due date here.'], { f: ['What are the warning signs in pregnancy?'] });
    const w = g.w, tri = w < 13 ? 'first' : w < 28 ? 'second' : 'third', t = ['You are ' + g.w + ' weeks' + (g.d ? ' and ' + plural(g.d, 'day') : '') + ' pregnant, in the ' + tri + ' trimester.'];
    if (g.due) { const e = dnOf(g.due); t.push('Your due date is ' + longD(e, S.T) + ' (' + agoTxt(e, S.T) + '). Babies are often born a little earlier or later than the due date.'); }
    return mk('preg-w', 'Your pregnancy', t, { f: ['What are the warning signs in pregnancy?', 'How much should my baby move?'] });
  }

  /* ---------- medicines and prescriptions ---------- */
  const DONE = { ontime: 1, late: 1, early: 1, taken: 1 };
  const slotTxt = s => t12(s.t) + (DONE[s.s] ? (s.at ? ' (ticked at ' + t12(s.at) + ')' : ' (ticked)') : s.s === 'overdue' ? ' (overdue)' : s.s === 'missed' ? ' (missed)' : '');
  const schedule = m => (m.amt ? m.amt + ', ' : '') + (m.fr ? m.fr.toLowerCase() : '') + (m.times.length ? ' at ' + lst(m.times.map(t12)) : '') + (m.food && !/any time/i.test(m.food) ? ', ' + m.food.toLowerCase() : '');
  const medLine = (m, T) => {
    const c = m.course; let s = m.name + (m.dose ? ' ' + m.dose : '') + ' · ' + schedule(m);
    if (c && c.status === 'running') s += ' · day ' + c.day + ' of ' + c.days; else if (c && c.status === 'upcoming') s += ' · starts ' + shortD(dnOf(c.s)); else if (m.end) s += ' · until ' + shortD(dnOf(m.end));
    return s;
  };
  function pickMeds(S) {
    const n = S.n, all = S.me.meds, named = all.filter(m => {
      const nm = m.name.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); if (nm.length < 3) return false;
      return (' ' + n + ' ').indexOf(' ' + nm + ' ') >= 0 || nm.split(' ').some(w => w.length >= 4 && !/^(tablet|tablets|capsule|syrup|cream|drops|injection)$/.test(w) && (' ' + n + ' ').indexOf(' ' + w + ' ') >= 0);
    });
    if (named.length) return { list: named, named: true };
    if (S.memo && S.memo.e === 'med' && all[S.memo.i]) return { list: [all[S.memo.i]], named: true };
    return { list: all, named: false };
  }
  const medMemo = (S, m) => { const i = S.me.meds.indexOf(m); return i >= 0 ? { e: 'med', i } : null; };
  function medList(S) {
    const ms = S.me.meds;
    if (!ms.length) return nodata('med-list', 'Your medicines', 'You have not added any medicine yet.', 'Add one under More → My medicines. If a doctor gave you a prescription for a fixed number of days, choose Add a prescription.', [ACT.meds, ACT.rx]);
    const rx = ms.filter(m => m.rx);
    return mk('med-list', 'Your medicines', ['You have ' + plural(ms.length, 'active medicine') + (rx.length ? ', ' + rx.length + ' of them from a prescription' : '') + '. This is exactly what you entered.'], { list: { h: 'Medicines you entered', items: ms.map(m => medLine(m, S.T)) }, act: [ACT.meds], f: ['Did I take my medicines today?', 'How many days are left in my course?'], memo: ms.length === 1 ? medMemo(S, ms[0]) : null });
  }
  function medToday(S, sel, dayN) {
    const ms = sel.list, T = S.T; if (!S.me.meds.length) return medList(S);
    if (dayN != null && dayN !== T) {
      const d = S.me.days.find(x => dnOf(x.d) === dayN);
      if (!d) return mk('med-day', 'Medicines', ['I can’t see a log for ' + longD(dayN, T) + '. Open the Calendar and tap that day to check.']);
      return mk('med-day', 'Medicines on ' + shortD(dayN), [d.meds ? 'On ' + longD(dayN, T) + ' you ticked ' + plural(d.meds, 'medicine dose') + '.' : 'You did not tick any medicine dose on ' + longD(dayN, T) + '.'], { f: ['Did I take my medicines today?'] });
    }
    const rows = [], todo = []; let planned = 0, done = 0, over = 0;
    ms.forEach(m => { if (!m.slots.length) return; m.slots.forEach(s => { planned++; if (DONE[s.s]) { done++; rows.push(m.name + ' ' + slotTxt(s)); } else { if (s.s === 'overdue' || s.s === 'missed') over++; todo.push(m.name + ' ' + slotTxt(s)); } }); });
    if (!planned) return mk('med-today', 'Medicines today', ['You have no medicine doses planned for today.'], { act: [ACT.meds] });
    const t = [done === planned ? 'Yes, all ' + plural(planned, 'dose') + ' planned for today are ticked.' : 'You have ticked ' + done + ' of ' + plural(planned, 'dose') + ' planned for today.'];
    if (todo.length) t.push('Still to take: ' + lst(todo) + '.');
    if (over) t.push(plural(over, 'dose') + (over === 1 ? ' is' : ' are') + ' past the on-time window.');
    const items = rows.concat(todo.map(x => x + ' — not ticked'));
    return mk('med-today', 'Medicines today', t, { list: sel.list.length === 1 ? null : { h: 'Today', items }, f: ['When is my next dose?', 'Did I miss any doses?'], memo: sel.named && sel.list.length === 1 ? medMemo(S, sel.list[0]) : null });
  }
  function medNext(S, sel) {
    const ms = sel.list, now = S.me.nowMin; if (!S.me.meds.length) return medList(S);
    const cand = []; ms.forEach(m => m.slots.forEach(s => { if (!DONE[s.s] && s.s !== 'missed' && s.t) cand.push({ m, s }); }));
    if (!cand.length) return mk('med-next', 'Next dose', [ms.some(m => m.slots.length) ? 'All the doses planned for today are ticked. Tomorrow’s doses start with ' + (() => { const f = [].concat(...ms.map(m => m.times.map(t => ({ n: m.name, t })))).sort((a, b) => a.t < b.t ? -1 : 1)[0]; return f ? f.n + ' at ' + t12(f.t) : 'the first scheduled time'; })() + '.' : 'You have no doses planned for today.'], { act: [ACT.meds] });
    cand.sort((a, b) => a.s.t < b.s.t ? -1 : a.s.t > b.s.t ? 1 : 0);
    const od = cand.filter(x => x.s.s === 'overdue'), nx = cand.filter(x => x.s.s !== 'overdue'), t = [];
    if (od.length) t.push('Overdue: ' + lst(od.map(x => x.m.name + ' (due ' + t12(x.s.t) + ')')) + '.');
    if (nx.length) t.push('Next: ' + nx[0].m.name + ' at ' + t12(nx[0].s.t) + (now != null && S.me.nowMin != null ? ' (' + (() => { const df = (+nx[0].s.t.slice(0, 2)) * 60 + (+nx[0].s.t.slice(3)) - now; return df <= 0 ? 'now' : df < 60 ? 'in ' + df + ' minutes' : 'in about ' + Math.round(df / 60) + ' hours'; })() + ')' : '') + '.');
    return mk('med-next', 'Next dose', t, { f: ['Did I take my medicines today?'], memo: medMemo(S, (nx[0] || od[0]).m) });
  }
  function medEnd(S, sel) {
    const cs = sel.list.filter(m => m.course); if (!S.me.meds.length) return medList(S);
    if (!cs.length) return mk('med-end', 'How long you take it', [sel.named && sel.list.length === 1 ? sel.list[0].name + ' has no last day in your entry, so I can’t count days left. If your doctor gave you a fixed course, you can set the first and last day when you edit it.' : 'None of your medicines has a last day entered, so I can’t count days left. For a prescription with a fixed number of days, choose Add a prescription.'], { act: [ACT.meds, ACT.rx] });
    const items = cs.map(m => { const c = m.course; return m.name + ' · ' + (c.status === 'upcoming' ? 'starts ' + longD(dnOf(c.s), S.T) + ', ' + plural(c.days, 'day') + ' long' : c.status === 'done' ? 'finished on ' + longD(dnOf(c.e), S.T) : c.status === 'stopped' ? 'stopped' : 'day ' + c.day + ' of ' + c.days + ', last day ' + longD(dnOf(c.e), S.T) + ' (' + plural(Math.max(0, dnOf(c.e) - S.T), 'day') + ' to go), ' + plural(c.left, 'dose') + ' left'); });
    const m0 = cs[0], c0 = m0.course;
    const one = cs.length === 1 ? (c0.status === 'running' ? m0.name + ': today is day ' + c0.day + ' of ' + c0.days + '. The last day is ' + longD(dnOf(c0.e), S.T) + ', which is ' + (dnOf(c0.e) === S.T ? 'today' : plural(dnOf(c0.e) - S.T, 'day') + ' from now') + ', and ' + plural(c0.left, 'dose') + ' are still to take.' : c0.status === 'done' ? m0.name + ': the course finished on ' + longD(dnOf(c0.e), S.T) + '.' : c0.status === 'upcoming' ? m0.name + ': it starts on ' + longD(dnOf(c0.s), S.T) + '.' : m0.name + ' is marked as stopped.') : '';
    return mk('med-end', 'Days left in your course', one ? [one, 'These are the days and doses you entered. Please follow your doctor’s advice about when to stop.'] : ['Here is where each course stands.'], { list: one ? null : { h: 'Courses', items }, act: [ACT.meds], f: ['Did I miss any doses?', 'When is my next dose?'], memo: cs.length === 1 ? medMemo(S, m0) : null });
  }
  function medAdh(S, sel) {
    const cs = sel.list.filter(m => m.course && m.course.status !== 'upcoming'); if (!S.me.meds.length) return medList(S);
    if (!cs.length) return mk('med-adh', 'Doses taken on time', ['I can only count doses for a prescription with a first and last day. Choose Add a prescription and I will track on-time, late and missed doses for the whole course.'], { act: [ACT.rx] });
    const lines = cs.map(m => { const c = m.course, due = c.taken + c.missed + c.overdue; return m.name + ': ' + c.taken + ' of ' + due + ' doses so far taken' + (c.ontime || c.late ? ' (' + c.ontime + ' on time' + (c.late ? ', ' + c.late + ' late' : '') + ')' : '') + ', ' + c.missed + ' missed' + (c.overdue ? ', ' + c.overdue + ' overdue now' : '') + '.'; });
    return mk('med-adh', 'Doses on time', lines.length === 1 ? [lines[0]] : ['Here is how each course is going.'], { list: lines.length === 1 ? null : { h: 'So far', items: lines }, act: [ACT.meds], f: ['How many days are left in my course?', 'When is my next dose?'], memo: cs.length === 1 ? medMemo(S, cs[0]) : null, see: null });
  }
  function medDose(S, sel) {
    if (!S.me.meds.length) return medList(S);
    const items = sel.list.map(m => medLine(m, S.T) + (m.by ? ' · from ' + m.by : '') + (m.why ? ' · for ' + m.why : ''));
    return mk('med-dose', 'What you entered', ['This is exactly what you typed into the app. LuminaCycle never suggests a dose, so please check it against your prescription, and ask your doctor or pharmacist if anything is unclear.'], { list: { h: 'Your entries', items }, act: [ACT.meds], memo: sel.list.length === 1 ? medMemo(S, sel.list[0]) : null });
  }

  /* ---------- readings, weight, water ---------- */
  const VK = [['bp', /\b(bp|b p|blood pressure)\b/, 'blood pressure'], ['glu', /\b(blood sugar|sugar level|sugar|glucose)\b/, 'blood sugar'], ['pulse', /\b(pulse|heart rate|heartbeat|heart beat)\b/, 'pulse'], ['spo2', /\b(spo2|spo 2|oxygen|saturation)\b/, 'oxygen level'], ['temp', /\b(temperature|temp)\b/, 'temperature']];
  const VERYHIGH = { lv: 'now', t: ['A very high reading with chest pain, shortness of breath, back pain, numbness, weakness, a change in vision or trouble speaking: call 112 now', 'A very high reading without symptoms: contact your doctor right away'] };
  function vitAns(S, k, label) {
    const v = S.me.vit[k], T = S.T, m = S.m, day = parseDay(m, T);
    if (!v || !v.rows.length) return nodata('vit-' + k, cap(label), 'You have not logged any ' + label + ' readings yet.', 'Tap + at the bottom, then add a reading under Readings.', [ACT.log]);
    const mkv = (title, t, o) => mk('vit-' + k, title, t, Object.assign({ act: [ACT.read], f: k === 'bp' ? ['What do my blood pressure numbers mean?'] : [] }, o || {}));
    const lastTxt = r => r.txt + ' on ' + longD(dnOf(r.d), T) + (r.t ? ' at ' + t12(r.t) : '') + ' (' + agoTxt(dnOf(r.d), T) + ')';
    const vh = rows => k === 'bp' && rows.some(r => r.vh) ? { see: VERYHIGH, help: [H.HELP.em] } : {};
    if (/\b(average|avg|mean)\b/.test(m)) {
      const w = /\b(week|7 days)\b/.test(m) ? 7 : 30, n = w === 7 ? v.n7 : v.n30, a = w === 7 ? v.avg7 : v.avg30;
      if (!n || !a) return mkv('Average ' + label, ['You have no ' + label + ' readings in the last ' + w + ' days. Your last one was ' + lastTxt(v.rows[0]) + '.']);
      return mkv('Average ' + label, ['Your average ' + label + ' over the last ' + w + ' days is ' + a + ', from ' + plural(n, 'reading') + '.']);
    }
    if (/\b(highest|max|maximum|peak|worst)\b/.test(m) && v.hi) return mkv('Highest ' + label, ['Your highest ' + label + ' in the last 30 days was ' + lastTxt(v.hi) + '.'], vh([v.hi]));
    if (/\b(lowest|min|minimum)\b/.test(m) && v.lo) return mkv('Lowest ' + label, ['Your lowest ' + label + ' in the last 30 days was ' + lastTxt(v.lo) + '.']);
    if (/\bhow many\b/.test(m)) return mkv('Readings logged', ['You logged ' + plural(v.n7, 'reading') + ' in the last 7 days and ' + plural(v.n30, 'reading') + ' in the last 30 days.']);
    if (day != null) {
      const rows = v.rows.filter(r => dnOf(r.d) === day);
      if (rows.length) return mkv(cap(label) + ' on ' + shortD(day), [rows.length === 1 ? 'On ' + longD(day, T) + ' you logged ' + rows[0].txt + (rows[0].t ? ' at ' + t12(rows[0].t) : '') + '.' : 'On ' + longD(day, T) + ' you logged ' + plural(rows.length, 'reading') + '.'], Object.assign({ list: rows.length > 1 ? { h: longD(day, T), items: rows.map(r => r.txt + (r.t ? ' · ' + t12(r.t) : '')) } : null }, vh(rows)));
      return mkv(cap(label), ['I can’t see a ' + label + ' reading on ' + longD(day, T) + '. Your last one was ' + lastTxt(v.rows[0]) + '.']);
    }
    const t = ['Your last ' + label + ' reading was ' + lastTxt(v.rows[0]) + '.'];
    if (v.n30 > 1 && v.avg30) t.push('Average over the last 30 days: ' + v.avg30 + ', from ' + plural(v.n30, 'reading') + '.');
    return mkv('Your last ' + label, t, vh([v.rows[0]]));
  }
  function wtAns(S, change) {
    const w = S.me.wt, T = S.T; if (!w || !w.rows.length) return nodata('wt', 'Your weight', 'You have not logged your weight yet.', 'Add it in the daily log (tap + at the bottom) under Body, or under More → My details & body.', [ACT.log, ACT.body]);
    const day = parseDay(S.m, T), numbersOnly = !S.adult || S.ctx.stage === 'preg' || S.ctx.stage === 'pp' || S.ctx.stage === 'postpartum';
    if (day != null && !change) { const r = w.rows.find(x => dnOf(x.d) === day); return r ? mk('wt', 'Your weight', ['On ' + longD(day, T) + ' you logged ' + r.txt + '.'], { act: [ACT.body] }) : mk('wt', 'Your weight', ['I can’t see a weight on ' + longD(day, T) + '. Your last logged weight was ' + w.rows[0].txt + ' on ' + longD(dnOf(w.rows[0].d), T) + '.'], { act: [ACT.body] }); }
    const a = w.rows[0], b = w.rows[1];
    if (change && b) {
      const t = ['Your last two logged weights: ' + a.txt + ' on ' + longD(dnOf(a.d), T) + ', and ' + b.txt + ' on ' + longD(dnOf(b.d), T) + '.'];
      if (!numbersOnly && a.v != null && b.v != null) { const df = r1(a.v - b.v); t.push(df === 0 ? 'That is no change.' : 'That is ' + (df > 0 ? 'up ' : 'down ') + Math.abs(df) + ' ' + w.u + ' over ' + plural(dnOf(a.d) - dnOf(b.d), 'day') + '.'); }
      return mk('wt', 'Your weight', t, { act: [ACT.body] });
    }
    return mk('wt', 'Your last weight', ['Your last logged weight is ' + a.txt + ', on ' + longD(dnOf(a.d), T) + ' (' + agoTxt(dnOf(a.d), T) + ').'], { act: [ACT.body], f: S.adult && !numbersOnly ? ['Have I gained or lost weight?'] : [] });
  }
  function htAns(S) { const h = S.me.ht || S.me.about.ht; return h ? mk('ht', 'Your height', ['You saved your height as ' + h + '.'], { act: [ACT.body] }) : nodata('ht', 'Your height', 'You have not saved your height yet.', 'Add it under More → My details & body → About me.', [ACT.body]); }
  function bmiAns(S) {
    const b = S.me.bmi; if (!b) return nodata('bmi', 'Your BMI', 'I can’t work out your BMI yet.', 'I need your height (under About me) and a logged weight.', [ACT.body]);
    const t = ['From your last logged weight and your height, your BMI is ' + b.v.toFixed(1) + '.'];
    if (b.cat) t.push('On the ' + (b.scale || 'WHO') + ' cut-offs that falls in the “' + b.cat.toLowerCase() + '” group. BMI is a screening number, not a diagnosis, and it does not describe your health on its own.');
    return mk('bmi', 'Your BMI', t, { act: [ACT.body] });
  }
  function waterAns(S) {
    const w = S.me.water; if (!w || !w.ml) return mk('water', 'Water today', ['You have not logged any water today.' + (w && w.goal ? ' Your goal is ' + w.goal + ' ml.' : '')], { act: [ACT.log] });
    return mk('water', 'Water today', ['You have logged ' + w.ml + ' ml of water today' + (w.goal ? ', ' + Math.min(100, Math.round(100 * w.ml / w.goal)) + '% of your goal of ' + w.goal + ' ml' : '') + '.'], { act: [ACT.log] });
  }

  /* ---------- symptoms, a day’s log, labs, profile ---------- */
  const SYN = { tired: 'fatigue', tiredness: 'fatigue', exhausted: 'fatigue', exhaustion: 'fatigue', pimples: 'acne', pimple: 'acne', migraine: 'headache', migraines: 'headache', giddiness: 'dizziness', vomiting: 'nausea', diarrhoea: 'loose', diarrhea: 'loose', flush: 'flashes', flushes: 'flashes', anxious: 'anxiety', moody: 'mood' };
  function symMatch(S) {
    const qs = S.n.split(' ').map(w => SYN[w] || w); let best = null;
    S.me.symLast.forEach(([label, d]) => {
      const ws = label.toLowerCase().replace(/[^a-z ]/g, ' ').split(' ').filter(w => w.length >= 3 && !/^(not|and|the|period)$/.test(w));
      const hit = ws.filter(w => qs.some(q => q.length >= 4 && (q.startsWith(w.slice(0, 5)) || w.startsWith(q.slice(0, 5)))));
      if (!hit.length) return; const sc = hit.length * 10 - ws.length;
      if (!best || sc > best.sc || (sc === best.sc && d > best.d)) best = { sc, label, d };
    });
    return best;
  }
  function symLast(S) {
    const b = symMatch(S), T = S.T;
    if (!b) return mk('sym-last', 'Symptoms', ['I can’t find that symptom in your logs from the past year. If you want to track it, tap + at the bottom and choose it under Symptoms.'], { act: [ACT.log] });
    const d = dnOf(b.d); return mk('sym-last', 'Last time: ' + b.label.toLowerCase(), ['You last logged ' + b.label.toLowerCase() + ' on ' + longD(d, T) + ' (' + agoTxt(d, T) + ').'], { f: ['What symptoms do I log most?'] });
  }
  function symTop(S) {
    const s = S.ctx.sym; if (!s || !s.length) return nodata('sym-top', 'Your symptoms', 'You have not logged any symptoms in the last 60 days.', 'Tap + at the bottom and choose what you feel under Symptoms.', [ACT.log]);
    return mk('sym-top', 'Your most logged symptoms', ['In the last 60 days you logged these most often.'], { list: { h: 'Last 60 days', items: s.slice(0, 6).map(x => x.label + ' · ' + plural(x.n, 'day')) }, f: ['When did I last have a headache?'] });
  }
  function dayAns(S, day) {
    const d = S.me.days.find(x => dnOf(x.d) === day), T = S.T;
    if (!d) return mk('log-day', 'Your log', ['I can’t see anything logged for ' + longD(day, T) + '. I look back about 6 weeks here. Open the Calendar and tap a day to see older logs.'], { act: [ACT.log] });
    const it = []; if (d.fl) it.push('Flow: ' + d.fl.toLowerCase()); if (d.sym.length) it.push('Symptoms: ' + lst(d.sym).toLowerCase()); if (d.mood.length) it.push('Mood: ' + lst(d.mood).toLowerCase()); if (d.wt) it.push('Weight: ' + d.wt); if (d.water) it.push('Water: ' + d.water + ' ml'); if (d.meds) it.push('Medicine doses ticked: ' + d.meds);
    if (!it.length) return mk('log-day', 'Your log', ['Nothing is logged for ' + longD(day, T) + '.'], { act: [ACT.log] });
    return mk('log-day', day === T ? 'Logged today' : 'Logged on ' + shortD(day), ['Here is what you logged on ' + longD(day, T) + '.'], { list: { h: longD(day, T), items: it }, act: [ACT.log] });
  }
  function labAns(S, term) {
    const L = S.ctx.labs || []; if (!L.length) return nodata('lab', 'Lab results', 'You have not added any lab results yet.', 'Scan or paste a report under More → Lab results.', [ACT.labs]);
    const w = S.n.split(' ').filter(x => x.length >= 3);
    let best = null; L.forEach(x => { const ws = x.n.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(z => z.length >= 2); const hit = ws.filter(z => w.indexOf(z) >= 0 || (z.length >= 5 && w.some(q => q.length >= 5 && q.slice(0, 5) === z.slice(0, 5)))).length; if (hit && (!best || hit > best.h)) best = { h: hit, x }; });
    if (term && !best) return mk('lab', 'Lab results', ['I can’t find that test in the results you added. Your results are listed under More → Lab results.'], { act: [ACT.labs] });
    const flag = f => f === 'below' ? ', below the range printed on your report' : f === 'above' ? ', above the range printed on your report' : f === 'within' ? ', within the range printed on your report' : '';
    const one = x => x.n + ': ' + (x.c || '') + x.v + (x.u ? ' ' + x.u : '') + (x.d ? ' on ' + shortD(dnOf(x.d)) : '') + flag(x.f);
    if (best) return mk('lab', 'Your ' + best.x.n + ' result', ['Your latest result: ' + one(best.x) + '.', 'I compare results only with the range printed on your own report, and I can’t say what a result means for you. Your doctor can.'], { act: [ACT.labs] });
    return mk('lab', 'Your latest lab results', ['These are your most recent results, compared only with the range printed on each report. I can’t say what they mean for you. Your doctor can.'], { list: { h: 'Latest results', items: L.slice(0, 8).map(one) }, act: [ACT.labs] });
  }
  function aboutAns(S, what) {
    const a = S.me.about, c = S.ctx;
    const row = { age: c.age != null ? ['Your age', 'You are ' + c.age + ' years old, from the age or birth date you saved under About me.'] : null, blood: a.blood ? ['Your blood group', 'You saved your blood group as ' + a.blood + '.'] : null, allergies: a.allergies ? ['Your allergies', 'You saved these allergies: ' + a.allergies + '.'] : null, ec: a.ec ? ['Your emergency contact', 'Your emergency contact is ' + a.ec + '.'] : null, doctor: a.doctor ? ['Your doctor', 'You saved your doctor as ' + a.doctor + '.'] : null, name: S.me.name ? ['Your name', 'Your profile name is ' + S.me.name + '.'] : null }[what];
    if (!row) { const lab = { age: 'your age', blood: 'your blood group', allergies: 'your allergies', ec: 'an emergency contact', doctor: 'your doctor', name: 'your name' }[what]; return nodata('about-' + what, 'Not saved yet', 'You have not saved ' + lab + ' yet.', 'Add it under More → My details & body → About me.', [ACT.body]); }
    return mk('about-' + what, row[0], [row[1]], { act: [ACT.body] });
  }

  /* ---------- how to use the app ---------- */
  const HELPS = [
    [/\b(log|add|record|enter|mark|note|track)\b.*\b(period|flow|bleeding)\b|\bperiod\b.*\b(log|add|record|enter)\b/, 'Log a period', ['Tap the + button at the bottom to open today’s log, then choose your flow under Period flow. The first day with flow is counted as the start of the period.', 'To log an earlier day, open the Calendar tab and tap that day.'], [ACT.log]],
    [/\b(add|enter|set up|setup|create|new)\b.*\b(prescription|course)\b|\b(prescription|course)\b.*\b(add|enter|set up|setup)\b/, 'Add a prescription', ['Open More → My medicines → Add a prescription. Type exactly what your doctor wrote: the medicine, how many times a day and for how many days. Then tick each dose on the Today tab.', 'I will show whether each dose was on time, late or missed for the whole course.'], [ACT.rx, ACT.meds]],
    [/\b(add|enter|set up|setup|create|new|track)\b.*\b(medicine|medication|tablet|pill)\b|\b(medicine|medication|tablet|pill)\b.*\b(add|enter|set up|setup)\b/, 'Add a medicine', ['Open More → My medicines and add it there. For a doctor’s prescription with a fixed number of days, choose Add a prescription instead.'], [ACT.meds, ACT.rx]],
    [/\b(add|enter|log|record|save)\b.*\b(bp|blood pressure|sugar|glucose|pulse|oxygen|temperature|reading|readings)\b/, 'Add a reading', ['Tap + at the bottom to open today’s log, then add a reading under Readings. You can see them all later under More → My readings.'], [ACT.log, ACT.read]],
    [/\b(export|download|share|print)\b.*\b(readings?|report|data|pdf|doctor|csv)\b|\b(readings?|report)\b.*\b(export|download|share|print|pdf)\b/, 'Export for your doctor', ['For your readings: More → My readings → Export. For the cycle and health summary: More → Cycle & health report. Both are files made on this phone, and you choose where to send them.'], [ACT.read]],
    [/\b(backup|back up|restore|import|transfer|new phone|move my data|save my data)\b/, 'Back up or restore', ['Open More → Data & backup. Export a backup file and keep it somewhere safe, for example in your email or a cloud drive you trust. To restore on this or a new phone, open the same page and import the file.'], [ACT.data]],
    [/\b(delete|erase|wipe|remove|clear)\b.*\b(data|everything|account|profile|all)\b/, 'Erase your data', ['Open More → Privacy & security → Erase everything. It deletes every profile on this phone and can’t be undone, so export a backup first if you might want it back.'], [ACT.privacy, ACT.data]],
    [/\b(change|switch|set)\b.*\b(language|hindi|marathi|english)\b|\blanguage\b/, 'Change the language', ['Open More → Language & region. You can pick English, Hindi or Marathi and your country. Lumi’s answers stay in English.'], [ACT.lang]],
    [/\b(alarm|alarms|reminder|reminders|notification|notifications|remind me)\b/, 'Alarms and reminders', ['Open More → Alarms to make phone alarms for medicines, water and readings. More → Reminders has the in-app reminders.'], [ACT.alarms]],
    [/\b(lock|pin|passcode|password|passphrase|fingerprint|encrypt\w*|privacy|private|hide)\b/, 'Lock and privacy', ['Open More → Privacy & security. There you can set an app lock, encrypt your data with a passphrase and turn on discreet mode. Your data stays on this phone.'], [ACT.privacy]],
    [/\b(install|home screen|add to home|app icon)\b/, 'Install the app', ['Open More → Install app. If you don’t see it, use your browser menu and choose Add to Home screen.']],
    [/\b(units?|kg|lbs?|pounds?|fahrenheit|celsius|inches|centimet\w+)\b.*\b(change|switch|set|use)\b|\b(change|switch|set)\b.*\b(units?|kg|lbs?|fahrenheit|celsius)\b/, 'Change units', ['Open More → Appearance and choose kg or lb, °C or °F, and cm or inches.']],
    [/\b(add|scan|upload|paste|enter)\b.*\b(lab|report|test result|blood test)\b/, 'Add a lab report', ['Open More → Lab results and choose Scan or paste a report. I compare each value only with the range printed on your own report.'], [ACT.labs]],
    [/\b(add|set|save|enter|change|edit|update)\b.*\b(age|height|blood group|allergies|doctor|emergency contact|birthday|date of birth|weight)\b/, 'Edit your details', ['Open More → My details & body. Age, height, blood group, allergies, doctor and emergency contact are under About me. Weight and measurements are on the same page.'], [ACT.body]],
    [/\b(switch|add|another|new|second)\b.*\b(profile|person|family)\b/, 'Profiles', ['Open More and tap your name at the top to switch or add a profile. Each profile keeps its own logs.']]
  ];
  function helpAns(S) {
    for (const [re, title, steps, act] of HELPS) if (re.test(S.m)) return mk('help', title, steps, { act: act || [] });
    return null;
  }
  function whatCan(S) {
    return mk('help-what', 'What I can do', ['I answer from two places: your own logs on this phone, and reviewed women’s-health information with its sources. I am not a doctor, and I can’t diagnose.'], {
      list: { h: 'Try asking', items: ['When was my last period?', 'When is my next period?', 'Did I take my medicines today?', 'How many days are left in my course?', 'What was my last blood pressure?', 'What is PCOS? Or endometriosis, pregnancy, menopause, contraception…'] }, f: ['When was my last period?', 'Did I take my medicines today?', 'What is PCOS?']
    });
  }
  function summaryAns(S) {
    const me = S.me, c = S.ctx, y = c.cyc, T = S.T, items = [];
    if (me.periods[0]) items.push('Last period: started ' + longD(dnOf(me.periods[0].s), T) + ' (' + agoTxt(dnOf(me.periods[0].s), T) + ')');
    if (y && y.expected && c.stage !== 'preg' && c.stage !== 'meno') items.push('Next period: around ' + shortD(dnOf(y.expected)) + (y.daysLate > 0 ? ', ' + plural(y.daysLate, 'day') + ' later than expected' : ' (' + agoTxt(dnOf(y.expected), T) + ')'));
    if (y && y.avg) items.push('Cycle length: about ' + Math.round(y.avg) + ' days');
    if (c.preg && c.preg.w != null) items.push('Pregnancy: ' + c.preg.w + ' weeks' + (c.preg.d ? ' ' + c.preg.d + ' days' : ''));
    const ms = me.meds.filter(m => m.slots.length); if (ms.length) { let p = 0, d = 0; ms.forEach(m => m.slots.forEach(s => { p++; if (DONE[s.s]) d++; })); items.push('Medicines today: ' + d + ' of ' + p + ' doses ticked'); }
    ['bp', 'glu', 'pulse'].forEach(k => { const v = me.vit[k]; if (v && v.rows[0]) items.push('Last ' + { bp: 'blood pressure', glu: 'blood sugar', pulse: 'pulse' }[k] + ': ' + v.rows[0].txt + ' (' + agoTxt(dnOf(v.rows[0].d), T) + ')'); });
    if (me.wt && me.wt.rows[0]) items.push('Last weight: ' + me.wt.rows[0].txt + ' (' + shortD(dnOf(me.wt.rows[0].d)) + ')');
    if (!items.length) return nodata('summary', 'Your summary', 'There is nothing logged yet that I can summarise.', 'Tap + at the bottom to log a few days and I will show your pattern here.', [ACT.log]);
    return mk('summary', 'Where things stand', ['Here is a quick look at what you have logged.'], { list: { h: 'Your logs', items }, f: ['What symptoms do I log most?', 'Are my periods regular?'] });
  }

  /* ---------- the one entry point ---------- */
  const EVAL = /\b(normal|abnormal|ok|okay|fine|healthy|unhealthy|good|bad|safe|unsafe|worry|worried|worrying|dangerous|serious|should|why|cause|causes|caused|treat|treatment|cure|mean|means|reason|problem|wrong|concern|risk|risky|natural|common|usual|enough)\b/;
  const CTXW = /\b(after|stop|stopping|stopped|quit|delivery|birth|baby|breastfeeding|abortion|miscarriage|surgery|pill|pills|injection|iud|implant|menopause|marriage|exercise|diet|stress|travel|test)\b/;
  const CHANGE = /\b(double|increase|reduce|lower|change|switch|stop|quit|skip|forgot|forget|with|together|along|safe|safely|while|during|alcohol|pregnan\w*|breastfeed\w*|should|can i|could i|may i|overdose|extra|more than)\b/;

  function answer(n, raw, ctx, helpers, tier) {
    H = helpers;
    if (!ctx.me && (ctx.cyc || (ctx.meds && ctx.meds.length) || ctx.bp)) return null; /* older context shape: the reviewed personal answers handle it */
    const T = dnOf(ctx.today); if (!isNum(T)) return null;
    const m = fixWords(hm(n), H.lev).replace(/\b(periods?|it|they|that|cycles?|me) last\b/g, '$1 lasts'), W = m ? m.split(' ').length : 0; if (!m) return null;
    const S = { n: hm(n), raw, m, T, ctx, me: ctx.me || EMPTY, memo: ctx.memo || null, tier, adult: tier === 'adult' };
    const me_ = /\b(my|me|i|mine|im|ive|myself)\b/.test(m), per = /\bperiods?\b/.test(m) && !/\bperiods? (pain|pains|cramps?|poverty|products?|leave)\b/.test(m), cyc = /\bcycles?\b/.test(m);
    const ev = EVAL.test(m), dateQ = /\b(when|date|what day|which day|since|ago)\b/.test(m), fut = /\b(will|next|upcoming|due|expected|coming|going to)\b/.test(m), ctxw = CTXW.test(m);
    const lastW = /\b(last|latest|previous|recent|most recent)\b/.test(m), numLast = /\b(\d+|two|three|four|five|six) (last |past |recent |previous )?periods\b|\b(last|past|recent|previous) (\d+|two|three|four|five|six) periods\b/.exec(m);

    /* 1 follow-ups to the last data answer: “and the one before?”, “how long did it last?” */
    if (S.memo && W <= 8 && !per && !cyc) {
      if (S.memo.e === 'period') {
        if (/\b(before|previous|earlier|prior|older)\b/.test(m)) return pLast(S, Math.min(11, S.memo.i + 1), true);
        if (/\b(how long|how many days|length|duration|lasted|lasts)\b/.test(m)) return pLen(S, S.memo.i);
        if (/\b(end|ended|finish|finished|stop|stopped|over)\b/.test(m)) return pLast(S, S.memo.i, true, 'end');
        if (/\b(heavy|flow|heaviest)\b/.test(m)) return pFlow(S, S.memo.i);
        if (/\b(after|following)\b/.test(m) && S.memo.i > 0) return pLast(S, S.memo.i - 1, true);
        if (/\bnext\b/.test(m)) return pNext(S);
      }
    }
    if (S.memo && S.memo.e === 'med' && W <= 8 && S.me.meds[S.memo.i]) {
      const sel = { list: [S.me.meds[S.memo.i]], named: true };
      if (/\b(left|remaining|end|ends|finish|finishes|days)\b/.test(m)) return medEnd(S, sel);
      if (/\b(dose|how often|times|what time)\b/.test(m) && !CHANGE.test(m)) return medDose(S, sel);
      if (/\b(miss|missed|late|on time)\b/.test(m)) return medAdh(S, sel);
      if (/\b(next|today)\b/.test(m)) return /\bnext\b/.test(m) ? medNext(S, sel) : medToday(S, sel);
    }

    /* 2 what can you do / today */
    if (/^(what can (you|u) (do|help( me)? with)|how can you help( me)?|what do you do|what can i ask( you| lumi)?|help|help me|help menu|examples?|what all can you do|capabilities)$/.test(m)) return whatCan(S);
    if (/^(whats|what is|tell me) (the |todays? )?(date|day)( today| now)?$|^what day is it( today)?$|^(todays?|today s) date$/.test(m)) return mk('today', 'Today', ['Today is ' + longD(T, T) + ' ' + isoOf(T).slice(0, 4) + '.']);

    /* 2b how to use the app (checked early: “how do I set an alarm for my tablets” is about the app) */
    if (/\b(how (do|can|to|should)|where (do|can|is|are)|steps|way to)\b|\bhelp me\b|\bhow to\b/.test(m) || (W <= 6 && /\b(export|backup|language|alarms?|reminders?|install)\b/.test(m))) { const h = helpAns(S); if (h) return h; }

    /* 3 periods and the cycle */
    if ((per || cyc) && !ctxw) {
      const lastAdj = /\b(last|latest|previous|recent|next|upcoming|current)\b periods?\b/.test(m), prevW = /\b(previous|prev|before that|one before|second last|2nd last)\b/.test(m), askV = /\b(show|tell|give|see|display|find|check)\b/.test(m), mine = me_ || lastAdj || W <= 4 || prevW;
      if (mine && !(ev && !dateQ && !/\b(regular|irregular)\b/.test(m))) {
        if (per && /\b(how many days|how long|how soon|days)\b/.test(m) && /\b(until|till|before|left|to go|away|more|remaining|soon)\b/.test(m) && fut) return pNext(S);
        if (per && /\b(how many days|how long|days) (since|ago)\b|\bdays since\b|\bsince (my|the) (last|previous) period\b/.test(m)) return pSince(S);
        if (per && (numLast || /\b(history|all my periods|list of my periods|show (me )?(my )?periods|my periods list)\b/.test(m))) { const k = numLast ? nOf(numLast[1] || numLast[4]) : 6; return pHist(S, Math.min(12, k || 3)); }
        if (per && /\b(how long|how many days|length|lasted|lasts|duration)\b/.test(m) && !fut && !cyc && !/\b(between|since|ago)\b/.test(m)) { const prev = /\b(previous|before)\b/.test(m); return pLen(S, prev ? 1 : 0, /\b(usually|average|avg|normally|typically|generally|on average|do my|does my)\b/.test(m) && !lastW); }
        if (cyc && /\b(how long|length|how many days|average|avg|between)\b/.test(m) && !/\bday\b/.test(m.replace(/how many days|days/g, ''))) return cLen(S);
        if (per && /\b(how many periods|number of periods)\b/.test(m) && /\b(logged|recorded|have i|do i have|so far|entered)\b/.test(m)) return mk('p-count', 'Periods logged', ['You have ' + plural(S.me.nPeriods || S.me.periods.length, 'period') + ' logged.' + (S.me.nPeriods < 3 ? ' With 3 or more, I can describe your pattern better.' : '')], { f: ['Are my periods regular?', 'Show my last 3 periods'] });
        if ((per || cyc) && /\b(regular|irregular)\b/.test(m) && me_ && !/\b(why|cause|causes|treat|cure|reason|how to|how do)\b/.test(m)) { const b = H.PERS.regular(ctx); return mk('p-reg', 'Is your cycle regular?', b, { f: ['When is my next period?', 'How long is my cycle?'] }); }
        if (per && /\b(late|delayed|delay|overdue|missed)\b/.test(m) && /^(is|am|are|how|has|have|did|do|kya)\b|\b(is|am|are|kya)\b/.test(m) && W <= 9 && !/\b\d+ (days?|weeks?)\b|\b(late by|late for|what to do|what should)\b/.test(m)) return pLate(S);
        if (per && /\b(am i (on|having|bleeding|in)|is my period (on|going|here|started|over|finished|ended)|has my period (started|begun|ended|finished|stopped)|did my period (start|end) yet)\b/.test(m)) return pNow(S);
        if (per && /\b(how heavy|heaviest|flow)\b/.test(m) && (lastW || /\bmy\b/.test(m)) && !/\b(heavy periods?|heavy bleeding)\b/.test(m)) return pFlow(S, /\b(previous|before)\b/.test(m) ? 1 : 0);
        if (per && fut && (dateQ || askV || /\b(what|which|how)\b/.test(m) || W <= 4) && !lastW) return pNext(S);
        if (per && /\bnext\b/.test(m) && W <= 5) return pNext(S);
        if (per && /\b(end|ended|finish|finished|stop|stopped)\b/.test(m) && dateQ && !fut) return pLast(S, /\b(previous|before)\b/.test(m) ? 1 : 0, false, 'end');
        if (per && (lastW || prevW || /\b(start|started|began|begin|came|got)\b/.test(m)) && (dateQ || askV || W <= 4 || /\b(what|which)\b/.test(m)) && !fut) return pLast(S, prevW ? 1 : 0, false);
        if (per && W <= 3 && /\b(date|dates)\b/.test(m)) return pLast(S, 0);
        if (cyc && /\b(which|what) day\b|\bcycle day\b|\bday of my cycle\b|\b(what|which) phase\b|\bphase (am i|of my)\b/.test(m)) return cNow(S);
        if (!per && /\b(what|which) phase\b/.test(m)) return cNow(S);
      }
    }
    if (!ctxw && /\b(ovulation|ovulate|ovulating|ovulated|fertile|fertility window)\b/.test(m) && (me_ || /\b(when|date)\b/.test(m)) && !(ev && !dateQ) && /\b(when|date|am i|today|now|window|my|next|day)\b/.test(m) && !/\b(how (do|to|can)|what is|what are|signs?|symptoms?|pain|test)\b/.test(m)) return ovWhen(S);
    if (!per && (/\b(which|what) (day|phase|stage)\b.*\b(my )?cycle\b|\bcycle day\b|\bwhat day of my cycle\b|\bwhere am i in my cycle\b/.test(m) || (me_ && /\b(which|what) (cycle )?phase\b|\bphase am i\b/.test(m)))) return cNow(S);
    if (/\b(weeks pregnant|how far along|due date|trimester|delivery date|edd|baby due)\b/.test(m) && me_ && !ev) return pregAns(S);
    if (/\b(week|weeks) (of )?pregnan\w*\b|\bhow many weeks\b.*\bpregnan\w*\b/.test(m) && me_ && !ev) return pregAns(S);

    /* 4 medicines and prescriptions */
    const sel = pickMeds(S), medW = /\b(medicines?|medication|medications|tablets?|pills?|capsules?|antibiotics?|prescriptions?|syrups?|course|dose|doses|dosage)\b/.test(m);
    if ((medW || sel.named) && (me_ || sel.named || /\b(prescription|course)\b/.test(m)) && !ctxw) {
      const tdy = /\b(today|todays|now|tonight|pending|due)\b/.test(m), dayN = parseDay(m, T);
      if (/\b(what|which)\b.*\b(dose|dosage|strength)\b.*\b(my|i|am)\b|\bmy (dose|doses|dosage|prescribed dose|strength)\b|\bwhat dose (am i|did i|have i|do i)\b|\bhow (much|many|often)\b.*\b(do|am|did) i (take|taking|have|having|on)\b|\bhow many times\b.*\bi\b.*\b(take|taking)\b|\bwhat time\b.*\b(do i take|did i set)\b/.test(m) && !CHANGE.test(m.replace(/\bmy dose\b/, ''))) return medDose(S, sel);
      if (/\b(next|upcoming)\b.*\b(dose|doses|medicine|tablet|pill|one)\b|\bwhat time\b.*\b(next|medicine|tablet|dose)\b|\bwhen (is|do i|should i)\b.*\b(next|take|dose)\b|\bnext dose\b/.test(m) && !/\bshould i\b/.test(m)) return medNext(S, sel);
      if (/\b(left|remaining|more days|days to go|to go|finish|finishes|finished|end|ends|ending|over|complete|completes|last day|until|till|how long)\b/.test(m) && (sel.named || /\b(course|prescription|antibiotics?|medicine|medicines|medication|tablets?|pills?|it|dose)\b/.test(m)) && !/\b(did|have) i\b.*\b(take|taken)\b/.test(m) && !/\bhow long (does|do|can|should)\b/.test(m)) return medEnd(S, sel);
      if (/\b(miss|missed|forgot|forget|skipped|late|on time|ontime|timely|adherence|regularly|how am i doing|doing)\b/.test(m) && !/\b(what (to|should)|if i|can i|should i)\b/.test(m)) return medAdh(S, sel);
      if ((/\b(did i|have i|had i|taken|took|take|taking|pending|left|due|remaining|which|what)\b/.test(m) && (tdy || dayN != null)) || /\b(did i|have i)\b.*\b(take|taken|took)\b/.test(m) || /\bwhich (medicines?|tablets?|pills?)\b.*\b(do i|to)\b.*\b(take)\b/.test(m)) return medToday(S, sel, dayN);
      if (/\b(what|which|list|show|my)\b.*\b(medicines|medicine|tablets|pills|prescriptions?|medication|medications)\b/.test(m) && !ev) return medList(S);
    }

    const running = S.me.meds.filter(x => x.course && x.course.status === 'running');
    if (!per && !ctxw && running.length === 1 && /\bhow many days\b.*\b(left|remaining|to go)\b|\bdays (left|remaining|to go)\b/.test(m) && !/\bpregnan|\bdue date|\bperiod\b/.test(m)) return medEnd(S, { list: running, named: true });

    /* 5 readings, body, water */
    for (const [k, re, label] of VK) if (re.test(m) && (me_ || /\b(last|latest|average|avg|highest|lowest|today|yesterday|how many)\b/.test(m)) && !(ev && !/\b(what was|what is|last|latest|when)\b/.test(m)) && !/\b(sugar (in|from|free)|added sugar|sugar cravings?|craving)\b/.test(m)) {
      const bx = /\b(\d{2,3}) ?\/ ?(\d{2,3})\b/.exec(m);
      if ((bx && !(+bx[1] <= 31 && +bx[2] <= 12)) || /\bwhat (is|are) (a |the )?(normal|healthy|high|low)\b/.test(m)) break;
      return vitAns(S, k, label);
    }
    if (/\bweight\b/.test(m) && me_ && !ctxw) {
      if (/\b(gain|gained|lose|lost|loss|change|changed|difference|up|down|trend|since)\b/.test(m) && !/\b(how (to|do|can)|should)\b/.test(m)) return wtAns(S, true);
      if (/\b(what|whats|show|last|latest|current|how much|when|weigh|logged|on)\b/.test(m) && !/\b(how (to|do|can)|should|lose|reduce|loss|ideal|target|goal)\b/.test(m)) return wtAns(S, false);
    }
    if (/\b(how much do i weigh|what do i weigh)\b/.test(m)) return wtAns(S, false);
    if (/\bheight\b|\bhow tall\b/.test(m) && me_ && !ev) return htAns(S);
    if (/\b(bmi|body mass index)\b/.test(m) && me_ && S.adult && !ev && !/\b(how (to|do)|calculate)\b|\bwhat is (a |the )?(bmi|body mass index)\b/.test(m)) return bmiAns(S);
    if (/\bwater\b/.test(m) && (me_ || W <= 3) && /\b(drink|drank|drunk|had|logged|today|so far|intake|how much|goal)\b/.test(m) && !/\bwater (break|breaking|broke)\b|\bhow much water should\b/.test(m)) return waterAns(S);

    /* 6 symptoms, a day’s log, labs, profile */
    if (/\b(when|what day|which day|date|last time|how long ago|how many days ago)\b/.test(m) && /\b(last|latest|recent|previous|last time|did i)\b/.test(m) && !per && !ev && symMatch(S)) return symLast(S);
    if (/\b(what|which)\b.*\bsymptoms?\b.*\b(most|often|common|usually|mostly)\b|\bmost (logged|common|frequent) symptoms?\b|\bsymptoms? (do )?i (log|have|get) (the )?most\b/.test(m) && me_) return symTop(S);
    const dayQ = parseDay(m, T);
    if (/\b(what|show|tell|list|see)\b.*\b(did i|have i|i have|i had|i)\b.*\b(log|logged|record|recorded|enter|entered|note|noted|track)\b|\bmy log (for|on|of)\b|\bwhat (was|is) (in )?my log\b|\bwhat did i (log|enter|record)\b/.test(m) && dayQ != null) return dayAns(S, dayQ);
    if (/\b(what|show|tell)\b.*\b(did i|have i)\b.*\b(log|logged)\b/.test(m) && dayQ == null) return dayAns(S, T);
    if (/\b(lab|labs|test|tests|report|reports|result|results|hemoglobin|haemoglobin|hb|tsh|ferritin|hba1c|vitamin d|vitamin b12|b12|cholesterol|creatinine|platelets?|wbc|amh|prolactin|testosterone)\b/.test(m) && me_ && !ev && /\b(my|last|latest|recent|result|results|level|levels|value|report)\b/.test(m) && !/\b(pregnancy test|test (for|to)|how (to|do)|what is (a|an|the)? ?\w+ test)\b/.test(m)) {
      const term = /\b(hemoglobin|haemoglobin|hb|tsh|ferritin|hba1c|vitamin d|vitamin b12|b12|cholesterol|creatinine|platelets?|wbc|amh|prolactin|testosterone|thyroid|iron|calcium|urea|sugar|glucose)\b/.test(m);
      if (term || /\b(lab|labs|results?|reports?)\b/.test(m)) return labAns(S, term);
    }
    if (/\b(how old am i|my age|what is my age|how old)\b/.test(m) && me_ && !ev) return aboutAns(S, 'age');
    if (/\b(blood group|blood type)\b/.test(m) && me_ && !ev && /\b(what|my|which|saved)\b/.test(m)) return aboutAns(S, 'blood');
    if (/\ballerg\w*\b/.test(m) && me_ && /\b(what|my|which|saved|list)\b/.test(m) && !ev) return aboutAns(S, 'allergies');
    if (/\bemergency contact\b/.test(m) && me_ && !ev) return aboutAns(S, 'ec');
    if (/\b(who is my doctor|my doctor|doctors? name|which doctor)\b/.test(m) && /\b(who|what|which|name|saved)\b/.test(m) && !ev) return aboutAns(S, 'doctor');
    if (/\b(what is my name|whats my name|who am i)\b/.test(m)) return aboutAns(S, 'name');

    /* 7 a summary */
    if (/^(summary|my summary|summarise|summarize|how am i doing|my health summary|give me a summary|summary of my (data|logs|cycle|health)|what do you know about me|show me my data)$/.test(m) || /\b(summary|summarise|summarize)\b.*\b(my|me)\b.*\b(data|logs|cycle|health|periods)\b/.test(m)) return summaryAns(S);
    return null;
  }

  return { answer, clean, cleanMemo, _t: { fixWords, hm, parseDay } };
})();
