;(function(){if(Object.hasOwn(K,"MPM02PCBsV1")||Object.hasOwn(window,"MPM02PCBsV1"))throw Error("Expanded namespace occupied: "+"MPM02PCBsV1");})();
(function(root){'use strict';
const types=['simples','dupla','multicamadas'],states=['normal','trilhaAberta','viaAberta','curto','desmontado'],views=['montado','corte','transparente','isolado'];
const num=(x,d,a,b,k)=>{x=x??d;if(!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;};
function modelo(o={}){const tipo=o.tipo??'dupla';if(!types.includes(tipo))throw RangeError('tipo');return {tipo,largura:.08,profundidade:.055,espessura:num(o.espessura,.0016,.0008,.004,'espessura'),cobre:num(o.cobre,35e-6,12e-6,105e-6,'cobre'),larguraTrilha:num(o.larguraTrilha,.0008,.0003,.0015,'larguraTrilha'),escala:num(o.escala,15,.01,1000,'escala'),rho:1.724e-8};}
function layout(d=modelo()){const camadas=d.tipo==='simples'?1:d.tipo==='dupla'?2:4,ys=camadas===1?[d.espessura/2+d.cobre/2]:Array.from({length:camadas},(_,i)=>d.espessura/2+d.cobre/2-i*(d.espessura+d.cobre)/(camadas-1));const nodes={},edges=[];const N=(id,x,z,l=0,pad=false,net='')=>{nodes[id]={id,x:x/1000,z:z/1000,l,y:ys[l],pad,net};return id;};const E=(id,a,b,net,via=false)=>{const A=nodes[a],B=nodes[b],length=Math.hypot(A.x-B.x,A.y-B.y,A.z-B.z),area=via?Math.PI*.0007*25e-6:d.larguraTrilha*d.cobre;edges.push({id,a,b,net,via,length,resistencia:d.rho*length/area});};
N('P+',-32,-16,0,true,'VCC');N('R1.1',-14,-16,0,true,'VCC');N('Vtap',-24,-16);N('TP+',-24,-2,0,true,'VCC');E('vcc0','P+','Vtap','VCC');E('vcc1','Vtap','R1.1','VCC');E('vcc2','Vtap','TP+','VCC');
N('R1.2',-4,-16,0,true,'SINAL');N('D1.1',16,-16,0,true,'SINAL');N('D1.2',22,-16,0,true,'GND');N('Gcorner1',30,-16);N('Gcorner2',30,16);N('Gtap',-24,16);N('P-',-32,16,0,true,'GND');N('TP-',-24,4,0,true,'GND');E('gnd0','D1.2','Gcorner1','GND');E('gnd1','Gcorner1','Gcorner2','GND');E('gnd2','Gcorner2','Gtap','GND');E('gnd3','Gtap','P-','GND');E('gnd4','Gtap','TP-','GND');
if(camadas===1)E('sinal','R1.2','D1.1','SINAL');else{const l=camadas===2?1:2;N('V1t',0,-16,0,true,'SINAL');N('V2t',12,-16,0,true,'SINAL');for(let k=1;k<=l;k++){N('V1_'+k,0,-16,k,true,'SINAL');N('V2_'+k,12,-16,k,true,'SINAL');E('via1_'+k,k===1?'V1t':'V1_'+(k-1),'V1_'+k,'SINAL',true);E('via2_'+k,k===1?'V2t':'V2_'+(k-1),'V2_'+k,'SINAL',true);}E('sinal0','R1.2','V1t','SINAL');E('sinal','V1_'+l,'V2_'+l,'SINAL');E('sinal2','V2t','D1.1','SINAL');}
return {nodes,edges,ys,camadas};}
function analisar(d=modelo(),f={}){const estado=f.estado??'normal';if(!states.includes(estado))throw RangeError('estado');const l=layout(d),edges=l.edges.filter(e=>!(estado==='trilhaAberta'&&e.id==='sinal')&&!(estado==='viaAberta'&&e.id==='via1_1'));if(estado==='curto')edges.push({id:'ponte',a:'TP+',b:'TP-',net:'CURTO',length:.006,resistencia:.001,via:false});const adj=Object.fromEntries(Object.keys(l.nodes).map(k=>[k,[]]));for(const e of edges){adj[e.a].push([e.b,e.resistencia]);adj[e.b].push([e.a,e.resistencia]);}function caminho(a,b){if(!adj[a]||!adj[b])throw RangeError('ponto de teste');const dist=Object.fromEntries(Object.keys(adj).map(k=>[k,Infinity])),prev={},todo=new Set(Object.keys(adj));dist[a]=0;while(todo.size){let u=[...todo].reduce((x,y)=>dist[x]<=dist[y]?x:y);if(!Number.isFinite(dist[u]))break;todo.delete(u);if(u===b){const path=[b];while(path[0]!==a)path.unshift(prev[path[0]]);return {continuidade:true,resistencia:dist[b],caminho:path};}for(const [v,w] of adj[u])if(todo.has(v)&&dist[u]+w<dist[v]){dist[v]=dist[u]+w;prev[v]=u;}}return {continuidade:false,resistencia:null,caminho:[]};}const testes={vcc:caminho('P+','R1.1'),sinal:caminho('R1.2','D1.1'),gnd:caminho('D1.2','P-'),isolamento:caminho('P+','P-')};return {estado,camadas:l.camadas,testes,curto:testes.isolamento.continuidade,continuidade:testes.vcc.continuidade&&testes.sinal.continuidade&&testes.gnd.continuidade,sonda:caminho(f.sondaA??'R1.2',f.sondaB??'D1.1'),arestasAtivas:edges.map(e=>e.id),comprimentoCobre:edges.filter(e=>!e.via).reduce((s,e)=>s+e.length,0)};}
function pose(t,f={},d=modelo()){t=num(t,0,0,1e7,'tempo');const velocidade=num(f.velocidade,1,0,100,'velocidade'),sentido=f.sentido??1;if(![-1,1].includes(sentido))throw RangeError('sentido');return {tempo:t,fase:((t*velocidade*sentido%1)+1)%1,...analisar(d,f)};}
const core={modelo,layout,analisar,pose};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02PCBsV1)return;
function criar(o={}){const d=modelo(o),l=layout(d),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),portas={},pontos={centro:[0,0,0],camera:[.08,.1,.1]},trackMeshes={},markers=[];let last,disposed=false;g.name='M02.050 '+d.tipo;g.scale.setScalar(d.escala);const copper=0xc58e55,green=0x54836b,metal=0xbac9ce,cream=0xcbb88b,netColors={VCC:0xd69466,SINAL:0xd7b274,GND:0xb58a59};
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0],m=0){const ma=new T.MeshStandardMaterial({color:c,roughness:.55,metalness:m,side:T.DoubleSide});const q=new T.Mesh(geo,ma);q.position.set(...pos);q.userData.base=ma.color.clone();p.add(q);geos.add(geo);mats.add(ma);return q;}
const box=(p,s,c,pos,m=0)=>mesh(p,new T.BoxGeometry(...s),c,pos,m),cyl=(p,r,h,c,pos,m=.4)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,m),vec=p=>new T.Vector3(...p);
function sheet(p,y,h,c,holes){const s=new T.Shape(),w=d.largura/2,z=d.profundidade/2;s.moveTo(-w,-z);s.lineTo(w,-z);s.lineTo(w,z);s.lineTo(-w,z);s.closePath();for(const a of holes){const q=new T.Path();q.absarc(a.x,-a.z,a.r,0,Math.PI*2,true);s.holes.push(q);}const m=mesh(p,new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:20}),c,[0,y+h/2,0]);m.rotation.x=Math.PI/2;return m;}
// Shape local y maps to +Z; hole helper uses negated z input.
const tht=new Set(['P+','P-','R1.1','R1.2']),holes=Object.values(l.nodes).filter(a=>a.l===0&&a.pad&&(tht.has(a.id)||a.id.startsWith('V'))).map(a=>({x:a.x,z:-a.z,r:tht.has(a.id)?.00055:.00035,via:a.id.startsWith('V')}));const slabs=Math.max(1,l.camadas-1),ins=d.espessura/slabs;for(let j=0;j<slabs;j++)sheet(part('substrato'+j,[0,(slabs/2-j)*.014,0],true),d.espessura/2-ins*(j+.5),ins-d.cobre*.45,cream,holes.filter(a=>!a.via||l.camadas<4||j<2));
function rod(p,A,B,r,c){const a=vec(A),b=vec(B),delta=b.clone().sub(a),m=mesh(p,new T.CylinderGeometry(r,r,delta.length(),16),c,a.clone().add(b).multiplyScalar(.5).toArray(),.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;}
function ring(p,x,y,z,ri,ro,h,c){const s=new T.Shape();s.absarc(0,0,ro,0,Math.PI*2,false);if(ri>0){const hole=new T.Path();hole.absarc(0,0,ri,0,Math.PI*2,true);s.holes.push(hole);}const m=mesh(p,new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:20}),c,[x,y+h/2,z],.5);m.rotation.x=Math.PI/2;return m;}
const layers=l.ys.map((y,i)=>part('cobre'+i,[0,(l.camadas/2-i)*.018,0]));for(const a of Object.values(l.nodes)){if(!a.pad)continue;ring(layers[a.l],a.x,a.y,a.z,tht.has(a.id)?.00055:a.id.startsWith('V')?.00035:0,.00145,d.cobre*1.4,copper);if(a.l===0){pontos[a.id]=[a.x,a.y,a.z];portas[a.id]={pos:[a.x,a.y,a.z],normal:[0,1,0],part:'cobre0',net:a.net};}}
for(const e of l.edges){const A=l.nodes[e.a],B=l.nodes[e.b];if(e.via){const p=part(e.id,[0,(l.camadas/2-A.l-.5)*.018,0]);trackMeshes[e.id]=[ring(p,A.x,(A.y+B.y)/2,A.z,.00035,.00048,Math.abs(A.y-B.y),copper)];continue;}const p=layers[A.l],pieces=[];for(let j=0;j<2;j++){const a=j*.5,b=a+.5,dx=B.x-A.x,dz=B.z-A.z,m=box(p,[Math.hypot(dx,dz)*.5,d.cobre*1.1,d.larguraTrilha],netColors[e.net], [A.x+dx*(a+b)/2,A.y,A.z+dz*(a+b)/2],.5);m.rotation.y=-Math.atan2(dz,dx);pieces.push(m);}trackMeshes[e.id]=pieces;}
// Solder mask openings for pads and plated holes; copper under a translucent coating.
for(const i of l.camadas===1?[0]:[0,l.camadas-1]){const y=l.ys[i]+(i===0?1:-1)*.000055;const h=Object.values(l.nodes).filter(a=>a.l===i&&a.pad).map(a=>({x:a.x,z:-a.z,r:.0017}));sheet(part('mascara'+i,[0,i===0?.044:-.044,0],true),y,.000025,green,h);}
const sil=part('serigrafia',[0,.047,0]);for(const [x,z,w,h] of [[-.009,-.016,.014,.006],[.019,-.016,.011,.007],[-.032,-.016,.006,.006],[-.032,.016,.006,.006]]){const y=l.ys[0]+.0001;for(const k of [-1,1]){box(sil,[w,.00003,.00025],0xf2e8ce,[x,y,z+k*h/2]);box(sil,[.00025,.00003,h],0xf2e8ce,[x+k*w/2,y,z]);}}
const r=part('R1',[0,.055,0]),rbody=cyl(r,.002,.006,0xd9c29a,[-.009,.004,-.016],0);rbody.rotation.z=Math.PI/2;for(const [j,c] of [0xdbc642,0x866348,0xac453f,0xb7a061].entries()){const m=cyl(r,.00205,.00045,c,[-.0115+j*.0014,.004,-.016],0);m.rotation.z=Math.PI/2;}for(const x of [-.014,-.004]){rod(r,[x,l.ys[0],-.016],[x,.004,-.016],.00035,metal);rod(r,[x,.004,-.016],[-.009+Math.sign(x+.009)*.003,.004,-.016],.00035,metal);}
const led=part('D1',[.009,.06,0]);box(led,[.008,.0019,.004],0xe8e2c9,[.019,l.ys[0]+.001,-.016]);box(led,[.003,.0012,.003],0x9dc9a1,[.019,l.ys[0]+.0025,-.016]);for(const x of [.016,.022])box(led,[.002,.0005,.003],metal,[x,l.ys[0]+.0003,-.016],.6);
for(const id of ['P+','P-']){const a=l.nodes[id],p=part('terminal'+id,[0,.05,0]);box(p,[.005,.005,.005],0x547a68,[a.x,.0035,a.z]);cyl(p,.0014,.001,metal,[a.x,.0063,a.z]);rod(p,[a.x,-d.espessura/2-.0005,a.z],[a.x,.0035,a.z],.00045,metal);}
const bridge=part('ponteCurto',[0,.02,0]);rod(bridge,[-.024,l.ys[0]+.0003,-.002],[-.024,l.ys[0]+.0003,.004],.00055,copper);const mark=part('marcadores');for(let j=0;j<12;j++)markers.push(mesh(mark,new T.SphereGeometry(.00065,10,8),0x92e3ed));
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(vec(pontos[id]));}function porta(id){const a=portas[id];if(!a)throw RangeError('porta');g.updateWorldMatrix(true,true);const m=pecas[a.part].matrixWorld;return {tipo:'eletrica',net:a.net,pos:vec(a.pos).applyMatrix4(m).toArray(),normal:vec(a.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!views.includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(v==='isolado'&&!iso.size)for(const k of Object.keys(pecas))if(k.startsWith('cobre')||k.startsWith('via'))iso.add(k);for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [k,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[k]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(k);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&(id.startsWith('mascara')||id==='serigrafia'||id.startsWith('substrato')))&&!(id==='ponteCurto'&&!st.curto)&&!(id==='marcadores'&&(!f.marcadores||ex>0||!st.sonda.continuidade));p.traverse(m=>{if(!m.isMesh)return;m.visible=true;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf6d096),.65);ma.opacity=meta[id].cover?(v==='transparente'?.16:id.startsWith('mascara')?.58:1):1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}
for(const [id,ms] of Object.entries(trackMeshes)){const active=st.arestasAtivas.includes(id);if(!active){if(ms.length===1)ms[0].visible=false;else for(const m of ms){m.scale.x=.76;}}else for(const m of ms)m.scale.x=1;}
const path=st.sonda.caminho;if(path.length>1){const pts=path.map(id=>l.nodes[id]),seg=pts.slice(1).map((b,j)=>Math.hypot(b.x-pts[j].x,b.y-pts[j].y,b.z-pts[j].z)),total=seg.reduce((a,b)=>a+b,0);for(let j=0;j<markers.length;j++){let u=((st.fase+j/markers.length)%1)*total,k=0;while(k<seg.length-1&&u>seg[k]){u-=seg[k++];}const a=pts[k],b=pts[k+1],q=seg[k]?u/seg[k]:0;markers[j].position.set(a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q+.0006,a.z+(b.z-a.z)*q);}}else mark.visible=false;last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02PCBsV1={...core,versao:'1.0.0',criar,criarSimples:o=>criar({...o,tipo:'simples'}),criarDupla:o=>criar({...o,tipo:'dupla'}),criarMulticamadas:o=>criar({...o,tipo:'multicamadas'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02PCBsV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02PCBsV1",false);
