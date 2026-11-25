;(function(){if(Object.hasOwn(K,"MPM02SolarV1")||Object.hasOwn(window,"MPM02SolarV1"))throw Error("Expanded namespace occupied: "+"MPM02SolarV1");})();
(function(root){'use strict';
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,a,b,n){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(n);return x;}
function pick(x,d,a,n){x=x??d;if(!a.includes(x))throw RangeError(n);return x;}
function integer(x,d,a,b,n){x=num(x,d,a,b,n);if(!Number.isInteger(x))throw RangeError(n);return x;}
const tipos=['celula','painel','arranjo'],falhas=['normal','aberto','curto','bypassAberto'];
function modelo(o={}){const tipo=pick(o.tipo,'painel',tipos,'tipo'),cell=tipo==='celula',serie=tipo==='arranjo'?integer(o.serie,3,1,6,'serie'):1,paralelo=tipo==='arranjo'?integer(o.paralelo,2,1,4,'paralelo'):1;return {tipo,serie,paralelo,escala:num(o.escala,1,.01,100,'escala'),voc:num(o.voc,cell?.64:40,.1,100,'voc'),isc:num(o.isc,9,.01,30,'isc'),largura:cell?.16:1,altura:cell?.16:1.65,espessura:cell?.004:.035};}
function parametros(G,T,d){G=num(G,1000,0,1400,'irradiancia');T=num(T,25,-30,100,'temperatura');const isc=d.isc*G/1000*(1+.0005*(T-25)),voc=G===0?0:Math.max(0,d.voc*(1-.003*(T-25)+.045*Math.log(G/1000)));return {isc:voc>0?isc:0,voc,imp:voc>0?.92*isc:0,vmp:.80*voc};}
// Inversa I–V do módulo. Ramo negativo é uma aproximação de bypass, não avalanche de célula.
function vModulo(i,p,bypass=true){if(i<=p.imp&&p.imp>0)return p.voc+(p.vmp-p.voc)*i/p.imp;if(i<=p.isc&&p.isc>p.imp)return p.vmp*(p.isc-i)/(p.isc-p.imp);return -Math.min(bypass?.5:100,Math.max(0,i-p.isc)*5);}
function simular(t,f={},d=modelo()){t=num(t,0,0,1e8,'tempo');const G=num(f.irradiancia,1000,0,1400,'irradiancia'),T=num(f.temperatura,25,-30,100,'temperatura'),ang=num(f.incidencia,0,0,90,'incidencia'),shade=num(f.sombra,0,0,1,'sombra'),index=integer(f.moduloSombreado,0,0,d.serie-1,'moduloSombreado'),fault=pick(f.falha,'normal',falhas,'falha'),modo=pick(f.modo,'mppt',['mppt','carga','aberto','curto'],'modo'),R=num(f.resCarga,5,0,1e6,'resCarga');const effective=G*(ang===90?0:Math.cos(ang*Math.PI/180));const ps=Array.from({length:d.serie},(_,j)=>parametros(effective*(j===index?1-shade:1),T,d));const bypass=j=>fault!=='bypassAberto'||j!==index;const v=i=>ps.reduce((s,p,j)=>s+vModulo(i,p,bypass(j)),0);const voc=v(0),imax=Math.max(...ps.map(p=>p.isc));let lo=0,hi=imax;for(let k=0;k<60;k++){const i=(lo+hi)/2;if(v(i)>0)lo=i;else hi=i;}const isc=voc===0?0:(lo+hi)/2;const cuts=[0,isc,...ps.flatMap((p,j)=>[p.imp,p.isc,p.isc+(bypass(j)?.5:100)/5])].filter(i=>i>=0&&i<=isc).sort((a,b)=>a-b);let best={i:0,p:0};const evaluate=i=>{const p=i*Math.max(0,v(i))*d.paralelo;if(p>best.p)best={i,p};};for(let j=0;j<cuts.length;j++){const a=cuts[j];evaluate(a);if(j===cuts.length-1)break;const b=cuts[j+1];if(b-a<1e-12)continue;const slope=(v(b)-v(a))/(b-a),inter=v(a)-slope*a;if(slope<0)evaluate(clip(-inter/(2*slope),a,b));}let i=best.i;if(fault==='aberto')i=0;else if(fault==='curto')i=isc;else if(modo==='aberto')i=0;else if(modo==='curto'||modo==='carga'&&R===0)i=isc;else if(modo==='carga'){lo=0;hi=isc;for(let k=0;k<60;k++){const m=(lo+hi)/2;if(v(m)>m*d.paralelo*R)lo=m;else hi=m;}i=(lo+hi)/2;}const V=fault==='aberto'?voc:fault==='curto'?0:modo==='aberto'?voc:voc===0||modo==='curto'||modo==='carga'&&R===0?0:Math.max(0,v(i)),I=i*d.paralelo,power=V*I,modules=ps.map((p,j)=>({...p,tensao:vModulo(i,p,bypass(j)),bypass:bypass(j)&&i>p.isc+1e-10}));const curve=Array.from({length:201},(_,j)=>{const x=isc*j/200;const y=Math.max(0,v(x));return {corrente:x*d.paralelo,tensao:y,potencia:x*d.paralelo*y};});return {tempo:t,tipo:d.tipo,irradianciaEfetiva:effective,temperatura:T,sombra:shade,moduloSombreado:index,falha:fault,modo,tensao:V,corrente:I,potencia:power,voc,isc:isc*d.paralelo,pmax:best.p,vmp:Math.max(0,v(best.i)),imp:best.i*d.paralelo,modulos:modules,curva:curve};}
const core={modelo,parametros,vModulo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02SolarV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},pontos={},portas={},geos=new Set(),mats=new Set(),cells=[],shades=[],rays=[],bypasses=[];let disposed=false,last;g.name='M02.055 '+d.tipo;g.scale.setScalar(d.escala);const W=d.largura,H=d.altura,Y=d.espessura,cell=d.tipo==='celula',gap=cell?.02:.10,cols=d.serie,rows=d.paralelo,fullW=cols*W+(cols-1)*gap,fullH=rows*H+(rows-1)*gap;const C={frame:0xaac0c1,solar:0x315c83,back:0xded8bc,copper:0xc9a06b,glass:0xb1d2d8,dark:0x354a43,green:0x759786};const vec=a=>new T.Vector3(...a);pontos.centro=[0,Y/2,0];pontos.camera=[fullW*.55,Math.max(fullW,fullH)*1.2,fullH*.8];
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,color,pos,metal=0){const ma=new T.MeshStandardMaterial({color,metalness:metal,roughness:.52});const m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}
const box=(p,sz,c,pos,m=0)=>mesh(p,new T.BoxGeometry(...sz),c,pos,m);function rod(p,a,b,r,c){const A=vec(a),B=vec(b),v=B.clone().sub(A),m=mesh(p,new T.CylinderGeometry(r,r,v.length(),12),c,A.clone().add(B).multiplyScalar(.5).toArray(),.25);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
for(let row=0;row<rows;row++)for(let j=0;j<cols;j++){const id=`${row}_${j}`,x=(j-(cols-1)/2)*(W+gap),z=(row-(rows-1)/2)*(H+gap),f=cell?.003:.025;
const base=part('substrato'+id,[0,-H*.20,0]);box(base,[W-2*f,Y*.25,H-2*f],C.back,[x,Y*.15,z]);const frame=part('moldura'+id,[0,-H*.12,0],true);if(!cell){for(const s of [-1,1]){box(frame,[f,Y,H],C.frame,[x+s*(W-f)/2,Y/2,z],.45);box(frame,[W-2*f,Y,f],C.frame,[x,Y/2,z+s*(H-f)/2],.45);}}
const pv=part('celulas'+id,[0,H*.12,0]),nc=cell?1:6,nr=cell?1:10,cw=(W-2*f)/nc,ch=(H-2*f)/nr;for(let a=0;a<nc;a++)for(let b=0;b<nr;b++){const xx=x+(a-(nc-1)/2)*cw,zz=z+(b-(nr-1)/2)*ch,m=box(pv,[cw*.96,Y*.22,ch*.96],C.solar,[xx,Y*.47,zz]);cells.push({m,j});for(let k=1;k<=3;k++)box(pv,[cw*.007,Y*.035,ch*.94],C.frame,[xx+(k-2)*cw*.23,Y*.60,zz],.3);for(let k=1;k<=5;k++)box(pv,[cw*.94,Y*.025,ch*.004],C.frame,[xx,Y*.60,zz+(k-3)*ch*.15],.25);}
const glass=part('vidro'+id,[0,H*.30,0],true);const gm=box(glass,[W-2*f,Y*.12,H-2*f],C.glass,[x,Y*.83,z]);gm.userData.glass=true;
const sd=part('sombra'+id,[0,H*.13,0]);const sm=box(sd,[W-2*f,Y*.025,H-2*f],0x263b49,[x,Y*.71,z]);sm.userData.shade=true;shades.push({p:sd,m:sm,j});
const diode=part('bypass'+id,[0,-H*.30,0]);box(diode,[W*.15,Y*.8,H*.08],C.dark,[x,-Y*.45,z]);const dm=box(diode,[W*.07,Y*.25,H*.025],C.copper,[x,-Y*.93,z]);bypasses.push({m:dm,j});
const ray=part('luz'+id,[0,0,0]);for(let k=0;k<5;k++){const xx=x+(k-2)*W*.16;const m=rod(ray,[xx,Y+H*.18,z-H*.28],[xx,Y+H*.02,z-H*.14],H*.003,0xe6c47f);rays.push({m,j});}
if(j<cols-1){const conn=part('serie'+id,[0,-H*.38,0]);rod(conn,[x+W*.35,-Y,z],[x+W+gap-W*.35,-Y,z],cell?.001:.008,C.copper);}}
if(rows>1){const bus=part('paralelo',[0,-fullH*.15,0]);for(const s of [-1,1])rod(bus,[s*fullW*.5,-Y,-fullH*.5],[s*fullW*.5,-Y,fullH*.5],.012,C.copper);for(let row=0;row<rows;row++){const z=(row-(rows-1)/2)*(H+gap);for(const s of [-1,1])rod(bus,[s*fullW*.5,-Y,z],[s*(fullW*.5-W*.15),-Y,z],.01,C.copper);}}
for(const [id,s] of [['positivo',1],['negativo',-1]]){const p=part(id,[s*W*.12,-H*.10,0]);const a=[s*(fullW*.5-W*.15),-Y,fullH*.5],b=[a[0],a[1],a[2]+H*.08];rod(p,a,b,cell?.002:.012,s>0?0xb96e59:0x354941);pontos[id]=b;portas[id]={normal:[0,0,1],polaridade:s};}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)for(const id of Object.keys(pecas))if(!meta[id].cover)iso.add(id);for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(0xf3d19a),.6);ma.opacity=m.userData.glass?(view==='transparente'?.12:.22):meta[id].cover&&view==='transparente'?.18:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;ma.emissive.set(0);ma.emissiveIntensity=1;});}
for(const {m,j} of cells){m.material.emissive.set(0x24496c);m.material.emissiveIntensity=clip(st.irradianciaEfetiva/1000*(j===st.moduloSombreado?1-st.sombra:1),0,1)*.24;}for(const {p,m,j} of shades){p.visible=p.visible&&j===st.moduloSombreado&&st.sombra>0;m.material.opacity=st.sombra*.78;m.material.transparent=true;m.material.depthWrite=false;}for(const {m,j} of rays){m.visible=f.marcadores!==false&&st.irradianciaEfetiva>0&&(j!==st.moduloSombreado||st.sombra<1);m.material.opacity=clip(st.irradianciaEfetiva/1000*(j===st.moduloSombreado?1-st.sombra:1),0,1)*.75;m.material.transparent=true;m.material.depthWrite=false;}for(const {m,j} of bypasses){if(st.modulos[j].bypass){m.material.emissive.set(0xda8d41);m.material.emissiveIntensity=.6;}}last=st;return st;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return pecas[id]?vec(pontos[id]).applyMatrix4(pecas[id].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {tipo:'eletrica',pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[id].matrixWorld).toArray(),polaridade:portas[id].polaridade};}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:{...d,largura:fullW,altura:fullH},pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02SolarV1={...core,versao:'1.0.0',criar,criarCelula:o=>criar({...o,tipo:'celula'}),criarPainel:o=>criar({...o,tipo:'painel'}),criarArranjo:o=>criar({...o,tipo:'arranjo'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02SolarV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02SolarV1",false);
