/* ===== Guides: Your body ===== */
G('tour', 'body', '🫀', 'Your reproductive system: a 3D tour', 4, 1, ['sp-uterus', 'sp-tube', 'sp-ovary', 'sp-cycle'], [
  ['p', 'This tour follows the path an egg takes, from the ovary to the womb. Turn the model, tap the numbers and read about each part. Use “Closed” and “Cut open” to look at the outside and the inside.'],
  ['fig', '3d:anatomy'],
  ['h', 'Ovaries'],
  ['p', 'Two oval organs, each about 3–3.5 cm long. They hold your eggs, each in a tiny follicle, and make the hormones estrogen and progesterone.'],
  ['h', 'Fallopian tubes'],
  ['p', 'Each tube is about 10–12 cm long and has four regions: the part inside the womb wall, the narrow isthmus, the wider ampulla and the funnel-shaped infundibulum. At ovulation the finger-like fimbriae sweep over the ovary and capture the egg. Fertilisation usually happens in the ampulla.'],
  ['h', 'Womb (uterus)'],
  ['p', 'A hollow, muscular, pear-shaped organ, about 7–8 cm long and 5 cm wide when you are not pregnant. It has four parts: the fundus (the top), the body, the narrow isthmus and the cervix. Its wall has three layers: a thin outer covering (perimetrium), thick muscle (myometrium) and the lining (endometrium). It usually tilts forward; in some women it tilts backward (retroverted).'],
  ['h', 'Cervix and vagina'],
  ['p', 'The cervix is the neck of the womb, about 2.5–3 cm long, with an opening at each end. The vagina is the canal from the cervix to the outside of the body.'],
  ['h', 'What holds it all in place'],
  ['p', 'Ligaments (utero-ovarian, round, broad, cardinal and uterosacral) support the womb and ovaries. The womb sits behind the bladder and in front of the rectum.'],
  ['note', 'Bodies differ. The sizes above are typical for an adult who is not pregnant, and the model is a simplified drawing, not to scale.']
], { kw: 'anatomy uterus womb ovary tube cervix vagina 3d model organs', ask: ['What is a period?', 'What is ovulation?'], rel: ['lining', 'ovary', 'egg2embryo'] });

G('lining', 'body', '🩸', 'The womb lining through the month', 3, 1, ['sp-cycle', 'sp-uterus', 'nhs-per'], [
  ['p', 'Each cycle has two parts that run side by side: the ovarian cycle (what the ovary does) and the endometrial cycle (what the womb lining does). The same hormones steer both.'],
  ['fig', 'svg:cycle'],
  ['def', [
    ['Menstrual phase', 'The lining is shed. This follows a sharp fall in estradiol and progesterone at the end of the last cycle. Most periods last 2–7 days.'],
    ['Proliferative phase', 'Estradiol from the growing follicles makes the lining rebuild: glands and supporting tissue grow and the small spiral arteries deepen. On an ultrasound scan the lining is thin just after a period and reaches roughly 4–8 mm before ovulation.'],
    ['Secretory phase', 'After ovulation, progesterone from the corpus luteum makes the glands coil and fill with nutrients, and the blood supply grows. On ultrasound the lining is then roughly 7–14 mm.']]],
  ['h', 'If there is no pregnancy'],
  ['p', 'The corpus luteum fades after about 14 days. Progesterone and estradiol drop abruptly, and that drop triggers the shedding of the lining: your period.'],
  ['h', 'If there is a pregnancy'],
  ['p', 'The embryo makes hCG, which keeps the corpus luteum making progesterone, so the lining stays and is not shed.'],
  ['h', 'How much bleeding is a lot?'],
  ['p', 'Doctors call a period heavy when the loss is more than about 80 mL in a cycle, and light when it is under about 5 mL. Blood loss is hard to judge by eye, so in practice heavy bleeding means soaking through pads or tampons quickly, passing large clots, or bleeding that gets in the way of daily life. If that is you, tell a doctor.'],
  ['note', 'The thickness figures are typical ultrasound ranges, not targets. A scan is read by a clinician.']
], { kw: 'endometrium period menstruation proliferative secretory thickness bleeding heavy', ask: ['What counts as a heavy period?', 'Why do periods hurt?'], rel: ['h-cycle', 'ovary'] });

G('ovary', 'body', '🥚', 'Inside the ovary: follicle to corpus luteum', 4, 1, ['sp-cycle', 'sp-ovul', 'sp-cl', 'sp-albicans', 'sp-supp', 'pmc-steroid'], [
  ['p', 'Each month a group of follicles starts to grow, but usually only one releases an egg. Use the slider to follow one cycle inside the ovary.'],
  ['fig', '3d:ovary'],
  ['h', 'One winner, many that stop'],
  ['p', 'FSH rises at the start of the cycle and a group of follicles begins to grow. As the follicles make estradiol and inhibin B, FSH falls. Most growing follicles stop and shrink (this is called atresia). One dominant follicle carries on.'],
  ['h', 'Two cells, two hormones'],
  ['p', 'Each follicle has two types of cell that work together. Theca cells, stimulated by LH, make androgens. Granulosa cells, stimulated by FSH, use an enzyme called aromatase to turn those androgens into estradiol. This is the two-cell, two-gonadotropin model.'],
  ['h', 'The LH surge and ovulation'],
  ['p', 'When estradiol reaches a critical level, the pituitary’s response flips from negative to positive feedback and LH rises about tenfold. The dominant follicle ruptures about 36–44 hours after the surge begins, and the fimbriae of the tube pick up the egg. Ovulation usually happens about 14 days before the next period.'],
  ['h', 'The corpus luteum and the scar'],
  ['p', 'FSH and LH turn the empty follicle into the corpus luteum. It makes mainly progesterone, plus some estradiol and inhibin A. With no pregnancy it fades after about 14 days into a small scar, the corpus albicans. With a pregnancy, hCG keeps it going.'],
  ['note', 'Combined hormonal pills (an estrogen plus a progestogen) suppress FSH and LH, so ovulation does not happen.']
], { kw: 'ovary follicle ovulation corpus luteum fsh lh estradiol egg oocyte', ask: ['What is ovulation?', 'When is my fertile window?'], rel: ['h-cycle', 'steroid', 'tour'] });

