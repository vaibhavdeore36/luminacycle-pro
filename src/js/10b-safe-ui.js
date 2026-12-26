/* =====================================================================
   10b · SAFE SPACE SCREENS — calculator disguise, decoy PIN, quick exit, safety card
   For women who cannot be open about this app at home. Works offline; contacts never leave this phone
   unless she taps "send" herself (an ordinary text message written by her phone's own messaging app).
   ===================================================================== */
const refreshSheet = () => { const s = Sheet.top(); if (s && s.refresh) s.refresh(); };

/* helplines checked against official pages in Dec 2026 (the number is only shown if a government page lists it) */
const SAFE_HELP = {
  IN: { em: ['112', 'Emergency: police, ambulance, fire'], lines: [{ n: '181', d: '181', l: 'Women Helpline, free, 24 hours' }], tip: '',
    src: [{ l: 'PIB · India’s Commitment to Women’s Safety (Women Helpline 181, emergency 112)', u: 'https://pib.gov.in/PressReleasePage.aspx?PRID=2116557' }, { l: 'myScheme · Women Helpline 181', u: 'https://www.myscheme.gov.in/schemes/whl-181' }] },
  GB: { em: ['999', 'Emergency services'], lines: [{ n: '08082000247', d: '0808 2000 247', l: 'National Domestic Abuse Helpline, free, 24 hours' }], tip: 'If you cannot speak when you call 999 from a mobile, press 55 and the call is passed to the police.',
    src: [{ l: 'GOV.UK · Domestic abuse: how to get help', u: 'https://www.gov.uk/guidance/domestic-abuse-how-to-get-help' }] },
  US: { em: ['911', 'Emergency services'], lines: [{ n: '18007997233', d: '1-800-799-7233', l: 'National Domestic Violence Hotline, 24/7 (or text START to 88788)' }], tip: '',
    src: [{ l: 'ACF · The National Domestic Violence Hotline', u: 'https://acf.gov/fysb/ndvh' }, { l: 'ACF · Hotlines and helplines (text START to 88788)', u: 'https://acf.gov/programs-services/acf-hotlines-helplines' }] },
  ZZ: { em: ['', 'your local emergency number'], lines: [], tip: '', src: [] }
};

/* ---------- the "Safe space" block inside Privacy & security ---------- */
function safeHTML() {
  const S = Store.settings, L = S.lock;
  if (Store.decoy) return '';                                   /* the decoy never shows these controls */
  const pinOk = L.on && !Store.vaultOn, why = Store.vaultOn ? 'Not available with passphrase encryption yet.' : 'Turn on PIN lock first.';
  const row = (icon, color, title, sub, btns) => `<div class="li"><span class="li-i ${color}">${ic(icon, 19)}</span><span class="li-t"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${btns || ''}</div>`;
  const calc = S.disguise === 'calc';
  return `<section class="card list" id="safe-space"><div class="li" style="display:block"><b>Safe space</b><div class="tiny muted mt4">For when it is not safe to be seen using this app. It all works offline and nothing is sent anywhere.</div></div>
    ${row('calc', 'violet', 'Disguise as a calculator', !pinOk ? why : calc ? 'On: the app opens as a calculator. Type your PIN, then =' : 'The app opens as a working calculator; your PIN and = open it', pinOk ? (calc ? '<button class="btn sm ghost" data-a="disguiseOff">Turn off</button>' : '<button class="btn sm primary" data-a="disguiseOn">Turn on</button>') : '')}
    ${row('users', 'amber', 'Decoy PIN', !pinOk ? why : L.dHash ? 'Set: a second PIN that opens a harmless, made-up tracker' : 'A second PIN for when you are forced to open the app. It shows a harmless, made-up tracker', pinOk ? (L.dHash ? '<button class="btn sm" data-a="decoySet">Change</button><button class="btn sm ghost" data-a="decoyOff">Remove</button>' : '<button class="btn sm primary" data-a="decoySet">Set</button>') : '')}
    ${pinOk ? swRow('quickExit', 'Quick-exit button', 'A small calculator button on every screen. Double-tapping the app name does the same', S.quickExit, 'calc', 'blue') : row('calc', 'blue', 'Quick-exit button', why, '')}
    <button class="li" data-a="openSafety"><span class="li-i green">${ic('heart', 19)}</span><span class="li-t"><b>My safety card</b><small>Helplines, trusted contacts and a one-tap help message</small></span>${ic('chevR', 18)}</button></section>`;
}

