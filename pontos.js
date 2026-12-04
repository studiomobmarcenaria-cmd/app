// Studio Mob - PONTOS elétricos, hidráulicos, gás e ar (dossiê, etapa 3): vista da parede (por dentro) em escala.
// amb/<k>/pt/<id>: w parede · mod modelo · tipo rótulo · t,y = centro arrastado (aprox.) · r/rv referência · d distância · z altura (do centro) · larg, alt
// Fina: fd, fz, fr, frv, flarg, falt. Alturas nascem em branco (quem mede é o técnico). t cresce do início da parede.
// Referência: 's' início · 'f' fim · 'ab|id|0/1|p/n' borda de porta/janela · 'ob|id|0/1|p/n' recuo/coluna · 'pt|id||p/n' centro de outro ponto (p = para o fim da parede)
var PTC = { ele: ['Elétrica', '#d97706'], agua: ['Água', '#0284c7'], esg: ['Esgoto', '#57606a'], gas: ['Gás', '#ca8a04'], ar: ['Ar', '#059669'], out: ['Outro', '#7c3aed'] };
// id: [rótulo, grupo, largura/Ø, altura (0 = redondo)] — tamanhos são só o padrão, dá para mudar em cada ponto
// 03/12: medidas da skill (tomada 55×75, dupla 100×75, água/registro/esgoto até 60 = Ø 61, maior = +1, gás oblongo 61×100). 5º = 'o' oblongo
var PTM = {
  tom: ['Tomada', 'ele', 55, 75], tomd: ['Tomada dupla', 'ele', 100, 75], tomh: ['Tomada deitada', 'ele', 75, 55], int: ['Interruptor', 'ele', 55, 75], it: ['Interruptor + tomada', 'ele', 55, 75],
  rede: ['TV / internet', 'ele', 55, 75], fio: ['Saída de fio', 'ele', 61, 0], luz: ['Arandela / luz', 'ele', 61, 0], qd: ['Quadro elétrico', 'ele', 350, 450],
  af: ['Água fria', 'agua', 61, 0], aq: ['Água quente', 'agua', 61, 0], reg: ['Registro', 'agua', 61, 0], filt: ['Filtro / purificador', 'agua', 61, 0], maq: ['Torneira de máquina', 'agua', 61, 0], obl: ['Oblongo 61×150', 'agua', 61, 150, 'o'],
  e40: ['Esgoto 40', 'esg', 61, 0], e50: ['Esgoto 50', 'esg', 61, 0], e75: ['Esgoto 75', 'esg', 76, 0], e100: ['Esgoto 100', 'esg', 101, 0],
  gas: ['Saída de gás', 'gas', 61, 100, 'o'], gasr: ['Gás redondo', 'gas', 61, 0], ars: ['Split (infra)', 'ar', 150, 100], dre: ['Dreno', 'ar', 61, 0], exa: ['Exaustão / coifa', 'ar', 150, 0],
  ret: ['Retângulo', 'out', 100, 100], red: ['Círculo', 'out', 61, 0], oblq: ['Oblongo', 'out', 61, 100, 'o'] };
// pontos do piso (p) e do teto (t): ob tipo 'ponto' (centro por duas paredes). Fora da skill: tamanho ajustável
var PTP = {
  ralo: ['Ralo quadrado', 'esg', 100, 100, 'p'], ralor: ['Ralo redondo', 'esg', 100, 0, 'p'], rall: ['Ralo linear', 'esg', 500, 70, 'p'], vaso: ['Esgoto do vaso', 'esg', 101, 0, 'p'], pe50: ['Esgoto 40/50', 'esg', 61, 0, 'p'], pcx: ['Caixa de inspeção', 'esg', 300, 300, 'p'],
  pe75: ['Esgoto 75', 'esg', 76, 0, 'p'], pe100: ['Esgoto 100', 'esg', 101, 0, 'p'], taq: ['Saída de gás do aquecedor', 'gas', 120, 0, 't'], tgas: ['Ponto de gás', 'gas', 61, 0, 't'], tag: ['Água', 'agua', 61, 0, 't'], tesg: ['Tubo de esgoto', 'esg', 101, 0, 't'], talc: ['Alçapão', 'out', 600, 600, 't'],
  paf: ['Água', 'agua', 61, 0, 'p'], pgas: ['Saída de gás', 'gas', 61, 0, 'p'], ptom: ['Tomada de piso', 'ele', 100, 100, 'p'], pfio: ['Saída de fio', 'ele', 61, 0, 'p'],
  tluz: ['Ponto de luz', 'ele', 100, 0, 't'], tfio: ['Saída de fio', 'ele', 61, 0, 't'], tar: ['Duto de ar', 'ar', 150, 0, 't'], texa: ['Exaustão / coifa', 'ar', 150, 0, 't'], tspr: ['Sprinkler', 'agua', 61, 0, 't'],
  pret: ['Retângulo', 'out', 100, 100, 'p'], pred: ['Círculo', 'out', 61, 0, 'p'], tret: ['Retângulo', 'out', 100, 100, 't'], tred: ['Círculo', 'out', 61, 0, 't'] };
