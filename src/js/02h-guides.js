/* ===== Guides: source registry, categories, search and Today's Guide (pure) =====
   Article text lives in 02m..02p. Only facts from official / peer-reviewed sources (StatPearls-NCBI, NHS, Endotext,
   PIB / MoHFW); no doses, no brands, no diagnosis. `u` = link only where the page address was confirmed. */
const GUIDE_SRC = {
  'sp-cycle': { l: 'StatPearls · Physiology, Menstrual Cycle', u: 'https://www.ncbi.nlm.nih.gov/books/NBK500020/' },
  'sp-ovul': { l: 'StatPearls · Physiology, Ovulation', u: 'https://www.ncbi.nlm.nih.gov/books/NBK441996/' },
  'sp-cl': { l: 'StatPearls · Corpus Luteum', u: 'https://www.ncbi.nlm.nih.gov/books/NBK539704/' },
  'sp-albicans': { l: 'StatPearls · Corpus Albicans', u: 'https://www.ncbi.nlm.nih.gov/books/NBK545270/' },
  'sp-anov': { l: 'StatPearls · Anovulatory Bleeding', u: 'https://www.ncbi.nlm.nih.gov/books/NBK549773/' },
  'sp-supp': { l: 'StatPearls · Menstrual Suppression', u: 'https://www.ncbi.nlm.nih.gov/books/NBK592411/' },
  'sp-fsh': { l: 'StatPearls · Follicle-Stimulating Hormone', u: 'https://www.ncbi.nlm.nih.gov/books/NBK535442/' },
  'sp-gnrh': { l: 'StatPearls · Gonadotropin-Releasing Hormone', u: 'https://www.ncbi.nlm.nih.gov/books/NBK558992/' },
  'sp-lh': { l: 'StatPearls · Luteinizing Hormone', u: 'https://www.ncbi.nlm.nih.gov/books/NBK538498/' },
  'sp-uterus': { l: 'StatPearls · Anatomy, Uterus', u: 'https://www.ncbi.nlm.nih.gov/books/NBK470297/' },
  'sp-meno': { l: 'StatPearls · Menopause', u: 'https://www.ncbi.nlm.nih.gov/books/NBK507826/' },
  'sp-menop': { l: 'StatPearls · Physiology, Menopause', u: 'https://www.ncbi.nlm.nih.gov/books/NBK576440/' },
  'end-puberty': { l: 'Endotext · Puberty and the reproductive axis (NCBI Bookshelf)', u: 'https://www.ncbi.nlm.nih.gov/books/NBK279070/' },
  'pmc-steroid': { l: 'Review · Steroid hormone synthesis (PMC)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6857441/' },
  'pm-pmos': { l: 'Review · GnRH pulses in PCOS/PMOS (PubMed)', u: 'https://pubmed.ncbi.nlm.nih.gov/40251138/' },
  'pmc-stress': { l: 'Review · Stress and reproductive hormones (PMC)', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6874223/' },
  'nhs-thy': { l: 'NHS · Underactive thyroid: symptoms', u: 'https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/symptoms/' },
  'sp-tube': { l: 'StatPearls · Anatomy, Fallopian Tube' }, 'sp-ovary': { l: 'StatPearls · Anatomy, Ovary' }, 'sp-embryo': { l: 'StatPearls · Embryology' },
  'sp-breast': { l: 'StatPearls · Anatomy, Breast' }, 'sp-prl': { l: 'StatPearls · Physiology, Prolactin' }, 'sp-oxy': { l: 'StatPearls · Physiology, Oxytocin' },
  'nhs-trust-pub': { l: 'NHS hospital trust patient pages · Puberty in girls' }, 'nhs-trust-con': { l: 'NHS hospital trust patient pages · Contraception' },
  'nhs-trust-hvy': { l: 'NHS hospital trust patient pages · Heavy periods and iron' }, 'nhs-111w': { l: 'NHS 111 Wales · Thyroid' },
  'pib-jsy': { l: 'PIB / MoHFW · Janani Suraksha Yojana' },
  'pib-pmmvy': { l: 'PIB · Pradhan Mantri Matru Vandana Yojana' },
  
  'pib-anaemia': { l: 'PIB · India’s Fight Against Anemia (NFHS-5)' }, 'pib-rksk': { l: 'PIB / MoHFW · Rashtriya Kishor Swasthya Karyakram' },
  'wcd-181': { l: 'Ministry of Women and Child Development · Women Helpline 181', u: 'https://wcd.gov.in/women/help' },
  'mshakti': { l: 'Mission Shakti (MWCD) · Emergency and assistance helplines', u: 'https://missionshakti.wcd.gov.in/' },
  'telemanas': { l: 'MoHFW · Tele MANAS 14416', u: 'https://telemanas.mohfw.gov.in/home?hl=en-IN' }
};
const srcOf = k => GUIDE_SRC[k] || LUMI_SRC[k] || null;
const GUIDE_CATS = [
  { id: 'basics', e: '🌗', t: 'Cycle basics' }, { id: 'body', e: '🫀', t: 'Your body' }, { id: 'hormones', e: '🧪', t: 'Hormones' },
  { id: 'life', e: '🌸', t: 'Life stages & conditions' }, { id: 'india', e: '🇮🇳', t: 'India: programmes & rights' }
];
const GUIDES = [];
/* G(id, cat, emoji, title, minutes, level, [source keys], [blocks], {kw, ask, rel}) */
const G = (id, cat, e, t, m, lv, s, b, x) => GUIDES.push(Object.assign({ id, cat, e, t, m, lv, s, b }, x || {}));
const guideById = id => GUIDES.find(g => g.id === id) || null;
const guideText = g => g.b.map(b => b[0] === 'ul' ? b[1].join(' ') : b[0] === 'def' ? b[1].map(d => d.join(' ')).join(' ') : b[0] === 'tbl' ? b[1].map(r => r.join(' ')).join(' ') : b[0] === 'fig' ? '' : b[1]).join(' ');

/* ---- search: every word must appear; title hits count most ---- */
function searchGuides(q, list) {
  const w = String(q || '').toLowerCase().split(/[^a-z0-9\u0900-\u097f]+/).filter(x => x.length > 1).slice(0, 6); const L = list || GUIDES;
  if (!w.length) return L.map(g => g.id);
  return L.map(g => { const t = g.t.toLowerCase(), k = (g.kw || '').toLowerCase(), b = guideText(g).toLowerCase(); let sc = 0;
    for (const x of w) { const s = (t.includes(x) ? 6 : 0) + (k.includes(x) ? 4 : 0) + (b.includes(x) ? 1 : 0); if (!s) return null; sc += s; }
    return [sc, g.id]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

/* ---- Today's Guide ----
   ctx: { stage, phase, cd, age, conds:[], pill, preg, day }  ->  { head, e, lines:[{e,t,s}], art, ask } */
function todaysGuide(ctx) {
  ctx = ctx || {}; const st = ctx.stage || 'adult', u18 = ctx.age != null && ctx.age < 18, conds = ctx.conds || [], day = ctx.day | 0, L = [];
  const pick = (arr, n) => arr[(Math.abs(day) + (n || 0)) % arr.length];
  let head = 'Today’s guide', e = '🌸', art = 'h-cycle', ask = 'What is a period?';
  const PH = { menstrual: ['lining', 'Your period', '🩸'], follicular: ['ovary', 'Follicular phase', '🌱'], ovulation: ['ovary', 'Around ovulation', '✨'], luteal: ['h-cycle', 'Luteal phase', '🍂'] };
  if ((st === 'teen' || u18) && st !== 'preg' && st !== 'pp') {
    head = 'Growing up'; e = '🌱'; art = 'puberty'; ask = 'What happens at my first period?';
    L.push({ e: '🗓️', t: 'Cycles can be irregular in the first few years. Note the first day of each period; it is the most useful thing to log.', s: ['nhs-start'] });
    L.push({ e: '🩸', t: 'Very heavy or very painful periods that stop you doing normal things are worth telling a doctor, or an adult you trust, about.', s: ['nhs-pain', 'nhs-per'] });
    L.push({ e: '💊', t: 'Schools give free weekly iron–folic acid tablets under the WIFS programme; anaemia is common among adolescent girls in India.', s: ['pib-wifs', 'pib-anaemia'], in: 1 });
  } else if (st === 'preg') {
    head = 'Pregnancy'; e = '🤰'; art = 'hcg'; ask = 'Which pregnancy symptoms need a doctor now?';
    L.push({ e: '📅', t: 'A free check-up with a specialist or medical officer is offered on the 9th of every month at government facilities (PMSMA).', s: ['pib-pmsma'], in: 1 });
    L.push({ e: '🏥', t: 'Delivery in a government facility, including a caesarean, is free under JSSK: medicines, tests, diet and transport are covered.', s: ['pib-jssk'], in: 1 });
    L.push({ e: '🚨', t: 'Heavy bleeding, severe pain that does not go away, or a baby moving much less than usual: contact your doctor or hospital right away.', s: ['cdc-warn'] });
  } else if (st === 'pp') {
    head = 'After birth'; e = '👶'; art = 'prl-oxy'; ask = 'What is postnatal depression?';
    L.push({ e: '🏥', t: 'JSSK also covers free care for a sick newborn in a government facility up to one year of age.', s: ['pib-jssk'], in: 1 });
    L.push({ e: '🍼', t: 'Prolactin makes milk and oxytocin lets it flow; suckling raises prolactin and can pause periods for a while (lactational amenorrhoea).', s: ['sp-prl', 'sp-oxy'] });
    L.push({ e: '💬', t: 'Feeling very low, anxious or unable to cope for more than a couple of weeks after birth is common and treatable. Please talk to someone.', s: ['nhs-baby'] });
  } else if (st === 'peri' || st === 'meno') {
    head = st === 'peri' ? 'Perimenopause' : 'After menopause'; e = '🍃'; art = 'meno'; ask = 'What are perimenopause and menopause?';
    if (st === 'peri') { L.push({ e: '🗓️', t: 'Cycles may get shorter, longer, or skip. Keep logging: a few months of notes helps a doctor see the pattern.', s: ['nhs-meno'] }); L.push({ e: '⚠️', t: 'Pregnancy is still possible until a full year has passed without a period.', s: ['nhs-meno'] }); }
    else L.push({ e: '⚠️', t: 'Any bleeding after menopause should be checked by a doctor.', s: ['nhs-meno'] });
    L.push({ e: '🧪', t: 'Falling estradiol and inhibin B reduce the brake on the pituitary, so FSH and LH rise. That is the biology behind the change.', s: ['sp-menop'] });
  } else {
    const ph = PH[ctx.phase]; if (ph) { head = ph[1]; e = ph[2]; art = ph[0]; }
    if (ctx.phase === 'menstrual') { L.push({ e: '🩸', t: 'Estradiol and progesterone fell sharply at the end of the last cycle, so the womb lining is being shed. Most periods last 2–7 days.', s: ['sp-cycle', 'nhs-per'] }); ask = 'Why do periods hurt?'; }
    else if (ctx.phase === 'follicular') { L.push({ e: '🌱', t: 'FSH is helping a group of follicles grow. Their estradiol rebuilds the womb lining and makes cervical mucus more slippery.', s: ['sp-cycle'] }); ask = 'When is my fertile window?'; }
    else if (ctx.phase === 'ovulation') { L.push({ e: '✨', t: 'Ovulation follows the LH surge by about 36–44 hours. The egg lives about 12–24 hours; sperm can survive up to five days.', s: ['sp-cycle', 'nhs-fert'] }); ask = 'When is my fertile window?'; }
    else if (ctx.phase === 'luteal') { L.push({ e: '🍂', t: 'The corpus luteum makes progesterone for about 14 days. If there is no pregnancy it fades and the next period begins.', s: ['sp-cl', 'sp-cycle'] }); ask = 'What is PMS?'; }
    if (!ph) L.push({ e: '🗓️', t: 'A cycle is counted from the first day of one period to the day before the next. Cycles of 21–35 days are common in adults. Logging yours shows your own pattern.', s: ['nhs-per'] });
    if (ctx.pill) L.push({ e: '💊', t: 'Hormonal methods do not protect against infections; condoms do.', s: ['nhs-meth'] });
    if (conds.includes('pmos')) { L.push({ e: '🔁', t: 'With PCOS / PMOS ovulation can be irregular, so period dates are harder to predict. Logging helps your doctor see the pattern.', s: ['nhs-pmos'] }); art = 'pmos'; ask = 'What is PCOS?'; }
    L.push(pick([{ e: '📖', t: 'Hormones follow a typical pattern across the cycle. See how estradiol, progesterone, LH and FSH rise and fall.', s: ['sp-cycle'], a: 'h-cycle' }, { e: '🫀', t: 'Take the 3D tour of the womb, tubes and ovaries and see what each part does.', s: ['sp-uterus'], a: 'tour' }, { e: '🧬', t: 'How the body builds estrogen and progesterone from cholesterol, step by step.', s: ['pmc-steroid'], a: 'steroid' }], 0));
  }
  const ind = !ctx.cc || ctx.cc === 'IN', M = L.filter(l => ind || !l.in);
  if (M.length < 2) { const x = pick([{ e: '🫀', t: 'Take the 3D tour of the womb, tubes and ovaries and see what each part does.', s: ['sp-uterus'], a: 'tour' }, { e: '📖', t: 'Hormones follow a typical pattern across the cycle. See how estradiol, progesterone, LH and FSH rise and fall.', s: ['sp-cycle'], a: 'h-cycle' }], 1); M.push(x); }
  return { head, e, lines: M.slice(0, 4), art, ask };
}
