// Studio Mob - DOSSIÊ DO CLIENTE no celular (etapa 1, 02/12). Servidor: dossie* em sobras_celular.gs.
// Grava campo a campo, na hora; sem internet fica na fila do aparelho (textos: localStorage sm_dosf; fotos: IndexedDB sm_dos).
var DS = { id: '', doc: null, fase: 'contato', amb: '', volta: null, env: false, t: 0, fotos: [], mini: {} };
var DS_CONTATO = [['nome', 'Cliente'], ['tel', 'Telefone', 'tel'], ['tel2', 'Outro contato'], ['email', 'E-mail', 'email'], ['end', 'Endereço da obra', 'area'], ['acesso', 'Acesso à obra (portaria, elevador, horário)', 'area'], ['briefing', 'O que o cliente quer', 'area'], ['estilo', 'Estilo e referências', 'area'], ['orcamento', 'Orçamento previsto', 'adm'], ['prazo', 'Prazo desejado'], ['obs', 'Observações', 'area']];
var DS_PROP = [['situacao', 'Situação', ['', 'Em elaboração', 'Enviada', 'Aprovada', 'Recusada']], ['valor', 'Valor'], ['pagamento', 'Forma de pagamento', 'area'], ['escopo', 'O que está incluso', 'area'], ['fora', 'O que não está incluso', 'area'], ['contrato', 'Contrato assinado em', 'date'], ['entrega', 'Entrega combinada', 'date'], ['obs', 'Observações', 'area']];
var DS_TEC = [['Cores e puxadores', [['cor_int', 'Cor interna (caixa)'], ['cor_ext', 'Cor externa'], ['cor_porta', 'Cor das portas e frentes'], ['tamp', 'Cor do tamponamento'], ['pux', 'Puxadores']]],
  ['Elétrica, hidráulica, gás e ar', [['eletrica', 'Elétrica', 'area'], ['hidraulica', 'Hidráulica e esgoto', 'area'], ['gas', 'Gás', 'area'], ['ar', 'Ar-condicionado', 'area']]],
  ['Piso, teto e acabamento', [['piso', 'Piso e rodapé', 'area'], ['teto', 'Teto, sanca e rodateto', 'area'], ['parede', 'Paredes e revestimento', 'area'], ['obs', 'Observações', 'area']]]];
var DS_ELE = [['nome', 'Aparelho'], ['modelo', 'Marca e modelo'], ['larg', 'Larg. mm', 'n'], ['alt', 'Alt. mm', 'n'], ['prof', 'Prof. mm', 'n'], ['obs', 'Nicho, ventilação, ligação']];
var DS_CHECK = [['med', 'Medidas finas conferidas em todos os ambientes'], ['pontos', 'Pontos elétricos conferidos'], ['hidr', 'Hidráulica, esgoto e gás conferidos'], ['ar', 'Ar-condicionado definido'], ['eletros', 'Eletrodomésticos com modelo e medida'], ['cores', 'Cores definidas'], ['pux', 'Puxadores e ferragens definidos'], ['piso', 'Piso e revestimento prontos (ou espessura conhecida)'], ['teto', 'Forro, gesso e sanca prontos'], ['pint', 'Pintura prevista'], ['acesso', 'Acesso e elevador conferidos (peças grandes passam)'], ['fotos', 'Fotos detalhadas feitas'], ['aprov', 'Projeto aprovado pelo cliente']];
var DS_CATS = ['Geral', 'Parede', 'Elétrica', 'Hidráulica', 'Infra aberta', 'Piso', 'Teto', 'Referência', 'Detalhe'];
document.head.insertAdjacentHTML('beforeend', '<style>.ds-f{display:flex;gap:6px;overflow-x:auto;margin:0 -14px 10px;padding:2px 14px 6px;scrollbar-width:none}.ds-s{font-size:12px;color:var(--cz);margin:0 2px 8px}.ds-s.p{color:var(--lj);font-weight:600}' +
  '.ds-ft{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}.ds-ft div{position:relative;aspect-ratio:1;background:#e9edf1;border-radius:9px;overflow:hidden}.ds-ft img{width:100%;height:100%;object-fit:cover}.ds-ft small{position:absolute;left:0;right:0;bottom:0;background:#000a;color:#fff;font-size:10px;padding:2px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.ds-av{color:#b45309;font-size:13px;font-weight:600;margin-top:6px}.ds-av:empty{display:none}.ds-it{border-top:1px solid #eaeef2;padding:10px 0}.ds-it:first-child{border-top:0}.ds-n{white-space:pre-wrap}.ds-n.r{opacity:.55;text-decoration:line-through}.ds-l{color:var(--az);font-weight:600;font-size:13px;border:0;background:none;padding:8px 10px 4px 0}.ds-l.x{color:var(--vm)}.ds-ck{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid #eaeef2}.ds-ck:first-child{border-top:0}.ds-ck input{width:22px;height:22px;flex:none;margin:0}.ds-ck small{display:block;color:var(--cz)}input:disabled,textarea:disabled,select:disabled{background:#f6f8fa;color:var(--tx);opacity:1}' +
  '#msg{z-index:80}#ds-v{position:fixed;inset:0;z-index:60;background:#000;display:flex;flex-direction:column}#ds-v .i{flex:1;min-height:0;overflow:auto;display:flex}#ds-v img{margin:auto;max-width:100%;max-height:100%}#ds-v .b{background:#fff;padding:10px 14px calc(10px + env(safe-area-inset-bottom))}</style>');

