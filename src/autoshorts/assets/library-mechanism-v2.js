/* Source-native control path: no replacement geometry, frame-order independent. */
;(function(){'use strict';
const cfg=__MECHANISM_CONFIG__,mount=CENA.montar;
let segments=[];
function sample(t,namespace){
 if(namespace!==cfg.namespace)return {time:t,controls:{}};
 let elapsed=0,current=null;
 for(const s of segments){
  if(t<s.start)break;
  const dt=Math.min(t,s.end)-s.start;
  // In a detail, run slowly then hold the demonstrated pose for inspection.
  elapsed+=s.camera==='detalhe'?Math.min(dt,s.duration*.4)*.55:
           s.camera==='conjunto'?dt*.75:0;
  if(t<s.end){current=s;break;}
 }
 const controls={corte:true,transparencia:0,destaque:null};
 if(current?.camera==='detalhe'){
  controls.destaque=current.target;
  controls.transparencia=cfg.outer.includes(current.target)?0:.65;
 }
 const result={time:elapsed,controls};
 window.AUTOSHORTS_MECHANISM_FRAME={namespace,time:t,mechanismTime:elapsed,shot:current?.id,...controls};
 return result;
}
window.AutoShortsMechanismV2={sample};
CENA.montar=function(timeline){
 segments=cfg.shots.map((s,i)=>{const start=i?timeline.frases[i].inicio:0,end=timeline.frases[i+1]?.inicio??timeline.total;return {...s,start,end,duration:end-start};});
 const result=mount.apply(this,arguments);
 window.AUTOSHORTS_MECHANISM_SETUP={namespace:cfg.namespace,controls:['corte','transparencia','destaque'],timing:'slow_then_hold_in_details'};
 return result;
};
})();
