;(function(){if(Object.hasOwn(K,"MPM02PrensasV1")||Object.hasOwn(window,"MPM02PrensasV1"))throw Error("Expanded namespace occupied: "+"MPM02PrensasV1");})();
/* M02.076 — Prensas industriais didáticas; Three.js r160; SI, Y para cima. */
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),faults=['normal','travada','semEnergia','semPeca','pressaoBaixa'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,vs,k){x=x===undefined?d:x;if(!vs.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const m={tipo:e(o.tipo,'hidraulica',['hidraulica','mecanica'],'tipo'),curso:n(o.curso,.12,.04,.20,'curso'),biela:n(o.biela,.26,.12,.5,'biela'),folga:n(o.folga,.08,.005,.19,'folga'),alturaPeca:n(o.alturaPeca,.065,.02,.15,'alturaPeca'),ladoPeca:n(o.ladoPeca,.09,.03,.2,'ladoPeca'),rigidez:n(o.rigidez,2e6,1e4,1e8,'rigidez'),forcaEscoamento:n(o.forcaEscoamento,30000,100,1e6,'forcaEscoamento'),diametro:n(o.diametro,.10,.03,.20,'diametro'),pressaoMax:n(o.pressaoMax,8e6,1e5,5e7,'pressaoMax'),periodo:n(o.periodo,6,1,30,'periodo'),eficiencia:n(o.eficiencia,.85,.1,1,'eficiencia'),escala:n(o.escala,1,.01,100,'escala')};if(m.biela<=m.curso/2||m.folga>=m.curso||m.curso-m.folga>=m.alturaPeca*.8)throw RangeError('geometria');return m;}
function perfil(phi,m){const r=m.curso/2,c=Math.cos(phi),s=Math.sin(phi);if(m.tipo==='hidraulica')return [r*(1-c),r*s];const h=Math.sqrt(m.biela*m.biela-r*r*s*s);return [r*(1-c)-m.biela+h,r*s-r*r*s*c/h];}
function simular(t,f={},m=modelo()){const clock=n(t,0,0,1e7,'t')*n(f.velocidade,1,0,100,'velocidade'),period=n(f.periodo,m.periodo,1,60,'periodo'),dir=e(f.direcao,1,[-1,1],'direcao'),fault=e(f.falha,'normal',faults,'falha'),at=n(f.falhaEm,4,0,1e7,'falhaEm');if(fault==='pressaoBaixa'&&m.tipo!=='hidraulica')throw RangeError('pressaoBaixa exclusiva da hidráulica');const freeze=['travada','semEnergia'].includes(fault)&&clock>=at,elapsed=freeze?at:clock,phase=(elapsed%period)/period,theta=dir*2*PI*phase,omega=freeze?0:dir*2*PI/period,[cmd,der]=perfil(theta,m),area=PI*m.diametro**2/4,cap=m.pressaoMax*area*(fault==='pressaoBaixa'?.15:1),has=fault!=='semPeca',dy=m.forcaEscoamento/m.rigidez,limit=m.tipo==='hidraulica'&&has&&cap<m.forcaEscoamento?Math.min(m.curso,m.folga+cap/m.rigidez):m.curso,x=Math.min(cmd,limit),peakCmd=elapsed>=period/2?m.curso:cmd,peak=Math.max(0,Math.min(peakCmd,limit)-m.folga),plastic=has?Math.max(0,peak-dy):0,compression=has?Math.max(plastic,x-m.folga,0):0,force=has?clamp(m.rigidez*(compression-plastic),0,m.forcaEscoamento):0,v=cmd>=limit&&limit<m.curso?0:der*omega,mechanical=force*v,torque=m.tipo==='mecanica'?force*der:0,elastic=force*force/(2*m.rigidez),plasticWork=m.forcaEscoamento*plastic;return {tempo:elapsed,periodo:period,angulo:theta,omega,curso:x,cursoComandado:cmd,velocidadePuncao:v,forca:force,pressao:m.tipo==='hidraulica'?force/area:0,vazao:m.tipo==='hidraulica'?area*v:0,torque,potenciaMecanica:mechanical,potenciaEntrada:mechanical>0?mechanical/m.eficiencia:0,energiaElastica:elastic,energiaPlastica:plasticWork,deformacao:compression,deformacaoPermanente:plastic,alturaAtual:m.alturaPeca-compression,pecaPresente:has,parada:freeze,limitada:limit<m.curso&&cmd>=limit,falha:fault};}
const core={modelo,simular,perfil};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02PrensasV1)return;
function criar(o={}){const m=modelo(o),hyd=m.tipo==='hidraulica',g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x7da58d,steel:0xb8ccd0,dark:0x3c5148,amber:0xd2a66b,cream:0xe3d2af,blue:0x84afc2,red:0xc67c67};g.name='M02.076 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.62,metalness:.23}),q=new T.Mesh(geo,mat);q.position.set(...xyz);q.castShadow=q.receiveShadow=true;q.userData.base=mat.color.clone();p.add(q);geos.add(geo);mats.add(mat);return q;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,40),c,xyz),V=a=>new T.Vector3(...a),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);function rod(q,a,b){const d=V(b).sub(V(a));q.position.copy(V(a).addScaledVector(d,.5));q.scale.y=Math.max(1e-9,d.length());q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());}
const bed=.12,dieY=bed+.022,home=dieY+m.alturaPeca+m.folga,r=m.curso/2,shaft=home-r+m.biela+.08,top=hyd?home+m.curso+.24:shaft+.13,wide=Math.max(.38,m.ladoPeca*3),zdepth=.27;
const base=part('base',[0,-.05,0]);box(base,[wide+.13,.10,zdepth+.12],C.green,[0,.05,0]);box(base,[wide,.022,zdepth],C.steel,[0,bed-.011,0]);const frame=part('estrutura',[0,0,-.08]);for(const x of [-wide/2,wide/2])box(frame,[.055,top,.065],C.green,[x,top/2,-.055]);box(frame,[wide+.055,.065,.16],C.green,[0,top,-.025]);const guides=part('guias',[.06,0,0]);for(const x of [-wide*.32,wide*.32])cyl(guides,.014,home+.07-dieY,C.steel,[x,(home+.07+dieY)/2,0]);const die=part('matriz',[0,-.025,.025]);box(die,[m.ladoPeca*2,.022,m.ladoPeca*2],C.dark,[0,bed+.011,0]);const ram=part('puncao',[0,0,.07]);const punchWidth=Math.min(wide*.88,m.ladoPeca*2.6);box(ram,[punchWidth,.025,punchWidth],C.steel,[0,.0125,0]);box(ram,[punchWidth,.055,.10],C.green,[0,.0525,0]);const stock=part('peca',[.03,0,.07]);const material=box(stock,[m.ladoPeca,m.alturaPeca,m.ladoPeca],C.cream);const guard=part('protecao',[0,.03,.12],true);box(guard,[wide,.19,.009],C.blue,[0,dieY+.14,-.115]);const panel=part('painel',[.07,.015,.02]);box(panel,[.075,.11,.045],C.green,[wide/2+.065,home+.03,.02]);box(panel,[.045,.024,.005],C.dark,[wide/2+.065,home+.055,.045]);cyl(panel,.013,.009,C.red,[wide/2+.065,home+.005,.05]).rotation.x=PI/2;
let piston,link,crank,shaftRolling;if(hyd){const cylinder=part('cilindro',[0,.08,-.04]);cyl(cylinder,m.diametro*.65,.18,C.green,[0,home+m.curso+.10,0]);for(const y of [home+m.curso+.02,home+m.curso+.18])cyl(cylinder,m.diametro*.76,.018,C.steel,[0,y,0]);const p=part('haste',[0,.025,.04]);piston=cyl(p,m.diametro*.22,1,C.steel);const pump=part('bomba',[.09,0,0]);box(pump,[.11,.095,.13],C.green,[wide/2+.08,.08,-.08]);cyl(pump,.035,.08,C.steel,[wide/2+.08,.16,-.08]);const tube=part('linhaHidraulica',[.05,.03,-.05]);const pts=[[wide/2+.08,.2,-.08],[wide/2+.08,top+.045,-.08],[0,top+.045,-.08],[0,home+m.curso+.17,-.08]];for(let i=1;i<pts.length;i++)rod(cyl(tube,.008,1,C.amber),pts[i-1],pts[i]);}else{const fly=part('volante',[.09,.025,.06]);shaftRolling=cyl(fly,r*1.28,.045,C.amber);shaftRolling.rotation.x=PI/2;for(let i=0;i<6;i++){const a=i*PI/3;box(fly,[.009,.019,.049],C.dark,[r*Math.cos(a),r*Math.sin(a),0]).rotation.z=a-PI/2;}crank=part('manivela',[.05,.03,.045]);box(crank,[.035,r,.035],C.steel,[0,r/2,0]);cyl(crank,.018,.05,C.amber,[0,r,0]).rotation.x=PI/2;const p=part('biela',[0,.04,.05]);link=cyl(p,.022,1,C.steel);const motor=part('motor',[.08,.03,-.06]);cyl(motor,.055,.10,C.green,[wide*.32,shaft,-.068]).rotation.x=PI/2;}
const pontos={centro:[0,top*.52,0],camera:[.8,top*.85,1],base:[0,0,0],matriz:[0,dieY,0],puncao:[0,home,0]},portas={base:{tipo:'fixacao',normal:[0,-1,0]},matriz:{tipo:'material',normal:[0,1,0]}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar),y=home-s.curso;for(const [id,p] of Object.entries(pecas)){p.position.set(0,0,0);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);if(view==='isolado'&&!iso.size)p.visible=['puncao','matriz','peca','haste','biela','manivela'].includes(id);p.traverse(q=>{if(!q.isMesh)return;q.material.color.copy(q.userData.base);if(hi.has(id))q.material.color.lerp(new T.Color(C.red),.55);q.material.opacity=view==='transparente'&&meta[id].cover?.22:1;q.material.transparent=q.material.opacity<1;q.material.depthWrite=!q.material.transparent;});}ram.position.y=y;const k=Math.sqrt(m.alturaPeca/s.alturaAtual);material.scale.set(k,s.alturaAtual/m.alturaPeca,k);material.position.y=dieY+s.alturaAtual/2;stock.visible=stock.visible&&s.pecaPresente;if(hyd)rod(piston,[0,y+.075,0],[0,home+m.curso+.1,0]);else{const theta=s.angulo,pin=[-r*Math.sin(theta),shaft+r*Math.cos(theta),0];pecas.volante.position.set(0,shaft,-.04);pecas.volante.rotation.z=theta;crank.position.set(0,shaft,0);crank.rotation.z=theta;rod(link,pin,[0,y+.08,0]);}pontos.puncao=[0,y,0];for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02PrensasV1={...core,versao:'1.0.0',criar,criarHidraulica:o=>criar({...o,tipo:'hidraulica'}),criarMecanica:o=>criar({...o,tipo:'mecanica'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02PrensasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02PrensasV1",false);
