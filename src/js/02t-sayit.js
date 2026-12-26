/* =====================================================================
   02t · SAY HOW YOU FEEL (pure: no DOM, no network, no storage)
   Turns one free sentence (English, Hinglish in Roman letters, Hindi or Marathi in Devanagari) into log entries that
   the person confirms before anything is saved. It only matches words against a fixed word list. It never guesses a
   diagnosis, never invents values, and says so when a value is only assumed.
   SayIt.parse(text, {today, dmy, glassMl, bottleMl}) → {date, dateNote, items, negated, unknown, red, notes, n}
   items: {k:'flow'|'pads'|'sym'|'mood'|'sleep'|'water'|'ex', …, assumed?}      SayIt.apply(day, items) merges them into a day.
   ===================================================================== */
const SayIt = (() => {
  const DEV = '०१२३४५६७८९';
  /* lower-case, drop apostrophes, and drop the Devanagari dots (anusvara, chandrabindu, nukta) that people spell inconsistently */
  const norm = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u0901\u0902\u093C]/g, '').replace(/[०-९]/g, c => DEV.indexOf(c)).replace(/['’‘`´]/g, '').toLowerCase();
  const TOK = /(\d+(?:[.,]\d+)?)|([\p{L}\p{M}]+)|([,;.!?\n:()&+\u2013\u2014\/\-]+)/gu;
  const set = a => new Set(a.split('|').map(norm));
  const CONJ = set('and|aur|but|lekin|magar|phir|then|also|plus|ani|aani|और|आणि|पण|लेकिन|मगर|फिर|तसेच|आणखी|तर');
  const NUMW = Object.create(null);
  '0 zero|1 one ek एक|2 two do दो दोन|3 three teen तीन|4 four char चार|5 five paanch panch पांच पाच|6 six chhe che छह छे सहा|7 seven saat सात|8 eight aath आठ|9 nine nau नौ नऊ|10 ten das दस दहा|11 eleven|12 twelve|0.5 half aadha adha आधा अर्धा|1.5 dedh डेढ़ डेढ|2.5 dhai ढाई'
    .split('|').forEach(g => { const p = g.split(' '); p.slice(1).forEach(w => { NUMW[norm(w)] = parseFloat(p[0]); }); });
  const MONTHS = Object.assign(Object.create(null), { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 });
  const WDAYS = Object.assign(Object.create(null), { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 });
  const UNIT = Object.create(null);
  [['h', 'hour|hours|hr|hrs|h|ghanta|ghante|ghantey|घंटा|घंटे|घण्टे|घंटों|तास'], ['m', 'minute|minutes|min|mins|minit|मिनट|मिनिट|मिनिटे|मिनिटं|मिनटों'], ['l', 'l|lt|ltr|litre|litres|liter|liters|लीटर|लिटर'], ['ml', 'ml|millilitre|millilitres'],
    ['glass', 'glass|glasses|gilas|glas|ग्लास|गिलास|ग्लासेस|पेला'], ['bottle', 'bottle|bottles|botal|बोतल|बाटली|बाटल्या'], ['pad', 'pad|pads|napkin|napkins|tampon|tampons|पैड|पॅड|नैपकिन|नॅपकिन|पैड्स|पॅड्स'],
    ['day', 'day|days|din|dino|दिन|दिनों|दिवस|दिवसां|दिवसांपूर्वी']].forEach(([u, l]) => set(l).forEach(w => { UNIT[w] = u; }));
  const AGO = set('ago|pehle|pahle|पहले|पूर्वी|आधी|पूर्व|purvi');
  const SLEEPW = set('sleep|slept|sleeping|soya|soyi|soyee|neend|nind|नींद|सोई|सोयी|सोया|झोप|झोपले|झोपलो|झोपलेय');
  const WATERW = set('water|paani|pani|paanee|पानी|पाणी|drank|drink|drinking|piya|piye|piyi|पिया|पिए|पी|प्यायले|प्यायलो|प्यायली|पिलं');
  const STOP = set('the|and|with|that|this|have|has|had|feel|feeling|felt|feels|been|being|just|some|very|much|many|from|about|really|today|since|morning|evening|night|afternoon|again|still|more|less|only|even|there|here|what|when|where|which|while|will|would|could|should|them|they|their|than|then|also|into|onto|over|after|before|mujhe|mujhko|mera|meri|mere|hai|hain|hoon|hun|raha|rahi|rahe|hua|hui|hue|gaya|gayi|gaye|lag|laga|lagi|lagta|lagti|kuch|bhi|abhi|thi|tha|the|kiya|kiye|liya|mein|aaj|subah|shaam|raat|dopahar|apne|apna|apni|lower|upper|left|right|side|इसके|मुझे|मेरा|मेरी|मेरे|है|हैं|हूं|हूँ|रहा|रही|रहे|हुआ|हुई|गया|गई|गयी|लग|लगा|लगी|कुछ|भी|अभी|था|थी|थे|किया|को|का|की|के|से|मे|पर|आज|सुबह|शाम|रात|मला|माझा|माझी|माझे|आहे|आहेत|होतंय|वाटतंय|वाटत|होत|होते|होती|झाला|झाली|झाले|आज|काल|सकाळी|सध्या|आता|थोडं|असे|तसे|म्हणून|कारण|तुमचे|करत|करतेय|आहोत|आलं|आलो|आली|नंतर|पासून|मध्ये|च्या|ची|चा|चे|ला|ना|ही|मी|मैं|तो|ये|यह|वो|वह|हो|कर|कि|कि');

  /* ---------- word list: [kind, id, 'phrase|phrase', value] — "~" allows up to 3 other words in between, "*" ends a word start, "!" marks a phrase that already carries its own "no" ---------- */
  const LEX = [];
  const add = (k, id, str, v) => str.split('|').forEach(p => {
    p = p.trim(); if (!p) return; let self = false; if (p[0] === '!') { self = true; p = p.slice(1); }
    const P = norm(p).split(/\s+/).filter(Boolean); if (P.length) LEX.push({ k, id, v, P, self, n: P.filter(x => x !== '~').length });
  });
  const SYM_W = {
    cramps: 'cramp|cramps|cramping|cramped|period pain|periods pain|menstrual pain|menstrual cramps|stomach ~ pain|stomach ~ pains|stomach ~ ache|stomachache|stomach ~ hurts|stomach ~ paining|tummy ~ pain|tummy ~ ache|tummy ~ hurts|pain ~ stomach|pain ~ abdomen|pain ~ belly|pain ~ tummy|belly ~ pain|belly ~ hurts|abdominal ~ pain|abdomen ~ pain|pet ~ dard|pait ~ dard|pet ~ dukh*|aithan|ainthan|marod|मरोड|ऐंठन|पेट ~ दर्द|पेट ~ दुख*|पेट ~ मरोड|पोटात ~ दुख*|पोट ~ दुख*|पोटदुखी|पोटात ~ कळ*|पोटात ~ कळा|पोटात ~ मुरड*|मुरडा|pot ~ dukh*|potat ~ dukh*|potdukhi|potat ~ kal*',
    head: 'headache|headaches|head ~ ache|head ~ pain|head ~ hurts|head ~ paining|head ~ aching|pain ~ head|sir ~ dard|sar ~ dard|sirdard|sardard|sir ~ dukh*|सिर ~ दर्द|सर ~ दर्द|सिरदर्द|सरदर्द|डोकेदुखी|डोके ~ दुख*|डोकं ~ दुख*|डोक ~ दुख*|doke ~ dukh*|dokedukhi|doka ~ dukh*|dokyat ~ dukh*|डोक्यात ~ दुख*',
    migraine: 'migraine|migraines|माइग्रेन|मायग्रेन',
    back: 'backache|back ~ ache|back ~ pain|back ~ hurts|back ~ paining|kamar ~ dard|kamar ~ dukh*|kamardard|कमर ~ दर्द|कमर ~ दुख*|कमरदर्द|पीठ ~ दर्द|पीठ ~ दुख*|पाठदुखी|पाठ ~ दुख*|पाठीत ~ दुख*|कंबर ~ दुख*|कंबरदुखी|kambar ~ dukh*|pith ~ dard|pain ~ back|leg ~ pain|legs ~ pain|leg ~ ache|legs ~ ache|pair ~ dard|pairon ~ dard|पैर ~ दर्द|पैरों ~ दर्द|पाय ~ दुख*|पायात ~ दुख*|taang ~ dard|टांग ~ दर्द|thigh ~ pain|जांघ ~ दर्द',
    breast: 'pain ~ breast|pain ~ breasts|breast ~ pain|breast ~ pains|breast ~ tender*|breasts ~ hurt*|breast ~ sore|sore ~ breasts|sore ~ breast|tender ~ breasts|breast ~ heavy|breast ~ swollen|breasts ~ swollen|stan ~ dard|स्तन ~ दर्द|स्तनों ~ दर्द|स्तन ~ दुख*|स्तनात ~ दुख*|स्तनांमध्ये ~ दुख*',
    pelvic: 'ovulation ~ pain|ovulation ~ twinge|ovulation ~ cramps|ovulatory ~ pain',
    joint: 'joint ~ pain|joints ~ pain|joint ~ ache|joints ~ ache|muscle ~ pain|muscle ~ pains|muscle ~ ache|muscles ~ ache|body ~ ache|body ~ aches|body ~ pain|bodyache|body ~ pains|knee ~ pain|knees ~ pain|badan ~ dard|badan ~ dukh*|jodo ~ dard|jodon ~ dard|जोड़ों ~ दर्द|जोड़ ~ दर्द|बदन ~ दर्द|शरीर ~ दर्द|शरीर ~ दुख*|घुटने ~ दर्द|अंगदुखी|अंग ~ दुख*|सांधे ~ दुख*|सांधेदुखी|गुडघे ~ दुख*',
    dizzy: 'dizzy|dizziness|giddy|giddiness|light ~ headed|lightheaded|vertigo|chakkar|चक्कर|भोवळ',
    bloat: 'bloat|bloated|bloating|bloatedness|gassy|gas ~ problem|gas ~ trouble|gas|pet ~ phool*|pet ~ phul*|पेट ~ फूल*|पेट ~ फुल*|पेट ~ फुग*|पोट ~ फुग*|गैस|गॅस',
    nausea: 'nausea|nauseous|nauseated|queasy|feel ~ sick|feeling ~ sick|felt ~ sick|ji ~ michl*|ji ~ machl*|jee ~ michl*|जी ~ मिचल*|मिचली|मितली|उबकाई|मळमळ|मळमळत*|ulti ~ jaisa|उलटी ~ जैसा|उल्टी ~ जैसा',
    vomit: 'vomit|vomited|vomiting|vomitting|threw ~ up|throwing ~ up|throw ~ up|puke|puked|ulti|उल्टी|उलटी|उल्टियां|उलट्या|ओकारी|वांती',
    crave: 'craving|cravings|crave|craved|meetha ~ khane|मीठा ~ खाने|मीठा ~ खाणे|गोड ~ खाय*|गोड ~ खावं*',
    appetite: '!no ~ appetite|!low ~ appetite|!loss ~ of ~ appetite|!not ~ hungry|!dont ~ feel ~ like ~ eating|!no ~ hunger|!bhook ~ nahi|!bhookh ~ nahi|!भूख ~ नहीं|!भूख ~ कम|!भूक ~ नाही|!भूक ~ कमी|!भूक ~ लागत ~ नाही|!खाने ~ का ~ मन ~ नहीं|!खायची ~ इच्छा ~ नाही|!bhook ~ kam',
    constip: 'constipation|constipated|kabz|kabj|कब्ज|बद्धकोष्ठता|बद्धकोष्ठ|मलावरोध|!पोट ~ साफ ~ होत ~ नाही|!पेट ~ साफ ~ नहीं',
    diarr: 'diarrhea|diarrhoea|loose ~ motion|loose ~ motions|loose ~ stool|loose ~ stools|dast|दस्त|लूज ~ मोशन|जुलाब|पातळ ~ संडास',
    skin: 'acne|pimple|pimples|breakout|breakouts|zits|muhase|मुहासे|पिंपल*|पुरळ',
    oily: 'oily ~ skin|oily ~ hair|oily ~ face|greasy ~ hair|greasy ~ skin|तेलकट ~ त्वचा|तेलकट ~ केस',
    hairfall: 'hair ~ fall|hairfall|hair ~ loss|hair ~ shedding|hair ~ falling|baal ~ jhad*|baal ~ gir*|बाल ~ झड*|बाल ~ गिर*|केस ~ गळ*|केसगळती',
    fatigue: 'tired|tiredness|exhausted|exhaustion|fatigue|fatigued|drained|worn ~ out|no ~ energy|low ~ energy|lethargic|lethargy|sluggish|weak|weakness|thak*|kamzori|kamjori|थक*|कमजोरी|अशक्त*|त्राण|आलस|सुस्ती|सुस्त',
    sleep: '!cant ~ sleep|!cannot ~ sleep|!couldnt ~ sleep|!could ~ not ~ sleep|!unable ~ to ~ sleep|!not ~ sleeping|!not ~ sleeping ~ well|!didnt ~ sleep|!did ~ not ~ sleep|!sleep ~ badly|!slept ~ badly|!slept ~ poorly|!sleeping ~ badly|!trouble ~ sleeping|!difficulty ~ sleeping|!hard ~ to ~ sleep|insomnia|poor ~ sleep|bad ~ sleep|sleepless|restless ~ night|!neend ~ nahi|!nind ~ nahi|!neend ~ nhi|!नींद ~ नहीं|!नींद ~ कम|अनिद्रा|!झोप ~ येत ~ नाही|!झोप ~ लागत ~ नाही|!झोप ~ लागली ~ नाही|!झोप ~ कमी|!झोप ~ नाही|!jhop ~ nahi|!zop ~ nahi|!soya ~ nahi|!soyi ~ nahi|!सो ~ नहीं ~ पाई|!सो ~ नहीं ~ पाया',
    vivid: 'vivid ~ dream*|bad ~ dream*|nightmare*|weird ~ dream*|strange ~ dream*|scary ~ dream*|बुरे ~ सपने|डरावने ~ सपने|अजीब ~ सपने|वाईट ~ स्वप्न*',
    hot: 'hot ~ flash*|hot ~ flush*|sweating|sweats|sweaty|feeling ~ hot|feel ~ hot|felt ~ hot|garmi ~ lag*|गर्मी ~ लग*|गरम ~ वाट*|उकाडा|पसीना|घाम ~ येत*',
    nightsweat: 'night ~ sweat*|night ~ sweating|raat ~ ko ~ pasina|रात ~ को ~ पसीना|रात्री ~ घाम',
    chills: 'chills|chilly|shivering|shivers|feeling ~ cold|feel ~ cold|felt ~ cold|kapkapi|कंपकंपी|कांप*|थंडी ~ वाज*|ठंड ~ लग*|thand ~ lag*|thandi ~ vaj*',
    cold: 'always ~ cold|always ~ feeling ~ cold|hamesha ~ thand*|हमेशा ~ ठंड*|नेहमी ~ थंडी',
    mood: 'mood ~ swing*|moody|mood ~ kharab|mood ~ off|mood ~ bad|मूड ~ स्विंग*|मूड ~ खराब|मूड ~ ऑफ|मूड ~ बदल*|मूड ~ बिघड*|mood ~ bigad*|mood ~ badal*',
    irritable: 'irritable|irritated|irritation|irritability|annoyed|annoying|short ~ tempered|cranky|snappy|chidchid*|चिडचिड*|चिढ*|झल्ल*',
    anxious: 'anxious|anxiety|nervous|nervousness|worried|worry|worries|worrying|overthinking|over ~ thinking|ghabrahat|ghabra*|घबराहट|घबरा*|घबराट|बेचैन*|चिंता|चिन्ता|चिंतित|काळजी|काळजीत|अस्वस्थ*|bechain*|chinta|kalji|uneasy|restless|घाबर*',
    restless: 'restless ~ leg*|restless ~ legs|पैरों ~ में ~ बेचैनी',
    panic: 'panic|panicking|panic ~ attack|dread|scared|afraid|frightened|terrified|dar ~ lag*|डर ~ लग*|भीती',
    sad: 'sad|sadness|unhappy|feeling ~ low|feel ~ low|felt ~ low|low ~ mood|mood ~ low|feeling ~ down|feel ~ down|felt ~ down|depressed|depression|hopeless|crying|cried|teary|tearful|cry|tears|rona ~ aa*|udaas|udas|udasi|उदास|उदासी|निराश*|नैराश्य|दुखी|दुःखी|रोना ~ आ*|रोने ~ का ~ मन|रडू ~ येत*|रडावं*|dukhi|radu ~ yet*',
    foggy: 'brain ~ fog|foggy|fogginess|!cant ~ concentrate|!cant ~ focus|!unable ~ to ~ concentrate|!difficulty ~ concentrating|!trouble ~ concentrating|forgetful|!ध्यान ~ नहीं ~ लग*|!concentration ~ nahi|!dhyan ~ nahi|!लक्ष ~ लागत ~ नाही',
    discharge: 'discharge|white ~ discharge|yellow ~ discharge|vaginal ~ discharge|safed ~ pani|safed ~ paani|white ~ water|leucorrhoea|leucorrhea|सफेद ~ पानी|सफ़ेद ~ पानी|डिस्चार्ज|पांढरे ~ पाणी|पांढरा ~ स्राव|पांढरं ~ पाणी|स्राव',
    itchvag: 'vaginal ~ itch*|itching ~ down ~ there|private ~ part ~ itch*|intimate ~ itch*|योनि ~ खुजली|योनी ~ खुजली|योनी ~ खाज',
    uti: 'burning ~ urine|burning ~ pee|burning ~ urinat*|burning ~ while ~ peeing|painful ~ urination|pain ~ while ~ peeing|pain ~ while ~ urinating|urine ~ burning|pee ~ burning|peshab ~ jalan|पेशाब ~ जलन|लघवी ~ जळजळ|लघवीला ~ जळजळ|लघवीत ~ जळजळ|mutra ~ jalan',
    freqpee: 'frequent ~ urination|urinating ~ frequently|peeing ~ often|peeing ~ a ~ lot|pee ~ a ~ lot|baar ~ baar ~ peshab|बार ~ बार ~ पेशाब|वारंवार ~ लघवी|सतत ~ लघवी',
    leak: 'urine ~ leak*|leaking ~ urine|bladder ~ leak*|wet ~ myself|पेशाब ~ निकल*|लघवी ~ गळ*',
    fever: 'fever|feverish|high ~ temperature|bukhar|bukhaar|बुखार|ताप|तापलो|तापली',
    chestpain: 'chest ~ pain|chest ~ pains|chest ~ tightness|chest ~ hurts|pain ~ chest|tightness ~ in ~ chest|seene ~ dard|seene ~ me ~ dard|सीने ~ दर्द|सीने ~ जकड़न|छाती ~ दर्द|छाती ~ दुख*|छातीत ~ दुख*|छातीत ~ वेदना|chhati ~ dard|chaati ~ dard|chhatit ~ dukh*',
    faint: 'faint|fainted|fainting|passed ~ out|blacked ~ out|collapsed|behosh|बेहोश*|बेशुद्ध*|बेहोशी',
    lump: 'breast ~ lump|lump ~ in ~ breast|lump ~ in ~ my ~ breast|lump ~ on ~ breast|lump ~ in ~ my ~ breasts|stan ~ me ~ ganth|स्तन ~ गांठ|स्तन ~ गाँठ|स्तनात ~ गाठ|स्तनामध्ये ~ गाठ',
    vision: 'blurred ~ vision|blurry ~ vision|blur ~ vision|vision ~ blurred|vision ~ blurry|flashing ~ lights|flashing ~ spots|seeing ~ spots|seeing ~ stars|double ~ vision|धुंधला ~ दिख*|धुंधली ~ नजर|नजर ~ धुंधली|धूसर ~ दिसत*|डोळ्यांसमोर ~ अंधारी|डोळ्यासमोर ~ अंधारी',
    swelling: 'swelling|swollen ~ feet|swollen ~ hands|swollen ~ face|swollen ~ legs|feet ~ swelling|legs ~ swelling|सूजन',
    palpit: 'palpitation|palpitations|racing ~ heart|heart ~ racing|heart ~ pounding|heart ~ beating ~ fast|heart ~ fluttering|dhadkan|धड़कन|धडधड*|दिल ~ तेज',
    breathless: 'breathless|breathlessness|short ~ of ~ breath|shortness ~ of ~ breath|difficulty ~ breathing|trouble ~ breathing|cant ~ breathe|saans ~ phool*|सांस ~ फूल*|दम ~ लाग*|धाप ~ लाग*|दम ~ फूल*',
    thirst: 'excess ~ thirst|extreme ~ thirst|too ~ much ~ thirst|always ~ thirsty|very ~ thirsty|बहुत ~ प्यास|ज्यादा ~ प्यास|खूप ~ तहान|जास्त ~ तहान',
    legcramp: 'leg ~ cramp*|legs ~ cramp*|calf ~ cramp*|पैरों ~ में ~ ऐंठन|पायात ~ गोळे',
    heartburn: 'heartburn|acid ~ reflux|acidity|reflux|sour ~ burps|सीने ~ जलन|छातीत ~ जळजळ|एसिडिटी|ऍसिडिटी|अॅसिडिटी|खट्टी ~ डकार|आंबट ~ ढेकर|पित्त',
    itch: 'itching ~ all ~ over|whole ~ body ~ itch*|body ~ itch*',
    braxton: 'braxton|practice ~ contractions|false ~ labour|false ~ labor|false ~ contractions',
    reducedmove: 'baby ~ moving ~ less|baby ~ not ~ moving|reduced ~ movement*|less ~ fetal ~ movement*|!बच्चा ~ कम ~ हिल*|!बाळ ~ कमी ~ हलत*|!बाळ ~ हलत ~ नाही',
    leakfluid: 'water ~ broke|waters ~ broke|fluid ~ leaking|leaking ~ fluid',
    nipple: 'sore ~ nipples|nipple ~ pain|cracked ~ nipples'
  };
  const MOOD_W = {
    happy: 'happy|good ~ mood|great ~ mood|joyful|cheerful|excited|khush|khushi|खुश|खुशी|आनंदी|आनंद|मजेत|मस्त',
    calm: 'calm|relaxed|peaceful|at ~ peace|shant|shaant|शांत|निवांत|relax|रिलैक्स',
    confident: 'confident|confidence|आत्मविश्वास*',
    loving: 'loving|affectionate|romantic',
    hopeful: 'hopeful|optimistic|आशावादी',
    grateful: 'grateful|thankful|blessed|आभारी|कृतज्ञ',
    motivated: 'motivated|driven|productive|उत्साही|प्रेरित',
    focused: 'focused|focussed',
    energetic: 'energetic|full ~ of ~ energy|energized|energised|high ~ energy|फुर्तीला|फुर्तीली|ऊर्जावान|उत्साह',
    cozy: 'cozy|cosy|comfy',
    sensitive: 'sensitive|emotional|touchy|oversensitive|इमोशनल|भावुक|संवेदनशील',
    stressed: 'stressed|stress|tension|tensed|टेंशन|तनाव|स्ट्रेस|स्ट्रेस्ड|ताण',
    lonely: 'lonely|alone|akela|akeli|अकेली|अकेला|एकटी|एकटेपणा|एकाकी',
    angry: 'angry|anger|furious|gussa|gusse|गुस्सा|गुस्से|क्रोध|राग',
    overwhelmed: 'overwhelmed'
  };
  Object.keys(SYM_W).forEach(id => add('sym', id, SYM_W[id]));
  Object.keys(MOOD_W).forEach(id => add('mood', id, MOOD_W[id]));
  add('flow', 'f5', 'very ~ heavy ~ flow|very ~ heavy ~ bleeding|flooding|soaking ~ through|soaked ~ through|pad ~ soaked', 5);
  add('flow', 'f4', 'bleeding ~ heavy|flow ~ heavy|bleeding ~ zyada|bleeding ~ jyada|bleeding ~ bahut|flow ~ bahut|flow ~ zyada|ब्लीडिंग ~ ज्यादा|ब्लीडिंग ~ बहुत|ब्लीडिंग ~ खूप|ब्लीडिंग ~ जास्त|रक्तस्त्राव ~ जास्त|रक्तस्त्राव ~ खूप|रक्तस्त्राव ~ ज्यादा|फ्लो ~ ज्यादा|फ्लो ~ जास्त|heavy ~ flow|heavy ~ bleeding|heavy ~ period|heavy ~ periods|bahut ~ bleeding|zyada ~ bleeding|jyada ~ bleeding|bahut ~ zyada ~ bleeding|bahut ~ flow|zyada ~ flow|jyada ~ flow|ज्यादा ~ ब्लीडिंग|ज्यादा ~ फ्लो|बहुत ~ ब्लीडिंग|बहुत ~ फ्लो|ज्यादा ~ रक्तस्त्राव|बहुत ~ रक्तस्त्राव|खूप ~ ब्लीडिंग|खूप ~ रक्तस्त्राव|खूप ~ रक्तस्राव|जास्त ~ ब्लीडिंग|जास्त ~ रक्तस्त्राव|जास्त ~ फ्लो', 4);
  add('flow', 'f3', 'medium ~ flow|normal ~ flow|moderate ~ flow|medium ~ bleeding|normal ~ bleeding|regular ~ flow|सामान्य ~ ब्लीडिंग|सामान्य ~ फ्लो|नॉर्मल ~ फ्लो|मीडियम ~ फ्लो|मध्यम ~ ब्लीडिंग', 3);
  add('flow', 'f2', 'bleeding ~ light|bleeding ~ kam|flow ~ light|flow ~ kam|ब्लीडिंग ~ कम|ब्लीडिंग ~ हल्की|फ्लो ~ कम|light ~ flow|light ~ bleeding|light ~ period|low ~ flow|less ~ bleeding|kam ~ bleeding|kam ~ flow|halka ~ flow|halki ~ bleeding|हल्की ~ ब्लीडिंग|हल्का ~ फ्लो|कम ~ ब्लीडिंग|कम ~ फ्लो|हलका ~ फ्लो|हलकी ~ ब्लीडिंग|थोडी ~ ब्लीडिंग|thodi ~ bleeding|thoda ~ flow|कमी ~ ब्लीडिंग', 2);
  add('flow', 'f1', 'spotting|spotted|light ~ spotting|thoda ~ daag|daag|हल्का ~ दाग|दाग|डाग|स्पॉटिंग|स्पॉटींग', 1);
  add('start', 'start', 'period ~ started|periods ~ started|period ~ start|period ~ began|period ~ begin|got ~ my ~ period|got ~ period|period ~ came|periods ~ came|period ~ aaya|period ~ aa ~ gaya|period ~ aa ~ gayi|periods ~ aa ~ gaye|periods ~ aaye|period ~ shuru|periods ~ shuru|period ~ today|periods ~ today|on ~ my ~ period|on ~ period|having ~ my ~ period|period ~ chalu|period ~ chal ~ raha|mc ~ start|mc ~ started|mc ~ shuru|mc ~ aa ~ gaya|mc ~ aaya|dates ~ aa ~ gayi|mahwari ~ shuru|mahawari ~ shuru|mahavari ~ shuru|माहवारी ~ शुरू|मासिक ~ धर्म ~ शुरू|पीरियड ~ शुरू|पीरियड्स ~ शुरू|पीरियड ~ आ ~ गया|पीरियड्स ~ आ ~ गए|पीरियड ~ आया|पीरियड ~ चालू|पीरियड ~ चल ~ रहा|पाळी ~ आली|पाळी ~ सुरू|पाळी ~ सुरु|पाळी ~ चालू|मासिक ~ पाळी ~ आली|मासिक ~ पाळी ~ सुरू|पीरियड्स ~ आले|पीरियड ~ सुरू|bleeding ~ started|bleeding ~ shuru|ब्लीडिंग ~ शुरू|ब्लीडिंग ~ सुरू|paali ~ aali|pali ~ aali|pali ~ suru|paali ~ suru');
  [['yest', 'yesterday|yday|kal|कल|काल|बीते ~ कल'], ['two', 'day ~ before ~ yesterday|parso|parson|परसों|परसो|परवा'], ['today', 'today|aaj|आज|आजच|this ~ morning'], ['ign', 'kal ~ raat|kal ~ rat|कल ~ रात|काल ~ रात्री|last ~ night|last ~ evening|रात ~ को']].forEach(([id, s]) => add('date', id, s));
  add('ex', 'walk', 'walk|walked|walking|walks|morning ~ walk|evening ~ walk|टहल*|सैर|sair|tahal*|चालायला|चालणे|चालले', 0);
  add('ex', 'run', 'run|ran|running|jog|jogging|daud|दौड*|धावले|धावणे|धावायला', 0);
  add('ex', 'yoga', 'yoga|योग|योगा|योगासन*|pranayam|प्राणायाम|surya ~ namaskar|सूर्यनमस्कार', 0);
  add('ex', 'gym', 'gym|workout|work ~ out|weights|weight ~ training|strength|जिम|वर्कआउट', 0);
  add('ex', 'cycle', 'cycling|cycled|biking|साइकलिंग|सायकलिंग|सायकल ~ चालवली', 0);
  add('ex', 'swim', 'swim|swam|swimming|तैर*|तैराकी|पोहणे|पोहायला|पोहले', 0);
  add('ex', 'dance', 'dance|danced|dancing|zumba|नाच*|नृत्य|डान्स|झुम्बा', 0);
  add('ex', 'sport', 'badminton|tennis|cricket|football|volleyball|basketball|kabaddi|kho ~ kho|कबड्डी|क्रिकेट|बॅडमिंटन|बैडमिंटन|खो ~ खो', 0);
  add('ex', 'other', 'exercise|exercised|vyayam|व्यायाम|stretching|pilates|aerobics|एरोबिक्स', 0);
  add('int', 'int', 'severe|severely|very ~ bad|terrible|unbearable|extreme|extremely|intense|awful|horrible|worst|excruciating|agonizing|agonising|really ~ bad|a ~ lot|too ~ much|bahut|bohot|bohat|bhot|bahot|behad|zyada|jyada|jada|tez|tej|tivra|बहुत|बहोत|बेहद|ज्यादा|जादा|तेज|तीव्र|असह्य|भयानक|भयंकर|जबरदस्त|खूप|खुप|जास्त|प्रचंड|अतिशय|khup|khoop|jaast|jast', 3);
  add('int', 'int', 'moderate|moderately|quite|fairly|pretty ~ bad|kaafi|kafi|kaphi|काफी|मध्यम|बऱ्यापैकी', 2);
  add('int', 'int', 'mild|mildly|slight|slightly|little|a ~ little|a ~ bit|bit|light|lightly|minor|thoda ~ sa|thodi ~ si|thoda ~ bahut|thoda|thodi|thora|thori|halka|halki|हल्का|हल्की|हलका|हलकी|थोडा|थोडी|थोडा ~ सा|थोडेसे|थोडासा|थोडे|किंचित|जरा|जरासा|थोड्या', 1);
  add('neg', 'fwd', 'no|not|never|without|dont|doesnt|didnt|isnt|arent|wasnt|werent|cant|cannot|wont|havent|hasnt|hadnt|none|nothing|nil|zero');
  add('neg', 'back', 'nahi|nahin|nahee|nhi|नहीं|नही|नाही|नाहीत|नहि|nahiye');
  add('imp', 'imp', 'better|improved|improving|gone|vanished|relief|relieved|settled|resolved|theek|thik|ठीक|कम ~ हो|कम ~ झाल*|बरं|बरे|बरा|गेला|गेली|राहत|सुधार');

  const PERIODW = set('period|periods|पीरियड|पीरियड्स|पाळी|mc|माहवारी|paali|pali');
  const ENDW = set('ended|end|over|finished|stopped|done|khatam|band|बंद|संपली|संपले|खत्म|समाप्त');
  const PAINW = set('pain|pains|ache|aches|painful|hurts|hurt|dard|दर्द|दुखतंय|दुखत|वेदना|dukhtay|dukhta');
  const RED = new Set(['fever', 'chestpain', 'faint', 'lump', 'vision', 'reducedmove', 'leakfluid']);

  /* does the phrase P match the tokens T starting at i? → list of the token positions it used, or null */
  const wordEq = (w, q) => q.endsWith('*') ? w.startsWith(q.slice(0, -1)) : w === q;
  function matchAt(T, i, P, p, out) {
    if (p === P.length) return out;
    if (P[p] === '~') {
      for (let g = 0; g <= 3; g++) {
        let okGap = true; for (let k = 0; k < g; k++) if (!T[i + k] || T[i + k].c !== (T[out.length ? out[0] : i].c)) { okGap = false; break; }
        if (!okGap) break;
        const r = matchAt(T, i + g, P, p + 1, out); if (r) return r;
      }
      return null;
    }
    const t = T[i]; if (!t || t.num || !wordEq(t.w, P[p])) return null;
    if (out.length && t.c !== T[out[0]].c) return null;
    return matchAt(T, i + 1, P, p + 1, out.concat(i));
  }

  /* ---------- dates ---------- */
  const shift = (today, n) => isoOf(dnOf(today) - n);
  function dateOf(s, T, spans, today, dmy) {
    const found = [];
    // dd/mm or dd/mm/yyyy
    s = s.replace(/(^|[^\d])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/g, (m, lead, a, b, y) => {
      let d = +a, mo = +b; if (!dmy) { d = +b; mo = +a; }
      let yy = y ? (+y < 100 ? 2000 + +y : +y) : +today.slice(0, 4);
      const iso = yy + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && validISO(iso)) { if (!y && dnOf(iso) - dnOf(today) > 45) { const iso2 = (yy - 1) + iso.slice(4); if (validISO(iso2)) { found.push({ iso: iso2, why: 'last year' }); return lead + ' '; } } found.push({ iso, why: '' }); }
      return lead + ' ';
    });
    spans.forEach(sp => { if (sp.e.k === 'date' && sp.e.id !== 'ign' && sp.e.id !== 'today') found.push({ iso: shift(today, sp.e.id === 'yest' ? 1 : 2), why: sp.e.id }); });
    T.forEach((t, i) => {
      if (t.num && t.v >= 1 && t.v <= 60 && T[i + 1] && UNIT[T[i + 1].w] === 'day' && T[i + 2] && AGO.has(T[i + 2].w)) found.push({ iso: shift(today, t.v), why: 'ago', at: [i, i + 1, i + 2] });
      else if (t.num && t.v >= 1 && t.v <= 60 && T[i + 1] && UNIT[T[i + 1].w] === 'day' && T[i + 2] && T[i + 2].c === t.c && T[i + 3] && AGO.has(T[i + 3].w)) found.push({ iso: shift(today, t.v), why: 'ago', at: [i, i + 1, i + 2, i + 3] });
      if (!t.num && MONTHS[t.w] != null) {
        let d = null, at = [i];
        if (T[i - 1] && T[i - 1].num && T[i - 1].v >= 1 && T[i - 1].v <= 31) { d = T[i - 1].v; at = [i - 1, i]; }
        else if (T[i - 2] && T[i - 2].num && /^(th|st|nd|rd)$/.test(T[i - 1].w) && T[i - 2].v >= 1 && T[i - 2].v <= 31) { d = T[i - 2].v; at = [i - 2, i - 1, i]; }
        else if (T[i + 1] && T[i + 1].num && T[i + 1].v >= 1 && T[i + 1].v <= 31) { d = T[i + 1].v; at = [i, i + 1]; }
        if (d != null) { let yy = +today.slice(0, 4), iso = yy + '-' + String(MONTHS[t.w]).padStart(2, '0') + '-' + String(d).padStart(2, '0'); if (validISO(iso) && dnOf(iso) - dnOf(today) > 45) iso = (yy - 1) + iso.slice(4); if (validISO(iso)) found.push({ iso, why: 'date', at }); }
      }
      if (!t.num && WDAYS[t.w] != null) { const wd = WDAYS[t.w], cur = wdOf(dnOf(today)); found.push({ iso: shift(today, (cur - wd + 7) % 7), why: 'weekday', at: [i] }); }
    });
    return found;
  }

  /* ---------- the parser ---------- */
  function parse(text, ctx) {
    ctx = ctx || {};
    const today = validISO(ctx.today) ? ctx.today : localToday(), dmy = ctx.dmy !== false;
    const out = { date: today, dateNote: '', items: [], negated: [], unknown: [], red: [], notes: [], n: 0 };
    const s = String(text == null ? '' : text).normalize('NFC').replace(/[०-९]/g, c => DEV.indexOf(c)).replace(/['’‘`´]/g, '').toLowerCase().slice(0, 600); if (!s.trim()) return out;
    const dd = []; let clause = 0;
    const T = [];
    const s2 = s.replace(/(^|\s)-\d+(?:[.,]\d+)?/g, '$1 ').replace(/(^|[^\d])(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?!\d)/g, (m, lead) => { dd.push(m); return lead + ' '; });
    s2.replace(TOK, (m, num, word) => {
      if (num) T.push({ w: num, r: num, v: parseFloat(num.replace(',', '.')), c: clause, num: true });
      else if (word) { const w = word.replace(/[\u0901\u0902\u093C]/g, ''); if (CONJ.has(w)) clause++; else T.push({ w, r: word, v: NUMW[w] != null ? NUMW[w] : null, c: clause }); }
      else clause++;
      return m;
    });
    if (!T.length && !dd.length) return out;

    /* 1. every phrase that matches, longest first, no word used twice */
    const all = [];
    for (let i = 0; i < T.length; i++) for (const e of LEX) { const m = matchAt(T, i, e.P, 0, []); if (m) all.push({ ix: m, e, a: m[0], z: m[m.length - 1], size: m.length }); }
    all.sort((x, y) => y.size - x.size || x.a - y.a);
    const own = new Array(T.length).fill(null), spans = [];
    all.forEach(sp => { if (sp.ix.every(k => own[k] === null)) { sp.ix.forEach(k => { own[k] = sp; }); spans.push(sp); } });
    const covered = new Set(); spans.forEach(sp => { for (let k = sp.a; k <= sp.z; k++) covered.add(k); });

    /* 2. date (one day per message) */
    const days = dateOf(s, T, spans, today, dmy);
    if (days.length) {
      const d0 = days[0]; days.forEach(d => (d.at || []).forEach(k => covered.add(k)));
      const uniq = [...new Set(days.map(d => d.iso))];
      if (dnOf(d0.iso) > dnOf(today)) { out.dateNote = 'That date is in the future, so today is used.'; }
      else { out.date = d0.iso; if (uniq.length > 1) out.notes.push('I can log one day at a time. I used the first date you mentioned; type the rest again for another day.'); }
    }

    /* 3. which words are negated, improved or intensified */
    const near = (sp, kinds, before, after) => {
      const hits = [];
      for (let k = sp.a - before; k <= sp.z + after; k++) { if (k < 0 || k >= T.length || sp.ix.includes(k)) continue; if (T[k].c !== T[sp.a].c) continue; const o = own[k]; if (o && kinds.includes(o.e.k)) hits.push({ k, o, d: k < sp.a ? sp.a - k : k - sp.z, pre: k < sp.a }); }
      return hits;
    };
    const absent = sp => {
      if (sp.e.self) return false;
      const taken = new Set(); let imp = false;
      near(sp, ['imp'], 3, 3).forEach(h => {
        const ng = []; for (let k = h.o.a - 2; k <= h.o.z + 2; k++) { const o = own[k]; if (o && o.e.k === 'neg' && T[k].c === T[h.o.a].c && ((o.e.id === 'fwd' && k < h.o.a) || (o.e.id === 'back' && k > h.o.z))) ng.push(o); }
        if (ng.length) ng.forEach(o => taken.add(o)); else imp = true;
      });
      const neg = near(sp, ['neg'], 3, 3).some(h => !taken.has(h.o) && ((h.o.e.id === 'fwd' && h.pre) || (h.o.e.id === 'back' && !h.pre)));
      return (neg ? 1 : 0) + (imp ? 1 : 0) === 1;
    };
    const level = sp => { const h = near(sp, ['int'], 3, 3).sort((x, y) => x.d - y.d || (y.pre ? 1 : 0) - (x.pre ? 1 : 0))[0]; return h ? { v: h.o.e.v, assumed: false } : { v: 2, assumed: true }; };
    const lab = (k, id) => k === 'sym' ? SYM[id].l : MOOD[id].l;

    const syms = {}, moods = [];
    spans.forEach(sp => {
      if (sp.e.k === 'sym') {
        if (absent(sp)) { out.negated.push({ k: 'sym', id: sp.e.id, l: lab('sym', sp.e.id) }); return; }
        const L = level(sp), cur = syms[sp.e.id];
        if (!cur || L.v > cur.sev) syms[sp.e.id] = { k: 'sym', id: sp.e.id, sev: L.v, assumed: L.assumed, red: RED.has(sp.e.id) };
      } else if (sp.e.k === 'mood') {
        if (absent(sp)) { out.negated.push({ k: 'mood', id: sp.e.id, l: lab('mood', sp.e.id) }); return; }
        if (!moods.includes(sp.e.id)) moods.push(sp.e.id);
      }
    });

    /* 4. period flow */
    let flow = null, flowNeg = false;
    spans.filter(sp => sp.e.k === 'flow').forEach(sp => { if (absent(sp)) flowNeg = true; else if (!flow || sp.e.v > flow.v) flow = { k: 'flow', v: sp.e.v, assumed: false }; });
    if (!flow) spans.filter(sp => sp.e.k === 'start').forEach(sp => { if (absent(sp)) flowNeg = true; else flow = { k: 'flow', v: 3, assumed: true }; });
    if (!flow && flowNeg) out.negated.push({ k: 'flow', id: 'flow', l: 'Bleeding' });

    /* 5. numbers with a unit next to them: sleep, water, exercise, pads */
    const q = [];
    T.forEach((t, i) => {
      if (t.v == null || own[i]) return;
      let j = i + 1; if (T[j] && !T[j].num && /^(an|a|of)$/.test(T[j].w) && T[j].c === t.c) j++;
      const u = T[j] && T[j].c === t.c && !T[j].num && own[j] === null ? UNIT[T[j].w] : null;
      q.push({ i, j, v: t.v, u: u || '' });
    });
    const nearW = (i, W, r) => { for (let k = i - r; k <= i + r; k++) if (k >= 0 && k < T.length && T[k].c === T[i].c && !T[k].num && W.has(T[k].w) && own[k] === null) return k; return -1; };
    let sleep = null, water = 0, pads = null; const exMin = [];
    q.forEach(x => {
      const used = () => { covered.add(x.i); if (x.u) covered.add(x.j); };
      if (x.u === 'h' && x.v > 0 && x.v <= 24) { const k = nearW(x.i, SLEEPW, 4); if (k >= 0 && sleep == null) { sleep = x.v; used(); covered.add(k); } else exMin.push({ i: x.i, m: x.v * 60, used }); }
      else if (x.u === 'm' && x.v > 0 && x.v <= 720) exMin.push({ i: x.i, m: x.v, used });
      else if (x.u === 'glass' || x.u === 'bottle' || x.u === 'l' || x.u === 'ml') {
        const k = nearW(x.i, WATERW, 4);
        if (k >= 0) { const ml = x.u === 'glass' ? x.v * (ctx.glassMl || 250) : x.u === 'bottle' ? x.v * (ctx.bottleMl || 500) : x.u === 'l' ? x.v * 1000 : x.v; if (ml > 0 && ml <= 10000) { water += ml; used(); covered.add(k); } }
      }
      else if (x.u === 'pad' && x.v >= 1 && x.v <= 40 && pads == null) { pads = Math.round(x.v); used(); }
      else if (!x.u && x.v >= 1 && x.v <= 14) { const k = nearW(x.i, SLEEPW, 1); if (k >= 0 && k < x.i && sleep == null && /^(slept|soya|soyi|soyee|सोई|सोयी|सोया|झोपले|झोपलो)$/.test(T[k].w)) { sleep = x.v; used(); covered.add(k); } }
    });
    const ex = spans.filter(sp => sp.e.k === 'ex' && !absent(sp));
    let exItem = null;
    if (ex.length) {
      const sp = ex[0], pick = exMin.map(m => ({ m, d: Math.abs(m.i - sp.a) })).filter(x => x.d <= 5 && T[x.m.i].c === T[sp.a].c).sort((a, b) => a.d - b.d)[0];
      exItem = { k: 'ex', type: sp.e.id, min: pick ? Math.round(pick.m.m) : 0 }; if (pick) pick.m.used();
      if (new Set(ex.map(x => x.e.id)).size > 1) out.notes.push('I can save one kind of exercise per day, so I kept ' + sp.e.id + '.');
    }

    /* 6. put it together, most important first */
    if (flow) out.items.push(flow);
    if (pads != null) out.items.push({ k: 'pads', v: pads });
    Object.keys(syms).map(k => syms[k]).sort((a, b) => b.sev - a.sev).forEach(x => { out.items.push(x); if (x.red) out.red.push(x.id); });
    moods.forEach(id => out.items.push({ k: 'mood', id }));
    if (sleep != null) out.items.push({ k: 'sleep', v: sleep });
    if (water > 0) out.items.push({ k: 'water', ml: Math.round(water) });
    if (exItem) out.items.push(exItem);
    if (T.some((t, i) => PERIODW.has(t.w) && T.slice(Math.max(0, i - 4), i + 5).some(x => x.c === t.c && ENDW.has(x.w)))) out.notes.push('A period ends on the last day you log bleeding, so there is nothing to save for “period ended”.');
    if (!out.items.length && T.some((t, i) => PAINW.has(t.w) && !own[i])) out.hint = 'pain';
    out.n = out.items.length;

    /* 7. words that were not understood (long ones only, so small filler words never show) */
    const seen = new Set(), shown = [];
    T.forEach((t, i) => { if (t.num || own[i] || covered.has(i) || t.w.length < 4 || STOP.has(t.w) || UNIT[t.w] || AGO.has(t.w) || SLEEPW.has(t.w) || WATERW.has(t.w) || NUMW[t.w] != null || MONTHS[t.w] != null || WDAYS[t.w] != null || seen.has(t.w)) return; seen.add(t.w); shown.push(t.r); });
    out.unknown = shown.slice(0, 4);
    return out;
  }

  /* merge the confirmed items into one day (the caller passes the day object that Store.setDay gives it) */
  function apply(d, items) {
    (items || []).forEach(it => {
      if (it.k === 'flow') { if (!(it.assumed && d.flow > 0)) d.flow = it.v; }
      else if (it.k === 'pads') d.pads = it.v;
      else if (it.k === 'sym') { d.sym = Object.assign({}, d.sym); d.sym[it.id] = it.sev; }
      else if (it.k === 'mood') { const m = new Set(d.moods || []); m.add(it.id); d.moods = [...m]; }
      else if (it.k === 'sleep') d.sleepH = it.v;
      else if (it.k === 'water') d.waterMl = Math.min(10000, (d.waterMl || 0) + it.ml);
      else if (it.k === 'ex') { d.exType = it.type; if (it.min) d.exMin = it.min; }
    });
    return d;
  }
  const lexIds = () => ({ sym: Object.keys(SYM_W), mood: Object.keys(MOOD_W) });
  return { parse, apply, norm, lexIds, _lex: () => LEX, EXAMPLES: ['bahut cramps aur thoda headache, slept 5 hours, period started', 'tired and irritable, drank 3 glasses of water, walked 20 minutes', 'पेट दर्द और थकान, नींद नहीं आई', 'मला खूप थकवा आहे आणि डोकेदुखी', 'yesterday heavy bleeding, 3 pads, cramps severe'] };
})();
