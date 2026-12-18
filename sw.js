/* My Spending - offline support. Bump VERSION whenever any app file changes. */
const VERSION = '2.4.1';
// shown in the app by Check for updates: the day this version was made (filled in by the build) and what is new
const RELEASED = '2026-12-18';
const NOTES = 'Ledger card colors: the amount is black on Lime (white on dark cards) when you will get back, and red when you will give back.|Each person page shows the amount in US dollars, Iraqi dinars and Egyptian pounds.|End a book from its page: it moves to Ended under your books and is no longer counted in your totals. Nothing is deleted, and you can reopen it.';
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
  'sign.woff2',
  'brand-my.woff2',
  'brand-sp.woff2', 'nb-hand.woff2', 'nb-serif.woff2'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // each file is fetched with this version in its address, so no older copy kept along the way can slip in
      .then(cache => Promise.all(FILES.map(f => fetch(new Request(f + (f.includes('?') ? '&' : '?') + 'v=' + VERSION, { cache: 'reload' }))
        .then(res => { if (!res.ok) throw new Error('Could not download ' + f); return cache.put(f, res); }))))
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

// the app asks which version is running here
self.addEventListener('message', event => {
  if (event.data === 'version' && event.ports && event.ports[0]) event.ports[0].postMessage(VERSION);
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;   // update checks always go to GitHub, never to a saved copy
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
