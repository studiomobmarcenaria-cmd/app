// Studio Mob - planta (03/12): desenhar com o dedo + atualizar medidas, e porta/janela (segurar = configurar, tocar na linha = medir daquele lado).
// ---------------------------------------------------------------- desenhar com o dedo
function plMao(liga) { PL.mao = liga ? { p: [] } : null; PL.sel = null; PL.txt = ''; }
function plMaoXY(c, e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function plMaoBaixa(c, e) { PL.mao.p = [plMaoXY(c, e)]; try { c.setPointerCapture(e.pointerId); } catch (x) {} }
function plMaoMexe(c, e) {
  var l = PL.mao.p; if (!l.length) return; var q = plMaoXY(c, e), u = l[l.length - 1]; if (Math.hypot(q[0] - u[0], q[1] - u[1]) < 3) return; l.push(q);
  var s = $('#pl-s'); if (s) s.innerHTML = '<polyline points="' + l.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#7c3aed" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + l[0][0] + '" cy="' + l[0][1] + '" r="9" fill="#16a34a"/>';
}
function plMaoSobe(c, e) {
  var l = PL.mao.p.map(function (p) { return [p[0], -p[1]]; }), r = plMaoParedes(l); PL.mao.p = [];
  if (!r) { aviso('Desenhe um traço maior, de canto a canto.', true, 4000); plDes(); return; }
  var f = PL.modo === 'f', ids = [];
  r.ws.forEach(function (w, i) { var id = dsId('w' + i); ids.push(id); if (f) plSet(['par', id, 'fonly'], true); plSet(['par', id, 'dir'], w.dir); plSet(['par', id, 'ord'], (i + 1) * 1000); plSet(['par', id, 'est'], w.L); });
  if (r.fech) plSet(['tec', 'fech'], true);
  PL.mao = null; plRascLiga(); PL.sel = ['par', ids[0]]; PL.campo = 0; PL.txt = ''; plDes(); aviso('Agora a medida de cada parede e depois Atualizar medidas.', false, 4000);
}
function plMaoSimpl(l, tol) { // Douglas-Peucker
  if (l.length < 3) return l; var a = l[0], b = l[l.length - 1], m = 0, k = 0, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (var i = 1; i < l.length - 1; i++) { var v = d < 1e-6 ? Math.hypot(l[i][0] - a[0], l[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - l[i][1]) - (a[0] - l[i][0]) * (b[1] - a[1])) / d; if (v > m) { m = v; k = i; } }
  return m <= tol ? [a, b] : plMaoSimpl(l.slice(0, k + 1), tol).slice(0, -1).concat(plMaoSimpl(l.slice(k), tol));
}
// traço → paredes (direção reta: 90° de preferência, 45° se for bem inclinado; maior lado = 4 m até medir)
function plMaoParedes(l) {
  if (l.length < 3) return null; var b = cBB(l), T = Math.max(b[2] - b[0], b[3] - b[1]); if (!(T > 40)) return null;
  var comp = 0; l.forEach(function (p, i) { if (i) comp += Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]); });
  var a = l[0], z = l[l.length - 1], fech = comp > T * 1.8 && Math.hypot(a[0] - z[0], a[1] - z[1]) < T * 0.25, s = plMaoSimpl(fech ? l.concat([a]) : l, T * 0.06), ws = [];
  var dir = function (dx, dy) { var g = Math.atan2(dy, dx) * 180 / Math.PI, r = Math.round(g / 90) * 90; if (Math.abs(g - r) > 30) r = Math.round((g - 45) / 90) * 90 + 45; return plNorm(r); };
  for (var i = 1; i < s.length; i++) { var dx = s[i][0] - s[i - 1][0], dy = s[i][1] - s[i - 1][1], d = Math.hypot(dx, dy); if (d > 0) ws.push({ L: d, dir: dir(dx, dy), v: [dx, dy] }); }
  var junta = function () { // tira tremidas e une trechos na mesma direção
    for (var q = 0; q < ws.length; q++) {
      if (ws.length > 1 && ws[q].L < T * 0.07) { ws.splice(q, 1); return true; }
      var n = q + 1 < ws.length ? q + 1 : fech && ws.length > 2 ? 0 : -1; if (n < 0) continue; var t = Math.abs(plNorm(ws[n].dir - ws[q].dir));
      if (t === 0) { ws[q].L += ws[n].L; if (n === 0) { ws[0].L = ws[q].L; ws.splice(q, 1); } else ws.splice(n, 1); return true; }
      if (t === 180) { var m = ws[q].L >= ws[n].L ? n : q; ws.splice(m, 1); return true; }
    } return false;
  };
  while (junta()) {}
  if (!ws.length || fech && ws.length < 3) return null;
  var k = 4000 / T; ws.forEach(function (w) { w.L = Math.max(100, Math.round(w.L * k / 10) * 10); });
  if (fech) plFechaLens(ws.map(function (w) { w.fixo = false; return w; })).forEach(function (v, q) { ws[q].L = v; });
  return { ws: ws, fech: fech };
}
// comprimentos livres se ajustam (o mínimo, em proporção) para o contorno fechar com as direções certas
function plFechaLens(ws) {
  var R = Math.PI / 180, L = ws.map(function (w) { return w.L; });
  for (var it = 0; it < 30; it++) {
    var fx = 0, fy = 0, A = 0, B = 0, C = 0; ws.forEach(function (w, i) { var c = Math.cos(w.dir * R), s = Math.sin(w.dir * R); fx += L[i] * c; fy += L[i] * s; if (!w.fixo) { var p = L[i] * L[i]; A += p * c * c; B += p * c * s; C += p * s * s; } });
    if (Math.hypot(fx, fy) < 0.02) break;
    var tr = A + C, det = A * C - B * B, u, v; if (tr <= 0) break;
    if (det > 1e-9 * tr * tr) { u = (C * fx - B * fy) / det; v = (A * fy - B * fx) / det; }
    else { var ex = A >= C ? A : B, ey = A >= C ? B : C, n = Math.hypot(ex, ey) || 1; ex /= n; ey /= n; var q = (fx * ex + fy * ey) / tr; u = ex * q; v = ey * q; if (Math.abs(fx * ex + fy * ey) < 0.02) break; }
    ws.forEach(function (w, i) { if (!w.fixo) L[i] = Math.max(L[i] * 0.2, L[i] - L[i] * L[i] * (Math.cos(w.dir * R) * u + Math.sin(w.dir * R) * v)); });
  }
  return L.map(function (x) { return Math.round(x * 10) / 10; });
}
// rascunho: enquanto digita as medidas o desenho fica parado; Atualizar medidas põe na escala certa
function plRascLiga() { PL.rasc = null; var o = {}; plGeo(PL.k, PL.modo).ws.forEach(function (w) { o[w.id] = w.L; }); PL.rasc = o; }
function plTemEst(g) { return !!PL.rasc || g.ws.some(function (w) { return !w.med && plTem(w.w.est); }) && g.ws.some(function (w) { return w.med && plTem(w.w.est) && Math.abs(w.L - w.w.est) > 0.5; }); }
function plAtualiza(quieto) {
  if (!PL.rasc && quieto) return; PL.rasc = null; var g = plGeo(PL.k, PL.modo), k = PL.k, m = PL.modo, ps = plParedes(k, m);
  if (!ps.some(function (w) { return plTem(w.w.est); })) { PL.geo = g; if (!quieto) plDes(); return; }
  var rz = ps.filter(function (w) { return w.med && Number(w.w.est) > 0; }).map(function (w) { return w.L / w.w.est; }).sort(function (a, b) { return a - b; }), e = rz.length ? rz[Math.floor(rz.length / 2)] : 1;
  var fina = function (w) { return w.med || m === 'f' && plTem(w.w.ini); }, l = ps.map(function (w) { var x = fina(w) || !plTem(w.w.est) || !plDono(w.w); return { L: x ? w.L : w.w.est * e, dir: w.dir, fixo: x, w: w }; });
  // canto com ângulo medido muda a direção das paredes seguintes
  g.ws.forEach(function (w, i) { if (i && g.ws[i - 1].ang != null) { var t = plNorm((g.hor ? g.ws[i - 1].ang - 180 : 180 - g.ws[i - 1].ang) - plNorm(l[i].dir - l[i - 1].dir)); for (var q = i; q < l.length; q++) l[q].dir += t; } });
  var fe = !!(plAmb(k).tec || {}).fech, n = fe ? plFechaLens(l) : l.map(function (x) { return Math.round(x.L * 10) / 10; });
  l.forEach(function (x, i) { if (plTem(x.w.w.est) && plDono(x.w.w) && Number(x.w.w.est) !== n[i]) plSet(['par', x.w.id, 'est'], n[i]); });
  PL.geo = plGeo(k, m); if (quieto) return; plDes();
  var fal = PL.geo.ws.filter(function (w) { return !w.med; }).length, R2 = PL.geo;
  aviso(R2.gap ? 'As medidas não fecham: sobram ' + mm(Math.round(R2.gap)) + ' mm. Confira.' : R2.aj > 2 ? 'Cantos ajustados até ' + mm(Math.round(R2.aj * 10) / 10) + '° para fechar. Confira as medidas.' : fal ? 'Na escala. Falta medir ' + fal + '.' : 'Na escala certa.', !!R2.gap || R2.aj > 2, 4000);
}
// ---------------------------------------------------------------- porta, janela e vão
function plAbLado(o) { var g = PL.geo; return 'Da ' + ((plAbRef(o, PL.modo) === 's') === g.hor ? 'esquerda' : 'direita'); }
function plAbPega(x, y) { // dedo em cima da abertura
  var g = PL.geo, r = 22 / PL.v.k, b = null;
  g.ws.forEach(function (w) { var c = Math.cos(w.d), s = Math.sin(w.d), t = (x - w.a[0]) * c + (y - w.a[1]) * s, d = Math.abs(-(x - w.a[0]) * s + (y - w.a[1]) * c); if (d > r) return; plAbs(PL.k, w.id, PL.modo).forEach(function (a) { var p = plPos(a.o, w, PL.modo), f = Math.max(0, p[0] - t, t - p[0] - p[1]); if (f < r * 0.5 && (!b || d + f < b.d)) b = { d: d + f, id: a.id, o: a.o, w: w, t: t }; }); });
  return b;
}
function plAbLinha(o, w, x, y, raio) { // toque na linha do chão da mesma parede → lado
  var c = Math.cos(w.d), s = Math.sin(w.d), t = (x - w.a[0]) * c + (y - w.a[1]) * s, d = Math.abs(-(x - w.a[0]) * s + (y - w.a[1]) * c), p = plPos(o, w, PL.modo);
  if (d > raio || t < -raio || t > w.L + raio || t >= p[0] && t <= p[0] + p[1]) return ''; return t < p[0] ? 's' : 'f';
}
function plAbMexe(c, e, ini) {
  var h = PL.arrAb, b = c.getBoundingClientRect(); if (!PL.arr && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) < 8) return;
  var w = plPar(PL.geo, h.w.id), x = PL.v0.ix(e.clientX - b.left), y = PL.v0.iy(e.clientY - b.top), p = plPos(h.o, w, PL.modo); if (!PL.arr) h.t0 = p[0];
  PL.arr = { id: 'ab', o: h.o, t: Math.max(0, Math.min(w.L - p[1], h.t0 + (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d) - h.t)) };
  c.innerHTML = plSvg(PL.geo, c.clientWidth, c.clientHeight);
}
function plAbSolta() {
  var h = PL.arrAb, a = PL.arr; PL.arrAb = null; PL.arr = null; if (!h || !a) return false;
  if (plN(h.o, 'dist', PL.modo) != null) aviso('A posição está travada pela medida. Limpe a distância para arrastar.', true, 4000); else plSet(['ab', h.id, 't'], Math.round(a.t));
  plDes(); return true;
}
// segurar o dedo na abertura abre as configurações (planta e vista da parede)
function plSegIni(c, e) {
  plSegFim(); if (PL.novoOb || PL.novoPd || PL.novoPin || PL.pinta || PL.refN || PL.novoPt) return;
  var b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, h = PL.ev ? ptAbPega(x, y) : plAbPega(PL.v.ix(x), PL.v.iy(y)); if (!h) return;
  PL.seg = { x: e.clientX, y: e.clientY, t: setTimeout(function () { PL.seg = null; PL.segFoi = true; try { navigator.vibrate(30); } catch (z) {} PL.arr = PL.ar0 = PL.arrAb = null; plAbCfg(h.id); }, 450) };
}
function plSegFim() { if (PL.seg) { clearTimeout(PL.seg.t); PL.seg = null; } var f = PL.segFoi; PL.segFoi = false; return f; }
function ptAbPega(px, py) {
  var v = PL.ve, w = plPar(PL.geo, PL.ev), t = v.it(px), z = v.iz(py), m = PL.modo; if (ptPega(px, py)) return null;
  return plAbs(PL.k, w.id, m).filter(function (x) { var p = plPos(x.o, w, m), j = x.o.tipo === 'janela', pe = j ? plN(x.o, 'peit', m) : 0, al = plN(x.o, 'alt', m); if (pe == null) pe = 1000; if (al == null) al = j ? 1100 : 2100; return t >= p[0] && t <= p[0] + p[1] && z >= pe && z <= pe + al; })[0];
}
function plAbCfg(id) {
  var o = (plAmb(PL.k).ab || {})[id], g = PL.geo, w = o && plPar(g, o.w), m = PL.modo, f = m === 'f', pode = plPode(); if (!w) return;
  var F = function (c) { return f ? 'f' + c : c; }, e = document.createElement('div'), c = [['dist', plAbLado(o)], ['larg', 'Largura'], ['alt', 'Altura']].concat(o.tipo === 'janela' ? [['peit', 'Peitoril (do chão)']] : []), esq = g.hor ? 's' : 'f', dirr = g.hor ? 'f' : 's', rf = plAbRef(o, m), p = plPos(o, w, m);
  PL.sel = ['ab', id]; PL.campo = 0; PL.txt = ''; if ($('#pl-fo')) $('#pl-fo').remove();
  var x0 = ptLado(p[0], w, g), x1 = ptLado(p[0] + p[1], w, g), a = Math.min(x0, x1) / w.L * 300, z = Math.max(x0, x1) / w.L * 300, ladoE = rf === esq;
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0007;display:flex;align-items:flex-end';
  e.innerHTML = '<div style="background:#fff;width:100%;max-height:88%;overflow:auto;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">' + { porta: 'Porta', janela: 'Janela', vao: 'Vão' }[o.tipo] + ' · parede ' + w.nome + (f ? ' · fina' : '') + '</b><button class="pl-b" data-c="x">✕</button></div>' +
    (pode && plDono(o) ? '<div class="pl-l" style="margin-top:8px">' + ['porta', 'janela', 'vao'].map(function (t) { return '<button class="pl-b' + (o.tipo === t ? ' on' : '') + '" data-t="' + t + '">' + { porta: 'Porta', janela: 'Janela', vao: 'Vão' }[t] + '</button>'; }).join('') + '</div>' : '') +
    '<svg viewBox="-12 -2 324 62" style="width:100%;display:block;touch-action:manipulation"><rect x="0" y="8" width="300" height="34" fill="#f6f8fa" stroke="#94a3b8"/><rect x="' + a + '" y="' + (o.tipo === 'janela' ? 14 : 12) + '" width="' + (z - a) + '" height="' + (o.tipo === 'janela' ? 14 : 30) + '" fill="#ede9fe" stroke="#7c3aed"/>' +
    [[0, a, esq], [z, 300, dirr]].map(function (q) { var on = rf === q[2]; return '<g data-r="' + q[2] + '"><rect x="' + q[0] + '" y="26" width="' + Math.max(0, q[1] - q[0]) + '" height="32" fill="transparent"/><line x1="' + q[0] + '" y1="42" x2="' + q[1] + '" y2="42" stroke="' + (on ? '#db2777' : '#f9a8d4') + '" stroke-width="5"/><text x="' + (q[0] + q[1]) / 2 + '" y="55" text-anchor="middle" font-size="11" font-weight="700" fill="' + (on ? '#db2777' : '#8c959f') + '">' + (on && plN(o, 'dist', m) != null ? '' : '≈') + mm(Math.round((q[1] - q[0]) / 300 * w.L)) + '</text></g>'; }).join('') + '</svg>' +
    '<div class="pl-l" style="margin:6px 0">' + [[esq, '← Da esquerda'], [dirr, 'Da direita →']].map(function (q) { return '<button class="pl-b' + (rf === q[0] ? ' on' : '') + '" style="flex:1" data-r="' + q[0] + '"' + (pode ? '' : ' disabled') + '>' + q[1] + '</button>'; }).join('') + (pode ? '<button class="pl-b" data-c="meio">Centralizar</button>' : '') + '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + c.map(function (q) { var v = o[F(q[0])]; return '<label style="font-size:12px;color:var(--cz)">' + q[1] + (f && plTem(o[q[0]]) ? ' · inicial ' + mm(o[q[0]]) : '') + '<input inputmode="decimal" data-v="' + q[0] + '" value="' + (plTem(v) ? mm(v) : '') + '"' + (pode ? '' : ' disabled') + ' style="width:100%;box-sizing:border-box;font-size:20px;padding:9px;border:1px solid var(--bd);border-radius:10px"></label>'; }).join('') + '</div>' +
    '<div class="pl-l" style="margin-top:12px">' + (pode ? '<button class="pl-b x" data-c="apaga">Apagar</button>' : '') + '<button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div></div>';
  document.body.appendChild(e);
  var grava = function () { var ok = true; [].forEach.call(e.querySelectorAll('[data-v]'), function (i) { var n = F(i.dataset.v), t = i.value.trim(), v = t === '' ? null : dsMm(t); if (v != null && (!(v >= 0) || v > 100000 || (i.dataset.v === 'larg' || i.dataset.v === 'alt') && !(v > 0))) { aviso('Valor inválido.', true); i.focus(); ok = false; return; } if (pode && (v == null ? plTem(o[n]) : Number(o[n]) !== v || !plTem(o[n]))) plSet(['ab', id, n], v); }); PL.geo = plGeo(PL.k, PL.modo); return ok; };
  e.onclick = function (ev) {
    var x = ev.target.closest('[data-c],[data-t],[data-r]'); if (ev.target === e) x = { dataset: { c: 'ok' } }; if (!x) return; var d = x.dataset;
    if (d.c === 'x') { e.remove(); plDes(); return; }
    if (!pode) { if (d.c === 'ok') { e.remove(); plDes(); } return; }
    if (d.c === 'apaga') { if (confirm('Apagar?')) { plSet(['ab', id, f && !o.fonly ? 'foff' : 'apagado'], true); PL.sel = null; e.remove(); plDes(); } return; }
    if (!grava()) return;
    if (d.t) plSet(['ab', id, 'tipo'], d.t);
    else if (d.r) plAbRefPoe(id, d.r);
    else if (d.c === 'meio') plSet(['ab', id, F('dist')], Math.max(0, Math.round((w.L - plPos(o, w, m)[1]) * 5) / 10));
    if (d.c === 'ok') { e.remove(); plDes(); return; }
    plDes(); plAbCfg(id); if (d.r) { var i = $('#pl-fo [data-v=dist]'); i.focus(); i.select(); }
  };
}