/* ===== Guides: Hormones (2) ===== */
G('sexhorm', 'hormones', '💗', 'Estrogen, progesterone and androgens', 4, 1, ['sp-cycle', 'sp-cl', 'pmc-steroid', 'pm-pmos', 'sp-anov'], [
  ['h', 'Estrogen (mainly estradiol)'],
  ['ul', ['Made by the granulosa cells of growing follicles, and in smaller amounts by the adrenal glands, fat tissue and, in pregnancy, the placenta.', 'Rebuilds the womb lining in the first half of the cycle (the proliferative phase).', 'Changes the cervical mucus through the cycle.', 'Speeds up GnRH pulses and, at a high enough level, triggers the LH surge.', 'Falls sharply at the end of the luteal phase, which starts the period, and falls over the years around menopause.']],
  ['h', 'Progesterone'],
  ['ul', ['After ovulation it is made mostly by the corpus luteum, and in pregnancy by the placenta.', 'Turns the lining into its secretory state, ready for an embryo.', 'Slows the GnRH pulse generator.', 'Its abrupt fall, together with estradiol, starts the period.']],
  ['p', 'If there is no ovulation there is no corpus luteum and no progesterone. The lining then keeps growing under estrogen alone (“unopposed estrogen”) and sheds unpredictably, so bleeding can be irregular or heavy.'],
  ['h', 'Androgens in women'],
  ['p', 'Androgens such as androstenedione and testosterone are made by the theca cells under the control of LH. They are also the raw material for estrogen: the granulosa cells turn them into estrogen with the enzyme aromatase. When the ovaries make too much androgen, as can happen in PCOS / PMOS, it is linked with irregular ovulation.'],
  ['note', 'Hormone medicines are for a doctor to prescribe. This guide explains the natural hormones only.']
], { kw: 'estrogen estradiol progesterone testosterone androgen unopposed hormones', ask: ['What is PCOS?'], rel: ['h-cycle', 'steroid', 'pmos'] });

G('fshlh', 'hormones', '📡', 'FSH and LH: the pituitary’s two signals', 3, 2, ['sp-fsh', 'sp-lh', 'sp-gnrh', 'sp-menop'], [
  ['p', 'FSH and LH are made by the same cells of the anterior pituitary, and both are released in response to GnRH pulses.'],
  ['def', [
    ['FSH', 'A glycoprotein made of two chains, α and β. It drives follicle growth and tells the granulosa cells to make aromatase, so estradiol rises. Inhibin B from the granulosa cells lowers FSH; activin raises it.'],
    ['LH', 'Shares the same α chain as FSH, with its own β chain. It tells the theca cells to make androgens, produces the mid-cycle surge that causes ovulation, and then supports progesterone production by the corpus luteum.']]],
  ['h', 'Pulse speed decides the mix'],
  ['p', 'Slow GnRH pulses favour FSH and fast pulses favour LH. So one GnRH signal can run two different parts of the cycle.'],
  ['h', 'LH tests'],
  ['p', 'Ovulation test strips detect the LH surge in urine. A positive test means ovulation is likely within the next day or two. Some conditions, including PCOS, can cause more than one positive result in a cycle.'],
  ['h', 'After menopause'],
  ['p', 'When the ovaries run low on follicles they make less estradiol and inhibin B. The brake on the pituitary weakens, so FSH and LH rise.']
], { kw: 'fsh lh follicle stimulating luteinising hormone pituitary surge ovulation test', ask: ['What is ovulation?'], rel: ['hpg', 'ovary', 'meno'] });

G('prl-oxy', 'hormones', '🍼', 'Prolactin and oxytocin', 3, 1, ['sp-prl', 'sp-oxy', 'sp-breast'], [
  ['h', 'Prolactin'],
  ['ul', ['A protein of 199 amino acids made by the anterior pituitary.', 'Dopamine from the hypothalamus keeps it low. Suckling lowers dopamine, so prolactin rises.', 'It stimulates the breast to grow and to make milk.', 'Too much prolactin can stop periods because it inhibits GnRH. Breastfeeding can pause ovulation and periods for a while (lactational amenorrhoea).']],
  ['h', 'Oxytocin'],
  ['ul', ['Made in the hypothalamus (paraventricular and supraoptic nuclei) and released from the posterior pituitary.', 'Makes the uterus contract during birth.', 'Makes the cells around the milk-making alveoli squeeze, so milk is released (let-down).']],
  ['p', 'During pregnancy, high estrogen and progesterone stop milk from being released even though prolactin is high, until after birth.'],
  ['note', 'Ask a doctor or nurse about contraception after birth.']
], { kw: 'prolactin oxytocin breastfeeding milk let-down lactation amenorrhoea', ask: ['What is postnatal depression?'], rel: ['breast', 'hcg'] });

G('other', 'hormones', '🌀', 'Thyroid, stress and prolactin: what else changes your cycle', 3, 1, ['nhs-thy', 'nhs-111w', 'pmc-stress', 'sp-anov', 'sp-prl'], [
  ['p', 'The ovaries do not work alone. Other glands, and your overall state, also tune the cycle.'],
  ['h', 'Thyroid'],
  ['p', 'The NHS lists irregular or heavy periods among the symptoms of an underactive thyroid. An overactive thyroid is about ten times more common in women than in men. If your periods have changed and other symptoms worry you, ask a doctor about a thyroid check.'],
  ['h', 'Stress'],
  ['p', 'Stress can reduce the pulses of GnRH and LH, which can delay or stop ovulation. That is one reason cycles can shift in a hard month.'],
  ['h', 'Prolactin'],
  ['p', 'A high prolactin level can stop periods by inhibiting GnRH. It rises naturally during breastfeeding.'],
  ['h', 'Missing ovulation'],
  ['p', 'Without ovulation there is no progesterone, so bleeding can be irregular or heavy. PCOS is the most common medical cause, and breastfeeding is a normal one.'],
  ['note', 'See a doctor if your periods have stopped for 90 days or more and you are not pregnant or breastfeeding.']
], { kw: 'thyroid stress prolactin irregular periods missed anovulation', ask: ['Why is my period late?'], rel: ['hpg', 'pmos'] });

G('hcg', 'hormones', '🤰', 'Pregnancy hormones: hCG, progesterone and the placenta', 3, 1, ['sp-embryo', 'sp-cl', 'sp-prl', 'sp-oxy', 'nhs-ptest'], [
  ['p', 'If an embryo implants, a new hormone takes over the controls.'],
  ['h', 'hCG'],
  ['p', 'Human chorionic gonadotropin (hCG) is made by part of the trophoblast, the outer layer of the embryo, from about day 8 or 9 after fertilisation. It keeps the corpus luteum alive so progesterone stays high and the lining is not shed. Pregnancy tests detect hCG.'],
  ['h', 'Handing over to the placenta'],
  ['p', 'At about 8–10 weeks the placenta takes over making progesterone, and the corpus luteum is no longer needed.'],
  ['h', 'Getting ready for birth and feeding'],
  ['ul', ['Prolactin helps the breast get ready to make milk, while high estrogen and progesterone hold milk release back.', 'Oxytocin makes the womb contract at birth, and later releases milk.']],
  ['fig', '3d:embryo']
], { kw: 'hcg pregnancy hormone placenta progesterone implantation test', ask: ['How early can I take a pregnancy test?'], rel: ['egg2embryo', 'prl-oxy'] });
