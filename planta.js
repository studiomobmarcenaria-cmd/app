// Studio Mob - PLANTA do ambiente (dossiê, etapa 2, 02/12): a medida forma o desenho, e daí sai o 3D.
// Dados em amb/<k>: par/<id> paredes · ab/<id> portas/janelas/vãos · pd/<id> pé-direito ('geral' = sem posição) · tec/fech, rp_h, rp_e, rt_h, rt_e, esp
// Inicial (admin) e fina (técnico) são campos separados: ini/fina, ang/fang, larg/flarg… Planta em mm, y para cima.
var PL = { k: '', modo: 'i', sel: null, campo: 0, txt: '', dir: 0, pinta: '', geo: null, d3: null };
document.head.insertAdjacentHTML('beforeend', '<style>body.pl{padding-bottom:0;overflow:hidden}body.pl #nav{display:none}body.pl main{max-width:none;padding:0}.pl-x{display:flex;flex-direction:column;position:fixed;left:0;right:0;bottom:0;top:52px;z-index:4;background:#fff}body.pl header{position:fixed;left:0;right:0}body.pl #inst{display:none!important}.pl-t{display:flex;gap:6px;padding:8px 10px;align-items:center}.pl-t .seg{margin:0;flex:1}.pl-t .seg button{padding:8px 4px}.pl-c{flex:1;min-height:120px;position:relative;touch-action:none;overscroll-behavior:none;background:#f6f8fa;border-top:1px solid var(--bd);border-bottom:1px solid var(--bd)}.pl-c svg{position:absolute;inset:0;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none}.pl-p{background:#fff;padding:8px 10px calc(8px + env(safe-area-inset-bottom))}.pl-l{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none;align-items:center}.pl-l b{white-space:nowrap}.pl-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;padding-bottom:6px}.pl-g .pl-ch{min-width:0}.pl-m{display:grid;grid-template-columns:1fr 1fr;gap:6px}.pl-m .pl-b{border-radius:12px;padding:12px 8px}.p3f{position:absolute;display:flex;gap:8px;align-items:center;z-index:2}.p3f .pl-b{background:#fffffff0;border-color:#0000;box-shadow:0 1px 6px #0f172a2e;padding:10px 13px}.p3f .pl-b.on{background:var(--az)}' +
  '.pl-ch{flex:none;border:1px solid var(--bd);background:#fff;border-radius:10px;padding:6px 10px;font:600 12px "Segoe UI",system-ui,sans-serif;color:var(--cz);text-align:left}.pl-ch i{display:block;font-style:normal;font-size:16px;color:var(--tx);min-width:42px}.pl-ch.on{border-color:#7c3aed;box-shadow:0 0 0 2px #7c3aed33}.pl-b{flex:none;border:1px solid var(--bd);background:#fff;border-radius:99px;padding:8px 12px;font:600 13px "Segoe UI",system-ui,sans-serif;color:var(--tx)}.pl-b.on{background:var(--az);color:#fff;border-color:var(--az)}.pl-b.x{color:var(--vm)}.pl-k{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.pl-k button{border:1px solid var(--bd);background:#fff;border-radius:9px;height:40px;font:600 18px "Segoe UI",system-ui,sans-serif;color:var(--tx);padding:0;touch-action:manipulation}.pl-k .on{background:#7c3aed;color:#fff}.pl-k .ok{background:var(--az);color:#fff;border-color:var(--az)}.pl-i{font-size:13px;color:var(--cz);padding:0 2px 6px}.pl-i.a{color:#b45309;font-weight:600}</style>');

