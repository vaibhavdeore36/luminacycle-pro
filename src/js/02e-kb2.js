/* ============================================================================
   Lumi reviewed answers, part 2: conditions of the womb, ovaries and breasts, and infections.
   Every entry is paraphrased from the pages named in `src` (NHS, Government of India / PIB), checked
   Dec 2026. No doses, no brand names, no diagnosis; every entry says when to see a doctor.
   Loaded after 02e-kb.js (it extends LUMI_SRC, LUMI_GATE and LUMI_KB) and before the engine.
   ============================================================================ */

Object.assign(LUMI_SRC, {
  'nhs-endo': { l: 'NHS · Endometriosis', u: 'https://www.nhs.uk/conditions/endometriosis/' },
  'nhs-fib': { l: 'NHS · Fibroids', u: 'https://www.nhs.uk/conditions/fibroids/' },
  'nhs-cyst': { l: 'NHS · Ovarian cyst', u: 'https://www.nhs.uk/conditions/ovarian-cyst/' },
  'nhs-adeno': { l: 'NHS · Adenomyosis', u: 'https://www.nhs.uk/conditions/adenomyosis/' },
  'nhs-pid': { l: 'NHS · Pelvic inflammatory disease (PID)', u: 'https://www.nhs.uk/conditions/pelvic-inflammatory-disease-pid/' },
  'nhs-stis': { l: 'NHS · Sexually transmitted infections (STIs)', u: 'https://www.nhs.uk/conditions/sexually-transmitted-infections-stis/' },
  'nhs-chlam': { l: 'NHS · Chlamydia', u: 'https://www.nhs.uk/conditions/chlamydia/' },
  'nhs-gono': { l: 'NHS · Gonorrhoea', u: 'https://www.nhs.uk/conditions/gonorrhoea/' },
  'nhs-herpes': { l: 'NHS · Genital herpes', u: 'https://www.nhs.uk/conditions/genital-herpes/' },
  'nhs-warts': { l: 'NHS · Genital warts', u: 'https://www.nhs.uk/conditions/genital-warts/' },
  'nhs-trich': { l: 'NHS · Trichomoniasis', u: 'https://www.nhs.uk/conditions/trichomoniasis/' },
  'nhs-syph': { l: 'NHS · Syphilis', u: 'https://www.nhs.uk/conditions/syphilis/' },
  'nhs-hiv': { l: 'NHS · HIV and AIDS', u: 'https://www.nhs.uk/conditions/hiv-and-aids/' },
  'nhs-bv': { l: 'NHS · Bacterial vaginosis', u: 'https://www.nhs.uk/conditions/bacterial-vaginosis/' },
  'nhs-thrush2': { l: 'NHS · Thrush in men and women', u: 'https://www.nhs.uk/conditions/thrush-in-men-and-women/' },
  'nhs-uti': { l: 'NHS · Urinary tract infections (UTIs)', u: 'https://www.nhs.uk/conditions/urinary-tract-infections-utis/' },
  'nhs-ectopic': { l: 'NHS · Ectopic pregnancy', u: 'https://www.nhs.uk/conditions/ectopic-pregnancy/' },
  'nhs-misc': { l: 'NHS · Miscarriage', u: 'https://www.nhs.uk/conditions/miscarriage/' },
  'nhs-ovca': { l: 'NHS · Ovarian cancer symptoms', u: 'https://www.nhs.uk/conditions/ovarian-cancer/symptoms/' },
  'nhs-bca': { l: 'NHS · Symptoms of breast cancer in women', u: 'https://www.nhs.uk/conditions/breast-cancer-in-women/symptoms-of-breast-cancer-in-women/' },
  'nhs-bclinic': { l: 'NHS · Tests and next steps for breast cancer in women', u: 'https://www.nhs.uk/conditions/breast-cancer-in-women/tests-and-next-steps-for-breast-cancer-in-women/' },
  'nhs-thy': { l: 'NHS · Underactive thyroid (hypothyroidism)', u: 'https://www.nhs.uk/conditions/underactive-thyroid-hypothyroidism/' },
  'nhs-ida': { l: 'NHS · Iron deficiency anaemia', u: 'https://www.nhs.uk/conditions/iron-deficiency-anaemia/' }
});

