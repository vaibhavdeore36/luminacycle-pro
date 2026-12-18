/* LuminaCycle Pro — optional offline service worker.
   Host index.html and sw.js side by side on any static HTTPS site. The app works without this file;
   with it, the app opens instantly and fully offline after the first visit.
   Strategy: same-origin GET only, cached copy first, refreshed in the background (stale-while-revalidate).
   Nothing is ever sent anywhere: your cycle data lives in the browser's own storage, never in this cache. */
const VERSION = 'lcp-4d';
const SHELL = ['./', './index.html'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).catch(() => { /* first visit may be offline-less */ }).then(() => self.skipWaiting()));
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
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const nav = r.mode === 'navigate';
    const hit = (await cache.match(r, { ignoreSearch: nav })) || (nav ? ((await cache.match('./index.html')) || (await cache.match('./'))) : null);
    const net = fetch(r).then(res => { if (res && res.ok && res.type === 'basic') cache.put(nav ? './index.html' : r, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('You are offline and this page has not been saved yet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
