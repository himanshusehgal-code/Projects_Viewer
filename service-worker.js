const CACHE_NAME = 'viewer-cache-v1';
const CACHE_DURATION = 5 * 24 * 60 * 60 * 1000; // 5 days

const ASSETS_TO_CACHE = [
  './',
  './index.html'
];

// 🕒 Check if it's night (9 PM – 6 AM)
function isNightTime() {
  const hour = new Date().getHours();
  return (hour >= 21 || hour < 6);
}

// Install
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE))
  );
});

// Activate
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.map(key => key !== CACHE_NAME && caches.delete(key))
      )
    )
  );
});

// Fetch
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cachedResponse = await cache.match(event.request);

      if (cachedResponse) {
        const dateHeader = cachedResponse.headers.get('sw-cache-date');

        if (dateHeader) {
          const age = Date.now() - new Date(dateHeader).getTime();

          // ✅ अगर 5 दिन से कम है → always cache
          if (age < CACHE_DURATION) {
            return cachedResponse;
          }

          // ❌ expire हो गया लेकिन दिन में है → still cache use
          if (!isNightTime()) {
            return cachedResponse;
          }
        } else {
          // अगर header नहीं है → safe side cache use
          return cachedResponse;
        }
      }

      // 🌙 Night में ही नया fetch होगा
      try {
        const response = await fetch(event.request);

        const newHeaders = new Headers(response.headers);
        newHeaders.append('sw-cache-date', new Date().toISOString());

        const responseToCache = new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: newHeaders
        });

        cache.put(event.request, responseToCache.clone());

        return response;
      } catch (err) {
        // fallback → cache if available
        return cachedResponse;
      }
    })
  );
});
