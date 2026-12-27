/* =====================================================================
   02w · QUEST — two short questionnaires doctors use (pure functions)

   PHQ-9 (low mood) and GAD-7 (worry) were written by Drs Spitzer,
   Williams, Kroenke and colleagues, with an educational grant from
   Pfizer Inc. They are in the public domain: no permission is needed to
   reproduce, translate, display or distribute them (phqscreeners.com).
   Score bands: Kroenke 2001 (PHQ-9: 5, 10, 15, 20) and Spitzer 2006
   (GAD-7: 5, 10, 15). A score of 10 or more is a "yellow flag" to talk to
   a clinician. A questionnaire can never diagnose anything.
   The last PHQ-9 question asks about thoughts of death or self-harm: any
   answer above "not at all" must lead to the support card.
   ===================================================================== */
const Quest = (() => {
  const OPTS = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];
  const DIFF_Q = 'If you ticked any problem, how difficult have these made it to do your work, take care of things at home, or get along with other people?';
  const DIFF = ['Not difficult at all', 'Somewhat difficult', 'Very difficult', 'Extremely difficult'];
  const KIND = {
    phq9: {
      t: 'Mood check (PHQ-9)', short: 'Mood', lead: 'Over the last 2 weeks, how often have you been bothered by any of these problems?', max: 27,
      items: ['Little interest or pleasure in doing things', 'Feeling down, depressed or hopeless', 'Trouble falling or staying asleep, or sleeping too much', 'Feeling tired or having little energy', 'Poor appetite or overeating',
        'Feeling bad about yourself — or that you are a failure or have let yourself or your family down', 'Trouble concentrating on things, such as reading the newspaper or watching television',
        'Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual', 'Thoughts that you would be better off dead or of hurting yourself in some way'],
      bands: [[0, 4, 'minimal'], [5, 9, 'mild'], [10, 14, 'moderate'], [15, 19, 'moderately severe'], [20, 27, 'severe']], risk: 8
    },
    gad7: {
      t: 'Worry check (GAD-7)', short: 'Worry', lead: 'Over the last 2 weeks, how often have you been bothered by any of these problems?', max: 21,
      items: ['Feeling nervous, anxious or on edge', 'Not being able to stop or control worrying', 'Worrying too much about different things', 'Trouble relaxing', 'Being so restless that it is hard to sit still', 'Becoming easily annoyed or irritable', 'Feeling afraid, as if something awful might happen'],
      bands: [[0, 4, 'minimal'], [5, 9, 'mild'], [10, 14, 'moderate'], [15, 21, 'severe']], risk: -1
    }
  };
  const okAns = (kind, a) => !!KIND[kind] && Array.isArray(a) && a.length === KIND[kind].items.length && a.every(v => Number.isInteger(v) && v >= 0 && v <= 3);
  function score(kind, a) {
    if (!okAns(kind, a)) return null;
    const K = KIND[kind], total = a.reduce((x, y) => x + y, 0), b = K.bands.find(x => total >= x[0] && total <= x[1]);
    return { total, max: K.max, band: b[2], risk: K.risk >= 0 && a[K.risk] > 0, yellow: total >= 10 };
  }
  return { KIND, OPTS, DIFF, DIFF_Q, score, okAns };
})();
