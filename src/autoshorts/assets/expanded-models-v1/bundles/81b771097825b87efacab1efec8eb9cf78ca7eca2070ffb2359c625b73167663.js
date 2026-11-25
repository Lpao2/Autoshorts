;(function(){if(Object.hasOwn(K,"MPM02TurbinasHidraulicasV1")||Object.hasOwn(window,"MPM02TurbinasHidraulicasV1"))throw Error("Expanded namespace occupied: "+"MPM02TurbinasHidraulicasV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,G=9.80665,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(x,y)=>((x%y)+y)%y;
const tipos=['pelton','francis','kaplan'];
const num=(v,d,min,max,n)=>{v=v??d;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw RangeError(n);return v;};
function modelo(o={}){const tipo=o.tipo??'pelton';if(!tipos.includes(tipo))throw RangeError('tipo');const R=num(o.raio,.12,.025,2,'raio'),pas=num(o.pas,{pelton:18,francis:13,kaplan:4}[tipo],tipo==='pelton'?12:tipo==='francis'?7:3,tipo==='pelton'?24:tipo==='francis'?20:6,'pas');if(!Number.isInteger(pas))throw RangeError('pas inteiro');return {tipo,R,pas,escala:num(o.escala,1,.01,100,'escala'),rho:num(o.densidade,1000,1,2000,'densidade'),diametro:R*.56,cursoAgulha:R*.32};}
function pose(t,o={},d=modelo(o)){num(t,0,0,1e7,'tempo');const estado=o.estado??'normal';if(!['normal','travada','bloqueada','desgaste','desmontado'].includes(estado))throw RangeError('estado');const H=num(o.queda,{pelton:250,francis:60,kaplan:8}[d.tipo],0,3000,'queda'),Q0=num(o.vazao,{pelton:.02,francis:.12,kaplan:.4}[d.tipo],0,10000,'vazao'),abertura=num(o.abertura,1,0,1,'abertura'),eta=num(o.eficiencia,.85,0,1,'eficiencia'),rpm=num(o.rpm,300,0,20000,'rpm'),sentido=num(o.sentido,1,-1,1,'sentido');if(sentido!==1&&sentido!==-1)throw RangeError('sentido ±1');const desmontado=estado==='desmontado',Q=estado==='bloqueada'||desmontado||!H?0:Q0*abertura,omega=estado==='travada'||desmontado?0:rpm*TAU/60*sentido,Pin=d.rho*G*Q*H,eff=eta*(estado==='desgaste'?.55:1),P=omega===0?0:Pin*eff,angulo=mod(omega*t+num(o.fase,0,-1e10,1e10,'fase'),TAU),passo=num(o.passo,25,5,50,'passo')*PI/180;return {estado,queda:H,vazao:Q,abertura,omega,angulo,passo,potenciaHidraulica:Pin,potenciaEixo:P,perdas:Pin-P,torque:omega?P/omega:null,velocidadeJato:Q&&d.tipo==='pelton'?Math.sqrt(2*G*H):0,eficienciaEfetiva:Pin?P/Pin:0};}
// Sampled curved blade surface: two sides with edge closure (educational profiles).
function superficie(n,m,fn,esp){const p=[],idx=[];for(const side of [-1,1])for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const v=fn(i/n,j/m,side*esp/2);p.push(...v);}const N=(n+1)*(m+1),k=m+1;for(let s=0;s<2;s++)for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=s*N+i*k+j,b=a+k,c=b+1,e=a+1;idx.push(...(s?[a,b,c,a,c,e]:[a,c,b,a,e,c]));}const rim=[];for(let i=0;i<=n;i++)rim.push(i*k);for(let j=1;j<=m;j++)rim.push(n*k+j);for(let i=n-1;i>=0;i--)rim.push(i*k+m);for(let j=m-1;j>0;j--)rim.push(j);for(let j=0;j<rim.length;j++){const a=rim[j],b=rim[(j+1)%rim.length];idx.push(a,b,b+N,a,b+N,a+N);}return {positions:p,indices:idx};}
function pa(d){const R=d.R;if(d.tipo==='pelton')return superficie(12,10,(u,v,e)=>{const x=(u-.5)*R*.31,y=(v-.5)*R*.38;return [x,y,R*.06*(1-Math.sin(PI*u)*Math.sin(PI*v))+e];},R*.013);if(d.tipo==='francis')return superficie(16,8,(u,v,e)=>{const r=R*(.28+.71*u),a=-.75*(1-u)+.20*v;return [r*Math.cos(a),R*(.1+.42*u)*(v-.5)+e,r*Math.sin(a)];},R*.018);return superficie(12,10,(u,v,e)=>[R*(.28+.69*u),R*.045*Math.sin(PI*v)*Math.sin(PI*u)+e,(v-.5)*R*(.38-.10*u)],R*.018);}
// Markers are trajectories, not CFD. Local axial direction is -Y.
function marcador(d,s,t,i,N=40){const R=d.R,rate=s.vazao===0?0:Math.min(4,.35+Math.log1p(s.vazao*100)),f=mod(i/N+t*rate,1),a=i*2.39996323;if(d.tipo==='pelton'){if(f<.62)return [-R*2.05+R*2.05*f/.62,R*.018*Math.sin(a),R*(1.04+.035*Math.cos(a))];const k=(f-.62)/.38;return [R*.35*k,-R*.9*k,R*(1.04+.32*k*Math.sin(a))];}if(d.tipo==='francis'){if(f<.58){const k=f/.58,r=R*(1.65-1.22*k),b=a+.4*k;return [r*Math.cos(b),R*(.16-.22*k),r*Math.sin(b)];}const k=(f-.58)/.42,r=R*(.43-.19*k);return[r*Math.cos(a+.4),-R*(.06+1.48*k),r*Math.sin(a+.4)];}const r=R*(.39+.44*mod(i*.618,1));return [r*Math.cos(a),R*(1.15-2.5*f),r*Math.sin(a)];}
const core={modelo,pose,superficie,pa,marcador};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;
const T=root.THREE,K=root.K;if(!T||!K)throw Error('Carregue THREE e K primeiro');if(K.MPM02TurbinasHidraulicasV1)return;
function criar(o={}){const d=modelo(o),R=d.R,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),ports={};g.name='M02.033 '+d.tipo;g.scale.setScalar(d.escala);const C={verde:0x739b86,aco:0x9cb2bb,bronze:0xc9a36b,escuro:0x435c5d,agua:0x62c7e4,realce:0xf2bd5c};
function part(id,ex=[0,0,0],cover=false,parent=g){const a=new T.Group();a.name=id;parent.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,p=[0,0,0],opacity=1){const mat=new T.MeshStandardMaterial({color:C[col],roughness:.46,metalness:col==='aco'||col==='bronze'?.35:.05,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1});const m=new T.Mesh(geo,mat);m.position.set(...p);m.userData.base=mat.color.clone();m.userData.opacity=opacity;a.add(m);geos.add(geo);mats.add(mat);return m;}
function cyl(a,r,h,p,col='aco',axis='y',r2=r){const m=mesh(a,new T.CylinderGeometry(r2,r,h,48),col,p);if(axis==='x')m.rotation.z=-PI/2;if(axis==='z')m.rotation.x=PI/2;return m;}
function ann(a,ri,ro,h,p,col='verde',start=0,len=TAU,axis='y'){const profile=[[ri,-h/2],[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]].map(x=>new T.Vector2(...x));const m=mesh(a,new T.LatheGeometry(profile,72,start,len),col,p);if(axis==='x')m.rotation.z=-PI/2;return m;}
function box(a,s,p,col='verde'){return mesh(a,new T.BoxGeometry(...s),col,p);}
function geo(v){const a=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute(v.positions,3));a.setIndex(v.indices);a.computeVertexNormals();return a;}
function port(id,pos,normal,diametro=d.diametro){ports[id]={pos,normal,diametro,externo:diametro*1.4};}
const base=part('suporte',[0,-R*.5,0]);box(base,[R*3.8,R*.13,R*3.7],[0,-R*1.68,0]);for(const x of [-1,1])box(base,[R*.28,R*.76,R*.38],[x*R*1.45,-R*1.22,0]);
const rotor=part('rotor',[0,R*.3,0]);const shaft=part('eixo',[0,R*1.7,0]);cyl(shaft,R*.13,R*1.45,[0,R*.65,0]);const bearing=part('mancal',[0,R*1.1,0]);ann(bearing,R*.135,R*.28,R*.25,[0,R*.82,0],'verde');cyl(rotor,R*(d.tipo==='pelton'?.76:.28),R*.16,[0,0,0],'aco');const blades=[];const bladeGeo=geo(pa(d));
for(let i=0;i<d.pas;i++){const pivot=new T.Group();pivot.rotation.y=TAU*i/d.pas;rotor.add(pivot);const b=part('pa'+(i+1),[R*.22,0,0],false,pivot);blades.push(b);if(d.tipo==='pelton'){b.position.x=R;for(const side of [-1,1]){const m=mesh(b,bladeGeo,'bronze',[0,side*R*.183,0]);m.rotation.x=side*.13;}box(b,[R*.30,R*.025,R*.09],[0,0,R*.02],'bronze');box(b,[R*.25,R*.10,R*.085],[-R*.19,0,0],'aco');}else mesh(b,bladeGeo,'bronze');}
const gate=part(d.tipo==='pelton'?'agulha':'distribuidor',[0,R*.65,0]);const covers=[];let guides=[];
if(d.tipo==='pelton'){const shell=part('carcaca',[0,0,-R],true);ann(shell,R*1.24,R*1.33,R*.70,[0,0,0],'verde',-.42,TAU-.50);const top=part('tampa',[0,R*1.35,0],true);ann(top,R*.29,R*1.33,R*.065,[0,R*.38,0]);covers.push('tampa');const nozzle=part('bocal',[-R*1.1,0,0]);ann(nozzle,R*.14,R*.23,R*.8,[-R*1.78,0,R*1.04],'verde',0,TAU,'x');ann(nozzle,R*.14,R*.30,R*.10,[-R*2.18,0,R*1.04],'aco',0,TAU,'x');cyl(gate,R*.08,R*.55,[-R*1.8,0,R*1.04],'bronze','x',R*.008);const drain=part('descarga',[0,-R*.9,0]);ann(drain,R*.50,R*.60,R*.45,[0,-R*.67,0]);port('entrada',[-R*2.23,0,R*1.04],[-1,0,0],R*.28);port('saida',[0,-R*.895,0],[0,-1,0],R);}
else{const shell=part('carcaca',[0,0,-R],true),top=part('tampa',[0,R*1.35,0],true);covers.push('tampa');if(d.tipo==='francis'){// spiral casing: variable outer radius and rectangular tangential inlet, simplified section
const sections=96,v=[],idx=[];for(let j=0;j<=sections;j++){const u=j/sections,a=.12+u*(TAU-.24),ro=R*(1.23+.55*u),ri=R*1.05;for(const [r,y] of [[ro-R*.08,-.27],[ro,-.27],[ro,.27],[ro-R*.08,.27]])v.push(r*Math.cos(a),R*y,r*Math.sin(a));}for(let j=0;j<sections;j++)for(let k=0;k<4;k++){const a=j*4+k,b=j*4+(k+1)%4;idx.push(a,b,b+4,a,b+4,a+4);}for(const j of [0,sections]){let k=j*4;idx.push(k,k+1,k+2,k,k+2,k+3);}mesh(shell,geo({positions:v,indices:idx}),'verde');ann(shell,R*.45,R*1.78,R*.07,[0,-R*.30,0]);ann(top,R*.31,R*1.05,R*.08,[0,R*.29,0]);const inlet=part('entradaEspiral',[R*.9,0,R*.9]);ann(inlet,R*.28,R*.37,R*.85,[R*1.45,0,-R*.66],'verde',0,TAU,'x');port('entrada',[R*1.875,0,-R*.66],[1,0,0]);}else{ann(shell,R*1.02,R*1.14,R*.85,[0,0,0]);ann(top,R*1.02,R*1.14,R*.08,[0,R*.46,0]);port('entrada',[0,R*.425,0],[0,1,0],R*2.04);}
const guideCount=d.tipo==='francis'?16:10;for(let i=0;i<guideCount;i++){const a=i*TAU/guideCount,pivot=new T.Group();pivot.position.set(R*.99*Math.cos(a),R*(d.tipo==='kaplan'?.33:0),R*.99*Math.sin(a));gate.add(pivot);box(pivot,[R*.31,R*.23,R*.034],[0,0,0],'bronze');guides.push({pivot,a});}const drain=part('tuboSuccao',[0,-R*.9,0],true);const rp=d.tipo==='kaplan'?R*1.03:R*.44;const profile=[[rp,-R*.04],[rp+R*.075,-R*.04],[rp+R*.28,-R*1.40],[rp+R*.20,-R*1.40],[rp,-R*.04]].map(x=>new T.Vector2(...x));mesh(drain,new T.LatheGeometry(profile,64),'verde');port('saida',[0,-R*1.4,0],[0,-1,0],2*(rp+R*.20));}
const markers=part('marcadores');const dots=Array.from({length:40},()=>mesh(markers,new T.SphereGeometry(R*.024,10,8),'agua',[0,0,0],.85));
const pontos={centro:[0,0,0],camera:[R*3,R*3,R*4],...Object.fromEntries(Object.entries(ports).map(([k,v])=>[k,v.pos]))};let last,disposed=false;
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){const p=ports[id];if(!p)throw RangeError('porta');g.updateWorldMatrix(true,false);const s=g.getWorldScale(new T.Vector3());if(Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6)throw Error('escala não uniforme');return {...p,pos:new T.Vector3(...p.pos).applyMatrix4(g.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray(),diametro:p.diametro*s.x,externo:p.externo*s.x};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,{...o,...f},d);const v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir');const sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const a of Object.values(pecas)){a.position.set(0,0,0);a.rotation.set(0,0,0);a.visible=true;}
rotor.rotation.y=last.angulo;shaft.rotation.y=last.angulo;blades.forEach(b=>{if(d.tipo==='pelton')b.position.x=R;else if(d.tipo==='kaplan')b.rotation.x=last.passo;});if(d.tipo==='pelton')gate.position.x=-d.cursoAgulha*last.abertura;else guides.forEach(({pivot,a})=>pivot.rotation.y=-a+PI/2-last.abertura*.9);dots.forEach((m,i)=>m.position.set(...marcador(d,last,t,i,dots.length)));
for(const [id,a] of Object.entries(pecas)){a.position.addScaledVector(new T.Vector3(...meta[id].ex),ex);const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset');a.position.add(new T.Vector3(...off));}const selected=iso.has(id)||(id==='rotor'&&[...iso].some(x=>x.startsWith('pa')))||(id.startsWith('pa')&&iso.has('rotor'));a.visible=(!iso.size||selected)&&!(v==='corte'&&covers.includes(id))&&!(id==='marcadores'&&(!f.marcadores||!last.vazao||ex>0));const objects=[];a.traverse(m=>{if(!m.isMesh)return;let parent=m.parent;while(parent&&parent!==a&&!Object.values(pecas).includes(parent))parent=parent.parent;if(parent===a)objects.push(m);});for(const m of objects){const mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id)||(id.startsWith('pa')&&hi.has('rotor')))mat.color.lerp(new T.Color(C.realce),.7);mat.opacity=v==='transparente'&&meta[id].cover?Math.min(.18,m.userData.opacity):m.userData.opacity;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;}}
return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TurbinasHidraulicasV1={...core,criar,criarPelton:o=>criar({...o,tipo:'pelton'}),criarFrancis:o=>criar({...o,tipo:'francis'}),criarKaplan:o=>criar({...o,tipo:'kaplan'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TurbinasHidraulicasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TurbinasHidraulicasV1",false);
