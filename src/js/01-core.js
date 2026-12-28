/* =====================================================================
   01 · CORE — constants, helpers, catalogs, sanitizers, crypto
   (DOM-free so it can be unit-tested in Node)
   ===================================================================== */
const APP = Object.freeze({ name: 'LuminaCycle Pro', version: '5.3.0', schema: 4, key: 'luminacycle_pro_v3', legacyKey: 'luminacycle_pro_v2' });
const DAY = 86400000;

/* ---------- generic helpers ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pad2 = n => String(n).padStart(2, '0');
/* a length of time in days → "28 d 5 h" (rounded to the hour) */
const fmtDH = x => { const h = Math.round(x * 24), d = Math.floor(h / 24), r = h - d * 24; return d + ' d' + (r ? ' ' + r + ' h' : ''); };
const hmMin = t => +t.slice(0, 2) * 60 + +t.slice(3);
/* median time of day (minutes), treating the clock as a circle so 23:30 and 00:30 are an hour apart */
function circMedian(a) {
  const s = [...a].sort((x, y) => x - y), n = s.length; let best = -1, cut = 0;
  for (let i = 0; i < n; i++) { const g = (i + 1 === n ? s[0] + 1440 : s[i + 1]) - s[i]; if (g > best) { best = g; cut = (i + 1) % n; } }
  const q = []; for (let k = 0; k < n; k++) { const j = (cut + k) % n; q.push(s[j] + (j < cut ? 1440 : 0)); }
  const m = n % 2 ? q[(n - 1) / 2] : (q[n / 2 - 1] + q[n / 2]) / 2; return ((Math.round(m) % 1440) + 1440) % 1440;
}
const circDist = (a, b) => { const d = Math.abs(a - b) % 1440; return Math.min(d, 1440 - d); };
const isNum = x => typeof x === 'number' && isFinite(x);
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = a => a.reduce((s, x) => s + x, 0);
const mean = a => a.length ? sum(a) / a.length : NaN;
const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const sdev = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / (a.length - 1)); };
const r1 = x => Math.round(x * 10) / 10;
const deep = o => JSON.parse(JSON.stringify(o));
const hasKeys = o => { if (!o || typeof o !== 'object') return false; for (const k in o) return true; return false; };
/* lookup tables keyed by ids that can come from an imported file: no prototype, so a key like "__proto__" is never found */
const dict = pairs => Object.assign(Object.create(null), Object.fromEntries(pairs));
const okId = s => typeof s === 'string' && /^[a-z0-9_-]{1,40}$/i.test(s) && s !== '__proto__' && s !== 'constructor' && s !== 'prototype';
const cleanStr = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, '').slice(0, max);

