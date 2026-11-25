;(function(){if(Object.hasOwn(K,"MPM02123FundacoesV1")||Object.hasOwn(window,"MPM02123FundacoesV1"))throw Error("Expanded namespace occupied: "+"MPM02123FundacoesV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02123FundacoesV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['sapata','radier','estacas']),falhas=Object.freeze(['nenhuma','solo_amolecido','sobrecarga','estaca_ausente','recalque_diferencial']);
const ids=Object.freeze(['solo','base','pilares','estacas','armaduras','cargas','esforcos']);const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids])));
const defaults=Object.freeze({cargaKN:800,larguraM:2,comprimentoM:2.5,rigidezSoloKNm3:25000,numeroEstacas:4,diametroM:.4,profundidadeM:8,rigidezFusteKNm3:1800,rigidezPontaKNm3:60000,fatorCarga:1,velocidade:1,direcao:1,animarCarga:false,corte:false,transparencia:0,explodido:0,destaque:'',isolamento:'',esforcos:true,falha:'nenhuma'});
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));function normalizar(c={}){const o={...defaults};for(const [id,a,b]of [['cargaKN',0,4000],['larguraM',1,6],['comprimentoM',1,8],['rigidezSoloKNm3',1000,100000],['numeroEstacas',2,6],['diametroM',.2,.8],['profundidadeM',2,16],['rigidezFusteKNm3',0,10000],['rigidezPontaKNm3',1000,200000],['fatorCarga',0,1],['velocidade',0,8],['transparencia',0,1],['explodido',0,1]])o[id]=clamp(Number.isFinite(c[id])?c[id]:o[id],a,b);o.numeroEstacas=Math.round(o.numeroEstacas);for(const k of ['animarCarga','corte','esforcos'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])o[k]=ids.includes(c[k])?c[k]:'';o.direcao=c.direcao===-1?-1:1;o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';return o;}
// Molas lineares equivalentes; carga centrada, bloco rígido, estacas idênticas sem interação de grupo.
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=Math.max(0,t)*c.velocidade*c.direcao,F=c.cargaKN*c.fatorCarga*(c.animarCarga?.5+.5*Math.sin(tempo*Math.PI/6):1)*(c.falha==='sobrecarga'?2:1),m=c.falha==='solo_amolecido'?.35:1,profunda=tipo==='estacas',area=c.larguraM*c.comprimentoM*(tipo==='radier'?4:1),areaFuste=Math.PI*c.diametroM*c.profundidadeM,areaPonta=Math.PI*c.diametroM**2/4,Kf=m*c.rigidezFusteKNm3*Math.PI*c.diametroM*c.profundidadeM,Kp=m*c.rigidezPontaKNm3*areaPonta,K=profunda?c.numeroEstacas*(Kf+Kp):m*c.rigidezSoloKNm3*area;
const s=F/K,valid=!(c.falha==='recalque_diferencial'||(profunda&&c.falha==='estaca_ausente')),fuste=profunda?c.numeroEstacas*Kf*s:0,ponta=profunda?c.numeroEstacas*Kp*s:0,superficie=profunda?0:F;return {tipo,tempo,controles:c,valido:valid,estado:!valid?'referencia_intacta':c.falha==='sobrecarga'?'sobrecarga_ilustrativa':'modelo_linear',cargaKN:F,areaContatoM2:profunda?0:area,pressaoKPa:profunda?null:F/area,areaFusteM2:profunda?areaFuste:0,areaPontaM2:profunda?areaPonta:0,rigidezKNm:K,recalqueM:s,reacaoSuperficieKN:superficie,reacaoFusteKN:fuste,reacaoPontaKN:ponta,reacaoTotalKN:superficie+fuste+ponta,cargaPorEstacaKN:profunda?F/c.numeroEstacas:0,energiaElasticaKJ:F*s/2};}
function construir({THREE:T=globalThis.THREE,scene,tipo='sapata',nome='M02.123-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0xc6c9b8}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},mats=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z);let disposed=false,last;for(const id of ids){const p=new T.Group();p.name=id;g.add(p);ps[id]=p;}
function mesh(id,geo,col){const mat=new T.MeshStandardMaterial({color:col,roughness:.86,metalness:.05,flatShading:true});const o=new T.Mesh(geo,mat);ps[id].add(o);mats.set(o,{id,col});return o;}
const box=(id,a,b,c,col)=>mesh(id,new T.BoxGeometry(a,b,c),col),cyl=(id,r,h,col)=>mesh(id,new T.CylinderGeometry(r,r,h,12),col);const soil=[];for(let i=0;i<3;i++){const col=[0xb4976f,0x997f62,0x827e72][i];soil.push([box('solo',1,1,1,col),box('solo',1,1,1,col)]);}const base=box('base',1,.26,1,cor),pillars=Array.from({length:4},()=>box('pilares',.30,1,.30,0xa6b5a9)),piles=Array.from({length:6},()=>cyl('estacas',1,1,0xbfc7bd)),bars=Array.from({length:12},()=>box('armaduras',.045,.045,1,0xb98550)),loads=Array.from({length:4},()=>box('cargas',.4,.24,.4,0xd1a06e));
function arrow(col){const p=new T.Group();ps.esforcos.add(p);const shaft=box('esforcos',.045,.3,.045,col),tip=mesh('esforcos',new T.ConeGeometry(.09,.15,8),col);p.add(shaft,tip);shaft.position.y=.15;tip.position.y=.375;return p;}
const downs=Array.from({length:4},()=>arrow(0xca7451)),supports=Array.from({length:6},()=>arrow(0x5c9dbf)),side=Array.from({length:12},()=>arrow(0xc4a061));const offsets={solo:[0,-.8,-.45],base:[0,.35,0],pilares:[0,.9,0],estacas:[0,-.55,0],armaduras:[.8,.3,0],cargas:[0,1.3,0],esforcos:[0,0,.6]};const pois=['centro',...ids],portas=['topo','base','solo'];
function atualizar(t=0,controles={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,controles),c=s.controles,deep=tipo==='estacas',mat=tipo==='radier',B=c.larguraM*(mat?2:1)*.46,D=c.comprimentoM*(mat?2:1)*.46,L=c.profundidadeM*.27,top=deep?L+.36:1.15,drop=s.valido?Math.min(.28,s.recalqueM*3):0,by=top-drop;last={top,by,B,D};
for(const [id,p]of Object.entries(ps)){p.position.set(...offsets[id].map(v=>v*c.explodido));p.visible=(!c.isolamento||c.isolamento===id)&&(id!=='esforcos'||c.esforcos);}
for(let i=0;i<3;i++){const h=top/3,w=Math.max(3.6,B+1.2),z=Math.max(2.6,D+1.1);for(let j=0;j<2;j++){const m=soil[i][j];m.scale.set(w,h,z/2);m.position.set(0,h*(i+.5),j===0?-z/4:z/4);m.visible=j===0||!c.corte;}}
base.scale.set(B,1,D);base.position.set(0,by,0);base.rotation.z=c.falha==='recalque_diferencial'?-.055:0;
for(let i=0;i<4;i++){const x=mat?(i%2-.5)*B*.68:0,z=mat?(Math.floor(i/2)-.5)*D*.68:0,y=by+.65;pillars[i].visible=loads[i].visible=downs[i].visible=(mat||i===0);pillars[i].position.set(x,y,z);loads[i].position.set(x,by+1.27,z);loads[i].visible=loads[i].visible&&s.cargaKN>0;downs[i].position.set(x,by+1.95,z);downs[i].rotation.z=Math.PI;downs[i].scale.setScalar(.5+Math.min(.8,s.cargaKN/1500));downs[i].visible=downs[i].visible&&s.valido&&s.cargaKN>0;}
for(let i=0;i<12;i++){const b=bars[i],j=i%6;b.position.set(i<6?(j/5-.5)*B*.86:0,by+.075,i<6?0:(j/5-.5)*D*.86);b.rotation.y=i<6?0:Math.PI/2;b.scale.z=i<6?D*.88:B*.88;}
for(let i=0;i<6;i++){const ang=2*Math.PI*i/c.numeroEstacas,x=Math.cos(ang)*B*.29,z=Math.sin(ang)*D*.29,p=piles[i],missing=c.falha==='estaca_ausente'&&i===0;p.visible=deep&&i<c.numeroEstacas&&!missing;p.position.set(x,by-.13-L/2,z);p.scale.set(c.diametroM*.23,L,c.diametroM*.23);const a=supports[i];a.position.set(deep?x:(i%3-1)*B*.34,deep?by-.13-L-.35:by-.63,deep?z:(Math.floor(i/3)-.5)*D*.68);a.visible=s.valido&&s.cargaKN>0&&(deep?i<c.numeroEstacas&&s.reacaoPontaKN>0:true);a.scale.setScalar(.4+Math.min(.6,(deep?s.reacaoPontaKN/c.numeroEstacas:s.cargaKN/6)/500));for(let j=0;j<2;j++){const b=side[i*2+j];b.position.set(x+c.diametroM*.3,by-.15-L*(j+1)/3,z);b.visible=deep&&i<c.numeroEstacas&&s.valido&&s.reacaoFusteKN>0;b.scale.setScalar(.4+Math.min(.5,s.reacaoFusteKN/c.numeroEstacas/500));}}
for(const [m,b]of mats){const mat=m.material,hi=c.destaque===b.id;mat.color.setHex(b.col);mat.emissive.setHex(hi?0x73551f:0);mat.emissiveIntensity=hi?.45:0;mat.opacity=(b.id==='solo'?(c.corte?.24:.62):b.id==='base'&&c.corte?.4:1)*(1-c.transparencia*.7);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro'||(id==='estacas'&&tipo!=='estacas'))return g.localToWorld(V(0,last.top*.65,0));return new T.Box3().setFromObject(ps[id]).getCenter(V(0,0,0));}function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return g.localToWorld(V(0,id==='topo'?last.by+1.15:id==='base'?last.by:0,0));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02123FundacoesV1&&K.MPM02123FundacoesV1!==api)throw Error('colisão');K.MPM02123FundacoesV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02123FundacoesV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02123FundacoesV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02123FundacoesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02123FundacoesV1",true);
