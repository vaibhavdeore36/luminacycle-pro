/* =====================================================================
   02s · SAFE SPACE (pure: no DOM, no network, no storage)
   · Calc — a real calculator. When only digits were typed and "=" is pressed it reports them (state.unlock) so the
            lock screen can test them as a PIN; in every other case "=" simply calculates.
   · Safe — the decoy profile for the decoy PIN, checks for trusted contacts, call / SMS links, the help message.
   For women who cannot be open about this app at home. Contacts live only in this browser's settings.
   ===================================================================== */
const Calc = (() => {
  const MAXD = 12, OPS = ['+', '−', '×', '÷'];
  const KEYS = [['C', '±', '%', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'], ['1', '2', '3', '+'], ['⌫', '0', '.', '=']];
  const init = () => ({ acc: null, op: null, cur: '0', raw: '', pin: false, fresh: true, err: false, unlock: '' });
  const bad = () => Object.assign(init(), { err: true, cur: 'Error' });
  const fmt = x => { if (!isFinite(x)) return 'Error'; const s = String(+x.toPrecision(12)); return /e/i.test(s) ? Number(x).toExponential(6).replace(/\.?0+e/, 'e') : s; };
  const calc = (a, op, b) => op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? (b === 0 ? NaN : a / b) : b;

  /* one key press → the next state (the previous state is never changed) */
  function press(prev, k) {
    let s = Object.assign({}, prev || init(), { unlock: '' });
    if (s.err) { if (k === 'C') return init(); s = init(); }
    if (/^\d$/.test(k)) {
      if (s.fresh) { s.cur = k; s.raw = k; s.pin = s.op === null && s.acc === null; s.fresh = false; }
      else if (s.cur.replace(/[-.]/g, '').length < MAXD) { s.cur = s.cur === '0' ? k : s.cur === '-0' ? '-' + k : s.cur + k; s.raw = s.pin ? s.raw + k : ''; }
      return s;
    }
    if (k === 'C') return init();
    if (k === '.') { if (s.fresh) { s.cur = '0.'; s.fresh = false; } else if (!s.cur.includes('.')) s.cur += '.'; s.pin = false; s.raw = ''; return s; }
    if (k === '⌫') { if (s.fresh) return s; s.cur = s.cur.slice(0, -1); if (s.cur === '' || s.cur === '-') s.cur = '0'; s.raw = s.pin ? s.raw.slice(0, -1) : ''; return s; }
    if (k === '±') { if (s.cur !== '0' && s.cur !== '0.') s.cur = s.cur[0] === '-' ? s.cur.slice(1) : '-' + s.cur; s.pin = false; s.raw = ''; return s; }
    if (k === '%') { const v = parseFloat(s.cur); s.cur = fmt(s.acc !== null && (s.op === '+' || s.op === '−') ? s.acc * v / 100 : v / 100); s.fresh = true; s.pin = false; s.raw = ''; return s; }
    if (OPS.includes(k)) {
      const v = parseFloat(s.cur);
      if (s.acc !== null && s.op && !s.fresh) { const r = calc(s.acc, s.op, v); if (!isFinite(r)) return bad(); s.acc = r; s.cur = fmt(r); }
      else if (s.acc === null || !s.op) s.acc = v;
      s.op = k; s.fresh = true; s.pin = false; s.raw = ''; return s;
    }
    if (k === '=') {
      if (s.op === null && s.acc === null && s.pin && s.raw) { const u = s.raw; s.fresh = true; s.pin = false; s.raw = ''; s.unlock = u; return s; }
      if (s.op !== null && s.acc !== null) { const r = calc(s.acc, s.op, parseFloat(s.cur)); if (!isFinite(r)) return bad(); s.cur = fmt(r); }
      s.acc = null; s.op = null; s.fresh = true; s.pin = false; s.raw = ''; return s;
    }
    return s;
  }
  const shown = s => s.err ? 'Error' : (s.cur.length > 14 ? fmt(parseFloat(s.cur)) : s.cur);
  const trail = s => s.acc !== null && s.op ? fmt(s.acc) + ' ' + s.op : '';
  return { init, press, shown, trail, KEYS };
})();

const Safe = (() => {
  const DEFAULT_MSG = 'I need help. Please call me or come to me as soon as you can.';
  const phoneClean = s => { const t = String(s == null ? '' : s).trim(); return (t[0] === '+' ? '+' : '') + t.replace(/\D/g, ''); };
  const phoneOk = s => /^\+?\d{5,15}$/.test(phoneClean(s));
  const telLink = p => 'tel:' + phoneClean(p);
  const smsLink = (p, body) => 'sms:' + phoneClean(p) + '?&body=' + encodeURIComponent(body || '');
  const mapLink = (lat, lon) => isNum(lat) && isNum(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? 'https://maps.google.com/?q=' + lat.toFixed(5) + ',' + lon.toFixed(5) : '';
  const helpText = (msg, link) => (String(msg || '').trim() || DEFAULT_MSG) + (link ? ' My location: ' + link : '');
  const cleanContacts = a => (Array.isArray(a) ? a : []).slice(0, 20).map(c => c && typeof c === 'object' ? { n: cleanStr(c.n, 30).trim(), p: phoneClean(cleanStr(c.p, 24)) } : null).filter(c => c && c.n && phoneOk(c.p)).slice(0, 3);
  const cleanSafety = raw => { const r = raw && typeof raw === 'object' ? raw : {}; return { contacts: cleanContacts(r.contacts), msg: cleanStr(r.msg, 200).trim() }; };

  /* A plain, believable tracker for the decoy PIN: six regular periods, a few everyday symptoms and nothing
     sensitive (no sex, medicines, tests or conditions). todayN = day number of today; seed makes it repeatable. */
  function decoyDays(todayN, seed) {
    let x = (seed >>> 0) || 1; const rnd = () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
    const cyc = 28 + Math.floor(rnd() * 3), days = {}, starts = [], flow = [3, 4, 3, 2, 1];
    let st = todayN - (4 + Math.floor(rnd() * 14));
    for (let i = 0; i < 6; i++) { starts.push(st); st -= cyc + Math.floor(rnd() * 3) - 1; }
    starts.forEach(s0 => {
      const len = 4 + Math.floor(rnd() * 2);
      for (let d = 0; d < len; d++) {
        if (s0 + d > todayN) break;
        const o = { flow: flow[d] || 1 };
        if (d <= 1 && rnd() < 0.7) o.sym = { cramps: 1 + Math.floor(rnd() * 2) };
        if (d === 0 && rnd() < 0.5) o.moods = ['tired'];
        days[isoOf(s0 + d)] = o;
      }
    });
    return { days, cycleLen: cyc, periodLen: 5 };
  }
  return { DEFAULT_MSG, phoneClean, phoneOk, telLink, smsLink, mapLink, helpText, cleanContacts, cleanSafety, decoyDays };
})();
