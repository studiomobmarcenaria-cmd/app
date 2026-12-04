// Studio Mob - GRÁFICO DO 3D (04/12): luz de estúdio, materiais reais (madeira, pedra, metal, vidro, espelho), piso e parede com acabamento.
// Texturas são desenhadas aqui (nada é baixado). Acabamento do ambiente: tec.gx_piso (porc|claro|madeira|escura|cimento) e tec.gx_par (cor #hex).
var GX = { tex: {}, env: null, r: null };
var GXP = { porc: 'Porcelanato', claro: 'Porcelanato claro', madeira: 'Madeira', escura: 'Madeira escura', cimento: 'Cimento queimado' };
var GXW = [['Branco', '#f4f2ee'], ['Gelo', '#e6e8ea'], ['Areia', '#e2d8c8'], ['Fendi', '#c9bdb0'], ['Cinza', '#b9bec4'], ['Grafite', '#63686f'], ['Azul', '#8ea3b5'], ['Verde', '#a9b5a0']];
// vidros e espelhos das portas
var GXV = { vidro: { cor: '#dcecef', op: 0.22, me: 0.1, ro: 0.03 }, canelado: { cor: '#cfe0e4', op: 0.62, me: 0.12, ro: 0.28, tex: 'canelado' }, rfume: { cor: '#4a4f55', op: 0.93, me: 0.85, ro: 0.07 }, rbronze: { cor: '#8a6444', op: 0.93, me: 0.85, ro: 0.07 }, espelho: { cor: '#dfe6ea', me: 1, ro: 0.04 }, efume: { cor: '#7b8086', me: 1, ro: 0.05 } };
function gxCor(c) { return new THREE.Color(c).convertSRGBToLinear(); }
function gxRnd(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function gxTex(nome) { // textura guardada (não é solta com a cena)
  if (GX.tex[nome]) return GX.tex[nome]; var c = document.createElement('canvas'), x = c.getContext('2d'), R = gxRnd(nome.length * 7919 + 17), i, j, W = 512, H = 512, rep = [1, 1];
  var chao = function (f) { x.fillStyle = f; x.fillRect(0, 0, W, H); }, ruido = function (n, a, t) { for (var q = 0; q < n; q++) { var v = R() < 0.5 ? 0 : 255; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (R() * a).toFixed(3) + ')'; x.fillRect(R() * W, R() * H, t * (0.5 + R()), t * (0.5 + R())); } };
  var veio = function (x0, y0, w, h, forte) { x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip(); for (var q = 0; q < w * 0.9; q++) { var px = x0 + R() * w, al = R() * 0.09 * forte, cv = (R() - 0.5) * 14; x.strokeStyle = R() < 0.62 ? 'rgba(66,46,28,' + al.toFixed(3) + ')' : 'rgba(255,240,215,' + al.toFixed(3) + ')'; x.lineWidth = 0.4 + R() * 1.8; x.beginPath(); x.moveTo(px, y0 - 5); x.bezierCurveTo(px + cv, y0 + h * 0.33, px - cv, y0 + h * 0.66, px + (R() - 0.5) * 6, y0 + h + 5); x.stroke(); }
    for (q = 0; q < Math.max(1, w / 130); q++) { var cx = x0 + R() * w, cy = y0 + R() * h; for (var k = 1; k < 7; k++) { x.strokeStyle = 'rgba(60,32,8,' + (0.07 * forte).toFixed(3) + ')'; x.lineWidth = 1.1; x.beginPath(); x.ellipse(cx, cy, k * 5.5, k * 46, 0, 0, Math.PI * 2); x.stroke(); } } x.restore(); };
  c.width = W; c.height = H;
  if (nome === 'veio') { c.height = H = 1024; chao('#fff'); veio(0, 0, W, H, 1.25); rep = [1 / 620, 1 / 2900]; }
  else if (nome === 'reboco') { chao('#fff'); ruido(5200, 0.028, 5); rep = [1 / 1400, 1 / 1400]; }
  else if (nome === 'laca') { chao('#fff'); ruido(2500, 0.02, 2); rep = [1 / 500, 1 / 500]; }
  else if (nome === 'pedra') { chao('#fff'); ruido(9000, 0.16, 2.2); for (i = 0; i < 14; i++) { x.strokeStyle = 'rgba(255,255,255,' + (0.1 + R() * 0.2) + ')'; x.lineWidth = 0.6 + R(); x.beginPath(); var a = R() * W, b = R() * H; x.moveTo(a, b); x.bezierCurveTo(a + R() * 160 - 80, b + R() * 160, a + R() * 240 - 120, b + R() * 240, a + R() * 320 - 160, b + 300 * R()); x.stroke(); } rep = [1 / 700, 1 / 700]; }
  else if (nome === 'escovado') { chao('#fff'); for (i = 0; i < 900; i++) { x.fillStyle = R() < 0.55 ? 'rgba(70,78,86,' + (R() * 0.11).toFixed(3) + ')' : 'rgba(255,255,255,' + (R() * 0.3).toFixed(3) + ')'; x.fillRect(0, R() * H, W, 0.5 + R() * 1.3); } rep = [1 / 500, 1 / 260]; }
  else if (nome === 'canelado') { for (i = 0; i < 16; i++) { var lg = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); lg.addColorStop(0, '#7f9298'); lg.addColorStop(0.3, '#ffffff'); lg.addColorStop(0.7, '#dce7ea'); lg.addColorStop(1, '#7f9298'); x.fillStyle = lg; x.fillRect(i * 32, 0, 32, H); } rep = [1 / 320, 1 / 320]; }
  else if (nome === 'marmore') { chao('#fff'); for (i = 0; i < 26; i++) { x.strokeStyle = 'rgba(90,88,86,' + (0.03 + R() * 0.13).toFixed(2) + ')'; x.lineWidth = 0.6 + R() * 3; x.beginPath(); var mx = R() * W, my = R() * H; x.moveTo(mx, my); for (j = 0; j < 4; j++) { mx += R() * 150 - 45; my += R() * 130 - 30; x.quadraticCurveTo(mx + R() * 60 - 30, my + R() * 60 - 30, mx, my); } x.stroke(); } ruido(1500, 0.03, 5); rep = [1 / 1300, 1 / 1300]; }
  else if (nome === 'porc' || nome === 'claro') { chao(nome === 'claro' ? '#efece6' : '#cfcac2'); ruido(3600, 0.03, 9); for (i = 0; i < 16; i++) { x.strokeStyle = 'rgba(120,110,98,' + (0.03 + R() * 0.06) + ')'; x.lineWidth = 1 + R() * 3; x.beginPath(); a = R() * W; b = R() * H; x.moveTo(a, b); x.bezierCurveTo(a + R() * 200 - 100, b + R() * 100, a + R() * 260 - 130, b + R() * 200, a + R() * 300 - 150, b + R() * 300); x.stroke(); } x.strokeStyle = nome === 'claro' ? '#cfcac2' : '#a9a49c'; x.lineWidth = 2.5; x.strokeRect(0, 0, W, H); rep = [1 / 900, 1 / 900]; }
  else if (nome === 'madeira' || nome === 'escura') { var base = nome === 'madeira' ? [196, 154, 108] : [112, 76, 48]; c.width = W = 1024; c.height = H = 1024; for (i = 0; i < 8; i++) { var off = [0, 430, 190, 640, 330, 820, 90, 560][i], cor = [0, 1].map(function () { var f = 0.9 + R() * 0.18; return 'rgb(' + base.map(function (v) { return Math.round(v * f); }).join(',') + ')'; }), meio = 440 + Math.round(R() * 160), px = i * 128, desenha = function (y0, h, k) { x.fillStyle = cor[k]; x.fillRect(px, y0, 128, h); veio(px, y0, 128, h, 1); x.fillStyle = 'rgba(40,24,12,.42)'; x.fillRect(px, y0, 128, 1.6); }, R0 = R; [0, 1].forEach(function (k) { var s0 = 1000 + i * 97 + k * 31, y = off + (k ? meio : 0), h = k ? H - meio : meio; [0, -H].forEach(function (dy) { R = gxRnd(s0); desenha(y + dy, h, k); }); }); R = R0; x.fillStyle = 'rgba(40,24,12,.42)'; x.fillRect(px, 0, 1.4, H); } rep = [1 / 1600, 1 / 2400]; }
  else if (nome === 'cimento') { chao('#a7a6a3'); for (i = 0; i < 70; i++) { var gr = x.createRadialGradient(0, 0, 0, 0, 0, 90), v = R() < 0.5 ? '40,40,40' : '255,255,255'; gr.addColorStop(0, 'rgba(' + v + ',.07)'); gr.addColorStop(1, 'rgba(' + v + ',0)'); x.save(); x.translate(R() * W, R() * H); x.fillStyle = gr; x.fillRect(-90, -90, 180, 180); x.restore(); } ruido(2500, 0.03, 4); rep = [1 / 2400, 1 / 2400]; }
  else if (nome === 'sombra') { c.width = 4; c.height = 128; gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(0,0,0,.26)'); gr.addColorStop(0.35, 'rgba(0,0,0,.09)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128); }
  var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (nome !== 'sombra') { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; } t.userData = { fixo: true }; GX.tex[nome] = t; return t;
}
// luz ambiente de estúdio (reflexos)
function gxInit(r) {
  var T = THREE; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.92; GX.r = r; Object.keys(GX.tex).forEach(function (n) { GX.tex[n].dispose(); }); GX.tex = {};
  try {
    var s = new T.Scene(), B = function (l, a, p, x, y, z, v) { var m = new T.Mesh(new T.BoxGeometry(l, a, p), new T.MeshBasicMaterial({ color: new T.Color().setScalar(v), side: T.BackSide })); m.position.set(x, y, z); s.add(m); return m; }; B(20, 12, 20, 0, 3, 0, 0.3);
    [[8, 0.2, 8, 0, 8.7, 0, 2.6], [0.2, 5, 8, 9.8, 4, 0, 1.9], [0.2, 5, 5, -9.8, 4, 3, 1], [8, 4, 0.2, 0, 4, 9.8, 1.4]].forEach(function (q) { var m = B.apply(null, q); m.material.side = T.DoubleSide; });
    var P = new T.PMREMGenerator(r), e = P.fromScene(s, 0.03); GX.rt = e; GX.env = e.texture; P.dispose(); s.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  } catch (x) { GX.env = null; }
}
function gxFim() { if (GX.rt) GX.rt.dispose(); GX.rt = GX.env = GX.r = null; Object.keys(GX.tex).forEach(function (n) { GX.tex[n].dispose(); }); GX.tex = {}; }
function gxMadeira(c) { var z = mvHsl(c); return z[0] >= 18 && z[0] <= 42 && z[1] >= 22 && z[2] >= 18 && z[2] <= 70; } // tom de madeira ganha veio
function gxHex(c) { return typeof c === 'string' ? c : '#' + ('000000' + Number(c).toString(16)).slice(-6); }
function gxMat(tipo, cor, op) {
  var T = THREE, M = function (o) { if (op != null) { o.transparent = true; o.opacity = op; } return new T.MeshStandardMaterial(o); }, C = gxCor(cor);
  if (tipo === 'metal') return M({ color: C, metalness: 0.9, roughness: 0.32 });
  if (tipo === 'inox') { var ix = M({ color: gxCor('#a9aeb3'), map: gxTex('escovado'), metalness: 0.7, roughness: 0.34 }); ix.envMapIntensity = 1.25; return ix; }
  if (tipo === 'aparelho') { var ap = M({ color: gxCor('#1d2125'), metalness: 0.3, roughness: 0.07 }); ap.envMapIntensity = 1.5; ap.emissive = gxCor('#14181c'); return ap; }
  if (GXV[tipo] && op == null) { var V = GXV[tipo], vm = { color: gxCor(V.cor), metalness: V.me, roughness: V.ro }; if (V.tex) vm.map = gxTex(V.tex); if (V.op) { vm.transparent = true; vm.opacity = V.op; } var vt = new T.MeshStandardMaterial(vm); vt.envMapIntensity = V.op && V.op < 0.9 ? 1.5 : 1.25; if (V.op && V.op < 0.9) vt.depthWrite = false; return vt; }
  if (tipo === 'vidro') { op = op == null ? 0.38 : op; var v = M({ color: C, metalness: 0.15, roughness: 0.05 }); v.envMapIntensity = 1.6; v.depthWrite = false; return v; }
  if (tipo === 'espelho') return M({ color: gxCor('#dfe6ea'), metalness: 1, roughness: 0.05 });
  if (tipo === 'pedra' || tipo === 'marmore') return M({ color: C, map: gxTex(tipo), metalness: 0.05, roughness: 0.22 });
  if (tipo === 'parede') return M({ color: C, map: gxTex('reboco'), roughness: 0.94, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  if (tipo === 'fosco') return M({ color: C, roughness: 0.75 });
  var h = gxHex(cor), w = gxMadeira(h); return M({ color: C, map: gxTex(w ? 'veio' : 'laca'), roughness: w ? 0.58 : 0.42 });
}
// caixa com textura em tamanho real (veio em pé; deitado em peça larga e baixa quando dei)
function gxCaixa(l, h, p, sx, sy) {
  var g = new THREE.BoxGeometry(l, h, p), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; sx = sx || 0; sy = sy || 0;
  for (var i = 0; i < P.count; i++) { var x = P.getX(i) + sx, y = P.getY(i) + sy, z = P.getZ(i); if (Math.abs(N.getZ(i)) > 0.5) U.setXY(i, x, y); else if (Math.abs(N.getX(i)) > 0.5) U.setXY(i, z, y); else U.setXY(i, z, x); } return g;
}
function gxPiso(t) { return GXP[t.gx_piso] ? t.gx_piso : 'porc'; }
function gxMatPiso(t) { var p = gxPiso(t), br = p === 'porc' || p === 'claro'; return new THREE.MeshStandardMaterial({ map: gxTex(p), roughness: br ? 0.28 : p === 'cimento' ? 0.5 : 0.46, metalness: 0.02, side: THREE.DoubleSide }); }
function gxPar(t) { return mvHex(t.gx_par) || '#f4f2ee'; }
// escurecido suave do piso junto da parede (dá peso)
function gxRente(L, cena, w, n) {
  var T = THREE, g = new T.PlaneGeometry(L, 520), m = new T.Mesh(g, new T.MeshBasicMaterial({ map: gxTex('sombra'), transparent: true, depthWrite: false, toneMapped: false })), M = new T.Matrix4().makeBasis(new T.Vector3(Math.cos(w.d), 0, -Math.sin(w.d)), new T.Vector3(-n[0], 0, n[1]), new T.Vector3(0, 1, 0)), u = [Math.cos(w.d), Math.sin(w.d)];
  if (M.determinant() < 0) { M.makeBasis(new T.Vector3(-Math.cos(w.d), 0, Math.sin(w.d)), new T.Vector3(-n[0], 0, n[1]), new T.Vector3(0, 1, 0)); } M.setPosition(w.a[0] + u[0] * L / 2 + n[0] * 260, 3, -(w.a[1] + u[1] * L / 2 + n[1] * 260)); m.applyMatrix4(M); m.renderOrder = 1; m.userData.ca = 'p'; cena.add(m);
}
// vista da parede (2D): veio, vidro, inox e sombra
function gxDefs() {
  var L = function (id, l, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '">' + l.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '" stop-opacity="' + q[2] + '"/>'; }).join('') + '</linearGradient>'; }, R = gxRnd(77), v = '', i; for (i = 0; i < 15; i++) { var x = (R() * 34).toFixed(1), c = (R() * 5 - 2.5).toFixed(1); v += '<path d="M' + x + ' 0 q' + c + ' 45 0 90 t0 90" fill="none" stroke="' + (R() < 0.65 ? '#3b1f08' : '#fff3df') + '" stroke-opacity="' + (0.06 + R() * 0.14).toFixed(2) + '" stroke-width="' + (0.4 + R() * 1.1).toFixed(1) + '"/>'; }
  return '<defs><pattern id="gxv" width="34" height="180" patternUnits="userSpaceOnUse">' + v + '</pattern><pattern id="gxc" width="5" height="10" patternUnits="userSpaceOnUse"><rect width="2.2" height="10" fill="#fff" fill-opacity=".45"/><rect x="3.8" width="1.2" height="10" fill="#456" fill-opacity=".35"/></pattern>' + L('gxl', [[0, '#fff', 0.2], [0.45, '#fff', 0], [1, '#000', 0.16]], 1, 1) + L('gxg', [[0, '#fff', 0.6], [0.4, '#fff', 0.08], [0.55, '#fff', 0.4], [1, '#fff', 0.04]], 1, 1) + L('gxi', [[0, '#8b9299', 1], [0.25, '#d9dde0', 1], [0.6, '#aeb4ba', 1], [1, '#868d94', 1]], 1, 0) + L('gxa', [[0, '#3a3f45', 1], [0.5, '#15171a', 1], [1, '#25292e', 1]], 1, 1) + L('gxt', [[0, '#000', 0.1], [0.25, '#000', 0], [1, '#000', 0.07]], 0, 1) + '<filter id="gxs" x="-15%" y="-10%" width="130%" height="135%"><feDropShadow dx="0" dy="3" stdDeviation="3.5" flood-color="#000" flood-opacity=".34"/></filter></defs>';
}
// puxadores com volume
function gxPux(tipo, p) {
  var T = THREE; if (tipo === 'ponto') { var s = new T.SphereGeometry(p.l / 2, 20, 14); s.scale(1, 1, 0.75); return s; }
  if (tipo === 'concha') { var c = new T.CylinderGeometry(p.h * 0.55, p.h * 0.55, p.l, 24, 1, false, 0, Math.PI); c.rotateZ(Math.PI / 2); return c; }
  if (tipo === 'simples') { var v = p.h > p.l, t = new T.CylinderGeometry(6, 6, v ? p.h : p.l, 16); if (!v) t.rotateZ(Math.PI / 2); return t; } return null;
}
// tela de acabamento do ambiente
function gxFolha() {
  var t = plAmb(PL.k).tec || {}, pi = gxPiso(t), pa = gxPar(t), am = function (q) { return '<button data-w="' + q[1] + '" style="border:' + (q[1] === pa ? '3px solid #7c3aed' : '1px solid var(--bd)') + ';border-radius:12px;padding:0;background:#fff;overflow:hidden;font:600 11px system-ui"><span style="display:block;height:38px;background:' + q[1] + '"></span><span style="display:block;padding:4px 2px">' + q[0] + '</span></button>'; };
  var e = mvFolha('<div style="display:flex;align-items:center;gap:8px"><b style="flex:1;font-size:17px">Piso e parede</b><button class="pl-b" data-c="ok">✕</button></div><div class="cli-g">Piso</div><div class="pl-l" style="flex-wrap:wrap">' + Object.keys(GXP).map(function (i) { return '<button class="pl-b' + (i === pi ? ' on' : '') + '" data-p="' + i + '">' + GXP[i] + '</button>'; }).join('') + '</div><div class="cli-g">Parede</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:6px 0 10px">' + GXW.map(am).join('') + '</div><div class="pl-l" style="align-items:center"><span class="pl-i" style="flex:1;padding:0">Outra cor</span><input id="gx-c" type="color" value="' + pa + '" style="width:60px;height:44px"></div><div class="pl-l" style="margin-top:8px"><button class="pl-b on" style="flex:1" data-c="ok">Pronto</button></div>');
  $('#gx-c').onchange = function () { plSet(['tec', 'gx_par'], mvHex(this.value)); plDes(); gxFolha(); };
  e.onclick = function (ev) { var q = ev.target.closest('[data-c],[data-p],[data-w]'); if (ev.target === e) q = { dataset: { c: 'ok' } }; if (!q) return; var d = q.dataset; if (d.c) { e.remove(); return; } plSet(['tec', d.p ? 'gx_piso' : 'gx_par'], d.p || d.w); plDes(); gxFolha(); };
}
