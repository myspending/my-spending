/* My Spending - offline support. Bump VERSION whenever any app file changes. */
const VERSION = '2.6.0';
// shown in the app by Check for updates: the day this version was made (filled in by the build) and what is new
const RELEASED = '2026-12-23';
const NOTES = 'New card on Home: My Card Limit. Add your bank cards by name and tap once when you withdraw. The app counts each card against the limits of your bank, shows what is left this month, and counts down to when it can withdraw again.|The limits come from the message of your bank. Change them in Settings > Bank limits.|A long Arabic note is now cut at its end, not at its start.';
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
const SUMS = {
  'index.html': 'DtKQ7Pq8PVwdSHOUix12JwoMQ3jPG8IYS0JEK6hjcdk=',
  'app.css': '1+uoRKr542h29NOiRcIxQCe9IuKEp3AAF5oeYHHqhjg=',
  'app.js': '8RCHMjXD1dTn8p9kAkvpMU628tpLuhyssCj7nOAKiZo=',
  'pdf.js': 'dqvnwo3P3vyHPFK/LYDaP3Kwny9EP0ViXM0zpmekH9w=',
  'pdfread.js': 'ROxvARAn7nd5E4a2bBSHal/CniC/BDPAfGcm//chK3I=',
  'pdfread-worker.js': 'vYiAUXiibHKduMAQeltjDLkA7AcPTYx1KaPkVTCv1B0=',
  'manifest.webmanifest': 'RdM3hlrX2PdQmBYPni9vJQqOGin9saL1evnc90dLc9A=',
  'apple-touch-icon.png': '92tlVwn8PMC1GeBppZRB6tmCBR99/TZHh1QTgPP6BNA=',
  'icon-192.png': 'mY4ZoNRz0RAMNCAxJfuXdNQAiP0yM/3goc72Zq1nQaM=',
  'icon-512.png': '3WIO6I9ITnu8YppHjiscvUs347Vl/AD+t/8N2ZucbB4=',
  'icon-maskable-512.png': 'YqJxf4wGLpTSCNRRbyj7jb7Mnw9+SGeoLYi9lAJnvk0=',
  'sign.woff2': 'wKHsMvknawy8vpki/oGRNQn1bvfyr4nvw77PDgzcphk=',
  'brand-my.woff2': 'J1neIE9I+sCIBQhCKLAvI52wLA1Eepb+pDtMPRTTdgE=',
  'brand-sp.woff2': 'uX5XhHo6ndRezAFB0SffqPk+AAvxubPoe2cA/XTIIqg=',
  'nb-hand.woff2': '/Z4pIFPuJRP05bJSlEnBS8IT4CrtplLHExiO9+uEyuI=',
  'nb-serif.woff2': 'UYKkX6EmmqEIRGDg+/t1fz6HTUhzV5xOOxQOCjhDssQ='
};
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
