// Studio Mob 03/12: CENTRAL (só administrador) — pedidos, pessoas, estoque, etiquetas e configuração, sem precisar do SketchUp
var CEN = { d: null, aba: 'ped', sel: {}, etq: null, todas: false, q: '', volta: null };
window.CEN = CEN;
function cenPend() { return CEN.d ? { s: CEN.d.sols.filter(function (s) { return s.estado === 'pendente'; }), u: CEN.d.usuarios.filter(function (u) { return u.estado === 'pendente'; }) } : { s: [], u: [] }; }
function cenBadge() { var p = cenPend(), n = p.s.length + p.u.length + ((CEN.d && CEN.d.etqPlanos) || []).length, b = $('#nav-n'); b.textContent = n; b.style.display = n ? '' : 'none'; }
function cenLer() { // atualiza quieto (contador da barra)
  if (!temCen() || !S.tok) return;
  var t = S.tok;
  ler('central', {}, function (r) { if (t !== S.tok) return; CEN.d = r; cenBadge(); if (S.tela === 'central' && (CEN.aba === 'ped' || CEN.aba === 'pes') && !(document.activeElement && document.activeElement.tagName === 'SELECT')) cenDes(); });
}
setInterval(function () { if (!document.hidden && temCen() && S.tela !== 'espera') cenLer(); }, 120000);
function central() {
  if (!temCen()) return;
  S.tela = 'central'; cab('Central', false, false);
  if (CEN.d) { cenDes(); cenLer(); return; }
  $('#app').innerHTML = '<div class="vazio">Carregando…</div>';
  chama('central', {}, function (r) { CEN.d = r; cenBadge(); if (S.tela === 'central') cenDes(); });
}
function cenRec() { chama('central', {}, function (r) { CEN.d = r; cenBadge(); if (S.tela === 'central') cenDes(); }); }
function cenEstoque(ok) { chama('listar', {}, function (r) { S.lista = r.sobras || []; try { localStorage.setItem('sm_lista', JSON.stringify(S.lista)); } catch (e) {} if (S.tela === 'central' && ok) ok(); }); }
function cenDes() {
  var p = cenPend(), ab = [['ped', 'Pedidos', p.s.length], ['pes', 'Pessoas', p.u.length], ['est', 'Estoque', 0], ['etq', 'Etiquetas', (CEN.d.etqPlanos || []).length], ['cfg', 'Config.', 0], ['car', 'Cargos', 0]].filter(function (a) { return a[0] === 'car' ? CEN.d.cargos && CEN.d.cargos.muda : temP({ ped: 'pedidos', pes: 'pessoas' }[a[0]] || 'central'); });
  if (!ab.length) return; if (!ab.some(function (a) { return a[0] === CEN.aba; })) CEN.aba = ab[0][0];
  var h = '<div class="abas" style="overflow-x:auto">' + ab.map(function (a) { return '<button data-ca="' + a[0] + '" class="' + (CEN.aba === a[0] ? 'on' : '') + '">' + a[1] + (a[2] ? '<em>' + a[2] + '</em>' : '') + '</button>'; }).join('') + '</div><div id="cen"></div>';
  if (!puLigado()) h = '<div class="box" style="display:flex;align-items:center;gap:10px;padding:10px 14px"><span style="flex:1">Receba os pedidos como notificação.</span><button class="bt" id="ce-pu" style="width:auto;padding:9px 14px">Ativar</button></div>' + h;
  $('#app').innerHTML = h;
  if ($('#ce-pu')) $('#ce-pu').onclick = function () { puLigar(function () { if (S.tela === 'central') cenDes(); }); };
  [].forEach.call(document.querySelectorAll('[data-ca]'), function (b) { b.onclick = function () { CEN.aba = b.dataset.ca; cenDes(); }; });
  ({ ped: cenPed, pes: cenPes, est: cenEst, etq: cenEtq, cfg: cenCfg, car: cenCar })[CEN.aba]($('#cen'));
}
// ---- pedidos
function cenPed(el) {
  var p = cenPend().s, feitas = CEN.d.sols.filter(function (s) { return s.estado !== 'pendente'; });
  el.innerHTML = (p.length ? p.map(function (s) {
    var n = s.acao === 'criar' ? (s.dados || {}).nova : s.acao === 'ajustar' ? s.dados : null;
    return '<div class="box cp" data-s="' + esc(s.id) + '"><b class="q">' + esc(s.rot) + '</b><div>' + esc(s.nome) + '</div>' + (s.det ? '<div class="info">' + esc(s.det) + '</div>' : '') + (n && n.comp > 0 && n.larg > 0 ? '<div class="fig2">' + desenho(n, 600, 260, true) + '</div>' : '') +
      '<div class="info">' + esc(s.quem) + ' · ' + esc(s.pedido) + '</div><div class="acoes"><button class="bt" data-k="aprovar">Aprovar</button><button class="bt x" data-k="rejeitar">Rejeitar</button></div></div>'; }).join('') : '<div class="vazio">Nenhum pedido esperando.</div>') +
    (feitas.length ? '<details class="box"><summary>Últimas decisões</summary>' + feitas.map(function (s) { return '<div class="hi"><div class="hq"><b>' + esc(s.quem) + '</b><span>' + esc(s.resolvida || s.pedido) + '</span></div><div class="hd">' + esc(s.rot + ' · ' + s.nome + (s.det ? ' — ' + s.det : '')) + ' · <b>' + esc(s.estado) + '</b></div></div>'; }).join('') + '</details>' : '');
  [].forEach.call(el.querySelectorAll('[data-k]'), function (b) { b.onclick = function () {
    var k = b.dataset.k; if (k === 'rejeitar' && !confirm('Rejeitar este pedido? Nada muda no estoque.')) return;
    b.disabled = true; setTimeout(function () { b.disabled = false; }, 6000);
    chama('centralSol', { id: b.closest('[data-s]').dataset.s, decisao: k }, function () { CEN.etq = null; cenRec(); if (k === 'aprovar') ler('listar', {}, function (r) { S.lista = r.sobras || []; }); });
  }; });
}
// ---- pessoas
function cenPes(el) {
  var pe = cenPend().u, ou = CEN.d.usuarios.filter(function (u) { return u.estado !== 'pendente'; });
  var C = CEN.d.cargos; // servidor novo: cargos; antigo: administrador/técnico
  var sel = function (u) { var at = C.dar.indexOf(u.cargo) >= 0; return '<label>Cargo</label><select data-cg>' + (at || u.estado === 'pendente' ? '' : '<option value="">' + esc(u.cargoNome) + '</option>') + C.lista.filter(function (c) { return C.dar.indexOf(c[0]) >= 0; }).map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === (u.estado === 'pendente' ? 'ajudante' : u.cargo) ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select>'; };
  var bt = function (k, t, c) { return '<button class="bt ' + c + '" data-k="' + k + '">' + t + '</button>'; };
  var card = function (u) {
    var f = u.cargoNome || (u.admin ? 'Administrador' : u.papel === 'tecnico' ? 'Técnico' : 'Funcionário'), a = '';
    if (C) {
      if (u.fixo) a = '';
      else if (u.estado === 'pendente') a = bt('cargo', 'Aprovar', '') + bt('bloqueado', 'Negar', 'x');
      else if (u.estado === 'aprovado') a = bt('bloqueado', 'Bloquear', 'x') + bt('remover', 'Remover', 'x');
      else a = bt('aprovado', 'Liberar', '') + bt('remover', 'Remover', 'x');
    } else if (u.estado === 'pendente') a = bt('aprovado', 'Aprovar', '') + bt('tecnico', 'Aprovar como técnico', 'o') + bt('bloqueado', 'Negar', 'x');
    else if (u.fixo) a = '';
    else if (u.estado === 'aprovado') a = (u.admin ? bt('sem_admin', 'Tirar administrador', 'c') : bt('admin', 'Tornar administrador', 'c') + (u.papel === 'tecnico' ? bt('sem_tecnico', 'Tirar técnico', 'c') : bt('tecnico', 'Tornar técnico', 'c'))) + bt('bloqueado', 'Bloquear', 'x') + bt('remover', 'Remover', 'x');
    else a = bt('aprovado', 'Liberar', '') + bt('remover', 'Remover', 'x');
    return '<div class="box cp" data-u="' + esc(u.tok) + '"><b class="q">' + esc(u.nome) + '</b><div class="info" style="margin:0">' + esc(u.email) + '</div><div class="info">' + (u.estado === 'aprovado' ? f : u.estado === 'bloqueado' ? 'Bloqueado' : 'Pediu em ' + esc(u.pedido)) + '</div>' + (C && a && u.estado !== 'bloqueado' ? sel(u) : '') + (a ? '<div class="acoes">' + a + '</div>' : '') + '</div>';
  };
  el.innerHTML = '<div class="cli-g">Pedidos de acesso</div>' + (pe.map(card).join('') || '<div class="info">Nenhum.</div>') + '<div class="cli-g">Pessoas</div>' + (ou.map(card).join('') || '<div class="info">Nenhuma.</div>');
  var P = { admin: 'Tornar administrador? A pessoa altera tudo direto, sem aprovação.', bloqueado: 'Bloquear o acesso desta pessoa?', remover: 'Remover? A pessoa terá que pedir acesso de novo.' };
  [].forEach.call(el.querySelectorAll('[data-k]'), function (b) { b.onclick = function () {
    var k = b.dataset.k, c = b.closest('[data-u]'); if (P[k] && !confirm(c.querySelector('.q').textContent + '\n\n' + P[k])) return;
    if (k === 'cargo' && c.querySelector('[data-cg]').value === 'socio' && !confirm('Aprovar como sócio proprietário? A pessoa passa a ter tudo.')) return;
    chama('centralAcesso', { alvo: c.dataset.u, estado: k, cargo: k === 'cargo' ? c.querySelector('[data-cg]').value : '' }, cenRec);
  }; });
  [].forEach.call(el.querySelectorAll('[data-cg]'), function (s) { s.onchange = function () { // já aprovado: troca na hora
    var c = s.closest('[data-u]'); if (!s.value || c.querySelector('[data-k="cargo"]')) return;
    if (s.value === 'socio' && !confirm(c.querySelector('.q').textContent + '\n\nTornar sócio proprietário? A pessoa passa a ter tudo, inclusive valores e cargos.')) { cenDes(); return; }
    chama('centralAcesso', { alvo: c.dataset.u, estado: 'cargo', cargo: s.value }, function () { aviso('Cargo salvo'); cenRec(); });
  }; });
}
// ---- cargos e liberações (só sócio)
function cenCar(el) {
  var C = CEN.d.cargos;
  el.innerHTML = '<div class="info">Sócio proprietário tem tudo. Marque o que cada cargo pode.</div>' + C.lista.slice(1).map(function (c) {
    return '<details class="box" data-c="' + c[0] + '"' + (CEN.car === c[0] ? ' open' : '') + '><summary>' + esc(c[1]) + ' · ' + C.tem[c[0]].length + ' de ' + C.perms.length + '</summary>' + C.perms.map(function (p) { return '<label class="li" style="margin:0;text-align:left"><span><input type="checkbox" style="width:auto" data-p="' + p[0] + '"' + (C.tem[c[0]].indexOf(p[0]) >= 0 ? ' checked' : '') + '> ' + esc(p[1]) + '</span></label>'; }).join('') + '<button class="bt" data-sv style="margin-top:8px">Salvar</button></details>'; }).join('');
  [].forEach.call(el.querySelectorAll('[data-sv]'), function (b) { b.onclick = function () {
    var d = b.closest('[data-c]'), k = d.dataset.c, l = [].filter.call(d.querySelectorAll('[data-p]'), function (x) { return x.checked; }).map(function (x) { return x.dataset.p; });
    chama('centralCargos', { cargo: k, lib: l }, function (r) { CEN.car = k; CEN.d.cargos.tem[k] = r.lib; cenDes(); aviso('Salvo'); });
  }; });
}
// ---- estoque (resumo)
function cenEst(el) {
  var m2 = function (l) { return (Math.round(l.reduce(function (t, s) { return t + s.comp * s.larg / 1e6; }, 0) * 10) / 10).toString().replace('.', ',') + ' m²'; };
  var l = S.lista.filter(function (s) { return s.status === 'disponivel'; }), g = {};
  l.forEach(function (s) { var k = matEsp(s); (g[k] = g[k] || []).push(s); });
  el.innerHTML = '<div class="box"><div class="big">' + l.length + ' sobras · ' + m2(l) + '</div><div class="info">disponíveis (área útil)</div></div><div class="box" style="padding:4px 14px">' + (Object.keys(g).sort().map(function (k) { return '<div class="li"><span>' + esc(k) + '</span><b>' + g[k].length + ' · ' + m2(g[k]) + '</b></div>'; }).join('') || '<div class="info">Estoque vazio.</div>') + '</div>' +
    '<div class="acoes"><button class="bt" id="ce-l">Abrir estoque</button><button class="bt o" id="ce-n">Adicionar sobra</button><button class="bt c" id="ce-h">Histórico</button><button class="bt c" id="ce-a">Atualizar</button></div>';
  $('#ce-l').onclick = function () { modo('estoque'); lista(); }; $('#ce-n').onclick = function () { S.atual = null; editor(null); }; $('#ce-h').onclick = historico;
  $('#ce-a').onclick = function () { cenEstoque(cenDes); };
}
// ---- etiquetas
function cenEtq(el) {
  if (!CEN.etq && !CEN.todas) {
    el.innerHTML = '<div class="vazio">Carregando…</div>';
    chama('central', { etq: 1 }, function (r) { CEN.etq = r.etq || []; CEN.d = r; cenBadge(); CEN.sel = {}; CEN.etq.forEach(function (s) { CEN.sel[s.id] = 1; }); if (S.tela === 'central' && CEN.aba === 'etq') cenDes(); });
    return;
  }
  // 04/12: etiquetas das PEÇAS dos planos de corte (PDF gerado ao exportar o DXF)
  var ep = CEN.todas ? [] : (CEN.d.etqPlanos || []);
  var hp = ep.length ? '<div class="cli-g">Planos de corte · etiquetas das peças</div><div class="box" style="padding:6px 12px">' + ep.map(function (e) {
    return '<div style="padding:6px 0;border-bottom:1px solid #eee"><b>' + esc(e.num) + '</b> · ' + esc(e.cliente || e.projeto || '') + ' · ' + esc(e.material) + ' ' + mm(e.esp) + ' mm · ' + e.n + ' peças' +
      '<div class="acoes" style="flex-wrap:wrap"><button class="bt" data-ep="' + esc(e.arq) + '" data-ei="">Imprimir tudo</button>' +
      e.chapas.map(function (c) { return '<button class="bt c" style="width:auto" data-ep="' + esc(e.arq) + '" data-ei="' + c.i + '">Chapa ' + c.bins[0] + (c.bins.length > 1 ? '–' + c.bins[c.bins.length - 1] : '') + '</button>'; }).join('') +
      '<button class="bt c" data-epok="' + esc(e.arq) + '">Já impressas</button></div></div>';
  }).join('') + '</div><div class="cli-g">Sobras</div>' : '';
  var q = CEN.q.toLowerCase().trim(), l = CEN.todas ? S.lista.filter(function (s) { return s.status === 'disponivel' && (!q || [s.id, nome(s), matEsp(s), s.comp + 'x' + s.larg, s.cliente, s.projeto].join(' ').toLowerCase().indexOf(q) >= 0); }) : CEN.etq;
  el.innerHTML = '<div class="seg"><button data-t="0" class="' + (CEN.todas ? '' : 'on') + '">Por imprimir</button><button data-t="1" class="' + (CEN.todas ? 'on' : '') + '">Todas</button></div>' + hp +
    (CEN.todas ? '<input id="ce-q" placeholder="Buscar nº, medida, material…" value="' + esc(CEN.q) + '" style="margin:8px 0">' : '') +
    (l.length ? '<div class="box" style="padding:2px 14px"><label class="li" style="margin:0;text-align:left"><span><input type="checkbox" id="ce-t" style="width:auto"> Marcar todas</span></label>' + l.map(function (s) { return '<label class="li" style="margin:0"><span><input type="checkbox" style="width:auto" data-id="' + esc(s.id) + '"' + (CEN.sel[s.id] ? ' checked' : '') + '> <b>' + esc(nome(s)) + '</b> · ' + esc(matEsp(s)) + (s.cel_quem ? ' · ' + esc(s.cel_acao + ' por ' + s.cel_quem) : '') + '</span><b>' + mm(s.comp) + ' × ' + mm(s.larg) + '</b></label>'; }).join('') + '</div>' : '<div class="vazio">Nenhuma etiqueta.</div>') +
    '<div class="acoes"><button class="bt" id="ce-i">Imprimir marcadas</button>' + (CEN.todas ? '' : '<button class="bt c" id="ce-ok">Já imprimi</button>') + '</div>';
  var marc = function () { return l.filter(function (s) { return CEN.sel[s.id]; }); };
  var epDe = function (arq) { return ep.filter(function (e) { return e.arq === arq; })[0]; };
  [].forEach.call(el.querySelectorAll('[data-ep]'), function (b) { b.onclick = function () {
    var e = epDe(b.dataset.ep), w = window.open('', '_blank');
    chama('planoEtqUrl', { pid: e.pid, num: e.num, i: b.dataset.ei === '' ? null : +b.dataset.ei }, function (x) { if (w) w.location = x.url; else location.href = x.url; });
  }; });
  [].forEach.call(el.querySelectorAll('[data-epok]'), function (b) { b.onclick = function () {
    if (confirm('Etiquetas deste plano já impressas? Saem desta lista.')) chama('etqPlanoFeita', { arq: b.dataset.epok }, function () { CEN.etq = null; cenRec(); });
  }; });
  [].forEach.call(el.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { CEN.todas = b.dataset.t === '1'; CEN.sel = {}; if (!CEN.todas && CEN.etq) CEN.etq.forEach(function (s) { CEN.sel[s.id] = 1; }); cenDes(); }; });
  [].forEach.call(el.querySelectorAll('[data-id]'), function (c) { c.onchange = function () { if (c.checked) CEN.sel[c.dataset.id] = 1; else delete CEN.sel[c.dataset.id]; }; });
  if ($('#ce-t')) $('#ce-t').onchange = function (e) { l.forEach(function (s) { if (e.target.checked) CEN.sel[s.id] = 1; else delete CEN.sel[s.id]; }); cenDes(); };
  if ($('#ce-q')) $('#ce-q').onchange = function (e) { CEN.q = e.target.value; cenDes(); };
  $('#ce-i').onclick = function () { var m = marc(); if (!m.length) { aviso('Marque as etiquetas.', true); return; } etqVer(m, central); };
  if ($('#ce-ok')) $('#ce-ok').onclick = function () {
    var m = marc(); if (!m.length) { aviso('Marque as etiquetas.', true); return; }
    if (confirm(m.length + ' etiqueta(s) já impressa(s)? Saem desta lista.')) chama('centralEtq', { ids: m.map(function (s) { return s.id; }) }, function () { CEN.etq = null; cenDes(); });
  };
}
// etiqueta 100 × 50 mm igual à do SketchUp (QR = link da sobra)
function etqSvg(s) {
  var qr = ''; try { qr = new QRCode({ msg: API + '?id=' + encodeURIComponent(s.id), dim: 40, pal: ['#000000', '#ffffff'], pad: 2, ecl: 'M' }).outerHTML.replace(/<svg/, '<svg x="3" y="5" width="40" height="40" shape-rendering="crispEdges"'); } catch (e) {}
  var t = function (x, y, z, v, neg, ex) { return '<text x="' + x + '" y="' + y + '" font-size="' + z + '"' + (neg ? ' font-weight="700"' : '') + ' ' + (ex || '') + '>' + esc(v) + '</text>'; };
  var m = s.material.length > 24 ? s.material.slice(0, 23) + '…' : s.material;
  return '<div class="etq"><svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif" fill="#000"><rect width="100" height="50" fill="#fff"/>' + qr +
    (s.num ? t(46, 13, 11, 'Nº ' + n4(s.num), 1) + t(97, 13, 3, s.id, 0, 'text-anchor="end"') : t(46, 12, 9.5, s.id, 1)) + t(97, 7, 3, 'SOBRA', 1, 'text-anchor="end"') +
    t(46, 22, 6.5, mm(s.comp) + ' × ' + mm(s.larg), 1) + t(46, 29, 3.6, m + ' · ' + mm(s.esp) + ' mm' + (s.forma ? ' · irregular (útil)' : '')) +
    t(46, 34.5, 2.8, [s.projeto, s.origem].filter(Boolean).join(' · ').slice(0, 44)) + t(46, 39, 2.8, s.criada || '') +
    '<path d="M46,44.5H80M80,44.5l-2.5,-1.6M80,44.5l-2.5,1.6" stroke="#000" stroke-width=".5" fill="none"/>' + t(82, 45.5, 2.6, 'comprimento') + '</svg></div>';
}
function etqVer(l, volta) {
  var des = function () {
    S.tela = 'etqv'; CEN.volta = volta; cab(l.length > 1 ? l.length + ' etiquetas' : 'Etiqueta', true, false);
    $('#app').innerHTML = '<button class="bt np" id="et-i" style="margin-bottom:12px">Imprimir (100 × 50 mm)</button><div>' + l.map(etqSvg).join('') + '</div>';
    $('#et-i').onclick = function () { window.print(); };
  };
  if (window.QRCode) { des(); return; }
  var s = document.createElement('script'); s.src = 'lib/qrcode.min.js'; s.onload = des; s.onerror = function () { aviso('Não carregou o gerador de QR. Tente com internet.', true, 5000); }; document.head.appendChild(s);
}
// ---- configuração (vale para o app e para todos os SketchUp)
function cenCfg(el) {
  var c = CEN.d.cfg, m = String(c.minimo).match(/\d+(?:[.,]\d+)?/g) || ['300', '300'];
  el.innerHTML = '<div class="box"><label style="margin-top:0">Usar o estoque no plano de corte</label><select id="cc-a"><option value="1">Sim</option><option value="0"' + (c.ativo ? '' : ' selected') + '>Não</option></select>' +
    '<label>Sobra mínima para guardar (mm)</label><div class="g2"><input id="cc-c" inputmode="decimal" value="' + esc(m[0]) + '"><input id="cc-l" inputmode="decimal" value="' + esc(m[1]) + '"></div>' +
    '<div class="info">' + (c.definida ? 'Vale em todos os computadores.' : 'Ao salvar, passa a valer em todos os computadores (hoje cada um usa a sua).') + '</div></div><button class="bt" id="cc-s">Salvar</button>';
  $('#cc-s').onclick = function () { chama('centralCfg', { ativo: $('#cc-a').value === '1', minimo: $('#cc-c').value + ' x ' + $('#cc-l').value }, function (r) { CEN.d.cfg = r.cfg; cenDes(); aviso('Salvo'); }); };
  // 03/12: conta do ERP para enviar as etapas (só sócio). A senha vai direto ao ERP e não fica guardada.
  if (!S.adm) return;
  var ce = c.erp || {}, bx = document.createElement('div');
  bx.innerHTML = '<div class="box" style="margin-top:14px"><label style="margin-top:0">ERP (etapas do calendário)</label>' + ['oficial', 'teste'].map(function (b) {
    return '<div class="info">' + (b === 'oficial' ? 'Oficial' : 'Teste') + ': ' + (ce[b] ? esc(ce[b]) + ' <button class="bt x" data-erps="' + b + '" style="padding:4px 10px">Desconectar</button>' : 'não conectado') + '</div>';
  }).join('') + '<select id="ce-b"><option value="oficial">Oficial</option><option value="teste">Teste</option></select><input id="ce-e" type="email" placeholder="E-mail do ERP" autocomplete="off">' +
    '<input id="ce-p" type="password" placeholder="Senha do ERP" autocomplete="new-password"><button class="bt" id="ce-c">Conectar</button></div>';
  el.appendChild(bx);
  var fim = function (r) { CEN.d.cfg.erp = r.erp; cenDes(); aviso('Salvo'); };
  $('#ce-c').onclick = function () { var p = $('#ce-p').value; $('#ce-p').value = ''; chama('erpConectar', { banco: $('#ce-b').value, email: $('#ce-e').value, senha: p }, fim); };
  [].forEach.call(bx.querySelectorAll('[data-erps]'), function (x) { x.onclick = function () { if (confirm('Desconectar o ERP ' + x.dataset.erps + '?')) chama('erpConectar', { banco: x.dataset.erps, sair: 1 }, fim); }; });
}
// ---- OS do dossiê
document.addEventListener('click', function (e) {
  if (!e.target.closest || !e.target.closest('[data-dsos]') || !temP('dosadm')) return;
  var d = DS.doc, id = d.id;
  chama('clientes', {}, function (r) {
    var l = (r.clientes || []).filter(function (c) { return c.os && c.os.numero; }), o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:20;background:#0009;display:flex;align-items:flex-end;padding:14px;justify-content:center';
    o.innerHTML = '<div class="box" style="width:100%;max-width:520px;max-height:80vh;overflow:auto;margin:0"><b>OS do dossiê</b><div class="info">Aparecem as OS dos projetos já salvos no SketchUp.</div>' + l.map(function (c) { return '<button class="mit" data-p="' + esc(c.pid) + '">OS ' + esc(c.os.numero) + ' · ' + esc(c.os.cliente || c.projeto) + '</button>'; }).join('') + (d.os && d.os.numero ? '<button class="mit" data-p="" style="color:var(--vm)">Tirar a OS</button>' : '') + '<button class="bt c" style="margin-top:10px">Cancelar</button></div>';
    o.onclick = function (ev) {
      var b = ev.target.closest('[data-p]'); if (ev.target === o || ev.target.closest('.bt')) { o.remove(); return; } if (!b) return; o.remove();
      chama('dossieOs', { id: id, pid: b.dataset.p }, function (x) { if (DS.doc && DS.doc.id === id) { DS.doc.os = x.os; guardar('sm_dos_' + id, DS.doc); if (S.tela === 'dosd') dsTela(); } aviso('Salvo'); });
    };
    document.body.appendChild(o);
  });
});