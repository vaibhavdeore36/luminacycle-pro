/* ===== SCN text: what each part / stage of the 3D models says (verified facts only, no doses) ===== */
Object.assign(SCN, {
  ALT: {
    anatomy: 'Interactive 3D model of the womb, tubes, ovaries, cervix and vagina. Use the buttons to turn it and the list below to read about each part.',
    ovary: 'Interactive 3D model of an ovary showing one follicle through a cycle, from resting follicles to ovulation, the corpus luteum and the scar. Use the slider to move through the stages.',
    embryo: 'Interactive 3D model of the first week after fertilisation: single cell, cell divisions, ball of cells, blastocyst and implantation. Use the slider to move through the stages.',
    breast: 'Interactive 3D model of a breast cut open to show ducts, milk-making lobules, fat and the chest muscle behind it.'
  },
  SRC: {
    anatomy: ['sp-uterus', 'sp-tube', 'sp-ovary', 'sp-cycle'],
    ovary: ['sp-cycle', 'sp-ovul', 'sp-cl', 'sp-albicans', 'sp-supp', 'pmc-steroid'],
    embryo: ['sp-embryo', 'sp-cl', 'sp-tube'],
    breast: ['sp-breast', 'sp-prl', 'sp-oxy']
  },
  INFO: {
    anatomy: {
      myo: 'The womb (uterus) is a hollow, muscular, pear-shaped organ, about 7–8 cm long and 5 cm wide in an adult who is not pregnant. It usually tilts forward and sits behind the bladder and in front of the rectum. Its thick muscle wall (the myometrium) tightens during periods and, with the hormone oxytocin, at birth.',
      endo: 'The lining (endometrium) is the inner layer of the womb. Estrogen builds it up in the first half of the cycle; progesterone prepares it for a possible embryo in the second half. With no pregnancy, estrogen and progesterone fall sharply and the lining is shed: that is the period.',
      cx: 'The cervix is the narrow lower end of the womb, about 2.5–3 cm long, opening into the vagina through a small canal with an inner and an outer opening. Mucus made here changes through the cycle with estrogen.',
      tube: 'Each fallopian (uterine) tube is about 10–12 cm long and carries the egg from the ovary towards the womb. Its four regions: the part inside the womb wall, the narrow isthmus, the wider ampulla (where fertilisation usually happens) and the funnel-shaped infundibulum.',
      fim: 'The fimbriae are finger-like fringes at the funnel end of each tube. At ovulation they sweep over the ovary and capture the egg that is released.',
      ov: 'The two ovaries are oval organs, each about 3–3.5 cm long. They hold the eggs, each in a tiny follicle, and make the hormones estrogen and progesterone.',
      vag: 'The vagina is the canal from the cervix to the outside of the body. Menstrual blood leaves through it.'
    },
    ovary: {
      shell: 'The ovary is drawn see-through so you can see inside. Each follicle is a tiny structure holding one immature egg (oocyte) surrounded by supporting cells.',
      prim: 'Resting follicles, each holding an immature egg. In every cycle only a group of them is switched on to grow.',
      grow: 'A group of follicles starts to grow when FSH rises at the start of the cycle.',
      fw: 'The follicle wall has two cell types that cooperate. Theca cells (stimulated by LH) make androgens. Granulosa cells (stimulated by FSH) convert those androgens into estradiol with the enzyme aromatase.',
      fl: 'The antrum is the fluid-filled space that appears inside a growing follicle.',
      egg: 'The egg (oocyte) sits inside the follicle, surrounded by supporting cells.',
      atr: 'Most follicles that start to grow stop and shrink (atresia) as FSH falls. Usually only one dominant follicle carries on.',
      cl: 'The corpus luteum ("yellow body") forms from the follicle left behind after ovulation. Under LH it makes mainly progesterone, plus some estradiol and inhibin A.',
      ca: 'The corpus albicans is the pale, scar-like remnant of a corpus luteum that has faded.'
    },
    embryo: {
      cells: 'Fertilisation usually happens in the widest part of the fallopian tube (the ampulla). The fertilised egg is one cell, the zygote. It then divides again and again (cleavage) while it travels towards the womb.',
      troph: 'The outer cells (trophoblast) attach to the womb lining. Part of this layer later makes hCG.',
      cav: 'The fluid-filled cavity gives the blastocyst its hollow-ball shape.',
      icm: 'The inner cell mass is the group of cells that goes on to form the embryo.',
      lin: 'The womb lining at this time is thick and prepared by progesterone (the secretory phase of the cycle).'
    },
    breast: {
      skin: 'Fatty (adipose) tissue and skin give the breast its shape. Cooper\'s ligaments, thin bands of connective tissue, help to support it.',
      muscle: 'The pectoral (chest) muscle lies behind the breast tissue, against the chest wall.',
      nip: 'The nipple is where the milk ducts open. The darker skin around it is the areola.',
      duct: 'Milk ducts carry milk from the lobules towards the nipple.',
      lob: 'Glandular tissue is arranged in lobes made of lobules. Each lobule has clusters of alveoli, the tiny units that make milk.'
    }
  },
  STAGE: {
    ovary: [
      { x: 'Most follicles are resting. Each holds an immature egg and waits.' },
      { x: 'At the start of the cycle FSH rises and a group of follicles begins to grow. Inside each one, theca cells (LH) make androgens and granulosa cells (FSH) turn them into estradiol.' },
      { x: 'A fluid-filled space (the antrum) forms. The follicle makes more estradiol and inhibin B, and both feed back to the pituitary to lower FSH.' },
      { x: 'As FSH falls, most growing follicles stop and shrink; one dominant follicle carries on. When estradiol reaches a high enough level, feedback switches from negative to positive and the pituitary releases a surge of LH.' },
      { x: 'About 36–44 hours after the LH surge begins, the dominant follicle ruptures and releases its egg, and the fimbriae of the tube pick it up. Ovulation is usually about 14 days before the next period.' },
      { x: 'FSH and LH turn the empty follicle into the corpus luteum. It makes mainly progesterone (plus some estradiol and inhibin A) to prepare the womb lining. With no pregnancy it fades after about two weeks; with pregnancy, hCG keeps it going.' },
      { x: 'The faded corpus luteum shrinks into a small scar-like remnant. Progesterone and estradiol fall sharply, the lining is shed and a new cycle begins.' }
    ],
    embryo: [
      { x: 'Fertilisation happens in the fallopian tube and is a process of about a day. The fertilised egg is a single cell, the zygote.' },
      { x: 'The zygote starts to divide (cleavage) as it travels along the tube towards the womb, a journey of about 4 days.' },
      { x: 'Division carries on: 4 cells, then 8 and more.' },
      { x: 'By about day 3–4 the embryo is a solid ball of cells (the morula). It enters the womb at about day 4.' },
      { x: 'In the womb the ball becomes a blastocyst: an outer layer (trophoblast), an inner cell mass that can become the embryo, and a fluid-filled cavity.' },
      { x: 'About 6–7 days after fertilisation the blastocyst implants into the womb lining. The outer cells then make hCG (the hormone pregnancy tests detect). It tells the corpus luteum to keep making progesterone until the placenta takes over, at about 8–10 weeks.' }
    ]
  },
  BREAST_NOTE: 'Prolactin from the pituitary drives milk production. Oxytocin makes the tissue around the alveoli squeeze so milk flows out. In pregnancy, high estrogen and progesterone hold milk release back until after birth.'
});
