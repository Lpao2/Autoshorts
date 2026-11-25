;(function(){if(Object.hasOwn(K,"MPM02TubulacoesV1")||Object.hasOwn(window,"MPM02TubulacoesV1"))throw Error("Expanded namespace occupied: "+"MPM02TubulacoesV1");})();
/* M02.021 — Tubulações modulares. SI, Y para cima, Three.js r160. */
(function(root){'use strict';
const TAU=2*Math.PI, TYPES=['reta','cotovelo','te','reducao','uniao','flange','tampao'];
function num(v,d,a,b,n){v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n+' fora do intervalo');return v;}
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,s)=>a.map(x=>x*s), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function dimensoes(o={}){
 const tipo=o.tipo??'reta';if(!TYPES.includes(tipo))throw RangeError('tipo inválido');
 const D=num(o.diametro,.05,.005,.5,'diâmetro interno'),r=D/2,e=num(o.parede,.004,D*.01,D*.35,'parede'),R=r+e;
 const L=num(o.comprimento,tipo==='reta'?8*R:4*R,2.2*R,80*R,'comprimento');
 const curva=num(o.raioCurva,3*R,1.5*R,20*R,'raio curva'),a=num(o.angulo,90,15,180,'ângulo')*Math.PI/180;
 const d2=tipo==='reducao'?num(o.diametroSaida,D*.65,D*.3,D,'diâmetro saída'):D,r2=d2/2;
 const porta=(pos,normal,di=D,re=R)=>({pos,normal,diametro:di,externo:2*re});
 let portas={entrada:porta([0,0,0],[-1,0,0]),saida:porta([L,0,0],[1,0,0],d2,r2+e)},length=L;
 if(tipo==='cotovelo'){portas.saida=porta([curva*Math.sin(a),curva*(1-Math.cos(a)),0],[Math.cos(a),Math.sin(a),0]);length=curva*a;}
 if(tipo==='te'){portas.ramal=porta([L/2,L/2,0],[0,1,0]);length=null;}
 if(tipo==='tampao')delete portas.saida;
 return {tipo,D,r,e,R,L,curva,a,d2,r2,portas,length,areaEntrada:Math.PI*r*r,areaSaida:tipo==='tampao'?0:Math.PI*r2*r2};
}
function compativeis(a,b,tol=1e-6){if(!a||!b)throw TypeError('portas necessárias');return Math.abs(a.diametro-b.diametro)<=tol&&Math.abs(a.externo-b.externo)<=tol;}
function metricas(d,Q=0){if(!Number.isFinite(Q))throw RangeError('vazão inválida');if(d.tipo==='tampao'&&Q!==0)throw RangeError('tampão não permite vazão');return {vazao:Q,areaEntrada:d.areaEntrada,areaSaida:d.areaSaida,velocidadeEntrada:Q/d.areaEntrada,velocidadeSaida:d.tipo==='te'||!d.areaSaida?null:Q/d.areaSaida,comprimentoCentro:d.length};}
// Superfícies paramétricas com tampas anulares. Tee: interseção exata das duas superfícies cilíndricas de raio igual.
function malha(o={},setor='inteiro'){
 const d=dimensoes(o),{tipo,r,R,L,curva,a,r2,e}=d;const pos=[],idx=[];const N=64;
 function patch(n,m,fn,flip=false){const base=pos.length/3;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)pos.push(...fn(i/n,j/m));for(let i=0;i<n;i++)for(let j=0;j<m;j++){const A=base+i*(m+1)+j,B=A+m+1,C=B+1,D=A+1;idx.push(...(flip?[A,C,B,A,D,C]:[A,B,C,A,C,D]));}}
 const cut=setor==='corte'&&tipo!=='te',start=cut?Math.PI/2:0,span=cut?Math.PI:TAU;
 function frame(s){if(tipo==='cotovelo'){const t=s*a;return [[curva*Math.sin(t),curva*(1-Math.cos(t)),0],[ -Math.sin(t),Math.cos(t),0],[0,0,1]];}return [[s*(tipo==='tampao'?L-e:L),0,0],[0,1,0],[0,0,1]];}
 function point(s,q,u){const [c,v,w]=frame(s),rr=(r+(tipo==='reducao'?(r2-r)*s:0))+e*u;return add(c,add(mul(v,rr*Math.cos(q)),mul(w,rr*Math.sin(q))));}
 if(tipo==='te'){
  for(const [radius,flip] of [[R,true],[r,false]]){
   for(const sign of [-1,1]){
    patch(12,N,(u,v)=>{const q=TAU*v,y=radius*Math.cos(q),z=radius*Math.sin(q),edge=Math.max(0,y);return [L/2+sign*(edge+(L/2-edge)*u),y,z];},sign===1?flip:!flip);
   }
   patch(12,N,(u,v)=>{const q=TAU*v,x=radius*Math.cos(q),z=radius*Math.sin(q),edge=Math.abs(x);return [L/2+x,edge+(L/2-edge)*u,z];},!flip);
  }
  for(const x of [0,L])patch(1,N,(u,v)=>[x,(r+e*u)*Math.cos(TAU*v),(r+e*u)*Math.sin(TAU*v)],x===0);
  patch(1,N,(u,v)=>[L/2+(r+e*u)*Math.cos(TAU*v),L/2,(r+e*u)*Math.sin(TAU*v)],true);
 }else{
  const M=tipo==='cotovelo'?48:8;
  for(const u of [0,1])patch(M,N,(s,v)=>point(s,start+span*v,u),u===1);
  for(const s of [0,1])patch(1,N,(u,v)=>point(s,start+span*v,u),s===0);
  if(cut)for(const q of [start,start+span])patch(M,1,(s,u)=>point(s,q,u),q===start);
 }
 return {positions:pos,indices:idx};
}
const api={dimensoes,compativeis,metricas,malha};if(typeof module==='object'&&module.exports)module.exports=api;
if(!root?.THREE||!root.K)return;const T=root.THREE,K=root.K;if(K.MPM02TubulacoesV1)return;
function criar(o={}){
 const d=dimensoes(o),{tipo,R,r,L,e}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),escala=num(o.escala,1,.01,100,'escala');g.name='M02.021 '+tipo;g.scale.setScalar(escala);
 function part(id,expl=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={expl,cover};return p;}
 function mesh(p,geo,color,pos=[0,0,0]){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.48,metalness:.45,side:T.DoubleSide}));m.position.fromArray(pos);m.castShadow=m.receiveShadow=true;m.userData.base=m.material.color.clone();p.add(m);geos.add(geo);mats.add(m.material);return m;}
 function geo(data){const v=new T.BufferGeometry();v.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));v.setIndex(data.indices);v.computeVertexNormals();return v;}
 function ring(a,b,depth,hex=false){const s=new T.Shape(),n=hex?6:64;for(let i=0;i<=n;i++){const q=i*TAU/n; s[i?'lineTo':'moveTo'](b*Math.cos(q),b*Math.sin(q));}const hole=new T.Path();hole.absarc(0,0,a,0,TAU,true);s.holes.push(hole);const v=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:48});v.translate(0,0,-depth/2);return v;}
 function orient(m,n){m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...n).normalize());return m;}
 const corpo=part('corpo',[0,-2*R,0]);const whole=mesh(corpo,geo(malha(o)),0x648f7f),half=tipo==='te'?null:mesh(corpo,geo(malha(o,'corte')),0x648f7f);if(half)half.visible=false;
 for(const [id,p] of Object.entries(d.portas)){const n=p.normal,rad=p.externo/2,ri=p.diametro/2;const group=part('colar_'+id,mul(n,2*R));const depth=.50*R;const center=add(p.pos,mul(n,-depth/2));const hex=tipo==='uniao';orient(mesh(group,ring(rad,rad*(tipo==='flange'?1.65:1.18),depth,hex),0xa9bdc5,center),n);
 if(tipo==='flange'){const fixes=part('fixadores_'+id,mul(n,3*R));const normal=new T.Vector3(...n),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),normal);for(let i=0;i<6;i++){const a=i*TAU/6,v=new T.Vector3(1.43*rad*Math.cos(a),1.43*rad*Math.sin(a),0).applyQuaternion(q).add(new T.Vector3(...center));const m=mesh(fixes,new T.CylinderGeometry(.105*rad,.105*rad,depth*1.7,6),0xc8a36a,v.toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);}}
 }
 if(tipo==='tampao'){const cap=part('tampa',[2*R,0,0]);const m=mesh(cap,new T.CylinderGeometry(R,R,e,64),0xa9bdc5,[L-e/2,0,0]);m.rotation.z=-Math.PI/2;}
 if(tipo==='uniao'){const p=part('porca',[0,3*R,0]);orient(mesh(p,ring(R,1.45*R,1.25*R,true),0xc4a46e,[L/2,0,0]),[1,0,0]);}
 const markers=part('marcadores');for(const p of Object.values(d.portas)){const m=mesh(markers,ring(p.diametro/2*.9,p.diametro/2,.04*R),0xedb657,p.pos);orient(m,p.normal);}
 const points={...Object.fromEntries(Object.entries(d.portas).map(([k,p])=>[k,p.pos])),centro:[L/2,0,0],camera:[L*.5,4*R,8*R]};if(tipo==='cotovelo')points.centro=[d.curva*Math.sin(d.a/2),d.curva*(1-Math.cos(d.a/2)),0];
 let last,disposed=false;function ponto(id){if(!points[id])throw RangeError('ponto inválido');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
 function porta(id){const p=d.portas[id];if(!p)throw RangeError('porta inválida');g.updateWorldMatrix(true,false);const v=new T.Vector3(...p.pos).applyMatrix4(g.matrixWorld),n=new T.Vector3(...p.normal).transformDirection(g.matrixWorld),s=new T.Vector3();g.getWorldScale(s);if(Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6)throw Error('escala não uniforme');return {...p,pos:v.toArray(),normal:n.toArray(),diametro:p.diametro*s.x,externo:p.externo*s.x};}
 function atualizar(t,f={}){if(disposed)throw Error('descartado');if(!Number.isFinite(t))throw RangeError('tempo inválido');const vista=f.vista??'montado',estado=f.estado??'normal';if(!['montado','corte','transparente','isolado'].includes(vista)||!['normal','desmontado','obstruido'].includes(estado))throw RangeError('estado/vista inválido');const ex=num(f.explodir,estado==='desmontado'?1:0,0,1,'explodir'),selected=v=>new Set(typeof v==='string'?[v]:Array.isArray(v)?v:[]),iso=selected(f.isolar),hi=selected(f.destaque);whole.visible=vista!=='corte'||!half;if(half)half.visible=vista==='corte';for(const [id,p] of Object.entries(pecas)){p.position.fromArray(mul(meta[id].expl,ex));const off=f.offsets?.[id];if(off){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset inválido');p.position.add(new T.Vector3(...off));}p.visible=(!iso.size||iso.has(id))&&(id!=='marcadores'||!!f.marcadores||iso.has(id));p.traverse(x=>{if(!x.isMesh)return;const m=x.material;m.color.copy(x.userData.base);if(hi.has(id)||estado==='obstruido'&&id==='corpo')m.color.lerp(new T.Color(estado==='obstruido'?0xd56f4b:0xffc45d),.55);m.opacity=id==='corpo'&&(vista==='transparente'||vista==='corte'&&!half)?.23:1;m.transparent=m.opacity<1;m.depthWrite=m.opacity===1;});}last={estado,vista,explodir:ex,...metricas(d,estado==='obstruido'||estado==='desmontado'?0:(f.vazao??o.vazao??0))};return last;}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}
 atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,porta,atualizar,estado:()=>last,descartar};
}
// Alinha portas no espaço mundial; conversão para o pai, preservando escala uniforme. Não cria grafo nem solda malhas.
function conectar(fixo,idF,movel,idM,opts={}){if(fixo===movel)throw Error('mesmo objeto');const a=fixo.porta(idF),b=movel.porta(idM);if(!compativeis(a,b))throw Error('diâmetros incompatíveis');const g=movel.g,n=new T.Vector3(...a.normal).negate(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(...b.normal),n),roll=num(opts.rolagem,0,-360,360,'rolagem')*Math.PI/180;q.premultiply(new T.Quaternion().setFromAxisAngle(n,roll));const wq=g.getWorldQuaternion(new T.Quaternion()).premultiply(q);if(g.parent)wq.premultiply(g.parent.getWorldQuaternion(new T.Quaternion()).invert());g.quaternion.copy(wq);g.updateWorldMatrix(true,false);const current=new T.Vector3(...movel.porta(idM).pos),target=new T.Vector3(...a.pos),world=g.getWorldPosition(new T.Vector3()).add(target.sub(current));g.position.copy(g.parent?g.parent.worldToLocal(world):world);g.updateWorldMatrix(true,false);return movel;}
Object.assign(api,{criar,conectar,...Object.fromEntries([['Reta','reta'],['Cotovelo','cotovelo'],['Te','te'],['Reducao','reducao'],['Uniao','uniao'],['Flange','flange'],['Tampao','tampao']].map(([n,t])=>['criar'+n,o=>criar({...o,tipo:t})]))});K.MPM02TubulacoesV1=Object.freeze(api);
})(typeof window!=='undefined'?window:null);