// ---------------------------------------------------------------- fila e gravação
function dsId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function dsAgora() { var t = new Date(), z = function (n) { return ('0' + n).slice(-2); }; return z(t.getDate()) + '/' + z(t.getMonth() + 1) + '/' + t.getFullYear() + ' ' + z(t.getHours()) + ':' + z(t.getMinutes()); }
function dsFila() { return guardado('sm_dosf') || []; }
function dsAplica(doc, op) { var t = doc, p = op.p, i; for (i = 0; i < p.length - 1; i++) { if (!t[p[i]] || typeof t[p[i]] !== 'object') t[p[i]] = {}; t = t[p[i]]; } t[p[p.length - 1]] = op.v; if ((p[0] === 'notas' || p[0] === 'dec') && !t.quem) { t.quem = S.nome; t.quando = op.q; } if (p[0] === 'check' || p[0] === 'lib' || ((p[2] === 'med' || p[2] === 'par' || p[2] === 'pd' || p[2] === 'ab' || p[2] === 'ob') && /^f/.test(p[4]) && p[4] !== 'fonly')) { t.por = S.nome; t.em = op.q; } }
function dsSet(p, v) {
  var op = { p: p, v: v, q: dsAgora() }, f = dsFila();
  dsAplica(DS.doc, op); f.push({ u: dsId('o'), id: DS.id, nome: S.nome, op: op });
  try { localStorage.setItem('sm_dosf', JSON.stringify(f)); } catch (e) { aviso('Sem espaço no celular para guardar. Conecte à internet.', true, 6000); }
  guardar('sm_dos_' + DS.id, DS.doc); dsStatus();
  clearTimeout(DS.t); DS.t = setTimeout(dsEnviar, 900);
}
function dsEnviar() {
  if (DS.env || !S.tok) return;
  var f = dsFila().filter(function (x) { return x.nome === S.nome; });
  if (!f.length) { dsEnviarFoto(); return; }
  var id = f[0].id, lote = f.filter(function (x) { return x.id === id; }).slice(0, 200);
  DS.env = true; DS.envT = Date.now();
  rodar('dossieGravar', { tok: S.tok, quem: S.nome, id: id, ops: lote.map(function (x) { return x.op; }) }, function (r) {
    DS.env = false;
    if (!r || !r.ok) { DS.erro = r && r.acesso ? '' : (r && r.erro) || ''; dsStatus(); dsDepois(); return; }
    DS.erro = ''; DS.grav = (DS.grav || 0) + 1;
    var us = {}; lote.forEach(function (x) { us[x.u] = 1; });
    guardar('sm_dosf', dsFila().filter(function (x) { return !us[x.u]; }));
    if (r.negadas) aviso(r.negadas + ' alteração(ões) sem permissão não foram gravadas.', true, 6000);
    dsReceber(r.dossie); dsStatus(); dsEnviar();
  }, function () { DS.env = false; dsStatus(); dsDepois(); });
}
function dsDepois() { clearTimeout(DS.t2); DS.t2 = setTimeout(dsEnviar, 30000); }
function dsReceber(doc) { // servidor + o que ainda está na fila
  dsFila().forEach(function (x) { if (x.id === doc.id && x.nome === S.nome) dsAplica(doc, x.op); });
  guardar('sm_dos_' + doc.id, doc);
  if (DS.id === doc.id) DS.doc = doc;
}
function dsStatus() {
  var e = $('#ds-st'); if (!e) return;
  var n = dsFila().filter(function (x) { return x.id === DS.id && x.nome === S.nome; }).length, f = DS.fotos.filter(function (x) { return x.id === DS.id; }).length;
  e.className = 'ds-s' + (n || f ? ' p' : '');
  e.textContent = DS.erro && n ? 'Não gravou: ' + DS.erro : n || f ? 'Enviando… ' + [n ? n + (n === 1 ? ' alteração' : ' alterações') : '', f ? f + (f === 1 ? ' foto' : ' fotos') : ''].filter(Boolean).join(' · ') + (navigator.onLine === false ? ' (sem internet: guardado no celular)' : '') : 'Tudo salvo';
}
window.addEventListener('online', function () { dsEnviar(); });