/* shown when the age tier is too young for a health condition that is not about sex */
Object.assign(LUMI_GATE, {
  cond: {
    u13: 'That is a health question for a parent, a school nurse or a doctor you trust. They can explain it properly, and it is always okay to ask. I am happy to help with questions about periods and growing up.',
    teen: 'This is best talked through with a doctor or an adult you trust, who can explain it properly. If something hurts, bleeds or worries you, please tell them. I am happy to help with questions about periods and growing up.'
  }
});

LUMI_KB.push(

  /* ---------------- womb, ovaries and breasts ---------------- */
  { id: 'endo', t: 'Endometriosis', g: 'conditions', min: 'u13',
    q: ['what is endometriosis', 'endometriosis symptoms', 'endometriosis kya hai', 'signs of endometriosis', 'how is endometriosis diagnosed', 'endometriosis treatment options', 'is endometriosis curable', 'can endometriosis cause infertility', 'endometriosis and getting pregnant', 'endometriosis pain', 'endometriosis ka ilaj', 'endo and painful periods'],
    a: 'Endometriosis is when tissue like the womb lining grows in other places, such as the ovaries, the tubes or the lining of the pelvis, and bleeds with each cycle. It can cause very painful or heavy periods, pelvic or lower-back pain, pain during sex or when peeing or pooing, and extreme tiredness. It can make getting pregnant harder for some people. It often takes time to diagnose: a doctor may examine you, arrange scans and sometimes refer you to a gynaecologist. There is no cure, but pain relief, hormone-based treatment and sometimes surgery can manage it, and help for pain, fertility and mood is available. Period pain that stops you doing normal things is worth checking.',
    ua: 'Some people have very painful periods because of a condition such as endometriosis, where tissue like the womb lining grows outside the womb. Doctors can check this and help. If period pain stops you doing normal things, tell a parent or another adult you trust so a doctor can see you.',
    see: { lv: 'soon', t: ['Period pain that stops you doing normal things', 'Pain during sex, when peeing or pooing, or heavy bleeding', 'Severe pain that painkillers have not helped: get medical help today'] },
    src: ['nhs-endo'], f: ['per-pain', 'per-heavy', 'pmos-what'] },

  { id: 'fibroids', t: 'Fibroids', g: 'conditions', min: 'teen', gate: 'cond',
    q: ['what are fibroids', 'fibroid symptoms', 'fibroids kya hote hain', 'uterine fibroids', 'fibroids in the womb', 'what causes fibroids', 'fibroids and heavy periods', 'are fibroids cancer', 'fibroids and pregnancy', 'fibroid treatment options', 'bachedani mein gaanth', 'fibroid ka operation'],
    a: 'Fibroids are common growths in or around the womb. They are not cancer. Many people have no signs; others have heavy or painful periods, pain in the lower tummy or back, needing to pee often or constipation, pain during sex, or trouble getting pregnant. The cause is not known. They are more likely before menopause, if you have never had a full-term pregnancy, if fibroids run in your family, and with high blood pressure or diabetes. A doctor can examine you and may arrange an ultrasound scan. If they do not bother you they may need no treatment; otherwise pain relief, medicines for heavy bleeding, or a procedure or surgery can help.',
    ua: 'Fibroids are growths in the womb that are mostly seen in grown women. If you have very heavy or painful periods, tell a parent or an adult you trust so a doctor can check.',
    see: { lv: 'soon', t: ['Heavy or painful periods, or pain in the lower tummy or back', 'Needing to pee often, or pain during sex', 'Painkillers are not helping'] },
    src: ['nhs-fib'], f: ['per-heavy', 'per-pain', 'endo'] },

  { id: 'ovcyst', t: 'Ovarian cysts', g: 'conditions', min: 'u13',
    q: ['what is an ovarian cyst', 'ovarian cyst symptoms', 'ovarian cysts causes', 'ovarian cyst treatment', 'does an ovarian cyst go away on its own', 'ovarian cyst burst', 'ovarian cyst and pregnancy', 'ovary mein cyst', 'ovary cyst kya hota hai', 'twisted ovarian cyst', 'cyst on my ovary'],
    a: 'An ovarian cyst is a fluid-filled sac on an ovary. Cysts are very common, and most cause no signs and go away on their own within a few months. A cyst that is large, bursts or twists can cause pelvic pain (dull, or sudden and severe), pain during sex, bloating, changes in periods or feeling full quickly. A doctor may arrange an ultrasound scan and sometimes blood tests. Treatment depends on the size of the cyst, how it looks, your symptoms and whether you have reached menopause, and only some need surgery. Sudden severe pain in the pelvis, or tummy pain with feeling or being sick, needs medical help the same day.',
    ua: 'An ovary cyst is a small fluid-filled sac on an ovary. They are common and usually go away by themselves. If you have strong tummy pain, tell a parent or an adult you trust straight away so a doctor can see you.',
    see: { lv: 'now', t: ['Sudden severe pain in the pelvis or tummy: get medical help today', 'Tummy pain with feeling or being sick', 'Pain that keeps coming back, or bloating that does not settle: see a doctor soon'] },
    src: ['nhs-cyst'], f: ['cond-pain', 'pmos-what', 'endo'] },

  { id: 'adeno', t: 'Adenomyosis', g: 'conditions', min: 'teen', gate: 'cond',
    q: ['what is adenomyosis', 'adenomyosis symptoms', 'adenomyosis treatment', 'adenomyosis vs endometriosis', 'adenomyosis and pregnancy', 'adenomyosis kya hai', 'womb lining growing into the muscle wall', 'how is adenomyosis diagnosed', 'adenomyosis heavy painful periods'],
    a: 'In adenomyosis the womb lining grows into the muscle wall of the womb. It is mostly found in women over 35. It can cause painful or heavy periods, pelvic pain, bloating and pain during sex, though some people notice nothing. The cause is not clear. Childbirth and endometriosis may raise the chance. It can take a while to diagnose, often with a scan. Hormone-based treatment and pain relief are tried first; surgery is for when they do not help, and removing the womb cures it but ends the chance of pregnancy. Severe period or pelvic pain that painkillers do not help needs medical help the same day.',
    see: { lv: 'soon', t: ['Periods are getting heavier or more painful', 'Bleeding between periods, or bloating that lasts', 'Severe pain that painkillers have not helped: get medical help today'] },
    src: ['nhs-adeno'], f: ['endo', 'per-heavy', 'fibroids'] },

  { id: 'pid', t: 'Pelvic inflammatory disease (PID)', g: 'conditions', min: 'teen', gate: 'sex',
    q: ['what is pelvic inflammatory disease', 'pid symptoms', 'pelvic infection signs', 'pelvic inflammatory disease treatment', 'can pid affect fertility', 'pid causes', 'pelvic inflammatory disease kya hai', 'infection of the womb tubes and ovaries', 'pid in women'],
    a: 'Pelvic inflammatory disease (PID) is an infection of the womb, tubes and ovaries. It can cause pelvic pain, pain during sex, heavy or painful periods, bleeding between periods and unusual discharge, but some people have no signs. It is most often caused by a sexually transmitted infection, though other bacteria from the vagina can cause it too. It is more likely after an earlier PID, childbirth, a miscarriage or a procedure on the cervix. A doctor examines you and takes tests, and treats it with antibiotics and pain relief; sex should wait until treatment is finished. Untreated pelvic infection can make it harder to get pregnant. Severe pain, heavy bleeding or fainting is an emergency: call 112 or go to a hospital now.',
    ta: 'PID is an infection of the womb, tubes and ovaries. It is most often caused by an infection that passes on during sex. Signs can be pelvic pain, unusual discharge, bleeding between periods and pain during sex, but some people have none. A doctor treats it with antibiotics, so please see a doctor soon. Severe pain, heavy bleeding or fainting is an emergency: call 112. If anyone pressured you, Childline 1098 is free, any time.',
    see: { lv: 'now', t: ['Severe pain, heavy bleeding or fainting: call 112 or go to a hospital now', 'Pelvic pain, unusual discharge, bleeding between periods: see a doctor the same day if you can', 'Tell the doctor if you might be pregnant', 'Not better after 3 days of antibiotics: go back to your doctor'] },
    src: ['nhs-pid', 'nhs-chlam'], f: ['sex-sti', 'chlam', 'dis-infect'] },

  { id: 'bca', t: 'Breast lumps and changes', g: 'conditions', min: 'teen', gate: 'cond',
    q: ['breast lump', 'i found a lump in my breast', 'breast cancer symptoms', 'signs of breast cancer', 'what does a breast cancer lump feel like', 'nipple discharge', 'breast changes to look for', 'breast awareness', 'breast mein gaanth', 'breast cancer ke lakshan', 'breast pain and cancer', 'dimpling of breast skin'],
    a: 'Breast lumps are common and often have causes other than cancer, but any new lump or change should be checked. See a doctor if you notice a lump or swelling in a breast, the chest or the armpit; dimpling or a change in the colour of the skin (it may look red on lighter skin and darker on brown or black skin); a change in the size or shape of a breast; nipple discharge, which may have blood in it; a nipple that turns inwards or has a rash; or breast or armpit pain that stays, especially if breast or ovarian cancer runs in your family. Breast pain on its own is usually not a sign of cancer. A doctor may send you to a breast clinic for an examination, a mammogram, an ultrasound scan or a biopsy.',
    ua: 'Your breasts change a lot while you grow up. If you notice a lump or any change, tell a parent or another adult you trust, so a doctor can check and tell you what is usual.',
    ta: 'Your breasts change a lot during the teens. If you notice a new lump, nipple discharge, redness or a skin change, or pain that stays, tell a parent or an adult you trust and see a doctor so it can be checked. Many breast changes have harmless causes, but a doctor should always look.',
    see: { lv: 'soon', t: ['A new lump or swelling in a breast, the chest or the armpit', 'Skin dimpling or colour change, a change in size or shape, or nipple changes or discharge', 'Pain that stays, especially if breast or ovarian cancer runs in your family'] },
    src: ['nhs-bca', 'nhs-bclinic'], f: ['cancer-screen', 'ovca'] },

  { id: 'ovca', t: 'Ovarian cancer: signs to know', g: 'conditions', min: 'adult', gate: 'cond',
    q: ['what are the symptoms of ovarian cancer', 'ovarian cancer signs', 'ovarian cancer symptoms bloating', 'persistent bloating ovarian cancer', 'ovarian cancer risk factors', 'who gets ovarian cancer', 'ovary cancer ke lakshan', 'is bloating a sign of ovarian cancer', 'ovarian cancer early signs', 'ovarian cancer'],
    a: 'Ovarian cancer is most common after 50 and sometimes runs in families. Early signs are easy to miss. Look out for bloating or a swollen tummy that does not come and go, pain in the tummy or pelvis, feeling full quickly or losing your appetite, and needing to pee more often or more suddenly than usual. Less often there is indigestion, a change in bowel habit, back pain, constant tiredness, weight loss you cannot explain, or unusual vaginal bleeding. These signs are very common and can have many different causes, but see a doctor if you have them roughly 12 or more times in a month, or if you are worried. Getting symptoms checked as soon as possible matters.',
    see: { lv: 'soon', t: ['Bloating that does not come and go, or tummy or pelvic pain', 'Feeling full quickly or needing to pee more often', 'Any of these roughly 12 or more times in a month, or if you are worried'] },
    src: ['nhs-ovca'], f: ['ovcyst', 'cancer-screen'] },

  /* ---------------- infections ---------------- */
  { id: 'chlam', t: 'Chlamydia', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what is chlamydia', 'chlamydia symptoms', 'chlamydia test', 'how is chlamydia treated', 'can chlamydia go away on its own', 'chlamydia and pregnancy', 'chlamydia and infertility', 'chlamydia kya hai', 'signs of chlamydia in women', 'chlamydia partner treatment'],
    a: 'Chlamydia is a common sexually transmitted infection, and most people have no signs. When there are signs they can include an unusual discharge, bleeding after sex or between periods, burning when you pee, or lower tummy pain. It spreads through unprotected sex and by sharing sex toys; condoms lower the risk. A simple urine or swab test, at a clinic or with a home kit, finds it, and antibiotics cure it. Partners need testing too, and sex should wait until treatment is done and the infection has cleared. Left untreated, it can cause a pelvic infection, make it harder to get pregnant, raise the chance of an ectopic pregnancy and pass to a baby at birth.',
    ta: 'Chlamydia is a common infection that passes on through unprotected sex. Most people have no signs, so a test is the only way to know. It is easy to test for, and antibiotics cure it. Left untreated, it can cause serious problems later, including trouble getting pregnant. Condoms lower the risk. A doctor, ANM or health centre can test and treat you without judgement. If anyone pressured you, call Childline 1098, free.',
    see: { lv: 'soon', t: ['Unusual discharge, burning when you pee, bleeding after sex or lower tummy pain', 'A partner has been told they have it', 'Severe pain, heavy bleeding or fainting: call 112 now'] },
    src: ['nhs-chlam', 'nhs-stis'], f: ['sex-sti', 'pid', 'gono'] },

  { id: 'gono', t: 'Gonorrhoea', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what is gonorrhoea', 'gonorrhea symptoms', 'gonorrhoea treatment', 'gonorrhea in women', 'gonorrhoea test', 'gonorrhoea and pregnancy', 'gonorrhea kya hai', 'signs of gonorrhoea', 'can gonorrhoea be cured'],
    a: 'Gonorrhoea is a sexually transmitted infection that passes on through unprotected sex, and it can pass to a baby at birth. Many women have no signs. Others notice a thick or unusual discharge, pain when peeing, lower tummy pain or bleeding between periods. Antibiotics cure it, and partners need testing too. Left untreated, it can harm fertility and cause problems in pregnancy. Please get tested if you have signs, a new partner, or had sex without a condom.',
    ta: 'Gonorrhoea is an infection that passes on through unprotected sex. Many people have no signs, so a test is the only way to know. Antibiotics cure it, and untreated it can cause serious problems later. Condoms lower the risk. A doctor, ANM or health centre can test and treat you without judgement. If anyone pressured you, call Childline 1098, free.',
    see: { lv: 'soon', t: ['Unusual discharge, pain when peeing, lower tummy pain or bleeding between periods', 'You had sex without a condom or have a new partner: get tested', 'Severe pain, heavy bleeding or fainting: call 112 now'] },
    src: ['nhs-gono', 'nhs-stis'], f: ['sex-sti', 'chlam', 'pid'] },

  { id: 'herpes', t: 'Genital herpes', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what is genital herpes', 'genital herpes symptoms', 'herpes outbreak', 'is genital herpes curable', 'genital herpes in pregnancy', 'herpes sores down there', 'how does herpes spread', 'genital herpes kya hai', 'herpes blisters on private part', 'recurring genital herpes'],
    a: 'Genital herpes is a sexually transmitted infection caused by the herpes simplex virus. It can cause painful blisters or sores around the genitals, tingling or itching, pain when peeing and unusual discharge, and some people have no signs. It spreads through sex and skin contact, even when no sores can be seen; condoms lower the risk but do not remove it. There is no cure, but antiviral medicine and pain relief help, and outbreaks usually come less often and get milder with time. A clinic can confirm it by taking a swab from a sore. If you are pregnant, tell your doctor or midwife: most people with herpes have a healthy baby, and medicine can be offered later in pregnancy. See a doctor as soon as you can if you have signs.',
    ta: 'Genital herpes is an infection that passes on through skin contact, including sex. It can cause painful blisters or sores and itching, and some people have no signs. It cannot be cured, but a doctor can give medicine to help, so please see a doctor or ANM. If anyone pressured you, call Childline 1098, free.',
    see: { lv: 'soon', t: ['Painful blisters or sores, itching or pain when peeing: see a doctor as soon as you can', 'You are pregnant and have signs or a partner has herpes: tell your doctor or midwife'] },
    src: ['nhs-herpes', 'nhs-stis'], f: ['sex-sti', 'warts', 'syph'] },

  { id: 'warts', t: 'Genital warts', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what are genital warts', 'genital warts symptoms', 'warts in private area', 'genital warts treatment', 'genital warts and hpv', 'how do you get genital warts', 'genital warts kya hai', 'lumps around the vagina or anus', 'do genital warts go away', 'warts on the vulva'],
    a: 'Genital warts are small, rough lumps around the vagina, penis or anus, caused by some types of the human papillomavirus (HPV). They can be single or in groups, and they are usually painless, though they can itch or bleed. HPV spreads through skin contact, including sex, even when no warts can be seen. The HPV vaccine helps protect against genital warts. Warts sometimes clear on their own; otherwise a clinician can offer creams, freezing or removal. Please see a doctor or a sexual health clinic if you notice lumps, itching or bleeding, or if a partner has warts.',
    ta: 'Genital warts are small, rough lumps in the private area caused by a virus called HPV. They are usually painless. A doctor can treat them, so please see a doctor or ANM if you notice lumps. The HPV vaccine helps protect against them. If anyone pressured you, call Childline 1098, free.',
    see: { lv: 'soon', t: ['New lumps, itching or bleeding in the private area', 'A partner has been told they have warts'] },
    src: ['nhs-warts', 'nhs-stis'], f: ['hpv-vax', 'sex-sti', 'herpes'] },

  { id: 'trich', t: 'Trichomoniasis', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what is trichomoniasis', 'trichomonas symptoms', 'trichomoniasis treatment', 'trichomoniasis in women', 'trich infection', 'trichomoniasis kya hai', 'can trichomoniasis go away on its own', 'trichomonas vaginalis', 'trichomoniasis and partners'],
    a: 'Trichomoniasis is a sexually transmitted infection that spreads through sex and by sharing sex toys, and it often causes no signs. In women it can cause an unusual yellow-green or frothy discharge that may smell, itching or soreness, pain when peeing or during sex, and lower tummy pain. Antibiotics treat it, and current and recent partners need treatment too. Avoid sex until at least a week after you and your partners have finished treatment, and use condoms. Please see a doctor or a clinic if you have these signs, a new partner, or may be pregnant.',
    ta: 'Trichomoniasis is an infection that passes on through unprotected sex. It can cause an unusual discharge with itching, but some people have no signs. A doctor treats it with antibiotics, so please see a doctor or ANM. If anyone pressured you, call Childline 1098, free.',
    see: { lv: 'soon', t: ['Unusual discharge with itching, soreness or pain when peeing', 'A partner has been told they have it', 'You may be pregnant'] },
    src: ['nhs-trich', 'nhs-stis'], f: ['sex-sti', 'dis-infect', 'chlam'] },

  { id: 'syph', t: 'Syphilis', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what is syphilis', 'syphilis symptoms', 'syphilis in pregnancy', 'syphilis treatment', 'syphilis test', 'stages of syphilis', 'painless sore on genitals', 'syphilis kya hai', 'can syphilis be cured', 'syphilis rash on palms'],
    a: 'Syphilis is a sexually transmitted infection that can cause serious problems if it is not treated. Early signs can be mild: painless sores on the genitals, anus or mouth. Later there can be a rash, often on the palms and soles, flu-like feelings, swollen glands, white patches in the mouth or patchy hair loss, and signs can fade while the infection stays. It spreads mainly through unprotected sex or contact with a sore, and it can pass to an unborn baby. Only a test can confirm it. Antibiotics treat it, partners need testing, and follow-up tests check that treatment has worked. If you are pregnant and worried, speak to your doctor or midwife.',
    ta: 'Syphilis is an infection that passes on through unprotected sex. It can start with a painless sore and later cause a rash. Only a test can confirm it, and antibiotics treat it. Untreated, it can cause serious problems, so please see a doctor or ANM. If anyone pressured you, call Childline 1098, free.',
    see: { lv: 'soon', t: ['A painless sore on the genitals, anus or mouth, or an unexplained rash on the palms or soles', 'A partner has been told they have it', 'You are pregnant and worried'] },
    src: ['nhs-syph', 'nhs-stis'], f: ['sex-sti', 'herpes', 'chlam'] },

  { id: 'hiv', t: 'HIV', g: 'sexual health', min: 'teen', gate: 'sex',
    q: ['what is hiv', 'hiv aids kya hai', 'hiv prevention', 'how to prevent hiv', 'hiv symptoms in women', 'hiv test', 'hiv and pregnancy', 'difference between hiv and aids', 'can hiv be cured', 'how does hiv spread', 'hiv treatment', 'can i get hiv from kissing', 'hiv hota kaise hai'],
    a: 'HIV is a virus that weakens the body’s defences. There is no cure yet, but with treatment most people with HIV live long, healthy lives. AIDS is the late stage that can follow untreated HIV. HIV spreads mainly through unprotected sex, sharing needles, and from a mother to her baby in pregnancy or birth. It does not spread through kissing, hugging, shaking hands or sharing everyday things. With treatment that keeps the virus undetectable, it cannot be passed on during sex. A simple blood test shows it, and pregnant women are offered a test. Condoms lower the risk. If you may have been exposed in the last 72 hours, go to a hospital or clinic urgently, because emergency treatment may stop infection.',
    ta: 'HIV is a virus that weakens the body’s defences. With treatment, people with HIV live long, healthy lives. It spreads mainly through unprotected sex, sharing needles and from a mother to her baby; it does not spread through hugging, kissing or sharing food. A blood test shows it, and condoms lower the risk. A doctor, ANM or health centre can test you without judgement. If you may have been exposed in the last 72 hours, go to a hospital urgently.',
    see: { lv: 'now', t: ['You may have been exposed in the last 72 hours: go to a hospital or clinic today, because emergency treatment may stop infection', 'Had sex without a condom or share needles: get tested, there is no need to wait for signs'] },
    src: ['nhs-hiv', 'nhs-stis'], f: ['sex-sti', 'syph', 'con-condom'] },

  { id: 'bv', t: 'Bacterial vaginosis', g: 'body', min: 'teen', gate: 'cond',
    q: ['what is bacterial vaginosis', 'bv symptoms', 'bacterial vaginosis treatment', 'does bacterial vaginosis keep coming back', 'is bacterial vaginosis an sti', 'bacterial vaginosis in pregnancy', 'bv kya hai', 'causes of bacterial vaginosis', 'bacterial vaginosis', 'thin grey white discharge'],
    a: 'Bacterial vaginosis (BV) is a common cause of unusual discharge. It happens when the balance of the bacteria that normally live in the vagina changes. The usual sign is a thin discharge with a strong fishy smell, though about half of people notice nothing, and it does not usually itch or hurt. It is not counted as a sexually transmitted infection, but sex can trigger it, and a new partner, a coil (IUD) and scented products can raise the chance. A doctor or clinic can confirm it and treat it with antibiotics. It often comes back, and a doctor can advise if it keeps returning. If you are pregnant and your discharge changes, speak to your midwife or doctor.',
    see: { lv: 'soon', t: ['A strong fishy smell or a change in discharge, the first time', 'It keeps coming back', 'You are pregnant, or have pain, fever or bleeding'] },
    src: ['nhs-bv', 'nhs-dis'], f: ['dis-normal', 'dis-infect', 'thrush'] },

  { id: 'thrush', t: 'Thrush (yeast infection)', g: 'body', min: 'u13',
    q: ['what is thrush', 'thrush symptoms', 'thrush treatment', 'how to get rid of thrush', 'vaginal thrush', 'thrush in pregnancy', 'yeast infection treatment', 'is thrush an sti', 'recurrent thrush', 'thrush kya hai', 'thrush', 'yeast infection', 'itchy white discharge', 'thick white discharge with itching'],
    a: 'Thrush is a common yeast infection. It is caused by a fungus that lives harmlessly on the body but can overgrow. It causes thick white discharge, often like cottage cheese and usually without a smell, itching and soreness around the vagina and vulva, and sometimes discomfort during sex or when peeing. It is not an STI. It is more likely after antibiotics, in pregnancy, with diabetes that is not well controlled, with a weakened immune system and with some hormone treatments. Washing with plain water, drying well and wearing loose cotton underwear can help, and antifungal treatment clears it; a pharmacist can advise. See a doctor the first time, if it comes back more than four times in a year, if you are pregnant, or if it does not clear.',
    ua: 'Thrush is a common yeast infection. It can cause itching, soreness and a thick white discharge. It is not serious and is easy to treat. Please tell a parent or another adult you trust so a doctor can check.',
    see: { lv: 'soon', t: ['The first time you have these symptoms', 'More than four times in a year, or it does not clear', 'You are pregnant, or you have pain, fever or blood-stained discharge'] },
    src: ['nhs-thrush2', 'nhs-thrush'], f: ['dis-infect', 'bv', 'dis-normal'] },

  { id: 'uti', t: 'Urine infection (UTI)', g: 'body', min: 'u13',
    q: ['what is a uti', 'uti symptoms', 'urine infection', 'burning when i pee', 'burning urination', 'cystitis', 'how to prevent uti', 'uti in women', 'kidney infection signs', 'urine infection in pregnancy', 'peshab mein jalan', 'painful urination', 'urine mein infection'],
    a: 'A urinary tract infection (UTI) is an infection in the bladder, the tube you pee through or the kidneys. A bladder infection causes stinging or burning when you pee, needing to pee often or in a hurry, and cloudy or blood-stained urine. Signs that it may have reached the kidneys include pain in the back under the ribs, a high temperature and shivering. Drinking enough fluids, not holding your pee, wiping front to back, and avoiding perfumed products around the private area can help. A doctor can test your urine and treat it. See a doctor for these signs, and get help the same day if you also have a fever, back or tummy pain or blood in your urine, if you are pregnant or have diabetes, or if you are no better after two days. Confusion is an emergency: call 112.',
    ua: 'If it burns when you pee, you need to pee very often, or you have tummy or back pain or a fever, tell a parent or an adult you trust and see a doctor soon. A urine infection is common and can be treated.',
    see: { lv: 'soon', t: ['Stinging or burning when you pee, or needing to pee often: see a doctor soon', 'Fever, shivering, or pain in your back or tummy: get medical help today', 'Blood in your urine, or you are pregnant or have diabetes', 'Confusion: call 112'] },
    src: ['nhs-uti'], f: ['dis-infect', 'preg-warn'] },

  /* ---------------- early pregnancy ---------------- */
  { id: 'ectopic', t: 'Ectopic pregnancy', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['what is an ectopic pregnancy', 'ectopic pregnancy symptoms', 'signs of ectopic pregnancy', 'ectopic pregnancy treatment', 'ectopic pregnancy risk factors', 'can an ectopic pregnancy be saved', 'pregnancy outside the womb', 'tubal pregnancy', 'ectopic pregnancy kya hota hai', 'shoulder tip pain in early pregnancy'],
    a: 'An ectopic pregnancy is when a fertilised egg grows outside the womb, most often in a fallopian tube. It cannot become a baby and needs treatment. Signs usually start between about 4 and 12 weeks: a missed period, pain low on one side of the tummy, vaginal bleeding or brown watery discharge, pain at the tip of the shoulder, or discomfort when peeing or pooing. It is more likely after a previous ectopic pregnancy, a pelvic infection, tube surgery, fertility treatment, or if you get pregnant with a coil in place. Sudden severe tummy pain, feeling dizzy or faint, or looking very pale is an emergency: call 112 or go to a hospital now. Treatment can be careful watching, medicine or keyhole surgery.',
    see: { lv: 'now', t: ['Sudden severe tummy pain, dizziness, fainting or looking very pale: call 112 or go to a hospital now', 'A positive pregnancy test with pain on one side or bleeding: get medical help today'] },
    src: ['nhs-ectopic'], f: ['preg-bleed', 'preg-warn', 'misc'] },

  { id: 'misc', t: 'Miscarriage', g: 'pregnancy', min: 'teen', gate: 'sex',
    q: ['what is a miscarriage', 'miscarriage symptoms', 'signs of miscarriage', 'what causes miscarriage', 'miscarriage care and treatment', 'how long does bleeding last after a miscarriage', 'trying again after a miscarriage', 'miscarriage kya hota hai', 'garbhpaat kya hota hai', 'miscarriage support', 'is miscarriage my fault'],
    a: 'A miscarriage is the loss of a pregnancy in the first 24 weeks. The most common sign is vaginal bleeding, from light spotting to heavy bleeding, sometimes with cramps in the lower tummy or tissue passing; sometimes there are no signs and it is found at a scan. The cause is often not known, and it is usually a problem with how the pregnancy was developing. Depending on how far along you are, care can mean waiting, medicine or a small procedure. Bleeding can go on for up to two weeks. A doctor or midwife can advise you about trying again, and counselling and support are available. Heavy bleeding, severe pain or feeling faint is an emergency: call 112 or go to a hospital now.',
    see: { lv: 'now', t: ['Heavy bleeding, severe pain, shoulder pain or feeling faint: call 112 or go to a hospital now', 'Any bleeding in pregnancy: contact your doctor or midwife the same day', 'Three or more in a row: talk to a doctor about tests'] },
    src: ['nhs-misc'], f: ['preg-bleed', 'ectopic', 'mind-low'] }
);
