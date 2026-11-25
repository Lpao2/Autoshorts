;(function(){if(Object.hasOwn(K,"MPM02ReservatoriosV1")||Object.hasOwn(window,"MPM02ReservatoriosV1"))throw Error("Expanded namespace occupied: "+"MPM02ReservatoriosV1");})();
(function(root){'use strict';
const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function n(x,d,a,b,id){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(id+' fora do intervalo');return x;}
function modelo(o={}){
 const tipo=o.tipo??'vertical';if(!['vertical','horizontal','retangular'].includes(tipo))throw RangeError('tipo');
 const R=n(o.raio,.16,.04,2,'raio'),L=n(o.comprimento,.48,.12,6,'comprimento'),W=n(o.largura,.32,.12,4,'largura'),H=tipo==='horizontal'?2*R:n(o.altura,.42,.12,4,'altura');
 const parede=n(o.parede,.004,.001,Math.min(R,W/2,H/2,L/2)*.18,'parede'),rho=n(o.densidade,1000,1,20000,'densidade'),grav=n(o.gravidade,9.80665,0,30,'gravidade');
 const capacidade=tipo==='horizontal'?PI*R*R*L:tipo==='vertical'?PI*R*R*H:W*L*H;
 const base=.045+parede,dx=tipo==='vertical'?R: L/2, rp=Math.min(.024,H*.075,dx*.15),ext=2*(rp+parede),stub=.045+parede;
 const portas={entrada:{pos:[-dx-parede-stub,base+H-2.1*rp,0],normal:[-1,0,0],diametro:2*rp,externo:ext},saida:{pos:[dx+parede+stub,base+2.1*rp,0],normal:[1,0,0],diametro:2*rp,externo:ext}};
 return {tipo,R,L,W,H,parede,rho,grav,capacidade,base,dx,rp,stub,portas};
}
// Área do segmento circular; complemento na metade superior melhora estabilidade.
function segmento(R,h){h=clamp(h,0,2*R);if(h>R)return PI*R*R-segmento(R,2*R-h);const a=Math.acos(clamp(1-h/R,-1,1));return R*R*(a-Math.sin(a)*Math.cos(a));}
function volume(h,d){h=clamp(h,0,d.H);return d.tipo==='horizontal'?segmento(d.R,h)*d.L:d.capacidade*h/d.H;}
function nivel(V,d){V=clamp(V,0,d.capacidade);if(V===0)return 0;if(V===d.capacidade)return d.H;if(d.tipo!=='horizontal')return V/d.capacidade*d.H;let a=0,b=d.H;for(let i=0;i<56;i++){const m=(a+b)/2;if(volume(m,d)<V)a=m;else b=m;}return (a+b)/2;}
function pose(t,o={},d=modelo(o)){
 t=n(t,0,0,1e9,'tempo');const estado=o.estado??'normal';if(!['normal','entradaBloqueada','saidaBloqueada','vazamento','desmontado'].includes(estado))throw RangeError('estado');
 const velocidade=n(o.velocidade,1,0,100,'velocidade'),tempo=t*velocidade, inicial=n(o.nivelInicial,.35,0,1,'nível inicial');
 const entrada=estado==='entradaBloqueada'||estado==='desmontado'?0:n(o.vazaoEntrada,.0008,0,10,'vazão entrada');
 const saida=estado==='saidaBloqueada'||estado==='desmontado'?0:n(o.vazaoSaida,.00035,0,10,'vazão saída');
 const fuga=estado==='vazamento'?n(o.vazaoFuga,.0002,0,10,'vazão fuga'):0;
 const V0=volume(inicial*d.H,d),net=entrada-saida-fuga, livre=V0+net*tempo,V=clamp(livre,0,d.capacidade),h=nivel(V,d);
 const transbordado=Math.max(0,livre-d.capacidade),deficit=Math.max(0,-livre),demanda=saida+fuga;
 const totalSaida=saida*tempo-(demanda?deficit*saida/demanda:0),totalFuga=fuga*tempo-(demanda?deficit*fuga/demanda:0);
 const qSaida=V===0&&demanda>entrada?saida*entrada/demanda:saida,qFuga=V===0&&demanda>entrada?fuga*entrada/demanda:fuga;
 const qTransbordo=V===d.capacidade?Math.max(0,net):0;
 return {estado,tempo,V0,volume:V,nivel:h,fracaoVolume:V/d.capacidade,fracaoNivel:h/d.H,pressaoFundo:d.rho*d.grav*h,pressaoSaida:d.rho*d.grav*Math.max(0,h-(d.portas.saida.pos[1]-d.base)),vazaoEntrada:entrada,vazaoSaida:qSaida,vazaoFuga:qFuga,vazaoTransbordo:qTransbordo,totalEntrada:entrada*tempo,totalSaida,totalFuga,transbordado,deficit};
}
// Prisma convexo do segmento líquido, eixo X. 65 amostras e duas tampas em leque.
function segmentoMalha(R,L,h,N=64){h=clamp(h,0,2*R);const a=Math.acos(clamp(1-h/R,-1,1)),P=[],I=[],m=N+1;let y=0,z=0;
 for(let j=0;j<=N;j++){const b=-a+2*a*j/N,Y=-R*Math.cos(b),Z=R*Math.sin(b);y+=Y;z+=Z;P.push(-L/2,Y,Z);}
 for(let j=0;j<m;j++)P.push(L/2,P[j*3+1],P[j*3+2]);P.push(-L/2,y/m,z/m,L/2,y/m,z/m);
 for(let j=0;j<m;j++){const k=(j+1)%m;I.push(j,j+m,k+m,j,k+m,k,2*m,j,k,2*m+1,k+m,j+m);}return {pos:P,indices:I};
}
const core={modelo,segmento,volume,nivel,pose,segmentoMalha};if(typeof module==='object'&&module.exports)module.exports=core;
if(!root||!root.THREE)return;const T=root.THREE,K=root.K;if(!K)throw Error('K ausente');if(K.MPM02ReservatoriosV1)return;
function criar(o={}){const d=modelo(o),{R,L,W,H,parede:w,base,dx,rp,stub,tipo}=d,esc=n(o.escala,1,.01,100,'escala');const g=new T.Group();g.name='M02.026 '+tipo;g.scale.setScalar(esc);const pecas={},meta={},geos=new Set(),mats=new Set();const C={verde:0x648e7e,aco:0xa7bfc8,escuro:0x405b54,agua:0x42b8d9,ambar:0xe6af5b,bronze:0xc7a16a,madeira:0xa88c73};
 function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
 function mesh(p,geo,color,pos=[0,0,0],rot=[0,0,0],liquid=false){const mat=new T.MeshStandardMaterial({color:C[color]??color,roughness:liquid?.22:.48,metalness:liquid?0:.23,side:T.DoubleSide,transparent:liquid,opacity:liquid?.64:1,depthWrite:!liquid});const m=new T.Mesh(geo,mat);m.position.fromArray(pos);m.rotation.set(...rot);m.userData.baseColor=mat.color.clone();m.userData.liquid=liquid;p.add(m);geos.add(geo);mats.add(mat);return m;}
 const box=(p,x,y,z,pos,col='verde')=>mesh(p,new T.BoxGeometry(x,y,z),col,pos);
 const cyl=(p,r,h,pos,col='aco',rot=[0,0,0])=>mesh(p,new T.CylinderGeometry(r,r,h,64),col,pos,rot);
 const ring=(p,ri,ro,pos,rot=[0,0,0],col='aco')=>mesh(p,new T.RingGeometry(ri,ro,64),col,pos,rot);
 const frente=part('paredeFrontal',[0,0,.19],true),tras=part('paredeTraseira',[0,0,-.19],true),tampa=part('tampa',[0,.19,0],true),fundo=part('fundo',[0,-.13,0],true),sup=part('suportes',[0,-.09,0]),inlet=part('entrada',[-.14,0,0]),outlet=part('saida',[.14,0,0]),fluido=part('liquido'),sensor=part('indicador',[.13,0,.08]),boia=part('boia'),marcadores=part('marcadores'),vaz=part('vazamento');
 let fluid,segGeo,oldH=-1;
 if(tipo==='retangular'){
  box(frente,L+2*w,H,w,[0,base+H/2,W/2+w/2]);box(tras,L+2*w,H,w,[0,base+H/2,-W/2-w/2]);box(tras,w,H,W,[-L/2-w/2,base+H/2,0]);box(tras,w,H,W,[L/2+w/2,base+H/2,0]);box(fundo,L+2*w,w,W+2*w,[0,base-w/2,0]);box(tampa,L+2*w,w,W+2*w,[0,base+H+w/2,0]);fluid=box(fluido,L,1,W,[0,base,0],'agua');fluid.userData.liquid=true;fluid.material.transparent=true;fluid.material.opacity=.64;fluid.material.depthWrite=false;
 }else{
  const horiz=tipo==='horizontal',len=horiz?L:H,center=[0,base+H/2,0],rot=horiz?[0,0,-PI/2]:[0,0,0];
  for(const [p,a] of [[frente,-PI/2],[tras,PI/2]])for(const rad of [R,R+w])mesh(p,new T.CylinderGeometry(rad,rad,len,64,1,true,a,PI),'verde',center,rot);
  const caps=horiz?[[tampa,[L/2+w/2,center[1],0]],[fundo,[-L/2-w/2,center[1],0]]]:[[tampa,[0,base+H+w/2,0]],[fundo,[0,base-w/2,0]]];
  for(const [p,pos] of caps)cyl(p,R+w,w,pos,'verde',rot);
  if(horiz){segGeo=new T.BufferGeometry();const q=segmentoMalha(R,L,H/2);segGeo.setAttribute('position',new T.Float32BufferAttribute(q.pos,3));segGeo.setIndex(q.indices);segGeo.computeVertexNormals();fluid=mesh(fluido,segGeo,'agua',center,[0,0,0],true);}
  else fluid=mesh(fluido,new T.CylinderGeometry(R,R,1,64),'agua',[0,base,0],[0,0,0],true);
 }
 // bocais com passagem oca no próprio bocal; parede do vaso sem furação booleana.
 for(const [id,p,s] of [['entrada',inlet,-1],['saida',outlet,1]]){const port=d.portas[id],x=s*(dx+w+stub/2),y=port.pos[1];for(const rad of [rp,rp+w])mesh(p,new T.CylinderGeometry(rad,rad,stub,40,1,true),'aco',[x,y,0],[0,0,PI/2]);ring(p,rp,rp+w*2.5,port.pos,[0,PI/2,0]);}
 const width=tipo==='retangular'?W:2*R;box(sup,2*dx+.12,.025,width+.12,[0,.0125,0],'madeira');for(const x of [-dx*.55,dx*.55])box(sup,.045,base-.025,width*.8,[x,(base+.025)/2,0],'escuro');
 const gz=width/2+w+.038,gx=dx*.65;cyl(sensor,.012,H,[gx,base+H/2,gz],'aco');const needle=box(sensor,.032,.008,.016,[gx,base,gz+.012],'ambar');for(let i=0;i<=10;i++)box(sensor,i%5===0?.022:.012,.002,.004,[gx+.023,base+H*i/10,gz+.008],'bronze');
 const b=cyl(boia,Math.min(R,W)*.13,.012,[0,base,0],'ambar');
 for(const id of ['entrada','saida']){const p=d.portas[id];const a=mesh(marcadores,new T.ConeGeometry(rp*.6,rp*1.8,20),'ambar',p.pos,[0,0,id==='entrada'?-PI/2:-PI/2]);a.position.x+=id==='entrada'?-rp:rp;}
 const drops=[];for(let i=0;i<12;i++)drops.push(mesh(vaz,new T.SphereGeometry(.004,12,8),'agua',[dx*.25,base, width/2+w]));
 const pontos={centro:[0,base+H/2,0],fundo:[0,base,0],superficie:[0,base,0],entrada:d.portas.entrada.pos,saida:d.portas.saida.pos,camera:[dx*2,base+H*1.6,width*2.6]};let last,dead=false;
 function ponto(id){if(!pontos[id])throw RangeError('ponto');const p=id==='superficie'?[0,base+(last?.nivel??0),0]:pontos[id];g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...p));}
 function porta(id){const p=d.portas[id];if(!p)throw RangeError('porta');g.updateWorldMatrix(true,false);const s=g.getWorldScale(new T.Vector3());if(Math.min(s.x,s.y,s.z)<=0||Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6)throw Error('escala uniforme positiva');return {...p,pos:ponto(id).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray(),diametro:p.diametro*s.x,externo:p.externo*s.x};}
 function atualizar(t,f={}){if(dead)throw Error('descartado');last=pose(t,{...o,...f},d);const v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=n(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),iso=sel(f.isolar),hi=sel(f.destaque);
 for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.ex).multiplyScalar(ex);p.rotation.set(0,0,0);const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset');p.position.add(new T.Vector3(...off));}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='paredeFrontal')&&(id!=='marcadores'||!!f.marcadores||iso.has(id))&&(id!=='vazamento'||last.vazaoFuga>0&&ex===0)&&(id!=='liquido'||last.nivel>1e-8&&ex===0)&&(id!=='boia'||last.nivel>.015&&last.nivel<H-.012&&ex===0);p.traverse(x=>{if(!x.isMesh)return;const mat=x.material;mat.color.copy(x.userData.baseColor);if(hi.has(id))mat.color.lerp(new T.Color(C.ambar),.6);mat.opacity=x.userData.liquid?.64:v==='transparente'&&m.cover?.18:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}
 const h=last.nivel;if(tipo==='horizontal'){if(h!==oldH){segGeo.attributes.position.array.set(segmentoMalha(R,L,Math.max(h,1e-8)).pos);segGeo.attributes.position.needsUpdate=true;segGeo.computeVertexNormals();segGeo.computeBoundingSphere();oldH=h;}}else{fluid.scale.y=Math.max(h,1e-8);fluid.position.y=base+h/2;}needle.position.y=base+h;b.position.y=base+h+.006;
 for(let i=0;i<drops.length;i++){const a=(i/drops.length+last.tempo*2)%1;drops[i].position.set(dx*.25,base+H*.22-a*(base+H*.22),width/2+w+a*.09);}
 return last;}
 function descartar(){if(dead)return;dead=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,porta,atualizar,estado:()=>last,descartar};}
 K.MPM02ReservatoriosV1={...core,criar,criarVertical:o=>criar({...o,tipo:'vertical'}),criarHorizontal:o=>criar({...o,tipo:'horizontal'}),criarRetangular:o=>criar({...o,tipo:'retangular'})};
})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02ReservatoriosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02ReservatoriosV1",false);
