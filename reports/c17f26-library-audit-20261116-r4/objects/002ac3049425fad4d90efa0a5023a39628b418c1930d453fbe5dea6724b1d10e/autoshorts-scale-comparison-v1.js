/* M4-C74 — scale comparison, deterministic, no dependency on a specific channel. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object' && module.exports) module.exports=api;
  else if(root.K){api.install(root.K);} else throw Error('M4-C74: carregue K antes da extensão');
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const namespace='scaleComparisonV1', VERSION='1.0.0';
  const UNIT=Object.freeze({km:1000,m:1,cm:.01,mm:.001,'µm':1e-6,um:1e-6,nm:1e-9});
  const limit=(n,min,max,label)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)throw RangeError(`${label}: esperado número em [${min}, ${max}]`);return n;};
  const str=(s,label,max=64)=>{if(typeof s!=='string'||!s.trim()||s.length>max||/[<>&\x00-\x1f\x7f]/.test(s))throw TypeError(`${label}: texto inválido`);return s.trim();};
  const vec=(v,label)=>{if(!Array.isArray(v)||v.length!==3)throw TypeError(`${label}: vetor xyz`);return v.map((n,i)=>limit(n,-1e9,1e9,`${label}[${i}]`));};
  const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const smooth=x=>x*x*x*(x*(x*6-15)+10);
  const lerp=(a,b,p)=>a+(b-a)*p;
  const loglerp=(a,b,p)=>p===0?a:p===1?b:Math.exp(lerp(Math.log(a),Math.log(b),p));
  const number=n=>new Intl.NumberFormat('pt-BR',{maximumSignificantDigits:6,useGrouping:false}).format(n);
  function length(value){
    if(!value||!Object.hasOwn(UNIT,value.unit))throw TypeError('unidade: km, m, cm, mm, µm, um ou nm');
    const v=limit(value.value,1e-12,1e15,'comprimento'),m=v*UNIT[value.unit];
    limit(m,1e-15,1e12,'comprimento em metros');
    const u=value.unit==='um'?'µm':value.unit;
    return {meters:m,text:`${number(v)} ${u}`};
  }
  function item(o,i,mode){
    if(!o||typeof o!=='object')throw TypeError(`item ${i}`);
    const id=str(o.id,'id',40);if(!/^[A-Za-z][\w-]*$/.test(id))throw TypeError('id inválido');
    const label=str(o.label,'label',36), real=length(o.length);
    const min=vec(o.bounds?.min,'bounds.min'),max=vec(o.bounds?.max,'bounds.max');
    if(min.some((v,j)=>max[j]-v<1e-8))throw RangeError('bounds deve ter volume positivo');
    const a=vec(o.measure?.a,'measure.a'),b=vec(o.measure?.b,'measure.b');
    if([a,b].some(p=>p.some((v,j)=>v<min[j]-1e-9||v>max[j]+1e-9)))throw RangeError('medida fora de bounds');
    const modelLength=Math.hypot(...a.map((v,j)=>b[j]-v));limit(modelLength,1e-8,4e9,'medida do modelo');
    const magnification=limit(o.magnification??1,1e-6,1e6,'ampliação');
    if(mode==='production'&&magnification!==1)throw RangeError('produção: ampliação individual proibida; use escala comum ou detalhe separado');
    return {id,label,meters:real.meters,realText:real.text,min,max,a,b,modelLength,magnification,calibration:real.meters/modelLength};
  }
  function create(config){
    if(!config||typeof config!=='object')throw TypeError('config obrigatório');
    const mode=config.mode??'production';if(!['production','exploration'].includes(mode))throw TypeError('mode inválido');
    if(!Array.isArray(config.items)||config.items.length<1||config.items.length>8)throw RangeError('1 a 8 itens');
    const items=config.items.map((o,i)=>item(o,i,mode));
    if(new Set(items.map(o=>o.id)).size!==items.length)throw TypeError('ids repetidos');
    const referenceId=config.referenceId??items[0].id;
    const ref=items.find(o=>o.id===referenceId);if(!ref)throw TypeError('referência inexistente');
    const origin=vec(config.origin??[0,0,0],'origin');
    const gap=limit(config.gap??.22,0,100,'gap');
    const maxSpan=limit(config.maxSpan??8,.001,10000,'maxSpan');
    const minVisible=limit(config.minVisible??.04,1e-8,maxSpan,'minVisible');
    const times=config.keyframes;
    if(!Array.isArray(times)||times.length<2||times.length>128)throw RangeError('2 a 128 keyframes');
    const keyframes=times.map((k,i)=>{
      if(!k||typeof k!=='object')throw TypeError('keyframe inválido');
      const time=limit(k.time,0,86400,'time'), unitsPerMeter=limit(k.unitsPerMeter,1e-12,1e15,'unitsPerMeter');
      if(i&&time<=times[i-1].time)throw RangeError('tempos devem ser estritamente crescentes');
      return {time,unitsPerMeter};
    });
    if(items.some(o=>o.magnification!==1) && mode!=='exploration')throw Error('ampliação requer exploração');
    const data={mode,items,referenceId,origin,gap,maxSpan,minVisible,keyframes};
    const sample=time=>evaluate(data,time);
    // Width/height/depth are monotonic in the positive common factor within each interval.
    const endpoints=keyframes.map(k=>sample(k.time));
    if(mode==='production'&&endpoints.some(s=>s.warnings.some(w=>w.code==='STAGE_LIMIT')))throw RangeError('escala excede maxSpan em produção');
    const report=freeze({mode,referenceId,illustrative:items.some(o=>o.magnification!==1),
      calibration:'declared-local-segment',warnings:endpoints.flatMap(s=>s.warnings.map(w=>({...w,time:s.time})))});
    return Object.freeze({version:VERSION,config:freeze(data),sample,audit:()=>report});
  }
  function evaluate(c,time){
    limit(time,-1e9,1e9,'tempo absoluto');
    const keys=c.keyframes,t=clamp(time,keys[0].time,keys.at(-1).time);
    let i=0;while(i<keys.length-2&&t>keys[i+1].time)i++;
    const a=keys[i],b=keys[i+1],p=smooth(clamp((t-a.time)/(b.time-a.time),0,1));
    const unitsPerMeter=loglerp(a.unitsPerMeter,b.unitsPerMeter,p);
    const ref=c.items.find(o=>o.id===c.referenceId);
    const models=c.items.map(o=>{
      const scale=o.calibration*unitsPerMeter*o.magnification;
      const size=o.max.map((v,j)=>(v-o.min[j])*scale);
      if(!Number.isFinite(scale)||scale<=0||size.some(n=>!Number.isFinite(n)||n<=0))throw RangeError('geometria fora da faixa numérica');
      return {o,scale,size};
    });
    const total=models.reduce((n,m)=>n+m.size[0],0)+c.gap*(models.length-1);
    const height=Math.max(...models.map(m=>m.size[1])),depth=Math.max(...models.map(m=>m.size[2]));
    let left=c.origin[0]-total/2;
    const warnings=[];
    if(Math.max(total,height,depth)>c.maxSpan*(1+1e-12))warnings.push({code:'STAGE_LIMIT',message:'Palco maior que o limite declarado'});
    const items=models.map(({o,scale,size})=>{
      const position=[left-o.min[0]*scale,c.origin[1]-o.min[1]*scale,c.origin[2]-(o.min[2]+o.max[2])*scale/2];
      const world=p=>p.map((v,j)=>position[j]+v*scale);
      const measure={a:world(o.a),b:world(o.b)};
      const worldLength=Math.hypot(...measure.a.map((v,j)=>measure.b[j]-v));
      const expected=o.meters*unitsPerMeter*o.magnification;
      if(Math.abs(worldLength-expected)>expected*1e-7)throw RangeError(`${o.id}: precisão insuficiente; reduza origin ou faixa de escala`);
      const bounds={min:[left,c.origin[1],c.origin[2]-size[2]/2],max:[left+size[0],c.origin[1]+size[1],c.origin[2]+size[2]/2]};
      left+=size[0]+c.gap;
      if(expected<c.minVisible)warnings.push({code:'DETAIL_REQUIRED',id:o.id,message:'Pequeno no palco; use um plano de detalhe sinalizado'});
      const ratio=o.meters/ref.meters;
      const visualRatio=ratio*o.magnification/ref.magnification;
      return {id:o.id,label:o.label,realText:o.realText,meters:o.meters,scale,position,size,bounds,measure,ratio,visualRatio,magnification:o.magnification,
        caption:`${o.label}: ${o.realText}`,measureText:o.magnification===1?o.realText:`${o.realText} (ampl. ×${number(o.magnification)})`};
    });
    const illustrative=c.items.some(o=>o.magnification!==1);
    return {time:t,unitsPerMeter,referenceId:c.referenceId,illustrative,notice:illustrative?'ESCALA ILUSTRATIVA · AMPLIAÇÕES INDICADAS':items.length===1?'DETALHE · TAMANHO REAL INDICADO':'ESCALA COMUM · TAMANHOS REAIS INDICADOS',
      extent:{width:total,height,depth},items,warnings};
  }
  function bind(plan,roots,{scene}={}){
    if(!plan?.config||typeof plan.sample!=='function'||!scene)throw TypeError('plan, roots e scene obrigatórios');
    // Dedicated staging roots, direct children of identity world scene. Do not bind actor or animated mechanism root.
    const identity=(v,expected)=>v&&expected.every((n,i)=>Math.abs(v[['x','y','z','w'][i]]-n)<1e-10);
    if(!identity(scene.position,[0,0,0])||!identity(scene.scale,[1,1,1])||!identity(scene.quaternion,[0,0,0,1])||scene.parent)throw TypeError('scene deve ter transformação identidade e não ter pai');
    const seen=new Set();
    const bindings=plan.config.items.map(({id})=>{
      const value=Object.hasOwn(roots??{},id)?roots[id]:null,r=value?.g??value;
      if(!r?.isObject3D||r.parent!==scene||typeof r.position?.set!=='function'||typeof r.scale?.set!=='function'||r.matrixAutoUpdate===false)throw TypeError(`${id}: root 3D dedicado, filho direto da cena e matrixAutoUpdate ativo`);
      if(seen.has(r))throw TypeError('root compartilhado');seen.add(r);
      if(!identity(r.scale,[1,1,1])||!identity(r.quaternion,[0,0,0,1]))throw TypeError(`${id}: root inicial deve ter escala unitária e rotação identidade; ajuste os filhos`);
      return {id,r,original:[r.position.x,r.position.y,r.position.z]};
    });
    const rootsById=new Map(bindings.map(b=>[b.id,b]));
    function verify(){for(const {id,r} of bindings){if(r.parent!==scene||!identity(r.quaternion,[0,0,0,1])||r.matrixAutoUpdate===false)throw Error(`${id}: root alterado fora do contrato`);}if(scene.parent||!identity(scene.position,[0,0,0])||!identity(scene.scale,[1,1,1])||!identity(scene.quaternion,[0,0,0,1]))throw Error('scene alterada fora do contrato');}
    return Object.freeze({apply(time){verify();const s=plan.sample(time);for(const o of s.items){const {r}=rootsById.get(o.id);r.position.set(...o.position);r.scale.set(o.scale,o.scale,o.scale);r.updateMatrixWorld?.(true);}return s;},restore(){verify();for(const {r,original} of bindings){r.position.set(...original);r.scale.set(1,1,1);r.updateMatrixWorld?.(true);}}});
  }
  function nativeAnnotations(K,plan,options={}){
    if(typeof K?.medida!=='function'||typeof K?.rotulo!=='function')throw TypeError('K.medida e K.rotulo são obrigatórios');
    if(!plan?.config||typeof plan.sample!=='function')throw TypeError('plan inválido');
    const point=options.noticePoint??[480,260];
    if(!Array.isArray(point)||point.length!==2)throw TypeError('noticePoint: [x,y] em pixels');
    // Conservative default, not a guarantee of label geometry or platform-specific safe area.
    limit(point[0],180,800,'notice x');limit(point[1],160,1450,'notice y');
    const s=plan.sample(plan.config.keyframes[0].time);
    const notice=K.rotulo(s.illustrative?'ESCALA ILUSTRATIVA':s.items.length===1?'DETALHE':'ESCALA COMUM');
    const measures=new Map(s.items.map(o=>[o.id,K.medida()]));
    const labels=new Map(s.items.map(o=>[o.id,K.rotulo(o.label)]));
    const disclosures=new Map(s.items.filter(o=>o.magnification!==1).map(o=>[o.id,K.rotulo(`AMPL. ×${number(o.magnification)}`)]));
    const ref=s.items.find(o=>o.id===s.referenceId);
    const handles=[notice,...measures.values(),...labels.values(),...disclosures.values()];
    if(handles.some(h=>typeof h?.em!=='function'))throw Error('overlay nativo sem em()');
    const compareRatio=options.showRatios!==false;
    const offset=limit(options.labelOffset??.10,0,10,'labelOffset');
    return Object.freeze({draw(time){
      const frame=plan.sample(time),elapsed=Math.max(0, time-plan.config.keyframes[0].time);
      notice.em({tela:[...point]},elapsed);
      for(const o of frame.items){
        const center=[(o.bounds.min[0]+o.bounds.max[0])/2,o.bounds.max[1]+offset,o.bounds.max[2]];
        labels.get(o.id).em(center,elapsed);
        const ratioText=compareRatio&&o.id!==frame.referenceId?` · ×${number(o.ratio)} vs ${ref.label}`:'';
        measures.get(o.id).em(o.measure.a,o.measure.b,o.measureText+ratioText,elapsed);
        if(disclosures.has(o.id))disclosures.get(o.id).em([center[0],center[1]+offset+.08,center[2]],elapsed);
      }
      return frame;
    }});
  }
  function animateCamera(K,plan,time,from,to){
    if(typeof K?.plano!=='function')throw TypeError('K.plano indisponível');
    if(!plan?.config)throw TypeError('plan inválido');
    const shot=(s,name)=>{const pos=vec(s?.pos,`${name}.pos`),alvo=vec(s?.alvo,`${name}.alvo`);if(Math.hypot(...pos.map((n,i)=>n-alvo[i]))<1e-5)throw RangeError('câmera e alvo coincidentes');return {pos,alvo,...(s.fov===undefined?{}:{fov:limit(s.fov,10,100,'fov')})};};
    const keys=plan.config.keyframes;
    limit(time,-1e9,1e9,'tempo');const a=shot(from,'from'),b=shot(to,'to');
    K.plano(a,b,smooth(clamp((time-keys[0].time)/(keys.at(-1).time-keys[0].time),0,1)));
  }
  function install(K){if(!K||typeof K!=='object')throw TypeError('K inválido');if(Object.hasOwn(K,namespace)){if(K[namespace]===api)return api;throw Error(`namespace K.${namespace} já ocupado`);}Object.defineProperty(K,namespace,{value:api,enumerable:true,configurable:true,writable:false});return api;}
  const api=Object.freeze({version:VERSION,namespace,create,bind,nativeAnnotations,animateCamera,install});return api;
});
