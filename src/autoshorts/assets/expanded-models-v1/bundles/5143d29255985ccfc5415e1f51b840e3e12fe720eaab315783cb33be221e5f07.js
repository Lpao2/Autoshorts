;(function(){if(Object.hasOwn(K,"MPM02TransistoresV1")||Object.hasOwn(window,"MPM02TransistoresV1"))throw Error("Expanded namespace occupied: "+"MPM02TransistoresV1");})();
(function(root){'use strict';
const tipos=['npn','pnp','nmos','pmos'], estados=['normal','aberto','curto','fuga','desmontado'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,n)=>((x%n)+n)%n;
function num(v,d,a,b,k){v=v??d;if(!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v;}
function modelo(o={}){const tipo=o.tipo??'npn';if(!tipos.includes(tipo))throw RangeError('tipo');const mos=tipo.endsWith('mos'),s=tipo==='pnp'||tipo==='pmos'?-1:1;return {tipo,mos,s,beta:num(o.beta,100,1,10000,'beta'),Vbe:num(o.vbe,.7,.05,5,'vbe'),V0:num(o.vceJoelho,.12,0,2,'vceJoelho'),Ron:num(o.resSaturacao,.5,.001,1e5,'resSaturacao'),Vth:num(o.limiar,2,.05,20,'limiar'),Kp:num(o.kp,.12,1e-7,100,'kp'),Rleak:num(o.resFuga,1e8,1,1e13,'resFuga'),Pn:num(o.potenciaNominal,mos?2:.5,.001,1e4,'potenciaNominal'),In:num(o.correnteNominal,mos?3:.2,.001,1e4,'correnteNominal'),Vmax:num(o.tensaoNominal,mos?40:30,.1,1e5,'tensaoNominal'),W:mos?.010:.005,H:mos?.010:.005,D:mos?.004:.004,escala:num(o.escala,mos?80:150,.01,1e4,'escala')};}
// Magnitudes referidas ao emissor/source. PNP/PMOS espelham sinais na saída.
function caracteristica(v,u,d,estado='normal',rb=1000){v=num(v,0,0,1e6,'vSaida');u=num(u,0,0,1e4,'controle');rb=num(rb,1000,.001,1e10,'resControle');if(!estados.includes(estado))throw RangeError('estado');if(estado==='aberto'||estado==='desmontado')return 0;if(estado==='curto')return v/.02;const fuga=v/d.Rleak*(estado==='fuga'?1000:1);if(!d.mos){const ib=Math.max(0,(u-d.Vbe)/rb);return fuga+Math.min(d.beta*ib,Math.max(0,(v-d.V0)/d.Ron));}const ov=Math.max(0,u-d.Vth),a=Math.min(v,ov);return fuga+d.Kp*(ov*a-.5*a*a);}
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e9,'tempo');const estado=f.estado??'normal',modo=f.modo??'cc';if(!estados.includes(estado)||!['cc','pulso'].includes(modo))throw RangeError('modo/estado');const V=num(f.tensao,12,0,1e5,'tensao'),U=num(f.controle,5,0,1e4,'controle'),R=num(f.resCarga,220,.001,1e10,'resCarga'),Rb=num(f.resControle,1000,.001,1e10,'resControle'),freq=num(f.frequencia,1,0,1e6,'frequencia'),duty=num(f.duty,.5,0,1,'duty'),fase=num(f.fase,0,-1e6,1e6,'fase');const u=modo==='pulso'&&mod(t*freq+fase,1)>=duty?0:U;let l=0,h=V;for(let j=0;j<64;j++){const m=(l+h)/2;if(m+R*caracteristica(m,u,d,estado,Rb)>V)h=m;else l=m;}const off=estado==='aberto'||estado==='desmontado',short=estado==='curto',v=off?V:short?V*.02/(R+.02):(l+h)/2,i=off?0:caracteristica(v,u,d,estado,Rb),ib=!d.mos&&!off&&!short?Math.max(0,(u-d.Vbe)/Rb):0,vc=d.mos||off||short?u:Math.min(u,d.Vbe),ov=Math.max(0,u-d.Vth),canal=Math.max(0,i-v/d.Rleak*(estado==='fuga'?1000:1));let regiao=off?'aberto':short?'curto':d.mos?ov===0?'corte':v<ov?'linear':'saturacao':ib===0?'corte':d.beta*ib>Math.max(0,(v-d.V0)/d.Ron)+1e-10?'saturacao':'ativa';const p=v*i+vc*ib,pc=R*i*i,pr=Rb*ib*ib;return {tempo:t,estado,modo,regiao,tensaoFonte:d.s*V,tensaoSaida:d.s*v,tensaoControleFonte:d.s*u,tensaoControle:d.s*vc,correnteSaida:d.s*i,correnteControle:d.s*ib,correnteComum:-d.s*(i+ib),potenciaTransistor:p,potenciaCarga:pc,potenciaResControle:pr,potenciaFontes:V*i+u*ib,canal:off||short?0:clamp(canal/d.In,0,1),sobrecarga:p>d.Pn||i>d.In||v>d.Vmax};}
function curva(d,u,min=0,max=12,n=201,estado='normal',rb=1000){num(min,0,0,1e5,'min');num(max,12,min,1e5,'max');if(!Number.isInteger(n)||n<2||n>10001)throw RangeError('amostras');return Array.from({length:n},(_,j)=>{const v=min+(max-min)*j/(n-1);return {v:d.s*v,i:d.s*caracteristica(v,u,d,estado,rb)};});}
const core={modelo,pose,caracteristica,curva};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02TransistoresV1)return;
function criar(o={}){const d=modelo(o),{W,H,D,mos,s}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.042 '+d.tipo;g.scale.setScalar(d.escala);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color:c,roughness:.55,metalness:metal,side:T.DoubleSide}),m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,size,c,pos,metal=0)=>mesh(p,new T.BoxGeometry(...size),c,pos,metal),tube=(p,pts,r,c)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),32,r,8,false),c,[0,0,0],.5);
const names=mos?['G','D','S']:['B','C','E'],silver=0xb9cbd0,gold=0xd4af75,nc=0x72b1c7,pc=0xcf8b77,body=0x40594e;const front=part('carcacaFrente',[0,0,D*1.5],true),back=part('carcacaTras',[0,0,-D*1.5],true),lead=part('suporte',[0,-H*.4,-D*.3]),chip=part('substrato',[0,H*.6,0]),reg=part('regioes',[0,H*.35,D*.7]),gate=part('controle',[W*.5,H*.65,0]),j=part('juncao',[0,0,D*1.1]),wire=part('ligacoes',[0,H*.5,D*.6]),channel=part('canal'),markers=part('marcadores'),warning=part('falha');
// Carcaça em duas metades com cavidade ilustrativa (não é molde industrial).
box(back,[W,H,D*.22],body,[0,H*.1,-D*.38]);box(front,[W,H,D*.22],body,[0,H*.1,D*.38]);for(const p of [front,back]){const z=p===front?D*.19:-D*.19;for(const k of [-1,1])box(p,[W*.10,H,D*.16],body,[k*W*.45,H*.1,z]);box(p,[W*.8,H*.1,D*.16],body,[0,H*.55,z]);box(p,[W*.8,H*.1,D*.16],body,[0,-H*.35,z]);}
if(mos)box(back,[W*.84,H*.44,D*.12],silver,[0,H*.76,-D*.3],.75);
box(lead,[W*.58,H*.5,D*.095],silver,[0,H*.06,-D*.12],.7);const ports={},pinGroups={};names.forEach((id,i)=>{const x=(i-1)*W*.31,p=part('terminal'+id,[(i-1)*W*.25,-H*.5,0]);pinGroups[id]=p;box(p,[W*.10,H*.97,D*.11],silver,[x,-H*.82,0],.7);box(p,[W*.10,H*.36,D*.11],silver,[x,-H*.18,0],.7);ports[id]={pos:[x,-H*1.305,0],normal:[0,-1,0],funcao:i===0?'controle':i===1?'saida':'comum'};});
box(chip,[W*.56,H*.43,D*.13],0x71857c,[0,H*.18,0]);const majority=s===1?nc:pc,minority=s===1?pc:nc;let active;
if(!mos){box(reg,[W*.18,H*.29,D*.10],majority,[-W*.18,H*.18,D*.10]);box(reg,[W*.12,H*.29,D*.10],minority,[0,H*.18,D*.10]);box(reg,[W*.18,H*.29,D*.10],majority,[W*.18,H*.18,D*.10]);for(const x of [-W*.075,W*.075])box(j,[W*.02,H*.29,D*.11],0xe8d6a4,[x,H*.18,D*.105]);box(gate,[W*.09,H*.09,D*.06],gold,[0,H*.33,D*.19],.6);active=box(channel,[W*.44,H*.045,D*.025],0x8bd8c4,[0,H*.18,D*.18]);tube(wire,[[0,H*.33,D*.22],[-W*.29,H*.40,D*.24],[-W*.31,-H*.02,D*.08]],W*.013,gold);tube(wire,[[W*.18,H*.18,D*.22],[W*.32,H*.39,D*.27],[W*.31,-H*.02,D*.08]],W*.013,gold);tube(wire,[[-W*.18,H*.18,D*.22],[-W*.10,H*.06,D*.26],[0,-H*.02,D*.08]],W*.013,gold);
}else{box(reg,[W*.52,H*.29,D*.10],minority,[0,H*.18,D*.10]);for(const x of [-W*.18,W*.18])box(reg,[W*.14,H*.105,D*.115],majority,[x,H*.27,D*.12]);box(j,[W*.21,H*.035,D*.13],0xe8d6a4,[0,H*.324,D*.13]);box(gate,[W*.21,H*.047,D*.12],gold,[0,H*.37,D*.13],.55);active=box(channel,[W*.24,H*.026,D*.025],0x8bd8c4,[0,H*.267,D*.19]);tube(wire,[[0,H*.37,D*.21],[-W*.31,H*.44,D*.28],[-W*.31,-H*.02,D*.08]],W*.013,gold);tube(wire,[[-W*.18,H*.27,D*.22],[-W*.12,H*.35,D*.28],[0,-H*.02,D*.08]],W*.013,gold);tube(wire,[[W*.18,H*.27,D*.22],[W*.31,H*.40,D*.26],[W*.31,-H*.02,D*.08]],W*.013,gold);}
const dots=Array.from({length:12},()=>mesh(markers,new T.SphereGeometry(W*.023,10,8),0x82d5e8)),warn=mesh(warning,new T.SphereGeometry(W*.09,16,12),0xd27a50,[W*.44,H*.56,D*.35]);const pontos={centro:[0,0,0],juncao:[0,H*.18,D*.12],camera:[W*2,H*1.2,W*3],...Object.fromEntries(names.map(n=>[n,ports[n].pos]))};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){if(!Object.hasOwn(ports,id))throw RangeError('porta');g.updateWorldMatrix(true,true);const p=ports[id],m=pinGroups[id].matrixWorld;return {tipo:'eletrica',funcao:p.funcao,pos:new T.Vector3(...p.pos).applyMatrix4(m).toArray(),normal:new T.Vector3(...p.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);if(v==='isolado'&&!iso.size)iso.add('regioes');for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const val=f[key]?.[id];if(val!==undefined){if(!Array.isArray(val)||val.length!==3||!val.every(Number.isFinite))throw RangeError(key);target.set(target.x+val[0],target.y+val[1],target.z+val[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='marcadores'&&(!f.marcadores||Math.abs(st.correnteSaida)<1e-6||ex>0))&&!(id==='canal'&&(st.canal===0||ex>0))&&!(id==='falha'&&st.estado==='normal'&&!st.sobrecarga);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf1b96e),.65);ma.opacity=v==='transparente'&&meta[id].cover?.16:id==='canal'?.3+.7*st.canal:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}active.material.emissive.setHex(0x449b86);active.material.emissiveIntensity=st.canal*1.8;const speed=num(f.velocidadeMarcadores,1,0,100,'velocidadeMarcadores');const path=[[0,-H*1.3,D*.25],[0,H*.13,D*.25],[W*.31,H*.13,D*.25],[W*.31,-H*1.3,D*.25]];dots.forEach((m,k)=>{const u=mod(k/dots.length+t*.35*speed*s,1)*3,i=Math.min(2,Math.floor(u)),a=path[i],b=path[i+1];m.position.set(...a.map((x,j)=>x+(b[j]-x)*(u-i)));});warn.scale.setScalar(1+.1*Math.sin(t*5));last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TransistoresV1={...core,versao:'1.0.0',criar,criarNPN:o=>criar({...o,tipo:'npn'}),criarPNP:o=>criar({...o,tipo:'pnp'}),criarNMOS:o=>criar({...o,tipo:'nmos'}),criarPMOS:o=>criar({...o,tipo:'pmos'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TransistoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TransistoresV1",false);
