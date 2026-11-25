;(function(){if(Object.hasOwn(K,"MPM02UsinagemV1")||Object.hasOwn(window,"MPM02UsinagemV1"))throw Error("Expanded namespace occupied: "+"MPM02UsinagemV1");})();
/* M02.075 — usinagem didática, Three.js r160, SI, Y para cima. */
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),faults=['normal','eixoTravado','avancoTravado','ferramentaQuebrada'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,v,k){x=x===undefined?d:x;if(!v.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const m={tipo:e(o.tipo,'torno',['torno','fresadora'],'tipo'),comprimento:n(o.comprimento,.20,.08,.30,'comprimento'),diametro:n(o.diametro,.06,.02,.12,'diametro'),largura:n(o.largura,.08,.03,.12,'largura'),altura:n(o.altura,.035,.015,.06,'altura'),profundidade:n(o.profundidade,.005,.0001,.02,'profundidade'),diametroFresa:n(o.diametroFresa,.016,.004,.03,'diametroFresa'),dentes:n(o.dentes,4,1,12,'dentes'),densidade:n(o.densidade,2700,500,20000,'densidade'),energiaEspecifica:n(o.energiaEspecifica,8e8,1e6,1e10,'energiaEspecifica'),eficiencia:n(o.eficiencia,.85,.1,1,'eficiencia'),escala:n(o.escala,1,.01,100,'escala')};if(!Number.isInteger(m.dentes)||m.profundidade>=(m.tipo==='torno'?m.diametro/2:m.altura)||m.diametroFresa>=m.largura)throw RangeError('geometria');return m;}
function simular(t,f={},m=modelo()){const time=n(t,0,0,1e7,'t')*n(f.velocidade,1,0,100,'velocidade'),rpm=n(f.rpm,600,0,12000,'rpm'),feed=n(f.avanco,.0002,.000001,.003,'avanco'),sent=e(f.direcao,1,[-1,1],'direcao'),fault=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,8,0,1e7,'falhaEm'),lathe=m.tipo==='torno',rate=rpm/60*feed*(lathe?1:m.dentes),duration=rate?m.comprimento/rate:Infinity,clock=sent===1?time:Math.max(0,(Number.isFinite(duration)?duration:0)-time),active=clock>=at,stalled=active&&['eixoTravado','avancoTravado'].includes(fault),broken=active&&fault==='ferramentaQuebrada',travel=clamp(rate*(stalled?at:clock),0,m.comprimento),removedLength=broken?Math.min(travel,rate*at):travel,area=lathe?PI*((m.diametro/2)**2-(m.diametro/2-m.profundidade)**2):m.diametroFresa*m.profundidade,initial=lathe?PI*(m.diametro/2)**2*m.comprimento:m.largura*m.altura*m.comprimento,volume=area*removedLength,cutting=rate>0&&!stalled&&!broken&&travel<m.comprimento,omega=rpm*PI/30,rotation=omega*(active&&fault==='eixoTravado'?at:clock),spindle=active&&fault==='eixoTravado'?0:rpm,q=cutting?area*rate:0,p=q*m.energiaEspecifica;return {tempo:clock,duracao:duration,curso:travel,comprimentoRemovido:removedLength,progresso:travel/m.comprimento,volumeInicial:initial,volumeRemovido:volume,volumeRestante:initial-volume,massaRemovida:volume*m.densidade,vazao:q,potenciaCorte:p,potenciaEntrada:p/m.eficiencia,torque:spindle?p/omega:0,rpm:spindle,rotacao:rotation,avanco:stalled||travel>=m.comprimento?0:rate,velCorte:spindle*PI*(lathe?m.diametro:m.diametroFresa)/60,cortando:cutting,falha:fault,ativo:active};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02UsinagemV1)return;
function criar(o={}){const m=modelo(o),lathe=m.tipo==='torno',g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x7da58d,steel:0xb8ccd0,dark:0x3c5148,amber:0xd2a66b,cream:0xe3d2af,blue:0x84afc2,red:0xc67c67};g.name='M02.075 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.6,metalness:.22}),z=new T.Mesh(geo,mat);z.position.set(...xyz);z.castShadow=z.receiveShadow=true;z.userData.base=mat.color.clone();p.add(z);geos.add(geo);mats.add(mat);return z;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,xyz),V=a=>new T.Vector3(...a),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),cx=(p,r,h,c,xyz)=>{const q=cyl(p,r,h,c,xyz);q.rotation.z=PI/2;return q;};
const L=m.comprimento,R=m.diametro/2,y=lathe?.13:.09,base=part('base',[0,-.03,0]);box(base,[L+.20,.035,.22],C.green,[0,.018,0]);for(const x of [-L/2-.06,L/2+.06])box(base,[.045,.02,.19],C.dark,[x,-.005,0]);
const guias=part('guias',[0,0,.04]);for(const z of [-.075,.075])box(guias,[L+.12,.014,.016],C.steel,[0,.048,z]);const motor=part('motor',[-.05,.03,0]),eixo=part('eixo',[-.025,.03,0]),carro=part('carro',[0,-.01,.05]),tool=part('ferramenta',[0,.035,.05]),stock=part('pecaBruta',[.035,.03,0]),finished=part('pecaUsinada',[.04,.045,0]),guard=part('protecao',[0,.075,-.06],true),chips=part('cavacos',[0,.05,.035]),control=part('painel',[.04,.03,.04]);box(control,[.045,.06,.023],C.green,[L/2+.065,.11,.11]);for(const z of [-.009,.009])box(control,[.012,.008,.005],C.amber,[L/2+.065+z,.108,.124]);
const estrutura=part('estrutura',[0,.04,-.045]);if(lathe){box(estrutura,[.058,.115,.1],C.green,[-L/2-.065,.085,0]);}else{for(const x of [-L/2-.055,L/2+.055])box(estrutura,[.035,.29,.045],C.green,[x,.16,-.082]);box(estrutura,[L+.15,.035,.07],C.green,[0,.292,-.06]);box(estrutura,[L+.12,.014,.025],C.steel,[0,.266,-.035]);}let raw,cut,rotor;
if(lathe){box(motor,[.075,.13,.15],C.green,[-L/2-.065,.10,0]);rotor=cx(eixo,R*1.3,.025,C.steel,[-L/2-.018,y,0]);for(let i=0;i<3;i++){const a=i*2*PI/3,q=box(eixo,[.025,.014,.022],C.amber,[-L/2-.004,y+Math.cos(a)*R,Math.sin(a)*R]);q.rotation.x=a;} // rotation pivot set below using local coordinates
for(const ch of eixo.children){ch.position.x+=L/2+.018;ch.position.y-=y;}eixo.position.set(-L/2-.018,y,0);
raw=cyl(stock,R,1,C.steel);cut=cyl(finished,R-m.profundidade,1,C.cream);raw.rotation.z=cut.rotation.z=PI/2;box(carro,[.06,.025,.08],C.green,[0,.066,.052]);box(carro,[.035,.035,.035],C.dark,[0,.093,.035]);box(tool,[.012,.013,.05],C.steel,[0,y,R-m.profundidade+.023]);box(tool,[.008,.007,.009],C.amber,[0,y,R-m.profundidade+.002]);box(guard,[L+.16,.15,.009],C.green,[0,.13,-.105]);}
else {box(motor,[.065,.075,.065],C.green,[0,y+m.altura+.09,0]);box(motor,[.055,.045,.07],C.dark,[0,.248,-.037]);rotor=cyl(eixo,.013,.055,C.steel,[0,y+m.altura+.039,0]);cyl(tool,m.diametroFresa/2,.04,C.steel,[0,y+m.altura-m.profundidade+.02,0]);for(let i=0;i<m.dentes;i++){const a=i*2*PI/m.dentes,q=box(tool,[.003,.025,.003],C.amber,[Math.cos(a)*m.diametroFresa*.4,y+m.altura-m.profundidade+.013,Math.sin(a)*m.diametroFresa*.4]);q.rotation.y=-a;}box(carro,[L+.025,.022,.15],C.green,[0,y-.012,0]);box(carro,[.025,.04,.13],C.dark,[-L/2-.012,y+.01,0]);box(carro,[.025,.04,.13],C.dark,[L/2+.012,y+.01,0]);box(finished,[L,m.altura-m.profundidade,m.largura],C.cream,[0,y+(m.altura-m.profundidade)/2,0]);for(const s of [-1,1])box(finished,[L,m.profundidade,(m.largura-m.diametroFresa)/2],C.cream,[0,y+m.altura-m.profundidade/2,s*(m.largura+m.diametroFresa)/4]);raw=box(stock,[1,m.profundidade,m.diametroFresa],C.steel,[0,y+m.altura-m.profundidade/2,0]);box(guard,[L+.13,.20,.01],C.green,[0,.16,-.105]);}
const particles=[];for(let i=0;i<18;i++){const ch=box(chips,[.004,.0015,.002],C.amber);particles.push(ch);}const pontos={centro:[0,.13,0],camera:[.6,.48,.65],base:[0,0,0],ferramenta:[0,y,0],entrada:[-L/2,y,0],saida:[L/2,y,0]},portas={base:{tipo:'fixacao',normal:[0,-1,0]},entrada:{tipo:'material',normal:[-1,0,0]},saida:{tipo:'material',normal:[1,0,0]}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),x=-L/2+s.curso,removed=s.comprimentoRemovido;
for(const [id,p] of Object.entries(pecas)){p.position.set(0,0,0);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);if(view==='isolado'&&!iso.size)p.visible=['ferramenta','pecaBruta','pecaUsinada','cavacos'].includes(id);p.traverse(q=>{if(!q.isMesh)return;q.material.color.copy(q.userData.base);if(hi.has(id))q.material.color.lerp(new T.Color(C.red),.55);q.material.opacity=view==='transparente'&&meta[id].cover?.2:1;q.material.transparent=q.material.opacity<1;q.material.depthWrite=!q.material.transparent;});}
if(lathe){eixo.position.set(-L/2-.018,y,0);eixo.rotation.x=s.rotacao;for(const p of [stock,finished]){p.position.y=y;p.rotation.x=s.rotacao;}raw.position.set(-L/2+removed+(L-removed)/2,0,0);raw.scale.y=Math.max(1e-9,L-removed);cut.position.set(-L/2+removed/2,0,0);cut.scale.y=Math.max(1e-9,removed);cut.visible=removed>1e-10;carro.position.x=tool.position.x=x;tool.position.z=s.ativo&&s.falha==='ferramentaQuebrada'?.03:0;pontos.ferramenta=[x,y,R-m.profundidade+tool.position.z];}
else {motor.position.x=eixo.position.x=tool.position.x=x;eixo.rotation.y=s.rotacao;tool.rotation.y=s.rotacao;tool.position.y=s.ativo&&s.falha==='ferramentaQuebrada'?.025:0;raw.position.x=-L/2+removed+(L-removed)/2;raw.scale.x=Math.max(1e-9,L-removed);pontos.ferramenta=[x,y+m.altura-m.profundidade+tool.position.y,0];}raw.visible=L-removed>1e-10;chips.visible=chips.visible&&s.cortando&&f.marcadores!==false;particles.forEach((p,i)=>{const u=((s.tempo*2+i/18)%1);p.position.set(x+u*.06,y+(lathe?R:m.altura)+u*.055-.05*u*u,(lathe?R:0)+u*.05);p.rotation.set(u*6+i,u*3,i);});
for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02UsinagemV1={...core,versao:'1.0.0',criar,criarTorno:o=>criar({...o,tipo:'torno'}),criarFresadora:o=>criar({...o,tipo:'fresadora'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02UsinagemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02UsinagemV1",false);
