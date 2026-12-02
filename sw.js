/* sw.js — keeps the app working offline.
 * deploy.R changes VERSION at every publication, so phones download the new files once and keep them.
 * App files: served from the phone first (opens at once, even with no or weak internet), then refreshed
 *   quietly in the background; when a file has changed the page is told, and the next opening uses it.
 * Shared songs (hira/): new list fetched when the network answers quickly, otherwise the saved copy. */
const VERSION = 'solfa-v202612021055';
const CORE = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/config.js', './js/auth.js', './js/music.js', './js/audio.js', './js/pitch.js', './js/staff.js', './js/lessons.js',
  './js/app.js', './js/practice.js', './js/transcribe.js', './js/takelaka.js'
];
const EXTRA = ['./js/vendor/jspdf.umd.min.js', './css/fonts/spectral-latin-400-normal.woff2', './css/fonts/spectral-latin-800-normal.woff2', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    // the app itself must be complete, otherwise this version is not installed and the previous one stays
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    await Promise.all(EXTRA.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { })));
    // shared songs: the list and every song in it
    try {
      const r = await fetch('./hira/index.json', { cache: 'reload' });
      if (r.ok) {
        await c.put('./hira/index.json', r.clone());
        const list = await r.json();
        await Promise.all((list || []).map(s => c.add(new Request('./hira/' + encodeURIComponent(s.file), { cache: 'reload' })).catch(() => { })));
      }
    } catch (err) { }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const old = keys.filter(k => k !== VERSION);
    // keep songs saved by an older version (they may not be on the new list yet)
    const cur = await caches.open(VERSION);
    for (const k of old) {
      const oc = await caches.open(k);
      for (const req of await oc.keys()) {
        if (req.url.includes('/hira/') && !(await cur.match(req))) await cur.put(req, await oc.match(req));
      }
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

let told = false;
async function refresh(c, req, hit) {
  try {
    const r = await fetch(req, { cache: 'no-cache' });
    if (!r.ok || r.type !== 'basic') return;
    const a = hit.headers.get('etag') || hit.headers.get('last-modified'), b = r.headers.get('etag') || r.headers.get('last-modified');
    await c.put(req, r);
    if (a && b && a !== b && !told) {           // a file changed on the site: tell the open pages once
      told = true;
      (await self.clients.matchAll()).forEach(cl => cl.postMessage({ type: 'updated' }));
    }
  } catch (err) { }
}
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // list of shared songs: network if it answers within 4 s, otherwise saved copy
  if (url.pathname.endsWith('/hira/index.json')) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const r = await timeout(fetch(req, { cache: 'no-cache' }), 4000);
        if (r.ok) { c.put('./hira/index.json', r.clone()); return r; }
      } catch (err) { }
      return (await c.match('./hira/index.json')) || new Response('[]', { headers: { 'Content-Type': 'application/json' } });
    })());
    return;
  }

  // everything else: saved copy first; if missing, network (and save it)
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: true }) ||
      (req.mode === 'navigate' ? (await c.match('./index.html')) || (await c.match('./')) : null);
    if (hit) {
      // refresh the saved copy quietly, so a new version arrives even if VERSION was not changed
      e.waitUntil(refresh(c, req, hit));
      return hit;
    }
    try {
      const r = await fetch(req);
      if (r.ok && r.type === 'basic') c.put(req, r.clone());
      return r;
    } catch (err) {
      if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
