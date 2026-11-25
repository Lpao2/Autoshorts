// Deterministic framing and economical light presets, applied only when requested.
(function(root){
'use strict';
function createAPI(T,policyFor=()=>null){
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  function tighten(camera,subjects,requested=1.10){
    if(!finite(requested)||requested<1||requested>1.25)throw Error('Invalid framing zoom');
    if(!camera?.isPerspectiveCamera||!subjects.length)return 1;
    camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    let factor=requested;
    for(const value of subjects){
      const g=value?.g||value;
      if(!g?.isObject3D&&!g?.isBox3)continue;
      let shown=true;if(g.isObject3D)for(let p=g;p;p=p.parent)if(!p.visible)shown=false;
      if(!shown)continue;
      const box=g.isBox3?g:new T.Box3().setFromObject(g);if(box.isEmpty())continue;
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
        const q=new T.Vector3(x,y,z).project(camera);
        if(![q.x,q.y,q.z].every(finite)||q.z< -1||q.z>1)return 1;
        if(Math.abs(q.x)>1e-6)factor=Math.min(factor,.94/Math.abs(q.x));
        if(q.y>1e-6)factor=Math.min(factor,.72/q.y);
        if(q.y< -1e-6)factor=Math.min(factor,-.74/q.y);
      }
    }
    camera.zoom=Math.max(1,factor);camera.updateProjectionMatrix();
    return camera.zoom;
  }
  // Small upward camera pedestal/tilt: lower high subjects toward the portrait center.
  // Legacy opt-in helper retained for compatibility; production composes fixed shot envelopes.
  function portraitBias(camera,subjects,{pitchDegrees=2.5,liftRatio=.015}={}){
    if(!finite(pitchDegrees)||pitchDegrees<0||pitchDegrees>5||!finite(liftRatio)||liftRatio<0||liftRatio>.03)throw Error('Invalid portrait bias');
    if(!camera?.isPerspectiveCamera)return {strength:0};
    const position=camera.position.clone(),quaternion=camera.quaternion.clone(),points=[];
    camera.updateMatrixWorld(true);
    const forward=camera.getWorldDirection(new T.Vector3());let depth=Infinity;
    for(const value of subjects){
      const g=value?.g||value;if(!g?.isObject3D)continue;
      let shown=true;for(let p=g;p;p=p.parent)if(!p.visible)shown=false;if(!shown)continue;
      const box=new T.Box3().setFromObject(g);if(box.isEmpty())continue;
      const center=box.getCenter(new T.Vector3()),projected=center.clone().project(camera);
      if(projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<1.2&&Math.abs(projected.y)<1.2){
        const distance=center.sub(position).dot(forward);if(distance>camera.near)depth=Math.min(depth,distance);
      }
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
        const point=new T.Vector3(x,y,z),q=point.clone().project(camera);
        // Preserve what the authored shot already shows; an intentional close need not fit the whole machine.
        if(q.z>=-1&&q.z<=1&&Math.abs(q.x)<=.94&&q.y>=-.74&&q.y<=.72)points.push(point);
      }
    }
    if(!finite(depth)||!points.length)return {strength:0};
    const apply=strength=>{
      camera.position.copy(position);camera.position.y+=depth*liftRatio*strength;
      camera.quaternion.copy(quaternion);camera.rotateX(pitchDegrees*Math.PI/180*strength);camera.updateMatrixWorld(true);
    };
    const safe=()=>points.every(p=>{const q=p.clone().project(camera);return q.z>=-1&&q.z<=1&&Math.abs(q.x)<=.94&&q.y>=-.74&&q.y<=.72;});
    apply(1);let strength=1;
    if(!safe()){
      let lo=0,hi=1;for(let i=0;i<12;i++){const mid=(lo+hi)/2;apply(mid);if(safe())lo=mid;else hi=mid;}
      strength=lo;apply(strength);
    }
    return {strength,pitchDegrees:pitchDegrees*strength,lift:depth*liftRatio*strength};
  }
  function fitCamera(camera,subjects,{direction=[.15,.25,1],rect=[.06,.22,.94,.84],fov=38,minDistance=.5,maxDistance=30}={}){
    if(!camera?.isPerspectiveCamera||!Array.isArray(subjects)||!subjects.length)throw Error('Camera and subjects required');
    if(rect.length!==4||!rect.every(finite)||rect[0]<0||rect[1]<0||rect[2]>1||rect[3]>1||rect[0]>=rect[2]||rect[1]>=rect[3])throw Error('Invalid camera safe rectangle');
    if(!finite(fov)||fov<20||fov>65||!finite(minDistance)||!finite(maxDistance)||minDistance<=0||maxDistance<minDistance)throw Error('Invalid camera limits');
    if(direction.length!==3||!direction.every(finite))throw Error('Invalid camera direction');
    const policy=policyFor();
    if(policy){
      const bias=policy.portraitBias||{},pitch=bias.pitchDegrees??2.5,lift=bias.liftRatio??.015;
      if(!finite(pitch)||pitch<0||pitch>5||!finite(lift)||lift<0||lift>.03)throw Error('Invalid portrait bias');
      const shift=Math.min(.12,(pitch*Math.PI/180+lift)/(2*Math.tan(fov*Math.PI/360)),Math.max(0,.84-rect[3]));
      rect=[rect[0],rect[1]+shift,rect[2],rect[3]+shift];
      const directionVector=new T.Vector3(...direction),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),directionVector).normalize();
      directionVector.applyAxisAngle(right,pitch*Math.PI/180);direction=directionVector.toArray();
    }
    const back=new T.Vector3(...direction);if(back.lengthSq()<1e-8)throw Error('Camera direction cannot be zero');back.normalize();
    const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),back);if(right.lengthSq()<1e-6)throw Error('Camera direction parallel to up');right.normalize();
    const up=new T.Vector3().crossVectors(back,right).normalize(),box=new T.Box3();
    for(const value of subjects){
      if(value?.isBox3)box.union(value);
      else{const g=value?.g||value;if(!g?.isObject3D)throw Error('Invalid camera subject');g.updateWorldMatrix(true,true);box.union(new T.Box3().setFromObject(g));}
    }
    if(box.isEmpty()||![...box.min.toArray(),...box.max.toArray()].every(finite))throw Error('Invalid camera subject bounds');
    const center=box.getCenter(new T.Vector3()),corners=[];
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new T.Vector3(x,y,z));
    const L=rect[0]*2-1,R=rect[2]*2-1,B=1-rect[3]*2,U=1-rect[1]*2,nx=(L+R)/2,ny=(B+U)/2;
    const tv=Math.tan(fov*Math.PI/360),th=tv*camera.aspect;let d=minDistance;
    if(!finite(th)||th<=0)throw Error('Invalid camera aspect');
    for(const point of corners){
      const q=point.clone().sub(center),x=q.dot(right),y=q.dot(up),z=q.dot(back);
      d=Math.max(d,z+Math.max(camera.near,.01)+.05,
        (x+R*th*z)/((R-nx)*th),(-x-L*th*z)/((nx-L)*th),
        (y+U*tv*z)/((U-ny)*tv),(-y-B*tv*z)/((ny-B)*tv));
    }
    d*=1.015;if(d>maxDistance)throw Error('Camera fit exceeds maximum distance');
    const aim=center.clone().addScaledVector(right,-nx*d*th).addScaledVector(up,-ny*d*tv);
    camera.clearViewOffset();camera.position.copy(aim).addScaledVector(back,d);camera.up.set(0,1,0);camera.lookAt(aim);
    camera.zoom=1;camera.fov=fov;camera.far=Math.max(camera.far,d+box.getSize(new T.Vector3()).length()+1);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    if(policy){
      // Fit the authored, fixed shot envelope; never follow animated hands/particles.
      const factor=Math.min(tighten(camera,[box],policy.framingZoom??1.10),Math.tan(fov*Math.PI/360)/Math.tan(20*Math.PI/360));
      camera.fov=2*Math.atan(Math.tan(fov*Math.PI/360)/factor)*180/Math.PI;
      camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      stats.framingZoom=factor;stats.composition='fixed-envelope-v2';
    }
    return {distance:d,rect:rect.slice(),screen_bounds:corners.map(p=>{const q=p.clone().project(camera);return[(q.x+1)/2,(1-q.y)/2]})};
  }
  function frameBounds(subjects,{padding=[.08,.06,.08]}={}) {
    if(!Array.isArray(subjects)||!subjects.length||padding.length!==3||!padding.every(n=>finite(n)&&n>=0))throw Error('Invalid shot bounds');
    const box=new T.Box3();
    for(const value of subjects){
      if(value?.isBox3)box.union(value);
      else {const g=value?.g||value;if(!g?.isObject3D)throw Error('Invalid shot subject');g.updateWorldMatrix(true,true);box.union(new T.Box3().setFromObject(g));}
    }
    if(box.isEmpty())throw Error('Empty shot bounds');
    return box.expandByVector(new T.Vector3(...padding));
  }
  function planPose(camera,subjects,options={}) {
    const planned=new T.PerspectiveCamera(camera.fov,camera.aspect,camera.near,camera.far);
    fitCamera(planned,subjects,options);
    return {position:planned.position.toArray(),quaternion:planned.quaternion.toArray(),fov:planned.fov,near:planned.near,far:planned.far};
  }
  function explainPose(camera,subjects,{view='oblique',direction,...options}={}){
    const views={overhead:[.05,3.5,1],oblique:[.32,.65,1],front:[.1,.15,1],profile:[1,.12,.16]};
    if(!views[view])throw Error('Unknown explanatory camera view: '+view);
    return planPose(camera,subjects,{...options,direction:direction||views[view]});
  }
  function transition(camera,from,to,progress) {
    if(!camera?.isPerspectiveCamera||!finite(progress))throw Error('Invalid camera transition');
    for(const pose of [from,to]){
      if(!pose||pose.position?.length!==3||pose.quaternion?.length!==4||![...pose.position,...pose.quaternion,pose.fov,pose.near,pose.far].every(finite)||pose.fov<20||pose.fov>65||pose.near<=0||pose.far<=pose.near)throw Error('Invalid camera pose');
      if(Math.abs(new T.Quaternion(...pose.quaternion).length()-1)>1e-5)throw Error('Camera quaternion must be normalized');
    }
    const p=Math.max(0,Math.min(1,progress)),ease=p*p*p*(p*(6*p-15)+10);
    camera.position.fromArray(from.position).lerp(new T.Vector3(...to.position),ease);
    camera.quaternion.fromArray(from.quaternion).slerp(new T.Quaternion(...to.quaternion),ease);
    camera.fov=from.fov+(to.fov-from.fov)*ease;camera.near=Math.min(from.near,to.near);camera.far=Math.max(from.far,to.far);
    camera.clearViewOffset();camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    return {progress:p,ease};
  }
  function keepActors(actors,spec,time,cuts=[]) {
    const issues=[];
    if(!finite(time))return [{kind:'actor_continuity_contract',detail:'Invalid absolute time'}];
    const rules=spec?.actors||{};
    if(spec&&spec.version!==1)return [{kind:'actor_continuity_contract',detail:'Unsupported actor continuity version'}];
    for(const [id,value]of Object.entries(actors||{})){
      const g=value?.g||value;
      try{
        if(!g?.isObject3D)throw Error('Narrative actor must be Object3D');
        const rule=rules[id]||{mode:'persistent'};let present=true;
        if(rule.mode==='cuts'){
          if(typeof rule.initialVisible!=='boolean'||!Array.isArray(rule.changes))throw Error('Explicit cut lifecycle required');
          present=rule.initialVisible;let previous=-Infinity;
          for(const event of rule.changes){
            if(!finite(event.at)||event.at<0||event.at<=previous||typeof event.visible!=='boolean')throw Error('Invalid actor lifecycle event');
            if(!cuts.some(c=>finite(c.time)&&Math.abs(c.time-event.at)<1e-4&&typeof c.reason==='string'&&c.reason.trim().length>=20))throw Error('Visibility event must coincide with a justified cut');
            previous=event.at;if(time>=event.at)present=event.visible;
          }
        }else if(rule.mode!=='persistent')throw Error('Unknown actor continuity mode');
        g.visible=present;
        if(present)for(let parent=g.parent;parent;parent=parent.parent)if(!parent.visible){issues.push({kind:'actor_continuity_hidden_parent',actor:id});break;}
      }catch(e){issues.push({kind:'actor_continuity_contract',actor:id,detail:e.message});}
    }
    return issues;
  }
  const stats={actorIssues:[]};
  const looks=Object.freeze({
    original:{key:3.8,fill:1.6,rim:1.5,ambient:.65,keyPos:[-3,6,4],fillPos:[4,3,3],rimPos:[1,5,-3]},
    depth:{key:3.7,fill:.8,rim:1.15,ambient:.38,keyPos:[-3.5,4.8,3.2],fillPos:[4,3,3],rimPos:[1.5,4.4,-3]},
    soft:{key:3.3,fill:1.2,rim:.85,ambient:.52,keyPos:[-2.7,5,4],fillPos:[4,3.5,3],rimPos:[1,5,-3]}
  });
  function applyLights(rig,name='depth'){
    const p=looks[name];if(!p)throw Error('Unknown light preset');
    for(const n of ['key','fill','rim'])if(!rig[n]?.isDirectionalLight)throw Error('Explicit key/fill/rim lights required');
    if(!rig.ambient?.isHemisphereLight||!rig.renderer)throw Error('Ambient and renderer required');
    const colors={key:0xffead2,fill:0xc4e6ff,rim:0xffd19a};
    for(const n of ['key','fill','rim']){rig[n].intensity=p[n];rig[n].color.set(colors[n]);rig[n].position.set(...p[n+'Pos']);}
    rig.ambient.intensity=p.ambient;
    rig.renderer.toneMapping=T.ACESFilmicToneMapping;rig.renderer.toneMappingExposure=1;
    return {preset:name,shadow_lights:[rig.key,rig.fill,rig.rim].filter(l=>l.castShadow).length};
  }
  return Object.freeze({version:1,tighten,portraitBias,fitCamera,frameBounds,planPose,explainPose,transition,keepActors,stats,applyLights,looks});
}
if(typeof module!=='undefined')module.exports={createAPI};
if(root.K&&root.THREE){
  const K=root.K;
  K.direcaoVisualV1=createAPI(root.THREE,()=>{
    const r=K.tl?.roteiro,p=r?.direcaoVisual;
    return p?.cameraMotion==='steady'&&p.transitions==='continuous-v1'&&r.ambienteAutoShorts?.scenario==='custom'?p:null;
  });
  const nativeFraming=K.enquadrar;
  if(typeof nativeFraming==='function')K.enquadrar=function(subject,options={}){
    const r=K.tl?.roteiro,p=r?.direcaoVisual;
    if(p?.cameraMotion==='steady'&&p.transitions==='continuous-v1'&&r.ambienteAutoShorts?.scenario==='custom'){
      const bias=p.portraitBias||{},pitch=bias.pitchDegrees??2.5,lift=bias.liftRatio??.015;
      const offset=(pitch*Math.PI/180+lift)/Math.tan((options.fov||K.FOV)*Math.PI/360);
      options={...options,espacoCima:Math.min(1,(options.espacoCima||0)+offset)};
    }
    return nativeFraming.call(this,subject,options);
  };
  const frame=K.quadro;
  if(typeof frame==='function')K.quadro=function(...args){if(K.camera?.isPerspectiveCamera){K.camera.zoom=1;K.camera.updateProjectionMatrix();}return frame.apply(this,args);};
  let closingTimeline=null,closingCard=null,closingStart=null,closingElement=null;
  function showClosing(){
    const script=K.tl?.roteiro,spec=script?.encerramentoAutoShorts;
    if(spec?.version!==1)return;
    if(closingTimeline!==K.tl){
      const phrase=K.tl.frases.find(f=>f.plano===spec.plano&&f.texto);
      const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
      const marker=norm(spec.texto.split(/\s+/)[0]);
      const cue=phrase?.palavras?.filter(w=>norm(w.texto)===marker).at(-1);
      if(!cue||!Number.isFinite(cue.inicio))throw Error('Follow card requires the measured CTA narration cue');
      closingStart=cue.inicio;closingTimeline=K.tl;
      closingCard=K.cartaoSeguir(script.arroba);
      closingElement=Array.from(K.palco.querySelectorAll('.seguir')).at(-1);
    }
    const visible=K.tc>=closingStart;
    K.direcaoVisualV1.stats.closingCard={start:closingStart,visible};
    if(!visible)return;
    closingCard.em(K.tc-closingStart);
    if(closingElement){
      const card=closingElement.getBoundingClientRect();
      for(const el of K.palco.querySelectorAll('.etiqueta,.rotulo,.capa-titulo,.cta,.seguir')){
        if(el===closingElement)continue;
        const r=el.getBoundingClientRect();
        if(r.right>card.left&&r.left<card.right&&r.bottom>card.top&&r.top<card.bottom)el.style.display='none';
      }
    }
  }
  const render=K.render;
  // Preserve the rounded materials/style: neutralize only the quaternion jitter at draw.
  K.render=function(...args){
    const policy=K.tl?.roteiro?.direcaoVisual;
    showClosing();
    const actors={...(root.CENA?.atoresNarrativos||{})};
    const mapped=new Set(Object.values(actors).map(a=>a?.g||a));
    (K.bonecos||[]).forEach((b,i)=>{if(b.g&&!mapped.has(b.g)){actors['native_'+i]=b.g;mapped.add(b.g);}});
    K.direcaoVisualV1.stats.actorIssues=policy?.actorContinuity==='physical'
      ?K.direcaoVisualV1.keepActors(actors,root.CENA?.actorContinuity,K.tc,policy.transitions==='continuous-v1'?(K.cameraContinuityV1?.stats.plan?.approved_cuts||[]):(root.CENA?.cameraEditing?.cuts||[]))
      :[];
    if(K.tl?.roteiro?.direcaoVisual?.cameraMotion!=='steady'||K.dividida)return render.apply(this,args);
    const renderer=K.renderer,draw=renderer.render,pose=K.camera.quaternion.clone();
    renderer.render=function(scene,camera,...rest){
      const originalPosition=camera.position.clone(),originalQuaternion=camera.quaternion.clone();
      if(camera===K.camera){
        camera.quaternion.copy(pose);camera.updateMatrixWorld(true);
      }
      try{return draw.call(this,scene,camera,...rest);}
      finally{camera.position.copy(originalPosition);camera.quaternion.copy(originalQuaternion);camera.updateMatrixWorld(true);}
    };
    try{return render.apply(this,args);}finally{renderer.render=draw;}
  };
}
})(typeof window==='undefined'?globalThis:window);