;
;(function(){if(typeof K["MPM02TubulacoesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;

/* Separate stage for standalone models. Does not modify module bytes, scale or animation. */
(function(){'use strict';
const T=window.THREE;
function install(ns,globalExport){
 const api=K[ns];if(!api||typeof api.criar!=='function')throw Error('Factory missing');
 const wrapper=Object.freeze({...api,criar:function(){
   const a=globalExport?api.criar({THREE:T}):api.criar();
   const original=a.g||a.grupo||a.root;
   if(!original?.isObject3D||typeof a.atualizar!=='function')throw Error('Factory incompatible');
   a.atualizar(0);original.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(original),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)||Math.max(...size.toArray())>200)throw Error('Invalid model bounds');
   const stage=new T.Group();stage.name='expanded-model-stage';K.scene.add(stage);
   if(original.parent)original.removeFromParent();stage.add(original);
   const tabletop=Math.max(size.x,size.y,size.z)<1.1;
   const surfaceY=tabletop?.94:0;
   stage.position.set(-center.x,surfaceY-b.min.y,-center.z);
   const mesh=(w,h,d,x,y,z,color,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;K.scene.add(m);return m;};
   const floor=mesh(Math.max(8,size.x+6),.12,Math.max(8,size.z+6),0,-.06,0,0x849691,'expanded-physical-floor');
   let stand=null;if(tabletop){stand=mesh(Math.max(.65,size.x+.22),.94,Math.max(.55,size.z+.22),0,.47,0,0x697e7c,'expanded-display-plinth');}
   stage.updateWorldMatrix(true,true);
   // The executor points to the real floor mesh; model bounds never include furniture.
   const out={...a,g:stage,_expandedFloor:floor,_expandedStand:stand,_expandedPresentation:{tabletop,surfaceY,translation:stage.position.toArray(),scaleUnchanged:true},atualizar:t=>a.atualizar(t)};
   // Preserve live state: some M02 modules use a getter, others a method.
   if ('estado' in a) out.estado=(...args)=>typeof a.estado==='function'?a.estado(...args):a.estado;
   if(typeof a.indicadores==='function')out.indicadores=(...args)=>a.indicadores(...args);
   return out;
 }});
 K[ns]=wrapper;if(K[ns]!==wrapper)throw Error('Factory cannot be adapted');
}
window.AutoShortsExpandedStageV1=Object.freeze({install});
})();

;

;window.AutoShortsExpandedStageV1.install("MPM02TubulacoesV1",false);
