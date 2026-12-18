// Studio Mob 03/12: NOTIFICAÇÕES no aparelho (web push). A chave do aparelho (PU.k) só serve para ler os avisos.
var PU = { pode: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window };
function puGuardado() { return guardado('sm_push'); }
function puCache(v) { // o service worker lê daqui
  return window.caches ? caches.open('sm-push').then(function (c) { return v ? c.put('push-cfg', new Response(JSON.stringify(v))) : c.delete('push-cfg'); }) : Promise.resolve();
}
function puLigado() { return PU.pode && Notification.permission === 'granted' && !!puGuardado(); }
function puB64(s) { var t = atob((s + '==='.slice((s.length + 3) % 4)).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
function puPede(fn, arg) { return new Promise(function (ok, no) { arg.tok = S.tok; rodar(fn, arg, function (r) { r && r.ok ? ok(r) : no(new Error(r && r.erro || 'Erro')); }, no); }); }
function puAssinar() {
  var tok = S.tok, reg, sub;
  return navigator.serviceWorker.ready.then(function (r) { reg = r; return puPede('pushChave', {}); })
    .then(function (c) {
      var chave = puB64(c.chave);
      return reg.pushManager.getSubscription().then(function (s) {
        var at = s && s.options && s.options.applicationServerKey, igual = at && String(new Uint8Array(at)) === String(chave);
        if (s && igual) return s;
        return (s ? s.unsubscribe() : Promise.resolve()).then(function () { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave }); });
      });
    }).then(function (s) { sub = s; if (tok !== S.tok) throw new Error('A conta mudou.'); return puPede('pushAssinar', { end: s.endpoint }); })
    .then(function (r) { if (tok !== S.tok) throw new Error('A conta mudou.'); guardar('sm_push', { k: r.k, end: sub.endpoint }); return puCache({ api: API, k: r.k, desde: Date.now() }); });
}
function puLigar(depois) {
  if (!PU.pode) { aviso(IOS && !INSTALADO ? 'No iPhone, instale o app na tela inicial primeiro (Mais › Instalar) e abra por ele.' : 'Este navegador não aceita notificações.', true, 6000); return; }
  Notification.requestPermission().then(function (p) { // precisa ser no toque
    if (p !== 'granted') { aviso('Notificação bloqueada. Libere nas configurações do navegador/celular.', true, 6000); return; }
    aviso('Ativando…', false, 0);
    puAssinar().then(function () { aviso('Notificações ativadas'); if (depois) depois(); }).catch(function (e) { aviso('Não ativou: ' + (e && e.message || e), true, 6000); });
  });
}
function puDesligar() { // neste aparelho
  var g = puGuardado(); try { localStorage.removeItem('sm_push'); } catch (e) {}
  if (g) rodar('pushSair', { k: g.k }, function () {}, function () {});
  puCache(null).catch(function () {});
  if (PU.pode) navigator.serviceWorker.getRegistration().then(function (r) { return r && r.pushManager.getSubscription(); }).then(function (s) { if (s) s.unsubscribe(); }).catch(function () {});
}
function puConf() { // ao abrir: o navegador pode ter trocado o endereço
  if (!puLigado() || PU.conf) return; PU.conf = 1;
  navigator.serviceWorker.ready.then(function (r) { return r.pushManager.getSubscription(); }).then(function (s) { if (!s || s.endpoint !== puGuardado().end) return puAssinar(); }).catch(function () {});
}
function puHtml() { var on = puLigado(); return '<button class="mit" id="m-push">' + ic('sino') + (on ? 'Desativar notificações' : 'Ativar notificações') + '</button>' + (on ? '<button class="mit" id="m-pt">' + ic('sino') + 'Testar notificação</button>' : ''); }
function puLigarBts() {
  if ($('#m-push')) $('#m-push').onclick = function () { if (puLigado()) { puDesligar(); aviso('Notificações desativadas'); mais(); } else puLigar(mais); };
  if ($('#m-pt')) $('#m-pt').onclick = function () { chama('pushTeste', {}, function () { aviso('Enviado: deve chegar em segundos.'); }); };
}
// toque na notificação → abre a parte certa
function puIr(ir) { if (ir === 'mat') { if (S.tela === 'ed' || /^dos/.test(S.tela)) aviso('Há pedido de compra novo.', false, 5000); else { modo('estoque'); matSub('ped'); matTela(); } return; } if (ir === 'chk') { if (temP('etapas')) checklistTela(); return; } if (!ir || !temCen()) return; CEN.aba = ir === 'pes' ? 'pes' : 'ped'; if (S.tela === 'ed' || /^dos/.test(S.tela)) { cenLer(); aviso('Há pedido novo na Central.', false, 5000); } else central(); }
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.sm === 'ir') puIr(e.data.ir); else if (e.data && e.data.sm === 'novo') cenLer(); });