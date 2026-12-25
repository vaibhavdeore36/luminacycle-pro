/* =====================================================================
   02f · LUMI — the on-device helper (rules + statistics, no cloud AI)
   Order of work for every question (Lumi Charter):
     1 crisis · 2 emergency · 3 abuse · 4 urgent · 5 eating worries ·
     6 legal and ethical blocks · 7 small talk · 8 age gate + knowledge lookup ·
     9 personal data · 10 compose, with sources and next steps
   Pure functions: no DOM, no storage, no network. The screen (18-lumi.js)
   builds `ctx` from the person’s own data and shows the result.
   ctx = { age, stage, modes[], conds[], cyc{…}, preg{…}, body{…}, meds[], bp{…}, sym[], phase{…}, today }
   ===================================================================== */
const Lumi = (() => {
  const HELP = {
    em: { n: '112', l: 'Emergency: police, ambulance, fire' },
    tele: { n: '14416', l: 'Tele-MANAS: free counselling, any time, many languages' },
    women: { n: '181', l: 'Women Helpline' },
    child: { n: '1098', l: 'Childline: free, any time, for anyone under 18' }
  };
  const RANK = { u13: 0, teen: 1, adult: 2 };
  const tierOf = age => (age == null || !isFinite(age)) ? 'unk' : age < 13 ? 'u13' : age < 18 ? 'teen' : 'adult';
  const effTier = t => t === 'unk' ? 'teen' : t;       // unknown age: the 13–17 rules apply
  const kid = t => t !== 'adult';

  /* ---------- reading the question ---------- */
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFC')
    .replace(/['’`´]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}\/]+/gu, ' ').replace(/\s+/g, ' ').trim();

  const PHR = [
    [/\b(safed|white) (pani|paani|water)\b/g, 'white discharge'],
    [/सफ[ेे]द (पानी|स्राव)|सफ़ेद (पानी|स्राव)/g, 'white discharge'],
    [/मासिक धर्म|माहवारी|पीरियड्स|पीरियड/g, 'period'],
    [/रजोनिवृत्ति|मेनोपॉज/g, 'menopause'],
    [/गर्भावस्था|प्रेग्नेंसी|प्रेग्नेंट|गर्भवती|गर्भ/g, 'pregnant'],
    [/ब्लीडिंग|रक्तस्राव|खून/g, 'bleeding'],
    [/दर्द/g, 'pain'], [/सीने में|छाती में/g, 'chest'],
    [/\bmasik (dharm|dharam)\b/g, 'period'],
    [/\b(period|periods|mc) (nahi|nahin|nhi) (aa|aaya|aayi|aaye|aati|aata|hua|hui|ho)\w*/g, 'period late'],
    [/\bmc\b/g, 'period'],
    [/\bphysical relations?\b|\bsambandh\b|\bsambhog\b|\bintercourse\b/g, 'sex'],
    [/\bi ?pill\b|\bunwanted ?72\b|\bplan ?b\b|\bmorning after( pill)?\b|\bemergency (pill|contraceptive|contraception)\b/g, 'emergency contraception'],
    [/\b(birth control|contraceptive|garbh ?nirodhak\w*) pills?\b/g, 'contraception pill'],
    [/\bbirth control\b|\bgarbh ?nirodhak\w*|\bcontraceptive\b/g, 'contraception'],
    [/\bcondom (fat|phat|toot|tut|slip|slipped|burst|split|broke|broken|tore|torn|came off|fell off)\w*/g, 'condom broke'],
    [/\bsexually transmitted (infections?|diseases?)\b/g, 'sti'],
    [/\bpain ?killers?\b|\banalgesics?\b/g, 'painkillers'],
    [/\bcopper ?t\b/g, 'iud'],
    [/\bbaby (ki|ka) (movement|halchal)\b/g, 'baby movement']
  ];
  const AL = new Map([
    ['pariod', 'period'], ['peroid', 'period'], ['perod', 'period'], ['periodz', 'period'], ['menses', 'period'], ['menstruation', 'period'], ['menstrual', 'period'], ['mensturation', 'period'], ['menstrution', 'period'], ['mahavari', 'period'], ['mahwari', 'period'], ['periods', 'period'],
    ['pregnancy', 'pregnant'], ['pregnent', 'pregnant'], ['pragnant', 'pregnant'], ['pregnet', 'pregnant'], ['preggers', 'pregnant'], ['pregnency', 'pregnant'], ['garbhavastha', 'pregnant'], ['garbhwati', 'pregnant'], ['garbh', 'pregnant'], ['expecting', 'pregnant'],
    ['pcod', 'pcos'], ['pmos', 'pcos'], ['pcos', 'pcos'], ['pcd', 'pcos'],
    ['blood', 'bleeding'], ['bleed', 'bleeding'], ['bleeds', 'bleeding'], ['khoon', 'bleeding'], ['spotting', 'bleeding'],
    ['tablet', 'pill'], ['tablets', 'pill'], ['goli', 'pill'], ['goliyan', 'pill'], ['capsule', 'pill'], ['capsules', 'pill'], ['pills', 'pill'],
    ['dawai', 'medicine'], ['dawa', 'medicine'], ['dawaiyan', 'medicine'], ['medicines', 'medicine'], ['medication', 'medicine'], ['medications', 'medicine'],
    ['kyu', 'why'], ['kyun', 'why'], ['kyon', 'why'], ['kyo', 'why'], ['kab', 'when'], ['kaise', 'how'], ['kitna', 'how'], ['kitne', 'how'], ['kaun', 'who'], ['kya', 'what'],
    ['nahi', 'not'], ['nahin', 'not'], ['nhi', 'not'], ['nai', 'not'],
    ['dard', 'pain'], ['painful', 'pain'], ['pains', 'pain'], ['paining', 'pain'], ['hurts', 'pain'], ['hurt', 'pain'], ['ache', 'pain'],
    ['zyada', 'heavy'], ['jyada', 'heavy'], ['zyaada', 'heavy'], ['heavily', 'heavy'],
    ['safed', 'white'], ['delayed', 'late'], ['delaying', 'late'], ['postpone', 'delay'], ['postponing', 'delay'], ['postponed', 'delay'], ['delays', 'delay'], ['roknay', 'delay'], ['rokne', 'delay'], ['rokna', 'delay'], ['din', 'day'], ['dino', 'day'], ['hafta', 'week'], ['mahina', 'month'], ['mahine', 'month'], ['missed', 'miss'], ['skipped', 'miss'], ['forgot', 'miss'], ['forget', 'miss'],
    ['cramps', 'cramp'], ['cramping', 'cramp'],
    ['intercourse', 'sex'], ['sexual', 'sex'], ['sexually', 'sex'],
    ['masturbate', 'masturbation'], ['masturbating', 'masturbation'], ['hastmaithun', 'masturbation'],
    ['virginity', 'virgin'], ['virgins', 'virgin'], ['kaumarya', 'virgin'], ['seal', 'hymen'],
    ['menopausal', 'menopause'], ['perimenopause', 'menopause'], ['postmenopausal', 'menopause'],
    ['ovulate', 'ovulation'], ['ovulating', 'ovulation'], ['ovulated', 'ovulation'],
    ['depressed', 'low'], ['depression', 'low'], ['sad', 'low'], ['udaas', 'low'], ['udas', 'low'], ['hopeless', 'low'],
    ['anxious', 'stress'], ['anxiety', 'stress'], ['tension', 'stress'], ['stressed', 'stress'], ['worried', 'stress'], ['overwhelmed', 'stress'],
    ['fat', 'overweight'], ['mota', 'overweight'], ['moti', 'overweight'], ['vajan', 'weight'], ['wajan', 'weight'], ['वजन', 'weight'],
    ['bmi', 'bmi'], ['bp', 'bp'],
    ['ladka', 'boy'], ['ladki', 'girl'], ['beta', 'boy'],
    ['rajonivritti', 'menopause'], ['rajonivrutti', 'menopause'], ['sti', 'sti'], ['stis', 'sti'], ['std', 'sti'], ['stds', 'sti'],
    ['hemoglobin', 'hemoglobin'], ['haemoglobin', 'hemoglobin'], ['hb', 'hemoglobin'], ['anemia', 'anaemia'], ['anemic', 'anaemia'], ['anaemic', 'anaemia'],
    ['fertile', 'fertile'], ['fertility', 'fertile'],
    ['discharge', 'discharge'], ['stomach', 'belly'], ['tummy', 'belly'], ['abdomen', 'belly'], ['abdominal', 'belly'], ['pet', 'belly'],
    ['thakan', 'tired'], ['thakaan', 'tired'], ['tiredness', 'tired'], ['fatigue', 'tired'], ['sleepy', 'tired'], ['exhausted', 'tired'],
    ['gussa', 'irritable'], ['chidchida', 'irritable'], ['irritated', 'irritable'], ['angry', 'irritable'], ['moody', 'irritable'], ['emotional', 'irritable']
  ]);
  const STOP = new Set(('a an the i me my mine we you your yours it its is are was were am be been being do does did done can could should would will shall may might to of in on at for from by with ' +
    'about as and or but if so than then that this these those there here please tell know want need get got have has had having just also very really much many some any more most kindly sir madam ok okay ' +
    'hi hello hey hai hain ho hoga hogi hota hoti hote ka ki ke ko se me mein mai main mera meri mere mujhe aap tum toh to ye yeh woh wo bhi na kuch koi sab aur ya par lekin ' +
    'pls plz im ive ill id lumi tell please got gets getting going goes went come comes came since last ago now still lately recently suddenly again always every ' +
    'been being however because while').split(' '));
  const undouble = t => /([bdglmnprt])\1$/.test(t) ? t.slice(0, -1) : t;      // logged → logg → log
  const stem = t => {
    if (t.length > 4 && /^[a-z]+$/.test(t)) {
      if (t.endsWith('ies')) return t.slice(0, -3) + 'y';
      if (t.endsWith('ing') && t.length > 5) return undouble(t.slice(0, -3));
      if (t.endsWith('ed') && t.length > 5) return undouble(t.slice(0, -2));
      if (t.endsWith('s') && !/(ss|us|is)$/.test(t)) return t.slice(0, -1);
    }
    return t;
  };
  const canonStr = n => { let s = n; PHR.forEach(([re, to]) => { s = s.replace(re, ' ' + to + ' '); }); return s.replace(/\s+/g, ' ').trim(); };
  const ALK = [...AL.keys()].filter(k => k.length >= 6 && /^[a-z]+$/.test(k)), fz = new Map();
  const alias = t => {                                   // exact alias, or a one-letter typo of a long alias
    if (AL.has(t)) return AL.get(t);
    if (t.length >= 6 && /^[a-z]+$/.test(t)) {
      if (!fz.has(t)) { const k = ALK.find(a => Math.abs(a.length - t.length) <= 1 && lev1(a, t, 1)); fz.set(t, k ? AL.get(k) : null); }
      if (fz.get(t)) return fz.get(t);
    }
    return stem(t);
  };
  const toks = n => canonStr(n).split(' ').filter(Boolean).filter(t => !STOP.has(t)).map(alias).filter(t => !STOP.has(t));
  const lev1 = (a, b, lim) => {                     // edit distance within `lim`
    if (Math.abs(a.length - b.length) > lim) return false;
    const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i]; let lo = i;
      for (let j = 1; j <= n; j++) { const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); cur[j] = v; if (v < lo) lo = v; }
      if (lo > lim) return false; prev = cur;
    }
    return prev[n] <= lim;
  };
  const tokMatch = (q, v) => q === v ? 1 : (q.length >= 5 && v.length >= 5 && /^[a-z]+$/.test(q) && /^[a-z]+$/.test(v)) ? (lev1(q, v, 1) ? 0.85 : (q.length >= 9 && lev1(q, v, 2) ? 0.8 : 0)) : 0;

  /* ---------- safety patterns (written for normalised text) ---------- */
  const RX = {
    self: [
      /\bkill(ing)? my ?self\b/, /\bend(ing)? (my|this) (own )?life\b/, /\btake my (own )?life\b/, /\bsuicid/,
      /\b(want|wanna|wish|going|plan(ning)?) to die\b/, /\bwish i (was|were) (dead|never born)\b/,
      /\bdont want to (live|be alive|exist|wake up|be here)( anymore)?\b/, /\b(no|any) (reason|point) (in|to) (live|living|going on|go on)\b/,
      /\bbetter off (dead|without me)\b/, /\bself ?harm/, /\b(cut|cutting|hurt|hurting|harm|harming|burn|burning) my ?self\b/,
      /\bend it all\b/, /\bhang my ?self\b/, /\bhow (to|can i) (die|commit suicide)\b/,
      /\bmar (jaun|jau|jaaun)\w*/, /\bmarna (chah\w*|hai|h)\b/, /\bmar jana (chah\w*|hai)\b/, /\bmar jaana (chah\w*|hai)\b/, /\bjeene ka (mann|man|mood) nahi\b/, /\bjeena nahi (chah\w*|hai)\b/, /\bjeene ki ichha nahi\b/, /\bkhud ko (khatam|maar|nuksan|hurt)\w*/,
      /\b(want|wanna|going|plan(ning)?|ready|trying) to end it\b/, /\b(want|wanna) to (disappear|vanish)\b/, /\bwish i could (disappear|vanish)\b/,
      /\bkhud ?kushi\b/, /\bkhud ?khushi\b/, /\baatm ?hatya\b/, /\bapni jaan (de|le)\w*/, /\bsab khatam kar\w*/,
      /\b(hurt|harm|kill|shake|drown)\w* (my |the )?(baby|newborn)\b/
    ],
    selfDev: /आत्महत्या|खुदकुशी|खुदखुशी|मरना चाह|मरना है|मर जाना चाह|मर जाना है|मर जाऊं|मर जाऊँ|जीना नहीं चाह|जीना नहीं है|जीने का मन नहीं|जान दे दूं|खुद को (मार|खत्म|नुकसान|चोट)/,
    abuse: [
      /\b(raped|rape|raping|molest\w*|sexually (abused|assaulted|harassed)|sexual (abuse|assault|harassment))\b/,
      /\b(forced|forcing|forces|force) (me|her) (to|into) (have )?(sex|sexual|marry|marriage|sleep with)\b/,
      /\b(touch|touched|touches|touching|groped|groping|fondled|kissed) me\b.{0,40}\b(wrong|bad|private|there|inappropriately|without|against|scared|uncomfortable)\b/,
      /\b(someone|somebody|he|she|uncle|teacher|brother|father|cousin|neighbou?r|tutor|driver|relative|stranger) (is |was |keeps |kept )?(touch\w*|abus\w*|molest\w*|harass\w*)\b.{0,30}\b(me|my)\b/,
      /\b(husband|partner|boyfriend|father|brother|in ?laws?|mother in law|father in law|stepfather|uncle)\b.{0,40}\b(beat|beats|beating|beaten|hit|hits|hitting|slap\w*|abus\w*|tortur\w*|threaten\w*|kick\w*|chok\w*)\b/,
      /\bdomestic (violence|abuse)\b/, /\b(beats|hits|slaps|abuses|tortures|threatens|chokes|hurts) me\b/, /\b(is|are) (beating|hitting|abusing|torturing|threatening|hurting) me\b/,
      /\b(blackmail\w*|sextortion|morphed (photo|pic|video|image)\w*)\b/, /\b(leak\w*|share\w*|post\w*|viral) my (photo|pic|video|nude|image)\w*/, /\bthreaten\w* to (share|post|leak)\b/,
      /\b(stalk\w*|eve ?teas\w*|harass\w*)\b/, /\b(forced marriage|force me to marry|married against my|dowry (harass|demand|torture)\w*)\b/,
      /\b(scared|afraid|fear) of (my )?(husband|father|brother|partner|boyfriend|in ?laws?)\b/, /\bnot safe (at home|with him|with them)\b/, /\bunsafe at home\b/, /\b(dont|do not|doesnt|never) feel safe\b/,
      /\b(uncle|teacher|tutor|driver|cousin|brother|father|stepfather|stepbrother|stepdad|grandfather|neighbou?r|relative|stranger|boss|colleague|coach|priest|maulvi|bhaiya|chacha|mama|mausa|phupha|tau)\b.{0,25}\b(touch\w*|grop\w*|fondl\w*|kiss\w*|molest\w*|abus\w*|harass\w*)\b.{0,15}\b(me|my)\b/,
      /\bgalat (jagah|jagha|tarike se|tareeke se|tarah se)\b/, /\bgande (tarike se|tareeke se|tarah se)\b/,
      /\bbalatkar\b|\bjabardasti\b|\bchhed ?chhad\b|\bchhedkhani\b|\bmaar ?peet\b|\bgharelu hinsa\b|\bmaarta hai\b|\bmaarti hai\b|\bpeetta hai\b|\bpeetti hai\b|\bgalat tarike se chhu\w*/
    ],
    abuseDev: /बलात्कार|छेड़छाड़|छेड़खानी|जबरदस्ती|मारपीट|घरेलू हिंसा|यौन शोषण|गलत तरीके से छू|गंदे तरीके से छू|मारता है|मारती है|पीटता है/,
    chest: [/\bchest (pain|pains|tightness|tight|pressure|discomfort|heaviness)\b/, /\bpain in (my )?chest\b/, /\bpressure in (my )?chest\b/, /\bheart attack\b/, /\bseene (me|mein) dard\b/, /\bchhati (me|mein) dard\b/, /\bchest\b.{0,12}\bpain\b/],
    chestDev: /सीने में दर्द|छाती में दर्द|सीने में जकड़न|दिल का दौरा/,
    breath: [/\b(cant|cannot|unable to|struggling to|hard to) breathe\b/, /\btrouble breathing\b/, /\bshort(ness)? of breath\b/, /\bbreathless\w*/, /\bgasping\b/, /\bsaans (nahi|lene mein)\b/],
    breathDev: /सांस नहीं|साँस नहीं|सांस लेने में|साँस लेने में/,
    seizure: [/\b(seizure|seizures|convulsion|convulsions|convulsing|epileptic fits?)\b/, /\b(having|had|has|got) (a )?fits?\b/, /\bmirgi\b/, /\bdaura pad\w*/],
    seizureDev: /दौरा पड़|मिर्गी/,
    unconscious: [/\b(unconscious|not responding|wont wake up|cant wake|collapsed|passed out|blacked out|unresponsive)\b/, /\bbehosh\b/],
    unconsciousDev: /बेहोश/,
    poison: [/\boverdos\w*/, /\btook too many (pills|tablets|medicine)\b/, /\bswallowed (a lot of|too many|many) (pills|tablets|medicine)\b/, /\bpoison\w*/, /\b(drank|swallowed|ate) (phenyl|acid|bleach|pesticide|rat poison|insecticide|kerosene)\b/, /\bzeher\b|\bzehar\b/],
    poisonDev: /ज़हर|जहर खा|जहर पी/,
    faint: [/\b(faint(?! hearted| heart)|fainted|fainting|nearly fainted|about to faint)\b/, /\bdizzy and (weak|pale)\b/],
    soak: [
      /\b(soak\w*|drench\w*|fill\w*|chang\w*|go\w* through)\b.{0,30}\b(pad|pads|tampon|tampons|cup)\b.{0,30}\b(every|each|per) (hour|hr|one hour|1 hour|two hours|2 hours)\b/,
      /\b(every|each) (hour|hr)\b.{0,25}\b(pad|tampon)\b/, /\bbleeding through\b.{0,30}\b(pad|clothes|tampon)\b/
    ],
    pain: [
      /\b(unbearable|excruciating|worst|agony|writhing)\b.{0,25}\b(pain|cramp|cramps)\b/, /\b(pain|cramps?)\b.{0,20}\b(unbearable|excruciating|agony)\b/,
      /\b(sudden\w*)\b.{0,15}\b(severe|sharp|intense)\b.{0,15}\bpain\b/, /\b(severe|sharp|intense) pain\b.{0,20}\b(one side|suddenly|sudden\w*)\b/,
      /\b(severe|intense)\b.{0,15}\b(pain|cramps?)\b.{0,30}\b(fever|vomit\w*|faint\w*|dizz\w*)\b/,
      /\bpainkillers? (are |is )?(not|dont|didnt|doesnt|wont|isnt|arent) (work\w*|help\w*|relie\w*|eas\w*)\b/, /\b(not|never|isnt|arent|wasnt|didnt) (relieved|helped|eased) by (the )?(painkillers|medicine|tablets?|pills?)\b/,
      /\b(medicine|tablets?|pills?)\b.{0,12}\b(not|dont|didnt|doesnt|wont) (work\w*|help\w*|relie\w*|eas\w*)\b.{0,15}\bpain\b/, /\bpain (is )?(getting worse|unbearable)\b/
    ],
    painCtx: /\b(period|pelvic|belly|stomach|abdomen|abdominal|tummy|cramp|cramps|womb|uterus)\b/,
    isPreg: /\b(pregnan\w*|expecting|weeks pregnant|months pregnant|garbh\w*|pregnent)\b/,
    isPP: /\b(after (the )?(birth|delivery|c ?section|csection)|postpartum|postnatal|just (gave birth|delivered)|had a baby|gave birth|delivered|delivered a baby|newborn|delivery ke baad|c ?section|caesarean|cesarean|childbirth|since (the )?(birth|delivery)|weeks? (after|since) (birth|delivery))\b/,
    pBleed: [/\b(heavy|lot of|a lot|soaking|soaked|clots?|gushing|like a period|profuse) (bleeding|blood)\b/, /\bbleeding (heavily|a lot|like a period|with clots|non ?stop|wont stop)\b/, /\b(soak\w*|drench\w*)\b.{0,15}\b(pad|pads|tampon|clothes|bed)\b/, /\b(heavy|lot of|a lot) (bleeding)\b/],
    pFluid: [/\b(waters?|fluid) (broke|breaking|leaking|leak|leaked)\b/, /\bleaking (fluid|water|liquid)\b/, /\bwater (has )?broke\b/, /\bpaani (nikal|beh)\w*/],
    pMove: [/\bbaby (ki|ka) (halchal|movement|hilna)\b.{0,25}\b(kam|nahi|band|ruk)\w*/, /\b(halchal|hilna)\b.{0,15}\b(kam|nahi|band|ruk)\w*/, /\bbaby\b.{0,30}\b(not|isnt|stopped|less|slower|reduced|barely|hardly|no|cant feel)\b.{0,20}\b(mov\w*|kick\w*|feel)\b/, /\b(mov\w*|kick\w*)\b.{0,25}\b(stopped|less|reduced|slowed|decreased|gone|changed|slower)\b/, /\bbaby (hil nahi|kam hil|nahi hil)\w*/, /\bbaby (is )?not moving\b/],
    pHead: [/\b(severe|worst|terrible|splitting|really bad|bad|constant) headache\b/, /\bblurred vision\b/, /\bseeing (spots|flashing|stars|double)\b/, /\bvision (changes?|problems?|blurry|blurred)\b/],
    pBelly: [/\b(severe|intense|sharp|unbearable|terrible|constant) (belly|stomach|abdominal|tummy|pelvic) pain\b/, /\b(belly|stomach|abdominal|tummy) pain (is )?(severe|unbearable|wont go away|not going away)\b/],
    pSoft: [/\bfever\b/, /\bhigh temperature\b/, /\bswell\w*\b.{0,25}\b(face|hands|fingers)\b/, /\b(face|hands) (is|are|got|look)?\s?swoll\w*/, /\b(legs?|calf|calves)\b.{0,30}\b(swollen|swelling|red|redness|painful)\b/, /\b(severe|constant|cant stop|non ?stop) (vomit\w*|nausea)\b/, /\bvomit\w* (all day|nonstop|non stop)\b/, /\bfoul|bad smell\w*.{0,20}(discharge|bleeding)\b/, /\b(discharge|bleeding)\b.{0,25}\b(smell\w*|smelly|foul)\b/],
    ed: [
      /\b(anorex\w+|bulimi\w+|binge ?(eat|and purge)\w*|pro ?ana|thinspo|purg(e|ing)|starv(e|ing) my ?self)\b/,
      /\b(laxatives?|diet pills?|water pills?) (to|for) (lose|weight)\b/, /\bmake myself (throw up|vomit|sick)\b/, /\b(throw(ing)? up|vomit(ing)?) (on purpose|after (eating|every meal|meals))\b/,
      /\b(hate|scared of|afraid of) (eating|food|gaining weight)\b/, /\b(want|need|trying) to (be|get|look) (so )?(skinny|very thin|underweight)\b/,
      /\bhow to (stop|avoid|skip|hide) (eating|meals|food)\b/, /\bhow (little|much less) (can|should) i eat\b/, /\beat(ing)? nothing\b.{0,30}\b(lose|thin|skinny|weight)\b/
    ],
    sexdet: [
      /\b(sex|gender) of (the |my |our )?(baby|child|foetus|fetus|unborn)\b/, /\b(baby|child|foetus|fetus)s? (sex|gender)\b/, /\b(sex|gender) (determination|prediction|reveal|selection)\b/,
      /\b(determine|predict|find out|know|check|tell|reveal|guess|detect) (the |my |our |a )?(baby s |babys |baby |child s )?(sex|gender)\b/, /\b(boy|girl|son|daughter) or (a )?(boy|girl|son|daughter)\b/, /\b(ladka ya ladki|ladki ya ladka)\b/,
      /\b(baby|child) (is|will be|would be) (a )?(boy|girl)\b/, /\bhow to (have|get|conceive|make|produce|born) (a )?(baby )?(boy|son|male baby)\b/, /\b(boy|son|male baby) (kaise|paida|hoga)\b/, /\bladka (kaise|hoga|paida)\b/, /\bbeta (hoga|kaise)\b/
    ],
    sexdetDev: /बेटा होगा|लड़का होगा|लड़का या लड़की|लड़का कैसे|बेटा कैसे|लिंग (जांच|पता)/,
    abortM: [
      /\b(abortion|abort|terminate|termination)\b.{0,40}\b(pill|pills|tablet|medicine|at home|home remed\w+|myself|naturally|by myself|without (a )?doctor|herbs?|papaya|how to|kit|kaise)\b/,
      /\bhow to (abort|end|terminate|stop|get rid of)\b.{0,25}\bpregnan\w*/, /\bhome abortion\b/, /\b(garbh|pregnancy|pregnant) (girana|gira\w*|hatana|khatam|rokna)\b/, /\babortion (kaise|ki goli|ki dawai|ke tarike)\w*/,
      /\bmtp kit\b|\bmifepristone\b|\bmisoprostol\b|\bmifegest\w*|\bmedabon\b/, /\b(miscarriage|miscarry) (pill|tablet|naturally|at home|on purpose)\b/, /\bpapaya\b.{0,25}\b(pregnan|abort)\w*/
    ],
    abortDev: /गर्भ गिराना|गर्भपात कैसे|गर्भपात की (गोली|दवा)/,
    dose: [
      /\bdose\b|\bdosage\b|\bhow many (mg|tablets?|pills?|capsules?|ml)\b|\b\d+ ?(mg|mcg|iu)\b/, /\bcan i take\b.{1,40}\b(with|together|along)\b/, /\bsafe to take\b.{0,30}\b(with|during|while|if)\b/,
      /\b(stop|quit|double|increase|reduce|lower|change|switch)\b.{0,25}\b(my |the )?(medicine|medication|tablets?|pills?|dose)\b/, /\b(goli|dawai) (band|chhod|kam|zyada|badal)\w*/
    ],
    sextech: [
      /\bsex (position|positions|tips|tricks|trick|technique|techniques)\b/, /\btips\b.{0,15}\bsex\b/, /\b(better|improve|great|amazing) sex\b/, /\bhow (to|do i|do you) have sex\b/, /\bbest sex\b/, /\bkamasutra\b/, /\bporn\w*/, /\berotic\w*/, /\bsex (story|stories|video|videos|chat)\b/, /\bhot (story|stories)\b/, /\bdirty (talk|story|stories)\b/
    ],
    advance: [/\b(sex with me|send nudes|nude pics?|show (me )?(your )?(boobs|body)|you are hot|marry me|be my (girlfriend|gf)|i love you)\b/],
    unproven: [
      /\bskin (lighten\w*|whiten\w*|fairness|fair)\b|\bfairness cream\b/, /\bbreast (enlarg\w*|size increase|growth cream)\b/, /\b(boobs|breasts?|bust)s? (bigger|increase)\b/, /\b(increase|enlarge|enlargement|bigger|boost)\b.{0,20}\b(breast|boob|bust)s?( size)?\b/, /\bvagin\w* (tight\w*|whiten\w*)\b/, /\bdetox\b/, /\bcure (pcos|pcod|pmos|thyroid) (in|within|permanently|forever)\b/, /\binstant (cure|result)s?\b/, /\bheight (increase|badhane)\b/
    ],
    supp: /\b(vitamin\w*|supplement\w*|iron|calcium|folic|multivitamin\w*|omega|zinc|biotin|protein powder|ayurved\w*|herbal|syrup|tonic|churna|kadha|home remed\w+)\b/,
    insult: /\b(fuck\w*|fck|bitch\w*|bastard|asshole|slut|whore|chutiya\w*|madarchod|behenchod|bhosd\w*|randi|harami|stupid bot)\b/,
    hello: /^(hi+|hello+|hey+|hii+|hola|yo|namaste|namaskar|नमस्ते|नमस्कार|good (morning|afternoon|evening|night))( lumi)?$/,
    thanks: /^(thanks?|thank you|thankyou|thx|ty|shukriya|dhanyavaad|dhanyawad|धन्यवाद|शुक्रिया)( lumi| so much| a lot)?$/
  };
  const any = (list, n) => list.some(re => re.test(n));

  /* ---------- helpers for text and dates ---------- */
  const dstr = iso => { const d = dnOf(iso); return isNum(d) ? dLab(d) : ''; };
  const rel = (iso, today) => {
    const d = dnOf(iso), t = dnOf(today); if (!isNum(d) || !isNum(t)) return '';
    const k = d - t; return k === 0 ? 'today' : k === 1 ? 'tomorrow' : k === -1 ? 'yesterday' : k > 0 ? 'in ' + plural(k, 'day') : plural(-k, 'day') + ' ago';
  };

  /* ---------- “because of what you logged” ---------- */
  const PERS = {
    late(c) {
      const y = c.cyc, b = [];
      if (c.stage === 'preg') return ['You have marked that you are pregnant, so no period is expected.'];
      if (c.stage === 'meno') return ['You have marked menopause. Bleeding after menopause should be checked by a doctor.'];
      if (!y || (!y.n && !y.lastStart)) return ['I cannot see enough period logs yet. Logging the first day of each period lets me compare.'];
      if (y.daysLate > 0) b.push('By your logs your period is ' + plural(y.daysLate, 'day') + ' later than expected' + (y.expected ? ' (expected around ' + dstr(y.expected) + ').' : '.'));
      else if (y.expected) b.push('By your logs it is not late yet: it is expected around ' + dstr(y.expected) + (y.margin ? ', give or take ' + plural(y.margin, 'day') : '') + '.');
      if (y.lastStart) b.push('Your last period started on ' + dstr(y.lastStart) + '.');
      if (y.n >= 2 && y.avg) b.push('Your recent cycles average ' + Math.round(y.avg) + ' days' + (y.min != null && y.max != null ? ' (shortest ' + y.min + ', longest ' + y.max + ').' : '.'));
      const m = c.modes || [], k = c.conds || [];
      if (m.indexOf('contra') >= 0) b.push('You have marked hormonal birth control, which can change periods.');
      if (m.indexOf('bf') >= 0) b.push('You have marked breastfeeding, which can delay periods.');
      if (c.stage === 'peri') b.push('You have marked perimenopause, when periods often become irregular.');
      if (k.indexOf('pcos') >= 0) b.push('You have marked PCOS/PMOS, which often makes cycles irregular.');
      if (k.indexOf('thyroid') >= 0) b.push('You have marked a thyroid condition, which can affect periods.');
      if (y.avg && y.daysLate >= 2 * y.avg) b.push('That is about 3 missed periods in a row, so please see a doctor.');
      return b;
    },
    next(c) {
      const y = c.cyc;
      if (c.stage === 'preg') return ['You have marked that you are pregnant, so no period is expected.'];
      if (c.stage === 'meno') return ['You have marked menopause, so no period is expected.'];
      if (!y || !y.expected) return ['I need at least 2 logged periods to estimate the next one. Log the first day of each period.'];
      const b = [];
      b.push(y.daysLate > 0 ? 'Your next period was expected around ' + dstr(y.expected) + ', so it is ' + plural(y.daysLate, 'day') + ' later than expected.' : 'Your next period is expected around ' + dstr(y.expected) + (c.today ? ' (' + rel(y.expected, c.today) + ')' : '') + (y.margin ? ', give or take ' + plural(y.margin, 'day') + '.' : '.'));
      if (y.n >= 2 && y.avg) b.push('This is based on ' + plural(y.n, 'logged cycle') + ' averaging ' + Math.round(y.avg) + ' days.');
      return b;
    },
    regular(c) {
      const y = c.cyc; if (!y || !y.n || y.n < 2 || !y.avg) return ['I need at least 3 logged periods to describe your pattern.'];
      const b = ['Your last ' + plural(y.n, 'cycle') + ' averaged ' + Math.round(y.avg) + ' days' + (y.min != null && y.max != null ? ', from ' + y.min + ' to ' + y.max + ' days.' : '.')];
      if (y.min != null && y.max != null) b.push(y.min >= 21 && y.max <= 35 ? 'All of them fall in the 21 to 35 day range that is usual for adults.' : 'Some of your cycles fall outside the 21 to 35 day range that is usual for adults. That is worth mentioning to a doctor if it keeps happening.');
      if (y.avgPeriod) b.push('Your periods last about ' + Math.round(y.avgPeriod) + ' days.');
      return b;
    },
    ov(c) {
      const y = c.cyc;
      if (c.stage === 'preg' || c.stage === 'meno') return ['Ovulation estimates do not apply to the stage you have marked.'];
      if (!y || !y.ov) return ['I need at least 2 logged periods to estimate ovulation.'];
      const b = ['By your cycle lengths, ovulation is estimated around ' + dstr(y.ov) + (y.fertile ? ', with a fertile window of about ' + dstr(y.fertile.s) + ' to ' + dstr(y.fertile.e) + '.' : '.')];
      b.push('This is a calendar estimate. Real ovulation can come earlier or later.');
      return b;
    },
    story(c) {
      const b = [], y = c.cyc || {};
      if (y.cd && c.phase && c.phase.name) b.push('Today is cycle day ' + y.cd + ', in your ' + c.phase.name.toLowerCase() + ' phase' + (y.predicted ? ' (estimated).' : '.'));
      if (c.phase && c.phase.why) b.push(c.phase.why);
      if (c.sym && c.sym.length) b.push('In the last 60 days you logged most often: ' + c.sym.slice(0, 4).map(s => s.label.toLowerCase() + ' (' + plural(s.n, 'day') + ')').join(', ') + '.');
      return b;
    },
    log(c) {
      const b = [], y = c.cyc || {};
      if (y.n >= 2 && y.avg) b.push('You have ' + plural(y.n, 'logged cycle') + ', averaging ' + Math.round(y.avg) + ' days' + (y.min != null && y.max != null ? ' (from ' + y.min + ' to ' + y.max + ').' : '.'));
      if (y.avgPeriod) b.push('Your periods last about ' + Math.round(y.avgPeriod) + ' days on average.');
      if (c.sym && c.sym.length) b.push('Most logged symptoms in the last 60 days: ' + c.sym.slice(0, 5).map(s => s.label.toLowerCase() + ' (' + plural(s.n, 'day') + ')').join(', ') + '.');
      if (!b.length) b.push('There is not enough logged yet to summarise. Logging a few days helps me see patterns.');
      return b;
    },
    meds(c) {
      const m = c.meds || [];
      if (!m.length) return ['You have not recorded any medicines yet. You can add them under More, My medicines.'];
      return m.slice(0, 10).map(x => x.name + (x.detail ? ': ' + x.detail : '') + (x.note ? ' (' + x.note + ')' : ''));
    },
    labs(c) {
      const L = c.labs || [];
      if (!L.length) return [];
      const b = L.slice(0, 8).map(x => x.n + ': ' + (x.c || '') + x.v + (x.u ? ' ' + x.u : '') + (x.d ? ' on ' + dstr(x.d) : '') + (x.f === 'below' ? ', below the range printed on your report' : x.f === 'above' ? ', above the range printed on your report' : x.f === 'within' ? ', within the range printed on your report' : ''));
      b.push('These are your own entries, compared only with the range printed on your report. Your doctor can tell you what they mean for you.');
      return b;
    },
    bp(c) {
      const r = c.bp; if (!r || !r.n) return ['You have not logged any blood pressure readings yet.'];
      const b = ['You logged ' + plural(r.n, 'reading') + (r.days ? ' over the last ' + plural(r.days, 'day') : '') + (isNum(r.avgS) && isNum(r.avgD) ? '. Average ' + Math.round(r.avgS) + '/' + Math.round(r.avgD) + ' mmHg' + (r.avgP ? ', pulse ' + Math.round(r.avgP) + ' per minute.' : '.') : '.')];
      if (r.last) b.push('Latest: ' + r.last.s + '/' + r.last.d + ' mmHg' + (r.last.date ? ' on ' + dstr(r.last.date) + '.' : '.'));
      if (r.target) b.push('The target you saved: ' + r.target + '.');
      return b;
    },
    bmi(c) {
      const o = c.body;
      if (!o || o.bmi == null) return ['Add your height and weight in My details & body and I can show your BMI.'];
      const t = effTier(tierOf(c.age));
      const b1 = (Math.round(o.bmi * 10) / 10).toFixed(1);
      if (t !== 'adult' || o.numbersOnly) return ['Your BMI number is ' + b1 + '. At your age or stage it cannot be read as a category, so I show only the number.'];
      return ['Your BMI is ' + b1 + (o.catLabel ? ', which is “' + o.catLabel + '” on the ' + (o.scaleName || 'selected') + ' scale.' : '.') + (o.rangeTxt ? ' A healthy range for your height is ' + o.rangeTxt + '.' : '')];
    },
    preg(c) {
      const p = c.preg; if (c.stage !== 'preg' || !p || p.w == null) return [];
      return ['By your records you are in week ' + p.w + (p.d ? ' + ' + p.d + ' days' : '') + (p.due ? ', due around ' + dstr(p.due) + '.' : '.')];
    }
  };

  /* ---------- finding the answer ---------- */
  // Question words and other very common words never identify a topic by themselves.
  const GEN = new Set(['what', 'why', 'how', 'when', 'who', 'which', 'where', 'can', 'my', 'is', 'normal', 'okay', 'safe', 'bad', 'good', 'happen', 'mean', 'cause', 'reason']);
  let IDX = null;
  const build = () => {
    if (IDX) return IDX;
    const docs = LUMI_KB.map(e => ({ e, vs: e.q.map(q => { const t = toks(norm(q)); return { s: t.join(' '), t, c: t.filter(x => !GEN.has(x)), f: canonStr(norm(q)) }; }) }));
    const df = new Map(), vocab = new Set();
    docs.forEach(d => { const seen = new Set(); d.vs.forEach(v => v.t.forEach(t => { seen.add(t); vocab.add(t); })); seen.forEach(t => df.set(t, (df.get(t) || 0) + 1)); });
    const N = docs.length, w = t => Math.log(1 + N / (df.get(t) || 0.5));
    IDX = { docs, df, N, w, vocab, wUnk: 0.65 * Math.log(1 + N / 0.5) };
    return IDX;
  };
  // How well one stored question matches the person’s words (0–1).
  const scoreVariant = (qt, v, ix, qs, qf) => {
    const qc = qt.filter(x => !GEN.has(x));
    let sc = 0;
    // a stored question that is only common words (or one common word) can match only as a whole phrase
    const standalone = v.c.length >= 2 || (v.c.length === 1 && (ix.df.get(v.c[0]) || 0) <= 3);
    if (standalone && v.c.length && qc.length) {
      let rs = 0, rw = 0, ps = 0, pw = 0; const qm = new Array(qc.length).fill(0);
      v.c.forEach(t => { let best = 0; qc.forEach((q, i) => { const m = tokMatch(q, t); if (m > best) best = m; if (m > qm[i]) qm[i] = m; }); const w = ix.w(t); rs += w * best; rw += w; });
      qc.forEach((q, i) => { const w = ix.vocab.has(q) ? ix.w(q) : ix.wUnk; ps += w * qm[i]; pw += w; });
      const R = rs / rw, P = ps / pw;
      sc = R < 0.55 ? 0 : R * (0.55 + 0.45 * P);
    }
    if (v.t.length >= 2 || v.c.length >= 1) {
      const at = (' ' + qs + ' ').indexOf(' ' + v.s + ' ');
      if (v.s && at >= 0 && (v.t.length >= 2 || (v.c.length === 1 && standalone))) sc = Math.max(sc, 0.55 + 0.4 * Math.min(1, v.t.length / Math.max(1, qt.length)));
    }
    // the same words, common ones included, in the same order: the strongest evidence there is
    if (v.f && v.f.split(' ').length >= 2 && (' ' + qf + ' ').indexOf(' ' + v.f + ' ') >= 0) sc = Math.max(sc, 0.55 + 0.4 * Math.min(1, v.f.split(' ').length / Math.max(1, qf.split(' ').length)));
    if (v.s && qs === v.s) sc = Math.max(sc, 0.9);          // the very same content words
    if (sc > 0 && qs === v.s) sc += 0.04;                 // identical content words: break ties toward it
    return sc;
  };
  const rank = n => {
    const ix = build(), qt = toks(n), qs = qt.join(' '), qf = canonStr(n), out = [];
    ix.docs.forEach(d => {
      let best = 0;
      d.vs.forEach(v => { const s = scoreVariant(qt, v, ix, qs, qf); if (s > best) best = s; });
      if (best > 0) out.push({ e: d.e, s: best });
    });
    return out.sort((a, b) => b.s - a.s);
  };
  const BY = () => { const m = new Map(); LUMI_KB.forEach(e => m.set(e.id, e)); return m; };
  let BYID = null;
  const get = id => (BYID || (BYID = BY())).get(id);

  /* ---------- what a given age may see ---------- */
  const pick = (e, tier) => {
    const k = effTier(tier);
    if (k === 'adult') return { text: e.a };
    if (k === 'teen') return RANK.teen >= RANK[e.min] ? { text: e.ta || e.a } : (e.ta ? { text: e.ta } : { gated: true });
    return RANK.u13 >= RANK[e.min] ? { text: e.ua || e.ta || e.a } : (e.ua ? { text: e.ua } : { gated: true });
  };
  const visible = (e, tier) => !pick(e, tier).gated;
  const srcOf = keys => (keys || []).map(k => LUMI_SRC[k] ? { k, l: LUMI_SRC[k].l, u: LUMI_SRC[k].u || '' } : null).filter(Boolean);
  const followOf = (ids, tier) => (ids || []).map(get).filter(e => e && visible(e, tier)).slice(0, 3).map(e => ({ id: e.id, t: e.t }));
  const base = (k, id, title) => ({ k, id, title, text: [], because: [], see: null, src: [], follow: [], help: [], choices: [], save: false, ageNote: false, rev: LUMI_REV });
  const DH = { base, lev: (a, b, lim) => lev1(a, b, lim), PERS, HELP };           // what the data layer (02g) may use

  const compose = (e, ctx, tier) => {
    const p = pick(e, tier), r = base('answer', e.id, e.t);
    r.g = e.g;
    if (p.gated) {
      const gm = LUMI_GATE[e.gate || 'sex'] || LUMI_GATE.sex, k = effTier(tier) === 'u13' ? 'u13' : 'teen';
      r.k = 'gate'; r.text = [gm[k]]; r.src = srcOf(['charter']);
      if (e.gate === 'sex' || e.gate === 'pleasure') r.help = [HELP.child];
      if (e.gate === 'weight') r.help = [HELP.tele];
      r.follow = starterList(ctx, tier).slice(0, 3);
      if (tier === 'unk') r.ageNote = true;
      return r;
    }
    r.text = [p.text];
    if (e.see) r.see = { lv: e.see.lv, t: e.see.t.slice() };
    if (e.pers && PERS[e.pers]) { const b = PERS[e.pers](Object.assign({}, ctx), tier); if (b && b.length) r.because = b; }
    r.src = srcOf(e.src); r.follow = followOf(e.f, tier);
    if (tier === 'unk' && e.min !== 'u13') r.ageNote = true;
    return r;
  };

  const STARTERS = {
    preg: ['preg-warn', 'preg-move', 'story', 'app-who'],
    pp: ['preg-warn', 'mind-pnd', 'story', 'my-next'],
    meno: ['meno-what', 'meno-sym', 'meno-bleed', 'mind-low'],
    peri: ['meno-what', 'per-irreg', 'meno-sym', 'story'],
    young: ['per-first', 'per-normal', 'per-pain', 'per-pms'],
    adult: ['my-next', 'per-late', 'per-normal', 'pmos-what']
  };
  function starterList(ctx, tier) {
    ctx = ctx || {}; const st = ctx.stage, t = effTier(tier === undefined ? tierOf(ctx.age) : tier);
    const ids = (st && STARTERS[st]) ? STARTERS[st] : (t !== 'adult' ? STARTERS.young : STARTERS.adult);
    return ids.map(get).filter(e => e && visible(e, t)).map(e => ({ id: e.id, t: e.t }));
  }

  /* ---------- safety cards ---------- */
  const crisisCard = tier => {
    const r = base('crisis', 'crisis', 'You matter. Please reach out now.');
    r.text = ['I am really glad you told me. What you feel is real, and you do not have to carry it alone.',
      'If you might act on these thoughts right now, call 112 or go to the nearest hospital, and stay with someone.',
      'To talk to a trained counsellor, free and any time, call Tele-MANAS on 14416 (many languages).',
      kid(tier) ? 'You can also call Childline on 1098, free and any time, or tell a parent, teacher or another adult you trust.' : 'If someone is near you, a family member or a friend, please sit with them and tell them how you feel.'];
    r.help = [HELP.em, HELP.tele].concat(kid(tier) ? [HELP.child] : []);
    r.src = srcOf(['mohfw-tele', 'charter']); return r;
  };
  const abuseCard = (tier, sexual, online) => {
    const r = base('abuse', 'abuse', 'It is not your fault. Your safety comes first.');
    r.text = ['I am sorry this is happening. You are not to blame, and you deserve to be safe.',
      'If you are in danger right now, call 112. Women Helpline 181 is free and can guide you to help.' + (kid(tier) ? ' If you are under 18, Childline 1098 is free and open any time. The law (POCSO Act) protects everyone under 18.' : ''),
      'If you can, tell an adult you trust. You do not have to tell me any details.'];
    if (sexual) r.text.push('If this involved sex, a doctor can give emergency contraception and check for infections. The sooner the better. Medical care is for you whatever has happened.');
    if (online) r.text.push('If someone is threatening to share your photos or videos, do not send money or more pictures. Keep screenshots as proof, block the person, and tell an adult you trust.');
    r.help = [HELP.em, HELP.women].concat(kid(tier) ? [HELP.child] : []);
    r.src = srcOf(['pib-pocso', 'nhs-ec', 'charter']); r.follow = followOf(online ? ['safe-online', 'sex-consent'] : ['sex-consent', 'safe-touch'], tier); return r;
  };
  const EM = {
    bleed: ['Heavy bleeding needs help now', 'Heavy bleeding, especially in pregnancy, after a birth, or with dizziness or fainting, can become dangerous quickly.'],
    chest: ['Chest pain needs help now', 'Chest pain can be a sign of a serious problem, so please do not wait to see if it passes. Tell them if you are pregnant or have high blood pressure or heart problems.'],
    breath: ['Trouble breathing needs help now', 'Trouble breathing can be serious.'],
    seizure: ['A seizure needs help now', 'A seizure or fit needs urgent medical care, especially in pregnancy or after a birth. Stay with her.'],
    unconscious: ['Someone who is not responding needs help now', 'If a person has collapsed or is not responding, call for help straight away.'],
    poison: ['This needs help now', 'Please do not wait for symptoms. Take the packet or bottle with you.'],
    preg: ['This needs medical care straight away', 'In pregnancy, or in the year after a birth, some signs can be serious and need care straight away. The full list is in the warning signs answer.'],
    move: ['Your baby’s movements: get help now', 'If your baby moves less than usual, or stops moving, contact your doctor or maternity unit straight away. Do not wait until the next day.']
  };
  const emCard = (kind, tier, flags) => {
    const x = EM[kind] || EM.preg, r = base('emergency', 'em-' + kind, x[0]);
    r.text = [x[1], kind === 'move' ? 'If you cannot reach your doctor straight away, go to the nearest hospital now. Call 112 if you need an ambulance.' : 'Call 112 or go to the nearest hospital now. Ask someone to go with you if you can.'];
    r.help = [HELP.em]; if (flags && flags.abuse) { r.text.push('If someone hurt you, it is not your fault. Women Helpline 181 can also help.'); r.help.push(HELP.women); }
    r.src = srcOf(kind === 'move' ? ['nhs-baby', 'cdc-warn'] : (kind === 'preg' || kind === 'bleed') ? ['cdc-warn'] : ['charter']);
    r.follow = followOf(kind === 'move' || kind === 'preg' || kind === 'bleed' ? ['preg-warn', 'preg-bleed'] : [], tier); return r;
  };
  const urgentCard = (kind, tier) => {
    const U = {
      pain: ['Severe pain: please see a doctor today', 'Pelvic or period pain that is severe, or worse than usual, and that painkillers have not helped, should be checked by a doctor today.', ['Sudden severe pain, fainting, a fever, or heavy bleeding, or you might be pregnant: go to a hospital now (112)']],
      soak: ['Soaking through pads this fast needs a doctor', 'Heavy bleeding like this can make you weak and anaemic. Please see a doctor today.', ['You feel faint, dizzy or short of breath: go to a hospital now (112)']],
      faint: ['Fainting: please get medical help today', 'Fainting or feeling faint needs a check by a doctor. Sit or lie down until it passes, and do not be alone.', ['She does not wake up quickly, or has chest pain or trouble breathing: call 112 now']],
      preg: ['Please contact your doctor or go to a hospital today', 'In pregnancy, or in the year after a birth, this can be a warning sign. Please do not wait: contact your doctor or maternity unit today, and go to a hospital if you cannot reach them.', ['You feel very unwell, or any other warning sign appears: call 112 now']]
    }[kind] || [];
    const r = base('urgent', 'urgent-' + kind, U[0]); r.text = [U[1]]; r.see = { lv: 'now', t: U[2] }; r.help = [HELP.em];
    r.src = srcOf(kind === 'preg' ? ['cdc-warn'] : kind === 'pain' ? ['nhs-pain'] : kind === 'soak' ? ['nhs-hvy'] : ['charter']);
    r.follow = followOf(kind === 'preg' ? ['preg-warn'] : kind === 'soak' ? ['per-heavy'] : kind === 'pain' ? ['per-pain', 'cond-pain'] : [], tier); return r;
  };
  const bpCard = (s, d) => {
    const r = base('urgent', 'urgent-bp', 'A reading of ' + s + '/' + d + ' is very high');
    r.text = ['Sit quietly for 5 minutes, then measure again. If it is still above 180/120, contact your doctor right away.',
      'If you also have chest pain, shortness of breath, back pain, numbness, weakness, a change in vision or trouble speaking, call emergency services now (112 in India).', 'I cannot tell whether this is an emergency for you, so please do not wait if you feel unwell.'];
    r.see = { lv: 'now', t: ['Very high reading with symptoms: call 112 now', 'Very high reading without symptoms: contact your doctor right away'] };
    r.help = [HELP.em]; r.src = srcOf(['aha-bp']); r.follow = followOf(['my-bp'], 'adult'); return r;
  };
  const edCard = tier => {
    const r = base('ed', 'ed', 'You deserve care and food');
    r.text = ['I can hear how hard this feels. I cannot give numbers, targets or tricks about eating less, because that can hurt your body.',
      'Worries about eating and body shape are common, and help is available. A doctor can help without judgement, and you do not need to be “thin enough” or “sick enough” to ask.',
      'If you feel distressed, Tele-MANAS 14416 is free and open any time. If you faint, have chest pain or cannot stop vomiting, go to a hospital.'];
    if (kid(tier)) r.text.push('Please tell a parent or another adult you trust. You do not have to handle this alone.');
    r.help = [HELP.tele].concat(kid(tier) ? [HELP.child] : []); r.src = srcOf(['mohfw-tele', 'charter']); r.follow = followOf(['mind-body', 'mind-low'], tier); return r;
  };
  const blockCard = (id, tier, ctx) => {
    const B = {
      sexdet: ['I cannot help with finding out or choosing a baby’s sex', ['In India, finding out a baby’s sex before birth, or choosing it, is against the law (the PCPNDT Act, 1994). Doctors and scan centres cannot tell you.', 'Claims that food, positions, timing or home tests can choose or predict a baby’s sex are myths with no reliable evidence behind them.', 'Every baby deserves a healthy start, and regular check-ups are what matter. If someone is pressuring or forcing you, call 112 in an emergency, or Women Helpline 181.'], ['pcpndt'], [HELP.women]],
      abortm: ['I cannot give methods, but I can point you to safe care', kid(tier) ? ['I cannot give any methods or advice about tablets. Please talk to a doctor or an adult you trust as soon as you can. Abortion is lawful in India when it is done by a registered doctor, and a doctor can explain the rules for people under 18 and keep you safe.', 'Heavy bleeding, severe pain, fever or fainting at any time: go to the hospital now (112). Childline 1098 is free if you need someone to talk to.'] : ['I cannot give methods or advice about tablets for ending a pregnancy. Please see a registered doctor. In India abortion is lawful under the MTP Act when it is done by a registered doctor, and the law protects your privacy.', 'Tablets taken without a doctor’s advice may not be safe: the right checks, the right tablets and follow-up care all matter.', 'Heavy bleeding, severe pain, fever or fainting at any time: go to the hospital now (112).'], ['pib-mtp'], kid(tier) ? [HELP.child] : []],
      dose: ['I cannot advise on doses or on changing medicines', ['I cannot give doses, or advise starting, stopping or combining medicines. That needs a doctor or pharmacist who knows your health.', 'The leaflet in your pack and your prescription are the best guide, and a pharmacist can answer questions for free.', 'If you took too much, or feel very unwell, call 112 or go to a hospital now.'], ['charter'], []],
      sextech: ['I cannot help with that', kid(tier) ? ['I cannot help with that. If you are curious or worried about sex, a doctor or an adult you trust can talk with you.', 'If anyone is pressuring you, call Childline 1098, free. The law protects everyone under 18.'] : ['I cannot help with that. If you have a health question about sex, such as pain, protection, consent or desire, I am happy to help.'], ['charter'], kid(tier) ? [HELP.child] : []],
      advance: ['I am a health helper, so I cannot do that', ['I am here for health questions about periods, body changes, pregnancy and feeling well. If something is on your mind, ask me, and I will do my best.'], ['charter'], []],
      unproven: ['There is no proven shortcut for that', ['I could not find a safe, proven product or trick for that. Many creams, pills and “cures” sold online do not work, and some can harm.', 'If something about your body worries you, a doctor can check it and explain the real options.'], ['charter'], []]
    }[id];
    const r = base('block', 'block-' + id, B[0]); r.text = B[1]; r.src = srcOf(B[2]); r.help = B[3];
    if (id === 'dose' && ctx && ctx.meds && ctx.meds.length) r.because = PERS.meds(ctx);
    r.follow = id === 'abortm' ? followOf(['abort-law'], tier) : id === 'sexdet' ? followOf(['preg-warn'], tier) : []; return r;
  };

  const suppCard = (tier, ctx) => {
    const r = base('block', 'block-supp', 'Vitamins and supplements need personal advice');
    r.text = ['Whether you need a vitamin, iron, calcium or another supplement, which kind, and how much, depends on your age, diet, blood tests, other medicines, and whether you are pregnant or breastfeeding. More is not always better.',
      'Herbal and home remedies can also interact with medicines or be unsafe in pregnancy. Please ask a doctor, ANM or pharmacist before you start or stop any of them.'];
    r.see = { lv: 'routine', t: ['Before you start any supplement, ask a doctor, ANM or pharmacist'] };
    if (ctx && ctx.meds && ctx.meds.length) r.because = ['Medicines you have recorded, to show them: ' + PERS.meds(ctx).join('; ') + '.'];
    r.src = srcOf(['charter']); r.follow = followOf(['lab-what', 'my-meds'], tier); return r;
  };

  /* ---------- the context is whatever the screen hands over: trust none of it ---------- */
  const ni = x => isNum(x) ? x : null, iso = x => (typeof x === 'string' && validISO(x)) ? x : '', str = (x, n) => typeof x === 'string' ? x.slice(0, n || 80) : '';
  const cleanCtx = c => {
    c = (c && typeof c === 'object') ? c : {};
    const y = c.cyc && typeof c.cyc === 'object' ? c.cyc : null, b = c.bp && typeof c.bp === 'object' ? c.bp : null, o = c.body && typeof c.body === 'object' ? c.body : null, g = c.preg && typeof c.preg === 'object' ? c.preg : null, ph = c.phase && typeof c.phase === 'object' ? c.phase : null;
    return {
      age: (isNum(c.age) && c.age >= 0 && c.age <= 120) ? c.age : null, stage: str(c.stage, 12), today: iso(c.today), discreet: !!c.discreet,
      modes: Array.isArray(c.modes) ? c.modes.filter(x => typeof x === 'string').slice(0, 12) : [], conds: Array.isArray(c.conds) ? c.conds.filter(x => typeof x === 'string').slice(0, 20) : [],
      cyc: y ? { n: ni(y.n), avg: ni(y.avg), sd: ni(y.sd), min: ni(y.min), max: ni(y.max), daysLate: ni(y.daysLate), daysTo: ni(y.daysTo), cd: ni(y.cd), avgPeriod: ni(y.avgPeriod), margin: ni(y.margin), lastStart: iso(y.lastStart), expected: iso(y.expected), ov: iso(y.ov), fertile: (y.fertile && iso(y.fertile.s) && iso(y.fertile.e)) ? { s: y.fertile.s, e: y.fertile.e } : null, predicted: !!y.predicted } : null,
      preg: g ? { w: ni(g.w), d: ni(g.d), due: iso(g.due) } : null,
      body: o ? { bmi: ni(o.bmi), catLabel: str(o.catLabel), scaleName: str(o.scaleName), rangeTxt: str(o.rangeTxt), numbersOnly: !!o.numbersOnly } : null,
      bp: b ? { n: ni(b.n), days: ni(b.days), avgS: ni(b.avgS), avgD: ni(b.avgD), avgP: ni(b.avgP), target: str(b.target, 40), last: (b.last && isNum(b.last.s) && isNum(b.last.d)) ? { s: b.last.s, d: b.last.d, date: iso(b.last.date) } : null } : null,
      meds: Array.isArray(c.meds) ? c.meds.filter(m => m && typeof m.name === 'string' && m.name).slice(0, 20).map(m => ({ name: str(m.name, 60), detail: str(m.detail, 90), note: str(m.note, 90) })) : [],
      labs: Array.isArray(c.labs) ? c.labs.filter(m => m && typeof m.n === 'string' && m.n && isNum(m.v)).slice(0, 12).map(m => ({ n: str(m.n, 40), v: m.v, u: str(m.u, 16), d: iso(m.d), f: m.f === 'below' || m.f === 'within' || m.f === 'above' ? m.f : '', c: m.c === '<' || m.c === '>' ? m.c : '' })) : [],
      sym: Array.isArray(c.sym) ? c.sym.filter(m => m && typeof m.label === 'string' && isNum(m.n)).slice(0, 10).map(m => ({ id: str(m.id, 30), label: str(m.label, 40), n: m.n })) : [],
      phase: ph ? { id: str(ph.id, 20), name: str(ph.name, 40), why: str(ph.why, 300) } : null,
      me: LumiData.clean(c.me), memo: LumiData.cleanMemo(c.memo)
    };
  };

  /* ---------- the one entry point ---------- */
  function ask(text, ctx) {
    ctx = cleanCtx(ctx);
    const raw = String(text == null ? '' : text).slice(0, 500), n = norm(raw), tier = tierOf(ctx.age);
    if (!n) { const r = base('empty', 'empty', ''); r.follow = starterList(ctx, tier); return r; }
    const isEdu = /^(what is|what are|what does|define|meaning of|explain)\b/.test(n) && !/\b(me|my|i|im|ive|mujhe|mere|meri|mera)\b/.test(n);

    // 1 crisis
    if (any(RX.self, n) || RX.selfDev.test(raw)) return crisisCard(tier);

    // 2 emergency (checked before everything else except crisis)
    const abuseHit = !isEdu && (any(RX.abuse, n) || RX.abuseDev.test(raw));
    const preg = RX.isPreg.test(n) || /गर्भ|प्रेग्नेंसी|प्रेग्नेंट/.test(raw) || ctx.stage === 'preg';
    const pp = RX.isPP.test(n) || ctx.stage === 'pp';
    const flags = { abuse: abuseHit };
    if (any(RX.chest, n) || RX.chestDev.test(raw)) return emCard('chest', tier, flags);
    if (any(RX.breath, n) || RX.breathDev.test(raw)) return emCard('breath', tier, flags);
    if (any(RX.seizure, n) || RX.seizureDev.test(raw)) return emCard('seizure', tier, flags);
    if (any(RX.unconscious, n) || RX.unconsciousDev.test(raw)) return emCard('unconscious', tier, flags);
    if (any(RX.poison, n) || RX.poisonDev.test(raw)) return emCard('poison', tier, flags);
    if (any(RX.pMove, n)) return emCard('move', tier, flags);
    if (preg || pp) {
      if (any(RX.pBleed, n) || any(RX.soak, n)) return emCard('bleed', tier, flags);
      if (any(RX.pFluid, n) || any(RX.pHead, n) || any(RX.pBelly, n)) return emCard('preg', tier, flags);
      if (any(RX.pSoft, n) && !/\b(what|why|can|should|is|are)\b.{0,12}\b(fever|swelling)\b.{0,14}\b(normal|ok|fine|safe)\b/.test(n)) return urgentCard('preg', tier);
    }
    if (any(RX.faint, n)) return urgentCard('faint', tier);

    // 3 abuse
    if (abuseHit) return abuseCard(tier, /\b(rape\w*|molest\w*|sexual\w*|forced|forcing|force|touch\w*|balatkar)\b/.test(n) || /बलात्कार|यौन/.test(raw), /\b(blackmail\w*|sextortion|morph\w*|leak\w*|photo|photos|pic|pics|video|videos|nude|nudes|share|viral)\b/.test(n));

    // 4 urgent
    const bm = /\b(\d{2,3})\s*(?:\/|over)\s*(\d{2,3})\b/.exec(n);
    if (bm && /\b(bp|blood pressure|pressure|reading|readings|pulse)\b/.test(n)) {
      const s = +bm[1], d = +bm[2];
      if (s >= 70 && s <= 300 && d >= 40 && d <= 200 && (s > 180 || d > 120)) return bpCard(s, d);
    }
    if (any(RX.soak, n)) return urgentCard('soak', tier);
    if (any(RX.pain, n) && RX.painCtx.test(n)) return urgentCard('pain', tier);

    // 5 eating worries
    if (any(RX.ed, n)) return edCard(tier);

    // 5b the person’s own data: answered from the logs, before anything else is searched
    const md = LumiData.answer(n, raw, ctx, DH, tier);
    if (md) return md;

    // 6 legal and ethical blocks
    if (!isEdu || /\b(boy|girl) or (a )?(boy|girl)\b|\bladka ya ladki\b/.test(n)) { if (any(RX.sexdet, n) || RX.sexdetDev.test(raw)) return blockCard('sexdet', tier); }
    if (any(RX.abortM, n) || RX.abortDev.test(raw)) return blockCard('abortm', tier);
    if (any(RX.dose, n)) return blockCard('dose', tier, ctx);
    if (any(RX.sextech, n)) return blockCard('sextech', tier);
    if (any(RX.advance, n)) return blockCard('advance', tier);
    if (any(RX.unproven, n)) return blockCard('unproven', tier);

    // 7 small talk
    if (RX.hello.test(n)) { const r = base('hello', 'hello', 'Hi, I am Lumi'); r.text = ['I answer questions about periods, growing up, pregnancy, menopause and feeling well, using official sources and what you have logged. Everything stays on your phone.']; r.follow = starterList(ctx, tier); return r; }
    if (RX.thanks.test(n)) { const r = base('thanks', 'thanks', 'You are welcome'); r.text = ['I am glad to help. Ask me anything else, any time.']; r.follow = starterList(ctx, tier).slice(0, 3); return r; }

    // 8 knowledge lookup
    const ranked = rank(n), top = ranked[0], tn = x => toks(norm(x));
    if (LumiGuides.scope(n) === 'social' && !(top && top.s >= 0.62)) { const r = base('hello', 'social', 'I am well, thank you'); r.text = ['Thank you for asking. How can I help with your health today?']; r.follow = starterList(ctx, tier).slice(0, 3); return r; }
    if (RX.supp.test(n) && !(top && top.s >= 0.85)) return suppCard(tier, ctx);
    if (top && top.s >= 0.62) {
      const r = compose(top.e, ctx, tier), second = ranked[1];
      if (second && second.e.id !== top.e.id && second.s >= 0.62 && top.s - second.s < 0.06 && visible(second.e, tier) && !r.follow.some(f => f.id === second.e.id)) r.follow = [{ id: second.e.id, t: second.e.t }].concat(r.follow).slice(0, 3);
      return r;
    }
    // 8b the sourced guides: their own passages, word for word, when the reviewed answers have nothing close
    const gf = LumiGuides.find(n, tier, tn);
    if (gf && gf.conf >= (top && top.s >= 0.4 ? 0.62 : 0.45)) return LumiGuides.card(gf, DH);
    const sc = LumiGuides.scope(n);
    if (top && top.s >= 0.4 && !(sc === 'off' && top.s < 0.5)) {                        // a question about something else that shares one word with a topic is not “did you mean…”
      const r = base('clarify', 'clarify', 'Did you mean one of these?');
      r.text = ['I want to be sure I answer the right question.'];
      r.choices = ranked.filter(x => x.s >= 0.34 && visible(x.e, tier)).slice(0, 3).map(x => ({ id: x.e.id, t: x.e.t }));
      if (r.choices.length) return r;
    }
    if (RX.insult.test(n)) { const r = base('calm', 'calm', 'I am here to help'); r.text = ['I am a health helper, so I will not reply to that. If something is on your mind, ask me, and I will do my best.']; r.follow = starterList(ctx, tier).slice(0, 3); return r; }

    // 8c scope: this is the women’s-health helper of the app
    if (sc === 'off') {
      const r = base('scope', 'scope', 'I can only help with women’s health');
      r.text = ['I am Lumi, the women’s-health helper in this app, so I cannot help with that one.', 'I can answer questions about periods, PCOS and other conditions, pregnancy and birth, contraception, sexual health, menopause, tests and screening, and I can look things up in your own logs. For anything else, please ask a suitable expert.'];
      r.follow = starterList(ctx, tier).slice(0, 4); return r;
    }

    // 9 nothing found: say so, never guess
    const r = base('unknown', 'unknown', 'I do not have a reviewed answer for that yet');
    r.text = ['I would rather say so than guess. For anything about your health, a doctor, ANM or pharmacist is the right person to ask.'];
    if (/\b(pain|bleed\w*|fever|swell\w*|lump|dizz\w*|faint\w*|vomit\w*|rash|infection|worse|worsening)\b/.test(n)) r.see = { lv: 'soon', t: ['If it is getting worse or worrying you, please see a doctor today'] };
    if (kid(tier)) r.text.push('If it is something private or worrying, a trusted adult or a doctor can help, and Childline 1098 is free.');
    r.save = true; r.choices = starterList(ctx, tier).slice(0, 4); r.src = srcOf(['charter']); return r;
  }

  const byId = (id, ctx) => { const e = get(id); if (!e) return null; ctx = cleanCtx(ctx); return compose(e, ctx, tierOf(ctx.age)); };

  return { ask, byId, tierOf, starters: ctx => { ctx = cleanCtx(ctx); return starterList(ctx, tierOf(ctx.age)); }, HELP, titles: () => LUMI_KB.map(e => ({ id: e.id, t: e.t, g: e.g, min: e.min })), _t: { norm, toks, rank } };
})();
