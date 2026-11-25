;(function(){if(Object.hasOwn(K,"MPM02121PontesV1")||Object.hasOwn(window,"MPM02121PontesV1"))throw Error("Expanded namespace occupied: "+"MPM02121PontesV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02121PontesV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['suspensa','estaiada']), falhas=Object.freeze(['nenhuma','cabo_rompido','apoio_recalcado','sobrecarga','carga_ausente']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,Object.freeze(['fundacoes','pilares','tabuleiro','cabos','ancoragens','carga','esforcos'])])));
const defaults=Object.freeze({vaoM:120,flechaM:14,alturaM:30,cargaDistribuidaKNm:24,cargaMovelKN:180,posicaoCarga:.5,moverCarga:false,velocidade:1,direcao:1,falha:'nenhuma',corte:false,transparencia:0,explodido:0,destaque:'',isolamento:'',esforcos:true,capacidadeCaboKN:2400});
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)),num=(x,d,min,max)=>clamp(Number.isFinite(x)?x:d,min,max);
function normalizar(c={}){const o={...defaults};for(const [k,l,u] of [['vaoM',40,400],['flechaM',3,60],['alturaM',8,100],['cargaDistribuidaKNm',0,100],['cargaMovelKN',0,1200],['posicaoCarga',0,1],['velocidade',0,8],['transparencia',0,1],['explodido',0,1],['capacidadeCaboKN',100,20000]])o[k]=num(c[k],o[k],l,u);o.flechaM=clamp(o.flechaM,o.vaoM*.04,o.vaoM*.23);o.alturaM=clamp(o.alturaM,o.vaoM*.14,o.vaoM*.5);for(const k of ['moverCarga','corte','esforcos'])if(typeof c[k]==='boolean')o[k]=c[k];o.direcao=c.direcao===-1?-1:1;o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';for(const k of ['destaque','isolamento'])o[k]=partes.suspensa.includes(c[k])?c[k]:'';return o;}
const frac=x=>x-Math.floor(x),moment=(x,L,w,P,a,R)=>R*x-w*x*x/2-P*Math.max(0,x-a);
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=Math.max(0,t)*c.velocidade*c.direcao,L=c.vaoM,w=c.cargaDistribuidaKNm*(c.falha==='sobrecarga'?2:1),P=c.falha==='carga_ausente'?0:c.cargaMovelKN*(c.falha==='sobrecarga'?2:1),u=c.moverCarga?1-Math.abs(2*frac(tempo/24+c.posicaoCarga/2)-1):c.posicaoCarga,a=L*u,total=w*L+P;
let res;if(tipo==='suspensa'){const R1=w*L/2+P*(1-u),R2=total-R1,H=moment(L/2,L,w,P,a,R1)/(2*c.flechaM),T1=Math.hypot(H,(R1-(a===0?P:0))/2),T2=Math.hypot(H,(R2-(a===L?P:0))/2);const pontos=Array.from({length:65},(_,i)=>{const x=L*i/64;return H>1e-12?moment(x,L,w,P,a,R1)/(2*H):4*c.flechaM*i/64*(1-i/64);});res={reacaoEsqKN:R1,reacaoDirKN:R2,reacaoCentroKN:0,compressaoPilarKN:[R1,R2],horizontalKN:H,tracaoMaxKN:Math.max(T1,T2),pontos,estais:[],desequilibrioKN:0};}else{const N=10,dx=L/N,loads=Array.from({length:N+1},(_,i)=>w*dx*(i===0||i===N?.5:1));const j=Math.min(N-1,Math.floor(u*N)),f=u*N-j;loads[j]+=P*(1-f);loads[j+1]+=P*f;const estais=[];for(let i=1;i<N;i++){if(i===N/2)continue;const x=i*dx,d=x-L/2,V=loads[i]/2,H=V*Math.abs(d)/c.alturaM;estais.push({i,x,verticalKN:V,horizontalKN:H,tracaoKN:Math.hypot(H,V),lado:Math.sign(d)});}const center=loads.slice(1,-1).reduce((s,v)=>s+v,0);res={reacaoEsqKN:loads[0],reacaoDirKN:loads[N],reacaoCentroKN:center,compressaoPilarKN:[center],horizontalKN:0,tracaoMaxKN:Math.max(0,...estais.map(e=>e.tracaoKN)),pontos:[],estais,desequilibrioKN:2*estais.reduce((s,e)=>s+e.lado*e.horizontalKN,0),cargasNosKN:loads};}
const valido=!['cabo_rompido','apoio_recalcado'].includes(c.falha);return {...res,tipo,tempo,controles:c,cargaTotalKN:total,posicaoCarga:u,cargaMovelKN:P,cargaDistribuidaKNm:w,valido,estado:!valido?'referencia_intacta':res.tracaoMaxKN>c.capacidadeCaboKN?'limite_ilustrativo':'referencia_elastica',utilizacao:res.tracaoMaxKN/c.capacidadeCaboKN};}
function construir({THREE:T=globalThis.THREE,scene,tipo='suspensa',nome='M02.121-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x729b86}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},origin={},mats=new Map();let disposed=false;const V=(x,y,z)=>new T.Vector3(x,y,z);for(const id of partes[tipo]){const p=new T.Group();p.name=id;g.add(p);ps[id]=p;origin[id]=[0,0,0];}
function mesh(p,geo,col,x=0,y=0,z=0){const mat=new T.MeshStandardMaterial({color:col,roughness:.77,metalness:.12,flatShading:true});const m=new T.Mesh(geo,mat);p.add(m);m.position.set(x,y,z);mats.set(m,{col,opacity:1});return m;}
const box=(p,x,y,z,a,b,c,col)=>mesh(p,new T.BoxGeometry(a,b,c),col,x,y,z);
const rod=(p,r,col)=>mesh(p,new T.CylinderGeometry(r,r,1,8),col);
function line(m,a,b){m.position.copy(a.clone().add(b).multiplyScalar(.5));const d=b.clone().sub(a);m.scale.y=Math.max(.00001,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()>1e-16?d.normalize():V(0,1,0));}
const steel=0x91aaa2,concrete=0xc6c7b3,gold=0xc39d65,deck=0x4e625e,red=0xd27c56,blue=0x6ba6c5;const X=4,Y=1.2,Z=.58;const towers=tipo==='suspensa'?[-X,X]:[0];const towerObjs=[];
for(const x of [-X,...(tipo==='estaiada'?[0]:[]),X]){box(ps.fundacoes,x,.05,0,.64,.45,1.68,concrete);if(tipo==='suspensa'||x===0){for(const z of [-Z,Z])towerObjs.push({m:box(ps.pilares,x,1,z,.22,2,.25,cor),z,x});towerObjs.push({m:box(ps.pilares,x,2,0,.24,.18,1.45,cor),bar:true,x,z:0});}else box(ps.pilares,x,.67,0,.43,1.0,1.15,concrete);}
for(let i=0;i<20;i++){const x=-X+(i+.5)*.4;box(ps.tabuleiro,x,Y,0,.395,.18,1.55,deck);box(ps.tabuleiro,x,Y+.103,0,.20,.012,.035,0xf2dbac);for(const z of [-.75,.75]){box(ps.tabuleiro,x,Y+.15,z,.39,.06,.05,steel);box(ps.tabuleiro,x-.17,Y+.10,z,.045,.22,.045,steel);}}
const cables=[],hangers=[],stays=[];for(const z of [-Z,Z]){if(tipo==='suspensa'){for(let i=0;i<64;i++)cables.push({m:rod(ps.cabos,.028,gold),i,z});for(let i=1;i<20;i++)hangers.push({m:rod(ps.cabos,.015,steel),i,z});for(const side of [-1,1]){const m=rod(ps.ancoragens,.032,gold);cables.push({m,z,side});box(ps.ancoragens,side*5,.18,z,.42,.5,.56,concrete);}}else{for(let i=1;i<10;i++){if(i===5)continue;stays.push({m:rod(ps.cabos,.021,gold),i,z});}for(const side of [-1,1])box(ps.ancoragens,side*X,Y,z,.24,.22,.24,concrete);}}
const truck=new T.Group();ps.carga.add(truck);box(truck,0,.20,0,.66,.23,.34,0xd5a66c);box(truck,.20,.34,0,.23,.20,.32,cor);for(const x of [-.21,.22])for(const z of [-.19,.19]){const m=mesh(truck,new T.CylinderGeometry(.11,.11,.08,12),0x364841,x,.12,z);m.rotation.x=Math.PI/2;}
const arrows=[];for(const [x,kind] of [[-4,'esq'],[4,'dir'],[0,'centro'],[0,'peso']]){const ag=new T.Group();ps.esforcos.add(ag);const col=kind==='peso'?red:blue;box(ag,0,.19,0,.055,.38,.055,col);const tip=mesh(ag,new T.ConeGeometry(.12,.22,6),col,0,.48,0);arrows.push({ag,x,kind});}
const pois=['centro',...partes[tipo]],portas=['entrada','saida','apoio_esq','apoio_dir'];const offsets={fundacoes:[0,-.5,0],pilares:[0,.8,0],tabuleiro:[0,.35,.65],cabos:[0,1.25,0],ancoragens:[0,0,-.9],carga:[0,.55,.2],esforcos:[0,0,1.15]};
function atualizar(t=0,controles={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,controles),c=s.controles,dy=tipo==='suspensa'?8*c.flechaM/c.vaoM:8*c.alturaM/c.vaoM,top=Y+dy+(tipo==='suspensa'?.55:.0);for(const o of towerObjs){o.m.position.y=o.bar?top:top/2;o.m.scale.y=o.bar?1:top/2;}for(const [id,p]of Object.entries(ps)){p.position.set(...offsets[id].map(v=>v*c.explodido));p.visible=(!c.isolamento||c.isolamento===id)&&(id!=='esforcos'||c.esforcos);}
const sag=u=>{const a=u*64,i=Math.min(63,Math.floor(a)),f=a-i;return (s.pontos[i]*(1-f)+s.pontos[i+1]*f)*8/c.vaoM;};for(const o of cables){o.m.visible=true;if(o.side){line(o.m,V(o.side*X,top,o.z),V(o.side*5,.43,o.z));}else{line(o.m,V(-X+8*o.i/64,top-sag(o.i/64),o.z),V(-X+8*(o.i+1)/64,top-sag((o.i+1)/64),o.z));o.m.visible=!(c.falha==='cabo_rompido'&&o.i===38&&o.z>0);}}for(const o of hangers){const x=-X+8*o.i/20;line(o.m,V(x,Y+.10,o.z),V(x,top-sag(o.i/20),o.z));}for(const o of stays){line(o.m,V(-X+8*o.i/10,Y+.10,o.z),V(0,top,o.z));o.m.visible=!(c.falha==='cabo_rompido'&&o.i===7&&o.z>0);}
truck.position.set(-X+8*s.posicaoCarga,Y+.1,0);truck.visible=s.cargaMovelKN>0;ps.fundacoes.position.y-=c.falha==='apoio_recalcado'?.18:0;for(const a of arrows){const val=a.kind==='peso'?s.cargaMovelKN:a.kind==='esq'?s.reacaoEsqKN:a.kind==='dir'?s.reacaoDirKN:s.reacaoCentroKN;a.ag.visible=val>0&&s.valido;a.ag.position.set(a.kind==='peso'?truck.position.x:a.x,a.kind==='peso'?Y+.8:.08,1.02);a.ag.scale.setScalar(.35+Math.min(1.4,val/2000));a.ag.rotation.z=a.kind==='peso'?Math.PI:0;}
for(const [m,base]of mats){let parent=m;while(parent.parent&&parent.parent!==g)parent=parent.parent;const id=parent.name,highlight=c.destaque===id;const mat=m.material;mat.color.setHex(base.col);if(id==='cabos'&&s.utilizacao>1)mat.color.setHex(red);mat.emissive.setHex(highlight?0x76531c:0);mat.emissiveIntensity=highlight?.4:0;const alpha=id==='tabuleiro'&&c.corte?.45:1;mat.opacity=alpha*(1-c.transparencia*.65);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}
return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);const p=id==='centro'?V(0,1.6,0):new T.Box3().setFromObject(ps[id]).getCenter(V(0,0,0));return id==='centro'?g.localToWorld(p):p;}
function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return g.localToWorld(V(id==='entrada'||id==='apoio_esq'?-4:4,id.startsWith('apoio')?0:Y,0));}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02121PontesV1&&K.MPM02121PontesV1!==api)throw Error('colisão');K.MPM02121PontesV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02121PontesV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02121PontesV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02121PontesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02121PontesV1",true);
