// Down – Service Worker: App offline verfügbar machen
const VERSION = 'down-v4.7.0';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/figure.css', 'fonts/oswald.woff2', 'fonts/anton.woff2',
  'js/app.js', 'js/android.js', 'js/store.js', 'js/util.js', 'js/nav.js', 'js/exercises.js', 'js/stats.js', 'js/charts.js',
  'js/timer.js', 'js/workout.js', 'js/editor.js', 'js/picker.js', 'js/share.js', 'js/views.js', 'js/bg.js', 'js/anatomy.js', 'js/moves.js', 'js/goals.js', 'js/theme.js', 'js/exdb.js', 'js/athlete.js', 'js/friends.js', 'js/config.js', 'js/cloud.js', 'js/sync.js', 'js/photos.js', 'js/posts.js', 'js/cover.js', 'js/logo.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Stale-while-revalidate: sofort aus dem Cache, im Hintergrund aktualisieren
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Downloads (Android-App) nie in den Offline-Speicher legen
  if (new URL(req.url).pathname.includes('/download/')) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    const res = await net;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
    return Response.error();
  })());
});
