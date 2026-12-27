/* =====================================================================
   02v · CARE — which check-ups, screenings, vaccines and visits fit her
   age, country and stage. Pure functions: no screen code in here.

   Every rule below comes from an official source (see SRC and
   SOURCES-wave2.md at the project root). A rule that could not be
   verified is simply not here. Nothing in this file gives a medicine
   dose or a diagnosis; it only says "this check is usually offered
   around this age or week" and keeps her own tick-marks.
   ===================================================================== */
const Care = (() => {
  const SRC = {
    in_ca: 'MoHFW (India) · Operational Framework: Management of Common Cancers (2016)',
    in_scr: 'PIB / MoHFW · cervical screening for women aged 30–65',
    in_hpv: 'PIB / MoHFW · national HPV vaccination launched 28 Feb 2026',
    in_anc: 'MoHFW (India) · antenatal care and PMSMA (Pradhan Mantri Surakshit Matritva Abhiyan)',
    in_td: 'MoHFW (India) · National Immunization Schedule, pregnant women',
    uk_cx: 'NHS · cervical screening',
    uk_br: 'NHS · breast screening',
    uk_hpv: 'NHS · HPV vaccine',
    uk_anc: 'NHS · your antenatal appointments (and NICE NG201)',
    uk_vax: 'NHS · vaccinations in pregnancy',
    uk_pnc: 'NHS and NICE · your postnatal check',
    us_cx: 'USPSTF (2018) · cervical cancer screening, via the US National Cancer Institute',
    us_br: 'USPSTF (2024) · breast cancer screening',
    us_hpv: 'CDC · HPV vaccine',
    who_cx: 'WHO · guideline for cervical cancer screening (2021)',
    who_hpv: 'WHO · HPV vaccination, girls aged 9–14',
    who_anc: 'WHO · recommendations on antenatal care (2016)',
    who_pnc: 'WHO · recommendations on postnatal care (2022)'
  };

  const ID_OK = /^[a-z]{2,4}\.[a-z0-9_.-]{1,30}$/;
  const REGIONS = ['IN', 'GB', 'US'];
  const monthsOf = (iso, n) => {                           /* day number n calendar months after an ISO date */
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); if (!m) return NaN;
    const y = +m[1], mo = +m[2] - 1 + n, d = +m[3];
    let t = Date.UTC(y, mo, d); const want = ((mo % 12) + 12) % 12;
    if (new Date(t).getUTCMonth() !== want) t = Date.UTC(y, mo + 1, 0);            /* 31 Jan + 1 month → 28/29 Feb */
    return Math.round(t / DAY);
  };
  const addYears = (iso, n) => monthsOf(iso, 12 * n);
  const next9 = T => {                                      /* day number of the next 9th of a month (today counts) */
    const d = new Date(T * DAY); let y = d.getUTCFullYear(), m = d.getUTCMonth();
    if (d.getUTCDate() > 9) { m++; if (m > 11) { m = 0; y++; } }
    return Math.round(Date.UTC(y, m, 9) / DAY);
  };

  /* ---------------- the rules ---------------- */
  /* T: rec = repeats by age · vax = vaccine by age · preg = pregnancy week window · pnc = days after birth */
  function rules(rg) {
    const R = [];
    if (rg === 'IN') {
      R.push(
        { id: 'cx.in', T: 'rec', g: 'cx', t: 'Cervical screening (VIA test)', what: 'A simple visual check of the cervix to find early changes. A trained health worker does it at Ayushman Arogya Mandirs and primary health centres.', when: 'Women 30–65 · once every 5 years', from: 30, to: 65, every: 5, src: ['in_ca', 'in_scr'] },
        { id: 'br.in', T: 'rec', g: 'br', t: 'Breast check (clinical breast examination)', what: 'A trained health worker or doctor feels the breasts for lumps. At any age, see a doctor straight away if you notice a lump or a change — do not wait for a routine check.', when: 'Women 30–65 · once every 5 years', from: 30, to: 65, every: 5, src: ['in_ca'] },
        { id: 'or.in', T: 'rec', g: 'or', t: 'Mouth check (oral visual examination)', what: 'A quick look inside the mouth for early signs of oral cancer.', when: 'Everyone 30–65 · once every 5 years', from: 30, to: 65, every: 5, src: ['in_ca'] },
        { id: 'hpv.in', T: 'vax', g: 'hpv', t: 'HPV vaccine (one dose)', what: 'Protects against the HPV types that cause most cervical cancer. It is free at government health facilities for girls aged 14, with a parent’s consent. It does not replace cervical screening later in life.', when: 'Girls aged 14 · one dose', from: 14, to: 14, pre: 9, need: () => 1, src: ['in_hpv'] }
      );
    } else if (rg === 'GB') {
      R.push(
        { id: 'cx.gb', T: 'rec', g: 'cx', t: 'Cervical screening', what: 'A sample from the cervix is tested for HPV, the virus that causes most cervical cancers.', when: 'Ages 25–64 · every 5 years (in Northern Ireland every 3 years until 49)', from: 25, to: 64, every: 5, ev: (age, pk) => pk === 'ni' && age < 50 ? 3 : 5, opts: [{ k: 'gb', l: 'England, Scotland or Wales' }, { k: 'ni', l: 'Northern Ireland' }], inv: 'You are invited by letter, the first one a few months before you turn 25. If you have not had a letter, contact your GP surgery. You may be invited more often if you have HPV.', src: ['uk_cx'] },
        { id: 'br.gb', T: 'rec', g: 'br', t: 'Breast screening (mammogram)', what: 'An X-ray of each breast that can spot cancers too small to see or feel.', when: 'Ages 50 up to your 71st birthday · every 3 years', from: 50, to: 70, every: 3, inv: 'You are invited by letter. Your first invitation comes between 50 and 53. After 71 you can still ask your local breast screening unit for a mammogram every 3 years.', src: ['uk_br'] },
        { id: 'hpv.gb', T: 'vax', g: 'hpv', t: 'HPV vaccine (one dose)', what: 'Offered to everyone in school year 8 (age 12–13). If you missed it, it is free on the NHS until your 25th birthday — ask your school nurse or GP surgery.', when: 'Age 12–13 in school · catch-up free up to age 24', from: 12, to: 24, pre: 11, need: () => 1, src: ['uk_hpv'] }
      );
    } else if (rg === 'US') {
      R.push(
        { id: 'cx.usa', T: 'rec', g: 'cx', t: 'Cervical screening (Pap test)', what: 'A sample of cells from the cervix is checked for changes.', when: 'Ages 21–29 · Pap test every 3 years', from: 21, to: 29, every: 3, src: ['us_cx'] },
        { id: 'cx.usb', T: 'rec', g: 'cx', t: 'Cervical screening', what: 'At 30–65 you and your clinician choose one of three ways. Some medical groups, such as the American Cancer Society, suggest starting at 25 with an HPV test every 5 years — ask your clinician which they follow.', when: 'Ages 30–65 · Pap test every 3 years, or HPV test (alone or with a Pap test) every 5 years', from: 30, to: 65, every: 3, ev: (age, pk) => pk === 'hpv' ? 5 : 3, opts: [{ k: 'pap', l: 'Pap test (repeat in 3 years)' }, { k: 'hpv', l: 'HPV test, or HPV + Pap together (repeat in 5 years)' }], src: ['us_cx'] },
        { id: 'br.us', T: 'rec', g: 'br', t: 'Mammogram', what: 'An X-ray of each breast to find cancer early. This advice is for people at average risk. If you have a gene change such as BRCA, had chest radiation when young, or have had breast cancer, your clinician will advise you differently.', when: 'Ages 40–74 · every 2 years', from: 40, to: 74, every: 2, src: ['us_br'] },
        { id: 'hpv.us', T: 'vax', g: 'hpv', t: 'HPV vaccine', what: 'Protects against HPV infections that can cause cancer. It is routine at age 11–12 and can start at 9. Two doses 6–12 months apart if the first dose is before age 15; three doses if it is at 15 or later.', when: 'Age 11–12 routine · catch-up through age 26', from: 11, to: 26, pre: 9, need: age1 => age1 < 15 ? 2 : 3, gap: [6, 12], src: ['us_hpv'] }
      );
    } else {
      R.push(
        { id: 'cx.who', T: 'rec', g: 'cx', t: 'Cervical screening', what: 'WHO recommends regular cervical screening, ideally with an HPV test. Ask your clinic what is offered where you live.', when: 'From age 30 · every 5 to 10 years', from: 30, to: null, every: 5, src: ['who_cx'] },
        { id: 'hpv.who', T: 'info', g: 'hpv', t: 'HPV vaccine', what: 'WHO’s priority group for the HPV vaccine is girls aged 9–14, before they could be exposed to HPV. Depending on the country it is one or two doses — ask your clinic about your national schedule.', when: 'Girls aged 9–14', from: 9, to: 14, src: ['who_hpv'] }
      );
    }

    /* ---- pregnancy ---- */
    const who = (n, a, b, sl, t) => ({ id: 'anc.who' + n, T: 'preg', g: 'anc', t, what: 'WHO recommends at least eight check-ups (contacts) in a pregnancy. Your own clinic’s dates come first — use these as a guide.', w: [a, b], sl, src: ['who_anc'] });
    if (rg === 'IN') {
      R.push(
        { id: 'anc.in1', T: 'preg', g: 'anc', t: 'Register your pregnancy', what: 'Go to your nearest government health facility, or meet your ANM or ASHA, in the first 3 months. Antenatal check-ups under PMSMA are free at government facilities.', w: [0, 13], src: ['in_anc'] },
        { id: 'anc.in2', T: 'preg', g: 'anc', t: 'At least 4 check-ups', what: 'MoHFW provides four regular antenatal check-ups. Ask your ANM, ASHA or doctor for the dates that suit your pregnancy, and tick each one here.', w: [0, 40], count: 4, src: ['in_anc'] },
        { id: 'anc.in3', T: 'preg', g: 'anc', t: 'Free doctor check-up on the 9th of the month', what: 'Under PMSMA, designated government facilities offer a free check-up on the 9th of every month, mainly for women in the 2nd and 3rd trimesters.', w: [14, 40], rep: '9th', src: ['in_anc'] },
        { id: 'pv.in1', T: 'preg', g: 'pv', t: 'Td vaccine, first dose', what: 'Td protects you and your baby from tetanus (and diphtheria). The first dose is given early in pregnancy. If you had two doses of TT/Td in a pregnancy in the last 3 years, one booster dose is enough.', w: [0, 40], src: ['in_td'] },
        { id: 'pv.in2', T: 'preg', g: 'pv', t: 'Td vaccine, second dose', what: 'Given 4 weeks after the first dose (not needed if a single booster was enough).', w: [0, 40], after: { id: 'pv.in1', days: 28 }, src: ['in_td'] }
      );
    } else if (rg === 'GB') {
      R.push(
        { id: 'anc.gb1', T: 'preg', g: 'anc', t: 'Booking appointment with your midwife', what: 'Your first midwife appointment, when your care is planned. See your midwife or doctor as early as you can.', w: [8, 12], src: ['uk_anc'] },
        { id: 'anc.gb2', T: 'preg', g: 'anc', t: 'Ultrasound scan, 11–14 weeks', what: 'An ultrasound scan to check how your baby is developing and when the baby is due.', w: [11, 14], src: ['uk_anc'] },
        { id: 'anc.gb3', T: 'preg', g: 'anc', t: 'Midwife appointment, 16 weeks', what: 'A routine antenatal appointment (14 to 18 weeks).', w: [14, 18], src: ['uk_anc'] },
        { id: 'pv.gb1', T: 'preg', g: 'pv', t: 'Whooping cough vaccine', what: 'Protects your baby until their own vaccine at 8 weeks. It is usually given around your 20-week scan; you can have it from 16 weeks. It works best before 32 weeks, but you can still have it later.', w: [16, 32], late: 'You can still have it later in pregnancy — ask your midwife or GP surgery.', src: ['uk_vax'] },
        { id: 'anc.gb4', T: 'preg', g: 'anc', t: 'Ultrasound scan, 18–21 weeks', what: 'A detailed scan to check your baby’s physical development (often called the 20-week scan).', w: [18, 21], src: ['uk_anc'] },
        { id: 'anc.gb5', T: 'preg', g: 'anc', t: 'Midwife appointment, 25 weeks (first baby)', what: 'An extra appointment if this is your first baby.', w: [25, 25], first: true, src: ['uk_anc'] },
        { id: 'anc.gb6', T: 'preg', g: 'anc', t: 'Gestational diabetes test (if your chance is higher)', what: 'If you have a higher chance of gestational diabetes you are offered a test between 24 and 28 weeks.', w: [24, 28], risk: true, src: ['uk_anc'] },
        { id: 'anc.gb7', T: 'preg', g: 'anc', t: 'Appointment at 28 weeks', what: 'Includes screening for iron deficiency anaemia (the first was at booking).', w: [28, 28], src: ['uk_anc'] },
        { id: 'pv.gb2', T: 'preg', g: 'pv', t: 'RSV vaccine', what: 'Protects your baby after birth. It is offered from 28 weeks and works best at 28–36 weeks, but it can be given later, up to when labour starts.', w: [28, 36], late: 'It can still be given later — ask your midwife or GP surgery.', src: ['uk_vax'] },
        { id: 'anc.gb8', T: 'preg', g: 'anc', t: 'Midwife appointment, 31 weeks (first baby)', what: 'An extra appointment if this is your first baby.', w: [31, 31], first: true, src: ['uk_anc'] },
        { id: 'anc.gb9', T: 'preg', g: 'anc', t: 'Midwife appointment, 34 weeks', what: 'A routine antenatal appointment.', w: [34, 34], src: ['uk_anc'] },
        { id: 'anc.gba', T: 'preg', g: 'anc', t: 'Midwife appointment, 36 weeks', what: 'A routine antenatal appointment.', w: [36, 36], src: ['uk_anc'] },
        { id: 'anc.gbb', T: 'preg', g: 'anc', t: 'Midwife appointment, 38 weeks', what: 'A routine antenatal appointment.', w: [38, 38], src: ['uk_anc'] },
        { id: 'anc.gbc', T: 'preg', g: 'anc', t: 'Midwife appointment, 40 weeks (first baby)', what: 'An extra appointment if this is your first baby.', w: [40, 40], first: true, src: ['uk_anc'] },
        { id: 'anc.gbd', T: 'preg', g: 'anc', t: 'Appointment at 41 weeks (if the baby has not arrived)', what: 'Offered if you have not yet given birth.', w: [41, 41], src: ['uk_anc'] },
        { id: 'pv.gb3', T: 'info', g: 'pv', t: 'Flu vaccine', what: 'Offered at any stage of pregnancy during the autumn and winter flu season.', w: [0, 40], src: ['uk_vax'] }
      );
    } else {
      [[1, 0, 12, 0, 'Check-up 1 · up to 12 weeks'], [2, 20, 20, 1, 'Check-up 2 · around 20 weeks'], [3, 26, 26, 1, 'Check-up 3 · around 26 weeks'], [4, 30, 30, 1, 'Check-up 4 · around 30 weeks'],
        [5, 34, 34, 1, 'Check-up 5 · around 34 weeks'], [6, 36, 36, 1, 'Check-up 6 · around 36 weeks'], [7, 38, 38, 1, 'Check-up 7 · around 38 weeks'], [8, 40, 40, 1, 'Check-up 8 · around 40 weeks'],
        [9, 41, 41, 0, 'Check-up at 41 weeks (if the baby has not arrived)']].forEach(a => R.push(who(a[0], a[1], a[2], a[3], a[4])));
    }

    /* ---- after birth ---- */
    if (rg === 'GB') {
      R.push({ id: 'pnc.gb1', T: 'pnc', g: 'pnc', t: 'Your postnatal check with the GP', what: 'A check that you feel well and are recovering properly. It is separate from your baby’s 6–8 week check, but can be on the same day.', d: [42, 56], when: '6 to 8 weeks after the birth', src: ['uk_pnc'] });
    } else {
      const w = (n, a, b, t) => ({ id: 'pnc.who' + n, T: 'pnc', g: 'pnc', t, what: 'WHO recommends a check in the first 24 hours, then at least three more for you and your baby: around day 3, between day 7 and 14, and around week 6. Ask for more visits if you have worries — and get urgent help for danger signs.', d: [a, b], src: ['who_pnc'] });
      R.push(w(1, 0, 1, 'Check in the first 24 hours'), w(2, 2, 3, 'Check around day 3 (48–72 hours)'), w(3, 7, 14, 'Check between day 7 and day 14'), w(4, 35, 48, 'Check around week 6'));
    }
    return R;
  }

  const GROUPS = { cx: 'Screenings', br: 'Screenings', or: 'Screenings', hpv: 'Vaccines', pv: 'Vaccines in pregnancy', anc: 'Pregnancy check-ups', pnc: 'After birth' };
  const regionOf = cc => REGIONS.includes(cc) ? cc : 'WHO';

  /* ---------------- evaluate one rule ---------------- */
  const pri = { now: 0, late: 1, soon: 2, later: 3, info: 4, done: 5 };
  const fY = d => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' });
  function plan(ctx, cs) {
    const rg = regionOf(ctx.cc), T = ctx.T, hide = new Set((cs && cs.hide) || []), done = (cs && cs.done) || {}, pick = (cs && cs.pick) || {};
    const ageAt = day => ctx.dobN != null && isFinite(ctx.dobN) ? Math.floor((day - ctx.dobN) / 365.2425) : ctx.age == null ? null : ctx.age + Math.floor((day - T) / 365.2425);
    const need = { age: ctx.age == null, preg: ctx.stage === 'preg' && !ctx.ga, born: ctx.stage === 'pp' && ctx.born == null };
    const notes = [];
    const items = [];
    const marksOf = id => (done[id] || []).filter(validISO).sort();
    const mk = (r, st, x) => Object.assign({ id: r.id, g: r.g, grp: GROUPS[r.g] || 'Other', t: r.t, what: r.what, when: r.when || '', st, next: null, win: null, msg: '', inv: r.inv || '', opts: r.opts || null, pk: pick[r.id] || '', src: (r.src || []).map(k => ({ k, t: SRC[k] })), marks: marksOf(r.id), first: !!r.first, rep: r.rep || '', count: r.count || 0, have: 0, lead: 7, kind: r.T }, x || {});
    const byId = {};

    for (const r of rules(rg)) {
      if (hide.has(r.id)) continue;
      let it = null;
      if (r.T === 'rec') {
        if (ctx.age == null) continue;
        const age = ctx.age, ds = marksOf(r.id), last = ds.length ? ds[ds.length - 1] : null;
        if (r.to != null && age > r.to) continue;
        if (age < r.from) { if (r.from - age > 2) continue; it = mk(r, 'later', { msg: 'Starts at age ' + r.from + '.' }); }
        else if (!last) it = mk(r, 'now', { msg: r.inv || 'No check recorded yet. Tick it when you have had it.' });
        else {
          const ev = r.ev ? r.ev(age, pick[r.id]) : r.every, nx = addYears(last, ev), left = nx - T, ageNx = ageAt(nx);
          if (r.to != null && ageNx != null && ageNx > r.to) it = mk(r, 'done', { msg: 'Done on ' + fY(dnOf(last)) + '. You will be past the age range for this programme by the next date.' });
          else it = mk(r, left <= 0 ? 'now' : left <= 90 ? 'soon' : 'done', { next: nx, msg: (left <= 0 ? 'Was due ' : 'Next due ') + fY(nx) + ' (last done ' + fY(dnOf(last)) + ').' });
        }
      } else if (r.T === 'vax') {
        if (ctx.age == null) continue;
        const age = ctx.age, ds = marksOf(r.id), first = ds.length ? dnOf(ds[0]) : null, age1 = first != null ? ageAt(first) : age, nd = r.need(age1 == null ? age : age1), have = ds.length;
        if (age < r.pre) continue;
        if (have >= nd) it = mk(r, 'done', { have, msg: 'Complete — ' + (nd === 1 ? 'one dose' : nd + ' doses') + ' recorded.' });
        else if (age > r.to && !have) continue;
        else if (age < r.from) it = mk(r, 'later', { msg: 'Usually given from age ' + r.from + '.' });
        else if (have && r.gap) {
          const nx = monthsOf(ds[0], nd === 2 ? r.gap[0] : (have === 1 ? 1 : 6)), left = nx - T;
          it = mk(r, left <= 0 ? 'now' : left <= 30 ? 'soon' : 'later', { have, next: nx, msg: (nd - have) + ' more dose' + (nd - have > 1 ? 's' : '') + ' to go. ' + (left <= 0 ? 'The next one is due now.' : 'Next one from ' + fY(nx) + '.') });
        } else it = mk(r, 'now', { have, msg: have ? 'Dose recorded; ask your clinic about any others.' : 'Not recorded yet.' });
        if (it) { it.dose = { have, need: nd }; }
      } else if (r.T === 'info') {
        if (r.from != null && ctx.age != null && (ctx.age < r.from - 1 || (r.to != null && ctx.age > r.to + 1))) continue;
        if (r.g !== 'hpv' && ctx.stage !== 'preg') continue;
        it = mk(r, 'info');
      } else if (r.T === 'preg') {
        if (ctx.stage !== 'preg' || !ctx.ga) continue;
        const g = ctx.ga, start = g.edd - 280, sl = r.sl || 0;
        const marks = marksOf(r.id).filter(s => { const d = dnOf(s); return d >= start - 14 && d <= g.edd + 70; });
        let from = start + (r.w[0] - sl) * 7, to = start + (r.w[1] + sl) * 7 + 6;
        if (r.after) {
          const p = byId[r.after.id], pm = p ? p.marks.filter(s => { const d = dnOf(s); return d >= start - 14 && d <= g.edd + 70; }) : [];
          if (!pm.length) { it = mk(r, 'later', { msg: 'Comes after your first dose.', marks }); items.push(it); byId[r.id] = it; continue; }
          from = dnOf(pm[0]) + r.after.days; to = Math.max(from + 14, g.edd);
        }
        const needN = r.count || 1, have = marks.length;
        let st = have >= needN ? 'done' : T < from ? (from - T <= 14 ? 'soon' : 'later') : T <= to ? 'now' : 'late';
        if (r.rep) { st = g.w >= r.w[0] ? 'now' : (from - T <= 14 ? 'soon' : 'later'); }
        if (r.risk && st === 'late') continue;
        it = mk(r, st, { win: [from, to], marks, have, lead: 3, wk: r.w, msg: st === 'late' ? (r.late || 'This time has passed. If you have not had it, ask your clinic or midwife.') : '' });
        if (r.rep) { const n9 = next9(T); it.next = n9; it.msg = 'Next one: ' + fShort(n9) + '.'; }
        if (r.count) it.msg = have + ' of ' + r.count + ' recorded.' + (st === 'done' ? '' : ' Ask your health worker for the dates.');
      } else if (r.T === 'pnc') {
        if (ctx.stage !== 'pp' || ctx.born == null) continue;
        const from = ctx.born + r.d[0], to = ctx.born + r.d[1];
        const marks = marksOf(r.id).filter(s => { const d = dnOf(s); return d >= ctx.born - 1 && d <= ctx.born + 120; });
        const st = marks.length ? 'done' : T < from ? (from - T <= 14 ? 'soon' : 'later') : T <= to ? 'now' : 'late';
        it = mk(r, st, { win: [from, to], marks, have: marks.length, lead: 3, msg: st === 'late' ? 'This time has passed. If you have not had this check, ask your clinic or midwife.' : '' });
      }
      if (it) { items.push(it); byId[r.id] = it; }
    }

    if (ctx.stage === 'preg' && ctx.ga) {
      if (rg === 'GB') notes.push({ t: 'At least 10 appointments if this is your first baby, usually 7 if it is not. Your midwife will give you your own schedule.', src: [{ k: 'uk_anc', t: SRC.uk_anc }] });
      else if (rg === 'IN') notes.push({ t: 'Your ANM, ASHA or doctor will tell you the exact dates. Danger signs need a doctor right away — do not wait for the next visit.', src: [{ k: 'in_anc', t: SRC.in_anc }] });
      else notes.push({ t: 'These weeks are WHO’s global guide. Your own clinic’s schedule comes first.', src: [{ k: 'who_anc', t: SRC.who_anc }] });
    }
    items.sort((a, b) => (pri[a.st] - pri[b.st]) || ((a.win ? a.win[0] : a.next || 1e9) - (b.win ? b.win[0] : b.next || 1e9)) || (a.t < b.t ? -1 : 1));
    return { items, notes, region: rg, need };
  }

  /* "due now" count for badges: nothing is counted that is only "good to know" */
  const counts = p => { let now = 0, soon = 0; for (const i of p.items) { if (i.st === 'now' || i.st === 'late') now++; else if (i.st === 'soon') soon++; } return { now, soon }; };

  /* calendar events (all-day, one day each) for the .ics file the user downloads herself */
  function events(p, T, disc) {
    const ev = [];
    for (const i of p.items) {
      if (i.st === 'done' || i.st === 'info' || i.rep) continue;
      let s = i.win && i.win[0] >= T ? i.win[0] : i.next != null && i.next >= T ? i.next : null, nudge = false;
      if (s == null && i.st === 'now') { s = T + 3; nudge = true; }      /* due now and no date to aim for: one gentle "book it" reminder a few days out */
      if (s == null) continue;
      const win = i.win ? ' Window: ' + fY(i.win[0]) + ' to ' + fY(i.win[1]) + '.' : '';
      ev.push({ uid: 'care-' + i.id.replace(/[^a-z0-9]/g, '') + '-' + s, s, e: s + 1, title: disc ? '🗓️ Appointment' : (nudge ? '🩺 Book: ' : '🩺 ') + i.t, desc: disc ? '' : (nudge ? 'This check is due now. Book it when you can. ' : '') + i.what + win + ' A reminder from LuminaCycle Pro — not medical advice.', lead: nudge ? 0 : i.lead });
    }
    return ev;
  }

  function clean(raw) {
    const o = { done: {}, hide: [], pick: {} };
    if (!raw || typeof raw !== 'object') return o;
    if (raw.done && typeof raw.done === 'object') {
      for (const k of Object.keys(raw.done).slice(0, 160)) {
        if (!ID_OK.test(k) || !Array.isArray(raw.done[k])) continue;
        const a = [...new Set(raw.done[k].filter(validISO))].sort().slice(-12); if (a.length) o.done[k] = a;
      }
    }
    if (Array.isArray(raw.hide)) o.hide = [...new Set(raw.hide.filter(k => typeof k === 'string' && ID_OK.test(k)))].slice(0, 160);
    if (raw.pick && typeof raw.pick === 'object') for (const k of Object.keys(raw.pick).slice(0, 60)) if (ID_OK.test(k) && typeof raw.pick[k] === 'string' && /^[a-z0-9]{1,8}$/.test(raw.pick[k])) o.pick[k] = raw.pick[k];
    return o;
  }

  return { SRC, GROUPS, plan, counts, events, clean, rules, regionOf, addYears, monthsOf, next9 };
})();
