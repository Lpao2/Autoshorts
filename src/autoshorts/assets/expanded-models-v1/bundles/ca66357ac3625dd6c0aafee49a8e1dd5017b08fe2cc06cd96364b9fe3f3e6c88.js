;(function(){if(Object.hasOwn(K,"MPM02PlantadeirasV1")||Object.hasOwn(window,"MPM02PlantadeirasV1"))throw Error("Expanded namespace occupied: "+"MPM02PlantadeirasV1");})();
/* M02.087 | SI, Y vertical | dosagem idealizada, não dimensionamento agronômico. */
(function(root){'use strict';
const TAU=2*Math.PI,types=['mecanica','pneumatica'],faults=['normal','falhaDosagem','duplaDosagem','patinagem','semSementes'],views=['montado','corte','transparente','isolado'],mod=(n,m)=>((n%m)+m)%m;
function num(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function en(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
function modelo(o={}){const m={tipo:en(o.tipo,'mecanica',types,'tipo'),linhas:num(o.linhas,3,1,6,'linhas'),entrelinhas:num(o.entrelinhas,.45,.25,.9,'entrelinhas'),espacamento:num(o.espacamento,.18,.05,.6,'espacamento'),profundidade:num(o.profundidade,.04,.01,.10,'profundidade'),furos:num(o.furos,12,6,24,'furos'),raioRoda:num(o.raioRoda,.22,.15,.35,'raioRoda'),massaSemente:num(o.massaSemente,.0003,.00001,.01,'massaSemente'),escala:num(o.escala,1,.001,100,'escala')};for(const k of ['linhas','furos'])if(!Number.isInteger(m[k]))throw RangeError(k);return m;}
function simular(t,f={},m=modelo()){
 for(const k of ['linhas','furos'])if(!Number.isInteger(m[k]))throw RangeError(k);
 const u=num(t,0,0,1e7,'tempo')*num(f.velocidade,1,0,1000,'velocidade'),v=num(f.velSolo,1.5,0,10,'velSolo'),esp=num(f.espacamento,m.espacamento,.05,.6,'espacamento'),depth=num(f.profundidade,m.profundidade,.01,.1,'profundidade'),tf=num(f.instanteFalha,8,0,1e10,'instanteFalha'),fault=en(f.falha,'normal',faults,'falha'),dir=en(f.direcao,1,[-1,1],'direcao'),active=u>=tf,pre=Math.min(u,tf),post=Math.max(0,u-tf),factor=fault==='patinagem'?.6:1,phase=(pre+post*factor)*v/esp,n=Math.floor(phase+1e-9),n0=Math.floor(pre*v/esp+1e-9),after=n-n0,quarters=Math.floor(n/4)-Math.floor(n0/4),miss=fault==='semSementes'?after:fault==='falhaDosagem'?quarters:0,extra=fault==='duplaDosagem'?quarters:0,placed=n-miss+extra,actualRate=v/esp*(active?factor:1),density=10000/(m.entrelinhas*esp)*(active?factor:1)*(active&&fault==='semSementes'?0:active&&fault==='falhaDosagem'?.75:active&&fault==='duplaDosagem'?1.25:1),events=[];
 for(let i=Math.max(1,n-39);i<=n;i++){const at=i<=n0?i*esp/(v||1):tf+(i*esp/(v||1)-tf)/factor,affected=i>n0,qty=affected&&fault==='semSementes'?0:affected&&fault==='falhaDosagem'&&i%4===0?0:affected&&fault==='duplaDosagem'&&i%4===0?2:1;events.push({indice:i,distancia:v*at,at,quantidade:qty});}
 return {tipo:m.tipo,tempo:u,velSolo:v,distancia:v*u,profundidade:depth,espacamentoNominal:esp,espacamentoMecanico:esp/(active?factor:1),falha:active?fault:'normal',eventosPorLinha:n,faltas:miss*m.linhas,duplas:extra*m.linhas,sementes:placed*m.linhas,massaSementes:placed*m.linhas*m.massaSemente,area:v*u*m.linhas*m.entrelinhas,populacaoEstimada:density,vazaoEventos:actualRate*m.linhas,anguloDisco:dir*phase*TAU/m.furos,anguloRoda:-dir*v*u/m.raioRoda,fase:mod(phase,1),direcaoVisual:dir,eventos:events};
}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02PlantadeirasV1)return;
function criar(o={}){const m=modelo(o);for(const k of ['linhas','furos'])if(!Number.isInteger(m[k]))throw RangeError(k);const g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),V=a=>new T.Vector3(...a),C={green:0x779d83,steel:0xb9cbd0,dark:0x3e5045,amber:0xd1aa70,soil:0xb28b62,seed:0xe2bb6d,blue:0x84b7cf};g.name='M02.087 '+m.tipo;g.scale.setScalar(m.escala);let disposed=false,last;const width=m.entrelinhas*(m.linhas-1)+.55;
 function part(id,pos=[0,0,0],cover=false){const p=new T.Group();p.position.set(...pos);p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={base:V(pos),cover,ex:V([((i%3)-1)*.23,(i%2?1:-1)*.22,((i%5)-2)*.15])};return p;}
 function mesh(p,h,c,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.78,opacity:op,transparent:op<1,depthWrite:op===1}),x=new T.Mesh(h,mat);x.position.set(...pos);x.userData.base=mat.color.clone();x.userData.op=op;p.add(x);geos.add(h);mats.add(mat);return x;}
 const box=(p,s,c,pos,op)=>mesh(p,new T.BoxGeometry(...s),c,pos,op),cyl=(p,r,h,c,pos,op)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,pos,op);function axle(p,r,h,c,pos){const x=cyl(p,r,h,c,pos);x.rotation.x=Math.PI/2;return x;}function bar(p,a,b,r,c){const A=V(a),B=V(b),d=B.clone().sub(A),x=cyl(p,r,d.length(),c,A.clone().add(B).multiplyScalar(.5).toArray());x.quaternion.setFromUnitVectors(V([0,1,0]),d.normalize());return x;}
 const soil=part('solo',[0,0,0],true);box(soil,[4,.23,width+.4],C.soil,[-.85,-.125,0]);const frame=part('chassi');box(frame,[.14,.12,width+.15],C.green,[.19,.53,0]);bar(frame,[.19,.53,-width*.35],[.85,.55,0],.035,C.green);bar(frame,[.19,.53,width*.35],[.85,.55,0],.035,C.green);
 const lines=[];for(let i=0;i<m.linhas;i++){const z=(i-(m.linhas-1)/2)*m.entrelinhas,hopper=part('reservatorio'+i,[.12,.93,z],true);mesh(hopper,new T.CylinderGeometry(.16,.09,.30,16),C.green);cyl(hopper,.17,.035,C.steel,[0,.16,0]);const grain=part('sementesReservatorio'+i,[.12,.98,z]);cyl(grain,.125,.08,C.seed,[0,0,0]);const housing=part('carcaca'+i,[.12,.65,z],true);axle(housing,.145,.12,C.green,[0,0,0]);const disk=part('discoDosador'+i,[.12,.65,z]),spin=new T.Group();disk.add(spin);axle(spin,.12,.025,C.steel,[0,0,0]);for(let j=0;j<m.furos;j++){const a=j*TAU/m.furos;axle(spin,.009,.029,C.dark,[.093*Math.cos(a),.093*Math.sin(a),0]);}const tube=part('tubo'+i,[0,0,z]);bar(tube,[.12,.54,0],[-.18,.10,0],.027,C.steel);const opener=part('sulcador'+i,[-.08,.12,z]);for(const s of [-1,1]){const d=axle(opener,.15,.025,C.steel,[0,0,s*.035]);d.rotation.y=s*.14;}const roller=part('roda'+i,[-.43,m.raioRoda,z]),wheel=new T.Group();roller.add(wheel);axle(wheel,m.raioRoda,.10,C.dark,[0,0,0]);axle(wheel,m.raioRoda*.57,.11,C.steel,[0,0,0]);box(wheel,[.028,m.raioRoda*1.1,.115],C.amber,[0,0,0]);const groove=part('sulco'+i,[0,0,z]);box(groove,[3.0,.012,.045],0x98704e,[-1.05,-.006,0]);const deposited=part('depositadas'+i,[0,0,z]),seeds=Array.from({length:80},()=>mesh(deposited,new T.SphereGeometry(.013,10,8),C.seed));const drop=part('sementeEmQueda'+i,[0,0,z]);const fall=mesh(drop,new T.SphereGeometry(.013,10,8),C.seed);lines.push({grain,spin,wheel,seeds,fall,opener,groove});}
 const drive=part(m.tipo==='pneumatica'?'ventilador':'transmissao',[.36,.73,0]),driveSpin=new T.Group();drive.add(driveSpin);axle(driveSpin,.085,.07,C.amber,[0,0,0]);for(let i=0;i<6;i++){const a=i*TAU/6;box(driveSpin,[.055,.014,.05],C.steel,[.04*Math.cos(a),.04*Math.sin(a),0]).rotation.z=a;}if(m.tipo==='pneumatica'){const hose=part('mangueiras');for(let i=0;i<m.linhas;i++){const z=(i-(m.linhas-1)/2)*m.entrelinhas;bar(hose,[.36,.73,0],[.36,.83,z],.018,C.dark);bar(hose,[.36,.83,z],[.12,.65,z],.018,C.dark);}}
 const pontos={centro:[-.25,.4,0],engate:[.85,.55,0],camera:[2,1.8,3],saida:[-.18,-m.profundidade,0]},portas={engate:{tipo:'mecanico',normal:[1,0,0]}};const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
 function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=en(f.vista,'montado',views,'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar);for(const [id,p] of Object.entries(pecas)){p.position.copy(meta[id].base).addScaledVector(meta[id].ex,ex);p.rotation.set(0,0,0);p.visible=!(view==='corte'&&meta[id].cover)&&(!iso.size||iso.has(id))&&!hide.has(id)&&!(view==='isolado'&&!iso.size&&!hi.has(id));p.traverse(x=>{if(x.isMesh){x.material.color.copy(x.userData.base);if(hi.has(id))x.material.color.lerp(new T.Color(C.amber),.65);x.material.opacity=view==='transparente'&&meta[id].cover?.18:x.userData.op;x.material.transparent=x.material.opacity<1;x.material.depthWrite=!x.material.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);val.set(val.x+a[0],val.y+a[1],val.z+a[2]);}}
 for(const line of lines){line.spin.rotation.z=s.anguloDisco;line.wheel.rotation.z=s.anguloRoda;line.grain.visible=line.grain.visible&&s.falha!=='semSementes';line.opener.position.y+=m.profundidade-s.profundidade;line.groove.visible=line.groove.visible&&view!=='corte';let j=0;for(const e of s.eventos){const x=-.18-s.direcaoVisual*(s.distancia-e.distancia);if(x< -2.85||x>1.1)continue;for(let k=0;k<e.quantidade;k++){const a=line.seeds[j++];a.visible=true;a.position.set(x,-s.profundidade,(k?1:-1)*.012);}}for(;j<line.seeds.length;j++)line.seeds[j].visible=false;const next=s.eventosPorLinha+1,omit=s.falha==='semSementes'||s.falha==='falhaDosagem'&&next%4===0;line.fall.visible=s.velSolo>0&&!omit;line.fall.position.set(.12-.30*s.fase,.54-(.54+s.profundidade)*s.fase,0);}driveSpin.rotation.z=s.anguloDisco*(m.tipo==='pneumatica'?8:1);last=s;return s;}
 function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02PlantadeirasV1={...core,versao:'1.0.0',criar,criarMecanica:o=>criar({...o,tipo:'mecanica'}),criarPneumatica:o=>criar({...o,tipo:'pneumatica'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02PlantadeirasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02PlantadeirasV1",false);