/* ---------- date helpers: a "day number" is whole days since 1970-01-01 (UTC) ---------- */
const isoOf = d => new Date(d * DAY).toISOString().slice(0, 10);
const dnOf = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY) : NaN; };
const validISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && isoOf(dnOf(s)) === s && dnOf(s) >= -25567 && dnOf(s) <= 84006;
const localToday = () => { const n = new Date(); return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / DAY); };
const wdOf = d => (((d % 7) + 7) + 4) % 7; // 0 = Sunday
const monthStart = d => { const t = new Date(d * DAY); return Math.round(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) / DAY); };
const addMonths = (d, n) => { const t = new Date(d * DAY); return Math.round(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + n, 1) / DAY); };
const daysInMonth = d => { const t = new Date(d * DAY); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); };
const _fc = {};
const fmt = (d, o) => { const L = I18N.loc(), k = (L || '') + JSON.stringify(o); const f = _fc[k] || (_fc[k] = new Intl.DateTimeFormat(L, Object.assign({ timeZone: 'UTC' }, o))); return f.format(new Date(d * DAY)); };
const fShort = d => fmt(d, { month: 'short', day: 'numeric' });
const fMD = fShort;
const fWD = d => fmt(d, { weekday: 'short' });
const fLong = d => fmt(d, { weekday: 'long', month: 'long', day: 'numeric' });
const fFull = d => fmt(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const fMonth = d => fmt(d, { month: 'long', year: 'numeric' });
const fMonthShort = d => fmt(d, { month: 'short' });
const plural = (n, w, p) => n + ' ' + (n === 1 ? w : (p || w + 's'));
const rel = (d, today) => { const x = d - today; return x === 0 ? 'today' : x === 1 ? 'tomorrow' : x === -1 ? 'yesterday' : x > 0 ? 'in ' + plural(x, 'day') : plural(-x, 'day') + ' ago'; };

/* ---------- unit helpers (data is always stored in °C / kg) ---------- */
const cToF = c => c * 9 / 5 + 32, fToC = f => (f - 32) * 5 / 9;
const kgToLb = k => k * 2.2046226218, lbToKg = l => l / 2.2046226218;

/* ---------- catalogs ---------- */
const FLOW = ['None', 'Spotting', 'Light', 'Medium', 'Heavy', 'Very heavy'];
const PHASES = {
  menstrual:    { n: 'Menstrual',        c: '#fb7185', e: '🩸', d: 'Your period' },
  follicular:   { n: 'Follicular',       c: '#38bdf8', e: '🌱', d: 'Energy is building' },
  fertile:      { n: 'Fertile window',   c: '#34d399', e: '🌿', d: 'Pregnancy is possible' },
  ovulation:    { n: 'Ovulation',        c: '#2dd4bf', e: '✨', d: 'Peak fertility' },
  luteal:       { n: 'Luteal',           c: '#a78bfa', e: '🌙', d: 'Winding down' },
  premenstrual: { n: 'Premenstrual',     c: '#f59e0b', e: '🍂', d: 'PMS window' }
};
const SYMPTOMS = [
  { id: 'cramps', l: 'Cramps', e: '⚡', g: 'Pain & body' },
  { id: 'head', l: 'Headache', e: '🤕', g: 'Pain & body' },
  { id: 'back', l: 'Back / leg ache', e: '🦴', g: 'Pain & body' },
  { id: 'breast', l: 'Breast tenderness', e: '🩹', g: 'Pain & body' },
  { id: 'pelvic', l: 'Ovulation twinge', e: '📍', g: 'Pain & body' },
  { id: 'joint', l: 'Muscle / joint ache', e: '💪', g: 'Pain & body' },
  { id: 'dizzy', l: 'Dizziness', e: '🌀', g: 'Pain & body' },
  { id: 'bloat', l: 'Bloating', e: '🎈', g: 'Digestion & appetite' },
  { id: 'nausea', l: 'Nausea', e: '🤢', g: 'Digestion & appetite' },
  { id: 'crave', l: 'Cravings', e: '🍫', g: 'Digestion & appetite' },
  { id: 'appetite', l: 'Low appetite', e: '🥣', g: 'Digestion & appetite' },
  { id: 'constip', l: 'Constipation', e: '🚧', g: 'Digestion & appetite' },
  { id: 'diarr', l: 'Loose stools', e: '🚽', g: 'Digestion & appetite' },
  { id: 'skin', l: 'Acne / skin changes', e: '🧴', g: 'Skin & hair' },
  { id: 'oily', l: 'Oily skin / hair', e: '✨', g: 'Skin & hair' },
  { id: 'hairfall', l: 'Hair fall', e: '💇', g: 'Skin & hair' },
  { id: 'fatigue', l: 'Fatigue', e: '🥱', g: 'Energy & sleep' },
  { id: 'sleep', l: 'Poor sleep', e: '🌙', g: 'Energy & sleep' },
  { id: 'vivid', l: 'Vivid dreams', e: '💭', g: 'Energy & sleep' },
  { id: 'hot', l: 'Hot flashes / sweats', e: '🔥', g: 'Energy & sleep' },
  { id: 'chills', l: 'Chills', e: '🥶', g: 'Energy & sleep' },
  { id: 'mood', l: 'Mood swings', e: '🎭', g: 'Mind & emotions' },
  { id: 'irritable', l: 'Irritability', e: '😤', g: 'Mind & emotions' },
  { id: 'anxious', l: 'Anxiety', e: '😰', g: 'Mind & emotions' },
  { id: 'sad', l: 'Low mood / tearful', e: '😢', g: 'Mind & emotions' },
  { id: 'foggy', l: 'Brain fog', e: '🌫️', g: 'Mind & emotions' },
  { id: 'pelvicpain', l: 'Pelvic pain (not period)', e: '🎯', g: 'Pain & body', f: ['endo', 'pcos', 'fibroid'] },
  { id: 'legcramp', l: 'Leg cramps', e: '🦵', g: 'Pain & body', f: ['preg'] },
  { id: 'swelling', l: 'Swelling (feet, hands, face)', e: '🦶', g: 'Pain & body', f: ['preg', 'pp', 'htn'] },
  { id: 'migraine', l: 'Migraine', e: '🧠', g: 'Pain & body', f: ['migraine'] },
  { id: 'vomit', l: 'Vomiting', e: '🤮', g: 'Digestion & appetite', f: ['preg'] },
  { id: 'heartburn', l: 'Heartburn', e: '😖', g: 'Digestion & appetite', f: ['preg'] },
  { id: 'thirst', l: 'Excess thirst', e: '🥤', g: 'Digestion & appetite', f: ['diabetes', 'gdm'] },
  { id: 'pica', l: 'Craving ice, clay or chalk', e: '🧂', g: 'Digestion & appetite', f: ['anemia', 'preg'] },
  { id: 'hirsut', l: 'Extra facial / body hair', e: '🪒', g: 'Skin & hair', f: ['pcos'] },
  { id: 'darkpatch', l: 'Dark velvety skin patches', e: '🟤', g: 'Skin & hair', f: ['pcos', 'diabetes'] },
  { id: 'drysk', l: 'Dry skin', e: '🧴', g: 'Skin & hair', f: ['peri', 'meno', 'thyroid'] },
  { id: 'itch', l: 'Itching all over', e: '🖐️', g: 'Skin & hair', f: ['preg'] },
  { id: 'hairthin', l: 'Scalp hair thinning', e: '💇', g: 'Skin & hair', f: ['pcos', 'thyroid', 'peri', 'meno', 'pp'] },
  { id: 'nightsweat', l: 'Night sweats', e: '💦', g: 'Energy & sleep', f: ['peri', 'meno'] },
  { id: 'breathless', l: 'Breathlessness', e: '😮‍💨', g: 'Energy & sleep', f: ['anemia', 'preg'] },
  { id: 'palpit', l: 'Racing heart', e: '💓', g: 'Energy & sleep', f: ['thyroid', 'peri', 'anemia'] },
  { id: 'cold', l: 'Always feeling cold', e: '🧊', g: 'Energy & sleep', f: ['thyroid', 'anemia'] },
  { id: 'restless', l: 'Restless legs', e: '🦿', g: 'Energy & sleep', f: ['preg', 'anemia'] },
  { id: 'panic', l: 'Panic or dread', e: '😨', g: 'Mind & emotions' },
  { id: 'bodyimg', l: 'Body-image worries', e: '🪞', g: 'Mind & emotions', f: ['pcos', 'teen'] },
  { id: 'overwhelm', l: 'Overwhelmed', e: '🌊', g: 'Mind & emotions', f: ['pp', 'preg'] },
  { id: 'babyblues', l: 'Baby blues / tearful', e: '🍼', g: 'Mind & emotions', f: ['pp'] },
  { id: 'libido', l: 'Low sex drive', e: '💤', g: 'Intimate & urinary', f: ['peri', 'meno', 'pp', 'contra'] },
  { id: 'dryness', l: 'Vaginal dryness', e: '🏜️', g: 'Intimate & urinary', f: ['peri', 'meno', 'pp'] },
  { id: 'painsex', l: 'Painful sex', e: '⚠️', g: 'Intimate & urinary', f: ['peri', 'meno', 'pp', 'endo'] },
  { id: 'discharge', l: 'Unusual discharge', e: '💧', g: 'Intimate & urinary' },
  { id: 'itchvag', l: 'Vaginal itching', e: '🔸', g: 'Intimate & urinary' },
  { id: 'uti', l: 'Burning when passing urine', e: '🧪', g: 'Intimate & urinary' },
  { id: 'freqpee', l: 'Passing urine often', e: '🚻', g: 'Intimate & urinary', f: ['preg', 'diabetes', 'peri', 'meno'] },
  { id: 'leak', l: 'Urine leakage', e: '💦', g: 'Intimate & urinary', f: ['preg', 'pp', 'peri', 'meno'] },
  { id: 'braxton', l: 'Practice contractions', e: '🫃', g: 'Pregnancy', f: ['preg'] },
  { id: 'ligament', l: 'Side / groin pain', e: '📏', g: 'Pregnancy', f: ['preg'] },
  { id: 'afterpain', l: 'After-pains', e: '😣', g: 'After birth', f: ['pp'] },
  { id: 'stitch', l: 'Stitches / tear pain', e: '🩹', g: 'After birth', f: ['pp'] },
  { id: 'cswound', l: 'C-section wound pain', e: '🩹', g: 'After birth', f: ['pp'] },
  { id: 'engorge', l: 'Full, painful breasts', e: '🍼', g: 'After birth', f: ['pp', 'bf'] },
  { id: 'nipple', l: 'Sore nipples', e: '🍼', g: 'After birth', f: ['pp', 'bf'] },
  { id: 'reducedmove', l: 'Baby moving less', e: '👶', g: 'Warning signs', f: ['preg'], red: 1 },
  { id: 'leakfluid', l: 'Fluid leaking', e: '💧', g: 'Warning signs', f: ['preg'], red: 1 },
  { id: 'vision', l: 'Blurred vision / flashing spots', e: '👁️', g: 'Warning signs', f: ['preg', 'pp', 'htn'], red: 1 },
  { id: 'severehead', l: 'Severe headache', e: '🤯', g: 'Warning signs', f: ['preg', 'pp', 'htn'], red: 1 },
  { id: 'itchpalm', l: 'Itchy palms / soles', e: '🖐️', g: 'Warning signs', f: ['preg'], red: 1 },
  { id: 'lochiaodor', l: 'Foul-smelling discharge', e: '⚠️', g: 'Warning signs', f: ['pp'], red: 1 },
  { id: 'postcoital', l: 'Bleeding after sex', e: '🩸', g: 'Warning signs', red: 1 },
  { id: 'fever', l: 'Fever', e: '🌡️', g: 'Warning signs', red: 1 },
  { id: 'chestpain', l: 'Chest pain', e: '💔', g: 'Warning signs', red: 1 },
  { id: 'faint', l: 'Fainting', e: '😵', g: 'Warning signs', red: 1 },
  { id: 'lump', l: 'Breast lump', e: '🔎', g: 'Warning signs', red: 1 },
  { id: 'wtloss', l: 'Unplanned weight loss', e: '📉', g: 'Warning signs' },
  { id: 'wtgain', l: 'Fast weight gain', e: '📈', g: 'Warning signs' }
];
const SYM = dict(SYMPTOMS.map(s => [s.id, s]));
const SYM_GROUPS = ['Pain & body', 'Digestion & appetite', 'Skin & hair', 'Energy & sleep', 'Mind & emotions', 'Intimate & urinary', 'Pregnancy', 'After birth', 'Warning signs'];
const SEV = ['', 'Mild', 'Moderate', 'Severe'];
const MOODS = [
  { id: 'happy', l: 'Happy', e: '😊' }, { id: 'confident', l: 'Confident', e: '😎' }, { id: 'calm', l: 'Calm', e: '😌' },
  { id: 'loving', l: 'Affectionate', e: '🥰' }, { id: 'hopeful', l: 'Hopeful', e: '🌈' }, { id: 'grateful', l: 'Grateful', e: '🙏' }, { id: 'passionate', l: 'Passionate', e: '🔥' }, { id: 'playful', l: 'Playful', e: '😜' },
  { id: 'motivated', l: 'Motivated', e: '🚀' }, { id: 'focused', l: 'Focused', e: '🎯' }, { id: 'energetic', l: 'Energetic', e: '⚡' },
  { id: 'cozy', l: 'Cozy', e: '🛋️' }, { id: 'sensitive', l: 'Sensitive', e: '🥺' }, { id: 'tired', l: 'Tired', e: '😴' },
  { id: 'stressed', l: 'Stressed', e: '😫' }, { id: 'lonely', l: 'Lonely', e: '🌧️' }, { id: 'angry', l: 'Angry', e: '😠' }, { id: 'overwhelmed', l: 'Overwhelmed', e: '🌊' }, { id: 'numb', l: 'Numb', e: '😶' }
];
const MOOD = dict(MOODS.map(m => [m.id, m]));
const MUCUS = [
  { id: 'dry', l: 'Dry', e: '🏜️', f: 0 }, { id: 'sticky', l: 'Sticky', e: '🩹', f: 1 }, { id: 'creamy', l: 'Creamy', e: '🥛', f: 2 },
  { id: 'watery', l: 'Watery', e: '💧', f: 3 }, { id: 'eggwhite', l: 'Egg-white', e: '🥚', f: 4 }
];
const EXTYPES = [
  { id: 'walk', l: 'Walk', e: '🚶' }, { id: 'run', l: 'Run', e: '🏃' }, { id: 'yoga', l: 'Yoga', e: '🧘' }, { id: 'gym', l: 'Strength', e: '🏋️' },
  { id: 'cycle', l: 'Cycling', e: '🚴' }, { id: 'swim', l: 'Swim', e: '🏊' }, { id: 'dance', l: 'Dance', e: '💃' }, { id: 'sport', l: 'Sport', e: '🏸' }, { id: 'other', l: 'Other', e: '✨' }
];
/* v4.1 exact intake — every drink has a type and a size in mL; alcohol also has a strength (% ABV).
   rows: [id, label, emoji, default mL, default % ABV (alcohol only), common sizes in mL] */
const ALCT = [
  ['beer', 'Beer', '🍺', 330, 5, [330, 500, 650]],
  ['wine', 'Wine', '🍷', 150, 12, [90, 150, 250]],
  ['spirit', 'Whisky, rum, vodka or gin', '🥃', 30, 40, [30, 60, 90]],
  ['cocktail', 'Cocktail or mixed drink', '🍹', 200, 10, [150, 200, 300]],
  ['local', 'Local spirit (feni, mahua, country liquor)', '🏺', 60, 40, [30, 60, 120]],
  ['toddy', 'Toddy or palm wine', '🌴', 250, 5, [200, 250, 500]],
  ['other', 'Other alcoholic drink', '🥂', 100, 10, [60, 100, 200]]
];
const CAFT = [
  ['tea', 'Tea or chai', '🍵', 150, [100, 150, 250]],
  ['coffee', 'Coffee', '☕', 150, [100, 150, 250]],
  ['cola', 'Cola or soft drink', '🥤', 300, [250, 330, 500]],
  ['energy', 'Energy drink', '⚡', 250, [250, 330, 500]],
  ['other', 'Other caffeinated drink', '🧋', 200, [150, 250, 350]]
];
/* tobacco rows: [id, label, emoji, unit shown next to the count] */
const TOBT = [
  ['cig', 'Cigarettes', '🚬', 'cigarettes'], ['bidi', 'Bidis', '🚬', 'bidis'], ['chew', 'Chewing tobacco, gutka or khaini', '🌿', 'times'],
  ['hookah', 'Hookah', '💨', 'sessions'], ['vape', 'Vape or e-cigarette', '💨', 'sessions'], ['other', 'Other tobacco or nicotine', '📦', 'times']
];
const ALC = dict(ALCT.map(a => [a[0], a])), CAF = dict(CAFT.map(a => [a[0], a])), TOB = dict(TOBT.map(a => [a[0], a]));
const EXINT = [[1, 'Light'], [2, 'Moderate'], [3, 'Vigorous']];
/* grams of pure alcohol in a drink (ethanol is 0.789 g per mL) */
const alcG = e => Math.round(e.ml * e.abv / 100 * 0.789 * 10) / 10;
const GOALS = [
  { id: 'track', l: 'Track my cycle', e: '🌸', d: 'Understand my body and patterns' },
  { id: 'conceive', l: 'Trying to conceive', e: '🌱', d: 'Find my fertile window' },
  { id: 'avoid', l: 'Avoiding pregnancy', e: '🛡️', d: 'Know my fertile days (not a contraceptive)' },
  { id: 'peri', l: 'Perimenopause', e: '🍂', d: 'Follow changing cycles & symptoms' },
  { id: 'wellness', l: 'Wellness & mood', e: '🧘', d: 'Energy, mood and self-care' }
];
const TRACK_KEYS = ['bbt', 'mucus', 'lh', 'preg', 'intimacy', 'meds', 'lifestyle', 'weight'];
const TRACK_LABELS = {
  bbt: ['Basal body temperature', 'Detects the post-ovulation temperature shift'],
  mucus: ['Cervical mucus', 'A natural fertility signal'],
  lh: ['Ovulation (LH) tests', 'Log strips or digital tests'],
  preg: ['Pregnancy tests', 'Log test results'],
  intimacy: ['Intimacy', 'Private; hidden when off'],
  meds: ['Pills & supplements', 'Daily checklist with streaks'],
  lifestyle: ['Sleep, water & exercise', 'Lifestyle factors that affect your cycle'],
  weight: ['Weight', 'Optional']
};
const DEFAULT_TRACK = { bbt: false, mucus: false, lh: false, preg: true, intimacy: true, meds: true, lifestyle: true, weight: false };
const trackFor = goal => {
  const t = Object.assign({}, DEFAULT_TRACK);
  if (goal === 'conceive' || goal === 'avoid') { t.bbt = true; t.mucus = true; t.lh = goal === 'conceive'; }
  return t;
};
const ACCENTS = { rose: '#ec4899', violet: '#8b5cf6', teal: '#14b8a6', amber: '#f59e0b', blue: '#3b82f6' };

/* ---------- v4 catalogs: life stage, modes, conditions, medicines, vitals, events ---------- */
const STAGES = [
  { id: 'teen', l: 'Teen & first periods', e: '🌱', d: 'Puberty, first periods and learning your body' },
  { id: 'cycle', l: 'Regular cycles', e: '🌸', d: 'Periods, fertility and how you feel' },
  { id: 'preg', l: 'Pregnant', e: '🤰', d: 'Week-by-week support and check-ups' },
  { id: 'pp', l: 'After birth', e: '🍼', d: 'Recovery, feeding and mood after delivery' },
  { id: 'peri', l: 'Perimenopause', e: '🍂', d: 'Changing cycles and new symptoms' },
  { id: 'meno', l: 'Menopause', e: '🌙', d: 'After your final period' }
];
const STAGE = dict(STAGES.map(s => [s.id, s]));
const MODES = [
  { id: 'ttc', l: 'Trying to conceive', e: '🌱', d: 'Fertile-window focus and fertility tracking' },
  { id: 'contra', l: 'Using contraception', e: '🛡️', d: 'Pill reminders, packs and side-effect tracking' },
  { id: 'delay', l: 'Delaying a period with pills', e: '⏳', d: 'Plan, track and end a period-delay course' },
  { id: 'bf', l: 'Breastfeeding', e: '🤱', d: 'Feeding log and breastfeeding-friendly guidance' }
];
const MODE = dict(MODES.map(m => [m.id, m]));
const CONDS = [
  { id: 'pcos', l: 'PCOS / PCOD (PMOS)', e: '🔵' }, { id: 'thyroid', l: 'Thyroid condition', e: '🦋' }, { id: 'diabetes', l: 'Diabetes', e: '🩸' },
  { id: 'htn', l: 'High blood pressure', e: '❤️' }, { id: 'anemia', l: 'Anemia / low iron', e: '🥬' }, { id: 'endo', l: 'Endometriosis', e: '🎯' },
  { id: 'fibroid', l: 'Fibroids', e: '⭕' }, { id: 'migraine', l: 'Migraine', e: '🧠' }, { id: 'pmdd', l: 'Severe PMS / PMDD', e: '🌩️' }, { id: 'gdm', l: 'Gestational diabetes', e: '🍬' }
];
const COND = dict(CONDS.map(c => [c.id, c]));
const CONTRA = [
  { id: 'copc', l: 'Combined pill', sup: 1 }, { id: 'pop', l: 'Progestin-only pill', sup: 1 }, { id: 'dmpa', l: 'Injection', sup: 1 }, { id: 'imp', l: 'Implant', sup: 1 },
  { id: 'ring', l: 'Vaginal ring', sup: 1 }, { id: 'patch', l: 'Patch', sup: 1 }, { id: 'lng', l: 'Hormonal IUD', sup: 0 }, { id: 'cu', l: 'Copper IUD', sup: 0 },
  { id: 'cond', l: 'Condoms', sup: 0 }, { id: 'fam', l: 'Fertility awareness', sup: 0 }, { id: 'ster', l: 'Sterilisation', sup: 0 }, { id: 'other', l: 'Other method', sup: 0 }
];
const MEDKINDS = [['rx', 'Prescribed medicine', '💊'], ['otc', 'Over-the-counter', '🏷️'], ['supp', 'Vitamin / supplement', '🌿'], ['herb', 'Herbal / Ayurvedic', '🍃'], ['horm', 'Hormone therapy', '🧬'], ['contra', 'Contraceptive', '🛡️'], ['vacc', 'Vaccine', '💉'], ['other', 'Other', '📦']];
const MEDKIND = dict(MEDKINDS.map(k => [k[0], k]));
const MEDFORMS = [['tab', 'Tablet'], ['cap', 'Capsule'], ['syr', 'Syrup / liquid'], ['inj', 'Injection'], ['patch', 'Patch'], ['ring', 'Ring'], ['iud', 'IUD / implant'], ['cream', 'Cream / gel'], ['drop', 'Drops'], ['inh', 'Inhaler'], ['sach', 'Sachet / powder'], ['other', 'Other']];
const FREQ = [
  { id: 'od', l: 'Once a day', n: 1, t: ['08:00'] }, { id: 'bd', l: 'Twice a day', n: 2, t: ['08:00', '20:00'] }, { id: 'tds', l: 'Three times a day', n: 3, t: ['08:00', '14:00', '20:00'] },
  { id: 'qid', l: 'Four times a day', n: 4, t: ['07:00', '12:00', '17:00', '22:00'] }, { id: 'hs', l: 'At bedtime', n: 1, t: ['22:00'] }, { id: 'alt', l: 'Every other day', n: 1, t: ['08:00'] },
  { id: 'w1', l: 'Once a week', n: 1, t: ['08:00'] }, { id: 'm1', l: 'Once a month', n: 1, t: ['08:00'] }, { id: 'q3m', l: 'Every 3 months', n: 1, t: ['09:00'] },
  { id: 'cyc21', l: 'Pill pack: 21 on, 7 off', n: 1, t: ['20:00'], pack: [21, 7] }, { id: 'cyc24', l: 'Pill pack: 24 on, 4 placebo', n: 1, t: ['20:00'], pack: [24, 4] },
  { id: 'cont', l: 'Every day, no break', n: 1, t: ['08:00'] }, { id: 'prn', l: 'Only when needed', n: 0, t: [] }
];
const FQ = dict(FREQ.map(f => [f.id, f]));
const FOOD = [['any', 'Any time'], ['before', 'Before food'], ['after', 'After food'], ['with', 'With food'], ['empty', 'Empty stomach']];
const VITK = Object.assign(Object.create(null), { bp: [40, 300], glu: [10, 900], pulse: [20, 250], spo2: [50, 100], temp: [30, 43], waist: [30, 250] });
const VITS = [['bp', 'Blood pressure', '❤️', 'mmHg'], ['glu', 'Blood sugar', '🩸', 'mg/dL'], ['pulse', 'Pulse', '💓', 'bpm'], ['spo2', 'Oxygen (SpO₂)', '🫁', '%'], ['temp', 'Temperature', '🌡️', '°C'], ['waist', 'Waist', '📏', 'cm']];
/* when a blood-pressure reading was taken (stored in the reading's c field) */
const BP_CTX = [['rest', 'Resting'], ['premed', 'Before medicine'], ['postmed', 'After medicine'], ['active', 'After activity'], ['unwell', 'Feeling unwell']];
const GLUC_CTX = [['fasting', 'Fasting'], ['pp1', '1 h after meal'], ['pp2', '2 h after meal'], ['random', 'Random'], ['bed', 'Bedtime']];
const EVTYPES = [['stress', 'Stress / pressure', '😫'], ['exam', 'Exams / deadlines', '📚'], ['travel', 'Travel / time zone', '✈️'], ['illness', 'Illness (cold, flu…)', '🤧'], ['fever', 'Fever', '🌡️'], ['infection', 'Infection (UTI, etc.)', '🦠'], ['injury', 'Injury', '🩹'], ['surgery', 'Surgery / procedure', '🏥'], ['hospital', 'Hospital stay', '🛏️'], ['vaccine', 'Vaccination', '💉'], ['diet', 'Diet change', '🥗'], ['fasting', 'Fasting (vrat, Ramzan…)', '🌙'], ['weight', 'Weight change', '⚖️'], ['exercise', 'Very hard exercise', '🏋️'], ['sleep', 'Sleep disruption', '🥱'], ['medchange', 'Medicine started / changed / stopped', '💊'], ['alcohol', 'Alcohol', '🍷'], ['smoking', 'Smoking / tobacco', '🚬'], ['grief', 'Loss or grief', '🕊️'], ['conflict', 'Family / relationship conflict', '💔'], ['sexual', 'Sexual health event', '💞'], ['doctor', 'Doctor visit', '👩‍⚕️'], ['test', 'Lab test / scan', '🧪'], ['move', 'Moving / big change', '📦'], ['festival', 'Festival / function', '🎉'], ['pain', 'Severe pain episode', '⚡'], ['covid', 'COVID / viral illness', '😷'], ['ayush', 'Herbal / home remedy', '🌿'], ['supplement', 'New supplement', '🌿'], ['other', 'Something else', '📝']];
const EVT = dict(EVTYPES.map(e => [e[0], e]));
const APPT_TYPES = [['anc', 'Antenatal / postnatal check', '🤰'], ['gyn', 'Gynaecology visit', '👩‍⚕️'], ['scan', 'Ultrasound / scan', '🖥️'], ['lab', 'Lab test', '🧪'], ['vacc', 'Vaccination', '💉'], ['other', 'Other appointment', '📅']];
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
/* day extras (day.x): small whole numbers. caff / alc / tob are the older "how many" counters, kept so old logs still show. */
const XKEYS = { pain: [0, 10], stress: [0, 10], wellb: [1, 5], hotN: [0, 40], nsw: [0, 3], acne: [0, 3], kick: [0, 99], kickMin: [0, 240], lochia: [0, 4], bf: [0, 30], caff: [0, 12], alc: [0, 12], tob: [0, 40], ec: [0, 1], delayN: [0, 6], fast: [0, 1], hairR: [0, 5],
  
  /* condition logs: 0 none · 1 mild · 2 moderate · 3 severe unless stated */
  hairL: [0, 3], crave: [0, 3], tired: [0, 3], cold: [0, 3], hot: [0, 3], palp: [0, 3], dizz: [0, 3], breath: [0, 3], head: [0, 3], swell: [0, 3],
  hypoN: [0, 10], hyper: [0, 3], eLoc: [0, 63], eBow: [0, 3], eBla: [0, 3], flood: [0, 1], fPress: [0, 3], fUri: [0, 3], fBloat: [0, 3],
  mig: [0, 3], migH: [0, 72], aura: [0, 1], mTrig: [0, 511], pdMood: [0, 3], pdIrr: [0, 3], pdAnx: [0, 3], pdLow: [0, 3], pdFocus: [0, 3], pdImp: [0, 3] };
const LANGS = ['en', 'hi', 'as', 'bn', 'brx', 'doi', 'gu', 'kn', 'ks', 'kok', 'mai', 'ml', 'mni', 'mr', 'ne', 'or', 'pa', 'sa', 'sat', 'sd', 'ta', 'te', 'ur'];
const COUNTRIES = ['IN', 'GB', 'US', 'ZZ'];

/* ---------- sanitizers (used for every import & on load) ---------- */
const num = (x, lo, hi, dec) => {
  if (x === null || x === undefined || x === '') return undefined;
  const n = Number(x); if (!isFinite(n)) return undefined;
  const v = clamp(n, lo, hi); return dec == null ? v : Math.round(v * 10 ** dec) / 10 ** dec;
};
/* like num(), but a value below the minimum is rejected (undefined) instead of being raised to it */
const rej = (x, lo, hi, dec) => { if (x === null || x === undefined || x === '') return undefined; const n = Number(x); if (!isFinite(n) || n < lo) return undefined; const v = Math.min(n, hi); return dec == null ? v : Math.round(v * 10 ** dec) / 10 ** dec; };
/* strictly inside the range, otherwise undefined (no silent clamping of a typed value) */
const rng = (x, lo, hi, dec) => { if (x === null || x === undefined || x === '') return undefined; const n = Number(x); if (!isFinite(n) || n < lo || n > hi) return undefined; return dec == null ? n : Math.round(n * 10 ** dec) / 10 ** dec; };
/* body measurements in cm (weight lives in the day log): one entry per date, any of these fields */
const MEAS = dict([['waist', ['Waist', 40, 200]], ['hip', ['Hips', 50, 220]], ['neck', ['Neck', 20, 70]], ['bust', ['Bust or chest', 50, 200]], ['thigh', ['Thigh', 25, 110]], ['arm', ['Upper arm', 12, 70]]]);
const MEAS_K = ['waist', 'hip', 'neck', 'bust', 'thigh', 'arm'];
function cleanMeas(m) {
  if (!m || !validISO(m.d)) return null;
  const r = { id: okId(m.id) ? String(m.id) : uid(), d: m.d }; let n = 0;
  MEAS_K.forEach(k => { const v = rng(m[k], MEAS[k][1], MEAS[k][2], 1); if (v !== undefined) { r[k] = v; n++; } });
  return n ? r : null;
}
/* a weight goal: lose or gain, from -> target at a weekly pace (kg), optional waist target (cm) */
function cleanWPlan(p) {
  if (!p || typeof p !== 'object') return null;
  const type = p.type === 'gain' ? 'gain' : p.type === 'loss' ? 'loss' : null; if (!type) return null;
  const from = rng(p.from, 20, 300, 1), target = rng(p.target, 20, 300, 1), pace = rng(p.pace, 0.05, 1, 2);
  if (from === undefined || target === undefined || pace === undefined || !validISO(p.start)) return null;
  if (type === 'loss' ? target >= from : target <= from) return null;
  const r = { type, from, target, pace, start: p.start }; const w = rng(p.waist, 40, 200, 1); if (w !== undefined) r.waist = w;
  const nt = cleanStr(p.note, 200).trim(); if (nt) r.note = nt; return r;
}
function cleanDay(raw, ctx) {
  if (!raw || typeof raw !== 'object') return null;
  const o = {};
  const flow = num(raw.flow, 0, 5, 0); if (flow >= 1) o.flow = flow;
  { const ft = timeOk(typeof raw.ft === 'string' ? raw.ft.trim() : ''); if (ft && flow >= 2) o.ft = ft; }   /* time the period started (optional, first day of flow only) */
  const pads = num(raw.pads, 0, 40, 0); if (pads > 0) o.pads = pads;
  const clots = num(raw.clots, 0, 2, 0); if (clots > 0) o.clots = clots;
  if (raw.sym && typeof raw.sym === 'object') {
    const s = {}; let n = 0;
    for (const k of Object.keys(raw.sym)) {
      if (!(SYM[k] || (ctx && ctx.custom && ctx.custom.has(k)))) continue;
      const v = num(raw.sym[k], 0, 3, 0); if (v >= 1 && ++n < 80) s[k] = v;
    }
    if (hasKeys(s)) o.sym = s;
  }
  if (Array.isArray(raw.moods)) { const m = [...new Set(raw.moods.filter(x => MOOD[x]))]; if (m.length) o.moods = m; }
  for (const k of ['energy', 'desire', 'sens']) { const v = num(raw[k], 0, 100, 0); if (v !== undefined) o[k] = v; }
  const sh = num(raw.sleepH, 0, 24, 1); if (sh !== undefined) o.sleepH = sh;
  const sq = num(raw.sleepQ, 1, 5, 0); if (sq !== undefined) o.sleepQ = sq;
  const bbt = num(raw.bbt, 30, 43, 2); if (bbt !== undefined) o.bbt = bbt;
  if (MUCUS.some(m => m.id === raw.mucus)) o.mucus = raw.mucus;
  if (['pos', 'neg', 'faint'].includes(raw.lh)) o.lh = raw.lh;
  if (['pos', 'neg', 'faint'].includes(raw.preg)) o.preg = raw.preg;
  if (raw.sex === 'protected' || raw.sex === 'unprotected') o.sex = raw.sex;
  if (raw.meds && typeof raw.meds === 'object') {
    const m = {}; for (const k of Object.keys(raw.meds)) { if (!(okId(k) && raw.meds[k] && (!ctx || !ctx.meds || ctx.meds.has(k)))) continue; const n = raw.meds[k] === true ? 1 : num(raw.meds[k], 0, 12, 0); if (n >= 1) m[k] = n; }
    if (hasKeys(m)) o.meds = m;
  }
  if (raw.mtk && typeof raw.mtk === 'object') {            /* when each scheduled dose was ticked: "HH:MM", or "*" when the time is not known */
    const t = {}, mm = o.meds || {};
    for (const k of Object.keys(raw.mtk)) {
      if (!(okId(k) && Array.isArray(raw.mtk[k]) && (!ctx || !ctx.meds || ctx.meds.has(k)))) continue;
      const a = raw.mtk[k].slice(0, 12).map(x => x === '*' ? '*' : (timeOk(x) || ''));
      while (a.length && !a[a.length - 1]) a.pop();
      if (a.some(Boolean)) t[k] = a;
    }
    for (const k of Object.keys(t)) mm[k] = t[k].filter(Boolean).length;
    if (hasKeys(t)) { o.mtk = t; o.meds = mm; }
  }
  /* water is stored in mL; an older log that counted glasses is converted at 250 mL a glass */
  const wm = num(raw.waterMl, 0, 20000, 0), wg = num(raw.water, 0, 40, 0), wt0 = wm > 0 ? wm : (wg > 0 ? wg * 250 : 0); if (wt0 > 0) o.waterMl = wt0;
  const lst = (a, max, f) => (Array.isArray(a) ? a.slice(0, max).map(f).filter(Boolean) : []);
  const drk = lst(raw.drk, 12, e => { if (!e || !ALC[e.k]) return null; const ml = rej(e.ml, 10, 3000, 0), abv = rej(e.abv, 0.5, 95, 1); return ml === undefined || abv === undefined ? null : { k: e.k, ml, abv }; }); if (drk.length) o.drk = drk;
  const caf = lst(raw.caf, 12, e => { if (!e || !CAF[e.k]) return null; const ml = rej(e.ml, 10, 1500, 0); return ml === undefined ? null : { k: e.k, ml }; }); if (caf.length) o.caf = caf;
  const tbc = lst(raw.tbc, 8, e => { if (!e || !TOB[e.k]) return null; const n = rej(e.n, 1, 99, 0); return n === undefined ? null : { k: e.k, n }; }); if (tbc.length) o.tbc = tbc;
  if (EXTYPES.some(x => x.id === raw.exType)) o.exType = raw.exType;
  const em = num(raw.exMin, 0, 720, 0); if (em > 0) o.exMin = em;
  const ei = num(raw.exInt, 1, 3, 0); if (ei && em > 0) o.exInt = ei;
  const wt = num(raw.weight, 20, 400, 1); if (wt !== undefined) o.weight = wt;
  const note = cleanStr(raw.note, 2000).trim(); if (note) o.note = note;
  if (raw.x && typeof raw.x === 'object') { const x = {}; for (const k of Object.keys(XKEYS)) { const v = num(raw.x[k], XKEYS[k][0], XKEYS[k][1], 0); if (v !== undefined && v >= (k === 'wellb' ? 1 : 1)) x[k] = v; } if (hasKeys(x)) o.x = x; }
  if (['red', 'pink', 'brown', 'yellow', 'white'].includes(raw.lc)) o.lc = raw.lc;
  if (Array.isArray(raw.ev)) {
    const ev = []; for (const e of raw.ev.slice(0, 12)) {
      if (!e || typeof e !== 'object') continue; const t = cleanStr(e.t, 60).trim(), x = cleanStr(e.x, 2000).trim(); if (!t && !x) continue;
      const r = { id: okId(e.id) ? String(e.id) : uid(), ty: EVT[e.ty] ? e.ty : 'other', t, x }; const sv = num(e.sv, 1, 3, 0); if (sv) r.sv = sv; ev.push(r);
    } if (ev.length) o.ev = ev;
  }
  if (!hasKeys(o)) return null;
  o.ts = isNum(raw.ts) ? raw.ts : Date.now();
  return o;
}
const isoOk = s => (typeof s === 'string' && validISO(s)) ? s : '';
const timeOk = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || '') ? s : '';
function cleanMed(m) {
  if (!m || !okId(m.id)) return null;
  const kind = MEDKIND[m.kind] ? m.kind : ({ pill: 'contra', med: 'rx' }[m.kind] || 'other');
  const r = { id: String(m.id), name: cleanStr(m.name, 60).trim() || 'Item', kind, dose: cleanStr(m.dose, 60).trim(), form: MEDFORMS.some(f => f[0] === m.form) ? m.form : 'tab', fr: FQ[m.fr] ? m.fr : 'od',
    times: (Array.isArray(m.times) ? m.times : (m.time ? [m.time] : [])).map(timeOk).filter(Boolean).slice(0, 6), food: FOOD.some(f => f[0] === m.food) ? m.food : 'any',
    start: isoOk(m.start), end: isoOk(m.end), purpose: cleanStr(m.purpose, 80).trim(), by: cleanStr(m.by, 60).trim(), note: cleanStr(m.note, 300).trim(), active: m.active !== false };
  const ing = (Array.isArray(m.ing) ? m.ing : []).slice(0, 6).map(i => { const n = i && cleanStr(i.n, 40).trim(); if (!n) return null; const sv = num(i.s, 0, 100000, 2); return { n, s: sv === undefined ? 0 : sv, u: cleanStr(i.u, 8).trim() }; }).filter(Boolean);
  if (ing.length) r.ing = ing;
  const amt = cleanStr(m.amt, 30).trim(); if (amt) r.amt = amt;
  const st = num(m.stock, 0, 10000, 0); if (st !== undefined) r.stock = st;
  if (isoOk(m.pk)) r.pk = m.pk;
  if (typeof m.rx === 'string' && /^[A-Za-z0-9_-]{1,20}$/.test(m.rx)) { r.rx = m.rx; const rn = cleanStr(m.rxn, 60).trim(); if (rn) r.rxn = rn; }   /* a prescription: medicines from one visit share rx */
  if ([15, 30, 120].indexOf(+m.ot) >= 0) r.ot = +m.ot;                                                                                             /* minutes that count as "on time" (default 60) */
  return r;
}
function cleanVit(v) {
  if (!v || !VITK[v.k] || !validISO(v.d)) return null;
  const a = num(v.a, VITK[v.k][0], VITK[v.k][1], 1); if (a === undefined) return null;
  const r = { id: okId(v.id) ? String(v.id) : uid(), d: v.d, k: v.k, a };
  if (v.k === 'bp') { const b = num(v.b, 20, 200, 0); if (b === undefined) return null; r.b = b; const p = num(v.p, 20, 250, 0); if (p !== undefined) r.p = p; }
  if (timeOk(v.t)) r.t = v.t; const c = cleanStr(v.c, 12).trim(); if (c) r.c = c; const n = cleanStr(v.n, 120).trim(); if (n) r.n = n;
  return r;
}
/* a monitoring plan: "check <kind> <per> times a day from <start> to <end>", with optional times and the doctor's target range */
function cleanPlan(p) {
  if (!p || !VITK[p.k] || !validISO(p.start)) return null;
  const per = rej(p.per, 1, 6, 0); if (per === undefined) return null;
  const r = { id: okId(p.id) ? String(p.id) : uid(), k: p.k, per, start: p.start, at: [], end: validISO(p.end) && p.end >= p.start ? p.end : '', on: p.on === 0 ? 0 : 1 };
  (Array.isArray(p.at) ? p.at : []).forEach(t => { if (timeOk(t) && !r.at.includes(t) && r.at.length < per) r.at.push(t); }); r.at.sort();
  const by = cleanStr(p.by, 60).trim(); if (by) r.by = by; const nt = cleanStr(p.note, 200).trim(); if (nt) r.note = nt;
  const t = {}; ['a', 'b', 'p'].forEach(c => { const x = p.t && p.t[c]; if (!Array.isArray(x)) return; const lo = num(x[0], 0, 1000, 1), hi = num(x[1], 0, 1000, 1); if (lo !== undefined || hi !== undefined) t[c] = [lo === undefined ? null : lo, hi === undefined ? null : hi]; });
  if (hasKeys(t)) r.t = t;
  return r;
}
function cleanLab(l) {
  if (!l || !validISO(l.d)) return null;
  const r = [];
  for (const x of (Array.isArray(l.r) ? l.r.slice(0, 80) : [])) {
    if (!x) continue; const a = cleanStr(x.a, 28).trim(); if (!/^[a-z0-9_:\- ]{1,28}$/i.test(a) || /^(__proto__|constructor|prototype)$/i.test(a)) continue;
    const v = rng(x.v, -1e6, 1e7, 3); if (v === undefined) continue; /* a typed number is kept as typed or dropped, never silently changed */
    const o = { a, v, u: cleanStr(x.u, 16).trim() }; const nm = cleanStr(x.nm, 40).trim(); if (nm) o.nm = nm;
    const lo = rng(x.lo, -1e6, 1e7, 3), hi = rng(x.hi, -1e6, 1e7, 3); if (lo !== undefined) o.lo = lo; if (hi !== undefined) o.hi = hi;
    if (['L', 'H', 'N'].includes(x.f)) o.f = x.f; if (x.c === '<' || x.c === '>') o.c = x.c; r.push(o);
  }
  if (!r.length) return null;
  return { id: okId(l.id) ? String(l.id) : uid(), d: l.d, lab: cleanStr(l.lab, 60).trim(), dr: cleanStr(l.dr, 60).trim(), n: cleanStr(l.n, 200).trim(), r };
}
function cleanAppt(a) {
  if (!a || !validISO(a.d)) return null;
  return { id: okId(a.id) ? String(a.id) : uid(), d: a.d, t: timeOk(a.t), ty: APPT_TYPES.some(x => x[0] === a.ty) ? a.ty : 'other', n: cleanStr(a.n, 80).trim() || 'Appointment', w: cleanStr(a.w, 80).trim(), dr: cleanStr(a.dr, 60).trim(), note: cleanStr(a.note, 200).trim(), done: !!a.done };
}
function cleanProfile(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const custom = (Array.isArray(raw.custom) ? raw.custom.slice(0, 40) : []).map(c => c && okId(c.id) ? { id: String(c.id), l: cleanStr(c.l, 30) || 'Custom', e: cleanStr(c.e, 4) || '🔹' } : null).filter(Boolean);
  const meds = (Array.isArray(raw.meds) ? raw.meds.slice(0, 80) : []).map(cleanMed).filter(Boolean);
  const ctx = { custom: new Set(custom.map(c => c.id)), meds: new Set(meds.map(m => m.id)) };
  const days = {};
  if (raw.days && typeof raw.days === 'object') {
    let n = 0;
    for (const k of Object.keys(raw.days)) { if (!validISO(k)) continue; if (++n > 20000) break; const d = cleanDay(raw.days[k], ctx); if (d) days[k] = d; }
  }
  const tr = raw.track && typeof raw.track === 'object' ? raw.track : {};
  const track = {}; TRACK_KEYS.forEach(k => { track[k] = tr[k] === undefined ? DEFAULT_TRACK[k] : !!tr[k]; });
  const lut = Math.round(Number(raw.luteal) || 0);
  const md = raw.modes && typeof raw.modes === 'object' ? raw.modes : {}, modes = {};
  if (md.ttc) modes.ttc = { since: isoOk(md.ttc.since) };
  if (md.contra) modes.contra = { m: CONTRA.some(c => c.id === md.contra.m) ? md.contra.m : 'other', since: isoOk(md.contra.since) };
  if (md.delay) modes.delay = { from: isoOk(md.delay.from), to: isoOk(md.delay.to), med: cleanStr(md.delay.med, 40).trim() };
  if (md.bf) modes.bf = { since: isoOk(md.bf.since) };
  const ageV = raw.age && typeof raw.age === 'object' ? num(raw.age.v, 5, 110, 0) : undefined;
  const pg = raw.preg && typeof raw.preg === 'object' && (isoOk(raw.preg.lmp) || isoOk(raw.preg.edd)) ? { lmp: isoOk(raw.preg.lmp), edd: isoOk(raw.preg.edd), m: ['lmp', 'edd', 'scan', 'ivf', 'conc'].includes(raw.preg.m) ? raw.preg.m : 'lmp', mult: !!raw.preg.mult } : null;
  const pp = raw.pp && typeof raw.pp === 'object' && isoOk(raw.pp.date) ? { date: raw.pp.date, mode: ['vag', 'cs', 'asst'].includes(raw.pp.mode) ? raw.pp.mode : '' } : null;
  const ec = raw.ec && typeof raw.ec === 'object' ? raw.ec : {}, dr = raw.dr && typeof raw.dr === 'object' ? raw.dr : {};
  return {
    id: okId(raw.id) ? String(raw.id) : uid(), name: cleanStr(raw.name, 40).trim() || 'Me', avatar: cleanStr(raw.avatar, 4) || '🌸',
    goal: GOALS.some(g => g.id === raw.goal) ? raw.goal : 'track',
    cycleLen: clamp(Math.round(Number(raw.cycleLen) || 28), 15, 60), periodLen: clamp(Math.round(Number(raw.periodLen) || 5), 1, 14),
    luteal: lut >= 8 && lut <= 18 ? lut : 0, track, days, meds, custom, created: isNum(raw.created) ? raw.created : Date.now(), rev: 0,
    age: ageV !== undefined ? { v: ageV, on: isoOk(raw.age.on) } : null, dob: isoOk(raw.dob),
    stage: STAGE[raw.stage] ? raw.stage : (raw.goal === 'peri' ? 'peri' : 'cycle'), modes, conds: [...new Set((Array.isArray(raw.conds) ? raw.conds : []).filter(c => COND[c]))],
    ht: num(raw.ht, 80, 230, 0) || 0, bg: BLOOD.includes(raw.bg) ? raw.bg : '', allg: cleanStr(raw.allg, 200).trim(),
    ec: { n: cleanStr(ec.n, 40).trim(), ph: cleanStr(ec.ph, 24).trim() }, dr: { n: cleanStr(dr.n, 60).trim(), ph: cleanStr(dr.ph, 24).trim() },
    preg: pg, pp,
    vit: (Array.isArray(raw.vit) ? raw.vit.slice(0, 4000) : []).map(cleanVit).filter(Boolean),
    plans: (Array.isArray(raw.plans) ? raw.plans.slice(0, 12) : []).map(cleanPlan).filter(Boolean),
    meas: (Array.isArray(raw.meas) ? raw.meas.slice(0, 1500) : []).map(cleanMeas).filter(Boolean), wplan: cleanWPlan(raw.wplan),
    labs: (Array.isArray(raw.labs) ? raw.labs.slice(0, 300) : []).map(cleanLab).filter(Boolean),
    appts: (Array.isArray(raw.appts) ? raw.appts.slice(0, 300) : []).map(cleanAppt).filter(Boolean),
    lumi: cleanLumi(raw.lumi)
  };
}
/* Lumi: questions the person chose to save (≤ 50) and, only if she turned it on, her recent questions (≤ 40). Questions only, never answers. */
function cleanLumi(raw) {
  const o = raw && typeof raw === 'object' ? raw : {};
  const one = x => { if (!x || typeof x !== 'object') return null; const q = cleanStr(x.q, 300).replace(/\s+/g, ' ').trim(); return q ? { q, d: validISO(x.d) ? x.d : '' } : null; };
  const list = a => (Array.isArray(a) ? a.slice(0, 200) : []).map(one).filter(Boolean);
  const seen = new Set(), saved = []; list(o.saved).forEach(x => { const k = x.q.toLowerCase(); if (!seen.has(k)) { seen.add(k); saved.push(x); } });
  return { saved: saved.slice(0, 50), hist: list(o.hist).slice(-40) };
}
function cleanSettings(raw, base) {
  const s = Object.assign({}, base || {});
  if (!raw || typeof raw !== 'object') return s;
  if (['auto', 'dark', 'light', 'amoled'].includes(raw.theme)) s.theme = raw.theme;
  if (ACCENTS[raw.accent]) s.accent = raw.accent;
  if (isNum(raw.textScale)) s.textScale = clamp(raw.textScale, 0.85, 1.3);
  if (raw.units && typeof raw.units === 'object') s.units = { temp: raw.units.temp === 'F' ? 'F' : 'C', weight: raw.units.weight === 'lb' ? 'lb' : 'kg', length: raw.units.length === 'in' ? 'in' : 'cm' };
  { const ml = (v, lo, hi) => { const n = Math.round(Number(v)); return v !== null && v !== '' && isFinite(n) && n >= lo && n <= hi ? n : undefined; };
    const g = ml(raw.glassMl, 50, 1000), b = ml(raw.bottleMl, 100, 3000), w = ml(raw.waterGoal, 0, 10000);
    if (g !== undefined) s.glassMl = g; if (b !== undefined) s.bottleMl = b; if (w !== undefined) s.waterGoal = w; }
  if ([0, 1, 6].includes(raw.weekStart)) s.weekStart = raw.weekStart;
  if (raw.bmiScale === 'who' || raw.bmiScale === 'asia') s.bmiScale = raw.bmiScale;
  if (COUNTRIES.includes(raw.cc)) s.cc = raw.cc;
  if (raw.lang === '' || LANGS.includes(raw.lang)) s.lang = raw.lang;
  ['haptics', 'reduceMotion', 'discreet', 'lumiKeep', 'quickExit'].forEach(k => { if (typeof raw[k] === 'boolean') s[k] = raw[k]; });
  if (raw.disguise === 'calc' || raw.disguise === 'off') s.disguise = raw.disguise;
  if (raw.safety && typeof raw.safety === 'object') s.safety = Safe.cleanSafety(raw.safety);
  if (raw.care && typeof raw.care === 'object') s.care = Care.clean(raw.care);
  if (raw.lab && typeof raw.lab === 'object') s.lab = Lab.clean(raw.lab);
  if (raw.together && typeof raw.together === 'object') s.together = Together.clean(raw.together);
  if (raw.brand && typeof raw.brand === 'object') s.brand = { name: cleanStr(raw.brand.name, 40), tagline: cleanStr(raw.brand.tagline, 80), clinic: cleanStr(raw.brand.clinic, 80) };
  if (raw.reminders && typeof raw.reminders === 'object') {
    const r = raw.reminders, b = s.reminders || {};
    s.reminders = {
      period: { on: !!(r.period && r.period.on), lead: clamp(Math.round(Number(r.period && r.period.lead) || 2), 0, 7) },
      fertile: { on: !!(r.fertile && r.fertile.on), lead: clamp(Math.round(Number(r.fertile && r.fertile.lead) || 1), 0, 7) },
      log: { on: !!(r.log && r.log.on), time: /^\d{2}:\d{2}$/.test((r.log && r.log.time) || '') ? r.log.time : '21:00' },
      pill: { on: !!(r.pill && r.pill.on), time: /^\d{2}:\d{2}$/.test((r.pill && r.pill.time) || '') ? r.pill.time : '08:00' },
      water: { on: !!(r.water && r.water.on), from: timeOk(r.water && r.water.from) || '08:00', to: timeOk(r.water && r.water.to) || '21:00', every: clamp(Math.round(Number(r.water && r.water.every) || 2), 1, 6) },
      notif: b.notif || false
    };
  }
  return s;
}

