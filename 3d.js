
(function(){
const $=s=>document.querySelector(s), V3=THREE.Vector3;
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=v=>v.toLocaleString('pt-BR',{maximumFractionDigits:1});
const S={data:null,root:null,meshes:[],movers:[],mode:'nav',xray:false,meas:[],pend:null,pendObj:null,box:null,anim:null,open:false};

/* ---------- cena ---------- */
const cv=$('#c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'low-power'});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(38,1,5,300000);
scene.add(cam);
const ctl=new THREE.OrbitControls(cam,cv);
ctl.enableDamping=true;ctl.dampingFactor=.14;ctl.screenSpacePanning=true;ctl.rotateSpeed=.85;
scene.add(new THREE.HemisphereLight(0xffffff,0x8a8478,.8));
const sun=new THREE.DirectionalLight(0xffffff,.6);sun.position.set(.4,1,.6);cam.add(sun);
let dirty=true;const need=()=>{dirty=true};
ctl.addEventListener('change',need);
function resize(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();need()}
addEventListener('resize',resize);
function theme(){scene.background=new THREE.Color(css('--scene')||'#E6E4DF');need()}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
let last=performance.now();
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(S.anim){const a=S.anim;a.t=Math.min(1,a.t+dt*2.6);const e=ease(a.t);
    cam.position.lerpVectors(a.p0,a.p1,e);ctl.target.lerpVectors(a.t0,a.t1,e);if(a.t>=1)S.anim=null;dirty=true}
  if(ctl.update())dirty=true;
  if(S.thr&&!S.anim){const dv=ctl.target.clone().sub(cam.position),dd=dv.length();
    if(dd<S.thr){ctl.target.addScaledVector(dv.normalize(),S.thr*12);dirty=true}}
  // plano de corte acompanha a distância: boa precisão de profundidade (sem riscos) e dá para entrar no móvel
  if(S.sz){const dd=cam.position.distanceTo(ctl.target),nr=Math.min(Math.max(2,dd/60),S.sz/300),fr=Math.max(S.sz*6,dd*4);
    if(Math.abs(nr-cam.near)/cam.near>.15||Math.abs(fr-cam.far)/cam.far>.15){cam.near=nr;cam.far=fr;cam.updateProjectionMatrix();dirty=true}}
  for(const m of S.movers){if(m.t===m.target)continue;dirty=true;
    const d=m.target>m.t?1:-1;m.t+=d*(reduce?1:dt*2.2);if(d>0?m.t>m.target:m.t<m.target)m.t=m.target;apply(m)}
  // peça buscada pisca na cor (opaca, respeita a profundidade: não aparece por cima das outras peças)
  if(S.hl&&S.hlMat&&!reduce){const f=Math.abs(Math.sin(now/320));S.hlMat.color.setRGB(.88,.11+.35*f,.28+.35*f);dirty=true}
  if(dirty){dirty=false;R.render(scene,cam)}
}
function apply(m){const e=ease(m.t);
  if(m.type==='rot')m.pivot.quaternion.setFromAxisAngle(m.axis,m.ang*e);
  else for(const o of m.objs)o.position.copy(m.dir).multiplyScalar(m.dist*e)}

/* ---------- modelo ---------- */
const toV=a=>new V3(a[0],a[2],-a[1]);       // SketchUp (Z para cima) -> three (Y para cima)
const cen=b=>[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2];
const ov=(a0,a1,b0,b1)=>Math.max(0,Math.min(a1,b1)-Math.max(a0,b0))/Math.max(1,Math.min(a1-a0,b1-b0));

function build(d){
  if(S.root){scene.remove(S.root);S.root.traverse(o=>{o.geometry&&o.geometry.dispose()})}
  clearMeas(true);
  const root=new THREE.Group();S.root=root;scene.add(root);S.meshes=[];S.movers=[];
  const grupos=d.grupos||[];
  const gobj=grupos.map((g,i)=>{const o=new THREE.Group();o.userData.gi=i;root.add(o);return o});
  // hierarquia original do SketchUp: cada grupo/componente é um nó (p = pai, -1 = raiz)
  const nos=d.nos?d.nos.map(x=>({n:x.n,p:x.p,e:x.e,d:x.d,m:x.m,mod:x.mod,t:x.t,meshes:[]})):(d.modulos&&d.modulos.length?d.modulos:[{n:d.nome||'Projeto'}]).map(x=>({n:x.n,p:-1,meshes:[]}));
  const mats={},edgeMat=new THREE.LineBasicMaterial({color:0x1b1d1f,transparent:true,opacity:.42});
  S.edgeMat=edgeMat;S.edgeFade=new THREE.LineBasicMaterial({color:0x1b1d1f,transparent:true,opacity:.08,depthWrite:false});S.fade={};
  for(const m of d.malhas||[]){
    const p=m.p,n=p.length/3,pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){pos[i*3]=p[i*3];pos[i*3+1]=p[i*3+2];pos[i*3+2]=-p[i*3+1]}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(m.i);
    const eg=new THREE.EdgesGeometry(g,20);
    g=g.toNonIndexed();g.computeVertexNormals();
    const c=m.c||'#D8D4CC';
    const mat=mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:2}));
    const mesh=new THREE.Mesh(g,mat);mesh.userData.info=m;mesh.userData.vtx=pos;mesh.userData.eg=eg;
    const ls=new THREE.LineSegments(eg,edgeMat);ls.raycast=()=>{};mesh.add(ls);
    (m.g>=0&&gobj[m.g]?gobj[m.g]:root).add(mesh);S.meshes.push(mesh);
    mesh.userData.mat=mat;
    const nd=d.nos?(m.nd!=null?m.nd:-1):((m.md!=null&&nos[m.md])?m.md:0),path=[];
    for(let k=nd,guard=0;k>=0&&nos[k]&&guard<200;k=nos[k].p,guard++)path.unshift(k);
    mesh.userData.path=path;path.forEach(k=>nos[k].meshes.push(mesh));
  }
  S.mats=Object.values(mats);setXray(S.xray);
  movers(grupos,gobj,root);
  S.movers.forEach(m=>{m.nds=(m.gis||[]).map(i=>grupos[i]&&grupos[i].nd).filter(x=>x!=null);if(!m.nds.length)m.nds=null});
  root.updateMatrixWorld(true);
  nos.forEach(N=>{N.box=new THREE.Box3();N.meshes.forEach(me=>N.box.expandByObject(me))});
  S.nos=nos;S.pk=S.meshes;S.sel=new Set();S.ctx=-1;S.fitBox=null;updateSel();
  S.iso=-1;S._filhos=null;S._np=null;   // estrutura do projeto: começa mostrando tudo
  if(S.tagsOff)S.tagsOff.clear();
  if(S.semFrentes)setFrentes(true); // mantém a escolha ao abrir outro projeto
  S.box=new THREE.Box3().setFromObject(root);
  if(S.box.isEmpty())S.box.set(new V3(-500,-500,-500),new V3(500,500,500));
  const sz=S.box.getSize(new V3()).length();S.sz=sz;cam.near=Math.max(2,sz/300);cam.far=sz*6;cam.updateProjectionMatrix();
  ctl.maxDistance=Infinity;ctl.minDistance=0;S.thr=Math.max(40,sz/400);   // sem limite de zoom: ao chegar perto, o alvo anda para a frente (atravessa paredes)
  view('iso',true);
  const nG=grupos.filter(g=>g.k).length;
  $('#pNome').textContent=d.nome||'Projeto';
  S.info=`${(d.malhas||[]).length} peças · ${nG} portas/gavetas${d.gerado?' · '+d.gerado:''}`;
  setCtx(-1,true);
  $('#tPortasL').textContent='Abrir';$('#tPortas').setAttribute('aria-pressed','false');
  need();
}

function movers(G,gobj,root){
  const doors=[],gav=[];
  // movimento exato gravado pelo exportador (mesmo Abrir / fechar do plugin Studio Mob)
  G.forEach((g,i)=>{if(!g.mv)return;const o=gobj[i],mv=g.mv;
    if(mv.t==='rot'){const H=toV(mv.c),A=toV(mv.a).normalize(),pivot=new THREE.Group();
      pivot.position.copy(H);root.add(pivot);root.remove(o);o.position.copy(H).negate();pivot.add(o);
      const m={type:'rot',pivot,axis:A,ang:mv.g*Math.PI/180,t:0,target:0,k:g.k,ln:g.ln,gis:[i],H};o.userData.mover=m;S.movers.push(m)}
    else{const v=toV(mv.v),m={type:'tr',objs:[o],dir:v.clone().normalize(),dist:v.length(),t:0,target:0,k:g.k,ln:g.ln,gis:[i]};o.userData.mover=m;S.movers.push(m)}});
  G.forEach((g,i)=>{if(!g.k||g.mv)return;if(!g.r)g.r=g.b;(g.k==='gaveta'?gav:doors).push(i)});
  for(const i of doors){
    const g=G[i],b=g.b,r=g.r,gc=cen(b),rc=cen(r);
    const thinY=(b[4]-b[1])<=(b[3]-b[0]),ti=thinY?1:0,wi=thinY?0:1;
    let s=Math.sign(gc[ti]-rc[ti]);if(Math.abs(gc[ti]-rc[ti])<1)s=-1;
    const tf=s>0?b[ti+3]:b[ti],o=[0,0,0];o[ti]=s;
    const o3=toV(o).normalize();
    if(g.k==='correr'){
      const wc=gc[wi]-rc[wi],dir=[0,0,0];dir[wi]=wc>1?-1:1;
      const m={type:'tr',objs:[gobj[i]],dir:toV(dir).normalize(),dist:.9*(b[wi+3]-b[wi]),t:0,target:0,k:g.k,gis:[i]};
      gobj[i].userData.mover=m;S.movers.push(m);continue}
    const h=[0,0,0];h[ti]=tf;let axis=[0,0,1],ang=100;
    if(g.k==='basc'){h[wi]=gc[wi];h[2]=b[5];axis=[0,0,0];axis[wi]=1;ang=80}
    else{
      let left=false,right=false;
      for(const j of doors){if(j===i||G[j].k!=='porta')continue;const q=G[j].b;
        if(ov(b[2],b[5],q[2],q[5])<.5)continue;
        const gapL=b[wi]-q[wi+3],gapR=q[wi]-b[wi+3];
        if(gapL>-2&&gapL<14)left=true;if(gapR>-2&&gapR<14)right=true}
      let hmax;
      if(left&&!right)hmax=true;else if(right&&!left)hmax=false;else hmax=(gc[wi]-rc[wi])>1;
      h[wi]=hmax?b[wi+3]:b[wi];h[2]=gc[2]}
    const H=toV(h),A=toV(axis).normalize();
    const test=toV(gc).sub(H).applyAxisAngle(A,Math.PI/2);
    const sign=test.dot(o3)>=0?1:-1;
    const pivot=new THREE.Group();pivot.position.copy(H);root.add(pivot);
    const ob=gobj[i];root.remove(ob);ob.position.copy(H).negate();pivot.add(ob);
    const m={type:'rot',pivot,axis:A,ang:sign*ang*Math.PI/180,t:0,target:0,k:g.k,gis:[i],H};
    ob.userData.mover=m;S.movers.push(m);
  }
  // gavetas: frente + caixa da gaveta andam juntas
  const par=gav.map((_,k)=>k),find=k=>par[k]===k?k:(par[k]=find(par[k]));
  const thin=b=>{const dx=b[3]-b[0],dy=b[4]-b[1];return dy<.3*dx?1:(dx<.3*dy?0:-1)};
  for(let a=0;a<gav.length;a++)for(let c=a+1;c<gav.length;c++){
    const A=G[gav[a]].b,B=G[gav[c]].b;if(ov(A[2],A[5],B[2],B[5])<.5)continue;
    const t=thin(A)>=0?thin(A):thin(B);const hi=t===0?1:0;
    if(ov(A[hi],A[hi+3],B[hi],B[hi+3])>.5)par[find(a)]=find(c)}
  const sets={};gav.forEach((gi,k)=>{(sets[find(k)]=sets[find(k)]||[]).push(gi)});
  for(const set of Object.values(sets)){
    let ax=1,s=-1;const f=set.find(i=>thin(G[i].b)>=0);
    if(f!==undefined){const b=G[f].b,r=G[f].r;ax=thin(b);const d=cen(b)[ax]-cen(r)[ax];s=Math.abs(d)<1?-1:Math.sign(d)}
    let dist=0;for(const i of set){const b=G[i].b;if(thin(b)<0||set.length===1)dist=Math.max(dist,.8*(b[ax+3]-b[ax]))}
    if(dist<50){const r=G[set[0]].r;dist=.6*(r[ax+3]-r[ax])}
    const dir=[0,0,0];dir[ax]=s;
    const m={type:'tr',objs:set.map(i=>gobj[i]),dir:toV(dir).normalize(),dist,t:0,target:0,k:'gaveta',gis:set};
    set.forEach(i=>gobj[i].userData.mover=m);S.movers.push(m);
  }
}

