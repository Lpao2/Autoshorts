;(function(){if(Object.hasOwn(K,"MPM02122EdificiosV1")||Object.hasOwn(window,"MPM02122EdificiosV1"))throw Error("Expanded namespace occupied: "+"MPM02122EdificiosV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02122EdificiosV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['portico','contraventado']),falhas=Object.freeze(['nenhuma','pilar_ausente','recalque','contraventamento_ausente','sobrecarga']);
const ids=Object.freeze(['fundacoes','pilares','vigas','lajes','contraventamentos','cargas','esforcos']);const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids])));
const defaults=Object.freeze({andares:4,vaoM:6,profundidadeM:5,alturaAndarM:3,cargaPermanenteKNm2:5,cargaVariavelKNm2:2,forcaLateralKN:160,rigidezPorticoKNm:12000,rigidezContravKNm:36000,fatorCarga:1,velocidade:1,direcao:1,animarCarga:false,corte:false,transparencia:0,explodido:0,destaque:'',isolamento:'',esforcos:true,falha:'nenhuma'});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));function normalizar(c={}){const o={...defaults};for(const [id,a,b]of [['andares',2,6],['vaoM',3,9],['profundidadeM',3,9],['alturaAndarM',2.5,4],['cargaPermanenteKNm2',0,12],['cargaVariavelKNm2',0,10],['forcaLateralKN',0,1000],['rigidezPorticoKNm',1000,100000],['rigidezContravKNm',0,150000],['fatorCarga',0,1],['velocidade',0,8],['transparencia',0,1],['explodido',0,1]])o[id]=clamp(Number.isFinite(c[id])?c[id]:o[id],a,b);o.andares=Math.round(o.andares);for(const k of ['animarCarga','corte','esforcos'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])o[k]=ids.includes(c[k])?c[k]:'';o.direcao=c.direcao===-1?-1:1;o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';return o;}
// Modelo de edifício de cisalhamento: pavimentos rígidos, molas por andar e carga lateral triangular.
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=Math.max(0,t)*c.velocidade*c.direcao,n=c.andares,area=c.vaoM*c.profundidadeM,amp=c.fatorCarga*(c.animarCarga?.5+.5*Math.cos(tempo*Math.PI/6):1)*(c.falha==='sobrecarga'?2:1),peso=area*(c.cargaPermanenteKNm2+c.cargaVariavelKNm2*amp),F=c.forcaLateralKN*amp,Kb=tipo==='contraventado'&&c.falha!=='contraventamento_ausente'?c.rigidezContravKNm:0,K=c.rigidezPorticoKNm+Kb,sum=n*(n+1)/2;const andares=[];let desloc=0,energia=0,momento=0;for(let i=1;i<=n;i++){const lateral=F*i/sum,V=F*(sum-(i-1)*i/2)/sum,delta=V/K;desloc+=delta;energia+=V*delta/2;momento+=lateral*i*c.alturaAndarM;andares.push({i,pesoKN:peso,compressaoGravitacionalPorPilarKN:peso*(n-i+1)/4,lateralKN:lateral,cortanteKN:V,cortantePorticoKN:V*c.rigidezPorticoKNm/K,cortanteContravKN:V*Kb/K,derivaM:delta,deslocamentoM:desloc});}const valido=!['pilar_ausente','recalque'].includes(c.falha);return {tipo,tempo,controles:c,valido,estado:!valido?'referencia_intacta':c.falha==='sobrecarga'?'sobrecarga_ilustrativa':'modelo_linear',andares,cargaTotalKN:peso*n,reacaoGravitacionalPorPilarKN:peso*n/4,cortanteBaseKN:F,momentoBaseKNm:momento,deslocTopoM:desloc,derivaMaxM:andares[0].derivaM,rigidezKNm:K,energiaElasticaKJ:energia};}
function construir({THREE:T=globalThis.THREE,scene,tipo='portico',nome='M02.122-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x729b86}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},mats=new Map(),elements=[],V=(x,y,z)=>new T.Vector3(x,y,z);let disposed=false,last;for(const id of ids){const p=new T.Group();p.name=id;g.add(p);ps[id]=p;}
function mesh(id,geo,col){const mat=new T.MeshStandardMaterial({color:col,roughness:.8,metalness:.08,flatShading:true});const m=new T.Mesh(geo,mat);ps[id].add(m);mats.set(m,{id,col});return m;}
const box=(id,a,b,c,col)=>mesh(id,new T.BoxGeometry(a,b,c),col),rod=(id,w,d,col)=>box(id,w,1,d,col);function line(m,a,b){const d=b.clone().sub(a);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.y=Math.max(1e-6,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()>1e-12?d.normalize():V(0,1,0));}
const concrete=0xc8c5b2,steel=0x9ab0a7,gold=0xc4a26b,red=0xce7754,blue=0x689fbc;function add(id,m,info){elements.push({id,m,...info});}
for(const x of [-1,1])for(const z of [-1,1])add('fundacoes',box('fundacoes',.72,.35,.72,concrete),{kind:'base',x,z});
for(let i=1;i<=6;i++){for(const x of [-1,1])for(const z of [-1,1])add('pilares',rod('pilares',.19,.19,cor),{kind:'col',i,x,z});for(const z of [-1,1])add('vigas',rod('vigas',.20,.22,steel),{kind:'beamX',i,z});for(const x of [-1,1])add('vigas',rod('vigas',.20,.22,steel),{kind:'beamZ',i,x});add('lajes',box('lajes',1,.10,1,concrete),{kind:'slab',i});if(tipo==='contraventado')for(const z of [-1,1])for(const x of [-1,1])add('contraventamentos',rod('contraventamentos',.055,.055,gold),{kind:'brace',i,x,z});for(let j=0;j<3;j++)add('cargas',box('cargas',.23,.22,.25,0xd2a174),{kind:'load',i,j});for(const kind of ['down','wind','reaction']){if(kind==='reaction'&&i!==1)continue;const a=new T.Group();ps.esforcos.add(a);const col=kind==='down'?red:blue;const shaft=box('esforcos',.055,.32,.055,col),tip=mesh('esforcos',new T.ConeGeometry(.105,.16,8),col);a.add(shaft,tip);shaft.position.y=.16;tip.position.y=.4;add('esforcos',a,{kind,i});}}
const offsets={fundacoes:[0,-.65,0],pilares:[-.8,0,0],vigas:[.7,0,0],lajes:[0,.65,0],contraventamentos:[0,0,-.85],cargas:[0,1,0],esforcos:[0,0,.7]};const pois=['centro',...ids],portas=['base','topo','apoio'];
function atualizar(t=0,controles={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,controles),c=s.controles,n=c.andares,X=c.vaoM*.24,Z=c.profundidadeM*.24,H=c.alturaAndarM*.32;last={n,H,X,Z};const sh=i=>s.valido?Math.min(.55,(s.andares[i-1]?.deslocamentoM||0)*3):0;const p=(i,x,z)=>V(x*X+sh(i),.27+i*H,z*Z);for(const [id,part]of Object.entries(ps)){part.position.set(...offsets[id].map(v=>v*c.explodido));part.visible=(!c.isolamento||c.isolamento===id)&&(id!=='esforcos'||c.esforcos);}
for(const e of elements){const {m,i,x,z,kind}=e;m.visible=!i||i<=n;if(kind==='base'){m.position.set(x*X,.10-(c.falha==='recalque'&&x===1&&z===1?.12:0),z*Z);continue;}if(!m.visible){m.position.set(0,0,0);m.quaternion.identity();m.scale.setScalar(1);continue;}switch(kind){case 'col':line(m,p(i-1,x,z),p(i,x,z));m.visible=!(c.falha==='pilar_ausente'&&i===1&&x===1&&z===1);break;case 'beamX':line(m,p(i,-1,z),p(i,1,z));break;case 'beamZ':line(m,p(i,x,-1),p(i,x,1));break;case 'slab':m.position.copy(p(i,0,0));m.position.y+=.12;m.scale.set(2*X+.25,1,2*Z+.25);break;case 'brace':line(m,p(i-1,x,z),p(i,-x,z));m.visible=c.falha!=='contraventamento_ausente';break;case 'load':m.position.copy(p(i,(e.j-1)*.55,0));m.position.y+=.29;m.visible=s.andares[i-1].pesoKN>0;break;case 'down':case 'wind':case 'reaction':{const a=s.andares[i-1],v=kind==='down'?a.pesoKN:kind==='wind'?a.lateralKN:s.cargaTotalKN;m.visible=s.valido&&v>0;m.position.copy(p(kind==='reaction'?0:i,kind==='wind'?-1:0,1.26));m.position.y+=kind==='down'?.6:kind==='reaction'?-.18:.05;m.rotation.z=kind==='down'?Math.PI:kind==='wind'?-Math.PI/2:0;m.scale.setScalar(.4+Math.min(1,v/200));break;}}}
for(const [m,b]of mats){const mat=m.material,hi=c.destaque===b.id;mat.color.setHex(b.col);mat.emissive.setHex(hi?0x73551f:0);mat.emissiveIntensity=hi?.45:0;mat.opacity=(b.id==='lajes'&&c.corte?.30:1)*(1-c.transparencia*.65);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro'||!ps[id].children.length)return g.localToWorld(V(0,.27+last.n*last.H/2,0));return new T.Box3().setFromObject(ps[id]).getCenter(V(0,0,0));}function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return g.localToWorld(V(id==='apoio'?last.X:0,id==='topo'?.27+last.n*last.H:0,id==='apoio'?last.Z:0));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02122EdificiosV1&&K.MPM02122EdificiosV1!==api)throw Error('colisão');K.MPM02122EdificiosV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02122EdificiosV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02122EdificiosV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02122EdificiosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02122EdificiosV1",true);
