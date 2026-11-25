;(function(){if(Object.hasOwn(K,"MPM02124VigasV1")||Object.hasOwn(window,"MPM02124VigasV1"))throw Error("Expanded namespace occupied: "+"MPM02124VigasV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02124VigasV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['biapoiada','balanco']),falhas=Object.freeze(['nenhuma','rigidez_reduzida','sobrecarga','apoio_ausente','fissura']);
const ids=Object.freeze(['viga','apoios','cargas','reacoes','cisalhamento','momento','referencia','secao']);const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids])));
const defaults=Object.freeze({vaoM:4,larguraM:.2,alturaM:.3,moduloGPa:30,cargaKN:10,distribuidaKNm:2,posicaoCarga:.5,secaoPos:.5,fatorCarga:1,velocidade:1,direcao:1,animarCarga:false,animarPosicao:false,corte:false,transparencia:0,explodido:0,destaque:'',isolamento:'',diagramas:true,falha:'nenhuma'});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));function normalizar(c={}){const o={...defaults};for(const [k,a,b]of [['vaoM',1,12],['larguraM',.08,.8],['alturaM',.1,1],['moduloGPa',2,210],['cargaKN',0,100],['distribuidaKNm',0,30],['posicaoCarga',0,1],['secaoPos',0,1],['fatorCarga',0,1],['velocidade',0,8],['transparencia',0,1],['explodido',0,1]])o[k]=clamp(Number.isFinite(c[k])?c[k]:o[k],a,b);for(const k of ['animarCarga','animarPosicao','corte','diagramas'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])o[k]=ids.includes(c[k])?c[k]:'';o.direcao=c.direcao===-1?-1:1;o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';return o;}
// Euler–Bernoulli; y positivo para cima, M positivo sagging; kN,m,kPa.
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=Math.max(0,t)*c.velocidade*c.direcao,L=c.vaoM,a=L*(c.animarPosicao?.5+.45*Math.sin(tempo*.5):c.posicaoCarga),f=c.fatorCarga*(c.animarCarga?.5+.5*Math.sin(tempo):1)*(c.falha==='sobrecarga'?2:1),P=c.cargaKN*f,w=c.distribuidaKNm*f,I=c.larguraM*c.alturaM**3/12,E=c.moduloGPa*1e6*(c.falha==='rigidez_reduzida'?.4:1),EI=E*I,sim=tipo==='biapoiada',RB=sim?(P*a+w*L*L/2)/L:0,RA=P+w*L-RB,MA=sim?0:-(P*a+w*L*L/2),base=x=>MA*x*x/2+RA*x**3/6-w*x**4/24-P*Math.max(0,x-a)**3/6,C=sim?-base(L)/L:0,valido=!['apoio_ausente','fissura'].includes(c.falha);
function ponto(x,lado='direita'){x=clamp(x,0,L);const dx=Math.max(0,x-a),M=MA+RA*x-w*x*x/2-P*dx,V=RA-w*x-(x>a||(x===a&&lado==='direita')?P:0);return {x, V, M, y:(base(x)+C*x)/EI,theta:(MA*x+RA*x*x/2-w*x**3/6-P*dx*dx/2+C)/EI,tensaoTopoMPa:-M*c.alturaM/(2*I)/1000,tensaoBaseMPa:M*c.alturaM/(2*I)/1000};}
const amostras=Array.from({length:81},(_,i)=>ponto(L*i/80,i===80?'esquerda':'direita'));const candidatos=[...amostras,...(a>0?[ponto(a,'esquerda')]:[]),...(a<L?[ponto(a)]:[])];if(w>0){for(const x of [RA/w,(RA-P)/w])if(x>=0&&x<=L)candidatos.push(ponto(x,x===L?'esquerda':'direita'));}const flecha=Math.max(...amostras.map(s=>Math.abs(s.y))),momentoMax=Math.max(...candidatos.map(s=>Math.abs(s.M))),cortanteMax=Math.max(...candidatos.map(s=>Math.abs(s.V)));return {tipo,tempo,controles:c,valido,estado:!valido?'referencia_intacta':flecha/L>.05?'fora_pequenas_deformacoes':'modelo_linear',vaoM:L,posicaoCargaM:a,cargaKN:P,distribuidaKNm:w,RA,RB,MA,reacaoMomentoKNm:-MA,I,EI,amostras,secao:ponto(L*c.secaoPos,c.secaoPos===1?'esquerda':'direita'),flechaMaxAmostradaM:flecha,momentoMaxKNm:momentoMax,cortanteMaxKN:cortanteMax,tensaoMaxMPa:momentoMax*c.alturaM/(2*I)/1000};}
function construir({THREE:T=globalThis.THREE,scene,tipo='biapoiada',nome='M02.124-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x84aa93}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},mats=new Map(),vec=(x,y,z)=>new T.Vector3(x,y,z);let disposed=false,last;for(const id of ids){const p=new T.Group();p.name=id;g.add(p);ps[id]=p;}
function mesh(id,geo,col){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.8,flatShading:true}));ps[id].add(m);mats.set(m,{id,col});return m;}
const box=(id,col)=>mesh(id,new T.BoxGeometry(1,1,1),col);const segments=Array.from({length:80},()=>box('viga',cor)),ref=box('referencia',0xb7c6be),supportA=mesh('apoios',new T.ConeGeometry(.29,.43,3),0x82958a),supportB=mesh('apoios',new T.ConeGeometry(.29,.43,3),0x82958a),wall=box('apoios',0xa1ada1),roller=mesh('apoios',new T.CylinderGeometry(.11,.11,.4,12),0xbda77d),footA=box('apoios',0xa9b6aa),footB=box('apoios',0xa9b6aa),section=box('secao',0xe0b56c),top=box('secao',0xc67d64),bottom=box('secao',0x6b99b4),point=box('cargas',0xc79564),crack=box('viga',0x483d38);
function arrow(id,col){const a=new T.Group();ps[id].add(a);const shaft=box(id,col),tip=mesh(id,new T.ConeGeometry(.09,.18,8),col);a.add(shaft,tip);shaft.scale.set(.055,.36,.055);shaft.position.y=.18;tip.position.y=.45;return a;}
const P=arrow('cargas',0xc77b51),distributed=Array.from({length:13},()=>arrow('cargas',0xc77b51)),reactions=[arrow('reacoes',0x548db2),arrow('reacoes',0x548db2)],momentArrow=mesh('reacoes',new T.TorusGeometry(.26,.025,6,18,Math.PI*1.6),0x548db2);const diagrams={};for(const id of ['cisalhamento','momento']){const col=id==='cisalhamento'?0x69a4bc:0xc6a066;diagrams[id]={axis:box(id,0x9ca99e),bars:Array.from({length:81},()=>box(id,col))};}
const offsets={viga:[0,.65,0],apoios:[0,-.25,0],cargas:[0,1,0],reacoes:[0,0,.55],cisalhamento:[0,-.2,.35],momento:[0,-.5,.35],referencia:[0,0,-.45],secao:[0,.3,.6]};const pois=['centro',...ids],portas=['esquerda','direita','carga','secao'];function segment(m,p,q,width,depth){m.position.copy(p.clone().add(q).multiplyScalar(.5));const d=q.clone().sub(p);m.scale.set(d.length()+.002,width,depth);m.quaternion.setFromUnitVectors(vec(1,0,0),d.normalize());}
function atualizar(t=0,controles={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,controles),c=s.controles,L=4.4,b=.18+c.larguraM*.35,h=.14+c.alturaM*.35,y=2.3,amp=Math.min(15,.57/Math.max(1e-9,s.flechaMaxAmostradaM)),at=i=>vec(-L/2+L*i/80,y+(s.valido?s.amostras[i].y*amp:0),0),x=u=>L*(u-.5);last={L,y,x,s,amp};for(const [id,p]of Object.entries(ps)){p.position.set(...offsets[id].map(v=>v*c.explodido));p.visible=(!c.isolamento||c.isolamento===id)&&(!['cisalhamento','momento'].includes(id)||c.diagramas&&s.valido)&&(id!=='reacoes'||s.valido);}
for(let i=0;i<80;i++){segment(segments[i],at(i),at(i+1),h,b);segments[i].visible=!(c.corte&&i>=39&&i<=40);}ref.position.set(0,y,-b*.7);ref.scale.set(L,.022,.025);supportA.position.set(-L/2,y-h/2-.22,0);supportA.rotation.y=Math.PI/2;supportB.position.set(L/2,y-h/2-.22,0);supportB.rotation.y=Math.PI/2;supportA.visible=tipo==='biapoiada';supportB.visible=tipo==='biapoiada'&&c.falha!=='apoio_ausente';wall.visible=tipo==='balanco'&&c.falha!=='apoio_ausente';wall.position.set(-L/2-.18,y,0);wall.scale.set(.36,1.25,.85);roller.visible=supportB.visible;roller.rotation.x=Math.PI/2;roller.position.set(L/2,y-h/2-.52,0);for(const [m,X] of [[footA,-L/2],[footB,L/2]]){m.position.set(X,y-.75,0);m.scale.set(.8,.13,.75);m.visible=m===footA?tipo==='biapoiada':supportB.visible;}
const u=s.posicaoCargaM/s.vaoM,idx=Math.round(u*80),py=at(idx).y;point.position.set(x(u),py+h/2+.16,0);point.scale.set(.35,.28,.35);point.visible=s.cargaKN>0;P.position.set(x(u),py+h/2+.88,0);P.rotation.z=Math.PI;P.visible=point.visible;for(let i=0;i<13;i++){const a=distributed[i],j=Math.round(i*80/12);a.position.set(x(i/12),at(j).y+h/2+.58,b*.7);a.rotation.z=Math.PI;a.scale.setScalar(.65);a.visible=s.distribuidaKNm>0;}for(let i=0;i<2;i++){const r=reactions[i];r.position.set(i?L/2:-L/2,y-.98,-b*.5);r.scale.setScalar(.9);r.visible=(i?s.RB:s.RA)>0;}momentArrow.position.set(-L/2-.42,y+.25,.5);momentArrow.visible=tipo==='balanco'&&s.reacaoMomentoKNm>0;
const sx=x(c.secaoPos),sy=at(Math.round(c.secaoPos*80)).y;for(const [m,dy,col] of [[section,0,0xe0b56c],[top,h*.35,s.secao.M>=0?0xc67d64:0x6b99b4],[bottom,-h*.35,s.secao.M>=0?0x6b99b4:0xc67d64]]){m.position.set(sx,sy+dy,b*.65);m.scale.set(.045,m===section?h:.065,b*.55);mats.get(m).col=col;}crack.visible=c.falha==='fissura';crack.position.set(0,y,b*.51);crack.scale.set(.035,h,.015);crack.rotation.z=.35;
for(const [id,d]of Object.entries(diagrams)){const Y=id==='cisalhamento'?1.02:.3,max=Math.max(1e-9,id==='cisalhamento'?s.cortanteMaxKN:s.momentoMaxKNm);d.axis.position.set(0,Y,.1);d.axis.scale.set(L,.025,.05);for(let i=0;i<81;i++){const a=s.amostras[i],v=(id==='cisalhamento'?a.V:a.M)/max*.29,m=d.bars[i];m.position.set(x(i/80),Y+v/2,.1);m.scale.set(L/81,Math.max(.002,Math.abs(v)),.10);m.visible=Math.abs(v)>1e-8;}}for(const [m,b]of mats){const mat=m.material,hi=c.destaque===b.id;mat.color.setHex(b.col);mat.emissive.setHex(hi?0x73551f:0);mat.emissiveIntensity=hi?.45:0;mat.opacity=(b.id==='referencia'?.40:1)*(1-c.transparencia*.75);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro')return g.localToWorld(vec(0,1.65,0));return new T.Box3().setFromObject(ps[id]).getCenter(vec(0,0,0));}function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);const {L,y,s,amp}=last,u=id==='esquerda'?0:id==='direita'?1:id==='carga'?s.posicaoCargaM/s.vaoM:s.controles.secaoPos;return g.localToWorld(vec((u-.5)*L,y+(s.valido?s.amostras[Math.round(u*80)].y*amp:0),0).add(ps.viga.position));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02124VigasV1&&K.MPM02124VigasV1!==api)throw Error('colisão');K.MPM02124VigasV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02124VigasV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02124VigasV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02124VigasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02124VigasV1",true);