// ocultar / mostrar frentes (portas, frentes de gaveta, basculantes e puxadores), pelo nome dos grupos do SketchUp
const RE_FRENTE=/^(porta|frente|basculante|puxador|perfil puxador|ponteira)/i;
function ehFrente(me){return (me.userData.path||[]).some(k=>RE_FRENTE.test((S.nos&&S.nos[k]&&S.nos[k].n)||''))}
function setFrentes(oculta){S.semFrentes=oculta;
  for(const me of S.meshes||[]){if(!ehFrente(me))continue;me.visible=!oculta&&(S.iso==null||S.iso<0||(me.userData.path||[]).includes(S.iso))&&!(typeof tagOff==='function'&&tagOff(me));
    if(!me.userData.rc)me.userData.rc=me.raycast;me.raycast=oculta?()=>{}:me.userData.rc}
  $('#tFrentes').setAttribute('aria-pressed',oculta);$('#tFrentesL').textContent=oculta?'Mostrar frentes':'Frentes';need()}
function setXray(on){S.xray=on;for(const m of S.mats||[]){m.transparent=on;m.opacity=on?.22:1;m.depthWrite=!on;m.needsUpdate=true}
  $('#tXray').setAttribute('aria-pressed',on);need()}

/* ---------- vistas ---------- */
const VIEWS={iso:[.85,.62,1.15],frente:[0,0,1],lado:[1,0,0],topo:[0,1,.0001]};
function camFor(v,aspect){
  const B=S.fitBox||S.box,c=B.getCenter(new V3()),r=B.getSize(new V3()).length()/2;
  let dist=r/Math.sin(cam.fov*Math.PI/360);if(aspect<1)dist/=Math.max(aspect,.6);dist*=.85;
  return{p:c.clone().addScaledVector(new V3(...VIEWS[v]).normalize(),dist),t:c}}
function view(v,instant){
  const f=camFor(v,cam.aspect);
  if(instant||reduce){cam.position.copy(f.p);ctl.target.copy(f.t);S.anim=null;ctl.update();need();return}
  S.anim={t:0,p0:cam.position.clone(),p1:f.p,t0:ctl.target.clone(),t1:f.t}}

/* ---------- toques ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
let down=null;const ptrs=new Set(),AIM_UP=70;
cv.addEventListener('pointerdown',e=>{ptrs.add(e.pointerId);closePops();
  if(ptrs.size===1)down={x:e.clientX,y:e.clientY,t:performance.now(),multi:false,touch:e.pointerType!=='mouse',moved:false};
  else{if(down)down.multi=true;hideAim()}});
cv.addEventListener('pointermove',e=>{if(S.mode!=='trena')return;
  if(down&&!down.multi&&down.touch){if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)down.moved=true;
    if(down.moved)queueAim(e.clientX,e.clientY-AIM_UP,true)}
  else if(!down&&e.pointerType==='mouse')queueAim(e.clientX,e.clientY,false)});
const up=e=>{ptrs.delete(e.pointerId);if(!down)return;const d=down;if(ptrs.size===0)down=null;
  if(d.multi||e.type!=='pointerup'){hideAim();return}
  if(S.mode==='trena'&&d.touch){
    if(d.moved){const s=aim&&aim.s;hideAim();if(s)placePoint(s);return}
    if(performance.now()-d.t<450)tap(d.x,d.y);return}
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<9&&performance.now()-d.t<450)tap(d.x,d.y)};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hideAim()});

function pick(x,y){const r=cv.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);
  ray.setFromCamera(ndc,cam);return ray.intersectObjects(S.pk||S.meshes,false)[0]}
function moverOf(o){while(o){if(o.userData&&o.userData.mover)return o.userData.mover;o=o.parent}return null}
let lastTap=null;
function toggleMover(m){const nt=m.target>.5?0:1,list=S.movers.filter(x=>x===m||(m.ln!=null&&x.ln===m.ln)),old=list.map(x=>x.target);
  list.forEach(x=>x.target=nt);need();return()=>{list.forEach((x,i)=>x.target=old[i]);need()}}
function tap(x,y){
  if(S.mode==='trena'){const s=snapAt(x,y);if(s)placePoint(s);else toast('Toque sobre uma peça');return}
  const now=performance.now(),h=pick(x,y);
  if(lastTap&&now-lastTap.t<330&&Math.hypot(x-lastTap.x,y-lastTap.y)<34){   // toque duplo: abre o bloco (um nível por vez)
    if(lastTap.undo)lastTap.undo();lastTap=null;
    const b=h?blockOf(h.object):null;
    if(b!=null)setCtx(b);                                                         // desce um nível
    else if(h&&!S.focus&&(S.ctx<0||S.nos.some(q=>q.p===S.ctx)))setFocus(h.object);  // fim da hierarquia: abre só a peça
    else sair();
    return}
  lastTap={x,y,t:now,undo:null};
  if(!h){if(S.sel.size){S.sel.clear();updateSel()}showPart(null);return}
  const m=moverOf(h.object),b=blockOf(h.object);
  // porta/gaveta só abre no toque quando o bloco deste nível é ela (respeita a hierarquia)
  if(m&&(m.nds?m.nds.includes(b):true)){lastTap.undo=toggleMover(m);if(b!=null)toast(`<b>${esc(S.nos[b].n)}</b>`,1800);return}
  if(b==null){showPart(h.object);return}   // peça solta direto neste nível
  toggleSel(b);lastTap.undo=()=>toggleSel(b,true);
}
/* ---------- blocos (hierarquia original): seleção para o PDF e abrir um nível por vez ---------- */
let selHl=[],partHl=null;
// bloco do nível atual que contém a peça
function blockOf(me){const p=me.userData.path||[];if(S.ctx<0)return p.length?p[0]:null;const i=p.indexOf(S.ctx);return i>=0&&i+1<p.length?p[i+1]:null}
function caminho(k){const c=[];for(let g=0;k>=0&&S.nos[k]&&g<200;k=S.nos[k].p,g++)c.unshift(S.nos[k].n);return c}
function boxHelper(box,pad){const b=box.clone().expandByScalar(pad);const h=new THREE.Box3Helper(b,new THREE.Color(css('--accent')||'#F2B705'));
  h.material.depthTest=false;h.material.transparent=true;h.renderOrder=999;return h}
function toggleSel(k,silent){if(S.sel.has(k))S.sel.delete(k);else{S.sel.add(k);
  if(!silent){const N=S.nos[k],tem=S.nos.some(q=>q.p===k);toast(`<b>${esc(N.n)}</b>${tem?' · toque duplo para abrir':''}`)}}updateSel()}
function updateSel(){selHl.forEach(h=>scene.remove(h));selHl=[];
  for(const k of S.sel||[]){const N=S.nos[k];if(N&&!N.box.isEmpty()){const h=boxHelper(N.box,4);scene.add(h);selHl.push(h)}}
  const n=(S.sel||new Set()).size;$('#selbar').hidden=!n;
  if(n)$('#selTxt').textContent=n===1?`${S.nos[[...S.sel][0]].n} · PDF só deste`:`${n} blocos · PDF só deles`;
  need()}
function fadeMat(m){return S.fade[m.uuid]||(S.fade[m.uuid]=Object.assign(m.clone(),{transparent:true,opacity:.13,depthWrite:false}))}
// entra no bloco k (-1 = projeto inteiro); os outros ficam visíveis, só apagados
function sair(){if(S.focus)setCtx(S.ctx);else if(S.ctx>=0)setCtx(S.nos[S.ctx].p);
  else if(S.iso>=0){const p=S.nos[S.iso].p;mostrarSo(p==null?-1:p)}}   // estrutura: sobe um nível
// abre só uma peça (geometria solta no último nível); as outras ficam apagadas
function setFocus(me){limparBusca(true);S.focus=me;showPart(null);
  S.meshes.forEach(o=>{const f=o!==me;o.material=f?fadeMat(o.userData.mat):o.userData.mat;if(o.children[0])o.children[0].material=f?S.edgeFade:S.edgeMat});
  S.pk=[me];S.fitBox=new THREE.Box3().setFromObject(me);$('#btnBack').hidden=false;
  const i=me.userData.info;$('#pNome').textContent=i.n||'Peça';$('#pInfo').textContent=[...caminho(S.ctx),i.n||'Peça'].join(' › ');
  view('iso');showPart(me)}
function setCtx(k,silent){limparBusca(true);S.ctx=k;S.focus=null;showPart(null);if(S.sel&&S.sel.size){S.sel.clear();updateSel()}
  const dentro=me=>k<0||(me.userData.path||[]).includes(k);
  S.meshes.forEach(me=>{const f=!dentro(me);me.material=f?fadeMat(me.userData.mat):me.userData.mat;if(me.children[0])me.children[0].material=f?S.edgeFade:S.edgeMat});
  S.pk=(k<0?S.meshes:S.meshes.filter(dentro)).filter(me=>me.visible);   // escondidas (estrutura) não pegam toque
  S.fitBox=k<0?(S.iso>=0&&S.nos[S.iso].box?S.nos[S.iso].box:null):S.nos[k].box;
  $('#btnBack').hidden=k<0&&!(S.iso>=0);
  if(S.data){$('#pNome').textContent=k<0?(S.data.nome||'Projeto'):S.nos[k].n;
    $('#pInfo').textContent=k<0?S.info:caminho(k).join(' › ')}
  if(!silent){view('iso');if(k>=0)toast(`<b>${esc(S.nos[k].n)}</b> · toque num bloco para ver o nome`)}
  need()}
function showPart(o){if(partHl){scene.remove(partHl);partHl=null}
  if(o){const i=o.userData.info;partHl=boxHelper(new THREE.Box3().setFromObject(o),2);scene.add(partHl);
    toast(`<b>${esc(i.n||'Peça')}</b>${i.d?` · <span class="num">${i.d.map(v=>fmt(Math.round(v))).join(' × ')}</span>`:''}${i.m?`<br>${esc(i.m)}`:''}`,3500)}
  need()}
$('#btnBack').onclick=sair;
$('#selClear').onclick=()=>{S.sel.clear();updateSel()};
function toggleAll(){const ms=S.ctx<0?S.movers:[...new Set((S.pk||[]).map(moverOf).filter(Boolean))];   // só as do bloco aberto
  const open=!ms.some(m=>m.target>.5);ms.forEach(m=>m.target=open?1:0);
  $('#tPortasL').textContent=open?'Fechar':'Abrir';$('#tPortas').setAttribute('aria-pressed',open);
  if(!ms.length)toast('Nenhuma porta ou gaveta aqui');need()}

/* ---------- trena ---------- */
function spriteTex(text,bg,fg){
  const c=document.createElement('canvas'),x=c.getContext('2d'),f='700 44px "JetBrains Mono",Menlo,monospace';
  x.font=f;const w=Math.ceil(x.measureText(text).width)+40;c.width=w;c.height=72;
  x.font=f;x.fillStyle=bg;const r=22;x.beginPath();x.moveTo(r,0);x.arcTo(w,0,w,72,r);x.arcTo(w,72,0,72,r);x.arcTo(0,72,0,0,r);x.arcTo(0,0,w,0,r);x.fill();
  x.fillStyle=fg;x.textBaseline='middle';x.fillText(text,20,38);
  const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;return{t,ar:w/72}}
let dotTex=null;
function dot(p){
  if(!dotTex){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
    x.fillStyle='#fff';x.beginPath();x.arc(32,32,30,0,7);x.fill();x.fillStyle=css('--accent')||'#F2B705';x.beginPath();x.arc(32,32,21,0,7);x.fill();
    x.fillStyle='#221B00';x.beginPath();x.arc(32,32,6,0,7);x.fill();dotTex=new THREE.CanvasTexture(c)}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,depthTest:false,sizeAttenuation:false}));
  s.scale.set(.035,.035,1);s.position.copy(p);s.renderOrder=1002;return s}
