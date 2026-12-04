// Studio Mob - planta (03/12): desenhar com o dedo + atualizar medidas, e porta/janela (segurar = configurar, tocar na linha = medir daquele lado).
// ---------------------------------------------------------------- desenhar com o dedo
function plMao(liga) { if (liga && plParedes(PL.k, PL.modo).length && !confirm('Desenhar de novo com o dedo? As paredes de agora saem (dá para voltar no ↶).')) return; PL.mao = liga ? { p: [] } : null; PL.sel = null; PL.txt = ''; }
// planta vazia: arrastar o dedo já desenha, sem tocar em botão
function plMaoAuto() { return plPode() && !PL.ev && !PL.novoOb && !PL.novoPd && !PL.novoPin && !PL.pinta && !PL.refN && !PL.novoPt && !plParedes(PL.k, PL.modo).length; }
function plMaoXY(c, e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function plMaoBaixa(c, e) { if (PL.mao.id != null && PL.mao.p.length) return; PL.mao.id = e.pointerId; PL.mao.p = [plMaoXY(c, e)]; var o = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); o.id = 'pl-mt'; o.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;background:#f6f8fa'; o.style.display = 'none'; if ($('#pl-mt')) $('#pl-mt').remove(); c.appendChild(o); // o que o dedo tocou não sai da tela (senão o celular para de mandar o movimento)
  try { c.setPointerCapture(e.pointerId); } catch (x) {} }
