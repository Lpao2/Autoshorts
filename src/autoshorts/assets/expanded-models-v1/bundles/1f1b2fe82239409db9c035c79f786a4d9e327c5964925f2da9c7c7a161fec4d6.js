;(function(){if(Object.hasOwn(K,"MPM02BracosV1")||Object.hasOwn(window,"MPM02BracosV1"))throw Error("Expanded namespace occupied: "+"MPM02BracosV1");})();
/* M02.073 — braços robóticos; Three.js r160; modelo didático sem controle industrial. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(x,l)=>((x%l)+l)%l, faults=['normal','semEnergia','juntaTravada','garraFalha'];
function n(v,d,a,b,k){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v;}
function e(v,d,a,k){v=v===undefined?d:v;if(!a.includes(v))throw RangeError(k);return v;}
function vec(v,k){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(k);return v.slice();}
function modelo(o={}){return {tipo:e(o.tipo,'articulado',['articulado','scara'],'tipo'),L1:n(o.L1,.65,.35,1.2,'L1'),L2:n(o.L2,.50,.25,1,'L2'),h:n(o.altura,.48,.35,1.5,'altura'),tool:.12,curso:n(o.curso,.30,.1,.45,'curso'),escala:n(o.escala,1,.01,20,'escala'),massa1:n(o.massa1,8,0,100,'massa1'),massa2:n(o.massa2,5,0,100,'massa2')};}
function joints(q,m){if(!Array.isArray(q)||q.length!==4)throw RangeError('q');return q.map((v,i)=>n(v,undefined,m.tipo==='scara'&&i===2?0:-TAU,m.tipo==='scara'&&i===2?m.curso:TAU,'q'+i));}
const polar=(r,y,a)=>[r*Math.cos(a),y,-r*Math.sin(a)],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]);
function direta(q,m=modelo()){q=joints(q,m);const [a,b,c,d]=q,p0=[0,m.h,0];if(m.tipo==='scara'){const p1=add(p0,polar(m.L1,0,a)),p2=add(p1,polar(m.L2,0,a+b)),tcp=add(p2,[0,-c-m.tool,0]);return {q,p0,p1,p2,tcp,orientacao:a+b+d};}const p1=add(p0,polar(m.L1*Math.cos(b),m.L1*Math.sin(b),a)),p2=add(p1,polar(m.L2*Math.cos(b+c),m.L2*Math.sin(b+c),a)),pitch=b+c+d,tcp=add(p2,polar(m.tool*Math.cos(pitch),m.tool*Math.sin(pitch),a));return {q,p0,p1,p2,tcp,orientacao:pitch};}
function wrap(a){return mod(a+PI,TAU)-PI;}
function inversa(alvo,orientacao=0,ramo=1,m=modelo()){const [x,y,z]=vec(alvo,'alvo');n(orientacao,0,-TAU,TAU,'orientacao');e(ramo,1,[-1,1],'ramo');const rr=Math.hypot(x,z),az=Math.atan2(-z,x),sc=m.tipo==='scara',h=m.h-y-m.tool;let rad=sc?rr:rr-m.tool*Math.cos(orientacao),vert=sc?0:y-m.h-m.tool*Math.sin(orientacao);const D=(rad*rad+vert*vert-m.L1*m.L1-m.L2*m.L2)/(2*m.L1*m.L2);if(D>1+1e-10||D< -1-1e-10||(sc&&(h< -1e-10||h>m.curso+1e-10)))return {alcancavel:false,q:null,razao:'fora do espaço de trabalho'};const el=ramo*Math.acos(clamp(D,-1,1)),sh=Math.atan2(vert,rad)-Math.atan2(m.L2*Math.sin(el),m.L1+m.L2*Math.cos(el));let q=sc?[wrap(az+sh),el,clamp(h,0,m.curso),wrap(orientacao-az-sh-el)]:[az,wrap(sh),el,wrap(orientacao-sh-el)];return {alcancavel:true,q,singular:Math.abs(Math.sin(el))<1e-7||(!sc&&rr<1e-7)};}
function programa(t,m){const phase=TAU*t/8;if(m.tipo==='scara')return {q:[.55*Math.sin(phase),.9+.35*Math.cos(phase),m.curso*(.5+.38*Math.cos(2*phase)),.35*Math.sin(phase)],abertura:(1+Math.sin(phase))/2};return {q:[.55*Math.sin(phase),.65+.25*Math.cos(phase),-1+.35*Math.sin(phase),-.2+.2*Math.cos(phase)],abertura:(1+Math.sin(phase))/2};}
function simular(t,f={},m=modelo()){const tempo=n(t,0,0,1e6,'t')*n(f.velocidade,1,0,10,'velocidade'),dir=e(f.direcao,1,[-1,1],'direcao'),falha=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,2,0,1e6,'falhaEm'),ativo=tempo>=at,stop=ativo&&falha==='semEnergia',j=stop?at:tempo,auto=programa(j*dir,m),carga=n(f.carga,2,0,30,'carga');let ik=null,q=f.q===undefined?auto.q:joints(f.q,m);if(f.alvo!==undefined){ik=inversa(f.alvo,f.orientacao??0,f.ramo??1,m);q=ik.alcancavel?ik.q:programa(0,m).q;}q=q.slice();if(ativo&&falha==='juntaTravada'){const idx=n(f.junta,1,0,3,'junta');if(!Number.isInteger(idx))throw RangeError('junta');q[idx]=f.q!==undefined||f.alvo!==undefined?programa(0,m).q[idx]:programa(at*dir,m).q[idx];}if(stop&&(f.q!==undefined||f.alvo!==undefined))q=programa(0,m).q;const s=direta(q,m),abertura=ativo&&falha==='garraFalha'?1:n(f.abertura,auto.abertura,0,1,'abertura'),sc=m.tipo==='scara';let torqueOmbro=0,torqueCotovelo=0,forcaVertical=0;if(sc)forcaVertical=carga*9.81;else{const [a,b,c]=q,arm1=m.L1*Math.cos(b),arm2=m.L2*Math.cos(b+c),ext=m.tool*Math.cos(s.orientacao);torqueOmbro=9.81*(m.massa1*arm1/2+m.massa2*(arm1+arm2/2)+carga*(arm1+arm2+ext));torqueCotovelo=9.81*(m.massa2*arm2/2+carga*(arm2+ext));}return {...s,tempo,falha,ativo,parado:stop,abertura,alcancavel:ik?ik.alcancavel:null,singular:ik?!!ik.singular:false,erroAlvo:f.alvo?Math.hypot(...sub(s.tcp,f.alvo)):null,torqueOmbro,torqueCotovelo,forcaVertical,carga};}
const core={modelo,direta,inversa,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02BracosV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),V=x=>new T.Vector3(...x),C={green:0x7ba28b,steel:0xb9cbd0,dark:0x43574e,bronze:0xd2ad76,cream:0xe5d6b7,red:0xc77d68,blue:0x82adbf};g.name='M02.073 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;const sc=m.tipo==='scara';
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.62,metalness:.18}),z=new T.Mesh(geo,mat);z.position.set(...xyz);z.castShadow=z.receiveShadow=true;z.userData.base=mat.color.clone();p.add(z);geos.add(geo);mats.add(mat);return z;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,xyz),ball=(p,r,c,xyz)=>mesh(p,new T.SphereGeometry(r,20,12),c,xyz),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
const base=part('base',[0,-.12,0]);box(base,[.38,.10,.38],C.green,[0,.05,0]);for(const x of [-.145,.145])for(const z of [-.145,.145])cyl(base,.023,.025,C.steel,[x,.11,z]);cyl(base,.11,m.h-.10,C.dark,[0,(m.h+.10)/2,0]);const turret=part('torreta',[0,0,-.20]);cyl(turret,.15,.075,C.steel);box(turret,[.17,.06,.12],C.green,[0,.025,0]);
function joint(id){const p=part(id,[0,0,.20]);const z=cyl(p,.085,.15,C.bronze);if(!sc)z.rotation.x=PI/2;ball(p,.048,C.steel);return p;}
const shoulder=joint('ombro'),elbow=joint('cotovelo'),wrist=joint('punho');
function link(id,L){const p=part(id,[0,.12,0]);box(p,[L-.10,.095,.11],C.steel,[L/2,0,0]);box(p,[L*.52,.055,.12],C.dark,[L/2,.035,0]);for(const x of [.09,L-.09])ball(p,.04,C.bronze,[x,0,0]);const shell=part(id+'Capa',[0,.23,.10],true);box(shell,[L-.075,.115,.14],C.green,[L/2,0,0]);return [p,shell];}
const l1=link('braco',m.L1),l2=link('antebraco',m.L2),shaft=part('haste',[0,.10,0]);if(sc){cyl(shaft,.026,m.curso+m.tool,C.steel,[0,-(m.curso+m.tool)/2,0]);}else box(shaft,[m.tool,.065,.07],C.steel,[m.tool/2,0,0]);const gr=part('garra',[0,.14,0]);box(gr,[.055,.095,.12],C.dark,[-.025,0,0]);const fingers=[-1,1].map((sign,i)=>{const p=part('dedo'+i,[0,0,sign*.12]);box(p,[.09,.035,.025],C.bronze,[-.005,0,0]);box(p,[.028,.05,.045],C.dark,[.026,0,-sign*.008]);return p;});const marker=part('tcpMarcador',[0,.12,0]);ball(marker,.018,C.red);const payload=part('carga',[0,-.10,0]);box(payload,[.044,.044,.044],C.cream);const pontos={centro:[0,m.h+.25,0],camera:[1.8,1.5,2.1],base:[0,0,0],tcp:[0,0,0],ombro:[0,m.h,0],cotovelo:[0,0,0],punho:[0,0,0]},portas={base:{tipo:'fixacao',normal:[0,-1,0]},tcp:{tipo:'ferramenta',normal:[1,0,0]}};
const pose=(p,pos,yaw=0,pitch=0)=>{p.position.set(...pos);p.rotation.set(0,yaw,pitch,'YZX');};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),[a,b,c,d]=s.q,view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);for(const [id,p] of Object.entries(pecas)){pose(p,[0,0,0]);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);if(view==='isolado'&&!iso.size)p.visible=['ombro','cotovelo','punho','braco','antebraco','haste','garra','dedo0','dedo1'].includes(id);p.traverse(z=>{if(!z.isMesh)return;z.material.color.copy(z.userData.base);if(hi.has(id))z.material.color.lerp(new T.Color(C.red),.55);z.material.opacity=view==='transparente'&&meta[id].cover?.2:1;z.material.transparent=z.material.opacity<1;z.material.depthWrite=!z.material.transparent;});}
pose(turret,s.p0,a);pose(shoulder,s.p0,a);for(const p of l1)pose(p,s.p0,a,sc?0:b);pose(elbow,s.p1,sc?a+b:a);for(const p of l2)pose(p,s.p1,sc?a+b:a,sc?0:b+c);pose(wrist,s.p2,sc?a+b:a);if(sc)pose(shaft,add(s.tcp,[0,m.curso+m.tool,0]),0,0);else pose(shaft,s.p2,a,s.orientacao);const yaw=sc?s.orientacao:a,pitch=sc?-PI/2:s.orientacao;pose(gr,s.tcp,yaw,pitch);fingers.forEach((p,i)=>{const sign=i===0?-1:1,offset=.025+s.abertura*.032,u=[sign*offset*Math.sin(yaw),0,sign*offset*Math.cos(yaw)];pose(p,add(s.tcp,u),yaw,pitch);});pose(marker,s.tcp);pose(payload,s.tcp,yaw,pitch);marker.visible=marker.visible&&f.marcadores===true;payload.visible=payload.visible&&f.mostrarCarga===true&&s.abertura<.35&&s.falha!=='garraFalha';
for(const id of ['tcp','ombro','cotovelo','punho'])pontos[id]=(id==='tcp'?s.tcp:id==='ombro'?s.p0:id==='cotovelo'?s.p1:s.p2).slice();for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,obj] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const w=vec(f[key][id],key);obj.set(obj.x+w[0],obj.y+w[1],obj.z+w[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');const normal=id==='tcp'?(sc?[0,-1,0]:polar(Math.cos(last.orientacao),Math.sin(last.orientacao),last.q[0])):portas[id].normal;return {...portas[id],pos:ponto(id).toArray(),normal:V(normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02BracosV1={...core,versao:'1.0.0',criar,criarArticulado:o=>criar({...o,tipo:'articulado'}),criarSCARA:o=>criar({...o,tipo:'scara'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02BracosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02BracosV1",false);
