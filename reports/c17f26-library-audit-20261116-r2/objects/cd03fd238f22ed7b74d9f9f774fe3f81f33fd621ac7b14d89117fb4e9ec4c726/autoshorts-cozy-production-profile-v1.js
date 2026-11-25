/* M4-F125 — versioned editorial profile and release evidence gate. No publication side effects. */
(function(root,factory){'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else if(root.K)api.install(root.K);else throw Error('load after K');})(globalThis,function(){'use strict';
const NS='cozyProductionProfileV1',version='1.0.0';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const clone=x=>JSON.parse(JSON.stringify(x));
const assert=(x,m)=>{if(!x)throw Error(m);};
const finite=(x,a,b)=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const integer=(x,a=0,b=Number.MAX_SAFE_INTEGER)=>Number.isInteger(x)&&x>=a&&x<=b;
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
const kinds=freeze(['selection','continuity','actor','framing','spatial','text','duration','media','human']);
const required=freeze(['platformSafeZonesV1','overlayCoordinatorV1','captionDirectorV1','cinematicPresetsV1','pointsOfInterestV1','narrativeHierarchyV1','actorClosingDirectorV1','followCardDirectorV1','visualEventSchedulerV1','wordEventSyncV1','contextualEffectSelectorV1','durationAuditV1','framingAuditV1','cinematicContinuityAuditV1','actorPerformanceAuditV1','spatialContactAuditV1','textSafeAuditV1','contactSheetV1','cameraPreviewV1','channelColorsV1','visualIdentityV1','openingCardDirectorV1']);
function create({mode='production',platform='universal',preset='mechanism',fps=30}={}){
 assert(['production','exploration'].includes(mode),'mode');assert(['universal','shorts','reels','tiktok'].includes(platform),'platform');assert(['mechanism','troubleshooting','observation'].includes(preset),'preset');assert([24,25,30,60].includes(fps),'fps');
 return freeze({version,name:'Cozy',mode,platform,preset,video:{width:1080,height:1920,fps,minSeconds:mode==='production'?60:8,maxSeconds:mode==='production'?150:300},camera:{transition:.8,openingActor:true,closingActor:true},overlay:{gap:20,captionPx:54,maxWords:4},events:{gap:.35,maxConcurrent:1,allowEstimated:false},audit:{step:.1,minRevisits:20,minCaptionPx:40,minTextPx:32,minContrast:4.5,minAlpha:.85,boxTolerance:2},review:{required:kinds,manualOnly:true}});
}
function identity(profile,{scene,revision,render=null}={}){assert(id(scene)&&hash(revision)&&(render===null||hash(render)),'scene identity: revision/render must be SHA-256');return freeze({scene,revision,render,profile:JSON.stringify(profile)});}
function verifyModules(K){return freeze(required.map(namespace=>({namespace,available:typeof K?.[namespace]?.create==='function',version:K?.[namespace]?.version??null})));}
function compile(K,p,{timeline,points,config,hierarchy,events=[],requests=[],mapWord,timingProvenance='unverified',measure,eventTexts={}}={}){
 assert(timeline&&finite(timeline.total,p.video.minSeconds,p.video.maxSeconds),'timeline duration');assert(config&&config.total===timeline.total,'config duration');assert(typeof measure==='function','measure text');assert(typeof mapWord==='function','explicit word mapping');assert(config.mode===undefined||config.mode===p.mode,'mode mismatch');assert(config.preset===undefined||config.preset===p.preset,'preset mismatch');
 const {platformSafeZonesV1:Z,overlayCoordinatorV1:O,captionDirectorV1:A,cinematicPresetsV1:P,pointsOfInterestV1:Q,narrativeHierarchyV1:H,actorClosingDirectorV1:D,followCardDirectorV1:F,visualEventSchedulerV1:S,wordEventSyncV1:W,contextualEffectSelectorV1:X,durationAuditV1:V,framingAuditV1:J}=K;
 for(const [n,m] of Object.entries({Z,O,A,P,Q,H,D,F,S,W,X,V,J}))assert(m&&typeof m.create==='function','missing compile dependency '+n);
 const zone=Z.create({platform:p.platform}),options=Z.options(zone),cfg=clone(config);cfg.mode=p.mode;cfg.preset=p.preset;cfg.transition=p.camera.transition;assert(cfg.closing,'closing required');cfg.closing.follow={...cfg.closing.follow,region:options.follow.region};
 const poi=Q.create({total:timeline.total,mode:p.mode,points}),h=H.create(Q,P,D,F,O,Z,poi,cfg,{hierarchy,zone:{platform:p.platform},gap:p.overlay.gap});
 const tr=W.transcript(A,timeline,{mapWord,mode:p.mode,allowEstimated:p.events.allowEstimated,timingProvenance});
 const selected=X.create(W,S,H,h,tr,{events,requests,gap:p.events.gap,maxConcurrent:p.events.maxConcurrent,allowEstimated:p.events.allowEstimated});
 const effects=X.compile(K,selected);
 const caption=A.prepare(A.create({mode:p.mode,phrases:tr.phrases,fontSize:p.overlay.captionPx,maxWords:p.overlay.maxWords,safe:options.caption.safe}),measure);
 const input={...V.fromCinema(h.bundle.cinema),transcript:tr,caption,sync:selected.sync,eventTexts:clone(eventTexts)};
 const durationPlan=V.create({total:timeline.total,mode:p.mode});const duration=V.audit(durationPlan,input);
 const framingPlan=J.create(Z,h.bundle,{platform:p.platform,step:p.audit.step});
 return Object.freeze({profile:p,total:timeline.total,zone,options,hierarchy:h,bundle:h.bundle,transcript:tr,selected,effects,caption,durationPlan,durationInput:freeze(input),duration,framingPlan});
}
function prepareAppearance(K,c,ctx,{brand,opening}={}){const {visualIdentityV1:I,channelColorsV1:C,openingCardDirectorV1:B,actorClosingDirectorV1:D,followCardDirectorV1:F}=K;assert(brand&&opening,'brand and opening required');const identity=I.create(C,{...brand,caption:{...brand.caption,preset:'karaoke',fontSize:c.profile.overlay.captionPx}});const hook=c.bundle.cinema.shots[0];const plan=B.create({...opening,mode:c.profile.mode,region:c.options.opening.region,openingEnd:Math.min(hook.end,c.profile.mode==='production'?8:18)});return Object.freeze({identity,opening:B.prepare(I,ctx,identity,plan),closing:D.prepare(F,I,ctx,identity,c.bundle.cinema.outro)});}
function sample(K,c,t){const {narrativeHierarchyV1:H,pointsOfInterestV1:Q,cinematicPresetsV1:P,actorClosingDirectorV1:D,contextualEffectSelectorV1:X,durationAuditV1:V}=K;assert(finite(t,0,c.total),'time');return {time:t,narrative:H.sample(Q,P,D,c.hierarchy,t),effects:X.sample(c.effects,t),duration:V.sample(c.duration,t)};}
function projected(K,c,{revisit=20}={}){const {framingAuditV1:A,pointsOfInterestV1:Q,cinematicPresetsV1:P,actorClosingDirectorV1:D}=K;return A.audit(c.framingPlan,t=>A.projected(Q,P,D,c.bundle,t,{overlays:null}),{revisit});}
function durationAfter(K,c,media){const V=K.durationAuditV1;return V.audit(c.durationPlan,{...c.durationInput,media});}
// Report interpretation is deliberately separate from provenance and coverage checks.
function summarize(kind,r){assert(kinds.includes(kind)&&r&&typeof r==='object','report');let error=0,warning=0,unknown=0;const n=(v,k)=>{assert(integer(v),'invalid '+k);return v;};const b=(v,k)=>{assert(typeof v==='boolean','invalid '+k);return v;};
 if(kind==='selection'){b(r.ok,'ok');assert(Array.isArray(r.rejected),'selection rejected');for(const e of r.rejected){assert(typeof e.required==='boolean','selection required');if(e.required)error++;else warning++;}if(!r.ok&&!error)error++;}
 if(kind==='continuity'){b(r.ok,'ok');assert(Array.isArray(r.issues),'issues');error=r.issues.length;}
 if(kind==='actor'){b(r.ok,'ok');b(r.complete,'complete');assert(Array.isArray(r.episodes),'episodes');for(const e of r.episodes){assert(['error','unmeasured'].includes(e.severity),'actor severity');if(e.severity==='error')error++;else unknown++;}if(!r.complete)unknown=Math.max(1,unknown);}
 if(kind==='framing'||kind==='spatial'){b(r.ok,'ok');b(r.complete,'complete');error=n(r.errors,'errors')+n(r.revisitFailures,'revisits');unknown=n(r.unmeasured,'unmeasured');if(kind==='spatial')warning=n(r.candidates,'candidates');if(!r.complete)unknown=Math.max(1,unknown);}
 if(kind==='text'||kind==='duration'){b(r.ok,'ok');error=n(r.counts?.error,'error');warning=n(r.counts?.warning,'warning');unknown=n(r.counts?.unknown,'unknown');if(kind==='duration'&&!b(r.complete,'complete'))unknown=Math.max(1,unknown);}
 if(kind==='media'){for(const k of ['videoVerified','audioVerified','alignmentVerified','fullDecodeVerified'])if(!b(r[k],k))unknown++;error+=n(r.errors,'media errors');for(const k of ['width','height','fps','videoDuration','audioDuration'])if(!finite(r[k],0,10000000))unknown++;}
 if(kind==='human'){if(!b(r.reviewed,'reviewed')||!b(r.approved,'approved'))unknown++;if(!b(r.visualCozy,'visualCozy'))unknown++;if(!b(r.warningReview,'warningReview'))unknown++;if(!id(r.reviewer))unknown++;}
 if(['continuity','actor','framing','spatial','text','duration'].includes(kind)&&!r.ok&&!error&&!warning&&!unknown)unknown++;
 return freeze({error,warning,unknown});}
function evidence(profile,ident,kind,report,{source,coverage,artifact}={}){assert(kinds.includes(kind),'kind');assert(ident&&ident.profile===JSON.stringify(profile),'identity profile mismatch');assert(['planned','synthetic','observed','media','manual'].includes(source),'source');assert(['full','partial'].includes(coverage),'coverage');assert(hash(artifact),'report artifact sha256');const counts=summarize(kind,report);return freeze({kind,identity:clone(ident),source,coverage,artifact,counts,report:clone(report)});}
function gate(profile,ident,entries,{stage='release'}={}){assert(['preflight','release'].includes(stage),'stage');assert(ident?.profile===JSON.stringify(profile)&&id(ident.scene)&&hash(ident.revision)&&(ident.render===null||hash(ident.render)),'identity profile mismatch');assert(Array.isArray(entries)&&entries.length<=kinds.length,'entries');const expected=stage==='preflight'?['selection','continuity','framing','duration']:kinds;const by=new Map();for(const e of entries){assert(e&&kinds.includes(e.kind)&&!by.has(e.kind),'duplicate or invalid evidence');by.set(e.kind,e);}
 const rows=[];for(const kind of expected){const e=by.get(kind),reasons=[];let counts={error:0,warning:0,unknown:0};if(!e)reasons.push('missing_evidence');else {
 if(!e.identity||e.identity.scene!==ident.scene||e.identity.revision!==ident.revision||e.identity.profile!==ident.profile||e.identity.render!==ident.render)reasons.push('identity_mismatch');
 else{counts=summarize(kind,e.report);if(!hash(e.artifact))reasons.push('artifact_missing');if(e.coverage!=='full')reasons.push('partial_coverage');
 const expectedSource=kind==='media'?'media':kind==='human'?'manual':kind==='selection'?'planned':'observed';if(stage==='release'&&e.source!==expectedSource)reasons.push('source_not_release');if(stage==='preflight'&&!['planned','observed'].includes(e.source))reasons.push('source_not_preflight');
 if(kind==='framing'&&stage==='release'&&e.report.source!=='observed')reasons.push('framing_not_observed');if(kind==='spatial'&&stage==='release'&&e.report.source!=='observed')reasons.push('spatial_not_observed');
 if(kind==='duration'&&(e.report.total<profile.video.minSeconds||e.report.total>profile.video.maxSeconds||e.report.mode!==profile.mode))reasons.push('duration_profile_mismatch');
 if(['continuity','actor','framing','spatial','text'].includes(kind)&&(!integer(e.report.samples,2)||!integer(e.report.revisits,profile.audit.minRevisits)))reasons.push('insufficient_sampling');
 if(kind==='media'&&counts.unknown===0){const m=e.report,dr=by.get('duration');if(m.width!==profile.video.width||m.height!==profile.video.height||m.fps!==profile.video.fps||Math.abs(m.videoDuration-m.audioDuration)>.125||!dr||!finite(dr.report.total,0,300)||Math.abs(m.videoDuration-dr.report.total)>.125){counts={...counts,error:counts.error+1};reasons.push('media_profile_mismatch');}}
 if(counts.error)reasons.push('errors');if(counts.unknown)reasons.push('unknown_measurements');if(counts.warning)reasons.push('warnings');}}
 rows.push({kind,source:e?.source??null,counts,reasons,status:reasons.includes('errors')?'blocked':reasons.length?'review':'clear'});}
 const blockers=rows.filter(r=>r.status==='blocked').length,review=rows.filter(r=>r.status==='review').length;const policy=[];if(stage==='release'&&!hash(ident.render))policy.push('render_hash_required');if(stage==='release'&&profile.mode!=='production')policy.push('exploration_not_release');
 // warnings are never silently waived; after correction, recompute evidence for the same render.
 const status=blockers||policy.length?'blocked':review?'review_required':stage==='preflight'?'preflight_clear':'ready_for_manual_release';return freeze({version,stage,status,rows,policy,blockers,review,publicationAuthorized:false,automaticPublish:false});}
function install(K){assert(K&&typeof K==='object','K');assert(K[NS]===undefined||K[NS]===api,'namespace collision');K[NS]=api;return api;}
const api=freeze({version,required,kinds,create,identity,verifyModules,compile,prepareAppearance,sample,projected,durationAfter,summarize,evidence,gate,install});return api;});