function ptMod(o) { return PTM[o.mod] || PTM.ret; }
function ptCor(o) { return o.mod === 'aq' ? '#dc2626' : PTC[ptMod(o)[1]][1]; }
function ptLista(k, m, wid) { var l = plAmb(k).pt || {}; return dsVivos(l).filter(function (i) { return (!wid || l[i].w === wid) && l[i].mod && (m === 'f' ? !l[i].foff : !l[i].fonly); }); }
function ptRef(o, m) { return m === 'f' && o.fr ? o.fr : o.r || 's'; }
function ptRv(o, m) { return m === 'f' && o.frv ? o.frv : o.rv || 'p'; }
function ptMed(o, c, m) { if (m === 'f') { if (plTem(o['f' + c])) return Number(o['f' + c]); if (c === 'd' ? o.fr : o.frv) return null; } return plTem(o[c]) ? Number(o[c]) : null; }
function ptSin(r) { return r === 's' ? 1 : r === 'f' ? -1 : r.slice(-1) === 'n' ? -1 : 1; }
function ptFaixa(r, w) { var ts = r.pol.map(function (p) { return (p[0] - w.a[0]) * Math.cos(w.d) + (p[1] - w.a[1]) * Math.sin(w.d); }); return [Math.min.apply(0, ts), Math.max.apply(0, ts)]; }
function ptRefT(k, m, g, w, r, n) { // onde está a linha de referência
  if (r === 's') return 0; if (r === 'f') return w.L; var q = r.split('|'), a = plAmb(k), o = (a[q[0]] || {})[q[1]]; if (!o || o.apagado || (m === 'f' ? o.foff : o.fonly) || n > 8) return null;
  if (q[0] === 'ab') { if (o.w !== w.id) return null; var p = plPos(o, w, m); return p[0] + (q[2] === '1' ? p[1] : 0); }
  if (q[0] === 'ob') { var b = plOb(q[1], o, m, g); return b ? ptFaixa(b, w)[q[2] === '1' ? 1 : 0] : null; }
  if (q[0] === 'pt') { if (o.w !== w.id) return null; var z = ptPos(k, m, g, q[1], n + 1); return z && z.t; }
  return null;
}
function ptH(k, m, w, t) { var bx = plBaixa(w, m); if (bx) return bx; var ha = plAlt(k, m, w.a[0], w.a[1]), hb = plAlt(k, m, w.b[0], w.b[1]); return ha + (hb - ha) * t / (w.L || 1); }
function ptPos(k, m, g, id, n) {
  var o = (plAmb(k).pt || {})[id], w = o && plPar(g, o.w); if (!w) return null; var M = ptMod(o), arr = PL.arr && PL.arr.id === id ? PL.arr : o, r = { id: id, o: o, w: w, M: M, red: !M[3] };
  r.larg = plN(o, 'larg', m) || M[2]; r.alt = r.red ? r.larg : plN(o, 'alt', m) || M[3]; r.d = ptMed(o, 'd', m); r.z = ptMed(o, 'z', m); r.ref = ptRef(o, m); r.rt = ptRefT(k, m, g, w, r.ref, n || 0);
  r.t = r.d != null && r.rt != null ? r.rt + ptSin(r.ref) * r.d : Number(arr.t) || 0; var h = ptH(k, m, w, r.t);
  r.y = r.z != null ? (ptRv(o, m) === 't' ? h - r.z : r.z) : Number(arr.y) || 0; r.h = h; return r;
}
function ptTodos(k, m, g, wid) { return ptLista(k, m, wid).map(function (i) { return ptPos(k, m, g, i); }).filter(Boolean); }
function ptFalta(k, m, wid) { return ptLista(k, m, wid).filter(function (i) { var o = plAmb(k).pt[i]; return m === 'f' ? !plTem(o.fd) || !plTem(o.fz) : !plTem(o.d) || !plTem(o.z); }).length; }
function ptNome(o) { return (o.nome ? o.nome + ' · ' : '') + ptMod(o)[0]; }

