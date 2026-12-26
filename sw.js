// Network first, so uploads to the site arrive on the next launch;
// the cached copy is used offline or when the network takes over 3 seconds.
const CACHE = 'multilente-v1';
const FILES = ['./', 'manifest.webmanifest', 'jsQR.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  // Other apps may share this origin on GitHub Pages: only remove our own caches.
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('multilente-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  const key = request.mode === 'navigate' ? './' : request;
  const network = fetch(request).then(async res => {
    if (res.ok) await cache.put(key, res.clone());
    return res;
  });
  const cached = await cache.match(key);
  if (!cached) return network;
  const timeout = new Promise(ok => setTimeout(() => ok(cached), 3000));
  return Promise.race([network.catch(() => cached), timeout]);
}

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' && url.origin === location.origin) event.respondWith(respond(event.request));
});