G('breast', 'body', '🤱', 'The breast: structure and milk', 3, 1, ['sp-breast', 'sp-prl', 'sp-oxy'], [
  ['p', 'The breast is made of glandular tissue, fatty (adipose) tissue and connective tissue. Thin bands called Cooper’s ligaments help to support it. Turn the model and choose “See inside”.'],
  ['fig', '3d:breast'],
  ['h', 'The milk-making system'],
  ['p', 'Glandular tissue is arranged in lobes. Each lobe is made of lobules, and each lobule has clusters of alveoli, the tiny units that make milk. Ducts carry the milk towards the nipple.'],
  ['h', 'Hormones and milk'],
  ['ul', ['Prolactin, from the pituitary, stimulates the breast to grow and to make milk.', 'Oxytocin, made in the hypothalamus and released from the posterior pituitary, makes the cells around the alveoli squeeze so milk flows out (the let-down reflex).', 'In pregnancy prolactin is high, but high estrogen and progesterone hold milk release back until after birth.']],
  ['p', 'Suckling lowers dopamine, the brake on prolactin, so prolactin rises. Raised prolactin can pause ovulation and periods, which is why periods may stay away for a while during breastfeeding.'],
  ['note', 'Every breast is different in size and shape. If you notice a new lump or a change that worries you, see a doctor.']
], { kw: 'breast milk lactation prolactin oxytocin nipple ducts', ask: ['What is postnatal depression?'], rel: ['prl-oxy', 'hcg'] });

G('puberty', 'body', '🌱', 'Puberty: what changes and when', 3, 1, ['nhs-pub', 'nhs-trust-pub', 'end-puberty', 'nhs-start'], [
  ['p', 'In girls, puberty usually starts between the ages of 8 and 13 (on average around 10 or 11) and carries on for two to three years. Everyone has their own timetable.'],
  ['h', 'The usual order'],
  ['ul', ['Breast buds are usually the first sign.', 'Pubic and underarm hair follow.', 'The first period usually comes about two years after the breast buds begin, at an average age of around 12. Anywhere from about 8 to 15 is seen.']],
  ['h', 'What is happening inside'],
  ['p', 'Before puberty the brain’s GnRH “pulse generator” is quiet. At puberty a network of neurons in the hypothalamus (the kisspeptin–neurokinin B–dynorphin, or KNDy, neurons) switches it on again, and GnRH is released in pulses. The pituitary answers with FSH and LH, the ovaries start to make estradiol, and estradiol drives the body changes.'],
  ['fig', 'svg:hpg'],
  ['h', 'The first years of periods'],
  ['p', 'Cycles are often irregular, and can be longer, in the first years after the first period. Note the first day of each period; it is the most useful thing to log.'],
  ['h', 'When to ask'],
  ['p', 'Talk to a doctor if there are no signs of puberty by age 13 (this is called delayed puberty), if puberty seems to start unusually early, or if periods are very heavy or painful.']
], { kw: 'puberty first period breast buds teenage girl growing up', ask: ['What happens at my first period?'], rel: ['hpg', 'lining'] });

G('egg2embryo', 'body', '🌟', 'The first week after fertilisation', 3, 1, ['sp-embryo', 'sp-cl', 'sp-tube'], [
  ['p', 'Use the slider to follow the first week. This is a simplified model and is not to scale.'],
  ['fig', '3d:embryo'],
  ['h', 'In the tube'],
  ['p', 'Fertilisation usually happens in the widest part of the fallopian tube (the ampulla) and takes about a day. The single cell (the zygote) starts to divide while it travels towards the womb, a journey of about four days.'],
  ['h', 'In the womb'],
  ['p', 'By day 3 or 4 the embryo is a ball of cells (the morula), and it enters the womb at about day 4. It then becomes a blastocyst: an outer layer of cells (the trophoblast), an inner cell mass that can become the embryo, and a fluid-filled cavity.'],
  ['h', 'Implantation'],
  ['p', 'About 6–7 days after fertilisation the blastocyst implants in the womb lining, which progesterone has prepared. Part of the trophoblast then makes hCG, from about day 8 or 9. hCG tells the corpus luteum to keep making progesterone until the placenta takes over, at about 8–10 weeks. Pregnancy tests detect hCG.'],
  ['note', 'Days here are counted from fertilisation.']
], { kw: 'embryo fertilisation implantation blastocyst morula zygote pregnancy hcg', ask: ['How early can I take a pregnancy test?'], rel: ['hcg', 'ovary'] });
