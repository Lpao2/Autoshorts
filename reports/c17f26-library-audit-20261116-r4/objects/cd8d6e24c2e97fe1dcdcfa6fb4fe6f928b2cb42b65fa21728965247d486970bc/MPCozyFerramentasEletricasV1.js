/* D71 — electric tool acting, deterministic; D69 transport, D70 anchors, D68 object adapter. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyFerramentasEletricasV1';
 if(Object.hasOwn(K,NAME))throw Error('D71: namespace ocupado');
 const ok=(x,m)=>{if(!x)throw Error('D71: '+m);};
 const num=(x,a,b,n)=>{ok(typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b,n+' inválido');return x;};
 const methods=(o,ns)=>ns.forEach(n=>ok(typeof o?.[n]==='function','contrato exige '+n+'()'));
 const accepted=r=>r===true||r?.ok===true;
 const vec=(x,n)=>{ok(Array.isArray(x)&&x.length===n&&x.every(Number.isFinite),'vetor inválido');return [...x];};
 const norm=a=>{const l=Math.hypot(...a);ok(l>1e-9&&Number.isFinite(l),'vetor nulo');return a.map(x=>x/l);};
 const pose=p=>{ok(p,'pose ausente');return {posicao:vec(p.posicao,3),quaternion:norm(vec(p.quaternion,4))};};
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
 // Integral exact of quintic smoothstep, from 0 to u. At 1 equals 1/2.
 const integral=u=>u**6-3*u**5+2.5*u**4;
 const profiles=Object.freeze({furadeira:Object.freeze({rpm:600,max:3500,curso:.20}),parafusadeira:Object.freeze({rpm:180,max:1500,curso:.12}),lixadeira:Object.freeze({rpm:900,max:6000,curso:.45})});
 const transport=()=>{const d=K.MPCozyInstrumentosMedicaoV1;methods(d,['planejar','criar','instrumentoThree']);return d;};
 function planejar(p={}){
  const tipo=p.tipo??'furadeira';ok(Object.hasOwn(profiles,tipo),'tipo inválido');const cfg=profiles[tipo];
  const duracao=num(p.duracao??24,8,120,'duracao'),rpm=num(p.rpm??cfg.rpm,0,cfg.max,'rpm');ok(rpm>0,'rpm precisa ser positivo');
  const sentido=p.sentido??'direto';ok(['direto','reverso'].includes(sentido),'sentido inválido');ok(tipo!=='lixadeira'||sentido==='direto','lixadeira: somente direto');
  const ciclos=num(p.ciclos??1,1,10,'ciclos');ok(Number.isInteger(ciclos),'ciclos inteiro');
  const mao=p.mao??'direita';ok(['direita','esquerda'].includes(mao),'mão inválida');ok(p.duasMaos===undefined||typeof p.duasMaos==='boolean','duasMaos inválido');
  const duasMaos=p.duasMaos??tipo==='lixadeira';const afastamentoMao=num(p.afastamentoMao??.07,.005,.5,'afastamentoMao');
  const baseOp=Object.freeze({tipo:'paquimetro',mao,duasMaos,duracao,afastamentoMao});const base=transport().planejar(baseOp);const w=base.fases.find(f=>f.fase==='medir');ok(w,'D69 incompatível');
  const T=w.fim-w.inicio,r=T*.18,periodo=(T-2*r)/ciclos;ok(r>=.20&&periodo>=.45,'janela de trabalho insuficiente');
  return Object.freeze({tipo,duracao,rpm,sentido,ciclos,mao,duasMaos,baseOp,trabalho:w,rampa:r,periodo,cursoMax:cfg.curso,fases:Object.freeze(base.fases.map(f=>Object.freeze({...f,fase:f.fase==='medir'?'trabalhar':f.fase})))});
 }
 function amostrar(p,t){num(t,-Number.MAX_VALUE,Number.MAX_VALUE,'tempo');const x=Math.max(0,Math.min(p.duracao,t)),f=p.fases.find(f=>x<f.fim)||p.fases.at(-1);const T=p.trabalho.fim-p.trabalho.inicio,r=p.rampa,s=Math.max(0,Math.min(T,x-p.trabalho.inicio));let omega=0,area=0,curso=0,subfase='repouso',ciclo=0;
  const ativo=t>=p.trabalho.inicio&&t<p.trabalho.fim;
  if(s<r){const u=s/r;omega=ease(u);area=r*integral(u);if(ativo)subfase='acelerar';}
  else if(s<=T-r){omega=1;area=r/2+s-r;const k=Math.min(p.ciclos,(s-r)/p.periodo);ciclo=Math.min(p.ciclos,Math.floor(k)+1);const u=k>=p.ciclos?1:k-Math.floor(k);curso=u<=.5?ease(2*u):ease(2*(1-u));if(ativo)subfase=u<.5?'avancar':'recuar';}
  else{const u=(s-(T-r))/r;omega=1-ease(u);area=T-1.5*r+r*(u-integral(u));if(ativo)subfase='desacelerar';}
  const sign=p.sentido==='direto'?1:-1;const voltas=sign*p.rpm/60*area;
  return {fase:t<0?'antes':t>=p.duracao?'depois':f.fase,tempo:x,trabalhoAtivo:ativo,subfase,curso,ciclo:ativo?ciclo:0,gatilho:ativo?omega:0,rpm:ativo?omega*p.rpm:0,rotacaoRad:voltas*2*Math.PI,voltas};
 }
 function criar({ator,objetos={},ancoras={},parametros={}}={}){
  const D=transport(),p=planejar(parametros),{ferramenta,local,rotor}=objetos;
  methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);methods(local,['amostrarApoio','amostrarElevacao','amostrarPreTrabalho','amostrarInicioTrabalho','amostrarFimTrabalho']);methods(rotor,['validar','aplicar','restaurar']);
  for(const n of ['validarTrajeto','validarTrabalho'])ok(local[n]===undefined||typeof local[n]==='function',n+' inválido');
  function work(t){const s=amostrar(p,t),a=pose(local.amostrarInicioTrabalho(t)),b=pose(local.amostrarFimTrabalho(t)),dist=Math.hypot(...sub(a.posicao,b.posicao));ok(dist>=.005&&dist<=p.cursoMax,'curso de trabalho incompatível');ok(1-Math.abs(dot(a.quaternion,b.quaternion))<1e-8,'trabalho exige orientação constante');return {posicao:mix(a.posicao,b.posicao,s.curso),quaternion:a.quaternion};}
  function enrich(f,t){const {medicaoAtiva,leitura,unidade,leituraDisponivel,instrumento,...rest}=f;return {...rest,...amostrar(p,t),ferramenta:instrumento};}
  function validar(f,t){const s=enrich(f,t);ok(accepted(rotor.validar(s,t)),'rotor rejeitado');if(local.validarTrajeto)ok(accepted(local.validarTrajeto(s,t)),'trajeto rejeitado');if(s.trabalhoAtivo&&local.validarTrabalho)ok(accepted(local.validarTrabalho(s,t)),'trabalho rejeitado');return s;}
  const localBase={amostrarApoio:t=>pose(local.amostrarApoio(t)),amostrarElevacao:t=>vec(local.amostrarElevacao(t),3),amostrarPreMedicao:t=>pose(local.amostrarPreTrabalho(t)),amostrarMedicao:work,validarTrajeto:(f,t)=>{validar(f,t);return true;}};
  const atorBase={repousoMao:(...a)=>ator.repousoMao(...a),validarMao:(...a)=>ator.validarMao(...a),restaurarMaos:()=>ator.restaurarMaos(),aplicarMaos:(t,targets,op)=>{const {medicaoAtiva,...rest}=op;ator.aplicarMaos(t,targets,{...rest,...amostrar(p,t)});}};
  const base=D.criar({ator:atorBase,objetos:{instrumento:ferramenta,local:localBase},ancoras,parametros:p.baseOp});
  // Include every stroke extremum and dense deterministic samples in preflight.
  for(let i=0;i<p.ciclos;i++)for(let j=0;j<=32;j++){const t=p.trabalho.inicio+p.rampa+(i+j/32)*p.periodo,f=base.amostrar(t);validar(f,t);for(const [h,target] of Object.entries(f.targets))ok(accepted(ator.validarMao(h,target,t)),'mão fora do alcance durante trabalho');}
  const frame=t=>enrich(base.amostrar(t),t);
  function restaurar(){try{base.restaurar();}finally{rotor.restaurar();}}
  function aplicar(t,op={}){const f=frame(t);num(op.intensidade??1,0,1,'intensidade');try{base.aplicar(t,op);rotor.aplicar(f,f.tempo);}catch(e){restaurar();throw e;}return f;}
  return Object.freeze({aplicar,atualizar:aplicar,amostrar:frame,restaurar,duracao:p.duracao,plano:p,limites:Object.freeze({duracao:[8,120],ciclos:[1,10],rpm:[0,profiles[p.tipo].max],cursoMax:p.cursoMax}),preCondicoes:Object.freeze(['ferramenta desligada e apoiada','rotor filho e pegas fixas calibrados','trajeto livre','alcance verificado']),resultado:Object.freeze({estadoFinal:'livre',rpm:0,voltas:amostrar(p,p.duracao).voltas}),capacidades:Object.freeze(['pegar','acionar','rotacao_absoluta','trabalhar','desligar','devolver','tempo_absoluto'])});
 }
 function ferramentaThree(op){return transport().instrumentoThree(op);}
 function localThree(op){const d=K.MPCozyFerramentasManuaisV1;methods(d,['localThree']);return d.localThree(op);}
 function rotorThree({g,rotor,eixo=[0,0,1]}={}){const T=host.THREE;ok(T&&g?.isObject3D&&rotor?.isObject3D&&g!==rotor,'THREE/rotor inválido');let parent=rotor.parent;while(parent&&parent!==g)parent=parent.parent;ok(parent===g,'rotor deve ser descendente da ferramenta');const axis=new T.Vector3(...norm(vec(eixo,3))),q=rotor.quaternion.clone();return {validar:f=>Number.isFinite(f.rotacaoRad),aplicar(f){num(f.rotacaoRad,-Number.MAX_VALUE,Number.MAX_VALUE,'rotacaoRad');rotor.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(axis,f.rotacaoRad%(2*Math.PI)));},restaurar(){rotor.quaternion.copy(q);}};}
 K[NAME]=Object.freeze({planejar,amostrar,criar,ferramentaThree,localThree,rotorThree});
})(typeof window==='undefined'?globalThis:window);
