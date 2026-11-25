/* M4-A21 — diagnóstico de recortes, sem modificar a pose ou o controlador. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root.K&&root.THREE){if(root.K.cropGuardV1)throw Error('cropGuardV1 already registered');root.K.cropGuardV1=factory(root.K,root.THREE);}else throw Error('Load K and THREE first');})(typeof window!=='undefined'?window:globalThis,function(K,T){'use strict';
 const W=1080,H=1920,finite=Number.isFinite,own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),fail=m=>{throw new TypeError('cropGuardV1: '+m);};
 const profiles=Object.freeze({production:Object.freeze({safeRectPx:Object.freeze([90,160,900,1390]),marginPx:12,maxGap:1/30}),exploration:Object.freeze({safeRectPx:Object.freeze([36,72,1044,1790]),marginPx:4,maxGap:.1})});
 const sides=['left','top','right','bottom'],frame=[0,0,W,H],eps=1e-6;
 const obj=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
 const num=(v,n,lo,hi)=>{if(!finite(v)||v<lo||v>hi)fail(n+' out of range');return v;};
 function rect(r){if(!Array.isArray(r)||r.length!==4||!r.every(finite)||r[0]<0||r[1]<0||r[2]>W||r[3]>H||r[0]>=r[2]||r[1]>=r[3])fail('invalid safeRectPx');return r.slice();}
 function margins(b,r){return [b[0]-r[0],b[1]-r[1],r[2]-b[2],r[3]-b[3]];}
 function visibleArea(b){const area=(b[2]-b[0])*(b[3]-b[1]);if(!finite(area)||area<=eps)return null;return Math.max(0,Math.min(W,b[2])-Math.max(0,b[0]))*Math.max(0,Math.min(H,b[3])-Math.max(0,b[1]))/area;}
 function hidden(x){if(!x||x.visible===false)return true;if(x.isObject3D)for(let p=x.parent;p;p=p.parent)if(p.visible===false)return true;return false;}
 function createGuard(o){
  if(!obj(o,['mode','start','end','safeRectPx','marginPx','maxGap','targets']))fail('invalid options');const V=K?.verticalFramingV1;if(!V||typeof V.audit!=='function'||typeof V.capture!=='function')throw Error('Dependency: K.verticalFramingV1 (M4-A01)');
  const mode=o.mode??'production';if(!own(profiles,mode))fail('unknown mode');const p=profiles[mode],start=num(o.start??0,'start',0,150),end=num(o.end,'end',start+.001,150),maxGap=num(o.maxGap??p.maxGap,'maxGap',.001,1),safe=rect(o.safeRectPx??p.safeRectPx),margin=num(o.marginPx??p.marginPx,'marginPx',0,540);
  if(!Array.isArray(o.targets)||!o.targets.length||o.targets.length>64)fail('1–64 targets required');const ids=new Set();const targets=o.targets.map(a=>{if(!obj(a,['id','policy','reason','marginPx'])||typeof a.id!=='string'||!a.id.trim()||a.id.length>80||ids.has(a.id))fail('invalid target id');ids.add(a.id);const policy=a.policy??'safe';if(!['safe','frame'].includes(policy))fail('unknown policy');if(policy==='frame'&&(typeof a.reason!=='string'||!a.reason.trim()))fail('frame policy needs editorial reason');const r=(policy==='safe'?safe:frame).slice(),m=num(a.marginPx??margin,'target margin',0,540);if(2*m>=Math.min(r[2]-r[0],r[3]-r[1]))fail('margin consumes rectangle');return Object.freeze({id:a.id,policy,reason:a.reason??null,marginPx:m,rect:Object.freeze(r)});});
  if(!targets.some(a=>a.policy==='safe'))fail('at least one safe target required');const token=new WeakSet();
  function record(camera,t,live){if(!finite(t))fail('finite time required');if(t<start||t>end)return Object.freeze({time:t,active:false,ok:true});if(!camera?.isPerspectiveCamera||!finite(camera.aspect)||Math.abs(camera.aspect-W/H)>1e-6)fail('vertical perspective camera required');if(!live||typeof live!=='object'||Array.isArray(live))fail('live id map required');
   const items=[],warnings=[];
   for(const a of targets){const x=own(live,a.id)?live[a.id]:null;if(hidden(x)){warnings.push('MISSING:'+a.id);items.push(Object.freeze({id:a.id,policy:a.policy,missing:true,ok:false}));continue;}
    const b=V.capture([x]);const q=V.audit(camera,b,{mode,safeRectPx:a.rect,minFill:0}),r=q.pixelBounds;const codes=[];let fm=null,sm=null,ratio=null;
    if(!q.depthOK)codes.push('DEPTH_CLIP');
    if(r){fm=margins(r,frame);sm=margins(r,a.rect);if(q.depthOK){ratio=visibleArea(r);for(let i=0;i<4;i++){if(fm[i]<-eps)codes.push('FRAME_CROP_'+sides[i].toUpperCase());else if(sm[i]<-eps)codes.push('SAFE_OVERFLOW_'+sides[i].toUpperCase());else if(sm[i]<a.marginPx-eps)codes.push('LOW_MARGIN_'+sides[i].toUpperCase());}}}else codes.push('UNPROJECTABLE');
    if((!r||!q.depthOK)&&!codes.length)codes.push('INVALID_PROJECTION');
    for(const code of codes)warnings.push(code+':'+a.id);
    items.push(Object.freeze({id:a.id,policy:a.policy,missing:false,ok:!codes.length,depthOK:q.depthOK,pixelBounds:r?Object.freeze(r.slice()):null,frameMarginsPx:fm?Object.freeze(fm):null,policyMarginsPx:sm?Object.freeze(sm):null,visibleBoxAreaRatio:ratio,codes:Object.freeze(codes)}));
   }
   const result=Object.freeze({time:t,active:true,ok:!warnings.length,items:Object.freeze(items),warnings:Object.freeze(warnings)});token.add(result);return result;
  }
  function summarize(records){if(!Array.isArray(records)||records.length>20000||records.some(r=>!token.has(r)))fail('use active records from this guard (max 20000)');const rows=records.slice().sort((a,b)=>a.time-b.time);if(rows.some((r,i)=>i&&r.time===rows[i-1].time))fail('duplicate sample');const gaps=[];let prev=start;for(const r of rows){if(r.time-prev>maxGap+1e-8)gaps.push([prev,r.time]);prev=r.time;}if(end-prev>maxGap+1e-8)gaps.push([prev,end]);const endpointMissing=!rows.length||Math.abs(rows[0].time-start)>=1e-8||Math.abs(rows.at(-1).time-end)>=1e-8,complete=!endpointMissing&&!gaps.length;
   const failures=rows.filter(r=>!r.ok),byTarget=targets.map(a=>{let first=null,last=null,count=0,worst=null;const codes=new Set();for(const r of rows){const i=r.items.find(x=>x.id===a.id);if(!i.ok){count++;first??=r.time;last=r.time;for(const c of i.codes??['MISSING'])codes.add(c);}if(i.depthOK&&i.policyMarginsPx){const m=Math.min(...i.policyMarginsPx);worst=worst===null?m:Math.min(worst,m);}}return {id:a.id,failedSamples:count,firstFailure:first,lastFailure:last,worstMarginPx:worst,codes:[...codes].sort()};});
   return {ok:complete&&!failures.length,complete,endpointMissing,gaps,samples:rows.length,failedSamples:failures.length,firstFailure:failures[0]?.time??null,lastFailure:failures.at(-1)?.time??null,byTarget,recommendation:!complete?'COLLECT_ALL_FRAMES':failures.length?'REPLAN_OR_REPOSITION':'KEEP_SHOT'};
  }
  return Object.freeze({version:'1.0.0',mode,start,end,record,summarize});
 }
 return Object.freeze({version:'1.0.0',profiles,createGuard});
});