/* ímã da trena: puxa para a quina mais próxima (44 px), senão para a aresta (28 px), senão a face */
const _v=new V3(),_a=new V3(),_b=new V3();
function scr(v,r){_v.copy(v).project(cam);return[(_v.x+1)/2*r.width+r.left,(1-_v.y)/2*r.height+r.top,_v.z]}
function visivel(p){if(S.xray)return true;const o=cam.position,dir=p.clone().sub(o),L=dir.length();
  ray.set(o,dir.normalize());ray.near=0;ray.far=L+5;const h=ray.intersectObjects(S.pk,false)[0];ray.far=Infinity;
  return !h||h.distance>=L-(1.5+L*.004)}
function snapAt(x,y){
  const r=cv.getBoundingClientRect(),RV=44,RE=28,c=[];
  for(const me of S.pk){const a=me.userData.vtx;if(!a)continue;const m4=me.matrixWorld;
    for(let i=0;i<a.length;i+=3){_a.set(a[i],a[i+1],a[i+2]).applyMatrix4(m4);const s=scr(_a,r);if(s[2]>1)continue;
      const d=Math.hypot(s[0]-x,s[1]-y);if(d<RV)c.push([d,_a.clone()])}}
  c.sort((p,q)=>p[0]-q[0]);
  for(const k of c.slice(0,10))if(visivel(k[1]))return{p:k[1],k:'quina'};
  let best=null,bd=RE;
  for(const me of S.pk){const eg=me.userData.eg;if(!eg)continue;const a=eg.attributes.position.array,m4=me.matrixWorld;
    for(let i=0;i<a.length;i+=6){_a.set(a[i],a[i+1],a[i+2]).applyMatrix4(m4);_b.set(a[i+3],a[i+4],a[i+5]).applyMatrix4(m4);
      const s1=scr(_a,r),s2=scr(_b,r);if(s1[2]>1||s2[2]>1)continue;const dx=s2[0]-s1[0],dy=s2[1]-s1[1],L2=dx*dx+dy*dy;
      let t=L2?((x-s1[0])*dx+(y-s1[1])*dy)/L2:0;t=Math.max(0,Math.min(1,t));
      const d=Math.hypot(s1[0]+t*dx-x,s1[1]+t*dy-y);if(d<bd){const p=_a.clone().lerp(_b,t);if(visivel(p)){bd=d;best=p}}}}
  if(best)return{p:best,k:'aresta'};
  const h=pick(x,y);return h?{p:h.point.clone(),k:'face'}:null}
const KL={quina:'encaixou na quina',aresta:'na aresta',face:'na face (sem quina perto)'};
function ringTex(fill,stroke){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');
  x.lineWidth=9;x.strokeStyle='#fff';x.beginPath();x.arc(48,48,38,0,7);x.stroke();x.lineWidth=5;x.strokeStyle=stroke;x.beginPath();x.arc(48,48,38,0,7);x.stroke();
  if(fill){x.fillStyle=fill;x.beginPath();x.arc(48,48,16,0,7);x.fill()}
  x.fillStyle='#221B00';x.beginPath();x.arc(48,48,4,0,7);x.fill();return new THREE.CanvasTexture(c)}
let cur=null,rub=null,aim=null,aimRaf=0,aimXY=null,lastK='';
function aimObjs(){if(cur)return;const acc=css('--accent')||'#F2B705';
  cur={tex:{quina:ringTex(acc,'#221B00'),aresta:ringTex(null,acc),face:ringTex(null,'#6A6F75')},
    s:new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,sizeAttenuation:false}))};
  cur.s.renderOrder=1004;cur.s.visible=false;scene.add(cur.s);
  rub=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(),new V3()]),new THREE.LineBasicMaterial({color:acc,depthTest:false}));
  rub.renderOrder=1001;rub.visible=false;scene.add(rub)}
function queueAim(x,y,touch){aimXY=[x,y,touch];if(aimRaf)return;aimRaf=requestAnimationFrame(()=>{aimRaf=0;if(aimXY)doAim(...aimXY)})}
function doAim(x,y,touch){aimObjs();const s=snapAt(x,y);aim={s};
  const ret=$('#ret');if(touch){ret.hidden=false;ret.style.transform=`translate(${x-14}px,${y-14}px)`}
  if(!s){cur.s.visible=false;rub.visible=false;lastK='';need();return}
  cur.s.visible=true;cur.s.position.copy(s.p);cur.s.material.map=cur.tex[s.k];cur.s.material.needsUpdate=true;
  const sz=s.k==='quina'?.06:.045;cur.s.scale.set(sz,sz,1);
  if(s.k==='quina'&&lastK!=='quina'&&navigator.vibrate)try{navigator.vibrate(10)}catch(_){}
  lastK=s.k;
  if(S.pend){rub.visible=true;rub.geometry.setFromPoints([S.pend,s.p]);const d=S.pend.distanceTo(s.p);hud(`${fmt(Math.round(d))} mm`,KL[s.k])}
  else hud('Solte para marcar o 1º ponto',KL[s.k]);
  need()}
function hideAim(){aim=null;aimXY=null;lastK='';const ret=$('#ret');if(ret)ret.hidden=true;if(cur){cur.s.visible=false;rub.visible=false}need()}
function placePoint(s){const p=s.p;
  if(!S.pend){S.pend=p;S.pendObj=dot(p);scene.add(S.pendObj);hud('Agora o 2º ponto',KL[s.k]);need();return}
  scene.remove(S.pendObj);addMeas(S.pend,p);S.pend=null;S.pendObj=null}
function addMeas(a,b){
  const grp=new THREE.Group(),d=a.distanceTo(b),acc=css('--accent')||'#F2B705';
  grp.add(dot(a),dot(b));
  if(d>.05){const rr=Math.min(6,Math.max(1.2,d*.004)),cy=new THREE.Mesh(new THREE.CylinderGeometry(rr,rr,d,8),new THREE.MeshBasicMaterial({color:acc,depthTest:false,transparent:true,opacity:.95}));
    cy.position.copy(a).add(b).multiplyScalar(.5);cy.quaternion.setFromUnitVectors(new V3(0,1,0),b.clone().sub(a).normalize());cy.renderOrder=1000;grp.add(cy)}
  const n=S.meas.length+1,{t,ar}=spriteTex(`${n}  ${fmt(d)}`,acc,'#221B00');
  const lb=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,sizeAttenuation:false}));
  lb.scale.set(.05*ar,.05,1);lb.center.set(.5,-.35);lb.position.copy(a).add(b).multiplyScalar(.5);lb.renderOrder=1003;grp.add(lb);
  scene.add(grp);
  const dl=Math.abs(a.x-b.x),dp=Math.abs(a.z-b.z),da=Math.abs(a.y-b.y);
  S.meas.push({d,dl,dp,da,grp});
  hud(`${fmt(d)} mm`,`L ${fmt(dl)} · P ${fmt(dp)} · A ${fmt(da)}`);need()}
function hud(v,s){$('#hudV').textContent=v;$('#hudS').textContent=s;$('#hudN').textContent=S.meas.length}
function undo(){if(S.pend){scene.remove(S.pendObj);S.pend=null;hud('Toque o 1º ponto','encaixa nos cantos das peças')}
  else if(S.meas.length){scene.remove(S.meas.pop().grp);hud(S.meas.length?'Medição apagada':'Toque o 1º ponto','')}need()}
function clearMeas(silent){S.meas.forEach(m=>scene.remove(m.grp));S.meas=[];if(S.pend){scene.remove(S.pendObj);S.pend=null}
  if(!silent)hud('Toque o 1º ponto','encaixa nos cantos das peças');$('#hudN').textContent=0;need()}
function measList(){
  const L=$('#mList');L.innerHTML='';
  if(!S.meas.length){L.innerHTML='<div class="empty">Nenhuma medição. Com a Trena ativa, toque em dois pontos do móvel.</div>';return}
  S.meas.forEach((m,i)=>{const r=document.createElement('div');r.className='row';
    r.innerHTML=`<span class="n">${i+1}</span><span class="m"><b>${fmt(m.d)} mm</b><small>L ${fmt(m.dl)} · P ${fmt(m.dp)} · A ${fmt(m.da)}</small></span><button>Apagar</button>`;
    r.querySelector('button').onclick=()=>{scene.remove(m.grp);S.meas.splice(i,1);relabel();measList();need()};L.appendChild(r)})}
function relabel(){const keep=S.meas.splice(0);keep.forEach(m=>{scene.remove(m.grp)});
  keep.forEach(m=>{const pts=m.grp.children.filter(c=>c.isSprite);addMeas(pts[0].position.clone(),pts[1].position.clone())});
  $('#hudN').textContent=S.meas.length}

/* ---------- modos e botões ---------- */
function setMode(m){S.mode=m;$('#tNav').setAttribute('aria-pressed',m==='nav');$('#tTrena').setAttribute('aria-pressed',m==='trena');
  // na trena: 1 dedo mira (o ponto fica acima do dedo), 2 dedos giram e dão zoom
  ctl.touches.ONE=m==='trena'?-1:THREE.TOUCH.ROTATE;ctl.touches.TWO=m==='trena'?THREE.TOUCH.DOLLY_ROTATE:THREE.TOUCH.DOLLY_PAN;
  if(m!=='trena')hideAim();
  $('#hud').hidden=m!=='trena';if(m==='trena'&&!S.pend)hud('Arraste até a quina e solte','o ímã puxa para a quina · 2 dedos giram')}
function closePops(){$('#views').hidden=true;$('#tVistas').setAttribute('aria-pressed','false')}
$('#tNav').onclick=()=>setMode('nav');
$('#tTrena').onclick=()=>setMode(S.mode==='trena'?'nav':'trena');
$('#tPortas').onclick=toggleAll;
$('#tVistas').onclick=()=>{const h=!$('#views').hidden;$('#views').hidden=h;$('#tVistas').setAttribute('aria-pressed',!h)};
document.querySelectorAll('#views .chip').forEach(b=>b.onclick=()=>{view(b.dataset.v);closePops()});
$('#tXray').onclick=()=>setXray(!S.xray);
$('#tFrentes').onclick=()=>setFrentes(!S.semFrentes);
$('#tPdf').onclick=()=>makePDF();
$('#hudUndo').onclick=undo;
$('#hudList').onclick=()=>{measList();$('#sMeas').hidden=false};
$('#mClear').onclick=()=>{clearMeas();measList()};
const openSheet=()=>{$('#sOpen').hidden=false};
$('#btnOpen').onclick=openSheet;$('#btnProj').onclick=openSheet;
document.querySelectorAll('.scrim').forEach(s=>s.addEventListener('click',e=>{if(e.target===s)s.hidden=true}));
$('#pick').onclick=()=>$('#file').click();
$('#loadDemo').onclick=()=>{$('#sOpen').hidden=true;build(S.data=demo());toast('Exemplo aberto · toque numa porta ou gaveta')};
$('#file').onchange=e=>{const f=e.target.files[0];if(!f)return;const rd=new FileReader();
  rd.onload=()=>{try{const d=JSON.parse(rd.result);if(!d.malhas)throw 0;if(!d.nome)d.nome=f.name.replace(/\.json$/i,'');
      S.data=d;build(d);$('#sOpen').hidden=true;
      try{if(rd.result.length<4e6)localStorage.setItem('smv-last',rd.result)}catch(_){}
      toast(`<b>${esc(d.nome)}</b> aberto`)}
    catch(_){toast('Arquivo não reconhecido. Exporte pelo menu do SketchUp (.json).')}};
  rd.readAsText(f);e.target.value=''};

