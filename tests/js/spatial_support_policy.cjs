"use strict";
const assert = require('node:assert/strict');
const {evaluateSpatialSupports, effectivelyVisible} = require('../../src/autoshorts/assets/spatial-support-policy.js');
function group(visible=true,parent=null) {
  return {isObject3D:true,visible,parent,traverse(fn){fn(this);}};
}
function check(obj,surface,{pending=false,issue=false}={}) {
  const sup={id:'sample_on_tray',object:obj,surface};
  const calls=[];
  const evaluate = s => {calls.push(s.supports.slice());return issue && s.supports.length ? [{kind:'spatial_support',id:sup.id}] : [];};
  const assembly = pending ? {pendingSupport(){return true;}} : null;
  return { result:evaluateSpatialSupports({version:1,supports:[sup],pairs:[]},assembly,3.5,evaluate),calls };
}
let r = check(group(false),group(false),{issue:true});
assert.equal(r.result.issues.length,0);assert.equal(r.calls[0].length,0);
assert.equal(r.result.states[0].state,'inactive_object');
r = check(group(false),group(true),{issue:true});
assert.equal(r.result.issues.length,0);assert.equal(r.calls[0].length,0);
r = check(group(true),group(false));
assert.equal(r.result.issues[0].kind,'spatial_support_surface_absent');
assert.equal(r.calls[0].length,0);
r = check(group(true),group(true),{issue:true});
assert.equal(r.result.issues[0].kind,'spatial_support');
assert.equal(r.calls[0].length,1);
r = check(group(true),group(true));
assert.equal(r.result.issues.length,0);assert.equal(r.calls[0].length,1);
r = check(group(true),group(false),{pending:true});
assert.equal(r.result.issues.length,0);
assert.equal(r.result.states[0].state,'pending_installation');
let parent=group(false),child=group(true,parent);
assert.equal(effectivelyVisible(child),false);
const visual=group(true);visual.traverse=fn=>{fn(visual);fn({isMesh:true,visible:false,parent:visual});};
assert.equal(effectivelyVisible(visual),false);
r=check({notObject3D:true},group(true),{issue:true});
assert.equal(r.result.states[0].state,'unresolved_reference');
assert.equal(r.result.issues[0].kind,'spatial_support');
console.log('spatial_support_policy: 9 verificações passaram');
