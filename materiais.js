// Studio Mob 18/12: MATERIAIS — estoque com preço, compras, retiradas por OS, pedidos de compra e material gasto em cada OS
var MAT = { d: guardado('sm_mat'), q: '', ab: {}, i: '', volta: null, f: null };
var MAT_N = { compra: 'Compra', retirada: 'Retirada', devolucao: 'Devolução', contagem: 'Contagem', corte: 'Chapa cortada' };
function mq(v) { return (Math.round(Number(v) * 1000) / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 3 }); }
function mr(v) { return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
function mv(s) { s = String(s == null ? '' : s).trim().replace(/^R\$\s*/, ''); if (!s) return ''; if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; }
function mu(n, un) { return mq(n) + ' ' + (un === 'un' ? (Math.abs(n) === 1 ? 'unidade' : 'unidades') : un); }
function mop() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
function mdt(t) { var d = new Date(t), z = function (n) { return ('0' + n).slice(-2); }; return z(d.getDate()) + '/' + z(d.getMonth() + 1) + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
function mi(id) { return MAT.d.itens.filter(function (i) { return i.id === id; })[0]; }
function mTodos(sel, fn) { [].forEach.call(document.querySelectorAll(sel), fn); }
function matGuarda(r) { MAT.d = r; guardar('sm_mat', r); }
function matSincar(depois) { if (MAT.si) return; MAT.si = 1; rodar('matSincar', { tok: S.tok, quem: S.nome }, function (r) { MAT.si = 0; if (r && r.mudou) depois(); }, function () { MAT.si = 0; }); } // confere as chapas cortadas sem segurar a tela
function matVolta() { var v = MAT.volta; MAT.volta = null; if (v) v(); else matTela(); }
function matTela() {
  S.tela = 'mat'; cab('Estoque', false, false); var pinta = function () { if (S.tela !== 'mat') return; ({ mat: matLista, ped: matPeds, mov: matMovs })[matSub()](); };
  if (MAT.d) pinta(); else { $('#app').innerHTML = matAbas(matSub()) + '<div class="vazio">Carregando…</div>'; matLigaAbas(); }
  (MAT.d ? ler : chama)('materiais', {}, function (r) { if (r.deve) matSincar(function () { if (S.tela === 'mat') matTela(); }); r.deve = 0; var a = JSON.stringify(MAT.d); matGuarda(r); if (a !== JSON.stringify(r)) { var f = document.activeElement; if (f && f.id === 'mt-q') matCards(); else pinta(); } });
}
function matCorpo(h) { $('#app').innerHTML = matAbas(matSub()) + h; matLigaAbas(); }
// ---------- materiais
function matLista() {
  var d = MAT.d, val = temP('valores') ? d.itens.reduce(function (t, i) { return t + Math.max(0, i.s) * (i.med || 0); }, 0) : 0;
  matCorpo('<div class="mt-a">' + (temP('entrada') ? '<button class="bt" id="mt-c">Lançar compra</button>' : '') + (temP('retirada') ? '<button class="bt" id="mt-r">Retirar para OS</button>' : '') + (!temP('entrada') && !temP('retirada') ? '<button class="bt" id="mt-p">Pedir compra</button>' : '') + '</div>' +
    '<div class="barra"><span class="lupa">⌕</span><input id="mt-q" placeholder="Buscar material…" value="' + esc(MAT.q) + '"></div>' + (val ? '<div class="info" style="margin:0 2px 10px">Valor em estoque: <b>' + mr(val) + '</b></div>' : '') + '<div id="mt-l"></div>');
  if ($('#mt-c')) $('#mt-c').onclick = function () { matForm('compra'); }; if ($('#mt-r')) $('#mt-r').onclick = function () { matForm('retirada'); }; if ($('#mt-p')) $('#mt-p').onclick = function () { matPedirF(); };
  $('#mt-q').oninput = function () { MAT.q = this.value; matCards(); }; matCards();
}
function matCards() {
  var q = norm2(MAT.q), l = MAT.d.itens.filter(function (i) { return q.split(/\s+/).every(function (p) { return norm2(i.nome + ' ' + i.local + ' ' + i.forn).indexOf(p) >= 0; }); }).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
  $('#mt-l').innerHTML = TIPOS.map(function (t) {
    var g = l.filter(function (i) { return i.tipo === t[0]; }); if (!g.length) return ''; var ab = q || MAT.ab[t[0]] !== 0, baixo = g.filter(matFalta).length;
    return '<div class="lin' + (ab ? ' ab' : '') + '"><div class="cabe" data-mt="' + t[0] + '">' + t[1] + '<i>' + g.length + (g.length === 1 ? ' item' : ' itens') + (baixo ? ' · <span class="mt-r">' + baixo + ' em falta</span>' : '') + '</i>' + ic('sv', 'sv') + '</div>' + (ab ? '<div class="dentro">' + g.map(matCard).join('') + '</div>' : '') + '</div>';
  }).join('') || '<div class="vazio">' + (q ? 'Nada encontrado.' : 'Nenhum material ainda.<br>Comece lançando uma compra ou uma contagem.') + '</div>' + (!q && temP('estoque') ? '<button class="bt o" id="mt-ct">Contar o que já tem</button>' : '');
  if (!q && temP('estoque') && l.length) $('#mt-l').insertAdjacentHTML('beforeend', '<button class="bt c" id="mt-ct" style="margin:6px 0 30px">Contar o que já tem no estoque</button>');
  if ($('#mt-ct')) $('#mt-ct').onclick = function () { matForm('contagem'); };
  mTodos('[data-mt]', function (e) { e.onclick = function () { MAT.ab[e.dataset.mt] = MAT.ab[e.dataset.mt] === 0 ? 1 : 0; matCards(); }; }); mTodos('#mt-l [data-mi]', function (e) { e.onclick = function () { matVer(e.dataset.mi); }; });
}
function matFalta(i) { return i.s < 0 || i.min > 0 && i.s <= i.min; }
function matCard(i) {
  return '<div class="mt-l" data-mi="' + i.id + '"><span><b>' + esc(i.nome) + '</b>' + (i.s < 0 ? '<br><small class="mt-r">Falta lançar a compra de ' + mu(-i.s, i.un) + '</small>' : matFalta(i) ? '<br><small class="mt-r">Acabando, mínimo ' + mq(i.min) + '</small>' : i.local ? '<br><small>' + esc(i.local) + '</small>' : '') + '</span><span class="mt-n">' + mu(i.s, i.un) + (i.med != null ? '<small>' + mr(i.med) + ' cada</small>' : '') + '</span></div>';
}
function matVer(id) {
  var i = mi(id); if (!i) return matTela(); S.tela = 'matf'; MAT.volta = null; MAT.i = id; cab(i.nome, true, false); var ms = MAT.d.movs.filter(function (m) { return m.i === id; });
  $('#app').innerHTML = '<div class="box"><div class="info" style="margin:0">Em estoque</div><div class="big' + (i.s < 0 ? ' mt-r' : '') + '">' + mu(i.s, i.un) + '</div>' + (i.med != null ? '<div class="info">Preço médio de compra: <b>' + mr(i.med) + '</b> · total ' + mr(Math.max(0, i.s) * i.med) + '</div>' : temP('valores') ? '<div class="info">Ainda sem preço de compra.</div>' : '') +
    '<div class="info">' + [i.min ? 'Mínimo ' + mq(i.min) : '', i.local && 'Local ' + esc(i.local), i.forn && 'Fornecedor ' + esc(i.forn)].filter(Boolean).join(' · ') + '</div></div><div class="acoes" style="margin-bottom:14px">' +
    (temP('entrada') ? '<button class="bt" data-fz="compra">Lançar compra</button>' : '') + (temP('retirada') ? '<button class="bt" data-fz="retirada">Retirar para OS</button>' : '') + (temP('estoque') ? '<button class="bt o" data-fz="contagem">Corrigir contagem</button><button class="bt o" id="mt-ed">Editar</button>' : '') + '<button class="bt c" id="mt-pd">Pedir compra</button></div>' +
    (ms.length ? '<div class="sec">Movimentos</div><div class="box" style="padding:2px 14px">' + ms.map(matMov).join('') + '</div>' : '');
  var volta = function () { matVer(id); };
  mTodos('[data-fz]', function (b) { b.onclick = function () { matForm(b.dataset.fz, { i: id }, volta); }; }); if ($('#mt-ed')) $('#mt-ed').onclick = function () { matEditar(id); }; $('#mt-pd').onclick = function () { matPedirF({ nome: i.nome, un: i.un }, volta); }; matLigaMov(volta);
}
function matEditar(id) {
  var i = mi(id), op = mop(); S.tela = 'matf'; MAT.volta = function () { matVer(id); }; cab('Editar material', true, false);
  $('#app').innerHTML = '<div class="box"><label style="margin-top:0">Nome</label><input id="me-n" maxlength="80" value="' + esc(i.nome) + '"><div class="g2"><div><label>Tipo</label>' + matTipo('me-t', i.tipo) + '</div><div><label>Unidade</label>' + matUn('me-u', i.un) + '</div></div><div class="g2"><div><label>Avisar quando chegar em</label><input id="me-m" inputmode="decimal" value="' + (i.min ? mq(i.min) : '') + '"></div><div><label>Local</label><input id="me-l" maxlength="80" value="' + esc(i.local) + '"></div></div><label>Fornecedor</label><input id="me-f" maxlength="80" value="' + esc(i.forn) + '"></div><button class="bt" id="me-s">Salvar</button>';
  $('#me-s').onclick = function () { var m = mv($('#me-m').value); if (m !== m) { aviso('Quantidade mínima inválida.', true); return; } chama('matCadastro', { op: op, i: id, nome: $('#me-n').value, tipo: $('#me-t').value, un: $('#me-u').value, min: m || 0, local: $('#me-l').value, forn: $('#me-f').value }, function (r) { matGuarda(r); matVer(id); aviso('Salvo'); }); };
}
function matTipo(id, v) { return '<select id="' + id + '">' + [['chapa', 'Chapa'], ['fita', 'Fita de borda'], ['ferragem', 'Ferragem'], ['outro', 'Outro']].map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === v ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select>'; }
function matUn(id, v) { var l = [['un', 'Unidade'], ['m', 'Metro'], ['cx', 'Caixa'], ['rolo', 'Rolo'], ['par', 'Par'], ['kg', 'Kg'], ['L', 'Litro'], ['pct', 'Pacote']]; if (v && !l.some(function (x) { return x[0] === v; })) l.push([v, v]); return '<select id="' + id + '">' + l.map(function (t) { return '<option value="' + esc(t[0]) + '"' + (t[0] === v ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select>'; }
function matSelOs(id, v, vazio) { return '<select id="' + id + '"><option value="">' + vazio + '</option>' + MAT.d.oss.map(function (o) { return '<option value="' + esc(o.os) + '"' + (String(v) === o.os ? ' selected' : '') + '>' + esc(o.cli) + ' · OS ' + esc(o.os) + (o.desc ? ' · ' + esc(o.desc) : '') + '</option>'; }).join('') + '</select>'; }
// ---------- lançar compra / retirada / contagem (vários materiais de uma vez)
function matForm(tp, x, volta) {
  x = x || {}; if (!MAT.d) return chama('materiais', {}, function (r) { matGuarda(r); matForm(tp, x, volta); });
  MAT.f = { tp: tp, op: mop(), os: x.os || '', obs: '', forn: '', ped: x.ped || '', l: [matLinha(x)] }; S.tela = 'matf'; MAT.volta = volta || null; cab({ compra: 'Lançar compra', retirada: 'Retirar para OS', contagem: 'Contagem do estoque' }[tp], true, false); matFormTela();
}
function matLinha(x) { x = x || {}; var i = x.i && mi(x.i); return { nome: i ? i.nome : x.nome || '', n: x.n ? mq(x.n) : '', v: '', tipo: x.tipo || '', un: x.un || 'un' }; }
function matAcha(nome) { var n = norm2(nome); return n && MAT.d.itens.filter(function (i) { return norm2(i.nome) === n; })[0]; }
function matSug(nome) { var n = norm2(nome); return n && MAT.d.sug.filter(function (s) { return norm2(s[0]) === n; })[0]; }
function matLe() { var f = MAT.f; mTodos('[data-ml]', function (e) { var l = f.l[+e.dataset.ml]; ['nome', 'n', 'v', 'tipo', 'un'].forEach(function (k) { var c = e.querySelector('[data-k="' + k + '"]'); if (c) l[k] = c.value; }); }); if ($('#mf-os')) f.os = $('#mf-os').value; if ($('#mf-f')) f.forn = $('#mf-f').value; if ($('#mf-o')) f.obs = $('#mf-o').value; }
function matInfo(l) {
  var f = MAT.f, i = matAcha(l.nome), n = mv(l.n), v = mv(l.v); if (!norm2(l.nome)) return ''; if (i) { var t = 'Tem ' + mu(i.s, i.un); if (f.tp === 'compra' && n > 0 && v > 0) t += ' · total ' + mr(n * v); else if (f.tp === 'retirada' && n > i.s) t = '<span class="mt-r">Só tem ' + mu(Math.max(0, i.s), i.un) + '</span>'; else if (f.tp === 'compra' && i.med != null) t += ' · último médio ' + mr(i.med); return t; }
  return f.tp === 'retirada' ? '<span class="mt-r">Não está no estoque. Escolha da lista.</span>' : 'Material novo' + (n > 0 && v > 0 ? ' · total ' + mr(n * v) : '');
}
function matFormTela(foco) {
  var f = MAT.f, sai = f.tp === 'retirada', prc = f.tp === 'compra' && temP('valores');
  $('#app').innerHTML = '<datalist id="mf-dl">' + MAT.d.itens.filter(function (i) { return !sai || i.s > 0; }).map(function (i) { return '<option value="' + esc(i.nome) + '">' + esc(mu(i.s, i.un)) + '</option>'; }).join('') + (sai ? '' : MAT.d.sug.map(function (s) { return '<option value="' + esc(s[0]) + '"></option>'; }).join('')) + '</datalist><div class="box">' + (sai ? '<label style="margin-top:0">Cliente e OS</label>' + matSelOs('mf-os', f.os, 'Escolha a OS') : f.tp === 'contagem' ? '<div class="info" style="margin:0">Informe quanto existe de verdade. O app corrige o saldo.</div>' : '<label style="margin-top:0">Fornecedor (opcional)</label><input id="mf-f" maxlength="80" value="' + esc(f.forn) + '">') +
    f.l.map(function (l, j) { var i = matAcha(l.nome), novo = !sai && norm2(l.nome) && !i; return '<div class="mt-x" data-ml="' + j + '">' + (f.l.length > 1 ? '<button class="fx" data-mx="' + j + '">Tirar</button>' : '') + '<label>Material</label><input data-k="nome" list="mf-dl" maxlength="80" autocomplete="off" placeholder="Digite para buscar" value="' + esc(l.nome) + '"><div data-novo class="g2"' + (novo ? '' : ' style="display:none"') + '><div><label>Tipo</label>' + matTipo('', l.tipo || 'ferragem').replace('id=""', 'data-k="tipo"') + '</div><div><label>Unidade</label>' + matUn('', l.un).replace('id=""', 'data-k="un"') + '</div></div><div class="' + (prc ? 'g2' : '') + '"><div><label>Quantidade</label><input data-k="n" inputmode="decimal" value="' + esc(l.n) + '"></div>' + (prc ? '<div><label>Valor de cada (R$)</label><input data-k="v" inputmode="decimal" value="' + esc(l.v) + '"></div>' : '') + '</div><div class="info" data-inf>' + matInfo(l) + '</div></div>'; }).join('') +
    '<button class="bt c" id="mf-m" style="margin-top:12px">+ outro material</button><label>Observação (opcional)</label><input id="mf-o" maxlength="160" value="' + esc(f.obs) + '"></div><button class="bt" id="mf-s">' + { compra: 'Salvar compra', retirada: 'Retirar do estoque', contagem: 'Salvar contagem' }[f.tp] + '</button>';
  mTodos('[data-ml]', function (e) { var l = f.l[+e.dataset.ml]; e.oninput = function (ev) { matLe(); if (ev.target.dataset.k === 'nome') { var s = matSug(l.nome), nv = !sai && norm2(l.nome) && !matAcha(l.nome); e.querySelector('[data-novo]').style.display = nv ? '' : 'none'; if (s) { e.querySelector('[data-k="tipo"]').value = s[1]; var u = e.querySelector('[data-k="un"]'); u.value = s[2]; if (!u.value) u.value = 'un'; matLe(); } } e.querySelector('[data-inf]').innerHTML = matInfo(l); }; });
  mTodos('[data-mx]', function (b) { b.onclick = function () { matLe(); f.l.splice(+b.dataset.mx, 1); matFormTela(); }; }); $('#mf-m').onclick = function () { matLe(); f.l.push(matLinha()); matFormTela(1); };
  if (foco) { var c = document.querySelectorAll('[data-k="nome"]'); c[c.length - 1].focus(); } $('#mf-s').onclick = matSalvar;
}
function matSalvar() {
  matLe(); var f = MAT.f, l = [], e = ''; if (f.tp === 'retirada' && !f.os) e = 'Escolha a OS.';
  f.l.forEach(function (x) { if (e || !norm2(x.nome) && !x.n && f.l.length > 1) return; var i = matAcha(x.nome), n = mv(x.n), v = mv(x.v); if (!norm2(x.nome)) e = 'Escolha o material.'; else if (!i && f.tp === 'retirada') e = x.nome + ' não está no estoque.'; else if (n === '' || n !== n || n === 0 && f.tp !== 'contagem') e = 'Informe a quantidade de ' + x.nome + '.'; else if (v !== v) e = 'Valor inválido em ' + x.nome + '.'; else l.push({ i: i ? i.id : '', nome: x.nome, tipo: x.tipo || 'ferragem', un: x.un, n: n, v: v }); });
  var ids = l.map(function (x) { return x.i || norm2(x.nome); }); if (!e && ids.some(function (x, j) { return ids.indexOf(x) !== j; })) e = 'O mesmo material está duas vezes.';
  if (e) { aviso(e, true, 4000); return; }
  if (f.tp === 'compra' && temP('valores') && l.some(function (x) { return x.v === ''; }) && !confirm('Há material sem valor. Salvar assim? Dá para colocar o valor depois, em Movimentos.')) return;
  chama('matLancar', { op: f.op, tp: f.tp, os: f.os, obs: f.obs, forn: f.forn, ped: f.ped, l: l }, function (r) { matGuarda(r); matVolta(); aviso({ compra: 'Compra lançada', retirada: 'Retirada lançada', contagem: 'Contagem salva' }[f.tp]); });
}
// ---------- movimentos
function matMov(m) {
  var i = mi(m.i) || { nome: 'Material', un: 'un' }, sn = m.tp === 'compra' || m.tp === 'devolucao' ? '+' : m.tp === 'contagem' ? (m.n > 0 ? '+' : '−') : '−', o = m.os && MAT.d.oss.filter(function (x) { return x.os === String(m.os); })[0], meu = m.l && (S.adm || m.q === MAT.d.eu && Date.now() - m.t < 864e5);
  return '<div class="hi"><div class="hq"><b>' + esc(i.nome) + '</b><b style="white-space:nowrap">' + sn + mq(Math.abs(m.n)) + ' ' + esc(i.un) + '</b></div><div class="hd">' + MAT_N[m.tp] + (m.os ? ' · ' + (o ? esc(o.cli) + ' · ' : '') + 'OS ' + esc(m.os) : '') + (m.v != null ? ' · ' + mr(m.v * Math.abs(m.n)) : '') + '<br>' + esc(m.q) + ' · ' + mdt(m.t) + (m.obs ? ' · ' + esc(m.obs) : '') + '</div>' +
    (m.tp === 'compra' && temP('valores') || meu ? '<div style="margin-top:4px;display:flex;gap:18px">' + (m.tp === 'compra' && temP('valores') ? '<a class="lnk2" data-mpr="' + m.id + '">' + (m.sp ? 'Colocar valor' : 'Mudar valor') + '</a>' : '') + (meu ? '<a class="lnk2" data-mdf="' + m.l + '">Desfazer</a>' : '') + '</div>' : '') + '</div>';
}
function matLigaMov(volta) {
  mTodos('[data-mdf]', function (a) { var op = mop(); a.onclick = function () { var n = MAT.d.movs.filter(function (m) { return m.l === a.dataset.mdf; }).length; if (confirm('Desfazer este lançamento' + (n > 1 ? ' inteiro (' + n + ' materiais)' : '') + '?')) chama('matDesfazer', { op: op, l: a.dataset.mdf }, function (r) { matGuarda(r); volta(); aviso('Desfeito'); }); }; });
  mTodos('[data-mpr]', function (a) { var op = mop(); a.onclick = function () { var p = a.closest('.hi'); if (p.querySelector('.mt-pv')) return; p.insertAdjacentHTML('beforeend', '<div class="mt-pv g2" style="margin-top:8px"><input inputmode="decimal" placeholder="Valor de cada (R$)"><button class="bt" style="padding:10px">Salvar valor</button></div>'); p.querySelector('.mt-pv input').focus(); p.querySelector('.mt-pv button').onclick = function () { var v = mv(p.querySelector('.mt-pv input').value); if (v === '' || v !== v) { aviso('Informe o valor.', true); return; } chama('matPreco', { op: op, id: a.dataset.mpr, v: v }, function (r) { matGuarda(r); volta(); aviso('Valor salvo'); }); }; }; });
}
function matMovs() {
  var q = norm2(MAT.q), sp = MAT.d.movs.filter(function (m) { return m.sp; }).length, f = MAT.fm || '', l = MAT.d.movs.filter(function (m) { return !f || (f === 'sp' ? m.sp : m.tp === f); }), dia = '';
  matCorpo('<div class="chips">' + [['', 'Todos'], ['compra', 'Compras'], ['retirada', 'Retiradas'], ['corte', 'Chapas cortadas'], ['devolucao', 'Devoluções'], ['contagem', 'Contagens']].concat(sp && temP('valores') ? [['sp', 'Sem valor (' + sp + ')']] : []).map(function (c) { return '<button class="chip' + (f === c[0] ? ' on' : '') + '" data-fm="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' + (l.length ? '<div class="box" style="padding:2px 14px">' + l.map(matMov).join('') + '</div>' : '<div class="vazio">Nenhum movimento.</div>'));
  mTodos('[data-fm]', function (b) { b.onclick = function () { MAT.fm = b.dataset.fm; matMovs(); }; }); matLigaMov(matTela);
}
// ---------- pedidos de compra
function matPed(p) {
  var o = p.os && MAT.d && MAT.d.oss.filter(function (x) { return x.os === String(p.os); })[0], ab = p.st === 'aberto', m = ab && (temP('entrada') || MAT.d && p.q === MAT.d.eu);
  return '<div class="box mt-p' + (p.urg && ab ? ' u' : '') + '"><div style="display:flex;justify-content:space-between;gap:10px"><b>' + esc(p.nome) + '</b><b style="white-space:nowrap">' + mu(p.n, p.un) + '</b></div><div class="info" style="margin-top:3px">' + (p.urg && ab ? '<span class="mt-r">Urgente</span> · ' : '') + (p.os ? (o ? esc(o.cli) + ' · ' : '') + 'OS ' + esc(p.os) + ' · ' : '') + esc(p.q) + ', ' + mdt(p.t) + (p.obs ? '<br>' + esc(p.obs) : '') + (ab ? '' : '<br>' + (p.st === 'comprado' ? 'Comprado' : 'Cancelado') + ' por ' + esc(p.por || '')) + '</div>' +
    (m ? '<div class="acoes" style="margin-top:10px">' + (temP('entrada') ? '<button class="bt" data-pc="' + p.id + '" style="padding:11px 6px">Comprei</button>' : '') + '<button class="bt c" data-pu="' + p.id + '" style="padding:11px 6px">' + (p.urg ? 'Tirar urgência' : 'Marcar urgente') + '</button><button class="bt c" data-px="' + p.id + '" style="padding:11px 6px">Cancelar pedido</button></div>' : '') + '</div>';
}
function matPeds() {
  var ab = MAT.d.ped.filter(function (p) { return p.st === 'aberto'; }), fe = MAT.d.ped.filter(function (p) { return p.st !== 'aberto'; }).sort(function (a, b) { return b.ft - a.ft; });
  matCorpo('<button class="bt" id="mt-np" style="margin-bottom:12px">Pedir compra</button>' + (ab.map(matPed).join('') || '<div class="vazio">Nenhum pedido aberto.</div>') + (fe.length ? '<details><summary>Resolvidos nos últimos 30 dias · ' + fe.length + '</summary>' + fe.map(matPed).join('') + '</details>' : ''));
  $('#mt-np').onclick = function () { matPedirF(); }; matLigaPed(matTela);
}
function matLigaPed(volta) {
  var faz = function (id, ac, t) { chama('matPedido', { op: mop(), id: id, ac: ac }, function (r) { matGuarda(r); volta(); aviso(t); }); };
  mTodos('[data-pc]', function (b) { b.onclick = function () { var p = MAT.d.ped.filter(function (x) { return x.id === b.dataset.pc; })[0]; matForm('compra', { nome: p.nome, n: p.n, un: p.un, ped: p.id }, volta); }; });
  mTodos('[data-pu]', function (b) { b.onclick = function () { faz(b.dataset.pu, 'urgente', 'Salvo'); }; }); mTodos('[data-px]', function (b) { b.onclick = function () { if (confirm('Cancelar este pedido?')) faz(b.dataset.px, 'cancelar', 'Pedido cancelado'); }; });
}
function matPedirF(x, volta) {
  x = x || {}; if (!MAT.d) return chama('materiais', {}, function (r) { matGuarda(r); matPedirF(x, volta); }); var op = mop(); S.tela = 'matf'; MAT.volta = volta || function () { matSub('ped'); matTela(); }; cab('Pedir compra', true, false);
  $('#app').innerHTML = '<datalist id="mp-dl">' + MAT.d.itens.map(function (i) { return i.nome; }).concat(MAT.d.sug.map(function (s) { return s[0]; })).map(function (n) { return '<option value="' + esc(n) + '"></option>'; }).join('') + '</datalist><div class="box"><label style="margin-top:0">Item</label><input id="mp-n" list="mp-dl" maxlength="100" autocomplete="off" value="' + esc(x.nome || '') + '"><div class="g2"><div><label>Quantidade</label><input id="mp-q" inputmode="decimal"></div><div><label>Unidade</label>' + matUn('mp-u', x.un || 'un') + '</div></div><label>Cliente e OS (se tiver)</label>' + matSelOs('mp-os', x.os || '', 'Sem OS') + '<label>Observação (opcional)</label><input id="mp-o" maxlength="160"><label class="ck"><input type="checkbox" id="mp-g"> Urgente</label><div class="info">Pedido por ' + esc(S.nome) + '.</div></div><button class="bt" id="mp-s">Enviar pedido</button>';
  $('#mp-s').onclick = function () { var q = mv($('#mp-q').value); if (!$('#mp-n').value.trim()) { aviso('Informe o item.', true); return; } if (!(q > 0)) { aviso('Informe a quantidade.', true); return; } chama('matPedir', { op: op, nome: $('#mp-n').value, n: q, un: $('#mp-u').value, os: $('#mp-os').value, obs: $('#mp-o').value, urg: $('#mp-g').checked }, function (r) { matGuarda(r); matVolta(); aviso('Pedido enviado'); }); };
}
// ---------- aba Gasto do cliente
function matGastoTela(c) {
  var k = 'sm_gas_' + c.os.numero, g = guardado(k), aqui = function () { return S.tela === 'cli' && S.cpid === c.pid && S.aba === 'gas' && $('#gasto'); };
  if (!c.os.numero) { $('#gasto').innerHTML = '<div class="vazio">Projeto sem OS.</div>'; return; }
  if (g && g.v === (temP('valores') ? 1 : 0)) matGastoPinta(c, g);
  ler('matGasto', { os: c.os.numero }, function (r) { if (r.deve) matSincar(function () { if (aqui()) matGastoTela(c); }); guardar(k, r); if (aqui()) matGastoPinta(c, r); });
}
function matGastoPinta(c, g) {
  var volta = function () { S.aba = 'gas'; cliente(c.pid); }, tot = g.l.reduce(function (t, x) { return t + (x.v || 0); }, 0), sem = g.l.filter(function (x) { return x.sv > 0; }).length;
  var h = (g.proj > 1 ? '<div class="info" style="margin:0 2px 8px">A OS ' + esc(g.os) + ' tem ' + g.proj + ' projetos. O gasto abaixo é da OS inteira.</div>' : '') + '<div class="mt-a">' + (temP('retirada') ? '<button class="bt" id="mg-r">Retirar material</button>' : '') + '<button class="bt o" id="mg-p">Pedir compra</button></div>' + (g.ped || []).map(function (p) { return '<div class="info" style="margin:0 2px 8px">' + (p.urg ? '<span class="mt-r">Urgente</span> · ' : '') + 'Pedido: ' + esc(p.nome) + ', ' + mu(p.n, p.un) + ' · ' + esc(p.q) + '</div>'; }).join('');
  if (!g.l.length) h += '<div class="vazio" style="padding:30px 10px">Nenhum material lançado nesta OS ainda.<br>As chapas entram sozinhas quando são cortadas.</div>';
  else h += '<div class="box" style="padding:2px 14px 10px">' + TIPOS.map(function (t) {
    var l = g.l.filter(function (x) { return x.tipo === t[0]; }); if (!l.length) return ''; var st = l.reduce(function (s, x) { return s + (x.v || 0); }, 0);
    return '<div class="cli-g" style="display:flex;justify-content:space-between"><span>' + t[1] + '</span>' + (g.v && st ? '<span>' + mr(st) + '</span>' : '') + '</div>' + l.sort(function (a, b) { return (b.v || 0) - (a.v || 0) || a.nome.localeCompare(b.nome); }).map(function (x) { var pn = x.n - (x.sv || 0); return '<div class="li"><span><b style="white-space:normal">' + esc(x.nome) + '</b><small style="display:block;color:var(--cz)">' + mu(x.n, x.un) + (g.v && pn > 0 && x.v ? ' × ' + mr(x.v / pn) : '') + '</small>' + (g.v && x.sv > 0 ? '<small class="mt-r" style="display:block">Falta lançar o valor da compra</small>' : '') + (temP('retirada') && x.dev > 0 ? '<a class="lnk2" data-dv="' + x.i + '" style="font-size:13px">Devolver sobra</a>' : '') + '</span>' + (g.v && x.v ? '<b>' + mr(x.v) + '</b>' : '') + '</div>'; }).join('');
  }).join('') + (g.v ? '<div class="mt-t"><span>Total gasto</span><span>' + mr(tot) + '</span></div>' + (sem ? '<div class="info mt-r">Falta o valor de ' + sem + (sem === 1 ? ' material' : ' materiais') + ', o total vai aumentar.</div>' : '') : '') + '</div>';
  if (g.ant.length) h += '<details class="box"><summary style="padding:0">Chapas cortadas antes do controle · ' + mq(g.ant.reduce(function (t, x) { return t + x[1]; }, 0)) + '</summary>' + g.ant.map(function (x) { return '<div class="li"><span>' + esc(x[0]) + '</span><b>' + mu(x[1], 'un') + '</b></div>'; }).join('') + '<div class="info">Já estavam cortadas quando o estoque começou, então não entram no total.</div></details>';
  if (g.mov.length) h += '<details class="box"><summary style="padding:0">Quem retirou e quando · ' + g.mov.length + '</summary>' + g.mov.map(function (m) { return '<div class="hi"><div class="hq"><b>' + esc(m.nome) + '</b><b style="white-space:nowrap">' + (m.tp === 'devolucao' ? '−' : '') + mu(m.n, m.un) + '</b></div><div class="hd">' + MAT_N[m.tp] + ' · ' + esc(m.q) + ' · ' + mdt(m.t) + (m.obs ? ' · ' + esc(m.obs) : '') + '</div></div>'; }).join('') + '</details>';
  $('#gasto').innerHTML = h; if ($('#mg-r')) $('#mg-r').onclick = function () { matForm('retirada', { os: g.os }, volta); }; $('#mg-p').onclick = function () { matPedirF({ os: g.os }, volta); };
  mTodos('[data-dv]', function (a) { var op = mop(), x = g.l.filter(function (y) { return y.i === a.dataset.dv; })[0]; a.onclick = function () { var p = a.parentNode; if (p.querySelector('.mt-dv')) return; p.insertAdjacentHTML('beforeend', '<span class="mt-dv" style="display:flex;gap:8px;margin-top:8px"><input inputmode="decimal" placeholder="Até ' + mq(x.dev) + '" style="width:110px"><button class="bt" style="padding:10px 14px;width:auto">Devolver</button></span>'); p.querySelector('.mt-dv input').focus(); p.querySelector('.mt-dv button').onclick = function () { var n = mv(p.querySelector('.mt-dv input').value); if (!(n > 0)) { aviso('Informe a quantidade.', true); return; } chama('matLancar', { op: op, tp: 'devolucao', os: g.os, l: [{ i: x.i, n: n }] }, function (r) { matGuarda(r); volta(); aviso('Voltou para o estoque'); }); }; }; });
}
// ---------- histórico da equipe: onde cada um trabalhou, dia a dia
function equipeMes(m) {
  var h0 = calHoje().slice(0, 7); m = m || h0; S.tela = 'equ'; cab('Histórico da equipe', true, false); var p = m.split('-').map(Number), vai = function (n) { var t = new Date(p[0], p[1] - 1 + n, 1); equipeMes(calDia(t.getFullYear(), t.getMonth(), 1).slice(0, 7)); };
  var topo = '<div class="cal-t" style="margin:0 0 12px"><button id="eq-a" aria-label="Mês anterior">‹</button><b>' + MESES[p[1] - 1] + ' ' + p[0] + '</b><button id="eq-p" aria-label="Próximo mês"' + (m >= h0 ? ' style="visibility:hidden"' : '') + '>›</button></div>', liga = function () { $('#eq-a').onclick = function () { vai(-1); }; $('#eq-p').onclick = function () { vai(1); }; };
  $('#app').innerHTML = topo + '<div class="vazio">Carregando…</div>'; liga();
  ler('checklistMes', { mes: m }, function (r) {
    if (S.tela !== 'equ' || r.mes !== m) return;
    $('#app').innerHTML = topo + (r.l.map(function (f) { return '<details class="box"' + (MAT.eq === f.nome ? ' open' : '') + ' data-eq="' + esc(f.nome) + '"><summary style="padding:0"><b style="color:var(--tx);font-size:16px">' + esc(f.nome) + '</b> · ' + f.dias.length + (f.dias.length === 1 ? ' dia' : ' dias') + '</summary><div style="margin-top:8px">' + f.dias.map(function (d) { var t = new Date(d[0] + 'T12:00'); return '<div class="li"><b>' + ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][t.getDay()] + ' ' + d[0].slice(8) + '/' + d[0].slice(5, 7) + '</b><span class="cel-e" style="text-align:right">' + d[1].map(function (o) { return esc(o[0]) + '<br><small style="color:' + (o[1] === 'montagem' ? ETC.montagem : ETC.producao) + ';font-weight:700">' + (o[1] === 'montagem' ? 'Montagem' : 'Fabricação') + '</small>'; }).join('<br>') + '</span></div>'; }).join('') + '</div></details>'; }).join('') || '<div class="vazio">Nenhum checklist salvo neste mês.</div>'); liga();
    mTodos('[data-eq]', function (d) { d.ontoggle = function () { if (d.open) MAT.eq = d.dataset.eq; }; });
  });
}
if (S.tela === 'lista' && $('#mt-ab') && S.p) ler('materiais', {}, function (r) { matGuarda(r); });
