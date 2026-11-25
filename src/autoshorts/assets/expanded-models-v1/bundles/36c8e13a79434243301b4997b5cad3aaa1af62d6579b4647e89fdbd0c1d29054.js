;(function(){if(Object.hasOwn(K,"MPM02RelesV1")||Object.hasOwn(window,"MPM02RelesV1"))throw Error("Expanded namespace occupied: "+"MPM02RelesV1");})();
(function(root){'use strict';
const tipos=['rele','contator'],falhas=['normal','bobinaAberta','soldado','travado','resistivo','desmontado'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,a,b,k){x=x??d;if(!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function modelo(o={}){const tipo=o.tipo??'rele';if(!tipos.includes(tipo))throw RangeError('tipo');const c=tipo==='contator',Vn=num(o.tensaoNominal,24,.1,1000,'tensaoNominal'),R=num(o.resBobina,c?120:400,.01,1e7,'resBobina'),L=num(o.indutancia,c?1.2:2,.000001,1e4,'indutancia'),pickup=num(o.limiarAcionar,.75,.01,1,'limiarAcionar'),release=num(o.limiarSoltar,.25,0,pickup-.001,'limiarSoltar');return {tipo,c,Vn,R,L,pickup,release,curso:num(o.curso,c?.005:.003,.0005,.008,'curso'),tempoMov:num(o.tempoMov,.018,.0001,10,'tempoMov'),Rc:num(o.resContato,.025,.00001,100,'resContato'),In:num(o.correnteNominal,c?12:5,.001,1e4,'correnteNominal'),W:c?.085:.04,H:c?.085:.052,D:c?.058:.032,escala:num(o.escala,c?12:18,.01,1e4,'escala')};}
// Degrau de tensão, estado inicial explicitamente fornecido. Sem memória de frames.
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e9,'tempo');const estado=f.estado??'normal';if(!falhas.includes(estado))throw RangeError('estado');const ini=f.inicialAcionado??false;if(typeof ini!=='boolean')throw TypeError('inicialAcionado');const V=num(f.tensaoBobina,d.Vn,0,1e5,'tensaoBobina'),Vs=num(f.tensaoCarga,24,-1e5,1e5,'tensaoCarga'),Rl=num(f.resCarga,12,.001,1e10,'resCarga');const off=estado==='bobinaAberta'||estado==='desmontado',i0=ini?d.Vn/d.R:0,inf=off?0:V/d.R,tau=d.L/d.R,I=off?0:inf+(i0-inf)*Math.exp(-t/tau),threshold=(ini?d.release:d.pickup)*d.Vn/d.R;
const cross=ini?inf<threshold:inf>threshold;let tc=cross?(off?0:-tau*Math.log((threshold-inf)/(i0-inf))):null;let x=ini?1:0;if(tc!==null&&t>tc)x=ini?1-clamp((t-tc)/d.tempoMov,0,1):clamp((t-tc)/d.tempoMov,0,1);if(estado==='soldado')x=1;if(estado==='travado')x=ini?1:0;if(estado==='desmontado')x=0;
const na=x>=1-1e-10&&estado!=='desmontado',nf=x<=1e-10&&estado!=='desmontado',rc=d.Rc*(estado==='resistivo'?40:1),contactos={};const add=(id,fechado)=>{const i=fechado?Vs/(Rl+rc):0;contactos[id]={fechado,corrente:i,tensaoContato:fechado?i*rc:Vs,potencia:i*i*rc,potenciaCarga:i*i*Rl};};if(d.c){for(let j=1;j<=3;j++)add('NA'+j,na);add('NFaux',nf);}else{add('NA',na);add('NF',nf);}const soma=Object.values(contactos).reduce((a,c)=>a+c.corrente,0),pc=Object.values(contactos).reduce((a,c)=>a+c.potencia,0),pl=Object.values(contactos).reduce((a,c)=>a+c.potenciaCarga,0);const vb=off?0:V-d.R*I;return {tempo:t,estado,acionado:na,posicao:x,deslocamento:x*d.curso,tempoLimiar:tc,correnteBobina:I,tensaoBobina:V,potenciaBobina:I*I*d.R,potenciaIndutiva:vb*I,energiaMagnetica:.5*d.L*I*I,potenciaFonteBobina:V*I,contatos:contactos,correnteTotal:soma,potenciaContatos:pc,potenciaCargas:pl,potenciaFonteCarga:Vs*soma,sobrecarga:Object.values(contactos).some(c=>Math.abs(c.corrente)>d.In)};}
const core={modelo,pose};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02RelesV1)return;
function criar(o={}){const d=modelo(o),{W,H,D,curso,c}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.043 '+d.tipo;g.scale.setScalar(d.escala);const green=0x638f7d,silver=0xbacbd0,gold=0xd0ac76,dark=0x455b52,copper=0xc5834b;function part(id,ex=[0,0,0],cover=false,moving=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover,moving};return p;}
function mesh(p,geo,col,pos=[0,0,0],metal=0){const ma=new T.MeshStandardMaterial({color:col,roughness:.53,metalness:metal,side:T.DoubleSide}),m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}const box=(p,size,col,pos,met=0)=>mesh(p,new T.BoxGeometry(...size),col,pos,met),cyl=(p,r,h,col,pos,met=0)=>mesh(p,new T.CylinderGeometry(r,r,h,24),col,pos,met),tube=(p,pts,r,col)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),Math.max(24,pts.length*2),r,8,false),col,[0,0,0],.55);
const base=part('base',[0,-H*.5,0]),tras=part('carcacaTras',[0,0,-D],true),frente=part('carcacaFrente',[0,0,D],true),bob=part('bobina',[-W*.65,0,0]),nuc=part('nucleo',[0,-H*.4,-D*.2]),arm=part('armadura',[0,H*.6,0],false,true),spring=part('mola',[W*.65,0,0]),link=part('suporteMovel',[0,H*.4,D*.5],false,true),mark=part('marcadores'),warn=part('falha');
box(base,[W,H*.12,D],green,[0,-H*.42,0]);box(tras,[W,H*.85,D*.09],green,[0,H*.035,-D*.455]);box(frente,[W,H*.85,D*.09],green,[0,H*.035,D*.455]);for(const s of [-1,1]){box(tras,[W*.07,H*.85,D*.42],green,[s*W*.465,H*.035,-D*.21]);box(frente,[W*.07,H*.85,D*.42],green,[s*W*.465,H*.035,D*.21]);}for(const p of [tras,frente])box(p,[W,H*.07,D*.5],green,[0,H*.46,p===tras?-D*.25:D*.25]);
const cy=-H*.16,cz=-D*.16,cr=Math.min(W*.21,D*.23),ch=H*.29;for(const y of [cy-ch*.52,cy+ch*.52])cyl(bob,cr*1.13,H*.037,dark,[0,y,cz]);cyl(bob,cr*.53,ch,dark,[0,cy,cz]);const pts=Array.from({length:481},(_,j)=>{const u=j/480,a=u*Math.PI*32;return [cr*Math.cos(a),cy-ch*.45+u*ch*.9,cz+cr*Math.sin(a)];});tube(bob,pts,Math.min(cr*.055,ch/45),copper);box(nuc,[W*.55,H*.07,D*.36],silver,[0,-H*.36,cz],.65);cyl(nuc,cr*.48,ch*1.28,silver,[0,cy,cz],.65);box(arm,[W*.56,H*.065,D*.43],silver,[0,cy+ch*.64+curso+H*.0325,cz],.65);
const linkY=H*.22;box(link,[W*.83,H*.045,D*.15],dark,[0,linkY, D*.19]);box(link,[W*.065,H*.23,D*.12],dark,[0,linkY-H*.115,0]);
// Mola dinâmica como segmentos de uma hélice, sem recriação de malhas por frame.
const sy=-H*.29,sTop=linkY-H*.04,sx=-W*.37,sz=-D*.21,sr=W*.055,sw=W*.009;const segs=Array.from({length:72},()=>cyl(spring,sw,1,silver,[0,0,0],.6));
const ports={},pins={},contacts={};let braidSegment=null;function terminal(id,x,z,y,normal){const p=part('terminal'+id,[x*.35,-H*.3,z*.5]);box(p,[W*.10,H*.10,D*.11],gold,[x,y-normal[1]*H*.05,z],.65);ports[id]={pos:[x,y,z],normal,funcao:id.startsWith('A')?'bobina':'contato'};pins[id]=p;return p;}
terminal('A1',-W*.25,-D*.25,-H*.52,[0,-1,0]);terminal('A2',W*.25,-D*.25,-H*.52,[0,-1,0]);
const coilwire=part('ligacoesBobina');tube(coilwire,[[-W*.25,-H*.47,-D*.25],[-W*.34,cy-ch*.45,cz-D*.12],[cr,cy-ch*.45,cz]],W*.008,copper);tube(coilwire,[[W*.25,-H*.47,-D*.25],[W*.34,cy+ch*.45,cz],[cr,cy+ch*.45,cz]],W*.008,copper);
const top=H*.21,pad=H*.035,zz=D*.19;function fixed(id,x,y,z,ex){const p=part(id,ex);box(p,[W*(c?.065:.13),pad,D*.14],gold,[x,y,z],.65);return p;}
if(c){for(let j=1;j<=3;j++){const x=(j-2)*W*.26,dx=W*.075,m=part('ponteNA'+j,[0,H*.37,D*.35],false,true);box(m,[dx*2+W*.09,pad,D*.13],gold,[x,top,zz],.55);for(const k of [-1,1])fixed('fixoNA'+j+(k===-1?'L':'T'),x+k*dx,top-curso-pad,zz,[k*W*.3,-H*.15,D*.3]);terminal('L'+j,x-dx,zz,-H*.52,[0,-1,0]);terminal('T'+j,x+dx,zz,H*.51,[0,1,0]); // two contacts, bridge closes simultaneously
const wiring=part('ligacaoNA'+j);for(const k of [-1,1]){const xx=x+k*dx,yy=k===-1?-H*.47:H*.46,zback=zz-D*.16; tube(wiring,[[xx,yy,zz],[xx,yy,zback],[xx,top-curso-pad,zback],[xx,top-curso-pad,zz]],W*.012,gold);}contacts['NA'+j]=m;}
const x=W*.40,m=part('ponteNFaux',[W*.35,H*.35,D*.4],false,true);box(m,[W*.12,pad,D*.10],gold,[x,top,-D*.04],.55);for(const k of [-1,1])fixed('fixoNFaux'+k,x+k*W*.024,top+pad,-D*.04,[W*.25,H*.25,0]);terminal('21',x,-D*.03,-H*.52,[0,-1,0]);terminal('22',x,-D*.03,H*.51,[0,1,0]);const wa=part('ligacaoNFaux');for(const k of [-1,1]){const yy=k===-1?-H*.47:H*.46;tube(wa,[[x,yy,-D*.03],[x+k*W*.024,yy,-D*.16],[x+k*W*.024,top+pad,-D*.16],[x+k*W*.024,top+pad,-D*.04]],W*.009,gold);}contacts.NFaux=m;
}else{const x=0,m=part('contatoComum',[0,H*.4,D*.45],false,true);box(m,[W*.36,pad,D*.15],gold,[x,top,zz],.6);fixed('fixoNA',x,top-curso-pad,zz,[W*.4,-H*.15,D*.4]);fixed('fixoNF',x,top+pad,zz,[-W*.4,H*.2,D*.4]);terminal('COM',-W*.3,zz,-H*.52,[0,-1,0]);terminal('NA',W*.3,zz,-H*.52,[0,-1,0]);terminal('NF',W*.3,zz,H*.51,[0,1,0]);contacts.NA=m;contacts.NF=m;const wiring=part('ligacoes');tube(wiring,[[-W*.3,-H*.47,zz],[-W*.39,0,zz],[-W*.33,top-curso*.5,zz-D*.12]],W*.016,gold);const braid=part('ligacaoComumMovel',[0,H*.4,D*.45],false,true);tube(braid,[[-W*.25,top,zz-D*.12],[-W*.18,top,zz-D*.12],[0,top,zz]],W*.014,gold);braidSegment=cyl(wiring,W*.014,1,gold,[0,0,0],.5);tube(wiring,[[W*.3,-H*.47,zz],[W*.38,top-curso-pad,zz],[0,top-curso-pad,zz]],W*.012,gold);tube(wiring,[[W*.3,H*.46,zz],[W*.38,top+pad,zz],[0,top+pad,zz]],W*.012,gold);}
const dots=Array.from({length:14},()=>mesh(mark,new T.SphereGeometry(W*.013,10,8),0x87dce8));const warning=mesh(warn,new T.SphereGeometry(W*.045,16,12),0xd17b51,[W*.4,H*.34,D*.3]);const pontos={centro:[0,0,0],bobina:[0,cy,cz],contatos:[0,top,zz],camera:[W*1.6,H*.8,D*2.9],...Object.fromEntries(Object.entries(ports).map(([k,v])=>[k,v.pos]))};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}function porta(id){if(!Object.hasOwn(ports,id))throw RangeError('porta');g.updateWorldMatrix(true,true);const p=ports[id],m=pins[id].matrixWorld;return {tipo:'eletrica',funcao:p.funcao,pos:new T.Vector3(...p.pos).applyMatrix4(m).toArray(),normal:new T.Vector3(...p.normal).transformDirection(m).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=pose(t,f,d),v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,st.estado==='desmontado'?1:0,0,1,'explodir'),set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=set(f.destaque),iso=set(f.isolar);if(v==='isolado'&&!iso.size)iso.add('bobina');for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.ex).multiplyScalar(ex);if(m.moving)p.position.y-=st.deslocamento;p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='carcacaFrente')&&!(id==='marcadores'&&(!f.marcadores||st.correnteBobina===0||ex>0))&&!(id==='falha'&&st.estado==='normal'&&!st.sobrecarga);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf1be77),.6);ma.opacity=v==='transparente'&&meta[id].cover?.18:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}const up=new T.Vector3(0,1,0),P=u=>new T.Vector3(sx+sr*Math.cos(u*12*Math.PI),sy+u*(sTop-sy-st.deslocamento),sz+sr*Math.sin(u*12*Math.PI));segs.forEach((m,j)=>{const a=P(j/segs.length),b=P((j+1)/segs.length),dv=b.clone().sub(a);m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(1,dv.length(),1);m.quaternion.setFromUnitVectors(up,dv.normalize());});if(braidSegment){const a=new T.Vector3(-W*.33,top-curso*.5,zz-D*.12),b=new T.Vector3(-W*.25,top-st.deslocamento,zz-D*.12),dv=b.clone().sub(a);braidSegment.position.copy(a).add(b).multiplyScalar(.5);braidSegment.scale.set(1,dv.length(),1);braidSegment.quaternion.setFromUnitVectors(up,dv.normalize());braidSegment.visible=ex===0;}const speed=num(f.velocidadeMarcadores,1,0,100,'velocidadeMarcadores');dots.forEach((m,j)=>{const u=((j/dots.length+t*.8*speed)%1+1)%1,a=u*32*Math.PI;m.position.set(cr*Math.cos(a),cy-ch*.45+u*ch*.9,cz+cr*Math.sin(a));});warning.scale.setScalar(1+.12*Math.sin(t*6));last=st;return st;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return{g,pecas,dimensoes:d,pontos,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02RelesV1={...core,versao:'1.0.0',criar,criarRele:o=>criar({...o,tipo:'rele'}),criarContator:o=>criar({...o,tipo:'contator'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02RelesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02RelesV1",false);
