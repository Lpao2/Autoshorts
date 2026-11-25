;(function(){if(Object.hasOwn(K,"MPM02DirecaoV1")||Object.hasOwn(window,"MPM02DirecaoV1"))throw Error("Expanded namespace occupied: "+"MPM02DirecaoV1");})();
(function(root){'use strict';
const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),types=['manual','assistida'],faults=['normal','assistenciaFalha','cremalheiraTravada','terminalSolto'];
function num(x,d,a,b,n){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){const L=num(o.entreEixos,2.6,1.8,4,'entreEixos'),W=num(o.bitola,1.5,1.1,2,'bitola'),lim=num(o.estercoMax,32,10,38,'estercoMax')*PI/180,r=num(o.raioPinhao,.018,.008,.03,'raioPinhao'),lever=num(o.braco,.12,.09,.2,'braco');return {tipo:pick(o.tipo,'manual',types,'tipo'),escala:num(o.escala,1,.01,50,'escala'),L,W,lim,r,lever,reducao:num(o.reducaoColuna,1.5,1,4,'reducaoColuna'),eta:num(o.eficiencia,.92,.5,1,'eficiencia'),assist:num(o.assistencia,.75,0,.95,'assistencia'),raioRoda:num(o.raioRoda,.30,.22,.4,'raioRoda')};}
function ackermann(delta,L,W){if(delta===0)return {esquerda:0,direita:0,raio:null};const sign=Math.sign(delta),R=L/Math.tan(Math.abs(delta)),inner=Math.atan2(L,R-W/2),outer=Math.atan2(L,R+W/2);return {esquerda:sign*(sign>0?outer:inner),direita:sign*(sign>0?inner:outer),raio:sign*R};}
function simular(t,f={},m=modelo()){t=num(t,0,0,1e6,'tempo');const rate=num(f.velocidade,1,0,10,'velocidade'),dir=pick(f.direcao,1,[-1,1],'direcao'),falha=pick(f.falha,'normal',faults,'falha'),amp=num(f.amplitude,360,0,1080,'amplitude')*PI/180,period=num(f.periodo,8,.2,100,'periodo'),phase=num(f.fase,0,-2*PI,2*PI,'fase'),raw=f.anguloVolante===undefined?amp*Math.sin(dir*t*rate*2*PI/period+phase):num(f.anguloVolante,0,-7200,7200,'anguloVolante')*PI/180,maxRack=m.lever*Math.tan(m.lim),request=raw/m.reducao*m.r,rack=falha==='cremalheiraTravada'?0:clamp(request,-maxRack,maxRack),pinion=rack/m.r,volante=pinion*m.reducao,delta=Math.atan(rack/m.lever),a=ackermann(delta,m.L,m.W),solto=falha==='terminalSolto',valid=!solto,vel=num(f.velVeiculo,5,-40,40,'velVeiculo'),force=num(f.forcaRack,800,0,10000,'forcaRack'),assist=m.tipo==='assistida'&&falha!=='assistenciaFalha'?m.assist:0,drive=force*(1-assist),assistForce=force*assist,yaw=valid?vel*Math.tan(delta)/m.L:null,turn=a.raio,rs=valid?turn:null;
const wheelSpeed=(x,z)=>turn===null?vel:vel*Math.hypot(turn-x,z)/Math.abs(turn);
return {t,tipo:m.tipo,falha,comandoVolante:raw,anguloVolante:volante,anguloPinhao:pinion,cursoRack:rack,cursoMax:maxRack,limite:Math.abs(request)>maxRack,delta,esquerda:a.esquerda,direita:solto?0:a.direita,ackermannValido:valid,raio:rs,guinada:yaw,velVeiculo:vel,velRodas:valid?[wheelSpeed(-m.W/2,m.L),wheelSpeed(m.W/2,m.L),wheelSpeed(-m.W/2,0),wheelSpeed(m.W/2,0)]:null,forcaRack:force,forcaAssistencia:assistForce,forcaManual:drive,torqueVolante:drive*m.r/(m.reducao*m.eta),assistenciaAtiva:assist>0,anguloRolagem:valid?vel*t*rate*dir/m.raioRoda:0};}
const core={modelo,ackermann,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02DirecaoV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),pontos={centro:[0,.38,0],camera:[2,2,3],coluna:[0,0,0],rodaE:[0,0,0],rodaD:[0,0,0]},portas={coluna:{parte:'volante',normal:[0,1,0],tipo:'mecanica'},rodaE:{parte:'rodaE',normal:[-1,0,0],tipo:'mecanica'},rodaD:{parte:'rodaD',normal:[1,0,0],tipo:'mecanica'}};let last,disposed=false;g.name='M02.067 '+d.tipo;g.scale.setScalar(d.escala);const C={green:0x769d85,steel:0xb9ccd0,dark:0x394f49,bronze:0xcba36d,rubber:0x35443f,red:0xc47d65},V=a=>new T.Vector3(...a),up=new T.Vector3(0,1,0),Y=d.raioRoda;
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={ex,cover};g.add(p);return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.25}),a=new T.Mesh(geo,mat);a.position.set(...xyz);a.userData.base=mat.color.clone();a.castShadow=a.receiveShadow=true;p.add(a);geos.add(geo);mats.add(mat);return a;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,xyz),ball=(p,r,c,xyz)=>mesh(p,new T.SphereGeometry(r,16,12),c,xyz);
function rod(id,r,c,ex){const p=part(id,ex);cyl(p,r,1,c,[0,.5,0]);return p;}function place(p,a,b){const v=V(b).sub(V(a));p.position.set(...a);p.quaternion.setFromUnitVectors(up,v.clone().normalize());p.scale.set(1,v.length(),1);}function set(p,a){p.position.set(...a);p.rotation.set(0,0,0);p.scale.set(1,1,1);}
const frame=part('chassi',[0,.35,-.2],true);box(frame,[d.W*.70,.075,.18],C.green,[0,0,0]);for(const x of [-d.W*.27,d.W*.27])box(frame,[.08,.08,.75],C.green,[x,0,-.23]);const cover=part('carcaca',[0,.2,-.15],true);const cv=cyl(cover,.065,d.W*.70,C.green,[0,0,0]);cv.rotation.z=PI/2;
const rack=part('cremalheira',[0,.22,.15]);box(rack,[d.W*.76,.036,.045],C.steel,[0,0,0]);for(let i=-12;i<=12;i++)box(rack,[.012,.036,.012],C.bronze,[i*.018,0,.027]);
const pin=part('pinhao',[0,.18,.24]);cyl(pin,d.r,.045,C.bronze,[0,0,0]);for(let j=0;j<12;j++){const a=j*PI/6,q=box(pin,[.007,.043,.01],C.bronze,[Math.cos(a)*(d.r+.003),0,Math.sin(a)*(d.r+.003)]);q.rotation.y=-a;}
const column=rod('coluna',.019,C.steel,[.14,.1,.1]);const steering=part('volante',[0,.35,.05]);const ring=mesh(steering,new T.TorusGeometry(.155,.024,12,48),C.dark);ring.rotation.x=PI/2;cyl(steering,.044,.045,C.steel,[0,0,0]);for(let j=0;j<3;j++){const a=j*2*PI/3,q=box(steering,[.031,.021,.14],C.green,[Math.sin(a)*.07,0,Math.cos(a)*.07]);q.rotation.y=a;}
const ends=[];for(const [id,sign] of [['E',-1],['D',1]]){const w=part('roda'+id,[sign*.25,0,.18]),roll=new T.Group();w.add(roll);const tire=mesh(roll,new T.TorusGeometry(Y*.76,Y*.24,16,56),C.rubber);tire.rotation.y=PI/2;const rim=cyl(roll,Y*.55,Y*.30,C.steel,[0,0,0]);rim.rotation.z=PI/2;for(let j=0;j<5;j++){const q=new T.Group();q.rotation.x=j*2*PI/5;roll.add(q);box(q,[Y*.32,Y*.12,Y*.47],C.bronze,[0,0,Y*.23]);}const kn=part('manga'+id,[sign*.12,.09,0]);box(kn,[.06,.13,.06],C.steel,[0,0,0]);box(kn,[.035,.035,.15],C.green,[0,0,-.07]);ball(kn,.027,C.bronze,[0,0,-.14]);const tie=rod('barra'+id,.018,C.steel,[sign*.1,.15,-.12]);const terminal=part('terminal'+id,[sign*.09,.14,0]);ball(terminal,.03,C.bronze,[0,0,0]);ends.push({id,sign,w,roll,kn,tie,terminal});}
let motor;if(d.tipo==='assistida'){motor=part('motorAssistencia',[0,.18,-.16]);const a=cyl(motor,.065,.19,C.green,[0,0,0]);a.rotation.z=PI/2;box(motor,[.09,.09,.09],C.dark,[.13,0,0]);}
const asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);set(frame,[0,Y+.11,-.12]);set(cover,[0,Y,-.23]);set(rack,[s.cursoRack,Y,-.23]);set(pin,[0,Y,-.23+.033+d.r]);pin.rotation.y=-s.anguloPinhao;const top=[0,Y+.59,-.50],base=[0,Y,-.23+.033+d.r];place(column,base,top);set(steering,top);steering.quaternion.setFromUnitVectors(up,V(top).sub(V(base)).normalize());steering.rotateY(s.anguloVolante);if(motor)set(motor,[.27,Y+.10,-.23]);for(const e of ends){const a=e.sign<0?s.esquerda:s.direita,x=e.sign*d.W/2,center=[x,Y,0],end=[x-.14*Math.sin(a),Y,-.14*Math.cos(a)],joint=[s.cursoRack+e.sign*d.W*.38,Y,-.23];set(e.w,center);e.w.rotation.y=a;e.roll.rotation.x=s.anguloRolagem;set(e.kn,center);e.kn.rotation.y=a;set(e.terminal,end);const actual=s.falha==='terminalSolto'&&e.sign>0?[end[0]-.07,end[1]-.07,end[2]-.03]:end;place(e.tie,joint,actual);}
if(view==='isolado'&&!iso.size)['cremalheira','pinhao','barraE','barraD'].forEach(x=>iso.add(x));for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.addScaledVector(V(a.ex),ex);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);p.traverse(z=>{if(!z.isMesh)return;const mat=z.material;mat.color.copy(z.userData.base);if(hi.has(id)||f.marcadores===true&&((s.falha==='terminalSolto'&&id==='terminalD')||(s.falha==='assistenciaFalha'&&id==='motorAssistencia')||(s.falha==='cremalheiraTravada'&&id==='cremalheira')))mat.color.lerp(new T.Color(C.red),.65);mat.opacity=view==='transparente'&&a.cover?.18:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]]){const v=f[key]?.[id];if(v!==undefined){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?V(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02DirecaoV1={...core,versao:'1.0.0',criar,criarManual:o=>criar({...o,tipo:'manual'}),criarAssistida:o=>criar({...o,tipo:'assistida'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02DirecaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02DirecaoV1",false);