// ---------------------------------------------------------------- fotos (IndexedDB)
function dsBd(ok) {
  if (DS.bd) { ok(DS.bd); return; }
  try {
    var r = indexedDB.open('sm_dos', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('fila', { keyPath: 'fid' }); r.result.createObjectStore('img'); };
    r.onsuccess = function () { DS.bd = r.result; ok(DS.bd); }; r.onerror = function () { ok(null); };
  } catch (e) { ok(null); }
}
function dsTx(loja, fn, ok) {
  dsBd(function (bd) {
    if (!bd) { if (ok) ok(undefined, true); return; }
    try { var tx = bd.transaction(loja, 'readwrite'), q = fn(tx.objectStore(loja)); tx.oncomplete = function () { if (ok) ok(q && q.result); }; tx.onabort = tx.onerror = function () { if (ok) ok(undefined, true); }; } catch (e) { if (ok) ok(undefined, true); }
  });
}
function dsFilaFotos(ok) { // só o resumo fica na memória; a foto grande fica no banco
  dsTx('fila', function (s) { return s.getAll(); }, function (l) {
    DS.fotos = (l || []).filter(function (x) { return x.nome === S.nome; }).map(function (x) { DS.mini[x.fid] = x.mini; return { id: x.id, fid: x.fid, meta: x.meta }; });
    if (ok) ok();
  });
}
function dsEnviarFoto() {
  if (DS.env || !S.tok || !DS.fotos.length) return;
  var ft = DS.fotos[0]; DS.env = true;
  dsTx('fila', function (s) { return s.get(ft.fid); }, function (x, falhou) {
    if (falhou) { DS.env = false; dsDepois(); return; }
    if (!x) { DS.env = false; DS.fotos.shift(); dsEnviar(); return; }
    rodar('dossieFoto', { tok: S.tok, quem: S.nome, id: x.id, fid: x.fid, meta: x.meta, img: x.img, mini: x.mini }, function (r) {
      DS.env = false;
      if (!r || (!r.ok && !r.negada)) { dsStatus(); dsDepois(); return; }
      if (r.negada) aviso('Foto não aceita: ' + r.erro, true, 6000);
      else if (DS.doc && DS.id === x.id) { DS.doc.fotos = DS.doc.fotos || {}; DS.doc.fotos[x.fid] = DS.doc.fotos[x.fid] || { amb: x.meta.amb, fase: x.meta.fase, cat: x.meta.cat, leg: x.meta.leg, par: x.meta.par || '', pin: x.meta.pin || '', quem: S.nome, quando: x.meta.q }; guardar('sm_dos_' + DS.id, DS.doc); }
      dsTx('fila', function (s) { return s.delete(x.fid); }); dsTx('img', function (s) { return s.put(x.mini, x.fid); });
      DS.fotos = DS.fotos.filter(function (y) { return y.fid !== x.fid; });
      dsStatus(); dsEnviar();
    }, function () { DS.env = false; dsStatus(); dsDepois(); });
  });
}
function dsJpg(img, max, q) {
  var k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q).split(',')[1];
}
function dsFotoNova(arqs, meta) {
  var id = DS.id, l = [].slice.call(arqs), um = function () {
    var a = l.shift(); if (!a) { if (DS.id === id) dsRefaz(); dsEnviar(); return; }
    var u = URL.createObjectURL(a), im = new Image();
    im.onload = function () {
      var x = null;
      try { x = { fid: dsId('f'), id: id, nome: S.nome, meta: { amb: meta.amb, fase: meta.fase, cat: meta.cat, leg: '', par: meta.par || '', pin: meta.pin || '', q: dsAgora() }, img: dsJpg(im, 1800, 0.82), mini: dsJpg(im, 320, 0.7) }; } catch (e) {}
      URL.revokeObjectURL(u);
      if (!x) { aviso('Não consegui preparar a foto.', true); um(); return; }
      dsTx('fila', function (s) { return s.put(x); }, function (r, falhou) {
        if (falhou) aviso('Sem espaço no celular para guardar a foto.', true, 6000);
        else { DS.mini[x.fid] = x.mini; DS.fotos.push({ id: x.id, fid: x.fid, meta: x.meta }); }
        um();
      });
    };
    im.onerror = function () { URL.revokeObjectURL(u); aviso('Foto em formato não aceito.', true); um(); };
    im.src = u;
  };
  um();
}
function dsFotosDe(amb, fase) {
  var d = DS.doc.fotos || {}, out = [], tem = {};
  Object.keys(d).forEach(function (k) { var f = d[k]; tem[k] = 1; if (!f.apagado && (f.amb || '') === amb && (!fase || f.fase === fase)) out.push({ fid: k, m: f }); });
  DS.fotos.forEach(function (x) { if (x.id === DS.id && !tem[x.fid] && (x.meta.amb || '') === amb && (!fase || x.meta.fase === fase)) out.push({ fid: x.fid, m: x.meta, pend: true }); });
  return out;
}
function dsFotosHtml(amb, fase, pode) {
  var l = dsFotosDe(amb, fase);
  return (pode ? '<div class="g2" style="margin-top:8px"><label class="bt c" style="margin:0;text-align:center;font-size:15px">Tirar foto<input type="file" accept="image/*" capture="environment" data-fn="' + amb + '|' + fase + '" hidden></label><label class="bt c" style="margin:0;text-align:center;font-size:15px">Da galeria<input type="file" accept="image/*" multiple data-fn="' + amb + '|' + fase + '" hidden></label></div>' : '') +
    (l.length ? '<div class="ds-ft">' + l.map(function (x) { return '<div data-fv="' + esc(x.fid) + '"><img data-fi2="' + esc(x.fid) + '" alt="">' + (x.pend || x.m.leg || x.m.cat ? '<small>' + (x.pend ? '⏫ ' : '') + esc(x.m.leg || x.m.cat) + '</small>' : '') + '</div>'; }).join('') + '</div>' : pode ? '' : '<div class="info">Nenhuma foto.</div>');
}
function dsMinis() { // memória → banco do aparelho → servidor (12 por vez)
  var id = DS.id, falta = [];
  var poe = function (k, v) { DS.mini[k] = v; [].forEach.call(document.querySelectorAll('[data-fi2="' + k + '"]'), function (i) { i.src = 'data:image/jpeg;base64,' + v; }); };
  var els = [].map.call(document.querySelectorAll('[data-fi2]'), function (i) { return i.dataset.fi2; }), n = els.length;
  var busca = function () {
    if (!falta.length || DS.id !== id) return; var lote = falta.splice(0, 12);
    ler('dossieFotos', { id: id, fids: lote }, function (r) { Object.keys(r.fotos).forEach(function (k) { poe(k, r.fotos[k]); dsTx('img', function (s) { return s.put(r.fotos[k], k); }); }); busca(); });
  };
  els.forEach(function (k) {
    if (DS.mini[k]) { poe(k, DS.mini[k]); if (!--n) busca(); return; }
    dsTx('img', function (s) { return s.get(k); }, function (v) { if (v) poe(k, v); else falta.push(k); if (!--n) busca(); });
  });
}
function dsVer(fid) {
  var m = (DS.doc.fotos || {})[fid], pend = !m; if (pend) { var x = DS.fotos.filter(function (y) { return y.fid === fid; })[0]; if (!x) return; m = x.meta; }
  var pode = !pend && (dsAdm() || (dsTec() && m.fase === 'tec')), v = document.createElement('div'); v.id = 'ds-v';
  v.innerHTML = '<div class="i"><img src="data:image/jpeg;base64,' + (DS.mini[fid] || '') + '" alt=""></div><div class="b">' + (pode ? '<div class="g2"><select id="dv-c">' + DS_CATS.map(function (c) { return '<option' + (c === m.cat ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select><input id="dv-l" placeholder="Legenda" value="' + esc(m.leg || '') + '"></div>' : '<b>' + esc(m.leg || m.cat || '') + '</b>') +
    '<div class="info">' + esc(pend ? 'Aguardando envio' : (m.quem || '') + ' · ' + (m.quando || '')) + '</div><div style="display:flex;gap:10px;margin-top:8px">' + (pode ? '<button class="bt x" id="dv-x">Apagar</button>' : '') + '<button class="bt" id="dv-f">Fechar</button></div></div>';
  document.body.appendChild(v);
  if (pend) dsTx('fila', function (s) { return s.get(fid); }, function (y) { if (y && v.parentNode) v.querySelector('img').src = 'data:image/jpeg;base64,' + y.img; });
  else ler('dossieFotos', { id: DS.id, fids: [fid], g: 1 }, function (r) { if (r.fotos[fid] && v.parentNode) v.querySelector('img').src = 'data:image/jpeg;base64,' + r.fotos[fid]; });
  $('#dv-f').onclick = function () { v.remove(); if (pode) dsRefaz(); };
  if (!pode) return;
  $('#dv-c').onchange = function () { dsSet(['fotos', fid, 'cat'], this.value); };
  $('#dv-l').onchange = function () { dsSet(['fotos', fid, 'leg'], this.value.trim()); };
  $('#dv-x').onclick = function () { if (!confirm('Apagar esta foto do dossiê?')) return; dsSet(['fotos', fid, 'apagado'], true); v.remove(); dsRefaz(); };
}

// ---------------------------------------------------------------- lista
function dsAdm() { return temP('dosadm'); }
function dsTec() { return DS.doc && DS.doc.papel === 'tec'; }
function dsPodeTec() { return dsAdm() || dsTec(); }
function dossies() {
  DS.volta = null; S.tela = 'dos'; cab('Dossiês', true, false);
  var g = guardado('sm_doss'); if (g) dsLista(g); else $('#app').innerHTML = '<div class="vazio">Carregando…</div>';
  (g ? ler : chama)('dossies', {}, function (r) { guardar('sm_doss', r.dossies); var lx = JSON.stringify(DS.lixo || []); DS.lixo = r.lixo || []; if (S.tela === 'dos' && lx !== JSON.stringify(DS.lixo)) dsLista(r.dossies); else if (S.tela === 'dos' && JSON.stringify(g) !== JSON.stringify(r.dossies)) dsLista(r.dossies); });
  dsFilaFotos(dsEnviar);
}
function dsLista(l) {
  $('#app').innerHTML = (temP('dosadm') ? '<button class="bt" id="ds-novo" style="margin-bottom:12px">Novo cliente</button>' : '') + '<div class="barra"><span class="lupa">⌕</span><input id="ds-b" placeholder="Buscar cliente ou OS…" value="' + esc(DS.busca || '') + '"></div><div id="ds-l"></div>' + (temP('dosadm') && (DS.lixo || []).length ? '<button class="ds-l" id="ds-lx">Clientes removidos (' + DS.lixo.length + ')</button>' : '');
  var des = function () {
    var q = norm2(DS.busca), x = l.filter(function (d) { return !q || norm2(d.nome + ' ' + (d.os.numero || '')).indexOf(q) >= 0; });
    $('#ds-l').innerHTML = x.map(function (d) { return '<div class="cli" data-d="' + esc(d.id) + '"><div class="t"><b>' + esc(d.nome) + '</b><span>' + (d.os.numero ? 'OS ' + esc(d.os.numero) : 'Sem OS') + '</span></div><div class="sit' + (d.lib ? ' on' : '') + '">' + (d.lib ? 'Liberado para produção' : 'Em preparação · desde ' + esc(String(d.criado).slice(0, 10))) + '</div></div>'; }).join('') || '<div class="vazio">Nenhum dossiê.</div>';
    [].forEach.call(document.querySelectorAll('[data-d]'), function (c) { c.onclick = function () { dsAbre(c.dataset.d); }; });
  };
  $('#ds-b').oninput = function () { DS.busca = this.value; des(); }; des();
  if ($('#ds-lx')) $('#ds-lx').onclick = dsLixo;
  if ($('#ds-novo')) $('#ds-novo').onclick = function () { dsNovo(l); };
}
// 03/12 remover e restaurar cliente (servidor só marca; nada é apagado)
function dsRemover(id, nome) {
  if (!confirm('Remover o cliente ' + nome + '?\nSome da lista para todos. Dá para restaurar em Clientes removidos.')) return;
  if (dsFila().some(function (x) { return x.id === id; }) || DS.fotos.some(function (x) { return x.id === id; })) { aviso('Ainda há alterações deste cliente para enviar. Espere "Tudo salvo".', true, 5000); return; }
  chama('dossieRemover', { id: id, on: true }, function () { guardar('sm_doss', (guardado('sm_doss') || []).filter(function (x) { return x.id !== id; })); try { localStorage.removeItem('sm_dos_' + id); } catch (e) {} DS.id = ''; DS.doc = null; dossies(); aviso('Cliente removido.'); });
}
function dsLixo() {
  S.tela = 'dosn'; cab('Clientes removidos', true, false);
  $('#app').innerHTML = (DS.lixo || []).map(function (x) { return '<div class="box"><b>' + esc(x.nome) + '</b><div class="info">Removido por ' + esc(x.quem || '') + ' · ' + esc(x.quando || '') + '</div><button class="bt o" data-rs="' + esc(x.id) + '">Restaurar</button></div>'; }).join('') || '<div class="vazio">Nenhum.</div>';
  dsCada('[data-rs]', function (e) { e.onclick = function () { chama('dossieRemover', { id: e.dataset.rs, on: false }, function (r) { DS.lixo = DS.lixo.filter(function (x) { return x.id !== e.dataset.rs; }); dossies(); aviso(r.solta ? 'Restaurado sem a OS (ela já está em outro dossiê).' : 'Cliente restaurado.', false, 5000); }); }; });
}
function norm2(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
function dsNovo(l) {
  S.tela = 'dosn'; cab('Novo cliente', true, false);
  $('#app').innerHTML = '<div class="box"><label>Nome do cliente</label><input id="dn-n" maxlength="120"><div class="info">A OS você vincula depois, no SketchUp.</div></div><button class="bt" id="dn-ok">Criar dossiê</button>';
  $('#dn-n').focus(); var ref = dsId('').replace(/[^a-z0-9]/g, '');
  $('#dn-ok').onclick = function () {
    var n = $('#dn-n').value.trim(); if (!n) { aviso('Informe o nome do cliente.', true); return; }
    if (l.some(function (d) { return norm2(d.nome) === norm2(n); }) && !confirm('Já existe um dossiê de ' + n + '. Criar outro?')) return;
    chama('dossieCriar', { cliente: n, ref: ref }, function (r) { guardar('sm_dos_' + r.dossie.id, r.dossie); guardar('sm_doss', l.concat([{ id: r.dossie.id, os: {}, nome: n, criado: r.dossie.criado }])); dsAbre(r.dossie.id); });
  };
}
// aba Dossiê dentro do projeto do cliente
function dsDaOs(c) {
  var abre = function (l) {
    var d = (l || []).filter(function (x) { return x.os.numero && String(x.os.numero) === String(c.os.numero); })[0];
    if (d) { dsAbre(d.id, c.pid); return true; }
  };
  if (abre(guardado('sm_doss'))) return;
  chama('dossies', {}, function (r) { guardar('sm_doss', r.dossies); if (!abre(r.dossies)) aviso('Nenhum dossiê vinculado a esta OS. Vincule no SketchUp: Painel da OS › Dossiê.', false, 5000); });
}

// ---------------------------------------------------------------- dossiê
function dsAbre(id, pid) {
  if (DS.id !== id) { DS.fase = 'contato'; DS.doc = null; DS.erro = ''; }
  DS.id = id; DS.volta = pid || null; DS.amb = ''; S.tela = 'dosd';
  DS.doc = guardado('sm_dos_' + id);
  dsFilaFotos(function () { if (DS.id === id && DS.doc && (S.tela === 'dosd' || S.tela === 'dosa')) dsRefaz(); dsEnviar(); });
  if (DS.doc) dsTela(); else { cab('Carregando…', true, false); $('#app').innerHTML = '<div class="vazio">Carregando…</div>'; }
  var gr = DS.grav; // gravou enquanto lia: a leitura é mais velha que o que já temos
  (DS.doc ? ler : chama)('dossie', { id: id }, function (r) {
    var a = JSON.stringify(DS.doc); if (DS.id !== id || (DS.doc && gr !== DS.grav)) return;
    dsReceber(r.dossie);
    var f = document.activeElement; if (JSON.stringify(DS.doc) !== a && (S.tela === 'dosd' || S.tela === 'dosa') && !(f && f.closest && f.closest('#app') && /INPUT|TEXTAREA|SELECT/.test(f.tagName))) dsRefaz();
  });
}
function dsRefaz() { if (!DS.doc) return; if (S.tela === 'dosp') { if (PL.fo && $('#pl-fo')) plFotos(PL.fo[0], PL.fo[1]); return; } if (S.tela === 'dosa') dsAmb(); else if (S.tela === 'dosd') dsTela(); }
function dsVivos(o) { o = o || {}; return Object.keys(o).filter(function (k) { return o[k] && !o[k].apagado; }); }
function dsCampo(base, f, val, pode) {
  var p = base + '/' + f[0], t = f[2], dis = pode ? '' : ' disabled', v = val == null ? '' : val;
  if (!pode && v === '') return '';
  if (Array.isArray(t)) return '<label>' + f[1] + '</label><select data-p="' + p + '"' + dis + '>' + t.map(function (o) { return '<option value="' + o + '"' + (o === v ? ' selected' : '') + '>' + (o || '—') + '</option>'; }).join('') + '</select>';
  if (t === 'area') return '<label>' + f[1] + '</label><textarea data-p="' + p + '" rows="' + Math.min(8, Math.max(2, String(v).split('\n').length)) + '" maxlength="8000"' + dis + '>' + esc(v) + '</textarea>';
  return '<label>' + f[1] + '</label><input data-p="' + p + '"' + (t === 'n' ? ' data-n="1" inputmode="decimal"' : t === 'tel' || t === 'email' || t === 'date' ? ' type="' + t + '"' : '') + ' maxlength="500" value="' + esc(t === 'n' && v !== '' ? mm(v) : v) + '"' + dis + '>';
}
function dsTopo() { return '<div id="ds-st" class="ds-s"></div>'; }
function dsTela() {
  var d = DS.doc, ab = temP('valores') ? [['contato', 'Contato'], ['prop', 'Proposta'], ['tec', 'Ambientes'], ['check', 'Checklist'], ['dec', 'Decisões']] : [['contato', 'Contato'], ['tec', 'Ambientes'], ['check', 'Checklist'], ['dec', 'Decisões']], h = '';
  S.tela = 'dosd'; if (!temP('valores') && DS.fase === 'prop') DS.fase = 'contato';
  cab((d.contato && d.contato.nome) || 'Dossiê', true, false);
  var os = d.os || {};
  h = '<div class="info" style="margin:0 2px">' + (os.numero ? 'OS ' + esc(os.numero) + (os.descricao ? ' · ' + esc(os.descricao) : '') : 'Sem OS') + (temP('dosadm') ? ' · <a class="lnk2" data-dsos="1">' + (os.numero ? 'Trocar OS' : 'Vincular OS') + '</a>' : '') + (d.lib && d.lib.ok ? ' · <b style="color:var(--vd)">Liberado</b>' : '') + '</div>' + dsTopo() +
    '<div class="ds-f">' + ab.map(function (a) { return '<button class="chip' + (DS.fase === a[0] ? ' on' : '') + '" data-fs="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>';
  if (DS.fase === 'contato') {
    var c = d.contato || {};
    if (c.tel || c.end) h += '<div class="g2" style="margin-bottom:10px">' + (c.tel ? '<a class="bt o" style="text-align:center;text-decoration:none" href="tel:' + esc(String(c.tel).replace(/[^\d+]/g, '')) + '">Ligar</a>' : '') + (c.end ? '<a class="bt o" style="text-align:center;text-decoration:none" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.end) + '">Mapa</a>' : '') + '</div>';
    h += '<div class="box">' + DS_CONTATO.map(function (f) { return f[2] === 'adm' && !temP('valores') ? '' : dsCampo('contato', f, c[f[0]], temP('dosadm')); }).join('') + '</div><div class="cli-g">Fotos iniciais e referências</div><div class="box">' + dsFotosHtml('', 'ini', temP('dosadm')) + '</div>' + (temP('dosadm') ? '<button class="bt x" id="ds-rm">Remover cliente</button>' : '');
  } else if (DS.fase === 'prop') h += '<div class="box">' + DS_PROP.map(function (f) { return dsCampo('prop', f, (d.prop || {})[f[0]], temP('dosadm')); }).join('') + '</div>';
  else if (DS.fase === 'tec') {
    h += dsVivos(d.amb).sort(function (a, b) { return (d.amb[a].ord || 0) - (d.amb[b].ord || 0); }).map(function (k) {
      var a = d.amb[k], ms = dsVivos(a.med), fi = ms.filter(function (m) { return dsFina(a.med[m]) != null; }).length, al = ms.filter(function (m) { return dsAviso(a.med[m]); }).length;
      var pw = plParedes(k, 'f'), pm = pw.filter(function (w) { return dsFina(w.w) != null; }).length; al += pw.filter(function (w) { return dsAviso(w.w); }).length; ms = ms.concat(pw); fi += pm;
      return '<div class="cli" data-am="' + esc(k) + '"><div class="t"><b>' + esc(a.nome) + '</b><span>' + (al ? '⚠ ' + al : '') + (temP('dosadm') ? ' <button class="ds-l x" style="margin:0;padding:2px 6px" data-az="' + esc(k) + '">Remover</button>' : '') + '</span></div><div class="sit">' + (ms.length ? 'Medida fina ' + fi + ' de ' + ms.length : 'Sem medidas') + ' · ' + dsFotosDe(k).length + ' fotos</div></div>';
    }).join('') || '<div class="vazio" style="padding:24px">Nenhum ambiente ainda.</div>';
    if (dsPodeTec()) h += '<button class="bt o" id="ds-am">+ Ambiente</button>';
    var rmv = temP('dosadm') ? Object.keys(d.amb || {}).filter(function (k) { return d.amb[k] && d.amb[k].apagado && d.amb[k].nome; }) : [];
    if (rmv.length) h += '<details><summary>Ambientes removidos · ' + rmv.length + '</summary><div class="box">' + rmv.map(function (k) { return '<div class="ds-it"><b>' + esc(d.amb[k].nome) + '</b><button class="ds-l" data-ar="' + esc(k) + '">Restaurar</button></div>'; }).join('') + '</div></details>';
    h += '<div class="cli-g">Anotações gerais</div>' + dsNotas('');
  } else if (DS.fase === 'check') {
    var pd = dsPodeTec(), ck = d.check || {}, ex = Object.keys(ck).filter(function (k) { return ck[k].nome && !ck[k].apagado; });
    h += '<div class="box" style="padding:2px 14px">' + DS_CHECK.concat(ex.map(function (k) { return [k, ck[k].nome]; })).map(function (i) { var x = ck[i[0]] || {}; return '<label class="ds-ck" style="margin:0;color:var(--tx);font-size:15px"><input type="checkbox" data-ck2="' + esc(i[0]) + '"' + (x.ok ? ' checked' : '') + (pd ? '' : ' disabled') + '><span>' + esc(i[1]) + (x.por && x.em ? '<small>' + esc(x.por) + ' · ' + esc(x.em) + '</small>' : '') + '</span></label>'; }).join('') + '</div>';
    if (pd) h += '<button class="ds-l" id="ds-ci">+ Item</button><button class="bt' + (d.lib && d.lib.ok ? ' c' : '') + '" id="ds-lib" style="margin-top:10px">' + (d.lib && d.lib.ok ? 'Tirar a liberação' : 'Liberar para produção') + '</button>';
    if (d.lib && d.lib.ok) h += '<div class="info">Liberado por ' + esc(d.lib.por) + ' em ' + esc(d.lib.em) + (d.lib.falta ? ' com ' + d.lib.falta + ' item(ns) em aberto' : '') + '</div>';
  } else {
    var dc = d.dec || {};
    if (dsPodeTec()) h += '<div class="box"><textarea id="ds-dt" rows="2" placeholder="O que foi decidido" maxlength="4000"></textarea><button class="bt" id="ds-dok" style="margin-top:8px">Registrar decisão</button></div>';
    var ks = dsVivos(dc).filter(function (k) { return dc[k].t; }).reverse();
    h += ks.length ? '<div class="box" style="padding:2px 14px">' + ks.map(function (k) { return '<div class="ds-it"><div class="ds-n">' + esc(dc[k].t) + '</div><div class="info">' + esc(dc[k].quem || '') + ' · ' + esc(dc[k].quando || '') + '</div></div>'; }).join('') + '</div>' : '<div class="vazio" style="padding:24px">Nenhuma decisão registrada.</div>';
    h += '<button class="bt c" id="ds-h">Ver tudo que foi alterado</button>';
  }
  $('#app').innerHTML = h; dsStatus(); dsMinis(); dsLigar();
}
function dsNotas(amb) {
  var n = DS.doc.notas || {}, pd = dsPodeTec(), ks = dsVivos(n).filter(function (k) { return n[k].t && (n[k].amb || '') === amb; });
  ks.sort(function (a, b) { return (!!n[a].res - !!n[b].res) || (!!n[b].imp - !!n[a].imp); });
  return '<div class="box">' + (pd ? '<textarea id="ds-nt" rows="2" placeholder="Detalhe importante…" maxlength="4000"></textarea><div class="g2" style="margin-top:8px"><button class="bt c" data-nn="0">Anotar</button><button class="bt c" data-nn="1" style="color:#b45309">⚠ Importante</button></div>' : '') +
    ks.map(function (k) { var x = n[k]; return '<div class="ds-it"><div class="ds-n' + (x.res ? ' r' : '') + '">' + (x.imp ? '⚠ ' : '') + esc(x.t) + '</div><div class="info">' + esc(x.quem || '') + ' · ' + esc(x.quando || '') + (x.res ? ' · resolvido' + (x.por ? ' por ' + esc(x.por) : '') : '') + '</div>' + (pd ? '<button class="ds-l" data-nr="' + esc(k) + '">' + (x.res ? 'Reabrir' : 'Resolvido') + '</button><button class="ds-l" data-ni="' + esc(k) + '">' + (x.imp ? 'Tirar ⚠' : 'Marcar ⚠') + '</button><button class="ds-l x" data-nx="' + esc(k) + '">Apagar</button>' : '') + '</div>'; }).join('') + (pd || ks.length ? '' : '<div class="info">Nenhuma anotação.</div>') + '</div>';
}
// medida fina que vale: a menor das tiradas
function dsFina(m) { var l = [m.fina, m.fb, m.fm, m.fc].filter(function (v) { return v != null && v !== ''; }).map(Number); return l.length ? Math.min.apply(0, l) : null; }
function dsAviso(m) {
  var f = dsFina(m), o = [], l = [m.fb, m.fm, m.fc].filter(function (v) { return v != null && v !== ''; }).map(Number);
  if (f != null && m.ini != null && m.ini !== '' && Math.abs(f - m.ini) > 10) o.push('Diferença de ' + mm(Math.abs(f - m.ini)) + ' mm da inicial');
  if (l.length > 1 && Math.max.apply(0, l) - Math.min.apply(0, l) > 10) o.push('Varia ' + mm(Math.max.apply(0, l) - Math.min.apply(0, l)) + ' mm entre embaixo, meio e em cima');
  return o.join(' · ');
}
function dsAmb() {
  var d = DS.doc, a = d.amb && d.amb[DS.amb], k = DS.amb, b = 'amb/' + k, pd = dsPodeTec(), h;
  if (!a || a.apagado) { S.tela = 'dosd'; dsTela(); return; }
  S.tela = 'dosa'; cab(a.nome, true, false);
  h = dsTopo() + (temP('dosadm') ? '<div class="box">' + dsCampo(b, ['nome', 'Ambiente'], a.nome, true) + dsCampo(b, ['pedido', 'O que o cliente quer aqui', 'area'], a.pedido, true) + '</div>' : a.pedido ? '<div class="box"><b>O que o cliente quer</b><div class="ds-n">' + esc(a.pedido) + '</div></div>' : '');
  var ms = dsVivos(a.med);
  h += '<div class="cli-g">Planta</div><div class="box" style="padding:8px">' + plMini(k) + '<button class="bt" id="ds-pl">' + (dsVivos(a.par).length ? 'Abrir planta e 3D' : pd ? 'Desenhar a planta' : 'Planta') + '</button></div>';
  h += '<details' + (ms.length ? ' open' : '') + '><summary>Medidas avulsas (mm)' + (ms.length ? ' · ' + ms.length : '') + '</summary>' + (pd ? dsTrHtml() : '') + '<div class="box">' + ms.map(function (m) {
    var x = a.med[m], p = b + '/med/' + m, tem3 = [x.fb, x.fm, x.fc].some(function (v) { return v != null && v !== ''; }), ab = tem3 || DS.ab3 === m, nm = temP('dosadm') || (pd && (x.ini == null || x.ini === ''));
    return '<div class="ds-it">' + (nm ? '<input data-p="' + p + '/nome" placeholder="O que é (ex.: parede da pia)" maxlength="200" value="' + esc(x.nome || '') + '">' : '<b>' + esc(x.nome || 'Medida') + '</b>') +
      '<div class="g2">' + '<div>' + (temP('dosadm') ? dsCampo(p, ['ini', 'Inicial', 'n'], x.ini, true) : '<label>Inicial</label><div style="padding:11px 0"><b>' + (x.ini != null && x.ini !== '' ? mm(x.ini) : '—') + '</b></div>') + '</div><div>' + (pd ? dsCampo(p, ['fina', 'Fina', 'n'], x.fina, true) : '<label>Fina</label><div style="padding:11px 0"><b>' + (dsFina(x) != null ? mm(dsFina(x)) : '—') + '</b></div>') + '</div></div>' +
      (ab ? '<div class="g3">' + [['fb', 'Embaixo', 'n'], ['fm', 'Meio', 'n'], ['fc', 'Em cima', 'n']].map(function (f) { return '<div>' + dsCampo(p, f, x[f[0]], pd) + '</div>'; }).join('') + '</div>' : '') +
      '<div class="ds-av" data-av="' + esc(m) + '">' + (dsAviso(x) ? '⚠ ' + dsAviso(x) : '') + '</div>' + (x.por && x.em ? '<div class="info">Fina: ' + esc(x.por) + ' · ' + esc(x.em) + '</div>' : '') +
      (pd && !ab ? '<button class="ds-l" data-m3="' + esc(m) + '">+ embaixo, meio e em cima</button>' : '') + (nm ? '<button class="ds-l x" data-mx="' + esc(m) + '">Apagar</button>' : '') + '</div>';
  }).join('') + (pd ? '<button class="ds-l" id="ds-mm">+ Medida</button>' : ms.length ? '' : '<div class="info">Nenhuma medida.</div>') + '</div></details>';
  DS_TEC.forEach(function (g) { var c = g[1].map(function (f) { return dsCampo(b + '/tec', f, (a.tec || {})[f[0]], pd); }).join(''); if (c) h += '<div class="cli-g">' + g[0] + '</div><div class="box">' + c + '</div>'; });
  var es = dsVivos(a.ele);
  if (pd || es.length) h += '<div class="cli-g">Eletrodomésticos</div><div class="box">' + es.map(function (e) {
    var x = a.ele[e], p = b + '/ele/' + e, c = function (i) { return '<div>' + dsCampo(p, DS_ELE[i], x[DS_ELE[i][0]], pd) + '</div>'; };
    return '<div class="ds-it"><div class="g2">' + c(0) + c(1) + '</div><div class="g3">' + c(2) + c(3) + c(4) + '</div>' + c(5) + (pd ? '<button class="ds-l x" data-ex="' + esc(e) + '">Apagar</button>' : '') + '</div>';
  }).join('') + (pd ? '<button class="ds-l" id="ds-ee">+ Eletrodoméstico</button>' : '') + '</div>';
  h += '<div class="cli-g">Anotações</div>' + dsNotas(k);
  if (temP('dosadm') || dsFotosDe(k, 'ini').length) h += '<div class="cli-g">Fotos iniciais</div><div class="box">' + dsFotosHtml(k, 'ini', temP('dosadm')) + '</div>';
  h += '<div class="cli-g">Fotos técnicas</div><div class="box">' + dsFotosHtml(k, 'tec', pd) + '</div>' + (temP('dosadm') ? '<button class="bt x" id="ds-ax">Remover ambiente</button>' : '');
  $('#app').innerHTML = h; dsStatus(); dsMinis(); dsLigar();
}
function dsCada(s, f) { [].forEach.call(document.querySelectorAll('#app ' + s), f); }
function dsAmbRm(k) { if (confirm('Remover o ambiente ' + DS.doc.amb[k].nome + '?\nDá para restaurar em Ambientes removidos.')) { dsSet(['amb', k, 'apagado'], true); dsTela(); } }
function dsLigar() {
  var d = DS.doc, b = ['amb', DS.amb];
  dsCada('[data-fs]', function (e) { e.onclick = function () { DS.fase = e.dataset.fs; dsTela(); window.scrollTo(0, 0); }; });
  dsCada('[data-am]', function (e) { e.onclick = function () { DS.amb = e.dataset.am; dsAmb(); }; });
  dsCada('[data-az]', function (e) { e.onclick = function (ev) { ev.stopPropagation(); dsAmbRm(e.dataset.az); }; });
  dsCada('[data-ar]', function (e) { e.onclick = function () { dsSet(['amb', e.dataset.ar, 'apagado'], false); dsTela(); }; });
  dsCada('[data-fv]', function (e) { e.onclick = function () { dsVer(e.dataset.fv); }; });
  dsCada('[data-fn]', function (e) { e.onchange = function () { var q = e.dataset.fn.split('|'); if (e.files.length) dsFotoNova(e.files, { amb: q[0], fase: q[1], cat: 'Geral' }); e.value = ''; }; });
  dsCada('[data-ck2]', function (e) { e.onchange = function () { dsSet(['check', e.dataset.ck2, 'ok'], e.checked); dsTela(); }; });
  dsCada('[data-nn]', function (e) { e.onclick = function () {
    var t = $('#ds-nt').value.trim(), k = dsId('n'); if (!t) { aviso('Escreva a anotação.', true); return; }
    if (S.tela === 'dosa') dsSet(['notas', k, 'amb'], DS.amb);
    dsSet(['notas', k, 't'], t); if (e.dataset.nn === '1') dsSet(['notas', k, 'imp'], true); dsRefaz();
  }; });
  dsCada('[data-nr]', function (e) { e.onclick = function () { dsSet(['notas', e.dataset.nr, 'res'], !d.notas[e.dataset.nr].res); dsRefaz(); }; });
  dsCada('[data-ni]', function (e) { e.onclick = function () { dsSet(['notas', e.dataset.ni, 'imp'], !DS.doc.notas[e.dataset.ni].imp); dsRefaz(); }; });
  dsCada('[data-nx]', function (e) { e.onclick = function () { if (confirm('Apagar esta anotação?')) { dsSet(['notas', e.dataset.nx, 'apagado'], true); dsRefaz(); } }; });
  dsCada('[data-m3]', function (e) { e.onclick = function () { DS.ab3 = e.dataset.m3; dsAmb(); }; });
  dsCada('[data-mx]', function (e) { e.onclick = function () { if (confirm('Apagar esta medida?')) { dsSet(b.concat(['med', e.dataset.mx, 'apagado']), true); dsAmb(); } }; });
  dsCada('[data-ex]', function (e) { e.onclick = function () { if (confirm('Apagar este aparelho?')) { dsSet(b.concat(['ele', e.dataset.ex, 'apagado']), true); dsAmb(); } }; });
  var L = function (s, f) { var e = $(s); if (e) e.onclick = f; };
  L('#ds-am', function () { var n = prompt('Nome do ambiente (ex.: Cozinha)'); n = n && n.trim().slice(0, 100); if (!n) return; var k = dsId('a'); dsSet(['amb', k, 'nome'], n); if (temP('dosadm')) dsSet(['amb', k, 'ord'], Date.now()); DS.amb = k; dsAmb(); });
  L('#ds-mm', function () { var k = dsId('m'); dsSet(b.concat(['med', k, 'nome']), 'Medida ' + (dsVivos(d.amb[DS.amb].med).length + 1)); dsAmb(); });
  L('#ds-ee', function () { dsSet(b.concat(['ele', dsId('e'), 'nome']), 'Aparelho'); dsAmb(); });
  L('#ds-ax', function () { dsAmbRm(DS.amb); }); L('#ds-rm', function () { dsRemover(DS.id, (d.contato && d.contato.nome) || ''); });
  L('#ds-dok', function () { var t = $('#ds-dt').value.trim(); if (!t) return; dsSet(['dec', dsId('d'), 't'], t); dsTela(); });
  L('#ds-ci', function () { var n = prompt('Novo item do checklist'); n = n && n.trim().slice(0, 200); if (n) { dsSet(['check', dsId('x'), 'nome'], n); dsTela(); } });
  L('#ds-lib', function () {
    if (d.lib && d.lib.ok) { if (confirm('Tirar a liberação para produção?')) { dsSet(['lib', 'ok'], false); dsTela(); } return; }
    var ck = d.check || {}, f = DS_CHECK.map(function (i) { return i[0]; }).concat(Object.keys(ck).filter(function (k) { return ck[k].nome && !ck[k].apagado; })).filter(function (k) { return !(ck[k] && ck[k].ok); }).length;
    if (!confirm(f ? 'Faltam ' + f + ' item(ns) do checklist. Liberar mesmo assim?' : 'Liberar para produção?')) return;
    dsSet(['lib', 'falta'], f); dsSet(['lib', 'ok'], true); dsTela();
  });
  L('#ds-h', dsHist); L('#ds-tr', dsTrena); L('#ds-pl', function () { plAbre(DS.amb); });
}
$('#app').addEventListener('change', function (e) {
  var i = e.target, p = i.dataset && i.dataset.p; if (!p || (S.tela !== 'dosd' && S.tela !== 'dosa')) return;
  p = p.split('/'); var v = i.value.trim();
  if (p[p.length - 1] === 'nome' && p.length < 4 && !v) { aviso('O nome não pode ficar vazio.', true); dsRefaz(); return; }
  if (i.dataset.n) { if (v === '') v = null; else { v = dsMm(v); if (!(v >= 0)) { aviso('Medida inválida.', true); i.value = ''; return; } } }
  if (i.dataset.n && v != null) i.value = mm(v);
  dsSet(p, v);
  if (p[2] === 'med') { var m = DS.doc.amb[p[1]].med[p[3]], a = document.querySelector('[data-av="' + p[3] + '"]'); if (a) a.textContent = dsAviso(m) ? '⚠ ' + dsAviso(m) : ''; }
  if (p[0] === 'contato' && p[1] === 'nome') $('#titulo').textContent = v;
});
// ---------------------------------------------------------------- trena laser
// "3,245 m" (trena em modo teclado) → 3245; número com 3 casas sem unidade também é metro; o resto é mm
function dsMm(s) {
  var m = String(s).trim().toLowerCase().match(/^(\d*[.,]?\d+)\s*(mm|cm|m)?$/); if (!m) return NaN;
  var v = Number(m[1].replace(',', '.')), k = m[2] === 'm' || (!m[2] && /[.,]\d{3,}$/.test(m[1]) && v < 100) ? 1000 : m[2] === 'cm' ? 10 : 1;
  return Math.round(v * k * 10) / 10;
}
var TR = { dev: null, ch: null, alvo: '', nome: '' };
var TR_BOSCH = ['02a6c0d0-0451-4000-b000-fb3210111989', '02a6c0d1-0451-4000-b000-fb3210111989'], TR_LEICA = ['3ab10100-f831-4395-b29d-570977d5bf94', '3ab10101-f831-4395-b29d-570977d5bf94'];
function dsTrHtml() { return '<button class="bt c" id="ds-tr" style="margin-bottom:8px">' + (TR.dev ? '● Trena: ' + esc(TR.nome) + ' (desconectar)' : 'Conectar trena laser') + '</button>'; }
function dsTrBt() { if ($('#pl-tr')) $('#pl-tr').textContent = TR.dev ? '● Trena' : 'Trena'; var b = $('#ds-tr'); if (b) b.textContent = TR.dev ? '● Trena: ' + TR.nome + ' (desconectar)' : 'Conectar trena laser'; }
function dsTrena() {
  if (TR.dev) { try { TR.dev.gatt.disconnect(); } catch (e) {} TR.dev = null; dsTrBt(); return; }
  if (!navigator.bluetooth) { aviso('Este navegador não conecta por Bluetooth (no iPhone não é possível). Digite à mão ou use a trena em modo teclado.', true, 7000); return; }
  var dev;
  navigator.bluetooth.requestDevice({ filters: [{ namePrefix: 'Bosch' }, { namePrefix: 'GLM' }, { namePrefix: 'PLR' }, { namePrefix: 'DISTO' }, { services: [TR_LEICA[0]] }], optionalServices: [TR_BOSCH[0], TR_LEICA[0]] })
    .then(function (d) { dev = d; aviso('Conectando…', false, 0); return d.gatt.connect(); })
    .then(function (g) {
      return g.getPrimaryService(TR_LEICA[0]).then(function (s) { return s.getCharacteristic(TR_LEICA[1]).then(function (c) { return [c, false]; }); },
        function () { return g.getPrimaryService(TR_BOSCH[0]).then(function (s) { return s.getCharacteristic(TR_BOSCH[1]).then(function (c) { return [c, true]; }); }); });
    })
    .then(function (x) {
      x[0].addEventListener('characteristicvaluechanged', function (e) { dsTrLeu(e.target.value, x[1]); });
      return x[0].startNotifications().then(function () { return x[1] ? x[0].writeValue(new Uint8Array([0xC0, 0x55, 0x02, 0x01, 0x00, 0x1A])) : null; });
    })
    .then(function () { TR.dev = dev; TR.nome = dev.name || 'conectada'; dev.addEventListener('gattserverdisconnected', function () { if (TR.dev === dev) { TR.dev = null; dsTrBt(); aviso('Trena desconectada.', true); } }); aviso('Trena conectada. Toque no campo e meça.'); dsTrBt(); })
    .catch(function (e) { aviso(''); try { if (dev) dev.gatt.disconnect(); } catch (x) {} if (!e || e.name !== 'NotFoundError') aviso('Não conectou nesta trena. Digite à mão.', true, 5000); });
}
function dsTrLeu(dv, bosch) {
  var m = 0;
  if (bosch) { if (dv.byteLength < 11 || dv.getUint8(0) !== 0xC0 || dv.getUint8(1) !== 0x55 || dv.getUint8(2) !== 0x10 || dv.getUint8(3) !== 0x06) return; m = dv.getFloat32(7, true); }
  else { if (dv.byteLength < 4) return; m = dv.getFloat32(0, true); }
  if (!(m > 0.01 && m < 300)) return;
  if (S.tela === 'dosp') { if (!$('#pl-fo')) plTrena(Math.round(m * 10000) / 10); return; }
  var i = TR.alvo && document.querySelector('#app [data-p="' + TR.alvo + '"]:not(:disabled)');
  if (!i || S.tela !== 'dosa') { aviso('Trena: ' + mm(Math.round(m * 1000)) + ' mm. Toque no campo antes de medir.', false, 4000); return; }
  i.value = mm(Math.round(m * 10000) / 10); i.dispatchEvent(new Event('change', { bubbles: true }));
  aviso(mm(Math.round(m * 10000) / 10) + ' mm'); if (navigator.vibrate) navigator.vibrate(60);
  // próximo campo: só passa para outra medida FINA vazia (nunca escreve na inicial sem tocar)
  var l = [].filter.call(document.querySelectorAll('#app [data-n][data-p]:not(:disabled)'), function (x) { return x.dataset.p.split('/')[4] === TR.alvo.split('/')[4] && x.dataset.p.split('/')[2] === 'med'; }), k = l.indexOf(i);
  if (k >= 0 && l[k + 1] && l[k + 1].value === '') { TR.alvo = l[k + 1].dataset.p; l[k + 1].focus({ preventScroll: false }); } else { TR.alvo = ''; i.blur(); }
}
$('#app').addEventListener('focusin', function (e) { if (e.target.dataset && e.target.dataset.n) TR.alvo = e.target.dataset.p; });
function dsHist() {
  S.tela = 'dosh'; cab('Alterações', true, false); $('#app').innerHTML = '<div class="vazio">Carregando…</div>';
  var rot = {}; DS_CONTATO.concat(DS_PROP, DS_ELE, DS_CHECK).forEach(function (f) { rot[f[0]] = f[1]; }); DS_TEC.forEach(function (g) { g[1].forEach(function (f) { rot[f[0]] = f[1]; }); });
  var x2 = { ini: 'Inicial', fina: 'Fina', fb: 'Embaixo', fm: 'Meio', fc: 'Em cima', ang: 'Ângulo inicial', fang: 'Ângulo fino', dir: 'Direção', ord: 'Ordem', fech: 'Planta fechada', fonly: 'Criado na fina', foff: 'Tirado na fina', rp: 'Rodapé', rt: 'Rodateto', rph: 'Rodapé altura', rpe: 'Rodapé espessura', rth: 'Rodateto altura', rte: 'Rodateto espessura', rp_h: 'Rodapé altura', rp_e: 'Rodapé espessura', rt_h: 'Rodateto altura', rt_e: 'Rodateto espessura', esp: 'Espessura', flarg: 'Largura fina', falt: 'Altura fina', fpeit: 'Peitoril fino', fdist: 'Distância fina', fref: 'Referência', peit: 'Peitoril', dist: 'Distância', tipo: 'Tipo', ref: 'Referência', prof: 'Profundidade', base: 'Altura do piso', d1: 'Distância 1', d2: 'Distância 2', r1: 'Referência 1', r2: 'Referência 2', fr1: 'Referência 1', fr2: 'Referência 2', fprof: 'Profundidade fina', fbase: 'Altura do piso fina', d: 'Distância', z: 'Altura do centro', fd: 'Distância fina', fz: 'Altura do centro fina', r: 'Referência', rv: 'Altura a partir de', fr: 'Referência', frv: 'Altura a partir de', mod: 'Modelo', fd1: 'Distância 1 fina', fd2: 'Distância 2 fina', apagado: 'Apagado', t: 'Texto', imp: '⚠', res: 'Resolvido', ok: 'Marcado', leg: 'Legenda', cat: 'Tipo', pedido: 'Pedido', falta: 'Itens em aberto' }, onde = { contato: 'Contato', prop: 'Proposta', notas: 'Anotação', dec: 'Decisão', check: 'Checklist', lib: 'Liberação', fotos: 'Foto' };
  var val = function (v) { return v == null || v === '' ? '—' : v === true ? 'sim' : v === false ? 'não' : String(v).slice(0, 120); };
  chama('dossieHist', { id: DS.id }, function (r) {
    if (S.tela !== 'dosh') return;
    $('#app').innerHTML = '<div class="box">' + (r.itens.map(function (h) {
      var p = h.p.split('/'), k = p[p.length - 1], a = p[0] === 'amb' ? DS.doc.amb[p[1]] : null, it = a && p.length === 5 && a[p[2]] && a[p[2]][p[3]], w = a ? a.nome + (p[2] === 'par' ? ' · parede' : p[2] === 'ab' ? ' · porta/janela' : p[2] === 'pd' ? ' · pé-direito' : p[2] === 'pin' ? ' · ponto de foto' : p[2] === 'ob' ? ' · coluna/viga/recuo' : p[2] === 'pt' ? ' · ' + ((it && it.tipo) || 'ponto') : '') + (it && it.nome ? ' · ' + it.nome : '') : p[0] === 'check' ? 'Checklist · ' + (rot[p[1]] || (DS.doc.check[p[1]] || {}).nome || '') : onde[p[0]] || p[0];
      return '<div class="hi"><div class="hq"><b>' + esc(h.quem) + '</b><span>' + esc(h.q) + '</span></div><div class="hd">' + esc(w) + ' · ' + esc(x2[k] || rot[k] || k) + ': ' + esc(val(h.de)) + ' → <b>' + esc(val(h.para)) + '</b></div></div>';
    }).join('') || '<div class="vazio">Nada alterado ainda.</div>') + '</div>';
  });
}
function dsVoltar() { // true = tratou
  if (S.tela === 'dosp') { plSair(); return true; }
  if (S.tela === 'dosa') { S.tela = 'dosd'; dsTela(); return true; }
  if (S.tela === 'dosh') { dsTela(); return true; }
  if (S.tela === 'dosd') { if (DS.volta) { S.aba = 'etapas'; cliente(DS.volta); } else dossies(); return true; }
  if (S.tela === 'dosn') { dossies(); return true; }
  if (S.tela === 'dos') { clientes(); return true; }
  return false;
}
function dsPendentes() { return dsFila().length + DS.fotos.length; }
function dsLimpar() { // saiu da conta de propósito
  try { localStorage.removeItem('sm_dosf'); } catch (e) {}
  DS.fotos = []; DS.mini = {}; DS.doc = null; DS.id = '';
  dsTx('fila', function (s) { return s.clear(); }); dsTx('img', function (s) { return s.clear(); });
}
if (S.tok) dsFilaFotos(dsEnviar);