// ---------------------------------------------------------------- dados
function plAmb(k) { return (DS.doc.amb || {})[k] || {}; }
function plTem(v) { return v != null && v !== ''; }
function plMed(w, m) { return m === 'f' ? dsFina(w) : plTem(w.ini) ? Number(w.ini) : null; }
function plN(x, campo, m) { // valor que vale: na fina, o fino; sem ele, o inicial
  var f = 'f' + campo; return m === 'f' && plTem(x[f]) ? Number(x[f]) : plTem(x[campo]) ? Number(x[campo]) : null;
}
function plParedes(k, m) {
  var p = plAmb(k).par || {};
  return dsVivos(p).filter(function (i) { var w = p[i]; return m === 'f' ? !w.foff : !w.fonly; }).sort(function (a, b) { return (p[a].ord || 0) - (p[b].ord || 0); }).map(function (i, n) {
    var w = p[i], md = plMed(w, m), L = PL.rasc && PL.rasc[i] != null ? PL.rasc[i] : md != null ? md : m === 'f' && plTem(w.ini) ? Number(w.ini) : plTem(w.est) ? Number(w.est) : 1000;
    return { id: i, w: w, L: L, mv: PL.rasc && md != null ? md : null, med: md != null, dir: Number(m === 'f' && plTem(w.fdir) ? w.fdir : w.dir) || 0, ang: m === 'f' ? (plTem(w.fang) ? Number(w.fang) : plTem(w.ang) ? Number(w.ang) : null) : plTem(w.ang) ? Number(w.ang) : null, nome: plLetra(n) };
  });
}
function plLetra(n) { return (n > 25 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + n % 26); }
function plNorm(a) { a = a % 360; return a > 180 ? a - 360 : a <= -180 ? a + 360 : a; }
// pontos da planta: as medidas escritas não mudam; só os ângulos não medidos se ajustam para fechar (até 10°)
function plGeo(k, m) {
  var ws = plParedes(k, m), n = ws.length, R = Math.PI / 180, g = { ws: ws, ps: [[0, 0]], gap: 0, fech: !!(plAmb(k).tec || {}).fech && n > 2, aj: 0 };
  if (!n) { g.hor = true; return g; }
  var soma = 0, i, j; for (i = 0; i < n; i++) if (i < n - 1 || g.fech) soma += plNorm(ws[(i + 1) % n].dir - ws[i].dir);
  g.hor = soma <= 0; // horário = o interior fica à direita de quem anda
  var ds = [ws[0].dir];
  for (i = 0; i < n - 1; i++) { var t = plNorm(ws[i + 1].dir - ws[i].dir); if (ws[i].ang != null) t = g.hor ? ws[i].ang - 180 : 180 - ws[i].ang; ds.push(ds[i] + t); }
  var livre = !ws[n - 1].med && !(m === 'f' && plTem(ws[n - 1].w.ini)), e = ws.map(function () { return 0; });
  var fim = function (ate) { var x = 0, y = 0, a = 0; for (var q = 0; q < ate; q++) { a += e[q] || 0; x += ws[q].L * Math.cos(ds[q] * R + a); y += ws[q].L * Math.sin(ds[q] * R + a); } return [x, y]; };
  var dgs = g.fech && !PL.rasc ? plDgs(k, m, ws) : [], sol = dgs.length ? plDgResolve(ws, ds, dgs, livre) : null; g.dgEr = dgs.length > 0 && !sol; if (sol) { e = sol; g.comDg = true; }
  if (g.fech && !livre && !sol) {
    var ok = false, f;
    for (var it = 0; it < 40; it++) {
      f = fim(n); if (Math.hypot(f[0], f[1]) < 0.05) { ok = true; break; }
      var J = [], a = 0, aa = [];
      for (i = 0; i < n; i++) { a += e[i] || 0; aa.push(ds[i] * R + a); }
      for (i = 1; i < n; i++) { if (ws[i - 1].ang != null) continue; var jx = 0, jy = 0; for (j = i; j < n; j++) { jx -= ws[j].L * Math.sin(aa[j]); jy += ws[j].L * Math.cos(aa[j]); } J.push([i, jx, jy]); }
      var A = 0, B = 0, C = 0; J.forEach(function (r) { A += r[1] * r[1]; B += r[1] * r[2]; C += r[2] * r[2]; });
      var det = A * C - B * B; if (J.length < 2 || det < 1e-6 * A * C || !isFinite(det)) break;
      var u = (C * f[0] - B * f[1]) / det, v = (A * f[1] - B * f[0]) / det;
      J.forEach(function (r) { e[r[0]] = (e[r[0]] || 0) - (r[1] * u + r[2] * v); });
      if (e.some(function (x) { return Math.abs(x || 0) > 25 * R; })) break;
    }
    g.aj = Math.max.apply(0, [0].concat(e.map(function (x) { return Math.abs(x || 0) / R; })));
    if (!ok || g.aj > 10) { e = ws.map(function () { return 0; }); g.aj = 0; f = fim(n); g.gap = Math.hypot(f[0], f[1]); }
  }
  var x = 0, y = 0, ac = 0;
  ws.forEach(function (w, q) {
    ac += e[q] || 0; w.d = ds[q] * R + ac;
    if (g.fech && livre && q === n - 1) { w.L = Math.hypot(x, y); w.d = Math.atan2(-y, -x); }
    w.a = [x, y]; x += w.L * Math.cos(w.d); y += w.L * Math.sin(w.d); w.b = [x, y]; g.ps.push([x, y]);
  });
  g.dg = dgs.map(function (q) { q.real = Math.hypot(g.ps[q.j][0] - g.ps[q.i][0], g.ps[q.j][1] - g.ps[q.i][1]); return q; });
  // ângulo interno real de cada canto (fim da parede i)
  ws.forEach(function (w, q) { var nx = ws[q + 1] || (g.fech && !g.gap ? ws[0] : null); if (!nx) { w.ai = null; return; } var t2 = plNorm((nx.d - w.d) / R); w.ai = g.hor ? 180 + t2 : 180 - t2; });
  return g;
}
// 03/12 DIAGONAIS: canto = começo da parede. Guardadas em tec: dgi_<parede>_<parede> (inicial) e dgf_… (fina). Dobram só os ângulos não medidos.
function plDgVal(t, key, m) { var v = m === 'f' && plTem(t['dgf_' + key]) ? t['dgf_' + key] : t['dgi_' + key]; return plTem(v) && Number(v) > 0 ? Number(v) : null; }
function plDgs(k, m, ws) {
  var t = plAmb(k).tec || {}, v = {}; Object.keys(t).forEach(function (c) { var q = /^dg[if]_([a-z0-9]+)_([a-z0-9]+)$/.exec(c); if (q) v[q[1] + '_' + q[2]] = [q[1], q[2]]; });
  return Object.keys(v).map(function (c) { var ix = v[c].map(function (id) { return ws.findIndex(function (w) { return w.id === id; }); }).sort(function (a, b) { return a - b; }); return { key: c, i: ix[0], j: ix[1], v: plDgVal(t, c, m) }; }).filter(function (q) { return q.v && q.i >= 0 && q.j - q.i > 1 && !(q.i === 0 && q.j === ws.length - 1); }).sort(function (a, b) { return a.i - b.i || a.j - b.j; });
}
function plLinear(A, b) { // Gauss com pivô
  var n = b.length, i, j, p; A = A.map(function (l, q) { return l.concat([b[q]]); });
  for (i = 0; i < n; i++) { p = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; if (Math.abs(A[p][i]) < 1e-9) return null; var z = A[p]; A[p] = A[i]; A[i] = z; for (j = i + 1; j < n; j++) { var f = A[j][i] / A[i][i]; if (f) for (var q = i; q <= n; q++) A[j][q] -= f * A[i][q]; } }
  var x = []; for (i = n - 1; i >= 0; i--) { var s = A[i][n]; for (j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; } return x;
}
// fecha exato e aproxima as diagonais (mínimos quadrados, virando o mínimo); null = as medidas não combinam
function plDgResolve(ws, ds, dgs, livre) {
  var n = ws.length, R = Math.PI / 180, e = ws.map(function () { return 0; }), vs = [], i; for (i = 1; i < n; i++) if (ws[i - 1].ang == null) vs.push(i);
  if (!vs.length) return null; var nc = livre ? 0 : 2, N = vs.length + nc, P;
  var pos = function () { P = [[0, 0]]; var a = 0; for (var q = 0; q < n; q++) { a += e[q]; P.push([P[q][0] + ws[q].L * Math.cos(ds[q] * R + a), P[q][1] + ws[q].L * Math.sin(ds[q] * R + a)]); } };
  var dv = function (j, v) { return j > v ? [-(P[j][1] - P[v][1]), P[j][0] - P[v][0]] : [0, 0]; }, ok = false;
  for (var it = 0; it < 120; it++) {
    pos(); var H = [], b = [], x; for (i = 0; i < N; i++) { H.push(Array(N).fill(0)); b.push(0); }
    vs.forEach(function (v, p) { H[p][p] += 1; b[p] -= e[v]; });
    dgs.forEach(function (q) { var dx = P[q.j][0] - P[q.i][0], dy = P[q.j][1] - P[q.i][1], d = Math.hypot(dx, dy) || 1, J = vs.map(function (v) { var a = dv(q.j, v), c = dv(q.i, v); return (dx * (a[0] - c[0]) + dy * (a[1] - c[1])) / d; }); J.forEach(function (ja, p) { b[p] -= ja * (d - q.v); J.forEach(function (jb, o) { H[p][o] += ja * jb; }); }); });
    if (nc) vs.forEach(function (v, p) { var a = dv(n, v); for (var c = 0; c < 2; c++) { H[p][vs.length + c] = H[vs.length + c][p] = a[c] * 1; } });
    if (nc) { b[vs.length] = -P[n][0]; b[vs.length + 1] = -P[n][1]; }
    x = plLinear(H, b); if (!x || x.some(function (z) { return !isFinite(z); })) return null;
    var mx = 0; vs.forEach(function (v, p) { mx = Math.max(mx, Math.abs(x[p])); }); var fa = Math.min(1, 0.15 / (mx || 1)); vs.forEach(function (v, p) { e[v] += x[p] * fa; });
    if (e.some(function (z) { return Math.abs(z) > 60 * R; })) return null; if (mx < 1e-7) { ok = true; break; }
  }
  pos(); if (!ok || nc && Math.hypot(P[n][0], P[n][1]) > 0.05) return null;
  return dgs.some(function (q) { return Math.abs(Math.hypot(P[q.j][0] - P[q.i][0], P[q.j][1] - P[q.i][1]) - q.v) > 50; }) ? null : e;
}
function plDgAviso(g) { if (g.dgEr) return 'As diagonais não combinam com as paredes: confira as medidas (o desenho está sem elas)'; var r = (g.dg || []).filter(function (q) { return Math.abs(q.real - q.v) > 5; })[0]; return r ? 'Diagonal ' + (r.i + 1) + '–' + (r.j + 1) + ': medida ' + mm(r.v) + ', no desenho ' + mm(Math.round(r.real)) : ''; }
function plDgToca(x, y, raio) { // escolhe os dois cantos
  var g = PL.geo, b = null; g.ws.forEach(function (w, i) { var d = Math.hypot(w.a[0] - x, w.a[1] - y); if (d < raio * 1.5 && (!b || d < b.d)) b = { d: d, i: i }; }); if (!b) return;
  var l = PL.novaDg, n = g.ws.length; if (!l.length) { PL.novaDg = [b.i]; plDes(); return; } var i = Math.min(l[0], b.i), j = Math.max(l[0], b.i); if (i === j) { PL.novaDg = []; plDes(); return; }
  if (j - i === 1 || i === 0 && j === n - 1) { aviso('Esses cantos são da mesma parede. Escolha um canto oposto.', true, 4000); return; }
  PL.novaDg = null; PL.sel = ['dg', g.ws[i].id + '_' + g.ws[j].id]; var t = plAmb(PL.k).tec || {}, r = g.ws[j].id + '_' + g.ws[i].id; if (plTem(t['dgi_' + r]) || plTem(t['dgf_' + r])) PL.sel[1] = r; PL.campo = 0; PL.txt = ''; plDes();
}
function plDgIx(key) { return key.split('_').map(function (id) { return PL.geo.ws.findIndex(function (w) { return w.id === id; }); }).sort(function (a, b) { return a - b; }); }
function plDgSvg(g, X, Y) {
  var h = '', L = function (i, j, t, on, er) { var a = g.ws[i].a, b = g.ws[j].a, mx = (X(a[0]) + X(b[0])) / 2, my = (Y(a[1]) + Y(b[1])) / 2, c = on ? '#7c3aed' : er ? '#dc2626' : '#0d9488'; h += '<line x1="' + X(a[0]) + '" y1="' + Y(a[1]) + '" x2="' + X(b[0]) + '" y2="' + Y(b[1]) + '" stroke="' + c + '" stroke-width="' + (on ? 2.5 : 1.2) + '" stroke-dasharray="8 5"/><text x="' + mx + '" y="' + my + '" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="' + c + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + t + '</text>'; };
  var si = PL.sel && PL.sel[0] === 'dg' ? plDgIx(PL.sel[1]) : null;
  if (!PL.ca) (g.dg || []).forEach(function (q) { if (si && si[0] === q.i && si[1] === q.j) return; L(q.i, q.j, mm(q.v), false, Math.abs(q.real - q.v) > 5); });
  if (si && si[0] >= 0 && !PL.ca) { var v = plDgVal(plAmb(PL.k).tec || {}, PL.sel[1], PL.modo), a = g.ws[si[0]].a, b = g.ws[si[1]].a; L(si[0], si[1], v ? mm(v) : '≈' + mm(Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]))), true); }
  if (PL.novaDg || si || (g.dg || []).length && !PL.ca) g.ws.forEach(function (w, i) { var on = PL.novaDg && PL.novaDg[0] === i, gr = PL.novaDg ? 12 : 7; h += '<circle cx="' + X(w.a[0]) + '" cy="' + Y(w.a[1]) + '" r="' + gr + '" fill="' + (on ? '#7c3aed' : '#0d9488') + '" stroke="#fff" stroke-width="1.5"/><text x="' + X(w.a[0]) + '" y="' + Y(w.a[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="' + (PL.novaDg ? 12 : 9) + '" font-weight="700" fill="#fff">' + (i + 1) + '</text>'; });
  return h;
}
function plDentro(w, g) { var s = g.hor ? 1 : -1; return [Math.sin(w.d) * s, -Math.cos(w.d) * s]; } // normal para dentro
function plAbs(k, wid, m) { var a = plAmb(k).ab || {}; return dsVivos(a).filter(function (i) { return a[i].w === wid && (m === 'f' ? !a[i].foff : !a[i].fonly); }).map(function (i) { return { id: i, o: a[i] }; }); }
// posição da abertura ao longo da parede [início, largura]
function plPos(o, w, m) { var l = plN(o, 'larg', m); if (l == null) l = 800; var d = plN(o, 'dist', m); if (d == null) { var at = PL.arr && PL.arr.o === o ? PL.arr.t : o.t; return [plTem(at) ? Math.max(0, Math.min(w.L - l, Number(at))) : Math.max(0, (w.L - l) / 2), l]; } return [(m === 'f' && o.fref && plTem(o.fdist) ? o.fref : o.ref) === 'f' ? w.L - d - l : d, l]; }
function plAbRef(o, m) { return (m === 'f' && o.fref) || o.ref || 's'; }
// troca o lado da medida: a porta não sai do lugar (a distância é recalculada; sem largura medida, fica para medir)
function plAbRefPoe(id, r) {
  var o = plAmb(PL.k).ab[id], f = PL.modo === 'f', m = PL.modo, w = plPar(PL.geo, o.w), C = f && !o.fonly ? 'fref' : 'ref', D = f ? 'fdist' : 'dist';
  if (w && plAbRef(o, m) !== r) {
    var p = plPos(o, w, m), tinha = plTem(o[D]), v = plN(o, 'larg', m) != null && w.med ? Math.round((r === 'f' ? w.L - p[0] - p[1] : p[0]) * 10) / 10 : null;
    if (tinha) { if (v == null && plDono(o)) plSet(['ab', id, 't'], Math.round(p[0])); plSet(['ab', id, D], v); }
    plSet(['ab', id, C], r);
  }
  PL.campo = Math.max(0, plCampos().findIndex(function (c) { return c[1] && c[1][2] === D; })); PL.txt = ''; plDes();
}
// abertura com peitoril (janela e vazado = buraco na parede, sem esquadria) · parede baixa (alt; vazio = até o teto)
var PLA = { porta: 'Porta', janela: 'Janela', vao: 'Vão', vazado: 'Vazado' }, PLX = { porta: 'janela', janela: 'vao', vao: 'vazado', vazado: 'porta' };
function plJan(o) { return o.tipo === 'janela' || o.tipo === 'vazado'; }
function plBaixa(w, m) { var a = plN(w.w, 'alt', m); return a > 0 ? a : null; }
function plPd(k, m) { var p = plAmb(k).pd || {}; return dsVivos(p).filter(function (i) { return m === 'f' ? !p[i].foff : !p[i].fonly; }).map(function (i) { var v = m === 'f' && plTem(p[i].fina) ? Number(p[i].fina) : plTem(p[i].ini) ? Number(p[i].ini) : null; return { id: i, o: p[i], v: v, med: m === 'f' ? plTem(p[i].fina) : plTem(p[i].ini) }; }); }
function plAlt(k, m, x, y) { // altura em (x,y): média pelas distâncias
  var l = plPd(k, m).filter(function (p) { return p.v > 0; }), s = 0, t = 0; if (!l.length) return 2600;
  l.forEach(function (p) { var w = p.id === 'geral' ? 1 / 9e6 : 1 / (Math.pow(p.o.x - x, 2) + Math.pow(p.o.y - y, 2) + 1); s += w * p.v; t += w; }); return s / t;
}
function plAvisoPar(w, m) {
  var o = []; if (m === 'f' && dsAviso(w.w)) o.push(dsAviso(w.w));
  if (w.ai != null && Math.abs(w.ai - 90) > 2 && Math.abs(w.ai - 270) > 2 && Math.abs(Math.round(w.ai / 45) * 45 - w.ai) > 2) o.push('Canto com ' + mm(w.ai) + '°');
  return o.join(' · ');
}

// ---------------------------------------------------------------- colunas, vigas e recuos (ob/<id>)
// coluna: centro x,y alinhada à parede w · viga: no teto, paralela à parede w · recuo: buraco na parede w, centro em t
// r1/r2 = paredes de referência tocadas; d1/d2 = distância da linha até a face mais próxima (medida manda na posição)
// rebaixo: degrau do teto (desce alt). De parede a parede = igual viga; solto = retângulo (larg para dentro × prof ao longo)
// mureta: meia parede que sai da parede w (larg = espessura, prof = comprimento) · recuo com fora = ressalto (sai da parede para dentro do ambiente)
var PLO = { coluna: 'Coluna', viga: 'Viga', recuo: 'Recuo', rebaixo: 'Rebaixe do teto', ponto: 'Ponto', mureta: 'Mureta' };
function plObN(o) { return o.tipo === 'recuo' && o.fora ? 'Ressalto' : PLO[o.tipo]; }
function plVg(o) { return o.tipo === 'viga' || o.tipo === 'rebaixo' && !o.solto; }
function plNT(o) { return o.tipo === 'coluna' || o.tipo === 'mureta' || o.tipo === 'ponto' || o.tipo === 'rebaixo' && o.solto ? 2 : 1; } // quantas distâncias travam a posição
function plRed(o) { return o.geom ? o.geom === 'red' : !(PTP[o.mod] || PTP.pret)[3]; } // ponto do piso/teto: forma escolhida; sem escolha, a do modelo
function plPar(g, id) { return g.ws.filter(function (w) { return w.id === id; })[0]; }
function plRef(o, n, m) { return m === 'f' && o['fr' + n] ? o['fr' + n] : o['r' + n] || ''; }
function plDist(o, n, m) { if (m === 'f') { if (plTem(o['fd' + n])) return Number(o['fd' + n]); if (o['fr' + n]) return null; } return plTem(o['d' + n]) ? Number(o['d' + n]) : null; }
function plObs(k, m, g) {
  var l = plAmb(k).ob || {};
  return dsVivos(l).filter(function (i) { return m === 'f' ? !l[i].foff : !l[i].fonly; }).map(function (i) { return plOb(i, l[i], m, g); }).filter(Boolean);
}
function plOb(i, o, m, g) {
  var w = plPar(g, o.w) || g.ws[0], arr = PL.arr && PL.arr.id === i ? PL.arr : o; if (!w) return null;
  var V = function (c, d) { var v = plN(o, c, m); return v == null ? d : v; }, u = [Math.cos(w.d), Math.sin(w.d)], n = plDentro(w, g), rb = o.tipo === 'rebaixo', pp = o.tipo === 'ponto', PM = pp ? PTP[o.mod] || PTP.pret : null, vg = plVg(o), r = { id: i, o: o, w: w, u: u, n: n, tipo: o.tipo, viga: vg };
  var mu1 = o.tipo === 'mureta'; r.fora = o.tipo === 'recuo' && !!o.fora;
  r.larg = V('larg', mu1 ? 150 : o.tipo === 'viga' ? 200 : o.tipo === 'recuo' || rb ? 600 : 300); r.prof = V('prof', mu1 ? 1000 : o.tipo === 'recuo' ? 100 : rb ? 1500 : 300); r.alt = V('alt', mu1 ? 1100 : o.tipo === 'viga' ? 300 : rb ? 150 : o.tipo === 'recuo' ? 600 : null); r.base = V('base', 0); if (pp) { r.mod = PM; r.red = plRed(o); r.teto = PM[4] === 't'; r.larg = plN(o, 'larg', m) || PM[2]; r.prof = r.red ? r.larg : plN(o, 'prof', m) || PM[3] || r.larg; }
  var hu = vg ? 0 : rb ? r.prof / 2 : r.larg / 2, hn = vg || rb ? r.larg / 2 : r.prof / 2, mu = hu, mn = hn; if (pp) hu = hn = 0; // meia medida ao longo / para dentro
  var eqs = [1, 2].map(function (q) { var R = plPar(g, plRef(o, q, m)), d = plDist(o, q, m); if (!R || d == null) return null; var nr = plDentro(R, g); return { n: nr, b: d + nr[0] * R.a[0] + nr[1] * R.a[1] + Math.abs(nr[0] * u[0] + nr[1] * u[1]) * hu + Math.abs(nr[0] * n[0] + nr[1] * n[1]) * (o.tipo === 'recuo' ? 0 : hn) }; }).filter(Boolean);
  r.travas = eqs.length;
  if (o.tipo === 'recuo') {
    var t = Number(arr.t) || w.L / 2; eqs.slice(0, 1).forEach(function (e) { var c = e.n[0] * u[0] + e.n[1] * u[1]; if (Math.abs(c) > 0.2) t = (e.b - e.n[0] * w.a[0] - e.n[1] * w.a[1]) / c; });
    r.t = t; r.c = [w.a[0] + u[0] * t, w.a[1] + u[1] * t]; r.pol = plRet(r.c, u, [-n[0], -n[1]], -hu, hu, 0, r.fora ? -r.prof : r.prof);
  } else {
    var p = [Number(arr.x) || 0, Number(arr.y) || 0], a = eqs[0], b = eqs[1], det = a && b ? a.n[0] * b.n[1] - a.n[1] * b.n[0] : 0;
    if (Math.abs(det) > 0.15) p = [(a.b * b.n[1] - b.b * a.n[1]) / det, (a.n[0] * b.b - b.n[0] * a.b) / det];
    else if (a) { var f = a.b - a.n[0] * p[0] - a.n[1] * p[1]; p = [p[0] + a.n[0] * f, p[1] + a.n[1] * f]; }
    r.c = p;
    if (vg) { // vai de parede a parede, passando pelo centro
      var ts = []; g.ws.forEach(function (x) { var e = [Math.cos(x.d), Math.sin(x.d)], D = u[0] * e[1] - u[1] * e[0]; if (Math.abs(D) < 1e-6) return; var dx = x.a[0] - p[0], dy = x.a[1] - p[1], tt = (dx * e[1] - dy * e[0]) / D, s = (dx * u[1] - dy * u[0]) / D; if (s >= -1 && s <= x.L + 1) ts.push(tt); });
      var ng = ts.filter(function (x) { return x <= 0; }), po = ts.filter(function (x) { return x > 0; }); r.t0 = ng.length ? Math.max.apply(0, ng) : -1000; r.t1 = po.length ? Math.min.apply(0, po) : 1000;
      r.pol = plRet(p, u, n, r.t0, r.t1, -hn, hn);
    } else r.pol = plRet(p, u, n, -mu, mu, -mn, mn);
  }
  return r;
}
function plRet(c, u, n, a0, a1, b0, b1) { return [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(function (q) { return [c[0] + u[0] * q[0] + n[0] * q[1], c[1] + u[1] * q[0] + n[1] * q[1]]; }); }
// distância desenhada hoje entre a linha de referência e o elemento
function plDistReal(r, R, g) { var n = plDentro(R, g), l = (r.tipo === 'ponto' ? [r.c] : r.tipo === 'recuo' ? r.pol.slice(0, 2) : r.viga ? [[r.c[0] - r.n[0] * r.larg / 2, r.c[1] - r.n[1] * r.larg / 2], [r.c[0] + r.n[0] * r.larg / 2, r.c[1] + r.n[1] * r.larg / 2]] : r.pol).map(function (p) { return n[0] * (p[0] - R.a[0]) + n[1] * (p[1] - R.a[1]); }), mi = Math.min.apply(0, l); return { d: mi, p: (r.tipo === 'ponto' ? [r.c] : r.tipo === 'recuo' ? r.pol : r.viga ? [[r.c[0] - r.n[0] * r.larg / 2, r.c[1] - r.n[1] * r.larg / 2], [r.c[0] + r.n[0] * r.larg / 2, r.c[1] + r.n[1] * r.larg / 2]] : r.pol)[l.indexOf(mi)] }; }
function plObNovo(tipo, x, y, wid, z) {
  if (tipo.indexOf('?') >= 0) return; var g = PL.geo, f = PL.modo === 'f', best = null, id = dsId('o'), md = tipo.indexOf('ponto:') === 0 ? tipo.slice(6) : ''; if (md) tipo = 'ponto'; else PL.novoOb = '';
  g.ws.forEach(function (w) { var t = (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d), tt = Math.max(0, Math.min(w.L, t)), d = Math.hypot(w.a[0] + Math.cos(w.d) * tt - x, w.a[1] + Math.sin(w.d) * tt - y); if (w.id === wid) d = -1; if (!best || d < best.d) best = { d: d, w: w, t: tt }; });
  if (f) plSet(['ob', id, 'fonly'], true);
  plSet(['ob', id, 'tipo'], tipo); plSet(['ob', id, 'w'], best.w.id);
  if (tipo === 'recuo') { plSet(['ob', id, 't'], Math.round(best.t)); var i = g.ws.indexOf(best.w); plSet(['ob', id, 'r1'], (g.hor ? g.ws[(i + g.ws.length - 1) % g.ws.length] : g.ws[(i + 1) % g.ws.length]).id); }
  else {
    plSet(['ob', id, 'x'], Math.round(x)); plSet(['ob', id, 'y'], Math.round(y)); plSet(['ob', id, 'r1'], best.w.id);
    if (md || tipo === 'mureta') { if (md) plSet(['ob', id, 'mod'], md); var o2 = null; g.ws.forEach(function (w) { if (Math.abs(Math.sin(w.d - best.w.d)) < 0.5) return; var tt = Math.max(0, Math.min(w.L, (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d))), d = Math.hypot(w.a[0] + Math.cos(w.d) * tt - x, w.a[1] + Math.sin(w.d) * tt - y); if (!o2 || d < o2.d) o2 = { d: d, w: w }; }); if (o2) plSet(['ob', id, 'r2'], o2.w.id); } if (md) { PL.nPos = (PL.nPos || []).concat([['ob', id]]); PL.sel = null; plDes(); return; }
    if (tipo === 'mureta' && best.d < 800 || tipo === 'coluna' && best.d < 250 || tipo === 'rebaixo' && best.d < 600) plSet(['ob', id, f ? 'fd1' : 'd1'], 0); // solta perto da parede = encostada
  }
  PL.sel = ['ob', id]; PL.campo = 0; PL.txt = ''; plDes();
}
// recuo: mede da esquerda (s = parede anterior) ou da direita, sem tirar do lugar
function plRcViz(w, z) { var ws = PL.geo.ws, i = ws.indexOf(w); return ws[(i + (z === 's' ? ws.length - 1 : 1)) % ws.length]; }
function plRcRef(id, z) {
  var o = plAmb(PL.k).ob[id], m = PL.modo, f = m === 'f', g = PL.geo, r = plOb(id, o, m, g), R = plRcViz(r.w, z), D = f ? 'fd1' : 'd1', C = f && !o.fonly ? 'fr1' : 'r1';
  if (plRef(o, 1, m) !== R.id) { var tinha = plTem(o[D]), v = Math.round(plDistReal(r, R, g).d * 10) / 10; if (plDono(o)) plSet(['ob', id, 't'], Math.round(r.t)); if (tinha) plSet(['ob', id, D], v >= 0 ? v : null); plSet(['ob', id, C], R.id); }
  PL.geo = plGeo(PL.k, m); PL.campo = Math.max(0, plCampos().findIndex(function (c) { return c[1] && c[1][2] === D; })); PL.txt = ''; plDes();
}
function plRcNovo(wid) {
  var w = plPar(PL.geo, wid), id = dsId('o'); if (!w) return; if (PL.modo === 'f') plSet(['ob', id, 'fonly'], true);
  plSet(['ob', id, 'tipo'], 'recuo'); plSet(['ob', id, 'w'], wid); plSet(['ob', id, 't'], Math.round(w.L / 2)); plSet(['ob', id, 'r1'], plRcViz(w, PL.geo.hor ? 's' : 'f').id); PL.sel = ['ob', id]; PL.campo = 0; PL.txt = '';
}
// referência: toca na parede
function plRefToca(wid) {
  var q = PL.refN, id = PL.sel[1], o = plAmb(PL.k).ob[id], f = PL.modo === 'f', r = plOb(id, o, PL.modo, PL.geo), R = plPar(PL.geo, wid), n = plDentro(R, PL.geo), ou = plRef(o, 3 - q, PL.modo), nr = ou && plPar(PL.geo, ou);
  if (r.tipo === 'recuo' && Math.abs(n[0] * r.u[0] + n[1] * r.u[1]) < 0.2) { aviso('Toque numa parede ao lado (não paralela ao recuo).', true, 4000); return; }
  if (r.viga && Math.abs(n[0] * r.u[0] + n[1] * r.u[1]) > 0.5) { aviso('Toque numa parede paralela.', true, 4000); return; }
  if (plNT(o) === 2 && nr) { var n2 = plDentro(nr, PL.geo); if (Math.abs(n[0] * n2[1] - n[1] * n2[0]) < 0.15) { aviso('Toque numa parede na outra direção.', true, 4000); return; } }
  if (f && !o.fonly) plSet(['ob', id, 'fr' + q], wid); else { plSet(['ob', id, 'r' + q], wid); if (plTem(o['d' + q])) plSet(['ob', id, 'd' + q], null); }
  if (f && plTem(o['fd' + q])) plSet(['ob', id, 'fd' + q], null);
  PL.refN = 0; PL.campo = Math.max(0, plCampos().findIndex(function (c) { return c[1] && c[1][2] === (f ? 'fd' : 'd') + q; })); PL.txt = ''; plDes();
}

// ---------------------------------------------------------------- tela
function plDono(it) { return temP('dosadm') || !!(it && it.fonly); }
function plPode() { return PL.modo === 'f' ? dsPodeTec() : temP('dosadm'); }
function plAbre(k) {
  PL = { k: k, modo: temP('dosadm') && !plParedes(k, 'f').some(function (w) { return dsFina(w.w) != null; }) ? 'i' : 'f', sel: null, campo: 0, txt: '', dir: 0, pinta: '', geo: null, d3: null };
  S.tela = 'dosp'; plTela();
}
function plSair() { plAtualiza(true); PL.volta3 = false; PL.mao = null; document.body.classList.remove('pl'); pl3dFecha(); S.tela = 'dosa'; dsAmb(); }
function plSet(p, v) { plMarca(p, v); dsSet(['amb', PL.k].concat(p), v); }
// desfazer / refazer: cada ação (toque, medida, arrasto) é um passo; só os passos feitos aqui, nesta abertura da planta
function plLe(p) { var o = plAmb(PL.k), i; for (i = 0; i < p.length; i++) { if (o == null) return null; o = o[p[i]]; } return o === undefined ? null : o; }
function plMarca(p, v) {
  var de = plLe(p); if (de === v || (de == null && v == null)) return;
  if (!PL.passo) { var P = PL; P.passo = { modo: P.modo, l: [] }; P.hist = (P.hist || []).concat([P.passo]).slice(-100); P.fut = []; setTimeout(function () { P.passo = null; }, 0); }
  PL.passo.l.push({ p: p, de: de, para: v, novo: p.length === 3 && p[1] !== 'geral' && plLe(p.slice(0, 2)) == null });
}
function plVolta(refaz) {
  var a = refaz ? PL.fut : PL.hist, s = a && a[a.length - 1], pulou = 0, S1 = function (p, v) { dsSet(['amb', PL.k].concat(p), v); }, ig = function (x, y) { return x === y || (x == null && y == null); }; if (!s) return;
  PL.passo = null; a.pop(); (refaz ? PL.hist = PL.hist || [] : PL.fut = PL.fut || []).push(s);
  var novos = {}; s.l.forEach(function (c) { if (c.novo) novos[c.p[0] + '/' + c.p[1]] = c.p; });
  Object.keys(novos).forEach(function (n) { S1(novos[n].slice(0, 2).concat('apagado'), !refaz); }); // item criado no passo: some / volta inteiro
  (refaz ? s.l : s.l.slice().reverse()).forEach(function (c) { if (novos[c.p[0] + '/' + c.p[1]]) return; if (!ig(plLe(c.p), refaz ? c.de : c.para)) { pulou++; return; } S1(c.p, refaz ? c.para : c.de); });
  PL.modo = s.modo; PL.novoOb = PL.novoPt = PL.pinta = ''; PL.refN = 0; PL.novoPin = PL.novoPd = false; PL.txt = ''; PL.campo = 0; PL.angD = null;
  if (PL.sel) { var it = plLe(PL.sel.slice(0, 2)); if (!it || it.apagado || (PL.modo === 'f' ? it.foff : it.fonly)) PL.sel = null; }
  PL.geo = plGeo(PL.k, PL.modo); PL.dir = plProxDir(); plDes(); if (pulou) aviso('Parte já foi mudada por outra pessoa e ficou como está.', true, 4000);
}
function plBotVolta() { [].forEach.call(document.querySelectorAll('[data-vt]'), function (b) { var l = b.dataset.vt === '1' ? PL.fut : PL.hist; b.disabled = !(l && l.length); b.style.opacity = b.disabled ? 0.35 : 1; b.onclick = function () { plVolta(b.dataset.vt === '1'); }; }); }
var PLVB = '<button class="pl-b" data-vt="0" aria-label="Desfazer" style="padding:8px 11px">↶</button><button class="pl-b" data-vt="1" aria-label="Refazer" style="padding:8px 11px">↷</button>';
function plProxDir() { var ws = plParedes(PL.k, PL.modo), n = ws.length; if (!n) return 0; return n === 1 ? ws[0].dir - 90 : ws[n - 1].dir + (plNorm(ws[n - 1].dir - ws[n - 2].dir) > 0 ? 90 : -90); }
// campos do painel: [rótulo, caminho, valor, opções]
function plCampos() {
  var a = plAmb(PL.k), f = PL.modo === 'f', s = PL.sel, g = PL.geo, t = a.tec || {}, F = function (c) { return f ? 'f' + c : c; };
  if (s && s[0] === 'par') {
    var w = (a.par || {})[s[1]]; if (!w) return [];
    var l = [['Medida', ['par', s[1], f ? 'fina' : 'ini'], f ? w.fina : w.ini]];
    if (f) l.push(['Embaixo', ['par', s[1], 'fb'], w.fb], ['Meio', ['par', s[1], 'fm'], w.fm], ['Em cima', ['par', s[1], 'fc'], w.fc]);
    l.push(['Ângulo fim', ['par', s[1], F('ang')], w[F('ang')], 'g'], ['Altura (vazio = teto)', ['par', s[1], F('alt')], w[F('alt')]], ['Espessura', ['par', s[1], 'esp'], w.esp]);
    if (w.rp) l.push(['Rodapé alt.', ['par', s[1], 'rph'], w.rph], ['Rodapé esp.', ['par', s[1], 'rpe'], w.rpe]);
    if (w.rt) l.push(['Rodateto alt.', ['par', s[1], 'rth'], w.rth], ['Rodateto esp.', ['par', s[1], 'rte'], w.rte]);
    return l;
  }
  if (s && s[0] === 'ab') {
    var o = (a.ab || {})[s[1]]; if (!o) return [];
    var l2 = [['Largura', 'larg'], ['Altura', 'alt']].concat(plJan(o) ? [[o.tipo === 'vazado' ? 'Do piso' : 'Peitoril', 'peit']] : [], [[plAbLado(o), 'dist']]);
    return l2.map(function (x) { return [x[0], ['ab', s[1], F(x[1])], o[F(x[1])]]; });
  }
  if (s && s[0] === 'ob') {
    var b = (a.ob || {})[s[1]]; if (!b) return []; var nm = function (q) { var R = plPar(g, plRef(b, q, PL.modo)); return 'Da parede ' + (R ? R.nome : '?'); }; if (b.tipo === 'ponto') { var pm = PTP[b.mod] || PTP.pret; return [].concat(plRef(b, 1, PL.modo) ? [[nm(1), 'd1']] : [], plRef(b, 2, PL.modo) ? [[nm(2), 'd2']] : [], !plRed(b) ? [['Horizontal', 'larg', pm[2]], ['Vertical', 'prof', pm[3] || plN(b, 'larg', PL.modo) || pm[2]]] : [['Diâmetro', 'larg', pm[2]]]).map(function (x) { return [x[0], ['ob', s[1], F(x[1])], b[F(x[1])], null, x[2] && plN(b, x[1], PL.modo) || x[2]]; }); } if (b.tipo === 'rebaixo') return [['Largura', 'larg'], ['Degrau (desce)', 'alt']].concat(b.solto ? [['Comprimento', 'prof']] : [], plRef(b, 1, PL.modo) ? [[nm(1), 'd1']] : [], b.solto && plRef(b, 2, PL.modo) ? [[nm(2), 'd2']] : []).map(function (x) { return [x[0], ['ob', s[1], F(x[1])], b[F(x[1])]]; });
    if (b.tipo === 'mureta') return [['Comprimento', 'prof'], ['Altura', 'alt'], ['Espessura', 'larg']].concat(plRef(b, 1, PL.modo) ? [[nm(1), 'd1']] : [], plRef(b, 2, PL.modo) ? [[nm(2), 'd2']] : []).map(function (x) { return [x[0], ['ob', s[1], F(x[1])], b[F(x[1])]]; });
    var lb = [['Largura', 'larg']].concat(b.tipo === 'viga' ? [['Altura da viga', 'alt']] : b.tipo === 'recuo' ? [['Altura', 'alt'], [b.fora ? 'Sai' : 'Profund.', 'prof'], ['Do piso', 'base']] : [['Profund.', 'prof']], plRef(b, 1, PL.modo) ? [[nm(1), 'd1']] : [], b.tipo === 'coluna' && plRef(b, 2, PL.modo) ? [[nm(2), 'd2']] : [], b.tipo === 'coluna' ? [['Altura (vazio = teto)', 'alt']] : []);
    return lb.map(function (x) { return [x[0], ['ob', s[1], F(x[1])], b[F(x[1])]]; });
  }
  if (s && s[0] === 'dg') { var dk = (f ? 'dgf_' : 'dgi_') + s[1], dn = plDgIx(s[1]), dt = (plAmb(PL.k).tec || {})[dk]; return [['Diagonal ' + (dn[0] + 1) + '–' + (dn[1] + 1), ['tec', dk], dt, null, f ? plDgVal(plAmb(PL.k).tec || {}, s[1], 'i') : null]]; }
  if (s && s[0] === 'pt') return ptCampos();
  if (s && s[0] === 'mv') { var mr = mvSel(); return mr ? mvCampos(mr) : []; }
  if (PL.ev || (PL.ca && !s)) return [];
  if (s && s[0] === 'pd') { var p = (a.pd || {})[s[1]] || {}; return [['Pé-direito', ['pd', s[1], f ? 'fina' : 'ini'], f ? p.fina : p.ini]]; }
  if (g.fech) { var pg = (a.pd || {}).geral || {}; return [['Pé-direito', ['pd', 'geral', f ? 'fina' : 'ini'], f ? pg.fina : pg.ini], ['Espessura paredes', ['tec', 'esp'], t.esp], ['Rodapé alt.', ['tec', 'rp_h'], t.rp_h], ['Rodapé esp.', ['tec', 'rp_e'], t.rp_e], ['Rodateto alt.', ['tec', 'rt_h'], t.rt_h], ['Rodateto esp.', ['tec', 'rt_e'], t.rt_e]]; }
  return [['Medida da parede ' + plLetra(g.ws.length), null, null]].concat(g.ws.length ? [['Ângulo', null, null, 'g']] : []);
}
function plTela() {
  document.body.classList.add('pl'); cab(plAmb(PL.k).nome || 'Planta', true, false);
  $('#app').innerHTML = '<div class="pl-x"><div class="pl-t"><div class="seg"><button data-pm="i">Inicial</button><button data-pm="f">Fina</button></div>' + PLVB + '<button class="pl-b" id="pl-3d">3D</button></div><div id="pl-cam" style="display:flex;gap:6px;margin:0 8px 6px;flex:none;align-items:center"><div class="seg" style="margin:0;flex:1"><button data-cam="">Planta</button><button data-cam="p">Piso</button><button data-cam="t">Teto</button></div><button class="pl-b" id="pl-zo">Zoom 1×</button></div><div class="pl-c" id="pl-c"></div><div class="pl-p" id="pl-p"></div></div>';
  [].forEach.call(document.querySelectorAll('[data-pm]'), function (b) { b.onclick = function () { PL.novoOb = ''; PL.refN = 0; PL.novaDg = null; PL.novoPin = PL.novoPd = false; PL.novoPt = ''; plAtualiza(true); PL.mao = null; PL.modo = b.dataset.pm; PL.sel = null; PL.txt = ''; PL.campo = 0; PL.pinta = ''; PL.dir = plProxDir(); plDes(); }; });
  $('#pl-3d').onclick = pl3d;
  $('#pl-zo').onclick = function () { var q = PL.z ? PL.z.k : 1; PL.z = q < 1.9 ? { k: 2, x: PL.z ? PL.z.x : 0, y: PL.z ? PL.z.y : 0 } : q < 3.9 ? { k: 4, x: PL.z.x, y: PL.z.y } : null; plDes(); };
  [].forEach.call(document.querySelectorAll('[data-cam]'), function (b) { b.onclick = function () { PL.volta3 = false; plCaAbre(b.dataset.cam); }; });
  document.querySelector('.pl-x').style.top = document.querySelector('header').offsetHeight + 'px';
  PL.dir = plProxDir(); plDes(); plToques();
}
function plDes() {
  PL.geo = plGeo(PL.k, PL.modo);
  [].forEach.call(document.querySelectorAll('[data-pm]'), function (b) { b.classList.toggle('on', b.dataset.pm === PL.modo); });
  if (PL.ev && !plPar(PL.geo, PL.ev)) PL.ev = null;
  if (PL.ev || !PL.geo.ws.length) PL.ca = ''; if ($('#pl-cam')) $('#pl-cam').style.display = PL.geo.ws.length && !PL.ev ? 'flex' : 'none'; if ($('#pl-zo')) $('#pl-zo').textContent = 'Zoom ' + mm(Math.round((PL.z ? PL.z.k : 1) * 10) / 10) + '×';
  [].forEach.call(document.querySelectorAll('[data-cam]'), function (b) { b.classList.toggle('on', b.dataset.cam === (PL.ca || '')); });
  if (PL.ca && PL.sel && PL.sel[0] === 'ob') { var oc = (plAmb(PL.k).ob || {})[PL.sel[1]]; if (oc && !plCaVe(oc)) PL.sel = null; }
  var c = $('#pl-c'); if (!c) return;
  c.innerHTML = plSvg(PL.geo, c.clientWidth || 360, c.clientHeight || 300); plPainel();
  c.innerHTML = (PL.ev ? ptSvg : plSvg)(PL.geo, c.clientWidth || 360, c.clientHeight || 300); // o painel muda a altura
  if (PL.d3) pl3dRefaz();
}
function plVista(g, W, H) {
  var ps = g.ps.slice(), n = g.ws.length;
  if (!g.fech && plPode() && !PL.sel && !PL.ca && (n || PL.dig)) { var u = ps[ps.length - 1], L = n ? Math.max(600, plTam(ps) * 0.35) : 3000, r = PL.dir * Math.PI / 180; PL.prev = [u, [u[0] + L * Math.cos(r), u[1] + L * Math.sin(r)]]; ps.push(PL.prev[1]); } else PL.prev = null;
  var xs = ps.map(function (p) { return p[0]; }), ys = ps.map(function (p) { return p[1]; }), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
  var M = 46, k = Math.min((W - 2 * M) / (x1 - x0 || 1), (H - 2 * M) / (y1 - y0 || 1)); if (!isFinite(k) || k <= 0) k = 0.05;
  var z = PL.z || { k: 1, x: 0, y: 0 }, kb = k, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, cx = mx + z.x, cy = my + z.y; k = kb * z.k; // zoom da planta (pinça ou botão)
  return { k: k, kb: kb, mx: mx, my: my, W: W, H: H, X: function (x) { return W / 2 + (x - cx) * k; }, Y: function (y) { return H / 2 - (y - cy) * k; }, ix: function (x) { return (x - W / 2) / k + cx; }, iy: function (y) { return (H / 2 - y) / k + cy; } };
}
function plTam(ps) { var b = cBB(ps); return Math.max(b[2] - b[0], b[3] - b[1]); }
function plSvg(g, W, H) {
  var v = PL.v = plVista(g, W, H), X = v.X, Y = v.Y, m = PL.modo, f = m === 'f', h = '', q = function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); };
  if (g.fech) h += '<polygon points="' + g.ps.slice(0, -1).map(q).join(' ') + '" fill="' + (PL.ca === 't' ? '#e8f1fd' : PL.ca ? '#f3efe8' : '#fff') + '"/>';
  if (PL.ca) h += '<text x="' + W / 2 + '" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#57606a">' + (PL.ca === 't' ? 'TETO · visto de cima, igual à planta' : 'PISO') + '</text>';
  g.ws.forEach(function (w) {
    var on = PL.sel && PL.sel[0] === 'par' && PL.sel[1] === w.id, n = plDentro(w, g), av = plAvisoPar(w, m), cor = on ? '#7c3aed' : w.med ? (f ? '#16a34a' : '#14304f') : '#d97706', of = function (p, d) { return [p[0] + n[0] * d / v.k, p[1] + n[1] * d / v.k]; };
    h += '<line x1="' + X(w.a[0]) + '" y1="' + Y(w.a[1]) + '" x2="' + X(w.b[0]) + '" y2="' + Y(w.b[1]) + '" stroke="' + cor + '" stroke-width="' + (on ? 7 : 5) + '" stroke-linecap="round"' + (w.med ? '' : ' stroke-dasharray="9 8"') + '/>';
    [['rp', '#92400e', 6], ['rt', '#0891b2', 11]].forEach(function (r) { if (w.w[r[0]]) { var a = of(w.a, r[2]), b = of(w.b, r[2]); h += '<line x1="' + X(a[0]) + '" y1="' + Y(a[1]) + '" x2="' + X(b[0]) + '" y2="' + Y(b[1]) + '" stroke="' + r[1] + '" stroke-width="2.500"/>'; } });
    plAbs(PL.k, w.id, m).forEach(function (x) {
      var p = plPos(x.o, w, m), c = Math.cos(w.d), s = Math.sin(w.d), a = [w.a[0] + c * p[0], w.a[1] + s * p[0]], b = [a[0] + c * p[1], a[1] + s * p[1]], sl = PL.sel && PL.sel[1] === x.id, cc = sl ? '#7c3aed' : x.o.tipo === 'janela' ? '#0284c7' : '#57606a';
      h += '<line x1="' + X(a[0]) + '" y1="' + Y(a[1]) + '" x2="' + X(b[0]) + '" y2="' + Y(b[1]) + '" stroke="#f6f8fa" stroke-width="9"/><line x1="' + X(a[0]) + '" y1="' + Y(a[1]) + '" x2="' + X(b[0]) + '" y2="' + Y(b[1]) + '" stroke="' + cc + '" stroke-width="' + (x.o.tipo === 'janela' ? 4 : 1.5) + '"' + (x.o.tipo === 'vao' || x.o.tipo === 'vazado' ? ' stroke-dasharray="4 4"' : '') + '/>';
      if (x.o.tipo === 'porta') { var e = [a[0] + n[0] * p[1], a[1] + n[1] * p[1]]; h += '<path d="M' + q(a) + ' L' + q(e) + ' A' + p[1] * v.k + ' ' + p[1] * v.k + ' 0 0 ' + (g.hor ? 0 : 1) + ' ' + q(b) + '" fill="none" stroke="' + cc + '" stroke-width="1.500"/>'; }
    });
    var mx = X((w.a[0] + w.b[0]) / 2) - n[0] * 17, my = Y((w.a[1] + w.b[1]) / 2) + n[1] * 17, an = -w.d * 180 / Math.PI; an = plNorm(an); if (an > 90 || an <= -90) an += 180;
    h += '<text x="' + mx + '" y="' + my + '" transform="rotate(' + an + ' ' + mx + ' ' + my + ')" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="700" fill="' + (av ? '#d97706' : cor) + '">' + (w.med ? '' : f && plTem(w.w.ini) ? 'medir ' : '≈') + mm(Math.round(w.mv != null ? w.mv : w.L)) + (av ? ' ⚠' : '') + '</text>';
    var la = of([(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], 24); h += '<text x="' + X(la[0]) + '" y="' + Y(la[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="11" fill="#8c959f">' + w.nome + (plBaixa(w, m) ? ' · h ' + mm(plBaixa(w, m)) : '') + '</text>';
    if (w.ai != null && (w.ang != null || Math.abs(w.ai - 90) > 0.3 && Math.abs(w.ai - 270) > 0.3)) { var nx = g.ws[g.ws.indexOf(w) + 1] || g.ws[0], n2 = plDentro(nx, g), ca = [w.b[0] + (n[0] + n2[0]) * 15 / v.k, w.b[1] + (n[1] + n2[1]) * 15 / v.k]; h += '<text x="' + X(ca[0]) + '" y="' + Y(ca[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="10" fill="' + (w.ang != null ? '#7c3aed' : '#8c959f') + '">' + mm(w.ai) + '°</text>'; }
  });
  h += mvPlanta(g, q);
  plObs(PL.k, m, g).forEach(function (r) {
    if (!plCaVe(r.o)) return; var on = PL.sel && PL.sel[1] === r.id, pt = r.pol.map(q).join(' ');
    if (r.tipo === 'ponto') { var pc = on ? '#7c3aed' : PTC[r.mod[1]][1], ds = r.travas < 2 ? ' stroke-dasharray="3 2"' : '', mi = Math.max(5, Math.max(r.larg, r.prof) * v.k / 2); h += (r.red || mi <= 5 ? '<circle cx="' + X(r.c[0]) + '" cy="' + Y(r.c[1]) + '" r="' + mi + '"' : '<polygon points="' + pt + '"') + ' fill="' + pc + '55" stroke="' + pc + '" stroke-width="2"' + ds + '/><text x="' + X(r.c[0]) + '" y="' + (Y(r.c[1]) - mi - 7) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + pc + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + esc(r.o.nome || r.mod[0]) + '</text>'; } else
    h += '<polygon points="' + pt + '" fill="' + (on ? '#c4b5fd' : r.tipo === 'coluna' ? '#8c959f' : r.tipo === 'mureta' || r.fora ? '#cbd5e1' : r.tipo === 'recuo' ? '#fff' : r.tipo === 'rebaixo' ? '#a5b4fc55' : '#fde68a88') + '" stroke="' + (on ? '#7c3aed' : '#57606a') + '" stroke-width="1.500"' + (r.viga || r.tipo === 'rebaixo' ? ' stroke-dasharray="5 4"' : '') + '/>'; if (r.tipo === 'rebaixo') h += '<text x="' + (X(r.pol[0][0]) + X(r.pol[2][0])) / 2 + '" y="' + (Y(r.pol[0][1]) + Y(r.pol[2][1])) / 2 + '" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="#4f46e5">teto −' + (plN(r.o, 'alt', m) == null ? '≈' : '') + mm(r.alt) + '</text>';
    if (on) [1, 2].forEach(function (nq) { var R = plPar(g, plRef(r.o, nq, m)); if (!R) return; var z = plDistReal(r, R, g), nn = plDentro(R, g), fim = [z.p[0] - nn[0] * z.d, z.p[1] - nn[1] * z.d], med = plDist(r.o, nq, m) != null; if (z.d < 1) return;
      h += '<line x1="' + X(z.p[0]) + '" y1="' + Y(z.p[1]) + '" x2="' + X(fim[0]) + '" y2="' + Y(fim[1]) + '" stroke="#db2777" stroke-width="1.500"/><text x="' + (X(z.p[0]) + X(fim[0])) / 2 + '" y="' + ((Y(z.p[1]) + Y(fim[1])) / 2 - 7) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#db2777" stroke="#fff" stroke-width="3" paint-order="stroke">' + (med ? '' : '≈') + mm(Math.round(z.d)) + '</text>'; });
  });
  ptTodos(PL.k, m, g).forEach(function (p) { var n = plDentro(p.w, g), q1 = [p.w.a[0] + Math.cos(p.w.d) * p.t + n[0] * 6 / v.k, p.w.a[1] + Math.sin(p.w.d) * p.t + n[1] * 6 / v.k]; h += '<circle cx="' + X(q1[0]) + '" cy="' + Y(q1[1]) + '" r="3.5" fill="' + ptCor(p.o) + '" stroke="#fff"/>'; });
  if (PL.sel && PL.sel[0] === 'ab') { var sa = (plAmb(PL.k).ab || {})[PL.sel[1]], sw = sa && plPar(g, sa.w); if (sw) {
    var sp = plPos(sa, sw, m), rf = plAbRef(sa, m), nn = plDentro(sw, g), em = function (t, d) { return [X(sw.a[0] + Math.cos(sw.d) * t + nn[0] * d / v.k), Y(sw.a[1] + Math.sin(sw.d) * t + nn[1] * d / v.k)]; };
    [['s', 0, sp[0]], ['f', sp[0] + sp[1], sw.L]].forEach(function (z) { if (z[2] - z[1] < 1) return; var on = rf === z[0], cc = on ? '#db2777' : '#94a3b8', c0 = em(z[1], 14), c1 = em(z[2], 14), ct = em((z[1] + z[2]) / 2, 28);
      h += '<line x1="' + c0[0] + '" y1="' + c0[1] + '" x2="' + c1[0] + '" y2="' + c1[1] + '" stroke="' + cc + '" stroke-width="' + (on ? 2.5 : 1.5) + '"' + (on ? '' : ' stroke-dasharray="4 4"') + '/><text x="' + ct[0] + '" y="' + ct[1] + '" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="700" fill="' + cc + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + (on && plN(sa, 'dist', m) != null ? '' : '≈') + mm(Math.round(z[2] - z[1])) + '</text>'; });
    h += '<text x="' + em(sp[0] + sp[1] / 2, 14)[0] + '" y="' + em(sp[0] + sp[1] / 2, 14)[1] + '" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="#7c3aed" stroke="#fff" stroke-width="3" paint-order="stroke">' + mm(sp[1]) + '</text>';
    if (plPode()) ['s', 'f'].forEach(function (r) { var q3 = r === 's' ? sw.a : sw.b; h += '<circle cx="' + X(q3[0]) + '" cy="' + Y(q3[1]) + '" r="9" fill="' + (rf === r ? '#db2777' : '#fff') + '" stroke="#db2777" stroke-width="2.5"/>'; });
  } }
  h += plDgSvg(g, X, Y);
  if (g.gap) { var u = g.ps[g.ps.length - 1]; h += '<line x1="' + X(u[0]) + '" y1="' + Y(u[1]) + '" x2="' + X(0) + '" y2="' + Y(0) + '" stroke="#dc2626" stroke-width="3" stroke-dasharray="3 4"/>'; }
  plPd(PL.k, m).forEach(function (p) { if (p.id === 'geral') return; var on = PL.sel && PL.sel[1] === p.id; h += '<circle cx="' + X(p.o.x) + '" cy="' + Y(p.o.y) + '" r="7" fill="' + (on ? '#7c3aed' : p.med ? '#16a34a' : '#d97706') + '"/><text x="' + X(p.o.x) + '" y="' + (Y(p.o.y) + 18) + '" text-anchor="middle" font-size="11" fill="#57606a">h ' + (p.v == null ? '?' : mm(p.v)) + '</text>'; });
  plPins(PL.k).forEach(function (p) { var q2 = plPinXY(p.o, g); if (!q2) return; if (p.o.tipo === 'nota') { h += plNotaSvg(p, X(q2[0]), Y(q2[1]), v.k); return; } var on = PL.sel && PL.sel[1] === p.id; h += '<circle cx="' + X(q2[0]) + '" cy="' + Y(q2[1]) + '" r="9" fill="' + (on ? '#7c3aed' : '#db2777') + '" stroke="#fff" stroke-width="2"/><text x="' + X(q2[0]) + '" y="' + Y(q2[1]) + '" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="700" fill="#fff">' + plFotosL('pin', p.id).length + '</text>'; });
  if (PL.prev) h += '<line x1="' + X(PL.prev[0][0]) + '" y1="' + Y(PL.prev[0][1]) + '" x2="' + X(PL.prev[1][0]) + '" y2="' + Y(PL.prev[1][1]) + '" stroke="#7c3aed" stroke-width="3" stroke-dasharray="6 6"/><circle cx="' + X(PL.prev[0][0]) + '" cy="' + Y(PL.prev[0][1]) + '" r="7" fill="#7c3aed"/><circle cx="' + X(PL.prev[1][0]) + '" cy="' + Y(PL.prev[1][1]) + '" r="4" fill="#7c3aed"/>';
  if (g.ws.length && !g.fech) h += '<circle cx="' + X(0) + '" cy="' + Y(0) + '" r="6" fill="#16a34a"/>';
  if (!g.ws.length) h += '<text x="' + W / 2 + '" y="26" text-anchor="middle" font-size="13" fill="#57606a">' + (plPode() ? '' + (PL.geo && !PL.geo.ws.length && !PL.dig ? 'Desenhe aqui com o dedo' : 'Deslize para o lado da parede e digite a medida') + '' : 'Nenhuma parede desenhada') + '</text>';
  return '<svg id="pl-s" viewBox="0 0 ' + W + ' ' + H + '">' + h + '</svg>';
}
function plToques() {
  var c = $('#pl-c'), ini = null, dedos = {}, pin = null, pan = null; c.style.overflow = 'hidden';
  // 03/12 zoom: pinça com 2 dedos; com zoom, 1 dedo no vazio anda. Durante o gesto só transforma o svg (o alvo do toque não sai da tela)
  var xy = function (e) { var b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, mexeZ = function (p, m1, s) {
    var v = p.v, k = Math.max(1, Math.min(10, p.k0 * s)), K = v.kb * k, wx = v.ix(p.m[0]), wy = v.iy(p.m[1]); s = k / p.k0; p.z = k < 1.02 && p.pin ? null : { k: k, x: wx - (m1[0] - v.W / 2) / K - v.mx, y: wy + (m1[1] - v.H / 2) / K - v.my };
    var g = $('#pl-s'); if (g) { g.style.transformOrigin = '0 0'; g.style.transform = 'matrix(' + s + ',0,0,' + s + ',' + (m1[0] - s * p.m[0]) + ',' + (m1[1] - s * p.m[1]) + ')'; }
  }, fimZ = function (p) { if (p.z !== undefined) PL.z = p.z; plDes(); };
  c.onwheel = function (e) { if (PL.ev || PL.mao) return; e.preventDefault(); var p = { v: PL.v, k0: PL.z ? PL.z.k : 1, m: xy(e), pin: true }; mexeZ(p, p.m, e.deltaY < 0 ? 1.25 : 0.8); fimZ(p); };
  c.onpointermove = function (e) {
    if (dedos[e.pointerId]) dedos[e.pointerId] = xy(e);
    if (pin) { var q = Object.keys(dedos).map(function (i) { return dedos[i]; }); if (q.length > 1) mexeZ(pin, [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) / pin.d); return; }
    if (pan && ini && !PL.arrId && !PL.arrAb) { var m1 = xy(e); if (!pan.foi && Math.hypot(m1[0] - pan.m[0], m1[1] - pan.m[1]) < 10) return; pan.foi = true; plSegFim(); mexeZ(pan, m1, 1); return; }
    if (PL.arrN) { plNotaMexe(c, e); return; }
    if (PL.mao) { plMaoMexe(c, e); return; }
    if (PL.seg && Math.hypot(e.clientX - PL.seg.x, e.clientY - PL.seg.y) > 8) plSegFim();
    if (PL.ev) { ptMexe(c, e); return; }
    if (ini && PL.arrAb) { plAbMexe(c, e, ini); return; }
    if (!ini || !PL.arrId) return; if (!PL.arr && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) < 8) return;
    var b = c.getBoundingClientRect(), x = PL.v0.ix(e.clientX - b.left), y = PL.v0.iy(e.clientY - b.top), o = plAmb(PL.k).ob[PL.arrId]; if (!o) return; var w = plPar(PL.geo, o.w);
    PL.arr = { id: PL.arrId, x: x, y: y, t: w ? Math.max(0, Math.min(w.L, (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d))) : 0 };
    c.innerHTML = plSvg(PL.geo, c.clientWidth, c.clientHeight);
  };
  c.onpointerdown = function (e) {
    if (!PL.mao && !PL.ev && !plMaoAuto()) {
      if (e.isPrimary) { dedos = {}; pin = pan = null; } dedos[e.pointerId] = xy(e); var ks = Object.keys(dedos);
      if (ks.length === 2) { var A = dedos[ks[0]], Bq = dedos[ks[1]]; if (pan && pan.foi) fimZ(pan); pan = null; plSegFim(); ini = null; PL.arrN = PL.ar0 = PL.arr = PL.arrId = PL.arrAb = null; plDes(); pin = { v: PL.v, k0: PL.z ? PL.z.k : 1, m: [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2], d: Math.hypot(A[0] - Bq[0], A[1] - Bq[1]) || 1, pin: true }; try { c.setPointerCapture(e.pointerId); } catch (x) {} return; }
      if (ks.length > 2) return;
    } else { dedos = {}; pin = pan = null; }
    if (!PL.mao && plNotaBaixa(c, e)) return; if (!PL.mao && plMaoAuto()) PL.mao = { p: [], auto: true }; if (PL.mao) { plMaoBaixa(c, e); return; } plSegIni(c, e); if (PL.ev) { ptBaixa(c, e); return; } ini = [e.clientX, e.clientY]; PL.arr = null; PL.arrId = null; PL.v0 = PL.v;
    if (!PL.novoOb && !PL.novoPd && !PL.novaDg && !PL.novoPin && !PL.pinta && !PL.refN) { var bb = c.getBoundingClientRect(), hit = plObToca(PL.v.ix(e.clientX - bb.left), PL.v.iy(e.clientY - bb.top)); var hab = plAbPega(PL.v.ix(e.clientX - bb.left), PL.v.iy(e.clientY - bb.top)); PL.arrAb = hab && PL.sel && PL.sel[1] === hab.id && plPode() && plDono(hab.o) ? hab : null; if (!PL.arrAb && hit && plPode() && plDono(hit.o)) PL.arrId = hit.id; } pan = PL.z && PL.z.k > 1 && !PL.mao && (PL.geo.fech || !plPode() || PL.ca) ? { v: PL.v, k0: PL.z.k, m: xy(e) } : null; try { c.setPointerCapture(e.pointerId); } catch (x) {} };
  c.onpointerup = function (e) {
    delete dedos[e.pointerId]; if (pin) { if (!Object.keys(dedos).length) { var pf = pin; pin = null; fimZ(pf); } return; }
    if (pan && pan.foi) { var pq = pan; pan = null; ini = null; PL.seg = null; fimZ(pq); return; } pan = null;
    if (PL.arrN) { plNotaSobe(); return; }
    if (PL.mao) { plMaoSobe(c, e); return; }
    if (plSegFim()) { ini = null; PL.arr = PL.ar0 = PL.arrAb = PL.arrId = null; plDes(); return; }
    if (PL.ev) { ptSobe(c, e); return; }
    if (PL.arrAb) { var fa = plAbSolta(); if (fa) { ini = null; return; } }
    if (!ini) return; var dx = e.clientX - ini[0], dy = e.clientY - ini[1], b = c.getBoundingClientRect(), g = PL.geo; ini = null;
    if (PL.arr) {
      var r = PL.arr, o = plAmb(PL.k).ob[r.id], rr = plOb(r.id, o, PL.modo, g); PL.arr = null; PL.arrId = null; PL.sel = ['ob', r.id];
      if (rr.travas >= plNT(o)) aviso('A posição está travada pela medida. Limpe a distância para arrastar.', true, 4000);
      else if (o.tipo === 'recuo') plSet(['ob', r.id, 't'], Math.round(r.t)); else { plSet(['ob', r.id, 'x'], Math.round(r.x)); plSet(['ob', r.id, 'y'], Math.round(r.y)); }
      PL.campo = 0; PL.txt = ''; plDes(); return;
    }
    PL.arrId = null;
    if (Math.hypot(dx, dy) > 26) { if (!g.fech && plPode() && !PL.ca) { PL.sel = null; PL.campo = 0; PL.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 180) : dy < 0 ? 90 : -90; PL.angD = null; plDes(); } return; }
    plToca(e.clientX - b.left, e.clientY - b.top);
  };
  c.onpointercancel = function () { dedos = {}; pin = pan = null; ini = null; PL.arrN = null; PL.ar0 = null; PL.arr = null; PL.arrId = null; PL.arrAb = null; plSegFim(); if (PL.mao) { if (PL.mao.p.length > 8) { plMaoSobe(c, { pointerId: PL.mao.id }); return; } PL.mao = PL.mao.auto ? null : { p: [] }; } plDes(); };
  c.addEventListener('touchstart', function (e) { if (PL.mao || plMaoAuto()) e.preventDefault(); }, { passive: false }); c.addEventListener('touchmove', function (e) { if (PL.mao) e.preventDefault(); }, { passive: false });
}
function plObToca(x, y) { var best = null, v = PL.v; plObs(PL.k, PL.modo, PL.geo).forEach(function (r) { if (!plCaVe(r.o)) return; var d = r.tipo === 'recuo' || r.tipo === 'coluna' || r.tipo === 'mureta' || r.tipo === 'ponto' ? Math.hypot(r.c[0] - x, r.c[1] - y) : 1e9, den = dentro(r.pol, x, y); if (den || d < 16 / v.k) { var s = (r.tipo === 'ponto' ? -1e3 : 0) + (den ? 0 : d) + (r.viga || r.tipo === 'rebaixo' ? 1e6 : 0); if (!best || s < best.s) best = { s: s, id: r.id, o: r.o }; } }); return best; }
function plToca(px, py) {
  var g = PL.geo, v = PL.v, x = v.ix(px), y = v.iy(py), raio = 24 / v.k, best = null;
  if (PL.novaDg) { plDgToca(x, y, raio); return; }
  if (PL.novoPd) { plPdNovo(x, y); return; }
  if (PL.novoOb) { plObNovo(PL.novoOb, x, y); return; }
  if (PL.refN) { var pr = null; g.ws.forEach(function (w) { var t = Math.max(0, Math.min(w.L, (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d))), d = Math.hypot(w.a[0] + Math.cos(w.d) * t - x, w.a[1] + Math.sin(w.d) * t - y); if (d < raio * 1.4 && (!pr || d < pr[0])) pr = [d, w.id]; }); if (pr) plRefToca(pr[1]); return; }
  if (PL.novoPin) { var pw = null; if (!PL.ca) g.ws.forEach(function (w) { var t = (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d), tt = Math.max(0, Math.min(w.L, t)), d = Math.hypot(w.a[0] + Math.cos(w.d) * tt - x, w.a[1] + Math.sin(w.d) * tt - y); if (d < raio && (!pw || d < pw[0])) pw = [d, w.id, tt]; }); plPinNovo(pw ? { w: pw[1], t: pw[2], z: 1200 } : { x: x, y: y, z: PL.ca === 't' ? plAlt(PL.k, PL.modo, x, y) : 0 }); return; }
  if (PL.sel && PL.sel[0] === 'ab' && plPode()) { var ca = (plAmb(PL.k).ab || {})[PL.sel[1]], cw = ca && plPar(g, ca.w); if (cw) { var ds = Math.hypot(cw.a[0] - x, cw.a[1] - y), df = Math.hypot(cw.b[0] - x, cw.b[1] - y); if (Math.min(ds, df) < raio) { plAbRefPoe(PL.sel[1], ds < df ? 's' : 'f'); return; } var lad = plAbLinha(ca, cw, x, y, raio); if (lad) { plAbRefPoe(PL.sel[1], lad); return; } } }
  if (PL.sel && PL.sel[0] === 'ob' && plPode()) { var sp = plAmb(PL.k).ob[PL.sel[1]], so = plObToca(x, y), wp = null; if (sp && sp.tipo === 'ponto' && !so) { g.ws.forEach(function (w) { var t = Math.max(0, Math.min(w.L, (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d))), d = Math.hypot(w.a[0] + Math.cos(w.d) * t - x, w.a[1] + Math.sin(w.d) * t - y); if (d < raio && (!wp || d < wp[0])) wp = [d, w]; }); if (wp) { plPisoRef(PL.sel[1], wp[1]); return; } } }
  if (!PL.pinta) {
    plPins(PL.k).forEach(function (p) { var q = plPinXY(p.o, g), d = q ? Math.hypot(q[0] - x, q[1] - y) : 1e9; if (d < raio && (!best || d < best[0])) best = [d, ['pin', p.id]]; });
    var ho = plObToca(x, y); if (ho && !best) best = [0, ['ob', ho.id]];
    if (!best && !PL.ca) (g.dg || []).forEach(function (q) { var a = g.ws[q.i].a, b = g.ws[q.j].a, d = Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y); if (d < raio && (!best || d < best[0])) best = [d, ['dg', q.key]]; });
    plPd(PL.k, PL.modo).forEach(function (p) { if (p.id === 'geral') return; var d = Math.hypot(p.o.x - x, p.o.y - y); if (d < raio && (!best || d < best[0])) best = [d, ['pd', p.id]]; });
    if (!best) g.ws.forEach(function (w) { plAbs(PL.k, w.id, PL.modo).forEach(function (o) { var p = plPos(o.o, w, PL.modo), t = p[0] + p[1] / 2, d = Math.hypot(w.a[0] + Math.cos(w.d) * t - x, w.a[1] + Math.sin(w.d) * t - y); if (d < Math.max(raio, Math.min(p[1] / 2, raio * 2)) && (!best || d < best[0])) best = [d, ['ab', o.id]]; }); });
  }
  if (!best) g.ws.forEach(function (w) { var t = (x - w.a[0]) * Math.cos(w.d) + (y - w.a[1]) * Math.sin(w.d); t = Math.max(0, Math.min(w.L, t)); var d = Math.hypot(w.a[0] + Math.cos(w.d) * t - x, w.a[1] + Math.sin(w.d) * t - y); if (d < raio && (!best || d < best[0])) best = [d, ['par', w.id]]; });
  if (PL.pinta) { if (best && dsPodeTec()) { plSet(['par', best[1][1], PL.pinta], !plAmb(PL.k).par[best[1][1]][PL.pinta]); plDes(); } return; }
  if (PL.ca && best && ['par', 'ab', 'pd'].indexOf(best[1][0]) >= 0) best = null;
  PL.txt = ''; PL.campo = 0;
  var nt0 = plNotaPega(px, py); if (nt0) { plNota(nt0); return; }
  if (best && best[1][0] === 'pin') { PL.sel = best[1]; plDes(); plFotos('pin', best[1][1]); return; }
  if (best) PL.sel = best[1];
  else if (g.fech && plPode() && !PL.sel && !PL.ca && dentro(g.ps.slice(0, -1), x, y)) {
    plPdNovo(x, y); return;
  } else PL.sel = null;
  plDes();
}
function plPainel() {
  var el = $('#pl-p'), g = PL.geo, cs = plCampos(), s = PL.sel, pode = plPode(), a = plAmb(PL.k), h = '', bt = [], inf = '', av = '';
  if (PL.campo >= cs.length) PL.campo = 0;
  var B = function (id, t, cl) { bt.push('<button class="pl-b ' + (cl || '') + '" data-pb="' + id + '">' + t + '</button>'); };
  if (PL.mao) { el.innerHTML = '<div class="pl-i">Desenhe o ambiente com o dedo, sem levantar. Depois você põe as medidas.</div><div class="pl-l"><button class="pl-b" data-pb="maox">Cancelar</button></div>'; plLigar(); return; }
  if (PL.novaDg) { el.innerHTML = '<div class="pl-i">Toque ' + (PL.novaDg.length ? 'no <b>outro canto</b> da diagonal (saindo do ' + (PL.novaDg[0] + 1) + ').' : 'no <b>primeiro canto</b> da diagonal.') + '</div><div class="pl-l"><button class="pl-b" data-pb="dgsem">Cancelar</button></div>'; plLigar(); return; }
  if (s && s[0] === 'dg' && plDgIx(s[1])[0] < 0) s = PL.sel = null;
  if (PL.novoPd) { el.innerHTML = '<div class="pl-i">Toque no lugar onde mediu a altura.</div><div class="pl-l"><button class="pl-b" data-pb="semPd">Cancelar</button></div>'; plLigar(); return; }
  if (PL.novoPt) { el.innerHTML = ptEscolha(); plLigar(); return; }
  if (PL.novoOb && PL.novoOb.indexOf('ponto') === 0) { el.innerHTML = plPisoEscolha(); plLigar(); return; }
  if (PL.novoOb || PL.refN) { el.innerHTML = '<div class="pl-i">' + (PL.refN ? (PL.ev ? 'Toque na linha que é a <b>referência</b>.' : 'Toque na parede que é a <b>linha de referência</b>.') : PL.novoOb === '?' ? 'O que existe ali?' : 'Toque onde fica ' + (PL.novoOb === 'mureta' ? 'a mureta (perto da parede de onde ela sai)' : PL.novoOb === 'recuo' ? 'o recuo (na parede)' : PL.novoOb === 'viga' ? 'a viga' : PL.novoOb === 'rebaixo' ? 'o rebaixe (perto da parede)' : 'a coluna') + '. Depois pode arrastar.') + '</div><div class="pl-l">' + (PL.novoOb === '?' ? '<button class="pl-b on" data-pb="ob_coluna">Coluna</button><button class="pl-b on" data-pb="ob_mureta">Mureta</button><button class="pl-b on" data-pb="ob_viga">Viga</button><button class="pl-b on" data-pb="ob_recuo">Recuo / buraco</button><button class="pl-b on" data-pb="ob_rebaixo">Rebaixe do teto</button>' : '') + '<button class="pl-b" data-pb="semOb">Cancelar</button></div>'; plLigar(); return; }
  if (PL.novoPin) { el.innerHTML = '<div class="pl-i">' + (PL.novoPin === 'nota' ? 'Toque no lugar da anotação.' : 'Toque no lugar da foto (parede, canto ou piso).') + '</div><div class="pl-l"><button class="pl-b" data-pb="semPin">Cancelar</button></div>'; plLigar(); return; }
  if (s && s[0] === 'pin') { el.innerHTML = '<div class="pl-i">Ponto de foto: <b>' + esc(((a.pin || {})[s[1]] || {}).nome || '') + '</b></div><div class="pl-l"><button class="pl-b on" data-pb="fotosPin">Fotos (' + plFotosL('pin', s[1]).length + ')</button>' + (dsPodeTec() ? '<button class="pl-b" data-pb="nomePin">Renomear</button><button class="pl-b x" data-pb="apagaPin">Apagar</button>' : '') + '<button class="pl-b" data-pb="solta">Fechar</button></div>'; plLigar(); return; }
  if (PL.mais && !s && !PL.ev) { el.innerHTML = '<div class="pl-m">' + [].concat(pode ? [['pisop', 'No piso (ralo, esgoto…)'], ['pisot', 'No teto (aquecedor, luz…)'], ['ob', 'Coluna, mureta, viga, recuo, rebaixe'], ['npd', 'Altura no ponto']] : [], dsPodeTec() ? [['nota', 'Anotação'], ['pin', 'Ponto de foto'], ['prp', 'Rodapé'], ['prt', 'Rodateto']] : []).map(function (q) { return '<button class="pl-b" data-pb="' + q[0] + '">' + q[1] + '</button>'; }).join('') + '<button class="pl-b on" data-pb="maisx">Voltar</button></div>'; plLigar(); return; }
  if (PL.pinta) {
    el.innerHTML = '<div class="pl-i">Toque nas paredes que têm ' + (PL.pinta === 'rp' ? 'rodapé' : 'rodateto') + '.</div><div class="pl-l"><button class="pl-b" data-pb="todas">Todas</button><button class="pl-b" data-pb="nenhuma">Nenhuma</button><button class="pl-b on" data-pb="pronto">Pronto</button></div>'; plLigar(); return;
  }
  if (PL.ev && !(s && (s[0] === 'ab' || s[0] === 'par' || s[0] === 'ob')) || s && s[0] === 'pt') { if (s && s[0] === 'pt' && !ptPos(PL.k, PL.modo, g, s[1])) s = PL.sel = null; if (!s && !PL.ev) { plPainel(); return; } var pp = ptPainel(B); inf = pp[0]; av = pp[1]; }
  else if (s && s[0] === 'par') {
    var w = g.ws.filter(function (x) { return x.id === s[1]; })[0]; if (!w) { PL.sel = null; plPainel(); return; }
    inf = 'Parede ' + w.nome + (PL.modo === 'f' && plTem(w.w.ini) ? ' · inicial ' + mm(w.w.ini) : '') + (w.w.por && w.w.em && PL.modo === 'f' ? ' · ' + esc(w.w.por) : ''); av = plAvisoPar(w, PL.modo);
    if (pode && plTemEst(g)) B('atual', 'Atualizar medidas', 'on'); B('ant', '‹'); B('prox', '›'); B('pontos', 'Pontos (' + ptLista(PL.k, PL.modo, s[1]).length + ')', 'on'); B('fotos', 'Fotos (' + plFotosL('par', s[1]).length + ')'); if (dsPodeTec()) B('pin', '+ Ponto de foto');
    if (pode) { B('porta', '+ Porta'); B('janela', '+ Janela'); B('vao', '+ Vão'); B('vazado', '+ Vazado'); B('recuo', '+ Recuo'); B('baixa', plBaixa(w, PL.modo) ? 'Até o teto' : 'Meia altura', plBaixa(w, PL.modo) ? 'on' : ''); }
    if (dsPodeTec()) { B('rp', 'Rodapé', w.w.rp ? 'on' : ''); B('rt', 'Rodateto', w.w.rt ? 'on' : ''); }
    if (pode) B('apaga', 'Apagar', 'x'); B('solta', 'Fechar');
  } else if (s && s[0] === 'ab') {
    var o = (a.ab || {})[s[1]]; if (!o) { PL.sel = null; plPainel(); return; }
    inf = PLA[o.tipo] + (PL.modo === 'f' && plTem(o.larg) ? ' · inicial ' + mm(o.larg) + (plTem(o.alt) ? ' × ' + mm(o.alt) : '') : '');
    var wp = g.ws.filter(function (x) { return x.id === o.w; })[0]; if (wp) { if (pode && !PL.d3) inf += ' · toque na linha do chão do lado que quer medir'; var ps = plPos(o, wp, PL.modo); if (ps[0] < -1 || ps[0] + ps[1] > wp.L + 1) av = 'Passa da parede'; }
    if (pode) { if (plDono(o)) B('abtipo', 'Virar ' + PLA[PLX[o.tipo]].toLowerCase()); B('abcfg', 'Configurar', 'on'); [g.hor ? 's' : 'f', g.hor ? 'f' : 's'].forEach(function (z, i) { B('ref' + z, i ? 'Da direita →' : '← Da esquerda', plAbRef(o, PL.modo) === z ? 'on' : ''); }); B('apaga', 'Apagar', 'x'); } B('solta', 'Fechar');
  } else if (s && s[0] === 'ob') {
    var ob = (a.ob || {})[s[1]]; if (!ob) { PL.sel = null; plPainel(); return; }
    inf = (ob.tipo === 'ponto' ? esc((ob.nome ? ob.nome + ' · ' : '') + (PTP[ob.mod] || PTP.pret)[0]) + ' · medidas do centro · toque na parede de onde quer medir' : plObN(ob)) + (PL.modo === 'f' && plTem(ob.larg) ? ' · inicial ' + [ob.larg, ob.prof, ob.alt].filter(plTem).map(mm).join(' × ') : '') + (PL.ev || PL.d3 ? '' : ' · arraste para mover'); var ro = plOb(s[1], ob, PL.modo, g);
    if (ro && ro.tipo !== 'recuo' && g.fech && !dentro(g.ps.slice(0, -1), ro.c[0], ro.c[1])) av = 'Está fora do ambiente'; if (ro && ro.tipo === 'recuo' && (ro.t - ro.larg / 2 < -1 || ro.t + ro.larg / 2 > ro.w.L + 1)) av = 'Passa da parede';
    if (ob.tipo === 'ponto') { if (PL.d3) B('obver', 'Ver no ' + (plCaDe(ob) === 't' ? 'teto' : 'piso'), 'on'); if (pode) { g.ws.forEach(function (w) { B('rfp_' + w.id, 'Da ' + w.nome, plRef(ob, 1, PL.modo) === w.id || plRef(ob, 2, PL.modo) === w.id ? 'on' : ''); }); B('obcfg', 'Configurar'); B('obig', '+ Igual'); } B('obfotos', 'Fotos (' + plFotosL('pin', s[1]).length + ')'); if (pode && plDono(ob)) { B('obnome', 'Nome'); B('obtroca', 'Trocar modelo'); B('obgeo', plRed(ob) ? 'Virar retangular' : 'Virar redondo'); } if (pode) B('apaga', 'Apagar', 'x'); } else if (pode && ob.tipo === 'recuo' && ro) { if (plDono(ob)) B('rcfora', ob.fora ? 'Virar recuo (para dentro)' : 'Virar ressalto (para fora)', 'on'); [g.hor ? 's' : 'f', g.hor ? 'f' : 's'].forEach(function (z, i) { B('rcl_' + z, i ? 'Da direita →' : '← Da esquerda', plRef(ob, 1, PL.modo) === plRcViz(ro.w, z).id ? 'on' : ''); }); B('apaga', 'Apagar', 'x'); } else if (pode) { B('ref1', plRef(ob, 1, PL.modo) ? 'Mudar referência 1' : '+ Referência'); if (plNT(ob) === 2) B('ref2', plRef(ob, 2, PL.modo) ? 'Mudar referência 2' : '+ Referência 2'); if ((plVg(ob) || ob.tipo === 'mureta') && plDono(ob)) B('gira', 'Girar'); if (ob.tipo === 'rebaixo' && plDono(ob)) B('rbsolto', ob.solto ? 'De parede a parede' : 'Só um pedaço'); B('apaga', 'Apagar', 'x'); } B('solta', 'Fechar');
  } else if (s && s[0] === 'dg') { var di = plDgIx(s[1]), dr = (g.dg || []).filter(function (q) { return q.key === s[1]; })[0]; inf = 'Diagonal do canto ' + (di[0] + 1) + ' ao ' + (di[1] + 1) + ' (por dentro)'; if (dr) inf += ' · no desenho ' + mm(Math.round(dr.real)); av = plDgAviso(g); if (pode && dr) B('dgx', 'Apagar', 'x'); B('solta', 'Fechar'); }
  else if (!s && PL.ca && !PL.d3) inf = plCaPainel(B, pode);
  else if (s) { inf = 'Pé-direito neste ponto'; if (pode) B('apaga', 'Apagar', 'x'); B('solta', 'Fechar'); } else if (g.fech) {
    var fal = g.ws.filter(function (x) { return !x.med; }); inf = fal.length ? 'Falta medir: ' + fal.map(function (x) { return x.nome; }).join(', ') : PL.d3 ? 'Toque na parede, no piso ou no teto para abrir' : 'Toque na parede para ver · dentro para pé-direito';
    if (g.gap) av = 'Não fecha: faltam ' + mm(g.gap) + ' mm. Confira as medidas.'; else if (plDgAviso(g)) av = plDgAviso(g); else if (g.aj > 2) av = 'Cantos ajustados até ' + mm(g.aj) + '° para fechar';
    if (fal.length && pode) B('medir', 'Medir ' + fal[0].nome, 'on');
    if (pode && plTemEst(g)) B('atual', 'Atualizar medidas', 'on');
    if (PL.d3 && !av && !plPd(PL.k, PL.modo).some(function (p) { return p.v > 0; })) av = 'Pé-direito não medido (desenhado com 2600)';
    if (PL.d3) { B('cap', 'Piso'); B('cat', 'Teto'); if (mvPode()) B('gx', '🎨 Piso e parede'); }
    if (dsPodeTec()) B('mais', '+ Adicionar', 'on');
    var fpt = ptFalta(PL.k, PL.modo); if (fpt) inf += ' · pontos sem medida: ' + fpt;
    if (pode && !PL.d3 && g.ws.length > 3) B('dg', '+ Diagonal'); if (dsPodeTec()) B('faltas', 'Falta medir (' + plFaltas().n + ')');
    if (pode && !PL.d3) B('abrir', 'Reabrir');
  } else if (pode) { if (g.ws.length > 1) B('fechar', 'Fechar planta', 'on'); if (g.ws.length) B('mao', 'Redesenhar com o dedo'); if (!g.ws.length) { B('dig', 'Digitar as medidas', PL.dig ? 'on' : ''); inf = 'Desenhe o ambiente com o dedo no quadro, sem levantar'; } if (plTemEst(g)) B('atual', 'Atualizar medidas', 'on'); if (g.ws.length) { B('npd', '+ Altura no ponto'); B('volta', 'Apagar última'); } } else inf = g.ws.length ? 'Planta ainda aberta' : 'Nenhuma planta';
  if (inf) h += '<div class="pl-i">' + inf + '</div>'; if (av) h += '<div class="pl-i a">⚠ ' + esc(av) + '</div>';
  if (bt.length) h += '<div class="pl-l">' + bt.join('') + '</div>';
  if (pode || dsPodeTec()) h += plTeclas(cs, pode);
  else h += '<div class="pl-l">' + cs.filter(function (c) { return plTem(c[2]); }).map(function (c) { return '<span class="pl-ch">' + c[0] + '<i>' + mm(c[2]) + (c[3] ? '°' : '') + '</i></span>'; }).join('') + '</div>';
  el.innerHTML = h; plLigar();
}
function plTeclas(cs, pode) {
  var emMv = PL.sel && PL.sel[0] === 'mv'; if (emMv && !mvPode()) return ''; var novo = !PL.sel && !PL.geo.fech; if (PL.sel && PL.sel[0] === 'pt') novo = false; if (novo && !PL.geo.ws.length && !PL.dig) return ''; if ((novo && !pode) || ((PL.d3 || PL.ev || PL.ca) && !PL.sel)) return '';
  var h = '<div class="pl-g">' + cs.map(function (c, i) { var v = i === PL.campo && PL.txt !== '' ? PL.txt : plTem(c[2]) ? mm(c[2]) + (c[3] ? '°' : '') : c[4] != null ? mm(c[4]) : novo && c[3] && PL.angD != null ? mm(PL.angD) + '°' : '—'; return '<button class="pl-ch' + (i === PL.campo ? ' on' : '') + '" data-pc="' + i + '">' + esc(c[0]) + '<i>' + esc(v) + '</i></button>'; }).join('') +
    '<button class="pl-b" id="pl-tr">' + (TR.dev ? '● Trena' : 'Trena') + '</button></div>';
  var D = function (d, t) { return novo ? '<button data-pd="' + d + '" class="' + (plNorm(PL.dir - d) === 0 ? 'on' : '') + '">' + t + '</button>' : '<button disabled></button>'; }, K = function (t) { return '<button data-pk="' + t + '">' + t + '</button>'; };
  if ((PL.d3 || emMv) && PL.tec3 !== PL.sel[1]) return h; // no 3D o teclado só abre ao tocar no campo
  return h + '<div class="pl-k">' + K('1') + K('2') + K('3') + (novo ? D(90, '↑') : '<button data-pk="⌫">⌫</button>') + K('4') + K('5') + K('6') + (novo ? D(-90, '↓') : '<button data-pk="C" style="font-size:13px">Limpar</button>') + K('7') + K('8') + K('9') + (novo ? D(180, '←') : '<button data-pb="solta" style="font-size:13px">Sair</button>') + K(',') + K('0') + (novo ? '<button data-pk="⌫">⌫</button>' : '<button data-pk="ok" class="ok" style="grid-column:span 2">✓</button>') + (novo ? D(0, '→') + '<button data-pk="ok" class="ok" style="grid-column:span 4">✓ Adicionar parede</button>' : '') + '</div>';
}
function plLigar() {
  plBotVolta(); var el = $('#pl-p'), each = function (s, f) { [].forEach.call(el.querySelectorAll(s), f); };
  each('[data-pc]', function (b) { b.onclick = function () { PL.campo = Number(b.dataset.pc); PL.txt = ''; if (PL.sel && (PL.d3 || PL.sel[0] === 'mv')) { var abriu = PL.tec3 !== PL.sel[1]; PL.tec3 = PL.sel[1]; if (!PL.d3 && abriu) { plDes(); return; } } plPainel(); }; });
  each('.pl-l', function (d, i) { var n = 'r' + i + (PL.sel ? PL.sel[0] : PL.ev ? 'ev' : ''); PL.rol = PL.rol || {}; d.scrollLeft = PL.rol[n] || 0; d.onscroll = function () { PL.rol[n] = d.scrollLeft; }; });
  each('[data-pk]', function (b) { b.onclick = function () { var t = b.dataset.pk; if (t === 'ok') { plOk(); return; } if (t === '⌫') { if (PL.txt !== '') PL.txt = PL.txt.slice(0, -1); } else if (t === 'C') { plLimpa(); return; } else if (PL.txt.length < 8 && !(t === ',' && PL.txt.indexOf(',') >= 0)) PL.txt += t; plDigita(); }; });
  each('[data-pd]', function (b) { b.onclick = function () { PL.dir = Number(b.dataset.pd); PL.angD = null; if (PL.campo) PL.campo = 0; plDes(); }; });
  each('[data-pb]', function (b) { b.onclick = function () { plAcao(b.dataset.pb); }; });
  if ($('#pl-tr')) $('#pl-tr').onclick = dsTrena;
}
// digitar só troca o número do campo (o painel não é refeito: nada corre de lugar)
function plDigita() { var c = plCampos()[PL.campo], i = document.querySelector('#pl-p [data-pc="' + PL.campo + '"] i'); if (!i || !c) { plPainel(); return; } i.textContent = PL.txt !== '' ? PL.txt : plTem(c[2]) ? mm(c[2]) + (c[3] ? '°' : '') : c[4] != null ? mm(c[4]) : '—'; }
function plEditavel(c) { if (c[1] && c[1][0] === 'mv') return mvPode(); if (c[1] && c[1][0] === 'tec' && /^dg[if]_/.test(c[1][1])) return plPode(); return plPode() || (dsPodeTec() && c[1] && (c[1][0] === 'tec' || ['esp', 'rph', 'rpe', 'rth', 'rte'].indexOf(c[1][2]) >= 0)); }
function plLimpa() { var c = plCampos()[PL.campo]; PL.txt = ''; if (c && c[1] && c[1][0] === 'mv') { plPainel(); return; } if (c && c[1] && plEditavel(c) && plTem(c[2])) plSet(c[1], null); plDes(); }
function plOk() {
  var cs = plCampos(), c = cs[PL.campo], v = PL.txt === '' ? null : c[3] ? Number(PL.txt.replace(',', '.')) : dsMm(PL.txt), g = PL.geo;
  if (!c) return;
  if (!PL.sel && !g.fech && !PL.ev && !PL.ca) { // parede nova
    if (c[3]) { // ângulo interno com a parede anterior
      if (!(v > 5 && v < 355)) { aviso('Ângulo entre 5 e 355.', true); return; }
      var u = g.ws[g.ws.length - 1]; PL.angD = v; PL.dir = u.d * 180 / Math.PI + (g.hor ? v - 180 : 180 - v); PL.txt = ''; PL.campo = 0; plDes(); return;
    }
    if (!(v > 0 && v < 100000)) { aviso('Digite a medida.', true); return; }
    plNova(v); return;
  }
  if (v == null && PL.sel && PL.sel[0] === 'pt') { PL.campo = (PL.campo + 1) % cs.length; plDes(); return; }
  if (v == null && PL.sel && PL.sel[0] === 'mv') { PL.tec3 = ''; plDes(); return; }
  if (v == null) { plProx(); return; }
  if (!plEditavel(c)) { aviso('Sem permissão para alterar aqui.', true); return; }
  if (!(v >= 0) || v > 100000 || (c[3] && !(v > 5 && v < 355))) { aviso('Valor inválido.', true); return; }
  if (c[1][0] === 'mv') { var mq = mvSel(); if (!mq || v > 20000 || ['x', 'base'].indexOf(c[1][2]) < 0 && !(v >= 50)) { aviso('Valor inválido.', true); return; } plSet(c[1], v); PL.txt = ''; PL.tec3 = ''; plDes(); return; }
  if (c[1][0] === 'tec' && /^dg/.test(c[1][1]) && !(v > 0)) { aviso('Medida inválida.', true); return; }
  if (c[1][0] === 'par' && (c[1][2] === 'ini' || c[1][2] === 'fina') && !(v > 0)) { aviso('Medida inválida.', true); return; }
  plSet(c[1], v); PL.txt = '';
  var prox = PL.sel && (PL.sel[0] === 'ab' || PL.sel[0] === 'ob' || PL.sel[0] === 'pt') ? cs.findIndex(function (x, i) { return i > PL.campo && !plTem(x[2]) && x[4] == null; }) : -1;
  if (prox > 0) { PL.campo = prox; plDes(); }
  else if (PL.sel && PL.sel[0] === 'par' && PL.campo === 0) plProx();
  else plDes();
}
function plNova(v) {
  var g = PL.geo, f = PL.modo === 'f', id = dsId('w'), ord = g.ws.length ? Math.max.apply(0, g.ws.map(function (w) { return w.w.ord || 0; })) + 1000 : 1000;
  if (PL.angD != null && g.ws.length) plSet(['par', g.ws[g.ws.length - 1].id, f ? 'fang' : 'ang'], PL.angD);
  if (f) plSet(['par', id, 'fonly'], true); plSet(['par', id, 'dir'], Math.round(plNorm(PL.dir) * 100) / 100); plSet(['par', id, 'ord'], ord);
  if (v != null) plSet(['par', id, f ? 'fina' : 'ini'], Math.round(v * 10) / 10);
  PL.txt = ''; PL.campo = 0; PL.angD = null; PL.dir = plProxDir(); plDes(); return id;
}
// próxima parede sem medida; acabou → solta
function plProx() {
  PL.geo = plGeo(PL.k, PL.modo); var ws = PL.geo.ws, i = ws.findIndex(function (w) { return PL.sel && w.id === PL.sel[1]; }), p = null;
  if (PL.ev || PL.ca) { PL.sel = null; PL.campo = 0; PL.txt = ''; plDes(); return; }
  if (PL.sel && PL.sel[0] === 'par') for (var q = 1; q <= ws.length; q++) { var w = ws[(i + q) % ws.length]; if (!w.med) { p = w; break; } }
  PL.sel = p ? ['par', p.id] : null; PL.campo = 0; PL.txt = ''; plDes();
}
function plAcao(b) {
  var g = PL.geo, a = plAmb(PL.k), s = PL.sel, f = PL.modo === 'f';
  if (b === 'mais' || b === 'maisx') { PL.mais = b === 'mais'; PL.sel = null; plDes(); return; } PL.mais = false;
  if (mvAcao(b) || ptAcao(b)) return;
  if (b === 'solta') { PL.sel = null; PL.txt = ''; PL.campo = 0; }
  else if (b === 'ant' || b === 'prox') { var i = g.ws.findIndex(function (w) { return w.id === s[1]; }); PL.sel = ['par', g.ws[(i + (b === 'prox' ? 1 : g.ws.length - 1)) % g.ws.length].id]; PL.txt = ''; PL.campo = 0; }
  else if (b === 'fotos') { plFotos('par', s && s[0] === 'par' ? s[1] : PL.ca ? (PL.ca === 't' ? 'teto' : 'piso') : PL.ev); return; } // na vista da parede não há seleção
  else if (b === 'fotosPin') { plFotos('pin', s[1]); return; }
  else if (b === 'abtipo') plSet(['ab', s[1], 'tipo'], PLX[a.ab[s[1]].tipo]);
  else if (b === 'recuo') plRcNovo(PL.ev || s[1]);
  else if (b.indexOf('rcl_') === 0) { plRcRef(s[1], b.slice(4)); return; }
  else if (b === 'rcfora') plSet(['ob', s[1], 'fora'], !a.ob[s[1]].fora);
  else if (b === 'baixa') { var pb = a.par[s[1]]; if (!plBaixa({ w: pb }, PL.modo)) plSet(['par', s[1], f ? 'falt' : 'alt'], 1100); else { if (plTem(pb.falt)) plSet(['par', s[1], 'falt'], null); if (plTem(pb.alt)) { if (plDono(pb)) plSet(['par', s[1], 'alt'], null); else aviso('A altura veio da medida inicial: só quem fez pode tirar.', true, 4000); } } PL.geo = plGeo(PL.k, PL.modo); PL.txt = ''; PL.campo = Math.max(0, plCampos().findIndex(function (c) { return /alt$/.test(c[1][2]); })); }
  else if (b === 'npd') { PL.sel = null; PL.novoPd = true; }
  else if (b === 'semPd') PL.novoPd = false;
  else if (b === 'ob') { PL.sel = null; PL.novoOb = '?'; }
  else if (b.indexOf('ob_') === 0) PL.novoOb = b.slice(3);
  else if (b === 'semOb') { PL.novoOb = ''; PL.refN = 0; PL.troca = ''; }
  else if (b === 'ref1' || b === 'ref2') PL.refN = Number(b.slice(3));
  else if (b === 'gira' && a.ob[s[1]].tipo === 'mureta') { var mw = plPar(g, a.ob[s[1]].w), mo = plOb(s[1], a.ob[s[1]], PL.modo, g), mp = g.ws.filter(function (w) { return mw && Math.abs(Math.sin(w.d - mw.d)) > 0.5; })[0]; if (mp) { plSet(['ob', s[1], 'x'], Math.round(mo.c[0])); plSet(['ob', s[1], 'y'], Math.round(mo.c[1])); plSet(['ob', s[1], 'w'], mp.id); } }
  else if (b === 'gira') { var ow = plPar(g, a.ob[s[1]].w), al = g.ws.filter(function (w) { return ow && Math.abs(Math.sin(w.d - ow.d)) > 0.5; })[0]; if (al) { plSet(['ob', s[1], 'w'], al.id); plSet(['ob', s[1], 'r1'], al.id); ['d1', 'fd1', 'fr1'].forEach(function (c) { if (plTem(a.ob[s[1]][c]) && (temP('dosadm') || c !== 'd1')) plSet(['ob', s[1], c], null); }); } }
  else if (b === 'rbsolto') { var rbo = a.ob[s[1]], rbr = plOb(s[1], rbo, PL.modo, g); if (rbr) { plSet(['ob', s[1], 'x'], Math.round(rbr.c[0])); plSet(['ob', s[1], 'y'], Math.round(rbr.c[1])); } plSet(['ob', s[1], 'solto'], !rbo.solto); }
  else if (b === 'dg') { PL.sel = null; PL.novaDg = []; }
  else if (b === 'dgsem') PL.novaDg = null;
  else if (b === 'dgx') { if (!confirm('Apagar a diagonal?')) return; var dt = a.tec || {}; if (plTem(dt['dgf_' + s[1]])) plSet(['tec', 'dgf_' + s[1]], null); if (plTem(dt['dgi_' + s[1]])) { if (temP('dosadm')) plSet(['tec', 'dgi_' + s[1]], null); else aviso('A diagonal inicial só quem fez pode tirar.', true, 4000); } PL.sel = null; }
  else if (b === 'faltas') { plFaltasTela(); return; }
  else if (b === 'gx') { gxFolha(); return; }
  else if (b === 'cax') { PL.ca = ''; PL.sel = null; if (PL.volta3) { PL.volta3 = false; plDes(); pl3d(); return; } }
  else if (b === 'cap' || b === 'cat') { plCaAbre(b.slice(2)); return; }
  else if (b === 'calista') { plCaLista(); return; }
  else if (b === 'obver') { var ov = s[1]; plCaAbre(plCaDe(a.ob[ov])); PL.sel = ['ob', ov]; }
  else if (b === 'obgeo') plGeom(s[1], plRed(a.ob[s[1]]) ? 'ret' : 'red');
  else if (b === 'obcfg') { plPisoCfg(s[1]); return; }
  else if (b === 'obig') plPisoIgual(s[1]);
  else if (b === 'obfotos') { plFotos('pin', s[1]); return; }
  else if (b.indexOf('rfp_') === 0) { plPisoRef(s[1], plPar(g, b.slice(4))); return; }
  else if (b === 'pisop' || b === 'pisot') { if (!PL.d3) PL.ca = b.slice(4); PL.sel = null; PL.nPos = []; PL.troca = ''; PL.novoOb = 'ponto?' + b.slice(4); }
  else if (b.indexOf('ptp_') === 0 && PL.troca) { var to = b.slice(4), ti = PL.troca; plSet(['ob', ti, 'mod'], to); if (a.ob[ti].geom) plSet(['ob', ti, 'geom'], null); ['larg', 'prof', 'flarg', 'fprof'].forEach(function (c) { if (plTem(a.ob[ti][c]) && (temP('dosadm') || c[0] === 'f')) plSet(['ob', ti, c], null); }); PL.troca = ''; PL.novoOb = ''; PL.sel = ['ob', ti]; PL.campo = 0; }
  else if (b.indexOf('ptp_') === 0) { PL.novoOb = 'ponto:' + b.slice(4); PL.nPos = []; }
  else if (b === 'obtroca') { PL.troca = s[1]; PL.novoOb = 'ponto?' + (PTP[a.ob[s[1]].mod] || PTP.pret)[4]; }
  else if (b === 'obnome') { var on2 = prompt('Nome do ponto (ex.: tanque)', a.ob[s[1]].nome || ''); if (on2 != null) plSet(['ob', s[1], 'nome'], on2.trim().slice(0, 100) || null); }
  else if (b === 'desfPos') { var up = (PL.nPos || []).pop(); if (up) plSet([up[0], up[1], 'apagado'], true); }
  else if (b === 'nota') { PL.sel = null; PL.novoPin = 'nota'; }
  else if (b === 'mao') plMao(true);
  else if (b === 'maox') plMao(false);
  else if (b === 'dig') PL.dig = !PL.dig;
  else if (b === 'atual') { plAtualiza(); return; }
  else if (b === 'abcfg') { plAbCfg(s[1]); return; }
  else if (b === 'refs' || b === 'reff') { plAbRefPoe(s[1], b.slice(3)); return; }
  else if (b === 'pin') PL.novoPin = true;
  else if (b === 'semPin') PL.novoPin = false;
  else if (b === 'nomePin') { var nn = prompt('Nome do ponto', a.pin[s[1]].nome || ''); if (nn && nn.trim()) plSet(['pin', s[1], 'nome'], nn.trim().slice(0, 100)); }
  else if (b === 'apagaPin') { if (!confirm('Apagar este ponto? As fotos continuam no ambiente.')) return; plSet(['pin', s[1], 'apagado'], true); PL.sel = null; }
  else if (b === 'medir') { PL.sel = ['par', g.ws.filter(function (x) { return !x.med; })[0].id]; PL.campo = 0; }
  else if (PLA[b]) { var id = dsId('b'); if (f) plSet(['ab', id, 'fonly'], true); plSet(['ab', id, 'w'], PL.ev || s[1]); plSet(['ab', id, 'tipo'], b); plSet(['ab', id, 'ref'], g.hor ? 's' : 'f'); PL.sel = ['ab', id]; PL.campo = 0; PL.txt = ''; }
  else if (b === 'ref') { plAbRefPoe(s[1], plAbRef(a.ab[s[1]], PL.modo) === 's' ? 'f' : 's'); return; }
  else if (b === 'rp' || b === 'rt') plSet(['par', s[1], b], !a.par[s[1]][b]);
  else if (b === 'prp' || b === 'prt') PL.pinta = b.slice(1);
  else if (b === 'todas' || b === 'nenhuma') g.ws.forEach(function (w) { if (!!w.w[PL.pinta] !== (b === 'todas')) plSet(['par', w.id, PL.pinta], b === 'todas'); });
  else if (b === 'pronto') PL.pinta = '';
  else if (b === 'apaga') {
    if (!confirm('Apagar?')) return; var it = (a[s[0]] || {})[s[1]] || {};
    plSet([s[0], s[1], f && !it.fonly ? 'foff' : 'apagado'], true); PL.sel = null; PL.txt = '';
  } else if (b === 'volta') { var u = g.ws[g.ws.length - 1]; plSet(['par', u.id, f && !u.w.fonly ? 'foff' : 'apagado'], true); PL.txt = ''; PL.dir = u.dir; plDes(); PL.dir = plProxDir(); }
  else if (b === 'abrir') { plSet(['tec', 'fech'], false); PL.dir = plProxDir(); }
  else if (b === 'fechar') {
    var e = g.ps[g.ps.length - 1], gap = Math.hypot(e[0], e[1]);
    if (g.ws.length < 3 || gap > 300) { // falta a última parede: liga até o início (fica para medir)
      PL.dir = Math.atan2(-e[1], -e[0]) * 180 / Math.PI; PL.angD = null; var nid = plNova(null); plSet(['par', nid, 'est'], Math.round(gap));
      plSet(['tec', 'fech'], true); PL.geo = plGeo(PL.k, PL.modo); PL.sel = ['par', nid];
    } else plSet(['tec', 'fech'], true);
  }
  plDes();
}
// trena na planta: vale para o campo marcado e já confirma
function plTrena(v) { PL.txt = String(v).replace('.', ','); var c = plCampos()[PL.campo]; if (c && c[3]) { PL.txt = ''; aviso('Este campo é ângulo.', true); plPainel(); return; } aviso(mm(v) + ' mm'); plOk(); }
// teclado do computador / trena em modo teclado
var PLT = { s: '', t: 0 };
window.addEventListener('keydown', function (e) {
  if (S.tela !== 'dosp' || $('#pl-fo') || $('#ds-v') || PL.pinta || PL.novoOb || PL.novoPin || PL.novoPd || PL.novaDg || PL.novoPt || PL.refN || PL.mao || !$('#pl-p')) { return; }
  if (e.ctrlKey && !e.altKey && /^[zy]$/i.test(e.key)) { e.preventDefault(); plVolta(e.key.toLowerCase() === 'y' || e.shiftKey); return; }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (Date.now() - PLT.t > 4000) PLT.s = ''; PLT.t = Date.now();
  if (e.key === 'Enter') { e.preventDefault(); if (PLT.s) { var v = dsMm(PLT.s); if (v >= 0 && !(plCampos()[PL.campo] || [])[3]) PL.txt = String(v).replace('.', ','); } PLT.s = ''; plOk(); }
  else if (e.key === 'Backspace') { PLT.s = PLT.s.slice(0, -1); PL.txt = PL.txt.slice(0, -1); plDigita(); }
  else if (e.key === 'Escape') plAcao('solta');
  else if (/^Arrow/.test(e.key) && !PL.sel && !PL.geo.fech) { e.preventDefault(); PL.dir = { ArrowRight: 0, ArrowLeft: 180, ArrowUp: 90, ArrowDown: -90 }[e.key]; PL.angD = null; plDes(); }
  else if (/^[\d.,]$/.test(e.key)) { PLT.s += e.key; PL.txt += e.key === '.' ? ',' : e.key; plDigita(); }
  else if (/^[cm ]$/i.test(e.key)) PLT.s += e.key;
});
window.addEventListener('resize', function () { if (S.tela === 'dosp' && !PL.d3) plDes(); });

// ---------------------------------------------------------------- fotos por parede e pontos de foto
function plPdNovo(x, y) { var id = dsId('p'); PL.novoPd = false; if (PL.modo === 'f') plSet(['pd', id, 'fonly'], true); plSet(['pd', id, 'x'], Math.round(x)); plSet(['pd', id, 'y'], Math.round(y)); PL.sel = ['pd', id]; PL.campo = 0; PL.txt = ''; plDes(); }
function plPins(k) { var p = plAmb(k).pin || {}; return dsVivos(p).map(function (i) { return { id: i, o: p[i] }; }); }
function plPinXY(o, g) { if (!o.w) return plTem(o.x) ? [Number(o.x), Number(o.y)] : null; var w = g.ws.filter(function (x) { return x.id === o.w; })[0]; if (!w) return null; var t = Math.min(w.L, Number(o.t) || 0); return [w.a[0] + Math.cos(w.d) * t, w.a[1] + Math.sin(w.d) * t]; }
function plPinNovo(o) {
  if (PL.novoPin === 'nota') { PL.novoPin = false; plNota(null, o); return; }
  PL.novoPin = false; var ws = PL.geo.ws, w = o.w && ws.filter(function (x) { return x.id === o.w; })[0], sug = !w ? (PL.ca === 't' ? 'Teto' : 'Piso') : o.t < 250 || o.t > w.L - 250 ? 'Canto da parede ' + w.nome : 'Parede ' + w.nome, n = prompt('Nome do ponto (ex.: canto da pia)', sug);
  if (n == null) { plDes(); return; }
  var id = dsId('q'); plSet(['pin', id, 'nome'], n.trim().slice(0, 100) || sug);
  ['w', 't', 'x', 'y', 'z'].forEach(function (c) { if (o[c] != null) plSet(['pin', id, c], typeof o[c] === 'number' ? Math.round(o[c]) : o[c]); });
  PL.sel = ['pin', id]; plDes(); plFotos('pin', id);
}
function plFotosL(tipo, id) { return dsFotosDe(PL.k).filter(function (x) { return x.m[tipo] === id; }); }
function plFotos(tipo, id) {
  var e = $('#pl-fo') || document.createElement('div'), w = PL.geo.ws.filter(function (x) { return x.id === id; })[0], fase = PL.modo === 'i' && temP('dosadm') ? 'ini' : 'tec', l = plFotosL(tipo, id);
  var bt = function (t, x) { return '<label class="bt" style="margin:0;text-align:center;font-size:15px">' + t + '<input type="file" accept="image/*" ' + x + ' hidden></label>'; };
  e.id = 'pl-fo'; e.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--fd);overflow:auto;padding:14px';
  e.innerHTML = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><b style="flex:1;font-size:17px">' + esc(tipo === 'par' ? (id === 'piso' ? 'Piso' : id === 'teto' ? 'Teto' : 'Parede ' + (w ? w.nome : '')) : (plAmb(PL.k).ob || {})[id] ? plCaNome(plAmb(PL.k).ob[id]) : ((plAmb(PL.k).pin || {})[id] || {}).nome || ((plAmb(PL.k).pt || {})[id] ? ptNome(plAmb(PL.k).pt[id]) : 'Ponto')) + '</b><button class="pl-b" id="pf-x">✕ Fechar</button></div>' +
    (dsPodeTec() ? '<div class="g2">' + bt('Tirar foto', 'capture="environment"') + bt('Da galeria', 'multiple') + '</div>' : '') +
    (l.length ? '<div class="ds-ft" style="grid-template-columns:1fr 1fr">' + l.map(function (x) { return '<div data-fv="' + esc(x.fid) + '"><img data-fi2="' + esc(x.fid) + '" alt="">' + (x.pend || x.m.leg ? '<small>' + (x.pend ? '⏫ ' : '') + esc(x.m.leg || '') + '</small>' : '') + '</div>'; }).join('') + '</div>' : '<div class="vazio">Nenhuma foto aqui.</div>');
  document.body.appendChild(e); PL.fo = [tipo, id];
  e.querySelector('#pf-x').onclick = function () { e.remove(); PL.fo = null; plDes(); };
  [].forEach.call(e.querySelectorAll('input[type=file]'), function (i) { i.onchange = function () { if (!i.files.length) return; var m = { amb: PL.k, fase: fase, cat: 'Detalhe' }; m[tipo] = id; var fo = (plAmb(PL.k).ob || {})[id]; if (tipo === 'pin') m.par = fo ? (plCaDe(fo) === 't' ? 'teto' : 'piso') : ((plAmb(PL.k).pin || {})[id] || (plAmb(PL.k).pt || {})[id] || {}).w || ''; dsFotoNova(i.files, m); i.value = ''; }; });
  [].forEach.call(e.querySelectorAll('[data-fv]'), function (b) { b.onclick = function () { dsVer(b.dataset.fv); }; });
  dsMinis();
}

// miniatura no ambiente
function plMini(k) {
  var pl = PL, W = 320, H = 190, m = plParedes(k, 'f').some(function (w) { return dsFina(w.w) != null; }) ? 'f' : 'i';
  if (!plParedes(k, m).length) m = 'i';
  if (!plParedes(k, m).length) return '';
  PL = { k: k, modo: m, sel: ['x', 'x'], dir: 0, pinta: '' }; var s = plSvg(plGeo(k, m), W, H).replace('id="pl-s"', 'style="width:100%;height:auto;display:block"'); PL = pl; return s;
}

// ---------------------------------------------------------------- 3D
function pl3dLib(ok) {
  var l = ['lib/three.min.js', 'lib/OrbitControls.js'], um = function () {
    if (!l.length) { ok(); return; } var u = l.shift(); if (u.indexOf('three') > 0 ? window.THREE : THREE.OrbitControls) { um(); return; }
    var s = document.createElement('script'); s.src = u; s.onload = um; s.onerror = function () { aviso('Não consegui abrir o 3D (sem internet?).', true); }; document.head.appendChild(s);
  }; um();
}
function pl3d() {
  var g = plGeo(PL.k, PL.modo); if (g.ws.length < 2) { aviso('Desenhe as paredes primeiro.', true); return; }
  aviso('Abrindo o 3D…', false, 0); pl3dLib(function () { aviso(''); try { pl3dMonta(g); } catch (e) { pl3dFecha(); aviso('3D: ' + e.message, true, 5000); } });
}
function pl3dFecha() { var d = PL.d3; if (!d) return; PL.d3 = null; var pp = $('#pl-p'), px = document.querySelector('.pl-x'); if (pp && px) px.appendChild(pp); if ($('#pl-fo')) $('#pl-fo').remove(); PL.novoPin = false; cancelAnimationFrame(d.raf); window.removeEventListener('resize', d.rs); ftFim(d); pl3dSolta(d.cena); gxFim(); d.r.dispose(); if (d.r.forceContextLoss) d.r.forceContextLoss(); d.el.remove(); }
function pl3dSolta(c) { c.traverse(function (o) { if (o.isDirectionalLight) o.dispose(); if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map && !(o.material.map.userData || {}).fixo) o.material.map.dispose(); o.material.dispose(); } }); }
function pl3dRefaz() { var d = PL.d3, v = d.C; d.C = pl3dCena(PL.k, PL.modo, PL.geo); d.cena = d.C.cena; pl3dSolta(v.cena); d.rs(); }
// alturas e formas em mm; cena: x = x, y = altura, z = -y
function pl3dCena(k, m, g) {
  var T = THREE, cena = new T.Scene(), t = plAmb(k).tec || {}, paredes = [], chao = null; cena.background = null; cena.environment = GX.env;
  var V = function (p, h) { return new T.Vector3(p[0], h || 0, -p[1]); }, ps = g.fech ? g.ps.slice(0, -1) : g.ps;
  if (ps.length > 2) { // piso
    var sh = new T.Shape(ps.map(function (p) { return new T.Vector2(p[0], p[1]); })), piso = new T.Mesh(new T.ShapeGeometry(sh), gxMatPiso(t)); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; piso.userData.ca = 'p'; cena.add(piso); chao = piso;
  }
  g.ws.forEach(function (w, i) {
    var n = plDentro(w, g), esp = Number(w.w.esp) || Number(t.esp) || 150, ha = ptH(k, m, w, 0), hb = ptH(k, m, w, w.L), L = w.L, grupo = new T.Group();
    var H = function (x) { return ha + (hb - ha) * x / (L || 1); };
    var e0 = 0, prx = i < g.ws.length - 1 ? g.ws[i + 1] : g.fech && !g.gap ? g.ws[0] : null, e1 = prx && w.ai != null && w.ai < 179 ? Number(prx.w.esp) || Number(t.esp) || 150 : 0;
    var s = new T.Shape(); s.moveTo(-e0, 0); s.lineTo(L + e1, 0); s.lineTo(L + e1, hb); s.lineTo(-e0, ha); s.closePath();
    var abs = plAbs(k, w.id, m).map(function (x) {
      var p = plPos(x.o, w, m), a0 = Math.max(1, p[0]), a1 = Math.min(L - 1, p[0] + p[1]), pe = plJan(x.o) ? plN(x.o, 'peit', m) : 0, al = plN(x.o, 'alt', m); if (pe == null) pe = 1000; if (al == null) al = plJan(x.o) ? 1100 : 2100;
      return { id: x.id, o: x.o, a: a0, b: a1, z0: Math.max(0, pe), z1: Math.min(Math.min(H(a0), H(a1)) - 1, pe + al) };
    }).filter(function (x) { return x.b - x.a > 1 && x.z1 - x.z0 > 1; }).sort(function (x, y) { return x.a - y.a; });
    var recs = plObs(k, m, g).filter(function (r) { return r.tipo === 'recuo' && r.w.id === w.id; }).map(function (r) { var a0 = Math.max(1, r.t - r.larg / 2), a1 = Math.min(L - 1, r.t + r.larg / 2); return { rec: r, o: r.o, a: a0, b: a1, z0: Math.max(0, r.base), z1: Math.min(Math.min(H(a0), H(a1)) - 1, r.base + r.alt) }; }).filter(function (x) { return x.b - x.a > 1 && x.z1 - x.z0 > 1; });
    var res = recs.filter(function (x) { return x.rec.fora; }); recs = recs.filter(function (x) { return !x.rec.fora; });
    abs = abs.concat(recs).sort(function (x, y) { return x.a - y.a; });
    var postos = []; abs.forEach(function (x) { if (postos.some(function (y) { return x.a <= y.b && x.b >= y.a && x.z0 <= y.z1 && x.z1 >= y.z0; })) return; postos.push(x); x.ok = true; var z0 = Math.max(1, x.z0), q = new T.Path(); q.moveTo(x.a, z0); q.lineTo(x.a, x.z1); q.lineTo(x.b, x.z1); q.lineTo(x.b, z0); q.closePath(); s.holes.push(q); });
    if (chao) gxRente(L, cena, w, n); var mat = gxMat('parede', PL.sel && PL.sel[1] === w.id ? 0xc4b5fd : gxPar(t)), me = new T.Mesh(new T.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false }), mat);
    // base local: x ao longo da parede, y altura, z para fora
    var ux = new T.Vector3(Math.cos(w.d), 0, -Math.sin(w.d)), uy = new T.Vector3(0, 1, 0), uz = new T.Vector3(-n[0], 0, n[1]), M = new T.Matrix4().makeBasis(ux, uy, uz); M.setPosition(V(w.a));
    grupo.matrixAutoUpdate = false; grupo.matrix.copy(M); me.userData.w = w; grupo.add(me); me.castShadow = me.receiveShadow = true; grupo.add(new T.LineSegments(new T.EdgesGeometry(me.geometry, 20), new T.LineBasicMaterial({ color: 0x8d95a0, transparent: true, opacity: 0.35 })));
    var sT = new T.Shape(); sT.moveTo(-e0, ha); sT.lineTo(L + e1, hb); sT.lineTo(L + e1, hb + 10); sT.lineTo(-e0, ha + 10); sT.closePath(); var topo = new T.Mesh(new T.ExtrudeGeometry(sT, { depth: esp, bevelEnabled: false }), gxMat('fosco', 0x3a4048)); grupo.add(topo); // corte da parede escuro, como maquete
    var bx = new T.Mesh(new T.BoxGeometry(L + e1, 40, esp), gxMat('fosco', 0x3a4048)); bx.position.set((L + e1) / 2, 20, esp / 2); grupo.add(bx);
    var cx = function (x0, x1, z0, z1, p0, p1, cor, op) { var b = new T.Mesh(gxCaixa(x1 - x0, z1 - z0, p1 - p0, x0, z0), gxMat(cor === 0x9fd0ee ? 'vidro' : cor === 0x6b7280 ? 'metal' : cor === 0xd8bf9f || cor === 0xe9dccb ? 'mdf' : 'fosco', cor === 0xd8bf9f ? 0xb98a5a : cor === 0xe9dccb ? 0xa9794b : cor, cor === 0x9fd0ee ? 0.3 : op)); b.position.set((x0 + x1) / 2, (z0 + z1) / 2, (p0 + p1) / 2); b.castShadow = op == null && cor !== 0xfdfdfc; b.receiveShadow = op == null; grupo.add(b); };
    abs.forEach(function (x) {
      if (!x.o.tipo || !x.id) return; var n0 = grupo.children.length, so = PL.sel && PL.sel[1] === x.id, tp = x.o.tipo, z0 = Math.max(2, x.z0), q = Math.min(45, (x.b - x.a) / 8), mo = so ? 0x7c3aed : tp === 'porta' ? 0xe9dccb : 0xf4f6f8;
      if (tp === 'vao' || tp === 'vazado') cx(x.a, x.b, z0, x.z1, 0, 5, so ? 0x7c3aed : 0xffffff, so ? 0.4 : 0.05);
      else { // marco
        cx(x.a, x.a + q, z0, x.z1, -12, esp + 12, mo); cx(x.b - q, x.b, z0, x.z1, -12, esp + 12, mo); cx(x.a + q, x.b - q, x.z1 - q, x.z1, -12, esp + 12, mo);
        if (tp === 'porta') { cx(x.a + q + 3, x.b - q - 3, z0 + 3, x.z1 - q - 3, esp * 0.3, esp * 0.3 + 35, so ? 0x9b6cf0 : 0xd8bf9f); var mz = Math.min(x.z1 - 100, 1050); cx(x.b - q - 170, x.b - q - 50, mz - 10, mz + 10, esp * 0.3 - 45, esp * 0.3 - 25, 0x6b7280); cx(x.b - q - 70, x.b - q - 50, mz - 10, mz + 10, esp * 0.3 - 30, esp * 0.3, 0x6b7280); }
        else { cx(x.a + q, x.b - q, z0, z0 + q, -12, esp + 12, mo); var me2 = (x.a + x.b) / 2; cx(me2 - 18, me2 + 18, z0 + q, x.z1 - q, esp * 0.4, esp * 0.4 + 40, mo); cx(x.a + q, x.b - q, z0 + q, x.z1 - q, esp * 0.45, esp * 0.45 + 8, so ? 0x7c3aed : 0x9fd0ee, 0.35); }
      }
      grupo.children.slice(n0).forEach(function (b) { b.userData.ab = x.id; });
    });
    recs.forEach(function (x) { if (!x.ok) return; var c = PL.sel && PL.sel[1] === x.rec.id ? 0xc4b5fd : 0xffffff, d = x.rec.prof, n0 = grupo.children.length; cx(x.a, x.b, x.z0, x.z1, d, d + 10, c); cx(x.a - 10, x.a, x.z0, x.z1, 0, d, c); cx(x.b, x.b + 10, x.z0, x.z1, 0, d, c); cx(x.a, x.b, x.z0 - 10 < 0 ? 0 : x.z0 - 10, Math.max(x.z0, 1), 0, d, c); cx(x.a, x.b, x.z1, x.z1 + 10, 0, d, c); grupo.children.slice(n0).forEach(function (b) { b.userData.ob = x.rec.id; }); });
    res.forEach(function (x) { var n0 = grupo.children.length; cx(x.a, x.b, x.z0, x.z1, -x.rec.prof, 0, PL.sel && PL.sel[1] === x.rec.id ? 0xc4b5fd : 0xf3f4f5); var bo = grupo.children[n0], li = new T.LineSegments(new T.EdgesGeometry(bo.geometry), new T.LineBasicMaterial({ color: 0xaab4c0 })); bo.userData.ob = x.rec.id; li.position.copy(bo.position); grupo.add(li); });
    pt3d(k, m, g, w, grupo);
    if (w.w.rp) { var rh = Number(w.w.rph) || Number(t.rp_h) || 100, re = Number(w.w.rpe) || Number(t.rp_e) || 15, x0 = 0; abs.filter(function (x) { return x.z0 < rh; }).concat([{ a: L, b: L }]).forEach(function (x) { if (x.a - x0 > 1) cx(x0, x.a, 0, rh, -re, 0, 0xfdfdfc); x0 = Math.max(x0, x.b); }); }
    if (w.w.rt) { var th = Number(w.w.rth) || Number(t.rt_h) || 60, te = Number(w.w.rte) || Number(t.rt_e) || 40, hm = Math.min(ha, hb); cx(0, L, hm - th, hm, -te, 0, 0xffffff); }
    var rot = pl3dTexto(w.nome + '  ' + mm(Math.round(w.L)) + (w.med ? '' : ' ?'), w.med ? '#14304f' : '#b45309'); rot.position.copy(V([(w.a[0] + w.b[0]) / 2 - n[0] * esp / 2, (w.a[1] + w.b[1]) / 2 - n[1] * esp / 2], (ha + hb) / 2 + 60)); cena.add(rot);
    cena.add(grupo); grupo.updateMatrixWorld(true); paredes.push({ g: grupo, me: me, baixo: bx, meio: V([(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], ha / 2), fora: uz, rot: rot, w: w });
  });
  var obs = [];
  plObs(k, m, g).forEach(function (r) {
    if (r.tipo === 'recuo') return; var h = plAlt(k, m, r.c[0], r.c[1]), a = r.viga || r.tipo === 'rebaixo', al = a ? r.alt : r.alt || h, cmp = r.viga ? r.t1 - r.t0 : r.tipo === 'rebaixo' ? r.prof : r.larg; if (!(cmp > 0)) return;
    if (r.tipo === 'ponto') { var pk = PL.sel && PL.sel[1] === r.id ? '#7c3aed' : PTC[r.mod[1]][1], pe3 = pt3dPeca(r.larg, r.prof, r.red, false, r.mod[1] !== 'ele' || r.red ? 'f' : 'p', pk); var pgr = new T.Matrix4().makeBasis(new T.Vector3(Math.cos(r.w.d), 0, -Math.sin(r.w.d)), new T.Vector3(Math.sin(r.w.d), 0, Math.cos(r.w.d)).multiplyScalar(r.teto ? 1 : -1), new T.Vector3(0, r.teto ? 1 : -1, 0)); pgr.setPosition(V(r.c, r.teto ? h : 0)); pe3.forEach(function (q) { q.userData.ob = r.id; q.userData.ca = r.teto ? 't' : 'p'; q.applyMatrix4(pgr); cena.add(q); obs.push(q); }); return; }
    var b = new T.Mesh(new T.BoxGeometry(cmp, al, a ? r.larg : r.prof), gxMat(a ? 'fosco' : 'parede', PL.sel && PL.sel[1] === r.id ? 0xc4b5fd : gxPar(t), a ? 0.5 : null)), mt = new T.Matrix4().makeBasis(new T.Vector3(r.u[0], 0, -r.u[1]), new T.Vector3(0, 1, 0), new T.Vector3(r.u[1], 0, r.u[0]));
    b.applyMatrix4(mt); var ce = r.viga ? [r.c[0] + r.u[0] * (r.t0 + r.t1) / 2, r.c[1] + r.u[1] * (r.t0 + r.t1) / 2] : r.c; b.position.copy(V(ce, a ? h - al / 2 : al / 2)); b.userData.ob = r.id; b.castShadow = b.receiveShadow = !a; cena.add(b); obs.push(b); var be = new T.LineSegments(new T.EdgesGeometry(b.geometry), new T.LineBasicMaterial({ color: 0xaab4c0 })); be.position.copy(b.position); be.quaternion.copy(b.quaternion); cena.add(be); if (a) b.userData.ca = be.userData.ca = 't';
  });
  var mvs = mv3d(k, g, cena, obs);
  // elemento marcado: linhas até as paredes de referência, com a medida
  if (PL.sel && PL.sel[0] === 'ob') plObs(k, m, g).forEach(function (r) {
    if (r.id !== PL.sel[1]) return; var hp = plAlt(k, m, r.c[0], r.c[1]), em = r.tipo === 'recuo' ? r.base + r.alt / 2 : r.teto || r.viga || r.tipo === 'rebaixo' ? hp : 15, LM = function (p, q, cor) { var l = new T.Line(new T.BufferGeometry().setFromPoints([p, q]), new T.LineBasicMaterial({ color: cor, depthTest: false })); l.renderOrder = 4; cena.add(l); };
    [1, 2].forEach(function (nq) { var R = plPar(g, plRef(r.o, nq, m)); if (!R) return; var z = plDistReal(r, R, g), nn = plDentro(R, g); if (z.d < 1) return; var a = V(z.p, em), b = V([z.p[0] - nn[0] * z.d, z.p[1] - nn[1] * z.d], em); LM(a, b, 0xdb2777); var tx = pl3dTexto((plDist(r.o, nq, m) == null ? '≈' : '') + mm(Math.round(z.d * 10) / 10), '#db2777'); tx.position.copy(a).add(b).multiplyScalar(0.5); cena.add(tx); });
    if (r.teto) LM(V(r.c, hp), V(r.c, 0), 0x94a3b8);
    var tn = pl3dTexto((r.tipo === 'ponto' ? r.o.nome || r.mod[0] : plObN(r.o)) + '  ' + (r.red ? 'Ø ' + mm(r.larg) : mm(r.larg) + ' × ' + mm(r.prof)), '#7c3aed'); tn.position.copy(V(r.c, em + (r.tipo === 'ponto' ? 90 : 160))); cena.add(tn);
  });
  var poe = PL.novoOb && PL.novoOb.indexOf('ponto:') === 0 ? PTP[PL.novoOb.slice(6)][4] : '', teto = null; if (chao) { teto = new T.Mesh(chao.geometry.clone(), new T.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: poe === 't' ? 0.22 : 0.1, side: T.DoubleSide, depthWrite: false })); teto.userData.ca = 't'; teto.material.visible = poe === 't'; teto.rotation.x = -Math.PI / 2; teto.position.y = plAlt(k, m, (cBB(g.ps)[0] + cBB(g.ps)[2]) / 2, (cBB(g.ps)[1] + cBB(g.ps)[3]) / 2); cena.add(teto); }
  var pins = []; plPins(k).forEach(function (p) {
    var q = plPinXY(p.o, g); if (!q) return; var b = new T.Mesh(new T.SphereGeometry(p.o.tipo === 'nota' ? 40 : 75, 20, 14), new T.MeshBasicMaterial({ color: p.o.tipo === 'nota' ? 0x1d4ed8 : PL.sel && PL.sel[1] === p.id ? 0x7c3aed : 0xdb2777 })); b.position.copy(V(q, Number(p.o.z) || 0)); b.userData.pin = p.id; cena.add(b);
    var rt = pl3dTexto(p.o.tipo === 'nota' ? '✎ ' + String(p.o.nome || '').split('\n')[0].slice(0, 40) : '📷 ' + plFotosL('pin', p.id).length + ' ' + (p.o.nome || ''), p.o.tipo === 'nota' ? '#1d4ed8' : '#db2777'); rt.position.copy(b.position).add(new T.Vector3(0, 260, 0)); cena.add(rt); var rl = new T.Line(new T.BufferGeometry().setFromPoints([b.position.clone(), rt.position.clone()]), new T.LineBasicMaterial({ color: p.o.tipo === 'nota' ? 0x1d4ed8 : 0xdb2777 })); b.add(rl); rl.position.copy(b.position).negate(); pins.push({ b: b, rt: rt, w: p.o.w });
  });
  var hem = new T.HemisphereLight(0xffffff, 0xb9ab98, GX.env ? 0.2 : 0.7); cena.add(hem); var l = new T.DirectionalLight(0xfff1dd, GX.env ? 1.0 : 0.9), bb = cBB(g.ps), rr = Math.hypot(bb[2] - bb[0], bb[3] - bb[1], 3000) * 0.65, sc = l.shadow.camera; l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 7; l.shadow.bias = -0.0008; l.shadow.normalBias = 12; sc.left = sc.bottom = -rr; sc.right = sc.top = rr; sc.near = 10; sc.far = rr * 5; l.target.position.set((bb[0] + bb[2]) / 2, 1000, -(bb[1] + bb[3]) / 2); cena.add(l); cena.add(l.target);
  return { cena: cena, paredes: paredes, pins: pins, piso: chao, teto: teto, poe: poe, obs: obs, mvs: mvs, hem: hem, sol: l, rr: rr };
}
// etiqueta: mesmo tamanho na tela em qualquer distância
function pl3dTexto(t, cor) {
  var c = document.createElement('canvas'), x = c.getContext('2d'), F = '700 34px system-ui,sans-serif'; x.font = F; var W = Math.ceil(x.measureText(t).width) + 40, H = 56; c.width = W; c.height = H;
  x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = cor || '#14304f'; x.lineWidth = 2; x.beginPath(); if (x.roundRect) x.roundRect(2, 2, W - 4, H - 4, 26); else x.rect(2, 2, W - 4, H - 4); x.fill(); x.stroke(); x.fillStyle = cor || '#14304f'; x.font = F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H / 2 + 2);
  var tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false; var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, toneMapped: false, depthTest: false, transparent: true, sizeAttenuation: false })); s.userData.px = [W / H * 24, 24]; s.center.set(0.5, 0); s.renderOrder = 5; s.layers.set(1); return s;
}
function pl3dMonta(g) {
  var T = THREE, k = PL.k, m = PL.modo, b = cBB(g.ps), el = document.createElement('div'); pl3dFecha();
  el.style.cssText = 'position:fixed;inset:0;z-index:40;background:#fff;display:flex;flex-direction:column';
  el.innerHTML = '<div id="p3c" style="flex:1;min-height:0;position:relative;touch-action:none;background:linear-gradient(#eef1f4 0%,#d5dae0 55%,#b9c0c8 100%)"><div class="p3f" style="top:calc(10px + env(safe-area-inset-top));left:10px;right:10px"><button class="pl-b" id="p3x">‹ Planta</button><span style="flex:1;min-width:0;text-align:center;font:600 13px system-ui;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(plAmb(k).nome) + ' · ' + (m === 'f' ? 'fina' : 'inicial') + '</span>' + PLVB + '</div><div class="p3f" style="right:10px;bottom:10px">' + (mvTodos(k, g).some(function (q) { return q.o.tp === 'rou' && q.o.rp !== 'sem'; }) ? '<button class="pl-b' + (PL.mvDentro ? ' on' : '') + '" id="p3i">Ver por dentro</button>' : '') + '<button class="pl-b" id="p3f">📷 Foto</button><button class="pl-b" id="p3t">De cima</button><button class="pl-b on" id="p3m">Medidas</button></div><div class="p3f" style="right:10px;bottom:62px"><button class="pl-b" data-vis="w">Paredes</button><button class="pl-b" data-vis="p">Piso</button><button class="pl-b" data-vis="t">Teto</button><button class="pl-b" data-vis="m">Móveis</button></div></div>';
  document.body.appendChild(el); el.appendChild($('#pl-p')); PL.sel = null; PL.ca = ''; PL.novaDg = null; PL.mais = false; PL.tec3 = ''; PL.txt = ''; PL.campo = 0; plPainel();
  var c = el.querySelector('#p3c'), r = new T.WebGLRenderer({ antialias: true, alpha: true }), C = (gxInit(r), pl3dCena(k, m, g)), cam = new T.PerspectiveCamera(38, 1, 50, 200000); cam.layers.enable(1); c.appendChild(r.domElement); r.domElement.style.display = 'block'; r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = true; r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  var alvo = new T.Vector3((b[0] + b[2]) / 2, 900, -(b[1] + b[3]) / 2), R = Math.max(b[2] - b[0], b[3] - b[1], 2600), o = new T.OrbitControls(cam, r.domElement); o.target.copy(alvo); o.enableDamping = true; o.dampingFactor = 0.15; o.maxPolarAngle = 1.5; o.minDistance = 600; o.maxDistance = R * 8;
  var cima = false, anima = null, vista = function (cm, ja) { var a = Math.tan(cam.fov * Math.PI / 360), D = Math.hypot(b[2] - b[0], b[3] - b[1], cm ? 0 : 2600) / 2 * 1.12 / Math.sin(Math.atan(a * Math.min(1, cam.aspect))), p = cm ? new T.Vector3(alvo.x, alvo.y + D, alvo.z + 1) : new T.Vector3(0.5, 0.78, 0.85).normalize().multiplyScalar(D).add(alvo); cima = cm; el.querySelector('#p3t').textContent = cm ? 'Girar 3D' : 'De cima'; if (ja) { cam.position.copy(p); o.update(); } else anima = { de: cam.position.clone(), ao: p, ta: o.target.clone(), t0: performance.now() }; };
  var d = { el: el, r: r, cena: C.cena, C: C, cam: cam, med: true, sujo: true };
  d.rs = function () { var W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; r.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); d.sujo = true; };
  d.quadro = function () { // parede entre a câmera e o ambiente fica transparente
    var V3 = pl3dOc(), esc1 = {}; d.C.cena.children.forEach(function (x) { if (x.userData.ca) x.visible = !V3[x.userData.ca] || d.C.poe === x.userData.ca; }); d.C.paredes.forEach(function (p) { p.g.visible = !V3.w; var f = cam.position.clone().sub(p.meio).dot(p.fora) > 0; p.g.children.forEach(function (x) { x.visible = x === p.baixo ? f : !f; }); p.rot.visible = d.med && !f && !V3.w; if (f) esc1[p.w.id] = 1; });
    d.C.mvs.forEach(function (x) { x.g.visible = !(PL.oc3 || {}).m && !esc1[x.w]; x.tx.visible = x.g.visible && d.med; });
    d.C.pins.forEach(function (p) { p.b.visible = p.rt.visible = !esc1[p.w] && !(p.w && V3.w); });
    var q = cam.position.clone().sub(o.target), an = Math.atan2(q.z, q.x) + 0.6, s = d.C.sol; s.position.copy(s.target.position).add(new T.Vector3(Math.cos(an) * 0.75, 1.5, Math.sin(an) * 0.75).multiplyScalar(d.C.rr * 1.3)); // a luz vem sempre do lado de quem olha
    var pe = 2 * Math.tan(cam.fov * Math.PI / 360) / (c.clientHeight || 600); d.C.cena.children.forEach(function (x) { if (x.isSprite) x.scale.set(x.userData.px[0] * pe, x.userData.px[1] * pe, 1); });
    var q0 = performance.now(); r.render(d.C.cena, cam); if (d.q0 && q0 - d.q0 < 400) { d.len = (d.len || 0) * 0.85 + (q0 - d.q0) * 0.15; d.nq = (d.nq || 0) + 1; if (d.nq > 25 && d.len > 60 && !d.leve) { d.leve = true; r.setPixelRatio(1); d.rs(); } } d.q0 = q0;
  };
  var loop = function () { if (c.clientHeight !== d.hh || c.clientWidth !== d.ww) { d.hh = c.clientHeight; d.ww = c.clientWidth; d.rs(); } d.raf = requestAnimationFrame(loop); if (anima) { var f = Math.min(1, (performance.now() - anima.t0) / 450), z = 1 - Math.pow(1 - f, 3); cam.position.lerpVectors(anima.de, anima.ao, z); o.target.lerpVectors(anima.ta, alvo, z); d.sujo = true; if (f === 1) anima = null; } if (o.update()) d.sujo = true; if (d.fazendo) return; if (d.sujo) { d.sujo = false; ftMexeu(d); d.quadro(); } else ftParado(d, cam, r); };
  PL.d3 = d; plPainel(); window.addEventListener('resize', d.rs); d.rs(); vista(false, true); o.addEventListener('start', function () { anima = null; }); o.addEventListener('change', function () { d.sujo = true; }); loop();
  el.querySelector('#p3x').onclick = function () { pl3dFecha(); plDes(); };
  if (el.querySelector('#p3i')) el.querySelector('#p3i').onclick = function () { PL.mvDentro = !PL.mvDentro; this.classList.toggle('on', PL.mvDentro); pl3dRefaz(); d.sujo = true; };
  var tags = function () { [].forEach.call(el.querySelectorAll('[data-vis]'), function (x) { x.classList.toggle('on', !(PL.oc3 || {})[x.dataset.vis]); }); o.maxPolarAngle = (PL.oc3 || {}).p ? 2.9 : 1.5; d.sujo = true; }; tags(); // sem o piso dá para olhar por baixo
  [].forEach.call(el.querySelectorAll('[data-vis]'), function (x) { x.onclick = function () { PL.oc3 = PL.oc3 || {}; PL.oc3[x.dataset.vis] = !PL.oc3[x.dataset.vis]; var so = PL.sel && PL.sel[0] === 'ob' && (plAmb(k).ob || {})[PL.sel[1]]; if (so && so.tipo === 'ponto' && PL.oc3[plCaDe(so)]) { PL.sel = null; plDes(); } tags(); }; });
  d.alvo = alvo; el.querySelector('#p3f').onclick = function () { ftFoto(d, cam, r); };
  el.querySelector('#p3t').onclick = function () { vista(!cima); };
  el.querySelector('#p3m').onclick = function () { d.med = !d.med; d.sujo = true; this.classList.toggle('on', d.med); };
  var p0 = null; r.domElement.addEventListener('pointerdown', function (e) { p0 = [e.clientX, e.clientY]; });
  r.domElement.addEventListener('pointerup', function (e) {
    if (!p0 || Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 8) return; var q = r.domElement.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam);
    var hp = PL.novoPin || PL.novoPd ? null : rc.intersectObjects(d.C.pins.filter(function (x) { return x.b.visible; }).map(function (x) { return x.b; }))[0];
    if (hp && ((plAmb(k).pin || {})[hp.object.userData.pin] || {}).tipo === 'nota') { plNota(hp.object.userData.pin); return; }
    if (hp) { PL.sel = ['pin', hp.object.userData.pin]; plDes(); plFotos('pin', hp.object.userData.pin); return; }
    var V3 = pl3dOc(), vpar = V3.w ? [] : d.C.paredes, alvos = vpar.filter(function (x) { return x.me.visible; }).map(function (x) { return x.me; }); vpar.forEach(function (x) { x.g.children.forEach(function (y) { if (y.visible && (y.userData.ob || y.userData.pt || (y.userData.ab && !PL.novoPin && !PL.novoOb && !PL.novoPd && !PL.refN && !PL.pinta))) alvos.push(y); }); }); alvos = alvos.concat(d.C.obs.filter(function (x) { return x.visible && x.parent.visible && !(x.userData.mv && (PL.novoPin || PL.novoOb || PL.novoPd || PL.refN || PL.pinta)); })); if (d.C.piso && d.C.piso.visible) alvos.push(d.C.piso); if (d.C.teto) { d.C.teto.updateMatrixWorld(); if (d.C.poe === 't') { if (rc.intersectObject(d.C.teto)[0]) alvos = [d.C.teto]; } else if (d.C.teto.visible && (V3.w || V3.p || cam.position.y < d.C.teto.position.y)) alvos.push(d.C.teto); } // olhando de cima o toque atravessa o teto
    var hit = rc.intersectObjects(alvos)[0]; if (!hit) return; var w = hit.object.userData.w, pt = hit.point, oid = hit.object.userData.ob;
    if (hit.object.userData.mv) { var hm = plAmb(k).mv[hit.object.userData.mv]; PL.volta3 = true; ptAbre(hm.w); PL.sel = ['mv', hit.object.userData.mv]; plDes(); mvCfg(hit.object.userData.mv); return; }
    if (PL.refN) { if (w) plRefToca(w.id); return; }
    if (PL.novoPd) { plPdNovo(pt.x, -pt.z); return; }
    if (PL.novoOb) { if (PL.novoOb !== '?') { var nt = PL.novoOb; plObNovo(nt, pt.x, -pt.z, w && w.id); if (nt === 'recuo' && w && PL.sel) plDes(); } return; }
    if (hit.object.userData.pt && !PL.novoPin && !PL.pinta) { var hid = hit.object.userData.pt; PL.volta3 = true; ptAbre(plAmb(k).pt[hid].w); PL.sel = ['pt', hid]; plDes(); return; }
    if (hit.object.userData.ab) { PL.sel = ['ab', hit.object.userData.ab]; PL.txt = ''; PL.campo = 0; plDes(); return; }
    if (oid && !PL.novoPin && !PL.pinta) { PL.sel = ['ob', oid]; PL.txt = ''; PL.campo = 0; plDes(); return; }
    if (PL.novoPin) { plPinNovo(w ? { w: w.id, t: Math.max(0, Math.min(w.L, (pt.x - w.a[0]) * Math.cos(w.d) + (-pt.z - w.a[1]) * Math.sin(w.d))), z: pt.y } : { x: pt.x, y: -pt.z, z: Math.max(0, Math.round(pt.y)) }); return; }
    if (PL.pinta) { if (w && dsPodeTec()) { plSet(['par', w.id, PL.pinta], !plAmb(k).par[w.id][PL.pinta]); plDes(); } return; }
    var so3 = PL.sel && PL.sel[0] === 'ob' && plAmb(k).ob[PL.sel[1]]; if (w && so3 && so3.tipo === 'ponto' && plPode()) { plPisoRef(PL.sel[1], w); return; } // ponto do piso/teto: a parede vira a referência
    PL.txt = ''; PL.campo = 0; if (w) { PL.volta3 = true; ptAbre(w.id); return; } if (!PL.sel && (hit.object === d.C.piso || hit.object === d.C.teto)) { plCaAbre(hit.object === d.C.teto ? 't' : 'p'); return; } PL.sel = null; plDes();
  });
}
