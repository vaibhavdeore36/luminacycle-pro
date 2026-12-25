/* =====================================================================
   02b · HEALTH ENGINES — age, pregnancy dates, weight-gain band, medicine schedules
   (pure, DOM-free; unit-tested in Node)
   Medical rules here follow: ACOG/WHO (trimester & dating), US IOM 2009 (weight gain).
   ===================================================================== */
/* which short-term modes make sense for each life stage */
const STAGE_MODES = { teen: ['contra', 'delay'], cycle: ['ttc', 'contra', 'delay', 'bf'], preg: ['bf'], pp: ['bf', 'contra', 'ttc'], peri: ['contra', 'ttc', 'delay'], meno: [] };
const Health = (() => {
  /* ---- age: entered once, keeps itself current; optional date of birth wins ---- */
  function yearsBetween(a, b) {               /* whole calendar years from day a to day b */
    const A = new Date(a * DAY), B = new Date(b * DAY);
    let y = B.getUTCFullYear() - A.getUTCFullYear();
    if (B.getUTCMonth() < A.getUTCMonth() || (B.getUTCMonth() === A.getUTCMonth() && B.getUTCDate() < A.getUTCDate())) y--;
    return Math.max(0, y);
  }
  function ageOf(P, T) {
    if (P.dob && validISO(P.dob)) return yearsBetween(dnOf(P.dob), T);
    if (P.age && isNum(P.age.v)) return P.age.v + (validISO(P.age.on) ? yearsBetween(dnOf(P.age.on), T) : 0);
    return null;
  }
  /* tags describing "who she is right now" — used to decide which fields, tips and guides to show */
  function tagsOf(P, T) {
    const t = new Set([P.stage || 'cycle']);
    Object.keys(P.modes || {}).forEach(m => t.add(m));
    (P.conds || []).forEach(c => t.add(c));
    if (P.stage === 'pp' && P.modes && P.modes.bf) t.add('bf');
    const a = ageOf(P, T); if (a != null && a < 20 && t.has('cycle')) t.add('teen');
    if (P.stage === 'preg') { const g = Preg.ga(P.preg, T); if (g) t.add('tri' + g.tri); }
    return t;
  }

  const Preg = {
    /* expected due date (day number) from LMP (+280 days, Naegele) or a given EDD (e.g. from a dating scan) */
    edd(pg) {
      if (!pg) return NaN;
      if (pg.m !== 'lmp' && validISO(pg.edd)) return dnOf(pg.edd);       /* a given due date (scan, IVF, conception date) wins */
      if (validISO(pg.lmp)) return dnOf(pg.lmp) + 280;
      return validISO(pg.edd) ? dnOf(pg.edd) : NaN;
    },
    /* gestational age on day T. trimester: 1 = to 13w6d, 2 = 14w0d–27w6d, 3 = 28w+ */
    ga(pg, T) {
      const e = Preg.edd(pg); if (!isFinite(e)) return null;
      const days = 280 - (e - T), w = Math.floor(days / 7);
      return { days, w, d: days - w * 7, edd: e, left: e - T, tri: days < 98 ? 1 : days < 196 ? 2 : 3, term: days >= 259, over: days > 294 };
    },
    bmi(kg, cm) { return kg > 0 && cm > 0 ? kg / ((cm / 100) ** 2) : NaN; },
    /* recommended total gain by pre-pregnancy BMI (US Institute of Medicine 2009, single baby) */
    wgRange(bmi) {
      if (!isFinite(bmi)) return null;
      if (bmi < 18.5) return { cat: 'under', lo: 12.5, hi: 18 };
      if (bmi < 25) return { cat: 'normal', lo: 11.5, hi: 16 };
      if (bmi < 30) return { cat: 'over', lo: 7, hi: 11.5 };
      return { cat: 'obese', lo: 5, hi: 9 };
    },
    /* expected gain band at gestational week w: 0.5–2 kg in the first trimester, then a straight line to the total range at 40 weeks */
    wgBand(bmi, w) {
      const r = Preg.wgRange(bmi); if (!r) return null;
      const f = Math.max(0, Math.min(1, (w - 13) / 27));
      if (w <= 13) { const q = Math.max(0, w) / 13; return { lo: +(0.5 * q).toFixed(1), hi: +(2 * q).toFixed(1), total: r }; }
      return { lo: +(0.5 + (r.lo - 0.5) * f).toFixed(1), hi: +(2 + (r.hi - 2) * f).toFixed(1), total: r };
    },
    /* days since delivery */
    ppDays(pp, T) { return pp && validISO(pp.date) ? T - dnOf(pp.date) : null; }
  };

  /* ---- medicines: when is something due, how many doses, how well was it taken ---- */
  const Meds = {
    perDay: m => (FQ[m.fr] || FQ.od).n,
    times: m => (m.times && m.times.length ? m.times : (FQ[m.fr] || FQ.od).t),
    /* is this medicine scheduled on day d (day number)? placebo / break days of a pill pack are not "due" */
    onDay(m, d) {
      if (m.active === false) return false;
      const s = m.start && validISO(m.start) ? dnOf(m.start) : null, e = m.end && validISO(m.end) ? dnOf(m.end) : Infinity;
      if ((s != null && d < s) || d > e) return false;
      const f = FQ[m.fr] || FQ.od; if (f.n === 0) return false;
      const base = s != null ? s : 0;
      if (m.fr === 'alt') return (d - base) % 2 === 0;
      if (m.fr === 'w1') return (d - base) % 7 === 0;
      if (m.fr === 'q3m') return (d - base) % 84 === 0;
      if (m.fr === 'm1') return new Date(d * DAY).getUTCDate() === new Date(base * DAY).getUTCDate();
      if (f.pack) { const pk = m.pk && validISO(m.pk) ? dnOf(m.pk) : base, cyc = f.pack[0] + f.pack[1], i = (((d - pk) % cyc) + cyc) % cyc; return i < f.pack[0]; }
      return true;
    },
    /* position inside a pill pack: {day, len, active, left} */
    pack(m, d) {
      const f = FQ[m.fr]; if (!f || !f.pack) return null;
      const s = m.start && validISO(m.start) ? dnOf(m.start) : 0, pk = m.pk && validISO(m.pk) ? dnOf(m.pk) : s, cyc = f.pack[0] + f.pack[1], i = (((d - pk) % cyc) + cyc) % cyc;
      return { day: i + 1, len: cyc, active: i < f.pack[0], left: i < f.pack[0] ? f.pack[0] - i : cyc - i };
    },
    taken: (P, iso, id) => { const dl = P.days[iso]; return dl && dl.meds && dl.meds[id] ? dl.meds[id] : 0; },
    /* list of {m, n (doses due), got (doses logged)} for day d */
    dueOn(P, d) {
      const iso = isoOf(d), out = [];
      P.meds.forEach(m => { if (Meds.onDay(m, d)) out.push({ m, n: Meds.perDay(m), got: Meds.taken(P, iso, m.id) }); });
      return out;
    },
    /* adherence over day numbers [d0, d1]; only days up to `T` count */
    adherence(P, d0, d1, T, id) {
      let exp = 0, got = 0;
      for (let d = d0; d <= Math.min(d1, T); d++) Meds.dueOn(P, d).forEach(x => { if (id && x.m.id !== id) return; exp += x.n; got += Math.min(x.n, x.got); });
      return { exp, got, pct: exp ? Math.round(100 * got / exp) : null };
    },
    isActive(m, T) { if (m.active === false) return false; const e = m.end && validISO(m.end) ? dnOf(m.end) : Infinity, s = m.start && validISO(m.start) ? dnOf(m.start) : -Infinity; return T >= s && T <= e; },
    /* ---- doses one by one: when each was ticked and whether that was on time ---- */
    toMin: t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; },
    win: m => ([15, 30, 120].indexOf(m.ot) >= 0 ? m.ot : 60),
    slots(log, m) {
      const n = Meds.perDay(m), tk = log && log.mtk && log.mtk[m.id], c = (log && log.meds && log.meds[m.id]) || 0, ts = Meds.times(m), out = [];
      for (let i = 0; i < n; i++) out.push({ t: ts[i] || '', st: tk ? (tk[i] || '') : (c > i ? '*' : '') });
      return out;
    },
    /* taken: 'ontime' | 'late' | 'early' | 'taken' (time not recorded) · not taken: 'missed' | 'overdue' | 'due' | 'later' */
    slotState(m, slot, d, T, nowMin) {
      const w = Meds.win(m), sch = Meds.toMin(slot.t);
      if (slot.st) { if (slot.st === '*' || sch == null) return 'taken'; const df = Meds.toMin(slot.st) - sch; return Math.abs(df) <= w ? 'ontime' : df > 0 ? 'late' : 'early'; }
      if (d < T) return 'missed'; if (d > T || sch == null || nowMin == null) return 'later';
      return nowMin > sch + w ? 'overdue' : nowMin >= sch - w ? 'due' : 'later';
    },
    /* a course = a medicine with a first and a last day (a prescription). Counts every dose from the first day to the last. */
    course(P, m, T, nowMin) {
      const s = m.start && validISO(m.start) ? dnOf(m.start) : null, e = m.end && validISO(m.end) ? dnOf(m.end) : null;
      if (s == null || e == null || e < s || Meds.perDay(m) < 1) return null;
      const mm = Object.assign({}, m, { active: true }), r = { s, e, days: 0, day: 0, total: 0, taken: 0, ontime: 0, late: 0, early: 0, unk: 0, missed: 0, overdue: 0 };
      for (let d = s; d <= e; d++) {
        if (!Meds.onDay(mm, d)) continue;
        r.days++; if (d <= T) r.day = r.days;
        const log = P.days[isoOf(d)] || null;
        Meds.slots(log, m).forEach(sl => {
          r.total++;
          const st = Meds.slotState(m, sl, d, T, nowMin);
          if (st === 'ontime') { r.taken++; r.ontime++; } else if (st === 'late') { r.taken++; r.late++; } else if (st === 'early') { r.taken++; r.early++; } else if (st === 'taken') { r.taken++; r.unk++; }
          else if (st === 'missed') r.missed++; else if (st === 'overdue') r.overdue++;
        });
      }
      r.due = r.taken + r.missed + r.overdue;            /* doses that should have been taken by now */
      r.left = r.total - r.taken - r.missed;             /* doses still to take (including any that are due or overdue now) */
      r.pct = r.due ? Math.round(100 * r.taken / r.due) : null;
      r.status = m.active === false ? 'stopped' : T < s ? 'upcoming' : T > e ? 'done' : 'running';
      return r;
    },
    /* prescriptions: medicines that share an rx id, newest first, running ones before finished ones */
    rxGroups(P, T) {
      const g = new Map();
      (P.meds || []).forEach(m => { if (m.rx) { if (!g.has(m.rx)) g.set(m.rx, { id: m.rx, name: m.rxn || '', by: m.by || '', meds: [] }); g.get(m.rx).meds.push(m); } });
      const out = [...g.values()].map(x => { x.s = Math.min(...x.meds.map(m => dnOf(m.start) || 0)); x.e = Math.max(...x.meds.map(m => dnOf(m.end) || 0)); x.live = x.meds.some(m => m.active !== false && Meds.isActive(m, T)); x.future = x.meds.some(m => m.active !== false && dnOf(m.start) > T); return x; });
      return out.sort((a, b) => ((b.live || b.future) - (a.live || a.future)) || (b.s - a.s));
    },
    /* parse "Metformin 500 mg + Glimepiride 1 mg" into [{n,s,u}] */
    parseIng(str) {
      return String(str || '').split(/\s*(?:\+|\/|,|;|\band\b)\s*/i).map(x => {
        const m = /^(.*?)(?:\s+(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|ug|g|iu|ml|%)\b.*)?$/i.exec(x.trim()); if (!m || !m[1].trim()) return null;
        return { n: m[1].trim().slice(0, 40), s: m[2] ? +String(m[2]).replace(',', '.') : 0, u: m[3] ? m[3].toLowerCase().replace('µg', 'mcg').replace('ug', 'mcg') : '' };
      }).filter(Boolean).slice(0, 6);
    },
    ingText: m => (m.ing || []).map(i => i.n + (i.s ? ' ' + i.s + (i.u ? ' ' + i.u : '') : '')).join(' + ')
  };
  return { ageOf, tagsOf, Preg, Meds };
})();
const { Preg, Meds } = Health;