let tt;function toast(h,ms){const t=$('#toast');t.innerHTML=h;t.classList.remove('off');clearTimeout(tt);tt=setTimeout(()=>t.classList.add('off'),ms||2600)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- buscar peça (código da etiqueta / QR "SM:<código>" / material + medida aproximada) ---------- */
// peça = nó com medidas (d) vindas do exportador; e = código da etiqueta, m = material
const pecasBusca=()=>(S.nos||[]).map((N,k)=>({N,k})).filter(x=>x.N.d&&x.N.meshes.length);
const codigoDe=t=>{t=String(t||'').trim().toUpperCase();const m=t.match(/SM[:|]\s*([A-Z0-9.]+)/);return m?m[1]:t};
const dimTxt=d=>(d||[]).map(v=>fmt(Math.round(v))).join(' × ');
// agrupa as cópias iguais (mesmo código; sem código: mesmo nome + medida + material)
function agrupar(lista){const g=new Map();lista.forEach(x=>{const N=x.N,key=N.e||`${N.n}|${dimTxt(N.d)}|${N.m}`;
  if(!g.has(key))g.set(key,{N,ks:[],dif:x.dif,longe:x.longe});g.get(key).ks.push(x.k)});return[...g.values()]}
// peças IGUAIS (mesmo material e medidas ±0,5 mm), de qualquer módulo/código: destacadas junto
const igualN=(a,b)=>a.m===b.m&&a.d&&b.d&&a.d.length===b.d.length&&a.d.every((v,i)=>Math.abs(v-b.d[i])<=.5);
function porCodigo(t){const c=codigoDe(t);if(!c)return[];let r=pecasBusca().filter(x=>(x.N.e||'').toUpperCase()===c);
  if(!r.length)r=pecasBusca().filter(x=>(x.N.e||'').toUpperCase().replace(/\.\d+$/,'')===c.replace(/\.\d+$/,''));
  if(!r.length)return[];
  const ks=new Set(r.map(x=>x.k)),ig=pecasBusca().filter(x=>!ks.has(x.k)&&r.some(a=>igualN(a.N,x.N)));
  // um grupo só (código buscado + iguais): tudo destacado de uma vez
  const g=agrupar(r)[0];ig.forEach(x=>g.ks.push(x.k));g.iguais=ig.length;return[g]}
function porMedida(mat,txt,tol){const nums=(String(txt).match(/\d+(?:[.,]\d+)?/g)||[]).map(v=>parseFloat(v.replace(',','.'))).sort((a,b)=>b-a);
  tol=parseFloat(String(tol).replace(',','.'))||10;
  const todos=pecasBusca().filter(x=>!mat||x.N.m===mat).map(x=>{const ds=x.N.d.slice();let dif=0,mx=0;
    nums.forEach(n=>{let bi=-1,bd=1e9;ds.forEach((d,i)=>{const v=Math.abs(d-n);if(v<bd){bd=v;bi=i}});dif+=bd;mx=Math.max(mx,bd);if(bi>=0)ds.splice(bi,1)});
    return{...x,dif,mx}}).sort((a,b)=>a.dif-b.dif||String(a.N.e||'').localeCompare(String(b.N.e||''),undefined,{numeric:true}));
  const dentro=todos.filter(x=>x.mx<=tol);
  if(dentro.length||!nums.length)return agrupar(dentro);
  return agrupar(todos.slice(0,10).map(x=>({...x,longe:Math.round(x.mx)})))}   // nada na folga: as 10 mais próximas
let BR=[];
function listarBusca(r,msgVazio){BR=r;const el=$('#bRes');
  if(!r.length){el.innerHTML=`<div class="empty">${msgVazio||'Nenhuma peça encontrada.'}</div>`;$('#bTodas').hidden=true;return}
  const longe=r[0].longe!=null;
  el.innerHTML=(longe?'<div class="empty">Nenhuma dentro da folga · as mais próximas:</div>':'')+r.map((g,i)=>`<div class="row hit" data-i="${i}">
    <span class="cod"${g.longe!=null?' style="background:#94a3b8"':''}>${esc(g.N.e||'–')}</span>
    <span class="m"><b class="nm">${esc(g.N.n)}</b><small>${esc(g.N.m||'')} · ${dimTxt(g.N.d)}${g.ks.length>1?' · '+g.ks.length+' peças':''}${g.longe!=null?' · difere '+g.longe+' mm':''}</small></span></div>`).join('');
  // tocar numa peça destaca ela e todas as iguais (mesmo material e medidas)
  el.querySelectorAll('.row.hit').forEach(x=>x.onclick=()=>{const g=BR[+x.dataset.i];$('#sBusca').hidden=true;
    const ks=new Set(g.ks);pecasBusca().forEach(q=>{if(!ks.has(q.k)&&igualN(g.N,q.N))ks.add(q.k)});destacarBusca([...ks],g)});
  $('#bTodas').hidden=r.length<2}
// raio-X + peça(s) piscando por cima de tudo + câmera enquadra TODAS
function destacarBusca(ks,g){
  if(S.iso>=0&&!ks.every(k=>(S.nos[k].meshes[0]&&dentroIso(S.nos[k].meshes[0]))))mostrarSo(-1);   // peça fora do nível aberto
  if(S.ctx>=0||S.focus)setCtx(-1,true);
  limparBusca(true);
  const ms=[...new Set(ks.flatMap(k=>S.nos[k].meshes))];if(!ms.length)return;
  // opaca e com profundidade (27/11): antes depthTest:false desenhava a peça por cima de tudo; com raio-X as outras
  // ficam transparentes e a vermelha aparece por trás delas, na posição certa
  S.hlMat=S.hlMat||new THREE.MeshBasicMaterial({color:0xe11d48,side:THREE.DoubleSide});
  ms.forEach(me=>{me.material=S.hlMat;me.renderOrder=0});S.hl=ms;
  // só o(s) módulo(s) da peça visível(is) (móvel do configurador, não o grupo do ambiente); "Limpar" mostra tudo
  const mods=new Set(ms.map(moduloDe).filter(k=>k!=null));
  const noMod=me=>(me.userData.path||[]).some(k=>mods.has(k));
  S.isolados=S.meshes.filter(me=>me.visible&&!noMod(me));S.isolados.forEach(me=>me.visible=false);
  S.modsBusca=mods;
  setXray(true);
  const B=new THREE.Box3();ms.forEach(me=>B.expandByObject(me));
  S.frBusca=frenteModulo(ms);   // frente do módulo com as portas ainda fechadas
  S.abertos=abrirParaVer(ms,B);
  const c=B.getCenter(new V3()),r=Math.max(B.getSize(new V3()).length()/2,350);
  let dist=r/Math.sin(cam.fov*Math.PI/360)*2.2;if(cam.aspect<1)dist/=Math.max(cam.aspect,.6);
  // câmera pela frente (frente = +z no 3D), no ângulo em que nada fica na frente da peça (depois das portas abrirem)
  const mover=()=>{if(S.hl!==ms)return;const [dir,dd]=melhorAngulo(ms,c,dist),p1=c.clone().addScaledVector(dir,dd);
    if(reduce){cam.position.copy(p1);ctl.target.copy(c);ctl.update();need()}else S.anim={t:0,p0:cam.position.clone(),p1,t0:ctl.target.clone(),t1:c}};
  setTimeout(mover,S.abertos?650:0);
  const N=g?g.N:S.nos[ks[0]],qt=ks.length;
  $('#selbar').hidden=false;$('#selbar').classList.add('hlbar');
  $('#selTxt').textContent=`${N.e?N.e+' · ':''}${N.n}${qt>1?' · '+qt+' peças':''}`;
  // topo da tela (fixo enquanto destacada): peça + cliente · ambiente · módulo
  // módulo = móvel do configurador (ou o pai) da peça; caminho = onde ele está no projeto
  const D=S.data||{},km=moduloDe(ms[0]),NM=km!=null?S.nos[km]:null,modNome=NM?NM.n:'';
  const onde=km!=null&&NM&&NM.p!=null&&NM.p>=0?caminho(NM.p).join(' › '):'';
  $('#pNome').textContent=`${N.e?N.e+' · ':''}${N.n}${qt>1?' ('+qt+')':''}`;
  $('#pInfo').textContent=[D.cliente&&'Cliente '+D.cliente,D.ambiente||D.nome,modNome&&'Módulo '+modNome].filter(Boolean).join(' · ');
  // cartão fixo com a informação da peça (fica até "Limpar")
  const outrosMods=[...mods].filter(k=>k!==km).map(k=>S.nos[k]&&S.nos[k].n).filter(Boolean);
  $('#hlCard').innerHTML=`<div class="hc-t">${N.e?`<span class="cod">${esc(N.e)}</span>`:''}<b>${esc(N.n)}</b></div>
    <div><small>Módulo</small> ${esc(modNome||'–')}${onde?` <small>· ${esc(onde)}</small>`:''}</div>
    ${N.m||N.d?`<div><small>Material</small> ${esc(N.m||'–')} · <span class="num">${dimTxt(N.d)}</span></div>`:''}
    ${D.cliente||D.ambiente||D.nome?`<div><small>Projeto</small> ${esc([D.cliente,D.ambiente||D.nome].filter(Boolean).join(' · '))}</div>`:''}
    ${qt>1?`<div class="hc-ig">${qt} peças iguais destacadas${outrosMods.length?' (também em '+esc(outrosMods.join(', '))+')':''}</div>`:''}`;
  $('#hlCard').hidden=false;
  need()}
// ângulo pela frente (até 45° para os lados, de cima ou de baixo) sem nada entre a peça e a câmera;
// a câmera fica antes do 1º obstáculo (parede, outro móvel). Devolve [direção, distância]
function melhorAngulo(ms,c,dist){
  S.root.updateMatrixWorld(true);
  const pts=[],bx=new THREE.Box3();
  ms.slice(0,4).forEach(me=>{bx.setFromObject(me);const q=bx.getCenter(new V3());pts.push(q);
    [[.3,.3],[.7,.3],[.3,.7],[.7,.7]].forEach(([fx,fy])=>pts.push(new V3(bx.min.x+(bx.max.x-bx.min.x)*fx,bx.min.y+(bx.max.y-bx.min.y)*fy,q.z)))});
  const outros=S.meshes.filter(me=>me.visible&&!ms.includes(me)),rc=new THREE.Raycaster();
  const livre=(p,d)=>{rc.set(p,d);rc.near=1;rc.far=dist*2;const h=rc.intersectObjects(outros,false)[0];return h?h.distance:Infinity};
  let melhor=null;
  const caber=dist*1.25/2.2;   // distância mínima para a(s) peça(s) caberem inteiras na tela
  // peça deitada (prateleira, base): de cima, ou de baixo se estiver acima dos olhos (aéreo); em pé: quase de frente
  const tam=B0=>B0.getSize(new V3()),sz0=tam(new THREE.Box3().setFromObject(ms[0])),deitada=sz0.y<Math.min(sz0.x,sz0.z)*.35;
  const alto=c.y-(S.box?S.box.min.y:0)>1500;
  const pitches=[...new Set([...(deitada?(alto?[-30,-20,-40]:[30,20,40]):[]),12,-12,25,-25,5,35,-35])];
  const fr=S.frBusca||frenteModulo(ms),base=Math.atan2(fr.x,fr.z);   // ângulo da frente do módulo (0 = +z)
  for(const pitch of pitches)for(const yaw of[0,20,-20,35,-35,45,-45]){
    const pr=pitch*Math.PI/180,yr=base+yaw*Math.PI/180;
    const d=new V3(Math.sin(yr)*Math.cos(pr),Math.sin(pr),Math.cos(yr)*Math.cos(pr)).normalize();
    const util=Math.min(Math.min(...pts.map(p=>livre(p,d)))*.85,dist);
    if(util>=Math.min(dist,Math.max(caber,1000)))return[d,util];
    if(!melhor||util>melhor[1]*1.15)melhor=[d,util]}
  // nenhum ângulo livre a 1 m: o melhor, mas nunca colado na peça (a peça aparece por cima de tudo mesmo)
  return melhor?[melhor[0],Math.max(melhor[1],caber)]:[new V3(fr.x,.12,fr.z).normalize(),dist]}
// frente do módulo da peça (horizontal): do centro do móvel para o lado das portas/frentes dele; sem portas = +z
function frenteModulo(ms){
  const mods=new Set(ms.map(moduloDe).filter(k=>k!=null));const k=[...mods][0];const N=k!=null?S.nos[k]:null;
  if(!N||!N.box||N.box.isEmpty())return new V3(0,0,1);
  const c=N.box.getCenter(new V3()),acc=new V3(),bx=new THREE.Box3(),sz=new V3();
  for(const m of S.movers){if(!S.meshes.some(me=>moverOf(me)===m&&(me.userData.path||[]).includes(k)))continue;
    bx.makeEmpty();(m.pivot?[m.pivot]:m.objs).forEach(o=>bx.expandByObject(o));if(bx.isEmpty())continue;bx.getSize(sz);
    const q=bx.getCenter(new V3());if(sz.x<sz.z)acc.x+=Math.sign(q.x-c.x);else acc.z+=Math.sign(q.z-c.z)}
  if(Math.abs(acc.x)<.5&&Math.abs(acc.z)<.5)return new V3(0,0,1);
  return Math.abs(acc.x)>Math.abs(acc.z)?new V3(Math.sign(acc.x),0,0):new V3(0,0,Math.sign(acc.z))}
// módulo da peça: o móvel do configurador mais próximo no caminho; sem ele, o pai da peça
function moduloDe(me){const p=me.userData.path||[];for(let i=p.length-2;i>=0;i--)if(S.nos[p[i]]&&S.nos[p[i]].mod)return p[i];
  return p.length>=2?p[p.length-2]:p[0]}
// peça interna: abre a gaveta onde ela está e as portas/frentes que ficam na frente dela (fecha ao limpar)
function abrirParaVer(ms,B){
  const abrir=new Set(),proprios=new Set(ms.map(moverOf).filter(Boolean)),bx=new THREE.Box3(),sz=new V3();
  const sobrepoe=(a0,a1,b0,b1)=>Math.max(0,Math.min(a1,b1)-Math.max(a0,b0))/Math.max(1,Math.min(a1-a0,b1-b0));
  const mods=new Set(ms.map(moduloDe).filter(k=>k!=null));
  const doModulo=m=>S.meshes.some(me=>moverOf(me)===m&&(me.userData.path||[]).some(k=>mods.has(k)));
  for(const m of S.movers){
    if(m.target>.5)continue;
    if(mods.size&&!doModulo(m))continue;   // só portas/gavetas do próprio módulo da peça
    if(proprios.has(m)){                                       // peça dentro da gaveta (não a própria frente/porta)
      const so=ms.every(me=>RE_FRENTE.test(me.userData.info&&me.userData.info.n||''));
      if(m.k==='gaveta'&&!so)abrir.add(m);continue}
    bx.makeEmpty();(m.pivot?[m.pivot]:m.objs).forEach(o=>bx.expandByObject(o));if(bx.isEmpty())continue;
    bx.getSize(sz);
    // porta/frente do mesmo móvel cobrindo a peça: eixo fino da porta (x ou z) = direção da frente
    const a=sz.x<sz.z?'x':'z',b=a==='x'?'z':'x';
    const fora=bx.min[a]>=B.max[a]-25||bx.max[a]<=B.min[a]+25;
    if(fora&&sobrepoe(bx.min[b],bx.max[b],B.min[b],B.max[b])>.25&&sobrepoe(bx.min.y,bx.max.y,B.min.y,B.max.y)>.25)abrir.add(m)}
  const lista=S.movers.filter(x=>[...abrir].some(m=>x===m||(m.ln!=null&&x.ln===m.ln)));
  const antes=lista.map(x=>x.target);lista.forEach(x=>x.target=1);need();
  return lista.length?{lista,antes}:null}
function limparBusca(silent){if(!S.hl)return;
  if(S.abertos){S.abertos.lista.forEach((x,i)=>x.target=S.abertos.antes[i]);S.abertos=null}
  if(S.isolados){S.isolados.forEach(me=>me.visible=true);S.isolados=null}
  if(S.data){$('#pNome').textContent=S.data.nome||'Projeto';$('#pInfo').textContent=S.info||''}
  S.hl.forEach(me=>{me.material=me.userData.mat;me.renderOrder=0});S.hl=null;$('#hlCard').hidden=true;
  $('#selbar').classList.remove('hlbar');$('#selbar').hidden=!(S.sel&&S.sel.size);
  if(!silent)setXray(false);need()}
function buscarAgora(){const c=$('#bCod').value.trim();
  if(c){const r=porCodigo(c);listarBusca(r,`Nenhuma peça com o código <b>${esc(codigoDe(c))}</b>.`);
    if(r.length===1){$('#sBusca').hidden=true;destacarBusca(r[0].ks,r[0])}return}
  listarBusca(porMedida($('#bMat').value,$('#bMed').value,$('#bTol').value))}
function abrirBusca(){const mats=[...new Set(pecasBusca().map(x=>x.N.m).filter(Boolean))].sort();
  $('#bMat').innerHTML='<option value="">Todos os materiais</option>'+mats.map(m=>`<option>${esc(m)}</option>`).join('');
  if(!pecasBusca().some(x=>x.N.e))$('#bRes').innerHTML='<div class="empty">Este arquivo não tem os códigos das etiquetas: exporte de novo pelo SketchUp. A busca por material e medida funciona.</div>';
  $('#sBusca').hidden=false}
let tB=0;const aoVivoB=()=>{$('#bCod').value='';clearTimeout(tB);tB=setTimeout(()=>{if($('#bMed').value.trim()||$('#bMat').value)buscarAgora()},200)};
$('#tBusca').onclick=abrirBusca;
$('#bIr').onclick=buscarAgora;
$('#bCod').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();buscarAgora()}};
$('#bMed').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();buscarAgora()}};
$('#bMed').oninput=aoVivoB;$('#bMat').onchange=aoVivoB;$('#bTol').oninput=aoVivoB;
$('#bTodas').onclick=()=>{$('#sBusca').hidden=true;destacarBusca(BR.flatMap(g=>g.ks),{N:{n:`${BR.length} peças`,e:'',d:null,m:'',p:-1}})};
$('#selClear').addEventListener('click',()=>limparBusca(false));
// leitor de QR: câmera ao vivo quando o navegador deixa (site seguro); arquivo aberto pelo WhatsApp/Arquivos
// normalmente NÃO deixa → abre a câmera do próprio celular para tirar foto da etiqueta e lê o QR da foto.
let scanStream=null,scanOn=false;
const fotoQR=document.createElement('input');fotoQR.type='file';fotoQR.accept='image/*';fotoQR.setAttribute('capture','environment');fotoQR.hidden=true;document.body.appendChild(fotoQR);
const aoFoto=async inp=>{const f=inp.files&&inp.files[0];inp.value='';if(!f)return;
  $('#bQrDica').hidden=true;
  toast('Lendo o QR da foto…',2000);
  try{const t=await decodificarQR(f);
    if(t===''){toast('O QR desta etiqueta está <b>vazio</b> (etiqueta impressa antes da atualização). Imprima de novo ou digite o código.',6000);return}
    if(t){$('#bCod').value=codigoDe(t);buscarAgora();
      if(!porCodigo(t).length)toast(`QR lido: <b>${esc(String(t).slice(0,60))}</b><br>nenhuma peça com esse código neste projeto`,6000);return}
    toast('Não achei QR na foto. Chegue mais perto (QR ocupando boa parte da foto) ou digite o código.',5000)}
  catch(_){toast('Este celular não lê QR da foto. Digite o código da etiqueta (letra grande).',4500)}};
