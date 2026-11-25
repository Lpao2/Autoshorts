;(function(){if(Object.hasOwn(K,"MPM02ElevadoresV1")||Object.hasOwn(window,"MPM02ElevadoresV1"))throw Error("Expanded namespace occupied: "+"MPM02ElevadoresV1");})();
(function(root){'use strict';
const G=9.81,PI=Math.PI,types=['tracao','hidraulico'],faults=['normal','portaObstruida','semEnergia','freioTravado','falhaBomba'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const andares=n(o.andares,4,2,6,'andares');if(!Number.isInteger(andares))throw RangeError('andares');return {tipo:e(o.tipo,'tracao',types,'tipo'),andares,altura:n(o.alturaAndar,3,2.7,4,'alturaAndar'),massaCabina:n(o.massaCabina,700,300,1500,'massaCabina'),capacidade:n(o.capacidade,600,100,1000,'capacidade'),raio:n(o.raioPolia,.32,.2,.5,'raioPolia'),area:n(o.areaPistao,.018,.005,.08,'areaPistao'),eficiencia:n(o.eficiencia,.85,.3,1,'eficiencia'),velMax:n(o.velMax,1.2,.2,3,'velMax'),acelMax:n(o.acelMax,.8,.15,2,'acelMax'),escala:n(o.escala,1,.01,30,'escala')};}
function simular(t,f={},m=modelo()){t=n(t,0,0,1e6,'t');const dir=e(f.direcao,1,[-1,1],'direcao'),tempo=t*n(f.velocidade,1,0,10,'velocidade'),a=n(f.origem,0,0,m.andares-1,'origem'),b=n(f.destino,m.andares-1,0,m.andares-1,'destino');if(!Number.isInteger(a)||!Number.isInteger(b))throw RangeError('andar');const from=dir===1?a:b,to=dir===1?b:a,delta=(to-from)*m.altura,H=(m.andares-1)*m.altura,load=n(f.carga,Math.min(300,m.capacidade),0,m.capacidade,'carga'),M=m.massaCabina+load,C=m.massaCabina+.5*m.capacidade,fault=e(f.falha,'normal',faults,'falha');const inhibited=fault==='portaObstruida'||fault==='semEnergia'||fault==='freioTravado'||(m.tipo==='hidraulico'&&fault==='falhaBomba');const D=Math.abs(delta),duration=D===0?0:Math.max(1,1.875*D/m.velMax,Math.sqrt((10/Math.sqrt(3))*D/m.acelMax));const start=2,end=start+duration,u=duration?Math.max(0,Math.min(1,(tempo-start)/duration)):0,move=!inhibited&&D>0&&tempo>start&&tempo<end;const q=inhibited?0:duration?u**3*(10-15*u+6*u*u):0,y=from*m.altura+delta*q,v=move?delta*30*u*u*(1-u)**2/duration:0,acc=move?delta*60*u*(1-u)*(1-2*u)/duration**2:0;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};const door=inhibited?(fault==='portaObstruida'?.8:0):D===0?1:tempo<start?1-smooth(tempo):tempo<end?0:smooth(tempo-end);const stationary=Math.abs(v)<1e-10,locked=door===0,traction=m.tipo==='tracao',T1=M*(G+acc),T2=traction?C*(G-acc):0,force=traction?T1-T2:T1,pmech=force*v,input=pmech>=0?pmech/m.eficiencia:traction?pmech*m.eficiencia:0,loss=input-pmech,shift=y-from*m.altura,dE=(traction?M-C:M)*G*shift+.5*(traction?M+C:M)*v*v;
return {tipo:m.tipo,tempo,origem:from,destino:to,falha:fault,inibido:inhibited,duracao:duration,altura:y,contrapeso:traction?H-y:null,velocidade:v,aceleracao:acc,porta:door,intertravado:locked,emMovimento:move,freio:stationary,anguloPolia:traction?shift/m.raio:0,tensaoCabina:T1,tensaoContrapeso:T2,forca:force,torque:traction?force*m.raio:0,pressao:traction?0:T1/m.area,vazao:traction?0:m.area*v,potenciaMecanica:pmech,potenciaEntrada:input,perdas:loss,energiaMecanica:dE,massa:M,massaContrapeso:traction?C:0};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02ElevadoresV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),pontos={},portas={},H=(m.andares-1)*m.altura,roof=H+3.1,traction=m.tipo==='tracao',C={green:0x80a58e,steel:0xb9cbd1,dark:0x3f554b,bronze:0xd0aa74,cream:0xe4d8b9,blue:0x80b1c7,red:0xc77b67};let last,disposed=false;g.name='M02.069 '+m.tipo;g.scale.setScalar(m.escala);const V=x=>new T.Vector3(...x),up=new T.Vector3(0,1,0);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.62,metalness:.22}),x=new T.Mesh(geo,mat);x.position.set(...xyz);x.userData.base=mat.color.clone();x.castShadow=x.receiveShadow=true;p.add(x);geos.add(geo);mats.add(mat);return x;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,28),c,xyz),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
const shaft=part('estrutura',[0,0,0],[0,0,-.8]);for(const x of [-1.2,1.2])for(const z of [-.95,.95])box(shaft,[.12,roof+.6,.12],C.green,[x,roof/2-.3,z]);for(let i=0;i<m.andares;i++){const y=i*m.altura;box(shaft,[2.55,.12,.12],C.green,[0,y,-.96]);box(shaft,[2.55,.12,.5],C.cream,[0,y-.08,1.22]);}box(shaft,[2.6,.18,2.1],C.green,[0,roof+.13,0]);
const wall=part('parede',[0,0,0],[0,0,-1],true);box(wall,[2.53,roof+.6,.08],C.cream,[0,roof/2-.3,-1.02]);const cx=traction?-.32:0,rails=part('guias');for(const x of [cx-.87,cx+.87])box(rails,[.055,roof,.055],C.steel,[x,roof/2,-.67]);const cab=part('cabina',[cx,0,0],[-.65,0,.55]);box(cab,[1.65,.12,1.55],C.green,[0,.06,0]);box(cab,[1.65,.12,1.55],C.green,[0,2.18,0]);for(const x of [-.79,.79])box(cab,[.065,2.05,1.5],C.cream,[x,1.12,0]);box(cab,[1.55,2.05,.065],C.cream,[0,1.12,-.74]);const cover=part('painelCabina',[cx,0,0],[0,0,.9],true);box(cover,[1.62,2.12,.025],C.blue,[0,1.12,.78]);
const doors=[];for(const sign of [-1,1]){const p=part(sign<0?'portaEsquerda':'portaDireita',[cx,0,0],[sign*.55,0,.65]);box(p,[.70,1.96,.065],C.steel,[sign*.35,1.10,.80]);box(p,[.03,.33,.025],C.dark,[sign*.10,1.1,.847]);doors.push([sign,p]);}
const brake=part('freio',[cx,0,0],[-.3,.1,.25]);box(brake,[.16,.26,.15],C.bronze,[-.86,.25,-.62]);let cw,polia,ropes=[],ram;
if(traction){const wx=.82;cw=part('contrapeso',[wx,0,-.15],[.65,0,-.3]);box(cw,[.47,1.32,.55],C.dark,[0,.77,0]);for(let i=0;i<5;i++)box(cw,[.43,.19,.57],C.steel,[0,.24+i*.23,0]);const center=(cx+wx)/2,rad=(wx-cx)/2,py=roof-.35;polia=part('polia',[center,py,-.15],[0,.55,0]);const disk=cyl(polia,rad,.19,C.steel);disk.rotation.x=PI/2;for(let j=0;j<6;j++){const p=box(polia,[.075,rad*.85,.20],C.dark,[0,rad*.47,0]);p.position.set(Math.sin(j*PI/3)*rad*.47,Math.cos(j*PI/3)*rad*.47,0);p.rotation.z=-j*PI/3;}const motor=part('motor',[center,py,-.48],[0,.55,-.55]);const mo=cyl(motor,.22,.42,C.green);mo.rotation.x=PI/2;for(const id of ['caboCabina','caboContrapeso']){const p=part(id,[0,0,-.15],[0,0,.25]);const r=cyl(p,.025,1,C.dark);ropes.push([p,r]);}const arc=part('caboPolia',[center,py,-.15],[0,.55,0]);mesh(arc,new T.TorusGeometry(rad,.025,10,48,PI),C.dark);}
else{const pit=part('cilindro',[0,-.9,0],[.65,0,0]);cyl(pit,.16,1.6,C.green,[0,0,0]);const pump=part('centralHidraulica',[1.65,-.25,-.45],[.5,0,0]);box(pump,[.7,.55,.7],C.green);const pm=cyl(pump,.15,.42,C.steel,[0,.40,0]);pm.rotation.z=PI/2;const p=part('haste',[0,0,0],[.35,0,0]);ram=cyl(p,.09,1,C.steel);const hose=part('linhaHidraulica');box(hose,[1.6,.055,.055],C.bronze,[.8,-.68,-.45]);box(hose,[.055,.055,.45],C.bronze,[0,-.68,-.225]);}
pontos.centro=[0,H/2+1,0];pontos.camera=[4,H/2+2,8];pontos.cabina=[0,1.1,0];portas.cabina={parte:'cabina',tipo:'mecanica',normal:[0,0,1]};pontos.acionamento=[0,0,0];portas.acionamento={parte:traction?'motor':'centralHidraulica',tipo:traction?'mecanica':'hidraulica',normal:[0,1,0]};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.base).addScaledVector(V(a.ex),ex);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);if(view==='isolado'&&!iso.size)p.visible=['cabina','freio','polia','haste','contrapeso'].includes(id);p.traverse(z=>{if(!z.isMesh)return;z.material.color.copy(z.userData.base);if(hi.has(id))z.material.color.lerp(new T.Color(C.red),.55);z.material.opacity=view==='transparente'&&a.cover?.20:1;z.material.transparent=z.material.opacity<1;z.material.depthWrite=!z.material.transparent;});}for(const p of [cab,cover,brake,...doors.map(x=>x[1])])p.position.y+=s.altura;for(const [sign,p] of doors)p.position.x+=sign*.69*s.porta;if(traction){cw.position.y+=s.contrapeso;polia.rotation.z=-s.anguloPolia*m.raio/((.82-cx)/2);for(const [i,[p,r]] of ropes.entries()){const bottom=i===0?s.altura+2.2:s.contrapeso+1.45,top=roof-.35;r.scale.y=Math.max(.001,top-bottom);r.position.set(i===0?cx:.82,(top+bottom)/2,0);}}else{const bottom=-.7,top=s.altura;ram.scale.y=Math.max(.001,top-bottom);ram.position.y=(top+bottom)/2;}if(f.marcadores&&s.inibido)brake.traverse(z=>{if(z.isMesh)z.material.color.set(C.red);});for(const [id,p] of Object.entries(pecas))for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const v=f[key][id];if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?V(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0,{carga:Math.min(300,m.capacidade)});return {g,pecas,dimensoes:m,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02ElevadoresV1={...core,versao:'1.0.0',criar,criarTracao:o=>criar({...o,tipo:'tracao'}),criarHidraulico:o=>criar({...o,tipo:'hidraulico'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02ElevadoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02ElevadoresV1",false);