A.disguiseOn = async () => {
  const L = Store.settings.lock; if (!L.on || Store.vaultOn || Store.decoy) return;
  const ok = await confirmDlg('Disguise as a calculator?', 'The app will open as a working calculator. To open LuminaCycle, type your PIN and press <b>=</b>.<br><br>If you forget your PIN, press and hold the number on the calculator for 2 seconds.<br><br>To change the icon and name on your home screen, remove the app from your home screen and add it again after this.', 'Turn on');
  if (!ok) return; Store.setSettings({ disguise: 'calc' }); toast('Calculator disguise is on', { kind: 'ok' }); refreshSheet();
};
A.disguiseOff = () => { Store.setSettings({ disguise: 'off' }); toast('Calculator disguise is off'); refreshSheet(); };

A.decoySet = async () => {
  const L = Store.settings.lock; if (!L.on || Store.vaultOn || Store.decoy) return;
  if (!(await checkPin(L.dHash ? 'Change decoy PIN' : 'Set a decoy PIN'))) return;
  const pat = new RegExp('^\\d{' + L.len + '}$');
  const v = await dialog({
    title: L.dHash ? 'Change decoy PIN' : 'Set a decoy PIN', ok: 'Save decoy PIN',
    text: `If someone makes you open the app, enter this PIN instead. It opens a normal-looking tracker with made-up periods, and your real data stays hidden and untouched. Use exactly ${L.len} digits, different from your real PIN. To get back to your real data, close the app, open it again and enter your real PIN.`,
    fields: [{ id: 'a', label: `Decoy PIN (${L.len} digits)`, type: 'password', mode: 'numeric', max: L.len, ph: '••••' }, { id: 'b', label: 'Repeat decoy PIN', type: 'password', mode: 'numeric', max: L.len, ph: '••••' }],
    validate: async x => !pat.test(x.a) ? `Use exactly ${L.len} digits.` : x.a !== x.b ? 'The two PINs don’t match.' : (await Crypt.pinHash(x.a, L.salt)) === L.hash ? 'The decoy PIN must be different from your real PIN.' : ''
  });
  if (!v) return;
  const dSalt = Crypt.randSalt(), dHash = await Crypt.pinHash(v.a, dSalt);
  Store.setSettings({ lock: Object.assign({}, Store.settings.lock, { dSalt, dHash }) }); toast('Decoy PIN saved', { kind: 'ok' }); refreshSheet();
};
A.decoyOff = async () => {
  if (Store.decoy || !(await checkPin('Remove decoy PIN'))) return;
  Store.setSettings({ lock: Object.assign({}, Store.settings.lock, { dSalt: '', dHash: '' }) }); Store.dropDecoy(); toast('Decoy PIN removed'); refreshSheet();
};

/* quick exit: tapping the app name twice quickly hides the app at once (the button itself is #qx) */
let lastBrandTap = 0;
document.addEventListener('click', e => {
  if (!Store.db || Lock.locked || !Store.settings.quickExit || !Store.settings.lock.on || Store.vaultOn) return;
  if (!e.target.closest || !e.target.closest('.brand')) return;
  const t = Date.now(); if (t - lastBrandTap < 450) { lastBrandTap = 0; lockNow(); } else lastBrandTap = t;
});