/* ---------- crypto helpers (Web Crypto; feature-detected) ---------- */
const hasSubtle = () => typeof crypto !== 'undefined' && !!crypto.subtle && typeof TextEncoder !== 'undefined';
const toB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = b => { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const toHex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
function cyrb53(str, seed) {
  let h1 = 0xdeadbeef ^ (seed || 0), h2 = 0x41c6ce57 ^ (seed || 0);
  for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
const Crypt = {
  can: hasSubtle,
  async sha256(text) { return hasSubtle() ? toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))) : 'x' + cyrb53(text).toString(16); },
  async pinHash(pin, saltB64) {
    if (!hasSubtle()) return 'x' + cyrb53(saltB64 + pin).toString(16);
    const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromB64(saltB64), iterations: 120000, hash: 'SHA-256' }, km, 256));
  },
  randSalt() { const u = new Uint8Array(16); crypto.getRandomValues(u); return toB64(u); },
  async key(pass, salt, iter) {
    const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async seal(key, saltB64, iter, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
    return { lc: 'enc1', kdf: 'PBKDF2-SHA256', iter, salt: saltB64, iv: toB64(iv), ct: toB64(ct) };
  },
  async encrypt(text, pass, iter) {
    iter = iter || 250000; const saltB64 = Crypt.randSalt();
    const key = await Crypt.key(pass, fromB64(saltB64), iter);
    return Crypt.seal(key, saltB64, iter, text);
  },
  async openKey(pkg, key) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(pkg.iv) }, key, fromB64(pkg.ct));
    return new TextDecoder().decode(pt);
  },
  validPkg(p) { return p && p.lc === 'enc1' && typeof p.salt === 'string' && typeof p.iv === 'string' && typeof p.ct === 'string' && isNum(p.iter) && p.iter >= 10000 && p.iter <= 2000000; },
  async open(pkg, pass, keyOut) {
    if (!Crypt.validPkg(pkg)) throw new Error('Not an encrypted LuminaCycle file');
    const key = await Crypt.key(pass, fromB64(pkg.salt), pkg.iter);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(pkg.iv) }, key, fromB64(pkg.ct));
    if (keyOut) keyOut.key = key;
    return new TextDecoder().decode(pt);
  }
};
