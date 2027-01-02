const nameV = 'ghar-hisab-offline-v6';
const scope = self.registration.scope;
const indexURL = new URL('index.html', scope).href;
const sdk = 'https://www.gstatic.com/firebasejs/11.10.0/';

const assets = [
  'icon-192.png',
  'icon-180.png',
  'icon-512.png',
  'manifest.json'
].map(file => new URL(file, scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(nameV);

    const files = [
      indexURL,
      ...['app', 'auth', 'firestore', 'messaging']
        .map(x => sdk + 'firebase-' + x + '.js')
    ];

    await cache.addAll(files.map(url =>
      new Request(url, {
        cache: 'reload',
        mode: 'cors'
      })
    ));

    await Promise.allSettled(
      assets.map(url =>
        cache.add(new Request(url, {
          cache: 'reload'
        }))
      )
    );

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();

    for (const key of await caches.keys()) {
      if (
        key.startsWith('ghar-hisab-offline-') &&
        key !== nameV
      ) {
        await caches.delete(key);
      }
    }
  })());
});

self.addEventListener('fetch', event => {
  const r = event.request;

  if (r.method !== 'GET') return;

  const url = new URL(r.url);
  url.search = '';
  url.hash = '';

  if (
    r.url.startsWith(sdk) ||
    assets.includes(url.href)
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(nameV);
      const key = r.url.startsWith(sdk)
        ? r.url : url.href;

      const hit = await cache.match(key);
      if (hit) return hit;

      const res = await fetch(r);
      if (res.ok) {
        await cache.put(key, res.clone());
      }
      return res;
    })());
    return;
  }

  if (
    r.mode !== 'navigate' ||
    ![indexURL, scope].includes(url.href)
  ) return;

  event.respondWith((async () => {
    const cache = await caches.open(nameV);

    try {
      const res = await fetch(r, {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000)
      });

      if (
        res.ok &&
        !res.redirected &&
        res.headers.get('content-type')
          ?.includes('text/html')
      ) {
        await cache.put(indexURL, res.clone());
        return res;
      }

      return (await cache.match(indexURL)) || res;
    } catch {
      return (await cache.match(indexURL)) ||
        Response.error();
    }
  })());
});
