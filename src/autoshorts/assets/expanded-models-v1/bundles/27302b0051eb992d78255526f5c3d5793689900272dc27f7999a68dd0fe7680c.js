;(function(){if(Object.hasOwn(K,"MPM02AsasV1")||Object.hasOwn(window,"MPM02AsasV1"))throw Error("Expanded namespace occupied: "+"MPM02AsasV1");})();
/* M02.080 — asas e empenagem, SI, Three.js r160. Modelo educacional. */
(function(root){'use strict';
const PI=Math.PI,R=PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),faults=['normal','flapTravado','aileronTravado','profundorTravado','lemeTravado'];
function n(v,d,a,b,k){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v;}
function e(v,d,vs,k){v=v===undefined?d:v;if(!vs.includes(v))throw RangeError(k);return v;}
function modelo(o={}){const tipo=e(o.tipo,'asa',['asa','empenagem'],'tipo');return {tipo,envergadura:n(o.envergadura,tipo==='asa'?2:1.5,.4,8,'envergadura'),corda:n(o.corda,.38,.12,1.5,'corda'),densidade:n(o.densidade,1.225,.2,2,'densidade'),braco:n(o.braco,1.2,.1,5,'braco'),escala:n(o.escala,1,.01,100,'escala')};}
// Curva contínua fictícia: linear até 15 graus; perda progressiva depois.
function polar(a,AR){const limit=15*R,mag=Math.abs(a),s=2*PI*AR/(AR+2),cl=Math.sign(a)*s*(mag<=limit?mag:limit*Math.max(.18,1-(mag-limit)/(35*R)));return {cl,cd:.025+cl*cl/(PI*.8*AR)+.55*Math.sin(Math.max(0,mag-limit))**2,estol:mag>limit};}
function simular(t,f={},m=modelo()){
 const u=n(t,0,0,1e7,'tempo')*n(f.velocidade,1,0,100,'velocidade'),v=n(f.velAr,20,0,100,'velAr'),alpha=n(f.alpha,5,-35,35,'alpha'),beta=n(f.beta,0,-25,25,'beta'),falha=e(f.falha,'normal',faults,'falha'),active=u>=n(f.instanteFalha,2,0,1e7,'instanteFalha'),wave=n(f.oscilacao,0,0,10,'oscilacao')*Math.sin(2*PI*u/n(f.periodo,6,.2,100,'periodo'));
 const flap=n(f.flap,10,0,40,'flap'),ail=clamp(n(f.aileron,0,-25,25,'aileron')+wave,-25,25),elev=clamp(n(f.profundor,0,-25,25,'profundor')+wave,-25,25),rud=n(f.leme,0,-30,30,'leme');
 const flapE=active&&falha==='flapTravado'?0:flap,flapD=flap,ailE=active&&falha==='aileronTravado'?0:-ail,ailD=ail,prof=active&&falha==='profundorTravado'?0:elev,leme=active&&falha==='lemeTravado'?0:rud;
 const S=m.envergadura*m.corda,AR=m.envergadura/m.corda,q=.5*m.densidade*v*v,tail=m.tipo==='empenagem',areaV=.35*S;
 const half=(fl,ai)=>{const p=polar((alpha+(tail?.45*prof:.32*fl+.23*ai))*R,AR);return {...p,alphaEfetivo:alpha+(tail?.45*prof:.32*fl+.23*ai),lift:q*S/2*p.cl,drag:q*S/2*(p.cd+(tail?0:.00012*fl*fl))};};
 const E=half(flapE,ailE),D=half(flapD,ailD),vertical=polar((beta+.45*leme)*R,Math.max(1,AR*.7)),side=tail?q*areaV*vertical.cl:0,drag=E.drag+D.drag+(tail?q*areaV*vertical.cd:0),lift=E.lift+D.lift,roll=(D.lift-E.lift)*m.envergadura/4;
 return {tempo:u,velAr:v,alpha,beta,flapE,flapD,ailE,ailD,profundor:prof,leme,pressaoDinamica:q,area:S,esquerda:E,direita:D,sustentacao:lift,arrasto:drag,forcaLateral:side,momentoRolagem:roll,momentoArfagem:tail?-lift*m.braco:0,momentoGuinada:side*m.braco,potenciaArrasto:drag*v,estol:E.estol||D.estol||(tail&&vertical.estol),falha,ativa:active&&falha!=='normal'};
}
const core={modelo,simular,polar};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02AsasV1)return;
function criar(o={}){const m=modelo(o),b=m.envergadura,c=m.corda,tail=m.tipo==='empenagem',g=new T.Group(),air=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x799d85,steel:0xbacbd0,cream:0xe8d6ae,amber:0xd6ac73,dark:0x3d574a,blue:0x79b5ce,red:0xc77e68};g.name='M02.080 '+m.tipo;g.scale.setScalar(m.escala);air.position.y=.65;g.add(air);let last,disposed=false;const V=a=>new T.Vector3(...a),set=a=>new Set(typeof a==='string'?[a]:Array.isArray(a)?a:[]);
 function part(id,parent,pos=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;parent.add(p);p.position.set(...pos);pecas[id]=p;meta[id]={pos,ex,cover};return p;}
 function mesh(p,geo,color,pos=[0,0,0],op=1){const mat=new T.MeshStandardMaterial({color,roughness:.58,metalness:.12,opacity:op,transparent:op<1,depthWrite:op===1,side:T.DoubleSide}),q=new T.Mesh(geo,mat);q.position.set(...pos);q.userData.base=mat.color.clone();q.userData.op=op;p.add(q);geos.add(geo);mats.add(mat);return q;}
 const box=(p,s,color,pos)=>mesh(p,new T.BoxGeometry(...s),color,pos),cyl=(p,r,h,color,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,20),color,pos);
 // Perfil simétrico fechado em cada seção, em coordenadas x (envergadura), y (espessura), z (corda).
 function foil(x0,x1,z0,z1,ch,offset=0){const pts=[],idx=[],N=24;for(const x of [x0,x1])for(let j=0;j<N;j++){const a=2*PI*j/N,z=(z0+z1)/2-(z1-z0)/2*Math.cos(a),y=.065*ch*Math.sin(a)*(1.05-.35*(z/ch+.5));pts.push(x,y,z-offset);}for(let j=0;j<N;j++){const k=(j+1)%N;idx.push(j,k,N+j,k,N+k,N+j);}for(let j=1;j<N-1;j++)idx.push(0,j+1,j,N,N+j,N+j+1);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;}
 const support=part('suporte',g,[0,0,0],[0,-.15,0]);box(support,[b*.30,.08,c*1.8],C.green,[0,.04,0]);box(support,[.09,.55,.12],C.green,[0,.33,0]);
 const spar=part('longarina',air,[0,0,-c*.11],[0,-.18,0]);box(spar,[b,.045,c*.12],C.steel);const cover=part('fuselagem',air,[0,0,0],[0,.22,0],true);mesh(cover,new T.CapsuleGeometry(c*.22,c*1.4,6,16),C.green).rotation.x=PI/2;
 const ctrls=[];function surface(id,parent,x0,x1,ch,color){const hinge=ch*.20,p=part(id,parent,[(x0+x1)/2,0,hinge],[0,0,ch*.45]);mesh(p,foil((x0-x1)/2,(x1-x0)/2,hinge,ch*.5,ch,hinge),color);const pin=cyl(p,ch*.025,x1-x0,C.steel,[0,0,0]);pin.rotation.z=PI/2;ctrls.push({id,p});return p;}
 for(const sign of [-1,1]){const side=sign<0?'E':'D',lo=sign<0?-b/2:0,hi=sign<0?0:b/2;const skin=part('revestimento'+side,air,[0,0,0],[0,.17,0],true);mesh(skin,foil(lo,hi,-c*.5,c*.20,c),C.cream);const ribs=part('nervuras'+side,air,[0,0,0],[0,-.10,0]);for(let i=1;i<=4;i++){const x=lo+(hi-lo)*i/5;mesh(ribs,foil(x-.008,x+.008,-c*.48,c*.18,c),C.amber);}
 if(tail)surface('profundor'+side,air,lo,hi,c,C.amber);else{const split=sign*b*.27;if(sign<0){surface('aileronE',air,lo,split,c,C.green);surface('flapE',air,split,hi,c,C.amber);}else{surface('flapD',air,lo,split,c,C.amber);surface('aileronD',air,split,hi,c,C.green);}}}
 if(tail){const fin=new T.Group();fin.rotation.z=PI/2;air.add(fin);const ch=c*.85,skin=part('estabilizadorVertical',fin,[0,0,0],[0,.14,0],true);mesh(skin,foil(0,b*.35,-ch*.5,ch*.2,ch),C.cream);const spine=part('longarinaVertical',fin,[0,0,-ch*.1]);box(spine,[b*.35,.04,ch*.10],C.steel,[b*.175,0,0]);surface('leme',fin,0,b*.35,ch,C.green);}
 const arrows={};function arrow(id,pos,color){const p=part(id,g,pos,[0,0,0]);cyl(p,.013,.28,color,[0,.14,0]);mesh(p,new T.ConeGeometry(.042,.10,16),color,[0,.33,0]);arrows[id]=p;}arrow('vetorSustentacao',[b*.19,.65,0],C.blue);arrow('vetorArrasto',[0,.65,c*.50],C.red);if(tail)arrow('vetorLateral',[0,.65+b*.19,0],C.amber);
 const pontos={centro:[0,.65,0],entradaAr:[0,.65,-c],camera:[b*.8,1.5,b]},portas={entradaAr:{tipo:'ar',normal:[0,0,-1]}};
 function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);air.rotation.x=s.alpha*R;for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.pos);p.rotation.set(0,0,0);p.scale.setScalar(1);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover)&&!(view==='isolado'&&!iso.size&&!/^(flap|aileron|profundor|leme|longarina|nervuras)/.test(id));p.traverse(q=>{if(q.isMesh){q.material.color.copy(q.userData.base);q.material.opacity=view==='transparente'&&a.cover?.15:q.userData.op;q.material.transparent=q.material.opacity<1;q.material.depthWrite=!q.material.transparent;}});}
 for(const {id,p} of ctrls){const v=id.startsWith('profundor')?s.profundor:id==='leme'?s.leme:id.startsWith('flap')?s[id]:s[id.replace('aileron','ail')];p.rotation.x=v*R;}
 const vs={vetorSustentacao:[[0,1,0],s.sustentacao],vetorArrasto:[[0,0,1],s.arrasto],vetorLateral:[[1,0,0],s.forcaLateral]};for(const [id,p] of Object.entries(arrows)){const [axis,val]=vs[id];p.visible=p.visible&&f.vetores!==false&&Math.abs(val)>1e-7;p.quaternion.setFromUnitVectors(V([0,1,0]),V(axis).multiplyScalar(Math.sign(val)||1));p.scale.setScalar(clamp(Math.sqrt(Math.abs(val))/12,.2,2));}
 for(const [id,p] of Object.entries(pecas)){p.position.addScaledVector(V(meta[id].ex),ex);if(hi.has(id))p.traverse(q=>{if(q.isMesh)q.material.color.lerp(new T.Color(C.blue),.65)});for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
 function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
 K.MPM02AsasV1={...core,versao:'1.0.0',criar,criarAsa:o=>criar({...o,tipo:'asa'}),criarEmpenagem:o=>criar({...o,tipo:'empenagem'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02AsasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02AsasV1",false);
