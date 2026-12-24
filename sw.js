// LITE Tracker service worker: works offline with the last data seen, always tries the network first for data.
const VERSION = 'lite-v4-14';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'assets/css/main.css', 'assets/icon.svg', 'assets/icons/icon-192.png',
  'assets/js/app.js', 'assets/js/core.js', 'assets/js/overlays.js',
  ...['home', 'members', 'todo', 'calendar', 'videos', 'social', 'guides', 'support', 'voting', 'status', 'streaming', 'album', 'carousel', 'hub'].map(v => `assets/js/views/${v}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/admin/')) return;
  const networkFirst = e.request.mode === 'navigate' || url.pathname.includes('/data/') || url.pathname.endsWith('.ics');
  if (networkFirst) {
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(e.request).then(hit => { const net = fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => hit); return hit || net; }));
  }
});
