;(function(){if(Object.hasOwn(K,"MPM02118TelescopiosV1")||Object.hasOwn(window,"MPM02118TelescopiosV1"))throw Error("Expanded namespace occupied: "+"MPM02118TelescopiosV1");})();
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02118TelescopiosV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI, rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tipos=Object.freeze(['refrator','newtoniano']);const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,Object.freeze(['tripe','montagem','tubo','objetiva','secundario','ocular','foco','raios'].filter(p=>t==='newtoniano'||p!=='secundario'))])));
const falhas=Object.freeze(['nenhuma','foco_travado','desalinhamento','objetiva_obstruida','montagem_travada']);
const defaults=Object.freeze({aberturaMm:100,focalMm:900,ocularMm:20,campoOcularGraus:50,lambdaNm:550,desfocoMm:0,obstrucao:0.25,azimute:0,elevacao:20,rastreio:false,taxaGrausS:0.004178,raios:true,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma',velocidade:1,direcao:1,duracao:120});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object')throw TypeError('tipo/controles');const o={...defaults};for(const [k,a,b] of [['aberturaMm',50,300],['focalMm',300,1800],['ocularMm',4,40],['campoOcularGraus',30,100],['lambdaNm',380,750],['desfocoMm',-12,12],['obstrucao',0.15,.40],['azimute',-180,180],['elevacao',0,85],['taxaGrausS',-.1,.1],['velocidade',0,8],['duracao',0,3600],['transparencia',0,1],['explodido',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);for(const k of ['rastreio','raios','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])if(partes[tipo].includes(c[k]))o[k]=c[k];o.direcao=c.direcao===-1?-1:1;if(falhas.includes(c.falha))o.falha=c.falha;return o;}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),p=clamp(t*o.velocidade,0,o.duracao),tempo=o.direcao===-1?o.duracao-p:p,D=o.aberturaMm,F=o.focalMm,fe=o.ocularMm,amp=F/fe,eps=tipo==='newtoniano'?o.obstrucao:0,blocked=o.falha==='objetiva_obstruida',def=o.falha==='foco_travado'?6:o.desfocoMm,tilt=o.falha==='desalinhamento'?0.30:0;
return {tipo,tempo,controles:o,ampliacao:amp,numeroF:F/D,pupilaSaidaMm:D/amp,campoRealGraus:o.campoOcularGraus/amp,resolucaoReferenciaArcsec:1.22*o.lambdaNm*1e-6/D*180/Math.PI*3600,areaColetaMm2:blocked?0:Math.PI*D*D/4*(1-eps*eps),obstrucaoLinear:eps,desfocoEfetivoMm:def,diametroDesfoqueMm:D*Math.abs(def)/F,erroAngularGraus:tilt,desvioFocoMm:F*Math.tan(tilt*rad),azimuteGraus:o.falha==='montagem_travada'?0:((o.azimute+(o.rastreio?tempo*o.taxaGrausS:0)+180)%360+360)%360-180,elevacaoGraus:o.falha==='montagem_travada'?20:o.elevacao,transmite:!blocked,afocal:Math.abs(def)<1e-9,estado:blocked?'sem_luz':o.falha!=='nenhuma'?o.falha:Math.abs(def)<1e-9?'em_foco':'desfocado'};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02118TelescopiosV1&&K.MPM02118TelescopiosV1!==api)throw Error('namespace ocupado');K.MPM02118TelescopiosV1=api;return api;}
function criar({THREE:T,scene,tipo='refrator',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x799e8b}={}){if(!T?.Group||!tipos.includes(tipo)||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!Number.isFinite(escala)||escala<=0||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mats=[],geos=new Set(),pois={},ports={},covers=[],mov={},bases={};let dead=false;g.name=nome||'M02.118_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const C={green:cor,cream:0xf0e3c8,steel:0xa9c0b9,dark:0x334b43,copper:0xb78a57,glass:0x8dc6db,ray:0xf1ba62,spot:0xdf9565};const V=(...a)=>new T.Vector3(...a),newt=tipo==='newtoniano';function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}const yaw=sub(g,'azimute'),pitch=sub(yaw,'elevacao');yaw.position.y=2.05;
for(const id of ids){groups[id]=sub(id==='tripe'?g:id==='montagem'?yaw:pitch,id);mov[id]=sub(groups[id],'movel');bases[id]=[0,0,0];}
function mesh(p,geo,col,base=1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.55,metalness:.18,side:T.DoubleSide,transparent:base<1,opacity:base,depthWrite:base===1});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,col,base});geos.add(geo);return m;}
function box(p,x,y,z,w,h,d,col){const m=mesh(p,new T.BoxGeometry(w,h,d),col);m.position.set(x,y,z);return m;}
function cyl(p,x,y,z,r,h,col,axis='y',n=24,base=1){const m=mesh(p,new T.CylinderGeometry(r,r,h,n),col,base);m.position.set(x,y,z);if(axis==='x')m.rotation.z=-Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;return m;}
function ring(p,x,y,z,r,w,col,axis='x'){const m=mesh(p,new T.TorusGeometry(r,w,8,40),col);m.position.set(x,y,z);if(axis==='x')m.rotation.y=Math.PI/2;if(axis==='y')m.rotation.x=Math.PI/2;return m;}
function seg(m,a,b){const d=b.clone().sub(a);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.y=Math.max(1e-6,d.length());m.quaternion.setFromUnitVectors(V(0,1,0),d.lengthSq()>0?d.normalize():V(0,1,0));}
function rod(p,a,b,r,col){const m=cyl(p,0,0,0,r,1,col);seg(m,V(...a),V(...b));return m;}
function pt(map,id,p,a){const q=new T.Object3D();q.name=id;q.position.set(...a);p.add(q);map[id]=q;}
const tripod=mov.tripe;cyl(tripod,0,1.56,0,.28,.22,C.dark);for(let i=0;i<3;i++){const a=TAU*i/3,b=[1.03*Math.cos(a),.10,1.03*Math.sin(a)],u=[.20*Math.cos(a),1.55,.20*Math.sin(a)];rod(tripod,u,b,.085,C.cream);rod(tripod,[0,.86,0],[.57*Math.cos(a),.86,.57*Math.sin(a)],.032,C.steel);box(tripod,b[0],.06,b[2],.23,.12,.23,C.dark);}
const mount=mov.montagem;cyl(mount,0,-.40,0,.27,.28,C.copper);box(mount,0,-.23,0,.52,.25,.78,C.green);for(const s of [-1,1]){box(mount,0,-.01,s*.66,.23,.50,.17,C.dark);cyl(mount,0,0,s*.75,.19,.12,C.copper,'z');}const tube=mov.tubo;const front=-1.8,back=newt?1.78:1.31,L=back-front,mid=(back+front)/2,R=newt?.58:.50;
for(let i=0;i<32;i++){const a=TAU*i/32,m=box(tube,mid,R*Math.cos(a),R*Math.sin(a),L,.075,.13,C.green);m.rotation.x=a;if(Math.sin(a)>.05)covers.push(m);}for(const x of [front,back])ring(tube,x,0,0,R,.055,C.dark);for(const x of [-.55,.55])ring(tube,x,0,0,R+.04,.04,C.copper);
const obj=mov.objetiva;const objX=newt?1.65:-1.60;obj.position.x=objX;bases.objetiva=[objX,0,0];const optical=sub(obj,'elemento');let optic;if(newt){optic=cyl(optical,0,0,0,R-.075,.09,C.steel,'x',40); // disco espelhado e curvatura apenas simbólica
const mirror=mesh(optical,new T.SphereGeometry(1,32,16),0xd1e2dd);mirror.scale.set(.045,R-.09,R-.09);mirror.position.x=-.052;}else{optic=mesh(optical,new T.SphereGeometry(1,40,24),C.glass,.68);optic.scale.set(.095,R-.07,R-.07);ring(optical,0,0,0,R-.06,.035,C.copper);}const cap=cyl(obj,newt?-.12:-.13,0,0,R-.055,.055,C.dark,'x');cap.visible=false;
const secX=-.95,visualF=newt?3.30:2.75,focusX=newt?secX:objX+visualF,focusY=newt?.70:0;let secondary;if(newt){secondary=mov.secundario;bases.secundario=[secX,0,0];secondary.position.set(secX,0,0);const disc=mesh(secondary,new T.CylinderGeometry(.20,.20,.035,32),C.steel);disc.rotation.z=-Math.PI/4;for(const s of [-1,1])rod(secondary,[0,0,0],[0,s*R,0],.015,C.dark);rod(secondary,[0,0,0],[0,0,-R],.015,C.dark);}
const ey=mov.ocular;const foc=mov.foco;const ax=newt?'y':'x';ring(foc,0,0,0,.22,.055,C.copper,ax);const holder=cyl(foc,0,0,0,.19,.27,C.dark,ax);const ebody=cyl(ey,0,0,0,.18,.29,C.dark,ax);const glass=mesh(ey,new T.SphereGeometry(1,24,12),C.glass,.68);glass.scale.set(newt?.13:.038,newt?.038:.13,.13);ring(ey,newt?0:.16,newt?.16:0,0,.16,.04,C.steel,ax);
const rays=mov.raios,beams=[];for(let i=0;i<7;i++)beams.push(Array.from({length:newt?4:3},()=>cyl(rays,0,0,0,.011,1,C.ray,'y',8)));const marker=mesh(rays,new T.SphereGeometry(.037,16,12),C.spot);pt(pois,'centro',pitch,[0,0,0]);for(const id of ids)pt(pois,id,mov[id],[0,0,0]);pt(ports,'entrada_luz',pitch,[-2.0,0,0]);pt(ports,'plano_focal',rays,[focusX,focusY,0]);pt(ports,'ocular',ey,[0,0,0]);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id] of ids.entries()){groups[id].visible=!o.isolamento||o.isolamento===id;groups[id].position.set((i-3)*.34*o.explodido,0,.11*i*o.explodido);mov[id].position.set(...bases[id]);mov[id].rotation.set(0,0,0);}yaw.rotation.y=s.azimuteGraus*rad;pitch.rotation.z=-s.elevacaoGraus*rad;const ratio=o.aberturaMm/300;optical.scale.set(1,.47+.53*ratio,.47+.53*ratio);if(secondary)secondary.scale.set(.7+1.2*s.obstrucaoLinear,.7+1.2*s.obstrucaoLinear,1);cap.visible=!s.transmite;const k=visualF/o.focalMm,fe=o.ocularMm*k,dd=s.desfocoEfetivoMm*k,offset=s.desvioFocoMm*k;const fx=focusX,fy=focusY;ey.position.set(newt?fx:fx+fe+dd,newt?fy+fe+dd:0,0);foc.position.set(newt?fx:fx+.08,newt?fy-.06:0,0);marker.position.set(fx+(newt?offset:0),fy+(newt?0:offset),0);marker.visible=o.raios&&s.transmite&&o.explodido<.001;for(const [i,bs] of beams.entries()){const h=(i-3)/3*(R-.10)*(.47+.53*ratio),blockedRay=newt&&Math.abs(h)<(R-.10)*(.47+.53*ratio)*s.obstrucaoLinear;let a,b,d,e,out,exitH,slope;
if(newt){a=V(-2.35,h,0);b=V(objX,h,0);const target=V(objX-visualF,offset,0),dir=target.clone().sub(b),den=dir.x+dir.y;const u=(secX-b.x-b.y)/den;d=b.clone().addScaledVector(dir,u);const reflected=V(-dir.y,-dir.x,0);const eyeY=ey.position.y;e=d.clone().addScaledVector(reflected,(eyeY-d.y)/reflected.y);exitH=e.x-fx;slope=reflected.x/reflected.y-exitH/Math.max(fe,1e-6);out=V(e.x+slope*.36,e.y+.36,0);[ [a,b],[b,d],[d,e],[e,out] ].forEach(([p,q],j)=>seg(bs[j],p,q));}
else{a=V(-2.35,h,0);b=V(objX,h,0);const slopeIn=(offset-h)/visualF;d=V(ey.position.x,h+slopeIn*(ey.position.x-objX),0);exitH=d.y;slope=slopeIn-exitH/Math.max(fe,1e-6);out=V(d.x+.36,d.y+slope*.36,0);[[a,b],[b,d],[d,out]].forEach(([p,q],j)=>seg(bs[j],p,q));}
for(const m of bs)m.visible=o.raios&&s.transmite&&!blockedRay&&o.explodido<.001;
}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0;for(const {mat,id,col,base} of mats){mat.opacity=id==='tubo'?1-.84*o.transparencia:base;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.color.setHex(col);mat.emissive.setHex(o.destaque===id?0x694829:0);}g.updateMatrixWorld(true);return s;}
function world(map,id){if(dead)throw Error('descartado');if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat} of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02118TelescopiosV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02118TelescopiosV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02118TelescopiosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02118TelescopiosV1",true);