/* ---------- My safety card ---------- */
A.openSafety = () => Sheet.open({ cls: 'tall', title: 'My safety card', render: safetyHTML });
function safetyHTML() {
  const S = Store.settings, sf = S.safety, H = SAFE_HELP[Locale.cc()] || SAFE_HELP.ZZ, hide = S.lock.on ? 'lockNow' : 'shieldNow';
  const tel = (n, d, l) => `<a class="btn sm primary" href="${esc(Safe.telLink(n))}" data-n="${esc(Safe.phoneClean(n))}">Call ${esc(d)}</a><span class="tiny muted" style="margin-left:8px">${esc(l)}</span>`;
  const contacts = sf.contacts.map((c, i) => `<div class="li" style="display:block"><div class="row sp"><div><b>${esc(c.n)}</b><div class="tiny muted">${esc(c.p)}</div></div><span class="row"><button class="btn sm ghost" data-a="safeEdit" data-i="${i}">Edit</button><button class="btn sm ghost" data-a="safeDel" data-i="${i}" aria-label="Remove ${esc(c.n)}">${ic('trash', 16)}</button></span></div>
    <div class="btns mt8"><a class="btn sm primary" href="${esc(Safe.telLink(c.p))}">Call</a><button class="btn sm" data-a="safeSend" data-i="${i}" data-loc="0">Send help message</button><button class="btn sm" data-a="safeSend" data-i="${i}" data-loc="1">Send with my location</button></div></div>`).join('');
  return `<div class="note warn">${ic('alert', 18)}<div><b>If you are in danger now</b>, call the emergency number. ${H.em[0] ? `<div class="mt8">${tel(H.em[0], H.em[0], H.em[1])}</div>` : `Call ${esc(H.em[1])}.`}</div></div>
    ${H.lines.length ? `<section class="card pad"><h3>Helplines</h3>${H.lines.map(x => `<div class="mt8">${tel(x.n, x.d, x.l)}</div>`).join('')}${H.tip ? `<p class="tiny muted mt8">${esc(H.tip)}</p>` : ''}</section>` : `<section class="card pad"><h3>Helplines</h3><p class="muted sm mt8">Look up your country’s domestic-abuse helpline and save it as a trusted contact below.</p></section>`}
    <section class="card list"><div class="li" style="display:block"><div class="row sp"><b>Trusted contacts (${sf.contacts.length} of 3)</b>${sf.contacts.length < 3 ? '<button class="btn sm primary" data-a="safeAdd">Add</button>' : ''}</div><div class="tiny muted mt4">Saved only on this phone and not included in backups. Sending opens your own messaging app; nothing is sent until you press send there.</div></div>${contacts}</section>
    <section class="card pad"><div class="row sp"><div><b>Help message</b><div class="sm mt4" id="sf-msg">${esc(Safe.helpText(sf.msg, ''))}</div></div><button class="btn sm" data-a="safeMsg">Edit</button></div><p class="tiny muted mt8">“Send with my location” asks your phone for your position only at that moment and adds a map link to the message. It is never stored.</p></section>
    <button class="btn block" data-a="${hide}">${ic('eyeOff', 17)} Hide the app now</button>
    ${H.src.length ? `<section class="card pad"><h3>Sources</h3><ul class="tips mt8">${H.src.map(x => `<li><span>🔗</span><span>${esc(x.l)}</span></li>`).join('')}</ul></section>` : ''}`;
}
const safeSave = patch => { const sf = Store.settings.safety; Store.setSettings({ safety: Safe.cleanSafety(Object.assign({}, sf, patch)) }); refreshSheet(); };
const contactFields = c => [{ id: 'n', label: 'Name', max: 30, value: c ? c.n : '', ph: 'For example: Sister' }, { id: 'p', label: 'Phone number', type: 'tel', mode: 'tel', max: 24, value: c ? c.p : '', ph: '+91 …' }];
const contactCheck = x => !x.n.trim() ? 'Enter a name.' : !Safe.phoneOk(x.p) ? 'Enter a valid phone number (digits, with + for the country code).' : '';
A.safeAdd = async () => {
  const sf = Store.settings.safety; if (sf.contacts.length >= 3) { toast('You can save up to 3 contacts.'); return; }
  const v = await dialog({ title: 'Add a trusted contact', ok: 'Save', fields: contactFields(), validate: contactCheck }); if (!v) return;
  safeSave({ contacts: sf.contacts.concat([{ n: v.n, p: v.p }]) }); toast('Contact saved', { kind: 'ok' });
};
A.safeEdit = async el => {
  const sf = Store.settings.safety, i = +el.dataset.i, c = sf.contacts[i]; if (!c) return;
  const v = await dialog({ title: 'Edit contact', ok: 'Save', fields: contactFields(c), validate: contactCheck }); if (!v) return;
  safeSave({ contacts: sf.contacts.map((x, j) => j === i ? { n: v.n, p: v.p } : x) });
};
A.safeDel = async el => {
  const sf = Store.settings.safety, i = +el.dataset.i, c = sf.contacts[i]; if (!c) return;
  if (!(await confirmDlg('Remove ' + c.n + '?', 'This contact is deleted from this phone.', 'Remove', true))) return;
  safeSave({ contacts: sf.contacts.filter((x, j) => j !== i) });
};
A.safeMsg = async () => {
  const sf = Store.settings.safety;
  const v = await dialog({ title: 'Help message', ok: 'Save', text: 'The words that are filled in when you send a help message. Keep it short.', fields: [{ id: 'm', label: 'Message', max: 200, value: sf.msg || Safe.DEFAULT_MSG }] }); if (!v) return;
  safeSave({ msg: v.m.trim() === Safe.DEFAULT_MSG ? '' : v.m });
};
const nav = u => { if (window.__LC && window.__LC.nav) window.__LC.nav(u); else location.href = u; };      /* __LC exists only in the test build */
A.safeSend = el => {
  const sf = Store.settings.safety, c = sf.contacts[+el.dataset.i]; if (!c) return;
  const go = link => nav(Safe.smsLink(c.p, Safe.helpText(sf.msg, link)));
  if (el.dataset.loc === '1' && navigator.geolocation) {
    toast('Finding your location…', { ms: 3000 });
    navigator.geolocation.getCurrentPosition(pos => go(Safe.mapLink(pos.coords.latitude, pos.coords.longitude)), () => { toast('Could not get your location, so the message goes without it.', { ms: 4000 }); go(''); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
  } else go('');
};
