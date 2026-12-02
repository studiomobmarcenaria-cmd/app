// Studio Mob PWA: guarda a casca (página, ícones, visualizador 3D); o app e os dados vêm sempre do Apps Script.
// lib/ (three, jsPDF, jsQR) = cache primeiro (não mudam); o resto = rede primeiro, cache se sem internet.
var CACHE = 'sm-casca-v2', CASCA = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '3d.html', '3d.js',
  'lib/three.min.js', 'lib/OrbitControls.js', 'lib/jspdf.umd.min.js', 'lib/jsQR.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CASCA); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // Apps Script: direto da rede
  if (u.pathname.indexOf('/lib/') >= 0) {
    e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (n) { var c = n.clone(); caches.open(CACHE).then(function (k) { k.put(e.request, c); }); return n; }); }));
    return;
  }
  e.respondWith(fetch(e.request).then(function (r) {
    var c = r.clone(); caches.open(CACHE).then(function (k) { k.put(e.request, c); }); return r;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
