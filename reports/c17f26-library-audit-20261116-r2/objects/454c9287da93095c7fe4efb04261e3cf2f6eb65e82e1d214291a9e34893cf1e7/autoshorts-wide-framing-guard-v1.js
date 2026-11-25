/* M4-A20 — read-only guard; no automatic zoom or camera hooks. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory;else if(root.K&&root.THREE){if(root.K.wideFramingGuardV1)throw Error('wideFramingGuardV1 already registered');root.K.wideFramingGuardV1=factory(root.K,root.THREE);}else throw Error('Load K and THREE first');})(typeof window!=='undefined'?window:globalThis,function(K,T){'use strict';
 const W=1080,H=1920,finite=Number.isFinite,own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),fail=s=>{throw new TypeError('wideFramingGuardV1: '+s);};
 // Each entry: [primary span, actor height, face height, mechanism span, detail span, detail short edge px, context span].
 const raw={production:{wide:[.32,.15,.045,.15,.055,12,.08],medium:[.40,.25,.08,.18,.08,18,.08],close:[.52,.34,.12,.28,.12,24,.06],macro:[.58,.34,.12,.32,.20,32,.05]},exploration:{wide:[.20,.09,.025,.09,.035,6,.04],medium:[.28,.15,.045,.12,.05,9,.04],close:[.36,.22,.075,.18,.08,12,.035],macro:[.42,.22,.075,.22,.13,16,.03]}};
 const profiles=Object.freeze(Object.fromEntries(Object.entries(raw).map(([mode,shots])=>[mode,Object.freeze(Object.fromEntries(Object.entries(shots).map(([shot,a])=>[shot,Object.freeze({minPrimarySpan:a[0],actor:a[1],face:a[2],mechanism:a[3],detail:a[4],detailShortPx:a[5],context:a[6]})])))])));
 const num=(v,n,min,max)=>{if(!finite(v)||v<min||v>max)fail(n+' out of range');return v;};
 const object=(v,keys)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
 const roles=['actor','face','mechanism','detail','context'];
 function createGuard(o){
  if(!object(o,['mode','shot','start','end','safeRectPx','targets','minPrimarySpan','maxGap']))fail('invalid options');
  const V=K?.verticalFramingV1;if(!V||typeof V.audit!=='function'||typeof V.capture!=='function')throw Error('Dependency: K.verticalFramingV1 (M4-A01)');
  const mode=o.mode??'production',shot=o.shot??'medium';if(!own(profiles,mode)||!own(profiles[mode],shot))fail('unknown mode or shot');const profile=profiles[mode][shot];
  const start=num(o.start??0,'start',0,150),end=num(o.end,'end',start+.001,150),maxGap=num(o.maxGap??.1,'maxGap',.001,1);
  const safeRectPx=(o.safeRectPx??(mode==='production'?[90,160,900,1390]:[36,72,1044,1790]));if(!Array.isArray(safeRectPx)||safeRectPx.length!==4||!safeRectPx.every(finite)||safeRectPx[0]<0||safeRectPx[1]<0||safeRectPx[2]>W||safeRectPx[3]>H||safeRectPx[2]<=safeRectPx[0]||safeRectPx[3]<=safeRectPx[1])fail('invalid safeRectPx');const base={mode,safeRectPx:safeRectPx.slice(),minFill:0};
  const minPrimarySpan=num(o.minPrimarySpan??profile.minPrimarySpan,'minPrimarySpan',0,1);
  if(!Array.isArray(o.targets)||!o.targets.length||o.targets.length>64)fail('1–64 declared targets required');const ids=new Set();const targets=o.targets.map(a=>{if(!object(a,['id','role','primary','minSize','minShortPx'])||typeof a.id!=='string'||!a.id.trim()||a.id.length>80||ids.has(a.id)||!roles.includes(a.role)||a.primary!==undefined&&typeof a.primary!=='boolean'||a.primary&&a.role==='context')fail('invalid target');ids.add(a.id);return Object.freeze({id:a.id,role:a.role,primary:a.primary===true,minSize:num(a.minSize??profile[a.role],'minSize',0,1),minShortPx:num(a.minShortPx??(a.role==='detail'?profile.detailShortPx:0),'minShortPx',0,W)});});
  if(!targets.some(a=>a.primary))fail('at least one non-context primary target required');
  const token=new WeakSet();
  function record(camera,t,live){if(!finite(t))fail('finite time required');if(t<start||t>end)return Object.freeze({time:t,active:false,ok:true});if(!live||typeof live!=='object'||Array.isArray(live))fail('live id map required');
   const sizeWarnings=[],integrityWarnings=[],items=[];let dominant=0;
   for(const a of targets){const target=own(live,a.id)?live[a.id]:null;if(target==null||target.visible===false){integrityWarnings.push('MISSING:'+a.id);items.push(Object.freeze({...a,missing:true}));continue;}
    // Explicitly supplied visible geometry; parent visibility is also respected for Object3D.
    let hidden=false;if(target.isObject3D)for(let n=target;n;n=n.parent){if(n.visible===false){hidden=true;break;}}if(hidden){integrityWarnings.push('MISSING:'+a.id);items.push(Object.freeze({...a,missing:true}));continue;}
    const b=V.capture([target]);const q=V.audit(camera,b,base),r=q.pixelBounds;const w=r?r[2]-r[0]:null,h=r?r[3]-r[1]:null,span=r?Math.max(w/W,h/H):null,shortPx=r?Math.min(w,h):null,metric=r?(a.role==='actor'||a.role==='face'?h/H:span):null;
    for(const k of q.warnings)integrityWarnings.push(k+':'+a.id);
    // Do not treat an invalid/cropped projection as proof of an adequate size or too-wide shot.
    if(q.depthOK&&q.inside&&r){if(a.primary)dominant=Math.max(dominant,span);if(metric+1e-9<a.minSize)sizeWarnings.push('TOO_SMALL:'+a.id);if(shortPx+1e-7<a.minShortPx)sizeWarnings.push('TOO_THIN:'+a.id);}
    items.push(Object.freeze({...a,missing:false,inside:q.inside,depthOK:q.depthOK,widthPx:w,heightPx:h,span,metric,shortPx,pixelBounds:r?Object.freeze(r.slice()):null}));
   }
   const primaryOK=items.filter(a=>a.primary).every(a=>!a.missing&&a.inside&&a.depthOK);
   if(primaryOK&&dominant+1e-9<minPrimarySpan)sizeWarnings.push('PRIMARY_TOO_SMALL');
   const wide=sizeWarnings.some(x=>x==='PRIMARY_TOO_SMALL'||x.startsWith('TOO_SMALL:')&&targets.some(a=>a.primary&&x==='TOO_SMALL:'+a.id));
   const result=Object.freeze({time:t,active:true,ok:!sizeWarnings.length&&!integrityWarnings.length,wide,dominantPrimarySpan:primaryOK?dominant:null,items:Object.freeze(items),sizeWarnings:Object.freeze(sizeWarnings),integrityWarnings:Object.freeze(integrityWarnings),recommendation:integrityWarnings.length?'CHECK_MISSING_OR_CROP':wide?'REPLAN_FIXED_ENVELOPE':sizeWarnings.length?'PLAN_DETAIL_OR_RECOMPOSE':'KEEP_SHOT'});token.add(result);return result;
  }
  function summarize(records){if(!Array.isArray(records)||records.length>20000||records.some(r=>!token.has(r)))fail('use active records from this guard (max 20000)');const rows=records.slice().sort((a,b)=>a.time-b.time);if(rows.some((r,i)=>i&&r.time===rows[i-1].time))fail('duplicate sample time');const gaps=[];let previous=start;for(const r of rows){if(r.time-previous>maxGap+1e-8)gaps.push([previous,r.time]);previous=r.time;}if(end-previous>maxGap+1e-8)gaps.push([previous,end]);const complete=!!rows.length&&Math.abs(rows[0].time-start)<1e-8&&Math.abs(rows.at(-1).time-end)<1e-8&&!gaps.length;const failures=rows.filter(r=>!r.ok),wideSamples=rows.filter(r=>r.wide).length;return {ok:complete&&!failures.length,complete,samples:rows.length,wideSamples,failedSamples:failures.length,firstFailure:failures[0]?.time??null,lastFailure:failures.at(-1)?.time??null,gaps,endpointMissing:!rows.length||Math.abs(rows[0].time-start)>=1e-8||Math.abs(rows.at(-1).time-end)>=1e-8};}
  return Object.freeze({version:'1.0.0',mode,shot,start,end,record,summarize});
 }
 return Object.freeze({version:'1.0.0',profiles,createGuard});
});