fotoQR.onchange=()=>aoFoto(fotoQR);
$('#bQrFoto').onchange=()=>aoFoto($('#bQrFoto'));
// lê o QR de um canvas: detector do navegador (Android) ou jsQR embutido (qualquer celular, iPhone também)
async function qrDoCanvas(c){
  if('BarcodeDetector' in window){try{const r=await new BarcodeDetector({formats:['qr_code']}).detect(c);if(r&&r.length)return r[0].rawValue||''}catch(_){}}
  if(window.jsQR){const x=c.getContext('2d').getImageData(0,0,c.width,c.height);const q=jsQR(x.data,c.width,c.height,{inversionAttempts:'attemptBoth'});if(q)return q.data||''}
  return null}
async function carregarImagem(file){
  if(window.createImageBitmap){try{return await createImageBitmap(file)}catch(_){}}
  return await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=URL.createObjectURL(file)})}
async function decodificarQR(file){
  if(!('BarcodeDetector' in window)&&!window.jsQR)throw new Error('sem leitor');
  const img=await carregarImagem(file),W=img.width||img.naturalWidth,H=img.height||img.naturalHeight;
  // foto do celular é grande: tenta em tamanhos menores (mais rápido e o QR fica nítido)
  for(const lado of[1000,1600,700,2400]){const k=Math.min(1,lado/Math.max(W,H)),c=document.createElement('canvas');
    c.width=Math.max(1,W*k|0);c.height=Math.max(1,H*k|0);c.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0,c.width,c.height);
    const t=await qrDoCanvas(c);if(t!=null)return t}
  return null}
// botão Ler QR: abre DIRETO a câmera do celular (foto). A câmera ao vivo travava em visualizador de arquivo
// (WhatsApp/Arquivos), sem mensagem. Se a câmera nem abrir (visualizador bloqueia), avisa para abrir no Chrome.
// o toque no botão (label) já abre o campo de foto; aqui só vigia: se a câmera não abrir em 1,5 s, mostra a orientação
function lerQR(){
  let saiu=false;const marca=()=>{saiu=true};
  addEventListener('blur',marca,{once:true});document.addEventListener('visibilitychange',marca,{once:true});
  setTimeout(()=>{removeEventListener('blur',marca);if(saiu)return;
    // visualizador do WhatsApp/Arquivos não abre câmera: orientação fica na própria tela de busca
    const d=$('#bQrDica');d.hidden=false;
    d.innerHTML='A câmera não abriu aqui. Para ler o QR:<br>'+
      '<b>1.</b> Leia o QR com o <b>Google Lens</b> (ou câmera), toque em <b>Copiar</b> e <b>cole no campo do código</b> — a peça aparece na hora; ou<br>'+
      '<b>2.</b> Salve o arquivo (WhatsApp › ⋮ › Salvar) e abra pelo app <b>Arquivos › Abrir com › Chrome</b>.'},1500)}
async function lerQRaoVivo(){
  const aoVivo='BarcodeDetector' in window&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.isSecureContext;
  if(!aoVivo){fotoQR.click();return}
  let det;try{det=new BarcodeDetector({formats:['qr_code']})}catch(_){fotoQR.click();return}
  try{scanStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}catch(_){fotoQR.click();return}
  const v=$('#scanV');v.srcObject=scanStream;$('#scan').hidden=false;scanOn=true;try{await v.play()}catch(_){}
  const passo=async()=>{if(!scanOn)return;
    try{const r=await det.detect(v);if(r&&r.length){const t=r[0].rawValue;pararQR();$('#bCod').value=codigoDe(t);buscarAgora();return}}catch(_){}
    setTimeout(passo,180)};
  passo()}
function pararQR(){scanOn=false;$('#scan').hidden=true;if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}}
$('#bQrFoto').addEventListener('click',lerQR);
// colou o texto do QR ("SM:CB", do Google Lens/câmera): busca na hora
$('#bCod').addEventListener('input',()=>{if(/SM[:|]\s*[A-Z0-9.]+/i.test($('#bCod').value)){$('#bCod').value=codigoDe($('#bCod').value);buscarAgora()}});$('#scanX').onclick=pararQR;

/* ---------- estrutura do projeto: Planta › Ambiente › Módulo › Peça (hierarquia dos componentes do SketchUp) ---------- */
// mostra SÓ o nível escolhido; o resto some. "Mostrar tudo" volta.
S.iso=-1;let TK=-1;
const dentroIso=me=>S.iso<0||(me.userData.path||[]).includes(S.iso);
// tags do SketchUp (Portas, Gavetas, Tamponamentos, Pés, Fundos, Caixa interna, Rodapé, Roda teto… e as do usuário)
S.tagsOff=new Set();
const tagOff=me=>S.tagsOff.size>0&&(me.userData.path||[]).some(k=>S.nos[k]&&S.nos[k].t&&S.tagsOff.has(S.nos[k].t));
// visibilidade final de cada malha: nível aberto + frentes + tags
const visBase=me=>dentroIso(me)&&!(S.semFrentes&&ehFrente(me))&&!tagOff(me);
function aplicarVis(){const iso=new Set(S.isolados||[]);
  for(const me of S.meshes)me.visible=!iso.has(me)&&visBase(me);
  if(S.ctx<0&&!S.focus)S.pk=S.meshes.filter(me=>me.visible);need()}
const ORDEM_TAGS=['Caixa interna','Portas','Gavetas','Puxadores','Tamponamentos','Fundos','Pés','Rodapé','Roda teto'];
// botões das tags: na Estrutura (#tTags) e na barra do Explodir (#exTags); os dois ficam iguais.
// Só as tags que existem no nível aberto (ex.: dentro do módulo: Portas, Gavetas, Fundos…).
function desenharTags(){
  // só nós DENTRO do nível aberto (o próprio nível ou descendentes) que têm algo visível nele
  const dentroDe=k=>{for(let x=k,g=0;x!=null&&x>=0&&g<200;x=S.nos[x].p,g++)if(x===S.iso)return true;return false};
  const noNivel=(N,k)=>N.t&&N.meshes.length&&(S.iso<0||dentroDe(k));
  const ts=[...new Set((S.nos||[]).filter(noNivel).map(N=>N.t))]
    .sort((a,b)=>{const ia=ORDEM_TAGS.indexOf(a),ib=ORDEM_TAGS.indexOf(b);return(ia<0?99:ia)-(ib<0?99:ib)||a.localeCompare(b,'pt-BR')});
  for(const el of[$('#tTags'),$('#exTags')]){
    el.hidden=!ts.length;if(!ts.length){el.innerHTML='';continue}
    el.innerHTML='<small>Mostrar / ocultar (tags)</small>'+ts.map(t=>`<button data-t="${esc(t)}" class="${S.tagsOff.has(t)?'off':''}">${esc(t)}</button>`).join('');
    el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const t=b.dataset.t;S.tagsOff.has(t)?S.tagsOff.delete(t):S.tagsOff.add(t);
      document.querySelectorAll(`.tagsbox button[data-t="${CSS.escape(t)}"]`).forEach(x=>x.classList.toggle('off',S.tagsOff.has(t)));aplicarVis()})}}
