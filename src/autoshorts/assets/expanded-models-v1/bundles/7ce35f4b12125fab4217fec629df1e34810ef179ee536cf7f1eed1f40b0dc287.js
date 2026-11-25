;(function(){if(Object.hasOwn(K,"MPM02CardanV1")||Object.hasOwn(window,"MPM02CardanV1"))throw Error("Expanded namespace occupied: "+"MPM02CardanV1");})();
(function(){'use strict';
const K=window.K,T=window.THREE,NS='MPM02CardanV1';
if(!K||!T)throw Error('Carregue K e THREE antes da extensão');
if(Object.prototype.hasOwnProperty.call(K,NS))throw Error('Namespace já registrado: '+NS);
const TAU=2*Math.PI, RAD=Math.PI/180, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function num(v,d,a,b,n){v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n+' inválido');return v;}
function en(v,d,ls,n){v=v??d;if(!ls.includes(v))throw RangeError(n+' inválido');return v;}
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/Math.hypot(...a));
const axis=b=>[Math.sin(b),0,Math.cos(b)],ex=b=>[Math.cos(b),0,-Math.sin(b)],ey=[0,1,0];
const radial=(b,a)=>add(mul(ex(b),Math.cos(a)),mul(ey,Math.sin(a)));
function avancar(a,b){const x=Math.cos(a),y=Math.sin(a),c=Math.cos(b);return a+Math.atan2((1-c)*x*y,c*x*x+y*y);}
function razao(a,b){const c=Math.cos(b);return c/(Math.sin(a)**2+c*c*Math.cos(a)**2);}
function dimensoes(op={}){const tipo=en(op.tipo,'simples',['simples','dupla'],'tipo'),S=num(op.tamanho,.10,.03,.4,'tamanho');return {tipo,S,distancia:3.15*S,raioEixo:.155*S,raioPino:.086*S,raioFuro:.126*S,raioOrelha:.211*S,distanciaOrelha:.38*S,espessuraOrelha:.13*S};}
function cinematica(op={},t=0,f={}){const d=dimensoes(op);t=num(t,0,-1e5,1e5,'t');const b1=num(f.angulo??op.angulo,25,0,30,'angulo')*RAD,b2=num(f.angulo2??op.angulo2,b1/RAD,0,30,'angulo2')*RAD,delta=num(f.defasagem??op.defasagem,0,-90,90,'defasagem')*RAD;const rpm=num(f.rpm??op.rpm,30,0,3000,'rpm'),dir=en(f.direcao??op.direcao,1,[-1,1],'direcao'),estado=en(f.estado??op.estado,'normal',['normal','travado','desmontado'],'estado'),fase=num(f.fase??op.fase,0,-1e7,1e7,'fase');const w=estado==='normal'?dir*rpm*TAU/60:0,a=fase+w*t,p=avancar(a,b1),r1=razao(a,b1),q=avancar(p+Math.PI/2+delta,b2)-Math.PI/2,r2=razao(p+Math.PI/2+delta,b2);const n0=axis(0),n1=axis(b1),n2=axis(b1-b2),A=radial(0,a),B=unit(cross(n1,A)),C=radial(b1,p+Math.PI/2+delta),D=unit(cross(n2,C));const dupla=d.tipo==='dupla';return {tipo:d.tipo,estado,angulo:b1/RAD,angulo2:b2/RAD,defasagem:delta/RAD,thetaEntrada:a,thetaIntermediario:dupla?p:null,thetaSaida:dupla?q:p,rpmEntrada:w*60/TAU,rpmIntermediario:dupla?w*r1*60/TAU:null,rpmSaida:w*r1*(dupla?r2:1)*60/TAU,razao:r1*(dupla?r2:1),compensa:dupla&&Math.abs(b1-b2)<1e-10&&Math.abs(delta)<1e-10,centros:[[0,0,0],mul(n1,d.distancia)],eixos:[n0,n1,n2],trunhoes:[A,B,C,D]};}
const pal={aco:0xb8c9cf,escuro:0x485f66,verde:0x719c8b,bronze:0xc79b61,ambar:0xe7b86d,borracha:0x344942};
function construir(op={},avulso=null){op={...op};const d=dimensoes(op),s=d.S,g=new T.Group(),pecas={},recursos=new Set(),cores={...pal,...op.cores};g.name=NS+'.'+(avulso||d.tipo);g.scale.setScalar(num(op.escala,1,.01,100,'escala'));
 function part(id,p=g){const o=new T.Group();o.name=id;p.add(o);pecas[id]=o;return o;}
 function mesh(p,geo,key,x=0,y=0,z=0){const mat=new T.MeshStandardMaterial({color:cores[key],metalness:key==='borracha'?.08:key==='aco'?.65:.38,roughness:key==='borracha'?.84:.43});recursos.add(geo);recursos.add(mat);const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function cyl(p,r,h,key,x=0,y=0,z=0,along='z',N=40){const o=mesh(p,new T.CylinderGeometry(r*s,r*s,h*s,N),key,x*s,y*s,z*s);if(along==='z')o.rotation.x=Math.PI/2;if(along==='x')o.rotation.z=-Math.PI/2;return o;}
 function ring(p,ri,ro,h,key,x=0,y=0,z=0,along='z'){const c=Math.min(h*.14,(ro-ri)*.2),v=(a,b)=>new T.Vector2(a*s,b*s),pts=[v(ri,-h/2+c),v(ri+c,-h/2),v(ro-c,-h/2),v(ro,-h/2+c),v(ro,h/2-c),v(ro-c,h/2),v(ri+c,h/2),v(ri,h/2-c),v(ri,-h/2+c)];const o=mesh(p,new T.LatheGeometry(pts,48),key,x*s,y*s,z*s);if(along==='z')o.rotation.x=Math.PI/2;if(along==='x')o.rotation.z=-Math.PI/2;return o;}
 function ear(p,side){const sh=new T.Shape(),r=.211;sh.moveTo(-r*s,.57*s);sh.lineTo(-r*s,0);sh.absarc(0,0,r*s,Math.PI,TAU,false);sh.lineTo(r*s,.57*s);sh.quadraticCurveTo(r*s,.60*s,.16*s,.60*s);sh.lineTo(-.16*s,.60*s);sh.quadraticCurveTo(-r*s,.60*s,-r*s,.57*s);sh.closePath();const hole=new T.Path();hole.absarc(0,0,.126*s,0,TAU,true);sh.holes.push(hole);const geo=new T.ExtrudeGeometry(sh,{depth:.13*s,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.006*s,bevelThickness:.006*s,curveSegments:24});geo.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)));geo.translate((side*.38-.065)*s,0,0);mesh(p,geo,'verde');}
 function yoke(p){for(const side of [-1,1])ear(p,side);cyl(p,.49,.15,'verde',0,0,.65);ring(p,.156,.27,.12,'aco',0,0,.78);cyl(p,.155,.62,'aco',0,0,1.02);ring(p,.15,.197,.05,'bronze',0,0,1.27);cyl(p,.032,.032,'ambar',.22,0,.728,'z',12);}
 function spider(p){cyl(p,.115,.55,'aco',0,0,0,'x');cyl(p,.115,.55,'aco',0,0,0,'y');mesh(p,new T.SphereGeometry(.16*s,24,16),'aco');for(const a of ['x','y'])for(const sign of [-1,1]){const v=a==='x'?[sign*.35,0,0]:[0,sign*.35,0];cyl(p,.086,.20,'aco',...v,a);}}
 function cup(p){ring(p,.087,.118,.15,'bronze',0,0,0,'x');cyl(p,.112,.022,'aco',.085,0,0,'x');ring(p,.107,.137,.022,'escuro',.097,0,0,'x');}
 function joint(i){const root=part('junta'+i),entrada=part('garfoEntrada'+i,root),saida=part('garfoSaida'+i,root),cruzeta=part('cruzeta'+i,root);yoke(entrada);yoke(saida);spider(cruzeta);const cups=[];for(let k=0;k<4;k++){const p=part('capa'+i+'_'+(k+1),root);cup(p);cups.push(p);}return {root,entrada,saida,cruzeta,cups};}
 const js=[],markers=part('marcadores');let middle=null;
 if(avulso==='garfo'){yoke(part('garfo'));}else if(avulso==='cruzeta'){spider(part('cruzeta'));}else if(avulso==='capa'){cup(part('capa'));}else{js.push(joint(1));if(d.tipo==='dupla'){js.push(joint(2));middle=part('eixoIntermediario');cyl(middle,.155,.51,'aco');ring(middle,.153,.205,.10,'escuro',0,0,-.20);ring(middle,.153,.205,.10,'escuro',0,0,.20);cyl(middle,.03,.025,'ambar',.17,0,0,'x',12);}for(let i=0;i<js.length;i++){const mark=part('eixos'+(i+1),markers);for(const [x,y] of [[1,0],[0,1]]){const a=x?'x':'y';cyl(mark,.012,1.22,'ambar',0,0,0,a,12);}}}
 const vec=a=>new T.Vector3(...a);function frame(obj,x,z){const y=unit(cross(z,x));obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vec(x),vec(y),vec(z)));}
 function pose(j,center,nin,nout,A,B,ex){j.root.position.fromArray(center);frame(j.entrada,A,mul(nin,-1));frame(j.saida,B,nout);frame(j.cruzeta,A,unit(cross(A,B)));j.entrada.position.fromArray(mul(nin,-.83*s*ex));j.saida.position.fromArray(mul(nout,.83*s*ex));j.cruzeta.position.set(0,0,0);for(let k=0;k<4;k++){const v=mul(k<2?A:B,k%2?1:-1),ref=Math.abs(v[1])<.85?[0,1,0]:[0,0,1],z=unit(cross(v,ref));frame(j.cups[k],v,z);j.cups[k].position.fromArray(mul(v,(.38+.57*ex)*s));}}
 const points={centro:[0,0,0]},originals=[];let ultimo,desc=false;g.traverse(o=>{if(o.isMesh){originals.push([o,o.material.color.clone(),o.material.opacity]);}});
 const list=v=>v===undefined||v===null?[]:Array.isArray(v)?v:[v];function names(v){const a=list(v);for(const id of a)if(typeof id!=='string'||!Object.hasOwn(pecas,id))throw RangeError('peça desconhecida: '+id);return a;}
 function atualizar(t=0,f={}){if(desc)throw Error('controlador descartado');const st=cinematica(op,t,f),view=en(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),exp=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),iso=names(f.isolar),hi=names(f.destaque);const [n0,n1,n2]=st.eixos,[A,B,C,D]=st.trunhoes;
 if(js.length){pose(js[0],st.centros[0],n0,n1,A,B,exp);points.entrada=mul(n0,-1.33*s);points.saida=mul(n1,1.33*s);if(js.length===2){const far=add(st.centros[1],mul(n1,.5*s*exp));pose(js[1],far,n1,n2,C,D,exp);middle.position.fromArray(mul(n1,d.distancia/2+.25*s*exp));frame(middle,B,n1);points.centro2=far;points.saida=add(far,mul(n2,1.33*s));}for(let i=0;i<js.length;i++){const m=pecas['eixos'+(i+1)];m.position.copy(js[i].root.position);m.quaternion.copy(js[i].cruzeta.quaternion);}}
 const under=(o,ids)=>{for(let p=o;p&&p!==g;p=p.parent)if(ids.includes(p.name))return true;return false;};
 for(const [o,c,opacity] of originals){const isMark=under(o,['marcadores']),isCup=js.some((j,i)=>j.cups.some(p=>under(o,[p.name]))),isYoke=js.some(j=>under(o,[j.entrada.name,j.saida.name]));o.visible=(!isMark||!!f.marcadores)&&(!iso.length||under(o,iso));if(view==='corte'&&isCup&&under(o,['capa1_2','capa2_2']))o.visible=false;if(view==='isolado'&&isCup)o.visible=false;const m=o.material;m.color.copy(c);m.opacity=view==='transparente'&&(isCup||isYoke)?.28:opacity;m.transparent=m.opacity<1;m.depthWrite=!m.transparent;m.emissive.setHex(under(o,hi)?0xd59c46:0);m.emissiveIntensity=under(o,hi)?.36:0;}
 ultimo=st;return {...st};}
 const ctrl={g,pecas,dimensoes:d,pontos:points,ponto(id){if(!Object.hasOwn(points,id))throw RangeError('ponto desconhecido: '+id);return g.localToWorld(vec(points[id]));},atualizar,estado(){return structuredClone(ultimo);},descartar(){if(desc)return;desc=true;g.removeFromParent();for(const r of recursos)r.dispose();}};atualizar();return ctrl;
}
K[NS]=Object.freeze({dimensoes,cinematica,criar:op=>construir(op),criarSimples:op=>construir({...op,tipo:'simples'}),criarDupla:op=>construir({...op,tipo:'dupla'}),criarGarfo:op=>construir(op,'garfo'),criarCruzeta:op=>construir(op,'cruzeta'),criarCapa:op=>construir(op,'capa')});})();

;
;(function(){if(typeof K["MPM02CardanV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CardanV1",false);
