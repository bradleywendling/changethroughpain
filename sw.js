/* ==========================================================================
   Change Through Pain — Offline-First Service Worker
   Caches shell, styles, scripts, icons, and assets for offline PWA use
   ========================================================================== */

const CACHE_NAME = "ctp-compass-v2";
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/app",
  "/app.html",
  "/thank-you.html",
  "/offline.html",
  "/manifest.json",
  "/styles/tokens.css",
  "/styles/site.css",
  "/styles/app.css",
  "/js/facets-data.js",
  "/js/pwa.js",
  "/js/site.js",
  "/js/app.js",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-512-maskable.png",
  "/apple-touch-icon.png",
  "/favicon-32.png",
  "/favicon-16.png",
  "/assets/hero-trail.jpg",
  "/assets/coaching-desk.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached page fallback, then offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => {
            if (cached) return cached;
            if (url.pathname.startsWith("/app")) return caches.match("/app.html");
            return caches.match("/offline.html");
          })
        )
    );
    return;
  }

  // Static assets: cache-first with background refresh
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
