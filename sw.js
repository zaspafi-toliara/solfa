/* sw.js — keeps the app working offline. Change VERSION after every update so phones get the new files. */
const VERSION = 'solfa-v3';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/config.js', './js/auth.js', './js/music.js', './js/audio.js', './js/pitch.js', './js/staff.js', './js/lessons.js',
  './js/app.js', './js/practice.js', './js/transcribe.js', './js/takelaka.js', './js/vendor/jspdf.umd.min.js',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Network first (to get updates), cache as fallback when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
