const CACHE_NAME = "mila-admin-v20261204g";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(["./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./manifest.json"]).catch(() => {})
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Always revalidate with GitHub Pages so installed PWAs never stay stuck on old HTML/CSS/JS
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  const isSameOrigin = reqUrl.origin === self.location.origin;
  const fetchPromise = isSameOrigin
    ? fetch(event.request, { cache: "no-cache" })
    : fetch(event.request);
  event.respondWith(
    fetchPromise.catch(() => caches.match(event.request))
  );
});
