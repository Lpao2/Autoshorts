;(function(){if(Object.hasOwn(K,"MPM02AlavancasV1")||Object.hasOwn(window,"MPM02AlavancasV1"))throw Error("Expanded namespace occupied: "+"MPM02AlavancasV1");})();
/* M02.009 — Alavancas | Three.js r160 | extensão original, independente */
(function(root){'use strict';
const PI=Math.PI, TAU=2*PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function n(v,d,a,b,key){if(v===undefined)v=d;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(key+' fora dos limites ['+a+', '+b+']');return v;}
const types=['interfixa','interresistente','interpotente'];
function dimensoes(o={}){
 const tipo=o.tipo??'interfixa';if(!types.includes(tipo))throw RangeError('tipo inválido');
 const pad=.048, h=.046, depth=.024, hole=.008;
 const ae=n(o.bracoEsforco,tipo==='interpotente'?.14:.29,.10,.60,'bracoEsforco');
 const ar=n(o.bracoResistencia,tipo==='interpotente'?.29:.14,.10,.60,'bracoResistencia');
 if(tipo==='interresistente'&&ae-ar<.065-1e-12||tipo==='interpotente'&&ar-ae<.065-1e-12)throw RangeError('braços não respeitam a classe ou distância mínima de 65 mm');
 const xe=tipo==='interfixa'?-ae:ae,xr=ar, xmin=Math.min(0,xe,xr)-pad,xmax=Math.max(0,xe,xr)+pad;
 const maxAng=n(o.anguloMax,25,0,35,'anguloMax')*PI/180;
 const H=Math.max(ae,ar)*Math.sin(maxAng)+.235;
 return Object.freeze({tipo,ae,ar,xe,xr,xmin,xmax,h,depth,hole,H,maxAng,baseL:.25,baseW:.18,peso:n(o.peso,100,0,10000,'peso'),frequencia:n(o.frequencia,.28,0,5,'frequencia'),escala:n(o.escala,1,.001,100,'escala')});
}
function cinematica(t,d,f={}){
 t=n(t,0,-1e9,1e9,'tempo');const estado=f.estado??'normal';if(!['normal','travada','pinoRetirado'].includes(estado))throw RangeError('estado inválido');
 const dir=n(f.direcao,1,-1,1,'direcao');if(dir!==1&&dir!==-1)throw RangeError('direcao deve ser ±1');
 const hz=n(f.frequencia,d.frequencia,0,5,'frequencia'), fase=n(f.fase,0,-1e6,1e6,'fase');
 const a=f.angulo===undefined?d.maxAng*Math.sin(dir*TAU*hz*t+fase):n(f.angulo,0,-360,360,'angulo')*PI/180;
 const theta=estado==='normal'?clamp(a,-d.maxAng,d.maxAng):estado==='travada'?clamp(n(f.anguloTravado,0,-360,360,'anguloTravado')*PI/180,-d.maxAng,d.maxAng):0;
 const peso=n(f.peso,d.peso,0,10000,'peso'), vm=d.ae/d.ar, ideal=peso/vm, esforco=n(f.esforco,ideal,0,100000,'esforco');
 const sign=d.tipo==='interfixa'?-1:1; // direção vertical do esforço; carga sempre para baixo
 const c=Math.cos(theta), s=Math.sin(theta), momentoE=d.xe*c*sign*esforco,momentoR=-d.xr*c*peso;
 const conectado=estado!=='pinoRetirado';
 return Object.freeze({estado,theta,angulo:theta*180/PI,limitado:estado==='normal'&&Math.abs(a)>d.maxAng,vm,peso,esforco,esforcoIdeal:ideal,sinalEsforco:sign,momentoE:conectado?momentoE:null,momentoR:conectado?momentoR:null,momentoLiquido:conectado?momentoE+momentoR:null,bracoMomentoE:d.ae*c,bracoMomentoR:d.ar*c,dyEsforco:d.xe*s,dyResistencia:d.xr*s,conectado});
}
function pontosLocais(d,s,ex=0){const lift=s.conectado?0:.08;const z=.12*ex;return {fulcro:[0,d.H,0],esforco:[d.xe*Math.cos(s.theta),d.H+lift+d.xe*Math.sin(s.theta),z],resistencia:[d.xr*Math.cos(s.theta),d.H+lift+d.xr*Math.sin(s.theta),z],centro:[(d.xmin+d.xmax)/2*Math.cos(s.theta),d.H+lift+(d.xmin+d.xmax)/2*Math.sin(s.theta),z],apoio:[0,0,0]};}
function criar(o={}){
 const T=root.THREE;if(!T)throw Error('Three.js necessário');const d=dimensoes(o),g=new T.Group();g.name='M02.009_'+d.tipo;g.scale.setScalar(d.escala);
 const pecas={},materials={}, geos=new Set(), mats=new Set();const C={aco:0xaebac0,verde:0x547f73,escuro:0x394d53,ambar:0xe2ab55,base:0x9c7860,carga:0xbb7561,esforco:0x247c9b,resistencia:0xc85b48,...o.cores};
 function group(id){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;materials[id]=[];return p;}
 function mat(id,color,metal=.45){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:.42,emissive:0x000000});mats.add(m);materials[id].push(m);return m;}
 function mesh(id,geo,m,x=0,y=0,z=0){geos.add(geo);const p=new T.Mesh(geo,m);p.position.set(x,y,z);p.castShadow=p.receiveShadow=true;pecas[id].add(p);return p;}
 function cylinder(id,r,len,m,x=0,y=0,z=0,axis='z',segments=32){const p=mesh(id,new T.CylinderGeometry(r,r,len,segments),m,x,y,z);if(axis==='z')p.rotation.x=PI/2;return p;}
 function rounded(x0,y0,x1,y1,r){const s=new T.Shape();s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.quadraticCurveTo(x1,y0,x1,y0+r);s.lineTo(x1,y1-r);s.quadraticCurveTo(x1,y1,x1-r,y1);s.lineTo(x0+r,y1);s.quadraticCurveTo(x0,y1,x0,y1-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);return s;}
 function hole(s,x,y,r){const h=new T.Path();h.absarc(x,y,r,0,TAU,true);s.holes.push(h);}
 function extrude(id,s,dep,m,x=0,y=0,z=0,b=.0015){const geo=new T.ExtrudeGeometry(s,{depth:dep-2*b,bevelEnabled:b>0,bevelSegments:2,steps:1,bevelSize:b,bevelThickness:b,curveSegments:24});geo.translate(0,0,-(dep-2*b)/2);return mesh(id,geo,m,x,y,z);}
 group('base');let bm=mat('base',C.base,.08),sm=mat('base',C.escuro,.3);
 const base=extrude('base',rounded(-d.baseL/2,-d.baseW/2,d.baseL/2,d.baseW/2,.018),.026,bm,0,.026/2,0,.002);base.rotation.x=PI/2;
 for(const x of [-.088,.088])for(const z of [-.058,.058]){cylinder('base',.012,.007,sm,x,.029,z,'y',6);cylinder('base',.016,.002,sm,x,.026,z,'y');}
 group('fulcro');const fm=mat('fulcro',C.verde,.36),edge=mat('fulcro',C.aco);
 const side=new T.Shape();side.moveTo(-.079,.028);side.lineTo(.079,.028);side.lineTo(.029,d.H+.005);side.quadraticCurveTo(.024,d.H+.032,0,d.H+.032);side.quadraticCurveTo(-.024,d.H+.032,-.029,d.H+.005);side.closePath();hole(side,0,d.H,d.hole+.002);
 for(const z of [-.027,.027]){extrude('fulcro',side,.014,fm,0,0,z);const ring=new T.Shape();ring.absarc(0,0,.018,0,TAU,false);hole(ring,0,0,d.hole+.002);extrude('fulcro',ring,.006,edge,0,d.H,z+Math.sign(z)*.010,0);}
 group('barra');const bs=rounded(d.xmin,-d.h/2,d.xmax,d.h/2,.016);for(const x of [0,d.xe,d.xr])hole(bs,x,0,d.hole+.002);extrude('barra',bs,d.depth,mat('barra',C.verde,.4));const accent=mat('barra',C.aco,.62);for(const x of [0,d.xe,d.xr]){const r=new T.Shape();r.absarc(0,0,.0155,0,TAU,false);hole(r,0,0,d.hole+.001);for(const z of [-1,1])extrude('barra',r,.003,accent,x,0,z*(d.depth/2+.0015),0);}
 group('pino');const pm=mat('pino',C.aco,.7);cylinder('pino',d.hole,.086,pm);cylinder('pino',.014,.007,pm,0,0,-.043);cylinder('pino',.014,.007,mat('pino',C.ambar),0,0,.043, 'z',6);
 group('empunhadura');const em=mat('empunhadura',C.escuro,.22);cylinder('empunhadura',d.hole,.115,mat('empunhadura',C.aco,.7));cylinder('empunhadura',.017,.060,em,0,0,.063);for(let i=0;i<5;i++)cylinder('empunhadura',.018,.003,em,0,0,.037+i*.013);cylinder('empunhadura',.019,.006,mat('empunhadura',C.ambar),0,0,.095);
 group('carga');const cm=mat('carga',C.carga,.27),cm2=mat('carga',C.escuro,.5);cylinder('carga',d.hole,.060,cm2);for(const z of [-.022,.022]){extrude('carga',rounded(-.010,-.062,.010,.011,.008),.009,cm2,0,0,z,0);}const weight=extrude('carga',rounded(-.036,-.036,.036,.036,.012),.060,cm,0,-.087,0,.003);cylinder('carga',.017,.006,cm2,0,-.050,0,'y');
 group('marcadores');const ma=mat('marcadores',C.ambar,.15);for(const id of ['fulcro','esforco','resistencia']){const p=mesh('marcadores',new T.SphereGeometry(.008,16,12),ma);p.name=id;}
 function arrow(id,col){group(id);const m=mat(id,col,.05),a=cylinder(id,.004,1,m,0,0,0,'y',16),b=mesh(id,new T.ConeGeometry(.011,.023,20),m);return {a,b};}
 const arrows={forcaEsforco:arrow('forcaEsforco',C.esforco),forcaResistencia:arrow('forcaResistencia',C.resistencia)};
 group('bracosMomento');const mm=mat('bracosMomento',C.ambar,.05);for(let i=0;i<2;i++)cylinder('bracosMomento',.0028,1,mm,0,0,0,'y',12);
 let disposed=false,last=null,points={};
 function atualizar(t,f={}){if(disposed)throw Error('objeto descartado');const s=cinematica(t,d,f),ex=n(f.explodir,0,0,1,'explodir'),vista=f.vista??'montado';if(!['montado','transparente','isolado'].includes(vista))throw RangeError('vista inválida');
 const selected=v=>v==null?[]:Array.isArray(v)?v:[v],iso=selected(f.isolar),hi=selected(f.destaque);for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida: '+id);
 points=pontosLocais(d,s,ex);const lift=s.conectado?0:.08;
 pecas.barra.position.set(0,d.H+lift,.12*ex);pecas.barra.rotation.z=s.theta;
 pecas.pino.position.set(0,d.H,.20*ex+(s.conectado?0:.22));
 pecas.empunhadura.position.fromArray(points.esforco);pecas.empunhadura.position.z+=.14*ex;
 pecas.carga.position.fromArray(points.resistencia);pecas.carga.position.y-=.085*ex;pecas.carga.position.z-=.14*ex;
 for(const p of pecas.marcadores.children){p.position.fromArray(points[p.name]);p.position.z+=.07;}
 const max=Math.max(s.esforco,s.peso,1);for(const [id,origin,val,sign] of [['forcaEsforco',points.esforco,s.esforco,s.sinalEsforco],['forcaResistencia',points.resistencia,s.peso,-1]]){const {a,b}=arrows[id],len=.145*val/max,head=Math.min(.023,len*.4),tail=len-head;pecas[id].position.set(origin[0],origin[1],origin[2]+.13);a.scale.set(1,Math.max(tail,1e-6),1);a.position.y=sign*tail/2;b.scale.set(head/.023,head/.023,head/.023);b.rotation.z=sign<0?PI:0;b.position.y=sign*(tail+head/2);}
 for(const [i,p] of pecas.bracosMomento.children.entries()){const x=i===0?points.esforco[0]:points.resistencia[0];p.rotation.z=PI/2;p.scale.y=Math.abs(x);p.position.set(x/2,d.H+.055+i*.016,.13);}
 for(const [id,p] of Object.entries(pecas)){const overlay=id==='marcadores'||id==='bracosMomento'||id.startsWith('forca');let show=!overlay||(id==='marcadores'?!!f.marcadores:id==='bracosMomento'?!!f.bracos&&s.conectado:!!f.forcas&&s.conectado&&(id==='forcaEsforco'?s.esforco:s.peso)>0);p.visible=iso.length?iso.includes(id)&&(overlay?show:true):show;if(vista==='isolado'&&!iso.length)p.visible=show&&['barra','pino','empunhadura','carga','marcadores','bracosMomento','forcaEsforco','forcaResistencia'].includes(id);for(const m of materials[id]){const trans=vista==='transparente'&&['fulcro','barra'].includes(id);m.opacity=trans?.27:1;m.transparent=trans;m.depthWrite=!trans;m.emissive.setHex(hi.includes(id)?0xe6a345:0);m.emissiveIntensity=hi.includes(id)?.28:0;}}
 last=s;return s;
 }
 function ponto(id){if(!points[id])throw RangeError('ponto desconhecido: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const p of geos)p.dispose();for(const m of mats)m.dispose();}
 atualizar(0,{angulo:0});return {g,pecas,dimensoes:d,ponto,get pontos(){return Object.fromEntries(Object.entries(points).map(([k,v])=>[k,v.slice()]));},atualizar,descartar,get estado(){return last;}};
}
const api={criar,criarInterfixa:o=>criar({...o,tipo:'interfixa'}),criarInterresistente:o=>criar({...o,tipo:'interresistente'}),criarInterpotente:o=>criar({...o,tipo:'interpotente'}),dimensoes,cinematica,pontosLocais};
if(typeof module==='object'&&module.exports)module.exports=api;else{if(!root.K||!root.THREE)throw Error('carregue K e THREE primeiro');if('MPM02AlavancasV1'in root.K)throw Error('namespace já registrado');root.K.MPM02AlavancasV1=api;}
})(typeof window==='undefined'?globalThis:window);

;
;(function(){if(typeof K["MPM02AlavancasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02AlavancasV1",false);
