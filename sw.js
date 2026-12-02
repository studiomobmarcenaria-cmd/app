// Studio Mob PWA: guarda só a casca (página + ícones); o app em si vem sempre do Apps Script (sempre atualizado).
var CACHE = 'sm-casca-v1', CASCA = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CASCA); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  if (new URL(e.request.url).origin !== location.origin) return; // Apps Script: direto da rede
  e.respondWith(fetch(e.request).then(function (r) {
    var c = r.clone(); caches.open(CACHE).then(function (k) { k.put(e.request, c); }); return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
