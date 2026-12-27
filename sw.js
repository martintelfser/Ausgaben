// App-Dateien offline bereithalten: Netz zuerst, sonst der gespeicherte Stand
const CACHE = "ausgaben-v2";
const FILES = ["./", "index.html", "config.js", "manifest.webmanifest", "icon2-180.png", "icon2-192.png", "icon2-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ausgaben-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url), own = url.origin === location.origin;
  if (!own && url.hostname !== "www.gstatic.com") return; // Firebase-Datenverkehr nicht anfassen
  e.respondWith(
    fetch(own ? new Request(e.request, { cache: "no-cache" }) : e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Promise.reject(new Error("offline"))))
  );
});
