/* E87 — perfis de atuação da savana sobre E79; não cria malhas. */
(function(host){'use strict';
const K=host.K||(host.K={}),NAME='MPCozyAnimaisSavanaV1';if(Object.hasOwn(K,NAME))throw Error('E87: namespace ocupado');
const ok=(v,m)=>{if(!v)throw Error('E87: '+m);},num=(v,a,b,n)=>{ok(typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,n+' inválido');return v;};
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const Q=()=>{const q=K.MPCozyQuadrupedesV1;ok(q?.planejar&&q?.amostrar,'E79 exigido');return q;};
const perfis=freeze({
 leao:{base:'gato',modos:['repouso','passo','trote'],altura:[.25,1.6],cauda:1.35,orelhas:.75,marchas:{passo:{duty:.68,fases:[0,.5,.78,.28],periodo:1.12,velocidade:.52,elevar:.09},trote:{duty:.55,fases:[0,.5,.5,0],periodo:.78,velocidade:.85,elevar:.13}}},
 elefante:{base:'vaca',modos:['repouso','passo'],altura:[.5,3.8],cauda:.6,orelhas:2.1,marchas:{passo:{duty:.81,fases:[0,.5,.75,.25],periodo:1.85,velocidade:.62,elevar:.045}}},
 girafa:{base:'cavalo',modos:['repouso','passo'],altura:[.6,3.8],cauda:.8,orelhas:1.1,marchas:{passo:{duty:.66,fases:[0,.5,.10,.60],periodo:1.7,velocidade:.75,elevar:.075}}},
 zebra:{base:'cavalo',modos:['repouso','passo','trote'],altura:[.35,2.1],cauda:1.25,orelhas:1.3,marchas:{passo:{duty:.65,fases:[0,.5,.76,.26],periodo:1.30,velocidade:.65,elevar:.10},trote:{duty:.53,fases:[0,.5,.5,0],periodo:.76,velocidade:1.05,elevar:.15}}}
});
function perfil(e){ok(Object.hasOwn(perfis,e),'espécie desconhecida');return perfis[e];}
const V=v=>{ok(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),'vetor inválido');return [...v];};
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]);
const ry=(v,y)=>[v[0]*Math.cos(y)+v[2]*Math.sin(y),v[1],-v[0]*Math.sin(y)+v[2]*Math.cos(y)];
const rx=(v,x)=>[v[0],v[1]*Math.cos(x)-v[2]*Math.sin(x),v[1]*Math.sin(x)+v[2]*Math.cos(x)];
const dist=(a,b)=>Math.hypot(...sub(a,b));
// Ângulos ABSOLUTOS no plano YZ em relação ao eixo vertical da cadeia.
function cadeia(origem,comprimentos,angulos,sinal){const pts=[V(origem)];for(let i=0;i<comprimentos.length;i++){const l=comprimentos[i],a=angulos[i];pts.push(add(pts.at(-1),[0,sinal*l*Math.cos(a),l*Math.sin(a)]));}return pts;}
function calibrar(r,h,nome,min,max,sinal){ok(r,'rig.'+nome+' obrigatório');const origem=V(r.origem);ok(Array.isArray(r.comprimentos)&&r.comprimentos.length>=min&&r.comprimentos.length<=max,'número de segmentos '+nome);const comprimentos=r.comprimentos.map(v=>num(v,.01,h*2,'comprimento'));ok(Array.isArray(r.angulos)&&r.angulos.length===comprimentos.length,'ângulos '+nome);const angulos=r.angulos.map(v=>num(v,-.9,.9,'ângulo neutro'));const amplitude=num(r.amplitude??.12,0,.25,'amplitude '+nome);ok(angulos.every(a=>Math.abs(a)+amplitude<=1.1),'limite angular '+nome);return {origem,comprimentos,angulos,amplitude,sinal};}
function planejar(p={}){const especie=p.especie??'leao',pr=perfil(especie),modo=p.modo??'repouso';ok(pr.modos.includes(modo),'modo incompatível');const h=num(p.rig?.alturaCorpo,...pr.altura,'alturaCorpo');const m=pr.marchas[modo];const base=Q().planejar({...p,especie:pr.base,modo:m?modo:'repouso',respiracao:p.respiracao??h*.009,...(m?{velocidade:p.velocidade??m.velocidade,periodo:p.periodo??m.periodo,levantar:p.levantar??h*m.elevar}:{})});
let pescoco=null,tromba=null;
if(especie==='girafa'){pescoco=calibrar(p.rig.pescoco,h,'pescoco',2,6,1);const pts=cadeia(pescoco.origem,pescoco.comprimentos,pescoco.angulos,1);ok(dist(pts.at(-1),base.cabeca)<1e-6,'pivô de cabeça deve coincidir com fim neutro do pescoço');}else ok(p.rig.pescoco===undefined,'pescoço segmentado só para girafa');
if(especie==='elefante')tromba=calibrar(p.rig.tromba,h,'tromba',3,12,-1);else ok(p.rig.tromba===undefined,'tromba só para elefante');
return freeze({especie,modo,base:m?freeze({...base,duty:m.duty,fases:[...m.fases]}):base,pescoco,tromba,duracao:base.duracao});}
function amostrar(p,t,reacao=null,intensidade=1){num(intensidade,0,1,'intensidade');const pr=perfil(p.especie),f=Q().amostrar(p.base,t,reacao,intensidade);const fase=f.tempo*2*Math.PI/(p.base.periodo||1), at=reacao?.pesoAtencao??0;
if(p.pescoco){const r=p.pescoco,a=r.angulos.map((v,i)=>v+r.amplitude*intensidade*(.45*Math.sin(f.tempo*1.8-i*.55)+.55*at)*(i+1)/r.angulos.length);const pts=cadeia(add(f.corpo,r.origem),r.comprimentos,a,1);f.pescoco={pontos:pts,angulos:a};f.cabeca.pivo=[...pts.at(-1)];}
if(p.tromba){const r=p.tromba,a=r.angulos.map((v,i)=>v+r.amplitude*intensidade*(.7*Math.sin(f.tempo*2.4-i*.5)+.3*at)*(i+1)/r.angulos.length);const local=cadeia(r.origem,r.comprimentos,a,-1);const pts=local.map(v=>add(f.cabeca.pivo,ry(rx(v,f.cabeca.pitch),f.cabeca.yaw)));ok(pts.every(v=>v[1]>=0),'tromba abaixo do plano de apoio');f.tromba={pontos:pts,angulos:a};}
f.cauda*=pr.cauda;f.orelhas=f.orelhas*pr.orelhas+(p.especie==='elefante'?.16:.025)*intensidade*Math.sin(f.tempo*(p.especie==='elefante'?2.2:3.2));if(!p.tromba&&p.modo!=='repouso')f.cabeca.pitch+=.012*Math.sin(fase);
return {...f,especie:p.especie,modo:p.modo,apoios:Object.values(f.pernas).filter(l=>l.apoio).length};}
function criar({ator,parametros={}}={}){const p=planejar(parametros);for(const k of ['validarPose','aplicarPose','restaurarPose'])ok(typeof ator?.[k]==='function','ator exige '+k);const valid=f=>{const v=ator.validarPose(f,f.tempo);ok(v===true||v?.ok===true,'pose rejeitada pelo rig');return f;};const frame=(t,r=null,i=1)=>amostrar(p,t,r,i);for(let j=0,n=Math.ceil(p.duracao*48);j<=n;j++)valid(frame(p.duracao*j/n));function write(f){valid(f);try{ator.aplicarPose(f.tempo,f);}catch(e){try{ator.restaurarPose();}catch(r){throw new AggregateError([e,r],'E87: falha na restauração');}throw e;}return f;}
const ctl={plano:p,duracao:p.duracao,amostrar:t=>frame(t),aplicar:t=>write(frame(t)),atualizar:t=>write(frame(t)),restaurar:()=>ator.restaurarPose(),capacidades:freeze([...perfil(p.especie).modos,...(p.tromba?['tromba']:[]),...(p.pescoco?['pescoco']:[]),...(p.modo==='repouso'?['reacao_D78']:[])]),limites:freeze({terreno:'plano',duracao:[.25,120]}),preCondicoes:freeze(['rig calibrado','trajeto livre','apoios no plano local']),resultado:freeze({deslocamento:p.base.velocidade*p.duracao})};
if(p.modo==='repouso'){ctl.validarReacao=(r,t)=>{try{valid(frame(t,r));return true;}catch{return false;}};ctl.aplicarReacao=(t,r,op={})=>write(frame(t,r,op.intensidade??1));ctl.restaurarReacao=ctl.restaurar;ctl.amostrarCabeca=(t,r,offset)=>{const f=frame(t,r),v=add(f.cabeca.pivo,ry(rx(V(offset),f.cabeca.pitch),f.cabeca.yaw));return add(f.raiz.posicao,ry(v,f.raiz.yaw));};}return Object.freeze(ctl);}
K[NAME]=Object.freeze({perfis,perfil,planejar,amostrar,criar});})(typeof window==='undefined'?globalThis:window);
