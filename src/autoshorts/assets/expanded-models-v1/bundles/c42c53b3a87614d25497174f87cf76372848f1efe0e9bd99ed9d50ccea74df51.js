;(function(){if(Object.hasOwn(K,"MPM02CambioV1")||Object.hasOwn(window,"MPM02CambioV1"))throw Error("Expanded namespace occupied: "+"MPM02CambioV1");})();
(function(root){'use strict';const PI=Math.PI,TAU=2*PI;
const types=['cinco','tres'],faults=['normal','luvaAberta','eixoTravado','denteDanificado'];
function num(v,d,a,b,n){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n);return v;}
function pick(v,d,a,n){v=v===undefined?d:v;if(!a.includes(v))throw RangeError(n);return v;}
function modelo(o={}){const tipo=pick(o.tipo,'cinco',types,'tipo'),m=num(o.modulo,.003,.001,.01,'modulo'),z=tipo==='cinco'?[[15,45],[20,40],[25,35],[30,30],[34,26],[18,30]]:[[15,45],[25,35],[34,26],[18,30]],names=tipo==='cinco'?['1','2','3','4','5','R']:['1','2','3','R'];return {tipo,escala:num(o.escala,8,.01,100,'escala'),modulo:m,distancia:30*m,passo:18*m,eficiencia:num(o.eficiencia,.96,.1,1,'eficiencia'),pares:z.map((a,i)=>({id:names[i],za:a[0],zb:a[1],zi:names[i]==='R'?18:0,x:(i-(z.length-1)/2)*18*m,relacao:(names[i]==='R'?1:-1)*a[0]/a[1]})),marchas:['N',...names]};}
function simular(t,f={},d=modelo()){t=num(t,0,-1e6,1e6,'tempo');const marcha=pick(f.marcha,'1',d.marchas,'marcha'),falha=pick(f.falha,'normal',faults,'falha'),rpm=num(f.rpm,1500,0,10000,'rpm'),dir=pick(f.direcao,1,[-1,1],'direcao'),torque=num(f.torque,40,0,500,'torque'),vel=num(f.velocidadeVisual,.02,0,20,'velocidadeVisual'),pair=d.pares.find(p=>p.id===marcha),locked=falha==='eixoTravado',engaged=!!pair&&falha!=='luvaAberta'&&!locked,eta=engaged?d.eficiencia**(marcha==='R'?2:1)*(falha==='denteDanificado'?.65:1):0,wi=locked?0:dir*rpm*TAU/60,ratio=engaged?pair.relacao:0,wo=wi*ratio,ti=engaged?dir*torque:0,to=engaged?ti*eta/ratio:0,pin=ti*wi,pout=to*wo,theta=wi*t*vel,thOut=wo*t*vel;
return {t,tipo:d.tipo,marcha,falha,engatada:engaged,relacao:ratio,reducao:engaged?1/Math.abs(ratio):null,rpmEntrada:wi*60/TAU,rpmSaida:wo*60/TAU,torqueEntrada:ti,torqueSaida:to,potenciaEntrada:pin,potenciaSaida:pout,perdas:pin-pout,eficiencia:eta,thetaEntrada:theta,thetaSaida:thOut,engrenagens:d.pares.map(p=>({id:p.id,entrada:theta,saida:theta*p.relacao,intermediaria:p.zi?-theta*p.za/p.zi:0})),luvas:d.pares.filter((p,i)=>i%2===0).map((p,i)=>{const q=d.pares[i*2+1];return engaged?(marcha===p.id?-1:marcha===q.id?1:0):0;})};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02CambioV1)return;
function criar(o={}){const d=modelo(o),m=d.modulo,g=new T.Group(),pecas={},meta={},pontos={centro:[0,35*m,0],camera:[140*m,110*m,180*m]},portas={},geos=new Set(),mats=new Set();let last,disposed=false;g.name='M02.065 '+d.tipo;g.scale.setScalar(d.escala);const C={green:0x779d86,steel:0xb9cdd0,dark:0x415e54,brass:0xc69b65,base:0x567b67,red:0xc67d65},vec=a=>new T.Vector3(...a),zA=-d.distancia/2,zB=d.distancia/2,y=35*m,half=d.pares.length*d.passo/2,span=half+10*m;
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={base,ex,cover};g.add(p);return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.52,metalness:.28});const a=new T.Mesh(geo,mat);a.position.set(...pos);a.userData.base=mat.color.clone();a.castShadow=a.receiveShadow=true;p.add(a);geos.add(geo);mats.add(mat);return a;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos);function cyl(p,r,h,c,pos,r2=r){const a=mesh(p,new T.CylinderGeometry(r,r2,h,40),c,pos);a.rotation.z=-PI/2;return a;}
const base=part('base',[0,0,0],[0,-15*m,0]);box(base,[2*span,3*m,87*m],C.base,[0,0,0]);const rear=part('carcacaTraseira',[0,y,-43*m],[0,0,-28*m],true);box(rear,[2*span,65*m,3*m],C.green,[0,0,0]);const cover=part('carcacaFrontal',[0,y,43*m],[0,0,45*m],true);box(cover,[2*span,65*m,3*m],C.green,[0,0,0]);const top=part('tampa',[0,69*m,0],[0,34*m,0],true);box(top,[2*span,3*m,87*m],C.green,[0,0,0]);
for(const [id,z] of [['Entrada',zA],['Saida',zB]]){const p=part('eixo'+id,[0,y,z],[0,0,id==='Entrada'?-14*m:14*m]);cyl(p,4*m,2*(span+8*m),C.steel,[0,0,0]);box(p,[2*(span+8*m),m,m],C.dark,[0,4*m,0]);for(const side of [-1,1]){const b=part('mancal'+id+(side<0?'L':'R'),[side*span,y,z],[side*18*m,0,0]);const ring=mesh(b,new T.TorusGeometry(6*m,2*m,12,36),C.steel);ring.rotation.y=PI/2;box(b,[4*m,18*m,18*m],C.green,[0,-12*m,0]);}const key=id.toLowerCase();pontos[key]=[(id==='Entrada'?-1:1)*(span+8*m),0,0];portas[key]={parte:'eixo'+id,normal:[id==='Entrada'?-1:1,0,0],tipo:'mecanica'};}
function gear(id,z,n,x,yy=y,color=C.brass){const p=part(id,[x,yy,z],[0,(id.startsWith('entrada')?1:-1)*18*m, id.startsWith('entrada')?-15*m:15*m]);const r=n*m/2;cyl(p,r-1.05*m,6*m,color,[0,0,0]);cyl(p,5.8*m,8*m,C.steel,[0,0,0]);for(let j=0;j<n;j++){const h=new T.Group();h.rotation.x=j*TAU/n;p.add(h);box(h,[6*m,2.0*m,1.3*m],color,[0,r-.03*m,0]);}if(id.startsWith('saida')){for(let j=0;j<8;j++){const h=new T.Group();h.rotation.x=j*TAU/8;p.add(h);box(h,[2*m,1.5*m,1.4*m],C.steel,[d.pares.findIndex(q=>q.id===id.slice(5))%2===0?4*m:-4*m,6*m,0]);}}return p;}
for(const p of d.pares){gear('entrada'+p.id,zA,p.za,p.x,y,C.steel);gear('saida'+p.id,zB,p.zb,p.x,y,C.brass);if(p.zi){const a=(p.za+p.zi)*m/2,b=(p.zb+p.zi)*m/2,D=d.distancia,u=(a*a-b*b+D*D)/(2*D),h=Math.sqrt(a*a-u*u);gear('intermediaria',zA+u,p.zi,p.x,y+h,C.red);const ax=part('eixoIntermediaria',[p.x,y+h,zA+u],[0,18*m,0]);cyl(ax,3*m,14*m,C.steel,[0,0,0]);}}
for(let i=0;i<d.pares.length;i+=2){const p=d.pares[i],q=d.pares[i+1],x=(p.x+q.x)/2,hub=part('cubo'+i/2,[x,y,zB],[0,-10*m,22*m]);cyl(hub,7*m,5*m,C.steel,[0,0,0]);const sleeve=part('luva'+i/2,[x,y,zB],[0,-13*m,27*m]);cyl(sleeve,8*m,4*m,C.green,[0,0,0]);for(let j=0;j<10;j++){const h=new T.Group();h.rotation.x=j*TAU/10;sleeve.add(h);box(h,[4*m,1.3*m,1.5*m],C.steel,[0,8*m,0]);}const fork=part('garfo'+i/2,[x,y,zB],[0,20*m,20*m]);const ring=mesh(fork,new T.TorusGeometry(10*m,1.2*m,10,32,PI),C.steel);ring.rotation.y=PI/2;ring.rotation.z=PI/2;box(fork,[3*m,12*m,3*m],C.steel,[0,13*m,0]);}
const seletor=part('seletor',[0,57*m,zB],[0,25*m,0]);cyl(seletor,2*m,2*half,C.steel,[0,0,0]);box(seletor,[4*m,19*m,4*m],C.green,[0,8*m,0]);const knob=mesh(seletor,new T.SphereGeometry(5*m,16,12),C.dark,[0,19*m,0]);
const asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),e=num(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);if(view==='isolado'&&!iso.size&&s.engatada){['eixoEntrada','eixoSaida','entrada'+s.marcha,'saida'+s.marcha,...(s.marcha==='R'?['intermediaria']:[])].forEach(x=>iso.add(x));}for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.base).addScaledVector(vec(a.ex),e);p.rotation.set(0,0,0);if(id==='eixoEntrada')p.rotation.x=s.thetaEntrada;else if(id==='eixoSaida'||id.startsWith('cubo')||id.startsWith('luva'))p.rotation.x=s.thetaSaida;const gear=s.engrenagens.find(q=>id==='entrada'+q.id||id==='saida'+q.id);if(gear)p.rotation.x=id.startsWith('entrada')?gear.entrada:gear.saida+PI/d.pares.find(q=>q.id===gear.id).zb;if(id==='intermediaria')p.rotation.x=s.engrenagens.at(-1).intermediaria+PI/18;if(id.startsWith('luva')||id.startsWith('garfo'))p.position.x+=s.luvas[Number(id.replace(/\D/g,''))]*5*m;if(id==='seletor')p.position.x=s.engatada?d.pares.find(q=>q.id===s.marcha).x*.3:0;p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);p.traverse(z=>{if(!z.isMesh)return;const mat=z.material;mat.color.copy(z.userData.base);if(hi.has(id)||(f.marcadores!==false&&s.engatada&&['entrada'+s.marcha,'saida'+s.marcha,...(s.marcha==='R'?['intermediaria']:[])].includes(id)))mat.color.lerp(new T.Color(0xf5d190),.6);mat.opacity=view==='transparente'&&a.cover?.18:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const q=f[key]?.[id];if(q!==undefined){if(!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite))throw RangeError(key);v.set(v.x+q[0],v.y+q[1],v.z+q[2]);}}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02CambioV1={...core,versao:'1.0.0',criar,criarCinco:o=>criar({...o,tipo:'cinco'}),criarTres:o=>criar({...o,tipo:'tres'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02CambioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CambioV1",false);
