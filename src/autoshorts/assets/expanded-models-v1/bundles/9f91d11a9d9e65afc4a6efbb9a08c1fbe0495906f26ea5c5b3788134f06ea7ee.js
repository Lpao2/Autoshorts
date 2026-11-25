;(function(){if(Object.hasOwn(K,"MPM02135SolarV1")||Object.hasOwn(window,"MPM02135SolarV1"))throw Error("Expanded namespace occupied: "+"MPM02135SolarV1");})();
(function(h,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else h.MPM02135SolarV1=a;})(globalThis,function(){'use strict';
const TAU=2*Math.PI, DEG=Math.PI/180, AU=149597870.7, DAY=86400, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mod=(x,n)=>((x%n)+n)%n;
// a: AU, e: eccentricidade, T: dias, raio: km, rot: dias siderais com sinal; valores arredondados, fases arbitrárias.
const planetas=Object.freeze([['mercurio',.387,.2056,87.969,2440,58.646,0xb5a99a],['venus',.723,.0068,224.701,6052,-243.025,0xd6ad72],['terra',1,.0167,365.256,6371,.99727,0x649bbd],['marte',1.524,.0934,686.98,3390,1.026,0xb96e50],['jupiter',5.203,.0489,4332.59,69911,.414,0xd2aa88],['saturno',9.537,.0565,10759.22,58232,.444,0xe1c891],['urano',19.191,.0463,30688.5,25362,-.718,0x91c9cf],['netuno',30.069,.0095,60182,24622,.671,0x668fc7]].map(([id,a,e,T,raio,rot,cor],i)=>Object.freeze({id,a,e,T,raio,rot,cor,fase:i*.91+0.3})));
const tipos=Object.freeze(['solar','kepler','eclipses']),falhas=Object.freeze(['nenhuma','orbita_circular','velocidade_uniforme','orbita_coplanar','sombra_oculta']);
const partes=Object.freeze({solar:Object.freeze(['sol',...planetas.map(p=>p.id),'orbitas','lua','aneis','eixos','base']),kepler:Object.freeze(['sol','planeta','orbita','focos','raio_vetor','areas','base']),eclipses:Object.freeze(['sol','terra','lua','orbita','sombra','raios','eixos','base'])});
const defaults=Object.freeze({diasPorSegundo:30,tempoBase:0,velocidade:1,direcao:1,excentricidade:.55,semieixo:1,periodo:365.256,faseLua:0,inclinacaoLua:5.145,noLua:0,distanciaLua:384400,gravidade:1,falha:'nenhuma',escalaVisual:'comprimida',mostrarOrbitas:true,mostrarEixos:false,corte:false,explodido:0,transparencia:0,destaque:'',isolamento:''});
function normalizar(c={}){const o={...defaults};for(const [k,a,b] of [['diasPorSegundo',0,3650],['tempoBase',-1e7,1e7],['velocidade',0,16],['excentricidade',0,.9],['semieixo',.2,3],['periodo',10,3000],['faseLua',0,360],['inclinacaoLua',0,20],['noLua',0,360],['distanciaLua',350000,410000],['gravidade',0,1],['explodido',0,1],['transparencia',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);for(const k of ['mostrarOrbitas','mostrarEixos','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])if(typeof c[k]==='string')o[k]=c[k];if(falhas.includes(c.falha))o.falha=c.falha;if(['comprimida','linear'].includes(c.escalaVisual))o.escalaVisual=c.escalaVisual;o.direcao=c.direcao===-1?-1:1;return o;}
function resolverKepler(M,e){if(!Number.isFinite(M)||!Number.isFinite(e)||e<0||e>=1)throw RangeError('órbita elíptica');M=mod(M+Math.PI,TAU)-Math.PI;let lo=-Math.PI,hi=Math.PI;for(let i=0;i<60;i++){const E=(lo+hi)/2;if(E-e*Math.sin(E)<M)lo=E;else hi=E;}return (lo+hi)/2;}
function orbita(a,e,T,dias,fase=0,uniforme=false){if(![a,e,T,dias,fase].every(Number.isFinite)||a<=0||T<=0||e<0||e>=1)throw RangeError('elementos orbitais');const M=mod(TAU*mod(dias,T)/T+fase,TAU),E=uniforme?M:resolverKepler(M,e),x=a*(Math.cos(E)-e),z=-a*Math.sqrt(1-e*e)*Math.sin(E),r=a*(1-e*Math.cos(E));return {M,E,x,z,r,velocidadeKmS:TAU*a*AU/(T*DAY)*(uniforme?Math.hypot(Math.sin(E),Math.sqrt(1-e*e)*Math.cos(E)):Math.sqrt(2*a/r-1)),areaVarrida:a*a*Math.sqrt(1-e*e)*(E-e*Math.sin(E))/2};}
function posLua(fase,inclinacao,d,no=0){const q=(fase-no)*DEG,i=inclinacao*DEG,n=no*DEG,x=-d*Math.cos(q),z=-d*Math.sin(q)*Math.cos(i);return [x*Math.cos(n)-z*Math.sin(n),d*Math.sin(q)*Math.sin(i),x*Math.sin(n)+z*Math.cos(n)];}
function eclipse(fase,inclinacao,d,no=0){const moon=posLua(fase,inclinacao,d,no),rs=695700,re=6371,rm=1737.4;const along=-moon[0],off=Math.hypot(moon[1],moon[2]);const sep=Math.acos(clamp(along/d,-1,1)),sunAng=Math.asin(rs/AU),moonAng=Math.asin(rm/d);let solar='nenhum';if(along>0&&sep<sunAng+moonAng)solar=sep<=Math.abs(sunAng-moonAng)?(moonAng>=sunAng?'total':'anular'):'parcial';const umbra=re-(-along)*(rs-re)/AU,penumbra=re+(-along)*(rs+re)/AU;let lunar='nenhum';if(along<0&&off<penumbra+rm)lunar=off+rm<=umbra?'total':off<umbra+rm?'parcial':'penumbral';return {moon,solar,lunar,separacaoGraus:sep/DEG,umbraKm:umbra,penumbraKm:penumbra};}
function calcularEstado(tipo,t=0,c={}){if(!tipos.includes(tipo)||!Number.isFinite(t))throw RangeError('tipo/tempo');c=normalizar(c);const dias=c.tempoBase+t*c.velocidade*c.direcao*c.diasPorSegundo,active=c.gravidade>0,uniforme=active&&c.falha==='velocidade_uniforme',ee=e=>active&&c.falha==='orbita_circular'?e*(1-c.gravidade):e;const corpos=planetas.map(p=>({...p,e:ee(p.e),...orbita(p.a,ee(p.e),p.T,dias,p.fase,uniforme),rotacao:TAU*mod(dias,p.rot<0?-p.rot:p.rot)/p.rot}));const e=ee(c.excentricidade),T=c.periodo*c.semieixo**1.5,kepler={a:c.semieixo,e,T,...orbita(c.semieixo,e,T,dias,0,uniforme)},fase=mod(c.faseLua+360*mod(dias,29.53059)/29.53059,360),inc=active&&c.falha==='orbita_coplanar'?c.inclinacaoLua*(1-c.gravidade):c.inclinacaoLua;return {tipo,dias,corpos,kepler,eclipse:{fase,inclinacao:inc,...eclipse(fase,inc,c.distanciaLua,c.noLua)},controles:c,estado:active?c.falha:'nenhuma'};}
function construir({THREE:T,scene,tipo='solar',nome='M02.135',posicao=[0,0,0],escala=1,rotacaoY=0,cor}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo inválido');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},list=[],mov={},lines={},ports={};let disposed=false;const V=p=>new T.Vector3(...p);for(const id of partes[tipo]){const p=new T.Group();p.name=id;ps[id]=p;g.add(p);mov[id]=new T.Group();p.add(mov[id]);}
function mesh(id,geo,p,col,alpha=1,em=0){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,flatShading:true,roughness:.83,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,emissive:em,emissiveIntensity:em?.75:0}));m.position.set(...p);mov[id].add(m);list.push({m,id,col,alpha,em});return m;}
const ball=(id,p,r,col,alpha=1,em=0)=>mesh(id,new T.IcosahedronGeometry(r,2),p,col,alpha,em);
function line(id,key,points,col,opacity=1){const geo=new T.BufferGeometry().setFromPoints(points.map(V)),m=new T.Line(geo,new T.LineBasicMaterial({color:col,transparent:opacity<1,opacity}));mov[id].add(m);list.push({m,id,col,alpha:opacity,em:0});lines[key]=m;return m;}
function updateLine(key,pts){const m=lines[key],a=m.geometry.attributes.position;if(a.count!==pts.length)throw Error('contagem de pontos');for(let i=0;i<pts.length;i++)a.setXYZ(i,...pts[i]);a.needsUpdate=true;m.geometry.computeBoundingSphere();}
const path=(a,e,y=0)=>Array.from({length:129},(_,i)=>{const q=i*TAU/128;return [a*(Math.cos(q)-e),y,-a*Math.sqrt(1-e*e)*Math.sin(q)];});const scaleA=(a,c)=>c.escalaVisual==='linear'?a*.22:1.1+2.05*Math.log1p(a*2.5);const sizes=[.13,.20,.22,.16,.48,.41,.30,.29];
function body(id,r,col){const b=ball(id,[0,0,0],r,col);const stripe=mesh(id,new T.TorusGeometry(r*.87,r*.045,5,24),[0,r*.24,0],new T.Color(col).multiplyScalar(.77));stripe.rotation.x=Math.PI/2;ball(id,[r*.84,r*.18,r*.42],r*.14,new T.Color(col).multiplyScalar(.65));return b;}
function axis(id,key,r){line(id,key,[[0,-r,0],[0,r,0]],0xc6b38d,.8);}
mesh('base',new T.CylinderGeometry(9.5,9.5,.13,64),[0,-.55,0],0x354d50,.7);
if(tipo==='solar'){ball('sol',[0,0,0],.68,0xf1b55b,1,0xe6a93b);for(const [i,p]of planetas.entries()){body(p.id,sizes[i],p.cor);line('orbitas',p.id,path(scaleA(p.a,defaults),p.e),0x759a9e,.65);axis('eixos',p.id+'_eixo',sizes[i]*1.5);}ball('lua',[0,0,0],.075,0xc5c4b5);for(const [r,col]of [[.60,0xc7ae83],[.72,0xdec59e]]){const m=mesh('aneis',new T.RingGeometry(r-.045,r+.045,48),[0,0,0],col,.8);m.rotation.x=-Math.PI/2;m.material.side=T.DoubleSide;}ports.sol={id:'sol',p:[0,0,0]};ports.terra={id:'terra',p:[0,0,0]};}
if(tipo==='kepler'){ball('sol',[0,0,0],.48,0xf1b55b,1,0xe6a93b);body('planeta',.27,0x6e9fbb);line('orbita','orbita',path(4,.55),0x9cbcb3);ball('focos',[0,0,0],.08,0xeed19a);const f2=ball('focos',[0,0,0],.08,0xeed19a);f2.name='segundo_foco';line('raio_vetor','vetor',[[0,0,0],[1,0,0]],0xe8b66a);for(const j of [0,1])line('areas','area'+j,Array.from({length:35},()=>[0,0,0]),j?0x82b7c9:0xe3b979);ports.foco={id:'sol',p:[0,0,0]};}
if(tipo==='eclipses'){ball('sol',[-5,0,0],.85,0xf1b55b,1,0xe6a93b);body('terra',.5,0x649bbd);body('lua',.19,0xc7c8ba);line('orbita','lua',path(2.5,0),0x9ab7b0);line('raios','raio1',[[-5,.8,0],[4,.3,0]],0xe9c581);line('raios','raio2',[[-5,-.8,0],[4,-.3,0]],0xe9c581);for(const [r,col,a]of [[.48,0x344451,.35],[.75,0x758386,.16]]){const m=mesh('sombra',new T.CylinderGeometry(.06,r,3,24,1,true),[1.5,0,0],col,a);m.rotation.z=-Math.PI/2;m.material.side=T.DoubleSide;}const sh=mesh('sombra',new T.CylinderGeometry(.04,.19,2.6,24,1,true),[0,0,0],0x344451,.30);sh.rotation.z=-Math.PI/2;sh.material.side=T.DoubleSide;sh.name='sombra_lua';axis('eixos','eixo',.8);ports.terra={id:'terra',p:[0,0,0]};ports.lua={id:'lua',p:[0,0,0]};}
function atualizar(t=0,c={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,c);c=s.controles;for(const [i,id]of partes[tipo].entries()){const p=ps[id];p.position.set(id==='base'?0:c.explodido*((i%2)*2-1)*(.3+i*.12),id==='base'?0:c.explodido*(i%3)*.38,0);p.visible=(!c.isolamento||c.isolamento===id)&& (id!=='orbitas'&&id!=='orbita'||c.mostrarOrbitas||c.isolamento===id)&&(id!=='eixos'||c.mostrarEixos||c.isolamento===id)&&(id!=='sombra'||s.estado!=='sombra_oculta'||c.isolamento===id);mov[id].position.set(0,0,0);mov[id].rotation.set(0,0,0);}for(const {m,id,col,alpha,em}of list){m.material.color.set(col);if(m.material.emissive){m.material.emissive.setHex(c.destaque===id?0x96764a:em);m.material.emissiveIntensity=c.destaque===id?.7:em?.75:0;}else if(c.destaque===id)m.material.color.setHex(0xffd58b);m.material.opacity=alpha*(1-.8*c.transparencia)*(c.corte&&['terra','sol','planeta'].includes(id)?.5:1);m.material.transparent=m.material.opacity<.999;m.material.depthWrite=!m.material.transparent;}
if(tipo==='solar'){for(const p of s.corpos){const a=scaleA(p.a,c);mov[p.id].position.set(p.x/p.a*a,0,p.z/p.a*a);mov[p.id].rotation.y=p.rotacao;updateLine(p.id,path(a,p.e));const e=lines[p.id+'_eixo'];e.position.copy(mov[p.id].position);}const earth=mov.terra.position,q=TAU*mod(s.dias,27.32166)/27.32166;mov.lua.position.set(earth.x+.40*Math.cos(q),.04*Math.sin(q),earth.z+.40*Math.sin(q));mov.aneis.position.copy(mov.saturno.position);mov.aneis.rotation.z=.24;}
if(tipo==='kepler'){const p=s.kepler,a=4*Math.sqrt(p.a);mov.planeta.position.set(p.x/p.a*a,0,p.z/p.a*a);mov.focos.children[1].position.set(-2*a*p.e,0,0);updateLine('orbita',path(a,p.e));updateLine('vetor',[[0,0,0],mov.planeta.position.toArray()]);for(let j=0;j<2;j++){const pts=[[0,0,0],...Array.from({length:33},(_,i)=>{const o=orbita(a,p.e,p.T,p.T*(j*.5+i/32*.09));return [o.x,.018,o.z];}),[0,0,0]];updateLine('area'+j,pts);}}
if(tipo==='eclipses'){const p=s.eclipse.moon;mov.lua.position.set(...p.map(x=>x/c.distanciaLua*2.5));const pts=Array.from({length:129},(_,i)=>{return posLua(i*360/128,s.eclipse.inclinacao,2.5,c.noLua);});updateLine('lua',pts);const sh=mov.sombra.children[2];sh.position.copy(mov.lua.position).add(V([1.3,0,0]));mov.terra.rotation.y=TAU*mod(s.dias,1);}
return s;}
const pois=['centro',...partes[tipo]],portas=Object.keys(ports);function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro')return g.localToWorld(V([0,0,0]));const b=new T.Box3().setFromObject(ps[id]);return b.isEmpty()?ps[id].getWorldPosition(V([0,0,0])):b.getCenter(V([0,0,0]));}function pontoConexao(id){if(!ports[id])throw RangeError(id);g.updateMatrixWorld(true);return mov[ports[id].id].localToWorld(V(ports[id].p));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const {m}of list){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,planetas,normalizar,resolverKepler,orbita,eclipse,calcularEstado,construir,criar:construir,registrar(K){if(K.MPM02135SolarV1&&K.MPM02135SolarV1!==api)throw Error('colisão');K.MPM02135SolarV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02135SolarV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02135SolarV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02135SolarV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02135SolarV1",true);
