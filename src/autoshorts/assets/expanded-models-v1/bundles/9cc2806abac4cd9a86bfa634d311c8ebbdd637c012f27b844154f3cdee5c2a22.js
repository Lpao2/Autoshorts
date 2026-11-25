;(function(){if(Object.hasOwn(K,"MPM02TremPousoV1")||Object.hasOwn(window,"MPM02TremPousoV1"))throw Error("Expanded namespace occupied: "+"MPM02TremPousoV1");})();
/* M02.082 | SI, Y para cima; cenário didático, não engenharia de certificação. */
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,types=['principal','dianteiro'],faults=['normal','atuadorTravado','portaBloqueada','amortecedorDegradado','freioTravado'],views=['montado','corte','transparente','isolado'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
const clamp=x=>Math.max(0,Math.min(1,x)),s=x=>{x=clamp(x);return x*x*(3-2*x);};
function modelo(o={}){const tipo=e(o.tipo,'principal',types,'tipo'),p=tipo==='principal',L=n(o.comprimento,p?1.2:.9,.65,2,'comprimento'),r=n(o.raio,p?.28:.19,.12,.4,'raio');return {tipo,comprimento:L,raio:r,bitola:n(o.bitola,p?.50:.36,2*r*.25+.06,1,'bitola'),curso:n(o.curso,.14,.02,.25*L,'curso'),rigidez:n(o.rigidez,180000,1000,1e6,'rigidez'),amortecimento:n(o.amortecimento,12000,0,1e5,'amortecimento'),escala:n(o.escala,1,.01,100,'escala')};}
function programa(t){const u=clamp((t-5)/4)-clamp((t-12)/4);return {recolhimento:s((t-5)/4)-s((t-12)/4),porta:s(t-4)-s(t-9)+s(t-11)-s(t-16),fase:t<4?'solo':t<5?'abrindo':t<9?'recolhendo':t<10?'fechando':t<11?'recolhido':t<12?'abrindo':t<16?'estendendo':t<17?'fechando':'solo',linear:u};}
function pulso(t,A,k,c){const D=2,h=Math.max(0,Math.min(D,t-1)),active=t>=1&&t<=3,x=active?A*Math.sin(PI*h/D)**2:0,v=active?A*PI/D*Math.sin(TAU*h/D):0,elastic=.5*k*x*x,loss=c*(A*PI/D)**2*(h/2-D*Math.sin(2*TAU*h/D)/(8*PI));return {compressao:x,velCompressao:v,forcaElastica:k*x,forcaAmortecedor:c*v,forcaEnsaio:k*x+c*v,energiaElastica:elastic,energiaDissipada:loss,trabalho:elastic+loss,potencia:(k*x+c*v)*v};}
function simular(t,f={},m=modelo()){const u=n(t,0,0,1e7,'tempo')*n(f.velocidade,1,0,100,'velocidade'),fault=e(f.falha,'normal',faults,'falha'),tf=n(f.instanteFalha,7,0,1e7,'instanteFalha'),frozen=fault==='atuadorTravado'&&u>=tf,blocked=fault==='portaBloqueada',p=programa(blocked?0:frozen?tf:u),a=p.recolhimento*PI/2,locked=p.recolhimento<1e-10,up=p.recolhimento>1-1e-10,c=m.amortecimento*(fault==='amortecedorDegradado'?.15:1),A=m.curso*n(f.impacto,.8,0,1,'impacto'),pulse=pulso(u,A,m.rigidez,c),v=n(f.velSolo,8,0,85,'velSolo'),brake=fault==='freioTravado',direction=e(f.direcao,1,[-1,1],'direcao'),rollTime=Math.min(u,4)+Math.max(0,u-17),rolling=(u<4||u>=17)&&locked&&!brake&&!frozen,steer=m.tipo==='dianteiro'&&locked?n(f.esterco,0,-45,45,'esterco')*PI/180:0;
// In the frozen or door-blocked case the transport scenario stops being a flight schedule; no rolling after failure.
const effectiveRoll=frozen?Math.min(tf,4)+Math.max(0,tf-17):blocked?u:rollTime,spin=brake?0:direction*v/m.raio*effectiveRoll,L=m.comprimento-pulse.compressao,axle=[Math.sin(a)*L,-Math.cos(a)*L,0],pin=[Math.sin(a)*m.comprimento*.48,-Math.cos(a)*m.comprimento*.48,0],anchor=[-.28*m.comprimento,-.05*m.comprimento,0];
return {...pulse,tipo:m.tipo,tempo:u,falha:fault,fase:blocked?'porta bloqueada':frozen?'atuador travado':p.fase,recolhimento:p.recolhimento,aberturaPorta:p.porta,angulo:a,travaBaixa:locked,travaAlta:up,axle,pinoAtuador:pin,ancoraAtuador:anchor,comprimentoAtuador:Math.hypot(...pin.map((z,i)=>z-anchor[i])),esterco:steer,anguloRoda:spin,rpmRoda:rolling||blocked&&!brake?direction*v/m.raio*60/TAU:0,amortecimentoEfetivo:c};}
const core={modelo,programa,pulso,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02TremPousoV1)return;
function criar(o={}){const m=modelo(o),L=m.comprimento,R=m.raio,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x789e88,steel:0xbacdd2,amber:0xd0a775,dark:0x40564e,rubber:0x303f39,blue:0x83b7cc};g.name='M02.082 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;const V=a=>new T.Vector3(...a),Z=V([0,0,1]),Y=V([0,1,0]);function part(id,cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;const i=Object.keys(pecas).length;meta[id]={cover,ex:V([((i%3)-1)*.48*L,(i%2?1:-1)*.22*L,((i%5)-2)*.26*L])};return p;}
function mesh(p,h,color,pos=[0,0,0],op=1){const a=new T.MeshStandardMaterial({color,metalness:.22,roughness:.52,transparent:op<1,opacity:op,depthWrite:op===1}),b=new T.Mesh(h,a);b.position.set(...pos);b.userData.base=a.color.clone();b.userData.op=op;p.add(b);geos.add(h);mats.add(a);return b;}
const box=(p,d,c,pos)=>mesh(p,new T.BoxGeometry(...d),c,pos),cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,pos);function cross(p,r,h,c,pos){const x=cyl(p,r,h,c,pos);x.rotation.x=PI/2;return x;}function segment(id,r,color){const p=part(id);cyl(p,r,1,color);return p;}function align(p,a,b){const d=b.clone().sub(a);p.position.copy(a).addScaledVector(d,.5);p.quaternion.setFromUnitVectors(Y,d.clone().normalize());p.scale.set(1,Math.max(1e-6,d.length()),1);}
const bay=part('compartimento',true);box(bay,[1.65*L,.11*L,.96*L],C.green,[.61*L,.085*L,0]);for(const z of [-.49*L,.49*L])box(bay,[1.65*L,.19*L,.065*L],C.green,[.61*L,-.025*L,z]);const support=part('suporte');cross(support,.10*L,.6*L,C.steel,[0,0,0]);for(const z of [-.31*L,.31*L])box(support,[.24*L,.25*L,.11*L],C.green,[0,.03*L,z]);
const body=segment('cilindroOleo',.09*L,C.green),rod=segment('hasteOleo',.055*L,C.steel),act=segment('cilindroRecolhimento',.045*L,C.green),actrod=segment('hasteRecolhimento',.026*L,C.steel),ax=part('eixoRodas');cross(ax,.047*L,m.bitola+R*.85,C.steel);const door=[];for(const sign of [-1,1]){const p=part(sign<0?'portaE':'portaD',false);box(p,[1.55*L,.055*L,.47*L],C.green,[.63*L,0,-sign*.235*L]);door.push([p,sign]);}
const wheels=[];for(const sign of [-1,1]){let suffix=sign<0?'E':'D',p=part('roda'+suffix),tire=cross(p,R,.45*R,C.rubber),rim=cross(p,.65*R,.47*R,C.steel);for(let i=0;i<8;i++){const a=i*TAU/8;cross(p,.07*R,.50*R,C.dark,[.4*R*Math.cos(a),.4*R*Math.sin(a),0]);}box(p,[.12*R,.22*R,.47*R],C.amber,[0,.86*R,0]);wheels.push([p,sign]);const b=part('freio'+suffix);cross(b,.47*R,.15*R,C.amber);wheels[wheels.length-1].push(b);}
const brace=segment('torqueLink',.025*L,C.amber),pontos={centro:[.4*L,-.5*L,0],fixacao:[0,0,0],eixo:[0,-L,0],camera:[2*L,L,3*L]},portas={fixacao:{normal:[0,1,0],tipo:'mecanica'}};
const set=a=>new Set(typeof a==='string'?[a]:Array.isArray(a)?a:[]);function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,m),view=e(f.vista,'montado',views,'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar),hide=set(f.ocultar),q=new T.Quaternion().setFromAxisAngle(Z,st.angulo),steerQ=new T.Quaternion().setFromAxisAngle(Y,st.esterco),wheelQ=q.clone().multiply(steerQ),spinQ=new T.Quaternion().setFromAxisAngle(Z,st.anguloRoda),local=(x,y,z)=>V([x,y,z]).applyQuaternion(q),axle=V(st.axle);Object.values(pecas).forEach(p=>{p.position.set(0,0,0);p.quaternion.identity();p.scale.set(1,1,1)});align(body,local(0,-.08*L,0),local(0,-.62*L,0));align(rod,local(0,-.57*L,0),axle);const a=V(st.ancoraAtuador),b=V(st.pinoAtuador),middle=a.clone().lerp(b,.60);align(act,a,middle);align(actrod,middle,b);align(brace,local(.12*L,-.48*L,0),local(.06*L,-(L-st.compressao)*.83,0));ax.position.copy(axle);ax.quaternion.copy(wheelQ);
for(const [p,sign,b] of wheels){p.position.copy(axle).add(V([0,0,sign*m.bitola/2]).applyQuaternion(wheelQ));p.quaternion.copy(wheelQ).multiply(spinQ);b.position.copy(axle).add(V([0,0,sign*(m.bitola/2-.22*R)]).applyQuaternion(wheelQ));b.quaternion.copy(wheelQ);}for(const [p,sign] of door){p.position.set(0,-.08*L,sign*.49*L);p.rotation.x=-sign*st.aberturaPorta*PI*.48;}
for(const [id,p] of Object.entries(pecas)){const k=meta[id];p.position.addScaledVector(k.ex,ex);p.visible=!(view==='corte'&&k.cover)&&(!iso.size||iso.has(id))&&!hide.has(id);p.traverse(v=>{if(v.isMesh){const a=v.material;a.color.copy(v.userData.base);if(hi.has(id))a.color.lerp(new T.Color(C.blue),.65);a.opacity=view==='transparente'&&k.cover?.19:v.userData.op;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;}});for(const [key,val] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const arr=f[key][id];if(!Array.isArray(arr)||arr.length!==3||!arr.every(Number.isFinite))throw RangeError(key);val.set(val.x+arr[0],val.y+arr[1],val.z+arr[2]);}}
last=st;return st;}function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(id==='eixo'&&last?last.axle:pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TremPousoV1={...core,versao:'1.0.0',criar,criarPrincipal:o=>criar({...o,tipo:'principal'}),criarDianteiro:o=>criar({...o,tipo:'dianteiro'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TremPousoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TremPousoV1",false);
