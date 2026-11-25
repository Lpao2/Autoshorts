;(function(){if(Object.hasOwn(K,"MPM02CilindrosV1")||Object.hasOwn(window,"MPM02CilindrosV1"))throw Error("Expanded namespace occupied: "+"MPM02CilindrosV1");})();
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function n(x,d,a,b,id){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(id+' fora do intervalo');return x;}
function modelo(o={}){const tipo=o.tipo??'dupla';if(!['simples','dupla'].includes(tipo))throw RangeError('tipo');const D=n(o.diametro,.08,.025,.5,'diâmetro'),d=n(o.diametroHaste,D*.5,D*.18,D*.75,'haste'),S=n(o.curso,.16,.025,1.5,'curso'),R=D/2,r=d/2,w=n(o.parede,D*.08,D*.03,D*.18,'parede'),p=D*.18,dead=D*.16,springMin=tipo==='simples'?D*.7:dead,L=S+p+dead+springMin,Y=R+w+D*.35,cap=D*.19,rodLen=L+cap+D*.45,ap=PI*R*R,aa=PI*(R*R-r*r),rp=D*.11,stub=D*.3,portY=Y+R+w+stub;
 const portas={A:{pos:[dead*.5,portY,0],normal:[0,1,0],diametro:2*rp,externo:2*(rp+w)}};if(tipo==='dupla')portas.B={pos:[L-springMin*.5,portY,0],normal:[0,1,0],diametro:2*rp,externo:2*(rp+w)};
 return {tipo,D,d,S,R,r,w,p,dead,springMin,L,Y,cap,rodLen,ap,aa,rp,stub,portas,pre:n(o.preCarga,120,0,1e6,'pré-carga'),k:n(o.rigidez,1800,0,1e8,'rigidez')};}
function pose(t,o={},d=modelo(o)){t=n(t,0,0,1e9,'tempo');const estado=o.estado??'normal',comando=o.comando??'estender';if(!['normal','travado','vazamento','desmontado'].includes(estado)||!['estender','recolher','neutro'].includes(comando))throw RangeError('estado/comando');const manual=o.posicao!==undefined,dir=comando==='estender'?1:comando==='recolher'?-1:0,initial=n(o.posicaoInicial,.15,0,1,'posição inicial')*d.S,q=n(o.vazao,.00015,0,1,'vazão'),rate=n(o.velocidade,1,0,100,'velocidade'),dt=t*rate,eta=estado==='vazamento'?n(o.eficienciaVazamento,.4,0,1,'eficiência'):1,active=estado!=='travado'&&estado!=='desmontado'&&dir!==0&&!manual,area=dir>0||d.tipo==='simples'?d.ap:d.aa,requested=active?dir*q*eta/area:0,x=manual?n(o.posicao,0,0,1,'posição')*d.S:clamp(initial+requested*dt,0,d.S),v=active&&!((x===d.S&&dir>0)||(x===0&&dir<0))?requested:0;
 const PA=n(o.pressaoA,2e6,0,1e9,'pressão A'),PB=d.tipo==='dupla'?n(o.pressaoB,.1e6,0,1e9,'pressão B'):0,Fs=d.tipo==='simples'?d.pre+d.k*x:0,F=PA*d.ap-PB*d.aa-Fs,Va=d.ap*(d.dead+x),Vb=d.aa*(d.springMin+d.S-x),QA=d.ap*v,QB=-d.aa*v;
 return {estado,comando,x,fracao:x/d.S,velocidadeHaste:v,pressaoA:PA,pressaoB:PB,forcaHidraulica:PA*d.ap-PB*d.aa,forcaMola:Fs,forcaLiquida:F,volumeA:Va,volumeB:d.tipo==='dupla'?Vb:0,vazaoA:QA,vazaoB:d.tipo==='dupla'?QB:0,vazaoFuga:active?q*(1-eta):0,energiaMola:d.tipo==='simples'?d.pre*x+.5*d.k*x*x:0,potenciaHidraulica:PA*QA+(d.tipo==='dupla'?PB*QB:0),fimCurso:x===0||x===d.S};}