// ---------------------------------------------------------------- vista da parede
function ptLado(t, w, g) { return g.hor ? t : w.L - t; } // da esquerda de quem olha por dentro
function ptAbre(wid) { if (PL.d3) pl3dFecha(); PL.ca = ''; PL.ev = wid; PL.sel = null; PL.campo = 0; PL.txt = ''; PL.zo = 1; PL.ox = PL.oy = 0; PL.novoPt = ''; PL.refN = 0; plDes(); }
function ptSvg(g, W, H) {
  var w = plPar(g, PL.ev), m = PL.modo, k = PL.k; if (!w) return '';
  var hm = Math.max(ptH(k, m, w, 0), ptH(k, m, w, w.L)), M = 30, esc0 = Math.min((W - 2 * M) / w.L, (H - 2 * M) / hm), e = esc0 * (PL.zo || 1), s = PL.sel && PL.sel[0] === 'pt' && ptPos(k, m, g, PL.sel[1]);
  var cx = w.L / 2 + (PL.ox || 0), cy = hm / 2 + (PL.oy || 0); PL.ve = { k: e, X: function (t) { return W / 2 + (ptLado(t, w, g) - cx) * e; }, Y: function (z) { return H / 2 - (z - cy) * e; }, it: function (x) { var l = (x - W / 2) / e + cx; return g.hor ? l : w.L - l; }, iz: function (y) { return (H / 2 - y) / e + cy; } };
  var X = PL.ve.X, Y = PL.ve.Y, h = '', ret = function (t0, t1, z0, z1, ex) { var a = Math.min(X(t0), X(t1)); return '<rect x="' + a.toFixed(1) + '" y="' + Y(z1).toFixed(1) + '" width="' + Math.abs(X(t1) - X(t0)).toFixed(1) + '" height="' + Math.max(0, Y(z0) - Y(z1)).toFixed(1) + '" ' + ex + '/>'; };
  var lin = function (a, b, c, d, ex) { return '<line x1="' + a.toFixed(1) + '" y1="' + b.toFixed(1) + '" x2="' + c.toFixed(1) + '" y2="' + d.toFixed(1) + '" ' + ex + '/>'; }, tx = function (x, y, t, cor, sz, an) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (an || 'middle') + '" dominant-baseline="central" font-size="' + (sz || 11) + '" font-weight="700" fill="' + cor + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + esc(t) + '</text>'; };
  h += '<polygon points="' + [[0, 0], [w.L, 0], [w.L, ptH(k, m, w, w.L)], [0, ptH(k, m, w, 0)]].map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '" fill="' + gxPar(plAmb(k).tec || {}) + '" stroke="#14304f" stroke-width="2"/>'; h = gxDefs() + h + ret(0, w.L, 0, Math.min(ptH(k, m, w, 0), ptH(k, m, w, w.L)), 'fill="url(#gxt)"') + '<rect x="' + Math.min(X(0), X(w.L)).toFixed(1) + '" y="' + Y(0).toFixed(1) + '" width="' + Math.abs(X(w.L) - X(0)).toFixed(1) + '" height="9" fill="' + ({ porc: '#cfcac2', claro: '#e9e5de', madeira: '#c49a6c', escura: '#704c30', cimento: '#a7a6a3' }[gxPiso(plAmb(k).tec || {})]) + '"/>';
  plAbs(k, w.id, m).forEach(function (x) { var p = plPos(x.o, w, m), pe = plJan(x.o) ? plN(x.o, 'peit', m) : 0, al = plN(x.o, 'alt', m); if (pe == null) pe = 1000; if (al == null) al = plJan(x.o) ? 1100 : 2100; var so = PL.sel && PL.sel[1] === x.id; h += ret(p[0], p[0] + p[1], pe, pe + al, 'fill="' + (so ? '#ede9fe' : x.o.tipo === 'janela' ? '#dbeafe' : '#f1f5f9') + '" stroke="' + (so ? '#7c3aed' : '#94a3b8') + '"');
    if (so) { var fi = plAbRef(x.o, m) === 'f'; if (plPode()) h += lin(X(0), Y(0), X(p[0]), Y(0), 'stroke="' + (fi ? '#f9a8d4' : '#db2777') + '" stroke-width="6"') + lin(X(p[0] + p[1]), Y(0), X(w.L), Y(0), 'stroke="' + (fi ? '#db2777' : '#f9a8d4') + '" stroke-width="6"'); if (plPode()) [0, w.L].forEach(function (c) { h += '<circle cx="' + X(c).toFixed(1) + '" cy="' + Y(pe + al / 2).toFixed(1) + '" r="9" fill="' + ((c > 0) === fi ? '#db2777' : '#fff') + '" stroke="#db2777" stroke-width="2.5"/>'; }); var r0 = fi ? w.L : 0, r1 = fi ? p[0] + p[1] : p[0], ym = Y(pe + al / 2), dd = plN(x.o, 'dist', m), ll = plN(x.o, 'larg', m); h += lin(X(r0), ym, X(r1), ym, 'stroke="#db2777" stroke-width="1.5"') + tx((X(r0) + X(r1)) / 2, ym + 11, (dd == null ? '≈' : '') + mm(Math.round(Math.abs(r1 - r0))), '#db2777', 12) + tx(X(p[0] + p[1] / 2), Y(pe + al) + 12, (ll == null ? '≈' : '') + mm(p[1]), '#7c3aed', 12); } });
  h += mvSvg(g, w, X, Y);
  plObs(k, m, g).forEach(function (r) { if (r.tipo === 'viga' || r.tipo === 'rebaixo' || r.tipo === 'ponto' || r.w.id !== w.id) return; var f = ptFaixa(r, w), b = r.tipo === 'recuo' ? r.base : 0;
    if (r.tipo === 'recuo') { var sr = PL.sel && PL.sel[1] === r.id, zm = Y(b + r.alt / 2), aq = function (c, v) { return (plN(r.o, c, m) == null ? '≈' : '') + mm(v); }; h += ret(f[0], f[1], b, b + r.alt, 'fill="' + (sr ? '#ede9fe' : r.fora ? '#cbd5e1' : '#e5e7eb') + '" stroke="' + (sr ? '#7c3aed' : '#64748b') + '"' + (r.fora ? '' : ' stroke-dasharray="6 3"')) + tx(X(r.t), zm, (r.fora ? 'sai ' : 'entra ') + aq('prof', r.prof), sr ? '#7c3aed' : '#475569', 11);
      if (sr) { var R1 = plPar(g, plRef(r.o, 1, m)), fm = R1 && R1.id === plRcViz(w, 'f').id, q0 = fm ? w.L : 0, q1 = fm ? f[1] : f[0]; h += tx(X(r.t), Y(b + r.alt) + 12, aq('larg', r.larg), '#7c3aed', 12) + tx(Math.max(X(f[0]), X(f[1])) + 6, zm, aq('alt', r.alt), '#7c3aed', 12, 'start') + lin(X(q0), zm, X(q1), zm, 'stroke="#db2777" stroke-width="1.5"') + tx((X(q0) + X(q1)) / 2, zm + 11, (plDist(r.o, 1, m) == null ? '≈' : '') + mm(Math.round(Math.abs(q1 - q0))), '#db2777', 12); if (b > 0) h += lin(X(r.t), Y(0), X(r.t), Y(b), 'stroke="#db2777" stroke-width="1.5"') + tx(X(r.t) + 8, Y(b / 2), aq('base', b), '#db2777', 12, 'start'); } return; }
    h += ret(f[0], f[1], b, r.tipo === 'recuo' ? b + r.alt : r.alt || ptH(k, m, w, f[0]), 'fill="#e5e7eb88" stroke="#94a3b8" stroke-dasharray="4 3"'); });
  var t = plAmb(k).tec || {}; if (w.w.rp) h += ret(0, w.L, 0, Number(w.w.rph) || Number(t.rp_h) || 100, 'fill="#92400e33"');
  h += tx(W / 2, Math.min(H - 10, Y(0) + 16), 'Parede ' + w.nome + ' · ' + mm(Math.round(w.L)), '#14304f', 12);
  if (PL.refN) ptRefs(g, w).forEach(function (r) { h += lin(X(r.t), 0, X(r.t), H, 'stroke="#db2777" stroke-width="2" stroke-dasharray="6 4"'); });
  ptTodos(k, m, g, w.id).sort(function (a) { return s && a.id === s.id ? 1 : -1; }).forEach(function (p) {
    var on = s && s.id === p.id, cor = on ? '#7c3aed' : ptCor(p.o), ok = m === 'f' ? plTem(p.o.fd) && plTem(p.o.fz) : p.d != null && p.z != null, x = X(p.t), y = Y(p.y), st = 'fill="' + cor + (on ? '55' : '33') + '" stroke="' + cor + '" stroke-width="1.5"' + (ok ? '' : ' stroke-dasharray="3 2"');
    if (p.red) h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (p.larg * e / 2).toFixed(1) + '" ' + st + '/>'; else h += p.M[4] === 'o' ? ret(p.t - p.larg / 2, p.t + p.larg / 2, p.y - p.alt / 2, p.y + p.alt / 2, 'rx="' + (Math.min(p.larg, p.alt) * e / 2).toFixed(1) + '" ' + st) : ret(p.t - p.larg / 2, p.t + p.larg / 2, p.y - p.alt / 2, p.y + p.alt / 2, st);
    h += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2" fill="' + cor + '"/>';
    if (!on) h += tx(x, y - p.alt * e / 2 - 8, p.o.nome || p.M[0], cor, 9);
  });
  plPins(k).forEach(function (p) { if (p.o.tipo === 'nota' && p.o.w === w.id) h += plNotaSvg(p, X(Number(p.o.t) || 0), Y(Number(p.o.z) || 0), e); });
  if (s && s.w.id === w.id && plPode()) { var ra = ptRef(s.o, m), va = ptRv(s.o, m), cl = function (z) { return z ? '#db2777' : '#f9a8d4'; }; h += lin(X(0), Y(0), X(0), Y(ptH(k, m, w, 0)), 'stroke="' + cl(ra === 's') + '" stroke-width="5"') + lin(X(w.L), Y(0), X(w.L), Y(ptH(k, m, w, w.L)), 'stroke="' + cl(ra === 'f') + '" stroke-width="5"') + lin(X(0), Y(0), X(w.L), Y(0), 'stroke="' + cl(va === 'p') + '" stroke-width="5"') + lin(X(0), Y(ptH(k, m, w, 0)), X(w.L), Y(ptH(k, m, w, w.L)), 'stroke="' + cl(va === 't') + '" stroke-width="5"'); }
  if (s && s.w.id === w.id) { // cotas do centro
    var y2 = Y(s.y), x2 = X(s.t);
    if (s.rt != null && !PL.refN) { h += lin(X(s.rt), y2, x2, y2, 'stroke="#db2777" stroke-width="1.5"') + lin(X(s.rt), y2 - 12, X(s.rt), y2 + 12, 'stroke="#db2777" stroke-width="2"') + tx((X(s.rt) + x2) / 2, y2 + 11, (s.d == null ? '≈' : '') + mm(Math.round(Math.abs(s.t - s.rt))), '#db2777', 12); }
    var tt = ptRv(s.o, m) === 't', z0 = tt ? s.h : 0; h += lin(x2, Y(z0), x2, y2, 'stroke="#db2777" stroke-width="1.5"') + tx(x2 + 8, (Y(z0) + y2) / 2, (s.z == null ? '≈' : '') + mm(Math.round(tt ? s.h - s.y : s.y)), '#db2777', 12, 'start');
  }
  return '<svg id="pl-s" viewBox="0 0 ' + W + ' ' + H + '">' + h + '</svg>';
}
// linhas que podem ser referência para o ponto marcado
function ptRefs(g, w) {
  var k = PL.k, m = PL.modo, me = PL.sel && PL.sel[1], l = [{ r: 's', t: 0 }, { r: 'f', t: w.L }], add = function (r, t) { if (t != null && t > -1 && t < w.L + 1) l.push({ r: r, t: t }); };
  plAbs(k, w.id, m).forEach(function (x) { var p = plPos(x.o, w, m); add('ab|' + x.id + '|0|', p[0]); add('ab|' + x.id + '|1|', p[0] + p[1]); });
  plObs(k, m, g).forEach(function (r) { if (r.tipo === 'viga' || r.tipo === 'rebaixo' || r.tipo === 'ponto' || r.w.id !== w.id) return; var f = ptFaixa(r, w); add('ob|' + r.id + '|0|', f[0]); add('ob|' + r.id + '|1|', f[1]); });
  var liga = function (id, n) { if (id === me) return true; var o = plAmb(k).pt[id], q = n < 9 && o ? [o.r, o.fr] : []; return q.some(function (r) { r = (r || '').split('|'); return r[0] === 'pt' && liga(r[1], n + 1); }); }; // não deixa dar volta
  ptTodos(k, m, g, w.id).forEach(function (p) { if (!liga(p.id, 0)) add('pt|' + p.id + '||', p.t); });
  return l;
}
function ptToca(px, py) {
  var g = PL.geo, v = PL.ve, w = plPar(g, PL.ev), t = v.it(px), z = v.iz(py);
  if (PL.refN) {
    var b = null; ptRefs(g, w).forEach(function (r) { var d = Math.abs(v.X(r.t) - px); if (d < 28 && (!b || d < b.d)) b = { d: d, r: r }; }); if (!b) return;
    var id = PL.sel[1], o = plAmb(PL.k).pt[id], f = PL.modo === 'f', p = ptPos(PL.k, PL.modo, g, id), r = b.r.r; if (r !== 's' && r !== 'f') r += p.t < b.r.t ? 'n' : 'p';
    if (temP('dosadm') || o.fonly) plSet(['pt', id, 't'], Math.round(p.t)); // fica onde estava até medir
    if (f && !o.fonly) plSet(['pt', id, 'fr'], r); else { plSet(['pt', id, 'r'], r); if (plTem(o.d)) plSet(['pt', id, 'd'], null); }
    if (plTem(o.fd)) plSet(['pt', id, 'fd'], null); PL.refN = 0; PL.campo = 0; PL.txt = ''; plDes(); return;
  }
  if (PL.novoPt) { if (PL.novoPt !== '?' && !PTC[PL.novoPt.slice(1)]) ptNovo(PL.novoPt, t, z, true); return; }
  if (PL.novoPin) { plPinNovo({ w: w.id, t: Math.max(0, Math.min(w.L, t)), z: Math.max(0, z) }); return; }
  var nt0 = plNotaPega(px, py); if (nt0) { plNota(nt0); return; }
  if (PL.sel && PL.sel[0] === 'pt' && plPode() && !ptPega(px, py)) { var bd = [[Math.abs(v.X(0) - px), 's'], [Math.abs(v.X(w.L) - px), 'f'], [Math.abs(v.Y(0) - py), 'p'], [Math.abs(v.Y(ptH(PL.k, PL.modo, w, t)) - py), 't']].sort(function (a, b) { return a[0] - b[0]; })[0]; if (bd[0] < 22) { (bd[1] === 's' || bd[1] === 'f' ? ptLadoPoe : ptRvPoe)(PL.sel[1], bd[1]); return; } }
  if (PL.sel && PL.sel[0] === 'ab' && plPode()) { var e0 = Math.abs(v.X(0) - px), e1 = Math.abs(v.X(w.L) - px); if (Math.min(e0, e1) < 22) { plAbRefPoe(PL.sel[1], e0 < e1 ? 's' : 'f'); return; } var cab = plAmb(PL.k).ab[PL.sel[1]], cp = plPos(cab, w, PL.modo); if (Math.abs(v.Y(0) - py) < 26 && (t < cp[0] || t > cp[0] + cp[1])) { plAbRefPoe(PL.sel[1], t < cp[0] ? 's' : 'f'); return; } }
  var h = ptPega(px, py), ab = h ? null : plAbs(PL.k, w.id, PL.modo).filter(function (x) { var p = plPos(x.o, w, PL.modo), pe = plJan(x.o) ? plN(x.o, 'peit', PL.modo) : 0, al = plN(x.o, 'alt', PL.modo); if (pe == null) pe = 1000; if (al == null) al = plJan(x.o) ? 1100 : 2100; return t >= p[0] && t <= p[0] + p[1] && z >= pe && z <= pe + al; })[0]; var rq = h || ab ? null : plObs(PL.k, PL.modo, g).filter(function (r) { if (r.tipo !== 'recuo' || r.w.id !== w.id) return false; var q = ptFaixa(r, w); return t >= q[0] && t <= q[1] && z >= r.base && z <= r.base + r.alt; })[0]; var mvp = h ? null : mvPega(px, py); if (mvp) { if (PL.sel && PL.sel[0] === 'mv' && PL.sel[1] === mvp.id) { mvCfg(mvp.id); return; } PL.sel = ['mv', mvp.id]; PL.campo = 0; PL.txt = ''; plDes(); return; } PL.sel = h ? ['pt', h.id] : ab ? ['ab', ab.id] : rq ? ['ob', rq.id] : null; PL.campo = 0; PL.txt = ''; plDes();
}
function ptPega(px, py) { var v = PL.ve, b = null; ptTodos(PL.k, PL.modo, PL.geo, PL.ev).forEach(function (p) { var dx = Math.max(0, Math.abs(v.X(p.t) - px) - p.larg * v.k / 2), dy = Math.max(0, Math.abs(v.Y(p.y) - py) - p.alt * v.k / 2), d = Math.hypot(dx, dy); if (d < 20) { var c = Math.hypot(v.X(p.t) - px, v.Y(p.y) - py); if (!b || c < b.c) b = { c: c, id: p.id, o: p.o }; } }); return b; }
function ptNovo(mod, t, z, varios) {
  var g = PL.geo, w = plPar(g, PL.ev), id = dsId('t'), M = PTM[mod]; t = Math.max(0, Math.min(w.L, t)); z = Math.max(0, Math.min(ptH(PL.k, PL.modo, w, t), z));
  if (PL.modo === 'f') plSet(['pt', id, 'fonly'], true);
  plSet(['pt', id, 'w'], w.id); plSet(['pt', id, 'mod'], mod); plSet(['pt', id, 'tipo'], M[0]); plSet(['pt', id, 't'], Math.round(t)); plSet(['pt', id, 'y'], Math.round(z)); plSet(['pt', id, 'r'], t <= w.L / 2 ? 's' : 'f');
  if (varios) { PL.nPos = (PL.nPos || []).concat([['pt', id]]); PL.sel = null; plDes(); return; } // continua colocando até Pronto
  PL.novoPt = ''; PL.sel = ['pt', id]; PL.campo = 0; PL.txt = ''; plDes();
}
function ptCampos() {
  var id = PL.sel[1], o = (plAmb(PL.k).pt || {})[id]; if (!o) return []; var f = PL.modo === 'f', F = function (c) { return f ? 'f' + c : c; }, r = ptRef(o, PL.modo).split('|'), g = PL.geo, a = plAmb(PL.k), x = r.length > 1 && (a[r[0]] || {})[r[1]];
  var de = r[0] === 's' || r[0] === 'f' ? 'Da ' + ((r[0] === 's') === g.hor ? 'esquerda' : 'direita') : r[0] === 'ab' ? 'Da ' + ({ porta: 'porta', janela: 'janela', vazado: 'abertura' }[x && x.tipo] || 'borda do vão') : r[0] === 'ob' ? (x && x.tipo === 'recuo' ? 'Do recuo' : x && x.tipo === 'mureta' ? 'Da mureta' : 'Da coluna') : 'Do ponto';
  var l = [[de, 'd'], [ptRv(o, PL.modo) === 't' ? 'Do teto' : 'Do piso', 'z'], [ptMod(o)[3] ? 'Horizontal' : 'Diâmetro', 'larg']]; if (ptMod(o)[3]) l.push(['Vertical', 'alt']);
  return l.map(function (q) { var v = o[F(q[1])]; return [q[0], ['pt', id, F(q[1])], v, null, q[1] === 'larg' ? plN(o, 'larg', PL.modo) || ptMod(o)[2] : q[1] === 'alt' ? plN(o, 'alt', PL.modo) || ptMod(o)[3] : null]; });
}
function ptPainel(B) { // devolve [info, aviso] e põe os botões
  var k = PL.k, m = PL.modo, g = PL.geo, w = plPar(g, PL.ev), pode = plPode(), s = PL.sel;
  var mr = mvSel(); if (mr) return mvPainel(B, mr);
  if (s && s[0] === 'pt') {
    var o = plAmb(k).pt[s[1]], p = ptPos(k, m, g, s[1]), av = ''; if (!p) return ['', ''];
    if (p.t - p.larg / 2 < -1 || p.t + p.larg / 2 > p.w.L + 1) av = 'Passa da parede'; else if (p.y - p.alt / 2 < -1 || p.y + p.alt / 2 > p.h + 1) av = 'Passa do piso ou do teto'; else if (plAbs(k, p.w.id, m).some(function (x) { var q = plPos(x.o, p.w, m), pe = plJan(x.o) ? plN(x.o, 'peit', m) : 0, al = plN(x.o, 'alt', m); return pe != null && al != null && p.t > q[0] && p.t < q[0] + q[1] && p.y > pe && p.y < pe + al; })) av = 'Está em cima de uma abertura';
    if (PL.d3) B('ptver', 'Ver na parede', 'on');
    else if (pode) { [g.hor ? 's' : 'f', g.hor ? 'f' : 's'].forEach(function (z, i) { B('ptl_' + z, i ? 'Da direita →' : '← Da esquerda', ptRef(o, m) === z ? 'on' : ''); }); B('ptv_p', '↑ Do piso', ptRv(o, m) === 'p' ? 'on' : ''); B('ptv_t', '↓ Do teto', ptRv(o, m) === 't' ? 'on' : ''); B('ptcfg', 'Configurar'); B('ptref', 'Outra referência'); B('ptig', '+ Igual'); if (plDono(o)) B('pttroca', 'Trocar modelo'); }
    B('fotosPt', 'Fotos (' + plFotosL('pin', s[1]).length + ')'); if (pode && plDono(o)) B('ptnome', 'Nome'); if (pode) B('apaga', 'Apagar', 'x'); B('solta', 'Fechar');
    var ini = m === 'f' && !o.fonly && (plTem(o.d) || plTem(o.z)) ? ' · inicial ' + [o.d, o.z].map(function (v) { return plTem(v) ? mm(v) : '—'; }).join(' / ') : ''; return [esc(ptNome(o)) + ' · medidas do centro' + ini, av];
  }
  B('evx', PL.volta3 ? '‹ 3D' : '‹ Planta'); B('fotos', 'Fotos (' + plFotosL('par', w.id).length + ')', 'on'); var nmv = mvTodos(k, g, w.id).length; if (mvPode()) B('mv', '+ Móvel', 'on'); if (mvTodos(k, g, w.id).some(function (q) { return q.o.tp === 'rou' && q.o.rp !== 'sem'; })) B('mvden', PL.mvDentro ? 'Fechar portas' : 'Ver por dentro', PL.mvDentro ? 'on' : ''); if (mvPode() && mvTodos(k, g, w.id).some(function (q) { return q.o.tp === 'inf'; })) B('mvbc', 'Bancada, cuba e fogão'); if (nmv && mvPode()) B('mvcor', '🎨 Cores'); if (nmv) B('mvver', PL.semMv ? 'Mostrar móveis (' + nmv + ')' : 'Ocultar móveis'); if (pode) { B('pt', '+ Ponto', 'on'); B('porta', '+ Porta'); B('janela', '+ Janela'); B('vao', '+ Vão'); B('vazado', '+ Vazado'); B('recuo', '+ Recuo'); } B('evant', 'Parede ‹'); B('evprox', 'Parede ›'); B('zoom', 'Zoom ' + (PL.zo || 1) + '×'); B('evcopia', 'Lista'); B('evpar', 'Medida da parede'); if (dsPodeTec()) B('nota', '+ Anotação');
  var n = ptLista(k, m, w.id).length, fa = ptFalta(k, m, w.id); return [n ? n + (n > 1 ? ' pontos' : ' ponto') + (fa ? ' · falta medir ' + fa : ' · todos medidos') : 'Vista por dentro · nenhum ponto nesta parede', ''];
}
function ptEscolha() { // passo 1: grupo; passo 2: modelo; passo 3: tocar
  var n = PL.novoPt, gr = n === '?' ? '' : n.slice(1), h = '';
  if (n === '?') h = Object.keys(PTC).map(function (c) { return '<button class="pl-b" data-pb="ptg_' + c + '" style="border-color:' + PTC[c][1] + ';color:' + PTC[c][1] + '">' + PTC[c][0] + '</button>'; }).join('');
  else if (PTC[gr] && n[0] === '?') h = Object.keys(PTM).filter(function (i) { return PTM[i][1] === gr; }).map(function (i) { return '<button class="pl-b" data-pb="ptm_' + i + '">' + PTM[i][0] + ptTam(PTM[i]) + '</button>'; }).join('');
  if (!h) return '<div class="pl-i"><b>' + PTM[n][0] + '</b> · toque em cada lugar onde tem um' + plNPos() + '</div><div class="pl-l">' + plNBot() + '<button class="pl-b" data-pb="ptgs">Outro ponto</button><button class="pl-b on" data-pb="semPt">Pronto</button></div>';
  return '<div class="pl-i">' + (n === '?' ? 'Que ponto é?' : 'Modelo') + '</div><div class="pl-l" style="flex-wrap:wrap">' + h + '<button class="pl-b" data-pb="semPt">Cancelar</button></div>';
}
function ptAcao(b) { // true = tratou
  var g = PL.geo, s = PL.sel, f = PL.modo === 'f', o = s && s[0] === 'pt' && (plAmb(PL.k).pt || {})[s[1]], i = g.ws.findIndex(function (w) { return w.id === PL.ev; });
  if (b === 'pontos') { ptAbre(s[1]); return true; }
  if (b === 'ptver') { var id = s[1]; ptAbre(o.w); PL.sel = ['pt', id]; plDes(); return true; }
  if (b === 'evx') { var w = PL.ev; PL.ev = null; if (PL.volta3) { PL.volta3 = false; PL.sel = null; plDes(); pl3d(); return true; } PL.sel = ['par', w]; PL.campo = 0; }
  else if (b === 'evpar') { PL.sel = ['par', PL.ev]; PL.campo = 0; PL.txt = ''; }
  else if (b === 'ptcfg') { ptCfg(s[1]); return true; }
  else if (b.indexOf('ptl_') === 0) { ptLadoPoe(s[1], b.slice(4)); return true; }
  else if (b.indexOf('ptv_') === 0) { ptRvPoe(s[1], b.slice(4)); return true; }
  else if (b === 'evant' || b === 'evprox') { ptAbre(g.ws[(i + (b === 'evprox' ? 1 : g.ws.length - 1)) % g.ws.length].id); return true; }
  else if (b === 'zoom') { PL.zo = PL.zo === 1 ? 2 : PL.zo === 2 ? 4 : 1; if (PL.zo === 1) PL.ox = PL.oy = 0; }
  else if (b === 'evcopia') { ptTabela(); return true; }
  else if (b === 'pt') { PL.sel = null; PL.troca = ''; PL.novoPt = '?'; }
  else if (b === 'pttroca') { PL.troca = s[1]; PL.novoPt = '?'; }
  else if (b.indexOf('ptg_') === 0) PL.novoPt = '?' + b.slice(4);
  else if (b.indexOf('ptm_') === 0 && PL.troca) { var tr = plAmb(PL.k).pt[PL.troca], md = b.slice(4); plSet(['pt', PL.troca, 'mod'], md); plSet(['pt', PL.troca, 'tipo'], PTM[md][0]); ['larg', 'alt', 'flarg', 'falt'].forEach(function (c) { if (plTem(tr[c]) && (temP('dosadm') || c[0] === 'f')) plSet(['pt', PL.troca, c], null); }); PL.troca = ''; PL.novoPt = ''; PL.campo = 0; PL.txt = ''; }
  else if (b.indexOf('ptm_') === 0) { PL.novoPt = b.slice(4); PL.nPos = []; }
  else if (b === 'ptgs') PL.novoPt = '?';
  else if (b === 'semPt') PL.novoPt = PL.troca = '';
  else if (b === 'ptref') PL.refN = 1;
  else if (b === 'ptrv') { var nv = ptRv(o, PL.modo) === 't' ? 'p' : 't'; if (f && !o.fonly) plSet(['pt', s[1], 'frv'], nv); else { plSet(['pt', s[1], 'rv'], nv); if (plTem(o.z)) plSet(['pt', s[1], 'z'], null); } if (plTem(o.fz)) plSet(['pt', s[1], 'fz'], null); PL.campo = 1; PL.txt = ''; }
  else if (b === 'ptig') { var p = ptPos(PL.k, PL.modo, g, s[1]), tam = [plN(o, 'larg', PL.modo), plN(o, 'alt', PL.modo)]; ptNovo(o.mod, p.t + (p.t + p.larg * 2.5 < p.w.L ? 1 : -1) * p.larg * 1.5, p.y); ['larg', 'alt'].forEach(function (c, q) { if (tam[q] != null) plSet(['pt', PL.sel[1], f ? 'f' + c : c], tam[q]); }); }
  else if (b === 'ptnome') { var nn = prompt('Nome do ponto (ex.: geladeira)', o.nome || ''); if (nn != null) plSet(['pt', s[1], 'nome'], nn.trim().slice(0, 100) || null); }
  else if (b === 'fotosPt') { plFotos('pin', s[1]); return true; }
  else return false;
  plDes(); return true;
}
// lista dos pontos da parede
function ptTabela() {
  var g = PL.geo, w = plPar(g, PL.ev), sel = PL.sel, e = document.createElement('div'); e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--fd);overflow:auto;padding:14px';
  e.innerHTML = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b style="flex:1;font-size:17px">Pontos da parede ' + w.nome + '</b><button class="pl-b" id="pf-x">✕ Fechar</button></div>' + (ptTodos(PL.k, PL.modo, g, w.id).map(function (p) { PL.sel = ['pt', p.id]; var c = ptCampos(); return '<div class="box" data-pi="' + p.id + '" style="padding:10px;margin-bottom:8px;border-left:5px solid ' + ptCor(p.o) + '"><b>' + esc(ptNome(p.o)) + '</b><br>' + c[0][0] + ' ' + (p.d == null ? '—' : mm(p.d)) + ' · ' + c[1][0].toLowerCase() + ' ' + (p.z == null ? '—' : mm(p.z)) + ' · ' + (p.red ? 'Ø ' + mm(p.larg) : mm(p.larg) + ' × ' + mm(p.alt)) + '</div>'; }).join('') || '<div class="vazio">Nenhum ponto.</div>');
  PL.sel = sel; document.body.appendChild(e); e.querySelector('#pf-x').onclick = function () { e.remove(); };
  [].forEach.call(e.querySelectorAll('[data-pi]'), function (b) { b.onclick = function () { e.remove(); PL.sel = ['pt', b.dataset.pi]; PL.campo = 0; PL.txt = ''; plDes(); }; });
}
// arrastar: ponto (se a medida não trava) ou a vista com zoom
function ptBaixa(c, e) { var b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; PL.arr = null; PL.ar0 = { x: x, y: y, ox: PL.ox || 0, oy: PL.oy || 0, v: PL.ve }; if (!PL.refN && !PL.novoPt && !PL.novoPin) { var al = mvAlca(x, y); if (al) PL.ar0.rz = al; var h = al ? null : ptPega(x, y); if (h && plPode() && plDono(h.o)) PL.ar0.id = h.id; else if (!h && !al && mvPode()) { var mp = mvPega(x, y); if (mp) PL.ar0.mv = mp.id; } } try { c.setPointerCapture(e.pointerId); } catch (z) {} }
function ptMexe(c, e) {
  var a = PL.ar0; if (!a) return; var b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!a.mov && Math.hypot(x - a.x, y - a.y) < 8) return; a.mov = true;
  if (a.id) { var w = plPar(PL.geo, PL.ev), t = Math.max(0, Math.min(w.L, a.v.it(x))); PL.arr = { id: a.id, t: t, y: Math.max(0, Math.min(ptH(PL.k, PL.modo, w, t), a.v.iz(y))) }; }
  else if (a.rz) mvEstica(a.rz, (x - a.x) / a.v.k, (a.y - y) / a.v.k);
  else if (a.mv) mvArrasta(a.mv, (x - a.x) / a.v.k);
  else if (PL.zo > 1) { PL.ox = a.ox - (x - a.x) / a.v.k; PL.oy = a.oy + (y - a.y) / a.v.k; } else return;
  c.innerHTML = ptSvg(PL.geo, c.clientWidth, c.clientHeight);
}
function ptSobe(c, e) {
  var a = PL.ar0, r = PL.arr; PL.ar0 = null; if (!a) return; if (!a.mov) { if (!a.rz) ptToca(a.x, a.y); return; } if (!r) return; if (r.mv) { mvSolta(r); return; }
  var p = ptPos(PL.k, PL.modo, PL.geo, r.id); PL.arr = null; PL.sel = ['pt', r.id]; PL.campo = 0; PL.txt = '';
  if (p.d == null || p.rt == null) plSet(['pt', r.id, 't'], Math.round(r.t)); if (p.z == null) plSet(['pt', r.id, 'y'], Math.round(r.y));
  if (p.d != null && p.z != null) aviso('A posição está travada pelas medidas. Limpe para arrastar.', true, 4000); plDes();
}
// 3D: peça na face de dentro da parede
// peça do ponto: aro na cor do grupo + espelho branco ('p') ou boca escura de tubo ('f'); face para -z
function pt3dPeca(la, al, red, obl, tipo, cor) {
  var T = THREE, forma = function (f, e) {
    var a = la - f, b = (red ? la : al) - f, r = red ? a / 2 : obl ? Math.min(a, b) / 2 : Math.min(10, a / 4, b / 4), s = new T.Shape(), x = a / 2, y = b / 2;
    if (red) s.absarc(0, 0, r, 0, Math.PI * 2); else { s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); }
    return new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -e);
  }, M = function (g, c) { return new T.Mesh(g, new T.MeshStandardMaterial({ color: gxCor(c), roughness: 0.45, metalness: 0.05 })); }, m = Math.min(la, red ? la : al), l = [M(forma(0, 12), cor)];
  if (tipo === 'p') { l.push(M(forma(m * 0.28, 15), 0xffffff)); l.push(M(new T.CylinderGeometry(m * 0.09, m * 0.09, 17, 16).rotateX(Math.PI / 2).translate(0, 0, -8.5), 0x475569)); } else l.push(M(forma(m * 0.34, 13), 0x334155));
  l[0].castShadow = true; return l;
}
function pt3d(k, m, g, w, grupo) {
  ptTodos(k, m, g, w.id).forEach(function (p) {
    pt3dPeca(p.larg, p.alt, p.red, p.M[4] === 'o', p.M[1] === 'ele' && !p.red ? 'p' : 'f', PL.sel && PL.sel[1] === p.id ? '#7c3aed' : ptCor(p.o)).forEach(function (b) { b.position.set(p.t, p.y, 0); b.userData.pt = p.id; grupo.add(b); });
  });
}
