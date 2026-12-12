self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assetPaths.map(path => new Request(path, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const previous = names.filter(name => name.startsWith(cachePrefix) && name !== cacheName);
    await Promise.all(previous.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' && (url.pathname === '/index.html' || !assetPaths.includes(url.pathname))) {
    event.respondWith(servePage(request));
  } else if (assetPaths.includes(url.pathname)) {
    event.respondWith(fromCache(url.pathname, request));
  }
});

async function servePage(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response.ok || response.status < 500) return response;
  } catch {
  }
  return fromCache('/index.html', request);
}

async function fromCache(path, request) {
  const cache = await caches.open(cacheName);
  return await cache.match(path) ?? fetch(request);
}

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const path = event.notification.data?.path;
  const destination = typeof path === 'string' && /^\/walks\/[a-z0-9-]+$/.test(path) ? path : '/favorites';
  const url = new URL(destination, self.location.origin).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const exact = windows.find(client => client.url === url);
    if (exact) {
      await exact.focus();
      return;
    }
    const current = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (current) {
      try {
        const navigated = await current.navigate(url);
        if (navigated) {
          await navigated.focus();
          return;
        }
      } catch {
      }
    }
    await self.clients.openWindow(url);
  })());
});
