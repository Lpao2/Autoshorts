/* AutoShorts 038 — trusted optional C38/A04 per-shot actor direction. */
;(function(){'use strict';
const cfg=__COZY_CONFIG__;
const C38NS='MPCozyGestoApresentacaoV1',A04NS='MPCozyDirecaoOlharV1';
const presets=new Set(['apresentar_bilateral','apresentar_esquerda','apresentar_direita','olhar_camera','olhar_esquerda','olhar_direita','apresentar_e_olhar']);
if(!window.CENA||typeof window.CENA.montar!=='function'||typeof window.CENA.cena!=='function')throw Error('Cozy CENA API changed');
if(!cfg.motion.every(m=>presets.has(m.preset)))throw Error('Unapproved Cozy selection');
const originalMount=window.CENA.montar,originalScene=window.CENA.cena;
const pivotNames=['ombroE','cotoveloE','ombroD','cotoveloD','rig-cabeca'];
const delta=[[-.22,0,.64],[-.1,0,.34],[-.22,0,-.64],[-.1,0,-.34]];
let segments=[],actor=null,activeDriver=null;
function nodeAt(root,path){let n=root;for(const ix of path){if(!Number.isSafeInteger(ix)||ix<0||!n?.children?.[ix])throw Error('Cozy pivot missing');n=n.children[ix]}return n}
function rigs(a){
  const pins=cfg.pivots;
  if(!Array.isArray(pins)||pins.length!==5)throw Error('Cozy rig identity invalid');
  return pins.map((p,i)=>{
    if(p.name!==pivotNames[i]||p.type!=='Group'||!Array.isArray(p.path)||!p.path.length)throw Error('Cozy rig contract not pinned');
    const n=nodeAt(a.g,p.path);
    if(n.name!==p.name||n.type!==p.type)throw Error('Cozy native rig changed');
    return {node:n,role:i<4?['bracoE','antebracoE','bracoD','antebracoD'][i]:'cabeca',
      path:p.path,name:p.name,type:p.type};
  });
}
function createDriver(a,pins,preset,length){
  if(!Number.isFinite(length)||length<3||length>160)throw Error('Cozy shot length unsafe');
  const C=K[C38NS],A=K[A04NS];
  if(C?.VERSION!=='1.0.0'||A?.VERSION!=='1.0.0')throw Error('Cozy original source API changed');
  const gesture=preset.startsWith('apresentar_');
  const gaze=preset.startsWith('olhar_')||preset==='apresentar_e_olhar';
  const variant=preset==='apresentar_esquerda'?'esquerda':preset==='apresentar_direita'?'direita':'bilateral';
  const start=Math.min(.7,length*.14),end=length-start,span=end-start;
  const arms=pins.slice(0,4).map((p,i)=>({role:p.role,path:p.path,name:p.name,type:p.type,delta:delta[i],limite:.95}));
  const h=pins[4],head=[{role:'cabeca',path:h.path,name:h.name,type:h.type,
    frente:'+Z',yaw:[-.7,.7],pitch:[-.4,.4],peso:.85,politica:'preservar'}];
  const phases={antecipacao:Math.min(.3,span*.15),abertura:Math.min(.75,span*.25),retorno:Math.min(.9,span*.25)};
  const gs=gesture?[{id:'gesto_1',inicio:start,fim:end,variante:variant,intensidade:.8,...phases}]:[];
  let drv=C.criar(a,{duracao:length,trechos:gs},{calibrado:true,mapa:arms});
  if(gaze){
    const pos=new window.THREE.Vector3();a.g.getWorldPosition(pos);
    const target=preset==='olhar_esquerda'?{tipo:'ponto',ponto:[pos.x-2.1,pos.y+1.55,pos.z+3.2]}:
      preset==='olhar_direita'?{tipo:'ponto',ponto:[pos.x+2.1,pos.y+1.55,pos.z+3.2]}:{tipo:'camera'};
    drv=A.criar(a,{duracao:length,trechos:[{inicio:start,fim:end,entrada:Math.min(.8,span*.2),saida:Math.min(.9,span*.2),intensidade:.92,alvo:target}]},
      {driver:drv,mapa:head,contexto:{camera:K.camera}});
  }
  return drv;
}
window.CENA.montar=function(timeline){
  const result=originalMount.call(this,timeline);
  actor=window.CENA.atoresNarrativos?.protagonista;
  if(!actor?.g?.isObject3D||typeof actor.atuar!=='function'||typeof actor.restaurarPose!=='function')throw Error('Compiled native actor unavailable');
  if(typeof K[cfg.factory]?.criar!=='function')throw Error('Pinned actor factory unavailable');
  const pins=rigs(actor);
  const lookup=new Map(cfg.motion.map(m=>[m.shot_id,m.preset]));
  segments=[];const shots=cfg.shots;
  if(timeline.frases.length!==shots.length)throw Error('Cozy timeline length changed');
  for(let i=0;i<shots.length;i++){
    const s=shots[i],f=timeline.frases[i];
    if(f.plano!==s.id)throw Error('Cozy shot identity changed');
    if(!lookup.has(s.id))continue;
    if(!['ator','cta'].includes(s.camera))throw Error('Cozy motion outside actor shot');
    const start=i===0?0:f.inicio,end=timeline.frases[i+1]?.inicio??timeline.total;
    const duration=end-start;
    const drv=createDriver(actor,pins,lookup.get(s.id),duration);
    segments.push({shot:s.id,start,end,preset:lookup.get(s.id),driver:drv});
  }
  if(segments.length!==cfg.motion.length)throw Error('Cozy shots unavailable in runtime');
  for(const item of segments)item.driver.restaurar();
  activeDriver=null;
  window.AUTOSHORTS_COZY_SETUP={factory:cfg.factory,segments:segments.map(s=>({shot:s.shot,preset:s.preset,start:s.start,end:s.end}))};
  return result;
};
window.CENA.cena=function(tc,t,cover){
  if(activeDriver){activeDriver.restaurar();activeDriver=null;}
  const result=originalScene.apply(this,arguments);
  window.AUTOSHORTS_COZY_FRAME={active:false,time:tc};
  if(cover||window.AUTOSHORTS_COZY_DISABLE)return result;
  const absolute=Number(tc);if(!Number.isFinite(absolute))return result;
  const segment=segments.find(s=>absolute>=s.start&&absolute<s.end);
  if(segment){
    const local=absolute-segment.start;
    segment.driver.atualizar(local);activeDriver=segment.driver;
    window.AUTOSHORTS_COZY_FRAME={active:true,time:absolute,shot:segment.shot,preset:segment.preset,
      headYaw:actor.g.getObjectByName('rig-cabeca')?.rotation?.y??null};
  }
  return result;
};
})();
