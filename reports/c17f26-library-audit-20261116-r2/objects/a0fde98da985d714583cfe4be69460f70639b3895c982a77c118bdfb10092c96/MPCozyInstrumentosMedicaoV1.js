/* D69 — deterministic instrument handling. No mesh creation at load. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyInstrumentosMedicaoV1';
 if(Object.hasOwn(K,NAME))throw Error('D69: namespace ocupado');
 const ok=(v,m)=>{if(!v)throw Error('D69: '+m);};
 const range=(v,a,b,n)=>{ok(typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,n+' inválido');return v;};
 const arr=(v,n)=>{ok(Array.isArray(v)&&v.length===n&&v.every(Number.isFinite),'vetor inválido');return [...v];};
 const unit=q=>{const d=Math.hypot(...q);ok(d>1e-9&&Number.isFinite(d),'quaternion inválido');return q.map(x=>x/d);};
 const pose=p=>{ok(p,'pose ausente');return {posicao:arr(p.posicao,3),quaternion:unit(arr(p.quaternion,4))};};
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function rot(q,v){const a=q.slice(0,3),t=mul(cross(a,v),2);return add(v,add(mul(t,q[3]),cross(a,t)));}
 const mix=(a,b,u)=>add(a,mul(sub(b,a),u)),clip=u=>Math.max(0,Math.min(1,u)),ease=u=>{u=clip(u);return u*u*u*(10+u*(-15+6*u));};
 function blend(a,b,u){let q=b.quaternion,d=dot(a.quaternion,q);if(d<0){q=mul(q,-1);d=-d;}d=Math.min(1,d);let r;if(d>.9995)r=unit(mix(a.quaternion,q,u));else{const h=Math.acos(d);r=unit(add(mul(a.quaternion,Math.sin((1-u)*h)/Math.sin(h)),mul(q,Math.sin(u*h)/Math.sin(h))));}return {posicao:mix(a.posicao,b.posicao,u),quaternion:r};}
 const shift=(p,v)=>({posicao:add(p.posicao,v),quaternion:[...p.quaternion]});
 const accepted=r=>r===true||r?.ok===true;
 const methods=(o,n)=>n.forEach(k=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()'));
 const near=(a,b)=>Math.hypot(...sub(a.posicao,b.posicao))<1e-6&&1-Math.abs(dot(a.quaternion,b.quaternion))<1e-8;
 function planejar(p={}){
  const tipo=p.tipo??'paquimetro';ok(['paquimetro','micrometro','termometro_ir'].includes(tipo),'tipo inválido');
  const mao=p.mao??'direita';ok(['direita','esquerda'].includes(mao),'mão inválida');ok(p.duasMaos===undefined||typeof p.duasMaos==='boolean','duasMaos inválido');const maos=Object.freeze(p.duasMaos?[mao,mao==='direita'?'esquerda':'direita']:[mao]);
  const duracao=range(p.duracao??10,3,120,'duracao'),afastamentoMao=range(p.afastamentoMao??.07,.005,.5,'afastamentoMao');
  const leitura=p.leitura==null?null:range(p.leitura,tipo==='termometro_ir'?-273.15:0,tipo==='termometro_ir'?3000:10000,'leitura');
  const unidade=tipo==='termometro_ir'?'°C':'mm';if(p.unidade!==undefined)ok(p.unidade===unidade,'unidade incompatível');
  const pesos=[['aproximar',1],['pegar',.6],['elevar',1],['transportar',1.2],['posicionar',.9],['medir',2],['afastar',.9],['retornar',1.2],['apoiar',1],['soltar',.6],['recuperar',1]];
  const total=pesos.reduce((s,x)=>s+x[1],0);let t=0;const fases=pesos.map(([fase,w],i)=>{const inicio=t;t+=duracao*w/total;return Object.freeze({fase,inicio,fim:i===pesos.length-1?duracao:t});});
  return Object.freeze({tipo,mao,maos,duracao,afastamentoMao,leitura,unidade,fases:Object.freeze(fases)});
 }
 function amostrar(p,t){ok(typeof t==='number'&&Number.isFinite(t),'tempo inválido');const x=Math.max(0,Math.min(p.duracao,t)),f=p.fases.find(f=>x<f.fim)||p.fases.at(-1),u=clip((x-f.inicio)/(f.fim-f.inicio));return {fase:t<0?'antes':t>=p.duracao?'depois':f.fase,tempo:x,u,e:ease(u),medicaoAtiva:f.fase==='medir'&&t>=0&&t<p.duracao};}
 function criar({ator,objetos={},ancoras={},parametros={}}={}){
  const p=planejar(parametros),instrumento=objetos.instrumento,local=objetos.local;
  methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);methods(instrumento,['lerEstado','amostrarPega','definirEstado','restaurar']);methods(local,['amostrarApoio','amostrarMedicao','amostrarElevacao','amostrarPreMedicao']);
  const ids=Object.fromEntries(p.maos.map(h=>{const id=ancoras[h]??h;ok(typeof id==='string'&&id.length,'pega inválida');return [h,id];}));ok(new Set(Object.values(ids)).size===p.maos.length,'pegas duplicadas');
  function caminho(t){const apoio=pose(local.amostrarApoio(t)),medicao=pose(local.amostrarMedicao(t)),pre=pose(local.amostrarPreMedicao(t)),elev=arr(local.amostrarElevacao(t),3);ok(Math.hypot(...elev)>.005,'elevação insuficiente');ok(Math.hypot(...sub(pre.posicao,medicao.posicao))>.005,'pré-medição muito próxima');return {apoio,medicao,pre,alto:shift(apoio,elev)};}
  const inicial=instrumento.lerEstado();ok(inicial?.estado==='livre'&&near(pose(inicial.pose),caminho(0).apoio),'instrumento deve iniciar livre e no apoio');
  function frame(t){const s=amostrar(p,t),c=caminho(s.tempo);let ip=c.apoio,contato=false;const {e,fase}=s;
   switch(fase){case 'elevar':ip=blend(c.apoio,c.alto,e);break;case 'transportar':ip=blend(c.alto,c.pre,e);break;case 'posicionar':ip=blend(c.pre,c.medicao,e);break;case 'medir':ip=c.medicao;break;case 'afastar':ip=blend(c.medicao,c.pre,e);break;case 'retornar':ip=blend(c.pre,c.alto,e);break;case 'apoiar':ip=blend(c.alto,c.apoio,e);break;}
   contato=['elevar','transportar','posicionar','medir','afastar','retornar','apoiar'].includes(fase)||(fase==='soltar'&&s.u===0);
   const targets={};for(const h of p.maos){const rest=pose(ator.repousoMao(h,s.tempo)),grip=pose(instrumento.amostrarPega(ids[h],ip,s.tempo)),off=shift(grip,mul(rot(grip.quaternion,[0,0,1]),p.afastamentoMao));let hand=rest;
    if(contato)hand=grip;else if(fase==='aproximar')hand=blend(rest,off,e);else if(fase==='pegar')hand=blend(off,grip,e);else if(fase==='soltar')hand=blend(grip,off,e);else if(fase==='recuperar')hand=blend(off,rest,e);
    targets[h]={...hand,contato,peso:1,pega:ids[h]};}
   const medicaoAtiva=s.medicaoAtiva,leituraDisponivel=(medicaoAtiva&&s.u>=.5)||['afastar','retornar','apoiar','soltar','recuperar','depois'].includes(fase);
   return {...s,instrumento:ip,targets,contato,estado:contato&&!['soltar','apoiar'].includes(fase)?'em_mao':fase==='apoiar'&&s.u<1?'em_mao':'livre',leitura:leituraDisponivel?p.leitura:null,unidade:p.unidade,leituraDisponivel:leituraDisponivel&&p.leitura!==null};}
  function validar(f,t){for(const h of p.maos){const r=ator.validarMao(h,f.targets[h],t);ok(accepted(r),'mão '+h+' fora do alcance/orientação em '+t.toFixed(3)+'s'+(r?.motivo?': '+r.motivo:''));}if(local.validarTrajeto)ok(accepted(local.validarTrajeto(f,t)),'trajeto rejeitado em '+t.toFixed(3)+'s');if(f.medicaoAtiva&&local.validarMedicao)ok(accepted(local.validarMedicao(f,t)),'pose de medição rejeitada em '+t.toFixed(3)+'s');}
  for(const f of p.fases)for(let i=0;i<=24;i++){const t=f.inicio+(f.fim-f.inicio)*i/24;validar(frame(t),t);}
  function restaurar(){try{ator.restaurarMaos();}finally{instrumento.restaurar();}}
  function aplicar(t,op={}){const f=frame(t);validar(f,f.tempo);const intensidade=range(op.intensidade??1,0,1,'intensidade');try{instrumento.definirEstado({estado:f.estado,pose:f.instrumento});ator.aplicarMaos(f.tempo,f.targets,{fase:f.fase,intensidade,alvo:f.instrumento.posicao,medicaoAtiva:f.medicaoAtiva});}catch(e){restaurar();throw e;}return f;}
  return Object.freeze({aplicar,atualizar:aplicar,amostrar:frame,restaurar,duracao:p.duracao,plano:p,limites:Object.freeze({duracao:[3,120],maos:[1,2]}),preCondicoes:Object.freeze(['instrumento apoiado','pegas e poses calibradas','trajeto livre','alcance verificado','leitura externa opcional']),resultado:Object.freeze({estadoFinal:'livre',leitura:p.leitura,unidade:p.unidade}),capacidades:Object.freeze(['segurar','posicionar','medir_pose','devolver','duas_maos','tempo_absoluto'])});
 }
 // Reuse the actual D68 Three.js object adapter, without copying or modifying it.
 function instrumentoThree(op){ok(typeof K.MPCozyEncaixarPecasV1?.pecaThree==='function','carregue D68 para usar instrumentoThree');return K.MPCozyEncaixarPecasV1.pecaThree({...op,estadoInicial:'livre'});}
 function localThree({apoio,preMedicao,medicao,elevacao=[0,.20,0],validarTrajeto,validarMedicao}={}){const T=host.THREE;ok(T&&[apoio,preMedicao,medicao].every(x=>x?.isObject3D),'THREE/âncoras inválidas');const e=arr(elevacao,3);for(const fn of [validarTrajeto,validarMedicao])ok(fn===undefined||typeof fn==='function','validador inválido');const w=o=>{o.updateWorldMatrix(true,false);return {posicao:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.getWorldQuaternion(new T.Quaternion()).toArray()};};return {amostrarApoio:()=>w(apoio),amostrarPreMedicao:()=>w(preMedicao),amostrarMedicao:()=>w(medicao),amostrarElevacao:()=>[...e],validarTrajeto,validarMedicao};}
 K[NAME]=Object.freeze({planejar,amostrar,criar,instrumentoThree,localThree});
})(typeof window==='undefined'?globalThis:window);
