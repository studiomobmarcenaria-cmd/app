// Studio Mob - ESBOÇO DE MÓVEIS (03/12): o vendedor põe blocos nas paredes medidas. Só a intenção (tipo, medidas, frente, acabamento);
// folgas, corrediças, furação e fita continuam só no configurador do plugin.
// amb/<k>/mv/<id>: w parede · tp inf|aer · fr p1|p2|gav|basc · n gavetas · gv alturas "200,,300" (vazio = divide o resto, de cima para baixo)
// fr nicho: nd "larg:linhas:h1,h2;…" = colunas da esquerda; larg/alturas vazias dividem o resto (alturas de cima para baixo, vão livre; divisórias de 15)
// lado esq|dir (dobradiça da 1 porta) · mf mdf|vidro|espelho · canto ''|esq|dir · x distância da esquerda (vista por dentro) · larg, alt, prof, base · nome
var MVT = {
  ip1: ['Inferior 1 porta', { tp: 'inf', fr: 'p1', larg: 400 }], ip2: ['Inferior 2 portas', { tp: 'inf', fr: 'p2', larg: 800 }], igv: ['Gavetas', { tp: 'inf', fr: 'gav', n: 3, larg: 600 }], icn: ['Canto inferior', { tp: 'inf', fr: 'p1', larg: 1050, canto: 'esq' }], inc: ['Nicho inferior', { tp: 'inf', fr: 'nicho', larg: 600, nd: ':2:;:2:' }],
  ap1: ['Aéreo 1 porta', { tp: 'aer', fr: 'p1', larg: 400 }], ap2: ['Aéreo 2 portas', { tp: 'aer', fr: 'p2', larg: 800 }], abs: ['Aéreo basculante', { tp: 'aer', fr: 'basc', larg: 800 }], acn: ['Canto aéreo', { tp: 'aer', fr: 'p1', larg: 750, canto: 'esq' }], anc: ['Nicho aéreo', { tp: 'aer', fr: 'nicho', larg: 600, alt: 400, nd: ':2:' }]
};
var MVD = { inf: { alt: 900, prof: 600, base: 0, cego: 610 }, aer: { alt: 700, prof: 350, base: 1500, cego: 380 } }; // padrões do configurador (pedra 20, rodapé 100 dentro da altura)
var MVM = { mdf: ['MDF', 0xe3d3ba, '#e3d3ba'], vidro: ['Vidro', 0x9fd0ee, '#bfe0f3'], espelho: ['Espelho', 0xc3ced8, '#d3dce4'] }, MVF = { p1: '1 porta', p2: '2 portas', gav: 'Gavetas', basc: 'Basculante', nicho: 'Nicho' };
function mvPode() { return temP('dosadm'); }
function mvNum(o, c) { return plTem(o[c]) && isFinite(o[c]) ? Number(o[c]) : c === 'larg' ? 600 : (MVD[o.tp] || MVD.inf)[c] || 0; }
function mvPos(id, o, g) {
  var w = plPar(g, o.w); if (!w) return null; var r = { id: id, o: o, w: w, x: Number(o.x) || 0, larg: mvNum(o, 'larg'), alt: mvNum(o, 'alt'), prof: mvNum(o, 'prof'), base: mvNum(o, 'base') };
  if (PL.arr && PL.arr.mv === id) r.x = PL.arr.x; r.t = g.hor ? r.x : w.L - r.x - r.larg; r.topo = r.base + r.alt; r.u = [Math.cos(w.d), Math.sin(w.d)]; r.n = plDentro(w, g); r.pol = plRet(w.a, r.u, r.n, r.t, r.t + r.larg, 0, r.prof); return r;
}
function mvTodos(k, g, wid) { var l = plAmb(k).mv || {}; return dsVivos(l).map(function (i) { return l[i].tp ? mvPos(i, l[i], g) : null; }).filter(function (r) { return r && (!wid || r.w.id === wid); }); }
function mvNome(o) { return (o.nome ? o.nome + ' · ' : '') + (o.tp === 'aer' ? 'Aéreo' : 'Inferior') + (o.canto ? ' de canto' : '') + ' ' + (o.fr === 'gav' ? (Number(o.n) || 3) + ' gavetas' : MVF[o.fr] || '').toLowerCase() + (o.mf && o.mf !== 'mdf' ? ' ' + MVM[o.mf][0].toLowerCase() : ''); }
function mvCruza(a, b) { // dois polígonos convexos (planta), encostar não conta
  return ![a, b].some(function (P) { return P.some(function (p, i) { var q = P[(i + 1) % P.length], nx = q[1] - p[1], ny = p[0] - q[0], L = Math.hypot(nx, ny) || 1, pr = function (Z) { var v = Z.map(function (z) { return (z[0] * nx + z[1] * ny) / L; }); return [Math.min.apply(0, v), Math.max.apply(0, v)]; }, A = pr(a), B = pr(b); return A[1] <= B[0] + 1 || B[1] <= A[0] + 1; }); });
}
function mvAlt2(a0, a1, b0, b1) { return a0 < b1 - 1 && b0 < a1 - 1; }
function mvAbRet(x, w, m) { var p = plPos(x.o, w, m), j = plJan(x.o), pe = j ? plN(x.o, 'peit', m) : 0, al = plN(x.o, 'alt', m); if (pe == null) pe = 1000; if (al == null) al = j ? 1100 : 2100; return { t0: p[0], t1: p[0] + p[1], z0: pe, z1: pe + al }; }
// o que ocupa a parede na faixa de altura: [de, até] a partir da esquerda
function mvObst(r, g) {
  var k = PL.k, m = PL.modo, w = r.w, l = [], X = function (a, b) { return g.hor ? [a, b] : [w.L - b, w.L - a]; }, u = r.u, n = r.n, loc = function (pol) { var t = pol.map(function (p) { return (p[0] - w.a[0]) * u[0] + (p[1] - w.a[1]) * u[1]; }), d = pol.map(function (p) { return (p[0] - w.a[0]) * n[0] + (p[1] - w.a[1]) * n[1]; }); if (Math.min.apply(0, d) > r.prof - 1 || Math.max.apply(0, d) < 1) return; l.push(X(Math.min.apply(0, t), Math.max.apply(0, t))); };
  mvTodos(k, g).forEach(function (q) { if (q.id !== r.id && mvAlt2(r.base, r.topo, q.base, q.topo)) loc(q.pol); });
  plObs(k, m, g).forEach(function (q) { var z0 = q.tipo === 'recuo' ? q.base : 0; if (q.tipo === 'recuo' ? q.fora : q.tipo === 'coluna' || q.tipo === 'mureta') if (mvAlt2(r.base, r.topo, z0, z0 + (q.alt || 1e5))) loc(q.pol); });
  plAbs(k, w.id, m).forEach(function (x) { var q = mvAbRet(x, w, m); if (mvAlt2(r.base, r.topo, q.z0, q.z1)) l.push(X(q.t0, q.t1)); });
  return l.filter(function (q) { return q[1] > 0 && q[0] < w.L; }).sort(function (a, b) { return a[0] - b[0]; });
}
function mvVao(r, g) { var L = 0, R = r.w.L, c = r.x + r.larg / 2; mvObst(r, g).forEach(function (q) { if ((q[0] + q[1]) / 2 <= c) L = Math.max(L, q[1]); else R = Math.min(R, q[0]); }); return [L, R]; } // espaço livre em volta
function mvLivre(r, g, deDireita) { // primeiro lugar em que cabe
  var ob = mvObst(r, g), L = r.w.L, c = [0, L - r.larg].concat(ob.map(function (q) { return q[1]; }), ob.map(function (q) { return q[0] - r.larg; })).filter(function (x) { return x >= -0.5 && x + r.larg <= L + 0.5 && !ob.some(function (q) { return q[0] < x + r.larg - 1 && x < q[1] - 1; }); }).sort(function (a, b) { return deDireita ? b - a : a - b; });
  return c.length ? Math.max(0, Math.round(c[0] * 10) / 10) : null;
}
function mvGavetas(o, h) { // alturas de cima para baixo; null = não cabe
  var n = Math.max(1, Math.min(8, Number(o.n) || 3)), v = String(o.gv || '').split(','), l = [], i, f = 0, s = 0; for (i = 0; i < n; i++) { var x = Number(v[i]); l.push(x > 0 ? x : null); if (x > 0) s += x; else f++; }
  var resto = h - 3 * (n - 1) - s; if (f ? resto / f < 60 : Math.abs(resto) > 1) return { l: l.map(function (x) { return x || Math.max(20, resto / (f || 1)); }), er: f ? 'As gavetas não cabem na altura' : 'As gavetas somam ' + mm(Math.round(s + 3 * (n - 1))) + ', a frente tem ' + mm(Math.round(h)) };
  return { l: l.map(function (x) { return x || resto / f; }), er: '' };
}
function mvDiv(tot, n, v, gap, min) { // divide tot em n partes; as vazias repartem o resto
  var l = [], f = 0, s = 0, i; for (i = 0; i < n; i++) { var x = Number(v[i]); l.push(x > 0 ? x : null); if (x > 0) s += x; else f++; }
  var resto = tot - gap * (n - 1) - s, ruim = f ? resto / f < min : Math.abs(resto) > 1; return { l: l.map(function (x) { return x || Math.max(20, resto / (f || 1)); }), er: ruim, soma: s + gap * (n - 1) };
}
function mvCols(o) { return String(o.nd || '::').split(';').slice(0, 8).map(function (c) { var q = c.split(':'); return { larg: Number(q[0]) > 0 ? Number(q[0]) : null, n: Math.max(1, Math.min(10, Number(q[1]) || 1)), h: String(q[2] || '').split(',') }; }); }
function mvColsTxt(l) { return l.map(function (c) { var h = c.h.slice(0, c.n).join(','); return (c.larg || '') + ':' + c.n + ':' + (/^,*$/.test(h) ? '' : h); }).join(';'); }
function mvNicho(r) { // vãos livres: [{x, l, z, h, c, i}]
  var E = 15, inf = r.o.tp === 'inf', z0 = (inf ? 100 : 0) + E, z1 = r.alt - (inf ? 20 : 0) - E, W = r.larg - 2 * E, H = z1 - z0, cs = mvCols(r.o), d = mvDiv(W, cs.length, cs.map(function (c) { return c.larg; }), E, 60), x = E, cel = [], er = d.er ? ['Colunas do nicho não fecham a largura (' + mm(Math.round(W)) + ' por dentro)'] : [], cols = [];
  cs.forEach(function (c, i) { var q = mvDiv(H, c.n, c.h, E, 60), z = z1; if (q.er) er.push('Coluna ' + (i + 1) + ': alturas não fecham (' + mm(Math.round(H)) + ' por dentro)'); q.l.forEach(function (h, j) { cel.push({ x: x, l: d.l[i], z: z - h, h: h, c: i, i: j }); z -= h + E; }); cols.push({ l: d.l[i], h: q.l, x: x }); x += d.l[i] + E; });
  return { cel: cel, er: er, cs: cs, cols: cols, z0: z0 - E, z1: z1 + E };
}
// frentes no quadro do módulo (x da esquerda, z da base)
function mvFrentes(r) {
  var o = r.o, d = MVD[o.tp], inf = o.tp === 'inf', z0 = inf ? 100 : 0, z1 = r.alt - (inf ? 20 : 0), x0 = o.canto === 'esq' ? d.cego : 0, x1 = r.larg - (o.canto === 'dir' ? d.cego : 0), l = [], h = z1 - z0, W = x1 - x0; if (W < 50 || h < 50 || o.fr === 'nicho') return l;
  if (o.fr === 'gav') { var z = z1; mvGavetas(o, h).l.forEach(function (a) { l.push({ x: x0 + 1.5, l: W - 3, z: z - a, h: a, t: 'g' }); z -= a + 3; }); }
  else if (o.fr === 'p2') { var m = (W - 6) / 2; l.push({ x: x0 + 1.5, l: m, z: z0, h: h, t: 'e' }, { x: x0 + 4.5 + m, l: m, z: z0, h: h, t: 'd' }); }
  else l.push({ x: x0 + 1.5, l: W - 3, z: z0, h: h, t: o.fr === 'basc' ? 'b' : o.lado === 'dir' ? 'd' : 'e' });
  return l;
}
function mvAvisos(r, g) {
  var k = PL.k, m = PL.modo, av = [], o = r.o, d = MVD[o.tp], w = r.w;
  if (r.x < -1 || r.x + r.larg > w.L + 1) av.push('Passa da parede');
  if (r.topo > Math.min(ptH(k, m, w, Math.max(0, Math.min(w.L, r.t))), ptH(k, m, w, Math.max(0, Math.min(w.L, r.t + r.larg)))) + 1) av.push('Passa do teto');
  if (o.fr === 'nicho') av = av.concat(mvNicho(r).er);
  if (o.canto && r.larg < d.cego + 200) av.push('Canto precisa de ' + (d.cego + 200) + ' ou mais');
  if (o.canto && Math.abs(o.canto === 'esq' ? r.x : w.L - r.x - r.larg) > 60) av.push('Canto longe do canto da parede');
  if (o.fr === 'gav') { var gv = mvGavetas(o, r.alt - (o.tp === 'inf' ? 120 : 0)); if (gv.er) av.push(gv.er); }
  mvTodos(k, g).forEach(function (q) { if (q.id !== r.id && mvAlt2(r.base, r.topo, q.base, q.topo) && mvCruza(r.pol, q.pol)) av.push('Em cima de: ' + mvNome(q.o) + (q.w.id !== w.id ? ' (parede ' + q.w.nome + ')' : '')); });
  plAbs(k, w.id, m).forEach(function (x) { var q = mvAbRet(x, w, m); if (mvAlt2(r.t, r.t + r.larg, q.t0, q.t1) && mvAlt2(r.base, r.topo, q.z0, q.z1)) av.push('Na frente de: ' + PLA[x.o.tipo].toLowerCase()); });
  plObs(k, m, g).forEach(function (q) { var h = plAlt(k, m, q.c[0], q.c[1]), z = q.tipo === 'ponto' ? null : q.tipo === 'recuo' ? (q.fora ? [q.base, q.base + q.alt] : null) : q.viga || q.tipo === 'rebaixo' ? [h - q.alt, h] : [0, q.alt || h]; if (z && mvAlt2(r.base, r.topo, z[0], z[1]) && mvCruza(r.pol, q.pol)) av.push('Bate em: ' + plObN(q.o).toLowerCase()); if (q.tipo === 'ponto' && dentro(r.pol, q.c[0], q.c[1]) && (q.teto ? r.topo > h - 10 : r.base < 10)) av.push('Cobre: ' + plCaNome(q.o)); });
  ptTodos(k, m, g, w.id).forEach(function (p) { if (p.t > r.t && p.t < r.t + r.larg && p.y > r.base && p.y < r.topo) av.push('Cobre: ' + ptNome(p.o)); });
  return av;
}
// ---------------------------------------------------------------- vista da parede e planta
function mvSvg(g, w, X, Y) {
  if (PL.semMv) return ''; var h = '', ret = function (x, l, z, a, ex) { var t = g.hor ? x : w.L - x - l, x0 = Math.min(X(t), X(t + l)); return '<rect x="' + x0.toFixed(1) + '" y="' + Y(z + a).toFixed(1) + '" width="' + Math.abs(X(t + l) - X(t)).toFixed(1) + '" height="' + Math.max(0, Y(z) - Y(z + a)).toFixed(1) + '" ' + ex + '/>'; };
  mvTodos(PL.k, g, w.id).forEach(function (r) {
    var er = mvAvisos(r, g).length, c = er ? '#d97706' : '#7c5c34'; h += ret(r.x, r.larg, r.base, r.alt, 'fill="#f1ede6" fill-opacity=".85" stroke="' + c + '" stroke-width="' + (er ? 2.5 : 1.5) + '"');
    if (r.o.fr === 'nicho') mvNicho(r).cel.forEach(function (f) { h += ret(r.x + f.x, f.l, r.base + f.z, f.h, 'fill="#cdb48f" fill-opacity=".75" stroke="#a78b62" stroke-width="1"'); });
    mvFrentes(r).forEach(function (f) { h += ret(r.x + f.x, f.l, r.base + f.z, f.h, 'fill="' + (MVM[r.o.mf] || MVM.mdf)[2] + '" fill-opacity=".8" stroke="#a78b62" stroke-width="1"'); var A = function (px, pz) { var t = g.hor ? r.x + px : w.L - r.x - px; return X(t).toFixed(1) + ',' + Y(r.base + pz).toFixed(1); }, x1 = f.x + f.l, z1 = f.z + f.h, p = f.t === 'e' ? [[x1, f.z], [f.x, f.z + f.h / 2], [x1, z1]] : f.t === 'd' ? [[f.x, f.z], [x1, f.z + f.h / 2], [f.x, z1]] : f.t === 'b' ? [[f.x, f.z], [f.x + f.l / 2, z1], [x1, f.z]] : null; if (p) h += '<polyline points="' + p.map(function (q) { return A(q[0], q[1]); }).join(' ') + '" fill="none" stroke="#a78b62" stroke-width=".8" stroke-dasharray="4 3"/>'; });
    var tm = g.hor ? r.x + r.larg / 2 : w.L - r.x - r.larg / 2; h += '<text x="' + X(tm).toFixed(1) + '" y="' + Y(r.base + r.alt / 2).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="' + c + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + mm(Math.round(r.larg * 10) / 10) + (er ? ' ⚠' : '') + '</text>';
  });
  return h;
}
function mvPlanta(g, q) { if (PL.semMv || PL.ca) return ''; return mvTodos(PL.k, g).map(function (r) { return '<polygon points="' + r.pol.map(q).join(' ') + '" fill="' + (r.o.tp === 'aer' ? 'none' : '#e3d3ba66') + '" stroke="#a78b62" stroke-width="1"' + (r.o.tp === 'aer' ? ' stroke-dasharray="5 4"' : '') + '/>'; }).join(''); }
function mvPega(px, py) { if (PL.semMv) return null; var v = PL.ve, w = plPar(PL.geo, PL.ev), t = v.it(px), z = v.iz(py); return mvTodos(PL.k, PL.geo, w.id).filter(function (r) { return t >= r.t && t <= r.t + r.larg && z >= r.base && z <= r.topo; }).pop() || null; }
function mvArrasta(id, dx) { // px → mm, com ímã
  var o = plAmb(PL.k).mv[id]; PL.arr = null; var r = mvPos(id, o, PL.geo), x = r.x + dx, c = [0, r.w.L - r.larg]; mvObst(r, PL.geo).forEach(function (q) { c.push(q[1], q[0] - r.larg); });
  var b = c.map(function (q) { return [Math.abs(q - x), q]; }).sort(function (a, z) { return a[0] - z[0]; })[0]; if (b[0] < 60) x = b[1]; PL.arr = { mv: id, x: Math.max(0, Math.min(Math.max(0, r.w.L - r.larg), Math.round(x * 10) / 10)) };
}
// ---------------------------------------------------------------- telas
function mvFolha(h) { var e = document.createElement('div'); if ($('#pl-fo')) $('#pl-fo').remove(); e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0007;display:flex;align-items:flex-end'; e.innerHTML = '<div style="background:#fff;width:100%;max-height:92%;overflow:auto;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))">' + h + '</div>'; document.body.appendChild(e); return e; }
function mvEscolhe() {
  var bt = function (l) { return '<div class="pl-m" style="margin:6px 0 12px">' + Object.keys(MVT).filter(function (i) { return MVT[i][1].tp === l; }).map(function (i) { return '<button class="pl-b" data-n="' + i + '">' + MVT[i][0] + '</button>'; }).join('') + '</div>'; };
  var e = mvFolha('<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">Móvel (esboço)</b><button class="pl-b" data-c="x">✕</button></div><div class="cli-g">Inferior</div>' + bt('inf') + '<div class="cli-g">Aéreo</div>' + bt('aer'));
  e.onclick = function (ev) { var x = ev.target.closest('[data-c],[data-n]'); if (ev.target === e || x && x.dataset.c) { e.remove(); return; } if (x) { e.remove(); mvNovo(x.dataset.n); } };
}
function mvNovo(mod, copia) {
  var g = PL.geo, id = dsId('m'), o = Object.assign({ lado: 'esq', mf: 'mdf' }, copia || MVT[mod][1], { w: PL.ev }); ['x', 'apagado', 'quem', 'quando'].forEach(function (c) { delete o[c]; }); var D = MVD[o.tp]; ['alt', 'prof', 'base'].forEach(function (c) { if (o[c] == null) o[c] = D[c]; });
  var w = plPar(g, PL.ev), r = mvPos(id, o, g), x = mvLivre(r, g, o.canto === 'dir'); if (o.canto && (x == null || Math.abs(x) > 60 && o.canto === 'esq')) { o.canto = 'dir'; r = mvPos(id, o, g); var xd = mvLivre(r, g, true); if (xd != null && Math.abs(w.L - xd - r.larg) <= 60) x = xd; else if (x != null) o.canto = 'esq'; }
  if (x == null) { // não cabe inteiro: usa o maior espaço livre
    var ob = mvObst(r, g).concat([[w.L, w.L]]), p = 0, b = [0, 0]; ob.forEach(function (q) { if (q[0] - p > b[1] - b[0]) b = [p, q[0]]; p = Math.max(p, q[1]); });
    if (b[1] - b[0] < 150) { aviso('Não há espaço livre nessa altura da parede.', true, 4000); return; } x = b[0]; o.larg = Math.floor(b[1] - b[0]); aviso('Largura reduzida para caber: ' + mm(o.larg), false, 4000);
  }
  o.x = x; Object.keys(o).forEach(function (c) { if (o[c] != null && o[c] !== '') plSet(['mv', id, c], o[c]); }); plDes(); mvCfg(id);
}
function mvCfg(id) {
  var g = PL.geo, o = (plAmb(PL.k).mv || {})[id], r = o && mvPos(id, o, g), pode = mvPode(); if (!r) return; var v = mvVao(r, g), av = mvAvisos(r, g), hf = r.alt - (o.tp === 'inf' ? 120 : 0), gv = mvGavetas(o, hf), dis = pode ? '' : ' disabled', nc = o.fr === 'nicho' ? mvNicho(r) : null, ci = nc ? Math.min(PL.mvc && PL.mvc[0] === id ? PL.mvc[1] : 0, nc.cs.length - 1) : 0;
  var op = function (c, l, at) { return '<div class="pl-l" style="margin:6px 0;flex-wrap:wrap">' + l.map(function (q) { return '<button class="pl-b' + (q[0] === at ? ' on' : '') + '" data-o="' + c + '" data-z="' + q[0] + '"' + dis + '>' + q[1] + '</button>'; }).join('') + '</div>'; };
  var cp = function (c, t, val, ph) { return '<label style="font-size:12px;color:var(--cz)">' + t + '<input inputmode="decimal" data-v="' + c + '" value="' + (val == null ? '' : mm(Math.round(val * 10) / 10)) + '" placeholder="' + (ph || '') + '"' + dis + ' style="width:100%;box-sizing:border-box;font-size:20px;padding:9px;border:1px solid var(--bd);border-radius:10px"></label>'; };
  var s = 150 / Math.max(r.alt, r.larg * 0.6), sv = '<svg viewBox="-4 -4 ' + (r.larg * s + 8) + ' ' + (r.alt * s + 8) + '" style="width:100%;max-height:22vh;display:block"><rect width="' + r.larg * s + '" height="' + r.alt * s + '" fill="#f1ede6" stroke="#7c5c34"/>' + (nc ? nc.cel.map(function (f) { return '<rect x="' + f.x * s + '" y="' + (r.alt - f.z - f.h) * s + '" width="' + f.l * s + '" height="' + f.h * s + '" data-k="' + f.c + '" fill="' + (f.c === ci && nc.cs.length > 1 ? '#b99b70' : '#cdb48f') + '" stroke="#a78b62"/><text x="' + (f.x + f.l / 2) * s + '" y="' + (r.alt - f.z - f.h / 2) * s + '" text-anchor="middle" dominant-baseline="central" font-size="8" pointer-events="none">' + mm(Math.round(f.l)) + '×' + mm(Math.round(f.h)) + '</text>'; }).join('') : '') + mvFrentes(r).map(function (f) { return '<rect x="' + f.x * s + '" y="' + (r.alt - f.z - f.h) * s + '" width="' + f.l * s + '" height="' + f.h * s + '" fill="' + (MVM[o.mf] || MVM.mdf)[2] + '" stroke="#a78b62"/>' + (f.t === 'g' ? '<text x="' + (f.x + f.l / 2) * s + '" y="' + (r.alt - f.z - f.h / 2) * s + '" text-anchor="middle" dominant-baseline="central" font-size="10">' + mm(Math.round(f.h)) + '</text>' : ''); }).join('') + '</svg>';
  var e = mvFolha('<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">' + esc(mvNome(o)) + ' <small style="color:var(--cz)">esboço</small></b><button class="pl-b" data-c="ok">✕</button></div>' + av.map(function (a) { return '<div class="pl-i a">⚠ ' + esc(a) + '</div>'; }).join('') + sv +
    op('fr', [['p1', '1 porta'], ['p2', '2 portas']].concat(o.tp === 'aer' ? [['basc', 'Basculante']] : [['gav', 'Gavetas']], [['nicho', 'Nicho']]), o.fr) +
    (o.fr === 'p1' ? op('lado', [['esq', 'Dobradiça à esquerda'], ['dir', 'Dobradiça à direita']], o.lado === 'dir' ? 'dir' : 'esq') : '') +
    (nc ? '<div class="pl-l" style="margin:6px 0"><span class="pl-i" style="flex:1;padding:0">Colunas</span><button class="pl-b" data-c="cm"' + dis + '>−</button><b>' + nc.cs.length + '</b><button class="pl-b" data-c="cp"' + dis + '>+</button></div>' + (nc.cs.length > 1 ? '<div class="pl-l" style="margin:6px 0">' + nc.cs.map(function (c, i) { return '<button class="pl-b' + (i === ci ? ' on' : '') + '" data-k="' + i + '">Coluna ' + (i + 1) + '</button>'; }).join('') + '</div>' : '') + '<div class="pl-l" style="margin:6px 0"><span class="pl-i" style="flex:1;padding:0">Repartições' + (nc.cs.length > 1 ? ' da coluna ' + (ci + 1) : '') + ' (vão livre, de cima para baixo)</span><button class="pl-b" data-c="rm"' + dis + '>−</button><b>' + nc.cs[ci].n + '</b><button class="pl-b" data-c="rp"' + dis + '>+</button></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">' + (nc.cs.length > 1 ? cp('cw', 'Largura da coluna', nc.cs[ci].larg, mm(Math.round(nc.cols[ci].l))) : '') + nc.cols[ci].h.map(function (h, i) { var x = Number(nc.cs[ci].h[i]); return cp('h' + i, (i + 1) + 'ª altura', x > 0 ? x : null, mm(Math.round(h))); }).join('') + '</div>' : o.fr === 'gav' ? '<div class="pl-l" style="margin:6px 0"><span class="pl-i" style="flex:1;padding:0">Gavetas (altura da frente, de cima para baixo)</span><button class="pl-b" data-c="gm"' + dis + '>−</button><b>' + gv.l.length + '</b><button class="pl-b" data-c="gp"' + dis + '>+</button></div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px">' + gv.l.map(function (h, i) { var x = Number(String(o.gv || '').split(',')[i]); return cp('g' + i, (i + 1) + 'ª', x > 0 ? x : null, mm(Math.round(h))); }).join('') + '</div>' : op('mf', Object.keys(MVM).map(function (i) { return [i, MVM[i][0]]; }), o.mf || 'mdf')) +
    (nc ? '' : op('canto', [['', 'Sem canto'], ['esq', 'Canto à esquerda'], ['dir', 'Canto à direita']], o.canto || '')) +
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' + cp('larg', 'Largura', r.larg) + cp('alt', 'Altura', r.alt) + cp('prof', 'Profundidade', r.prof) + cp('x', 'Da esquerda', r.x) + (o.tp === 'aer' ? cp('base', 'Do piso', r.base) : '') + '</div><div class="pl-i" style="padding-top:8px">Espaço livre aqui: ' + mm(Math.round(v[1] - v[0])) + '</div>' +
    (pode ? '<div class="pl-l" style="flex-wrap:wrap"><button class="pl-b" data-c="esq">⇤ Encostar</button><button class="pl-b" data-c="dir">Encostar ⇥</button><button class="pl-b" data-c="enche">Preencher o espaço</button><button class="pl-b" data-c="dup">+ Igual</button><button class="pl-b" data-c="nome">Nome</button></div>' : '') +
    '<div class="pl-l" style="margin-top:8px">' + (pode ? '<button class="pl-b x" data-c="apaga">Apagar</button>' : '') + '<button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div>');
  var P = function (c, x) { if (o[c] !== x) plSet(['mv', id, c], x); };
  var grava = function () {
    var ok = true, gs = [], cw = null; if (!pode) return true;
    [].forEach.call(e.querySelectorAll('[data-v]'), function (i) {
      var c = i.dataset.v, t = i.value.trim(), x = t === '' ? null : dsMm(t), gi = /^(g\d|h\d|cw)$/.test(c); if (!ok) return;
      if (x != null && !(x >= 0 && x <= 20000) || x == null && t !== '' || !gi && (c === 'x' || c === 'base' ? x == null : !(x > 0)) || gi && x != null && !(x > 0)) { aviso('Valor inválido.', true); i.focus(); ok = false; return; }
      if (c === 'cw') cw = x; else if (gi) gs.push(x == null ? '' : x); else if (Math.abs(r[c] - x) > 0.05) P(c, x);
    });
    if (ok && o.fr === 'gav' && gs.length) { var sg = gs.join(','); if (/^,*$/.test(sg)) sg = ''; if (sg !== (o.gv || '')) P('gv', sg); }
    if (ok && nc) { var cs = mvCols(o); cs[ci].h = gs; if (cs.length > 1) cs[ci].larg = cw; var tx = mvColsTxt(cs); if (tx !== mvColsTxt(mvCols(o))) P('nd', tx); }
    return ok;
  };
  e.onclick = function (ev) {
    var q = ev.target.closest('[data-c],[data-o],[data-k]'); if (ev.target === e) q = { dataset: { c: 'ok' } }; if (!q || q.disabled) return; var d = q.dataset;
    if (d.c === 'apaga') { if (confirm('Apagar este móvel?')) { plSet(['mv', id, 'apagado'], true); e.remove(); plDes(); } return; }
    if (!grava()) return; r = mvPos(id, o, PL.geo); v = mvVao(r, PL.geo);
    if (d.c === 'ok') { e.remove(); plDes(); return; }
    if (d.k != null) PL.mvc = [id, Number(d.k)];
    else if (/^[cr][mp]$/.test(d.c || '')) { var cl = mvCols(o), mais = d.c[1] === 'p'; if (d.c[0] === 'c') { if (mais && cl.length < 8) cl.push({ larg: null, n: cl[cl.length - 1].n, h: [] }); else if (!mais && cl.length > 1) cl.pop(); if (cl.length === 1) cl[0].larg = null; } else cl[ci].n = Math.max(1, Math.min(10, cl[ci].n + (mais ? 1 : -1))); P('nd', mvColsTxt(cl)); }
    else if (d.o) { P(d.o, d.z); if (d.z === 'nicho') { if (o.canto) P('canto', ''); if (!o.nd) P('nd', ':2:'); } if (d.o === 'canto' && d.z) { if (r.larg < MVD[o.tp].cego + 200) P('larg', MVD[o.tp].cego + 400); var rr = mvPos(id, o, PL.geo); P('x', d.z === 'esq' ? 0 : Math.max(0, Math.round((rr.w.L - rr.larg) * 10) / 10)); } }
    else if (d.c === 'gm' || d.c === 'gp') { var n = Math.max(1, Math.min(8, gv.l.length + (d.c === 'gp' ? 1 : -1))); P('n', n); if (o.gv) P('gv', String(o.gv).split(',').slice(0, n).join(',')); }
    else if (d.c === 'esq') P('x', Math.round(v[0] * 10) / 10); else if (d.c === 'dir') P('x', Math.max(0, Math.round((v[1] - r.larg) * 10) / 10));
    else if (d.c === 'enche') { if (v[1] - v[0] < 100) { aviso('Não há espaço livre.', true); return; } P('x', Math.round(v[0] * 10) / 10); P('larg', Math.floor((v[1] - v[0]) * 10) / 10); }
    else if (d.c === 'dup') { e.remove(); mvNovo('', Object.assign({}, o, { canto: '' })); return; }
    else if (d.c === 'nome') { var nn = prompt('Nome do móvel (ex.: pia)', o.nome || ''); if (nn != null) P('nome', nn.trim().slice(0, 60) || null); }
    plDes(); mvCfg(id);
  };
}
function mvAcao(b) { // true = tratou
  if (b === 'mv') mvEscolhe(); else if (b === 'mvver') { PL.semMv = !PL.semMv; plDes(); } else return false; return true;
}
// ---------------------------------------------------------------- 3D
function mv3d(k, g, cena, obs) {
  var T = THREE; return mvTodos(k, g).map(function (r) {
    var w = r.w, G = new T.Group(), M = new T.Matrix4().makeBasis(new T.Vector3(r.u[0], 0, -r.u[1]), new T.Vector3(0, 1, 0), new T.Vector3(-r.n[0], 0, r.n[1])); M.setPosition(new T.Vector3(w.a[0], 0, -w.a[1])); G.matrixAutoUpdate = false; G.matrix.copy(M);
    var cx = function (xv, l, z, h, p0, p1, cor, op) { if (l < 1 || h < 1) return; var t = g.hor ? xv : w.L - xv - l, b = new T.Mesh(new T.BoxGeometry(l, h, p1 - p0), new T.MeshLambertMaterial({ color: cor, transparent: op != null, opacity: op == null ? 1 : op })); b.position.set(t + l / 2, z + h / 2, -(p0 + p1) / 2); b.castShadow = b.receiveShadow = op == null; b.userData.mv = r.id; G.add(b); obs.push(b); var li = new T.LineSegments(new T.EdgesGeometry(b.geometry), new T.LineBasicMaterial({ color: 0xb9a584 })); li.position.copy(b.position); G.add(li); };
    var inf = r.o.tp === 'inf', z0 = inf ? Math.min(100, r.alt / 2) : 0, tp = inf ? 20 : 0; if (inf) { cx(r.x, r.larg, r.base, z0, 1, r.prof - 60, 0x6b7280); cx(r.x, r.larg, r.topo - tp, tp, 1, r.prof, 0x8a9099); }
    if (r.o.fr === 'nicho') {
      var nc = mvNicho(r), E = 15, cr = 0xdcc7a3, al = nc.z1 - nc.z0; cx(r.x, r.larg, r.base + nc.z0, al, 1, 7, 0xc9b088); cx(r.x, E, r.base + nc.z0, al, 7, r.prof, cr); cx(r.x + r.larg - E, E, r.base + nc.z0, al, 7, r.prof, cr); cx(r.x + E, r.larg - 2 * E, r.base + nc.z0, E, 7, r.prof, cr); cx(r.x + E, r.larg - 2 * E, r.base + nc.z1 - E, E, 7, r.prof, cr);
      nc.cols.forEach(function (c, i) { if (i) cx(r.x + c.x - E, E, r.base + nc.z0 + E, al - 2 * E, 7, r.prof, cr); }); nc.cel.forEach(function (f) { if (f.i) cx(r.x + f.x, f.l, r.base + f.z + f.h, E, 7, r.prof - 5, cr); });
    } else cx(r.x, r.larg, r.base + z0, r.alt - z0 - tp, 1, r.prof - 20, 0xf1ede6);
    mvFrentes(r).forEach(function (f) { var m = MVM[r.o.mf] || MVM.mdf; cx(r.x + f.x, f.l, r.base + f.z, f.h, r.prof - 19, r.prof, r.o.fr === 'gav' ? MVM.mdf[1] : m[1], r.o.fr !== 'gav' && r.o.mf === 'vidro' ? 0.55 : null); });
    cena.add(G); G.updateMatrixWorld(true); return { g: G, w: w.id };
  });
}
