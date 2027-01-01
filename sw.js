const CACHE = 'ghar-hisab-offline-v2';
const INDEX = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request(INDEX, {
      cache: 'reload'
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(keys
      .filter(key =>
        key.startsWith('ghar-hisab-offline-') &&
        key !== CACHE
      )
      .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request, {
        cache: 'no-store'
      });

      if (!response.ok) throw new Error('Network error');

      try {
        await cache.put(
          request.mode === 'navigate' ? INDEX : request,
          response.clone()
        );
      } catch (error) {}

      return response;

    } catch (error) {
      const cached = await cache.match(
        request.mode === 'navigate' ? INDEX : request
      );

      return cached || Response.error();
    }
  })());
});
