/* D67 — controller only, global IIFE, no scene side effects. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyParafusosV1';
 if(Object.prototype.hasOwnProperty.call(K,NAME))throw Error('D67: namespace ocupado');
 const ok=(v,m)=>{if(!v)throw Error('D67: '+m);};
 const num=(v,n)=>{ok(typeof v==='number'&&Number.isFinite(v),n+' inválido');return v;};
 const range=(v,a,b,n)=>{num(v,n);ok(v>=a&&v<=b,n+' fora dos limites');return v;};
 const arr=(v,n,l)=>{ok(Array.isArray(v)&&v.length===l&&v.every(Number.isFinite),n+' inválido');return [...v];};
 const unit=(v,n)=>{const d=Math.hypot(...v);ok(d>1e-9,n+' nulo');return v.map(x=>x/d);};
 const pose=p=>{ok(p&&typeof p==='object','pose ausente');return {posicao:arr(p.posicao,'posição',3),quaternion:unit(arr(p.quaternion,'quaternion',4),'quaternion')};};
 const clip=x=>Math.max(0,Math.min(1,x)), ease=x=>{x=clip(x);return x*x*x*(10+x*(-15+6*x));};
 const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
 function qmix(a,b,u){let d=a.reduce((s,x,i)=>s+x*b[i],0);if(d<0){b=b.map(x=>-x);d=-d;}d=Math.min(1,d);if(d>.9995)return unit(mix(a,b,u),'quaternion');const th=Math.acos(d),s=Math.sin(th);return a.map((x,i)=>(Math.sin((1-u)*th)*x+Math.sin(u*th)*b[i])/s);}
 const blend=(a,b,u)=>({posicao:mix(a.posicao,b.posicao,u),quaternion:qmix(a.quaternion,b.quaternion,u)});
 const shift=(p,n,d)=>({posicao:p.posicao.map((x,i)=>x+n[i]*d),quaternion:[...p.quaternion]});
 const methods=(o,ks)=>ks.forEach(k=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()'));
 const TAU=2*Math.PI;
 function planejar(p={}){
  const tipo=p.tipo??'chave_fixa';const index={chave_fixa:60,soquete:60,chave_fenda_phillips:90}[tipo];ok(Number.isFinite(index),'tipo desconhecido');
  const operacao=p.operacao??'apertar';ok(['apertar','soltar'].includes(operacao),'operação inválida');
  const rosca=p.rosca??'direita';ok(['direita','esquerda'].includes(rosca),'rosca inválida');
  const voltas=range(p.voltas??.5,1/360,4,'voltas'),passo=range(p.passo??.002,.0001,.05,'passo');
  const profundidadeInicial=num(p.profundidadeInicial??.008,'profundidadeInicial'),anguloInicial=num(p.anguloInicial??0,'anguloInicial');
  const lim=arr(p.limitesProfundidade??[0,.03],'limitesProfundidade',2);ok(lim[0]>=0&&lim[1]>lim[0],'limites de profundidade inválidos');
  range(profundidadeInicial,...lim,'profundidadeInicial');
  const sentido=operacao==='apertar'?1:-1, deltaProf=sentido*voltas*passo, raw=profundidadeInicial+deltaProf;
  ok(raw>=lim[0]-1e-10&&raw<=lim[1]+1e-10,'giro excede batente ou engajamento mínimo');
  const profundidadeFinal=Math.max(lim[0],Math.min(lim[1],raw));
  const delta=-sentido*(rosca==='direita'?1:-1)*voltas*TAU;
  const anguloFinal=anguloInicial+delta;ok(Number.isFinite(anguloFinal)&&anguloFinal!==anguloInicial,'ângulo final inválido');
  const curso=range(p.cursoGraus??index,index,180,'cursoGraus');ok(Math.abs(curso/index-Math.round(curso/index))<1e-9,'curso deve ser múltiplo da indexação da ferramenta');
  const duracao=range(p.duracao??8,1,120,'duracao'),afastamento=range(p.afastamento??.07,.015,.5,'afastamento');
  const mao=p.mao??'direita';ok(['direita','esquerda'].includes(mao),'mão inválida');
  const n=Math.ceil(Math.abs(delta)/(curso*Math.PI/180)-1e-10);ok(n>=1&&n<=24,'máximo 24 cursos');
  ok(n===1||p.autotravante===true,'reencaixe exige que parafuso mantenha posição (autotravante=true)');
  const segments=[];let a=anguloInicial,o=0;const push=(fase,peso,de,ate,offset,nextOffset=offset)=>segments.push({fase,peso,de,ate,offset,nextOffset});
  push('aproximar',1.5,a,a,o);for(let i=0;i<n;i++){const b=i===n-1?anguloFinal:anguloInicial+Math.sign(delta)*(i+1)*curso*Math.PI/180;push('girar',2.2,a,b,o);if(i<n-1){push('reencaixar',1.8,b,b,o,anguloInicial-b);o=anguloInicial-b;}a=b;}push('retirar',1,a,a,o);push('recuperar',1.2,a,a,o);
  const total=segments.reduce((s,f)=>s+f.peso,0);let t=0;const fases=segments.map((f,i)=>{const inicio=t;t+=duracao*f.peso/total;return Object.freeze({...f,inicio,fim:i===segments.length-1?duracao:t});});ok(fases.every(f=>f.fim-f.inicio>=.09),'duração insuficiente');
  return Object.freeze({tipo,operacao,rosca,voltas,passo,anguloInicial,anguloFinal,delta,profundidadeInicial,profundidadeFinal,deltaProf,limitesProfundidade:Object.freeze(lim),cursoGraus:curso,cursos:n,mao,duracao,afastamento,fases:Object.freeze(fases)});
 }
 function amostrar(p,t){num(t,'tempo');const x=Math.max(0,Math.min(p.duracao,t)),f=p.fases.find(s=>x<s.fim)||p.fases.at(-1),u=clip((x-f.inicio)/(f.fim-f.inicio));const angulo=f.de+(f.ate-f.de)*ease(u),progresso=clip((angulo-p.anguloInicial)/p.delta);return {fase:t<0?'antes':t>=p.duracao?'depois':f.fase,tempo:x,u,offset:f.offset,nextOffset:f.nextOffset,angulo,progresso,profundidade:progresso===1?p.profundidadeFinal:p.profundidadeInicial+p.deltaProf*progresso};}
 function criar({ator,objetos={},ancoras={},parametros={}}={}){
  const p=planejar(parametros),m=objetos.mecanismo,tool=objetos.ferramenta;
  methods(m,['lerEstado','definirEstado','amostrarFerramenta','normalSaida','restaurar']);methods(tool,['repouso','amostrarPega','definirPose','restaurar']);methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);
  const ini=m.lerEstado();ok(ini&&Math.abs(num(ini.angulo,'ângulo real')-p.anguloInicial)<1e-7&&Math.abs(num(ini.profundidade,'profundidade real')-p.profundidadeInicial)<1e-7,'estado inicial diverge');
  const pega=ancoras[p.mao]??p.mao;ok(typeof pega==='string'&&pega.length,'pega inválida');
  function frame(t){const s=amostrar(p,t),rest=pose(tool.repouso(t)),n=unit(arr(m.normalSaida(t),'normal',3),'normal'),grip=o=>pose(m.amostrarFerramenta(s,o,t));let v=rest,engatado=false;
   if(!['antes','depois'].includes(s.fase)){const g=grip(s.offset),a=shift(g,n,p.afastamento),u=s.u;
    switch(s.fase){case 'aproximar':v=u<.65?blend(rest,a,ease(u/.65)):blend(a,g,ease((u-.65)/.35));break;
    case 'girar':v=g;engatado=true;break;
    case 'reencaixar':{const g2=grip(s.nextOffset),a2=shift(g2,n,p.afastamento);v=u<.25?blend(g,a,ease(u/.25)):u<.75?blend(a,a2,ease((u-.25)/.5)):blend(a2,g2,ease((u-.75)/.25));break;}
    case 'retirar':v=blend(g,a,ease(u));break;case 'recuperar':v=blend(a,rest,ease(u));break;}}
   const hand=pose(tool.amostrarPega(pega,v,t));return {...s,ferramenta:v,engatado,targets:{[p.mao]:{...hand,contato:true,peso:1,pega}}};
  }
  function validar(f,t){for(const [h,v] of Object.entries(f.targets)){const r=ator.validarMao(h,v,t);ok(r===true||r?.ok===true,'mão incompatível '+h+' em '+t.toFixed(3)+'s'+(r?.motivo?': '+r.motivo:''));}if(typeof tool.validarPose==='function'){const r=tool.validarPose(f.ferramenta,f,t);ok(r===true||r?.ok===true,'trajeto da ferramenta inválido em '+t.toFixed(3)+'s');}}
  for(const f of p.fases)for(let i=0;i<=16;i++){const t=f.inicio+(f.fim-f.inicio)*i/16;validar(frame(t),t);}
  function restaurar(){try{ator.restaurarMaos();}finally{try{tool.restaurar();}finally{m.restaurar();}}}
  function aplicar(t,op={}){const f=frame(t);validar(f,t);const intensidade=range(op.intensidade??1,0,1,'intensidade');try{m.definirEstado({angulo:f.angulo,profundidade:f.profundidade});tool.definirPose(f.ferramenta);ator.aplicarMaos(t,f.targets,{fase:f.fase,intensidade,alvo:f.ferramenta.posicao});}catch(e){restaurar();throw e;}return f;}
  return Object.freeze({aplicar,atualizar:aplicar,amostrar:frame,restaurar,duracao:p.duracao,limites:p.limitesProfundidade,plano:p,preCondicoes:['ferramenta já na mão','eixo e encaixe calibrados','rosca já engajada','trajeto livre','parafuso mantém posição no reencaixe'],resultado:Object.freeze({anguloFinal:p.anguloFinal,profundidadeFinal:p.profundidadeFinal}),capacidades:Object.freeze(['apertar','soltar','rosca_direita','rosca_esquerda','reencaixe','tempo_absoluto'])});
 }
 // The Three adapters are stateless samplers: parent transforms must be fixed or set by host before sampling.
 function three(){ok(host.THREE,'THREE ausente');return host.THREE;}
 function parentMatrix(T,o){o.parent?.updateWorldMatrix(true,false);const m=o.parent?.matrixWorld||new T.Matrix4(),e=m.elements;const c=[new T.Vector3(e[0],e[1],e[2]),new T.Vector3(e[4],e[5],e[6]),new T.Vector3(e[8],e[9],e[10])],l=c.map(x=>x.length());ok(Math.min(...l)>1e-8&&Math.max(...l)-Math.min(...l)<1e-6&&Math.abs(c[0].dot(c[1]))<1e-6&&Math.abs(c[0].dot(c[2]))<1e-6&&Math.abs(c[1].dot(c[2]))<1e-6&&m.determinant()>0,'pai requer escala uniforme positiva');return m;}
 function parentQ(T,m){return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m));}
 function uniform(o){const s=o.scale;ok(s.x>0&&Math.abs(s.x-s.y)<1e-6&&Math.abs(s.x-s.z)<1e-6,'escala do objeto não uniforme');return s.x;}
 function mecanismoThree({pivo,eixo=[0,0,1],anguloInicial=0,profundidadeInicial=.008,encaixe={posicao:[0,0,0],quaternion:[0,0,0,1]}}={}){
  const T=three();ok(pivo?.isObject3D,'pivo inválido');num(anguloInicial,'ângulo');num(profundidadeInicial,'profundidade');const base=pivo.quaternion.clone(),pos=pivo.position.clone(),axis=new T.Vector3(...unit(arr(eixo,'eixo',3),'eixo')),scale=uniform(pivo),ep=pose(encaixe);let atual={angulo:anguloInicial,profundidade:profundidadeInicial};
  const q=a=>base.clone().multiply(new T.Quaternion().setFromAxisAngle(axis,a-anguloInicial));
  const localPos=s=>pos.clone().addScaledVector(axis.clone().applyQuaternion(base),-(s.profundidade-profundidadeInicial));
  function amostrarFerramenta(s,offset=0){const m=parentMatrix(T,pivo),r=q(s.angulo+offset);return {posicao:new T.Vector3(...ep.posicao).multiplyScalar(scale).applyQuaternion(r).add(localPos(s)).applyMatrix4(m).toArray(),quaternion:parentQ(T,m).multiply(r).multiply(new T.Quaternion(...ep.quaternion)).normalize().toArray()};}
  function definirEstado(s){num(s.angulo,'ângulo');num(s.profundidade,'profundidade');pivo.position.copy(localPos(s));pivo.quaternion.copy(q(s.angulo));pivo.updateMatrixWorld(true);atual={angulo:s.angulo,profundidade:s.profundidade};}
  return {amostrarFerramenta,normalSaida:()=>axis.clone().applyQuaternion(base).applyQuaternion(parentQ(T,parentMatrix(T,pivo))).normalize().toArray(),lerEstado:()=>({...atual}),definirEstado,restaurar:()=>definirEstado({angulo:anguloInicial,profundidade:profundidadeInicial})};
 }
 function ferramentaThree({g,pegas}={}){const T=three();ok(g?.isObject3D,'ferramenta inválida');const pos=g.position.clone(),q=g.quaternion.clone(),s=uniform(g),data=Object.fromEntries(Object.entries(pegas??{}).map(([k,v])=>[k,pose(v)]));
  function repouso(){const m=parentMatrix(T,g);return {posicao:pos.clone().applyMatrix4(m).toArray(),quaternion:parentQ(T,m).multiply(q).normalize().toArray()};}
  function amostrarPega(id,p){const d=data[id];ok(d,'pega inexistente '+id);const m=parentMatrix(T,g),scale=s*new T.Vector3().setFromMatrixColumn(m,0).length(),rot=new T.Quaternion(...p.quaternion);return {posicao:new T.Vector3(...d.posicao).multiplyScalar(scale).applyQuaternion(rot).add(new T.Vector3(...p.posicao)).toArray(),quaternion:rot.multiply(new T.Quaternion(...d.quaternion)).normalize().toArray()};}
  function definirPose(p){const m=parentMatrix(T,g);g.position.copy(new T.Vector3(...p.posicao).applyMatrix4(m.clone().invert()));g.quaternion.copy(parentQ(T,m).invert().multiply(new T.Quaternion(...p.quaternion)).normalize());g.updateMatrixWorld(true);}
  return {repouso,amostrarPega,definirPose,restaurar(){g.position.copy(pos);g.quaternion.copy(q);g.updateMatrixWorld(true);}};
 }
 K[NAME]=Object.freeze({planejar,amostrar,criar,mecanismoThree,ferramentaThree});
})(typeof window==='undefined'?globalThis:window);
