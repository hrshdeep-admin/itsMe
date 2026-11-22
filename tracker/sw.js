
 // FORM — Service Worker for GitHub Pages
// Provides offline access to the daily schedule.

const CACHE_NAME = 'form-daily-v1';

const HOME_URL = new URL('./index.html', self.registration.scope).href;
const ROOT_URL = new URL('./', self.registration.scope).href;

// Install and cache the website
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll([HOME_URL, ROOT_URL]))
      .then(() => self.skipWaiting())
  );
});

// Remove outdated caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith('form-daily-') &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Network first, cached copy when offline
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET' ||
      request.mode !== 'navigate') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Only cache the main schedule page
  if (url.href !== ROOT_URL &&
      url.href !== HOME_URL) return;

  event.respondWith(
    fetch(request)
      .then(async response => {
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      })
      .catch(async () => {
        return (
          (await caches.match(request)) ||
          (await caches.match(HOME_URL)) ||
          Response.error()
        );
      })
  );
});
