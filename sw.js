/* LuminaCycle Pro — optional offline service worker.
   Host index.html and sw.js side by side on any static HTTPS site. The app works without this file;
   with it, the app also opens when the phone is offline.
   Strategy: same-origin GET only.
   • The app page is asked of the server first, ignoring the browser's own HTTP cache (GitHub Pages lets a
     browser keep files for 10 minutes), so a new release shows the next time the app is opened. If the phone
     is offline, the server is down, or the answer takes longer than WAIT_MS, the saved copy opens instead.
     The saved copy is replaced by every good answer, so it is always the last version that was opened.
   • Other pages on the same site (docs, notes) are left alone. Any other file: saved copy first, refreshed in the background.
   Nothing is ever sent anywhere: your cycle data lives in the browser's own storage, never in this cache. */
const VERSION = 'lcp-7';
const APP = './index.html';                                    // the one saved copy of the app page, whatever address opened it
const SCOPE = new URL('./', self.location).pathname;           // e.g. /luminacycle-pro/
const WAIT_MS = 3500;

self.addEventListener('install', e => {
  // 'reload' skips the HTTP cache, so a release is saved as it really is, not as a stale 10-minute-old copy
  e.waitUntil(
    caches.open(VERSION)
      .then(c => fetch(new Request('./', { cache: 'reload' })).then(res => (res && res.ok ? c.put(APP, res) : null)))
      .catch(() => { /* first visit may be offline */ })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('lcp-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;            // never touch cross-origin requests
  const nav = r.mode === 'navigate';
  if (nav && u.pathname !== SCOPE && u.pathname !== SCOPE + 'index.html') return;   // another page of the site, not the app
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(nav ? APP : r);
    // 'no-cache' = ask the server even if the browser thinks its copy is still fresh (a 304 keeps this cheap)
    const req = nav ? new Request(r.url, { cache: 'no-cache', redirect: 'manual' }) : new Request(r, { cache: 'no-cache' });
    const net = fetch(req).then(res => { if (res && res.ok && res.type === 'basic') cache.put(nav ? APP : r, res.clone()); return res; }).catch(() => null);
    if (!hit) return (await net) || new Response('You are offline and this page has not been saved yet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (!nav) { e.waitUntil(net); return hit; }
    let timer; const slow = new Promise(res => { timer = setTimeout(() => res(null), WAIT_MS); });
    const fresh = await Promise.race([net, slow]); clearTimeout(timer);
    if (fresh && (fresh.ok || fresh.type === 'opaqueredirect')) return fresh;
    e.waitUntil(net);                                          // slow, offline or server error: open the saved copy, keep refreshing it
    return hit;
  })());
});
