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
;(function(){if(Object.hasOwn(K,"MPM02FrenagemV1")||Object.hasOwn(window,"MPM02FrenagemV1"))throw Error("Expanded namespace occupied: "+"MPM02FrenagemV1");})();
(function(root){'use strict';
const PI=Math.PI,G=9.81,types=['disco','misto'],faults=['normal','vazamentoA','vazamentoB','absFalha','atritoBaixo'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,a,k){x=x===undefined?d:x;if(!a.includes(x))throw RangeError(k);return x;}
function modelo(o={}){return {tipo:e(o.tipo,'disco',types,'tipo'),massa:n(o.massa,1400,500,4000,'massa'),raio:n(o.raioRoda,.31,.2,.5,'raioRoda'),balanco:n(o.balanco,.60,.4,.8,'balanco'),areaM:n(o.areaM,3.8e-4,1e-4,.002,'areaM'),areaF:n(o.areaF,.0024,.0002,.008,'areaF'),areaT:n(o.areaT,.0015,.0002,.008,'areaT'),rf:n(o.raioFreioF,.12,.05,.2,'raioFreioF'),rt:n(o.raioFreioT,.10,.05,.2,'raioFreioT'),mu:n(o.muPastilha,.35,0,1,'muPastilha'),servo:n(o.servo,4,1,8,'servo'),proporcao:n(o.proporcaoTraseira,.65,0,1,'proporcaoTraseira'),capF:n(o.capacidadeF,5000,1000,20000,'capacidadeF'),capT:n(o.capacidadeT,3500,1000,20000,'capacidadeT'),escala:n(o.escala,1,.01,30,'escala')};}
function simular(t,f={},m=modelo()){t=n(t,0,0,1e6,'t');const tempo=t*n(f.velocidade,1,0,10,'velocidade'),dir=e(f.direcao,1,[-1,1],'direcao'),v0=n(f.velInicial,20,0,60,'velInicial'),pedal=n(f.pedal,.7,0,1,'pedal'),ader=n(f.aderencia,.75,0,1.3,'aderencia'),amb=n(f.ambiente,25,-30,60,'ambiente'),falha=e(f.falha,'normal',faults,'falha'),abs=f.abs!==false&&falha!=='absFalha',p=pedal*500*m.servo/m.areaM,mu=m.mu*(falha==='atritoBaixo'?.25:1);
// Circuitos diagonais A=(FE,TD), B=(FD,TE). Carga normal estática, sem transferência.
const wheels=['FE','FD','TE','TD'].map((id,i)=>{const front=i<2,circuit=i===0||i===3?'A':'B',pressure=(falha==='vazamento'+circuit?0:p)*(front?1:m.proporcao),area=front?m.areaF:m.areaT,r=front?m.rf:m.rt,N=m.massa*G*(front?m.balanco:1-m.balanco)/2,capacity=2*mu*pressure*area*r,requested=capacity/m.raio,limit=ader*N,locked=!abs&&requested>limit&&v0>0,force=locked?.75*limit:Math.min(requested,limit),torque=force*m.raio;return {id,front,circuit,pressure,N,capacity,requested,limit,locked,absAtivo:abs&&requested>limit&&v0>0,force,torque};});
const F=wheels.reduce((s,w)=>s+w.force,0),a=F/m.massa,ts=a>0?v0/a:null,elapsed=ts===null?tempo:Math.min(tempo,ts),v=Math.max(0,v0-a*elapsed),dist=v0*elapsed-.5*a*elapsed**2,active=v>1e-10,energy=F*dist;
for(const w of wheels){w.energia=w.force*dist;w.calorFreio=w.locked?0:w.energia;w.calorPneu=w.locked?w.energia:0;w.temperatura=amb+w.calorFreio/(w.front?m.capF:m.capT);w.omega=w.locked?0:dir*v/m.raio;w.angulo=w.locked?0:dir*dist/m.raio;w.potencia=active?w.force*v:0;w.torqueEfetivo=active?w.torque:0;w.pressaoEfetiva=w.absAtivo&&w.requested>0?w.pressure*w.force/w.requested:w.pressure;}
return {t,tempo,falha,tipo:m.tipo,abs,pedal,pressaoMestre:p,velocidade:active?dir*v:0,distancia:dist,desaceleracao:active?a:0,desaceleracaoCap:a,tempoParada:ts,distanciaParada:ts===null?null:v0*ts/2,energiaInicial:.5*m.massa*v0*v0,energiaCinetica:.5*m.massa*v*v,energiaDissipada:energy,potencia:active?F*v:0,rodas:wheels};}
const core={modelo,simular};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02FrenagemV1)return;
function criar(o={}){const m=modelo(o),g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),details=[],portas={},pontos={centro:[0,.35,0],camera:[3,3,4]},C={green:0x739d84,steel:0xb9ccd1,dark:0x394e45,bronze:0xcba36d,red:0xc87963,blue:0x79aabd,rubber:0x34443d};let last,disposed=false;g.name='M02.068 '+m.tipo;g.scale.setScalar(m.escala);const V=x=>new T.Vector3(...x),up=new T.Vector3(0,1,0);
function part(id,base=[0,0,0],ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={base,ex,cover};return p;}
function mesh(p,geo,c,xyz=[0,0,0]){const mat=new T.MeshStandardMaterial({color:c,roughness:.56,metalness:.28}),x=new T.Mesh(geo,mat);x.position.set(...xyz);x.userData.base=mat.color.clone();x.castShadow=x.receiveShadow=true;p.add(x);geos.add(geo);mats.add(mat);return x;}
const box=(p,s,c,xyz)=>mesh(p,new T.BoxGeometry(...s),c,xyz),cyl=(p,r,h,c,xyz)=>mesh(p,new T.CylinderGeometry(r,r,h,32),c,xyz);function pipe(p,a,b,r,c){const va=V(a),vb=V(b),v=vb.clone().sub(va),q=cyl(p,r,v.length(),c,va.add(vb).multiplyScalar(.5).toArray());q.quaternion.setFromUnitVectors(up,v.normalize());return q;}
const R=m.raio,Y=R,Z=1.25,X=.78;const chassis=part('chassi',[0,.48,0],[0,.4,0],true);box(chassis,[1.24,.09,2.6],C.green);for(const x of [-.45,.45])box(chassis,[.12,.13,2.8],C.dark,[x,-.08,0]);
const pedal=part('pedal',[0,.62,1.05],[0,.2,.25]);box(pedal,[.055,.22,.04],C.steel,[0,-.1,0]);box(pedal,[.13,.065,.075],C.dark,[0,-.2,0]);const mestre=part('mestre',[0,.52,.64],[0,.3,.13]);const cm=cyl(mestre,.065,.24,C.steel);cm.rotation.x=PI/2;const haste=part('hasteMestre',[0,.52,.81],[0,.25,.2]);const ch=cyl(haste,.019,.16,C.bronze);ch.rotation.x=PI/2;const res=part('reservatorio',[0,.66,.64],[0,.42,0],true);box(res,[.18,.13,.23],C.green);box(res,[.13,.025,.18],C.dark,[0,.07,0]);const mod=part('moduloABS',[0,.48,.23],[0,.3,0]);box(mod,[.28,.17,.22],C.steel);for(const dx of [-.09,-.03,.03,.09])cyl(mod,.022,.06,C.bronze,[dx,.10,0]);
const lineM=part('linhaMestre');pipe(lineM,[0,.52,.55],[0,.48,.34],.012,C.bronze);const wheels=[];
for(const [id,sign,front] of [['FE',-1,true],['FD',1,true],['TE',-1,false],['TD',1,false]]){const z=front?Z:-Z,x=sign*X,drum=m.tipo==='misto'&&!front,center=[x,Y,z],wheel=part('roda'+id,center,[sign*.22,0,0],true),rotor=part('rotor'+id,center,[sign*.13,0,0]),act=part('atuador'+id,center,[0,.20,0]),marker=part('sensor'+id,[x-sign*.09,Y+.13,z],[0,.1,0]);const tor=mesh(wheel,new T.TorusGeometry(R*.78,R*.22,16,48),C.rubber);tor.rotation.y=PI/2;const rim=cyl(wheel,R*.57,.10,C.steel);rim.rotation.z=PI/2;const detailed=o.detalhado===true&&K.MPM02FreiosV1;if(detailed){const d=(drum?detailed.criarTambor:detailed.criarDisco)({raio:R*.52});rotor.add(d.g);d.g.rotation.y=PI/2;details.push(d);wheels.push({id,wheel,rotor,act,marker,detail:d});}else{const cr=cyl(rotor,R*.50,drum?.09:.03,C.steel);cr.rotation.z=PI/2;for(let j=0;j<8;j++){const q=cyl(rotor,.012,.045,C.bronze,[0,Math.cos(j*PI/4)*R*.37,Math.sin(j*PI/4)*R*.37]);q.rotation.z=PI/2;}box(act,[.11,.10,.13],C.green,[0,R*.48,0]);wheels.push({id,wheel,rotor,act,marker});}box(marker,[.035,.04,.045],C.blue);const line=part('linha'+id);const xx=sign*.49;pipe(line,[sign*.08,.49,.23],[xx,.49,.23],.012,C.bronze);pipe(line,[xx,.49,.23],[xx,.49,z],.012,C.bronze);pipe(line,[xx,.49,z],[x,Y+.13,z],.012,C.bronze);portas[id]={parte:'rotor'+id,tipo:'mecanica',normal:[sign,0,0]};pontos[id]=[0,0,0];}
portas.pedal={parte:'pedal',tipo:'mecanica',normal:[0,0,1]};pontos.pedal=[0,0,0];const asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);for(const [id,p] of Object.entries(pecas)){const a=meta[id];p.position.set(...a.base);p.rotation.set(0,0,0);p.position.addScaledVector(V(a.ex),ex);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&a.cover);if(view==='isolado'&&!iso.size)p.visible=id.startsWith('rotor')||id.startsWith('atuador');p.traverse(z=>{if(!z.isMesh||!z.userData.base)return;z.material.color.copy(z.userData.base);if(hi.has(id))z.material.color.lerp(new T.Color(C.red),.55);z.material.opacity=view==='transparente'&&a.cover?.20:1;z.material.transparent=z.material.opacity<1;z.material.depthWrite=!z.material.transparent;});}
pedal.rotation.x=s.pedal*.35;haste.position.z-=s.pedal*.045;for(const w of s.rodas){const p=wheels.find(x=>x.id===w.id),scale=n(f.velocidadeVisual,.08,0,1,'velocidadeVisual');p.wheel.rotation.x=w.angulo*scale;if(p.detail){p.detail.atualizar(0,{rpm:0,fase:w.angulo*scale,pressao:w.pressaoEfetiva>0?Math.min(1,w.pressaoEfetiva/5e6):0,forcaNormal:Math.min(100000,Math.max(0,w.pressaoEfetiva*(w.front?m.areaF:m.areaT))),estado:w.pressaoEfetiva>0?'freando':'livre',vista:view==='montado'?'montado':'corte'});}else p.rotor.rotation.x=w.angulo*scale;const hot=new T.Color(C.red);for(const id of ['linha'+w.id,'sensor'+w.id])pecas[id].traverse(z=>{if(z.isMesh&&f.marcadores&&(w.absAtivo||w.pressure===0&&s.pedal>0))z.material.color.lerp(hot,.75);});}
for(const [id,p] of Object.entries(pecas))for(const [key,q] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const v=f[key][id];if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))throw RangeError(key);q.set(q.x+v[0],q.y+v[1],q.z+v[2]);}last=s;return s;}
function ponto(id){if(!Object.hasOwn(pontos,id))throw RangeError('ponto');g.updateWorldMatrix(true,true);return portas[id]?V(pontos[id]).applyMatrix4(pecas[portas[id].parte].matrixWorld):g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(pecas[portas[id].parte].matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;details.forEach(x=>x.descartar());g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,ponto,portas,porta,atualizar,estado:()=>last,descartar};}
K.MPM02FrenagemV1={...core,versao:'1.0.0',criar,criarDisco:o=>criar({...o,tipo:'disco'}),criarMisto:o=>criar({...o,tipo:'misto'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02FrenagemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02FrenagemV1",false);
