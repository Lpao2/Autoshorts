;(function(){if(Object.hasOwn(K,"MPM02BateriasV1")||Object.hasOwn(window,"MPM02BateriasV1"))throw Error("Expanded namespace occupied: "+"MPM02BateriasV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(x,m)=>((x%m)+m)%m;
const tipos=['aa','liion','9v','pack'];
function num(x,d,min,max,k){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw RangeError(k);return x;}
function modelo(o={}){const tipo=o.tipo??'aa';if(!tipos.includes(tipo))throw RangeError('tipo');const lithium=tipo==='liion'||tipo==='pack';const Ns=tipo==='9v'?6:tipo==='pack'?num(o.serie,2,1,6,'serie'):1,Np=tipo==='pack'?num(o.paralelo,2,1,4,'paralelo'):1;if(!Number.isInteger(Ns)||!Number.isInteger(Np))throw RangeError('associacao');const vmin=num(o.vmin,lithium?3:1,0.1,8,'vmin'),vmax=num(o.vmax,lithium?4.2:1.6,vmin+.01,10,'vmax'),Ah=num(o.capacidade,lithium?2.5:tipo==='9v'?.45:2,0.01,100,'capacidade'),ri=num(o.resInterna,lithium?.055:tipo==='9v'?.25:.18,.001,100,'resInterna');return {tipo,Ns,Np,lithium,recarregavel:lithium,vmin,vmax,Ah,ri,Vmin:Ns*vmin,Vmax:Ns*vmax,C:3600*Ah*Np,capacidadeAh:Ah*Np,R:ri*Ns/Np,escala:num(o.escala,20,.1,100,'escala'),r:tipo==='9v'?.0044:lithium?.009:.00725,h:tipo==='9v'?.039:lithium?.065:.0505};}
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e10,'tempo');const modo=f.modo??'descarga',estado=f.estado??'normal';if(!['descarga','carga','repouso'].includes(modo)||!['normal','aberto','curto','degradada','desmontado'].includes(estado))throw RangeError('modo/estado');if(modo==='carga'&&!d.recarregavel)throw RangeError('célula primária não recarregável');const s0=num(f.socInicial,.8,0,1,'socInicial'),R=d.R*(estado==='degradada'?5:1),a=d.Vmin,b=d.Vmax-a,C=d.C,Rl=num(f.resCarga,8,.001,1e8,'resCarga'),Ic=num(f.correnteCarga,.5,0,100,'correnteCarga');let s=s0,I=0,modoEfetivo='repouso',duracao=0,perda=0,energiaCarga=0;const E=s=>C*(a*s+b*s*s/2);const aberto=estado==='aberto'||estado==='desmontado';
if(!aberto&&(estado==='curto'||modo==='descarga')){const load=estado==='curto'?0:Rl,rt=R+load,k=b/(C*rt),stop=Math.log1p(b*s0/a)/k;duracao=Math.min(t,stop);s=clamp(s0+(a+b*s0)/b*Math.expm1(-k*duracao),0,1);if(t>=stop)s=0;I=t<stop?(a+b*s)/rt:0;modoEfetivo='descarga';const e=Math.max(0,E(s0)-E(s));perda=e*R/rt;energiaCarga=e*load/rt;}
else if(!aberto&&modo==='carga'&&Ic>0){const stop=C*(1-s0)/Ic;duracao=Math.min(t,stop);s=clamp(s0+Ic*duracao/C,0,1);I=t<stop?-Ic:0;modoEfetivo='carga';perda=Ic*Ic*R*duracao;energiaCarga=-(E(s)-E(s0)+perda);}
const ocv=a+b*s,V=ocv-I*R;return {tempo:t,estado,modo,modoEfetivo,soc:s,socInicial:s0,corrente:I,tensaoAberta:ocv,tensaoTerminal:V,resInterna:R,capacidadeAh:d.capacidadeAh,cargaRestanteAh:d.capacidadeAh*s,potenciaTerminal:V*I,potenciaPerda:I*I*R,energiaArmazenada:E(s),energiaVariacao:E(s)-E(s0),energiaPerda:perda,energiaTerminal:energiaCarga,duracao,correnteCelula:I/d.Np,sentido:Math.sign(I),limite:s===0?'vazia':s===1?'cheia':null};}
// Closed annular sector, axis Y; each angular slice carries outer/front/internal/bottom vertices.
function setor(ri,ro,h,ini=0,arc=TAU,N=48){if(!(ri>0&&ro>ri&&h>0&&arc>0&&arc<=TAU&&Number.isInteger(N)&&N>=3))throw RangeError('setor');const full=Math.abs(arc-TAU)<1e-9,positions=[],indices=[],count=full?N:N+1;for(let i=0;i<count;i++){const a=ini+arc*i/N;for(const [r,y] of [[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]])positions.push(r*Math.cos(a),y,r*Math.sin(a));}for(let i=0;i<N;i++)for(let j=0;j<4;j++){let a=4*i+j,b=4*((i+1)%count)+j,c=4*((i+1)%count)+(j+1)%4,e=4*i+(j+1)%4;indices.push(a,e,b,b,e,c);}if(!full){indices.push(0,2,1,0,3,2);const n=4*N;indices.push(n,n+1,n+2,n,n+2,n+3);}return {positions,indices};}
function layout(d){const out=[];if(d.tipo==='9v'){for(let s=0;s<6;s++){const row=Math.floor(s/3),col=row?2-s%3:s%3;out.push({s,p:0,x:(col-1)*d.r*2.1,z:(row-.5)*d.r*2.1,dir:s%2?-1:1});}}else for(let s=0;s<d.Ns;s++)for(let p=0;p<d.Np;p++)out.push({s,p,x:(s-(d.Ns-1)/2)*d.r*2.5,z:(p-(d.Np-1)/2)*d.r*2.5,dir:s%2?-1:1});return out;}
const core={modelo,pose,setor,layout};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('Carregue THREE e K primeiro');if(K.MPM02BateriasV1)return;
function criar(o={}){const d=modelo(o),{r,h}=d,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),dots=[],cells=layout(d);g.name='M02.037 '+d.tipo;g.scale.setScalar(d.escala);const C={verde:0x628d79,metal:0xb1c1c8,bronze:0xc59a60,cobre:0xbc7850,escuro:0x374c49,catodo:0x788c85,anodo:0xbba28a,sep:0xf2e1b9,vermelho:0xb96350,azul:0x6abedb,realce:0xffbc62};
function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(p,geo,col,pos=[0,0,0]){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:C[col],roughness:.65,metalness:['metal','bronze','cobre'].includes(col)?.6:0,side:T.DoubleSide}));m.position.set(...pos);m.userData.base=m.material.color.clone();p.add(m);geos.add(geo);mats.add(m.material);return m;}
const box=(p,dim,pos,c)=>mesh(p,new T.BoxGeometry(...dim),c,pos);const cyl=(p,rr,hh,pos,c)=>mesh(p,new T.CylinderGeometry(rr,rr,hh,40),c,pos);
function shell(p,ri,ro,hh,pos,c,ini=0,arc=TAU){const data=setor(ri,ro,hh,ini,arc),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geo.setIndex(data.indices);geo.computeVertexNormals();return mesh(p,geo,c,pos);}
function bar(p,a,b,rr=.0011,c='bronze'){const A=new T.Vector3(...a),B=new T.Vector3(...b),delta=B.clone().sub(A);if(delta.length()<1e-8)return;const m=cyl(p,rr,delta.length(),A.clone().add(B).multiplyScalar(.5).toArray(),c);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());}
const terminal=part('terminais',[0,h*.5,0]),bus=part('barramentos',[0,h*.3,0]),marks=part('marcadores'),falha=part('falha');const canCut=part('carcacaFrente',[0,0,r*4],true),back=part('carcacaTras',[0,0,-r*3]),caps=part('tampas',[0,h*.65,0]);
for(const c of cells){const {x,z,dir,s,p}=c,k=`${s+1}_${p+1}`,pos=[x,0,z];shell(canCut,r*.95,r,h,pos,'verde',0,PI);shell(back,r*.95,r,h,pos,'metal',PI,PI);const el=part('eletrodos'+k,[(x||r)*.4,0,r*2.3]),sep=part('separador'+k,[0,0,r*3.2]);if(d.lithium){for(let j=0;j<4;j++){const rr=r*(.26+j*.16);shell(el,rr,rr+r*.045,h*.84,pos,j%2?'cobre':'catodo',PI,PI);shell(sep,rr+r*.05,rr+r*.075,h*.84,pos,'sep',PI,PI);}cyl(el,r*.2,h*.84,pos,'metal');}else{shell(el,r*.54,r*.9,h*.84,pos,'catodo',PI,PI);shell(sep,r*.49,r*.54,h*.84,pos,'sep',PI,PI);cyl(el,r*.48,h*.84,pos,'anodo');cyl(el,r*.07,h*.87,pos,'bronze');}cyl(caps,r*.97,h*.018,[x,h*.49,z],'metal');cyl(caps,r*.97,h*.018,[x,-h*.49,z],'metal');cyl(terminal,r*.32,h*.045,[x,dir*h*.525,z],'metal');}
const end=(c,positive)=>[c.x,(positive?c.dir:-c.dir)*h*.56,c.z];for(let s=0;s<d.Ns;s++){const group=cells.filter(c=>c.s===s);for(const pol of [true,false])for(let p=1;p<group.length;p++)bar(bus,end(group[p-1],pol),end(group[p],pol));if(s<d.Ns-1)bar(bus,end(group[0],true),end(cells.find(c=>c.s===s+1),false));}
let neg=end(cells[0],false),pos=end(cells.find(c=>c.s===d.Ns-1),true);
if(d.tipo==='9v'||d.tipo==='pack'){const xs=cells.map(c=>c.x),zs=cells.map(c=>c.z),W=Math.max(...xs)-Math.min(...xs)+r*2.7,D=Math.max(...zs)-Math.min(...zs)+r*2.7,H=h*1.37,th=r*.12;const enc=part('involucro',[0,0,D*.9],true),eb=part('baseInvolucro',[0,-h*.7,0]);box(enc,[W,H,th],[0,0,D/2],'verde');box(eb,[W,H,th],[0,0,-D/2],'verde');for(const x of [-W/2,W/2])box(eb,[th,H,D],[x,0,0],'verde');for(const y of [-H/2,H/2])box(eb,[W,th,D],[0,y,0],'escuro');const top=H/2+th;const negT=[-W*.25,top+r*.18,0],posT=[W*.25,top+r*.18,0];for(const [from,to,color] of [[neg,negT,'escuro'],[pos,posT,'vermelho']]){const sign=to[0]<0?-1:1;const route=[from,[sign*(W/2-r*.13),from[1],from[2]],[sign*(W/2-r*.13),top,from[2]],[to[0],top,0],to];for(let i=1;i<route.length;i++)bar(bus,route[i-1],route[i],r*.11,color);cyl(terminal,r*.37,r*.36,[to[0],top,0],color);}neg=negT;pos=posT;}
const gauge=part('indicador',[r*4,0,0]),gx=Math.max(...cells.map(c=>c.x))+r*1.8;box(gauge,[r*.52,h*.85,r*.35],[gx,0,0],'escuro');const fill=box(gauge,[r*.32,h*.78,r*.4],[gx,0,.0004],'verde');const light=mesh(falha,new T.SphereGeometry(r*.55,14,10),'vermelho',[gx,h*.56,0]);const dotGeo=new T.SphereGeometry(r*.10,10,8);for(let i=0;i<16;i++)dots.push(mesh(marks,dotGeo,'azul'));
const portNormal=p=>[0,p[1]>=0?1:-1,0];const portas={positivo:{pos,normal:portNormal(pos),polaridade:1},negativo:{pos:neg,normal:portNormal(neg),polaridade:-1}};const pontos={centro:[0,0,0],positivo:pos,negativo:neg,camera:[0,h,h*2],indicador:[gx,0,0]};let last,disposed=false;
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){if(!Object.hasOwn(portas,id))throw RangeError('porta');g.updateWorldMatrix(true,true);const p=portas[id];return {tipo:'eletrica',polaridade:p.polaridade,pos:new T.Vector3(...p.pos).applyMatrix4(terminal.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(terminal.matrixWorld).toArray()};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,f,d);const v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,a] of Object.entries(pecas)){a.position.set(...meta[id].ex).multiplyScalar(ex);a.rotation.set(0,0,0);for(const [key,target] of [['offsets',a.position],['rotacoes',a.rotation]]){const val=f[key]?.[id];if(val!==undefined){if(!Array.isArray(val)||val.length!==3||!val.every(Number.isFinite))throw RangeError(key);if(key==='offsets')target.add(new T.Vector3(...val));else target.set(...val);}}a.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&meta[id].cover)&&!(id==='marcadores'&&(!f.marcadores||ex>0))&&!(id==='falha'&&!['curto','degradada','aberto'].includes(last.estado));a.traverse(m=>{if(!m.isMesh)return;const ma=m.material;ma.color.copy(m.userData.base);if(hi.has(id))ma.color.lerp(new T.Color(C.realce),.7);ma.opacity=v==='transparente'&&meta[id].cover?.17:1;ma.transparent=ma.opacity<1;ma.depthWrite=!ma.transparent;});}fill.scale.y=Math.max(.0001,last.soc);fill.position.y=-h*.39+h*.78*last.soc/2;fill.visible=last.soc>0;fill.material.color.setHex(last.soc<.2?C.vermelho:C.verde);dots.forEach((m,i)=>{const a=TAU*mod(i/dots.length+t*.6*last.sentido,1);m.position.set(gx+Math.cos(a)*r*.7, Math.sin(a)*h*.46, r*.8);m.visible=last.corrente!==0;});return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02BateriasV1={...core,criar,criarAA:o=>criar({...o,tipo:'aa'}),criarLiIon:o=>criar({...o,tipo:'liion'}),criar9V:o=>criar({...o,tipo:'9v'}),criarPack:o=>criar({...o,tipo:'pack'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02BateriasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02BateriasV1",false);
