const assert=require('node:assert/strict');const fs=require('node:fs');
const api=require(process.argv[2]);const spec=JSON.parse(fs.readFileSync(process.argv[3]));const runtime=api.create(spec);
for(const t of [0,8,8.7,9.4,15,24,24.7,25.4,30]){const a=runtime.sample(t);runtime.sample(34);runtime.sample(1);assert.deepEqual(runtime.sample(t),a);}
for(const e of spec.events){assert.ok(Math.abs(runtime.sample(e.start-1e-7).sourceTime-runtime.sample(e.start).sourceTime)<1e-5);assert.ok(Math.abs(runtime.sample(e.end-1e-7).sourceTime-runtime.sample(e.end).sourceTime)<1e-5);}
assert.equal(runtime.sample(24.7).branch,1);assert.equal(runtime.sample(25.4).state.column,true);


for(const e of spec.events){assert.equal(runtime.sample(e.start+.2).cameraTime,runtime.sample(e.end-.2).cameraTime);}
