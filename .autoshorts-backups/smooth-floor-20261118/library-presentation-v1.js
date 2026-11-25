/* Shared presentation layer: deterministic, no camera/light changes or generated JS. */
;(function(){'use strict';
const cfg=__PRESENTATION_CONFIG__,T=window.THREE,oldMount=CENA.montar,oldFrame=CENA.cena;
let actor,head,mouth,rig,cavity,tongue,rootPose,headPose,segments=[],overlay,line,caption,previous=[];
const anchors=new Map();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function visible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;}
function restore(){for(const [o,q] of previous)o.quaternion.copy(q);previous=[];
 if(actor&&rootPose){actor.g.position.copy(rootPose.p);actor.g.quaternion.copy(rootPose.q);}
 if(mouth)mouth.visible=true;if(cavity)cavity.visible=false;if(tongue)tongue.visible=false;
}
function save(o){previous.push([o,o.quaternion.clone()]);}
CENA.montar=function(timeline){
 const result=oldMount.apply(this,arguments);actor=CENA.atoresNarrativos?.protagonista;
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
  if(!box.isEmpty())anchors.set(target,target.worldToLocal(box.getCenter(new T.Vector3())));
 }
 const ns='http://www.w3.org/2000/svg';overlay=document.createElementNS(ns,'svg');
 overlay.setAttribute('viewBox','0 0 1080 1920');overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:8';
 line=document.createElementNS(ns,'path');line.setAttribute('stroke','#ffd36b');line.setAttribute('stroke-width','8');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');line.setAttribute('fill','none');line.style.filter='drop-shadow(0 2px 3px #000)';overlay.appendChild(line);
 caption=document.createElementNS(ns,'text');caption.setAttribute('fill','#fff');caption.setAttribute('stroke','#182936');caption.setAttribute('stroke-width','7');caption.setAttribute('paint-order','stroke');caption.setAttribute('font-size','29');caption.setAttribute('font-weight','800');caption.setAttribute('text-anchor','middle');overlay.appendChild(caption);K.palco.appendChild(overlay);overlay.style.display='none';
 window.AUTOSHORTS_PRESENTATION_SETUP={version:1,head:!!head,mouth:!!cavity||!!window.AUTOSHORTS_MOUTH_SETUP,actor:!!actor};
 return result;
};
CENA.cena=function(tc,t,cover){
 restore();const result=oldFrame.apply(this,arguments);overlay.style.display='none';
 const s=segments.find(s=>tc>=s.start&&tc<s.end);if(!s||cover)return result;
 const dt=tc-s.start,duration=s.end-s.start,envelope=Math.min(1,dt/.7,(duration-dt)/.7);
 const target=CENA.objetosNarrativos?.[s.target];const onActor=['ator','cta'].includes(s.camera);
 let center=null;if(target?.isObject3D&&visible(target)&&anchors.has(target)){
  target.updateWorldMatrix(true,true);center=target.localToWorld(anchors.get(target).clone());
 }
 if(actor&&onActor){
  actor.g.position.x=rootPose.p.x+.018*Math.sin(tc*1.3)*envelope;
  actor.g.position.y=rootPose.p.y+.006*Math.sin(tc*2.1)*envelope;actor.g.updateWorldMatrix(true,true);
  if(head?.parent){save(head);const goal=K.camera.position.clone();
   if(center&&dt>2.5&&dt<3.6)goal.copy(center);
   const local=head.parent.worldToLocal(goal).sub(head.position);const yaw=clamp(Math.atan2(local.x,local.z),-.65,.65),pitch=clamp(-Math.atan2(local.y,Math.hypot(local.x,local.z)),-.22,.22);
   const desired=headPose.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')));head.quaternion.slerp(desired,.9*envelope);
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
  const terms=norm(s.target.replace(/([a-z])([A-Z])/g,'$1 $2')).split(/[^a-z0-9]+/).filter(w=>w.length>=3);
  const cue=s.words.find(w=>terms.some(term=>norm(w.texto).replace(/[^a-z0-9]/g,'')===term));
  if(cue&&tc>=Number(cue.inicio)&&tc<Number(cue.inicio)+2.6){const p=center.clone().project(K.camera);
   if(p.z>-1&&p.z<1&&Math.abs(p.x)<.85&&p.y>-.55&&p.y<.65){
    // Keep the label on one side: crossing screen center must not flip it.
    const x=(p.x+1)*540,y=(1-p.y)*960,side=-1,sx=clamp(x-135,120,960),sy=y-110;
    line.setAttribute('d',`M ${sx} ${sy} L ${x} ${y} M ${x+side*22} ${y-3} L ${x} ${y} L ${x+side*7} ${y-23}`);
    caption.setAttribute('x',sx);caption.setAttribute('y',sy-20);caption.textContent=s.target.replace(/_/g,' ').slice(0,32);overlay.style.display='block';arrow=true;
   }
  }
 }
 actor?.g?.updateWorldMatrix(true,true);
 window.AUTOSHORTS_PRESENTATION_FRAME={shot:s.id,time:tc,actor:onActor,mouth:!!cavity?.visible,arrow};
 return result;
};
})();
