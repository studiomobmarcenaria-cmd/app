// Studio Mob PWA (02/12 v5): a tela do app inteira fica no aparelho → abre na hora, sem esperar o Google.
// Casca (index, 3d, ícones) = mostra do cache e atualiza por trás (vale na próxima abertura). lib/ = cache primeiro.
// Dados (Apps Script) não passam por aqui.
var CACHE = 'sm-casca-v13', CASCA = ['./', 'index.html', 'central.js', 'dossie.js', 'planta.js', 'pontos.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '3d.html', '3d.js',
  'lib/three.min.js', 'lib/OrbitControls.js', 'lib/jspdf.umd.min.js', 'lib/jsQR.js', 'lib/qrcode.min.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CASCA); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.indexOf('/lib/') >= 0) {
    e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (n) { var c = n.clone(); caches.open(CACHE).then(function (k) { k.put(e.request, c); }); return n; }); }));
    return;
  }
  var chave = /\/$/.test(u.pathname) ? 'index.html' : u.origin + u.pathname; // ?id= / ?p= não separam o cache
  var rede = fetch(e.request).then(function (r) {
    if (r && r.ok) { var c = r.clone(); caches.open(CACHE).then(function (k) { k.put(chave, c); }); }
    return r;
  });
  e.waitUntil(rede.catch(function () {}));
  e.respondWith(caches.match(chave, { ignoreSearch: true }).then(function (r) { return r || rede; }));
});