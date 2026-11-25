/* Candidate shared effects runtime: geometry and scale are supplied by trusted adapters, never by the writer. */
(function(){'use strict';
const K=window.K,T=window.THREE;
function bind({arrows=[],dimensions=[],metersPerSceneUnit=null}={}){
 const before=new Set(K.scene.children);
 const a=arrows.length?K.didacticArrowsV1.createPlan({arrows}).bindNative():null;
 const arrowNodes=K.scene.children.filter(n=>!before.has(n));
 if(arrows.length&&arrowNodes.length!==arrows.length)throw Error("Unexpected native arrow bindings");
 const d=dimensions.length?K.dimensionsRulersV1.createPlan({metersPerSceneUnit,dimensions}).bindNative({parent:K.scene}):null;
 return Object.freeze({apply(t){const arrow_calls=a?a.apply(t,{afterReset:true}).calls:0,dimension_calls=d?d.apply(t,{afterReset:true}).calls:0;return {arrow_calls,dimension_calls,arrow_visible:arrowNodes.filter(n=>n.visible).length};},stop(){if(a)a.stop();if(d)d.stop();}});
}
function focus({shot,box,at,end}){
 if(!box?.isBox3||box.isEmpty()||!Number.isFinite(at)||!Number.isFinite(end)||end-at<.25)throw Error('Invalid admitted focus anchor');
 const v=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),scale=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(scale)||scale<.03)throw Error('Invalid focus geometry');
 const length=Math.min(.35,Math.max(.06,scale*.12));
 const tip=[v.x,box.max.y,v.z],origin=[v.x,box.max.y+length,v.z];
 return {id:'focus_'+shot,semantic:'direction',intervals:[{start:at,end}],keyframes:[{time:0,origin,tip}]};
}
K.AutoShortsEffectsCandidateV1=Object.freeze({bind,focus});
})();
