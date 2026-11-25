;(function(){if(Object.hasOwn(K,"MPM02GotejamentoV1")||Object.hasOwn(window,"MPM02GotejamentoV1"))throw Error("Expanded namespace occupied: "+"MPM02GotejamentoV1");})();
/* M02.083 | SI, Y para cima; hidráulica prescrita e bulbo volumétrico ilustrativo. */
(function(root){'use strict';
const PI=Math.PI,tipos=['superficial','subsuperficial'],falhas=['normal','emissorEntupido','vazamento','pressaoBaixa','bombaParada'],vistas=['montado','corte','transparente','isolado'];
function n(v,d,a,b,k){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v}function e(v,d,a,k){v=v===undefined?d:v;if(!a.includes(v))throw RangeError(k);return v}const clamp=x=>Math.max(0,Math.min(1,x));
function modelo(o={}){const tipo=e(o.tipo,'superficial',tipos,'tipo'),N=n(o.emissores,6,2,16,'emissores');if(!Number.isInteger(N))throw RangeError('emissores');return {tipo,emissores:N,espacamento:n(o.espacamento,.35,.15,1,'espacamento'),profundidade:tipo==='superficial'?0:n(o.profundidade,.18,.08,.4,'profundidade'),vazaoNominal:n(o.vazaoNominal,2/3600000,1e-8,1e-5,'vazaoNominal'),pressaoNominal:n(o.pressaoNominal,1e5,1e4,5e5,'pressaoNominal'),expoente:n(o.expoente,.5,0,1,'expoente'),deltaTheta:n(o.deltaTheta,.18,.03,.5,'deltaTheta'),escala:n(o.escala,1,.01,100,'escala')};}
function vazao(p,m){return p<=0?0:m.vazaoNominal*(p/m.pressaoNominal)**m.expoente;}
function regime(m,p,queda,fault,idx){const factor=fault==='bombaParada'?0:fault==='pressaoBaixa'?.25:1,ps=p*factor,qs=[],press=[];for(let i=0;i<m.emissores;i++){const pi=ps*(1-queda*i/(m.emissores-1));press.push(pi);qs.push(i===idx&&fault==='emissorEntupido'?0:vazao(pi,m));}const leak=fault==='vazamento'?2*vazao(press.at(-1),m):0;return {pressaoEntrada:ps,press,qs,leak,entrada:qs.reduce((a,b)=>a+b,0)+leak};}
function simular(t,f={},m=modelo()){const u=n(t,0,0,1e8,'tempo')*n(f.velocidade,1,0,1e4,'velocidade'),p=n(f.pressao,1e5,0,5e5,'pressao'),queda=n(f.queda,.2,0,.95,'queda'),fault=e(f.falha,'normal',falhas,'falha'),idx=n(f.indiceFalha,Math.floor(m.emissores/2),0,m.emissores-1,'indiceFalha'),tf=n(f.instanteFalha,120,0,1e10,'instanteFalha');if(!Number.isInteger(idx))throw RangeError('indiceFalha');const pre=Math.min(u,tf),post=Math.max(0,u-tf),a=regime(m,p,queda,'normal',idx),b=regime(m,p,queda,fault,idx),cur=u<tf?a:b,volumes=a.qs.map((q,i)=>q*pre+b.qs[i]*post),perda=a.leak*pre+b.leak*post,entrada=a.entrada*pre+b.entrada*post,total=volumes.reduce((s,v)=>s+v,0),mean=cur.qs.reduce((s,v)=>s+v,0)/m.emissores,low=[...cur.qs].sort((x,y)=>x-y).slice(0,Math.ceil(m.emissores/4)),uniformidade=mean?(low.reduce((s,v)=>s+v,0)/low.length)/mean:null,bulbos=volumes.map(v=>Math.cbrt(v/m.deltaTheta/(m.tipo==='superficial'?2*PI/3:4*PI/3)));return {tipo:m.tipo,tempo:u,falha:u<tf?'normal':fault,pressaoEntrada:cur.pressaoEntrada,pressoes:cur.press,vazoes:cur.qs,vazaoEntrada:cur.entrada,vazaoPerda:cur.leak,volumes,volumeUtil:total,volumePerda:perda,volumeEntrada:entrada,uniformidade,bulbos};}
const core={modelo,vazao,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02GotejamentoV1)return;
function criar(o={}){const m=modelo(o),N=m.emissores,L=(N-1)*m.espacamento,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x789e75,dark:0x364a43,soil:0xa67e55,earth:0xc6a47a,blue:0x6eafc9,steel:0xb7cbd0,amber:0xd2a46e,leaf:0x80a774};g.name='M02.083 '+m.tipo;g.scale.setScalar(m.escala);let disposed=false,last;const V=a=>new T.Vector3(...a),y=-m.profundidade;
function part(id,cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={cover,ex:V([((i%3)-1)*.14,(i%2?1:-1)*.16,((i%5)-2)*.09])};return p;}
function mesh(p,h,col,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:col,roughness:.7,metalness:.04,transparent:op<1,opacity:op,depthWrite:op===1}),obj=new T.Mesh(h,mat);obj.position.set(...pos);obj.userData.base=mat.color.clone();obj.userData.op=op;p.add(obj);geos.add(h);mats.add(mat);return obj;}
const box=(p,d,c,pos,op)=>mesh(p,new T.BoxGeometry(...d),c,pos,op),cyl=(p,r,h,c,pos,op)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,op);function pipe(p,r,h,c,pos,op){const q=cyl(p,r,h,c,pos,op);q.rotation.z=PI/2;return q;}const soil=part('solo',true);box(soil,[L+.65,.45,.85],C.soil,[L/2,-.225,0]);const cutSoil=part('baseSolo');box(cutSoil,[L+.65,.045,.85],C.earth,[L/2,-.47,0]);const lateral=part('lateral');pipe(lateral,.016,L+.23,C.dark,[L/2,y+.02,0],.75);const inlet=part('entrada');pipe(inlet,.023,.23,C.dark,[-.23,y+.02,0]);const filtro=part('filtro');pipe(filtro,.047,.13,C.green,[-.41,y+.02,0]);const valve=part('valvula');pipe(valve,.032,.09,C.amber,[-.52,y+.02,0]);box(valve,[.025,.06,.09],C.amber,[-.52,y+.075,0]);const cap=part('tampao');pipe(cap,.023,.04,C.steel,[L+.13,y+.02,0]);const emit=[],drops=[],bulbs=[],plants=[];for(let i=0;i<N;i++){const x=i*m.espacamento,p=part('emissor'+i);box(p,[.038,.024,.034],C.amber,[0,0,0]);emit.push(p);const d=part('gota'+i);mesh(d,new T.SphereGeometry(.009,16,12),C.blue);drops.push(d);const b=part('bulbo'+i);mesh(b,new T.SphereGeometry(1,24,16,0,2*PI,m.tipo==='superficial'?PI/2:0,m.tipo==='superficial'?PI/2:PI),C.blue,[0,0,0],.30);bulbs.push(b);const pl=part('planta'+i);cyl(pl,.009,.20,C.green,[0,.10,0]);for(const sign of [-1,1]){const q=mesh(pl,new T.SphereGeometry(1,12,8),C.leaf,[sign*.055,.13,0]);q.scale.set(.075,.027,.035);q.rotation.z=sign*.5;}plants.push(pl);}const leak=part('vazamento');mesh(leak,new T.SphereGeometry(.021,16,12),C.blue);const flow=part('fluxo');for(let i=0;i<10;i++)mesh(flow,new T.SphereGeometry(.008,10,8),C.blue);const pontos={centro:[L/2,0,0],entrada:[-.565,y+.02,0],fim:[L+.15,y+.02,0],camera:[L/2+1,1.2,2]},portas={entrada:{normal:[-1,0,0],tipo:'fluido'},fim:{normal:[1,0,0],tipo:'mecanica'}};for(let i=0;i<N;i++)pontos['emissor'+i]=[i*m.espacamento,y,0];
const set=v=>new Set(typeof v==='string'?[v]:Array.isArray(v)?v:[]);function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,m),view=e(f.vista,'montado',vistas,'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar),enabled={};Object.values(pecas).forEach(p=>{p.position.set(0,0,0);p.quaternion.identity();p.scale.set(1,1,1)});for(let i=0;i<N;i++){const x=i*m.espacamento,q=st.vazoes[i],r=st.bulbos[i];emit[i].position.set(x,y+.011,0);const phase=(st.tempo*1.5+i*.17)%1;drops[i].position.set(x,y+.014-.024*phase,0);enabled['gota'+i]=q>0&&(m.tipo==='superficial'||view!=='montado');bulbs[i].position.set(x,y,0);bulbs[i].scale.setScalar(Math.max(1e-7,r));enabled['bulbo'+i]=r>0&&view!=='montado';plants[i].position.set(x,0,.17);}
leak.position.set(L,y-.035*(1+(st.tempo%1)),0);enabled.vazamento=st.vazaoPerda>0;enabled.fluxo=st.vazaoEntrada>0;flow.children.forEach((q,i)=>q.position.set(-.565+(((st.tempo*.3+i*(L+.665)/10)%(L+.665))),y+.021,0));for(const [id,p] of Object.entries(pecas)){const k=meta[id];p.position.addScaledVector(k.ex,ex);p.visible=enabled[id]!==false&&!(view==='corte'&&k.cover)&&(!(iso.size)||iso.has(id))&&!hide.has(id)&&!(view==='isolado'&&!iso.size&&!hi.has(id));p.traverse(v=>{if(v.isMesh){const a=v.material;a.color.copy(v.userData.base);if(hi.has(id))a.color.lerp(new T.Color(C.blue),.65);a.opacity=view==='transparente'&&k.cover?.16:v.userData.op;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);val.set(val.x+a[0],val.y+a[1],val.z+a[2])}}last=st;return st;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02GotejamentoV1={...core,versao:'1.0.0',criar,criarSuperficial:o=>criar({...o,tipo:'superficial'}),criarSubsuperficial:o=>criar({...o,tipo:'subsuperficial'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02GotejamentoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02GotejamentoV1",false);
