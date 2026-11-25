;(function(){if(Object.hasOwn(K,"MPM02SuspensaoV1")||Object.hasOwn(window,"MPM02SuspensaoV1"))throw Error("Expanded namespace occupied: "+"MPM02SuspensaoV1");})();
(function(root){'use strict';const PI=Math.PI,types=['macpherson','duploA'],faults=['normal','amortecedorFalho','molaDanificada','pneuMurcho','travado'];
function num(x,d,a,b,n){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}function pick(x,d,a,n){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){return {tipo:pick(o.tipo,'macpherson',types,'tipo'),escala:num(o.escala,2,.01,100,'escala'),ms:num(o.massaSuspensa,300,100,800,'massaSuspensa'),mu:num(o.massaNaoSuspensa,40,15,100,'massaNaoSuspensa'),k:num(o.rigidez,18000,5000,60000,'rigidez'),c:num(o.amortecimento,1500,0,5000,'amortecimento'),kt:num(o.rigidezPneu,180000,50000,300000,'rigidezPneu')};}
function pista(t,h,d){if(t<=0||t>=d)return [0,0];return [h*(1-Math.cos(2*PI*t/d))/2,h*PI/d*Math.sin(2*PI*t/d)];}
function simular(t,f={},m=modelo()){t=num(t,0,0,90,'tempo');const velocidade=num(f.velocidade,1,0,5,'velocidade'),direcao=pick(f.direcao,1,[-1,1],'direcao'),dur=num(f.duracao,.6,.15,3,'duracao'),h=num(f.altura,.06,-.08,.08,'altura'),falha=pick(f.falha,'normal',faults,'falha'),k=m.k*(falha==='molaDanificada'?.35:1),c=m.c*(falha==='amortecedorFalho'?.12:1),kt=m.kt*(falha==='pneuMurcho'?.4:1),locked=falha==='travado',end=Math.min(12,t*velocidade),dt=.004;let y=[0,0,0,0,0,0];
function deriv(s,z){const [x,v,u,w]=z,[road,rv]=pista(s,h,dur),fs=k*(x-u)+c*(v-w),ft=kt*(road-u),input=ft*rv,diss=c*(v-w)**2;if(locked){const a=ft/(m.ms+m.mu);return [v,a,v,a,input,0];}return [v,-fs/m.ms,w,(fs+ft)/m.mu,input,diss];}
const add=(z,a,s)=>z.map((v,i)=>v+a[i]*s);let now=0;while(now<end-1e-12){const step=Math.min(dt,end-now),a=deriv(now,y),b=deriv(now+step/2,add(y,a,step/2)),c1=deriv(now+step/2,add(y,b,step/2)),d=deriv(now+step,add(y,c1,step));y=y.map((v,i)=>v+step*(a[i]+2*b[i]+2*c1[i]+d[i])/6);now+=step;}
const [x,v,u,w,win,wd]=y,[road,rv]=pista(end,h,dur),der=deriv(end,y),energy=.5*(m.ms*v*v+m.mu*w*w+(locked?0:k*(x-u)**2)+kt*(u-road)**2),normal=(m.ms+m.mu)*9.81+kt*(road-u);return {t,tempoFisico:end,limiteTempo:t*velocidade>12,tipo:m.tipo,falha,alturaPista:road,velocidadePista:rv,carroceria:x,roda:u,velCarroceria:v,velRoda:w,aceleracao:der[1],curso:u-x,forcaMola:locked?null:k*(u-x),forcaAmortecedor:locked?null:c*(w-v),forcaNormal:normal,contatoValido:normal>=0,energia:energy,trabalhoPista:win,energiaDissipada:wd,residuoEnergia:win-wd-energy,anguloRoda:direcao*end*2,rigidez:k,amortecimento:c,rigidezPneu:kt};}
const core={modelo,simular,pista};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02SuspensaoV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={chassi:{parte:'chassi',normal:[0,1,0],tipo:'mecanica'},roda:{parte:'roda',normal:[0,0,1],tipo:'mecanica'}},pontos={centro:[0,.48,0],camera:[1.4,1.1,2],chassi:[0,0,0],roda:[0,0,0]};let last,disposed=false;g.name='M02.066 '+d.tipo;g.scale.setScalar(d.escala);const C={green:0x739a83,steel:0xb6cbd1,dark:0x394d48,bronze:0xc9a36e,rubber:0x35433f,red:0xc47d65},V=a=>new T.Vector3(...a),up=new T.Vector3(0,1,0);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={ex,cover};g.add(p);return p;}function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.55,metalness:.25});const a=new T.Mesh(geo,mat);a.position.set(...xyz);a.userData.base=mat.color.clone();a.castShadow=a.receiveShadow=true;p.add(a);geos.add(geo);mats.add(mat);return a;}const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,xyz),ball=(p,r,c,xyz)=>mesh(p,new T.SphereGeometry(r,16,12),c,xyz);
function link(id,r,c,ex){const p=part(id,ex);cyl(p,r,1,c,[0,.5,0]);return p;}function place(p,a,b){const v=V(b).sub(V(a));p.position.set(...a);p.quaternion.setFromUnitVectors(up,v.clone().normalize());p.scale.set(1,v.length(),1);}function set(p,a){p.position.set(...a);p.rotation.set(0,0,0);p.scale.set(1,1,1);}
const chassis=part('chassi',[-.2,.16,0],true);box(chassis,[.75,.09,.48],C.green,[-.28,0,0]);box(chassis,[.12,.45,.24],C.green,[-.52,-.19,0]);const road=part('pista');box(road,[1.5,.05,.75],0x8a9b91,[0,-.025,0]);const wheel=part('roda',[.22,0,.24]);const tire=mesh(wheel,new T.TorusGeometry(.235,.075,20,56),C.rubber);const rim=cyl(wheel,.15,.16,C.steel,[0,0,0]);rim.rotation.x=PI/2;for(let i=0;i<6;i++){const q=new T.Group();q.rotation.z=i*PI/3;wheel.add(q);box(q,[.025,.13,.16],C.bronze,[0,.068,0]);}const hub=part('mangaEixo',[.12,0,.1]);box(hub,[.075,.24,.075],C.steel,[0,0,0]);const knuckle=ball(hub,.045,C.bronze,[0,-.12,0]);
const arms=[link('bracoInferior',.024,C.green,[-.1,-.12,-.16]),link('bracoInferior2',.024,C.green,[-.1,-.12,.16])];if(d.tipo==='duploA'){arms.push(link('bracoSuperior',.021,C.green,[-.1,.12,-.16]),link('bracoSuperior2',.021,C.green,[-.1,.12,.16]));}
const damper=link('amortecedor',.043,C.dark,[.12,.14,-.15]),rod=link('haste',.018,C.steel,[.15,.18,.14]);const spring=part('mola',[.2,.2,.16]);const pts=Array.from({length:361},(_,i)=>{const a=i/360*12*PI;return new T.Vector3(.075*Math.cos(a),i/360,.075*Math.sin(a));});mesh(spring,new T.TubeGeometry(new T.CatmullRomCurve3(pts),360,.013,8,false),C.bronze);const mount=part('coxim',[0,.18,0]);cyl(mount,.075,.045,C.dark,[0,0,0]);
const asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),body=clamp(s.carroceria,-.17,.17),wheelY=clamp(s.roda,-.17,.17),relative=clamp(wheelY-body,-.24,.24),x=-.49+Math.sqrt(.49**2-relative**2),wy=.31+body+relative;set(chassis,[-.07,.83+body,0]);set(road,[0,s.alturaPista,0]);set(wheel,[x,wy,.12]);wheel.rotation.z=s.anguloRoda;set(hub,[x,wy,0]);const lower=[x,wy-.12,0],upper=[x,wy+.12,0],top=[-.27,.78+body,0],bottom=d.tipo==='duploA'?[-.21,.19+body+relative*.57,0]:upper;place(arms[0],[-.49,.19+body,-.14],lower);place(arms[1],[-.49,.19+body,.14],lower);if(arms.length===4){place(arms[2],[-.49,.43+body,-.14],upper);place(arms[3],[-.49,.43+body,.14],upper);}const mid=V(bottom).lerp(V(top),.58).toArray();place(damper,bottom,mid);place(rod,mid,top);place(spring,V(bottom).lerp(V(top),.08).toArray(),V(bottom).lerp(V(top),.90).toArray());set(mount,top);if(view==='isolado'&&!iso.size)['mola','amortecedor','haste','coxim'].forEach(x=>iso.add(x));for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.addScaledVector(V(a.ex),ex);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);p.traverse(z=>{if(!z.isMesh)return;const mat=z.material;mat.color.copy(z.userData.base);if(hi.has(id)||f.marcadores===true&&((s.falha==='amortecedorFalho'&&id==='amortecedor')||(s.falha==='molaDanificada'&&id==='mola')))mat.color.lerp(new T.Color(0xf3b77e),.65);mat.opacity=view==='transparente'&&a.cover?.18:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]]){const v=f[key]?.[id];if(v!==undefined){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}}}last={...s,limiteVisual:body!==s.carroceria||wheelY!==s.roda||relative!==wheelY-body};return last;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?V(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02SuspensaoV1={...core,versao:'1.0.0',criar,criarMacpherson:o=>criar({...o,tipo:'macpherson'}),criarDuploA:o=>criar({...o,tipo:'duploA'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02SuspensaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02SuspensaoV1",false);
