/* ===== Guides: Hormones (1) ===== */
G('h-intro', 'hormones', '🧪', 'Hormones 101: the body’s messengers', 4, 1, ['pmc-steroid', 'sp-fsh', 'sp-gnrh', 'end-puberty', 'sp-cycle'], [
  ['p', 'Hormones are chemical messengers made by glands and carried in the blood. Every cell is exposed to them, but only cells with the matching receptor respond.'],
  ['h', 'Two families you will meet'],
  ['def', [
    ['Steroid hormones', 'Estrogens, progesterone and androgens. They are built from cholesterol and share a four-ring skeleton. They are made mainly in the ovaries, and also in the adrenal glands, the placenta and fat tissue.'],
    ['Peptide and glycoprotein hormones', 'GnRH (a small peptide made in the hypothalamus), FSH and LH (glycoproteins from the pituitary), prolactin (a protein of 199 amino acids) and oxytocin (made in the hypothalamus and released from the back of the pituitary).']]],
  ['h', 'The control chain'],
  ['p', 'The hypothalamus releases GnRH in pulses. GnRH tells the pituitary to release FSH and LH. FSH and LH act on the ovaries, which make estradiol, progesterone and inhibin. Those hormones report back to the brain. This loop is called the HPG axis (hypothalamus, pituitary, gonad).'],
  ['h', 'Feedback: the thermostat idea'],
  ['p', 'Most of the time feedback is negative: more hormone tells the brain to make less, like a thermostat. The cycle also uses positive feedback once a month. When estradiol is high enough it makes the pituitary release a surge of LH, and that surge triggers ovulation.'],
  ['h', 'Cheat sheet'],
  ['def', [
    ['GnRH', 'Gonadotropin-releasing hormone. Released in pulses; its half-life in the blood is only 2–4 minutes.'],
    ['FSH', 'Follicle-stimulating hormone. Grows follicles.'],
    ['LH', 'Luteinising hormone. Triggers ovulation and supports the corpus luteum.'],
    ['Estradiol', 'The main estrogen made by the ovary (17β-estradiol).'],
    ['Progesterone', 'After ovulation, made mostly by the corpus luteum. Prepares the womb lining.'],
    ['Inhibin B', 'Made by growing follicles. Lowers FSH.'],
    ['hCG', 'Made by the early pregnancy. Keeps the corpus luteum going.']]],
  ['note', 'Typical patterns are shown in these guides. Your own levels vary, and blood results are for a clinician to interpret.']
], { kw: 'hormones endocrine steroid peptide feedback estrogen gnrh fsh lh basics', ask: ['What is PCOS?'], rel: ['hpg', 'h-cycle', 'steroid'] });

G('hpg', 'hormones', '🔁', 'The brain–ovary conversation (HPG axis)', 4, 2, ['sp-gnrh', 'sp-lh', 'sp-fsh', 'end-puberty', 'pmc-stress', 'pm-pmos'], [
  ['p', 'Your cycle is a conversation between three places: the hypothalamus in the brain, the pituitary gland just beneath it, and the ovaries. The diagram shows who says what, and how the ovary talks back.'],
  ['fig', 'svg:hpg'],
  ['h', 'Hypothalamus: the pulse generator'],
  ['p', 'Neurons in the hypothalamus release GnRH in pulses, not as a steady stream. A group of neurons (the KNDy neurons, which make kisspeptin, neurokinin B and dynorphin) act as the pulse generator. GnRH lasts only 2–4 minutes in the blood, so the pulses are sharp and clear.'],
  ['h', 'Pituitary: FSH and LH'],
  ['p', 'Slower GnRH pulses favour FSH and faster pulses favour LH. FSH and LH are glycoproteins that share the same α chain (with TSH and hCG); the β chain makes each one unique.'],
  ['h', 'Ovary: the reply'],
  ['p', 'The ovary answers with estradiol, progesterone and inhibin. Estrogens speed up the GnRH pulses; progesterone and testosterone slow them down. Inhibin B lowers FSH directly.'],
  ['h', 'The rhythm across the cycle'],
  ['ul', ['Early follicular phase: LH pulses about every 90 minutes.', 'Late follicular phase: GnRH pulses about once an hour to every 90 minutes, building up to the LH surge.', 'Late luteal phase: LH pulses slow to about one every few hours, because progesterone slows the pulse generator.']],
  ['h', 'When the conversation is disturbed'],
  ['ul', ['Stress can reduce pulsatile LH, which can delay or stop ovulation.', 'In PCOS / PMOS the GnRH and LH pulses are often too frequent and the brain responds less to feedback. This is linked with extra androgens and irregular ovulation.', 'Too much prolactin can pause periods by switching GnRH off.']],
  ['note', 'This is a simplified picture. Real signalling has many more players, and levels vary from person to person.']
], { kw: 'hpg axis hypothalamus pituitary gnrh pulse kisspeptin feedback inhibin', ask: ['What is PCOS?'], rel: ['fshlh', 'h-cycle', 'other'] });

