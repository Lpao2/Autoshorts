;(function(){if(Object.hasOwn(K,"MPM02FusiveisV1")||Object.hasOwn(window,"MPM02FusiveisV1"))throw Error("Expanded namespace occupied: "+"MPM02FusiveisV1");})();
(function(root){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,a,b,n){x=x??d;if(!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
const defaults={vidro:{L:.020,r:.0025,In:2,R:.035,tau:1.5},ceramico:{L:.032,r:.00315,In:10,R:.008,tau:3},automotivo:{L:.019,r:.0095,In:15,R:.004,tau:2}};
function modelo(o={}){const tipo=o.tipo??'vidro',b=defaults[tipo];if(!b||!Object.hasOwn(defaults,tipo))throw RangeError('tipo');return {tipo,L:b.L,r:b.r,In:num(o.correnteNominal,b.In,.01,1000,'correnteNominal'),R:num(o.resistencia,b.R,1e-6,100,'resistencia'),tau:num(o.tauTermica,b.tau,.001,1e4,'tauTermica'),limiar:num(o.limiarTermico,1.44,1.001,100,'limiarTermico'),escala:num(o.escala,30,.001,1e4,'escala')};}
// Modelo de degrau CC: calor adimensional, resfriamento exponencial, abertura irreversível no ensaio.
function pose(t,f={},d=modelo()){t=num(t,0,0,1e8,'tempo');const estado=f.estado??'normal';if(!['normal','aberto','queimado','ponte','resistivo','desmontado'].includes(estado))throw RangeError('estado');const V=num(f.tensao,12,-1e5,1e5,'tensao'),RL=num(f.resCarga,4,0,1e9,'resCarga'),Rs=num(f.resFonte,.2,1e-6,1e9,'resFonte'),h0=num(f.calorInicial,0,0,1e8,'calorInicial');const bypass=estado==='ponte',initialOpen=estado==='aberto'||estado==='queimado'||estado==='desmontado';const R=bypass?.001:d.R*(estado==='resistivo'?10:1),Ip=V/(RL+Rs+R),hi=(Ip/d.In)**2*(R/d.R);let tf=Infinity;if(!bypass&&!initialOpen){if(h0>=d.limiar)tf=0;else if(hi>d.limiar)tf=-d.tau*Math.log1p(-(d.limiar-h0)/(hi-h0));}const fundido=estado==='queimado'||(!bypass&&!initialOpen&&t>=tf),fechado=!initialOpen&&!fundido;const dur=initialOpen?0:Math.min(t,tf),heat=h0+(hi-h0)*(-Math.expm1(-dur/d.tau)),calor=heat*Math.exp(-(t-dur)/d.tau),I=fechado?Ip:0;return {tempo:t,estado,fechado,fundido,tempoRuptura:Number.isFinite(tf)?tf:null,corrente:I,correnteProspectiva:Ip,tensaoFusivel:fechado?I*R:V,calor,limiar:d.limiar,sobrecarga:Math.abs(Ip)>d.In,i2t:Ip*Ip*dur,energiaJoule:Ip*Ip*R*dur,potenciaFusivel:I*I*R,potenciaCarga:I*I*RL,potenciaFonteInterna:I*I*Rs,potenciaFonte:V*I,resistenciaEfetiva:fechado?R:null};}
const core={modelo,pose};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02FusiveisV1)return;
function criar(o={}){const d=modelo(o),{L,r}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.045 '+d.tipo;g.scale.setScalar(d.escala);const metal=0xc6d4d8,copper=0xcba06a,green=0x6d9985,glass=0xa6d4d8,cer=0xe1d8b9;const blade=d.tipo==='automotivo';
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,col,pos=[0,0,0],met=0,opacity=1){const ma=new T.MeshStandardMaterial({color:col,metalness:met,roughness:.48,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();m.userData.opacity=opacity;p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,s,c,pos,met=0,op=1)=>mesh(p,new T.BoxGeometry(...s),c,pos,met,op);function cx(p,rad,h,c,pos,met=0,op=1,start=0,len=2*Math.PI,open=false){const m=mesh(p,new T.CylinderGeometry(rad,rad,h,40,1,open,start,len),c,pos,met,op);m.rotation.z=-Math.PI/2;return m;}
const a=part('terminalA',[-L*.3,0,0]),b=part('terminalB',[L*.3,0,0]),front=part('carcacaFrente',[0,0,r*3],true),back=part('carcacaTras',[0,0,-r*3],true),elemA=part('elementoA',[-L*.12,r,0]),elemB=part('elementoB',[L*.12,r,0]),bridge=part('elo',[0,r*2,0]),bypass=part('ponte',[0,-r*2,0]),arc=part('ruptura',[0,0,0]),marks=part('marcadores');let ports,ends,points;
if(!blade){const cap=L*.17,half=L*.5-cap;const op=d.tipo==='vidro'?.27:1,col=d.tipo==='vidro'?glass:cer;for(const [p,start] of [[front,-Math.PI/2],[back,Math.PI/2]]){cx(p,r,2*half,col,[0,0,0],0,op,start,Math.PI,true);cx(p,r*.86,2*half,col,[0,0,0],0,op,start,Math.PI,true);for(const sign of [-1,1]){const ring=mesh(p,new T.RingGeometry(r*.86,r,40,1,start+Math.PI,Math.PI),col,[sign*half,0,0],0,op);ring.rotation.y=Math.PI/2;}}
cx(a,r*1.05,cap,metal,[-L/2+cap/2,0,0],.7);cx(b,r*1.05,cap,metal,[L/2-cap/2,0,0],.7);const gap=L*.055;cx(elemA,r*.075,half+L*.02-gap,copper,[-(half+L*.02+gap)/2,0,0],.65);cx(elemB,r*.075,half+L*.02-gap,copper,[(half+L*.02+gap)/2,0,0],.65);cx(bridge,r*.075,2*gap,copper,[0,0,0],.65);cx(bypass,r*.105,2*half+L*.04,metal,[0,-r*.44,0],.65);
if(d.tipo==='ceramico'){const fill=part('enchimento',[0,-r*2.5,0]);for(let j=0;j<72;j++){const u=(j+.5)/72,angle=j*2.399963,rad=r*(.25+.47*((j*17)%31)/30);mesh(fill,new T.IcosahedronGeometry(r*.085,0),0xd9cba4,[(2*u-1)*half*.96,rad*Math.sin(angle),-Math.abs(rad*Math.cos(angle))]);}}
ports={A:{pos:[-L/2,0,0],normal:[-1,0,0]},B:{pos:[L/2,0,0],normal:[1,0,0]}};ends=[[-L/2,0,0],[L/2,0,0]];points={elemento:[0,0,0],centro:[0,0,0],camera:[L, r*4,L*1.8]};
}else{const W=L,H=.013,D=.005,dx=W*.25,yy=H*.1;for(const [p,z] of [[front,D*.38],[back,-D*.38]]){box(p,[W,H,D*.24],green,[0,H*.12,z],0,.8);for(const sign of [-1,1])box(p,[W*.08,H,D*.5],green,[sign*W*.46,H*.12,Math.sign(z)*D*.12],0,.8);box(p,[W*.84,H*.1,D*.5],green,[0,H*.57,Math.sign(z)*D*.12],0,.8);}for(const [p,x] of [[a,-dx],[b,dx]])box(p,[W*.17,H*.95,D*.2],metal,[x,-H*.37,0],.7);box(elemA,[dx-W*.06,H*.10,D*.18],copper,[-(dx+W*.06)/2,yy,0],.6);box(elemB,[dx-W*.06,H*.10,D*.18],copper,[(dx+W*.06)/2,yy,0],.6);box(bridge,[W*.12,H*.065,D*.18],copper,[0,yy,0],.6);box(bypass,[2*dx,H*.12,D*.18],metal,[0,yy-H*.15,0],.6);ports={A:{pos:[-dx,-H*.845,0],normal:[0,-1,0]},B:{pos:[dx,-H*.845,0],normal:[0,-1,0]}};ends=[ports.A.pos,[-dx,yy,0],[dx,yy,0],ports.B.pos];points={elemento:[0,yy,0],centro:[0,0,0],camera:[L,L,L*1.8]};}
const spark=mesh(arc,new T.SphereGeometry(blade?L*.04:r*.22,12,8),0x583a2b,points.elemento);const dots=Array.from({length:12},()=>mesh(marks,new T.SphereGeometry(blade?L*.012:r*.11,10,8),0x8bdde9));const path=new T.CurvePath();for(let j=1;j<ends.length;j++)path.add(new T.LineCurve3(new T.Vector3(...ends[j-1]),new T.Vector3(...ends[j])));Object.entries(ports).forEach(([k,p])=>points[k]=p.pos);let last,disposed=false;
function ponto(id){if(!Object.hasOwn(points,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
function porta(id){if(!Object.hasOwn(ports,id))throw RangeError('porta');g.updateWorldMatrix(true,true);const p=ports[id],m=(id==='A'?a:b).matrixWorld;return {tipo:'eletrica',pos:new T.Vector3(...p.pos).applyMatrix4(m).toArray(),normal:new T.Vector3(...p.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),toSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=toSet(f.destaque),iso=toSet(f.isolar);if(v==='isolado'&&!iso.size)['elementoA','elementoB','elo'].forEach(x=>iso.add(x));const hot=clamp(st.calor/st.limiar,0,1);for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const z=f[key]?.[id];if(z!==undefined){if(!Array.isArray(z)||z.length!==3||!z.every(Number.isFinite))throw RangeError(key);target.set(target.x+z[0],target.y+z[1],target.z+z[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='elo'&&(st.fundido||st.estado==='aberto'))&&!(id==='ponte'&&st.estado!=='ponte')&&!(id==='ruptura'&&!st.fundido)&&!(id==='marcadores'&&(!f.marcadores||!st.corrente||ex>0||st.estado==='ponte'));p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(id.startsWith('elemento')||id==='elo')ma.color.lerp(new T.Color(0xe17c43),hot*.75);if(hi.has(id))ma.color.lerp(new T.Color(0xf5c27c),.55);ma.opacity=v==='transparente'&&meta[id].cover?.15:m.userData.opacity;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}const speed=num(f.velocidadeMarcadores,1,0,100,'velocidadeMarcadores');dots.forEach((m,j)=>m.position.copy(path.getPoint(((j/dots.length+t*speed*Math.sign(st.corrente))%1+1)%1)));last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02FusiveisV1={...core,versao:'1.0.0',criar,criarVidro:o=>criar({...o,tipo:'vidro'}),criarCeramico:o=>criar({...o,tipo:'ceramico'}),criarAutomotivo:o=>criar({...o,tipo:'automotivo'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02FusiveisV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02FusiveisV1",false);