// posição analítica de cada centro da espira; eixo X; raio constante, passo variável.
function molaPontos(x,d,N=192){const a=d.dead+x+d.p,b=d.L,rm=(d.R+d.r)/2,wire=Math.min((d.R-d.r)*.18,d.springMin/30),start=a+wire,end=b-wire;return Array.from({length:N+1},(_,i)=>{const u=i/N,ang=u*12*PI;return [start+(end-start)*u,d.Y+rm*Math.cos(ang),rm*Math.sin(ang)];});}
const core={modelo,pose,molaPontos};if(typeof module==='object'&&module.exports)module.exports=core;if(!root||!root.THREE)return;const T=root.THREE,K=root.K;if(!K)throw Error('K ausente');if(K.MPM02CilindrosV1)return;
function criar(o={}){const d=modelo(o),{D,R,r,S,L,Y,w,p,dead,cap,rodLen,rp,stub,tipo}=d,esc=n(o.escala,1,.01,100,'escala'),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.027 '+tipo;g.scale.setScalar(esc);const C={verde:0x638e7c,aco:0xb8cbd2,escuro:0x405b54,bronze:0xc4a06b,oleoA:0x49b6d4,oleoB:0xe6ad5c,borracha:0x34454b,madeira:0xa98c73,ambar:0xffc56a};
 function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
 function mesh(a,geo,col,pos,rot=[0,0,0],fluid=false){const mat=new T.MeshStandardMaterial({color:C[col],roughness:fluid?.24:.43,metalness:fluid?0:.3,side:T.DoubleSide,transparent:fluid,opacity:fluid?.48:1,depthWrite:!fluid});const m=new T.Mesh(geo,mat);m.position.fromArray(pos);m.rotation.set(...rot);m.userData.base=mat.color.clone();m.userData.fluid=fluid;a.add(m);geos.add(geo);mats.add(mat);return m;}
 const cyl=(a,rad,len,pos,col='aco',rot=[0,0,-PI/2])=>mesh(a,new T.CylinderGeometry(rad,rad,len,64),col,pos,rot);
 const box=(a,x,y,z,pos,col)=>mesh(a,new T.BoxGeometry(x,y,z),col,pos);
 // Lathe along Y then rotate to X. Closed annular cross section, no solid blocking the rod.
 function ann(a,ri,ro,len,pos,col,fluid=false,rot=[0,0,-PI/2]){const pts=[[ri,-len/2],[ro,-len/2],[ro,len/2],[ri,len/2],[ri,-len/2]].map(v=>new T.Vector2(...v));return mesh(a,new T.LatheGeometry(pts,64),col,pos,rot,fluid);}
 const front=part('camisaFrontal',[0,0,D*1.4],true),back=part('camisaTraseira',[0,0,-D*.7],true),rear=part('tampaTraseira',[-D,0,0]),head=part('cabecote',[D,0,0]),piston=part('pistao',[D*.28,0,D*.8]),rod=part('haste',[D*1.8,0,0]),seal=part('vedacoes',[0,D*.75,0]),A=part('camaraA'),B=part('camaraB'),spring=part('mola',[0,D*.85,0]),ports=part('bocais',[0,D*.9,0]),base=part('suporte',[0,-D*.4,0]),markers=part('marcadores'),leak=part('vazamento');
 for(const [a,start] of [[front,-PI/2],[back,PI/2]]){for(const rad of [R,R+w])mesh(a,new T.CylinderGeometry(rad,rad,L,64,1,true,start,PI),'verde',[L/2,Y,0],[0,0,-PI/2]);for(const z of [-1,1]){ // axial seam faces, one per half at z=0, y=+-R
  box(a,L,w,.0008,[L/2,Y+z*(R+w/2),0],'verde');}}
 cyl(rear,R+w*1.6,cap,[-cap/2,Y,0],'verde');ann(head,r,R+w*1.6,cap,[L+cap/2,Y,0],'verde');ann(head,r,r+w*.45,cap*.7,[L+cap*.55,Y,0],'bronze');
 const pistonMesh=cyl(piston,R-w*.08,p,[0,Y,0],'aco');for(const s of [-1,1])ann(seal,R-w*.32,R-w*.04,p*.13,[s*p*.32,Y,0],'borracha');ann(seal,r,r+w*.28,cap*.16,[L+cap*.88,Y,0],'borracha'); // gland seal moved separately below
 const gland=seal.children[seal.children.length-1];
 cyl(rod,r,rodLen,[rodLen/2-p*.45,Y,0],'aco');ann(rod,r*.55,r*1.65,r*1.1,[rodLen-p*.45+r*.65,Y,0],'aco',false,[0,0,0]);
 const fa=cyl(A,R*.997,1,[0,Y,0],'oleoA');fa.userData.fluid=true;const fb=ann(B,r*1.003,R*.997,1,[0,Y,0],'oleoB',true);
 for(const port of Object.values(d.portas)){const [x,py]=port.pos;ann(ports,rp,rp+w,stub,[x,py-stub/2,0],'aco',false,[0,0,0]);ann(ports,rp,rp+w*1.65,w,[x,py,0],'bronze',false,[0,0,0]);}
 box(base,L+D*.8,D*.12,D*1.7,[L/2,D*.06,0],'madeira');for(const x of [L*.15,L*.85])box(base,D*.22,Y-R-w-D*.12,D*.95,[x,(Y-R-w+D*.12)/2,0],'escuro');
 for(const port of Object.values(d.portas))mesh(markers,new T.ConeGeometry(rp*.65,rp*2,16),'ambar',[port.pos[0],port.pos[1]+rp*1.5,0]);
 let springMesh=null,oldX=NaN;const wire=Math.min((R-r)*.18,d.springMin/30);function springGeo(x){return new T.TubeGeometry(new T.CatmullRomCurve3(molaPontos(x,d).map(v=>new T.Vector3(...v))),192,wire,8,false);}
 if(tipo==='simples')springMesh=mesh(spring,springGeo(0),'bronze',[0,0,0]);
 const drops=[];for(let i=0;i<8;i++)drops.push(mesh(leak,new T.SphereGeometry(D*.035,12,8),'oleoA',[0,Y,0]));
 const pontos={centro:[L/2,Y,0],pistao:[0,Y,0],haste:[0,Y,0],fundo:[0,Y,0],camera:[L*.6,Y+D,L*2],...Object.fromEntries(Object.entries(d.portas).map(([k,v])=>[k,v.pos]))};let last,disposed=false;
 function ponto(id){if(!pontos[id])throw RangeError('ponto');const px=dead+(last?.x??0)+p/2;let v=id==='pistao'?[px,Y,0]:id==='haste'?[px+rodLen,Y,0]:pontos[id];g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...v));}
 function porta(id){const a=d.portas[id];if(!a)throw RangeError('porta');g.updateWorldMatrix(true,false);const s=g.getWorldScale(new T.Vector3());if(Math.min(s.x,s.y,s.z)<=0||Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6)throw Error('escala uniforme positiva exigida');return {...a,pos:ponto(id).toArray(),normal:new T.Vector3(...a.normal).transformDirection(g.matrixWorld).toArray(),diametro:a.diametro*s.x,externo:a.externo*s.x};}
 function atualizar(t,f={}){if(disposed)throw Error('descartado');last=pose(t,{...o,...f},d);const v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista');const ex=n(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),iso=sel(f.isolar),hi=sel(f.destaque);const x=last.x,px=dead+x+p/2;
 for(const [id,a] of Object.entries(pecas)){const m=meta[id];a.position.set(...m.ex).multiplyScalar(ex);a.rotation.set(0,0,0);if(['pistao','haste','vedacoes'].includes(id))a.position.x+=px;const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset');a.position.add(new T.Vector3(...off));}a.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&id==='camisaFrontal')&&(id!=='marcadores'||!!f.marcadores||iso.has(id))&&(id!=='camaraA'||ex===0)&&(id!=='camaraB'||tipo==='dupla'&&ex===0)&&(id!=='mola'||tipo==='simples')&&(id!=='vazamento'||last.estado==='vazamento'&&last.vazaoFuga>0&&ex===0);a.traverse(m=>{if(!m.isMesh)return;const mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id))mat.color.lerp(new T.Color(C.ambar),.6);mat.opacity=m.userData.fluid?.48:v==='transparente'&&meta[id].cover?.17:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}
 gland.position.x=L+cap*.88-px;fa.scale.y=dead+x;fa.position.x=(dead+x)/2;fb.scale.y=L-(dead+x+p);fb.position.x=(L+dead+x+p)/2;
 if(springMesh&&x!==oldX){const old=springMesh.geometry;geos.delete(old);old.dispose();springMesh.geometry=springGeo(x);geos.add(springMesh.geometry);oldX=x;}
 for(let i=0;i<drops.length;i++){const u=(i/drops.length+t*2)%1;drops[i].position.set(L+cap+u*D*.3,Y-u*D*.8,r+u*D*.3);}return last;}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,porta,atualizar,estado:()=>last,descartar};}
 K.MPM02CilindrosV1={...core,criar,criarSimples:o=>criar({...o,tipo:'simples'}),criarDupla:o=>criar({...o,tipo:'dupla'})};
})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02CilindrosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02CilindrosV1",false);
