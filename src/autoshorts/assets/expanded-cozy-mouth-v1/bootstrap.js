/* AutoShorts 050: explicit illustrative mouth poses on verified native Cozy rigs.
   Deliberately no audio, speech synthesis, phoneme alignment, or TTS. */
;(function(){'use strict';
const cfg=__MOUTH_CONFIG__;
if(!window.CENA || typeof window.CENA.montar!=='function' || typeof window.CENA.cena!=='function')
  throw Error('Mouth: native CENA API unavailable');
if(!window.THREE || !window.K)throw Error('Mouth: Three runtime unavailable');
if(!Array.isArray(cfg.motion) || cfg.motion.length>2 || cfg.motion.some(m=>m.mode!=='illustrative'))
  throw Error('Mouth: unapproved config');
const oldMount=window.CENA.montar,oldScene=window.CENA.cena;
let state=null,segments=[];
function clear(){
 if(!state)return;
 pose('REST');
 const a=state;
 a.mouth.visible=a.originalVisible;
 a.rig.remove(a.cavity);a.rig.remove(a.tongue);
 a.cavity.geometry.dispose();a.tongue.geometry.dispose();
 a.dark.dispose();a.red.dispose();state=null;segments=[];
}
function pose(shape){
 if(!state)return;
 const a=state;
 if(!['REST','A','E','O','MBP'].includes(shape))throw Error('Mouth viseme unknown');
 // Camera may change from the initialization angle; keep the overlay on the visible side.
 a.rig.updateWorldMatrix(true,true);
 const facing=new THREE.Vector3(0,0,1).transformDirection(a.rig.matrixWorld);
 const at=a.rig.getWorldPosition(new THREE.Vector3());
 const dir=facing.dot(K.camera.position.clone().sub(at))>=0?1:-1;
 if(dir!==a.signed){
   a.signed=dir;
   a.cavity.position.z=a.local.z+dir*a.depth;
   a.tongue.position.z=a.local.z+dir*(a.depth+.003);
   a.cavity.rotation.y=dir<0?Math.PI:0;
   a.tongue.rotation.y=dir<0?Math.PI:0;
 }
 const open=shape!=='REST'&&shape!=='MBP';
 a.mouth.visible=a.originalVisible&&!open;
 a.cavity.visible=open;a.tongue.visible=open&&shape==='A';
 const rat=shape==='A'?[.45,.27]:shape==='E'?[.52,.125]:shape==='O'?[.24,.24]:[.01,.01];
 a.cavity.scale.set(a.width*rat[0],a.width*rat[1],1);
 a.tongue.scale.set(a.width*.24,a.width*.06,1);
}
function setUp(actor){
 if(!actor?.g?.isObject3D || typeof actor.restaurarPose!=='function')throw Error('Mouth actor missing');
 const root=actor.g,rig=root.getObjectByName('rig-boca');
 const mouth=root.getObjectByName('lote-rigido-rig-boca');
 if(!rig?.isGroup || !mouth?.isMesh || !mouth.geometry || !rig.getObjectByName(mouth.name))
   throw Error('Mouth pinned rig not found');
 root.updateWorldMatrix(true,true);
 const box=new THREE.Box3().setFromObject(mouth);
 if(box.isEmpty())throw Error('Mouth geometry empty');
 const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
 const local=rig.worldToLocal(center.clone());
 const scale=rig.getWorldScale(new THREE.Vector3());
 const origWidth=Math.abs(size.x/(scale.x||1));
 if(!Number.isFinite(origWidth)||origWidth<.005||origWidth>.7)throw Error('Mouth width outside calibration');
 const width=Math.max(.07,Math.min(.22,origWidth*.88));
 const rigWorld=rig.getWorldPosition(new THREE.Vector3());
 const normal=new THREE.Vector3(0,0,1).transformDirection(rig.matrixWorld);
 const signed=normal.dot(K.camera.position.clone().sub(rigWorld))>=0?1:-1;
 const depth=Math.max(.012,Math.min(.035,width*.15));
 const dark=new THREE.MeshBasicMaterial({color:0x2b1721,side:THREE.DoubleSide,depthTest:true,depthWrite:true});
 const red=new THREE.MeshBasicMaterial({color:0xb85c68,side:THREE.DoubleSide,depthTest:true,depthWrite:true});
 const cavity=new THREE.Mesh(new THREE.CircleGeometry(1,36),dark);
 const tongue=new THREE.Mesh(new THREE.CircleGeometry(1,30),red);
 cavity.name='autoshorts-050-mouth-cavity';tongue.name='autoshorts-050-mouth-tongue';
 cavity.position.set(local.x,local.y,local.z+signed*depth);
 tongue.position.set(local.x,local.y-width*.055,local.z+signed*(depth+.003));
 if(signed<0){cavity.rotation.y=Math.PI;tongue.rotation.y=Math.PI}
 rig.add(cavity);rig.add(tongue);
 state={actor,rig,mouth,cavity,tongue,dark,red,width,local,depth,signed,originalVisible:mouth.visible};
 pose('REST');
}
function normalizeWord(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()}
function choose(s){
 const w=normalizeWord(s).replace(/[^A-Z]/g,'');
 if(!w)return 'REST';
 if(/^[BMP]/.test(w))return 'MBP';
 const match=w.match(/[AEIOU]/);
 return !match?'MBP':match[0]==='A'?'A':('EI'.includes(match[0])?'E':'O');
}
function parseTimeline(timeline){
 const shots=cfg.shots,chosen=new Set(cfg.motion.map(x=>x.shot_id));
 if(!Array.isArray(timeline.frases)||timeline.frases.length!==shots.length)
   throw Error('Mouth: timeline structure changed');
 segments=[];
 for(let i=0;i<shots.length;i++){
  const shot=shots[i],f=timeline.frases[i];
  if(f.plano!==shot.id)throw Error('Mouth: shot identity changed');
  if(!chosen.has(shot.id))continue;
  if(!['ator','cta'].includes(shot.camera))throw Error('Mouth only for actor/CTA shots');
  const start=i===0?0:Number(f.inicio);
  const end=i+1<shots.length?Number(timeline.frases[i+1].inicio):Number(timeline.total);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>160)
    throw Error('Mouth invalid segment duration');
  let words=[];
  if(Array.isArray(f.palavras) && f.palavras.length){
   words=f.palavras.filter(w=>typeof w.texto==='string'&&Number.isFinite(Number(w.inicio))&&Number.isFinite(Number(w.fim)))
     .map(w=>({s:Number(w.inicio),e:Number(w.fim),shape:choose(w.texto)}))
     .filter(w=>w.e>w.s && w.s>=start-.01 && w.e<=end+.01);
  }
  if(!words.length){
   const tokens=String(f.texto||'').trim().split(/\s+/).filter(Boolean).slice(0,110);
   const step=Math.min(.46,Math.max(.23,(end-start-.3)/Math.max(1,tokens.length)));
   words=tokens.map((w,j)=>({s:start+.15+j*step,e:Math.min(end,start+.15+(j+1)*step),shape:choose(w)}))
       .filter(w=>w.e>w.s);
  }
  segments.push({shot:shot.id,start,end,words});
 }
 if(segments.length!==chosen.size)throw Error('Mouth requested shot not found');
}
window.CENA.montar=function(timeline){
 clear();const ret=oldMount.apply(this,arguments);
 const actor=window.CENA.atoresNarrativos?.protagonista;
 if(typeof K[cfg.factory]?.criar!=='function')throw Error('Mouth actor factory unavailable');
 setUp(actor);parseTimeline(timeline);
 window.AUTOSHORTS_MOUTH_SETUP={factory:cfg.factory,mode:'illustrative',
   segments:segments.map(s=>({shot:s.shot,start:s.start,end:s.end,words:s.words.length}))};
 return ret;
};
window.CENA.cena=function(tc,t,cover){
 pose('REST');
 const ret=oldScene.apply(this,arguments);
 window.AUTOSHORTS_MOUTH_FRAME={active:false,shape:'REST',time:tc};
 if(cover||window.AUTOSHORTS_MOUTH_DISABLE||!state)return ret;
 const x=Number(tc);if(!Number.isFinite(x))return ret;
 const seg=segments.find(s=>x>=s.start&&x<s.end);
 if(!seg)return ret;
 const word=seg.words.find(w=>x>=w.s&&x<w.e);
 if(!word)return ret;
 const u=(x-word.s)/(word.e-word.s);
 const shape=u<.12||u>.88?'MBP':word.shape;
 pose(shape);
 window.AUTOSHORTS_MOUTH_FRAME={active:shape!=='REST',shape,time:x,shot:seg.shot,mode:'illustrative'};
 return ret;
};
})();
