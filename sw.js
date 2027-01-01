const CACHE = 'ghar-hisab-offline-v3';
const INDEX = new URL('./index.html', self.registration.scope).href;

async function freshPage() {
  const url = new URL(INDEX);
  url.searchParams.set('_update', Date.now());
  const response = await fetch(url, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error('Network error');
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.put(INDEX, await freshPage());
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
    const navigation = request.mode === 'navigate';
    const key = navigation ? INDEX : request;

    try {
      const response = navigation
        ? await freshPage()
        : await fetch(request, {cache: 'no-store'});

      if (!response.ok) throw new Error('Network error');

      await cache.put(key, response.clone())
        .catch(() => {});

      return response;
    } catch (error) {
      return await cache.match(key) || Response.error();
    }
  })());
});
