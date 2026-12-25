/* =====================================================================
   02e · LUMI KNOWLEDGE BASE
   Reviewed answers, each tied to official sources. Rules for every entry:
   no doses, no brand names, no diagnosis, plain words, at least one source.
   Facts were checked against the cited pages in Dec 2026 (LUMI_REV).
   Clinical review by a named clinician is still pending — the app says so.
   Fields: id · t title · g topic · min first age tier that sees `a` (u13|teen|adult)
           gate = message used when the tier is too young · q question variants
           a adult/default text · ta teen text · ua under-13 text
           see {lv:'now'|'soon'|'routine', t:[…]} · src source keys · f follow-up ids
           pers = personal handler that adds “because of what you logged”
   ===================================================================== */
const LUMI_REV = '2026-12';
const LUMI_SRC = {
  'nhs-per': { l: 'NHS · Periods', u: 'https://www.nhs.uk/conditions/periods/' },
  'nhs-fert': { l: 'NHS · Periods and fertility in the menstrual cycle', u: 'https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/' },
  'nhs-start': { l: 'NHS · Starting periods', u: 'https://www.nhs.uk/conditions/periods/starting-periods/' },
  'nhs-late': { l: 'NHS · Missed or late periods', u: 'https://www.nhs.uk/symptoms/missed-or-late-periods/' },
  'nhs-pain': { l: 'NHS · Period pain', u: 'https://www.nhs.uk/symptoms/period-pain/' },
  'nhs-hvy': { l: 'NHS England · Heavy periods', u: 'https://www.england.nhs.uk/wp-content/uploads/2024/03/decision-support-tool-heavy-periods-easy-read.pdf' },
  'nhs-pms': { l: 'NHS · Premenstrual syndrome (PMS)', u: 'https://www.nhs.uk/conditions/pre-menstrual-syndrome/' },
  'nhs-pub': { l: 'NHS · Early or delayed puberty', u: 'https://www.nhs.uk/conditions/early-or-delayed-puberty/' },
  'nhs-dis': { l: 'NHS · Vaginal discharge', u: 'https://www.nhs.uk/symptoms/vaginal-discharge/' },
  'nhs-thrush': { l: 'NHS · Thrush', u: 'https://www.nhs.uk/conditions/thrush-in-men-and-women/' },
  'nhs-ec': { l: 'NHS · Emergency contraception', u: 'https://www.nhs.uk/contraception/emergency-contraception/' },
  'nhs-sexnow': { l: 'NHS · Sexual health advice, now', u: 'https://www.nhs.uk/live-well/sexual-health/where-can-i-get-sexual-health-advice-now/' },
  'nhs-meth': { l: 'NHS · Methods of contraception', u: 'https://www.nhs.uk/contraception/methods-of-contraception/' },
  'nhs-ptest': { l: 'NHS · Doing a pregnancy test', u: 'https://www.nhs.uk/pregnancy/trying-for-a-baby/doing-a-pregnancy-test/' },
  'nhs-meno': { l: 'NHS · What are menopause and perimenopause', u: 'https://www.nhs.uk/conditions/menopause-and-perimenopause/what-are-menopause-and-perimenopause/' },
  'nhs-menos': { l: 'NHS · Menopause and perimenopause symptoms', u: 'https://www.nhs.uk/conditions/menopause-and-perimenopause/symptoms/' },
  'nhs-pmos': { l: 'NHS · PMOS (previously called PCOS)', u: 'https://www.nhs.uk/conditions/polyendocrine-metabolic-ovarian-syndrome-pmos/' },
  'lancet-pmos': { l: 'International consensus on the new name PMOS (Monash University and The Lancet, 2026)' },
  'nhs-libido': { l: 'NHS · Loss of libido', u: 'https://www.nhs.uk/symptoms/loss-of-libido/' },
  'nhs-delay': { l: 'NHS · How can I delay my period?', u: 'https://www.nhs.uk/common-health-questions/travel-health/how-can-i-delay-my-period/' },
  'nhs-mast': { l: 'NHS sexual health service · Masturbation', u: 'https://www.fyinorfolk.nhs.uk/friendships-relationships/masturbation/' },
  'nhs-baby': { l: 'NHS · Your baby’s movements in pregnancy' },
  'cdc-warn': { l: 'CDC · Urgent maternal warning signs', u: 'https://www.cdc.gov/hearher/maternal-warning-signs/index.html' },
  'pib-mtp': { l: 'PIB, Government of India · MTP (Amendment) Act, 2021', u: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=1887285&reg=48&lang=2' },
  'pib-pmsma': { l: 'PIB / MoHFW · Pradhan Mantri Surakshit Matritva Abhiyan' },
  'pib-jssk': { l: 'PIB / MoHFW · Janani Shishu Suraksha Karyakram' },
  'pib-mhs': { l: 'PIB / MoHFW · Menstrual Hygiene Scheme' },
  'pib-wifs': { l: 'PIB / MoHFW · WIFS and Anemia Mukt Bharat' },
  'pib-pocso': { l: 'PIB, Government of India · POCSO Act, 2012 and Childline 1098', u: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2113660&reg=48&lang=2' },
  'pib-consent': { l: 'PIB, Government of India · Uniformity across laws in prescribing age of consent as eighteen years' },
  'who-vt': { l: 'WHO · Eliminating virginity testing', u: 'https://www.who.int/publications/i/item/WHO-RHR-18.15' },
  'unicef': { l: 'UNICEF India · Menstrual myths', u: 'https://www.unicef.org/india/stories/changing-future-lessons-past' },
  'who-bmi': { l: 'WHO · BMI cut-offs (adults)' },
  'who-asia': { l: 'WHO expert consultation 2004 · BMI in Asian populations' },
  'mohfw-tele': { l: 'MoHFW · Tele-MANAS 14416' },
  'aha-bp': { l: 'American Heart Association · blood pressure' },
  'pcpndt': { l: 'Government of India · PCPNDT Act, 1994' },
  'charter': { l: 'Lumi safety guidance (checked against the sources above)' }
};

const LUMI_KB = [
  /* ---------------- periods and the cycle ---------------- */
  { id: 'per-what', t: 'What is a period?', g: 'periods', min: 'u13',
    q: ['what is a period', 'what is menstruation', 'what are periods', 'why do girls get periods', 'what happens during a period', 'what is menses', 'period kya hota hai', 'periods kya hote hain', 'मासिक धर्म क्या है', 'पीरियड क्या होता है'],
    a: 'A period is when blood and tissue from the lining of the womb leave the body through the vagina, for a few days. It is a normal part of the monthly menstrual cycle, which starts in puberty. Most periods last about 5 days (2 to 7 is normal), and you lose about 20 to 90 ml of blood in total, which is 1 to 5 tablespoons.',
    src: ['nhs-per'], f: ['per-normal', 'per-first', 'per-myth'] },

  { id: 'per-normal', t: 'Is my cycle or period normal?', g: 'periods', min: 'u13', pers: 'regular',
    q: ['is my cycle normal', 'is my period normal', 'normal cycle length', 'how long should a period last', 'how many days is a normal period', 'how long is a menstrual cycle', 'how to count cycle length', 'my cycle is 25 days is that normal', 'my cycle is 35 days is that ok', 'period kitne din ka hona chahiye', 'periods normal hai kya', 'cycle kitne din ka hota hai', 'normal period kitne din ka hota hai', 'cycle kitne din ki normal hoti hai', 'how many days is a normal cycle', 'how many days should a period last'],
    a: 'You count a cycle from the first day of one period to the day before the next. The average is about 28 days, but regular cycles anywhere from 21 to 35 days are normal. A period usually lasts about 5 days (2 to 7), and bleeding is often heaviest in the first 2 days. In the first months after periods start, cycles can be uneven while the body settles.',
    see: { lv: 'routine', t: ['Your periods have become irregular, or you miss 3 in a row', 'Pain or heavy bleeding stops you doing normal things'] },
    src: ['nhs-fert', 'nhs-per', 'nhs-start'], f: ['per-irreg', 'per-heavy', 'per-late'] },

  { id: 'per-first', t: 'When will my first period come?', g: 'puberty', min: 'u13',
    q: ['when will i get my first period', 'when do periods start', 'first period age', 'my periods have not started', 'periods not started yet age 14', 'signs that my period is coming', 'at what age do girls get periods', 'pehla period kab aata hai', 'meri periods abhi tak start nahi hui', 'पहला पीरियड कब आता है', 'i am 15 and no period yet', 'no period yet', 'i have not got my period yet', 'periods not started at 15', 'i am 14 and have not had my period', 'my friends got periods but i have not', 'i got my first period what to do', 'first period kya karna chahiye'],
    a: 'Most girls get their first period around age 12, but anywhere from 8 to 17 can be normal. Signs that it is coming are breast growth and hair under the arms and in the pubic area; periods usually start about 2 years after breast growth begins. The first periods can be uneven while the body settles into a pattern.',
    see: { lv: 'routine', t: ['No period by age 15', 'No period by age 13 and no other signs of puberty (it is usually nothing serious, but a doctor can check)'] },
    src: ['nhs-start', 'nhs-fert'], f: ['pub-start', 'per-normal', 'per-what'] },

  { id: 'per-late', t: 'Why is my period late?', g: 'periods', min: 'u13', pers: 'late',
    q: ['why is my period late', 'period late', 'my period is late', 'missed period', 'i missed my period', 'period delayed', 'period not coming', 'periods not coming on time', 'why has my period not come', 'period nahi aaya', 'period late kyu hai', 'period late kyun hua', 'mc nahi aaya', 'पीरियड नहीं आया', 'पीरियड लेट क्यों हुआ', 'periods delayed by 10 days', 'period late by a week', 'my period is 10 days late', 'period late but pregnancy test negative', 'late period negative pregnancy test', 'period is late and i am not pregnant', 'period did not come this month', 'period nahi aaya is mahine', 'periods late kyu hote hain', 'period miss ho gaya', 'missed my period what to do'],
    a: 'A late or missed period has many possible causes. Pregnancy is a common one. Others include stress, a big change in weight, a lot of exercise, hormonal birth control, breastfeeding, perimenopause, PCOS/PMOS, and health conditions such as diabetes or a thyroid problem. A few days’ change from month to month can be normal. If there is any chance you are pregnant, a home test is the first step: most work from the first day of a missed period.',
    ta: 'A late or missed period has many possible causes, such as stress, a big change in weight, a lot of exercise, or periods that are still settling after they first started. Pregnancy is also a possible cause if you have had sex. If there is any chance of that, please talk to a doctor, ANM or an adult you trust. They can help without judgement.',
    ua: 'In the first years after periods start, they can be late or uneven while the body settles. Stress, illness or a lot of exercise can also change them. If you are worried, tell a parent or another adult you trust, or see a doctor.',
    see: { lv: 'routine', t: ['You have missed 3 periods in a row', 'A missed period together with weight change, tiredness, extra facial hair or skin changes', 'Your periods have become irregular', 'Your periods have not started by age 15'] },
    src: ['nhs-late', 'nhs-ptest'], f: ['preg-test', 'per-irreg', 'pmos-what'] },

  { id: 'per-irreg', t: 'Irregular periods', g: 'periods', min: 'u13',
    q: ['irregular periods', 'why are my periods irregular', 'periods come at different times', 'my cycle keeps changing', 'periods skipping months', 'no period for 2 months', 'periods irregular kyu hai', 'periods time par nahi aate', 'अनियमित पीरियड', 'periods are not regular', 'my periods are not regular', 'period comes twice a month', 'two periods in one month', 'period every 15 days', 'my cycle is not regular', 'cycle keeps changing', 'periods come early and late', 'irregular periods kyu hote hain'],
    a: 'Irregular periods are common, especially in the first years after periods start and in the years before menopause. Causes the NHS lists include stress, sudden weight change, too much exercise, hormonal birth control, breastfeeding, thyroid or other medical conditions and PCOS/PMOS. Logging the first day of every period gives a doctor a clear picture.',
    see: { lv: 'routine', t: ['Your periods have become irregular and it is new for you', 'You miss 3 periods in a row', 'You also have extra facial or body hair, acne or weight change'] },
    src: ['nhs-late', 'nhs-per'], f: ['per-late', 'pmos-what', 'per-normal'] },

  { id: 'per-heavy', t: 'Heavy periods', g: 'periods', min: 'u13',
    q: ['heavy periods', 'heavy bleeding during period', 'too much bleeding in periods', 'period blood clots', 'passing clots in period', 'how much bleeding is too much', 'periods mein bahut zyada blood', 'heavy flow kyu hai', 'ज्यादा ब्लीडिंग'],
    a: 'A period may be called heavy if you change a pad, tampon or cup every 2 hours or less, need two products at once, pass clots bigger than about 2.5 cm, leak onto clothes or bedding, bleed for more than 7 days, or cannot do your usual activities. Heavy periods can make you tired. A doctor can look for the cause and offer treatment.',
    see: { lv: 'soon', t: ['You feel faint, dizzy or short of breath: get medical help the same day', 'Bleeding is soaking through quickly and is not easing: go to a hospital', 'Heavy periods for several months, or they affect your life'] },
    src: ['nhs-hvy', 'nhs-per'], f: ['per-colour', 'per-pain', 'per-irreg'] },

  { id: 'per-pain', t: 'Period pain and cramps', g: 'periods', min: 'u13',
    q: ['period pain', 'period cramps', 'why do i get cramps', 'stomach pain during periods', 'how to reduce period pain', 'painful periods', 'cramps kyu hote hain', 'period mein pet dard', 'periods mein dard kam kaise kare', 'पीरियड में पेट दर्द'],
    a: 'Cramps are common. The pain is usually in the tummy, sometimes spreading to the back and thighs, and often lasts up to 3 days. A heat pad or warm bath, massage and gentle exercise such as walking or yoga can help. Over-the-counter painkillers are an option: follow the label or ask a pharmacist. Endometriosis, adenomyosis, fibroids and infections can also cause painful periods.',
    see: { lv: 'soon', t: ['Pain is getting worse or stops you doing normal things', 'Pain during sex, when you pee or poo, or bleeding between periods', 'Pain is severe or worse than usual and painkillers have not helped: get medical help today'] },
    src: ['nhs-pain'], f: ['cond-pain', 'per-heavy', 'per-pms'] },

  { id: 'per-pms', t: 'PMS and PMDD', g: 'periods', min: 'u13', pers: 'story',
    q: ['what is pms', 'pms symptoms', 'mood swings before period', 'why am i moody before my period', 'irritable before period', 'what is pmdd', 'pms kya hai', 'period se pehle mood kharab kyu hota hai', 'पीरियड से पहले चिड़चिड़ापन', 'breast pain before period', 'breast tenderness before period', 'sore breasts before my period', 'my breasts hurt before my period'],
    a: 'PMS is a group of physical and emotional symptoms in the weeks before a period: mood swings, feeling low or irritable, bloating, breast tenderness, tiredness or poor sleep, headaches, spots and food cravings. It usually eases once bleeding starts. Regular exercise, balanced meals, enough sleep, stress reduction and a symptom diary for 2 or more cycles can help. If symptoms are severe and affect work, school or relationships, it may be PMDD, and treatment is available.',
    see: { lv: 'routine', t: ['Lifestyle changes have not helped', 'Symptoms affect your work, school or relationships', 'You feel hopeless or think about harming yourself (call Tele-MANAS 14416 or 112)'] },
    src: ['nhs-pms'], f: ['mind-low', 'per-pain'] },

  { id: 'per-between', t: 'Bleeding between periods or after sex', g: 'periods', min: 'teen',
    gate: 'sex',
    q: ['bleeding between periods', 'spotting between periods', 'bleeding after sex', 'bleeding in the middle of my cycle', 'spotting mid cycle', 'periods ke beech mein blood', 'blood after intercourse'],
    a: 'Bleeding between periods, after sex, or after menopause should be checked by a doctor. It is often caused by something minor, but it is worth finding the reason. Light spotting around ovulation can happen, but do not assume that is the cause.',
    see: { lv: 'soon', t: ['Any bleeding after sex', 'Bleeding between periods that keeps happening', 'Any bleeding after menopause'] },
    src: ['nhs-per'], f: ['meno-bleed', 'per-irreg'] },

  { id: 'per-colour', t: 'Period blood colour and clots', g: 'periods', min: 'u13',
    q: ['period blood colour', 'brown period blood', 'dark period blood', 'pink period blood', 'black blood in period', 'small clots in period', 'periods ka color brown kyu hai', 'blood clots normal hai'],
    a: 'Period blood is usually red when the flow is heaviest, and can look pink or brown on lighter days. Small clots can be normal. Large clots (about 2.5 cm or more), flooding or soaking through pads quickly can be a sign of heavy bleeding, so see a doctor if that is common for you.',
    see: { lv: 'routine', t: ['Large clots or flooding', 'Bleeding that looks very different from your usual pattern'] },
    src: ['nhs-per', 'nhs-hvy'], f: ['per-heavy', 'per-normal'] },

  { id: 'per-myth', t: 'Periods and myths: pickles, kitchen, temple, bath', g: 'myths', min: 'u13',
    q: ['can i touch pickle during periods', 'can i enter temple during periods', 'can i cook during periods', 'can i wash hair during periods', 'can i bathe during periods', 'are periods impure', 'is period blood dirty', 'period mein achar chhoona', 'period mein mandir', 'period mein nahana', 'period mein baal dhona', 'periods mein kitchen', 'periods ashudh hote hain kya', 'पीरियड में मंदिर', 'पीरियड में अचार', 'period myths', 'myths about periods', 'menstruation myths', 'can i go to temple during periods', 'can i pray during periods', 'can i eat pickle on period', 'is it true that pickles cause problems in periods', 'can i touch plants during periods', 'is period blood impure', 'period me mandir ja sakte hain', 'period me achar khana chahiye'],
    a: 'A period is a normal, healthy body process: blood and tissue from the womb lining leave the body. It is not dirty or impure. Bathing, washing your hair, eating normally, going to school or work and gentle exercise are all fine. UNICEF India lists rules like not washing hair or not touching pickles as myths. Some families follow customs for faith or tradition; those are personal choices, and every girl deserves to be comfortable, healthy and respected.',
    src: ['unicef', 'nhs-per', 'nhs-pain'], f: ['per-what', 'per-pain'] },

  { id: 'per-ovul', t: 'Ovulation and the fertile window', g: 'fertility', min: 'teen', gate: 'ttc', pers: 'ov',
    q: ['when do i ovulate', 'when is my fertile window', 'what is ovulation', 'ovulation date', 'how to know i am ovulating', 'fertile days kab hote hain', 'ovulation kab hota hai', 'ovulation kya hai', 'safe days kaun se hote hain', 'safe period calculation'],
    a: 'Ovulation, when an ovary releases an egg, usually happens about 12 to 16 days before your next period starts. Sperm can survive inside the body for several days (up to 7, says the NHS), so pregnancy can happen from sex in the days before ovulation as well as on the day. You cannot get pregnant if you do not ovulate, but timing can shift from cycle to cycle, so calendar estimates are not a reliable way to avoid pregnancy.',
    ta: 'Ovulation is when an ovary releases an egg, usually about 12 to 16 days before the next period. Sperm can live for several days, so pregnancy is possible on more days than people expect. Timing changes from cycle to cycle, so a calendar cannot be relied on to avoid pregnancy. A doctor or ANM can explain more.',
    src: ['nhs-per', 'nhs-fert'], f: ['preg-onperiod', 'con-types'] },

  { id: 'preg-onperiod', t: 'Can I get pregnant on my period or the first time?', g: 'pregnancy risk', min: 'teen', gate: 'sex',
    q: ['can i get pregnant on my period', 'pregnant during period', 'sex during period pregnancy chance', 'can i get pregnant the first time', 'can you get pregnant first time', 'can i get pregnant right after period', 'period mein pregnancy ho sakti hai kya', 'pehli baar mein pregnancy', 'period ke baad pregnancy chance'],
    a: 'Yes, it is possible, though not very likely, to get pregnant soon after your period if you ovulate early or have a short cycle, and sperm can live for days. Pregnancy can happen any time there is sex without contraception around ovulation, including the first time. If you want to avoid pregnancy, use contraception every time, and ask a doctor, nurse or pharmacist about the options.',
    ta: 'Pregnancy is possible after any sex without contraception, including the first time and around a period. A doctor, ANM or health centre can talk with you about it without judgement. In India the law protects everyone under 18 from sexual abuse (POCSO). If anyone is pressuring or forcing you, call Childline 1098, free.',
    src: ['nhs-fert', 'nhs-per', 'pib-pocso'], f: ['con-ec', 'con-types', 'sex-consent'] },

  /* ---------------- puberty and growing up ---------------- */
  { id: 'pub-start', t: 'When does puberty start?', g: 'puberty', min: 'u13',
    q: ['when does puberty start', 'what is puberty', 'early puberty', 'late puberty', 'delayed puberty', 'breast growth age', 'body changes in girls', 'puberty kab shuru hoti hai', 'ladkiyon mein badlav', 'puberty kya hai'],
    a: 'Puberty can start anywhere between ages 8 and 14. In girls the signs include breast growth, hair under the arms and in the pubic area, and the first period. Signs before age 8 are called early puberty, and no signs by 15 is called delayed puberty. Both are usually nothing to worry about, but a doctor can check for a cause.',
    see: { lv: 'routine', t: ['Puberty signs before age 8', 'No signs of puberty by age 15'] },
    src: ['nhs-pub', 'nhs-start'], f: ['per-first', 'pub-hair', 'per-what'] },

  { id: 'pub-hair', t: 'Body hair', g: 'puberty', min: 'u13',
    q: ['why do i have hair on my body', 'hair under arms', 'pubic hair', 'hair on private parts', 'facial hair girl', 'excess hair on face', 'should i remove body hair', 'body par baal kyu aate hain', 'hair removal', 'underarm hair', 'armpit hair', 'hair under my arms', 'body hair growth', 'hair on legs and arms', 'should i shave'],
    a: 'Hair under the arms and in the pubic area is a normal sign of growing up, and it is a sign that periods will start soon. Whether to remove hair is your choice; it is not needed for health. If hair grows quickly in many places such as the face, chest or back, especially with irregular periods or acne, it is worth asking a doctor, because a hormone condition such as PCOS/PMOS can be a cause.',
    src: ['nhs-start', 'nhs-pmos'], f: ['pmos-what', 'pub-start'] },

  /* ---------------- discharge and infections ---------------- */
  { id: 'dis-normal', t: 'Is my vaginal discharge normal?', g: 'body', min: 'u13',
    q: ['is my discharge normal', 'vaginal discharge', 'white discharge', 'clear discharge', 'why do i have white discharge', 'white discharge before period', 'is white discharge a sign of weakness', 'discharge normal hai kya', 'safed pani kyu aata hai', 'safed pani kamzori', 'सफेद पानी'],
    a: 'Vaginal discharge is normal at any age. It is usually clear or white, can be thick and sticky or slippery and wet, and does not have a strong smell. It is often clearer and wetter around ovulation, and there can be more during pregnancy, if you are sexually active or if you use hormonal birth control. White discharge is not a sign of weakness. A change in smell, colour or texture, or itching and soreness, can be a sign of infection: do not self-diagnose, see a doctor.',
    ua: 'Discharge is a clear or white fluid from the vagina. It is normal and healthy and it keeps the area clean. The amount changes through the month. It can start before the first period. If it smells strong, is green or yellow, or the area itches or hurts, tell a parent or another adult you trust, or see a doctor.',
    see: { lv: 'routine', t: ['Strong or fishy smell', 'Green, yellow or frothy discharge', 'Itching, soreness, pain or blood-stained discharge'] },
    src: ['nhs-dis'], f: ['dis-infect', 'per-what'] },

  { id: 'dis-infect', t: 'Discharge with smell or itching', g: 'body', min: 'u13',
    q: ['discharge with bad smell', 'fishy smell discharge', 'vaginal itching', 'itching in private area', 'cottage cheese discharge', 'yellow discharge', 'green discharge', 'vagina mein khujli', 'private part mein smell', 'vaginal infection signs', 'signs of vaginal infection', 'itching down there', 'itching in private part', 'burning in private area', 'infection in private parts', 'white thick discharge with itching'],
    a: 'A fishy smell can be bacterial vaginosis. Thick white discharge like cottage cheese with itching and soreness can be thrush. Green, yellow or frothy discharge can be a sign of another infection. These are common and treatable, but treatment differs, so please do not self-diagnose. See a doctor or pharmacist, especially the first time, if it keeps coming back, or if you also have pain or blood-stained discharge.',
    ua: 'If the private area itches, hurts, smells strong, or you see green, yellow or frothy discharge, please tell a parent or another adult you trust so a doctor can check. It is common and can be treated.',
    see: { lv: 'soon', t: ['First time you have these symptoms', 'Thrush that comes back more than 4 times in 12 months', 'Pain, fever or blood-stained discharge'] },
    src: ['nhs-dis', 'nhs-thrush'], f: ['thrush', 'bv', 'trich', 'sex-sti'] },

  /* ---------------- sexual health (age-aware) ---------------- */
  { id: 'sex-mast', t: 'Masturbation', g: 'sexual health', min: 'teen', gate: 'pleasure',
    q: ['is masturbation bad', 'is masturbation normal', 'masturbation harmful', 'does masturbation cause weakness', 'is it wrong to touch myself', 'masturbation myths', 'self pleasure girls', 'masturbation galat hai kya', 'hastmaithun', 'masturbate karna kya galat hai'],
    a: 'Masturbation, touching your own body for pleasure, is common and normal and carries no risk to physical health. There is no right amount, and some people do it and some do not; both are fine. It is private, so keep it in private places. Feeling guilty is common because of what people say. If it feels out of control, causes pain or distress, a doctor or counsellor can help without judgement.',
    ta: 'Many people touch their own body for pleasure as they grow up. Doctors say it is normal and does not harm physical health. It is private; some people do it and some do not, and both are okay. If you feel worried or guilty, a doctor or counsellor can help. I do not give tips or techniques.',
    ua: 'Your body is private and belongs to you. If you have questions or worries about your body, a parent, teacher, school nurse or doctor you trust can help. If anyone touches you in a way that feels wrong, tell a trusted adult or call Childline 1098, free.',
    src: ['nhs-mast'], f: ['sex-virgin', 'sex-consent'] },

  { id: 'sex-virgin', t: 'Virginity, hymen and “tests”', g: 'myths', min: 'teen', gate: 'sex',
    q: ['what is virginity', 'virginity test', 'how to prove virginity', 'hymen broken', 'does the hymen show virginity', 'lost virginity', 'virgin or not check', 'kaumarya', 'virginity kya hoti hai', 'hymen kya hota hai', 'seal tootna'],
    a: '“Virginity” is a social idea, not a medical term. No examination, including looking at the hymen, can show whether someone has had sex. “Virginity tests” have no scientific or clinical basis, and WHO and UN agencies say they are harmful and should never be done. Nobody’s worth depends on this.',
    ta: '“Virginity” is a social idea, not a medical term. Doctors say no body check can show whether someone has had sex, and “virginity tests” are harmful and have no scientific basis. If anyone tries to do such a test on you, tell a trusted adult or call Childline 1098, free.',
    src: ['who-vt'], f: ['sex-consent', 'safe-touch'] },

  { id: 'sex-pain', t: 'Pain during sex', g: 'sexual health', min: 'adult', gate: 'pleasure',
    q: ['pain during sex', 'painful intercourse', 'sex is painful', 'it hurts when we have sex', 'burning during sex', 'vaginal dryness during sex', 'sex mein dard', 'intercourse mein dard kyu hota hai'],
    a: 'Pain during sex is common and can often be treated. Possible causes the NHS mentions include vaginal dryness, infections and conditions such as endometriosis. See a doctor or nurse, who will ask kindly and treat it as ordinary medicine. It helps to note when the pain happens and whether it is at the entrance or deeper.',
    see: { lv: 'routine', t: ['Pain during sex that keeps happening', 'Pain with bleeding or unusual discharge'] },
    src: ['nhs-pain', 'nhs-libido'], f: ['dis-infect', 'cond-pain'] },

  { id: 'sex-desire', t: 'Low sex drive', g: 'sexual health', min: 'adult', gate: 'pleasure',
    q: ['low sex drive', 'no desire for sex', 'lost interest in sex', 'low libido', 'why am i not interested in sex', 'libido kam kyu hai', 'sex ki ichha nahi hoti', 'desire kam ho gayi'],
    a: 'A low sex drive is common and can happen to anyone. Common causes: relationship problems; stress, anxiety or low mood; vaginal dryness; pregnancy and having a baby; lower hormone levels around menopause; some medicines (for example some for high blood pressure, and antidepressants); hormonal contraception; too much alcohol; and conditions such as diabetes or an underactive thyroid.',
    see: { lv: 'routine', t: ['It worries you', 'You think a medicine or hormonal contraception is affecting it', 'It has not returned to normal after pregnancy'] },
    src: ['nhs-libido'], f: ['sex-pain', 'mind-low'] },

  { id: 'sex-sti', t: 'Staying safe from infections', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['how to avoid sti', 'sexually transmitted infection', 'what is an sti', 'std symptoms', 'do condoms protect', 'unprotected sex risk', 'am i at risk after unprotected sex', 'sti test', 'condom use kyu zaroori hai', 'safe sex kaise', 'how to prevent stis', 'sti prevention', 'sti symptoms', 'safe sex', 'sexually transmitted diseases'],
    a: 'Some infections can pass on during sex, and many have no signs. Of all contraception methods, only condoms (external and internal) also help prevent these infections. After sex without a condom, or if a condom splits, there is a risk of both pregnancy and infection, so act quickly: a doctor or clinic can arrange emergency contraception and tests. Please do not treat yourself.',
    ta: 'Some infections can pass on during sex, and many have no signs. Only condoms also help protect against them. If there has been sex without a condom, please see a doctor, ANM or health centre soon, without waiting for signs. They can help without judgement. In India the law protects everyone under 18 from sexual abuse; if anyone pressured you, call Childline 1098.',
    src: ['nhs-meth', 'nhs-sexnow', 'nhs-stis'], f: ['con-ec', 'con-condom', 'chlam', 'hiv', 'sex-consent'] },

  { id: 'sex-consent', t: 'Consent and the law', g: 'safety', min: 'u13',
    q: ['what is consent', 'consent meaning', 'what does consent mean', 'can i say no', 'age of consent in india', 'what is pocso', 'pocso act', 'my boyfriend is pressuring me', 'he is forcing me', 'consent kya hota hai', 'pocso kya hai', 'age of consent'],
    a: 'Consent means saying yes freely, clearly and for each activity, and you can change your mind at any time. Nobody should pressure, trick or force you, and being silent, scared or drunk is not consent. In India the law (POCSO Act, 2012) treats anyone under 18 as a child, and any sexual act involving a child is an offence, even if the child seemed to agree. If something wrong has happened, it is never your fault. Childline 1098 is free, any time.',
    ta: 'Consent means a clear yes, given freely, and you can change your mind at any time. Nobody should pressure, trick or force you. In India the law (POCSO Act, 2012) protects everyone under 18: any sexual act involving someone under 18 is an offence, even if they seemed to agree. If something wrong has happened, it is never your fault. Tell an adult you trust, or call Childline 1098, free, any time.',
    ua: 'Your body belongs to you. Nobody may touch you in a way that feels wrong or secret, and you can always say no. If something like that has happened, it is never your fault. Tell a trusted adult. Keep telling until someone helps. Childline 1098 is free, any time.',
    src: ['pib-pocso', 'pib-consent'], f: ['safe-touch', 'safe-online'] },

  { id: 'safe-touch', t: 'Good touch, bad touch', g: 'safety', min: 'u13',
    q: ['what is bad touch', 'what is good touch bad touch', 'unsafe touch', 'how to stay safe from abuse', 'what is sexual abuse', 'bad touch kya hai', 'good touch bad touch'],
    a: 'Your body is yours. A touch that feels wrong, scary or secret is not okay, even if it is from someone you know. You can say no, move away and tell a trusted adult. If the first person does not help, tell another. It is never your fault. Childline 1098 is free for anyone under 18, and 112 is for emergencies.',
    src: ['pib-pocso'], f: ['sex-consent', 'safe-online'] },

  { id: 'safe-online', t: 'Photos, sexting and threats online', g: 'safety', min: 'u13',
    q: ['he has my nude photos', 'should i send photos to my boyfriend', 'sexting', 'is sending nudes safe', 'photo leak ho gayi', 'photos viral karne ki dhamki', 'online safety for girls', 'internet safety', 'someone is sending me messages online', 'a stranger is messaging me', 'someone asked for my photos', 'he asked me to send pictures', 'is sharing photos online safe', 'cyber bullying', 'online friend asking for photos'],
    a: 'Do not send private photos: once sent, you cannot control where they go. If someone threatens to share yours, do not pay and do not send more. Save screenshots, block them, and tell an adult you trust. You can report it to the police. If you are under 18, sexual images of a child are illegal to make or share, and you are the one to be protected: Childline 1098 is free. Women Helpline 181 can also help.',
    src: ['pib-pocso'], f: ['sex-consent', 'safe-touch'] },

  /* ---------------- contraception and pregnancy ---------------- */
  { id: 'con-ec', t: 'Emergency contraception', g: 'contraception', min: 'teen', gate: 'sex',
    q: ['emergency contraception', 'morning after pill', 'i had unprotected sex what should i do', 'how soon should i take emergency pill', 'is the emergency pill safe', 'after pill kab leni chahiye', 'unprotected sex ke baad kya karna chahiye', 'emergency pill kitne ghante tak', 'ipill', 'pregnancy rokne ki goli'],
    a: 'Emergency contraception can stop a pregnancy after sex without contraception, or when contraception may have failed (for example a split condom or a missed pill). There are two kinds: a copper IUD fitted by a trained doctor or nurse, which is the most effective, and the emergency contraceptive pill. The sooner it is used, the better it works. Pills work within 3 to 5 days of sex depending on the type, and an IUD can be fitted within 5 days. A pharmacist or doctor can tell you which is right for you. It does not protect against infections, so ask about a check as well.',
    ta: 'Emergency contraception can help prevent pregnancy after unprotected sex. The sooner it is used, the better it works, and it has to be started within a few days (3 to 5, depending on the type). Please go to a doctor, pharmacist or health centre as soon as you can. They can tell you what is right and will not judge you. If anyone forced you, you are not to blame; Childline 1098 is free.',
    see: { lv: 'now', t: ['Go as soon as you can: the sooner, the better it works'] },
    src: ['nhs-ec', 'nhs-meth'], f: ['sex-sti', 'preg-test', 'con-types'] },

  { id: 'con-types', t: 'Contraception methods', g: 'contraception', min: 'teen', gate: 'sex',
    q: ['what contraception methods are there', 'types of birth control', 'which contraceptive is best', 'birth control options', 'family planning methods', 'how to prevent pregnancy', 'garbh nirodhak', 'pregnancy kaise roke', 'contraceptive pills kya hain', 'copper t kya hai', 'iud kya hai'],
    a: 'The NHS lists these methods: the combined pill, progestogen-only pill, patch, vaginal ring, injection, implant, IUD (copper coil, which has no hormones), IUS (hormonal coil), external and internal condoms, diaphragm or cap, natural family planning, and sterilisation. Only condoms also help prevent infections. Methods differ in how well they work, side effects and who they suit, so choose with a doctor, nurse or pharmacist. I cannot advise doses or brands.',
    ta: 'There are many ways to prevent pregnancy, such as condoms, pills, injections, implants and IUDs. They differ in how well they work and who they suit. Only condoms also help protect against infections. A doctor, ANM or pharmacist can explain the options and what is suitable.',
    src: ['nhs-meth'], f: ['con-ec', 'sex-sti', 'con-pill'] },

  { id: 'con-pill', t: 'I missed my birth control pill', g: 'contraception', min: 'teen', gate: 'sex',
    q: ['i missed my pill', 'missed birth control pill', 'forgot to take my pill', 'missed contraceptive pill what to do', 'late pill', 'pill bhool gayi', 'goli lena bhool gayi', 'missed 2 pills', 'how does the contraceptive pill work', 'how do birth control pills work', 'how does the pill work', 'pill side effects', 'side effects of the contraceptive pill', 'is the birth control pill safe', 'should i take the pill', 'contraceptive pill', 'the pill'],
    a: 'What to do depends on the type of pill, which week of the pack it is, and how many pills were missed, so please read the leaflet in your pack or ask a pharmacist or doctor today. Until you know, use condoms or avoid sex. If you had sex in the last few days without other protection, ask about emergency contraception. I cannot give instructions about doses.',
    ta: 'Please ask a doctor, ANM or pharmacist today, and tell them how many pills were missed. If there has been sex without a condom, ask about emergency contraception as well.',
    src: ['nhs-ec', 'nhs-meth'], f: ['con-ec', 'con-types'] },

  { id: 'con-condom', t: 'The condom broke or slipped', g: 'contraception', min: 'teen', gate: 'sex',
    q: ['condom broke', 'condom split', 'condom slipped off', 'condom came off inside', 'condom torn what do i do', 'condom fat gaya', 'condom tut gaya', 'condom andar reh gaya'],
    a: 'There is a risk of both pregnancy and infection, so act quickly. Emergency contraception works best the sooner it is used, and an infection check can be arranged. Please see a doctor or pharmacist as soon as you can.',
    ta: 'Please see a doctor, ANM or pharmacist as soon as you can: there is a risk of pregnancy and infection, and help works best when it is quick. They will not judge you.',
    see: { lv: 'now', t: ['Act today: emergency contraception works best the sooner it is used'] },
    src: ['nhs-sexnow', 'nhs-ec'], f: ['con-ec', 'sex-sti'] },

  { id: 'con-delay', t: 'Can I delay my period with a tablet?', g: 'medicines', min: 'adult', gate: 'meds',
    q: ['can i delay my period', 'how to postpone periods', 'period delay tablet', 'delay period for wedding', 'delay period for vacation', 'delay period for a festival', 'period postpone karne ki goli', 'period rokne ki medicine', 'period aage kaise badhaye', 'पीरियड आगे बढ़ाने की दवा', 'how to delay my period', 'periods roknay ki goli', 'period postpone karne ki dawai', 'tablet to delay periods for a function', 'delay period for a wedding', 'period late karne ki goli'],
    a: 'There is no guaranteed way to delay a period. Some people can delay it by carrying on with the combined contraceptive pill, and a doctor can prescribe a hormone tablet called norethisterone for a short time. It is not suitable for everyone, for example if you have had breast cancer or blood clots, and when used this way it does not work as a contraceptive. Please ask a doctor or pharmacist, and never take someone else’s tablets. I cannot give doses or timing.',
    src: ['nhs-delay'], f: ['con-types', 'per-late'] },

  { id: 'preg-test', t: 'Pregnancy tests', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['how to do a pregnancy test', 'when to take a pregnancy test', 'am i pregnant', 'could i be pregnant', 'how accurate are pregnancy tests', 'pregnancy test negative but no period', 'early signs of pregnancy', 'pregnancy test kab karna chahiye', 'kya main pregnant hoon', 'pregnancy kaise pata chalta hai', 'प्रेग्नेंसी टेस्ट कब करें', 'how do i know if i am pregnant', 'signs of pregnancy', 'early pregnancy symptoms', 'pregnancy symptoms'],
    a: 'Most home tests work from the first day of a missed period. If you do not know when your period is due, test at least 21 days after unprotected sex. Urine can be tested at any time of day. A positive result is almost certainly right; a negative result is less reliable, especially if you tested early. If you still think you are pregnant, wait a few days and test again. A test detects the hormone hCG. I cannot tell whether you are pregnant; a doctor can confirm it.',
    ta: 'A pregnancy test checks a hormone (hCG) in urine. Most work from the first day of a missed period. A doctor, ANM or health centre can do a test for you and will help without judgement. If there is a chance you are pregnant or you are worried, please talk to a doctor soon. If anyone pressured you into sex, Childline 1098 is free.',
    see: { lv: 'routine', t: ['Two negative tests but your period still has not come', 'A positive test: see a doctor to confirm and start check-ups'] },
    src: ['nhs-ptest', 'nhs-late'], f: ['per-late', 'preg-warn', 'con-ec'] },

  { id: 'preg-warn', t: 'Warning signs in pregnancy and after birth', g: 'pregnancy', min: 'u13', pers: 'preg',
    q: ['warning signs in pregnancy', 'danger signs in pregnancy', 'pregnancy emergency signs', 'when to go to hospital in pregnancy', 'warning signs after delivery', 'danger signs after birth', 'when to worry in pregnancy', 'garbhavastha mein khatre ke lakshan', 'pregnancy mein kab hospital jaana chahiye', 'प्रेग्नेंसी में खतरे के संकेत'],
    a: 'If you are pregnant, or had a baby in the last year, get medical care straight away for any of these: a severe headache that will not go away; dizziness or fainting; changes in vision; fever of 38°C (100.4°F) or higher; extreme swelling of the hands or face; trouble breathing; chest pain or a fast heartbeat; severe belly pain that does not go away; severe nausea and vomiting; your baby moving less or stopping; vaginal bleeding or fluid leaking during pregnancy; heavy bleeding or bad-smelling discharge after birth; swelling, redness or pain in a leg; overwhelming tiredness; or thoughts of harming yourself or your baby.',
    ua: 'If a woman or girl is pregnant and feels very unwell, has bleeding, bad pain or a bad headache, an adult should take her to a doctor or hospital straight away, or call 112.',
    see: { lv: 'now', t: ['Call 112 or go to the nearest hospital now if you have any of these', 'Tell the doctor you are pregnant or had a baby in the last year'] },
    src: ['cdc-warn'], f: ['preg-move', 'preg-bleed', 'mind-pnd'] },

  { id: 'preg-move', t: 'Baby’s movements', g: 'pregnancy', min: 'teen', gate: 'sex', pers: 'preg',
    q: ['baby movements', 'reduced baby movements', 'how many kicks should i feel', 'when do i feel the baby move', 'baby kick count', 'बच्चा हिल नहीं रहा'],
    a: 'There is no “normal” number of movements. Get to know your baby’s usual pattern. If movements slow down, stop or change, contact your doctor, midwife or maternity unit straight away, and do not wait until the next day.',
    see: { lv: 'now', t: ['Less movement than usual, or none: call your doctor or go to the hospital the same day'] },
    src: ['nhs-baby', 'cdc-warn'], f: ['preg-warn', 'preg-bleed'] },

  { id: 'preg-bleed', t: 'Bleeding in pregnancy', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['bleeding in pregnancy', 'spotting in pregnancy', 'blood during pregnancy', 'bleeding in early pregnancy', 'is spotting normal in pregnancy', 'pregnancy mein bleeding', 'pregnancy mein spotting', 'garbhavastha mein khoon'],
    a: 'Bleeding in pregnancy is not always serious, but please get advice from your doctor or maternity unit the same day. Bleeding that is more than spotting, like a period, or fluid leaking from the vagina, needs medical care straight away. It is not your fault.',
    see: { lv: 'now', t: ['Heavy bleeding, pain, dizziness or fainting: call 112 or go to a hospital now', 'Any bleeding: speak to your doctor or maternity unit today'] },
    src: ['cdc-warn'], f: ['preg-warn', 'preg-move'] },

  { id: 'mind-pnd', t: 'Feelings after having a baby', g: 'mind', min: 'u13',
    q: ['feeling sad after baby', 'postpartum depression', 'baby blues', 'i feel low after delivery', 'cant bond with baby', 'delivery ke baad udaasi', 'after delivery crying', 'postnatal depression'],
    a: 'Many mothers feel tearful, anxious or very tired after a birth. It is common and it is not your fault. If these feelings are strong, last, or make it hard to look after yourself or your baby, please tell a doctor, nurse or someone you trust. Help works. If you have thoughts of harming yourself or your baby, get medical care straight away: call 112 or go to the nearest hospital. Tele-MANAS 14416 is free any time.',
    see: { lv: 'now', t: ['Thoughts of harming yourself or your baby: call 112 or go to the hospital now'] },
    src: ['cdc-warn', 'mohfw-tele'], f: ['mind-low', 'preg-warn'] },

  { id: 'in-schemes', t: 'Free government health services in India', g: 'rights', min: 'teen', q: ['where can i get free antenatal care', 'free delivery in government hospital', 'jssk', 'janani shishu suraksha karyakram', 'pmsma', 'free pregnancy checkup india', 'government schemes for pregnant women', 'free sanitary napkins india', 'menstrual hygiene scheme', 'wifs iron tablets school', 'sarkari yojana garbhavati mahila', 'muft delivery sarkari hospital'],
    a: 'India has several free services at government health facilities. In pregnancy, a free check-up with a specialist or medical officer is offered on the 9th of every month (PMSMA), and delivery, including a caesarean, is free with free medicines, tests, diet, transport and blood if needed (JSSK). Sick newborns get similar free care up to one year. Girls aged 10 to 19 can get sanitary napkins at subsidised rates through ASHA workers (Menstrual Hygiene Scheme), and schools give weekly iron and folic acid tablets (WIFS). Ask your ASHA, ANM or the nearest government health centre how to use them. Details can change.',
    ta: 'Government health centres in India offer free services for girls and women: sanitary napkins at low cost through ASHA workers, weekly iron tablets in school, and free check-ups and delivery care in pregnancy. Ask your ASHA or the nearest government health centre.',
    src: ['pib-pmsma', 'pib-jssk', 'pib-mhs', 'pib-wifs'], f: ['abort-law'] },
  { id: 'abort-law', t: 'Is abortion legal in India?', g: 'rights', min: 'teen', gate: 'sex',
    q: ['is abortion legal in india', 'abortion law india', 'mtp act', 'where can i get an abortion', 'safe abortion', 'can i terminate my pregnancy', 'abortion legal hai kya', 'mtp kya hai', 'गर्भपात कानूनी है'],
    a: 'In India, abortion is legal under the Medical Termination of Pregnancy (MTP) Act, as amended in 2021, when done by a registered doctor. Up to 20 weeks needs the opinion of one registered doctor. For some groups of women, between 20 and 24 weeks, two doctors’ opinions are needed. The law protects a woman’s privacy. Please see a registered doctor at a government hospital or an approved centre. Do not use tablets bought without a prescription. I cannot give methods.',
    ta: 'Abortion is lawful in India when it is done by a registered doctor. If you are pregnant and worried, please talk to a doctor or an adult you trust. They can explain the rules for people under 18, including who needs to give consent, and keep you safe. Childline 1098 is free. I cannot give methods.',
    see: { lv: 'soon', t: ['Talk to a registered doctor as early as you can', 'Heavy bleeding, severe pain or fever at any time: go to the hospital now'] },
    src: ['pib-mtp'], f: ['preg-test', 'preg-warn'] },

  /* ---------------- perimenopause and menopause ---------------- */
  { id: 'meno-what', t: 'What are perimenopause and menopause?', g: 'menopause', min: 'u13',
    q: ['what is menopause', 'what is perimenopause', 'menopause age', 'when does menopause start', 'signs of menopause', 'menopause kya hai', 'menopause kab hota hai', 'perimenopause meaning', 'रजोनिवृत्ति क्या है', 'rajonivritti kya hai', 'menopause kya hota hai'],
    a: 'Perimenopause is when periods become irregular; menopause is when periods stop altogether. It is confirmed after 12 months without a period if you are not using hormonal contraception. It usually happens between ages 45 and 55 and is caused by falling hormone levels. Menopause before 45 is called early menopause (premature ovarian insufficiency), and worth discussing with a doctor. There is no routine test; a doctor can usually tell from your age and symptoms.',
    ta: 'Menopause is when periods stop for good, usually between ages 45 and 55. It is a natural part of life that happens when hormone levels fall.',
    ua: 'Menopause is when periods stop for good, usually when a woman is between 45 and 55 years old. It is a natural part of life.',
    src: ['nhs-meno'], f: ['meno-sym', 'meno-bleed', 'meno-preg'] },

  { id: 'meno-sym', t: 'Hot flushes and other menopause symptoms', g: 'menopause', min: 'adult', gate: 'meno',
    q: ['hot flushes', 'hot flashes', 'night sweats', 'menopause symptoms', 'mood swings menopause', 'brain fog in menopause', 'dry vagina after menopause', 'menopause mein garmi lagna', 'perimenopause symptoms', 'menopause weight gain'],
    a: 'The NHS lists these: hot flushes and night sweats, palpitations, weight gain (often around the stomach), vaginal dryness or itching, more urinary infections, urinary leaks, worse headaches or migraines, joint and muscle aches, hair thinning, dry or itchy skin, lower sex drive; and mood swings, low mood, anxiety, poor memory and trouble concentrating. Symptoms usually last 7 to 9 years, sometimes longer. Poor sleep can make many of them worse. Treatments exist, so talk to a doctor about your options.',
    ta: 'Menopause is when periods stop for good, usually between 45 and 55. It is a natural part of life. If you have questions about it for someone you know, a doctor can help.',
    ua: 'Menopause is when periods stop for good, usually between 45 and 55. It is a natural part of life.',
    see: { lv: 'routine', t: ['You want to talk about options for symptoms', 'A fast heartbeat', 'Heavier bleeding than before while you still have periods'] },
    src: ['nhs-menos'], f: ['meno-what', 'meno-bleed', 'meno-preg'] },

  { id: 'meno-bleed', t: 'Bleeding after menopause', g: 'menopause', min: 'u13',
    q: ['bleeding after menopause', 'spotting after menopause', 'period after menopause', 'blood after 12 months no periods', 'postmenopausal bleeding', 'menopause ke baad bleeding', 'menopause ke baad period aaya'],
    a: 'Any vaginal bleeding after 12 months without a period should be checked by a doctor, even if it is only spotting, a small amount, or pink or brown discharge. It is usually not serious, but it can occasionally be a sign of cancer, which is easier to treat when found early. Please see a doctor soon.',
    ta: 'Bleeding after periods have stopped for good needs a check by a doctor, even if it is only spotting. It is usually not serious, but it should be checked soon.',
    ua: 'Bleeding after periods have stopped for good needs a check by a doctor. An adult should take her soon.',
    see: { lv: 'soon', t: ['Any bleeding after 12 months without a period: see a doctor soon'] },
    src: ['nhs-menos'], f: ['meno-what', 'per-between'] },

  { id: 'meno-preg', t: 'Can I get pregnant during perimenopause?', g: 'menopause', min: 'adult', gate: 'meno',
    q: ['can i get pregnant in perimenopause', 'pregnancy in menopause', 'do i need contraception at 48', 'when can i stop birth control', 'pregnant at 45', 'menopause mein pregnancy', 'perimenopause pregnancy chance', 'do i need contraception during perimenopause', 'can i get pregnant at 48', 'contraception at 50', 'do i still need birth control in perimenopause'],
    a: 'Yes, pregnancy is still possible during perimenopause. The NHS advises contraception for 1 year after your last period if you are 50 or over, or for 2 years if you are 40 to 49. A doctor or nurse can help you choose a method that suits your health.',
    ta: 'Menopause is when periods stop for good, usually between 45 and 55.',
    ua: 'Menopause is when periods stop for good, usually between 45 and 55.',
    src: ['nhs-menos'], f: ['meno-what', 'con-types'] },

  /* ---------------- conditions ---------------- */
  { id: 'pmos-what', t: 'PCOS, PCOD and PMOS', g: 'conditions', min: 'teen', gate: 'meds',
    q: ['what is pcos', 'what is pcod', 'what is pmos', 'pcos symptoms', 'pcod symptoms', 'difference between pcos and pcod', 'pcos new name', 'polyendocrine metabolic ovarian syndrome', 'do i have pcos', 'pcos kya hai', 'pcod kya hota hai', 'pcod aur pcos mein kya fark hai', 'पीसीओएस क्या है', 'पीसीओडी क्या है'],
    a: 'PMOS (polyendocrine metabolic ovarian syndrome) is the new name, agreed internationally in 2026 and now used by the NHS, for the condition long called PCOS, and often called PCOD in India. It is a hormone condition that can affect periods, hair growth, skin, weight, mood and fertility. Common signs: irregular or few periods, extra hair on the face or body or hair thinning, acne or oily skin, weight gain, dark thick skin patches on the neck or armpits, tiredness, and low mood or anxiety. The cause is unknown; insulin and testosterone not working normally seem to be involved, and a close relative with it, or an Asian background, raises the chance. There is no cure, but treatment and lifestyle changes help. I cannot tell you whether you have it.',
    ta: 'PMOS (the new name for PCOS, often called PCOD in India) is a hormone condition. It can cause irregular periods, extra hair, acne and weight changes. Only a doctor can tell if someone has it. If your periods are very irregular or these signs worry you, please see a doctor. Many people with it do well with the right care.',
    ua: 'PCOS (now also called PMOS) is a hormone condition that can make periods uneven. Only a doctor can tell if someone has it. If you are worried about your periods, tell a parent or another adult you trust, or see a doctor.',
    see: { lv: 'routine', t: ['You think you may have it', 'Symptoms affect daily life, work, school or relationships'] },
    src: ['nhs-pmos', 'lancet-pmos'], f: ['pmos-risk', 'pmos-treat', 'per-irreg'] },

  { id: 'pmos-risk', t: 'Long-term health with PCOS/PMOS', g: 'conditions', min: 'adult', gate: 'meds',
    q: ['pcos long term risks', 'pcos and diabetes', 'does pcos cause infertility', 'pcos complications', 'pmos risks', 'is pcos dangerous', 'pcos se kya problem hoti hai', 'pcos future risk'],
    a: 'The NHS says PMOS can raise the chances of type 2 diabetes, high blood pressure, heart and blood-vessel disease, fatty liver and cancer of the womb lining over time. Regular check-ups can lower these risks. A balanced diet, regular movement, sleep, and managing weight if you are overweight help too. Many people with PMOS have healthy pregnancies, sometimes with treatment for fertility.',
    ta: 'PMOS needs regular check-ups with a doctor, because it can affect long-term health, for example blood sugar and blood pressure. With care, most people stay well.',
    src: ['nhs-pmos'], f: ['pmos-what', 'pmos-treat'] },

  { id: 'pmos-treat', t: 'Treatment and diet for PCOS/PMOS', g: 'conditions', min: 'adult', gate: 'meds',
    q: ['pcos treatment', 'pcos diet', 'how to cure pcos', 'pcos weight loss', 'pcos exercise', 'can pcos be cured', 'pcos ka ilaj', 'pcos mein kya khana chahiye', 'pcod treatment', 'pcos home remedies', 'how to manage pcos', 'lifestyle for pcos', 'pcos management', 'treatment for pcod', 'pcod mein kya khana chahiye'],
    a: 'There is no cure, and no single treatment. The NHS lists hormonal contraception for irregular periods, medicines for unwanted hair, acne or fertility, a healthy balanced diet, regular exercise, weight loss if you are overweight, and talking therapy for low mood or anxiety. Be careful with websites and products that promise a “cure” or a quick reset: they are not supported by evidence. A gynaecologist or endocrinologist can plan care with you. Please do not start or stop medicines on your own.',
    ta: 'There is no cure, but care helps: a doctor can plan treatment, and a balanced diet, regular movement and good sleep support health. Be careful with products that promise a cure. Please do not start medicines without a doctor.',
    src: ['nhs-pmos'], f: ['pmos-what', 'pmos-risk'] },

  { id: 'cond-pain', t: 'Endometriosis, fibroids and painful periods', g: 'conditions', min: 'u13',
    q: ['pelvic pain', 'pelvic pain causes', 'pain in lower belly not during period', 'chronic pelvic pain', 'conditions that cause painful periods', 'medical causes of painful periods', 'painful periods that keep getting worse', 'what causes pelvic pain in women'],
    a: 'Endometriosis and adenomyosis happen when tissue like the womb lining grows where it should not, outside the womb or within its wall. Fibroids are non-cancerous growths in or around the womb. Pelvic infection can also cause pain. All of these can cause painful or heavy periods and are checked by a doctor, sometimes with an ultrasound scan. Pain that is getting worse or stops you doing normal things deserves a check.',
    see: { lv: 'soon', t: ['Periods are becoming more painful, heavier or irregular', 'Pain during sex, when you pee or poo, or bleeding between periods', 'Severe pain that painkillers have not helped: get medical help today'] },
    src: ['nhs-pain', 'nhs-endo', 'nhs-fib'], f: ['endo', 'fibroids', 'ovcyst', 'adeno', 'pid'] },

  /* ---------------- mind and body ---------------- */
  { id: 'mind-low', t: 'Feeling low, anxious or overwhelmed', g: 'mind', min: 'u13',
    q: ['i feel sad all the time', 'i feel depressed', 'i feel anxious', 'i am stressed', 'i feel hopeless', 'i have no one to talk to', 'i feel lonely', 'mood is very low', 'mujhe bahut tension hai', 'mann udaas rehta hai', 'dar lagta hai', 'bahut stress hai', 'मन उदास रहता है'],
    a: 'Feeling low, worried or overwhelmed is common, and it is okay to ask for help. If these feelings last, or make daily life hard, talk to a doctor, counsellor or someone you trust. Tele-MANAS (14416) is a free helpline with trained counsellors, open any time, in many languages. If you ever feel unsafe or think of harming yourself, call 112 or tell someone near you right now.',
    see: { lv: 'routine', t: ['Feelings last or get in the way of daily life', 'You feel unsafe or think of harming yourself: call 112 or Tele-MANAS 14416 now'] },
    src: ['mohfw-tele', 'charter'], f: ['per-pms', 'mind-body'] },

  { id: 'mind-body', t: 'Worries about weight, shape and looks', g: 'mind', min: 'u13',
    q: ['i hate my body', 'i feel fat', 'i feel ugly', 'i am too thin', 'my body looks different from friends', 'body shaming', 'people make fun of my body', 'main mota hoon', 'meri body acchi nahi hai', 'lagta hai main sundar nahi hoon', 'stress and periods', 'can stress delay periods', 'does stress affect periods', 'anxiety and hormones', 'stress and my cycle', 'exam stress period late', 'sleep and periods', 'tension se period late'],
    a: 'Many people feel this way, and it hurts. Bodies change a lot during growing up and every body is different. Your worth is not your weight or shape. If these thoughts take over your day, or you skip meals or punish your body, please talk to a doctor or an adult you trust. Tele-MANAS 14416 is free and open any time.',
    src: ['mohfw-tele', 'charter'], f: ['mind-low', 'body-bmi'] },

  { id: 'story', t: 'Why do I feel this way today?', g: 'body story', min: 'u13', pers: 'story',
    q: ['why am i tired today', 'why am i so emotional', 'why do i crave sweets', 'why am i bloated', 'why do i get pimples before period', 'why am i so sleepy', 'why do i feel low today', 'why am i so irritable', 'aaj mood kyu kharab hai', 'bahut thakan kyu hai', 'bloating kyu ho rahi hai', 'mujhe aaj itna gussa kyu aa raha hai', 'what is happening in my cycle today', 'which phase am i in', 'what phase of my cycle am i in', 'which day of my cycle is it', 'what cycle day is it today', 'why do i feel like this today', 'how am i likely to feel today'],
    a: 'Hormones rise and fall across your cycle and can change energy, mood, sleep, skin and appetite. Mood swings, feeling low or irritable, bloating, breast tenderness, tiredness, spots and food cravings in the weeks before a period are common features of PMS. Other things also matter: sleep, stress, illness, food and medicines.',
    see: { lv: 'routine', t: ['Symptoms are severe, new for you, or get in the way of daily life'] },
    src: ['nhs-pms'], f: ['per-pms', 'mind-low'] },

  { id: 'body-bmi', t: 'What is BMI?', g: 'body', min: 'u13', pers: 'bmi',
    q: ['what is bmi', 'my bmi', 'am i overweight', 'am i underweight', 'what is a healthy weight', 'bmi for indian women', 'bmi kitna hona chahiye', 'mera bmi kya hai', 'healthy weight kitna hota hai', 'वजन कितना होना चाहिए'],
    a: 'BMI compares weight with height (kilograms divided by height in metres squared). WHO’s adult cut-offs are: under 18.5 underweight, 18.5 to 24.9 healthy, 25 to 29.9 overweight, 30 and above obesity. For Asian populations WHO’s 2004 expert consultation suggests lower action points (23 and 27.5), because health risks start at lower BMI. BMI is a screening number, not a diagnosis, and it does not show body fat or where it is carried. My details & body shows your own numbers.',
    ta: 'BMI is a number worked out from weight and height. For people under 18 it cannot be read like an adult’s: it has to be compared with growth charts for age and sex, which a doctor can do. So this app shows only the number, with no category or target. If you are worried about your weight, please talk to a doctor.',
    ua: 'BMI is a number worked out from weight and height. For children it has to be read on a growth chart by a doctor, so the app only shows the number. If you are worried about your weight, tell a parent or see a doctor.',
    src: ['who-bmi', 'who-asia'], f: ['body-lose', 'mind-body'] },

  { id: 'body-lose', t: 'Losing or gaining weight safely', g: 'body', min: 'adult', gate: 'weight', pers: 'bmi',
    q: ['how to lose weight', 'how to lose weight fast', 'how much weight can i lose in a month', 'how to gain weight', 'how to reduce belly fat', 'weight loss tips', 'diet plan to lose weight', 'vajan kam kaise kare', 'vajan kaise badhaye', 'pet ki charbi kaise kam kare', 'वजन कम कैसे करें'],
    a: 'There is no safe quick fix. Slow, steady change is safer and easier to keep. My details & body can work out a pace for your goal, with checks that keep it safe, and it will not set a plan if you are pregnant, just had a baby, breastfeeding, or your BMI is already low. Be careful with crash diets, “detox” products and pills that promise fast results: they can harm. A doctor or dietitian can make a plan that fits your health, culture and budget.',
    src: ['who-bmi', 'charter'], f: ['body-bmi', 'mind-body'] },

  { id: 'sub-general', t: 'Alcohol, tobacco and drugs', g: 'mind', min: 'u13',
    q: ['effects of alcohol', 'is smoking bad', 'drinking alcohol and periods', 'vape harmful', 'i want to quit smoking', 'drugs help', 'my friend uses drugs', 'weed', 'sharab ke nuksan', 'cigarette chhodni hai', 'नशा छोड़ना है'],
    a: 'Alcohol, tobacco and other drugs can harm health, mood and sleep, and the risks are higher while the body is still growing. The NHS advises cutting down on alcohol and not smoking to help with period pain and PMS. If you or someone you know wants to cut down or stop, a doctor or counsellor can help without judgement, and Tele-MANAS 14416 can guide you to help.',
    src: ['nhs-pain', 'nhs-pms', 'mohfw-tele'], f: ['mind-low'] },

  { id: 'lab-what', t: 'Understanding my test results', g: 'tests', min: 'u13', pers: 'labs',
    q: ['what does my lab report mean', 'my test result is high', 'my test result is low', 'what is normal range', 'blood test results explained', 'is my report normal', 'report samajh nahi aa rahi', 'mere test ka result kya matlab hai', 'what is tsh', 'what does tsh mean', 'what is hemoglobin', 'low hemoglobin', 'what is hba1c', 'what is ferritin', 'what is amh', 'what is vitamin d level', 'cbc report', 'thyroid test report'],
    a: 'Lab results are read against the reference range printed on your own report, because ranges differ between labs and depend on age, sex and health. A result slightly outside the range is not always a problem, and a result inside it does not always rule one out. Please talk to the doctor who ordered the test about what it means for you. I give general information only and cannot interpret results as a diagnosis.',
    src: ['charter'], f: ['mind-low'] },

  /* ---------------- about me: answered from the person's own logs ---------------- */
  { id: 'my-next', t: 'When is my next period?', g: 'my data', min: 'u13', pers: 'next',
    q: ['when is my next period', 'when will my period come', 'next period date', 'my period due date', 'when is my period due', 'when should i expect my period', 'predict my next period', 'mera period kab aayega', 'agla period kab hoga', 'next period kab aayega', 'अगला पीरियड कब आएगा'],
    a: 'Your next period is estimated from the cycles you have logged. The estimate gets better as you log more, and it is never exact: cycles vary, and stress, illness, travel and some medicines can move a period by days.',
    src: ['nhs-fert'], f: ['per-late', 'per-normal', 'per-ovul'] },

  { id: 'my-log', t: 'What have I logged?', g: 'my data', min: 'u13', pers: 'log',
    q: ['what did i log', 'my symptoms this month', 'summarise my cycle', 'summary of my logs', 'what are my common symptoms', 'my cycle summary', 'show my patterns', 'my pattern', 'mere symptoms kya hain', 'meri cycle ka summary'],
    a: 'This is a summary of what you have logged in the app. It stays on your phone, and it is a record, not a diagnosis. If something in it worries you, please show your log to a doctor.',
    src: ['charter'], f: ['per-normal', 'story'] },

  { id: 'my-meds', t: 'Which medicines have I recorded?', g: 'my data', min: 'u13', pers: 'meds',
    q: ['which medicines do i take', 'my medicines list', 'what medicines am i on', 'my tablets', 'list my medicines', 'meri dawaiyan kaun si hain', 'meri goliyan', 'mere medicines'],
    a: 'This is the list you recorded in the app, shown exactly as you entered it. I cannot check it, and I cannot advise on doses or on starting, stopping or combining medicines: please ask your doctor or pharmacist.',
    src: ['charter'], f: ['lab-what'] },

  { id: 'my-bp', t: 'My blood pressure and pulse readings', g: 'my data', min: 'adult', gate: 'meds', pers: 'bp',
    q: ['my blood pressure readings', 'my bp average', 'what is my average bp', 'summary of my readings', 'show my pulse readings', 'is my bp ok', 'is my blood pressure normal', 'mera bp kaisa hai', 'meri bp readings'],
    a: 'This is a summary of the readings you logged. What counts as a good target depends on your own health, so your doctor sets it. I cannot tell you whether a reading is safe for you. If a reading is very high, or you feel unwell, get medical help.',
    src: ['aha-bp'], f: ['lab-what'] },

  /* ---------------- about Lumi ---------------- */
  { id: 'app-privacy', t: 'Is my data private?', g: 'about', min: 'u13',
    q: ['is my data safe', 'who can see my questions', 'is this app private', 'do you store my chats', 'is lumi recording me', 'does anyone read my messages', 'mera data safe hai kya', 'kya koi meri chat padh sakta hai', 'is my data private', 'where is my data stored', 'who can see my data', 'does lumi send my data anywhere', 'is my information shared', 'kya mera data private hai'],
    a: 'Yes. LuminaCycle has no accounts and no servers, and I do not send your questions anywhere. Everything stays on this phone. Chats are cleared when you close the screen unless you turn on “Keep my chats on this phone”. In discreet mode nothing is kept. You can clear the chat at any time.',
    src: ['charter'], f: ['app-who'] },

  { id: 'app-who', t: 'Who is Lumi?', g: 'about', min: 'u13',
    q: ['who are you', 'are you a doctor', 'are you a human', 'are you ai', 'are you a real person', 'what can you do', 'what can i ask you', 'are you a nurse', 'tum kaun ho', 'kya tum doctor ho', 'aap kaun hain', 'are you a chatbot', 'are you chatgpt', 'what topics do you cover', 'can you answer all my questions', 'are you a gynaecologist'],
    a: 'I am Lumi, the women’s-health helper inside this app. I am not a doctor, a nurse or a person, and I only talk about women’s and girls’ health. I answer from official sources (such as the NHS, WHO and the Government of India), which I show with every answer, from the guides in this app, and from what you have logged here. I work on your phone by looking things up, not as a cloud AI, so I can be wrong, and when I have no reviewed answer I say so. I cannot diagnose or answer every question a gynaecologist can. For anything that worries you, please see a doctor.',
    src: ['charter'], f: ['app-privacy'] }
];

/* Messages shown when the age tier is too young for an entry (Lumi Charter §5). */
const LUMI_GATE = {
  sex: {
    u13: 'That is a question for an adult you trust, such as a parent, a teacher, the school nurse, an ASHA or ANM, or a doctor. They can explain it properly, and it is always okay to ask. If anyone has made you feel unsafe, Childline 1098 is free, any time.',
    teen: 'This is best talked through with a doctor, an ANM or another adult you trust, who can help without judgement. If anyone is pressuring you, call Childline 1098, free, any time.'
  },
  pleasure: {
    u13: 'Bodies are private, and questions about them are best asked to a parent, teacher, school nurse or doctor you trust. If anyone touches you in a way that feels wrong, tell a trusted adult or call Childline 1098, free.',
    teen: 'Bodies are private. If anything hurts, itches or worries you, a doctor or ANM can help, and you do not need to feel embarrassed. Questions about sex itself are best talked through with a doctor or an adult you trust.'
  },
  weight: {
    u13: 'I do not give weight-loss plans, calorie counts or target weights for children. Growing bodies need enough food, sleep and play. If you are worried about your weight, tell a parent or see a doctor.',
    teen: 'I do not give weight-loss plans, calorie counts or target weights for people under 18. Growing bodies need enough food, sleep and movement. If you are worried about your weight or shape, a doctor can check your growth on a chart and help. If these thoughts feel heavy, Tele-MANAS 14416 is free any time.'
  },
  meds: {
    u13: 'For medicines and hormones, please ask a doctor or pharmacist with a parent or adult you trust. I cannot advise on medicines.',
    teen: 'Hormone tablets and other medicines should only be taken on a doctor’s advice. Please talk to a doctor, with an adult you trust if you can. I cannot advise on medicines.'
  },
  meno: {
    u13: 'Menopause is when periods stop for good, usually between 45 and 55. It is a natural part of life.',
    teen: 'Menopause is when periods stop for good, usually between 45 and 55. It is a natural part of life.'
  },
  ttc: {
    u13: 'That topic is for adults. If you have a question about your body or periods, I am happy to help.',
    teen: 'That topic is for adults. If you have a question about your body or periods, I am happy to help.'
  }
};
