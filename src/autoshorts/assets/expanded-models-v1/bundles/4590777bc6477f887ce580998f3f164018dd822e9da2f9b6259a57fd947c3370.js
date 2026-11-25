;(function(){if(Object.hasOwn(K,"MPM02ResidencialV1")||Object.hasOwn(window,"MPM02ResidencialV1"))throw Error("Expanded namespace occupied: "+"MPM02ResidencialV1");})();
(function(root){'use strict';
const tipos=['quadro','ambiente','residencia'], ids=['luz','tomadas','carga'], falhas=['normal','sobrecarga','curto','fuga','neutroAberto'];
const num=(v,d,min,max,k)=>{v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)throw RangeError(k);return v;};
const pick=(v,d,a,k)=>{v=v===undefined?d:v;if(!a.includes(v))throw RangeError(k);return v;};
function modelo(o={}){return Object.freeze({tipo:pick(o.tipo,'residencia',tipos,'tipo'),escala:num(o.escala,1,.01,1000,'escala'),largura:2.2,altura:1.55,profundidade:.85});}
// Ensaio ideal RMS, falha constante a partir de t=0; tempos fictícios, não curvas normativas.
function simular(t,f={},d=modelo()){num(t,0,0,1e9,'tempo');const V=num(f.tensao,127,0,250,'tensao'),fault=pick(f.falha,'normal',falhas,'falha'),target=pick(f.circuito,'tomadas',ids,'circuito'),main=pick(f.geral,true,[true,false],'geral'),dr=pick(f.dr,true,[true,false],'dr'),reset=pick(f.reset,false,[true,false],'reset'),lim=num(f.limiarDR,.03,.001,1,'limiarDR'),delay=num(f.tempoDR,.04,.001,10,'tempoDR'),leakR=num(f.resFuga,2000,1,1e7,'resFuga'),shortR=num(f.resCurto,.5,.01,100,'resCurto');
const branches=ids.map((id,j)=>{const on=pick(f.ligados?.[id],true,[true,false],id),P=num(f.potencias?.[id],[80,500,1500][j],0,20000,id),rating=num(f.limites?.[id],[10,16,20][j],.1,200,id),hit=id===target&&fault!=='normal'&&!reset;const neutral=!(hit&&fault==='neutroAberto');const load=on&&neutral&&V>0?(hit&&fault==='curto'?V/shortR:P/V*(hit&&fault==='sobrecarga'?8:1)):0;const leak=on&&hit&&fault==='fuga'?V/leakR:0;const prospective=load+leak;const tripTime=prospective>=rating*5?.02:prospective>rating?1:Infinity;return {id,on,P,rating,neutral,load,leak,prospective,tripTime,hit};});
// DR only sees leakage while branch is supplied; simultaneous threshold events use DR priority.
const tripsBeforeDR=branches.filter(b=>b.tripTime<delay);const diffAtDelay=branches.reduce((s,b)=>s+(tripsBeforeDR.includes(b)?0:b.leak),0);const drTrip=main&&dr&&diffAtDelay>=lim&&t>=delay;const out=branches.map(b=>{const trip=main&&t>=b.tripTime&&(!drTrip||b.tripTime<delay);const live=main&&!drTrip&&!trip&&V>0;const load=live?b.load:0,leak=live?b.leak:0;return {id:b.id,ligado:b.on,disjuntorAberto:trip,energizado:live,tensao:live?V:0,correnteFase:load+leak,correnteNeutro:load,correnteFuga:leak,correnteProspectiva:main?b.prospective:0,potenciaCarga:V*load,potenciaFuga:V*leak};});const sum=k=>out.reduce((s,b)=>s+b[k],0),i=sum('correnteFase'),n=sum('correnteNeutro'),leak=sum('correnteFuga'),p=sum('potenciaCarga'),loss=sum('potenciaFuga');return {tipo:d.tipo,tempo:t,falha:fault,circuito:target,tensao:V,geral:main,drHabilitado:dr,drAberto:drTrip,ramais:out,correnteFase:i,correnteNeutro:n,correntePE:leak,correnteDiferencial:leak,potenciaEntrada:V*i,potenciaCarga:p,potenciaFuga:loss};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02ResidencialV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},pontos={centro:[0,.7,0],camera:[2,2.3,3]},portas={},geos=new Set(),mats=new Set(),lamps=[],levers=[],markers=[];let last,disposed=false;g.name='M02.057 '+d.tipo;g.scale.setScalar(d.escala);const C={wall:0xe3d6ba,green:0x759782,metal:0xb2c4c6,dark:0x354b42,light:0xe9e4d5,L:0xbd7754,N:0x69a9c8,PE:0x6b9c65};const vec=a=>new T.Vector3(...a);function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}function mesh(p,geo,c,pos,metal=0){const ma=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.6}),m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}const box=(p,sz,c,pos,met=0)=>mesh(p,new T.BoxGeometry(...sz),c,pos,met);const cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,.2);function rod(p,a,b,r,c){const A=vec(a),B=vec(b),v=B.clone().sub(A),m=mesh(p,new T.CylinderGeometry(r,r,v.length(),10),c,A.clone().add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
const wall=part('parede',[0,0,-.35]);if(d.tipo!=='quadro'){box(wall,[2.2,1.55,.055],C.wall,[0,.775,-.075]);box(wall,[2.2,.045,.85],0xa49c7b,[0,.0225,.3]);if(d.tipo==='residencia'){const divis=part('divisoria',[.25,0,0]);box(divis,[.045,.95,.50],C.wall,[.39,.50,.45]);const roof=part('cobertura',[0,.35,0],true);box(roof,[2.2,.055,.85],0xa0aa91,[0,1.55,.3]);}}else box(wall,[.66,.64,.045],C.wall,[-.53,.97,-.05]);
const x0=-.55,y0=.98,z=.07;const panel=part('quadro',[0,0,-.12]);box(panel,[.57,.55,.07],C.green,[x0,y0,z]);const cover=part('tampa',[0,0,.32],true);box(cover,[.59,.57,.035],C.light,[x0,y0,z+.12]);const rail=part('trilho',[0,.08,.07]);box(rail,[.51,.045,.025],C.metal,[x0,y0,z+.05],.6);
for(let j=0;j<5;j++){const id=j===0?'geral':j===1?'dr':'disjuntor_'+ids[j-2],x=x0-.22+j*.11,p=part(id,[(j-2)*.045,.11,.18]);box(p,[.097,.19,.075],C.light,[x,y0,z+.087]);const m=box(p,[.045,.055,.024],C.dark,[x,y0,z+.135]);levers.push({id,m,y:y0});for(const dy of [-.075,.075]){const m=cyl(p,.012,.009,C.metal,[x,y0+dy,z+.13]);m.rotation.x=Math.PI/2;}if(j===1)box(p,[.025,.022,.012],0xd3a263,[x+.029,y0-.046,z+.137]);}
for(const [j,id] of ['N','PE'].entries()){const p=part('barra'+id,[0,-.12,.12]);box(p,[.45,.025,.042],C[id],[x0,y0-.17-j*.045,z+.06]);for(let k=0;k<7;k++){const m=cyl(p,.009,.008,C.metal,[x0-.2+k*.065,y0-.17-j*.045,z+.088]);m.rotation.x=Math.PI/2;}}
for(let j=0;j<3;j++){const id=ids[j],x=.17+j*.36,y=j===0?1.31:j===1?.58:.33,device=part('carga_'+id,[.12,.07,.25]);if(d.tipo==='quadro'){box(device,[.20,.095,.055],C.light,[x,.98,.10]);}else if(j===0){box(device,[.24,.06,.16],C.metal,[x,y,.10]);const m=cyl(device,.085,.07,0xe9d49c,[x,y-.06,.1]);lamps.push({id,m});}else if(j===1){box(device,[.20,.18,.045],C.light,[x,y,.07]);for(const dx of [-.045,.045]){const m=cyl(device,.019,.018,C.dark,[x+dx,y,.101]);m.rotation.x=Math.PI/2;}}else{box(device,[.28,.29,.27],C.green,[x,y,.19]);box(device,[.17,.035,.013],C.dark,[x,y+.07,.333]);}
const endY=d.tipo==='quadro'?.98:y;for(let k=0;k<3;k++){const type=['L','N','PE'][k],p=part('fio_'+id+'_'+type,[0,(k-1)*.08,.1]);const sx=x0+k*.025+.015*j,sy=y0-.12-k*.028,yy=endY+.03-k*.027,zz=.18+k*.022;const route=[[sx,sy,zz],[sx,yy,zz],[x-.05+k*.025,yy,zz]];for(let a=1;a<route.length;a++)if(vec(route[a]).distanceTo(vec(route[a-1]))>1e-8)rod(p,route[a-1],route[a],.007,C[type]);const m=cyl(p,.012,.012,type==='PE'?0xe7ca72:0x9bd5dc,[sx,yy,zz]);markers.push({id,type,m,sx,ex:x-.05+k*.025,yy,zz});const name=id+'_'+type;pontos[name]=[x-.05+k*.025,yy,zz];portas[name]={parte:'fio_'+id+'_'+type,normal:[1,0,0],tipo:'eletrica',condutor:type};}}
const s=(x)=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=s(f.destaque),iso=s(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(id=>!meta[id].cover).forEach(id=>iso.add(id));for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const a=m.material;a.color.copy(m.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf0d398),.65);a.opacity=meta[id].cover&&view==='transparente'?.14:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;a.emissive.set(0);});}for(const a of levers){const off=a.id==='geral'?!st.geral:a.id==='dr'?st.drAberto:st.ramais.find(b=>'disjuntor_'+b.id===a.id).disjuntorAberto;a.m.position.y=a.y+(off?-.032:.032);a.m.rotation.x=off?-.25:.25;}for(const a of lamps)a.m.material.emissive.set(st.ramais.find(b=>b.id===a.id).potenciaCarga>0?0xe7bd68:0);for(const a of markers){const b=st.ramais.find(b=>b.id===a.id),i=b[a.type==='L'?'correnteFase':a.type==='N'?'correnteNeutro':'correnteFuga'];a.m.visible=f.marcadores!==false&&i>1e-8;const q=(t*2+(a.type==='N'?.5:0))%1;a.m.position.x=a.type==='N'?a.ex+(a.sx-a.ex)*q:a.sx+(a.ex-a.sx)*q;}last=st;return st;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02ResidencialV1={...core,versao:'1.0.0',criar,criarQuadro:o=>criar({...o,tipo:'quadro'}),criarAmbiente:o=>criar({...o,tipo:'ambiente'}),criarResidencia:o=>criar({...o,tipo:'residencia'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02ResidencialV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02ResidencialV1",false);
