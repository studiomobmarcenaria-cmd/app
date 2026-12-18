// Studio Mob PWA (02/12 v5): a tela do app inteira fica no aparelho → abre na hora, sem esperar o Google.
// Casca (index, 3d, ícones) = mostra do cache e atualiza por trás (vale na próxima abertura). lib/ = cache primeiro.
// Dados (Apps Script) não passam por aqui.
var CACHE = 'sm-casca-v41', CASCA = ['./', 'index.html', 'central.js', 'push.js', 'dossie.js', 'planta.js', 'pontos.js', 'mao.js', 'modulos.js', 'grafico.js', 'bancada.js', 'foto.js', 'materiais.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-32.png', 'icon-badge-96.png', 'icon-mask-512.png', 'icon-apple-180.png', '3d.html', '3d.js',
  'lib/three.min.js', 'lib/OrbitControls.js', 'lib/jspdf.umd.min.js', 'lib/jsQR.js', 'lib/qrcode.min.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CASCA); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== 'sm-push'; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
// 03/12 NOTIFICAÇÕES: o push chega vazio; o texto vem do servidor com a chave deste aparelho
function pushCfg() { return caches.open('sm-push').then(function (c) { return c.match('push-cfg').then(function (r) { return r ? r.json() : null; }); }); }
self.addEventListener('push', function (e) {
  e.waitUntil(pushCfg().then(function (g) {
    if (!g) return [];
    var lim = new Promise(function (ok, no) { setTimeout(function () { no(new Error('demorou')); }, 15000); });
    var ped = fetch(g.api, { method: 'POST', body: JSON.stringify({ fn: 'pushMsgs', arg: { k: g.k, desde: g.desde || 0 } }) }).then(function (r) { return r.json(); });
    return Promise.race([ped, lim]).then(function (r) {
      var l = (r && r.ok && r.msgs) || []; if (!l.length) return l;
      g.desde = l[l.length - 1].t;
      return caches.open('sm-push').then(function (c) { return c.put('push-cfg', new Response(JSON.stringify(g))); }).then(function () { return l; });
    });
  }).catch(function () { return []; }).then(function (l) {
    if (!l.length) l = [{ t: 'geral', tit: 'Studio Mob', txt: 'Há novidade no app.', ir: '' }];
    return Promise.all(l.map(function (m) { return self.registration.showNotification(m.tit, { body: m.txt, icon: 'icon-192.png', badge: 'icon-badge-96.png', tag: 'sm' + (m.id || m.t), data: { ir: m.ir || '', tp: m.tp, id: m.id, txt: m.txt }, requireInteraction: !!m.tp,
      actions: m.tp ? [{ action: 'sim', title: 'Aprovar' }, { action: 'nao', title: m.tp === 'acc' ? 'Negar' : 'Rejeitar' }] : [] }); }))
      .then(function () { return self.clients.matchAll({ type: 'window' }); }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ sm: 'novo' }); }); });
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var nd = e.notification.data || {}, ir = nd.ir || '';
  if ((e.action === 'sim' || e.action === 'nao') && nd.tp) { // decide sem abrir o app
    var sim = e.action === 'sim';
    var mostra = function (t, x) { return self.registration.showNotification(t, { body: x, icon: 'icon-192.png', badge: 'icon-badge-96.png', tag: 'sm' + nd.id, data: { ir: ir } }); };
    e.waitUntil(pushCfg().then(function (g) {
      if (!g) throw new Error('Abra o app e ative as notificações de novo.');
      return fetch(g.api, { method: 'POST', body: JSON.stringify({ fn: 'pushDecide', arg: { k: g.k, tp: nd.tp, id: nd.id, sim: sim } }) }).then(function (r) { return r.json(); });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.erro || 'Erro');
      return mostra(sim ? 'Aprovado ✔' : 'Rejeitado', nd.txt);
    }).catch(function (x) { return mostra('Não confirmado: confira na Central', (x && x.message) || ''); })
      .then(function () { return self.clients.matchAll({ type: 'window' }); }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ sm: 'novo' }); }); }));
    return;
  }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    var c = cs.filter(function (x) { return x.url.indexOf(self.registration.scope) === 0 && x.url.indexOf('3d.html') < 0; })[0];
    if (c) { c.postMessage({ sm: 'ir', ir: ir }); return c.focus(); }
    return self.clients.openWindow('./' + (ir ? '?ir=' + ir : ''));
  }));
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