;(function(){if(Object.hasOwn(K,"MPM02CapacitoresV1")||Object.hasOwn(window,"MPM02CapacitoresV1"))throw Error("Expanded namespace occupied: "+"MPM02CapacitoresV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
const tipos=['eletrolitico','ceramico','filme','variavel'];
function num(x,d,min,max,k){x=x??d;if(!Number.isFinite(x)||x<min||x>max)throw RangeError(k);return x;}
function modelo(o={}){const tipo=o.tipo??'eletrolitico';if(!tipos.includes(tipo))throw RangeError('tipo');const defaults={eletrolitico:[470e-6,25,.15,1e6,.01,.016],ceramico:[100e-9,50,.03,1e9,.006,.006],filme:[1e-6,100,.05,1e9,.012,.009],variavel:[365e-12,50,.1,1e10,.025,.018]}[tipo];const [c,v,r,l,D,H]=defaults;const C=num(o.capacitancia,c,1e-13,10,'capacitancia'),Cmin=num(o.capacitanciaMin,Math.min(C,10e-12),1e-14,C,'capacitanciaMin');return {tipo,C,Cmin,Vn:num(o.tensaoNominal,v,.1,10000,'tensaoNominal'),esr:num(o.esr,r,0,1e6,'esr'),Rleak:num(o.resFuga,l,.01,1e15,'resFuga'),D,H,polarizado:tipo==='eletrolitico',escala:num(o.escala, tipo==='variavel'?45:tipo==='ceramico'?140:75,.1,10000,'escala')};}
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e12,'tempo');const estado=f.estado??'normal',modo=f.modo??'carga';if(!['normal','aberto','curto','fuga','desmontado'].includes(estado)||!['carga','descarga','repouso'].includes(modo))throw RangeError('estado/modo');const ajuste=num(f.ajuste,.7,0,1,'ajuste'),C=d.tipo==='variavel'?d.Cmin+(d.C-d.Cmin)*ajuste:d.C,V0=num(f.tensaoInicial,modo==='descarga'?Math.min(12,d.Vn):0,-1e4,1e4,'tensaoInicial'),Vs=modo==='descarga'?0:num(f.tensao,12,-1e4,1e4,'tensao'),Rs=num(f.resFonte,1000,1e-6,1e12,'resFonte'),R=d.esr+Rs,Rl=estado==='fuga'?d.Rleak/1000:d.Rleak,aberto=estado==='aberto'||estado==='desmontado',short=estado==='curto',ligado=!aberto&&modo!=='repouso';const g=ligado?1/R:0,gl=1/Rl,tau=C/(g+gl),inf=Vs*g/(g+gl);const Vc=short?0:V0+(inf-V0)*(-Math.expm1(-t/tau)),I=ligado?(short?Vs/Rs:(Vs-Vc)/R):0,If=short?0:Vc/Rl,Ic=short?0:I-If,Vterm=short?0:aberto&&modo!=='repouso'?Vs:Vc+I*d.esr;const Pfonte=Vs*I,Pr=I*I*Rs,Pesr=short?0:I*I*d.esr,Pf=Vc*If,Pc=Vc*Ic;return {tempo:t,estado,modo,ajuste,capacitancia:C,tau,tensaoCapacitor:Vc,tensaoTerminal:Vterm,corrente:I,correnteFuga:If,correnteCapacitor:Ic,carga:C*Vc,energia:C*Vc*Vc/2,potenciaFonte:Pfonte,potenciaResFonte:Pr,potenciaESR:Pesr,potenciaFuga:Pf,potenciaArmazenada:Pc,potenciaPerdas:Pesr+Pf,sobretensao:Math.abs(Vc)>d.Vn,polaridadeInvertida:d.polarizado&&Vc<0,sentido:Math.sign(I)};}
function equivalente(cs,modo='paralelo'){if(!Array.isArray(cs)||!cs.length||!cs.every(c=>Number.isFinite(c)&&c>0)||!['serie','paralelo'].includes(modo))throw RangeError('associação');return modo==='paralelo'?cs.reduce((a,b)=>a+b,0):1/cs.reduce((a,b)=>a+1/b,0);}
const core={modelo,pose,equivalente};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02CapacitoresV1)return;
const C={verde:0x638d7b,metal:0xb9ccd3,cobre:0xc59359,die:0xe9d9ad,neg:0x73a9d2,pos:0xd99467,escuro:0x354e4b,azul:0x709bb5,vermelho:0xce6451,fluxo:0x91d9ec,realce:0xf2bd68};
function criar(o={}){const d=modelo(o),{D,H,tipo}=d,r=D/2,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.039 '+tipo;g.scale.setScalar(d.escala);function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:C[c]??c,roughness:.55,metalness:['metal','cobre'].includes(c)?.65:.05,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,a,pos,c)=>mesh(p,new T.BoxGeometry(...a),c,pos),cyl=(p,rr,h,pos,c)=>mesh(p,new T.CylinderGeometry(rr,rr,h,48),c,pos);function shell(p,rr,h,th,start,arc,c){const pf=[[rr,-h/2],[rr,h/2],[rr-th,h/2],[rr-th,-h/2],[rr,-h/2]];return mesh(p,new T.LatheGeometry(pf.map(([a,b])=>new T.Vector2(a,b)),48,start,arc),c);}
const a=part('terminalA',[-D*.5,-H*.3,0]),b=part('terminalB',[D*.5,-H*.3,0]),pa=part('eletrodoA',[-D*.7,0,0]),pb=part('eletrodoB',[D*.7,0,0]),die=part('dieletrico',[0,0,D*.85]),front=part('carcacaFrente',[0,0,D*1.4],true),back=part('carcacaTras',[0,0,-D],true),mark=part('marcacao',[0,D*.6,0],true),rot=part('rotor',[0,H*.65,0]),fault=part('falha'),dots=part('marcadores');
const spacing=D*.48,lead=D*.46,reach=-H/2-lead;for(const [p,s] of [[a,-1],[b,1]])cyl(p,D*.032,lead,[s*spacing/2,-H/2-lead/2,0],'metal');
if(tipo==='eletrolitico'){shell(front,r,H,r*.12,-PI/2,PI,'verde');shell(back,r,H,r*.12,PI/2,PI,'verde');for(const s of [-1,1])cyl(back,r*.99,H*.045,[0,s*H*.477,0],s===1?'metal':'escuro');for(let i=0;i<7;i++){const rr=r*(.18+i*.095);shell(pa,rr,H*.79,r*.014,0,TAU,'metal');shell(die,rr+r*.025,H*.81,r*.014,0,TAU,'die');shell(pb,rr+r*.05,H*.79,r*.014,0,TAU,'cobre');}box(mark,[D*.11,H*.72,D*.015],[D*.22,0,r*.89],'die');for(let i=0;i<4;i++)box(mark,[D*.07,H*.018,D*.019],[D*.22,H*(i-1.5)*.16,r*.904],'escuro');}
else if(tipo==='variavel'){const axis=cyl(rot,D*.065,H*1.22,[0,H*.08,0],'metal');function plate(p,y,start,c){mesh(p,new T.CylinderGeometry(r*.79,r*.79,H*.025,40,1,false,start,PI),c,[0,y,0]);}for(let i=0;i<6;i++){plate(pa,H*(-.36+i*.13),0,'metal');plate(rot,H*(-.295+i*.13),0,'cobre');}cyl(pb,D*.055,H*.8,[0,0,0],'cobre');for(const s of [-1,1])box(back,[D,H*.07,D],[0,s*H*.47,0],'verde');box(back,[D*.07,H,D],[D*.46,0,0],'verde');box(front,[D,H,D*.055],[0,0,D*.48],'verde');cyl(mark,D*.11,H*.1,[0,H*.68,0],'escuro');}
else {const disk=tipo==='ceramico';const thick=D*.4;const layers=tipo==='ceramico'?5:8;for(let i=0;i<layers;i++){const y=H*(-.35+i*.7/(layers-1));box(i%2?pb:pa,[D*.75,H*.035,thick*.77],[(i%2?1:-1)*D*.035,y,0],i%2?'cobre':'metal');if(i<layers-1)box(die,[D*.79,H*.045,thick*.82],[0,y+H*.35/(layers-1),0],'die');}if(disk){for(const [p,z] of [[front,thick*.46],[back,-thick*.46]]){const m=cyl(p,r,thick*.12,[0,0,z],'cobre');m.rotation.x=PI/2;}}else{for(const [p,z] of [[front,thick*.46],[back,-thick*.46]])box(p,[D,H,thick*.12],[0,0,z],'azul');for(const s of [-1,1])box(back,[D,H*.08,thick],[0,s*H*.46,0],'azul');}}
const warn=mesh(fault,new T.SphereGeometry(D*.11,16,12),'vermelho',[0,H*.69,0]);const markers=Array.from({length:20},(_,i)=>mesh(dots,new T.SphereGeometry(D*.026,10,8),i<10?'pos':'neg'));const portas={A:{pos:[-spacing/2,reach,0],normal:[0,-1,0],polaridade:d.polarizado?'+':null},B:{pos:[spacing/2,reach,0],normal:[0,-1,0],polaridade:d.polarizado?'-':null}},pontos={centro:[0,0,0],A:portas.A.pos,B:portas.B.pos,camera:[D*2,H*1.5,D*3]};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}function porta(id){if(!Object.hasOwn(portas,id))throw RangeError('porta');g.updateWorldMatrix(true,true);const p=portas[id],obj=id==='A'?a:b;return {tipo:'eletrica',polaridade:p.polaridade,pos:new T.Vector3(...p.pos).applyMatrix4(obj.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(obj.matrixWorld).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,obj] of Object.entries(pecas)){obj.position.set(...meta[id].ex).multiplyScalar(ex);obj.rotation.set(0,id==='rotor'&&tipo==='variavel'?PI*(1-st.ajuste):0,0);for(const [key,target] of [['offsets',obj.position],['rotacoes',obj.rotation]]){const val=f[key]?.[id];if(val!==undefined){if(!Array.isArray(val)||val.length!==3||!val.every(Number.isFinite))throw RangeError(key);if(key==='offsets')target.add(new T.Vector3(...val));else target.set(target.x+val[0],target.y+val[1],target.z+val[2]);}}obj.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&(id==='carcacaFrente'||id==='marcacao'))&&!(id==='falha'&&!(st.sobretensao||st.polaridadeInvertida||['aberto','curto','fuga'].includes(st.estado)))&&!(id==='marcadores'&&(!f.marcadores||ex>0));obj.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(C.realce),.65);ma.opacity=v==='transparente'&&meta[id].cover?.18:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}const count=Math.min(10,Math.round(Math.abs(st.tensaoCapacitor)/d.Vn*10));markers.forEach((m,i)=>{const j=i%10,s=i<10?-1:1;m.visible=j<count;m.position.set(s*D*.57,H*(-.38+j*.08),D*.22);m.material.color.set((s<0)===(st.tensaoCapacitor>=0)?C.pos:C.neg);});warn.scale.setScalar(1+.15*Math.sin(t*5));last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02CapacitoresV1={...core,versao:'1.0.0',criar,criarEletrolitico:o=>criar({...o,tipo:'eletrolitico'}),criarCeramico:o=>criar({...o,tipo:'ceramico'}),criarFilme:o=>criar({...o,tipo:'filme'}),criarVariavel:o=>criar({...o,tipo:'variavel'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02CapacitoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CapacitoresV1",false);
