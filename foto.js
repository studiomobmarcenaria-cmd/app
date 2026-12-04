// Studio Mob - QUALIDADE DO 3D (04/12): com a câmera parada a imagem se refina sozinha (dezenas de passadas com a luz e o pixel
// levemente deslocados = sombra suave, luz do céu e serrilhado zero), espelho reflete o ambiente e 📷 Foto sai em alta.
// Etiquetas ficam na camada 1 (não passam pelo refino). Celular sem suporte continua com a imagem normal.
var FT = { q: null };
function ftPode(r) { return r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); }
function ftQuad() {
  if (FT.q) return FT.q; var T = THREE, vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new T.PlaneGeometry(2, 2);
  var soma = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'uniform sampler2D a; uniform sampler2D b; uniform float k; varying vec2 v; void main(){ vec4 s = min(texture2D(b, v), vec4(12.0)); gl_FragColor = mix(texture2D(a, v), s, k); }', uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false });
  var sai = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'uniform sampler2D a; varying vec2 v; void main(){ vec4 c = texture2D(a, v); if (c.a > 0.001) c.rgb /= c.a; gl_FragColor = vec4(c.rgb, 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n vec3 z = gl_FragColor.rgb; float y = dot(z, vec3(0.299, 0.587, 0.114)); z = mix(vec3(y), z, 1.1); z = mix(z, z * z * (3.0 - 2.0 * z), 0.22); gl_FragColor = vec4(clamp(z, 0.0, 1.0) * c.a, c.a); }', uniforms: { a: { value: null } }, depthTest: false, depthWrite: false, blending: T.NoBlending });
  var m = new T.Mesh(g, soma), s = new T.Scene(); m.frustumCulled = false; s.add(m); FT.q = { cam: cam, cena: s, m: m, soma: soma, sai: sai }; return FT.q;
}
function ftSolta(p) { if (p) ['s', 'a', 'b'].forEach(function (k) { if (p[k]) p[k].dispose(); }); }
function ftFim(d) { if (d) { ftSolta(d.pg); d.pg = null; if (d.rtEnv) { d.rtEnv.dispose(); d.rtEnv = null; } } if (FT.q) { FT.q.soma.dispose(); FT.q.sai.dispose(); FT.q.m.geometry.dispose(); FT.q = null; } }
function ftHalton(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
// reflexo: fotografa o ambiente por dentro e usa como luz/reflexo
function ftReflexo(d, r) {
  var C = d.C, T = THREE; if (C.refl) return; C.refl = true;
  try {
    var bb = cBB(PL.geo.ps), cx = (bb[0] + bb[2]) / 2, cz = -(bb[1] + bb[3]) / 2, R = Math.max(bb[2] - bb[0], bb[3] - bb[1], 3000) * 4, ext = new T.Group(), B = function (l, a, p, x, y, z, v, l2) { var m = new T.Mesh(new T.BoxGeometry(l, a, p), new T.MeshBasicMaterial({ color: new T.Color().setScalar(v), side: l2 || T.DoubleSide })); m.position.set(x, y, z); ext.add(m); };
    B(R * 2, R * 2, R * 2, cx, 0, cz, 0.1, T.BackSide); B((bb[2] - bb[0]) * 0.75, 30, (bb[3] - bb[1]) * 0.75, cx, 4200, cz, 0.9); B(R, R * 0.5, 30, cx, R * 0.35, cz + R * 0.7, 0.35); B(30, R * 0.5, R, cx + R * 0.7, R * 0.35, cz, 0.35); C.cena.add(ext);
    var vis = []; C.paredes.forEach(function (p) { vis.push([p.g, p.g.visible]); p.g.visible = true; p.g.children.forEach(function (x) { vis.push([x, x.visible]); x.visible = x !== p.baixo; }); }); C.mvs.forEach(function (x) { vis.push([x.g, x.g.visible]); x.g.visible = !(PL.oc3 || {}).m; }); C.pins.forEach(function (p) { vis.push([p.b, p.b.visible]); p.b.visible = false; });
    var rt = new T.WebGLCubeRenderTarget(d.leve ? 64 : 128, { type: T.HalfFloatType }), cc = new T.CubeCamera(60, R * 4, rt); cc.position.set(cx, 1250, cz); C.cena.add(cc); cc.update(r, C.cena); C.cena.remove(cc);
    var P = new T.PMREMGenerator(r), e = P.fromCubemap(rt.texture); P.dispose(); rt.dispose(); if (d.rtEnv) d.rtEnv.dispose(); d.rtEnv = e; C.cena.environment = e.texture;
    vis.forEach(function (v) { v[0].visible = v[1]; }); C.cena.remove(ext); ext.traverse(function (o) { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  } catch (x) { C.cena.environment = GX.env; }
}
function ftNovo(d, r, n, W, H) {
  var T = THREE, o = { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, stencilBuffer: false }, f = function (z) { return new T.WebGLRenderTarget(W, H, Object.assign({ depthBuffer: z }, o)); }; return { i: 0, n: n, W: W, H: H, s: f(true), a: f(false), b: f(false) };
}
// uma passada; devolve true quando ainda falta
function ftPassa(d, cam, r, p) {
  var T = THREE, C = d.C, s = C.sol, q = ftQuad(), i = p.i, V = new T.Vector3(), t = s.target.position, pos = s.position.clone(), int = s.intensity, cor = s.color.clone(), hem = C.hem, hi = hem ? hem.intensity : 0, j2 = (i >> 1) + 1, u = ftHalton(j2, 2), v = ftHalton(j2, 3), alfa = r.getClearAlpha();
  var base = cam.position.clone().sub(d.alvo || t), an = Math.atan2(base.z, base.x) + 0.6, ceu = i % 2 === 1; // par = sol com tamanho; ímpar = céu
  if (ceu) { var fi = 2 * Math.PI * u, ct = 0.28 + 0.72 * Math.sqrt(v), st = Math.sqrt(Math.max(0, 1 - ct * ct)); V.set(Math.cos(fi) * st, ct, Math.sin(fi) * st); s.intensity = 0.92; s.color.setRGB(1, 0.985, 0.96); }
  else { var rd = 0.2 * Math.sqrt(u), a2 = 2 * Math.PI * v; V.set(Math.cos(an) * 0.75 + rd * Math.cos(a2), 1.5, Math.sin(an) * 0.75 + rd * Math.sin(a2)).normalize(); s.intensity = int * 1.55; }
  s.position.copy(t).addScaledVector(V, C.rr * 2.4); if (hem) hem.intensity = hi * 0.25;
  cam.setViewOffset(p.W, p.H, ftHalton(i + 1, 5) - 0.5, ftHalton(i + 1, 7) - 0.5, p.W, p.H); cam.layers.set(0);
  var vp = r.getRenderTarget(); r.setRenderTarget(p.s); r.setClearAlpha(0); r.clear(); r.render(C.cena, cam);
  cam.clearViewOffset(); cam.layers.enable(1); s.position.copy(pos); s.intensity = int; s.color.copy(cor); if (hem) hem.intensity = hi;
  q.m.material = q.soma; q.soma.uniforms.a.value = p.a.texture; q.soma.uniforms.b.value = p.s.texture; q.soma.uniforms.k.value = 1 / (i + 1); r.setRenderTarget(p.b); r.render(q.cena, q.cam); var z = p.a; p.a = p.b; p.b = z; r.setRenderTarget(vp); r.setClearAlpha(alfa); p.i++; return p.i < p.n;
}
function ftMostra(d, cam, r, p, rotulos) { var q = ftQuad(), ac = r.autoClear; q.m.material = q.sai; q.sai.uniforms.a.value = p.a.texture; r.setRenderTarget(null); r.render(q.cena, q.cam); if (rotulos !== false) { r.autoClear = false; cam.layers.set(1); var sm = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.render(d.C.cena, cam); r.shadowMap.autoUpdate = sm; cam.layers.enable(0); r.autoClear = ac; } }
// chamado a cada quadro com a câmera parada
function ftParado(d, cam, r) {
  if (d.ftOff || document.hidden) return; var ag = performance.now(); if (!d.pgT) { d.pgT = ag; return; } if (ag - d.pgT < 260) return;
  try {
    if (!d.pg) { if (!ftPode(r)) { d.ftOff = true; return; } ftReflexo(d, r); d.quadroEnv && d.quadroEnv(); var z = r.getDrawingBufferSize(new THREE.Vector2()); d.pg = ftNovo(d, r, d.leve ? 24 : 64, z.x, z.y); }
    if (d.pg.i >= d.pg.n) return; var lim = performance.now() + 14, k = 0; do { ftPassa(d, cam, r, d.pg); k++; } while (d.pg.i < d.pg.n && k < 3 && performance.now() < lim);
    if (d.pg.i > 5) ftMostra(d, cam, r, d.pg);
    if (d.pg.i >= d.pg.n) ftSolta({ s: d.pg.s, b: d.pg.b });
  } catch (x) { d.ftOff = true; ftSolta(d.pg); d.pg = null; r.setRenderTarget(null); d.sujo = true; }
}
function ftMexeu(d) { d.pgT = 0; if (d.pg) { ftSolta(d.pg); d.pg = null; } }
// corta o fundo que sobra em volta do ambiente
function ftRecorte(c) {
  var W = c.width, H = c.height, m = document.createElement('canvas'), k = 240 / Math.max(W, H), w = m.width = Math.max(1, Math.round(W * k)), h = m.height = Math.max(1, Math.round(H * k)), x = m.getContext('2d'), x0 = w, y0 = h, x1 = -1, y1 = -1; x.drawImage(c, 0, 0, w, h); var p = x.getImageData(0, 0, w, h).data;
  for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) if (p[(j * w + i) * 4 + 3] > 20) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  if (x1 < 0) return [0, 0, W, H]; var mg = Math.max(W, H) * 0.045, a = Math.max(0, x0 / k - mg), b = Math.max(0, y0 / k - mg), e = Math.min(W, (x1 + 1) / k + mg), f = Math.min(H, (y1 + 1) / k + mg); return [Math.round(a), Math.round(b), Math.round(e - a), Math.round(f - b)];
}
// 📷 foto em alta (sem etiquetas quando Medidas está desligado)
function ftFoto(d, cam, r) {
  if (d.fazendo) return; if (!ftPode(r)) { aviso('Este aparelho não faz a foto em alta.', true); return; } d.fazendo = true; ftMexeu(d); ftReflexo(d, r);
  var c = r.domElement, w = c.clientWidth, h = c.clientHeight, pr = r.getPixelRatio(), f = Math.min(3000 / Math.max(w, h), 5), p; r.setPixelRatio(f); r.setSize(w, h); var z = r.getDrawingBufferSize(new THREE.Vector2()); d.quadro();
  var fim = function () { ftSolta(p); r.setPixelRatio(pr); r.setSize(w, h); d.fazendo = false; d.sujo = true; aviso(''); };
  try { p = ftNovo(d, r, d.leve ? 48 : 128, z.x, z.y); } catch (x) { fim(); aviso('Não consegui fazer a foto.', true); return; }
  var passo = function () {
    if (PL.d3 !== d) { d.fazendo = false; return; }
    try {
      var lim = performance.now() + 90; do { ftPassa(d, cam, r, p); } while (p.i < p.n && performance.now() < lim); aviso('Fazendo a foto… ' + Math.round(p.i / p.n * 100) + '%', false, 0); if (p.i < p.n) { setTimeout(passo, 0); return; }
      ftMostra(d, cam, r, p, d.med); var rc = ftRecorte(c), q = document.createElement('canvas'), x = q.getContext('2d'); z = { x: rc[2], y: rc[3] }; q.width = z.x; q.height = z.y; var gr = x.createLinearGradient(0, 0, 0, z.y); gr.addColorStop(0, '#eef1f4'); gr.addColorStop(0.55, '#d5dae0'); gr.addColorStop(1, '#b9c0c8'); x.fillStyle = gr; x.fillRect(0, 0, z.x, z.y); x.drawImage(c, rc[0], rc[1], rc[2], rc[3], 0, 0, z.x, z.y); x.fillStyle = 'rgba(30,41,59,.85)'; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = Math.max(2, z.x / 480); x.lineJoin = 'round'; x.font = '600 ' + Math.round(z.x / 75) + 'px system-ui,sans-serif'; x.strokeText('Studio Mob · ' + (plAmb(PL.k).nome || '') + ' · imagem ilustrativa', z.x * 0.02, z.y - z.x * 0.018); x.fillText('Studio Mob · ' + (plAmb(PL.k).nome || '') + ' · imagem ilustrativa', z.x * 0.02, z.y - z.x * 0.018); fim();
      q.toBlob(function (b) { if (b) ftGuarda(b, q); else aviso('Não consegui fazer a foto.', true); }, 'image/jpeg', 0.94);
    } catch (e) { fim(); aviso('Não consegui fazer a foto: ' + e.message, true, 5000); }
  }; aviso('Fazendo a foto…', false, 0); setTimeout(passo, 30);
}
function ftGuarda(b, q) {
  var nome = ('Studio Mob ' + ((DS.doc.contato || {}).nome || '') + ' ' + (plAmb(PL.k).nome || '')).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.jpg', url = URL.createObjectURL(b), arq = null; try { arq = new File([b], nome, { type: 'image/jpeg' }); } catch (x) {}
  var env = arq && navigator.canShare && navigator.canShare({ files: [arq] }), e = mvFolha('<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="flex:1;font-size:17px">Foto</b><button class="pl-b" data-c="x">✕</button></div><img src="' + url + '" style="width:100%;max-height:60vh;object-fit:contain;border-radius:12px;display:block" alt=""><div class="pl-l" style="margin-top:10px">' + (env ? '<button class="pl-b on" style="flex:1" data-c="e">Enviar</button>' : '') + '<button class="pl-b' + (env ? '' : ' on') + '" style="flex:1" data-c="s">Salvar</button></div>');
  e.onclick = function (ev) { var k = ev.target.closest('[data-c]'); if (ev.target === e) k = { dataset: { c: 'x' } }; if (!k) return; if (k.dataset.c === 'x') { e.remove(); URL.revokeObjectURL(url); } else if (k.dataset.c === 'e') navigator.share({ files: [arq], title: nome }).catch(function () {}); else { var a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); } };
}
