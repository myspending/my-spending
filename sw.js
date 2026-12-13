/* My Spending - offline support. Bump VERSION whenever any app file changes. */
const VERSION = '2.2.0';
const CACHE = 'my-spending-' + VERSION;
const FILES = [
  './',
  'index.html',
  'app.css',
  'app.js',
  'pdf.js',
  'pdfread.js',
  'pdfread-worker.js',
  'manifest.webmanifest',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'sign.woff2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('my-spending-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE)
        .then(cache => cache.match('index.html'))
        .then(hit => hit || fetch(req))
    );
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
        // keep a copy of anything else from this site, so it also works offline next time
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }))
    )
  );
});
