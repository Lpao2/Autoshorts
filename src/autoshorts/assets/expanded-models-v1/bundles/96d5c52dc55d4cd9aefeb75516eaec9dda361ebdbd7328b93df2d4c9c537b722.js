;(function(){if(Object.hasOwn(K,"MPM02LubrificacaoV1")||Object.hasOwn(window,"MPM02LubrificacaoV1"))throw Error("Expanded namespace occupied: "+"MPM02LubrificacaoV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,types=['umido','seco'],faults=['normal','bombaTravada','filtroObstruido','vazamento','nivelBaixo','alivioTravado','bypassTravado'];
function num(x,d,l,h,n){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<l||x>h)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(n);return x;}
function modelo(o={}){return {tipo:pick(o.tipo,'umido',types,'tipo'),escala:num(o.escala,1,.01,100,'escala'),deslocamento:num(o.deslocamento,8e-6,1e-7,1e-3,'deslocamento'),eficiencia:num(o.eficiencia,.85,.1,1,'eficiencia'),rFiltro:num(o.rFiltro,1.2e8,1e6,1e11,'rFiltro'),rMancal:num(o.rMancal,1.8e9,1e7,1e12,'rMancal'),rBypass:num(o.rBypass,2e7,1e5,1e10,'rBypass'),rAlivio:num(o.rAlivio,3e7,1e5,1e10,'rAlivio'),pAlivio:num(o.pAlivio,400000,1e4,2e6,'pAlivio'),pBypass:num(o.pBypass,90000,1000,1e6,'pBypass')};}
function simular(t,f={},d=modelo()){
 t=Math.max(0,num(t,0,-1e7,1e7,'tempo'));const falha=pick(f.falha,'normal',faults,'falha'),rpm=num(f.rpm,2000,0,8000,'rpm'),temp=num(f.temperatura,80,0,150,'temperatura'),nivel=num(f.nivel,1,0,1,'nivel'),vel=num(f.velocidadeVisual,1,0,20,'velocidadeVisual'),dir=pick(f.direcao,1,[-1,1],'direcao');
 const mu=Math.exp(-.025*(temp-80)),effectiveNivel=falha==='nivelBaixo'?Math.min(.15,nivel):nivel,rot=falha==='bombaTravada'?0:rpm,qp=d.deslocamento*rot/60*d.eficiencia*Math.min(1,effectiveNivel/.4),rf=d.rFiltro*mu*(falha==='filtroObstruido'?45:1),rm=d.rMancal*mu,rb=d.rBypass*mu,ra=d.rAlivio*mu,gb=2/rm,gl=falha==='vazamento'?4/rm:0,G=gb+gl;
 const bp=falha!=='bypassTravado',rel=falha!=='alivioTravado',dp=q=>bp&&q*rf>d.pBypass?(q+d.pBypass/rb)/(1/rf+1/rb):q*rf,p=q=>q/G+dp(q),relief=q=>rel?Math.max(0,(p(q)-d.pAlivio)/ra):0;
 let lo=0,hi=qp;for(let i=0;i<70;i++){const q=(lo+hi)/2;if(q+relief(q)>qp)hi=q;else lo=q;}const qg=rel&&relief(qp)>0?(lo+hi)/2:qp,pg=qg/G,df=dp(qg),pp=pg+df,qf=df/rf,qb=Math.max(0,qg-qf),qr=Math.max(0,qp-qg),qm=pg*gb,ql=pg*gl,power=pp*qp;
 const pf=df*qf,pb=df*qb,pr=pp*qr,pm=pg*qm,pl=pg*ql;
 return {tipo:d.tipo,t,falha,rpm:rot,temperatura:temp,nivel:effectiveNivel,muRel:mu,vazaoBomba:qp,vazaoGaleria:qg,vazaoFiltro:qf,vazaoBypass:qb,vazaoAlivio:qr,vazaoMancais:qm,vazaoVazamento:ql,vazaoRecuperacao:d.tipo==='seco'?qm:0,pressaoBomba:pp,pressaoGaleria:pg,quedaFiltro:df,alivioAberto:qr>1e-12,bypassAberto:qb>1e-12,potenciaHidraulica:power,perdas:{filtro:pf,bypass:pb,alivio:pr,mancais:pm,vazamento:pl},pressaoBaixa:pg<80000,sobrepressao:pp>d.pAlivio*1.2,theta:dir*vel*t*rot*TAU/60};
}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02LubrificacaoV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},pontos={centro:[0,.4,0],camera:[2,1.65,3]},portas={},geos=new Set(),mats=new Set();g.name='M02.064 '+d.tipo;g.scale.setScalar(d.escala);let last,disposed=false;const C={green:0x779d86,steel:0xb9cdd0,dark:0x415e54,brass:0xc69b65,oil:0xd5a45d,return:0x9d7855,base:0x567b67},vec=x=>new T.Vector3(...x);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;pecas[id]=p;meta[id]={base,ex,cover};g.add(p);return p;}
function mesh(p,geo,c,pos=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.5,metalness:.28,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...pos);m.userData.base=mat.color.clone();m.castShadow=m.receiveShadow=true;p.add(m);geos.add(geo);mats.add(mat);return m;}
const box=(p,s,c,pos)=>mesh(p,new T.BoxGeometry(...s),c,pos),cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,pos);function disk(p,r,h,c,pos){const m=cyl(p,r,h,c,pos);m.rotation.x=PI/2;return m;}
const base=part('base',[0,-.07,0],[0,-.2,0]);box(base,[2.5,.12,1.18],C.base,[0,0,0]);
const dry=d.tipo==='seco',tank=part(dry?'tanque':'carter',[-.84,.24,0],[-.25,0,0]);const tankId=tank.name;box(tank,[.47,.08,.45],C.green,[0,-.19,0]);for(const x of [-.23,.23])box(tank,[.045,.4,.45],C.green,[x,0,0]);box(tank,[.47,.4,.04],C.green,[0,0,-.22]);const tankCover=part('tampaReservatorio',[-.84,.24,.22],[0,0,.30],true);box(tankCover,[.47,.4,.035],C.green,[0,0,0]);const oil=part('oleo',[-.84,.24,0],[0,.14,0]);box(oil,[.40,.32,.40],C.oil,[0,0,0]);
function pump(prefix,x,y){const p=part(prefix,[x,y,0],[0,0,-.18]);box(p,[.45,.32,.22],C.green,[0,0,-.04]);const cover=part(prefix+'Tampa',[x,y,.13],[0,0,.32],true);box(cover,[.45,.32,.045],C.steel,[0,0,0]);for(let j=0;j<2;j++){const q=part(prefix+'Engrenagem'+j,[x+(j?1:-1)*.095,y,.085],[0,0,.23+j*.09]);disk(q,.081,.05,C.brass,[0,0,0]);for(let i=0;i<12;i++){const k=new T.Group();k.rotation.z=i*TAU/12;q.add(k);box(k,[.024,.031,.05],C.brass,[0,.089,0]);}disk(q,.021,.085,C.steel,[0,0,0]);} }
pump('bomba',-.29,.22);if(dry){pump('recuperacao',.36,.22);const sump=part('carterSeco',[.89,.08,0],[.15,-.12,0]);box(sump,[.49,.04,.36],C.green,[0,0,0]);for(const x of [-.23,.23])box(sump,[.035,.10,.36],C.green,[x,.05,0]);box(sump,[.49,.10,.035],C.green,[0,.05,-.17]);}
const filter=part('filtro',[.26,.68,0],[0,.2,-.22]);cyl(filter,.11,.035,C.steel,[0,-.15,0]);cyl(filter,.055,.29,C.dark,[0,0,0]);for(let i=0;i<24;i++){const q=new T.Group();q.rotation.y=i*TAU/24;filter.add(q);box(q,[.023,.26,.025],C.brass,[.083,0,0]);}const fc=part('filtroCapa',[.26,.68,0],[0,.22,0],true);cyl(fc,.13,.33,C.green,[0,0,0]);
function valve(id,x,y){const q=part(id,[x,y,0],[0,.20,0]);box(q,[.20,.17,.17],C.green,[0,0,0]);const cover=part(id+'Tampa',[x,y,.10],[0,0,.22],true);box(cover,[.20,.17,.035],C.steel,[0,0,0]);const p=part(id+'Pistao',[x,y,.1],[0,0,.2]);box(p,[.06,.095,.04],C.brass,[0,0,0]);for(let i=0;i<5;i++)box(p,[.035,.009,.035],C.steel,[.05+i*.009,0,0]);}
valve('alivio',-.27,.65);valve('bypass',.56,.68);
const gallery=part('galeria',[.86,.68,0],[.22,.12,0]);box(gallery,[.40,.09,.14],C.green,[0,0,0]);for(let j=0;j<2;j++){const b=part('mancal'+j,[.78+j*.22,.44,0],[.22,0,0]);const ring=mesh(b,new T.TorusGeometry(.10,.035,12,40),C.brass);const cv=part('mancalCapa'+j,[.78+j*.22,.44,0],[.2,0,.28],true);box(cv,[.27,.28,.05],C.green,[0,0,.09]);const shaft=part('eixo'+j,[.78+j*.22,.44,0],[0,0,.25]);disk(shaft,.085,.21,C.steel,[0,0,0]);box(shaft,[.02,.065,.015],C.dark,[0,.035,.114]);}
let routes=[];function route(id,pts,c,key){const p=part(id,[0,0,0],[0,.16,.15]);const curve=new T.CatmullRomCurve3(pts.map(vec));mesh(p,new T.TubeGeometry(curve,64,.022,10,false),c);routes.push({id,curve,c,key});}
route('aspiracao',[[-.65,.17,0],[-.56,.15,.18],[-.52,.22,.18],[-.51,.22,0]],C.return,'vazaoBomba');route('pressao',[[-.29,.38,0],[-.29,.48,.16],[.14,.48,.16],[.26,.51,0]],C.oil,'vazaoBomba');route('filtrado',[[.26,.85,0],[.32,.92,.12],[.86,.92,.12],[.86,.73,0]],C.oil,'vazaoFiltro');route('desvioFiltro',[[.26,.51,0],[.56,.51,.16],[.56,.68,0],[.86,.72,0]],C.oil,'vazaoBypass');route('desvioAlivio',[[-.29,.39,0],[-.27,.65,0],[-.63,.65,.14],[-.84,.44,0]],C.return,'vazaoAlivio');for(let j=0;j<2;j++)route('alimentacao'+j,[[.78+j*.22,.64,0],[.78+j*.22,.57,.14],[.78+j*.22,.54,0]],C.oil,'vazaoMancais');route('retorno',[[.90,.31,0],[.90,.12,.25],[dry?.36:-.84,.12,.25],[dry?.36:-.84,dry?.22:.04,0]],C.return,'vazaoMancais');if(dry)route('retornoTanque',[[.36,.38,0],[.36,.41,-.29],[-.84,.41,-.29],[-.84,.44,0]],C.return,'vazaoRecuperacao');
for(const [id,parte,local,normal] of [['entrada',tankId,[0,.20,0],[0,1,0]],['saida','galeria',[.20,0,0],[1,0,0]]]){pontos[id]=local;portas[id]={parte,normal,tipo:'fluido'};}
const flow=part('fluxo');for(let j=0;j<routes.length;j++)for(let i=0;i<5;i++){const m=mesh(flow,new T.SphereGeometry(.015,10,8),routes[j].c);m.userData.route=j;m.userData.i=i;}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),e=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(k=>!meta[k].cover).forEach(k=>iso.add(k));for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.base).addScaledVector(vec(m.ex),e);let a=id.endsWith('Engrenagem0')?s.theta:id.endsWith('Engrenagem1')?-s.theta+PI/12:id.startsWith('eixo')?s.theta:0;if(id.startsWith('recuperacao')&&s.vazaoRecuperacao===0)a=0;p.rotation.set(0,0,a);if(id==='alivioPistao')p.position.x+=s.alivioAberto?.045:0;if(id==='bypassPistao')p.position.x+=s.bypassAberto?.045:0;if(id==='oleo'){p.scale.y=Math.max(.001,s.nivel);p.position.y-=.16*(1-s.nivel); }p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&m.cover);p.traverse(z=>{if(!z.isMesh)return;const a=z.material;a.color.copy(z.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf5d190),.65);a.opacity=view==='transparente'&&m.cover?.18:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;});}flow.visible=flow.visible&&f.marcadores!==false&&e<.05;for(const m of flow.children){const r=routes[m.userData.route],q=s[r.key];m.visible=q>1e-12&&pecas[r.id].visible;m.position.copy(r.curve.getPoint(((m.userData.i/5+s.t*.5*q/Math.max(s.vazaoBomba,1e-12))%1+1)%1));}for(const [id,p] of Object.entries(pecas))for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02LubrificacaoV1={...core,versao:'1.0.0',criar,criarUmido:o=>criar({...o,tipo:'umido'}),criarSeco:o=>criar({...o,tipo:'seco'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02LubrificacaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02LubrificacaoV1",false);