G('h-cycle', 'hormones', '📈', 'Hormones across the cycle', 4, 1, ['sp-cycle', 'sp-ovul', 'sp-cl', 'sp-lh'], [
  ['p', 'This chart shows the typical pattern in a 28-day reference cycle. Real cycles vary in length and your own levels will differ. Use the buttons to show or hide each hormone.'],
  ['fig', 'svg:cycle'],
  ['h', 'Days 1–5: the start'],
  ['p', 'Estradiol and progesterone are low, so the lining is shed. FSH starts to rise and wakes up a group of follicles.'],
  ['h', 'Days 6–13: estradiol climbs'],
  ['p', 'The growing follicles make more and more estradiol. It rebuilds the womb lining and, through feedback, brings FSH down. Inhibin B from the follicles helps keep FSH low.'],
  ['h', 'Around day 14: surge and ovulation'],
  ['p', 'Estradiol reaches a critical level, feedback flips to positive and LH surges about tenfold. Ovulation follows about 36–44 hours after the surge begins.'],
  ['h', 'Days 15–28: the luteal phase'],
  ['p', 'The corpus luteum makes progesterone, plus some estradiol and inhibin A. Progesterone prepares the lining and keeps the GnRH pulses slow. The luteal phase is fairly steady at about 14 days; the follicular phase is the part that varies from cycle to cycle.'],
  ['h', 'Last days: the fall'],
  ['p', 'With no pregnancy the corpus luteum fades. Progesterone and estradiol fall abruptly and the period begins.'],
  ['note', '28 days is a textbook reference. Cycles of 21–35 days are common in adults.']
], { kw: 'hormone chart cycle estradiol progesterone lh fsh luteal follicular surge', ask: ['What is ovulation?', 'What is PMS?'], rel: ['lining', 'ovary', 'sexhorm'] });

G('steroid', 'hormones', '⚗️', 'The chemistry: how estrogen and progesterone are made', 5, 2, ['pmc-steroid', 'sp-cycle'], [
  ['p', 'All steroid hormones are built from cholesterol by a chain of enzymes. They share the same four-ring skeleton. What makes each one different is how many carbon atoms it keeps and which small groups are attached.'],
  ['fig', 'svg:steroid'],
  ['def', [
    ['Progestogens', '21 carbon atoms (for example progesterone).'],
    ['Androgens', '19 carbon atoms (for example androstenedione and testosterone).'],
    ['Estrogens', '18 carbon atoms (for example estrone and estradiol).']]],
  ['h', 'Step 1: cholesterol to pregnenolone'],
  ['p', 'A protein called StAR carries cholesterol into the mitochondria. There the enzyme CYP11A1 (also called P450scc), in the inner mitochondrial membrane, converts it to pregnenolone. This is the first and rate-limiting step, and every steroid hormone goes through it.'],
  ['h', 'Step 2: towards progesterone and androgens'],
  ['p', 'The enzyme HSD3B2 turns pregnenolone into progesterone. In the theca cells of the ovary, which have LH receptors, the enzyme CYP17 carries the pathway on to DHEA and androstenedione, which are androgens.'],
  ['h', 'Step 3: aromatase makes estrogen'],
  ['p', 'In the granulosa cells, which respond to FSH, the enzyme aromatase (CYP19A1) converts androstenedione to estrone and testosterone to 17β-estradiol. So the ovary uses two cell types and two pituitary signals to make estradiol. This is the two-cell, two-gonadotropin model.'],
  ['h', 'Other places that make steroids'],
  ['p', 'The adrenal cortex, the placenta and fat tissue also make steroid hormones. In pregnancy the placenta becomes the main source of progesterone.'],
  ['note', 'Enzyme names are given for readers who like the chemistry. You do not need them to understand your cycle.']
], { kw: 'steroid chemistry cholesterol pregnenolone aromatase enzyme cyp19a1 biosynthesis theca granulosa', ask: [], rel: ['sexhorm', 'ovary', 'h-intro'] });
