;(function(){if(Object.hasOwn(K,"MPM02FiltragemV1")||Object.hasOwn(window,"MPM02FiltragemV1"))throw Error("Expanded namespace occupied: "+"MPM02FiltragemV1");})();
(function(root){'use strict';
const PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(n,m)=>((n%m)+m)%m;
const defaults={tela:{eficiencia:.65,resistencia:2e7,capacidade:.035},cartucho:{eficiencia:.93,resistencia:8e7,capacidade:.08},areia:{eficiencia:.85,resistencia:5e7,capacidade:.15}};
function num(v,def,a,b,name){if(v===undefined)v=def;if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError(name);return v;}
function modelo(o={}){const tipo=o.tipo??'tela';if(!Object.hasOwn(defaults,tipo))throw RangeError('tipo');const b=defaults[tipo],R=num(o.raio,.085,.025,.5,'raio'),H=num(o.altura,4*R,3*R,8*R,'altura');return {tipo,R,H,escala:num(o.escala,1,.1,20,'escala'),diametro:R*.55,capacidade:num(o.capacidade,b.capacidade,.00001,100,'capacidade'),eficiencia:num(o.eficiencia,b.eficiencia,0,1,'eficiencia'),resistencia:num(o.resistencia,b.resistencia,0,1e12,'resistencia'),fatorColmatacao:num(o.fatorColmatacao,9,0,100,'fatorColmatacao'),lavagemK:num(o.lavagemK,200,0,1e6,'lavagemK')};}
// Q in m³/s, concentration kg/m³, mass kg; linear phenomenological resistance Pa·s/m³.
function pose(t,f={},d=modelo(f)){t=num(t,0,0,1e9,'tempo');const estado=f.estado??'normal';if(!['normal','bypass','obstruido','retrolavagem','desmontado'].includes(estado))throw RangeError('estado');if(estado==='retrolavagem'&&d.tipo!=='areia')throw RangeError('retrolavagem só para areia');const q=num(f.vazao,.0002,0,1,'vazao'),c=num(f.concentracao,.08,0,1000,'concentracao'),m0=num(f.massaInicial,0,0,d.capacidade,'massaInicial');let Q=q,m=m0,entrada=0,saida=0,retida=0,removida=0,efetiva=0,dp=0;const inativo=estado==='obstruido'||estado==='desmontado';if(inativo){Q=0;dp=estado==='obstruido'?null:0;}else if(estado==='retrolavagem'){m=m0*Math.exp(-d.lavagemK*q*t);removida=m0-m;saida=removida;Q=-q;}else {entrada=q*c*t;if(estado==='normal'){retida=Math.min(d.capacidade-m0,entrada*d.eficiencia);m=m0+retida;efetiva=m<d.capacidade&&q>0&&c>0?d.eficiencia:0;}saida=entrada-retida;}
const saturacao=clamp(m/d.capacidade,0,1),resistencia=estado==='bypass'?0:d.resistencia*(1+d.fatorColmatacao*saturacao**2);if(!inativo)dp=Math.abs(Q)*resistencia;return {estado,tempo:t,vazao:Q,concentracao:c,massaInicial:m0,massaRetida:m,massaEntrada:entrada,massaSaida:saida,massaCapturada:retida,massaRemovida:removida,saturacao,eficienciaInstantanea:efetiva,perdaCarga:dp,potenciaDissipada:dp===null?null:Math.abs(Q)*dp,concentracaoSaida:estado==='retrolavagem'?(q>0?d.lavagemK*m:0):Q>0?c*(1-efetiva):0};}
// Closed corrugated annular sleeve, Y axis. Geometry exaggerated for readability.
function manga(ri,ro,h,pregas=32){if(!(ri>0&&ro>ri&&h>0&&Number.isInteger(pregas)&&pregas>=4&&pregas<=100))throw RangeError('manga');const N=pregas*2,positions=[],indices=[];for(let i=0;i<N;i++){const a=TAU*i/N,r=i%2?ri+.35*(ro-ri):ro;for(const [rad,y] of [[ri,-h/2],[r,-h/2],[r,h/2],[ri,h/2]])positions.push(rad*Math.cos(a),y,rad*Math.sin(a));}for(let i=0;i<N;i++){const j=(i+1)%N;for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=j*4+(k+1)%4,e=j*4+k;indices.push(a,b,c,a,c,e);}}return {positions,indices};}
function caminho(d,f,i,tipo='agua'){const R=d.R,H=d.H,j=i*2.399963229728653,a=j,rr=Math.sqrt(mod(i*.61803398875+.11,1)),r=R*.53*rr;f=clamp(f,0,1);const cyl=(rad,y)=>[rad*Math.cos(a),y,rad*Math.sin(a)];if(d.tipo!=='cartucho'){const y=(.5-f)*(H+R*.8),w=clamp((H*.46-Math.abs(y))/(R*.30),0,1),rad=Math.min(r,R*.20)+(r-Math.min(r,R*.20))*w;return cyl(rad,y);}const p=[[R*.18*rr,H*.5+R*.4],[R*.18*rr,H*.43],[R*.82,H*.36],[R*.82,H*.24-H*.47*rr],[R*.18,H*.24-H*.47*rr],[R*.18*rr,-H*.43],[R*.18*rr,-H*.5-R*.4]];const k=Math.min(p.length-2,Math.floor(f*(p.length-1))),u=f*(p.length-1)-k;return cyl(p[k][0]+u*(p[k+1][0]-p[k][0]),p[k][1]+u*(p[k+1][1]-p[k][1]));}
function marcador(d,s,i,t,classe='agua'){const speed=Math.abs(s.vazao)/(PI*d.R*d.R*d.H),f=mod(i*.61803398875+t*speed,1),rev=s.vazao<0;let u=rev?1-f:f;const capture=d.tipo==='cartucho'?(3+(.82-.67)/(.82-.20))/6:d.tipo==='areia'?.5-(d.H*.12+d.R*.03)/(d.H+d.R*.8):.5;let visible=s.vazao!==0&&s.estado!=='bypass';if(classe==='sujo'&&s.estado!=='retrolavagem'&&s.concentracao===0)visible=false;if(classe==='sujo'&&s.estado==='retrolavagem'){u=capture*(1-f);visible=visible&&s.massaRetida>0;}else if(classe==='sujo'&&mod(i*.754877666,1)<s.eficienciaInstantanea){if(u>capture)visible=false;}return {pos:caminho(d,u,i),visible};}
const core={modelo,pose,manga,caminho,marcador};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('Carregue THREE e K primeiro');if(K.MPM02FiltragemV1)return;
function criar(o={}){const d=modelo(o),R=d.R,H=d.H,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set();g.name='M02.034 '+d.tipo;g.scale.setScalar(d.escala);const C={verde:0x739b87,aco:0xaac0c8,bronze:0xc8a46e,escuro:0x415d58,areia:0xd9bf88,cascalho:0x9b9380,papel:0xeee1bb,agua:0x63c9e8,sujo:0xa26942,realce:0xffbe64};
function part(id,ex=[0,0,0],cover=false){const a=new T.Group();a.name=id;g.add(a);pecas[id]=a;meta[id]={ex,cover};return a;}
function mesh(a,geo,col,p=[0,0,0],opacity=1){const mat=new T.MeshStandardMaterial({color:C[col],roughness:.57,metalness:col==='aco'||col==='bronze'?.35:.04,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});const m=new T.Mesh(geo,mat);m.position.set(...p);m.userData.base=mat.color.clone();m.userData.opacity=opacity;a.add(m);geos.add(geo);mats.add(mat);return m;}
function ann(a,ri,ro,h,y,col='verde',start=0,len=TAU){return mesh(a,new T.LatheGeometry([[ri,-h/2],[ro,-h/2],[ro,h/2],[ri,h/2],[ri,-h/2]].map(x=>new T.Vector2(...x)),64,start,len),col,[0,y,0]);}
function cyl(a,r,h,p,col='aco'){return mesh(a,new T.CylinderGeometry(r,r,h,48),col,p);}
function box(a,s,p,col='verde'){return mesh(a,new T.BoxGeometry(...s),col,p);}
function geo(v){const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(v.positions,3));b.setIndex(v.indices);b.computeVertexNormals();return b;}
const frente=part('carcacaFrente',[0,0,R*1.5],true),tras=part('carcacaTras',[0,0,-R*1.5],true);ann(frente,R,R*1.08,H,0,'verde',-PI/2,PI);ann(tras,R,R*1.08,H,0,'verde',PI/2,PI);
const top=part('tampaSuperior',[0,R*1.6,0]),bottom=part('tampaInferior',[0,-R*1.6,0]),ri=d.diametro/2;
for(const [a,s] of [[top,1],[bottom,-1]]){ann(a,ri,R*1.14,R*.13,s*H/2,'aco');ann(a,ri,ri*1.4,R*.38,s*(H/2+R*.21),'verde');ann(a,ri,ri*1.9,R*.08,s*(H/2+R*.36),'aco');}
const fix=part('fixadores',[R*.55,0,0]);for(const s of [-1,1])for(let i=0;i<8;i++){const a=i*TAU/8,r=R*1.065;cyl(fix,R*.047,R*.17,[r*Math.cos(a),s*(H/2+R*.055),r*Math.sin(a)],'bronze');}
const base=part('suporte',[0,-R,0]);for(const x of [-1,1]){box(base,[R*.23,R*.20,R*2.45],[x*R*.91,-H/2-R*.45,0]);box(base,[R*.14,R*.39,R*.24],[x*R*.91,-H/2-R*.2,0]);}
const meio=part('meioFiltrante',[R*1.9,0,0]);const suporte=part('suporteInterno',[0,-R*.6,0]);
function tela(a,y,r){ann(a,r*.91,r,R*.035,y,'aco');let spacing=r*.15;for(let k=-6;k<=6;k++){const z=k*spacing,L=2*Math.sqrt(Math.max(0,(r*.94)**2-z*z));if(L>0){box(a,[L,R*.022,R*.022],[0,y,z],'aco');box(a,[R*.022,R*.022,L],[z,y,0],'aco');}}}
if(d.tipo==='tela'){tela(meio,0,R*.99);ann(suporte,R*.91,R*.99,R*.10,-R*.055,'bronze');}
if(d.tipo==='cartucho'){const h=H*.66;mesh(meio,geo(manga(R*.27,R*.64,h,32)),'papel');// open cage, illustrative core slots

for(let i=0;i<12;i++){const a=TAU*i/12;box(suporte,[R*.045,h,R*.045],[R*.245*Math.cos(a),0,R*.245*Math.sin(a)],'aco');}cyl(suporte,R*.67,R*.06,[0,h/2,0],'bronze');ann(suporte,R*.20,R*.67,R*.06,-h/2,'bronze');ann(suporte,R*.20,R*.26,H*.18,-H*.41,'aco');}
if(d.tipo==='areia'){const bed=H*.36,y=-H*.06;const m=cyl(meio,R*.96,bed,[0,y,0],'areia');m.material.opacity=.83;m.material.transparent=true;m.material.depthWrite=false;m.userData.opacity=.83;const gravel=part('cascalho',[0,-R*.8,0]);cyl(gravel,R*.96,H*.13,[0,-H*.305,0],'cascalho');const gg=new T.SphereGeometry(R*.043,9,7);for(let i=0;i<100;i++){const a=i*2.3999632,r=R*.90*Math.sqrt((i+.5)/100);mesh(meio,gg,'areia',[r*Math.cos(a),y+bed/2+R*.006*Math.sin(i),r*Math.sin(a)]);}tela(suporte,-H*.39,R*.97);}
const bypass=part('bypass',[R*.9,0,0]);const line=new T.CatmullRomCurve3([new T.Vector3(0,H/2+R*.26,0),new T.Vector3(-R*1.6,H*.58,0),new T.Vector3(-R*1.65,0,0),new T.Vector3(-R*1.6,-H*.58,0),new T.Vector3(0,-H/2-R*.26,0)]);mesh(bypass,new T.TubeGeometry(line,48,R*.10,10,false),'bronze',[0,0,0],.25);box(bypass,[R*.4,R*.25,R*.27],[-R*1.65,0,0],'verde'); // bypass tubing illustrative
const deposit=part('deposito',[R*1.9,0,0]),water=part('marcadoresAgua'),dirty=part('marcadoresSujeira');const sg=new T.SphereGeometry(R*.033,8,6),dg=new T.SphereGeometry(R*.043,8,6);const waters=Array.from({length:42},()=>mesh(water,sg,'agua',[0,0,0],.85)),dirties=Array.from({length:28},()=>mesh(dirty,dg,'sujo')),deposits=Array.from({length:68},(_,i)=>{const a=i*2.3999632,r=R*.88*Math.sqrt((i+.5)/68);let p=[r*Math.cos(a),R*.055,r*Math.sin(a)];if(d.tipo==='cartucho')p=[R*.67*Math.cos(a),H*.62*(mod(i*.618,1)-.5),R*.67*Math.sin(a)];if(d.tipo==='areia')p[1]=H*.12+R*.03;return mesh(deposit,dg,'sujo',p);});
const ports={entrada:{pos:[0,H/2+R*.4,0],normal:[0,1,0],diametro:d.diametro,externo:d.diametro*1.9},saida:{pos:[0,-H/2-R*.4,0],normal:[0,-1,0],diametro:d.diametro,externo:d.diametro*1.9}},pontos={centro:[0,0,0],camera:[R*4,H*.7,R*5],meio:[0,0,0],entrada:ports.entrada.pos,saida:ports.saida.pos};let last,disposed=false;
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,false);return g.localToWorld(new T.Vector3(...pontos[id]));}
function porta(id){const p=ports[id];if(!p)throw RangeError('porta');g.updateWorldMatrix(true,false);const sc=g.getWorldScale(new T.Vector3());if(Math.max(sc.x,sc.y,sc.z)-Math.min(sc.x,sc.y,sc.z)>1e-6)throw Error('escala não uniforme');return {...p,pos:new T.Vector3(...p.pos).applyMatrix4(g.matrixWorld).toArray(),normal:new T.Vector3(...p.normal).transformDirection(g.matrixWorld).toArray(),diametro:p.diametro*sc.x,externo:p.externo*sc.x};}
function atualizar(t,f={}){if(disposed)throw Error('descartado');f={...o,...f};last=pose(t,f,d);const view=f.vista??'montado';if(!['montado','corte','transparente','isolado'].includes(view))throw RangeError('vista');const ex=num(f.explodir,last.estado==='desmontado'?1:0,0,1,'explodir'),sel=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]),hi=sel(f.destaque),iso=sel(f.isolar);for(const [id,a] of Object.entries(pecas)){a.position.set(...meta[id].ex).multiplyScalar(ex);a.rotation.set(0,0,0);const offset=f.offsets?.[id];if(offset!==undefined){if(!Array.isArray(offset)||offset.length!==3||!offset.every(Number.isFinite))throw RangeError('offset');a.position.add(new T.Vector3(...offset));}const rot=f.rotacoes?.[id];if(rot!==undefined){if(!Array.isArray(rot)||rot.length!==3||!rot.every(Number.isFinite))throw RangeError('rotacao');a.rotation.set(...rot);}a.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&id==='carcacaFrente')&&!(id.startsWith('marcadores')&&(!f.marcadores||ex>0))&&!(id==='bypass'&&last.estado!=='bypass');a.traverse(m=>{if(!m.isMesh)return;const mat=m.material;mat.color.copy(m.userData.base);if(hi.has(id))mat.color.lerp(new T.Color(C.realce),.7);mat.opacity=view==='transparente'&&meta[id].cover?.17:m.userData.opacity;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;});}for(const [arr,kind] of [[waters,'agua'],[dirties,'sujo']])arr.forEach((m,i)=>{const a=marcador(d,last,i,t,kind);m.position.set(...a.pos);m.visible=a.visible;if(last.estado==='bypass'){m.position.copy(line.getPoint(mod(i/arr.length+t*Math.abs(last.vazao)/(PI*R*R*H),1)));m.visible=last.vazao>0&&(kind==='agua'||last.concentracao>0);}});deposits.forEach((m,i)=>m.visible=i<Math.round(last.saturacao*deposits.length));return last;}
function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:d,pontos,ponto,portas:ports,porta,atualizar,estado:()=>last,descartar};}
K.MPM02FiltragemV1={...core,criar,criarTela:o=>criar({...o,tipo:'tela'}),criarCartucho:o=>criar({...o,tipo:'cartucho'}),criarAreia:o=>criar({...o,tipo:'areia'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02FiltragemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02FiltragemV1",false);
