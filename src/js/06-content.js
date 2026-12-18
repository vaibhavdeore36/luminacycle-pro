/* =====================================================================
   06 · CONTENT — phase guides, learn library, badges (conservative,
   non-diagnostic wording; reviewed against ACOG / NHS / Mayo guidance)
   ===================================================================== */
const PHASE_COPY = {
  menstrual: {
    head: 'Rest, warmth, gentle movement', body: 'The uterine lining is shedding and both estrogen and progesterone are at their lowest. Many people feel more tired and inward; others feel relief and clarity once bleeding starts.',
    eat: ['Iron-rich foods (lentils, beans, leafy greens, red meat if you eat it) with vitamin C to help absorption', 'Warm, easy-to-digest meals and plenty of fluids'],
    move: ['Walks, stretching, yoga or swimming if it feels good', 'Skip personal bests — lighter days are fine'],
    mind: ['Lower the pressure: fewer commitments, more sleep', 'A heat pad or warm bath can ease cramps'],
    work: ['Plan lighter workloads or flexible hours where possible', 'Keep supplies and pain relief you trust within reach']
  },
  follicular: {
    head: 'Energy is building', body: 'Estrogen rises as follicles mature. Energy, mood, focus and confidence often climb steadily through this phase.',
    eat: ['Fresh vegetables, fruit and protein to support rising energy', 'Fermented foods and fibre for gut comfort'],
    move: ['A good time to try new workouts or increase intensity gradually', 'Strength sessions often feel easier'],
    mind: ['Great for learning, planning and starting projects', 'Say yes to social plans if you feel up to it'],
    work: ['Brainstorming, big-picture planning and tough conversations often feel easier']
  },
  fertile: {
    head: 'Fertile window is open', body: 'Pregnancy is possible on these days: sperm can survive up to five days, and the egg is viable for roughly 12–24 hours after ovulation. Cervical mucus usually becomes clearer and more slippery.',
    eat: ['Balanced meals with healthy fats and plenty of colour', 'Stay hydrated — it helps cervical mucus quality'],
    move: ['Energy is typically high: cardio, dance and social sport are great'],
    mind: ['Many people feel more sociable and confident', 'If you are avoiding pregnancy, use a reliable contraceptive — calendar estimates are not a contraceptive method'],
    work: ['Good days for presentations, networking and collaboration']
  },
  ovulation: {
    head: 'Peak fertility around ovulation', body: 'An egg is released from the ovary. Estrogen peaks and LH surges. You may notice a one-sided twinge, stretchy egg-white mucus and a bit more desire.',
    eat: ['Light, nourishing meals; omega-3 sources (fish, walnuts, flax)'],
    move: ['Enjoy high-energy sessions, but warm up well — some people feel looser joints around ovulation'],
    mind: ['Communication and connection often feel easiest now'],
    work: ['Make the most of high-energy, high-confidence days']
  },
  luteal: {
    head: 'Winding down steadily', body: 'Progesterone rises after ovulation and body temperature runs about 0.2–0.5 °C higher. Energy gradually softens and appetite may increase.',
    eat: ['Steady energy: protein, whole grains and fibre at each meal', 'Nuts, seeds and leafy greens are good everyday options'],
    move: ['Moderate workouts, pilates, walking and strength work', 'Ease off if sleep or recovery slips'],
    mind: ['Protect your sleep; wind down earlier', 'Finish tasks and tidy loose ends — detail work often goes well'],
    work: ['Focus-heavy, solo and administrative work often suits this phase']
  },
  premenstrual: {
    head: 'PMS window — be extra kind', body: 'Hormones fall in the days before a period. Bloating, tender breasts, cravings, low mood or irritability are common, and they usually ease once bleeding starts.',
    eat: ['Regular meals to avoid energy dips; limit very salty foods if you feel bloated', 'If symptoms worsen, try cutting back on caffeine and alcohol'],
    move: ['Gentle exercise such as walking or yoga can lift mood', 'Prioritise sleep'],
    mind: ['Notice your patterns: knowing it is hormonal makes hard days easier to ride out', 'Avoid scheduling big decisions or arguments if you can help it'],
    work: ['Plan a lighter load; keep period supplies handy']
  }
};

const TODAY_LINES = {
  menstrual: ['Be gentle with yourself today.', 'Rest and warmth go a long way right now.', 'A lighter day is a good day.'],
  follicular: ['Energy is on the rise — nice time to start something.', 'Your focus is usually sharpening about now.', 'A great window for planning and learning.'],
  fertile: ['Your fertile window is open.', 'Social energy tends to be high around now.', 'Peak-fertility days are close.'],
  ovulation: ['Ovulation is expected around now.', 'High-energy days — enjoy them.', 'Peak fertility today and tomorrow.'],
  luteal: ['Steady and grounded — good for detail work.', 'Energy is easing; protect your sleep.', 'A calm, focused phase.'],
  premenstrual: ['PMS window: go easy and plan ahead.', 'Your period is close — keep supplies handy.', 'Mood and energy dips are common now and temporary.']
};

