/* Shared shell inspection: material-only, absolute-time and reversible. */
;(function(){'use strict';
const cfg=__INSPECTION_CONFIG__,mount=CENA.montar,frame=CENA.cena;
let segments=[],shells=[];
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
CENA.montar=function(timeline){
 const result=mount.apply(this,arguments);shells=[];
 segments=cfg.shots.map((s,i)=>({...s,start:timeline.frases[i].inicio,end:timeline.frases[i+1]?.inicio??timeline.total}));
 const seen=new Set();
 for(const [id,obj] of Object.entries(CENA.objetosNarrativos||{})){
  // Named housings only; never dissolve coils, cores, floors or the actor.
  if(!/carcaca|carcaça|tampa|cobertura|casco/i.test(id)||!obj?.traverse)continue;
  obj.traverse(n=>{if(!n.isMesh||seen.has(n))return;seen.add(n);
   n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();
   const materials=Array.isArray(n.material)?n.material:[n.material];
   shells.push({id,node:n,materials,base:materials.map(m=>({opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite})),cast:n.castShadow});
  });
 }
 return result;
};
CENA.cena=function(t){
 const result=frame.apply(this,arguments),s=segments.find(s=>t>=s.start&&t<s.end);
 const internal=['detalhe','conjunto'].includes(s?.camera)&&!/carcaca|carcaça|tampa|cobertura|casco|base|terminal/i.test(s.target);
 const blend=internal?smooth((t-s.start)/.65)*smooth((s.end-t)/.65):0;
 for(const entry of shells){entry.materials.forEach((m,i)=>{const b=entry.base[i];
  m.opacity=b.opacity*(1-.86*blend);m.transparent=b.transparent||blend>0;m.depthWrite=blend>0?false:b.depthWrite;
 });entry.node.castShadow=blend>.1?false:entry.cast;}
 window.AUTOSHORTS_INSPECTION_FRAME={shot:s?.id,shells:shells.length,blend};
 return result;
};
})();
