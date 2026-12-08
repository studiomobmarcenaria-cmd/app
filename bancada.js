// Studio Mob - BANCADA do esboço (04/12): pedra nos inferiores, cuba, cooktop e fogão de piso.
// Ambiente: tec.pd_t (pedra), pd_e espessura à vista, pd_f frontão, pd_a avanço na frente. Inferior: mv.pd 'n' = sem pedra.
// mv tp 'eqp' (fr cuba|cook; apoiado na pedra do inferior embaixo) · tp 'fgp' (fogão de piso, ocupa lugar como móvel)
var MVPD = { preto: ['Preto', '#2c2d2f', 'pedra'], verde: ['Verde escuro', '#2f3a34', 'pedra'], cinza: ['Cinza', '#85878a', 'pedra'], bege: ['Bege', '#cbb99c', 'pedra'], branco: ['Branco granito', '#dcdad5', 'pedra'], quartzo: ['Quartzo branco', '#f3f2ef', 'marmore'], marmore: ['Mármore branco', '#ebe9e6', 'marmore'], marrom: ['Marrom', '#5d4a3c', 'marmore'] };
var MVE = { cuba: 'Cuba', cook: 'Cooktop', fgp: 'Fogão de piso' };
MVD.eqp = { alt: 300, prof: 400, base: 900, cego: 0 }; MVD.fgp = { alt: 900, prof: 650, base: 0, cego: 0 };
// 08/12 ELETROS: mv tp 'ele' (fr = aparelho, ocupa lugar como móvel; base = do piso) · inferior fr 'vazio' + el = aparelho embaixo da pedra
// [nome, cor do corpo no desenho, cor 3D, material 3D, pontos que pede]
var MVEL = { gela: ['Geladeira', 'url(#gxi)', 0xc5c9cd, 'inox', ['ele']], side: ['Geladeira side by side', 'url(#gxi)', 0xc5c9cd, 'inox', ['ele']], frz: ['Freezer', 'url(#gxi)', 0xc5c9cd, 'inox', ['ele']], forno: ['Forno', '#1f2937', 0x1f2937, 'aparelho', ['ele']], micro: ['Micro-ondas', '#374151', 0x2b2f33, 'aparelho', ['ele']], llou: ['Lava-louças', 'url(#gxi)', 0xc5c9cd, 'inox', ['ele', 'agua', 'esg']], lrou: ['Lava-roupas', '#eef0f2', 0xeef0f2, 'fosco', ['ele', 'agua', 'esg']], seca: ['Secadora', '#eef0f2', 0xeef0f2, 'fosco', ['ele']], adega: ['Adega', '#1f2937', 0x1f2937, 'aparelho', ['ele']], coifa: ['Coifa', 'url(#gxi)', 0xc5c9cd, 'inox', ['ele']] };
MVD.ele = { alt: 1850, prof: 700, base: 0, cego: 0 };
function bcEq(o) { return o.tp === 'eqp' || o.tp === 'fgp' || o.tp === 'ele'; }
// desenho do aparelho de frente (x da esquerda, z do piso)
function bcElSvg(fr, ret, x, L, b, H, er) {
  var E = MVEL[fr] || MVEL.gela, c = er ? '#dc2626' : '#1f2937', h = ret(x, L, b, H, 'fill="' + E[1] + '" stroke="' + c + '" stroke-width="' + (er ? 2.5 : 1) + '"'), vd = 'fill="#111827" fill-opacity=".85"', pu = 'fill="#9aa3ad"';
  if (fr === 'gela' || fr === 'frz') { if (fr === 'gela') h += ret(x, L, b + H * 0.62, 4, 'fill="#475569"'); h += ret(x + 30, 14, b + H * (fr === 'gela' ? 0.4 : 0.45), H * 0.18, pu); }
  else if (fr === 'side') h += ret(x + L / 2 - 2, 4, b, H, 'fill="#475569"') + ret(x + L / 2 - 30, 12, b + H * 0.42, H * 0.2, pu) + ret(x + L / 2 + 18, 12, b + H * 0.42, H * 0.2, pu);
  else if (fr === 'forno') h += ret(x + 25, L - 50, b + 40, H - 160, vd) + ret(x + 40, L - 80, b + H - 100, 14, pu);
  else if (fr === 'micro') h += ret(x + 20, L * 0.65 - 20, b + 30, H - 60, vd) + ret(x + L * 0.72, L * 0.2, b + 30, H - 60, 'fill="#4b5563"');
  else if (fr === 'llou') h += ret(x, L, b + H - 90, 90, 'fill="#4b5563"') + ret(x + 60, L - 120, b + H - 140, 14, pu);
  else if (fr === 'lrou' || fr === 'seca') { var rr = Math.min(L, H) * 0.3; h += ret(x, L, b + H - 120, 120, 'fill="#cbd5e1"') +ret(x + L / 2 - rr, rr * 2, b + (H - 120) / 2 - rr, rr * 2, 'rx="' + 999 + '" ' + vd); }
  else if (fr === 'adega') h += ret(x + 20, L - 40, b + 40, H - 80, 'fill="#7f1d1d" fill-opacity=".55"');
  else if (fr === 'coifa') h = ret(x + L * 0.35, L * 0.3, b + 180, H - 180, 'fill="url(#gxi)" stroke="' + c + '"') + ret(x, L, b, 180, 'fill="url(#gxi)" stroke="' + c + '" stroke-width="' + (er ? 2.5 : 1) + '"');
  return h;
}
// aparelho em 3D: cx(x, l, z, h, p0, p1, cor, op, tipo) · p = distância da parede
function bcEl3d(fr, cx, x, L, b, H, P) {
  var E = MVEL[fr] || MVEL.gela, f = P, pu = function (px, pz, l, h) { cx(px, l, pz, h, f, f + 25, 0x9aa3ad, null, 'metal'); }, vd = function (px, pz, l, h) { cx(px, l, pz, h, f - 2, f + 2, 0x111418, null, 'aparelho'); };
  if (fr === 'coifa') { cx(x, L, b, 180, P - 480 > 0 ? P - 480 : 1, P, E[2], null, E[3]); cx(x + L * 0.35, L * 0.3, b + 180, H - 180, 1, 260, E[2], null, E[3]); return; }
  cx(x, L, b, H, 20, f - 2, E[2], null, E[3]);
  if (fr === 'gela' || fr === 'frz') { if (fr === 'gela') cx(x, L, b + H * 0.62, 5, f - 2, f + 1, 0x475569); pu(x + 30, b + H * (fr === 'gela' ? 0.4 : 0.45), 16, H * 0.18); }
  else if (fr === 'side') { cx(x + L / 2 - 2, 4, b, H, f - 2, f + 1, 0x475569); pu(x + L / 2 - 30, b + H * 0.42, 14, H * 0.2); pu(x + L / 2 + 16, b + H * 0.42, 14, H * 0.2); }
  else if (fr === 'forno') { vd(x + 25, b + 40, L - 50, H - 160); pu(x + 40, b + H - 100, L - 80, 14); }
  else if (fr === 'micro') { vd(x + 20, b + 30, L * 0.65 - 20, H - 60); }
  else if (fr === 'llou') { cx(x, L, b + H - 90, 90, f - 2, f + 1, 0x4b5563, null, 'fosco'); pu(x + 60, b + H - 140, L - 120, 14); }
  else if (fr === 'lrou' || fr === 'seca') { var rr = Math.min(L, H) * 0.3; vd(x + L / 2 - rr, b + (H - 120) / 2 - rr, rr * 2, rr * 2); cx(x, L, b + H - 120, 120, f - 2, f + 1, 0xcbd5e1, null, 'fosco'); }
  else if (fr === 'adega') cx(x + 20, L - 40, b + 40, H - 80, f - 2, f + 1, 0x7f1d1d, 0.6);
}
function bcCfg() { var t = plAmb(PL.k).tec || {}, n = function (c, d) { return plTem(t[c]) && isFinite(t[c]) ? Number(t[c]) : d; }; return { t: MVPD[t.pd_t] ? t.pd_t : 'preto', e: Math.max(10, Math.min(150, n('pd_e', 20))), f: n('pd_f', 100), a: n('pd_a', 20) }; }
function bcEsp(o) { return o.tp === 'inf' && o.pd !== 'n' ? bcCfg().e : 0; } // a altura do inferior já inclui a pedra
function bcNome(o) { return (o.nome ? o.nome + ' · ' : '') + (o.tp === 'fgp' ? MVE.fgp : o.tp === 'ele' ? (MVEL[o.fr] || MVEL.gela)[0] : MVE[o.fr] || 'Equipamento'); }
function bcInf(wid, x) { // inferior com pedra embaixo do ponto x
  var l = plAmb(PL.k).mv || {}, i = dsVivos(l).filter(function (k) { var o = l[k]; if (o.tp !== 'inf' || o.w !== wid) return false; var a = PL.arr && PL.arr.mv === k && PL.arr.x != null ? PL.arr.x : Number(o.x) || 0, g = PL.arr && PL.arr.mv === k && PL.arr.larg != null ? PL.arr.larg : mvNum(o, 'larg'); return x >= a - 1 && x <= a + g + 1; })[0]; return i ? { id: i, o: l[i] } : null;
}
function bcPos(r) { // encosta o equipamento em cima do inferior
  var q = bcInf(r.w.id, r.x + r.larg / 2); r.inf = q; r.alt = r.o.fr === 'cuba' ? 300 : 45; r.base = q ? mvNum(q.o, 'base') + mvNum(q.o, 'alt') : 900; var p = q ? mvNum(q.o, 'prof') : 600; r.off = Math.max(0, (p - r.prof) / 2 + (r.o.fr === 'cuba' ? 15 : 0));
}
function bcAvisos(r, g) {
  var av = [], k = PL.k, m = PL.modo, o = r.o; if (r.x < -1 || r.x + r.larg > r.w.L + 1) av.push('Passa da parede');
  var perto = function (gs, d) { return ptTodos(k, m, g, r.w.id).some(function (p) { return gs.indexOf(p.M[1]) >= 0 && Math.abs(p.t - (r.t + r.larg / 2)) < d; }) || plObs(k, m, g).some(function (q) { return q.tipo === 'ponto' && gs.indexOf(q.mod[1]) >= 0 && Math.hypot(q.c[0] - (r.w.a[0] + r.u[0] * (r.t + r.larg / 2)), q.c[1] - (r.w.a[1] + r.u[1] * (r.t + r.larg / 2))) < d; }); };
  if (o.tp === 'eqp') {
    var a = bcInf(r.w.id, r.x), b = bcInf(r.w.id, r.x + r.larg); if (!r.inf || !a || !b || [r.inf, a, b].some(function (q) { return q.o.pd === 'n'; })) av.push('Fora da bancada de pedra'); else if (r.prof > mvNum(r.inf.o, 'prof') - 60) av.push('Fundo demais para a bancada');
    if (r.inf && a && b && a.id !== b.id) av.push('Fica em cima da divisa de dois móveis'); if (o.fr === 'cuba' && r.inf && r.inf.o.fr === 'gav') av.push('Cuba em cima de gavetas');
    if (r.inf && r.inf.o.canto && !av.length) { var ip = mvPos(r.inf.id, r.inf.o, g), cx = r.x + r.larg / 2 - ip.x; if (r.inf.o.canto === 'esq' ? cx < ip.cl : cx > ip.larg - ip.cl) av.push('Em cima do canto cego'); }
    mvTodos(k, g, r.w.id).forEach(function (q) { if (q.o.tp === 'eqp' && q.id !== r.id) { var d = Math.max(q.x - r.x - r.larg, r.x - q.x - q.larg); if (d < -1) av.push('Em cima de: ' + bcNome(q.o)); else if (d < 300) av.push('Perto de ' + bcNome(q.o).toLowerCase() + ': ' + mm(Math.round(d))); } });
    if (o.fr === 'cuba' && !perto(['agua'], 600)) av.push('Sem ponto de água perto'); if (o.fr === 'cuba' && !perto(['esg'], 600)) av.push('Sem esgoto perto'); if (o.fr === 'cook' && !perto(['gas', 'ele'], 900)) av.push('Sem gás ou elétrica perto');
  } else if (o.tp === 'ele') { var pe = (MVEL[o.fr] || MVEL.gela)[4], nm = { ele: 'elétrica', agua: 'ponto de água', esg: 'esgoto' }; pe.forEach(function (z) { if (!perto([z], 1200)) av.push('Sem ' + nm[z] + ' perto'); }); }
  else if (!perto(['gas', 'ele'], 1000)) av.push('Sem gás ou elétrica perto');
  return av;
}
// ponto que serve a cuba/cooktop de cima: pode ficar dentro do inferior
function bcServe(r, g, p) { return r.o.tp === 'inf' && mvTodos(PL.k, g, r.w.id).some(function (q) { return q.o.tp === 'eqp' && q.inf && q.inf.id === r.id && (q.o.fr === 'cuba' ? ['agua', 'esg', 'ele'] : ['gas', 'ele']).indexOf(p.M[1]) >= 0; }); }
// ---------------------------------------------------------------- desenho na parede
function bcSvg(r, ret, er) { // r no quadro da parede
  var h = '', x = r.x, L = r.larg, b = r.base, o = r.o, c = er ? '#dc2626' : '#1f2937', s = er ? 2.5 : 1;
  if (o.tp === 'ele') return bcElSvg(o.fr, ret, x, L, b, r.alt, er);
  if (o.tp === 'fgp') { h += ret(x, L, b, r.alt, 'filter="url(#gxs)" fill="url(#gxi)" stroke="' + c + '" stroke-width="' + s + '"') + ret(x, L, b + r.alt - 25, 25, 'fill="#17191c"') + ret(x + 40, L - 80, b + 190, r.alt - 390, 'rx="4" fill="url(#gxa)"') + ret(x + 60, L - 120, b + r.alt - 180, 14, 'fill="#9aa3ad"'); for (var i = 0; i < 5; i++) h += ret(x + L * (0.16 + i * 0.155), 40, b + r.alt - 110, 40, 'rx="4" fill="#374151"'); return h; }
  if (o.fr === 'cook') return ret(x, L, b, 12, 'fill="#111418" stroke="' + c + '" stroke-width="' + s + '"') + [0.2, 0.5, 0.8].map(function (f) { return ret(x + L * f - 60, 120, b + 12, 26, 'rx="2" fill="#30353b"'); }).join('');
  return ret(x, L, b - 200, 200, 'fill="#cbd5e1" fill-opacity=".55" stroke="' + c + '" stroke-width="' + s + '" stroke-dasharray="5 3"') + ret(x, L, b, 8, 'fill="#9aa3ad"') + ret(x + L / 2 - 12, 24, b, 270, 'fill="#8d959d" stroke="#4b5563" stroke-width=".6"') + ret(x + L / 2 - 12, 110, b + 250, 24, 'rx="2" fill="#8d959d" stroke="#4b5563" stroke-width=".6"');
}
function bcPedraSvg(r, ret) { var p = bcCfg(), c = MVPD[p.t][1]; return ret(r.x, r.larg, r.topo - p.e, p.e, 'fill="' + c + '" stroke="' + mvEsc(c, 0.7) + '" stroke-width=".5"') + (p.f > 0 ? ret(r.x, r.larg, r.topo, p.f, 'fill="' + mvEsc(c, 1.08) + '" stroke="' + mvEsc(c, 0.7) + '" stroke-width=".5"') : ''); }
// ---------------------------------------------------------------- 3D
function bc3d(r, cx, G, g) {
  var T = THREE, x = r.x, L = r.larg, b = r.base, o = r.o, meio = function (p) { return g.hor ? p : r.w.L - p; }, peca = function (geo, xv, y, d, mat) { var m = new T.Mesh(geo, mat); m.position.set(meio(xv), y, -d); m.castShadow = true; m.userData.mv = r.id; G.add(m); return m; };
  var boca = function (xv, y, d, R) { peca(new T.CylinderGeometry(R, R, 14, 28), xv, y + 7, d, gxMat('aparelho', 0x15171a)); peca(new T.CylinderGeometry(R * 0.5, R * 0.6, 20, 24), xv, y + 12, d, gxMat('metal', 0x6b7280)); [0, Math.PI / 2].forEach(function (a) { var q = peca(new T.BoxGeometry(R * 2.5, 9, 10), xv, y + 28, d, gxMat('fosco', 0x1b1d20)); q.rotation.y = a; }); };
  var bocas = function (y, d0, p, n) { var l = n >= 5 ? [[0.2, 0.28, 48], [0.2, 0.74, 60], [0.8, 0.28, 60], [0.8, 0.74, 48], [0.5, 0.5, 78]] : [[0.27, 0.28, 48], [0.27, 0.74, 60], [0.73, 0.28, 60], [0.73, 0.74, 48]]; l.forEach(function (q) { boca(x + L * q[0], y, d0 + p * q[1], Math.min(q[2], L * 0.11)); }); };
  if (o.tp === 'ele') { bcEl3d(o.fr, cx, x, L, b, r.alt, r.prof); return; }
  if (o.tp === 'fgp') { cx(x, L, b + 60, r.alt - 85, 5, r.prof - 20, 0xc5c9cd, null, 'inox'); cx(x + 20, L - 40, b, 60, 30, r.prof - 60, 0x1b1d20, null, 'fosco'); cx(x, L, b + r.alt - 25, 25, 5, r.prof, 0x17191c, null, 'aparelho'); cx(x + 30, L - 60, b + 190, r.alt - 390, r.prof - 20, r.prof - 5, 0x15171a, null, 'aparelho'); cx(x + 60, L - 120, b + r.alt - 180, 16, r.prof - 5, r.prof + 25, 0xb4bac0, null, 'metal'); for (var i = 0; i < 5; i++) { var bt = peca(new T.CylinderGeometry(18, 20, 24, 20), x + L * (0.18 + i * 0.16), b + r.alt - 90, r.prof - 8, gxMat('metal', 0x9aa3ad)); bt.rotation.x = Math.PI / 2; } bocas(b + r.alt, 20, r.prof - 40, L > 700 ? 5 : 4); return; }
  if (o.fr === 'cook') { cx(x, L, b, 8, r.off, r.off + r.prof, 0x15171a, null, 'aparelho'); bocas(b + 8, r.off, r.prof, L > 650 ? 5 : 4); return; }
  // cuba: aro de inox, fundo escuro e torneira
  var A = 14, ip = r.inf && mvPos(r.inf.id, r.inf.o, g), fu = ip && bcCubas(ip, g).some(function (q) { return q.id === r.id; }), o0 = r.off, o1 = r.off + r.prof, F = 190;
  if (fu) { cx(x, A, b, 4, o0, o1, 0xc5c9cd, null, 'inox'); cx(x + L - A, A, b, 4, o0, o1, 0xc5c9cd, null, 'inox'); cx(x + A, L - 2 * A, b, 4, o0, o0 + A, 0xc5c9cd, null, 'inox'); cx(x + A, L - 2 * A, b, 4, o1 - A, o1, 0xc5c9cd, null, 'inox'); cx(x + A - 3, 3, b - F, F, o0 + A, o1 - A, 0xc5c9cd, null, 'inox'); cx(x + L - A, 3, b - F, F, o0 + A, o1 - A, 0xc5c9cd, null, 'inox'); cx(x + A, L - 2 * A, b - F, F, o0 + A - 3, o0 + A, 0xc5c9cd, null, 'inox'); cx(x + A, L - 2 * A, b - F, F, o1 - A, o1 - A + 3, 0xc5c9cd, null, 'inox'); cx(x + A, L - 2 * A, b - F, 3, o0 + A, o1 - A, 0xc5c9cd, null, 'inox'); peca(new T.CylinderGeometry(38, 38, 4, 28), x + L / 2, b - F + 5, o0 + r.prof / 2, gxMat('metal', 0x6b7280)); }
  else { cx(x, L, b, 3, o0, o1, 0xc5c9cd, null, 'inox'); cx(x + A, L - 2 * A, b + 3, 1.5, r.off + A, r.off + r.prof - A, 0x4d5358, null, 'inox'); cx(x + A * 2, L - 4 * A, b + 4.5, 1.2, r.off + A * 2, r.off + r.prof - A * 2, 0x2b2f33, null, 'fosco'); peca(new T.CylinderGeometry(24, 24, 4, 24), x + L / 2, b + 8, r.off + r.prof / 2, gxMat('metal', 0xb4bac0)); }
  var d0 = Math.max(30, r.off - 25), mt = gxMat('metal', 0xc3c8cd); peca(new T.CylinderGeometry(24, 26, 10, 24), x + L / 2, b + 5, d0, mt); peca(new T.CylinderGeometry(11, 11, 250, 18), x + L / 2, b + 125, d0, mt); var ar = peca(new T.TorusGeometry(70, 11, 12, 28, Math.PI), x + L / 2, b + 250, d0 + 70, mt); ar.rotation.y = Math.PI / 2; peca(new T.CylinderGeometry(11, 12, 45, 18), x + L / 2, b + 228, d0 + 140, mt); cx(x + L / 2 + 14, 60, b + 70, 10, d0 - 5, d0 + 5, 0xc3c8cd, null, 'metal');
}
function bcFunda(r) { return r.o.tp === 'inf' && r.o.pd !== 'n' && !mvSeg(r.o) && ['p1', 'p2'].indexOf(r.o.fr) >= 0 && !r.o.canto; } // dá para abrir o móvel por cima
function bcCubas(r, g) { return bcFunda(r) ? mvTodos(PL.k, g, r.w.id).filter(function (q) { return q.o.tp === 'eqp' && q.o.fr === 'cuba' && q.inf && q.inf.id === r.id && q.x >= r.x + 5 && q.x + q.larg <= r.x + r.larg - 5 && q.off + q.prof <= r.prof - 10; }) : []; }
function bcPedra3d(r, cx, g) {
  var p = bcCfg(), q = MVPD[p.t], z = r.topo - p.e, D = r.prof + p.a, fu = bcCubas(r, g).sort(function (a, b) { return a.x - b.x; }), x = r.x, A = 12; fu.forEach(function (c) { var a = c.x + A, b = c.x + c.larg - A; if (a > x) cx(x, a - x, z, p.e, 1, D, q[1], null, q[2]); cx(a, b - a, z, p.e, 1, c.off + A, q[1], null, q[2]); cx(a, b - a, z, p.e, c.off + c.prof - A, D, q[1], null, q[2]); x = b; }); cx(x, r.x + r.larg - x, z, p.e, 1, D, q[1], null, q[2]); if (p.f > 0) cx(r.x, r.larg, r.topo, p.f, 1, 20, q[1], null, q[2]); }
