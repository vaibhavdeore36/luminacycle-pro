/* ============================================================================
   Lumi reviewed answers, part 3: pregnancy, fertility, menopause, screening and vaccination.
   Paraphrased from the pages named in `src` (NHS, Government of India / PIB), checked Dec 2026.
   No doses, no brand names, no diagnosis; every entry says when to see a doctor.
   Sorts after 02e-kb2.js and before the engine (02f-lumi.js).
   ============================================================================ */

Object.assign(LUMI_SRC, {
  'nhs-pre': { l: 'NHS · Pre-eclampsia', u: 'https://www.nhs.uk/conditions/pre-eclampsia/' },
  'nhs-gdm': { l: 'NHS · Gestational diabetes', u: 'https://www.nhs.uk/conditions/gestational-diabetes/' },
  'nhs-sick': { l: 'NHS · Vomiting and morning sickness', u: 'https://www.nhs.uk/pregnancy/common-symptoms/vomiting-and-morning-sickness/' },
  'nhs-itch': { l: 'NHS · Itching and intrahepatic cholestasis in pregnancy', u: 'https://www.nhs.uk/pregnancy/complications/itching-and-intrahepatic-cholestasis/' },
  'nhs-ttc': { l: 'NHS · Trying to get pregnant', u: 'https://www.nhs.uk/pregnancy/trying-for-a-baby/trying-to-get-pregnant/' },
  'nhs-infert': { l: 'NHS · Infertility', u: 'https://www.nhs.uk/conditions/infertility/' },
  'nhs-hrt': { l: 'NHS · Hormone replacement therapy (HRT)', u: 'https://www.nhs.uk/medicines/hormone-replacement-therapy-hrt/' },
  'nhs-hrtbr': { l: 'NHS · Benefits and risks of HRT', u: 'https://www.nhs.uk/medicines/hormone-replacement-therapy-hrt/benefits-and-risks-of-hormone-replacement-therapy-hrt/' },
  'nhs-emeno': { l: 'NHS · Early or premature menopause', u: 'https://www.nhs.uk/conditions/early-or-premature-menopause/' },
  'nhs-osteo': { l: 'NHS · Osteoporosis', u: 'https://www.nhs.uk/conditions/osteoporosis/' },
  'nhs-hpv': { l: 'NHS · HPV (human papillomavirus)', u: 'https://www.nhs.uk/conditions/human-papilloma-virus-hpv/' },
  'nhs-hpvvax': { l: 'NHS · HPV vaccine', u: 'https://www.nhs.uk/vaccinations/hpv-vaccine/' },
  'nhs-cscreen': { l: 'NHS · What is cervical screening', u: 'https://www.nhs.uk/tests-and-treatments/cervical-screening/what-is-cervical-screening/' },
  'nhs-cervca': { l: 'NHS · Cervical cancer symptoms', u: 'https://www.nhs.uk/conditions/cervical-cancer/symptoms/' },
  'nhs-cervwhy': { l: 'NHS · Cervical cancer causes', u: 'https://www.nhs.uk/conditions/cervical-cancer/causes/' },
  'nhs-uinc': { l: 'NHS · Urinary incontinence', u: 'https://www.nhs.uk/conditions/urinary-incontinence/' },
  'nhs-bscreen': { l: 'NHS · Breast screening (mammogram)', u: 'https://www.nhs.uk/tests-and-treatments/breast-screening-mammogram/' },
  'pib-cerv': { l: 'PIB · HPV vaccine and VIA cervical screening for women aged 30 to 65 (Ministry of Health, March 2026)', u: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2235710&reg=3&lang=2' },
  'pib-hpv': { l: 'PIB · National HPV vaccination programme for girls aged 14', u: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2233632&reg=3&lang=1' },
  'pib-aam': { l: 'PIB · Cheaper Cancer Medicines: What the New Margin Cap Means for Patients (mentions screening at Ayushman Arogya Mandirs)', u: 'https://www.pib.gov.in/FactsheetDetails.aspx?Id=151169&reg=3&lang=1' }
});

LUMI_KB.push(

  /* ---------------- pregnancy ---------------- */
  { id: 'preecl', t: 'Pre-eclampsia', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['what is pre eclampsia', 'preeclampsia symptoms', 'signs of pre eclampsia', 'pre eclampsia risk factors', 'high blood pressure in pregnancy', 'pre eclampsia treatment', 'pre eclampsia kya hai', 'protein in urine in pregnancy', 'pregnancy induced hypertension'],
    a: 'Pre-eclampsia is a condition in pregnancy that causes high blood pressure. It can be serious but it is treatable, and early on it often causes no signs, which is why your blood pressure and urine are checked at antenatal visits. Warning signs are a severe headache that does not ease, changes in your vision, pain just below the ribs, sudden swelling of the face, hands or feet, and feeling very unwell. It is more likely in a first pregnancy, with twins, from the age of 40, if you had it before, or with diabetes, high blood pressure or kidney disease. Care means closer checks and sometimes medicine, and sometimes the baby needs to be born early. With these signs, contact your doctor or maternity unit straight away; if you cannot reach them, go to a hospital.',
    see: { lv: 'now', t: ['Severe headache, vision changes, pain below the ribs or sudden swelling: contact your doctor or maternity unit straight away', 'If you cannot reach them, go to a hospital or call 112'] },
    src: ['nhs-pre'], f: ['preg-warn', 'gdm', 'preg-move'] },

  { id: 'gdm', t: 'Gestational diabetes', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['what is gestational diabetes', 'gestational diabetes symptoms', 'gestational diabetes test', 'gestational diabetes diet', 'gestational diabetes risk', 'sugar in pregnancy', 'pregnancy mein sugar', 'gestational diabetes after birth', 'high blood sugar in pregnancy', 'gdm in pregnancy'],
    a: 'Gestational diabetes is high blood sugar that starts in pregnancy and usually goes away after the birth. It often causes no signs, so it is found by testing, usually a glucose test at around 24 to 28 weeks, or earlier if you are at higher risk. You are more likely to have it if you are over 40, had gestational diabetes or a large baby before, have a parent or sibling with diabetes, or have a South Asian, Black or Middle Eastern family background. Care is usually healthy eating, gentle activity and checking your blood sugar, with medicine if needed. After the birth you are tested again for diabetes, 6 to 13 weeks later and then every year, because the chance of type 2 diabetes later is higher. Tell your doctor or midwife about any worrying symptoms.',
    see: { lv: 'soon', t: ['Your doctor or midwife will arrange the test: go to every antenatal visit', 'Very thirsty, passing a lot of urine, or feeling unwell: tell your doctor or midwife'] },
    src: ['nhs-gdm'], f: ['preecl', 'preg-warn', 'preg-test'] },

  { id: 'sickness', t: 'Morning sickness', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['morning sickness', 'nausea in early pregnancy', 'vomiting in pregnancy', 'what is hyperemesis gravidarum', 'hyperemesis', 'severe morning sickness', 'how to ease morning sickness', 'when does morning sickness stop', 'pregnancy mein ulti', 'ulti aana pregnancy mein', 'sickness during pregnancy'],
    a: 'Feeling or being sick in early pregnancy, often called morning sickness, is very common and can happen at any time of day. It usually clears up by about week 16 to 20, and it does not put the baby at extra risk. Resting, avoiding foods and smells that set it off, eating small plain snacks often, choosing cold foods and sipping fluids little and often can help. Severe sickness (hyperemesis gravidarum) can cause dehydration and weight loss and may need specialist treatment. Contact your doctor or midwife promptly if you cannot keep food or fluids down for 24 hours, have very dark urine or pass none for over 8 hours, feel dizzy or faint when you stand, have tummy pain or a high temperature, or vomit blood.',
    see: { lv: 'soon', t: ['You cannot keep food or fluids down for 24 hours', 'Very dark urine, dizziness when you stand, tummy pain or a high temperature', 'Vomiting blood: get medical help today'] },
    src: ['nhs-sick'], f: ['preg-test', 'preg-warn', 'preecl'] },

  { id: 'itchp', t: 'Itching in pregnancy', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['itching in pregnancy', 'itchy hands and feet in pregnancy', 'what is cholestasis of pregnancy', 'obstetric cholestasis', 'intrahepatic cholestasis', 'pregnancy itching at night', 'icp in pregnancy', 'pregnancy mein khujli', 'itchy palms and soles pregnant'],
    a: 'Itching is common in pregnancy, usually from hormone changes and the skin stretching, and it usually stops after the birth. Sometimes itching is a sign of a liver condition called obstetric cholestasis (intrahepatic cholestasis of pregnancy), which carries a small risk of the baby being born early and, if it is severe, a small risk of stillbirth. Call your maternity unit or doctor urgently if you have itching on the palms of your hands or the soles of your feet, itching that is worse at night, or itchy skin that keeps you awake. See a doctor if itching affects your daily life, does not improve with treatment from a pharmacist, keeps coming back, or comes with a new rash, lump or swelling.',
    see: { lv: 'soon', t: ['Itching on the palms or soles, worse at night, or keeping you awake: call your maternity unit or doctor urgently', 'Itching that affects daily life, keeps coming back or comes with a new rash, lump or swelling'] },
    src: ['nhs-itch'], f: ['preg-warn', 'preecl', 'preg-move'] },

  /* ---------------- trying for a baby ---------------- */
  { id: 'ttc', t: 'Trying to get pregnant', g: 'fertility', min: 'adult', gate: 'ttc',
    q: ['trying to conceive tips', 'how long does it take to get pregnant', 'best time to get pregnant', 'how to increase chances of pregnancy', 'trying for a baby', 'planning a pregnancy', 'preconception advice', 'pregnancy planning kaise kare', 'conceive karne ke tips', 'baby planning', 'how can i get pregnant faster', 'how to conceive', 'tips for conceiving', 'how can i conceive'],
    a: 'If you are 39 or younger and have sex without contraception every two to three days, you are likely to get pregnant within a year. You are most likely to conceive around ovulation, which usually happens about 14 days before your next period, though this depends on how long your cycle is. Folic acid and vitamin D supplements are advised when you are trying for a baby, and a doctor or pharmacist can tell you what suits you. Stopping smoking, avoiding alcohol and illegal drugs, eating a healthy diet and keeping a healthy weight also help. If you take regular medicines, do not stop them until you have spoken to a doctor. See a doctor if you have been trying for a year or more, or sooner if you have a health condition or a fertility problem.',
    see: { lv: 'routine', t: ['Talk to a doctor before you start trying if you have a health condition or take regular medicines', 'Trying for a year or more, or sooner with a health condition or fertility problem: see a doctor'] },
    src: ['nhs-ttc', 'nhs-fert'], f: ['per-ovul', 'infert', 'preg-test'] },

  { id: 'infert', t: 'Infertility', g: 'fertility', min: 'adult', gate: 'ttc',
    q: ['what is infertility', 'causes of female infertility', 'when to see a doctor about not getting pregnant', 'not getting pregnant after a year', 'infertility tests', 'ivf kya hai', 'fertility treatment options', 'how is infertility treated', 'what is ivf', 'unable to conceive', 'female infertility symptoms', 'bachcha nahi ho raha', 'why am i not getting pregnant', 'cant get pregnant', 'infertility causes', 'what causes infertility', 'difficulty getting pregnant'],
    a: 'Infertility means not being able to get pregnant despite regular sex without contraception. It is common, and it can affect women, men or both. See a doctor after a year of trying, or sooner if you are 36 or older or already know of a fertility problem. In women, common causes are not ovulating regularly, blocked or damaged fallopian tubes and endometriosis. Age, weight, some infections such as chlamydia, smoking, alcohol, stress and some exposures to chemicals can also play a part. A doctor can look for the cause. Treatment can include medicines for ovulation problems, surgery, or assisted conception such as IUI or IVF. A doctor can advise on choosing a clinic, and it is worth checking that a clinic is properly registered.',
    see: { lv: 'routine', t: ['A year of trying without a pregnancy: see a doctor', 'Sooner if you are 36 or older, or already know of a fertility problem'] },
    src: ['nhs-infert', 'nhs-fert'], f: ['ttc', 'endo', 'pmos-what'] },

  /* ---------------- menopause and later life ---------------- */
  { id: 'hrt', t: 'Hormone replacement therapy (HRT)', g: 'menopause', min: 'adult', gate: 'meds',
    q: ['what is hrt', 'hormone replacement therapy', 'is hrt safe', 'hrt benefits and risks', 'does hrt cause breast cancer', 'who should not take hrt', 'hrt side effects', 'hrt for menopause symptoms', 'hrt kya hai', 'hormone therapy for menopause', 'hrt and blood clots'],
    a: 'Hormone replacement therapy (HRT) relieves menopause symptoms such as hot flushes, night sweats, sleep problems, low mood or anxiety and vaginal dryness, and it helps prevent osteoporosis. The NHS says its benefits usually outweigh its risks, and serious side effects are very rare. Combined HRT slightly raises the chance of breast cancer, which rises with how long it is used and falls after stopping. Tablets slightly raise the chance of blood clots and stroke, while patches, gels and sprays do not raise clot risk. It is usually not advised after breast cancer, and people at risk of clots are usually advised to use patches, gels or sprays rather than tablets. Please talk to a doctor about what suits you.',
    see: { lv: 'routine', t: ['Menopause symptoms that disturb your sleep, mood or daily life: talk to a doctor', 'A history of breast cancer or blood clots: ask a doctor before considering HRT'] },
    src: ['nhs-hrt', 'nhs-hrtbr', 'nhs-menos'], f: ['meno-what', 'meno-sym', 'osteo'] },

  { id: 'emeno', t: 'Early menopause', g: 'menopause', min: 'adult', gate: 'meno',
    q: ['what is premature menopause', 'early menopause symptoms', 'menopause at 35', 'menopause before 40', 'premature ovarian insufficiency', 'poi menopause', 'early menopause causes', 'periods stopped at 38', 'early menopause and pregnancy', 'jaldi menopause', 'early menopause', 'what is early menopause', 'periods stopped at 35', 'periods stopped before 40'],
    a: 'Menopause usually happens between about 45 and 55. If periods stop before 45 it is called early menopause, and before 40 premature menopause. Signs include irregular or stopped periods, hot flushes, night sweats, vaginal dryness, poor sleep, low mood or anxiety, a lower sex drive and trouble with memory or concentration. It can run in families, and smoking, being underweight, starting periods early, chemotherapy or radiotherapy, some hormone medicines and surgery to remove the ovaries can bring it on. It raises the chance of osteoporosis and heart disease, so treatment (hormone replacement or the combined pill, with lifestyle changes) matters. Getting pregnant can be harder, but options exist. See a doctor if you have symptoms; under 45 they may arrange blood tests.',
    see: { lv: 'soon', t: ['Periods stopping or becoming irregular before 45', 'Hot flushes, night sweats or low mood that affect daily life'] },
    src: ['nhs-emeno', 'nhs-meno'], f: ['meno-what', 'hrt', 'osteo'] },

  { id: 'osteo', t: 'Osteoporosis and bone health', g: 'menopause', min: 'adult', gate: 'cond',
    q: ['what is osteoporosis', 'osteoporosis symptoms', 'osteoporosis after menopause', 'weak bones after menopause', 'bone density scan', 'osteoporosis risk factors', 'how to prevent osteoporosis', 'osteoporosis kya hai', 'hadiyan kamzor ho gayi', 'brittle bones', 'bone health after menopause', 'how to keep bones strong after menopause'],
    a: 'Osteoporosis is a condition that weakens the bones so they break more easily, sometimes after only a minor fall. Many people have no signs until a bone breaks; others notice back pain, a curved upper back or getting shorter. The chance goes up with age and after menopause, especially early menopause, and with a family history, smoking, heavy drinking, little exercise, being underweight, some health conditions and long-term steroid tablets. A doctor can work out your risk and may arrange a bone density scan. Medicines can slow bone loss, and regular weight-bearing exercise, enough calcium and vitamin D, not smoking, limiting alcohol and preventing falls all help. See a doctor if you are worried about your risk, break a bone easily, or have back pain that lasts.',
    see: { lv: 'soon', t: ['A bone broken after a minor fall', 'Back pain that lasts, a curved upper back or getting shorter', 'Early menopause, long-term steroid use or a family history: ask about your risk'] },
    src: ['nhs-osteo'], f: ['meno-what', 'hrt', 'emeno'] },

  /* ---------------- thyroid and anaemia ---------------- */
  { id: 'thyroid', t: 'Underactive thyroid', g: 'conditions', min: 'u13',
    q: ['what is an underactive thyroid', 'hypothyroidism symptoms', 'thyroid and periods', 'thyroid problems in women', 'hypothyroidism and pregnancy', 'underactive thyroid treatment', 'thyroid kya hai', 'thyroid and irregular periods', 'hypothyroidism kya hota hai', 'signs of low thyroid'],
    a: 'The thyroid is a small gland in the neck that makes hormones controlling how the body uses energy. An underactive thyroid is common and can be treated. Signs usually come on slowly: extreme tiredness, feeling cold, weight gain, constipation, low mood, poor concentration, dry skin or hair, hair loss, a hoarse voice and irregular or heavy periods. Blood tests, including one for a hormone called TSH, show how well the thyroid is working. Treatment is usually a hormone replacement tablet, typically taken for life, with regular blood tests to check it. If you are pregnant or planning a pregnancy, tell your doctor, because treatment often needs adjusting. See a doctor if you think this might apply to you.',
    ua: 'The thyroid is a small gland in the neck that helps control how much energy the body uses. If you feel very tired and cold all the time, or your periods are very irregular, tell a parent or a doctor. A simple blood test can check.',
    see: { lv: 'soon', t: ['Feeling very tired and cold, with weight gain, low mood or hair loss', 'Heavier or irregular periods that are new for you', 'Pregnant or planning a pregnancy with a thyroid condition: tell your doctor'] },
    src: ['nhs-thy'], f: ['per-irreg', 'per-heavy', 'anaemia'] },

  { id: 'anaemia', t: 'Anaemia (low haemoglobin)', g: 'conditions', min: 'u13',
    q: ['what is anaemia', 'iron deficiency anaemia symptoms', 'low haemoglobin symptoms', 'anaemia in women', 'tired and pale all the time', 'anemia and periods', 'anaemia and heavy periods', 'khoon ki kami', 'anaemia in pregnancy', 'signs of anaemia'],
    a: 'Iron-deficiency anaemia is the most common kind of anaemia: the blood does not have enough haemoglobin, the part that carries oxygen, because the body is short of iron. Heavy periods and pregnancy are common causes, and bleeding inside the body can cause it too. Signs are tiredness, shortness of breath, a racing or fluttering heartbeat, pale skin and headaches. A doctor usually checks with a blood test and may look for the cause. Treatment is iron-rich foods and iron supplements, usually taken for several months as the doctor advises, so please do not start them on your own.',
    ua: 'Feeling very tired, dizzy or pale can have many causes, including low iron, which can happen once periods start. A simple blood test can check, so tell a parent or an adult you trust and see a doctor.',
    see: { lv: 'soon', t: ['Tiredness that does not go away, with pale skin, breathlessness or headaches', 'A racing or fluttering heartbeat', 'Very heavy periods'] },
    src: ['nhs-ida', 'nhs-hvy'], f: ['per-heavy', 'thyroid', 'lab-what'] },

  /* ---------------- cervix, vaccine, screening ---------------- */
  { id: 'cervscr', t: 'Cervical screening', g: 'screening', min: 'adult', gate: 'cond',
    q: ['what is cervical screening', 'pap smear', 'pap test', 'cervical smear test', 'how often should i have a pap smear', 'cervical cancer screening in india', 'what is via test', 'hpv test for the cervix', 'smear test results', 'cervical screening kya hota hai', 'pap smear kab karana chahiye', 'cervix test'],
    a: 'Cervical screening checks the cells of the cervix, the opening of the womb, so that changes can be found and treated early. It is not a test for cancer itself; it helps prevent it. In many places the sample is tested for high-risk types of HPV: if none is found no more tests are needed, and if it is found the cells are checked for changes, which can be treated. In India, a visual check using acetic acid (VIA) is available for women aged 30 to 65 at Ayushman Arogya Mandirs and other health facilities. Ask your ASHA, ANM or nearest centre what is available for you. You still need screening if you have had the HPV vaccine, and it is worth going even when you feel well.',
    see: { lv: 'routine', t: ['Aged 30 to 65 and not screened: ask your ASHA, ANM or nearest health centre', 'Bleeding after sex or between periods, or unusual discharge: see a doctor soon, do not wait for screening'] },
    src: ['nhs-cscreen', 'nhs-hpvvax', 'pib-cerv'], f: ['cervca', 'hpv-vax', 'cancer-screen'] },

  { id: 'cervca', t: 'Cervical cancer: signs and causes', g: 'screening', min: 'adult', gate: 'cond',
    q: ['cervical cancer symptoms', 'signs of cervical cancer', 'causes of cervical cancer', 'cervical cancer risk factors', 'how to prevent cervical cancer', 'what is cervical cancer', 'cervical cancer kya hai', 'bacchedani ke mooh ka cancer', 'bleeding after sex cervical cancer', 'cervical cancer and hpv'],
    a: 'Cervical cancer starts in the cervix, the opening between the vagina and the womb. The main cause is long-lasting infection with certain high-risk types of HPV. A weakened immune system (for example from HIV) and smoking raise the risk. Signs can include unusual vaginal bleeding (during or after sex, between periods, after menopause or heavier periods), a change in vaginal discharge, pain during sex, and pain in the lower back, pelvis or lower tummy. These signs are very common and have many other causes, but see a doctor if you notice them, especially if they change, get worse or do not feel normal for you. Regular screening, the HPV vaccine, condoms (which give only partial protection) and not smoking lower the risk.',
    see: { lv: 'soon', t: ['Unusual vaginal bleeding, a change in discharge, or pain during sex', 'Pain in the lower back, pelvis or lower tummy that keeps coming back', 'Aged 30 to 65 and never screened: ask about free screening'] },
    src: ['nhs-cervca', 'nhs-cervwhy', 'nhs-hpv'], f: ['cervscr', 'hpv-vax', 'cancer-screen'] },

  { id: 'hpv-vax', t: 'HPV and the HPV vaccine', g: 'screening', min: 'u13',
    q: ['what is hpv', 'hpv vaccine', 'hpv vaccination in india', 'is the hpv vaccine safe', 'who should get the hpv vaccine', 'hpv vaccine side effects', 'hpv kya hai', 'hpv ka teeka', 'cervical cancer vaccine', 'does hpv go away', 'hpv vaccine for girls age 14', 'free hpv vaccine'],
    a: 'HPV (human papillomavirus) is a very common group of viruses. It usually causes no signs, and the body usually clears it within two years. Some types cause genital warts, and a few high-risk types can cause cell changes that may turn into cervical and some other cancers. The HPV vaccine protects against HPV, but not every type, so cervical screening is still important after vaccination. India began a free nationwide HPV vaccination programme on 28 February 2026 for girls aged 14, at government health facilities such as primary and community health centres and district hospitals, as a three-month campaign and then on routine immunisation days. Ask your ASHA, ANM or nearest health centre what is available. Side effects are usually mild, such as a sore arm.',
    ua: 'The HPV vaccine helps protect girls from a cancer called cervical cancer when they grow up. In India it is free for girls aged 14 at government health centres. Ask a parent, teacher, ASHA or ANM about it. Side effects are usually mild, such as a sore arm.',
    see: { lv: 'routine', t: ['Girls aged 14: ask your ASHA, ANM or nearest government health centre about the free vaccine', 'Still go for cervical screening from age 30, even after vaccination'] },
    src: ['nhs-hpv', 'nhs-hpvvax', 'pib-hpv'], f: ['cervscr', 'warts', 'cervca'] },

  { id: 'cancer-screen', t: 'Cancer screening in India', g: 'screening', min: 'adult', gate: 'cond',
    q: ['cancer screening for women in india', 'free cancer screening ayushman arogya mandir', 'ayushman arogya mandir cancer screening', 'what is a mammogram', 'who needs a mammogram', 'breast screening', 'cancer screening after 30', 'ncd screening for women', 'mammography kab karani chahiye', 'oral breast cervical cancer screening'],
    a: 'In India, Ayushman Arogya Mandirs screen people over 30 for oral, breast and cervical cancer, using trained frontline workers such as ASHAs and ANMs. For the cervix, a visual check (VIA) is available for women aged 30 to 65 at these Mandirs and other health facilities. A mammogram is a breast X-ray that can find cancers too small to see or feel, and a doctor decides who needs one and when. Ask your ASHA, ANM or nearest centre what is available for you. Do not wait for a screening day if you notice a breast lump, unusual bleeding or other changes: see a doctor.',
    see: { lv: 'routine', t: ['Aged over 30: ask your ASHA, ANM or nearest Ayushman Arogya Mandir what screening is available', 'A new breast lump, unusual bleeding or other changes: see a doctor soon'] },
    src: ['pib-aam', 'pib-cerv', 'nhs-bscreen'], f: ['cervscr', 'bca', 'in-schemes'] },

  /* ---------------- pelvic floor ---------------- */
  { id: 'uinc', t: 'Leaking urine', g: 'body', min: 'adult', gate: 'cond',
    q: ['urine leaking when i cough', 'stress incontinence', 'leaking urine', 'bladder leaks', 'urge incontinence', 'what is urinary incontinence', 'pelvic floor exercises for leaks', 'leak when i sneeze or laugh', 'peshab nikal jata hai khansne par', 'urine leakage after delivery', 'overactive bladder'],
    a: 'Leaking urine by accident is common and can be treated. Stress incontinence is leaking when pressure is put on the bladder, for example when you cough or laugh. Urge incontinence is leaking after a sudden, intense need to pee. Pregnancy, vaginal birth, being overweight, older age and a family history make leaks more likely. Pelvic floor exercises, bladder training, cutting down on caffeine and alcohol and keeping to a healthy weight help many people, and medicine or surgery are options if symptoms continue. Please see a doctor about any kind of leaking: it is not something you have to put up with.',
    see: { lv: 'soon', t: ['Leaks that affect your daily life: a doctor can help', 'Burning when you pee, blood in the urine or a fever: see a doctor soon'] },
    src: ['nhs-uinc', 'nhs-uti'], f: ['uti', 'meno-what'] }
);
