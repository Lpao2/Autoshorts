/* D72 — Inspection choreography. No scene/asset mutation on load. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyInspecionarMecanismosV1';
 if(Object.prototype.hasOwnProperty.call(K,NAME))throw Error('D72: namespace ocupado');
 const err=m=>{throw Error('D72: '+m);};
 const ok=(b,m)=>{if(!b)err(m);};
 const num=(x,n)=>{ok(typeof x==='number'&&Number.isFinite(x),n+' inválido');return x;};
 const range=(x,a,b,n)=>{num(x,n);ok(x>=a&&x<=b,n+' fora dos limites');return x;};
 const vec=(x,n,l=3)=>{ok(Array.isArray(x)&&x.length===l&&x.every(Number.isFinite),n+' inválido');return [...x];};
 const norm=v=>{const l=Math.hypot(...v);ok(l>1e-9&&Number.isFinite(l),'norma inválida');return v.map(x=>x/l);};
 const pose=p=>{ok(p,'pose ausente');return {posicao:vec(p.posicao,'posição'),quaternion:norm(vec(p.quaternion,'quaternion',4))};};
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
 const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u),dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 function blend(a,b,u){let q=b.quaternion,d=dot(a.quaternion,q);if(d<0){q=q.map(x=>-x);d=-d;}d=clamp(d);let r;if(d>.9995)r=norm(mix(a.quaternion,q,u));else{const h=Math.acos(d);r=norm(a.quaternion.map((x,i)=>(x*Math.sin((1-u)*h)+q[i]*Math.sin(u*h))/Math.sin(h)));}return {posicao:mix(a.posicao,b.posicao,u),quaternion:r};}
 const methods=(o,ks)=>ks.forEach(k=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()'));
 const accept=r=>r===true||r?.ok===true;
 const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const regimes=['visual','apontar','contato'];
 const fasesSpec=[['orientar',.20],['aproximar',.25],['examinar',.25],['recolher',.18],['recuperar',.12]];
 function planejar(p={}){
  const duracao=range(p.duracao??12,3,120,'duracao'),mao=p.mao??'direita';ok(['direita','esquerda'].includes(mao),'mão inválida');
  const inclinacao=range(p.inclinacao??.10,0,.30,'inclinacao'),distanciaMinima=range(p.distanciaMinima??.06,.005,.5,'distanciaMinima');
  const raw=p.etapas??[{id:'componente',modo:'visual'}];ok(Array.isArray(raw)&&raw.length>=1&&raw.length<=12,'etapas: 1–12');
  const etapas=raw.map(e=>{ok(e&&typeof e.id==='string'&&/^[\w.-]{1,80}$/.test(e.id),'id de etapa inválido');const modo=e.modo??'visual';ok(regimes.includes(modo),'modo inválido');return {id:e.id,modo,peso:range(e.peso??1,.25,4,'peso'),expressao:e.expressao??'concentracao'};});
  etapas.forEach(e=>ok(['concentracao','curiosidade','neutra'].includes(e.expressao),'expressão inválida'));
  const soma=etapas.reduce((s,e)=>s+e.peso,0),fases=[];let cursor=0;
  etapas.forEach((e,i)=>{const span=duracao*e.peso/soma;ok(span>=1.5,'cada etapa exige 1,5 s');fasesSpec.forEach(([fase,w],j)=>{const inicio=cursor;cursor+=span*w;fases.push({fase,inicio,fim:i===etapas.length-1&&j===4?duracao:cursor,indice:i});});});
  return freeze({duracao,mao,inclinacao,distanciaMinima,etapas,fases,usaMao:etapas.some(e=>e.modo!=='visual')});
 }
 function amostrar(p,t){num(t,'tempo');const tempo=Math.max(0,Math.min(p.duracao,t)),f=p.fases.find(x=>tempo<x.fim)||p.fases.at(-1),u=clamp((tempo-f.inicio)/(f.fim-f.inicio)),e=ease(u),etapa=p.etapas[f.indice];
  let olhar=1,corpo=1,mao=0;if(f.fase==='orientar'){olhar=e;corpo=0;}else if(f.fase==='aproximar'){corpo=e;mao=e;}else if(f.fase==='examinar'){mao=1;}else if(f.fase==='recolher'){mao=1-e;corpo=1-e;}else{olhar=1-e;corpo=0;}
  if(etapa.modo==='visual')mao=0;
  return {tempo,fase:f.fase,indice:f.indice,id:etapa.id,modo:etapa.modo,expressao:etapa.expressao,u,e,pesoOlhar:olhar,pesoCorpo:corpo,pesoMao:mao,contato:etapa.modo==='contato'&&f.fase==='examinar',examinando:f.fase==='examinar'};
 }
 function criar({ator,objetos={},parametros={}}={}){
  const p=planejar(parametros),m=objetos.mecanismo;methods(m,['amostrarAlvo']);methods(ator,['validarInspecao','aplicarInspecao','restaurarInspecao']);
  if(p.usaMao){methods(m,['amostrarPonto']);methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);}
  if(p.etapas.some(e=>e.modo==='contato'))methods(m,['validarTrajeto']);
  function frame(t){const s=amostrar(p,t),x=s.tempo,alvo=vec(m.amostrarAlvo(s.id,x),'alvo'),targets={};
   if(p.usaMao){const rest=pose(ator.repousoMao(p.mao,x));let hand=rest;
    if(s.modo!=='visual'){const point=pose(m.amostrarPonto(s.id,p.mao,x));if(s.modo==='apontar')ok(dist(point.posicao,alvo)>=p.distanciaMinima,'pega de apontamento próxima demais do alvo');hand=blend(rest,point,s.pesoMao);}
    targets[p.mao]={...hand,peso:1,contato:s.contato,pega:s.id};
   }
   return {...s,alvo,inclinacao:p.inclinacao*s.pesoCorpo,pesoExpressao:s.pesoOlhar,targets,estado:'intacto'};
  }
  function validar(f){const t=f.tempo,r=ator.validarInspecao(f,t);ok(accept(r),'postura/olhar rejeitado em '+t.toFixed(3)+'s');if(p.usaMao)ok(accept(ator.validarMao(p.mao,f.targets[p.mao],t)),'mão rejeitada em '+t.toFixed(3)+'s');if(typeof m.validarTrajeto==='function')ok(accept(m.validarTrajeto(f,t)),'trajeto rejeitado em '+t.toFixed(3)+'s');}
  for(const f of p.fases)for(let i=0;i<=24;i++)validar(frame(f.inicio+(f.fim-f.inicio)*i/24));
  function restaurar(){try{if(p.usaMao)ator.restaurarMaos();}finally{ator.restaurarInspecao();}}
  function aplicar(t,op={}){const f=frame(t),intensidade=range(op.intensidade??1,0,1,'intensidade');validar(f);try{ator.aplicarInspecao(f.tempo,f,{intensidade});if(p.usaMao)ator.aplicarMaos(f.tempo,f.targets,{fase:f.fase,intensidade,alvo:f.alvo,contato:f.contato});}catch(e){try{restaurar();}catch(r){throw new AggregateError([e,r],'D72: aplicação e restauração falharam');}throw e;}return f;}
  return Object.freeze({plano:p,duracao:p.duracao,amostrar:frame,aplicar,atualizar:aplicar,restaurar,limites:freeze({inclinacao:[0,.30],duracao:[3,120],etapas:[1,12]}),preCondicoes:freeze(['alvos e poses calibrados','base do rig determinística','alcance e postura validados','contato apenas em geometria segura validada externamente']),resultado:freeze({estadoFinal:'intacto',inspecaoConcluida:true,diagnostico:null}),capacidades:freeze(['visual','apontar','contato','olhar','postura','expressao_sugerida','tempo_absoluto'])});
 }
 function mecanismoThree({alvos,pontos={},validarTrajeto}={}){
  const T=host.THREE;ok(T&&String(T.REVISION)==='160','Three.js r160 exigido');ok(alvos&&Object.keys(alvos).length,'alvos ausentes');
  function world(o){ok(o?.isObject3D,'âncora inválida');o.updateWorldMatrix(true,false);const a=o.matrixWorld.elements,c=[new T.Vector3(a[0],a[1],a[2]),new T.Vector3(a[4],a[5],a[6]),new T.Vector3(a[8],a[9],a[10])],l=c.map(v=>v.length());ok(o.matrixWorld.determinant()>0&&Math.min(...l)>1e-8&&Math.max(...l)-Math.min(...l)<1e-6&&Math.abs(c[0].dot(c[1]))<1e-6&&Math.abs(c[0].dot(c[2]))<1e-6&&Math.abs(c[1].dot(c[2]))<1e-6,'escala uniforme positiva exigida');return {posicao:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.getWorldQuaternion(new T.Quaternion()).normalize().toArray()};}
  const aa=new Map(Object.entries(alvos)),pp=new Map(Object.entries(pontos).map(([id,x])=>[id,new Map(Object.entries(x))]));
  aa.forEach(world);pp.forEach(x=>x.forEach(world));ok(validarTrajeto===undefined||typeof validarTrajeto==='function','validador inválido');
  return Object.freeze({amostrarAlvo:id=>world(aa.get(id)).posicao,amostrarPonto:(id,mao)=>world(pp.get(id)?.get(mao)),...(validarTrajeto?{validarTrajeto}:{})});
 }
 K[NAME]=Object.freeze({planejar,amostrar,criar,mecanismoThree});
})(typeof window!=='undefined'?window:globalThis);
