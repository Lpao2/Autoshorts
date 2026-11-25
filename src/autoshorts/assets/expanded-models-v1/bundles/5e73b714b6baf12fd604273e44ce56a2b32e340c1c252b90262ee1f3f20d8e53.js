;(function(){if(Object.hasOwn(K,"MPM02DiodosV1")||Object.hasOwn(window,"MPM02DiodosV1"))throw Error("Expanded namespace occupied: "+"MPM02DiodosV1");})();
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(a,b)=>((a%b)+b)%b;
const tipos=['retificador','zener','schottky','led'];
const presets={retificador:[.7,1,50,1e8,1,1,.003,.0065],zener:[.7,2,5.1,1e7,.5,.2,.002,.005],schottky:[.28,.55,20,1e6,.6,.5,.003,.0065],led:[1.9,10,5,1e8,.065,.02,.005,.008]};
function num(v,d,a,b,key){v=v??d;if(!Number.isFinite(v)||v<a||v>b)throw RangeError(key);return v;}
function modelo(o={}){const tipo=o.tipo??'retificador';if(!tipos.includes(tipo))throw RangeError('tipo');const [vf,rd,vz,rf,pn,inom,D,H]=presets[tipo];return {tipo,Vf:num(o.tensaoDireta,vf,.01,20,'tensaoDireta'),Rd:num(o.resDinamica,rd,.001,1e6,'resDinamica'),Vz:num(o.tensaoRuptura,vz,.05,1e5,'tensaoRuptura'),Rz:num(o.resRuptura,8,.001,1e6,'resRuptura'),Rf:num(o.resFuga,rf,1,1e13,'resFuga'),Pn:num(o.potenciaNominal,pn,1e-6,1e5,'potenciaNominal'),In:num(o.correnteNominal,inom,1e-8,1e5,'correnteNominal'),D,H,escala:num(o.escala,tipo==='led'?130:140,.01,1e4,'escala')};}
// Corrente positiva de A para K; três ramos passivos, contínuos nos limiares.
function caracteristica(v,d,estado='normal'){v=num(v,0,-1e7,1e7,'tensaoJuncao');if(!['normal','aberto','curto','fuga','desmontado'].includes(estado))throw RangeError('estado');if(estado==='aberto'||estado==='desmontado')return 0;if(estado==='curto')return v/.01;const g=(estado==='fuga'?100:1)/d.Rf;return g*v+Math.max(0,v-d.Vf)/d.Rd+Math.min(0,v+d.Vz)/d.Rz;}
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e12,'tempo');const estado=f.estado??'normal',modo=f.modo??'cc';if(!['normal','aberto','curto','fuga','desmontado'].includes(estado)||!['cc','ca'].includes(modo))throw RangeError('modo/estado');const V=num(f.tensao,5,-1e5,1e5,'tensao'),freq=num(f.frequencia,1,0,1e6,'frequencia'),fase=num(f.fase,0,-1e6,1e6,'fase'),Rs=num(f.resFonte,330,.001,1e10,'resFonte'),vs=modo==='ca'?V*Math.sin(2*PI*mod(t*freq,1)+fase):V;
let vd,i,regiao;const g=(estado==='fuga'?100:1)/d.Rf;if(['aberto','desmontado'].includes(estado)){vd=vs;i=0;regiao='aberto';}else if(estado==='curto'){i=vs/(Rs+.01);vd=.01*i;regiao='curto';}else{let k=g,b=0;regiao='bloqueio';if(vs>d.Vf*(1+Rs*g)){k+=1/d.Rd;b=-d.Vf/d.Rd;regiao='direta';}else if(vs< -d.Vz*(1+Rs*g)){k+=1/d.Rz;b=d.Vz/d.Rz;regiao='ruptura';}vd=(vs-Rs*b)/(1+Rs*k);i=k*vd+b;}
const pd=vd*i,pr=Rs*i*i,ifwd=regiao==='direta'?Math.max(0,(vd-d.Vf)/d.Rd):0,br=regiao==='ruptura';return {tempo:t,estado,modo,regiao,tensaoFonte:vs,tensaoDiodo:vd,corrente:i,correnteDireta:ifwd,potenciaDiodo:pd,potenciaResFonte:pr,potenciaFonte:vs*i,polarizacao:Math.sign(vd),sentido:Math.sign(i),brilho:d.tipo==='led'?clamp(ifwd/d.In,0,1):0,ruptura:br,sobrecarga:pd>d.Pn||ifwd>d.In||br&&d.tipo!=='zener'};}
function curva(d,min=-10,max=3,n=300,estado='normal'){num(min,-10,-1e5,1e5,'min');num(max,3,min,1e5,'max');if(!Number.isInteger(n)||n<2||n>10001)throw RangeError('amostras');return Array.from({length:n},(_,i)=>{const v=min+(max-min)*i/(n-1);return {v,i:caracteristica(v,d,estado)};});}
function larguraJuncao(v,d){return clamp(1-v/(d.Vf*1.8),.22,2.1);}
const core={modelo,pose,caracteristica,curva,larguraJuncao};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02DiodosV1)return;
function criar(o={}){const d=modelo(o),{tipo,D,H}=d,led=tipo==='led',g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.041 '+tipo;g.scale.setScalar(d.escala);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0],metal=0){const mat=new T.MeshStandardMaterial({color:c,roughness:.52,metalness:metal,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,size,c,pos,metal=0)=>mesh(p,new T.BoxGeometry(...size),c,pos,metal);
function cy(p,r,h,c,pos,axis='y',metal=0){const m=mesh(p,new T.CylinderGeometry(r,r,h,40),c,pos,metal);if(axis==='x')m.rotation.z=-PI/2;return m;}
function tube(p,pts,r,c){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),24,r,8,false),c,[0,0,0],.55);}
function shell(p,profile,start,arc,c,axis){const m=mesh(p,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),40,start,arc),c);if(axis==='x')m.rotation.z=-PI/2;return m;}
const an=part('anodo',[-H*.6,-H*.25,0]),cat=part('catodo',[H*.6,-H*.25,0]),p=part('regiaoP',[-H*.35,0,0]),n=part('regiaoN',[H*.35,0,0]),j=part('juncao',[0,H*.35,0]),bond=part('ligacao',[0,H*.5,0]),front=part('carcacaFrente',[0,0,D*1.5],true),back=part('carcacaTras',[0,0,-D*1.5],true),band=part('faixaCatodo',[0,0,D*2],true),dots=part('marcadores'),light=part('emissao'),fault=part('falha');
const silver=0xb8cbd0,copper=0xd3a474,pc=0xc67c66,nc=0x70a6bb,body=tipo==='zener'?0xbc885f:0x3a4e47;let ends,axis,center;
if(!led){axis='x';center=[0,0,0];ends=[[-H*1.35,0,0],[H*1.35,0,0]];cy(an,D*.095,H*.98,silver,[-H*.86,0,0],'x',.7);cy(cat,D*.095,H*.98,silver,[H*.86,0,0],'x',.7);cy(an,D*.32,H*.15,copper,[-H*.30,0,0],'x',.55);cy(cat,D*.32,H*.15,copper,[H*.30,0,0],'x',.55);cy(p,D*.27,H*.22,tipo==='schottky'?copper:pc,[-H*.12,0,0],'x');cy(n,D*.27,H*.22,nc,[H*.12,0,0],'x');tube(bond,[[-H*.35,D*.12,0],[-H*.23,D*.28,0],[-H*.11,D*.15,0]],D*.026,copper);const profile=[[D*.48,-H*.5],[D*.48,H*.5],[D*.38,H*.5],[D*.38,-H*.5],[D*.48,-H*.5]];shell(front,profile,-PI/2,PI,body,'x');shell(back,profile,PI/2,PI,body,'x');const stripe=[[D*.486,H*.32],[D*.486,H*.43],[D*.481,H*.43],[D*.481,H*.32],[D*.486,H*.32]];shell(band,stripe,0,2*PI,silver,'x');}
else{axis='y';center=[0,H*.26,0];ends=[[-D*.23,-H*1.15,0],[D*.23,-H*.95,0]];cy(an,D*.065,H*1.15,silver,[-D*.23,-H*.575,0],'y',.65);cy(cat,D*.065,H*.95,silver,[D*.23,-H*.475,0],'y',.65);box(cat,[D*.36,H*.19,D*.35],silver,[D*.15,H*.10,0],.55);box(an,[D*.14,H*.22,D*.14],silver,[-D*.23,H*.11,0],.55);box(n,[D*.28,H*.045,D*.28],nc,[D*.15,H*.22,0]);box(p,[D*.23,H*.035,D*.23],pc,[D*.15,H*.27,0]);tube(bond,[[-D*.23,H*.23,0],[-D*.17,H*.48,0],[D*.15,H*.31,0]],D*.015,copper);const prof=[[D*.49,0],...Array.from({length:13},(_,i)=>[D*.49*Math.cos(i*PI/24),H*.54+D*.49*Math.sin(i*PI/24)]),...Array.from({length:13},(_,i)=>[D*.43*Math.cos((12-i)*PI/24),H*.54+D*.43*Math.sin((12-i)*PI/24)]),[D*.43,0],[D*.49,0]];shell(front,prof,-PI/2,PI,0x79aa91,'y');shell(back,prof,PI/2,PI,0x79aa91,'y');box(band,[D*.12,H*.035,D*.25],silver,[D*.38,H*.015,0]);}
const depletion=led?box(j,[D*.24,H*.018,D*.24],0xe8d7a6,[D*.15,H*.245,0]):cy(j,D*.27,H*.019,0xe8d7a6,[0,0,0],'x');const marks=Array.from({length:12},()=>mesh(dots,new T.SphereGeometry(D*.045,10,8),0x84d5e8));const glow=mesh(light,new T.SphereGeometry(D*.39,28,20),0xf2b45d,[0,H*.46,0]);glow.material.emissive.setHex(0xe99b36);glow.material.emissiveIntensity=0;const warning=mesh(fault,new T.SphereGeometry(D*.12,16,12),0xd27551,[0,H*.76,D*.3]);
const portas={A:{pos:ends[0],normal:led?[0,-1,0]:[-1,0,0],polaridade:'anodo'},K:{pos:ends[1],normal:led?[0,-1,0]:[1,0,0],polaridade:'catodo'}},pontos={centro:center,juncao:led?[D*.15,H*.245,0]:[0,0,0],A:ends[0],K:ends[1],camera:[H*2,H*1.1,H*3]};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){if(!Object.hasOwn(portas,id))throw RangeError('porta');const p=portas[id],obj=id==='A'?an:cat;g.updateWorldMatrix(true,true);return {tipo:'eletrica',polaridade:p.polaridade,pos:new T.Vector3(...p.pos).applyMatrix4(obj.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(obj.matrixWorld).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,obj] of Object.entries(pecas)){obj.position.set(...meta[id].ex).multiplyScalar(ex);obj.rotation.set(0,0,0);for(const [key,target] of [['offsets',obj.position],['rotacoes',obj.rotation]]){const val=f[key]?.[id];if(val!==undefined){if(!Array.isArray(val)||val.length!==3||!val.every(Number.isFinite))throw RangeError(key);target.set(target.x+val[0],target.y+val[1],target.z+val[2]);}}obj.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&['carcacaFrente','faixaCatodo'].includes(id))&&!(id==='marcadores'&&(!f.marcadores||Math.abs(st.corrente)<1e-9||ex>0))&&!(id==='emissao'&&(!led||st.brilho===0||ex>0))&&!(id==='falha'&&!st.sobrecarga&&st.estado==='normal');obj.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf1b96e),.65);ma.opacity=id==='emissao'?.42*st.brilho:v==='transparente'&&meta[id].cover?.16:led&&id.startsWith('carcaca')?.42:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}const width=larguraJuncao(st.tensaoDiodo,d);if(led)depletion.scale.y=width;else depletion.scale.y=width;glow.material.emissiveIntensity=2.5*st.brilho;const speed=num(f.velocidadeMarcadores,1,0,100,'velocidadeMarcadores');marks.forEach((m,i)=>{const u=mod(i/marks.length+t*speed*.35*st.sentido,1);if(led){const a=ends[0],b=ends[1];if(u<.5)m.position.set(a[0],a[1]+(H*.25-a[1])*u*2,D*.08);else m.position.set(b[0],H*.25+(b[1]-H*.25)*(u-.5)*2,D*.08);}else m.position.set(ends[0][0]+(ends[1][0]-ends[0][0])*u,0,D*.18);});warning.scale.setScalar(1+.1*Math.sin(t*5));last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02DiodosV1={...core,versao:'1.0.0',criar,criarRetificador:o=>criar({...o,tipo:'retificador'}),criarZener:o=>criar({...o,tipo:'zener'}),criarSchottky:o=>criar({...o,tipo:'schottky'}),criarLED:o=>criar({...o,tipo:'led'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02DiodosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02DiodosV1",false);
