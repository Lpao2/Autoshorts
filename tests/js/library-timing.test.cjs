const {test}=require('node:test'),a=require('node:assert/strict');
const {curveSchedule}=require('../../src/autoshorts/assets/library-timing.js');
const shots=[{st:0,end:8,action:'reta'},{st:8,end:18,action:'curva'},{st:18,end:30,action:'reta'}];
test('integrated wheel phase is continuous and derivative matches commanded speed',()=>{
 for(let t=.05;t<29.9;t+=.037){const dt=1e-5,s=curveSchedule(shots,t),lo=curveSchedule(shots,t-dt),hi=curveSchedule(shots,t+dt);
  a.ok(Math.abs((hi.integral-lo.integral)/(2*dt)-s.value)<1e-6);
  const left=t-s.integral,right=t+s.integral;a.ok(Math.abs((left+right)/2-t)<1e-10);
 }
 for(const t of [8,9.5,18,19.5])a.ok(Math.abs(curveSchedule(shots,t+1e-6).integral-curveSchedule(shots,t-1e-6).integral)<2e-6);
});
test('rewind does not change phase and stopped difference remains zero',()=>{
 const expected=curveSchedule(shots,13.4);curveSchedule(shots,28);a.deepEqual(curveSchedule(shots,13.4),expected);
 a.equal(curveSchedule(shots,4).integral,0);
});