// ---------------------------------------------------------------- telas
function bcNovo(fr) {
  if (fr === 'fgp') { mvNovo('', { tp: 'fgp', fr: 'fgp', larg: 760 }); return; }
  var g = PL.geo, L = fr === 'cuba' ? 500 : 590, P = fr === 'cuba' ? 400 : 490, eq = mvTodos(PL.k, g, PL.ev).filter(function (q) { return q.o.tp === 'eqp'; }), inf = mvTodos(PL.k, g, PL.ev).filter(function (q) { return q.o.tp === 'inf' && q.o.pd !== 'n' && !q.o.canto && q.larg >= L; }), livre = inf.filter(function (q) { return !eq.some(function (z) { return z.x < q.x + q.larg && q.x < z.x + z.larg; }); });
  livre.sort(function (a, b) { return (fr === 'cuba' && a.o.fr === 'gav') - (fr === 'cuba' && b.o.fr === 'gav') || a.x - b.x; }); var m = livre[0] || inf[0]; if (!m) { aviso('Coloque antes um inferior com pedra de pelo menos ' + mm(L) + ' de largura.', true, 5000); return; }
  var id = dsId('m'), o = { w: PL.ev, tp: 'eqp', fr: fr, larg: L, prof: P, x: Math.round((m.x + (m.larg - L) / 2) * 10) / 10 }; Object.keys(o).forEach(function (c) { plSet(['mv', id, c], o[c]); }); PL.sel = ['mv', id]; plDes();
}
function bcEqCfg(id) {
  var o = (plAmb(PL.k).mv || {})[id], g = PL.geo, r = o && mvPos(id, o, g), pode = mvPode(); if (!r) return; var dis = pode ? '' : ' disabled', cp = function (c, t, v) { return '<label style="font-size:12px;color:var(--cz)">' + t + '<input inputmode="decimal" data-v="' + c + '" value="' + mm(Math.round(v * 10) / 10) + '"' + dis + ' style="width:100%;box-sizing:border-box;font-size:20px;padding:9px;border:1px solid var(--bd);border-radius:10px"></label>'; };
  var e = mvFolha('<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">' + esc(bcNome(o)) + '</b><button class="pl-b" data-c="ok">✕</button></div>' + mvAvisos(r, g).map(function (a) { return '<div class="pl-i a">⚠ ' + esc(a) + '</div>'; }).join('') + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:8px 0">' + cp('larg', 'Largura', r.larg) + cp('prof', 'Profundidade', r.prof) + (o.tp !== 'eqp' ? cp('alt', 'Altura', r.alt) : '') + cp('x', 'Da esquerda', r.x) + (o.tp === 'ele' ? cp('base', 'Do piso', r.base) : '') + '</div>' + (pode ? '<div class="pl-l" style="flex-wrap:wrap">' + (o.tp === 'eqp' && r.inf ? '<button class="pl-b" data-c="meio">Centralizar no móvel</button>' : '') + '<button class="pl-b" data-c="nome">Nome</button></div>' : '') + '<div class="pl-l" style="margin-top:8px">' + (pode ? '<button class="pl-b x" data-c="apaga">Apagar</button>' : '') + '<button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div>');
  e.onclick = function (ev) {
    var q = ev.target.closest('[data-c]'); if (ev.target === e) q = { dataset: { c: 'ok' } }; if (!q) return; var c = q.dataset.c, ok = true;
    if (pode && c === 'apaga') { if (confirm('Apagar?')) { plSet(['mv', id, 'apagado'], true); PL.sel = null; e.remove(); plDes(); } return; }
    if (pode) [].forEach.call(e.querySelectorAll('[data-v]'), function (i) { var f = i.dataset.v, x = dsMm(i.value.trim()); if (!(x >= 0 && x <= 5000) || f !== 'x' && f !== 'base' && !(x >= 50)) { if (ok) aviso('Valor inválido.', true); ok = false; return; } if (Math.abs(r[f] - x) > 0.05) plSet(['mv', id, f], x); }); if (!ok) return;
    if (c === 'ok') { e.remove(); plDes(); return; } if (!pode) return; r = mvPos(id, o, g); if (c === 'meio' && r.inf) { var m = mvPos(r.inf.id, r.inf.o, g); plSet(['mv', id, 'x'], Math.round((m.x + (m.larg - r.larg) / 2) * 10) / 10); } else if (c === 'nome') { var n = prompt('Nome', o.nome || ''); if (n != null) plSet(['mv', id, 'nome'], n.trim().slice(0, 60) || null); } plDes(); bcEqCfg(id);
  };
}
function bcFolha() {
  var p = bcCfg(), pode = mvPode(); if (!pode) return; var cp = function (c, t, v) { return '<label style="font-size:12px;color:var(--cz)">' + t + '<input inputmode="decimal" data-v="' + c + '" value="' + mm(v) + '" style="width:100%;box-sizing:border-box;font-size:20px;padding:9px;border:1px solid var(--bd);border-radius:10px"></label>'; };
  var e = mvFolha('<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">Bancada</b><button class="pl-b" data-c="ok">✕</button></div><div class="cli-g">Colocar nesta parede</div><div class="pl-l" style="flex-wrap:wrap">' + Object.keys(MVE).map(function (i) { return '<button class="pl-b on" data-n="' + i + '">+ ' + MVE[i] + '</button>'; }).join('') + '</div><div class="cli-g">Pedra (todo o ambiente)</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:6px 0 10px">' + Object.keys(MVPD).map(function (i) { return '<button data-t="' + i + '" style="border:' + (i === p.t ? '3px solid #7c3aed' : '1px solid var(--bd)') + ';border-radius:12px;padding:0;background:#fff;overflow:hidden;font:600 11px system-ui"><span style="display:block;height:38px;background:' + MVPD[i][1] + '"></span><span style="display:block;padding:4px 2px">' + MVPD[i][0] + '</span></button>'; }).join('') + '</div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' + cp('pd_e', 'Espessura à vista', p.e) + cp('pd_f', 'Frontão (altura)', p.f) + cp('pd_a', 'Avanço na frente', p.a) + '</div><div class="pl-i" style="padding-top:6px">Para tirar de um móvel: Configurar › Sem pedra.</div><div class="pl-l" style="margin-top:8px"><button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div>');
  e.onclick = function (ev) {
    var q = ev.target.closest('[data-c],[data-t],[data-n]'); if (ev.target === e) q = { dataset: { c: 'ok' } }; if (!q) return; var d = q.dataset, ok = true, lim = { pd_e: [10, 150], pd_f: [0, 1500], pd_a: [0, 100] };
    [].forEach.call(e.querySelectorAll('[data-v]'), function (i) { var f = i.dataset.v, x = dsMm(i.value.trim()), l = lim[f]; if (!(x >= l[0] && x <= l[1])) { if (ok) aviso('Entre ' + l[0] + ' e ' + l[1] + '.', true); ok = false; return; } if (x !== p[f.slice(3)]) plSet(['tec', f], x); }); if (!ok) return;
    if (d.c) { e.remove(); plDes(); return; } if (d.n) { e.remove(); bcNovo(d.n); return; } plSet(['tec', 'pd_t'], d.t); plDes(); bcFolha();
  };
}