function filhosDe(k){if(!S.nos)return[];if(!S._filhos){S._filhos=new Map();S.nos.forEach((N,i)=>{const p=N.p==null?-1:N.p;if(!S._filhos.has(p))S._filhos.set(p,[]);S._filhos.get(p).push(i)})}
  return(S._filhos.get(k)||[]).filter(i=>S.nos[i].meshes.length)}
const ehPeca=k=>!!S.nos[k].d&&!filhosDe(k).length;
function nPecas(k){S._np=S._np||new Map();if(S._np.has(k))return S._np.get(k);
  const n=ehPeca(k)?1:filhosDe(k).reduce((a,i)=>a+nPecas(i),0);S._np.set(k,n);return n}
// ---- explodir: cada componente de dentro do nível aberto se afasta do centro (barra 0–100%)
function explodir(f){
  const k=S.iso,fs=k>=0?filhosDe(k):filhosDe(-1);
  const C=(k>=0&&S.nos[k].box&&!S.nos[k].box.isEmpty()?S.nos[k].box:S.box).getCenter(new V3());
  const W=new V3(),L0=new V3(),L1=new V3();
  for(const me of S.meshes){if(!me.userData.p0)me.userData.p0=me.position.clone();me.position.copy(me.userData.p0)}
  if(f>0)fs.forEach(i=>{const N=S.nos[i];if(!N.box||N.box.isEmpty())return;
    const d=N.box.getCenter(new V3()).sub(C);if(d.lengthSq()<1)return;
    W.copy(d).multiplyScalar(f*1.6);   // até 1,6 × a distância do centro
    // deslocamento no mundo → no quadro do pai da malha (porta com pivô gira junto)
    N.meshes.forEach(me=>{const par=me.parent;if(!par)return;const o=par.getWorldPosition(new V3());
      L0.copy(par.worldToLocal(o.clone()));L1.copy(par.worldToLocal(o.clone().add(W)));
      me.position.copy(me.userData.p0).add(L1.sub(L0))})});
  S.root.updateMatrixWorld(true);need()}
function zerarExplosao(){$('#exR').value=0;$('#exV').textContent='0%';if(S.meshes&&S.meshes.some(me=>me.userData.p0))explodir(0)}
$('#exR').addEventListener('input',()=>{const v=+$('#exR').value;$('#exV').textContent=v+'%';explodir(v/100)});
$('#exR').addEventListener('change',()=>{   // soltou a barra: enquadra tudo o que está visível (já explodido)
  const B=new THREE.Box3();S.meshes.forEach(me=>{if(me.visible)B.expandByObject(me)});
  if(!B.isEmpty()){B.expandByScalar(B.getSize(new V3()).length()*.08);S.fitBox=B;view('iso')}});
function mostrarExplodir(){const k=S.iso,n=(k>=0?filhosDe(k):filhosDe(-1)).length;$('#explode').hidden=!(n>=2&&!(k>=0&&ehPeca(k)));
  if(!$('#explode').hidden)desenharTags()}   // tags do nível aberto junto da barra do Explodir
function mostrarSo(k){
  zerarExplosao();
  limparBusca(true);if(S.ctx>=0||S.focus)setCtx(-1,true);
  S.iso=k;const vis=[];
  for(const me of S.meshes){const v=visBase(me);me.visible=v;if(v)vis.push(me)}
  S.pk=vis;
  if(k<0){S.fitBox=null;if(S.data){$('#pNome').textContent=S.data.nome||'Projeto';$('#pInfo').textContent=S.info||''}}
  else{const N=S.nos[k];S.fitBox=N.box&&!N.box.isEmpty()?N.box:null;$('#pNome').textContent=(N.e?N.e+' · ':'')+N.n;
    $('#pInfo').textContent=[S.data&&S.data.cliente&&'Cliente '+S.data.cliente,...caminho(k).slice(0,-1)].filter(Boolean).join(' › ')||(S.data&&S.data.nome)||''}
  $('#btnBack').hidden=k<0;
  mostrarExplodir();
  desenharTags();   // só as tags que existem no nível aberto (dentro do módulo não aparece "Paredes")
  view('iso');need()}
function desenharArvore(k){TK=k;
  const trilha=[-1,...(k>=0?(()=>{const c=[];for(let x=k,g=0;x>=0&&g<200;x=S.nos[x].p,g++)c.unshift(x);return c})():[])];
  $('#tTrilha').innerHTML=trilha.map((x,i)=>`${i?'<span>›</span>':''}<button data-k="${x}" class="${x===k?'at':''}">${esc(x<0?((S.data&&S.data.nome)||'Projeto'):S.nos[x].n)}</button>`).join('');
  $('#tTrilha').querySelectorAll('button').forEach(b=>b.onclick=()=>{const x=+b.dataset.k;mostrarSo(x);desenharArvore(x)});
  const fs=filhosDe(k).slice().sort((a,b)=>(ehPeca(a)-ehPeca(b))||String(S.nos[a].n).localeCompare(String(S.nos[b].n),'pt-BR',{numeric:true}));
  if(!fs.length){$('#tLista').innerHTML='<div class="empty">Sem itens dentro deste nível.</div>';return}
  $('#tLista').innerHTML=fs.map(i=>{const N=S.nos[i],pc=ehPeca(i),np=nPecas(i),nf=filhosDe(i).length;
    const ic=pc?'▭':(N.mod?'🗄️':'📁');
    const sub=pc?`${N.e?'<b>'+esc(N.e)+'</b> · ':''}${dimTxt(N.d)}${N.m?' · '+esc(N.m):''}`:`${nf} ${nf===1?'item':'itens'} · ${np} peça${np===1?'':'s'}`;
    return`<div class="row no${S.iso===i?' sel':''}" data-k="${i}"><span class="ic">${ic}</span><span class="m"><b>${esc(N.n)}</b><small>${sub}</small></span>${pc?'':'<span class="vai">›</span>'}</div>`}).join('');
  $('#tLista').querySelectorAll('.row.no').forEach(r=>r.onclick=()=>{const i=+r.dataset.k;mostrarSo(i);
    if(ehPeca(i)){$('#sTree').hidden=true;toast(`<b>${esc(S.nos[i].e?S.nos[i].e+' · ':'')}${esc(S.nos[i].n)}</b> · <span class="num">${dimTxt(S.nos[i].d)}</span>`,3000)}
    else desenharArvore(i)})}
$('#btnTree').onclick=()=>{desenharTags();desenharArvore(S.iso>=0&&!ehPeca(S.iso)?S.iso:(S.iso>=0?(S.nos[S.iso].p??-1):-1));$('#sTree').hidden=false};
$('#tTudo').onclick=()=>{mostrarSo(-1);desenharArvore(-1)};
$('#tVer').onclick=()=>{$('#sTree').hidden=true};

