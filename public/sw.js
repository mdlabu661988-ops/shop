// Shop Management System - Workbox Service Worker
importScripts('https://storage.googleapis.com/workbox-cdn/releases/7.0.0/workbox-sw.js');

const CACHE_NAME_PREFIX = 'deshishop';
const VERSION = '__APP_BUILD_VERSION__';

if (workbox) {
  workbox.setConfig({ debug: false });

  // Pre-cache vital offline shell assets
  const CORE_ASSETS = [
    '/',
    '/index.html',
    '/offline.html',
    '/manifest.json',
    '/logo.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-maskable-512x512.png',
    '/apple-touch-icon.png'
  ];

  // Install & immediately take over without losing user data (localStorage/SQLite untouched)
  self.addEventListener('install', (event) => {
    event.waitUntil(
      caches.open(`${CACHE_NAME_PREFIX}-core-${VERSION}`).then((cache) => {
        return cache.addAll(CORE_ASSETS);
      })
    );
    self.skipWaiting();
  });

  // Activate, clean only obsolete static caches, claim clients, and notify open Web APK windows
  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches.keys().then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key.startsWith(CACHE_NAME_PREFIX) && !key.includes(VERSION)) {
              return caches.delete(key);
            }
          })
        );
      }).then(() => self.clients.claim())
        .then(async () => {
          const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          for (const client of allClients) {
            client.postMessage({ type: 'SW_ACTIVATED', version: VERSION });
          }
        })
    );
  });

  // 0. Live app version check must always bypass cache
  workbox.routing.registerRoute(
    ({ url }) => url.pathname === '/api/app-version',
    new workbox.strategies.NetworkOnly()
  );

  // 1. Navigation / Document Routes: NetworkFirst so installed APKs get latest index.html immediately
  workbox.routing.registerRoute(
    ({ request }) => request.mode === 'navigate',
    new workbox.strategies.NetworkFirst({
      cacheName: `${CACHE_NAME_PREFIX}-pages-${VERSION}`,
      networkTimeoutSeconds: 3,
      plugins: [
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 25,
          maxAgeSeconds: 30 * 24 * 60 * 60,
        }),
      ],
    })
  );

  // 2. Static Scripts, Stylesheets & Web Workers: NetworkFirst so UI/code updates apply immediately when online
  workbox.routing.registerRoute(
    ({ request, url }) =>
      request.destination === 'style' ||
      request.destination === 'script' ||
      request.destination === 'worker' ||
      url.pathname.endsWith('.js') ||
      url.pathname.endsWith('.css') ||
      url.pathname.endsWith('.tsx') ||
      url.pathname.endsWith('.ts'),
    new workbox.strategies.NetworkFirst({
      cacheName: `${CACHE_NAME_PREFIX}-static-${VERSION}`,
      networkTimeoutSeconds: 3,
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 150,
          maxAgeSeconds: 30 * 24 * 60 * 60,
        }),
      ],
    })
  );

  // 3. Images & Media: CacheFirst
  workbox.routing.registerRoute(
    ({ request, url }) =>
      request.destination === 'image' ||
      /\.(?:png|gif|jpg|jpeg|svg|webp|ico|avif)$/i.test(url.pathname),
    new workbox.strategies.CacheFirst({
      cacheName: `${CACHE_NAME_PREFIX}-images-${VERSION}`,
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 100,
          maxAgeSeconds: 60 * 24 * 60 * 60,
        }),
      ],
    })
  );

  // 4. Google Fonts: Stylesheets & WebFont Files
  workbox.routing.registerRoute(
    ({ url }) => url.origin === 'https://fonts.googleapis.com',
    new workbox.strategies.StaleWhileRevalidate({
      cacheName: `${CACHE_NAME_PREFIX}-google-fonts-stylesheets`,
    })
  );

  workbox.routing.registerRoute(
    ({ url }) => url.origin === 'https://fonts.gstatic.com',
    new workbox.strategies.CacheFirst({
      cacheName: `${CACHE_NAME_PREFIX}-google-fonts-webfonts`,
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 30,
          maxAgeSeconds: 365 * 24 * 60 * 60,
        }),
      ],
    })
  );

  // 5. Key API GET Responses: NetworkFirst caching for offline operations
  workbox.routing.registerRoute(
    ({ url, request }) =>
      url.pathname.startsWith('/api/') &&
      url.pathname !== '/api/app-version' &&
      request.method === 'GET' &&
      !url.pathname.includes('/api/backups/download'),
    new workbox.strategies.NetworkFirst({
      cacheName: `${CACHE_NAME_PREFIX}-api-${VERSION}`,
      networkTimeoutSeconds: 3.5,
      plugins: [
        new workbox.cacheableResponse.CacheableResponsePlugin({
          statuses: [0, 200],
        }),
        new workbox.expiration.ExpirationPlugin({
          maxEntries: 200,
          maxAgeSeconds: 7 * 24 * 60 * 60,
        }),
      ],
    })
  );

  // Fallback handler if offline and resource not cached
  workbox.routing.setCatchHandler(async ({ event }) => {
    if (event.request.destination === 'document') {
      const offlineDoc = await caches.match('/offline.html');
      if (offlineDoc) return offlineDoc;
      const rootDoc = await caches.match('/');
      if (rootDoc) return rootDoc;
    }
    return Response.error();
  });

  // Listen for message events (e.g. skipWaiting from client)
  self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });
} else {
  const STATIC_CACHE = `${CACHE_NAME_PREFIX}-fallback-${VERSION}`;

  self.addEventListener('install', (e) => {
    e.waitUntil(
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(['/', '/index.html', '/offline.html']))
    );
    self.skipWaiting();
  });

  self.addEventListener('activate', (e) => {
    e.waitUntil(
      caches.keys().then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(CACHE_NAME_PREFIX) && k !== STATIC_CACHE).map((k) => caches.delete(k)))
      ).then(() => self.clients.claim())
    );
  });

  self.addEventListener('fetch', (e) => {
    if (e.request.method === 'GET') {
      e.respondWith(
        fetch(e.request).catch(() => caches.match(e.request).then((res) => res || caches.match('/offline.html')))
      );
    }
  });
}
