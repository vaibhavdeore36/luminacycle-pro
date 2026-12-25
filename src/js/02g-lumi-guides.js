/* =====================================================================
   02g · LUMI GUIDES + SCOPE
   1. Passage search over the app’s own sourced guides (GUIDES in 02h), used when the reviewed
      answers (LUMI_KB) have nothing close. It returns passages of the guide word for word, with the
      guide’s own sources, and a button to read the whole guide. It never writes new medical text.
   2. Scope: Lumi is the women’s-health helper of this app. Questions about something else
      (cricket scores, code, politics) get a polite “I can only help with women’s health”.
   Pure functions: no DOM, no storage.
   ===================================================================== */
const LumiGuides = (() => {
  const SKIP = { 'in-prog': 1, 'in-help': 1 };                                         // India programme pages: the library has its own entry
  const U13 = { tour: 1, puberty: 1, lining: 1, ovary: 1, breast: 1, 'h-intro': 1, 'h-cycle': 1, anaemia: 1 };
  const NOT_TEEN = { contra: 1 };
  const K1 = 1.2, B = 0.75;
  const QSTOP = new Set('what how why when which who where whats hows tell explain called call cal work works working happen happens happening mean means meaning define about difference between kind type thing things role function functions purpose information info detail details simple simply basic basics overview understand'.split(' '));
  const SP = { oestrogen: 'estrogen', oestradiol: 'estradiol', oestriol: 'estriol', oestrone: 'estrone', womb: 'uterus', foetus: 'fetus', foetal: 'fetal', luteinizing: 'luteinising', hormonal: 'hormone' };   // spelling and plain-word variants
  const FILL = new Set('bataiye batayiye batayein batao samjhao samjhaiye chahiye please thanks hello'.split(' '));     // long filler words that are not medical terms
  let IX = null, VOC = null;

  const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const t = s.slice(0, n), i = Math.max(t.lastIndexOf('. '), t.lastIndexOf('; ')); return (i > n * 0.5 ? t.slice(0, i + 1) : t.replace(/\s+\S*$/, '') + '…'); };
  function passages(g) {
    const out = []; let h = g.t;
    g.b.forEach(b => {
      if (b[0] === 'h') { h = String(b[1]); return; }
      let tx = '';
      if (b[0] === 'p') tx = String(b[1]);                                            // footnotes (“ask a doctor…”) are not answers
      else if (b[0] === 'ul') tx = b[1].map(x => String(x)).reduce((a, x) => a + (/[.!?]$/.test(a) ? ' ' : '; ') + x);
      else if (b[0] === 'def') tx = b[1].map(d => d[0] + ': ' + d[1]).join(' ');
      if (tx.length >= 40) out.push({ gid: g.id, gt: g.t, h, tx, k: b[0] });
    });
    return out;
  }
  function build(toks) {
    const docs = [], df = new Map(); let tot = 0;
    GUIDES.forEach(g => {
      if (SKIP[g.id]) return;
      passages(g).forEach(p => {
        const ts = toks(p.tx).concat(toks(p.h), toks(p.h), toks(g.t), toks(g.kw || ''));       // heading, title and keywords count extra
        const tf = new Map(); ts.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
        tf.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1));
        docs.push({ p, tf, len: ts.length, h: new Set(toks(p.h)), x: new Set(toks(p.tx)) }); tot += ts.length;
      });
    });
    const gd = new Map(); GUIDES.forEach(g => { if (!SKIP[g.id]) { const t = toks(g.t); gd.set(g.id, { t: new Set(t), k: new Set(toks(g.kw || '')), n: t.length, f: t[0] }); } });
    const kdf = new Map(); gd.forEach(x => x.k.forEach(t => kdf.set(t, (kdf.get(t) || 0) + 1)));
    return { docs, df, gd, kdf, N: docs.length, avg: tot / Math.max(1, docs.length) };
  }
  const idf = (ix, t) => { const d = ix.df.get(t) || 0; return Math.log(1 + (ix.N - d + 0.5) / (d + 0.5)); };

  const allowed = (tier, gid) => !(tier === 'u13' && !U13[gid]) && !((tier === 'teen' || tier === 'unk') && NOT_TEEN[gid]);
  const bm = (qt, d) => { let s = 0, hit = 0; qt.forEach(t => { const f = d.tf.get(t); if (!f) return; hit++; s += idf(IX, t) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.len / IX.avg)); }); return { s, hit }; };
  const near1 = (a, b) => {                                              // one letter added, dropped or changed
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  };
  /* a long word that no guide and no reviewed answer contains, and that is not a typo of one that they do, is a
     word Lumi has nothing on: better to say so than to answer a different question by accident */
  function stranger(qAll, T) {
    if (!VOC) {
      VOC = new Set(IX.df.keys());
      if (typeof LUMI_KB !== 'undefined') LUMI_KB.forEach(e => [e.t, e.a, e.ta, e.ua].concat(e.q || []).forEach(x => { if (x) T(x).forEach(t => VOC.add(t)); }));
    }
    return qAll.some(t => t.length >= 7 && /^[a-z]+$/.test(t) && !FILL.has(t) && !VOC.has(t) && ![...VOC].some(w => w.length >= 5 && w[0] === t[0] && near1(w, t)));
  }
  /* A short question that names what a guide is about (“what is progesterone”, “what does FSH do”): every word is in
     the guide’s title or keywords, at least one in the title. The guide’s own passage is shown, word for word. */
  function topic(qAll, tier) {
    if (!qAll.length || qAll.length > 3) return null;
    const nq = qAll.length, cand = new Map();
    IX.gd.forEach((gi, gid) => {
      if (!allowed(tier, gid)) return;
      const inT = qAll.filter(t => gi.t.has(t)).length;
      if (!qAll.every(t => gi.t.has(t) || gi.k.has(t))) return;
      if (inT || qAll.every(t => (IX.kdf.get(t) || 0) <= 2)) cand.set(gid, { inT, lead: qAll.includes(gi.f) ? 1.25 : 1, ps: [] });   // in the title, or a keyword that at most two guides are about
    });
    if (!cand.size) return null;
    IX.docs.forEach((d, i) => {
      const c = cand.get(d.p.gid); if (!c) return;
      const x = bm(qAll, d); if (!x.hit) return;
      const sub = d.p.h !== d.p.gt;                                                  // under a sub-heading of its own, not just under the guide title
      const hf = sub ? qAll.filter(t => d.h.has(t)).length / nq : 0, cover = qAll.filter(t => (sub && d.h.has(t)) || d.x.has(t)).length / nq;
      c.ps.push({ p: d.p, i, s: x.s * (0.4 + 0.6 * cover) * (1 + 1.5 * hf) * (d.p.k === 'note' ? 0.3 : d.p.k === 'p' ? 1 : 1.15) });   // the passage that is about the word, not a footnote
    });
    let pick = null;
    cand.forEach((c, gid) => {
      if (!c.ps.length) return;
      c.ps.sort((x, y) => y.s - x.s || x.i - y.i);
      const score = c.ps[0].s * (0.8 + 0.2 * c.inT / nq) * c.lead;
      if (!pick || score > pick.score) pick = { gid, c, score };
    });
    if (!pick) return null;
    const ps = pick.c.ps, chosen = ps.filter(x => x.s >= ps[0].s * 0.72).slice(0, 2).sort((x, y) => x.i - y.i);
    const g = GUIDES.find(x => x.id === pick.gid); if (!g) return null;
    return { conf: pick.c.inT === nq ? 0.82 : pick.c.inT ? 0.7 : 0.66, guide: g, passages: chosen.map(x => x.p) };
  }

  /* → { conf 0..1, guide, passages:[…] } or null */
  function find(n, tier, toks) {
    if (typeof GUIDES === 'undefined') return null;
    const T = s => toks(s).map(t => SP[t] || t);
    if (!IX) IX = build(T);
    const qAll = [...new Set(T(n))].filter(t => !QSTOP.has(t)), qt = qAll.filter(t => IX.df.has(t));
    if (!qt.length || qAll.length === 0) return null;
    if (stranger(qAll, T)) return null;
    const tp = topic(qAll, tier); if (tp) return tp;
    const seen = qt.length / qAll.length;                                   // how much of the question the guides know any words for
    if (seen < 0.75) return null;
    let maxS = 0; qt.forEach(t => { maxS += idf(IX, t) * (K1 + 1); });
    const scored = [];
    IX.docs.forEach(d => {
      if (!allowed(tier, d.p.gid)) return;
      const x = bm(qt, d);
      if (x.hit >= Math.min(2, qt.length) && x.s > 0) scored.push({ d, s: x.s / maxS, hit: x.hit });
    });
    if (!scored.length) return null;
    scored.sort((a, b) => b.s - a.s);
    const top = scored[0], g = GUIDES.find(x => x.id === top.d.p.gid); if (!g) return null;
    const best = Math.max(...qt.filter(t => top.d.tf.has(t)).map(t => idf(IX, t)));      // a match on only common words is not a match
    if (best < 1.0) return null;
    const same = scored.filter(x => x.d.p.gid === top.d.p.gid && x.s >= top.s * 0.72).slice(0, 2);
    const cover = top.hit / qt.length;
    return { conf: Math.min(1, top.s * 1.15) * (0.6 + 0.4 * cover) * (0.7 + 0.3 * seen) * Math.min(1, best / 3), guide: g, passages: same.map(x => x.d.p) };
  }
  function card(f, H) {
    const g = f.guide, r = H.base('guide', 'guide-' + g.id, g.t);
    r.text = f.passages.map((p, i) => (i === 0 && p.h && p.h !== g.t && p.h.length <= 50 ? p.h + ': ' : '') + cut(p.tx, 420));
    r.src = (g.s || []).map(k => (GUIDE_SRC[k] || LUMI_SRC[k]) ? { k, l: (GUIDE_SRC[k] || LUMI_SRC[k]).l, u: (GUIDE_SRC[k] || LUMI_SRC[k]).u || '' } : null).filter(Boolean).slice(0, 4);
    r.act = [{ a: 'openGuide', id: g.id, t: 'Read the full guide' }];
    r.follow = (g.ask || []).slice(0, 2).map(t => ({ id: '', t }));
    return r;
  }

  /* ---------- scope ---------- */
  const WOMEN = /\b(period|periods|menstru\w*|menses|cycle|cycles|ovul\w*|fertil\w*|pregnan\w*|pregnant|conceiv\w*|conception|trimester|antenatal|prenatal|postnatal|postpartum|miscarr\w*|ectopic|ivf|iui|infertil\w*|abort\w*|labou?r|contractions?|caesarean|c section|delivery|breastfe\w*|lactat\w*|nipples?|breasts?|mastitis|mammogra\w*|lumps?|vagin\w*|vulv\w*|cervi\w*|uter\w*|womb|egg|eggs|embryo\w*|fetus|foetus|fetal|sperm|zygote|implant\w*|placenta|umbilical|amnio\w*|gestation\w*|ovar\w*|fallopian|endometri\w*|fibroids?|cysts?|pcos|pcod|pmos|pmdd|pms|premenstrual|adenomyosis|prolapse|pelvic|gyn\w*|obgyn|pap|smear|hpv|colposcopy|discharge|thrush|yeast|bv|vaginosis|uti|utis|urinary|cystitis|bladder|incontinence|sti|std|stis|stds|hiv|herpes|chlamydia|gonorrh\w*|syphilis|warts?|trichomon\w*|menopaus\w*|perimenopaus\w*|hot flush\w*|hot flash\w*|hrt|osteopor\w*|puberty|hormon\w*|oestrogen|estrogen|progesterone|testosterone|prolactin|thyroid|tsh|amh|fsh|lh|hcg|anaemi\w*|anemi\w*|ferritin|folic|folate|contracept\w*|birth control|condoms?|iud|coil|implant|injection|ipill|pill|pills|sterili\w*|libido|intercourse|sex|sexual|orgasm|virgin\w*|hymen|spotting|bleeding|clots?|cramps?|cramping|bloating|tampons?|pads?|sanitary|menstrual cup|toxic shock|lochia|baby|babies|newborn|nausea|morning sickness|hyperemesis|preeclampsia|eclampsia|gestational|midwife|doula|woman|women|girl|girls|female|ladies|lady|mother|mum|mom|wife|bump|kicks?|womens|gynae|gynaecolog\w*|gynecolog\w*|vaginal|pcos|menarche|oxytocin|prolactin|lumi|luminacycle)\b/;
  const WOMEN2 = new RegExp('\\b(' + ['tubectom\\w*', 'tubal', 'ligation', 'sterili[sz]ation', 'c ?sections?', 'csection', 'caesar\\w*', 'cesarean', 'leucorrh\\w*', 'leukorrh\\w*', 'safed', 'mahwari', 'masik', 'garbh\\w*', 'prasav', 'copper ?t', 'cu ?t', 'iucd', 'mala ?d', 'hysterectom\\w*', 'oophorectom\\w*', 'salpingectom\\w*', 'myomectom\\w*', 'laparoscop\\w*', 'hysteroscop\\w*', 'curettage', 'dilatation', 'menorrhagia', 'dysmenorrh\\w*', 'amenorrh\\w*', 'oligomenorrh\\w*', 'polymenorrh\\w*', 'metrorrhagia', 'hirsutism', 'galactorrh\\w*', 'vaginismus', 'dyspareunia', 'vulvodynia', 'bartholin', 'cystocele', 'rectocele', 'episiotomy', 'perineum', 'perineal', 'stillbirth', 'stillborn', 'preterm', 'breech', 'nuchal', 'amniocentesis', 'praevia', 'previa', 'rhesus', 'colostrum', 'weaning', 'engorge\\w*', 'areola', 'kegels?', 'diastasis', 'luteal', 'follicular', 'anovulat\\w*', 'oocytes?', 'ovum', 'menarche', 'thelarche', 'pubarche', 'trimesters?', 'sonography', 'ogtt', 'vbac', 'icsi', 'surrogacy', 'ovarian reserve', 'asherman', 'polyps?', 'pessary', 'menstrual hygiene', 'wifs', 'rksk', 'jsy', 'pmsma', 'anganwadi', 'ejaculat\\w*', 'erectile', 'ovulatory', 'fertilis\\w*', 'fertiliz\\w*', 'hormone replacement', 'bone density', 'dexa', 'smear', 'mammogram', 'pap test', 'hpv test', 'via test', 'cervical'].join('|') + ')\\b');
  const HEALTH = /\b(pain|painful|ache|aches|hurt|hurts|fever|cough|cold|flu|headache|migraine|dizzy|dizziness|faint\w*|tired|fatigue|weak|weakness|weight|diet|nutrition|vitamin|vitamins|calcium|iron|protein|sleep|insomnia|stress|stressed|anxiety|anxious|depress\w*|mood|skin|acne|hair|rash|itch\w*|swelling|swollen|vomit\w*|diarrh\w*|constipat\w*|urine|pee|burning|infection|allergy|allergic|bp|pressure|sugar|diabetes|cholesterol|heart|doctor|medicine|medicines|tablet|tablets|prescription|symptom|symptoms|test|tests|scan|ultrasound|blood|hospital|clinic|health|healthy|exercise|yoga|app|backup|export|privacy|reminder|alarm|logs?|logged|data)\b/;
  const SOCIAL = /^(how are you|how r u|how do you do|whats up|what s up|sup|are you there|you there|good (morning|afternoon|evening|night)|bye|goodbye|see you|take care|ok|okay|cool|nice|great|thanks|thank you)( lumi)?$/;
  const scope = n => (WOMEN.test(n) || WOMEN2.test(n)) ? 'women' : HEALTH.test(n) ? 'health' : SOCIAL.test(n) ? 'social' : 'off';

  return { find, card, scope };
})();