/* ---------- PDF (padrão detalhamento Studio Mob) ---------- */
let DL=null;try{if(window.claude&&claude.use)claude.use('downloads').then(x=>{DL=x}).catch(()=>{})}catch(_){}
function loadScript(src){return new Promise((ok,no)=>{if(window.jspdf)return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
const LOGO='data:image/png;base64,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';
let LOGO_R=.28;try{const li=new Image();li.onload=()=>{if(li.naturalWidth)LOGO_R=li.naturalHeight/li.naturalWidth};li.src=LOGO}catch(_){}
const ENG='Maikon Ademir',RED=[192,57,43],BLUE=[31,78,121],GRAY=[85,85,85];
const fi=v=>String(Math.round(v));
const rgb=h=>{const n=parseInt(String(h||'#D8D4CC').slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
// projeções (three: X direita, Y cima, Z frente). A frente, B fundo, C esquerda, D direita
const PV={
  P:{u:p=>p.x,v:p=>-p.z,d:p=>-p.y},
  A:{u:p=>p.x,v:p=>p.y,d:p=>-p.z,t:'Vista A — frente'},
  B:{u:p=>-p.x,v:p=>p.y,d:p=>p.z,t:'Vista B — fundo'},
  C:{u:p=>p.z,v:p=>p.y,d:p=>p.x,t:'Vista C — lateral esquerda'},
  D:{u:p=>-p.z,v:p=>p.y,d:p=>-p.x,t:'Vista D — lateral direita'}};
const _p=new V3();
function partsWorld(set){const out=[];
  for(const me of S.meshes){if(set&&!(me.userData.path||[]).some(k=>set.has(k)))continue;
    me.updateWorldMatrix(true,false);const m4=me.matrixWorld,info=me.userData.info;
    const tr=a=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i+=3){_p.set(a[i],a[i+1],a[i+2]).applyMatrix4(m4);o[i]=_p.x;o[i+1]=_p.y;o[i+2]=_p.z}return o};
    const t=tr(me.geometry.attributes.position.array),e=tr(me.userData.eg.attributes.position.array),box=new THREE.Box3();
    for(let i=0;i<t.length;i+=3)box.expandByPoint(_p.set(t[i],t[i+1],t[i+2]));
    out.push({t,e,box,c:info.c,mov:!!moverOf(me),info,path:me.userData.path||[],g:info.g})}
  return out}
function ext(V,b){const r=[1e9,-1e9,1e9,-1e9,1e9,-1e9];
  for(let i=0;i<8;i++){_p.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z);const q=[V.u(_p),V.v(_p),V.d(_p)];
    for(let k=0;k<3;k++){r[2*k]=Math.min(r[2*k],q[k]);r[2*k+1]=Math.max(r[2*k+1],q[k])}}return r}
function uni(r,x){for(let i=0;i<6;i+=2){r[i]=Math.min(r[i],x[i]);r[i+1]=Math.max(r[i+1],x[i+1])}return r}
const R0=()=>[1e9,-1e9,1e9,-1e9,1e9,-1e9];

function drawView(doc,W,key,R,interno){
  const V=PV[key];let ps=W.map(p=>Object.assign({},p,{x:ext(V,p.box)}));
  if(interno){ps=ps.filter(p=>!p.mov&&!/^(porta|frente|basculante)/i.test(p.info.n||''));
    if(key!=='P'&&ps.length){const dmin=Math.min(...ps.map(p=>p.x[4])),cut=ps.filter(p=>!(p.x[5]-p.x[4]<40&&p.x[4]<dmin+30));if(cut.length)ps=cut}}
  if(!ps.length)return null;
  const U0=Math.min(...ps.map(p=>p.x[0])),U1=Math.max(...ps.map(p=>p.x[1])),V0=Math.min(...ps.map(p=>p.x[2])),V1=Math.max(...ps.map(p=>p.x[3]));
  const D0=Math.min(...ps.map(p=>p.x[4]));
  const mx=18,my=13,s=Math.min((R.w-2*mx)/Math.max(1,U1-U0),(R.h-2*my)/Math.max(1,V1-V0));
  const ox=R.x+(R.w-(U1-U0)*s)/2,oy=R.y+R.h-my-((R.h-2*my)-(V1-V0)*s)/2;
  const X=u=>ox+(u-U0)*s,Y=v=>oy-(v-V0)*s;
  ps.sort((a,b)=>(b.x[4]+b.x[5])-(a.x[4]+a.x[5]));
  // desenho em imagem (~300 dpi) para o PDF ficar leve; cotas e textos continuam em vetor
  const K=11.8,cnv=document.createElement('canvas');cnv.width=Math.round(R.w*K);cnv.height=Math.round(R.h*K);
  const g=cnv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cnv.width,cnv.height);g.lineJoin='round';
  const PX=u=>(X(u)-R.x)*K,PY=v=>(Y(v)-R.y)*K;
  for(const p of ps){const c=p.c||'#D8D4CC',t=p.t,e=p.e;g.fillStyle=c;g.strokeStyle=c;g.lineWidth=.8;g.beginPath();
    for(let i=0;i<t.length;i+=9){const a=[0,3,6].map(k=>{_p.set(t[i+k],t[i+k+1],t[i+k+2]);return[PX(V.u(_p)),PY(V.v(_p))]});
      const ar=(a[1][0]-a[0][0])*(a[2][1]-a[0][1])-(a[2][0]-a[0][0])*(a[1][1]-a[0][1]);if(Math.abs(ar)<.05)continue;
      const q=ar>0?a:[a[0],a[2],a[1]];   // mesmo sentido em todos: frente e verso não se anulam no preenchimento
      g.moveTo(q[0][0],q[0][1]);g.lineTo(q[1][0],q[1][1]);g.lineTo(q[2][0],q[2][1]);g.closePath()}
    g.fill();g.stroke();
    g.strokeStyle='#1e1e1e';g.lineWidth=1.4;g.beginPath();
    for(let i=0;i<e.length;i+=6){_p.set(e[i],e[i+1],e[i+2]);const x1=PX(V.u(_p)),y1=PY(V.v(_p));_p.set(e[i+3],e[i+4],e[i+5]);const x2=PX(V.u(_p)),y2=PY(V.v(_p));
      if(Math.abs(x1-x2)+Math.abs(y1-y2)>.5){g.moveTo(x1,y1);g.lineTo(x2,y2)}}
    g.stroke()}
  doc.addImage(cnv.toDataURL('image/jpeg',.9),'JPEG',R.x,R.y,R.w,R.h);
  return{V,ps,U0,U1,V0,V1,D0,X,Y,s,key}}
// ignora peças soltas longe do móvel (ficam fora da escala do desenho)
function principal(W){const n=W.length;if(n<3)return W;const par=W.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
  const bx=W.map(p=>p.box.clone().expandByScalar(250));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(bx[i].intersectsBox(bx[j]))par[f(i)]=f(j);
  const cnt={};W.forEach((_,i)=>{const r=f(i);cnt[r]=(cnt[r]||0)+1});
  const keep=new Set(Object.keys(cnt).filter(k=>cnt[k]>=Math.max(3,n*.12)).map(Number));
  return keep.size?W.filter((_,i)=>keep.has(f(i))):W}

function uniq(a,tol){tol=tol==null?1:tol;a=a.slice().sort((x,y)=>x-y);const o=[];for(const v of a)if(!o.length||v-o[o.length-1]>tol)o.push(v);return o}
// cotas em corrente: linha + traço reto, sem setas; pequenas escalonadas com linha guia; só mm inteiro
function chain(doc,pts,map,pos,vert,side){
  pts=uniq(pts);if(pts.length<2)return;
  doc.setDrawColor(...RED);doc.setTextColor(...RED);doc.setLineWidth(.15);doc.setFont('helvetica','normal');doc.setFontSize(6);
  const P=pts.map(map),a=Math.min(...P),b=Math.max(...P);
  if(vert)doc.line(pos,a,pos,b);else doc.line(a,pos,b,pos);
  P.forEach(q=>{if(vert)doc.line(pos-1.2,q,pos+1.2,q);else doc.line(q,pos-1.2,q,pos+1.2)});
  let k=0;
  for(let i=0;i<pts.length-1;i++){const t=fi(Math.abs(pts[i+1]-pts[i])),m=(P[i]+P[i+1])/2,len=Math.abs(P[i+1]-P[i]),tw=doc.getTextWidth(t);
    const small=len<tw+1.2;let lvl=0;if(small){k++;lvl=k%3}
    if(vert){
      if(!small)doc.text(t,side>0?pos+2.6:pos-.8,m+tw/2,{angle:90});
      else{const off=1.6+lvl*6.5,x=side>0?pos+off:pos-off-tw;doc.text(t,x,m+.8);
        if(lvl){doc.setLineWidth(.08);doc.line(pos,m,side>0?x-.3:x+tw+.3,m);doc.setLineWidth(.15)}}
    }else{
      if(!small)doc.text(t,m,side>0?pos-1:pos+2.6,{align:'center'});
      else{const off=lvl*2.6,y=side>0?pos-1-off:pos+2.6+off;doc.text(t,m,y,{align:'center'});
        if(lvl){doc.setLineWidth(.08);doc.line(m,pos,m,side>0?y+.4:y-2.2);doc.setLineWidth(.15)}}}}
  doc.setTextColor(0,0,0)}
function grupoRects(G){const gr={};G.ps.forEach(p=>{if(!p.mov||p.g==null||p.g<0)return;uni(gr[p.g]||(gr[p.g]=R0()),p.x)});return gr}
// a frente abre para o lado de quem olha esta vista?
function deFrente(G,gi,r){if(!(r[1]-r[0]>60&&r[3]-r[2]>60&&r[5]-r[4]<80))return false;
  const m=S.movers.find(q=>q.gis&&q.gis.includes(+gi)),g=(S.data.grupos||[])[gi];if(!m||!g)return false;
  const c=toV(cen(g.b));let dl;
  if(m.type==='rot'){const H=m.H||m.pivot.position;dl=c.clone().sub(H).applyAxisAngle(m.axis,m.ang*.2).add(H).sub(c)}else dl=m.dir.clone();
  return G.V.d(dl)<0}
function cotasView(doc,G,interno){
  const {U0,U1,V0,V1,X,Y,ps}=G;let hu=[U0,U1],hv=[V0,V1];
  if(!interno){Object.entries(grupoRects(G)).forEach(([gi,r])=>{if(deFrente(G,gi,r)){hu.push(r[0],r[1]);hv.push(r[2],r[3])}})}
  else{const Ht=V1-V0,vp=[],hp=[];ps.forEach(p=>{const du=p.x[1]-p.x[0],dv=p.x[3]-p.x[2];   // só chapas estruturais
      if(du>=6&&du<=40&&dv>=Math.max(250,.3*Ht))vp.push(p.x);if(dv>=6&&dv<=40&&du>=250)hp.push(p.x)});
    // corrente na linha que cruza mais chapas (uma coluna / uma altura), como no detalhamento
    const linha=(L,a,b)=>{let best=null,bc=0;for(const x of L){const c=(x[a]+x[b])/2,n=L.filter(q=>q[a]<=c&&q[b]>=c).length;if(n>bc){bc=n;best=c}}
      return best==null?[]:L.filter(q=>q[a]<=best&&q[b]>=best)};
    linha(vp,2,3).forEach(x=>hu.push(x[0],x[1]));linha(hp,0,1).forEach(x=>hv.push(x[2],x[3]))}
  const bu=uniq(hu),bv=uniq(hv);
  chain(doc,[U0,U1],X,Y(V1)-5,false,1);
  if(bu.length>2)chain(doc,bu,X,Y(V0)+6,false,-1);
  chain(doc,[V0,V1],Y,X(U0)-5,true,-1);
  if(bv.length>2)chain(doc,bv,Y,X(U1)+6,true,1)}
function nomesModulos(doc,G,cor){
  const lv=S.sel.size?[...S.sel]:S.nos.map((_,i)=>i).filter(i=>S.nos[i].p===S.ctx);
  const r={};G.ps.forEach(p=>{const k=lv.find(i=>p.path.includes(i));if(k!=null)uni(r[k]||(r[k]=R0()),p.x)});if(Object.keys(r).length<2)return;
  doc.setFont('helvetica','bold');doc.setFontSize(7);doc.setTextColor(...(cor||BLUE));
  for(const [md,x] of Object.entries(r)){const M=S.nos[md];if(!M)continue;const cx=G.X((x[0]+x[1])/2),cy=G.key==='P'?G.Y((x[2]+x[3])/2)+1:G.Y(x[3])+4;
    doc.text(M.n,cx,cy,{align:'center'})}
  doc.setTextColor(0,0,0)}
// portas: triângulo (base no lado da dobradiça), correr: seta, planta: folha a 90° + arco; nome na frente
function marcas(doc,G){
  const {V,X,Y,key,D0}=G,G0=S.data.grupos||[];
  doc.setLineDashPattern([],0);
  for(const [gi,r] of Object.entries(grupoRects(G))){const g=G0[gi];if(!g||g.a)continue;
    const m=S.movers.find(q=>q.gis&&q.gis.includes(+gi));
    if(key==='P'){if(m&&m.type==='rot'&&Math.abs(m.axis.y)>.9&&g.k!=='gaveta')arco(doc,G,m,g);continue}
    if(!deFrente(G,gi,r))continue;
    const x0=X(r[0]),x1=X(r[1]),y0=Y(r[2]),y1=Y(r[3]),ym=(y0+y1)/2,xm=(x0+x1)/2;
    doc.setDrawColor(40,40,40);doc.setLineWidth(.18);
    if(m&&m.type==='rot'&&g.k!=='gaveta'){doc.setLineDashPattern([1.6,.9],0);
      if(Math.abs(m.axis.y)>.9){const hu=V.u(m.H),xh=Math.abs(hu-r[0])<Math.abs(hu-r[1])?x0:x1,xo=xh===x0?x1:x0;
        doc.line(xh,y1,xh,y0);doc.line(xh,y0,xo,ym);doc.line(xo,ym,xh,y1)}
      else{const hv=V.v(m.H),yh=Math.abs(hv-r[3])<Math.abs(hv-r[2])?y1:y0,yo=yh===y1?y0:y1;
        doc.line(x0,yh,x1,yh);doc.line(x1,yh,xm,yo);doc.line(xm,yo,x0,yh)}
      doc.setLineDashPattern([],0)}
    else if(m&&g.k==='correr'){const sg=Math.sign(V.u(m.dir))||1,L=(x1-x0)*.3,xa=xm-sg*L/2,xb=xm+sg*L/2;
      doc.setLineWidth(.3);doc.line(xa,ym+3,xb,ym+3);doc.setFillColor(40,40,40);doc.triangle(xb,ym+3,xb-sg*2.2,ym+1.9,xb-sg*2.2,ym+4.1,'F')}
    doc.setFont('helvetica','bold');doc.setFontSize(6.5);doc.setTextColor(0,0,0);doc.text(g.n,xm,ym+(m&&g.k==='correr'?-1:1),{align:'center'})}}
function arco(doc,G,m,g){const {V,X,Y}=G,P=q=>[X(V.u(q)),Y(V.v(q))];
  const c=toV(cen(g.b)),H=m.H.clone();H.y=c.y;const w=c.clone().sub(H);w.y=0;
  const far=H.clone().add(w.multiplyScalar(2)),op=far.clone().sub(H).applyAxisAngle(m.axis,m.ang).add(H);
  const h=P(H),f=P(far),o=P(op);
  doc.setDrawColor(40,40,40);doc.setLineWidth(.22);doc.line(h[0],h[1],o[0],o[1]);
  doc.setLineDashPattern([1.2,.8],0);doc.setLineWidth(.15);
  const Rr=Math.hypot(f[0]-h[0],f[1]-h[1]),a0=Math.atan2(f[1]-h[1],f[0]-h[0]);let da=Math.atan2(o[1]-h[1],o[0]-h[0])-a0;
  while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  let px=f[0],py=f[1];for(let i=1;i<=18;i++){const a=a0+da*i/18,nx=h[0]+Rr*Math.cos(a),ny=h[1]+Rr*Math.sin(a);doc.line(px,py,nx,ny);px=nx;py=ny}
  doc.setLineDashPattern([],0)}
function cruz(doc,cx,cy,r){doc.setDrawColor(...BLUE);doc.setFillColor(...BLUE);doc.setLineWidth(.6);doc.circle(cx,cy,.9,'F');
  [['A',0,1],['B',0,-1],['C',-1,0],['D',1,0]].forEach(([t,dx,dy])=>{const ex=cx+dx*r,ey=cy+dy*r,px=-dy,py=dx;
    doc.setLineWidth(.6);doc.setFillColor(...BLUE);doc.line(cx,cy,ex-dx*2.6,ey-dy*2.6);
    doc.triangle(ex,ey,ex-dx*3.4+px*1.6,ey-dy*3.4+py*1.6,ex-dx*3.4-px*1.6,ey-dy*3.4-py*1.6,'F');
    const lx=cx+dx*(r+5.2),ly=cy+dy*(r+5.2);doc.setFillColor(255,255,255);doc.setLineWidth(.4);doc.circle(lx,ly,3,'FD');
    doc.setTextColor(...BLUE);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text(t,lx,ly+1.3,{align:'center'})});
  doc.setTextColor(0,0,0)}
function legendaInfo(W){const mats={};W.forEach(p=>{const n=(p.info.m||'').trim();if(n&&!mats[n])mats[n]=p.c});
  const gs=new Set(W.map(p=>p.g)),usa=m=>m.gis&&m.gis.some(i=>gs.has(i)),fer=[];
  const gv=S.movers.filter(m=>m.k==='gaveta'&&m.type==='tr'&&usa(m));
  if(gv.length){const cms=uniq(gv.map(m=>Math.max(25,Math.floor(m.dist/.8/50)*5)),.5);fer.push(`Corrediça: oculta Ultrafer ${cms.join(' / ')} cm (gavetas)`)}
  if(S.movers.some(m=>m.type==='rot'&&m.k!=='gaveta'&&usa(m)))fer.push('Dobradiça: Ultrafer (portas)');
  return{mats,fer}}
function legendaH(doc,L){let y=199.5;doc.setTextColor(0,0,0);doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.text('Legenda de cores:',7.4,y);
  let x=42;doc.setFont('helvetica','normal');doc.setFontSize(7.2);doc.setDrawColor(0,0,0);doc.setLineWidth(.15);
  for(const [n,c] of Object.entries(L.mats)){const w=doc.getTextWidth(n);if(x+6.5+w>290)break;doc.setFillColor(...rgb(c));doc.rect(x,y-2.6,5,3.4,'FD');doc.text(n,x+6.5,y);x+=6.5+w+6}
  y=205.5;doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.text('Ferragens:',7.4,y);doc.setFont('helvetica','normal');doc.setFontSize(7.2);doc.text(L.fer.join('  ·  ')||'—',42,y)}
function legendaV(doc,L,x,y){doc.setTextColor(0,0,0);doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.text('Legenda de cores',x,y);y+=6;
  doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setDrawColor(0,0,0);doc.setLineWidth(.15);
  for(const [n,c] of Object.entries(L.mats)){doc.setFillColor(...rgb(c));doc.rect(x,y-3,6,4,'FD');doc.text(doc.splitTextToSize(n,58)[0],x+8.5,y);y+=6.2}
  y+=3;doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.text('Ferragens',x,y);y+=5.5;doc.setFont('helvetica','normal');doc.setFontSize(7.5);
  for(const t of L.fer.length?L.fer:['—']){const ls=doc.splitTextToSize('• '+t,64);doc.text(ls,x,y);y+=ls.length*3.6+1.4}
  return y}
function page(doc,I,titulo,sub){if(I.n++)doc.addPage();
  try{doc.addImage(LOGO,'PNG',7.4,4.6,46,46*LOGO_R)}catch(_){}
  doc.setTextColor(0,0,0);doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.text(`Cliente: ${I.cliente}`,59.4,7.6);
  doc.setFont('helvetica','normal');doc.text(`Ambiente: ${I.amb}`,59.4,12.6);
  doc.setFont('helvetica','bold');doc.text(`Eng. técnico: ${ENG}`,289.6,7.6,{align:'right'});
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...GRAY);doc.text(`Medidas em mm · folha ${I.n}`,289.6,12.6,{align:'right'});
  doc.setDrawColor(34,34,34);doc.setLineWidth(.35);doc.line(7.4,17.2,289.6,17.2);
  doc.setTextColor(0,0,0);doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text(titulo,7.4,24.5);
  if(sub){doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...GRAY);doc.text(doc.splitTextToSize(sub,280)[0],7.4,29.6);doc.setTextColor(0,0,0)}}
