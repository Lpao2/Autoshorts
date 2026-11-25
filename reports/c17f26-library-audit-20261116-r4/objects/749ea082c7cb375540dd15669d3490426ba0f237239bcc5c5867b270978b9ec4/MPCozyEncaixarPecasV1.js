/* D68 — deterministic assembly choreography, no scene side effects. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyEncaixarPecasV1';
 if(Object.hasOwn(K,NAME))throw Error('D68: namespace ocupado');
 const ok=(v,m)=>{if(!v)throw Error('D68: '+m);};
 const num=(v,n)=>{ok(typeof v==='number'&&Number.isFinite(v),n+' inválido');return v;};
 const range=(v,a,b,n)=>{num(v,n);ok(v>=a&&v<=b,n+' fora dos limites');return v;};
 const arr=(v,n,l)=>{ok(Array.isArray(v)&&v.length===l&&v.every(Number.isFinite),n+' inválido');return [...v];};
 const norm=v=>{const d=Math.hypot(...v);ok(d>1e-9&&Number.isFinite(d),'vetor/quaternion inválido');return v.map(x=>x/d);};
 const pose=p=>{ok(p,'pose ausente');return {posicao:arr(p.posicao,'posição',3),quaternion:norm(arr(p.quaternion,'quaternion',4))};};
 const clip=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clip(x);return x*x*x*(10+x*(-15+6*x));};
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
 function rot(q,v){const a=q.slice(0,3),t=mul(cross(a,v),2);return add(v,add(mul(t,q[3]),cross(a,t)));}
 const shift=(p,v)=>({posicao:add(p.posicao,v),quaternion:[...p.quaternion]});
 const blend=(a,b,u)=>{let q=b.quaternion,d=dot(a.quaternion,q);if(d<0){q=mul(q,-1);d=-d;}d=Math.min(1,d);let r;if(d>.9995)r=norm(add(mul(a.quaternion,1-u),mul(q,u)));else{const h=Math.acos(d);r=norm(add(mul(a.quaternion,Math.sin((1-u)*h)/Math.sin(h)),mul(q,Math.sin(u*h)/Math.sin(h))));}return {posicao:add(a.posicao,mul(sub(b.posicao,a.posicao),u)),quaternion:r};};
 const methods=(o,ks)=>ks.forEach(k=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()'));
 const near=(a,b)=>Math.hypot(...sub(a.posicao,b.posicao))<=1e-6 && 1-Math.abs(dot(a.quaternion,b.quaternion))<=1e-8;
 const accepted=r=>r===true||r?.ok===true;
 function planejar(p={}){
  const tipo=p.tipo??'pino';ok(['pino','guia','conector'].includes(tipo),'tipo inválido');const operacao=p.operacao??'encaixar';ok(['encaixar','remover'].includes(operacao),'operação inválida');
  const mao=p.mao??'direita';ok(['direita','esquerda'].includes(mao),'mão inválida');
  const duracao=range(p.duracao??10,2,120,'duracao'),curso=range(p.curso??.12,.002,2,'curso'),folgaAxial=range(p.folgaAxial??.08,.005,1,'folgaAxial'),afastamentoMao=range(p.afastamentoMao??.08,.005,.5,'afastamentoMao');
  const tolerancia=range(p.tolerancia??.001,0,.05,'tolerancia');
  const dimensoesPeca=arr(p.dimensoesPeca??(tipo==='pino'?[.04,.04]:[.04,.03]),'dimensoesPeca',2),dimensoesAlojamento=arr(p.dimensoesAlojamento??(tipo==='pino'?[.044,.044]:[.044,.034]),'dimensoesAlojamento',2);
  ok(dimensoesPeca.every(x=>x>0)&&dimensoesAlojamento.every(x=>x>0),'dimensões positivas exigidas');
  ok(dimensoesPeca.every((x,i)=>dimensoesAlojamento[i]-x>=2*tolerancia-1e-12),'folga transversal insuficiente');
  if(tipo==='pino')ok(Math.abs(dimensoesPeca[0]-dimensoesPeca[1])<1e-9&&Math.abs(dimensoesAlojamento[0]-dimensoesAlojamento[1])<1e-9,'pino circular exige diâmetros iguais');
  const comprimentoInserivel=range(p.comprimentoInserivel??curso, .002,2,'comprimentoInserivel'),profundidadeMaxima=range(p.profundidadeMaxima??curso,.002,2,'profundidadeMaxima');ok(curso<=Math.min(comprimentoInserivel,profundidadeMaxima)+1e-10,'curso excede comprimento ou batente');
  ok(p.retencaoPassiva!==false,'encaixe precisa permanecer apoiado/retido após soltar');
  const inserir=operacao==='encaixar';
  const specs=inserir?[['aproximar',1.3],['pegar',.5],['elevar',1],['transportar',1.5],['alinhar',1],['inserir',2],['soltar',.6],['recuperar',1.2]]:[['aproximar',1.3],['pegar',.5],['extrair',2],['desalinhar',1],['transportar',1.5],['apoiar',1],['soltar',.6],['recuperar',1.2]];
  const pesos=specs.reduce((s,x)=>s+x[1],0);let t=0;const fases=specs.map(([fase,peso],i)=>{const inicio=t;t+=duracao*peso/pesos;return Object.freeze({fase,inicio,fim:i===specs.length-1?duracao:t});});
  return Object.freeze({tipo,operacao,mao,duracao,curso,folgaAxial,afastamentoMao,tolerancia,dimensoesPeca:Object.freeze(dimensoesPeca),dimensoesAlojamento:Object.freeze(dimensoesAlojamento),comprimentoInserivel,profundidadeMaxima,fases:Object.freeze(fases)});
 }
 function amostrar(p,t){num(t,'tempo');const x=Math.max(0,Math.min(p.duracao,t)),f=p.fases.find(s=>x<s.fim)||p.fases.at(-1);const u=clip((x-f.inicio)/(f.fim-f.inicio)),e=ease(u),inserir=p.operacao==='encaixar';let profundidade=inserir?0:p.curso;
  if(inserir){if(f.fase==='inserir')profundidade=p.curso*e;else if(['soltar','recuperar'].includes(f.fase))profundidade=p.curso;}else if(f.fase==='extrair')profundidade=p.curso*(1-e);else if(['desalinhar','transportar','apoiar','soltar','recuperar'].includes(f.fase))profundidade=0;
  return {fase:t<0?'antes':t>=p.duracao?'depois':f.fase,u,e,tempo:x,profundidade};
 }
 function criar({ator,objetos={},ancoras={},parametros={}}={}){
  const p=planejar(parametros),peca=objetos.peca,alojamento=objetos.alojamento,inserir=p.operacao==='encaixar',estadoInicial=inserir?'livre':'encaixada',estadoFinal=inserir?'encaixada':'livre';
  methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);methods(peca,['lerEstado','amostrarPega','definirEstado','restaurar']);methods(alojamento,['amostrarEncaixe','amostrarLivre','amostrarElevacao']);
  const pega=ancoras[p.mao]??p.mao;ok(typeof pega==='string'&&pega.length,'pega inválida');
  function caminho(t){const seat=pose(alojamento.amostrarEncaixe(t)),free=pose(alojamento.amostrarLivre(t)),n=rot(seat.quaternion,[0,0,1]),elev=arr(alojamento.amostrarElevacao(t),'elevação',3);ok(Math.hypot(...elev)>=.005,'elevação insuficiente');
   const mouth=shift(seat,mul(n,p.curso)),clear=shift(mouth,mul(n,p.folgaAxial)),above=shift(free,elev),transfer={posicao:[...clear.posicao],quaternion:[...free.quaternion]};
   // If the plug is still in the hole, local +Z is the only permitted exit direction.
   return {seat,free,mouth,clear,above,transfer,n};}
  const start=caminho(0),ini=peca.lerEstado();ok(ini?.estado===estadoInicial&&near(pose(ini.pose),inserir?start.free:start.seat),'estado/pose inicial incompatível com âncora');
  function frame(t){const s=amostrar(p,t),c=caminho(t),rest=pose(ator.repousoMao(p.mao,t)),ori=inserir?c.free:c.seat,dest=inserir?c.seat:c.free;
   const grip=x=>pose(peca.amostrarPega(pega,x,t));let pp=ori,hand=rest,contato=false,estado=estadoInicial;
   const e=s.e,grip0=grip(ori),grip1=grip(dest);
   // The hand retreat direction is local +Z of the grip, not the mechanism axis.
   const afastar=g=>shift(g,mul(rot(g.quaternion,[0,0,1]),p.afastamentoMao));
   switch(s.fase){case 'antes':break;case 'aproximar':hand=blend(rest,afastar(grip0),e);break;
    case 'pegar':hand=blend(afastar(grip0),grip0,e);contato=s.u>=1;break;
    case 'elevar':pp=blend(c.free,c.above,e);break;
    case 'transportar':pp=inserir?blend(c.above,c.transfer,e):blend(c.transfer,c.above,e);break;
    case 'alinhar':pp=blend(c.transfer,c.clear,s.u<.5?ease(s.u*2):1);if(s.u>=.5)pp=blend(c.clear,c.mouth,ease(s.u*2-1));break;
    case 'inserir':pp=shift(c.seat,mul(c.n,p.curso-s.profundidade));break;
    case 'extrair':pp=shift(c.seat,mul(c.n,p.curso-s.profundidade));break;
    case 'desalinhar':pp=s.u<.5?blend(c.mouth,c.clear,ease(s.u*2)):blend(c.clear,c.transfer,ease(s.u*2-1));break;
    case 'apoiar':pp=blend(c.above,c.free,e);break;
    case 'soltar':pp=dest;estado=estadoFinal;hand=blend(grip1,afastar(grip1),e);contato=s.u===0;break;
    case 'recuperar':pp=dest;estado=estadoFinal;hand=blend(afastar(grip1),rest,e);break;
    case 'depois':pp=dest;estado=estadoFinal;break;default:throw Error('D68: fase desconhecida');}
   if(['elevar','transportar','alinhar','inserir','extrair','desalinhar','apoiar'].includes(s.fase)){hand=grip(pp);contato=true;estado=(s.profundidade===p.curso?'encaixada':s.profundidade>0?'parcial':'em_mao');}
   return {...s,peca:pp,estado,contato,targets:{[p.mao]:{...hand,contato,peso:1,pega}}};}
  function validar(f,t){const r=ator.validarMao(p.mao,f.targets[p.mao],t);ok(accepted(r),'mão fora do alcance/orientação em '+t.toFixed(3)+'s'+(r?.motivo?': '+r.motivo:''));if(typeof alojamento.validarTrajeto==='function')ok(accepted(alojamento.validarTrajeto(f,t)),'trajeto rejeitado em '+t.toFixed(3)+'s');}
  for(const f of p.fases)for(let i=0;i<=24;i++){const t=f.inicio+(f.fim-f.inicio)*i/24;validar(frame(t),t);}
  function restaurar(){try{ator.restaurarMaos();}finally{peca.restaurar();}}
  function aplicar(t,op={}){const f=frame(t);validar(f,t);const intensidade=range(op.intensidade??1,0,1,'intensidade');try{peca.definirEstado({estado:f.estado,pose:f.peca,profundidade:f.profundidade});ator.aplicarMaos(t,f.targets,{fase:f.fase,intensidade,alvo:f.peca.posicao});}catch(e){restaurar();throw e;}return f;}
  return Object.freeze({aplicar,atualizar:aplicar,amostrar:frame,restaurar,duracao:p.duracao,plano:p,limites:Object.freeze([0,p.curso]),preCondicoes:Object.freeze(['âncoras calibradas e eixo +Z de saída','peça inicialmente na âncora','apoio/ retenção passiva','trajeto livre e alcance validado']),resultado:Object.freeze({estadoFinal,profundidadeFinal:inserir?p.curso:0}),capacidades:Object.freeze(['encaixar','remover','pino','guia','conector','alinhamento','contato','tempo_absoluto'])});
 }
 function three(){ok(host.THREE,'THREE ausente');return host.THREE;}
 function matrix(T,o){o.updateWorldMatrix(true,false);const m=o.matrixWorld,e=m.elements,c=[new T.Vector3(e[0],e[1],e[2]),new T.Vector3(e[4],e[5],e[6]),new T.Vector3(e[8],e[9],e[10])],l=c.map(x=>x.length());ok(m.determinant()>0&&Math.min(...l)>1e-8&&Math.max(...l)-Math.min(...l)<1e-6&&Math.abs(c[0].dot(c[1]))<1e-6&&Math.abs(c[0].dot(c[2]))<1e-6&&Math.abs(c[1].dot(c[2]))<1e-6,'escala positiva uniforme sem cisalhamento exigida');return m;}
 function world(T,o){const m=matrix(T,o);return {posicao:new T.Vector3().setFromMatrixPosition(m).toArray(),quaternion:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m)).normalize().toArray()};}
 function pecaThree({g,pegas,estadoInicial='livre'}={}){const T=three();ok(g?.isObject3D,'peça inválida');ok(['livre','encaixada'].includes(estadoInicial),'estadoInicial inválido');const pos=g.position.clone(),q=g.quaternion.clone(),data=Object.fromEntries(Object.entries(pegas??{}).map(([k,v])=>[k,pose(v)]));let estado=estadoInicial;
  function amostrarPega(id,p){const a=data[id];ok(a,'pega inexistente '+id);const scale=new T.Vector3().setFromMatrixColumn(matrix(T,g),0).length();return {posicao:add(p.posicao,rot(p.quaternion,mul(a.posicao,scale))),quaternion:norm(qmul(p.quaternion,a.quaternion))};}
  function definirEstado(s){const p=pose(s.pose),m=g.parent?matrix(T,g.parent):new T.Matrix4(),pq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m));g.position.copy(new T.Vector3(...p.posicao).applyMatrix4(m.clone().invert()));g.quaternion.copy(pq.invert().multiply(new T.Quaternion(...p.quaternion)).normalize());g.updateMatrixWorld(true);estado=s.estado;}
  return {lerEstado:()=>({estado,pose:world(T,g)}),amostrarPega,definirEstado,restaurar(){g.position.copy(pos);g.quaternion.copy(q);g.updateMatrixWorld(true);estado=estadoInicial;}};
 }
 function alojamentoThree({encaixe,livre,elevacao=[0,.16,0],validarTrajeto}={}){const T=three();ok(encaixe?.isObject3D&&livre?.isObject3D,'âncoras Three inválidas');const e=arr(elevacao,'elevação mundo',3);ok(Math.hypot(...e)>=.005,'elevação insuficiente');ok(validarTrajeto===undefined||typeof validarTrajeto==='function','validador inválido');return {amostrarEncaixe:()=>world(T,encaixe),amostrarLivre:()=>world(T,livre),amostrarElevacao:()=>[...e],...(validarTrajeto?{validarTrajeto}:{})};}
 K[NAME]=Object.freeze({planejar,amostrar,criar,pecaThree,alojamentoThree});
})(typeof window==='undefined'?globalThis:window);
