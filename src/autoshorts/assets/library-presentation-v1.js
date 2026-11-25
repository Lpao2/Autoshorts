/* Shared presentation layer: deterministic, no camera/light changes or generated JS. */
;(function(){'use strict';
const cfg=__PRESENTATION_CONFIG__,T=window.THREE,oldMount=CENA.montar,oldFrame=CENA.cena,oldCover=CENA.capa;
let actor,head,mouth,rig,cavity,tongue,rootPose,headPose,segments=[],overlay,line,caption,previous=[];
const anchors=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const targetTitle=id=>id.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ');
function displayTarget(id){
 if(/^celulas\d+_\d+$/i.test(id))return 'células solares';
 return targetTitle(id.replace(/(?<=[a-z])_?\d+(?:_\d+)+$/i,''));
}
function visible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
function restore(){for(const [o,q] of previous)o.quaternion.copy(q);previous=[];
 if(actor&&rootPose){actor.g.position.copy(rootPose.p);actor.g.quaternion.copy(rootPose.q);}
 if(mouth)mouth.visible=true;if(cavity)cavity.visible=false;if(tongue)tongue.visible=false;
}
function save(o){previous.push([o,o.quaternion.clone()]);}
CENA.montar=function(timeline){
 // Place the actual selected rig before the native camera/environment measure it.
 const factoryName=cfg.native?.actor_namespace.replace(/^K\./,'');
 const factory=factoryName&&K[factoryName];
 const create=factory?.criar;
 const place=a=>{
  const bounds=(cfg.native.targets||[]).map(t=>t.bounds).filter(Boolean);
  if(a.g&&bounds.length){a.g.updateWorldMatrix(true,true);const body=new T.Box3().setFromObject(a.g);
   const edge=Math.max(...bounds.map(b=>b.max[0]));
   const half=(body.max.x-body.min.x)/2;
   a.g.position.x=Math.max(a.g.position.x,edge+half+1.05);
   window.AUTOSHORTS_ACTOR_CLEARANCE={modelRight:edge,actorX:a.g.position.x,margin:1.05};
  }return a;};
 window.AutoShortsPlaceActorV1=place;
 if(create)K[factoryName]={...factory,criar:function(){return place(create.apply(this,arguments));}};
 const etiqueta=K.etiqueta;
 const titles=new Map(cfg.shots.map(({target})=>[targetTitle(target).toUpperCase(),displayTarget(target).toUpperCase()]));
 K.etiqueta=function(title,...args){return etiqueta.call(this,titles.get(title)??title,...args);};
 let result;try{result=oldMount.apply(this,arguments);}finally{
  K.etiqueta=etiqueta;
  if(create)K[factoryName]=factory;
 }
 actor=CENA.atoresNarrativos?.protagonista;
 if(actor?.g){
  rootPose={p:actor.g.position.clone(),q:actor.g.quaternion.clone()};
  head=actor.g.getObjectByName('rig-cabeca')||actor.juntas?.cabeca;
  headPose=head?.quaternion.clone();
  rig=actor.g.getObjectByName('rig-boca');mouth=actor.g.getObjectByName('lote-rigido-rig-boca');
  if(rig&&mouth&&!window.AUTOSHORTS_MOUTH_SETUP){
   mouth.geometry.computeBoundingBox();const box=mouth.geometry.boundingBox;
   const center=box.getCenter(new T.Vector3());center.applyMatrix4(mouth.matrix);const size=box.getSize(new T.Vector3());
   const width=clamp(size.x*Math.abs(mouth.scale.x),.07,.24);
   cavity=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x2b1721,side:T.DoubleSide}));
   tongue=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0xb85c68,side:T.DoubleSide}));
   cavity.position.copy(center);cavity.position.z+=.022; tongue.position.copy(cavity.position);tongue.position.z+=.003;tongue.position.y-=width*.04;
   cavity.userData.width=width;rig.add(cavity);rig.add(tongue);cavity.visible=tongue.visible=false;
  }
 }
 segments=cfg.shots.map((s,i)=>({...s,start:i?Number(timeline.frases[i].inicio):0,
   end:Number(timeline.frases[i+1]?.inicio??timeline.total),words:timeline.frases[i].palavras||[]}));
 anchors.clear();
 for(const s of segments){const target=CENA.objetosNarrativos?.[s.target];
  if(!target?.isObject3D||anchors.has(target))continue;
  target.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(target);
  if(/sensor/i.test(s.target)){
   const emitters=[];target.traverse(n=>{if(n.isMesh&&n.material?.emissive?.getHex()&&n.material.emissiveIntensity>0){const b=new T.Box3().setFromObject(n);emitters.push(b);}});
   emitters.sort((a,b)=>b.max.z-a.max.z);
   if(emitters.length)box.copy(emitters[0]);
  }
  if(!box.isEmpty())anchors.set(target,target.worldToLocal(box.getCenter(new T.Vector3())));
 }
 const ns='http://www.w3.org/2000/svg';overlay=document.createElementNS(ns,'svg');
 overlay.setAttribute('viewBox','0 0 1080 1920');overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:8';
 line=document.createElementNS(ns,'path');line.setAttribute('stroke','#ffd36b');line.setAttribute('stroke-width','8');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');line.setAttribute('fill','none');line.style.filter='drop-shadow(0 2px 3px #000)';overlay.appendChild(line);
 caption=document.createElementNS(ns,'text');caption.setAttribute('fill','#fff');caption.setAttribute('stroke','#182936');caption.setAttribute('stroke-width','7');caption.setAttribute('paint-order','stroke');caption.setAttribute('font-size','29');caption.setAttribute('font-weight','800');caption.setAttribute('text-anchor','middle');overlay.appendChild(caption);K.palco.appendChild(overlay);overlay.style.display='none';
 window.AUTOSHORTS_PRESENTATION_SETUP={version:1,head:!!head,mouth:!!cavity||!!window.AUTOSHORTS_MOUTH_SETUP,actor:!!actor};
 return result;
};
let coverDecoration;
CENA.capa=function(){
 if(!document.getElementById('autoshorts-cover-style')){
  const style=document.createElement('style');style.id='autoshorts-cover-style';
  style.textContent='.autoshorts-cover .capa-titulo{top:155px;z-index:12;color:white}.autoshorts-cover .capa-titulo span{background:none;box-shadow:none;padding:0}';
  document.head.appendChild(style);
 }
 const mechanismShots=segments.filter(s=>['conjunto','detalhe'].includes(s.camera));
 const hookTarget=segments[0]?.target;
 const shot=mechanismShots.find(s=>s.target===hookTarget&&s.camera==='detalhe')
  ||mechanismShots.find(s=>s.target===hookTarget)
  ||mechanismShots[0];
 if(!shot)return oldCover.call(this);
 oldCover.call(this);
 K.render();
 const source=K.renderer.domElement, portrait=document.createElement('canvas');
 portrait.width=portrait.height=320;
 const side=source.width*.57;
 portrait.getContext('2d').drawImage(source,(source.width-side)/2,source.height*.25,side,side,0,0,320,320);
 const time=shot.start+(shot.end-shot.start)*.55;
 const result=CENA.cena(time,time,'thumbnail');
 coverDecoration?.remove();
 K.palco.classList.add('autoshorts-cover');
 coverDecoration=document.createElement('div');
 coverDecoration.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:10;background:linear-gradient(#182b42 0 20%,transparent 26% 63%,#182b42 87%)';
 const frame=document.createElement('div');
 frame.style.cssText='position:absolute;inset:395px 25px 245px;border:8px solid #ffce60;border-radius:70px';
 portrait.style.cssText='position:absolute;left:46px;bottom:68px;width:320px;height:320px;border:12px solid #ffce60;border-radius:50%';
 const channel=document.createElement('div');
 channel.style.cssText='position:absolute;left:410px;right:55px;bottom:105px;text-align:center;color:#ffce60;font:800 40px Montserrat,sans-serif';
 channel.textContent=(cfg.channelName||'').toUpperCase();
 coverDecoration.append(frame,portrait,channel);K.palco.appendChild(coverDecoration);
 return result;
};
CENA.cena=function(tc,t,cover){
 if(!cover){coverDecoration?.remove();K.palco.classList.remove('autoshorts-cover');}
 restore();const result=oldFrame.apply(this,arguments);overlay.style.display='none';
 const s=segments.find(s=>tc>=s.start&&tc<s.end);if(!s||cover)return result;
 const dt=tc-s.start,duration=s.end-s.start,envelope=Math.min(1,dt/.7,(duration-dt)/.7);
 const target=CENA.objetosNarrativos?.[s.target];const onActor=['ator','cta'].includes(s.camera);
 let center=null;if(target?.isObject3D&&visible(target)&&anchors.has(target)){
  target.updateWorldMatrix(true,true);center=target.localToWorld(anchors.get(target).clone());
 }
 if(actor&&onActor){
  const drift=smooth(0,.9,dt)*smooth(0,.9,duration-dt);
  actor.g.position.x=rootPose.p.x+.12*(.5-.5*Math.cos(dt*.7))*drift;
  actor.g.position.z=rootPose.p.z+.06*Math.sin(dt*.6)*drift;
  actor.g.position.y=rootPose.p.y;actor.g.updateWorldMatrix(true,true);
  if(head?.parent){save(head);
   const facing=goal=>{const local=head.parent.worldToLocal(goal.clone()).sub(head.position);
    const yaw=clamp(Math.atan2(local.x,local.z),-.65,.65),pitch=clamp(-Math.atan2(local.y,Math.hypot(local.x,local.z)),-.22,.22);
    return headPose.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')));};
   const desired=facing(K.camera.position);
   const glance=center?smooth(2.1,2.9,dt)*(1-smooth(3.4,4.2,dt)):0;
   if(center)desired.slerp(facing(center),glance*.85);
   // Absolute-time easing: no target switch and no dependence on the previous
   // frame, including the native gesture reset halfway through a shot.
   head.quaternion.copy(headPose).slerp(desired,smooth(0,.8,dt)*smooth(0,.8,duration-dt));
  }
  // Preserve native arm gestures. A generic shoulder aim twisted rigid Cozy
  // segments; precise pointing needs a rig-specific elbow/hand solver.
  if(cavity){const word=s.words.find(w=>tc>=Number(w.inicio)&&tc<Number(w.fim));
   if(word){const phase=(tc-Number(word.inicio))/Math.max(.03,Number(word.fim)-Number(word.inicio));const open=Math.sin(Math.PI*phase);
    if(open>.2){mouth.visible=false;cavity.visible=true;tongue.visible=true;const w=cavity.userData.width;
     cavity.scale.set(w*.42,w*(.07+.16*open),1);tongue.scale.set(w*.22,w*.045,1);}
   }
  }
 }
 let arrow=false;
 if(center&&!onActor&&dt>1&&dt<duration-.5&&!cfg.focusShots.includes(s.id)){
  const terms=norm(displayTarget(s.target)).split(/[^a-z0-9]+/).filter(w=>w.length>=3);
  const aliases={sensores:['sensor','sensores','detector','luz'],transporte:['transporte','rolete','roletes','cedula','nota'],dispensador:['dispensador','saida','bandeja']};
  const words=[...terms,...(aliases[s.target]||[])];
  const cue=s.words.find(w=>words.includes(norm(w.texto).replace(/[^a-z0-9]/g,'')))||{inicio:s.start+1.05};
  if(cue&&tc>=Number(cue.inicio)&&tc<Number(cue.inicio)+4.5){const p=center.clone().project(K.camera);
   if(p.z>-1&&p.z<1&&Math.abs(p.x)<.85&&p.y>-.55&&p.y<.65){
    // Keep the label on one side: crossing screen center must not flip it.
    const x=(p.x+1)*540,y=(1-p.y)*960,side=-1,sx=clamp(x-135,120,960),sy=y-110;
    line.setAttribute('d',`M ${sx} ${sy} L ${x} ${y} M ${x+side*22} ${y-3} L ${x} ${y} L ${x+side*7} ${y-23}`);
    caption.setAttribute('x',sx);caption.setAttribute('y',sy-20);caption.textContent=displayTarget(s.target).slice(0,32);overlay.style.display='block';arrow=true;
   }
  }
 }
 actor?.g?.updateWorldMatrix(true,true);
 window.AUTOSHORTS_PRESENTATION_FRAME={shot:s.id,time:tc,actor:onActor,mouth:!!cavity?.visible,arrow};
 return result;
};
})();