function tituloDesenho(doc,t,x,y){doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(...BLUE);doc.text(t,x,y);doc.setTextColor(0,0,0)}

async function makePDF(){
  if(!S.data)return;
  const set=S.sel.size?new Set(S.sel):(S.ctx>=0?new Set([S.ctx]):null);
  toast('Gerando PDF…',20000);$('#tPdf').setAttribute('aria-pressed','true');
  try{await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')}
  catch(_){toast('Sem internet para gerar o PDF');$('#tPdf').setAttribute('aria-pressed','false');return}
  await new Promise(r=>setTimeout(r,30));
  // imagem da trena (estado atual), antes de fechar as portas
  let shot=null;
  if(S.meas.length){const sp=cam.position.clone(),st=ctl.target.clone(),bg=scene.background,pr=R.getPixelRatio();
    scene.background=new THREE.Color('#ffffff');R.setPixelRatio(1);R.setSize(1600,1200,false);cam.aspect=4/3;cam.updateProjectionMatrix();
    R.render(scene,cam);shot=cv.toDataURL('image/jpeg',.86);
    scene.background=bg;R.setPixelRatio(pr);cam.position.copy(sp);ctl.target.copy(st);resize();ctl.update()}
  const saved=S.movers.map(m=>[m.t,m.target]);S.movers.forEach(m=>{m.t=0;m.target=0;apply(m)});S.root.updateMatrixWorld(true);
  let doc,fname;
  try{
    const W=principal(partsWorld(set)),L=legendaInfo(W),{jsPDF}=window.jspdf;doc=new jsPDF({unit:'mm',format:'a4',orientation:'landscape'});
    const nomesM=set?[...set].map(k=>S.nos[k].n):[],amb=S.data.ambiente||S.data.nome||'Projeto';
    const I={n:0,cliente:S.data.cliente||'',amb};
    const mods=set?` Módulos: ${nomesM.join(', ')}.`:'';
    // folha 1: planta baixa
    page(doc,I,'Planta baixa','A cruz indica a face de cada vista (A, B, C, D).'+mods);
    const P=drawView(doc,W,'P',{x:7,y:34,w:208,h:164},false);
    if(P){marcas(doc,P);nomesModulos(doc,P);
      chain(doc,[P.U0,P.U1],P.X,P.Y(P.V0)+6,false,-1);chain(doc,[P.V0,P.V1],P.Y,P.X(P.U1)+6,true,1);
      const cx=(P.X(P.U0)+P.X(P.U1))/2,cy=(P.Y(P.V0)+P.Y(P.V1))/2;cruz(doc,cx,cy,Math.min(16,Math.max(9,(P.X(P.U1)-P.X(P.U0))/5)))}
    let y=legendaV(doc,L,222,42);y+=6;
    doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text('Vistas',222,y);y+=5.5;doc.setFont('helvetica','normal');doc.setFontSize(7.6);
    ['A — frente','B — fundo','C — lateral esquerda','D — lateral direita'].forEach(t=>{doc.text(t,222,y);y+=4.6});
    if(set){y+=3;doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text('Módulos',222,y);y+=5.5;doc.setFont('helvetica','normal');doc.setFontSize(7.6);
      nomesM.forEach(t=>{doc.text(doc.splitTextToSize(t,64)[0],222,y);y+=4.6})}
    // folhas A, B, C, D: externo + interno
    for(const k of ['A','B','C','D']){
      page(doc,I,PV[k].t,'Externo: fechado, com portas e frentes. Interno: sem portas e frentes. Cotas em corrente.'+mods);
      tituloDesenho(doc,'EXTERNO',9,40);const E=drawView(doc,W,k,{x:7,y:36,w:139,h:158},false);
      if(E){cotasView(doc,E,false);marcas(doc,E)}
      tituloDesenho(doc,'INTERNO (sem frentes)',152,40);const N=drawView(doc,W,k,{x:150,y:36,w:139,h:158},true);
      if(N){cotasView(doc,N,true);nomesModulos(doc,N)}
      legendaH(doc,L)}
    if(shot){page(doc,I,'Medições da trena','Pontos marcados no visualizador 3D.');
      doc.addImage(shot,'JPEG',7.4,34,170,127.5);doc.setDrawColor(200,200,200);doc.rect(7.4,34,170,127.5);
      let ty=40;doc.setFontSize(8.5);doc.setFont('helvetica','bold');[['Nº',185],['Distância',195],['Larg.',222],['Prof.',242],['Alt.',262]].forEach(([t,x])=>doc.text(t,x,ty));
      doc.setFont('helvetica','normal');S.meas.forEach((m,i)=>{ty+=5.5;if(ty>195)return;doc.text(String(i+1),185,ty);doc.text(fi(m.d),195,ty);doc.text(fi(m.dl),222,ty);doc.text(fi(m.dp),242,ty);doc.text(fi(m.da),262,ty)})}
    fname=((amb+(set&&nomesM.length<=3?' - '+nomesM.join(', '):'')).replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,120)||'Projeto')+'.pdf';
  }catch(err){console.error(err);toast('Erro ao gerar o PDF');doc=null}
  S.movers.forEach((m,i)=>{m.t=saved[i][0];m.target=saved[i][1];apply(m)});need();
  $('#tPdf').setAttribute('aria-pressed','false');
  if(!doc)return;
  try{
    if(DL){await DL.save({filename:fname,data:doc.output('blob')});toast('PDF salvo')}
    else{doc.save(fname);toast('PDF gerado')}
  }catch(e){toast(e&&e.code==='declined'?'PDF não salvo':'Não foi possível salvar o PDF aqui')}
}

/* ---------- exemplo: balcão 1200 × 578 × 820 ---------- */
function demo(){
  const G=[],M=[],C={cx:'#EAE7E0',fd:'#D3CEC3',fr:'#B07A4F',px:'#A9AFB5',pe:'#2E2F31',gv:'#DDD7CB'};
  const box=(n,c,g,x0,y0,z0,x1,y1,z1,mt)=>{M.push({n,g,c,m:mt,
    p:[x0,y0,z0,x1,y0,z0,x1,y1,z0,x0,y1,z0,x0,y0,z1,x1,y0,z1,x1,y1,z1,x0,y1,z1],
    i:[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7],
    d:[x1-x0,y1-y0,z1-z0].map(v=>+v.toFixed(1)).sort((a,b)=>b-a)})};
  const R0=[0,-14,100,1200,578,820],grp=(n,k,b)=>{G.push({n,k,b,r:R0});return G.length-1};
  const B='MDF Branco TX 18',F='MDF Freijó 18';
  box('Lateral',C.cx,-1,0,18,100,18,578,820,B);box('Lateral',C.cx,-1,1182,18,100,1200,578,820,B);
  box('Base Inferior',C.cx,-1,18,18,100,1182,578,118,B);box('Base Superior',C.cx,-1,18,18,802,1182,578,820,B);
  box('Coluna 1',C.cx,-1,591,18,118,609,572,802,B);box('Fundo',C.fd,-1,18,572,118,1182,578,802,'MDF Branco 6');
  box('Prateleira',C.cx,-1,18,40,450,591,560,468,B);
  [[30,40],[1130,40],[30,500],[1130,500]].forEach(([x,y])=>box('Pé',C.pe,-1,x,y,0,x+40,y+40,100,'Pé regulável'));
  let g=grp('Porta 1','porta',[3,-14,103,298,18,817]);box('Porta 1',C.fr,g,3,0,103,298,18,817,F);box('Puxador',C.px,g,270,-14,560,282,0,760,'Alumínio');
  g=grp('Porta 2','porta',[302,-14,103,597,18,817]);box('Porta 2',C.fr,g,302,0,103,597,18,817,F);box('Puxador',C.px,g,317,-14,560,329,0,760,'Alumínio');
  const hz=(817-103-8)/3;
  [0,1,2].forEach(k=>{const z0=103+k*(hz+4),z1=z0+hz,nm='Frente Gaveta '+(3-k);
    let f=grp(nm,'gaveta',[603,-14,z0,1197,18,z1]);box(nm,C.fr,f,603,0,z0,1197,18,z1,F);box('Puxador',C.px,f,800,-14,z1-40,1000,0,z1-28,'Alumínio');
    const b0=z0+20,b1=b0+Math.min(160,hz-40);const gg=grp('Gaveta','gaveta',[627,18,b0,1173,518,b1]);
    box('Lateral Gaveta',C.gv,gg,627,18,b0,642,518,b1,'MDF Branco 15');box('Lateral Gaveta',C.gv,gg,1158,18,b0,1173,518,b1,'MDF Branco 15');
    box('Contra Frente',C.gv,gg,642,18,b0,1158,33,b1,'MDF Branco 15');box('Traseira',C.gv,gg,642,503,b0,1158,518,b1,'MDF Branco 15');
    box('Fundo Gaveta',C.fd,gg,642,33,b0+11,1158,503,b0+17,'MDF Branco 6')});
  return{v:1,nome:'Balcão 1200 (exemplo)',gerado:'',grupos:G,malhas:M}
}

/* ---------- início ---------- */
theme();resize();
let d0=window.SMV_DATA||null;if(!d0)try{const s=localStorage.getItem('smv-last');if(s)d0=JSON.parse(s)}catch(_){}
S.data=d0&&d0.malhas?d0:demo();build(S.data);
$('#load').hidden=true;requestAnimationFrame(loop);
window.smv={makePDF,S,view,setCtx,toggleSel};
setTimeout(()=>toast('Toque numa porta ou gaveta para abrir · arraste para girar',3600),400);
})();
