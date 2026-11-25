;(function(){if(Object.hasOwn(K,"MPM02BombasCentrifugasV1")||Object.hasOwn(window,"MPM02BombasCentrifugasV1"))throw Error("Expanded namespace occupied: "+"MPM02BombasCentrifugasV1");})();
/* M02.024 — bombas centrífugas didáticas. Three.js r160; SI; Y vertical, eixo Z. */
(function(root){'use strict';
const TAU=2*Math.PI,G=9.80665,tipos=['aberta','fechada'],estados=['normal','bloqueada','desescorvada','travada','desmontada','cavitacao'];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mod=(x,n)=>((x%n)+n)%n;
function n(x,d,a,b,k){x=x??d;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k+' inválido');return x;}
function modelo(o={}){const tipo=o.tipo??'fechada';if(!tipos.includes(tipo))throw RangeError('tipo inválido');const R=n(o.raio,.09,.025,.5,'raio'),pas=n(o.pas,6,4,10,'pás');if(!Number.isInteger(pas))throw RangeError('pás inteiras');const rpmRef=n(o.rpmRef,1450,100,6000,'rpmRef'),H0=n(o.alturaRef,18,.1,500,'alturaRef'),Q0=n(o.vazaoRef,.004,.00001,1,'vazaoRef'),eta=n(o.rendimento,.65,.05,1,'rendimento'),a=1.12*R,b=1.52*R,x=(a+b)/2,h=.46*R,w=.045*R,y=2*R,rOut=(b-a)/2;
return {tipo,R,pas,rpmRef,H0,Q0,eta,kB:H0/(Q0*Q0),a,b,x,h,w,y,rOut,portas:{entrada:{pos:[0,0,.95*R],normal:[0,0,1],diametro:.72*R,externo:.81*R},saida:{pos:[x,2.75*R,0],normal:[0,1,0],diametro:2*rOut,externo:2*(rOut+w)}}};}
function curvaBomba(q,rpm,d){return d.H0*(rpm/d.rpmRef)**2-d.kB*q*q;}
function curvaSistema(q,hs,ks){return hs+ks*q*q;}
function pose(t,o={},d=modelo(o)){if(!Number.isFinite(t))throw RangeError('tempo inválido');const estado=o.estado??'normal';if(!estados.includes(estado))throw RangeError('estado inválido');const rpm=n(o.rpm,d.rpmRef,0,8000,'rpm'),direcao=n(o.direcao,1,-1,1,'direção');if(Math.abs(direcao)!==1)throw RangeError('direção ±1');const hs=n(o.alturaEstatica,3,0,1000,'altura estática'),ks=n(o.resistencia,1.5e6,0,1e12,'resistência'),rho=n(o.densidade,1000,1,20000,'densidade'),tv=n(o.tempoVisual,.025,0,1,'tempo visual'),fase=n(o.fase,0,-1e9,1e9,'fase'),rotorRPM=estado==='travada'||estado==='desmontada'?0:rpm*direcao;
const fator=estado==='cavitacao'?.55:1;const ativo=rotorRPM>0&&estado!=='desescorvada';const Hs=ativo?d.H0*(rpm/d.rpmRef)**2*fator:0,kB=d.kB*fator;let q=ativo&&estado!=='bloqueada'?Math.sqrt(Math.max(0,(Hs-hs)/(kB+ks))):0;const H=q>0?curvaSistema(q,hs,ks):Hs,P=rho*G*q*H;return {estado,rpm:rotorRPM,angulo:fase+rotorRPM*TAU/60*t*tv,vazao:q,altura:H,alturaFechamento:Hs,deltaP:rho*G*H,potenciaHidraulica:P,potenciaEixoEstimada:q>0?P/d.eta:null,tempoFluido:t*tv,vazaoEntrada:q,vazaoSaida:q,curvaValida:direcao===1&&estado!=='cavitacao',regime:q>0?'escoando':ativo?'sem vazão':'inativo'};}
// Caminho interno da voluta: boca de descarga em +Y; contorno aberto na boca.
function contorno(d,N=180){const p=[[d.a,d.y]];for(let i=0;i<=N;i++){const u=i/N,a=.9+(TAU-.9)*u,r=d.a+(d.b-d.a)*u*u;p.push([r*Math.cos(a),r*Math.sin(a)]);}p.push([d.b,d.y]);return p;}
function exterior(p,w){return p.map((v,i)=>{const normal=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);return [y/l,-x/l];};if(i===0)return [v[0]-w,v[1]];if(i===p.length-1)return [v[0]+w,v[1]];const u=normal(p[Math.max(0,i-1)],p[i===0?1:i]),z=normal(p[i===p.length-1?i-1:i],p[Math.min(p.length-1,i+1)]),x=u[0]+z[0],y=u[1]+z[1],l=Math.hypot(x,y)||1,den=Math.max(.35,(x*z[0]+y*z[1])/l);return [v[0]+w*x/l/den,v[1]+w*y/l/den];});}
// Pás curvas para trás para sentido +Z. Coordenadas de contorno em XY.
function pa(d,i,N=32){const pts=[],R=d.R,a=i*TAU/d.pas;for(const s of [-1,1])for(let j=0;j<=N;j++){const u=(s===-1?j:N-j)/N,r=R*(.39+.55*u),theta=a-.72*u+s*.045;pts.push([r*Math.cos(theta),r*Math.sin(theta)]);}return pts;}
// Marcadores de fluxo didáticos; não representam partículas físicas ou linhas CFD.
function caminho(u,d){u=mod(u,1);const R=d.R;if(u<.18)return [0,0,d.portas.entrada.pos[2]*(1-u/.18)];if(u<.44){const v=(u-.18)/.26,r=(d.a+R)/2*v,a=-.9*(1-v);return [r*Math.cos(a),r*Math.sin(a),0];}if(u<.86){const v=(u-.44)/.42,a=v*TAU,r=(d.a+R)/2+(d.x-(d.a+R)/2)*v*v;return [r*Math.cos(a),r*Math.sin(a),0];}return [d.x,d.portas.saida.pos[1]*(u-.86)/.14,0];}
const api={modelo,pose,curvaBomba,curvaSistema,contorno,exterior,pa,caminho};if(typeof module==='object'&&module.exports)module.exports=api;if(!root?.K||!root?.THREE)return;const T=root.THREE,K=root.K;if(K.MPM02BombasCentrifugasV1)return;
function criar(o={}){const d=modelo(o),{R,h,w,x,y,rOut}=d,esc=n(o.escala,1,.01,100,'escala'),N=n(o.particulas,80,0,256,'partículas');if(!Number.isInteger(N))throw RangeError('partículas inteiras');const g=new T.Group();g.name='M02.024 '+d.tipo;g.scale.setScalar(esc);const pecas={},meta={},geos=new Set(),mats=new Set(),C={verde:0x658d7d,aco:0xa6bbc6,bronze:0xc3a16c,escuro:0x40564f,agua:0x51b8dc,ambar:0xe4ae58,madeira:0xa78e73};
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,col,pos=[0,0,0]){const m=new T.MeshStandardMaterial({color:C[col],roughness:.5,metalness:col==='aco'||col==='bronze'?.35:.08,side:T.DoubleSide});const me=new T.Mesh(geo,m);me.position.fromArray(pos);p.add(me);geos.add(geo);mats.add(m);me.userData.baseColor=m.color.clone();return me;}
function shape(pts){const s=new T.Shape();pts.forEach((v,i)=>i?s.lineTo(...v):s.moveTo(...v));s.closePath();return s;}
function hole(s,cx,cy,r){const p=new T.Path();p.absarc(cx,cy,r,0,TAU,true);s.holes.push(p);}
function extr(p,s,dep,col,z){return mesh(p,new T.ExtrudeGeometry(s,{depth:dep,bevelEnabled:false,curveSegments:48}),col,[0,0,z]);}
function ring(p,ri,ro,len,col,pos,axis='z'){const s=new T.Shape();s.absarc(0,0,ro,0,TAU,false);if(ri>0)hole(s,0,0,ri);const m=mesh(p,new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false,curveSegments:48}),col,pos);if(axis==='y')m.rotation.x=-Math.PI/2;return m;}
function box(p,s,col,pos){return mesh(p,new T.BoxGeometry(...s),col,pos);}
const inner=contorno(d),outer=exterior(inner,w);const corpo=part('voluta',[0,0,-1.45*R],true);extr(corpo,shape([...inner,...outer.slice().reverse()]),h,'verde',-h/2); // parede lateral contínua
const back=part('tampaTraseira',[0,0,-2*R],true),bs=shape(outer);hole(bs,0,0,.15*R);extr(back,bs,w,'verde',-h/2-w);const front=part('tampaFrontal',[0,0,2*R],true),fs=shape(outer);hole(fs,0,0,.36*R);extr(front,fs,w,'verde',h/2);
const inlet=part('entrada',[0,0,2.65*R],true);ring(inlet,.36*R,.405*R,.95*R-h/2-w,'aco',[0,0,h/2+w]);ring(inlet,.36*R,.52*R,.065*R,'verde',[0,0,.885*R]);
// Transição retângulo-círculo de descarga, paredes interna e externa.
const outlet=part('descarga',[0,1.6*R,0],true);function loft(){const V=[],I=[],M=96,L=2;for(let shell=0;shell<2;shell++)for(let j=0;j<L;j++)for(let i=0;i<M;i++){const a=i*TAU/M,cs=Math.cos(a),sn=Math.sin(a),pad=shell*w;let xx,zz,yy;if(j===0){const f=1/Math.max(Math.abs(cs)/(rOut+pad),Math.abs(sn)/(h/2+pad));xx=f*cs;zz=f*sn;yy=y;}else{xx=(rOut+pad)*cs;zz=(rOut+pad)*sn;yy=2.48*R;}V.push(x+xx,yy,zz);}for(let shell=0;shell<2;shell++)for(let i=0;i<M;i++){const a=shell*L*M+i,b=shell*L*M+(i+1)%M,c=a+M,e=b+M;I.push(...(shell?[a,c,b,b,c,e]:[a,b,c,b,e,c]));}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setIndex(I);geo.computeVertexNormals();return geo;}mesh(outlet,loft(),'verde');ring(outlet,rOut,rOut+w,.27*R,'aco',[x,2.48*R,0],'y');ring(outlet,rOut,rOut+2.4*w,.075*R,'verde',[x,2.675*R,0],'y');
const shaft=part('eixo',[0,0,-2.8*R]);ring(shaft,0,.14*R,1.9*R,'aco',[0,0,-1.85*R]);const rotor=part('rotor',[0,0,1.05*R]);ring(rotor,0,.95*R,.055*R,'bronze',[0,0,-h/2+.034*R]);ring(rotor,0,.2*R,.18*R,'aco',[0,0,-.09*R]);
const blades=[];for(let i=0;i<d.pas;i++){const p=part('pa'+(i+1),[Math.cos(i*TAU/d.pas)*.55*R,Math.sin(i*TAU/d.pas)*.55*R,1.15*R]);extr(p,shape(pa(d,i)),h-.165*R,'bronze',-h/2+.089*R);blades.push(p);}
if(d.tipo==='fechada'){const sh=part('discoFrontalRotor',[0,0,1.7*R]);ring(sh,.36*R,.95*R,.045*R,'bronze',[0,0,h/2-.076*R]);}
const suporte=part('suporte',[0,-.75*R,0]);box(suporte,[3.35*R,.16*R,2.4*R],'madeira',[0,-1.72*R,-.53*R]);for(const a of [-1,1])box(suporte,[.35*R,.4*R,1.2*R],'verde',[a*.85*R,-1.44*R,-.4*R]);const mancal=part('mancal',[0,0,-2*R]);ring(mancal,.145*R,.43*R,.46*R,'verde',[0,0,-1.4*R]);
const motor=part('motor',[0,0,-2.7*R]);ring(motor,0,.63*R,.95*R,'verde',[0,0,-2.62*R]);for(let i=0;i<12;i++){const a=i*TAU/12,m=box(motor,[.11*R,.17*R,.74*R],'verde',[.65*R*Math.cos(a),.65*R*Math.sin(a),-2.13*R]);m.rotation.z=a-Math.PI/2;}box(motor,[.9*R,.27*R,.66*R],'escuro',[0,-.69*R,-2.14*R]);
const parafusos=part('fixadores',[0,0,2.2*R]);for(let i=0;i<12;i++){const j=2+Math.round(i/12*(inner.length-5)),v=inner[j],b=outer[j];ring(parafusos,0,.035*R,.09*R,'aco',[(v[0]+b[0])/2,(v[1]+b[1])/2,h/2+w]);}
const fluid=part('fluxo'),dots=[];if(N){const geo=new T.SphereGeometry(.024*R,10,8);geos.add(geo);const mat=new T.MeshStandardMaterial({color:C.agua,emissive:C.agua,emissiveIntensity:.32,roughness:.38});mats.add(mat);for(let i=0;i<N;i++){const m=new T.Mesh(geo,mat);fluid.add(m);dots.push(m);}}
const markers=part('marcadores');for(const [p,axis] of [[d.portas.entrada.pos,'z'],[d.portas.saida.pos,'y']]){const a=mesh(markers,new T.ConeGeometry(.09*R,.27*R,16),'ambar',p);if(axis==='z')a.rotation.x=Math.PI/2;}
const points={centro:[0,0,0],rotor:[0,0,0],lingueta:[d.a,0,0],entrada:d.portas.entrada.pos,saida:d.portas.saida.pos,camera:[3*R,2*R,6*R],motor:[0,0,-2.1*R]};let last,dead=false;
function ponto(id){if(!points[id])throw RangeError('ponto inválido');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...points[id]));}
function porta(id){const p=d.portas[id];if(!p)throw RangeError('porta inválida');g.updateWorldMatrix(true,false);const s=g.getWorldScale(new T.Vector3());if(Math.min(s.x,s.y,s.z)<=0||Math.max(s.x,s.y,s.z)-Math.min(s.x,s.y,s.z)>1e-6)throw Error('escala positiva uniforme');return {...p,pos:ponto(id).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray(),diametro:p.diametro*s.x,externo:p.externo*s.x};}
function atualizar(t,f={}){if(dead)throw Error('descartado');last=pose(t,{...o,...f},d);const v=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(v))throw RangeError('vista inválida');const ex=n(f.explodir,last.estado==='desmontada'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),iso=sel(f.isolar),hi=sel(f.destaque);for(const [id,p] of Object.entries(pecas)){const m=meta[id];p.position.set(...m.ex).multiplyScalar(ex);p.rotation.set(0,0,0);if(id==='rotor'||id==='eixo'||id==='discoFrontalRotor'||/^pa\d+$/.test(id))p.rotation.z=last.angulo;const off=f.offsets?.[id];if(off!==undefined){if(!Array.isArray(off)||off.length!==3||!off.every(Number.isFinite))throw RangeError('offset inválido');p.position.add(new T.Vector3(...off));}p.visible=(!iso.size||iso.has(id))&&!(v==='corte'&&['tampaFrontal','entrada','fixadores','discoFrontalRotor'].includes(id))&&(id!=='marcadores'||f.marcadores||iso.has(id))&&(id!=='fluxo'||(last.vazao>0&&ex===0&&(v!=='montado'||f.fluxo===true)));p.traverse(x=>{if(!x.isMesh||!x.userData.baseColor)return;const mat=x.material;mat.color.copy(x.userData.baseColor);if(hi.has(id))mat.color.lerp(new T.Color(C.ambar),.6);mat.opacity=v==='transparente'&&m.cover?.2:1;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}const freq=last.vazao/(Math.PI*(.36*R)**2*5*R);for(let i=0;i<dots.length;i++){dots[i].position.fromArray(caminho(i/dots.length+last.tempoFluido*freq,d));dots[i].scale.setScalar(last.estado==='cavitacao'&&i%3===0?1.7:1);}if(dots.length){dots[0].material.color.setHex(last.estado==='cavitacao'?0xcceaf2:C.agua);dots[0].material.emissive.setHex(last.estado==='cavitacao'?0xa4d5e7:C.agua);}return last;}
function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const a of geos)a.dispose();for(const a of mats)a.dispose();g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos:points,ponto,porta,atualizar,estado:()=>last,descartar};}
Object.assign(api,{criar,criarAberta:o=>criar({...o,tipo:'aberta'}),criarFechada:o=>criar({...o,tipo:'fechada'})});K.MPM02BombasCentrifugasV1=api;
})(typeof window==='undefined'?null:window);

;
;(function(){if(typeof K["MPM02BombasCentrifugasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02BombasCentrifugasV1",false);