function plMaoMexe(c, e) {
  var l = PL.mao.p; if (!l.length || e.pointerId !== PL.mao.id) return; var q = plMaoXY(c, e), u = l[l.length - 1]; if (Math.hypot(q[0] - u[0], q[1] - u[1]) < 3) return; l.push(q);
  var s = $('#pl-mt'); if (s) s.style.display = ''; if (s) s.innerHTML = '<polyline points="' + l.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#7c3aed" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + l[0][0] + '" cy="' + l[0][1] + '" r="9" fill="#16a34a"/>';
}
function plMaoSobe(c, e) {
  if (PL.mao.id != null && e.pointerId !== PL.mao.id) return; if ($('#pl-mt')) $('#pl-mt').remove();
  if (PL.mao.auto && cBB(PL.mao.p).slice(2).every(function (v, i) { return v - cBB(PL.mao.p)[i] < 15; })) { PL.mao = null; return; }
  var l = PL.mao.p.map(function (p) { return [p[0], -p[1]]; }), r = plMaoParedes(l); PL.mao.p = []; PL.mao.id = null;
  if (!r) { if (PL.mao.auto) PL.mao = null; aviso('Desenhe um traço maior, de canto a canto.', true, 4000); plDes(); return; }
  var f = PL.modo === 'f', ids = [];
  plParedes(PL.k, PL.modo).forEach(function (w) { plSet(['par', w.id, f && !w.w.fonly ? 'foff' : 'apagado'], true); }); // redesenho
  r.ws.forEach(function (w, i) { var id = dsId('w' + i); ids.push(id); if (f) plSet(['par', id, 'fonly'], true); plSet(['par', id, 'dir'], w.dir); plSet(['par', id, 'ord'], (i + 1) * 1000); plSet(['par', id, 'est'], w.L); });
  plSet(['tec', 'fech'], !!r.fech);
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
  plSegFim(); if (PL.novaDg || PL.novoOb || PL.novoPd || PL.novoPin || PL.pinta || PL.refN || PL.novoPt) return;
  var b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, hp = PL.ev && !PL.refN ? ptPega(x, y) : null, h = hp || (PL.ev ? ptAbPega(x, y) : plAbPega(PL.v.ix(x), PL.v.iy(y))), hq = PL.ev ? null : plObToca(PL.v.ix(x), PL.v.iy(y)); if (hq && hq.o.tipo !== 'ponto') hq = null; if (hq) h = hq; if (!h) return;
  PL.seg = { x: e.clientX, y: e.clientY, t: setTimeout(function () { PL.seg = null; PL.segFoi = true; try { navigator.vibrate(30); } catch (z) {} PL.arr = PL.ar0 = PL.arrAb = null; if (hp) ptCfg(h.id); else if (hq) plPisoCfg(h.id); else plAbCfg(h.id); }, 450) };
}
function plSegFim() { if (PL.seg) { clearTimeout(PL.seg.t); PL.seg = null; } var f = PL.segFoi; PL.segFoi = false; return f; }
function ptAbPega(px, py) {
  var v = PL.ve, w = plPar(PL.geo, PL.ev), t = v.it(px), z = v.iz(py), m = PL.modo; if (ptPega(px, py)) return null;
  return plAbs(PL.k, w.id, m).filter(function (x) { var p = plPos(x.o, w, m), j = plJan(x.o), pe = j ? plN(x.o, 'peit', m) : 0, al = plN(x.o, 'alt', m); if (pe == null) pe = 1000; if (al == null) al = j ? 1100 : 2100; return t >= p[0] && t <= p[0] + p[1] && z >= pe && z <= pe + al; })[0];
}
function plAbCfg(id) {
  var o = (plAmb(PL.k).ab || {})[id], g = PL.geo, w = o && plPar(g, o.w), m = PL.modo, f = m === 'f', pode = plPode(); if (!w) return;
  var F = function (c) { return f ? 'f' + c : c; }, e = document.createElement('div'), c = [['dist', plAbLado(o)], ['larg', 'Largura'], ['alt', 'Altura']].concat(plJan(o) ? [['peit', 'Peitoril (do chão)']] : []), esq = g.hor ? 's' : 'f', dirr = g.hor ? 'f' : 's', rf = plAbRef(o, m), p = plPos(o, w, m);
  PL.sel = ['ab', id]; PL.campo = 0; PL.txt = ''; if ($('#pl-fo')) $('#pl-fo').remove();
  var x0 = ptLado(p[0], w, g), x1 = ptLado(p[0] + p[1], w, g), a = Math.min(x0, x1) / w.L * 300, z = Math.max(x0, x1) / w.L * 300, ladoE = rf === esq;
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0007;display:flex;align-items:flex-end';
  e.innerHTML = '<div style="background:#fff;width:100%;max-height:88%;overflow:auto;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">' + PLA[o.tipo] + ' · parede ' + w.nome + (f ? ' · fina' : '') + '</b><button class="pl-b" data-c="x">✕</button></div>' +
    (pode && plDono(o) ? '<div class="pl-l" style="margin-top:8px">' + ['porta', 'janela', 'vao', 'vazado'].map(function (t) { return '<button class="pl-b' + (o.tipo === t ? ' on' : '') + '" data-t="' + t + '">' + PLA[t] + '</button>'; }).join('') + '</div>' : '') +
    '<svg viewBox="-12 -2 324 62" style="width:100%;display:block;touch-action:manipulation"><rect x="0" y="8" width="300" height="34" fill="#f6f8fa" stroke="#94a3b8"/><rect x="' + a + '" y="' + (plJan(o) ? 14 : 12) + '" width="' + (z - a) + '" height="' + (plJan(o) ? 14 : 30) + '" fill="#ede9fe" stroke="#7c3aed"/>' +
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
// ---------------------------------------------------------------- pontos: vários de uma vez, lado da medida e configurar (03/12)
function ptTam(M) { return ' <small style="opacity:.7">' + (M[3] ? mm(M[2]) + '×' + mm(M[3]) : 'Ø ' + mm(M[2])) + '</small>'; }
function plNPos() { var n = (PL.nPos || []).length; return n ? ' · <b>' + n + (n > 1 ? ' colocados' : ' colocado') + '</b>' : ''; }
function plNBot() { return (PL.nPos || []).length ? '<button class="pl-b" data-pb="desfPos">Tirar o último</button>' : ''; }
function plPisoEscolha() {
  var n = PL.novoOb, gr = function (l) { return Object.keys(PTP).filter(function (i) { return PTP[i][4] === l; }).map(function (i) { var c = PTC[PTP[i][1]][1]; return '<button class="pl-b" data-pb="ptp_' + i + '" style="border-color:' + c + ';color:' + c + '">' + PTP[i][0] + ptTam(PTP[i]) + '</button>'; }).join(''); };
  if (n.indexOf('ponto?') === 0) return '<div style="max-height:45vh;overflow:auto"><div class="pl-i"><b>' + (n.slice(6) === 't' ? 'Teto' : 'Piso') + '</b></div><div class="pl-l" style="flex-wrap:wrap">' + gr(n.slice(6) === 't' ? 't' : 'p') + '</div></div><div class="pl-l"><button class="pl-b" data-pb="semOb">Cancelar</button></div>';
  return '<div class="pl-i"><b>' + PTP[n.slice(6)][0] + '</b> · toque em cada lugar onde tem um' + plNPos() + '</div><div class="pl-l">' + plNBot() + '<button class="pl-b" data-pb="piso' + PTP[n.slice(6)][4] + '">Outro ponto</button><button class="pl-b on" data-pb="semOb">Pronto</button></div>';
}
// troca o lado sem tirar o ponto do lugar
function ptLadoPoe(id, r) {
  var o = plAmb(PL.k).pt[id], m = PL.modo, f = m === 'f', p = ptPos(PL.k, m, PL.geo, id), C = f && !o.fonly ? 'fr' : 'r', D = f ? 'fd' : 'd'; if (!p) return;
  if (p.ref !== r) {
    var tinha = plTem(o[D]), v = tinha && p.rt != null && p.w.med ? Math.round((r === 'f' ? p.w.L - p.t : p.t) * 10) / 10 : null;
    if (plDono(o)) plSet(['pt', id, 't'], Math.round(p.t)); if (tinha) plSet(['pt', id, D], v != null && v >= 0 ? v : null); plSet(['pt', id, C], r);
  }
  PL.campo = 0; PL.txt = ''; plDes();
}
function ptRvPoe(id, r) {
  var o = plAmb(PL.k).pt[id], m = PL.modo, f = m === 'f', p = ptPos(PL.k, m, PL.geo, id), C = f && !o.fonly ? 'frv' : 'rv', D = f ? 'fz' : 'z'; if (!p) return;
  if (ptRv(o, m) !== r) {
    var tinha = plTem(o[D]), pd = plPd(PL.k, m).some(function (x) { return x.v > 0; }), v = tinha && pd ? Math.round((r === 't' ? p.h - p.y : p.y) * 10) / 10 : null;
    if (plDono(o)) plSet(['pt', id, 'y'], Math.round(p.y)); if (tinha) plSet(['pt', id, D], v != null && v >= 0 ? v : null); plSet(['pt', id, C], r);
  }
  PL.campo = 1; PL.txt = ''; plDes();
}
// ponto do piso/teto: tocar na parede = medir dela (troca a referência da mesma direção)
function plPisoRef(id, w) {
  var o = plAmb(PL.k).ob[id], g = PL.geo, m = PL.modo, f = m === 'f', r = plOb(id, o, m, g), par = function (q) { var z = plPar(g, plRef(o, q, m)); return z && Math.abs(Math.sin(z.d - w.d)) < 0.5; }, q = par(1) ? 1 : par(2) ? 2 : plRef(o, 1, m) ? 2 : 1, D = (f ? 'fd' : 'd') + q, C = (f && !o.fonly ? 'fr' : 'r') + q;
  if (plRef(o, q, m) !== w.id) {
    var tinha = plTem(o[D]), n = plDentro(w, g), v = Math.round((n[0] * (r.c[0] - w.a[0]) + n[1] * (r.c[1] - w.a[1])) * 10) / 10;
    if (plDono(o)) { plSet(['ob', id, 'x'], Math.round(r.c[0])); plSet(['ob', id, 'y'], Math.round(r.c[1])); }
    if (tinha) plSet(['ob', id, D], r.travas === 2 && v >= 0 ? v : null); plSet(['ob', id, C], w.id);
  }
  PL.campo = Math.max(0, plCampos().findIndex(function (c) { return c[1][2] === D; })); PL.txt = ''; plDes();
}
// ---------------------------------------------------------------- 03/12 piso e teto: vista própria (PL.ca = 'p' | 't'), igual à da parede
function plCaDe(o) { return o.tipo === 'ponto' ? (PTP[o.mod] || PTP.pret)[4] : o.tipo === 'viga' || o.tipo === 'rebaixo' ? 't' : o.tipo === 'mureta' ? 'p' : ''; }
function plCaVe(o) { var c = plCaDe(o); return !PL.ca || !c || c === PL.ca; }
function plCaNome(o) { return (o.nome ? o.nome + ' · ' : '') + (PTP[o.mod] || PTP.pret)[0]; }
function pl3dOc() { var v = PL.oc3 || {}; return { w: v.w && !PL.refN && !PL.pinta, p: v.p, t: v.t }; } // para tocar na referência as paredes voltam
function plCaAbre(c) { if (PL.d3) { pl3dFecha(); PL.volta3 = true; } PL.ev = null; PL.ca = c; PL.sel = null; PL.campo = 0; PL.txt = ''; PL.novoOb = PL.novoPt = PL.pinta = PL.troca = ''; PL.refN = 0; PL.novaDg = null; PL.novoPin = PL.novoPd = PL.mais = false; plDes(); }
function plCaPts() { var m = PL.modo; return plObs(PL.k, m, PL.geo).filter(function (r) { return r.tipo === 'ponto' && plCaDe(r.o) === PL.ca; }); }
function plCaFalta(r) { return [1, 2].some(function (q) { return plDist(r.o, q, PL.modo) == null; }); }
function plCaPainel(B, pode) {
  var t = PL.ca === 't', l = plCaPts(), fa = l.filter(plCaFalta).length;
  B('cax', PL.volta3 ? '‹ 3D' : '‹ Planta'); B('fotos', 'Fotos (' + plFotosL('par', t ? 'teto' : 'piso').length + ')', 'on');
  if (pode) { B('piso' + PL.ca, '+ Ponto', 'on'); if (t) { B('ob_viga', '+ Viga'); B('ob_rebaixo', '+ Rebaixe'); } else { B('ob_coluna', '+ Coluna'); B('ob_mureta', '+ Mureta'); } }
  B('calista', 'Lista'); if (dsPodeTec()) B('nota', '+ Anotação');
  return l.length ? l.length + (l.length > 1 ? ' pontos' : ' ponto') + (fa ? ' · falta medir ' + fa : ' · todos medidos') : (t ? 'Teto' : 'Piso') + ' · nenhum ponto';
}
function plCaLista() {
  var e = document.createElement('div'); e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--fd);overflow:auto;padding:14px';
  e.innerHTML = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b style="flex:1;font-size:17px">Pontos do ' + (PL.ca === 't' ? 'teto' : 'piso') + '</b><button class="pl-b" id="pf-x">✕ Fechar</button></div>' + (plCaPts().map(function (r) { return '<div class="box" data-pi="' + r.id + '" style="padding:10px;margin-bottom:8px;border-left:5px solid ' + PTC[r.mod[1]][1] + '"><b>' + esc(plCaNome(r.o)) + '</b><br>' + [1, 2].map(function (q) { var R = plPar(PL.geo, plRef(r.o, q, PL.modo)), d = plDist(r.o, q, PL.modo); return R ? 'da ' + R.nome + ' ' + (d == null ? '—' : mm(d)) : ''; }).filter(Boolean).join(' · ') + ' · ' + (r.red ? 'Ø ' + mm(r.larg) : mm(r.larg) + ' × ' + mm(r.prof)) + '</div>'; }).join('') || '<div class="vazio">Nenhum ponto.</div>');
  document.body.appendChild(e); e.querySelector('#pf-x').onclick = function () { e.remove(); };
  [].forEach.call(e.querySelectorAll('[data-pi]'), function (b) { b.onclick = function () { e.remove(); PL.sel = ['ob', b.dataset.pi]; PL.campo = 0; PL.txt = ''; plDes(); }; });
}
function plGeom(id, v) { var o = plAmb(PL.k).ob[id]; plSet(['ob', id, 'geom'], v); if (v === 'red') ['prof', 'fprof'].forEach(function (c) { if (plTem(o[c])) plSet(['ob', id, c], null); }); PL.campo = 0; PL.txt = ''; }
function plPisoIgual(id) { // cópia ao lado: mesmo modelo, tamanho e referências; falta medir
  var o = plAmb(PL.k).ob[id], m = PL.modo, f = m === 'f', r = plOb(id, o, m, PL.geo), n = dsId('o'), da = Math.max(150, r.larg * 1.5), u = r.u, x = r.c[0] + u[0] * da, y = r.c[1] + u[1] * da;
  if (PL.geo.fech && !dentro(PL.geo.ps.slice(0, -1), x, y)) { x = r.c[0] - u[0] * da; y = r.c[1] - u[1] * da; }
  if (f) plSet(['ob', n, 'fonly'], true);
  plSet(['ob', n, 'tipo'], 'ponto'); plSet(['ob', n, 'w'], r.w.id); plSet(['ob', n, 'mod'], o.mod); if (o.geom) plSet(['ob', n, 'geom'], o.geom); plSet(['ob', n, 'x'], Math.round(x)); plSet(['ob', n, 'y'], Math.round(y));
  [1, 2].forEach(function (q) { var v = plRef(o, q, m); if (v) plSet(['ob', n, 'r' + q], v); });
  ['larg', 'prof'].forEach(function (c) { var v = plN(o, c, m); if (v != null) plSet(['ob', n, f ? 'f' + c : c], v); });
  PL.sel = ['ob', n]; PL.campo = 0; PL.txt = '';
}
// ---------------------------------------------------------------- 03/12 lista do que falta medir (toca e vai ao item)
function plFaltas() {
  var k = PL.k, m = PL.modo, g = PL.geo, a = plAmb(k), l = [], d = [], sel = PL.sel, ca = PL.ca, ev = PL.ev; PL.ca = ''; PL.ev = null;
  var falta = function (s) { PL.sel = s; return plCampos().filter(function (c) { return !plTem(c[2]) && c[4] == null && !/vazio/.test(c[0]); }).map(function (c) { return c[0]; }); };
  if (!g.fech) l.push({ t: 'Planta aberta', x: 'feche o contorno' }); else if (g.gap) l.push({ t: 'A planta não fecha', x: 'faltam ' + mm(g.gap) + ' mm' }); if (plDgAviso(g)) l.push({ t: 'Diagonal', x: plDgAviso(g) });
  g.ws.forEach(function (w) { if (!w.med) l.push({ t: 'Parede ' + w.nome, x: 'comprimento', s: ['par', w.id] }); });
  if (!plPd(k, m).some(function (p) { return p.med; })) l.push({ t: 'Pé-direito', x: 'nenhuma altura medida', s: null });
  plPd(k, m).forEach(function (p) { if (p.id !== 'geral' && !p.med) l.push({ t: 'Altura no ponto', x: 'pé-direito', s: ['pd', p.id] }); });
  g.ws.forEach(function (w) { plAbs(k, w.id, m).forEach(function (q) { var f = falta(['ab', q.id]); if (f.length) l.push({ t: PLA[q.o.tipo] + ' · parede ' + w.nome, x: f.join(', '), s: ['ab', q.id] }); }); });
  plObs(k, m, g).forEach(function (r) { var f = falta(['ob', r.id]); if (f.length) l.push({ t: r.tipo === 'ponto' ? plCaNome(r.o) + ' · ' + (r.teto ? 'teto' : 'piso') : plObN(r.o), x: f.join(', '), s: ['ob', r.id], ca: r.tipo === 'ponto' ? plCaDe(r.o) : '' }); });
  ptTodos(k, m, g).forEach(function (p) { var f = falta(['pt', p.id]); if (f.length) l.push({ t: ptNome(p.o) + ' · parede ' + p.w.nome, x: f.join(', '), s: ['pt', p.id], ev: p.w.id }); });
  if (g.fech && g.ws.length > 3 && !(g.dg || []).length && g.ws.some(function (w) { return w.ang == null; })) d.push({ t: 'Nenhuma diagonal medida', x: 'confirma o esquadro', b: 'dg' });
  g.ws.forEach(function (w) { if (!plFotosL('par', w.id).length) d.push({ t: 'Parede ' + w.nome, x: 'sem foto', fo: w.id }); });
  PL.sel = sel; PL.ca = ca; PL.ev = ev; return { n: l.length, l: l, d: d };
}
function plFaltasTela() {
  var q = plFaltas(), tudo = q.l.concat(q.d), e = document.createElement('div'), li = function (x, i) { return '<div class="box" data-fx="' + i + '" style="padding:10px;margin-bottom:8px;border-left:5px solid ' + (i < q.n ? '#d97706' : '#94a3b8') + '"><b>' + esc(x.t) + '</b><br>' + esc(x.x) + '</div>'; };
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--fd);overflow:auto;padding:14px';
  e.innerHTML = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b style="flex:1;font-size:17px">Falta medir · ' + (PL.modo === 'f' ? 'fina' : 'inicial') + '</b><button class="pl-b" id="pf-x">✕ Fechar</button></div>' + (q.l.map(li).join('') || '<div class="vazio">Tudo medido.</div>') + (q.d.length ? '<div class="cli-g">Conferir</div>' + q.d.map(function (x, i) { return li(x, q.n + i); }).join('') : '');
  document.body.appendChild(e); e.querySelector('#pf-x').onclick = function () { e.remove(); };
  [].forEach.call(e.querySelectorAll('[data-fx]'), function (b) { b.onclick = function () {
    var x = tudo[Number(b.dataset.fx)]; e.remove(); if (x.fo) { plFotos('par', x.fo); return; } PL.volta3 = false; if (PL.d3) pl3dFecha();
    if (x.ev) ptAbre(x.ev); else plCaAbre(x.ca || ''); PL.volta3 = false; if (x.b === 'dg') { if (!plPode()) { plDes(); return; } PL.novaDg = []; } PL.sel = x.s || null; PL.campo = 0; PL.txt = ''; if (PL.sel) PL.campo = Math.max(0, plCampos().findIndex(function (c) { return !plTem(c[2]) && c[4] == null; })); plDes();
  }; });
}
// segurar o ponto do piso/teto: tudo numa tela
function plPisoCfg(id) {
  var m = PL.modo, f = m === 'f', g = PL.geo, o = (plAmb(PL.k).ob || {})[id], r = o && plOb(id, o, m, g), pode = plPode(), e = document.createElement('div'); if (!r) return;
  PL.sel = ['ob', id]; PL.campo = 0; PL.txt = ''; var cs = plCampos(); if ($('#pl-fo')) $('#pl-fo').remove();
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0007;display:flex;align-items:flex-end';
  e.innerHTML = '<div style="background:#fff;width:100%;max-height:92%;overflow:auto;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">' + esc(plCaNome(o)) + ' · ' + (r.teto ? 'teto' : 'piso') + (f ? ' · fina' : '') + '</b><button class="pl-b" data-c="x">✕</button></div><div class="pl-i" style="padding-top:4px">Medidas até o centro do ponto · medir da parede:</div>' +
    (pode && plDono(o) ? '<div class="pl-l" style="margin:6px 0">' + [['red', 'Redondo'], ['ret', 'Retangular']].map(function (z) { return '<button class="pl-b' + ((z[0] === 'red') === plRed(o) ? ' on' : '') + '" style="flex:1" data-g="' + z[0] + '">' + z[1] + '</button>'; }).join('') + '</div>' : '') +
    '<div class="pl-l" style="flex-wrap:wrap;margin:6px 0">' + g.ws.map(function (w) { return '<button class="pl-b' + (plRef(o, 1, m) === w.id || plRef(o, 2, m) === w.id ? ' on' : '') + '" data-r="' + w.id + '"' + (pode ? '' : ' disabled') + '>' + w.nome + '</button>'; }).join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + cs.map(function (q) { var n = q[1][2], v = o[n]; return '<label style="font-size:12px;color:var(--cz)">' + q[0] + (f && plTem(o[n.slice(1)]) ? ' · inicial ' + mm(o[n.slice(1)]) : '') + '<input inputmode="decimal" data-v="' + n + '" value="' + (plTem(v) ? mm(v) : '') + '" placeholder="' + (q[4] != null ? mm(q[4]) : '') + '"' + (pode ? '' : ' disabled') + ' style="width:100%;box-sizing:border-box;font-size:20px;padding:9px;border:1px solid var(--bd);border-radius:10px"></label>'; }).join('') + '</div>' +
    '<div class="pl-l" style="margin-top:12px">' + (pode ? '<button class="pl-b x" data-c="apaga">Apagar</button>' : '') + '<button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div></div>';
  document.body.appendChild(e);
  var grava = function () { var ok = true; [].forEach.call(e.querySelectorAll('[data-v]'), function (i) { var n = i.dataset.v, t = i.value.trim(), v = t === '' ? null : dsMm(t); if (v != null && (!(v >= 0) || v > 100000 || /(larg|prof)$/.test(n) && !(v > 0))) { aviso('Valor inválido.', true); i.focus(); ok = false; return; } if (ok && (v == null ? plTem(o[n]) : Number(o[n]) !== v || !plTem(o[n]))) plSet(['ob', id, n], v); }); PL.geo = plGeo(PL.k, m); return ok; };
  e.onclick = function (ev) {
    var q = ev.target.closest('[data-c],[data-r],[data-g]'); if (ev.target === e) q = { dataset: { c: 'ok' } }; if (!q) return; var d = q.dataset;
    if (d.c === 'x') { e.remove(); plDes(); return; }
    if (!pode) { if (d.c === 'ok') { e.remove(); plDes(); } return; }
    if (d.c === 'apaga') { if (confirm('Apagar?')) { plSet(['ob', id, f && !o.fonly ? 'foff' : 'apagado'], true); PL.sel = null; e.remove(); plDes(); } return; }
    if (!grava()) return;
    if (d.c === 'ok') { e.remove(); plDes(); return; }
    if (d.g) { if ((d.g === 'red') !== plRed(o)) plGeom(id, d.g); plDes(); plPisoCfg(id); return; }
    plPisoRef(id, plPar(g, d.r)); var cp = plCampos()[PL.campo]; plPisoCfg(id); var i = cp && $('#pl-fo [data-v="' + cp[1][2] + '"]'); if (i) { i.focus(); i.select(); }
  };
}
// segurar o ponto: tudo numa tela
function ptCfg(id) {
  var k = PL.k, m = PL.modo, f = m === 'f', g = PL.geo, o = (plAmb(k).pt || {})[id], p = o && ptPos(k, m, g, id), pode = plPode(); if (!p) return;
  var w = p.w, F = function (c) { return f ? 'f' + c : c; }, esq = g.hor ? 's' : 'f', dir = g.hor ? 'f' : 's', rv = ptRv(o, m), hm = Math.max(ptH(k, m, w, 0), ptH(k, m, w, w.L)), e = document.createElement('div'); PL.sel = ['pt', id]; PL.campo = 0; PL.txt = '';
  var cs = ptCampos(), H = Math.min(150, 300 * hm / w.L), kx = 300 / w.L, ky = H / hm, x = ptLado(p.t, w, g) * kx, y = H - p.y * ky, lado = function (r, x1, y1, x2, y2, on) { return '<line data-r="' + r + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (on ? '#db2777' : '#f9a8d4') + '" stroke-width="6"/>'; };
  if ($('#pl-fo')) $('#pl-fo').remove();
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0007;display:flex;align-items:flex-end';
  e.innerHTML = '<div style="background:#fff;width:100%;max-height:92%;overflow:auto;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))"><div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">' + esc(ptNome(o)) + ' · parede ' + w.nome + (f ? ' · fina' : '') + '</b><button class="pl-b" data-c="x">✕</button></div><div class="pl-i" style="padding-top:4px">Medidas até o centro do ponto</div>' +
    '<svg viewBox="-8 -8 316 ' + (H + 16) + '" style="width:100%;max-height:26vh;display:block"><rect width="300" height="' + H + '" fill="#f6f8fa"/>' + lado(esq, 0, 0, 0, H, p.ref === esq) + lado(dir, 300, 0, 300, H, p.ref === dir) + lado('t', 0, 0, 300, 0, rv === 't') + lado('p', 0, H, 300, H, rv === 'p') + (p.ref === 's' || p.ref === 'f' ? '<line x1="' + (p.ref === esq ? 0 : 300) + '" y1="' + y + '" x2="' + x + '" y2="' + y + '" stroke="#db2777" stroke-dasharray="3 3"/>' : '') + '<line x1="' + x + '" y1="' + (rv === 't' ? 0 : H) + '" x2="' + x + '" y2="' + y + '" stroke="#db2777" stroke-dasharray="3 3"/><circle cx="' + x + '" cy="' + y + '" r="5" fill="' + ptCor(o) + '"/></svg>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0">' + [[esq, '← Da esquerda', p.ref === esq], [dir, 'Da direita →', p.ref === dir], ['p', '↑ Do piso', rv === 'p'], ['t', '↓ Do teto', rv === 't']].map(function (q) { return '<button class="pl-b' + (q[2] ? ' on' : '') + '" data-r="' + q[0] + '"' + (pode ? '' : ' disabled') + '>' + q[1] + '</button>'; }).join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + cs.map(function (q) { var n = q[1][2], v = o[n]; return '<label style="font-size:12px;color:var(--cz)">' + q[0] + (f && plTem(o[n.slice(1)]) ? ' · inicial ' + mm(o[n.slice(1)]) : '') + '<input inputmode="decimal" data-v="' + n + '" value="' + (plTem(v) ? mm(v) : '') + '" placeholder="' + (q[4] != null ? mm(q[4]) : '') + '"' + (pode ? '' : ' disabled') + ' style="width:100%;box-sizing:border-box;font-size:20px;padding:9px;border:1px solid var(--bd);border-radius:10px"></label>'; }).join('') + '</div>' +
    '<div class="pl-l" style="margin-top:12px">' + (pode ? '<button class="pl-b x" data-c="apaga">Apagar</button>' : '') + '<button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div></div>';
  document.body.appendChild(e);
  var grava = function () { var ok = true; [].forEach.call(e.querySelectorAll('[data-v]'), function (i) { var n = i.dataset.v, t = i.value.trim(), v = t === '' ? null : dsMm(t); if (v != null && (!(v >= 0) || v > 100000 || /(larg|alt)$/.test(n) && !(v > 0))) { aviso('Valor inválido.', true); i.focus(); ok = false; return; } if (ok && pode && (v == null ? plTem(o[n]) : Number(o[n]) !== v || !plTem(o[n]))) plSet(['pt', id, n], v); }); PL.geo = plGeo(k, m); return ok; };
  e.onclick = function (ev) {
    var q = ev.target.closest('[data-c],[data-r]'); if (ev.target === e) q = { dataset: { c: 'ok' } }; if (!q) return; var d = q.dataset;
    if (d.c === 'x') { e.remove(); plDes(); return; }
    if (!pode) { if (d.c === 'ok') { e.remove(); plDes(); } return; }
    if (d.c === 'apaga') { if (confirm('Apagar?')) { plSet(['pt', id, f && !o.fonly ? 'foff' : 'apagado'], true); PL.sel = null; e.remove(); plDes(); } return; }
    if (!grava()) return;
    if (d.c === 'ok') { e.remove(); plDes(); return; }
    (d.r === 'p' || d.r === 't' ? ptRvPoe : ptLadoPoe)(id, d.r); ptCfg(id); var i = $('#pl-fo [data-v="' + F(d.r === 'p' || d.r === 't' ? 'z' : 'd') + '"]'); i.focus(); i.select();
  };
}
// ---------------------------------------------------------------- anotação presa num ponto (pin tipo 'nota'): linha até o texto; dx,dy = onde o texto fica (mm)
function plNotaSvg(p, x, y, k) {
  var l = String(p.o.nome || '').split('\n').slice(0, 4).map(function (s) { return s.length > 28 ? s.slice(0, 27) + '…' : s; }), W = Math.max.apply(0, l.map(function (s) { return s.length; })) * 6.4 + 14, H = l.length * 15 + 8, A = PL.arrN && PL.arrN.id === p.id ? PL.arrN : null, tx = A ? A.x : x + (plTem(p.o.dx) ? p.o.dx * k : 26), ty = A ? A.y : y - (plTem(p.o.dy) ? p.o.dy * k : 30);
  PL.nt = PL.nt || {}; PL.nt[p.id] = { x: tx, y: ty - H / 2, W: W, H: H, ax: x, ay: y, k: k, ev: PL.ev || '' };
  return '<line x1="' + x + '" y1="' + y + '" x2="' + tx + '" y2="' + ty + '" stroke="#1d4ed8" stroke-width="1.5"/><circle cx="' + x + '" cy="' + y + '" r="4" fill="#1d4ed8"/><rect x="' + tx + '" y="' + (ty - H / 2) + '" width="' + W + '" height="' + H + '" rx="5" fill="#fff" stroke="#1d4ed8"/>' + l.map(function (s, i) { return '<text x="' + (tx + 7) + '" y="' + (ty - H / 2 + 16 + i * 15) + '" font-size="12" fill="#1d4ed8" font-weight="600">' + esc(s) + '</text>'; }).join('');
}
function plNotaPega(px, py) { var a = plAmb(PL.k).pin || {}; if (!PL.nt) return null; return Object.keys(PL.nt).filter(function (i) { var n = PL.nt[i], o = a[i]; return o && !o.apagado && n.ev === (PL.ev || '') && (px >= n.x - 3 && px <= n.x + n.W + 3 && py >= n.y - 3 && py <= n.y + n.H + 3 || Math.hypot(n.ax - px, n.ay - py) < 12); })[0] || null; }
function plNotaBaixa(c, e) {
  if (PL.novoOb || PL.novoPd || PL.novoPin || PL.pinta || PL.refN || PL.novoPt || !PL.nt) return false; var q = plMaoXY(c, e), id = plNotaPega(q[0], q[1]); if (!id) return false;
  var n = PL.nt[id]; PL.arrN = { id: id, x: n.x, y: n.y + n.H / 2, x0: q[0], y0: q[1], bx: n.x, by: n.y + n.H / 2, n: n }; try { c.setPointerCapture(e.pointerId); } catch (x) {} return true;
}
function plNotaMexe(c, e) { var A = PL.arrN, q = plMaoXY(c, e); if (!A.mov && Math.hypot(q[0] - A.x0, q[1] - A.y0) < 8) return; A.mov = true; A.x = A.bx + q[0] - A.x0; A.y = A.by + q[1] - A.y0; c.innerHTML = (PL.ev ? ptSvg : plSvg)(PL.geo, c.clientWidth, c.clientHeight); }
function plNotaSobe() { var A = PL.arrN; PL.arrN = null; if (!A.mov) { plNota(A.id); return; } if (dsPodeTec()) { plSet(['pin', A.id, 'dx'], Math.round((A.x - A.n.ax) / A.n.k)); plSet(['pin', A.id, 'dy'], Math.round((A.n.ay - A.y) / A.n.k)); } plDes(); }
function plNota(id, novo) {
  var o = id ? (plAmb(PL.k).pin || {})[id] : null, pode = dsPodeTec(), e = document.createElement('div'); if (id && !o) return; if ($('#pl-fo')) $('#pl-fo').remove();
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:#0007;display:flex;align-items:flex-end';
  e.innerHTML = '<div style="background:#fff;width:100%;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))"><b style="font-size:17px">Anotação</b><textarea rows="4" maxlength="500"' + (pode ? '' : ' disabled') + ' style="width:100%;box-sizing:border-box;margin:10px 0;font:16px system-ui;padding:9px;border:1px solid var(--bd);border-radius:10px">' + esc(o ? o.nome || '' : '') + '</textarea><div class="pl-l">' + (id && pode ? '<button class="pl-b x" data-c="apaga">Apagar</button>' : '') + '<button class="pl-b" data-c="x">Cancelar</button>' + (pode ? '<button class="pl-b on" style="flex:1" data-c="ok">Salvar</button>' : '') + '</div></div>';
  document.body.appendChild(e); var tx = e.querySelector('textarea'); tx.focus();
  e.onclick = function (ev) {
    var b = ev.target.closest('[data-c]'), c = b && b.dataset.c; if (!c) return;
    if (c === 'apaga') { if (!confirm('Apagar a anotação?')) return; plSet(['pin', id, 'apagado'], true); }
    if (c === 'ok') {
      var v = tx.value.trim(); if (!v) { tx.focus(); return; }
      if (id) { if (o.nome !== v) plSet(['pin', id, 'nome'], v); }
      else { var nid = dsId('q'); plSet(['pin', nid, 'tipo'], 'nota'); plSet(['pin', nid, 'nome'], v); (novo.w ? ['w', 't', 'z'] : ['x', 'y', 'z']).forEach(function (q) { plSet(['pin', nid, q], q === 'w' ? novo.w : Math.round(novo[q] || 0)); }); }
    }
    e.remove(); plDes();
  };
}
