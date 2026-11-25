/* M4-C75 — deterministic didactic fault / correction director. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else if(root.K)api.install(root.K);else throw Error('M4-C75: carregue K primeiro');})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 const namespace='failureSolutionV1',VERSION='1.0.0';
 const KINDS=Object.freeze(['normal','fault','diagnosis','repair','verification']);
 const COLORS=Object.freeze({normal:'azul',fault:'vermelho',diagnosis:'vermelho',repair:'azul',verification:'azul'});
 const AXES=['x','y','z'], PROPS=['position','rotation','scale'];
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const obj=(o,n)=>{if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError(`${n}: objeto obrigatório`);return o;};
 const num=(n,min,max,k)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw RangeError(`${k}: número em [${min},${max}]`);return n;};
 const str=(s,k,max)=>{if(typeof s!=='string'||!s.trim()||s.length>max||/[<>&\x00-\x1f\x7f]/.test(s))throw TypeError(`${k}: texto inválido`);return s.trim();};
 const id=(s)=>{s=str(s,'id',48);if(!/^[A-Za-z][A-Za-z0-9_-]*$/.test(s)||['constructor','prototype','__proto__'].includes(s))throw TypeError('id inválido');return s;};
 const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
 const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>x*x*x*(x*(6*x-15)+10);
 const lerp=(a,b,p)=>p===0?a:p===1?b:a+(b-a)*p;
 const plans=new WeakSet();
 function create(input){
  obj(input,'config');const mode=input.mode??'production';if(!['production','exploration'].includes(mode))throw TypeError('mode inválido');
  if(!Array.isArray(input.tracks)||input.tracks.length<1||input.tracks.length>64)throw RangeError('1 a 64 tracks');
  const tracks=input.tracks.map(t=>{obj(t,'track');const key=id(t.id),min=num(t.min??0,-1e9,1e9,'min'),max=num(t.max??1,-1e9,1e9,'max');if(min>=max)throw RangeError('min deve ser menor que max');return {id:key,min,max,initial:num(t.initial,min,max,'initial')};});
  const map=new Map(tracks.map(t=>[t.id,t]));if(map.size!==tracks.length)throw Error('tracks duplicadas');
  if(!Array.isArray(input.phases)||input.phases.length<1||input.phases.length>128)throw RangeError('1 a 128 fases');
  let start=0,prev=Object.fromEntries(tracks.map(t=>[t.id,t.initial]));const used=new Set();
  const phases=input.phases.map(p=>{
   obj(p,'phase');const key=id(p.id);if(used.has(key))throw Error('fase duplicada');used.add(key);
   if(!KINDS.includes(p.kind))throw TypeError('kind inválido');const end=num(p.end,0,86400,'end');if(end<=start)throw RangeError('end deve aumentar');
   const duration=end-start,transition=num(p.transition??0,0,duration,'transition'); const delay=num(p.delay??0,0,duration-transition,'delay');
   const curve=p.curve??'smooth';if(!['smooth','linear'].includes(curve)||mode==='production'&&curve!=='smooth')throw Error('produção requer curva smooth');
   const verified=p.verified??false;if(typeof verified!=='boolean'||verified&&p.kind!=='verification')throw TypeError('verified somente na fase verification');const color=verified?'verde':COLORS[p.kind];
   const label=str(p.label,'label',36),detail=p.detail===undefined?'':str(p.detail,'detail',64);
   const targets=obj(p.targets??{},'targets'),to={...prev};for(const [k,v] of Object.entries(targets)){const tr=map.get(k);if(!tr)throw Error(`track desconhecida: ${k}`);to[k]=num(v,tr.min,tr.max,k);}
   const changing=tracks.some(t=>prev[t.id]!==to[t.id]);if(changing&&transition===0&&mode==='production')throw Error('produção exige duração de transição para mudanças');
   const result={id:key,kind:p.kind,label,detail,verified,color,start,end,duration,delay,transition,curve,from:prev,to};start=end;prev=to;return result;
  });
  const duration=start;const config=freeze({mode,tracks,phases,duration});
  const plan=Object.freeze({config,sample(time){
   num(time,-1e9,1e9,'time');const t=Math.max(0,Math.min(duration,time));const phase=phases.find(p=>t<p.end)??phases.at(-1);const elapsed=t-phase.start;
   const raw=phase.transition===0?(elapsed>=phase.delay?1:0):clamp((elapsed-phase.delay)/phase.transition);
   const progress=phase.curve==='smooth'?ease(raw):raw;const values=Object.fromEntries(tracks.map(tr=>[tr.id,lerp(phase.from[tr.id],phase.to[tr.id],progress)]));
   return {time:t,phaseId:phase.id,kind:phase.kind,label:phase.label,detail:phase.detail,color:phase.color,verified:phase.verified,elapsed,phaseProgress:clamp(elapsed/phase.duration),transitionProgress:raw,easedProgress:progress,values};
  }});plans.add(plan);return plan;
 }
 function check(plan){if(!plans.has(plan))throw TypeError('plan inválido; use create');}
 /* Bind only explicitly owned local axes; preserve other controllers' axes. No geometry searches. */
 function bind(plan,bindings){
  check(plan);if(!Array.isArray(bindings)||!bindings.length||bindings.length>256)throw RangeError('1 a 256 bindings');
  const tracks=new Map(plan.config.tracks.map(t=>[t.id,t]));const owned=new WeakMap();
  const entries=bindings.map(b=>{
   obj(b,'binding');const tr=tracks.get(b.track);if(!tr)throw Error('track desconhecida');const root=b.object?.g??b.object;
   if(!root?.isObject3D||!PROPS.includes(b.property)||!AXES.includes(b.axis))throw TypeError('Object3D/property/axis inválido');
   const dest=root[b.property],base=num(dest?.[b.axis],-1e9,1e9,'base');if(b.property==='scale'&&base<=0)throw RangeError('scale base positiva obrigatória');
   const key=b.property+'.'+b.axis;const set=owned.get(root)??new Set();if(set.has(key))throw Error('eixo controlado duas vezes');set.add(key);owned.set(root,set);
   const range=b.range;if(!Array.isArray(range)||range.length!==2)throw TypeError('range: [min,max]');
   const low=b.property==='scale'?1e-5:-1e6, high=1e6;const a=num(range[0],low,high,'range[0]'),z=num(range[1],low,high,'range[1]');
   const convert=v=>{const r=lerp(a,z,(v-tr.min)/(tr.max-tr.min));return b.property==='scale'?base*r:base+r;};
   return {root,dest,axis:b.axis,base,tr,convert};
  });
  const roots=[...new Set(entries.map(e=>e.root))];
  const update=()=>roots.forEach(r=>r.updateWorldMatrix?.(true,true));
  return Object.freeze({apply(time){const s=plan.sample(time);const values=entries.map(e=>e.convert(s.values[e.tr.id]));entries.forEach((e,i)=>{e.dest[e.axis]=values[i];});update();return s;},restore(){entries.forEach(e=>{e.dest[e.axis]=e.base;});update();}});
 }
 function nativeAnnotations(K,plan,opts={}){
  check(plan);if(typeof K?.etiqueta!=='function')throw TypeError('K.etiqueta indisponível');obj(opts,'options');
  const point=(p,n)=>{if(!Array.isArray(p)||p.length!==2)throw TypeError(`${n}: [x,y]`);return [num(p[0],180,800,`${n}.x`),num(p[1],150,1450,`${n}.y`)];};
  const pos=point(opts.statusPoint??[480,245],'statusPoint'),detail=point(opts.detailPoint??[480,1320],'detailPoint');if(Math.abs(pos[1]-detail[1])<180)throw RangeError('separe status e detalhe em y por 180 px');
  const showDetail=opts.showDetail??true;if(typeof showDetail!=='boolean')throw TypeError('showDetail booleano');
  if(plan.config.phases.some(p=>p.label.length>25||showDetail&&p.detail.length>25))throw RangeError('overlay nativo: até 25 caracteres por etiqueta; reduza o texto ou oculte o detalhe');
  const labels=new Map(plan.config.phases.map(p=>[p.id,{main:K.etiqueta(p.label,p.color),detail:showDetail&&p.detail?K.etiqueta(p.detail,'azul'):null}]));
  if([...labels.values()].some(l=>typeof l.main?.em!=='function'||l.detail&&typeof l.detail.em!=='function'))throw Error('overlay inválido');
  return Object.freeze({draw(time){const s=plan.sample(time),l=labels.get(s.phaseId);l.main.em({tela:[...pos]},s.elapsed);if(l.detail)l.detail.em({tela:[...detail]},s.elapsed);return s;}});
 }
 function install(K){obj(K,'K');if(own(K,namespace)){if(K[namespace]===api)return api;throw Error(`namespace K.${namespace} ocupado`);}Object.defineProperty(K,namespace,{value:api,enumerable:true,configurable:true,writable:false});return api;}
 const api=Object.freeze({namespace,VERSION,KINDS,create,bind,nativeAnnotations,install});return api;
});
