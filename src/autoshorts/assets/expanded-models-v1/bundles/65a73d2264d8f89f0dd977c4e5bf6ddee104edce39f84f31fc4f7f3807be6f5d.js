;(function(){if(Object.hasOwn(K,"MPM02TriagemV1")||Object.hasOwn(window,"MPM02TriagemV1"))throw Error("Expanded namespace occupied: "+"MPM02TriagemV1");})();
/* M02.078 — triagem indexada didática; Three.js r160, SI, Y up. */
(function(root){'use strict';
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},faults=['normal','sensorFalha','atuadorTravado','esteiraTravada','leituraInvertida'],types=['A','B','R'],seq=['A','B','A','R','B','A'];
function n(x,d,a,b,k){x=x===undefined?d:x;if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw RangeError(k);return x;}
function e(x,d,vs,k){x=x===undefined?d:x;if(!vs.includes(x))throw RangeError(k);return x;}
function modelo(o={}){return {tipo:e(o.tipo,'pneumatica',['pneumatica','giratoria'],'tipo'),periodo:n(o.periodo,4,1,20,'periodo'),comprimento:n(o.comprimento,1.6,1.2,3,'comprimento'),desvio:n(o.desvio,.32,.22,.5,'desvio'),massa:n(o.massa,.25,.01,10,'massa'),escala:n(o.escala,1,.01,100,'escala')};}
function rota(classe,falha){const leitura=falha==='sensorFalha'?'R':falha==='leituraInvertida'?(classe==='A'?'B':classe==='B'?'A':'R'):classe;return {leitura,saida:falha==='atuadorTravado'?'R':leitura};}
function contagem(ciclos,falha){const cont={A:0,B:0,R:0,corretos:0,erros:0};for(let i=0;i<seq.length;i++){const qtd=Math.floor(ciclos/seq.length)+Number(i<ciclos%seq.length),c=seq[i],s=rota(c,falha).saida;cont[s]+=qtd;cont[c===s?'corretos':'erros']+=qtd;}return cont;}
function simular(t,f={},m=modelo()){
 const tempo=n(t,0,0,1e7,'tempo')*n(f.velocidade,1,0,100,'velocidade'),falha=e(f.falha,'normal',faults,'falha'),parada=falha==='esteiraTravada',clock=parada?0:tempo,ciclo=Math.floor(clock/m.periodo),u=(clock-ciclo*m.periodo)/m.periodo,classe=seq[ciclo%seq.length],r=rota(classe,falha),read=u>=.30,sign=r.saida==='A'?1:r.saida==='B'?-1:0,command=r.leitura==='A'?1:r.leitura==='B'?-1:0,stroke=smooth((u-.55)/.18)*(1-smooth((u-.79)/.13)),pos=[m.comprimento*(u-.5)+.30*smooth((u-.90)/.10),.25+(classe==='A'?.06:classe==='B'?.09:.045),m.desvio*sign*smooth((u-.55)/.35)],c=contagem(ciclo,falha),rated=contagem(seq.length,falha),speed=parada?0:n(f.velocidade,1,0,100,'velocidade'),rate=3600*speed/m.periodo;
 return {tempo:clock,ciclo,fase:parada?'parada':u<.22?'entrada':u<.30?'leitura':u<.55?'transporte':u<.90?'desvio':'saida',progresso:u,classe,leitura:read?r.leitura:null,saida:read?r.saida:null,sensor:u>=.22&&u<.30&&!parada,comando:read?command:0,atuador:sign*stroke,curso:Math.abs(sign*stroke)*m.desvio,angulo:sign*stroke*PI/5,pos,contagem:c,processados:ciclo,massaProcessada:ciclo*m.massa,produtividade:rate,produtividadeCorreta:rate*rated.corretos/seq.length,acuracia:ciclo?c.corretos/ciclo:null,velCorreia:speed*m.comprimento/m.periodo,deslocamentoCorreia:clock*m.comprimento/m.periodo,falha};
}
const core={modelo,simular,rota,contagem};if(typeof module==='object'&&module.exports)module.exports=core;if(!root)return;const T=root.THREE,K=root.K;if(!T||!K)throw Error('THREE e K necessários');if(K.MPM02TriagemV1)return;
function criar(o={}){const m=modelo(o),L=m.comprimento,D=m.desvio,g=new T.Group(),pecas={},meta={},geos=new Set(),mats=new Set(),C={green:0x7f9e88,steel:0xbacdd1,dark:0x40594b,amber:0xd5b17c,blue:0x7db5c8,red:0xc77e68,cream:0xe4d5b6};g.name='M02.078 '+m.tipo;g.scale.setScalar(m.escala);let last,disposed=false;
const V=x=>new T.Vector3(...x),asSet=x=>new Set(typeof x==='string'?[x]:Array.isArray(x)?x:[]);
function part(id,ex=[0,0,0],cover=false){const p=new T.Group();p.name=id;g.add(p);pecas[id]=p;meta[id]={ex,cover};return p;}
function mesh(p,geo,c,pos=[0,0,0],opacity=1){const mat=new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.12,transparent:opacity<1,opacity,depthWrite:opacity===1}),q=new T.Mesh(geo,mat);q.position.set(...pos);q.castShadow=opacity===1;q.receiveShadow=true;q.userData.base=mat.color.clone();q.userData.opacity=opacity;p.add(q);geos.add(geo);mats.add(mat);return q;}
const box=(p,s,c,pos,op=1)=>mesh(p,new T.BoxGeometry(...s),c,pos,op),cyl=(p,r,h,c,pos)=>mesh(p,new T.CylinderGeometry(r,r,h,24),c,pos);
const frame=part('estrutura',[0,-.12,0]);box(frame,[L+.15,.07,.54],C.green,[0,.12,0]);for(const x of [-L*.42,L*.42])for(const z of [-.20,.20])box(frame,[.055,.13,.055],C.green,[x,.065,z]);
const belt=part('correia',[0,.08,0]);box(belt,[L,.045,.46],C.dark,[0,.225,0]);const marks=[];for(let i=0;i<30;i++)marks.push(box(belt,[.012,.004,.44],C.steel,[-L/2+i*L/30,.249,0]));
const rollers=[];for(const [id,x] of [['tamborMotor',L*.47],['tamborRetorno',-L*.47]]){const p=part(id,[0,.03,.12]);p.position.x=x;const q=cyl(p,.047,.48,C.steel,[0,.225,0]);q.rotation.x=PI/2;box(p,[.012,.012,.49],C.amber,[0,.26,0]);rollers.push({p,x});}
const motor=part('motor',[.1,0,-.1]);const mo=cyl(motor,.075,.16,C.green,[L*.47,.19,-.34]);mo.rotation.x=PI/2;for(let i=0;i<5;i++){const f=cyl(motor,.079,.012,C.steel,[L*.47,.19,-.40+i*.023]);f.rotation.x=PI/2;}
const sensor=part('sensor',[0,.13,-.08]);for(const z of [-.23,.23])box(sensor,[.035,.29,.035],C.green,[-L*.24,.395,z]);box(sensor,[.09,.045,.53],C.green,[-L*.24,.55,0]);const eye=box(sensor,[.06,.025,.10],C.blue,[-L*.24,.513,0]);const beam=part('feixe',[0,0,0]);box(beam,[.01,.26,.018],C.blue,[-L*.24,.38,0],.28);
const panel=part('painel',[-.12,.04,-.1]);box(panel,[.18,.20,.06],C.green,[-L*.35,.44,-.34]);box(panel,[.13,.07,.009],C.dark,[-L*.35,.48,-.305]);const lamp=box(panel,[.035,.035,.012],C.blue,[-L*.35,.39,-.303]);
const guard=part('protecao',[0,.13,.13],true);box(guard,[L*.75,.34,.012],C.blue,[0,.42,.25],.20);box(guard,[L*.75,.34,.012],C.blue,[0,.42,-.25],.20);
const deck=part('mesaDesvio',[0,-.055,.1]);for(const sign of [-1,1])box(deck,[L*.46,.035,D+.095-.23],C.steel,[L*.27,.229,sign*(.23+(D+.095-.23)/2)]);const routes=[['A',D,C.green],['B',-D,C.blue],['R',0,C.red]];for(const [id,z,col] of routes){const p=part('saida'+id,[.12,0,z*.7]);box(p,[.30,.035,.19],col,[L/2+.15,.225,z]);box(p,[.30,.07,.014],col,[L/2+.15,.26,z-.1]);box(p,[.30,.07,.014],col,[L/2+.15,.26,z+.1]);}
const moving=[];if(m.tipo==='pneumatica'){for(const sign of [-1,1]){const id=sign===1?'A':'B',z=-sign*(D+.13),p=part('cilindro'+id,[0,.06,z*.3]),rod=part('haste'+id,[0,.035,z*.3]);const c=cyl(p,.046,.18,C.green,[L*.12,.33,z]);c.rotation.x=PI/2;const q=cyl(rod,.015,.28,C.steel,[L*.12,.33,z+sign*.14]);q.rotation.x=PI/2;box(rod,[.09,.07,.025],C.amber,[L*.12,.33,z+sign*.28]);moving.push({sign,rod});}}else{const p=part('bracoGiratorio',[0,.10,-.1]);const pivot=part('pivo',[0,.04,-.1]);cyl(pivot,.067,.12,C.green,[L*.06,.31,0]);box(p,[.26,.055,.04],C.amber,[.10,0,0]);cyl(p,.034,.06,C.steel,[0,0,0]);moving.push({p});}
const item=part('objeto',[0,.11,.1]),shapes={A:box(item,[.10,.12,.10],C.green),B:box(item,[.11,.18,.10],C.blue),R:box(item,[.12,.09,.11],C.red)};
const pontos={centro:[0,.32,0],camera:[1.9,1.4,1.7],entrada:[-L/2,.25,0],sensor:[-L*.24,.51,0],desvio:[L*.15,.34,0],saidaA:[L/2+.30,.25,D],saidaB:[L/2+.30,.25,-D],saidaR:[L/2+.30,.25,0]},portas={entrada:{tipo:'material',normal:[-1,0,0]},saidaA:{tipo:'material',normal:[1,0,0]},saidaB:{tipo:'material',normal:[1,0,0]},saidaR:{tipo:'material',normal:[1,0,0]}};
function atualizar(t,f={}){if(disposed)throw Error('descartado');const s=simular(t,f,m),view=e(f.vista,'montado',['montado','corte','transparente','isolado'],'vista'),ex=n(f.explodir,0,0,1,'explodir'),hi=asSet(f.destaque),iso=asSet(f.isolar);
 for(const [id,p] of Object.entries(pecas)){p.position.set(0,0,0);p.rotation.set(0,0,0);p.visible=(!iso.size||iso.has(id))&&!(view==='corte'&&meta[id].cover);if(view==='isolado'&&!iso.size)p.visible=/^(sensor|feixe|objeto|cilindro|haste|braco|pivo)/.test(id);p.traverse(q=>{if(!q.isMesh)return;q.material.color.copy(q.userData.base);q.material.opacity=view==='transparente'&&meta[id].cover?.07:q.userData.opacity;q.material.transparent=q.material.opacity<1;q.material.depthWrite=!q.material.transparent;});}
 marks.forEach((q,i)=>q.position.x=-L/2+((i*L/30+s.deslocamentoCorreia)%L));for(const {p,x} of rollers){p.position.set(x,.225,0);p.children[0].position.y=0;p.children[1].position.y=.035;p.rotation.z=-s.deslocamentoCorreia/.047;}
 item.position.set(...s.pos);for(const [k,q] of Object.entries(shapes))q.visible=k===s.classe;beam.visible=beam.visible&&s.sensor&&s.falha!=='sensorFalha';eye.material.color.set(s.falha==='sensorFalha'?C.red:s.sensor?C.amber:C.blue);lamp.material.color.set(s.falha==='normal'?C.green:C.red);
 if(m.tipo==='pneumatica')for(const {sign,rod} of moving)rod.position.z=sign*Math.max(0,sign*s.atuador)*D;else{moving[0].p.position.set(L*.06,.38,0);moving[0].p.rotation.y=-s.angulo;}
 for(const [id,p] of Object.entries(pecas)){if(hi.has(id))p.traverse(q=>{if(q.isMesh)q.material.color.lerp(new T.Color(C.amber),.6);});p.position.addScaledVector(V(meta[id].ex),ex);for(const [key,v] of [['offsets',p.position],['rotacoes',p.rotation]])if(f[key]?.[id]!==undefined){const a=f[key][id];if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw RangeError(key);v.set(v.x+a[0],v.y+a[1],v.z+a[2]);}}last=s;return s;}
function ponto(id){if(!pontos[id])throw RangeError('ponto');g.updateWorldMatrix(true,true);return g.localToWorld(V(pontos[id]));}function porta(id){if(!portas[id])throw RangeError('porta');g.updateWorldMatrix(true,true);return {...portas[id],pos:ponto(id).toArray(),normal:V(portas[id].normal).transformDirection(g.matrixWorld).toArray()};}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geos.forEach(x=>x.dispose());mats.forEach(x=>x.dispose());g.clear();}atualizar(0);return {g,pecas,dimensoes:m,pontos,portas,ponto,porta,atualizar,estado:()=>last,descartar};}
K.MPM02TriagemV1={...core,versao:'1.0.0',criar,criarPneumatica:o=>criar({...o,tipo:'pneumatica'}),criarGiratoria:o=>criar({...o,tipo:'giratoria'})};})(typeof window==='object'?window:null);

;
;(function(){if(typeof K["MPM02TriagemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02TriagemV1",false);