const LEARN = [
  { id: 'phases', e: '🌗', t: 'The four phases, simply', m: 3, b: [
    ['p', 'A menstrual cycle runs from the first day of one period to the day before the next. Four overlapping phases are driven by changing hormones.'],
    ['h', 'Menstrual'], ['p', 'Bleeding days. Estrogen and progesterone are low. The lining of the uterus is shed.'],
    ['h', 'Follicular'], ['p', 'Follicles in the ovaries mature and estrogen rises. Energy and mood often improve. It begins on day 1 of your period and ends at ovulation.'],
    ['h', 'Ovulation'], ['p', 'A mature egg is released. It survives about 12–24 hours.'],
    ['h', 'Luteal'], ['p', 'Progesterone rises to prepare the uterus for pregnancy. If there is no pregnancy, hormones fall and the next period begins. This phase is usually fairly consistent — often around 12–14 days — while the follicular phase varies more.']
  ] },
  { id: 'normal', e: '📏', t: 'What is a "normal" cycle?', m: 2, b: [
    ['p', 'Most adult cycles last 21–35 days, and periods typically last 2–7 days. Teenagers often have longer cycles (21–45 days) in the first years after their first period.'],
    ['p', 'A few days of variation from month to month is normal. Stress, travel, illness, weight changes, intense exercise, breastfeeding and some medicines can all shift timing.'],
    ['ul', ['Cycle length is counted from day 1 of one period to day 1 of the next.', 'Regular does not have to mean identical — a spread of a few days is typical.', 'Sudden, lasting changes are worth mentioning to a clinician.']]
  ] },
  { id: 'fertile', e: '🌿', t: 'Fertile window 101', m: 3, b: [
    ['p', 'You can become pregnant from sex in the five days before ovulation and on the day of ovulation. Sperm can survive for up to five days in fertile cervical mucus, while the egg survives about 12–24 hours.'],
    ['p', 'Per-day chances are highest on the two days before ovulation and the day of ovulation — that is why trying to conceive is most effective when sex happens in the days leading up to ovulation.'],
    ['ul', ['Calendar-based estimates are inexact because ovulation can shift from cycle to cycle.', 'Combining signals (temperature, cervical mucus, LH tests) improves accuracy.', 'No tracking method replaces contraception if you want to avoid pregnancy.']]
  ] },
  { id: 'bbt', e: '🌡️', t: 'Basal body temperature (BBT)', m: 3, b: [
    ['p', 'Your resting temperature rises by about 0.2–0.5 °C after ovulation because of progesterone and stays higher until your next period.'],
    ['ul', ['Measure first thing on waking, before getting up, ideally at a similar time each day.', 'Aim for at least 3 hours of sleep before measuring; use the same thermometer.', 'Note illness, alcohol and poor sleep in your daily log — they can raise readings.']],
    ['p', 'BBT confirms that ovulation has already happened (it does not predict it). LuminaCycle looks for three consecutive readings higher than the previous six, with a sustained rise of at least 0.2 °C.']
  ] },
  { id: 'mucus', e: '💧', t: 'Cervical mucus signals', m: 2, b: [
    ['p', 'Cervical mucus changes with estrogen. Typical progression: dry or sticky after your period, then creamy, then watery, then clear and stretchy like raw egg white around the most fertile days.'],
    ['p', 'After ovulation, mucus usually becomes thick, sticky or dry again. Check at the same time of day and log the most fertile-looking type you notice.']
  ] },
  { id: 'lh', e: '🧪', t: 'Ovulation (LH) tests', m: 2, b: [
    ['p', 'LH tests detect the surge in luteinising hormone that happens roughly 24–36 hours before ovulation. A positive result means ovulation is likely within the next day or two.'],
    ['ul', ['Start testing a few days before your expected fertile window.', 'Test at a similar time each day and avoid drinking lots of fluid beforehand.', 'Some conditions, including PCOS, can cause several positive results in a cycle — if that happens regularly, ask a clinician.']]
  ] },
  { id: 'pain', e: '⚡', t: 'Period pain: what helps', m: 3, b: [
    ['p', 'Mild to moderate cramps are common and caused by prostaglandins that make the uterus contract.'],
    ['ul', ['Heat (heat pad, warm bath) and gentle movement often help.', 'Over-the-counter pain relief can be used as directed on the label — check with a pharmacist if you have other conditions or take other medicines.', 'Regular sleep and relaxation can reduce how intense pain feels.']],
    ['p', 'Pain that is severe, worsening, stops you from doing normal activities, or comes with heavy bleeding deserves a medical check. Conditions like endometriosis and fibroids are treatable but often under-diagnosed.']
  ] },
  { id: 'pms', e: '🍂', t: 'PMS and PMDD', m: 3, b: [
    ['p', 'Premenstrual syndrome (PMS) covers physical and emotional symptoms in the one to two weeks before a period that ease soon after bleeding starts. Bloating, breast tenderness, fatigue, irritability and low mood are common.'],
    ['p', 'Premenstrual dysphoric disorder (PMDD) is a more severe form with marked mood symptoms that interfere with daily life. It is real, it is treatable, and it deserves professional support.'],
    ['ul', ['Track symptoms for two or three cycles — patterns help clinicians a lot.', 'Sleep, regular exercise and balanced meals can reduce symptoms for many people.', 'If you ever feel hopeless or have thoughts of harming yourself, please contact local emergency services or a crisis line right away.']]
  ] },
  { id: 'irregular', e: '🔀', t: 'Why cycles become irregular', m: 3, b: [
    ['p', 'Occasional irregularity is common. Possible contributors include stress, major weight change, very intense training, not eating enough, thyroid conditions, PCOS, recent hormonal contraception changes, pregnancy, breastfeeding and perimenopause.'],
    ['p', 'Keep logging — a few months of data makes it much easier for a clinician to see the pattern and decide whether tests are helpful.']
  ] },
  { id: 'doctor', e: '🩺', t: 'When to talk to a clinician', m: 2, b: [
    ['p', 'Consider booking an appointment if you notice any of these:'],
    ['ul', ['No period for 90 days or more (and not pregnant or breastfeeding)', 'Cycles regularly shorter than 21 or longer than 35 days', 'Bleeding that lasts longer than 7 days', 'Soaking through a pad or tampon every one to two hours, or passing clots larger than a quarter', 'Severe pain that is not helped by usual measures', 'Bleeding between periods, after sex, or after menopause', 'Possible pregnancy with pain or bleeding']],
    ['p', 'If you feel faint, have severe pain or very heavy bleeding, seek urgent care.']
  ] },
  { id: 'peri', e: '🍃', t: 'Perimenopause basics', m: 3, b: [
    ['p', 'Perimenopause is the transition before menopause, often starting in the 40s. Cycles may get shorter, longer or skip, and symptoms like hot flashes, night sweats, sleep changes and mood shifts can appear.'],
    ['p', 'Tracking your cycle and symptoms gives you clear information for conversations with a clinician about options. Pregnancy is still possible during perimenopause.']
  ] },
  { id: 'privacy', e: '🔒', t: 'Your privacy in this app', m: 2, b: [
    ['p', 'Everything you log is stored only on this device. The app has no accounts, no servers and no analytics, and its security policy blocks all network requests.'],
    ['ul', ['Set a PIN and optionally encrypt your data at rest (Privacy & security).', 'Make a backup file regularly — if you lose or reset your phone, a backup is the only way to get your data back.', 'Encrypted backups use AES-256 with a passphrase only you know. We cannot recover a lost passphrase.', 'Discreet mode renames the app and hides sensitive labels on screen.']]
  ] }
];

