;(function(){if(Object.hasOwn(K,"MPM02DistribuicaoV1")||Object.hasOwn(window,"MPM02DistribuicaoV1"))throw Error("Expanded namespace occupied: "+"MPM02DistribuicaoV1");})();
(function(root){'use strict';
const tipos=['subestacao','poste','rede'],ids=['residencial','comercial','industrial'],falhas=['normal','curto','sobrecarga','ramalAberto','fonteAberta'];
const num=(v,d,a,b,k)=>{v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(k);return v;};
const pick=(v,d,a,k)=>{v=v===undefined?d:v;if(!a.includes(v))throw RangeError(k);return v;};
function modelo(o={}){return Object.freeze({tipo:pick(o.tipo,'rede',tipos,'tipo'),escala:num(o.escala,1,.01,1000,'escala'),tensaoMT:num(o.tensaoMT,13800,1000,100000,'MT'),tensaoBT:num(o.tensaoBT,380,100,1000,'BT'),resFonte:num(o.resFonte,.025,.001,5,'resFonte'),largura:6,altura:3.8,profundidade:3.6});}
// Equivalente resistivo por fase referido a BT, transformador ideal e resistência série equivalente.
function simular(t,f={},d=modelo()){num(t,0,0,1e9,'tempo');const fault=pick(f.falha,'normal',falhas,'falha'),target=pick(f.ramal,'residencial',ids,'ramal'),scale=num(f.fatorTensao,1,0,1.5,'fatorTensao'),on=pick(f.geral,true,[true,false],'geral')&&fault!=='fonteAberta',E=on?d.tensaoBT*scale/Math.sqrt(3):0;const a=ids.map((id,j)=>{const p=num(f.cargas?.[id],[12000,20000,36000][j],0,200000,'carga'),line=num(f.resLinhas?.[id],[.12,.09,.06][j],.001,10,'linha'),rating=num(f.limites?.[id],[40,63,100][j],1,1000,'limite'),hit=id===target,open=pick(f.ligados?.[id],true,[true,false],id)===false||hit&&fault==='ramalAberto';const load=hit&&fault==='curto'?.01:p>0?d.tensaoBT*d.tensaoBT/(p*(hit&&fault==='sobrecarga'?5:1)):Infinity;return {id,p,line,rating,load,open,trip:null};});
function calc(){const g=a.reduce((s,b)=>s+(!b.open&&b.trip===null?1/(b.line+b.load):0),0),bus=E/(1+d.resFonte*g);return {bus,I:bus*g,ramais:a.map(b=>{const connected=on&&!b.open&&b.trip===null,I=connected?bus/(b.line+b.load):0;const V=connected?bus-I*b.line:0;return {id:b.id,energizado:connected&&E>0,desarmado:b.trip!==null,tempoAtuacao:b.trip,corrente:I,tensao:V*Math.sqrt(3),potenciaCarga:3*V*I,perdaLinha:3*I*I*b.line,limite:b.rating};})};}
// Tempos fictícios, definidos pela corrente prospectiva inicial. Após disparo reavalia os restantes.
let now=0,c=calc();const due=a.map((b,j)=>{const I=c.ramais[j].corrente;return I>=5*b.rating?.025:I>b.rating?1:Infinity;});for(let k=0;k<a.length;k++){const next=Math.min(...due);if(!Number.isFinite(next)||next>t)break;now=next;for(let j=0;j<a.length;j++)if(due[j]===next){const b=a[j];const I=c.ramais[j].corrente;if(I>b.rating)b.trip=now;due[j]=Infinity;}c=calc();for(let j=0;j<a.length;j++)if(a[j].trip===null&&due[j]===Infinity&&c.ramais[j].corrente>a[j].rating)due[j]=now+(c.ramais[j].corrente>=5*a[j].rating?.025:1);}
const sum=k=>c.ramais.reduce((s,b)=>s+b[k],0),pin=3*E*c.I,sourceLoss=3*c.I*c.I*d.resFonte;return {tipo:d.tipo,tempo:t,falha:fault,ramal:target,geral:on,tensaoMT:on?d.tensaoMT*scale:0,tensaoBT:c.bus*Math.sqrt(3),correnteBT:c.I,correnteMT:c.I*d.tensaoBT/d.tensaoMT,potenciaEntrada:pin,potenciaCarga:sum('potenciaCarga'),perdasLinha:sum('perdaLinha'),perdasFonte:sourceLoss,ramais:c.ramais};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02DistribuicaoV1)return;
function criar(o={}){const d=modelo(o),g=new T.Group(),pecas={},meta={},portas={},pontos={centro:[0,1,0],camera:[5,4,7]},geos=new Set(),mats=new Set(),markers=[],levers=[],lamps=[];let last,disposed=false;g.name='M02.058 '+d.tipo;g.scale.setScalar(d.escala);const C={green:0x789783,metal:0xb2c4c6,dark:0x354b43,cream:0xe4d6b6,copper:0xc58b55,wire:0x667e80,blue:0x78bbcf};const vec=a=>new T.Vector3(...a);function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}function mesh(p,geo,c,pos,metal=0){const ma=new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.65}),m=new T.Mesh(geo,ma);m.position.set(...pos);m.userData.base=ma.color.clone();p.add(m);geos.add(geo);mats.add(ma);return m;}const box=(p,s,c,pos,m=0)=>mesh(p,new T.BoxGeometry(...s),c,pos,m);const cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos,.2);function rod(p,a,b,r,c){const A=vec(a),B=vec(b),u=B.clone().sub(A);if(u.length()<1e-8)return;const m=mesh(p,new T.CylinderGeometry(r,r,u.length(),12),c,A.clone().add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.normalize());return m;}
const base=part('base',[0,-.2,0]);box(base,[5.9,.12,3.6],0xb8b69a,[0,.06,0]);const x=-1.65,z=-.65,y=d.tipo==='poste'?2.05:d.tipo==='subestacao'?.85:1.05;
const sup=part('suporte',[0,-.12,0]);if(d.tipo==='poste'){cyl(sup,.075,3.25,C.metal,[x,1.7,z]);box(sup,[.95,.1,.55],C.dark,[x,y-.48,z]);}else{box(sup,[1.22,.23,.95],C.metal,[x,y-.59,z]);cyl(sup,.06,2.8,C.metal,[-2.55,1.5,z]);}
const shell=part('tanque',[0,0,-.65],true);box(shell,[1.15,.90,.72],C.green,[x,y,z]);for(let i=0;i<8;i++)box(shell,[.055,.72,.14],C.green,[x-.48+i*.135,y,z+.39]);const nuc=part('nucleo',[0,.18,-.12]);for(const dx of [-.33,0,.33])box(nuc,[.09,.64,.16],C.metal,[x+dx,y,z],.4);for(const dy of [-.31,.31])box(nuc,[.75,.1,.16],C.metal,[x,y+dy,z],.4);
for(let j=0;j<3;j++){const dx=(j-1)*.33,p=part('bobina'+j,[(j-1)*.23,.34,.23]);for(let i=0;i<13;i++){const m=mesh(p,new T.TorusGeometry(.114,.012,8,28),i<6?C.copper:0xd7b77a,[x+dx,y-.22+i*.036,z]);m.rotation.x=Math.PI/2;}const b=part('isoladorMT'+j,[(j-1)*.10,.26,0]);for(let i=0;i<4;i++)cyl(b,.065-i*.004,.045,C.cream,[x+dx,y+.47+i*.055,z]);const mt=[x+dx,y+.69,z];pontos['MT'+j]=mt;portas['MT'+j]={parte:'isoladorMT'+j,normal:[0,1,0],tipo:'eletrica',fase:j};}
const bus=part('barramentoBT',[0,.27,.22]);for(let j=0;j<3;j++){const yy=y+.18-j*.1;rod(bus,[x+.57,yy,z],[.35,yy,z],.025,[0xb76f54,0xc9a35e,0x7daabd][j]);pontos['BT'+j]=[.35,yy,z];portas['BT'+j]={parte:'barramentoBT',normal:[1,0,0],tipo:'eletrica',fase:j};}
const pole=part('poste',[0,.15,-.2]);cyl(pole,.06,2.9,C.metal,[.42,1.55,z]);box(pole,[.86,.075,.09],C.dark,[.42,2.72,z]);
for(let j=0;j<3;j++){const id=ids[j],xx=.25+j*.86,zz=.94+(j%2)*.24,br=part('protector_'+id,[(j-1)*.12,.25,.22]);box(br,[.19,.25,.14],C.cream,[xx,1.48,z]);const l=box(br,[.09,.09,.04],C.dark,[xx,1.49,z+.09]);levers.push({id,m:l});const house=part('carga_'+id,[(j-1)*.22,0,.35]);const h=[.56,.78,.90][j];box(house,[.62,h,.63],C.cream,[xx,.12+h/2,zz]);box(house,[.69,.095,.72],C.green,[xx,.12+h,zz]);const lamp=box(house,[.22,.19,.025],0xb0c0a5,[xx,.12+h*.64,zz+.33]);lamps.push({id,m:lamp});box(house,[.14,.26,.025],C.dark,[xx,.25,zz+.33]);const p=part('linha_'+id,[0,.11*(j+1),.13]);for(let ph=0;ph<3;ph++){const yy=1.35+ph*.08,xx2=xx+(ph-1)*.055,route=[[.35,y+.18-ph*.1,z],[xx2,y+.18-ph*.1,z],[xx2,yy,z],[xx2,yy,zz],[xx2,.12+h+.05,zz]];for(let i=1;i<route.length;i++)rod(p,route[i-1],route[i],.012,C.wire);const marker=cyl(p,.026,.045,C.blue,[xx2,yy,z]);marker.rotation.x=Math.PI/2;markers.push({id,phase:ph,m:marker,z0:z,z1:zz});const name=id+'_L'+(ph+1);pontos[name]=route.at(-1);portas[name]={parte:'linha_'+id,normal:[0,-1,0],tipo:'eletrica',fase:ph};}}
const mtline=part('linhaMT',[0,.35,0]);for(let ph=0;ph<3;ph++){const x1=x+(ph-1)*.33;rod(mtline,[-2.85,3.35+(ph-1)*.10,z],[x1,3.35+(ph-1)*.10,z],.016,C.wire);rod(mtline,[x1,3.35+(ph-1)*.10,z],pontos['MT'+ph],.016,C.wire);}
const set=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);function atualizar(t,f={}){if(disposed)throw Error('descartado');const st=simular(t,f,d),view=pick(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=num(f.explodir,0,0,1,'explodir'),hi=set(f.destaque),iso=set(f.isolar);if(view==='isolado'&&!iso.size)Object.keys(pecas).filter(id=>!meta[id].cover).forEach(id=>iso.add(id));for(const [id,p] of Object.entries(pecas)){p.position.set(...meta[id].ex).multiplyScalar(ex);p.rotation.set(0,0,0);for(const [key,target] of [['offsets',p.position],['rotacoes',p.rotation]]){const a=f[key]?.[id];if(a!==undefined){if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);target.set(target.x+a[0],target.y+a[1],target.z+a[2]);}}p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);p.traverse(m=>{if(!m.isMesh)return;const a=m.material;a.color.copy(m.userData.base);if(hi.has(id))a.color.lerp(new T.Color(0xf1d39b),.65);a.opacity=meta[id].cover&&view==='transparente'?.15:1;a.transparent=a.opacity<1;a.depthWrite=!a.transparent;a.emissive.set(0);});}for(const a of levers){const b=st.ramais.find(b=>b.id===a.id);a.m.rotation.x=b.desarmado?-.4:.4;a.m.material.color.set(b.desarmado?0xc66e5c:C.dark);}for(const a of lamps){const b=st.ramais.find(b=>b.id===a.id);a.m.material.emissive.set(b.potenciaCarga>0?0xe2b668:0);}for(const a of markers){const b=st.ramais.find(b=>b.id===a.id);a.m.visible=f.marcadores!==false&&b.corrente>1e-8;a.m.position.z=a.z0+(a.z1-a.z0)*((t*1.5+a.phase/3)%1);}last=st;return st;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?vec(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(vec(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:vec(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02DistribuicaoV1={...core,versao:'1.0.0',criar,criarSubestacao:o=>criar({...o,tipo:'subestacao'}),criarPoste:o=>criar({...o,tipo:'poste'}),criarRede:o=>criar({...o,tipo:'rede'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02DistribuicaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02DistribuicaoV1",false);
