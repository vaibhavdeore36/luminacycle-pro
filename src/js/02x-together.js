/* =====================================================================
   02x · TOGETHER — what she can choose to tell the people she trusts.
   Pure functions: no screen code in here.

   Nothing in this file sends anything. It only builds text (and the
   share links for it); the screen hands that text to WhatsApp, SMS or the
   share sheet when she taps, and she can edit it there first. No phone
   numbers, no accounts, no server. She picks what goes in each message.

   There are no medical claims, doses or diagnoses here — only her own
   choices ("what helps me", "please avoid") and everyday courtesies.
   Hindi and Marathi wording is machine-assisted (Beta): the screen says
   so, and a native-speaker review is still pending.
   ===================================================================== */
const Together = (() => {
  const LANGS = ['en', 'hi', 'mr'];
  const LANG_NAME = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };
  const KINDS = ['soon', 'hard', 'menu'];
  const HEART = '\u{1F497}';
  const MAX = { custom: 4, customLen: 60, circle: 5, nameLen: 30 };

  /* ---------- what helps / please avoid / how today feels ---------- */
  const HELP = [
    { id: 'warm', e: '🍵', en: 'a warm drink', hi: 'एक गरम पेय', mr: 'एखादे गरम पेय' },
    { id: 'heat', e: '♨️', en: 'a hot water bottle or heating pad', hi: 'गरम पानी की बोतल या हीटिंग पैड', mr: 'गरम पाण्याची पिशवी किंवा हीटिंग पॅड' },
    { id: 'food', e: '🍲', en: 'my favourite comfort food', hi: 'मेरी पसंद का खाना', mr: 'माझ्या आवडीचे जेवण' },
    { id: 'chore', e: '🧺', en: 'someone to take over a chore or dinner', hi: 'घर का कोई काम या खाना कोई और संभाल ले', mr: 'घरातले एखादे काम किंवा जेवण कुणीतरी सांभाळावे' },
    { id: 'quiet', e: '🌙', en: 'some quiet time', hi: 'थोड़ा शांत समय', mr: 'थोडा शांत वेळ' },
    { id: 'listen', e: '👂', en: 'someone to just listen, without fixing', hi: 'कोई बस सुन ले, सलाह न दे', mr: 'कुणीतरी फक्त ऐकून घ्यावे, सल्ला देऊ नये' },
    { id: 'hug', e: '🤗', en: 'a hug', hi: 'एक प्यार भरी झप्पी', mr: 'एक प्रेमळ मिठी' },
    { id: 'walk', e: '🚶', en: 'a slow walk together', hi: 'साथ में धीमी सैर', mr: 'सोबत हळू फेरफटका' },
    { id: 'rest', e: '🛌', en: 'being allowed to rest or sleep in', hi: 'आराम करने या देर तक सोने देना', mr: 'आराम करू देणे किंवा उशिरापर्यंत झोपू देणे' },
    { id: 'kids', e: '🧸', en: 'help with the kids', hi: 'बच्चों की देखभाल में मदद', mr: 'मुलांना सांभाळण्यात मदत' },
    { id: 'light', e: '🌿', en: 'keeping plans light today', hi: 'आज के कार्यक्रम हल्के रखना', mr: 'आजचे कार्यक्रम हलके ठेवणे' },
    { id: 'patience', e: '🌷', en: 'a little extra patience', hi: 'थोड़ा और धैर्य', mr: 'थोडा जास्त समजूतदारपणा' },
    { id: 'cheer', e: '🎈', en: 'something small to cheer me up', hi: 'मन बहलाने के लिए कुछ छोटा-सा', mr: 'मन रमवायला काहीतरी छोटेसे' },
    { id: 'remind', e: '⏰', en: 'a gentle reminder to take the medicine my doctor advised', hi: 'डॉक्टर की बताई दवा लेने की हल्की याद दिलाना', mr: 'डॉक्टरांनी सांगितलेले औषध घेण्याची हलकी आठवण' }
  ];
  const AVOID = [
    { id: 'thatTime', e: '🙊', en: 'asking if it\u2019s \u201cthat time of the month\u201d', hi: 'पूछना कि क्या \u201cवो दिन\u201d चल रहे हैं', mr: '\u201cते दिवस\u201d चालू आहेत का असे विचारणे' },
    { id: 'jokes', e: '🙅', en: 'jokes about my mood or my period', hi: 'मेरे मूड या पीरियड्स पर मज़ाक', mr: 'माझ्या मूडवर किंवा पाळीवर विनोद' },
    { id: 'push', e: '🚪', en: 'pushing me to go out or be social', hi: 'बाहर जाने या सबसे मिलने का दबाव', mr: 'बाहेर जाण्याचा किंवा लोकांना भेटण्याचा आग्रह' },
    { id: 'relax', e: '💬', en: 'telling me to \u201cjust relax\u201d', hi: '\u201cबस शांत हो जाओ\u201d कहना', mr: '\u201cफक्त शांत हो\u201d असे सांगणे' },
    { id: 'compare', e: '⚖️', en: 'comparing me with other people', hi: 'मेरी तुलना दूसरों से करना', mr: 'माझी इतरांशी तुलना करणे' },
    { id: 'argue', e: '🗯️', en: 'heavy talks or arguments today', hi: 'आज भारी बातें या बहस', mr: 'आज जड चर्चा किंवा वाद' },
    { id: 'eating', e: '🍽️', en: 'comments about what I eat', hi: 'मेरे खाने पर टिप्पणी', mr: 'माझ्या खाण्यावर टिप्पणी' }
  ];
  const SYMS = [
    { id: 'cramps', e: '🌀', en: 'tummy cramps', hi: 'पेट में दर्द', mr: 'पोटदुखी' },
    { id: 'back', e: '🦴', en: 'back ache', hi: 'कमर दर्द', mr: 'कंबरदुखी' },
    { id: 'tired', e: '😴', en: 'feeling very tired', hi: 'बहुत थकान', mr: 'खूप थकवा' },
    { id: 'low', e: '☁️', en: 'a low mood', hi: 'मन उदास', mr: 'मन उदास' },
    { id: 'head', e: '🤕', en: 'a headache', hi: 'सिरदर्द', mr: 'डोकेदुखी' },
    { id: 'bloat', e: '🎈', en: 'feeling bloated', hi: 'पेट फूलना', mr: 'पोट फुगल्यासारखे वाटणे' },
    { id: 'anx', e: '💭', en: 'feeling anxious', hi: 'घबराहट', mr: 'घबराट' }
  ];
  /* people she might trust. Roles are only labels on her own list — no contact details are kept. */
  const ROLES = [['mum', 'Mum or parent'], ['sister', 'Sister or brother'], ['friend', 'Friend'], ['partner', 'Partner'], ['relative', 'Relative'], ['other', 'Someone else']];
  const ROLE_IDS = ROLES.map(r => r[0]);

  /* ---------- the same words, per language ---------- */
  const MON = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    mr: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर']
  };
  const WD = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    mr: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार']
  };
  const TXT = {
    en: {
      soon: HEART + ' Heads-up: my period is likely to start around {dateG}{margin}.',
      soonP: HEART + ' Heads-up: my cycle is due around {dateG}{margin}.',
      hard: HEART + ' Today is a hard day for me{syms}.',
      menu: HEART + ' How to look after me',
      menuIntro: 'A few things that help me, and a few that don\u2019t. Thank you for caring.',
      margin: ' (give or take {n} {unit})', day: 'day', days: 'days', syms: ' ({list})',
      helpH: 'What helps me:', avoidH: 'Please avoid:', thanks: 'Thank you for understanding ' + HEART
    },
    hi: {
      soon: HEART + ' एक छोटी-सी सूचना: मेरे पीरियड्स {dateG} के आसपास शुरू होने की संभावना है{margin}।',
      soonP: HEART + ' एक छोटी-सी सूचना: मेरे वो दिन {dateG} के आसपास शुरू होने की संभावना है{margin}।',
      hard: HEART + ' आज मेरा दिन थोड़ा मुश्किल है{syms}।',
      menu: HEART + ' मेरा ख़याल कैसे रखें',
      menuIntro: 'कुछ बातें जिनसे मुझे राहत मिलती है, और कुछ जिनसे नहीं। परवाह करने के लिए शुक्रिया।',
      margin: ' ({n} दिन आगे-पीछे हो सकता है)', day: 'दिन', days: 'दिन', syms: ' ({list})',
      helpH: 'मुझे इनसे राहत मिलती है:', avoidH: 'कृपया इनसे बचें:', thanks: 'समझने के लिए शुक्रिया ' + HEART
    },
    mr: {
      soon: HEART + ' छोटीशी सूचना: माझी पाळी {dateG} आसपास सुरू होण्याची शक्यता आहे{margin}.',
      soonP: HEART + ' छोटीशी सूचना: माझे ते दिवस {dateG} आसपास सुरू होण्याची शक्यता आहे{margin}.',
      hard: HEART + ' आज माझा दिवस थोडा कठीण आहे{syms}.',
      menu: HEART + ' माझी काळजी कशी घ्यावी',
      menuIntro: 'काही गोष्टी ज्यांनी मला बरे वाटते, आणि काही ज्या नकोत. काळजी घेतल्याबद्दल धन्यवाद.',
      margin: ' ({n} दिवस पुढे-मागे होऊ शकते)', day: 'दिवस', days: 'दिवस', syms: ' ({list})',
      helpH: 'मला यांनी बरे वाटते:', avoidH: 'कृपया हे टाळा:', thanks: 'समजून घेतल्याबद्दल धन्यवाद ' + HEART
    }
  };

  /* ---------- ready-made words for hard moments (she shares or copies; nothing is sent by the app) ---------- */
  const WORDS = [
    { id: 'mum', e: '👩', adult: false, t: 'Tell mum or a parent my period has started',
      en: 'Mum, I think my period has started. Can you help me? I might need some pads.',
      hi: 'मम्मी, मुझे लगता है मेरे पीरियड्स शुरू हो गए हैं। क्या आप मेरी मदद कर सकती हैं? मुझे पैड चाहिए होंगे।',
      mr: 'आई, मला वाटतं माझी पाळी सुरू झाली आहे. तू मला मदत करशील का? मला पॅड लागतील.' },
    { id: 'school', e: '🏫', adult: false, t: 'Ask a teacher or school nurse for a short break',
      en: 'Excuse me, I have period pain and need to rest for a little while. May I go to the nurse\u2019s room?',
      hi: 'मैम/सर, मुझे पीरियड्स का दर्द हो रहा है। क्या मैं थोड़ी देर आराम करने नर्स के कमरे में जा सकती हूँ?',
      mr: 'मॅम/सर, मला पाळीचा त्रास होत आहे. मी थोडा वेळ आराम करायला नर्सच्या खोलीत जाऊ का?' },
    { id: 'supplies', e: '🛍️', adult: false, t: 'Ask someone to bring period products',
      en: 'Could you pick up some period products for me on your way back? I\u2019d really appreciate it.',
      hi: 'लौटते समय मेरे लिए पीरियड्स का सामान (पैड वगैरह) ले आएँगे क्या? बहुत मदद होगी।',
      mr: 'परत येताना माझ्यासाठी पाळीचे सामान (पॅड वगैरे) आणाल का? खूप मदत होईल.' },
    { id: 'partner', e: '💞', adult: true, t: 'Tell my partner I need company, not fixing',
      en: 'I\u2019m in a lot of pain today and my energy is low. I don\u2019t need you to fix anything \u2014 I\u2019d just love your company.',
      hi: 'आज मुझे बहुत दर्द है और थकान भी। आपको कुछ ठीक नहीं करना है \u2014 बस मेरे पास रहिए।',
      mr: 'आज मला खूप त्रास होतोय आणि थकवा आहे. तू काही सोडवायला नको \u2014 फक्त माझ्या सोबत रहा.' },
    { id: 'friend', e: '👭', adult: false, t: 'Ask a friend to come to the doctor with me',
      en: 'Would you come with me to a doctor\u2019s appointment? I\u2019d feel a lot better not going alone.',
      hi: 'क्या मेरे साथ डॉक्टर के पास चलना हो पाएगा? अकेले जाने का मन नहीं है।',
      mr: 'माझ्यासोबत डॉक्टरांकडे येणं जमेल का? एकटीला जायचं नाही वाटतंय.' },
    { id: 'dayoff', e: '📝', adult: false, t: 'A short note for a day off, with no details',
      en: 'I\u2019m not feeling well today and need to rest. I\u2019ll catch up on anything I miss.',
      hi: 'आज मेरी तबीयत ठीक नहीं है, इसलिए मुझे आराम करना होगा। जो छूटेगा मैं बाद में पूरा कर लूँगी।',
      mr: 'आज माझी तब्येत ठीक नाही, त्यामुळे मला आराम करावा लागेल. जे राहील ते मी नंतर पूर्ण करेन.' },
    { id: 'thanks', e: '🌸', adult: false, t: 'Say thank you for the patience',
      en: 'Thank you for being patient with me today. It meant a lot.',
      hi: 'आज मेरे साथ धैर्य रखने के लिए धन्यवाद। मेरे लिए इसका बहुत मतलब था।',
      mr: 'आज माझ्याशी संयमाने वागल्याबद्दल धन्यवाद. मला त्याचे खूप मोल वाटले.' }
  ];

  /* ---------- a practical first-period kit: everyday items only, no medical advice ---------- */
  const KIT = [
    { id: 'pads', e: '🌸', t: 'A few pads in my bag' },
    { id: 'spare', e: '👚', t: 'A spare pair of underwear' },
    { id: 'pouch', e: '👝', t: 'A small pouch so it all stays together' },
    { id: 'cover', e: '🧥', t: 'A jacket or sweater to tie around my waist, just in case' },
    { id: 'wipes', e: '🧻', t: 'Tissues or wet wipes' },
    { id: 'wrap', e: '🛍️', t: 'A small bag for wrapping used pads' },
    { id: 'adult', e: '🤝', t: 'One trusted adult I can tell (mum, aunt, teacher or school nurse)' },
    { id: 'where', e: '📍', t: 'I know where the nearest toilet and bin are at school' },
    { id: 'date', e: '🗓️', t: 'I have noted the start date in my calendar' }
  ];

  /* ---------- small helpers ---------- */
  /* drop lone surrogate halves: encodeURIComponent throws on them, and they only come from hostile files */
  function noLone(s) {
    let r = '';
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF) { const d = s.charCodeAt(i + 1); if (d >= 0xDC00 && d <= 0xDFFF) { r += s[i] + s[i + 1]; i++; } } else if (c < 0xDC00 || c > 0xDFFF) r += s[i];
    }
    return r;
  }
  const tidy = (s, n) => typeof s === 'string' ? noLone(cleanStr(s, n * 3).replace(/\s+/g, ' ').trim()).slice(0, n).replace(/[\uD800-\uDBFF]$/, '').trim() : '';
  function cleanList(a, max, len) {
    if (!Array.isArray(a)) return [];
    const seen = new Set(), out = [];
    for (const s of a) { const t = tidy(s, len), k = t.toLowerCase(); if (!t || seen.has(k)) continue; seen.add(k); out.push(t); if (out.length >= max) break; }
    return out;
  }
  const pick = (a, list) => Array.isArray(a) ? list.filter(x => a.includes(x.id)).map(x => x.id) : [];
  const lookup = (list, id) => list.find(x => x.id === id) || null;

  function cleanCircle(a) {
    if (!Array.isArray(a)) return [];
    const used = new Set(), out = [];
    for (const p of a) {
      if (!p || typeof p !== 'object') continue;
      const n = tidy(p.n, MAX.nameLen); if (!n) continue;
      let id = typeof p.id === 'string' && /^[a-z0-9]{1,12}$/.test(p.id) ? p.id : '';
      if (!id || used.has(id)) { let k = 1; while (used.has('c' + k)) k++; id = 'c' + k; }
      used.add(id); out.push({ id, n, r: ROLE_IDS.includes(p.r) ? p.r : 'other' });
      if (out.length >= MAX.circle) break;
    }
    return out;
  }

  function defaults() { return { help: [], avoid: [], mine: { help: [], avoid: [] }, circle: [], lang: '', priv: null, kit: [] }; }
  function clean(raw) {
    const o = defaults();
    if (!raw || typeof raw !== 'object') return o;
    o.help = pick(raw.help, HELP); o.avoid = pick(raw.avoid, AVOID); o.kit = pick(raw.kit, KIT);
    const m = raw.mine && typeof raw.mine === 'object' ? raw.mine : {};
    o.mine.help = cleanList(m.help, MAX.custom, MAX.customLen); o.mine.avoid = cleanList(m.avoid, MAX.custom, MAX.customLen);
    o.circle = cleanCircle(raw.circle);
    o.lang = LANGS.includes(raw.lang) ? raw.lang : '';
    o.priv = typeof raw.priv === 'boolean' ? raw.priv : null;
    return o;
  }

  /* ---------- dates in her chosen language ---------- */
  function dateText(lang, dn, today) {
    const d = new Date(dn * DAY), w = d.getUTCDay(), m = d.getUTCMonth(), y = d.getUTCFullYear();
    const yr = today != null && new Date(today * DAY).getUTCFullYear() !== y ? ' ' + y : '';
    const plain = lang === 'en' ? WD.en[w] + ' ' + d.getUTCDate() + ' ' + MON.en[m] + yr : WD[lang][w] + ', ' + d.getUTCDate() + ' ' + MON[lang][m] + yr;
    return { plain, gen: lang === 'mr' ? plain + (yr ? ' च्या' : 'च्या') : plain };
  }
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] == null ? '' : v[k]);
  const label = (list, id, lang) => { const x = lookup(list, id); return x ? x[lang] || x.en : ''; };

  /* is a "coming up" message honest right now? Only when the app has a fresh prediction. */
  function soon(M, P, T) {
    if (!M || !P || P.stage === 'preg' || P.stage === 'meno') return null;
    const pr = M.pred; if (!pr || pr.stale || pr.nextStart == null || !isFinite(pr.nextStart)) return null;
    const d = pr.nextStart - T; if (d < 0 || d > 60) return null;
    return { date: pr.nextStart, days: d, margin: pr.margin > 0 ? Math.min(14, Math.round(pr.margin)) : 0 };
  }

  /* ---------- the message ----------
     o: { kind, lang, priv, to, date, margin, today, syms[], help[], avoid[], mine{help[],avoid[]}, withHelp, withAvoid }
     returns { ok, why?, kind, lang, to, head, sub, sections:[{h,items[]}], foot, text } */
  function message(o) {
    o = o || {};
    const lang = LANGS.includes(o.lang) ? o.lang : 'en', t = TXT[lang], kind = KINDS.includes(o.kind) ? o.kind : 'soon';
    const to = tidy(o.to, MAX.nameLen), v = {};
    let head = '', sub = '', foot = '';
    if (kind === 'soon') {
      if (o.date == null || !isFinite(o.date)) return { ok: false, why: 'nodate', kind, lang };
      const dt = dateText(lang, o.date, o.today), n = Math.round(+o.margin || 0);
      v.dateG = dt.gen; v.margin = n > 0 ? fill(t.margin, { n, unit: n === 1 ? t.day : t.days }) : '';
      head = fill(o.priv ? t.soonP : t.soon, v); foot = t.thanks;
    } else if (kind === 'hard') {
      const names = (Array.isArray(o.syms) ? SYMS.filter(x => o.syms.includes(x.id)) : []).map(x => x[lang] || x.en);
      head = fill(t.hard, { syms: names.length ? fill(t.syms, { list: names.join(', ') }) : '' }); foot = t.thanks;
    } else { head = t.menu; sub = t.menuIntro; }
    const mine = o.mine && typeof o.mine === 'object' ? o.mine : {}, sections = [];
    const items = (ids, list, own) => (Array.isArray(ids) ? list.filter(x => ids.includes(x.id)).map(x => x[lang] || x.en) : []).concat(cleanList(own, MAX.custom, MAX.customLen));
    if (o.withHelp !== false) { const a = items(o.help, HELP, mine.help); if (a.length) sections.push({ h: t.helpH, items: a }); }
    if (o.withAvoid !== false) { const a = items(o.avoid, AVOID, mine.avoid); if (a.length) sections.push({ h: t.avoidH, items: a }); }
    if (kind === 'menu' && !sections.length) return { ok: false, why: 'empty', kind, lang };
    /* her name for them (if she picked someone) sits on the first line, then one block per part */
    const blocks = [[to ? to + ',' : '', head, sub].filter(Boolean).join('\n')];
    sections.forEach(s => blocks.push(s.h + '\n' + s.items.map(i => '\u2022 ' + i).join('\n')));
    if (foot) blocks.push(foot);
    return { ok: true, kind, lang, to, head, sub, sections, foot, text: blocks.join('\n\n') };
  }

  /* the ready-made words, in her language */
  const wordsFor = age => WORDS.filter(w => !w.adult || age == null || age >= 18);
  const wordText = (id, lang) => { const w = lookup(WORDS, id); return w ? w[LANGS.includes(lang) ? lang : 'en'] : ''; };
  const rolesFor = age => ROLES.filter(r => r[0] !== 'partner' || age == null || age >= 18);

  /* links the screen opens when she taps: the chooser inside WhatsApp / the SMS app lets her pick the person,
     so no number is ever stored here */
  function waUrl(text) { try { return 'https://wa.me/?text=' + encodeURIComponent(noLone(String(text || ''))); } catch (e) { return ''; } }
  function smsUrl(text) { try { return 'sms:?&body=' + encodeURIComponent(noLone(String(text || ''))); } catch (e) { return ''; } }

  function count(t) {
    const c = clean(t);
    return { help: c.help.length + c.mine.help.length, avoid: c.avoid.length + c.mine.avoid.length, people: c.circle.length, kit: c.kit.length };
  }

  return { LANGS, LANG_NAME, KINDS, HELP, AVOID, SYMS, ROLES, WORDS, KIT, MAX, MON, WD, clean, defaults, message, soon, dateText, wordsFor, wordText, rolesFor, waUrl, smsUrl, count, tidy };
})();