/* ---------- achievements ---------- */
function badgeList(M, db) {
  const st = M.stats, bt = M.backtest(), p = Store.active();
  const logged = st.loggedDays, ovSeen = M.cycles.some(c => c.ov != null && (c.ovSrc === 'bbt' || c.ovSrc === 'lh')), S = Store.settings;
  const B = [
    { id: 'first', e: '🌱', t: 'First log', d: 'Log your first day', got: logged >= 1, v: Math.min(logged, 1), n: 1 },
    { id: 'week', e: '🔥', t: '7-day streak', d: 'Log 7 days in a row', got: st.bestStreak >= 7, v: Math.min(st.bestStreak, 7), n: 7 },
    { id: 'month', e: '📅', t: '30 days logged', d: 'Log 30 days in total', got: logged >= 30, v: Math.min(logged, 30), n: 30 },
    { id: 'streak30', e: '🏆', t: '30-day streak', d: 'Log 30 days in a row', got: st.bestStreak >= 30, v: Math.min(st.bestStreak, 30), n: 30 },
    { id: 'cyc3', e: '🌀', t: '3 cycles tracked', d: 'Complete 3 cycles', got: st.nCycles >= 3, v: Math.min(st.nCycles, 3), n: 3 },
    { id: 'cyc6', e: '🌕', t: '6 cycles tracked', d: 'Complete 6 cycles', got: st.nCycles >= 6, v: Math.min(st.nCycles, 6), n: 6 },
    { id: 'ov', e: '✨', t: 'Ovulation confirmed', d: 'Detect ovulation from BBT or LH tests', got: ovSeen, v: ovSeen ? 1 : 0, n: 1 },
    { id: 'acc', e: '🎯', t: 'Sharp predictions', d: 'Predictions within ±2 days at least 70% of the time', got: !!bt && bt.n >= 3 && bt.w2 >= 0.7, v: bt ? Math.min(Math.round(bt.w2 * 100), 70) : 0, n: 70 },
    { id: 'backup', e: '💾', t: 'Backed up', d: 'Export a backup file', got: db.meta.lastBackup > 0, v: db.meta.lastBackup > 0 ? 1 : 0, n: 1 },
    { id: 'lock', e: '🔐', t: 'Locked down', d: 'Turn on a PIN lock or encryption', got: S.lock.on || Store.vaultOn, v: (S.lock.on || Store.vaultOn) ? 1 : 0, n: 1 }
  ];
  return B;
}
