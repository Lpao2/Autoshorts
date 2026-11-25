/* D70 — deterministic manual tools. D69 owns transport/contact; D68 owns Three object adapter. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyFerramentasManuaisV1';
 if(Object.hasOwn(K,NAME))throw Error('D70: namespace ocupado');
 const ok=(x,m)=>{if(!x)throw Error('D70: '+m);};
 const num=(v,a,b,n)=>{ok(typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,n+' inválido');return v;};
 const vec=(v,n)=>{ok(Array.isArray(v)&&v.length===n&&v.every(Number.isFinite),'vetor inválido');return [...v];};
 const unit=q=>{const d=Math.hypot(...q);ok(d>1e-9&&Number.isFinite(d),'quaternion inválido');return q.map(x=>x/d);};
 const pose=p=>{ok(p,'pose ausente');return {posicao:vec(p.posicao,3),quaternion:unit(vec(p.quaternion,4))};};
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const mix=(a,b,u)=>add(a,mul(sub(b,a),u)),clip=u=>Math.max(0,Math.min(1,u)),ease=u=>{u=clip(u);return u*u*u*(10+u*(-15+6*u));};
 function blend(a,b,u){let q=b.quaternion,d=dot(a.quaternion,q);if(d<0){q=mul(q,-1);d=-d;}d=Math.min(1,d);const h=Math.acos(d);return {posicao:mix(a.posicao,b.posicao,u),quaternion:d>.9995?unit(mix(a.quaternion,q,u)):unit(add(mul(a.quaternion,Math.sin((1-u)*h)/Math.sin(h)),mul(q,Math.sin(u*h)/Math.sin(h))))};}
 const dep=()=>{const D=K.MPCozyInstrumentosMedicaoV1;ok(D&&typeof D.criar==='function'&&typeof D.planejar==='function','carregue D69');return D;};
 const accepted=r=>r===true||r?.ok===true;
 const methods=(o,n)=>n.forEach(k=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()'));
 const prox=(a,b)=>Math.hypot(...sub(a.posicao,b.posicao));
 function planejar(p={}){
  const tipo=p.tipo??'martelo';ok(['martelo','alicate','serrote'].includes(tipo),'tipo inválido');
  const duracao=num(p.duracao??18,6,120,'duracao'),ciclos=num(p.ciclos??2,1,12,'ciclos');ok(Number.isInteger(ciclos),'ciclos deve ser inteiro');
  const mao=p.mao??'direita';ok(['direita','esquerda'].includes(mao),'mão inválida');ok(p.duasMaos===undefined||typeof p.duasMaos==='boolean','duasMaos inválido');
  const duasMaos=p.duasMaos??false;ok(!duasMaos||tipo==='serrote','duas mãos somente no serrote com pegas calibradas');
  const afastamentoMao=num(p.afastamentoMao??.07,.005,.5,'afastamentoMao');const fechamento=num(p.fechamento??1,0,1,'fechamento');
  const transporte=Object.freeze({tipo:'paquimetro',mao,duasMaos,duracao,afastamentoMao}); // D69 internal neutral carry, no readings.
  const base=dep().planejar(transporte),trabalho=base.fases.find(f=>f.fase==='medir');ok(trabalho,'D69 incompatível');
  const periodo=(trabalho.fim-trabalho.inicio)/ciclos;ok(periodo>=(tipo==='alicate'?.45:.55),'ciclos demais para duração de trabalho');
  return Object.freeze({tipo,mao,duasMaos,duracao,ciclos,fechamento,afastamentoMao,periodo,transporte,trabalho,fases:Object.freeze(base.fases.map(f=>Object.freeze({...f,fase:f.fase==='medir'?'trabalhar':f.fase})))});
 }
 function amostrar(p,t){num(t,-Number.MAX_VALUE,Number.MAX_VALUE,'tempo');const x=Math.max(0,Math.min(p.duracao,t));const f=p.fases.find(f=>x<f.fim)||p.fases.at(-1);const ativo=t>=p.trabalho.inicio&&t<p.trabalho.fim;
  const raw=clip((x-p.trabalho.inicio)/(p.trabalho.fim-p.trabalho.inicio))*p.ciclos;const total=Math.abs(raw-Math.round(raw))<1e-12?Math.round(raw):raw;
  const n=Math.min(p.ciclos-1,Math.floor(total)),u=total-n;
  let curso=0,fechamento=0,subfase='repouso';let completos=Math.min(p.ciclos,Math.floor(total));
  const pico=p.tipo==='martelo'?.65:.5;
  if(ativo){if(p.tipo==='alicate'){fechamento=p.fechamento*(u<.4?ease(u/.4):u<.6?1:1-ease((u-.6)/.4));subfase=u<.4?'fechar':u<.6?'sustentar':'abrir';}
   else{curso=u<pico?ease(u/pico):1-ease((u-pico)/(1-pico));subfase=p.tipo==='martelo'?(u<pico?'golpear':'recuar'):(u<pico?'avancar':'retornar');}}
  const golpes=p.tipo==='martelo'?Math.min(p.ciclos,Math.floor(total)+(total<p.ciclos&&u>=pico-1e-12?1:0)):0;
  return {fase:t<0?'antes':t>=p.duracao?'depois':f.fase,tempo:x,trabalhoAtivo:ativo,ciclo:ativo?n+1:0,u:ativo?u:0,subfase,curso,fechamento,golpes,ciclosCompletos:completos};
 }
 function criar({ator,objetos={},ancoras={},parametros={}}={}){
  const D=dep(),p=planejar(parametros),ferramenta=objetos.ferramenta,local=objetos.local,art=objetos.articulacao;
  methods(local,['amostrarApoio','amostrarElevacao','amostrarPreTrabalho','amostrarInicioTrabalho','amostrarFimTrabalho']);
  if(p.tipo==='alicate')methods(art,['validar','aplicar','restaurar']);else ok(art===undefined,'articulação somente para alicate');
  for(const k of ['validarTrajeto','validarTrabalho'])ok(local[k]===undefined||typeof local[k]==='function',k+' inválido');
  function work(t){const s=amostrar(p,t),a=pose(local.amostrarInicioTrabalho(t)),b=pose(local.amostrarFimTrabalho(t));
   const d=prox(a,b),angle=2*Math.acos(Math.min(1,Math.abs(dot(a.quaternion,b.quaternion))));
   if(p.tipo==='alicate')ok(d<1e-6&&angle<1e-6,'alicate exige raiz fixa no trabalho');
   if(p.tipo==='serrote')ok(d>=.01&&d<=.6&&angle<1e-5,'serrote exige curso linear de .01–.6 m e orientação constante');
   if(p.tipo==='martelo')ok(d>=.01&&d<=.8&&angle<=Math.PI*.75,'martelo exige duas poses distintas calibradas');
   // Hammer follows a calibrated two-pose stroke (not an impact dynamics solver).
   return {s,pose:blend(a,b,s.curso)};
  }
  function enrich(f,t){const s=amostrar(p,t);const {medicaoAtiva,leitura,unidade,leituraDisponivel,instrumento,...rest}=f;return {...rest,...s,ferramenta:instrumento};}
  function validarExtra(f,t){const s=enrich(f,t);if(art)ok(accepted(art.validar(s.fechamento,t,s)),'articulação rejeitada');if(local.validarTrajeto)ok(accepted(local.validarTrajeto(s,t)),'trajeto rejeitado D70');if(s.trabalhoAtivo&&local.validarTrabalho)ok(accepted(local.validarTrabalho(s,t)),'trabalho rejeitado D70');return s;}
  const localBase={amostrarApoio:t=>pose(local.amostrarApoio(t)),amostrarElevacao:t=>vec(local.amostrarElevacao(t),3),amostrarPreMedicao:t=>pose(local.amostrarPreTrabalho(t)),amostrarMedicao:t=>work(t).pose,validarTrajeto:(f,t)=>{validarExtra(f,t);return true;}};
  const atorBase={repousoMao:(...a)=>ator.repousoMao(...a),validarMao:(...a)=>ator.validarMao(...a),restaurarMaos:()=>ator.restaurarMaos(),aplicarMaos:(t,targets,op)=>{const {medicaoAtiva,...other}=op;const s=amostrar(p,t);ator.aplicarMaos(t,targets,{...other,...s});}};
  methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);
  const base=D.criar({ator:atorBase,objetos:{instrumento:ferramenta,local:localBase},ancoras,parametros:p.transporte});
  // Explicit work peaks plus dense samples, since D69 default phase sampling can miss cycles.
  for(let i=0;i<p.ciclos;i++)for(const u of [...Array.from({length:33},(_,j)=>j/32),.4,.5,.6,.65]){const t=p.trabalho.inicio+(i+u)*p.periodo,f=base.amostrar(t);validarExtra(f,t);for(const [h,target] of Object.entries(f.targets))ok(accepted(ator.validarMao(h,target,t)),'mão fora do alcance durante ciclo');}
  const frame=t=>enrich(base.amostrar(t),t);
  function restaurar(){try{base.restaurar();}finally{if(art)art.restaurar();}}
  function aplicar(t,op={}){const f=frame(t);num(op.intensidade??1,0,1,'intensidade');try{base.aplicar(t,op);if(art)art.aplicar(f.fechamento,f.tempo,f);}catch(e){restaurar();throw e;}return f;}
  return Object.freeze({aplicar,atualizar:aplicar,amostrar:frame,restaurar,duracao:p.duracao,plano:p,limites:Object.freeze({duracao:[6,120],ciclos:[1,12]}),preCondicoes:Object.freeze(['ferramenta livre e apoiada','pegas e poses calibradas','trajeto livre','alcance e articulação verificados']),resultado:Object.freeze({estadoFinal:'livre',ciclos:p.ciclos,golpes:p.tipo==='martelo'?p.ciclos:0}),capacidades:Object.freeze(['pegar','transportar','trabalhar','devolver','tempo_absoluto'])});
 }
 function ferramentaThree(op){return dep().instrumentoThree(op);}
 function localThree({apoio,preTrabalho,inicioTrabalho,fimTrabalho,elevacao=[0,.2,0],validarTrajeto,validarTrabalho}={}){const T=host.THREE;ok(T&&[apoio,preTrabalho,inicioTrabalho,fimTrabalho].every(x=>x?.isObject3D),'THREE/âncoras inválidas');const e=vec(elevacao,3),w=o=>{o.updateWorldMatrix(true,false);return {posicao:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.getWorldQuaternion(new T.Quaternion()).toArray()};};return {amostrarApoio:()=>w(apoio),amostrarPreTrabalho:()=>w(preTrabalho),amostrarInicioTrabalho:()=>w(inicioTrabalho),amostrarFimTrabalho:()=>w(fimTrabalho),amostrarElevacao:()=>[...e],validarTrajeto,validarTrabalho};}
 // Articulation is local to two existing pivot nodes; no geometry or topology changes.
 function alicateThree({garraA,garraB,eixo=[0,0,1],anguloA,anguloB}={}){const T=host.THREE;ok(T&&garraA?.isObject3D&&garraB?.isObject3D&&garraA!==garraB,'garras inválidas');const v=new T.Vector3(...vec(eixo,3));ok(v.length()>1e-8,'eixo inválido');v.normalize();num(anguloA,-Math.PI/2,Math.PI/2,'anguloA');num(anguloB,-Math.PI/2,Math.PI/2,'anguloB');ok(anguloA*anguloB<0,'garras devem girar em sentidos opostos');const a=garraA.quaternion.clone(),b=garraB.quaternion.clone();return {validar:x=>Number.isFinite(x)&&x>=0&&x<=1,aplicar(x){num(x,0,1,'fechamento');garraA.quaternion.copy(a).multiply(new T.Quaternion().setFromAxisAngle(v,anguloA*x));garraB.quaternion.copy(b).multiply(new T.Quaternion().setFromAxisAngle(v,anguloB*x));},restaurar(){garraA.quaternion.copy(a);garraB.quaternion.copy(b);}};}
 K[NAME]=Object.freeze({planejar,amostrar,criar,ferramentaThree,localThree,alicateThree});
})(typeof window==='undefined'?globalThis:window);
