/* =====================================================================
   02g · SCAN — reading pasted or recognised text from lab reports and medicine labels
   Pure functions, no DOM, no network, no storage. Phone browsers cannot read text from a photo on their own, so the screen
   gets text from (a) the person’s own phone (copy text from a photo), (b) TextDetector where the browser has it, or (c) typing.
   What this file does with text: find test names, values, units and the reference range PRINTED on the report;
   find medicine names, strengths and “1-0-1” style schedules. It never invents a value, never adds a range of its own,
   and never decides what a result means. The person checks every row before anything is saved.
   ===================================================================== */
const Scan = (() => {
  const NUM = '\\d{1,3}(?:,\\d{2,3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?';
  const num = s => { const v = parseFloat(String(s).replace(/,/g, '')); return isFinite(v) ? v : null; };
  const tidy = s => String(s == null ? '' : s).slice(0, 20000).replace(/[\u00B5\u03BC]/g, 'µ').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\u00A0/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\t/g, ' ');
  const R = (k, n, g, u, re) => ({ k, n, g, u, re: new RegExp(re, 'i') });
  /* Specific names come first so “free T4” is not read as “T4”. No normal ranges here: they depend on the lab, age and cycle day. */
  const LABS = [
    R('ohp17', '17-OH progesterone', 'Hormones', ['ng/mL', 'nmol/L', 'ng/dL'], '17\\s*-?\\s*(?:oh|hydroxy)\\s*-?\\s*progesterone|17\\s*-?\\s*ohp\\b'),
    R('ftesto', 'Free testosterone', 'Hormones', ['pg/mL', 'ng/dL', 'pmol/L'], 'free\\s+testosterone'),
    R('testo', 'Testosterone (total)', 'Hormones', ['ng/dL', 'nmol/L', 'ng/mL'], '(?:total\\s+)?testosterone'),
    R('prog', 'Progesterone', 'Hormones', ['ng/mL', 'nmol/L'], 'progesterone'),
    R('e2', 'Estradiol (E2)', 'Hormones', ['pg/mL', 'pmol/L'], 'o?estradiol|\\be2\\b'),
    R('fsh', 'FSH', 'Hormones', ['mIU/mL', 'IU/L'], '\\bfsh\\b|follicle[- ]stimulating(?:\\s+hormone)?'),
    R('lh', 'LH', 'Hormones', ['mIU/mL', 'IU/L'], '\\blh\\b|lu?teini[sz]ing(?:\\s+hormone)?'),
    R('prl', 'Prolactin', 'Hormones', ['ng/mL', 'µIU/mL', 'mIU/L'], 'prolactin|\\bprl\\b'),
    R('amh', 'AMH', 'Hormones', ['ng/mL', 'pmol/L'], '\\bamh\\b|anti[- ]m[uü]llerian(?:\\s+hormone)?'),
    R('dheas', 'DHEA-S', 'Hormones', ['µg/dL', 'µmol/L'], 'dhea[- ]?s(?:o4)?\\b|dheas\\b|dehydroepiandrosterone(?:\\s+sulph?ate)?'),
    R('shbg', 'SHBG', 'Hormones', ['nmol/L'], '\\bshbg\\b|sex\\s+hormone\\s+binding\\s+globulin'),
    R('hcg', 'Beta-hCG', 'Hormones', ['mIU/mL', 'IU/L'], '(?:beta|β|b)[- ]?hcg|\\bhcg\\b'),
    R('ft4', 'Free T4', 'Thyroid', ['ng/dL', 'pmol/L'], 'free\\s+(?:t4|thyroxine)|\\bf\\.?t4\\b'),
    R('ft3', 'Free T3', 'Thyroid', ['pg/mL', 'pmol/L'], 'free\\s+(?:t3|triiodothyronine)|\\bf\\.?t3\\b'),
    R('tsh', 'TSH', 'Thyroid', ['µIU/mL', 'mIU/L'], '\\btsh\\b|thyroid[- ]stimulating(?:\\s+hormone)?|thyrotropin'),
    R('t4', 'Total T4', 'Thyroid', ['µg/dL', 'nmol/L'], '(?:total\\s+)?(?:t4|thyroxine)\\b'),
    R('t3', 'Total T3', 'Thyroid', ['ng/dL', 'nmol/L'], '(?:total\\s+)?(?:t3|triiodothyronine)\\b'),
    R('hba1c', 'HbA1c', 'Sugar', ['%', 'mmol/mol'], 'hba1c|hb\\s*a1c|h(?:a)?emoglobin\\s*a1c|glycat?ed\\s+h(?:a)?emoglobin|glycosylated\\s+h(?:a)?emoglobin|\\ba1c\\b'),
    R('fbs', 'Fasting glucose', 'Sugar', ['mg/dL', 'mmol/L'], 'fasting\\s+(?:blood\\s+)?(?:glucose|sugar)|glucose[ ,-]*fasting|\\bfbs\\b|\\bfbg\\b'),
    R('ppbs', 'Glucose after a meal', 'Sugar', ['mg/dL', 'mmol/L'], 'post\\s*-?\\s*prandial(?:\\s+(?:blood\\s+)?(?:glucose|sugar))?|\\bppbs\\b|\\bpp\\s*bs\\b|glucose[ ,-]*(?:pp|post)'),
    R('rbs', 'Random glucose', 'Sugar', ['mg/dL', 'mmol/L'], 'random\\s+(?:blood\\s+)?(?:glucose|sugar)|\\brbs\\b'),
    R('insulin', 'Fasting insulin', 'Sugar', ['µIU/mL', 'pmol/L'], '(?:fasting\\s+)?insulin'),
    R('hb', 'Haemoglobin', 'Blood', ['g/dL', 'g/L'], 'h(?:a)?emoglobin(?!\\s*a1c)|\\bhgb\\b|\\bhb\\b'),
    R('plt', 'Platelets', 'Blood', ['/µL', '10³/µL', 'lakhs/cumm'], 'platelets?(?:\\s+count)?|\\bplt\\b'),
    R('wbc', 'White cells (WBC)', 'Blood', ['/µL', '10³/µL'], '\\bwbc\\b|total\\s+(?:leu?kocyte|leu?cocyte)\\s+count|\\btlc\\b'),
    R('esr', 'ESR', 'Blood', ['mm/hr'], '\\besr\\b|erythrocyte\\s+sedimentation\\s+rate'),
    R('b12', 'Vitamin B12', 'Vitamins and iron', ['pg/mL', 'pmol/L'], 'vitamin\\s*b[- ]?12|\\bb[- ]?12\\b|cyanocobalamin|cobalamin'),
    R('vitd', 'Vitamin D (25-OH)', 'Vitamins and iron', ['ng/mL', 'nmol/L'], '25[\\s()-]*(?:oh|hydroxy)[\\s()-]*(?:vitamin\\s*d3?)?|vitamin\\s*d3?(?:[\\s,:-]*25[\\s()-]*(?:oh|hydroxy)(?:[\\s()-]*vitamin\\s*d3?)?)?|vit\\.?\\s*d3?\\b'),
    R('ferritin', 'Ferritin', 'Vitamins and iron', ['ng/mL', 'µg/L'], 'ferritin'),
    R('iron', 'Serum iron', 'Vitamins and iron', ['µg/dL', 'µmol/L'], 'serum\\s+iron|\\biron\\b(?!\\s+(?:binding|capacity))'),
    R('calcium', 'Calcium', 'Vitamins and iron', ['mg/dL', 'mmol/L'], '(?:serum\\s+|total\\s+)?calcium'),
    R('hdl', 'HDL cholesterol', 'Fats', ['mg/dL', 'mmol/L'], 'hdl(?:[- ]c(?:holesterol)?)?\\b|hdl\\s+cholesterol'),
    R('ldl', 'LDL cholesterol', 'Fats', ['mg/dL', 'mmol/L'], 'ldl(?:[- ]c(?:holesterol)?)?\\b|ldl\\s+cholesterol'),
    R('chol', 'Total cholesterol', 'Fats', ['mg/dL', 'mmol/L'], '(?:total\\s+)?cholesterol(?!\\s*[,-]?\\s*(?:hdl|ldl|vldl))'),
    R('tg', 'Triglycerides', 'Fats', ['mg/dL', 'mmol/L'], 'triglycerides?|\\btg\\b'),
    R('creat', 'Creatinine', 'Liver and kidney', ['mg/dL', 'µmol/L'], '(?:serum\\s+)?creatinine'),
    R('alt', 'ALT (SGPT)', 'Liver and kidney', ['U/L', 'IU/L'], '\\balt\\b|\\bsgpt\\b|alanine\\s+(?:amino)?transferase'),
    R('ast', 'AST (SGOT)', 'Liver and kidney', ['U/L', 'IU/L'], '\\bast\\b|\\bsgot\\b|aspartate\\s+(?:amino)?transferase'),
    R('crp', 'CRP', 'Other', ['mg/L', 'mg/dL'], '\\bcrp\\b|c[- ]reactive\\s+protein')
  ];
  const LABK = dict(LABS.map(l => [l.k, l]));
  const LAB_GROUPS = ['Thyroid', 'Hormones', 'Sugar', 'Blood', 'Vitamins and iron', 'Fats', 'Liver and kidney', 'Other'];
  const UNITS = { 'g/dl': 'g/dL', 'gm/dl': 'g/dL', 'gms/dl': 'g/dL', 'gm%': 'g/dL', 'g/l': 'g/L', 'mg/dl': 'mg/dL', 'mg/l': 'mg/L', 'ng/ml': 'ng/mL', 'ng/dl': 'ng/dL', 'pg/ml': 'pg/mL',
    'uiu/ml': 'µIU/mL', 'µiu/ml': 'µIU/mL', 'miu/ml': 'mIU/mL', 'miu/l': 'mIU/L', 'iu/l': 'IU/L', 'u/l': 'U/L', 'µg/dl': 'µg/dL', 'ug/dl': 'µg/dL', 'mcg/dl': 'µg/dL', 'µg/l': 'µg/L', 'ug/l': 'µg/L',
    'nmol/l': 'nmol/L', 'pmol/l': 'pmol/L', 'µmol/l': 'µmol/L', 'umol/l': 'µmol/L', 'mmol/l': 'mmol/L', 'mmol/mol': 'mmol/mol', 'meq/l': 'mEq/L', 'mm/hr': 'mm/hr', 'mm/h': 'mm/hr', '%': '%',
    '/µl': '/µL', '/ul': '/µL', '/cumm': '/µL', 'cells/cumm': '/µL', '/cmm': '/µL', '10^3/µl': '10³/µL', '10³/µl': '10³/µL', '10^3/ul': '10³/µL', 'thou/mm3': '10³/µL', 'lakhs/cumm': 'lakhs/cumm', 'lakh/cumm': 'lakhs/cumm' };
  const UNIT_RX = new RegExp('(?:^|[\\s\\d)])(' + Object.keys(UNITS).sort((a, b) => b.length - a.length).map(u => u.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')).join('|') + ')(?![A-Za-z])', 'i');
  const unitOf = s => { const m = UNIT_RX.exec(s); return m ? UNITS[m[1].toLowerCase()] || '' : ''; };
  const flag = (v, lo, hi) => (!isNum(v) || (!isNum(lo) && !isNum(hi))) ? '' : (isNum(lo) && v < lo) ? 'below' : (isNum(hi) && v > hi) ? 'above' : 'within';

  /* ranges printed on the report: “12.0 - 15.0”, “(0.35-4.94)”, “< 200”, “> 30” */
  const RANGE = new RegExp('(' + NUM + ')\\s*(?:-|to)\\s*(' + NUM + ')', 'gi'), LT = new RegExp('(?:^|[\\s(\\[:])(?:<|≤|upto|up to|less than)\\s*=?\\s*(' + NUM + ')', 'i'), GT = new RegExp('(?:^|[\\s(\\[:])(?:>|≥|more than|greater than)\\s*=?\\s*(' + NUM + ')', 'i');
  const rangeIn = s => {
    const all = []; let m; RANGE.lastIndex = 0;
    while ((m = RANGE.exec(s))) { const a = num(m[1]), b = num(m[2]); if (a != null && b != null && a < b) all.push([a, b]); }
    if (all.length >= 2) return { multi: true, lo: null, hi: null };
    if (all.length === 1) return { lo: all[0][0], hi: all[0][1] };
    const l = LT.exec(s), g = GT.exec(s);
    if (l && !g) return { lo: null, hi: num(l[1]) };
    if (g && !l) return { lo: num(g[1]), hi: null };
    return null;
  };
  const NOISE = /deficien|insufficien|sufficien|toxic|optimal|interpret|method|guideline|note:|comment|clinical|correlat|suggest|kindly|please|disclaimer|result[s]? (?:may|should)/i;
  const REFLINE = /^\(?\s*(?:ref|reference|biological|bio\.?|normal|range|interval|expected|adult|female|women|woman)/i;

  /* the report’s date, as an ISO date; prefers lines about collection or reporting */
  const MONS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  const mkISO = (y, m, d) => { const s = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return validISO(s) ? s : ''; };
  const datesIn = s => {
    const out = []; let m;
    const a = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\b/g; while ((m = a.exec(s))) out.push(mkISO(+m[3], +m[2], +m[1]));
    const b = /\b(\d{4})-(\d{2})-(\d{2})\b/g; while ((m = b.exec(s))) out.push(mkISO(+m[1], +m[2], +m[3]));
    const c = /\b(\d{1,2})(?:st|nd|rd|th)?[ ,-]+([A-Za-z]{3,9})[ ,-]+(\d{4})\b/g; while ((m = c.exec(s))) { const mo = MONS[m[2].slice(0, 4).toLowerCase()] || MONS[m[2].slice(0, 3).toLowerCase()]; if (mo) out.push(mkISO(+m[3], mo, +m[1])); }
    return out.filter(Boolean);
  };
  const date = (text, today) => {
    const lines = tidy(text).split(/\n+/), t = dnOf(today || isoOf(Math.floor(Date.now() / 864e5))), ok = d => { const n = dnOf(d); return isNum(n) && isNum(t) && n <= t + 1 && n >= t - 2200; };
    const NOT = /mfg|manufactur|\bexp\b|expiry|expires|batch|licen[cs]e|\blic\b|best before|valid (?:till|until|upto)/i;
    const tiers = [l => /collect|sample|drawn|specimen|reported|registered|received|report date|test date/i.test(l) && !NOT.test(l), l => /date/i.test(l) && !NOT.test(l), l => !NOT.test(l)];
    for (const keep of tiers) for (const l of lines) { if (!keep(l)) continue; const d = datesIn(l).find(ok); if (d) return d; }
    return '';
  };

  /* lab report text → rows to review */
  const labs = text => {
    const lines = tidy(text).split(/\n+/).map(l => l.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 600), rows = [], seen = new Set();
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]; if (line.length > 160 || NOISE.test(line)) continue;
      const T = LABS.find(l => l.re.test(line)); if (!T || seen.has(T.k)) continue;
      const m = T.re.exec(line), NR = new RegExp('(?:^|[^\\w.])([<>≤≥]=?)?\\s*(' + NUM + ')(?![\\d])'); let rest = line.slice(m.index + m[0].length), nm = NR.exec(rest), ex = 0;
      /* the test name on one line and its value on the next (tables copied from a PDF) */
      if (!nm && lines[i + 1] && rest.length < 30 && !/ref|range|interval|normal/i.test(rest) && !LABS.some(l => l.re.test(lines[i + 1])) && /^\s*[<>≤≥]?=?\s*\d/.test(lines[i + 1])) { rest = ' ' + lines[i + 1]; nm = NR.exec(rest); ex = 1; }
      if (!nm) continue;
      const gap = rest.slice(0, nm.index + nm[0].search(/[<>≤≥\d]/));
      if (gap.length > 44 || /ref|range|interval|normal|\bto\b|:\s*\w+\s+\w+\s+\w+/i.test(gap)) continue;
      const v = num(nm[2]); if (v == null) continue;
      const after = rest.slice(nm.index + nm[0].length);
      let u = unitOf(after) || unitOf(rest.slice(0, nm.index)) || '', rg = rangeIn(after.replace(UNIT_RX, ' '));
      const nx = lines[i + 1 + ex];
      if (!rg && nx && !LABS.some(l => l.re.test(nx)) && (REFLINE.test(nx) || /^\(?\s*(?:<|>|≤|≥)?\s*\d[\d.,]*\s*(?:-|to)?\s*\d*[\d.,]*\s*\)?(?:\s*[A-Za-zµ%/^³0-9]+)?$/.test(nx))) { rg = rangeIn(nx.replace(UNIT_RX, ' ')); if (!u) u = unitOf(nx); }
      const row = { key: T.k, name: T.n, v, u: u || T.u[0], lo: rg && !rg.multi ? rg.lo : null, hi: rg && !rg.multi ? rg.hi : null, raw: line.slice(0, 140) };
      if (nm[1]) row.cmp = nm[1].replace('≤', '<=').replace('≥', '>=');
      if (rg && rg.multi) row.multi = true;
      if (!u) row.noUnit = true;
      rows.push(row); seen.add(T.k);
    }
    return rows;
  };

  /* ---------- medicines ---------- */
  const FORMS = [['tab', /^(?:tab(?:let)?s?)\.?\s+/i], ['cap', /^(?:cap(?:sule)?s?)\.?\s+/i], ['syr', /^(?:syp|syrup|susp(?:ension)?)\.?\s+/i], ['inj', /^(?:inj(?:ection)?)\.?\s+/i], ['cream', /^(?:oint(?:ment)?|cream|gel|lotion)\.?\s+/i], ['drop', /^drops?\s+/i], ['sach', /^sachet\.?\s+/i]];
  const STRENGTH = /(\d+(?:\.\d+)?)\s?(mg|mcg|µg|ug|g|ml|iu|%)(?![A-Za-z])/i;
  const NOTNAME = /^(each|every|store|keep|batch|mfg|manufactured|marketed|price|mrp|exp|expiry|dosage|dose|warning|warnings|schedule|prescription|physician|children|storage|protect|rx|contains|composition|directions|use|uses|date|lic|license|licence|net|pack|strip|only|sig|take|advice|follow|review|next|patient|name|age|sex|weight|diagnosis|doctor|dr|hospital|clinic|phone|tel)$/i;
  const titleCase = s => s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  const freq = line => {
    const l = ' ' + line.toLowerCase() + ' ', d = /\b([0-3])\s*-\s*([0-3])\s*-\s*([0-3])(?:\s*-\s*([0-3]))?\b/.exec(l);
    if (d) { const n = [d[1], d[2], d[3], d[4]].filter(x => x != null && +x > 0).length; return n >= 4 ? 'qid' : n === 3 ? 'tds' : n === 2 ? 'bd' : (d[1] === '0' && d[2] === '0' && +d[3] > 0 && d[4] == null) ? 'hs' : 'od'; }
    if (/\b(sos|prn|if (?:needed|required)|as needed|when needed|only if)\b/.test(l)) return 'prn';
    if (/\b(qid|four times|4 times|q\.?i\.?d)\b/.test(l)) return 'qid';
    if (/\b(tds|tid|t\.?d\.?s|thrice|three times|3 times)\b/.test(l)) return 'tds';
    if (/\b(bd|bid|b\.?d|twice|two times|2 times)\b/.test(l)) return 'bd';
    if (/\b(hs|h\.?s|at night|bedtime|before sleep|night only)\b/.test(l)) return 'hs';
    if (/\b(alternate day|every other day|alt day)\b/.test(l)) return 'alt';
    if (/\b(once (?:a |per )?week|weekly|1\/week)\b/.test(l)) return 'w1';
    if (/\b(od|o\.?d|once (?:a |per )?day|daily|1 ?x ?daily|every day)\b/.test(l)) return 'od';
    return '';
  };
  const food = line => { const l = ' ' + line.toLowerCase() + ' '; return /\b(before (?:food|meals?|breakfast)|empty stomach|bf)\b/.test(l) ? (/empty/.test(l) ? 'empty' : 'before') : /\b(after (?:food|meals?|breakfast)|af|pc)\b/.test(l) ? 'after' : /\bwith (?:food|meals?|milk)\b/.test(l) ? 'with' : ''; };
  const dur = line => { const m = /(?:\bx|\bfor)\s*(\d{1,3})\s*(day|days|week|weeks|month|months)\b/i.exec(line); return m ? m[1] + ' ' + m[2].toLowerCase().replace(/s$/, '') + (+m[1] === 1 ? '' : 's') : ''; };
  const goodName = n => { n = n.replace(/\s+/g, ' ').replace(/^[\s\-.,:;]+|[\s\-.,:;]+$/g, ''); const words = n.split(' '); return n.length >= 3 && n.length <= 40 && /[A-Za-z]{3}/.test(n) && !words.every(w => NOTNAME.test(w)) && !NOTNAME.test(words[0]) ? n : ''; };
  const meds = text => {
    const lines = tidy(text).split(/\n+/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 400), out = [], seen = new Set();
    const add = o => { const key = o.name.toLowerCase(); if (!seen.has(key) && out.length < 8) { seen.add(key); out.push(o); } };
    lines.forEach(raw => {
      if (raw.length > 200) return;
      const line = raw.replace(/^\s*\(?\d{1,2}[).:]\s*/, '');
      /* prescription style: “Tab. Metformin 500 mg 1-0-1 after food x 30 days” */
      for (const [f, rx] of FORMS) {
        if (!rx.test(line)) continue;
        const body = line.replace(rx, ''), cut = body.search(/\s*-?\s*\d|\s+\(|\s+(?:od|bd|bid|tds|tid|qid|hs|sos|prn|once|twice|daily)\b/i), nm = goodName(cut > 0 ? body.slice(0, cut) : body);
        if (nm) { const s = STRENGTH.exec(body); add({ name: titleCase(nm), form: f, strength: s ? s[1] + ' ' + s[2].toLowerCase().replace('ug', 'µg') : '', fr: freq(body), food: food(body), dur: dur(body), ing: '', raw: raw.slice(0, 140) }); return; }
      }
      /* label style: “Each film coated tablet contains: Metformin Hydrochloride IP 500 mg” */
      const c = /\bcontains?\s*:?\s*(.+)$/i.exec(line);
      if (c) {
        const items = c[1].split(/\s*(?:\+|,|\band\b)\s*/i).map(x => { const s = STRENGTH.exec(x); if (!s) return null; const nm = goodName(x.slice(0, s.index).replace(/\b(?:ip|bp|usp|equivalent to|eq\.? to)\b/gi, '')); return nm ? { nm: titleCase(nm), st: s[1] + ' ' + s[2].toLowerCase().replace('ug', 'µg') } : null; }).filter(Boolean);
        if (items.length === 1) add({ name: items[0].nm, form: /\bcapsule/i.test(line) ? 'cap' : /\bsyrup|susp/i.test(line) ? 'syr' : 'tab', strength: items[0].st, fr: '', food: '', dur: '', ing: '', raw: raw.slice(0, 140) });
        else if (items.length > 1) add({ name: items[0].nm, form: /\bcapsule/i.test(line) ? 'cap' : 'tab', strength: '', fr: '', food: '', dur: '', ing: items.map(i => i.nm + ' ' + i.st).join(' + '), raw: raw.slice(0, 140) });
        return;
      }
      /* “METFORMIN HYDROCHLORIDE TABLETS IP 500 mg” */
      const t = /^([A-Za-z][A-Za-z\- ]{2,40}?)\s+(tablets?|capsules?|syrup|injection)\b[^\d]{0,14}(\d+(?:\.\d+)?)\s?(mg|mcg|µg|ug|g|ml|iu)\b/i.exec(line);
      if (t) { const nm = goodName(t[1].replace(/\b(?:film[- ]coated|enteric[- ]coated|sustained release|extended release|dispersible|chewable)\b/gi, '')); if (nm) add({ name: titleCase(nm), form: /^cap/i.test(t[2]) ? 'cap' : /^syr/i.test(t[2]) ? 'syr' : /^inj/i.test(t[2]) ? 'inj' : 'tab', strength: t[3] + ' ' + t[4].toLowerCase().replace('ug', 'µg'), fr: '', food: '', dur: '', ing: '', raw: raw.slice(0, 140) }); }
    });
    return out;
  };

  /* text blocks from TextDetector (with positions) → lines in reading order */
  const layout = blocks => {
    const b = (Array.isArray(blocks) ? blocks : []).filter(x => x && typeof x.rawValue === 'string' && x.rawValue.trim() && x.boundingBox).map(x => ({ t: x.rawValue.replace(/\s+/g, ' ').trim(), x: +x.boundingBox.x || 0, y: +x.boundingBox.y || 0, h: +x.boundingBox.height || 10 })).slice(0, 800);
    if (!b.length) return '';
    b.sort((p, q) => p.y - q.y || p.x - q.x); const avg = b.reduce((s, x) => s + x.h, 0) / b.length, rows = [];
    b.forEach(x => { const r = rows[rows.length - 1]; if (r && Math.abs(x.y - r.y) <= 0.6 * avg) r.items.push(x); else rows.push({ y: x.y, items: [x] }); });
    return rows.map(r => r.items.sort((p, q) => p.x - q.x).map(i => i.t).join(' ')).join('\n');
  };
  return { LABS, LABK, LAB_GROUPS, labs, meds, date, flag, freq, food, dur, layout, unitOf, rangeIn };
})();
