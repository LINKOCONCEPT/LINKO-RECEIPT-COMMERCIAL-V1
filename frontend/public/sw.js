/* LINKO RECEIPT service worker v12.
   - Cache public assets (safe).
   - NEVER cache API responses or user data.
   - For authenticated page navigations: network-first, and if offline, return a
     neutral offline shell so the app can still boot its local cached UI.
   - Real authentication & data still require valid token + backend; the shell
     only allows opening the UI offline.
*/
const CACHE_PREFIX = 'linko-receipt-';
const CACHE_NAME = `${CACHE_PREFIX}public-assets-v12`;
const SHELL_CACHE = `${CACHE_PREFIX}app-shell-v12`;

const PUBLIC_ASSETS = [
  '/offline.html',
  '/manifest.webmanifest',
  '/linkoconcept-master-logo.webp',
  '/linko-icon-192.png',
  '/linko-icon-512.png',
  '/apple-touch-icon.png'
];

// Pages we allow to cache their navigation response (HTML shell only)
const SHELL_ROUTES = ['/', '/login', '/receipt', '/admin'];

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(PUBLIC_ASSETS.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (response.ok) await cache.put(path, response);
      } catch {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME && key !== SHELL_CACHE)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Never cache API responses or Next.js data fetches
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/data/')) return;

  const isPublicAsset =
    url.pathname.startsWith('/_next/static/') || PUBLIC_ASSETS.includes(url.pathname);

  if (isPublicAsset) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) {
        if (url.pathname.startsWith('/_next/static/')) {
          fetch(request).then(r => { if (r.ok) cache.put(request, r.clone()); }).catch(() => {});
        }
        return cached;
      }
      try {
        const fresh = await fetch(request);
        if (fresh.ok && url.pathname.startsWith('/_next/static/')) {
          await cache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return Response.error();
      }
    })());
    return;
  }

  // Page navigations
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      try {
        // Network-first (fresh HTML when online)
        const fresh = await fetch(request, { cache: 'no-store' });
        if (fresh.ok && SHELL_ROUTES.includes(url.pathname)) {
          await shellCache.put(url.pathname, fresh.clone());
        }
        return fresh;
      } catch {
        // Offline: try cached HTML shell for this exact route
        const cachedShell = await shellCache.match(url.pathname);
        if (cachedShell) return cachedShell;
        // Fallback to a neutral offline page
        const publicCache = await caches.open(CACHE_NAME);
        return (await publicCache.match('/offline.html')) || new Response('You are offline. Reconnect to use LINKO RECEIPT.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
  }
});