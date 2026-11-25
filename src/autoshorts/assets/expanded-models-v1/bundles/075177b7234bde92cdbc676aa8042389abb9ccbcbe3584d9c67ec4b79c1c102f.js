;(function(){if(Object.hasOwn(K,"MPM02FreiosV1")||Object.hasOwn(window,"MPM02FreiosV1"))throw Error("Expanded namespace occupied: "+"MPM02FreiosV1");})();
(function(){'use strict';
const K=window.K,T=window.THREE,NS='MPM02FreiosV1';
if(!K||!T)throw Error('Carregue K e THREE antes da extensão');
if(Object.prototype.hasOwnProperty.call(K,NS))throw Error('Namespace já registrado: '+NS);
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function num(v,d,a,b,n){v=v===undefined?d:v;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(n+' inválido');return v;}
function en(v,d,ls,n){v=v??d;if(!ls.includes(v))throw RangeError(n+' inválido');return v;}
function dimensoes(op={}){const tipo=en(op.tipo,'disco',['disco','tambor'],'tipo'),R=num(op.raio,.12,.035,.35,'raio');return {tipo,R,ri:.66*R,ro:.95*R,raioEfetivo:tipo==='disco'?.805*R:.89*R,espDisco:.10*R,folga:.025*R,riTambor:.89*R,larguraTambor:.48*R};}
// Isolated inertia; two friction surfaces, prescribed normal force per surface.
function cinematica(op={},t=0,f={}){const d=dimensoes(op);t=num(t,0,-1e5,1e5,'t');const rpm=num(f.rpm??op.rpm,90,0,3000,'rpm'),dir=en(f.direcao??op.direcao,1,[-1,1],'direcao'),J=num(f.inercia??op.inercia,.8,.0001,1000,'inercia'),F=num(f.forcaNormal??op.forcaNormal,50,0,1e5,'forcaNormal'),mu=num(f.mu??op.mu,.35,0,1,'mu'),q=num(f.pressao??op.pressao,1,0,1,'pressao'),fase=num(f.fase??op.fase,0,-1e8,1e8,'fase'),est=en(f.estado,'freando',['livre','freando','falhaAtrito','travado'],'estado');
 const w0=rpm*TAU/60,contato=t>=0&&est!=='livre'&&q>0&&F>0,cap=contato&&est!=='falhaAtrito'&&est!=='travado'?2*mu*F*q*d.raioEfetivo:0,ts=cap>0?J*w0/cap:null;
 let w=w0,theta=w0*t,torque=0,energia=0,etapa=contato?'contato sem atrito':'livre';
 if(est==='travado'){w=0;theta=0;etapa='travado externamente';}
 else if(cap>0){const s=Math.min(t,ts);w=Math.max(0,w0-cap/J*s);theta=w0*s-.5*cap/J*s*s;torque=t<ts?cap:0;energia=Math.max(0,.5*J*(w0*w0-w*w));etapa=t<ts?'freando':'parado';}
 else if(est==='falhaAtrito'&&contato)etapa='falha: contato sem atrito';
 return {tipo:d.tipo,estado:est,etapa,theta:fase+dir*theta,rpm:dir*w*60/TAU,omega:dir*w,contato:est==='travado'||contato,capacidade:cap,torque:torque===0?0:-dir*torque,aceleracao:torque===0?0:-dir*torque/J,potenciaDissipada:torque*w,energiaDissipada:energia,energiaCinetica:.5*J*w*w,tempoParada:est==='travado'?0:ts,forcaNormal:contato?F*q:0};
}
const pal={aco:0xb5c4cb,escuro:0x465b61,verde:0x689688,atrito:0x8a6247,bronze:0xc69a64,ambar:0xeab66b,tampa:0xadcac0,borracha:0x354743};
function construir(op={},avulso=null){op={...op};const d=dimensoes(op),R=d.R,g=new T.Group(),pecas={},pontos={},recursos=new Set(),cores={...pal,...op.cores};g.name=NS+'.'+(avulso||d.tipo);g.scale.setScalar(num(op.escala,1,.01,100,'escala'));
 function part(id,p=g){const x=new T.Group();x.name=id;p.add(x);pecas[id]=x;return x;}
 function mesh(p,geo,key,x=0,y=0,z=0){const m=new T.MeshStandardMaterial({color:cores[key],metalness:key==='atrito'||key==='borracha'?.08:key==='aco'?.72:.38,roughness:key==='atrito'||key==='borracha'?.86:.43});recursos.add(geo);recursos.add(m);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 function box(p,x,y,z,w,h,l,key){return mesh(p,new T.BoxGeometry(w,h,l),key,x,y,z);}
 function cyl(p,r,h,key,x=0,y=0,z=0,n=40){const o=mesh(p,new T.CylinderGeometry(r,r,h,n),key,x,y,z);o.rotation.x=Math.PI/2;return o;}
 function ring(p,ri,ro,h,key,z=0){const c=Math.min(h*.16,(ro-ri)*.12),v=(x,y)=>new T.Vector2(x,y);const pts=[v(ri,-h/2+c),v(ri+c,-h/2),v(ro-c,-h/2),v(ro,-h/2+c),v(ro,h/2-c),v(ro-c,h/2),v(ri+c,h/2),v(ri,h/2-c),v(ri,-h/2+c)];const o=mesh(p,new T.LatheGeometry(pts,72),key,0,0,z);o.rotation.x=Math.PI/2;return o;}
 function sector(p,ri,ro,a,b,h,key,z=0){const s=new T.Shape(),N=Math.max(8,Math.ceil((b-a)*16));for(let i=0;i<=N;i++){const u=a+(b-a)*i/N,x=ro*Math.cos(u),y=ro*Math.sin(u);i?s.lineTo(x,y):s.moveTo(x,y);}for(let i=N;i>=0;i--){const u=a+(b-a)*i/N;s.lineTo(ri*Math.cos(u),ri*Math.sin(u));}s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});geo.translate(0,0,-h/2);return mesh(p,geo,key,0,0,z);}
 function perforado(p,ri,ro,h,key,z,furos,rf,cf){const sh=new T.Shape();sh.absarc(0,0,ro,0,TAU,false);const bore=new T.Path();bore.absarc(0,0,ri,0,TAU,true);sh.holes.push(bore);for(let i=0;i<furos;i++){const a=TAU*i/furos,hole=new T.Path();hole.absarc(cf*Math.cos(a),cf*Math.sin(a),rf,0,TAU,true);sh.holes.push(hole);}const geo=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:48});geo.translate(0,0,-h/2);return mesh(p,geo,key,0,0,z);}
 function disco(p){perforado(p,.57*R,R,d.espDisco,'aco',0,12,.035*R,.83*R);ring(p,.17*R,.59*R,.095*R,'escuro');perforado(p,.17*R,.43*R,.19*R,'verde',0,5,.045*R,.32*R);for(const s of [-1,1])ring(p,.17*R,.24*R,.045*R,'bronze',s*.116*R);}
 function pastilha(p){sector(p,d.ri,d.ro,Math.PI*.34,Math.PI*.66,.055*R,'atrito');sector(p,.64*R,.975*R,Math.PI*.32,Math.PI*.68,.035*R,'escuro',.045*R);}
 function sapata(p){sector(p,.69*R,.82*R,-1.1,1.1,.26*R,'verde');sector(p,.82*R,d.riTambor-d.folga,-1.02,1.02,.25*R,'atrito');sector(p,.65*R,.75*R,-.84,.84,.06*R,'escuro');for(const a of [-.75,.75])cyl(p,.035*R,.31*R,'bronze',.76*R*Math.cos(a),.76*R*Math.sin(a),0,12);}
 function tambor(p){sector(p,d.riTambor,R,0,Math.PI,d.larguraTambor,'aco');sector(p,d.riTambor,R,Math.PI,TAU,d.larguraTambor,'aco');perforado(p,.17*R,R,.075*R,'verde',.278*R,5,.043*R,.34*R);}
 let rotor,guard,base,back,cal,p1,p2,s1,s2,marca,atuador,cover,wall1,wall2;
 if(avulso){rotor=part(avulso);({disco,pastilha,sapata,tambor})[avulso](rotor);pontos.centro=[0,0,0];}
 else {rotor=part('rotor');base=part('suporte');const eixo=part('eixo',rotor);cyl(eixo,.165*R,1.18*R,'aco',0,0,-.22*R);cyl(eixo,.105*R,.30*R,'aco',0,0,-.88*R);box(eixo,0,.17*R,-.74*R,.09*R,.05*R,.24*R,'bronze');
 box(base,0,-1.37*R,-.28*R,1.75*R,.18*R,1.30*R,'escuro');box(base,0,-.78*R,-.63*R,.53*R,1.05*R,.20*R,'verde');ring(base,.17*R,.35*R,.24*R,'verde',-.63*R);ring(base,.167*R,.23*R,.26*R,'bronze',-.63*R);for(const x of [-.68,.68]){const b=cyl(base,.065*R,.06*R,'aco',x*R,-1.245*R,-.28*R,6);b.rotation.x=0;}
 marca=part('marcadores');const mark=part('marcaRotor',rotor);cyl(mark,.032*R,.024*R,'ambar',.36*R,0,d.tipo==='disco'?.108*R:.33*R,12);for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])sector(marca,1.05*R,1.10*R,a-.018,a+.018,.012*R,'ambar',.38*R);
 if(d.tipo==='disco'){const disc=part('disco',rotor);disco(disc);cal=part('pinca'); // open opposed-piston caliper: bridge outside disc and jaws behind pads
 box(cal,0,1.10*R,0,.58*R,.19*R,.72*R,'verde');for(const z of [-.28,.28]){const jaw=part(z>0?'pincaFrontal':'pincaTraseira',cal);sector(jaw,.62*R,1.14*R,Math.PI*.36,Math.PI*.64,.13*R,'verde',z*R);for(const x of [-.19,.19])cyl(jaw,.051*R,.08*R,'aco',x*R,.98*R,z*1.32*R,6);}
 for(const x of [-.20,.20]){box(cal,x*R,1.08*R,-.42*R,.13*R,.16*R,.26*R,'verde');cyl(cal,.044*R,.08*R,'aco',x*R,1.08*R,-.57*R,6);}
 p1=part('pastilhaFrontal');pastilha(p1);p2=part('pastilhaTraseira');pastilha(p2);p2.rotation.y=Math.PI; // mirror Z, symmetric in X
 atuador=part('pistoes');for(const z of [-1,1]){const piston=part(z>0?'pistaoFrontal':'pistaoTraseiro',atuador);cyl(piston,.11*R,.085*R,'bronze',0,.80*R,0);ring(piston,.108*R,.118*R,.027*R,'borracha');}
 guard=part('tampa');sector(guard,1.20*R,1.235*R,0,Math.PI,.66*R,'tampa');pontos.contato=[0,d.raioEfetivo,d.espDisco/2];pontos.atuador=[0,.8*R,.20*R];
 }else{back=part('espelho');perforado(back,.17*R,.985*R,.08*R,'escuro',-.285*R,4,.04*R,.46*R);cover=part('tampa',rotor);perforado(cover,.17*R,R,.075*R,'verde',.278*R,5,.043*R,.34*R);const drum=part('tambor',rotor);wall1=part('tamborSuperior',drum);sector(wall1,d.riTambor,R,0,Math.PI,d.larguraTambor,'aco');wall2=part('tamborInferior',drum);sector(wall2,d.riTambor,R,Math.PI,TAU,d.larguraTambor,'aco');
 s1=part('sapataDireita');sapata(s1);s2=part('sapataEsquerda');sapata(s2);s2.rotation.z=Math.PI;atuador=part('atuador');box(atuador,0,.53*R,-.18*R,.65*R,.16*R,.14*R,'verde');for(const x of [-.36,.36]){const o=cyl(atuador,.055*R,.20*R,'bronze',x*R,.53*R,-.18*R);o.rotation.set(0,0,Math.PI/2);}
 const retorno=part('retorno');for(const y of [-.35,.33]){const pts=[];for(let i=0;i<=120;i++){const u=i/120,a=u*TAU*9;pts.push(new T.Vector3((u-.5)*1.15*R,y*R+.025*R*Math.cos(a),.155*R+.025*R*Math.sin(a)));}mesh(retorno,new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,.008*R,8,false),'bronze');}pontos.contato=[d.riTambor,0,0];pontos.atuador=[0,.53*R,-.18*R];}
 pontos.centro=[0,0,0];pontos.eixo=[0,0,-.85*R];pontos.apoio=[0,-1.46*R,-.28*R];}
 let ultimo,desc=false;const lst=x=>x==null?[]:Array.isArray(x)?x:[x];
 function atualizar(t=0,f={}){if(desc)throw Error('objeto descartado');const s=cinematica(op,t,f),ex=num(f.explodir,0,0,1,'explodir'),vista=en(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),iso=lst(f.isolar),hi=lst(f.destaque);for(const id of [...iso,...hi])if(!pecas[id])throw RangeError('peça desconhecida: '+id);
 rotor.rotation.z=avulso==='pastilha'||avulso==='sapata'?0:s.theta;
 if(!avulso){base.position.y=-ex*.30*R;pecas.eixo.position.z=-ex*.9*R;if(p1){const z=d.espDisco/2+.0275*R+(s.contato?0:d.folga);p1.position.z=z+ex*.55*R;p2.position.z=-z-ex*.55*R;cal.position.y=ex*.65*R;atuador.position.y=ex*.35*R;pecas.pistaoFrontal.position.z=z+.105*R+ex*.70*R;pecas.pistaoTraseiro.position.z=-z-.105*R-ex*.70*R;guard.position.z=ex*.8*R;}else{const x=(s.contato?d.folga:0)+ex*.25*R;s1.position.x=x;s2.position.x=-x;back.position.z=-ex*.50*R;cover.position.z=ex*.75*R;pecas.tambor.position.z=ex*.35*R;atuador.position.y=ex*.20*R;pecas.retorno.position.z=ex*.35*R;}}
 for(const p of Object.values(pecas))p.visible=true;g.traverse(o=>{if(!o.isMesh)return;const ids=[];for(let p=o.parent;p&&p!==g;p=p.parent)ids.push(p.name);const has=id=>ids.includes(id);const selected=!iso.length||iso.some(has),highlight=hi.some(has);o.visible=selected&&!(has('marcadores')&&!f.marcadores)&&!(has('tampa')&&(vista==='corte'||vista==='isolado'))&&!(has('pincaFrontal')&&vista==='corte')&&!(has('suporte')&&vista==='isolado'&&!iso.includes('suporte'));const alpha=has('tampa')&&d.tipo==='disco'?.23:vista==='transparente'&&(has('tampa')||has('pinca')||has('tambor'))?.22:1;o.material.transparent=alpha<1;o.material.opacity=alpha;o.material.depthWrite=alpha===1;o.material.emissive.setHex(highlight?0xe5a44a:0);o.material.emissiveIntensity=highlight?.32:0;});ultimo=s;return {...s};}
 function ponto(id){if(!pontos[id])throw RangeError('ponto desconhecido: '+id);g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
 function descartar(){if(desc)return;desc=true;g.removeFromParent();for(const r of recursos)r.dispose();}
 atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,atualizar,estado:()=>({...ultimo}),descartar};}
const tipo=(op,t)=>({...op,tipo:t});K[NS]=Object.freeze({dimensoes,cinematica,criar:op=>construir(op),criarDisco:op=>construir(tipo(op,'disco')),criarTambor:op=>construir(tipo(op,'tambor')),criarRotorDisco:op=>construir(tipo(op,'disco'),'disco'),criarRotorTambor:op=>construir(tipo(op,'tambor'),'tambor'),criarPastilha:op=>construir(tipo(op,'disco'),'pastilha'),criarSapata:op=>construir(tipo(op,'tambor'),'sapata')});
})();

;
;(function(){if(typeof K["MPM02FreiosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02FreiosV1",false);
