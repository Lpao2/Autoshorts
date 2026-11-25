/* D73 — deterministic planar writing; no assets created on load. */
(function(host){'use strict';
 const K=host.K||(host.K={}),NAME='MPCozyEscreverSuperficiesV1';
 const ok=(b,m)=>{if(!b)throw Error('D73: '+m);};ok(!Object.prototype.hasOwnProperty.call(K,NAME),'namespace ocupado');
 const num=(x,n)=>{ok(typeof x==='number'&&Number.isFinite(x),n+' inválido');return x;};
 const range=(x,a,b,n)=>{num(x,n);ok(x>=a&&x<=b,n+' fora dos limites');return x;};
 const vec=(x,l,n)=>{ok(Array.isArray(x)&&x.length===l&&x.every(Number.isFinite),n+' inválido');return [...x];};
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=v=>Math.hypot(...v),mix=(a,b,u)=>add(a,mul(sub(b,a),u));
 const norm=v=>{const l=len(v);ok(l>1e-8&&Number.isFinite(l),'norma inválida');return mul(v,1/l);};
 const rot=(q,v)=>{const a=q.slice(0,3),c=mul(cross(a,v),2);return add(v,add(mul(c,q[3]),cross(a,c)));};
 const pose=x=>{ok(x,'pose ausente');return {posicao:vec(x.posicao,3,'posição'),quaternion:norm(vec(x.quaternion,4,'quaternion'))};};
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*x*(10-15*x+6*x*x);};
 function blend(a,b,u){let q=b.quaternion,d=dot(a.quaternion,q);if(d<0){q=mul(q,-1);d=-d;}d=clamp(d);let r;if(d>.9995)r=norm(mix(a.quaternion,q,u));else{const h=Math.acos(d);r=norm(add(mul(a.quaternion,Math.sin((1-u)*h)/Math.sin(h)),mul(q,Math.sin(u*h)/Math.sin(h))));}return {posicao:mix(a.posicao,b.posicao,u),quaternion:r};}
 const shift=(p,v)=>({...p,posicao:add(p.posicao,v)}),freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;},methods=(o,ks)=>ks.forEach(k=>ok(o&&typeof o[k]==='function','contrato exige '+k+'()')),accepted=r=>r===true||r?.ok===true;
 function planejar(p={}){
  const tipo=p.tipo??'quadro',mao=p.mao??'direita';ok(['quadro','papel','prancheta'].includes(tipo),'tipo inválido');ok(['direita','esquerda'].includes(mao),'mão inválida');
  const duracao=range(p.duracao??12,4,120,'duração'),largura=range(p.largura??.6,.05,3,'largura'),altura=range(p.altura??.4,.05,3,'altura'),folga=range(p.folga??.025,.005,.15,'folga'),elevacao=range(p.elevacao??.10,.02,.5,'elevação'),espessura=range(p.espessura??.003,.0005,.02,'espessura'),afastamentoMao=range(p.afastamentoMao??.05,.005,.3,'afastamentoMao');ok(espessura<Math.min(largura,altura),'espessura excede superfície');
  const ponta=vec(p.ponta??[0,0,0],3,'ponta'),cor=p.cor??'#334c54';ok(typeof cor==='string'&&/^#[0-9a-f]{6}$/i.test(cor),'cor inválida');
  const raw=p.tracos;ok(Array.isArray(raw)&&raw.length>=1&&raw.length<=24,'1–24 traços exigidos');let total=0;
  const tracos=raw.map((stroke,i)=>{ok(Array.isArray(stroke)&&stroke.length>=2&&stroke.length<=100,'traço '+i+' exige 2–100 pontos');const pts=stroke.map(v=>{const q=vec(v,2,'ponto');ok(Math.abs(q[0])<=largura/2-espessura/2&&Math.abs(q[1])<=altura/2-espessura/2,'ponto fora da superfície');return q;});const segmentos=pts.slice(1).map((v,j)=>{const d=len(sub(v,pts[j]));ok(d>1e-6,'segmento degenerado');return d;});const comprimento=segmentos.reduce((a,b)=>a+b,0);total+=pts.length;return {pts,segmentos,comprimento};});ok(total<=300,'máximo de 300 pontos');
  const fases=[];let cursor=0;function push(fase,peso,indice=-1){const inicio=cursor;cursor+=peso;fases.push({fase,inicio,fim:cursor,indice});}
  push('aproximar',.07);push('pegar',.06);push('elevar',.06);push('transportar',.09);
  const sum=tracos.reduce((s,x)=>s+x.comprimento,0);tracos.forEach((s,i)=>{push('baixar',.08/tracos.length,i);push('escrever',.36*s.comprimento/sum,i);push('levantar',.08/tracos.length,i);if(i<tracos.length-1)push('mover',.06/(tracos.length-1),i);});
  push('retornar',.08);push('apoiar',.06);push('soltar',.05);push('recuperar',.06);
  fases.forEach(f=>{f.inicio=f.inicio/cursor*duracao;f.fim=f.fim/cursor*duracao;ok(f.fim-f.inicio>=.025,'fase curta demais; aumente duração ou simplifique traços');if(f.fase==='escrever')ok(f.fim-f.inicio>=tracos[f.indice].segmentos.length*.025,'traço complexo demais para duração');});fases.at(-1).fim=duracao;
  return freeze({tipo,mao,duracao,largura,altura,folga,elevacao,espessura,cor,ponta,afastamentoMao,tracos,fases});
 }
 function parcial(s,u){if(u<=0)return {ponto:[...s.pts[0]],linha:[]};if(u>=1)return {ponto:[...s.pts.at(-1)],linha:s.pts.map(v=>[...v])};let d=u*s.comprimento,i=0;while(i<s.segmentos.length-1&&d>=s.segmentos[i])d-=s.segmentos[i++];const q=mix(s.pts[i],s.pts[i+1],ease(d/s.segmentos[i]));return {ponto:q,linha:[...s.pts.slice(0,i+1).map(v=>[...v]),q]};}
 function amostrar(p,t){num(t,'tempo');const tempo=Math.max(0,Math.min(p.duracao,t)),f=p.fases.find(x=>tempo<x.fim)||p.fases.at(-1),u=clamp((tempo-f.inicio)/(f.fim-f.inicio)),e=ease(u),i=f.indice,s=p.tracos[i];let ponto=null,altura=null;
  if(s){const ini=s.pts[0],fim=s.pts.at(-1);if(f.fase==='baixar'){ponto=ini;altura=p.folga*(1-e);}if(f.fase==='escrever'){ponto=parcial(s,u).ponto;altura=0;}if(f.fase==='levantar'){ponto=fim;altura=p.folga*e;}if(f.fase==='mover'){ponto=mix(fim,p.tracos[i+1].pts[0],e);altura=p.folga;}}
  const tinta=[];for(const w of p.fases.filter(x=>x.fase==='escrever')){if(tempo>=w.fim)tinta.push(p.tracos[w.indice].pts.map(v=>[...v]));else if(tempo>w.inicio){const part=parcial(p.tracos[w.indice],(tempo-w.inicio)/(w.fim-w.inicio));if(part.linha.length>1)tinta.push(part.linha);}}
  return {tempo,fase:f.fase,indice:i,u,e,ponto:ponto&&[...ponto],altura,tinta,escrevendo:f.fase==='escrever'};
 }
 function criar({ator,objetos={},ancoras={},parametros={}}={}){
  const p=planejar(parametros),inst=objetos.instrumento,sup=objetos.superficie,ink=objetos.tinta;methods(ator,['repousoMao','validarMao','aplicarMaos','restaurarMaos']);methods(inst,['lerEstado','amostrarPega','definirEstado','restaurar']);methods(sup,['amostrarPlano','amostrarApoio','validarTrajeto']);methods(ink,['definirTracos','restaurar']);
  const acting=['validarInspecao','aplicarInspecao','restaurarInspecao'];const has=acting.some(k=>typeof ator[k]==='function');if(has)methods(ator,acting);
  const id=ancoras[p.mao]??p.mao;ok(typeof id==='string'&&id.length>0,'id pega inválido');
  const inicial=inst.lerEstado(),apoio0=pose(sup.amostrarApoio(0));ok(inicial?.estado==='livre','instrumento deve iniciar livre');const initpose=pose(inicial.pose);ok(len(sub(initpose.posicao,apoio0.posicao))<1e-6&&Math.abs(dot(initpose.quaternion,apoio0.quaternion))>1-1e-6,'instrumento fora do apoio inicial');
  function frame(t){const s=amostrar(p,t),x=s.tempo,base=pose(sup.amostrarPlano(x)),apoio=pose(sup.amostrarApoio(x)),alto=shift(apoio,[0,p.elevacao,0]);
   const at=(xy,z)=>{const tip=add(base.posicao,rot(base.quaternion,[...xy,z]));return {posicao:sub(tip,rot(base.quaternion,p.ponta)),quaternion:[...base.quaternion]};};
   const first=at(p.tracos[0].pts[0],p.folga),last=at(p.tracos.at(-1).pts.at(-1),p.folga);let ip=apoio;const {fase,e}=s;
   if(fase==='elevar')ip=blend(apoio,alto,e);if(fase==='transportar')ip=blend(alto,first,e);if(s.ponto)ip=at(s.ponto,s.altura);if(fase==='retornar')ip=blend(last,alto,e);if(fase==='apoiar')ip=blend(alto,apoio,e);
   const grip=pose(inst.amostrarPega(id,ip,x)),off=shift(grip,rot(grip.quaternion,[0,0,p.afastamentoMao])),rest=pose(ator.repousoMao(p.mao,x));const contato=!['aproximar','pegar','soltar','recuperar'].includes(fase)||(fase==='soltar'&&s.u===0);let hand=grip;if(fase==='aproximar')hand=blend(rest,off,e);if(fase==='pegar')hand=blend(off,grip,e);if(fase==='soltar')hand=blend(grip,off,e);if(fase==='recuperar')hand=blend(off,rest,e);
   const tip=add(ip.posicao,rot(ip.quaternion,p.ponta)),pesoOlhar=fase==='aproximar'?e:fase==='recuperar'?1-e:1;
   return {...s,instrumento:ip,pontaMundo:tip,planoMundo:base,targets:{[p.mao]:{...hand,peso:1,contato,pega:id}},estado:contato&&fase!=='soltar'?'em_mao':'livre',alvo:tip,pesoOlhar,pesoExpressao:pesoOlhar,expressao:'concentracao',inclinacao:0,cor:p.cor,espessura:p.espessura};
  }
  function validar(f){ok(accepted(ator.validarMao(p.mao,f.targets[p.mao],f.tempo)),'mão rejeitada em '+f.tempo.toFixed(3)+'s');if(has)ok(accepted(ator.validarInspecao(f,f.tempo)),'atuação rejeitada');ok(accepted(sup.validarTrajeto(f,f.tempo)),'trajeto rejeitado em '+f.tempo.toFixed(3)+'s');}
  for(const f of p.fases){const samples=Math.max(12,Math.ceil((f.fim-f.inicio)*24));for(let i=0;i<=samples;i++)validar(frame(f.inicio+(f.fim-f.inicio)*i/samples));if(f.fase==='escrever'){let acc=0;const st=p.tracos[f.indice];for(const d of st.segmentos){acc+=d;validar(frame(f.inicio+(f.fim-f.inicio)*acc/st.comprimento));}}}
  function restaurar(){const errors=[];for(const fn of [()=>ator.restaurarMaos(),()=>inst.restaurar(),()=>ink.restaurar(),...(has?[()=>ator.restaurarInspecao()]:[])])try{fn();}catch(e){errors.push(e);}if(errors.length)throw new AggregateError(errors,'D73: falha de restauração');}
  function aplicar(t,op={}){const f=frame(t),intensidade=range(op.intensidade??1,0,1,'intensidade');validar(f);try{inst.definirEstado({estado:f.estado,pose:f.instrumento});if(has)ator.aplicarInspecao(f.tempo,f,{intensidade});ator.aplicarMaos(f.tempo,f.targets,{fase:f.fase,intensidade,alvo:f.alvo,escrevendo:f.escrevendo});ink.definirTracos(f.tinta,{cor:p.cor,espessura:p.espessura});}catch(e){try{restaurar();}catch(r){throw new AggregateError([e,r],'D73: falha de aplicação e restauração');}throw e;}return f;}
  return Object.freeze({plano:p,duracao:p.duracao,amostrar:frame,aplicar,atualizar:aplicar,restaurar,limites:freeze({duracao:[4,120],tracos:[1,24],pontos:300}),preCondicoes:freeze(['instrumento livre e apoiado','ponta e pega calibradas','superfície plana','trajeto validado externamente','adaptadores determinísticos']),resultado:freeze({estadoFinal:'livre',tracos:p.tracos.length}),capacidades:freeze(['escrita_vetorial','multiplos_tracos','ponta_sincronizada','tempo_absoluto','olhar_opcional'])});
 }
 function instrumentoThree(op){ok(typeof K.MPCozyEncaixarPecasV1?.pecaThree==='function','carregue D68 para instrumentoThree');return K.MPCozyEncaixarPecasV1.pecaThree({...op,estadoInicial:'livre'});}
 function superficieThree({plano,apoio,validarTrajeto}={}){const T=host.THREE;ok(T&&String(T.REVISION)==='160'&&plano?.isObject3D&&apoio?.isObject3D,'Three.js r160 e âncoras exigidos');ok(typeof validarTrajeto==='function','validador obrigatório');function world(o){o.updateWorldMatrix(true,false);const m=o.matrixWorld.elements,a=[m[0],m[1],m[2]],b=[m[4],m[5],m[6]],c=[m[8],m[9],m[10]];ok(o.matrixWorld.determinant()>0&&[a,b,c].every(v=>Math.abs(len(v)-1)<1e-6)&&Math.abs(dot(a,b))+Math.abs(dot(a,c))+Math.abs(dot(b,c))<1e-6,'âncoras devem ter escala unitária sem cisalhamento');return {posicao:o.getWorldPosition(new T.Vector3()).toArray(),quaternion:o.getWorldQuaternion(new T.Quaternion()).toArray()};}return {amostrarPlano:()=>world(plano),amostrarApoio:()=>world(apoio),validarTrajeto};}
 // Fixed mesh pool; no accumulating strokes, shaders or frame-dependent geometry creation.
 function tintaThree({plano,maxSegmentos=300}={}){const T=host.THREE;ok(T&&String(T.REVISION)==='160'&&plano?.isObject3D,'Three.js r160 e plano exigidos');range(maxSegmentos,1,300,'maxSegmentos');ok(Number.isInteger(maxSegmentos),'maxSegmentos inteiro exigido');const g=new T.Group();plano.add(g);const geo=new T.PlaneGeometry(1,1),mat=new T.MeshBasicMaterial({color:0x334c54,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});const pool=Array.from({length:maxSegmentos},()=>{const m=new T.Mesh(geo,mat);m.visible=false;g.add(m);return m;});let disposed=false;
  function restaurar(){pool.forEach(m=>{m.visible=false;});}
  function definirTracos(lines,{cor,espessura}){ok(!disposed,'tinta descartada');const segments=[];for(const l of lines)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],d=len(sub(b,a));if(d>1e-9)segments.push({a,b,d});}ok(segments.length<=pool.length,'capacidade de tinta excedida');mat.color.set(cor);pool.forEach((m,i)=>{const s=segments[i];m.visible=!!s;if(!s)return;const {a,b,d}=s;m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,.0005);m.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);m.scale.set(d+espessura*.35,espessura,1);});}
  function descartar(){if(disposed)return;disposed=true;g.removeFromParent();geo.dispose();mat.dispose();}
  return {g,definirTracos,restaurar,descartar};
 }
 K[NAME]=Object.freeze({planejar,amostrar,criar,instrumentoThree,superficieThree,tintaThree});
})(typeof window!=='undefined'?window:globalThis);
