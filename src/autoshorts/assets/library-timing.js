/* Absolute-time integration of declarative mechanism speeds, including rewind. */
(function(root){'use strict';
function curveSchedule(shots,t){
 if(!Array.isArray(shots)||!shots.length||!Number.isFinite(t))throw Error('Invalid motion schedule');
 let integral=0,value=shots[0].action==='curva'?.55:0;
 for(let i=0;i<shots.length;i++){
  const s=shots[i],duration=s.end-s.st;if(!(duration>0))throw Error('Invalid shot interval');
  if(t<s.st)break;
  const target=s.action==='curva'?.55:0,previous=i?(shots[i-1].action==='curva'?.55:0):target;
  const x=Math.max(0,Math.min(duration,t-s.st)),ramp=Math.min(1.5,duration*.25),u=Math.min(1,x/ramp);
  integral+=previous*Math.min(x,ramp)+(target-previous)*ramp*(u*u*u-.5*u*u*u*u)+target*Math.max(0,x-ramp);
  value=previous+(target-previous)*(3*u*u-2*u*u*u);
  if(t<s.end)break;
 }
 return {value,integral};
}
const api=Object.freeze({curveSchedule});if(typeof module!=='undefined')module.exports=api;
root.AutoShortsLibraryTiming=api;
})(typeof window==='undefined'?globalThis:window);
