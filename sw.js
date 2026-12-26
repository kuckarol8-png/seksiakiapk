const CACHE_PREFIX = 'seksiaki-apk-';
const CACHE_NAME = CACHE_PREFIX + 'v4';
const APP_ROOT_URL = new URL('./', self.registration.scope).href;
const APP_SHELL_URL = new URL('./index.html', self.registration.scope).href;
const MANIFEST_URL = new URL('./manifest.json', self.registration.scope).href;
const ICON_URL = new URL('./icon.svg', self.registration.scope).href;
const APP_SCRIPT_URL = new URL('./app.js', self.registration.scope).href;
const ASSETS = [APP_ROOT_URL, APP_SHELL_URL, MANIFEST_URL, ICON_URL, APP_SCRIPT_URL];
const CACHEABLE_ASSETS = new Set(ASSETS);
const OFFLINE_SHELL_MESSAGE = 'Aplikacja Seksiaki nie ma zapisanej kopii offline. Połącz się z internetem i otwórz ją raz jeszcze.';
const OFFLINE_PAGE_MESSAGE = 'Ta strona nie jest dostępna offline. Połącz się z internetem, aby ją otworzyć.';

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

  const rootPath = new URL(APP_ROOT_URL).pathname;
  const indexPath = new URL(APP_SHELL_URL).pathname;
  const isAppShell = url.pathname === rootPath || url.pathname === indexPath;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(req);
        const contentType = response.headers.get('Content-Type') || '';
        if (
          isAppShell &&
          response.ok &&
          response.type === 'basic' &&
          contentType.toLowerCase().includes('text/html')
        ) {
          try { await cache.put(APP_SHELL_URL, response.clone()); } catch {}
        }
        return response;
      } catch {
        if (isAppShell) {
          const cached = await cache.match(APP_SHELL_URL) || await cache.match(APP_ROOT_URL);
          if (cached) return cached;
          return new Response(OFFLINE_SHELL_MESSAGE, {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
        return new Response(OFFLINE_PAGE_MESSAGE, {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  if (!CACHEABLE_ASSETS.has(url.href)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    if (cached) return cached;
    const response = await fetch(req);
    if (response && response.ok && response.type === 'basic') {
      try { await cache.put(req, response.clone()); } catch {}
    }
    return response;
  })());
});
