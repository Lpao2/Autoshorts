/* D61 — puxar carga rígida andando para trás; usa D60 sem modificar o núcleo. */
(function(factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else{if(typeof K==='undefined'||!K||K.MPCozyPuxarV1)throw Error('K ausente ou D61 duplicado');K.MPCozyPuxarV1=factory();}})(function(){'use strict';
const VERSION='1.0.0',EPS=1e-7,PERFIS=Object.freeze({leve:Object.freeze({marcha:'decidida',esforco:.25}),moderado:Object.freeze({marcha:'natural',esforco:.55}),pesado:Object.freeze({marcha:'cautelosa',esforco:.85})});
function dep(K){const D=K?.MPCozyEmpurrarV1;if(D?.VERSION!=='1.0.0'||['compilar','posicionamento','amostrar','criar'].some(k=>typeof D[k]!=='function'))throw Error('D60 v1 obrigatório');return D;}
function vec(v,n,k){if(!Array.isArray(v)||v.length!==k||Array.from(v).some(x=>!Number.isFinite(x)))throw Error(n+' inválido');return v.slice();}
function compilar(s,K){const base=dep(K).compilar(s,K);return Object.freeze({...base,acao:'puxar',baseD60:base});}
function posicionamento(p,K){return dep(K).posicionamento(p.baseD60,K);}
function remap(r){const {empurrarValido,...rest}=r;const fase=r.fase==='empurrar'?'puxar':r.fase;return {...rest,fase,...(empurrarValido===undefined?{}:{puxarValido: fase==='puxar'&&empurrarValido&&r.deslocamentoConfirmado===true})};}
function amostrar(p,t,K){return Object.freeze(remap(dep(K).amostrar(p.baseD60,t)));}
function world(n,v){if(!n?.position?.clone||typeof n.localToWorld!=='function')throw Error('Object3D obrigatório');const a=n.localToWorld(n.position.clone().set(...v));return vec([a.x,a.y,a.z],'coordenada mundial',3);}
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function criar(actor,spec,opts){if(opts?.calibrado!==true||opts.rotaInspecionada!==true)throw Error('calibração e rotaInspecionada obrigatórias');const K=opts.modulos,D=dep(K),p=compilar(spec,K),root=actor?.g,carga=opts.carga,frente=vec(opts.frenteLocal,'frenteLocal',2);if(!root||!carga?.parent||!root.parent||typeof opts.driver?.restaurar!=='function')throw Error('ator, carga e driver vinculados obrigatórios');
 // O A08 planeja âncoras pelo vetor mundial, independentemente da orientação visual.
 // Restaurar antes de conferir marcadores evita depender da ordem dos quadros.
 opts.driver.restaurar();const o=world(root,[0,0,0]),w=world(root,[frente[0],0,frente[1]]),f=[w[0]-o[0],w[2]-o[2]],d=p.deslocamento,n=Math.hypot(...f),m=Math.hypot(...d);if(n<EPS||m<EPS||Math.abs(w[1]-o[1])>EPS||dot(f,d)/(n*m)>-Math.cos(Math.PI/18))throw Error('puxar exige deslocamento para trás');
 for(const offset of [spec.offsetE,spec.offsetD]){const h=world(carga,offset);if(dot(f,[h[0]-o[0],h[2]-o[2]])/n<=EPS)throw Error('marcadores de pegada devem ficar à frente do ator');}
 const tronco=opts.tronco?{...opts.tronco,eixo:vec(opts.tronco.eixo,'eixo tronco',3).map(x=>-x)}:opts.tronco;
 // D60 valida o eixo de locomoção; a frente visual permanece inalterada.
 const inner=D.criar(actor,spec,{...opts,frenteLocal:frente.map(x=>-x),tronco});
 return Object.freeze({plano:p,amostrar:t=>amostrar(p,t,K),atualizar:t=>remap(inner.atualizar(t)),restaurar:()=>inner.restaurar()});}
return Object.freeze({VERSION,PERFIS,compilar,posicionamento,amostrar,criar});});
