;(function(){if(Object.hasOwn(K,"MPM02EmbreagensV1")||Object.hasOwn(window,"MPM02EmbreagensV1"))throw Error("Expanded namespace occupied: "+"MPM02EmbreagensV1");})();
(function(){'use strict';
const K=window.K,T=window.THREE,NS='MPM02EmbreagensV1';
if(!K||!T)throw Error('Carregue K e THREE antes da extensão');
if(Object.prototype.hasOwnProperty.call(K,NS))throw Error('Namespace já registrado: '+NS);
const TAU=2*Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(x,d,a,b,n){const v=x===undefined?d:x;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n+' fora dos limites');return v;}
function inteiro(x,d,a,b,n){const v=num(x,d,a,b,n);if(!Number.isInteger(v))throw RangeError(n+' deve ser inteiro');return v;}
function enumv(x,d,ls,n){const v=x??d;if(!ls.includes(v))throw RangeError(n+' inválido');return v;}
function dimensoes(op={}){const tipo=enumv(op.tipo,'monodisco',['monodisco','multidisco','garras'],'tipo'),R=num(op.raio,.09,.025,.3,'raio'),n=tipo==='multidisco'?inteiro(op.discos,3,2,5,'discos'):1,garras=inteiro(op.garras,6,4,12,'garras');return {tipo,R,n,garras,ri:.48*R,ro:.88*R,espA:.085*R,espB:.12*R,folga:.055*R,alturaGarra:.22*R,passo:TAU/garras,interfaces:tipo==='garras'?0:2*n};}
// Constant driving speed, unloaded driven inertia, kinetic torque = capacity until sync.
function cinematica(op={},t=0,f={}){const d=dimensoes(op);t=num(t,0,-1e5,1e5,'t');const dir=enumv(f.direcao??op.direcao,1,[1,-1],'direcao'),rpm=num(f.rpm??op.rpm,60,0,1200,'rpm'),rpm0=num(f.rpmSaidaInicial??op.rpmSaidaInicial,0,-1200,1200,'rpmSaidaInicial'),w=dir*rpm*TAU/60,w0=rpm0*TAU/60,phi=num(f.fase??op.fase,0,-1e8,1e8,'fase'),est=enumv(f.estado,d.tipo==='garras'?'engatada':'sincronizando',d.tipo==='garras'?['desacoplada','engatada','sincronizada','tentativa','travada']:['desacoplada','acoplada','sincronizando','travada'],'estado');
 let a=w*t+phi,b=w0*t+phi,wo=w0,wi=w,eng=0,cap=null,torque=null,heat=null,energy=null,sync=null,etapa=est;
 if(d.tipo==='garras'){
   const phase=d.passo/2;
   b+=phase;
   if(est==='engatada'||est==='sincronizada'){b=a+phase;wo=w;eng=est==='engatada'?1:num(f.engate,0,0,1,'engate');etapa=eng===1?'engatada':'sincronizada';}
   if(est==='tentativa'){b-=phase;etapa='engate recusado (sem sincronização prévia)';}
   if(est==='travada'){a=phi;b=phi+phase;wi=wo=0;eng=1;}
   return {tipo:d.tipo,estado:est,etapa,thetaEntrada:a,thetaSaida:b,rpmEntrada:wi*60/TAU,rpmSaida:wo*60/TAU,deltaOmega:wi-wo,engate:eng,capacidade:null,torqueSaida:null,potenciaDissipada:null,energiaDissipada:null,tempoSincronizacao:null};
 }
 const mu=num(f.mu??op.mu,.32,0,1,'mu'),F=num(f.forcaAxial??op.forcaAxial,500,0,1e5,'forcaAxial'),J=num(f.inercia??op.inercia,.08,.0001,100,'inercia'),q=num(f.pressao,1,0,1,'pressao');
 const ativo=est!=='desacoplada'&&q>0&&F>0;eng=ativo?1:0;cap=ativo?d.interfaces*mu*F*q*(d.ri+d.ro)/2:0;const dw=w-w0,sg=Math.sign(dw),delta=Math.abs(dw);sync=delta===0?0:cap>0?J*delta/cap:null;torque=heat=energy=0;
 if(est==='travada'){a=b=phi;wo=wi=0;etapa='travada externamente';}
 else if(est==='acoplada'){if(!ativo||cap===0)throw RangeError('acoplada exige capacidade positiva');b=a;wo=w;etapa='acoplada (já sincronizada)';}
 else if(est==='sincronizando'&&t<0){eng=0;cap=0;etapa='antes do contato';}
 else if(est==='sincronizando'&&ativo&&cap>0){const tt=Math.max(0,t),s=Math.min(tt,sync??0),acc=sg*cap/J;wo=w0+acc*s;b=phi+w0*t+.5*acc*s*s+(t>0?(wo-w0)*(tt-s):0);torque=(t>=0&&tt<sync)?sg*cap:0;heat=Math.abs(torque*(w-wo));energy=Math.max(0,cap*(delta*s-.5*cap/J*s*s));etapa=tt<sync?'patinando':'sincronizada';}
 else {etapa=ativo?'contato sem transmissão':'desacoplada';}
 return {tipo:d.tipo,estado:est,etapa,thetaEntrada:a,thetaSaida:b,rpmEntrada:wi*60/TAU,rpmSaida:wo*60/TAU,deltaOmega:wi-wo,engate:eng,capacidade:cap,torqueSaida:torque,potenciaDissipada:heat,energiaDissipada:energy,tempoSincronizacao:sync};
}
const defaults={aco:0xaab9c2,verde:0x689587,bronze:0xbe986f,atrito:0x745344,escuro:0x394d53,ambar:0xe9b768,tampa:0xbad8d2};
function construir(op={},avulso=null){const d=dimensoes(op),R=d.R,escala=num(op.escala,1,.01,100,'escala'),g=new T.Group(),pecas={},pontos={},recursos=new Set(),materials=[],rotors=[],stack=[],pinos=[];g.name='MPM02EmbreagensV1.'+(avulso||d.tipo);g.scale.setScalar(escala);
 const palette={...defaults,...op.cores};
 function mat(c,metal=.5,rough=.43){const m=new T.MeshStandardMaterial({color:palette[c],metalness:metal,roughness:rough});recursos.add(m);materials.push([m,c]);return m;}
 const M={aco:mat('aco',.73,.37),verde:mat('verde',.35),bronze:mat('bronze',.57),atrito:mat('atrito',.05,.85),escuro:mat('escuro',.33),ambar:mat('ambar',.35),tampa:mat('tampa',.05,.25)};
 function part(id,parent=g){const p=new T.Group();p.name=id;parent.add(p);pecas[id]=p;return p;}
 function mesh(p,geo,key,x=0,y=0,z=0){recursos.add(geo);const m=M[key].clone();recursos.add(m);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 // Chamfered annulus via lathe (axis Y -> Z); actual open bore.
 function ring(p,ri,ro,h,key,z=0){const c=Math.min(h*.18,(ro-ri)*.15),v=(x,y)=>new T.Vector2(x,y);const pts=[v(ri,-h/2+c),v(ri+c,-h/2),v(ro-c,-h/2),v(ro,-h/2+c),v(ro,h/2-c),v(ro-c,h/2),v(ri+c,h/2),v(ri,h/2-c),v(ri,-h/2+c)];const o=mesh(p,new T.LatheGeometry(pts,64),key,0,0,z);o.rotation.x=Math.PI/2;return o;}
 function cyl(p,r,h,key,x=0,y=0,z=0,segments=48){const o=mesh(p,new T.CylinderGeometry(r,r,h,segments,1),key,x,y,z);o.rotation.x=Math.PI/2;return o;}
 function box(p,x,y,z,w,h,l,key,rot=0){const o=mesh(p,new T.BoxGeometry(w,h,l),key,x,y,z);o.rotation.z=rot;return o;}
 function segment(p,ri,ro,a,b,h,key,z){const sh=new T.Shape(),N=14;for(let i=0;i<=N;i++){let t=a+(b-a)*i/N;const x=ro*Math.cos(t),y=ro*Math.sin(t);i?sh.lineTo(x,y):sh.moveTo(x,y);}for(let i=N;i>=0;i--){let t=a+(b-a)*i/N;sh.lineTo(ri*Math.cos(t),ri*Math.sin(t));}sh.closePath();const geo=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:1});geo.translate(0,0,-h/2);return mesh(p,geo,key,0,0,z);}
 function bolt(p,a,r,z){const x=r*Math.cos(a),y=r*Math.sin(a);cyl(p,.038*R,.055*R,'aco',x,y,z,6);}
 function inputPlate(p,h,pressure=false){ring(p,.34*R,R,h,'aco');for(let i=0;i<8;i++){const a=i*TAU/8;box(p,1.014*R*Math.cos(a),1.014*R*Math.sin(a),0,.11*R,.14*R,h*.9,'verde',a);}}
 function frictionPlate(p){ring(p,.19*R,.90*R,d.espB*.58,'escuro');for(let i=0;i<12;i++){const a=i*TAU/12+.023,b=(i+1)*TAU/12-.023;for(const s of [-1,1])segment(p,d.ri,d.ro,a,b,d.espB*.21,'atrito',s*d.espB*.395);}
 ring(p,.145*R,.32*R,d.espB*1.4,'bronze');for(let i=0;i<6;i++){const a=i*TAU/6;const x=.375*R*Math.cos(a),y=.375*R*Math.sin(a);cyl(p,.036*R,d.espB*.8,'aco',x,y,0,12);}}
 function dog(p,sign){ring(p,.20*R,.94*R,.16*R,'verde');ring(p,.12*R,.34*R,.24*R,'aco');for(let i=0;i<d.garras;i++){const a=i*d.passo;segment(p,.50*R,.89*R,a-d.passo*.16,a+d.passo*.16,d.alturaGarra,'aco',sign*(.08*R+d.alturaGarra/2));}for(let i=0;i<6;i++)bolt(p,i*TAU/6,.42*R,-sign*.105*R);}
 let A,B,drum,guard,base,shaftA,shaftB,marker,stackEnd=0; const isDog=d.tipo==='garras';
 if(avulso==='disco'){B=part('discoFriccao');frictionPlate(B);rotors.push([B,'saida']);pontos.centro=[0,0,0];}
 else if(avulso==='garra'){A=part('coroaGarras');dog(A,1);rotors.push([A,'entrada']);pontos.centro=[0,0,0];}
 else {
 A=part('entrada');B=part('saida');shaftA=part('eixoEntrada',A);shaftB=part('eixoSaida',B);drum=part('cesto',A);
 if(isDog){const left=part('coroaEntrada',A);dog(left,1);const right=part('coroaSaida',B);dog(right,-1);stack.push({p:left,z:-.08*R,index:0},{p:right,z:0,index:1});stackEnd=.15*R+2*d.alturaGarra;}
 else {let z=-d.espA/2;for(let i=0;i<=2*d.n;i++){const input=i%2===0,h=input?d.espA:d.espB;if(i)z+=(h+(input?d.espB:d.espA))/2;const id=i===0?'volante':i===2*d.n?'plato':input?'separador'+i/2:'disco'+(i+1)/2;const p=part(id,input?A:B);if(input)inputPlate(p,h,i===2*d.n);else frictionPlate(p);stack.push({p,z,index:i});}stackEnd=z+d.espA/2+2*d.n*d.folga;
  // Open basket: rigid rails at outer radius, integrated with driving back plate.
  ring(drum,.94*R,1.17*R,.13*R,'verde',-.12*R);ring(drum,1.065*R,1.17*R,.10*R,'verde',stackEnd+.18*R);for(let i=0;i<8;i++){const a=i*TAU/8;box(drum,1.12*R*Math.cos(a),1.12*R*Math.sin(a),stackEnd/2,.11*R,.15*R,stackEnd+.38*R,'verde',a);bolt(drum,a,1.08*R,-.20*R);}
 }
 const rear=-.85*R,front=stackEnd+.9*R;
 cyl(shaftA,.14*R,.72*R,'aco',0,0,-.48*R);ring(shaftA,.14*R,.39*R,.14*R,'verde',-.14*R);box(shaftA,0,.15*R,-.48*R,.09*R,.055*R,.35*R,'bronze');
 // Long driven hub/shaft reaches all plates; no contact with driving shaft.
 const hubStart=isDog?.16*R:.015*R,hubEnd=front-.08*R; cyl(shaftB,.141*R,hubEnd-hubStart,'aco',0,0,(hubStart+hubEnd)/2);for(let i=0;i<8;i++){const a=i*TAU/8;box(shaftB,.157*R*Math.cos(a),.157*R*Math.sin(a),(hubStart+stackEnd+.22*R)/2,.045*R,.045*R,stackEnd+.22*R-hubStart,'bronze',a);}
 cyl(shaftB,.115*R,.25*R,'aco',0,0,front);cyl(shaftB,.035*R,.022*R,'ambar',.076*R,0,front+.13*R);cyl(shaftA,.035*R,.022*R,'ambar',.093*R,0,-.85*R);base=part('suporte');for(const z of [rear+.12*R,front-.08*R]){box(base,0,-.70*R,z,.63*R,.95*R,.15*R,'verde');ring(base,.155*R,.35*R,.22*R,'verde',z);ring(base,.145*R,.22*R,.24*R,'bronze',z);for(const x of [-.32,.32]){box(base,x*R,-1.24*R,z,.27*R,.11*R,.40*R,'verde');cyl(base,.05*R,.06*R,'aco',x*R,-1.17*R,z,6);}}
 box(base,0,-1.36*R,(front+rear)/2,1.26*R,.13*R,front-rear+.65*R,'escuro');
 guard=part('tampa');segment(guard,1.23*R,1.27*R,Math.PI*.12,Math.PI*.92,stackEnd+.48*R,'tampa',stackEnd/2);marker=part('marcadores');for(const z of [-.76*R,front])cyl(marker,.035*R,.028*R,'ambar',.13*R,0,z);marker.visible=false;
 rotors.push([A,'entrada'],[B,'saida']);pontos.centro=[0,0,stackEnd/2];pontos.entrada=[0,0,-.70*R];pontos.saida=[0,0,front];pontos.apoio=[0,-1.425*R,stackEnd/2];pontos.contato=[d.ro,0,isDog?d.alturaGarra:0];
 }
 let disposed=false,last=null;
 function list(x){return x===undefined||x===null?[]:Array.isArray(x)?x:[x];}
 function atualizar(t=0,f={}){if(disposed)throw Error('objeto descartado');const s=cinematica(op,t,f),ex=num(f.explodir,0,0,1,'explodir'),vista=enumv(f.vista,'montado',['montado','corte','transparente','isolado'],'vista');const iso=list(f.isolar),hi=list(f.destaque);for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida: '+id);
 for(const [p,side] of rotors){p.rotation.z=side==='entrada'?s.thetaEntrada:s.thetaSaida;}
 if(!avulso){for(const {p,z,index} of stack){const open=1-s.engate;p.position.z=isDog?(index===0?z-ex*.22*R:.08*R+2*d.alturaGarra+.08*R-s.engate*(.75*d.alturaGarra+.08*R)+ex*.85*R):z+index*d.folga*open+(index-d.n)*ex*.30*R;}drum.position.z=-ex*.60*R;shaftA.position.z=-ex*.95*R;shaftB.position.z=ex*.95*R;guard.position.z=ex*.90*R;base.position.y=-ex*.35*R;}
 // Visibility and highlighting are evaluated per mesh, allowing isolation of nested groups.
 const ancestors=o=>{const a=[];for(let p=o.parent;p&&p!==g;p=p.parent)a.push(p.name);return a;};
 for(const p of Object.values(pecas))p.visible=true;
 g.traverse(o=>{if(!o.isMesh)return;const ids=ancestors(o),inIso=!iso.length||iso.some(x=>ids.includes(x)),inHi=hi.some(x=>ids.includes(x));let show=inIso;if(ids.includes('tampa')&&(vista==='corte'||vista==='isolado'))show=false;if(ids.includes('suporte')&&vista==='isolado'&&!iso.includes('suporte'))show=false;if(ids.includes('marcadores')&&!f.marcadores)show=false;o.visible=show;o.material.transparent=ids.includes('tampa')||vista==='transparente'&&(ids.includes('cesto')||ids.includes('plato')||ids.includes('coroaEntrada'));o.material.opacity=ids.includes('tampa')?.24:o.material.transparent?.22:1;o.material.depthWrite=!o.material.transparent;o.material.emissive.setHex(inHi?0xe7a649:0);o.material.emissiveIntensity=inHi?.29:0;});
 last=s;return {...s};}
 function ponto(id){if(!pontos[id])throw RangeError('ponto desconhecido: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
 function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const r of recursos)r.dispose();}
 atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,atualizar,estado:()=>({...last}),descartar};
}
const criar=op=>construir(op||{}),tipo=(op,t)=>({...op,tipo:t});
K[NS]=Object.freeze({versao:'1.0.0',dimensoes,cinematica,criar,criarMonodisco:op=>criar(tipo(op,'monodisco')),criarMultidisco:op=>criar(tipo(op,'multidisco')),criarGarras:op=>criar(tipo(op,'garras')),criarDisco:op=>construir(tipo(op,'monodisco'),'disco'),criarCoroaGarras:op=>construir(tipo(op,'garras'),'garra')});
})();

;
;(function(){if(typeof K["MPM02EmbreagensV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02EmbreagensV1",false);
