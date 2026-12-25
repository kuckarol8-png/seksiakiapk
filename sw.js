const CACHE_PREFIX = 'seksiaki-apk-';
const CACHE_NAME = CACHE_PREFIX + 'v2';
const APP_ROOT_URL = new URL('./', self.registration.scope).href;
const APP_SHELL_URL = new URL('./index.html', self.registration.scope).href;
const MANIFEST_URL = new URL('./manifest.json', self.registration.scope).href;
const ICON_URL = new URL('./icon.svg', self.registration.scope).href;
const ASSETS = [APP_ROOT_URL, APP_SHELL_URL, MANIFEST_URL, ICON_URL];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isAppNavigation =
    req.mode === 'navigate' ||
    url.href === APP_ROOT_URL ||
    url.href === APP_SHELL_URL;

  if (isAppNavigation) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(req);
        if (response && response.ok && response.type === 'basic') {
          await cache.put(APP_SHELL_URL, response.clone());
        }
        return response;
      } catch {
        const cached = await cache.match(APP_SHELL_URL) || await cache.match(APP_ROOT_URL);
        if (cached) return cached;

        return new Response(
          'Aplikacja Seksiaki nie ma zapisanej kopii offline. Połącz się z internetem i otwórz ją raz jeszcze.',
          { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    if (cached) return cached;

    const response = await fetch(req);
    if (response && response.ok && response.type === 'basic') {
      await cache.put(req, response.clone());
    }
    return response;
  })());
});
