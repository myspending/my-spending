/* My Spending - offline support. Bump VERSION whenever any app file changes. */
const VERSION = '2.5.0';
// shown in the app by Check for updates: the day this version was made (filled in by the build) and what is new
const RELEASED = '';
const NOTES = 'New card: My Donation. Start a period and add what you give, in any currency. The total shows with its value in USD and IQD. End a period and a new one starts; old ones stay saved.|Home now has three cards: swipe, or tap a card behind, to move between My Spending, My Ledger and My Donation. Their settings are in Settings > Cards on Home.|Safer sync: what you add on one device is kept even if another device just removed its period or book, and a wrong clock on one device cannot undo newer changes.|Security: the app runs only its own code, checks every backup file, synced copy and app file before using it, and talks only to GitHub and the rate sites.|GitHub sync stops and tells you if your backup repository ever becomes public. Erase all data now removes every leftover copy.|Expenses in Iraqi dinar are now converted at the market rate, or at your own rate if you set one.|Fixed: the rate box in Exchange rates, the Connected line in Backup and sync, and the category color dots were not drawn right.';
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
// what each file must be (SHA-256, filled in by the build). A damaged download is never installed, and a saved copy that
// something else changed (another site on the same address can reach it) is never run: it is downloaded again.
const SUMS = {};
async function right(name, res) {
  const want = SUMS[name === './' ? 'index.html' : name];
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.clone().arrayBuffer()));
  return btoa(String.fromCharCode.apply(null, sum)) === want;
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      // each file is fetched with this version in its address, so no older copy kept along the way can slip in
      .then(cache => Promise.all(FILES.map(f => fetch(new Request(f + (f.includes('?') ? '&' : '?') + 'v=' + VERSION, { cache: 'reload' }))
        .then(async res => {
          if (!res.ok || !(await right(f, res))) throw new Error('Could not download ' + f);
          return cache.put(f, res);
        }))))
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
  const url = new URL(req.url), base = new URL(self.registration.scope).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(base)) return;   // only this app's own folder
  const name = req.mode === 'navigate' ? 'index.html' : url.pathname.slice(base.length) || './';
  if (FILES.includes(name)) event.respondWith(answer(req, name));      // anything else, like update checks (sw.js), always goes to GitHub
});
async function answer(req, name) {
  const cache = await caches.open(CACHE), hit = await cache.match(name, { ignoreSearch: true });
  if (hit && await right(name, hit)) return hit;
  let res;
  try { res = await fetch(hit ? new Request(name + '?v=' + VERSION, { cache: 'reload' }) : req); }
  catch (e) {
    if (!hit || req.mode !== 'navigate') throw e;
    return new Response('<!doctype html><meta name="viewport" content="width=device-width"><p style="font:17px system-ui;padding:40px 24px">The saved copy of My Spending is damaged. Connect to the internet and open it again. Your data is safe.</p>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  // put back an app file whose saved copy went missing or was changed; nothing else is ever kept
  if (res.ok && res.type === 'basic' && await right(name, res)) await cache.put(name, res.clone());
  return res;
}
