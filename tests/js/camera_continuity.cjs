const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const A=require('../../src/autoshorts/assets/camera-continuity.js').createAPI(T);
const timeline={total:12,frases:[{inicio:0,plano:'a'},{inicio:4,plano:'b'},{inicio:8,plano:'c'}],roteiro:{direcaoVisual:{cameraMotion:'steady',transitions:'continuous-v1'}}};
const editing={cuts:[{time:4,reason:'Mostrar outra peça no mesmo mecanismo.'},
 {time:8,kind:'strategic',category:'tempo_local',reason:'A história avança para outro local após a experiência.'}]};
const planned=A.plan(timeline,editing);
assert.equal(planned.converted_cuts.length,1);assert.equal(planned.approved_cuts.length,1);
assert.equal(planned.segments[0].mode,'smooth');assert.equal(planned.segments[1].mode,'cut');
assert.equal(planned.effective_editing.plans.a.shot,planned.effective_editing.plans.b.shot);
assert.notEqual(planned.effective_editing.plans.b.shot,planned.effective_editing.plans.c.shot);
assert.equal(A.plan(timeline,{cuts:[{time:4,kind:'strategic',category:'new_information',reason:'Mostrar outra peça no mesmo mecanismo.'}]}).approved_cuts.length,0);
assert.equal(A.plan(timeline,{cuts:[{time:20}]}).issues.length,1);
assert.throws(()=>A.plan({...timeline,frases:[{inicio:4},{inicio:0}]}),/sorted/);
let draws=0,drawn;
const camera=new T.PerspectiveCamera(40,1080/1920,.1,100),actor={position:0};
const K={camera,renderer:{render(s,c){draws++;drawn=A.pose(c);}},
 blocos(tl){return tl.frases.map((f,i)=>({...f,ate:tl.frases[i+1]?.inicio??tl.total}));},
 preparar(tl){this.tl=tl;},render(){this.renderer.render(null,this.camera);},
 quadro(t){this.tc=t;actor.position=t;this.camera.position.set(t<4?0:t<8?8:-3,2,10);this.camera.lookAt(0,1,0);this.render();}};
const context={K,THREE:T,CENA:{cameraEditing:editing}};
for(const file of ['camera-continuity.js','visual-direction.js'])vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/'+file),'utf8'),context);
K.preparar(timeline);K.quadro(4);
assert.equal(draws,1,'precompute never renders GPU frames');
assert.ok(Math.abs(drawn.position[0]-4)<1e-8,'actual draw uses the middle pose');
assert.equal(actor.position,4,'scene state restored to requested absolute time');
assert.equal(K.cameraContinuityV1.stats.precompute_frames,2);
K.quadro(3.999);const before=drawn;K.quadro(4.001);const after=drawn;
assert.ok(new T.Vector3(...before.position).distanceTo(new T.Vector3(...after.position))<.03,'phrase boundary has no jump');
K.quadro(7.999);const preCut=drawn.position[0];K.quadro(8.001);assert.ok(Math.abs(drawn.position[0]-preCut)>10,'strategic cut preserved');
K.quadro(3.8);const sought=drawn;K.quadro(10);K.quadro(3.8);assert.deepEqual(drawn,sought,'seek deterministic');
K.preparar({...timeline,roteiro:{}});K.quadro(4);assert.equal(drawn.position[0],8,'legacy episode retains its original edit');
assert.equal(K.cameraContinuityV1.stats.precompute_frames,0);
K.preparar(timeline);const render=K.render;K.renderer.render=()=>{throw Error('draw failed')};
assert.throws(()=>K.quadro(4),/draw failed/);assert.equal(K.render,render,'render function restored after failure');
console.log('Continuous boundary, no extra GPU draws, state restoration, random seek, strategic cuts and legacy behavior passed');
// A script's explicit observation pause survives the effective runtime edit map.
const pause=A.plan({...timeline,roteiro:{frases:[{plano:'b',hold:true,camera:{intent:'manter',reason:'Observar o vão e as peças enquanto a explicação prossegue.'}}]}},{plans:{b:{intent:'manter'}}});
assert.equal(pause.effective_editing.plans.b.hold,true);
assert.equal(pause.effective_editing.plans.b.intent,'manter');
assert.ok(pause.effective_editing.plans.b.reason.includes('vão'));
assert.equal(pause.effective_editing.plans.a.hold,false,'no inferred pause without declaration');
// The renderer can reuse the final scene for a closing card, including 0 seconds.
for(const seconds of [0,.8]){
 const tl={total:8+seconds,roteiro:{frases:[{plano:'a'},{plano:'b',hold:true}],cauda:{plano:'b',segundos:seconds}},frases:[{plano:'a',inicio:0,fim:3.8},{plano:'b',inicio:4,fim:7.8},{plano:'b',inicio:8,fim:8+seconds,texto:'',palavras:[]}]};
 const p=A.plan(tl,{});
 assert.equal(A.closingTail(tl,2),true);
 assert.equal(p.effective_editing.plans.b.hold,true,'tail does not overwrite the speech plan');
 if(seconds===0)assert.equal(p.segments.length,1,'zero-length tail creates no camera transition');
 const blocks=K.blocos(tl);
 assert.equal(blocks.length,seconds===0?2:3,'zero-second marker must not create a 0/0 animation block');
 assert.ok(blocks.every(b=>b.ate>b.inicio));
 tl.frases[2].texto='Speech cannot be disguised as a closing marker';
 assert.equal(A.closingTail(tl,2),false);
 if(seconds===0)assert.throws(()=>A.plan(tl,{}),/sorted/);
}
// Authored phrase paths reset on each sentence. A semantic shot must not reset.
{
 const cam=new T.PerspectiveCamera(40,9/16,.1,100);let frame;
 const k={camera:cam,renderer:{render(){}},preparar(t){this.tl=t;},render(){frame=A.pose(cam);},
  quadro(t){cam.position.set((t%4)/4,2,10);cam.lookAt(0,1,0);this.render();}};
 const env={K:k,THREE:T,CENA:{cameraEditing:{plans:{a:{shot:'demo'},b:{shot:'demo'},c:{shot:'detail'}}}}};
 for(const name of ['camera-continuity.js','visual-direction.js'])vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/'+name),'utf8'),env);
 const tl=JSON.parse(JSON.stringify(timeline));tl.roteiro.direcaoVisual.cameraPath='shot-anchors-v1';
 k.preparar(tl);const xs=[];
 for(let t=0;t<6.7;t+=.05){k.quadro(t);xs.push(frame.position[0]);}
 assert.ok(xs.every((x,i)=>!i||x>=xs[i-1]-1e-12),'same demonstration never bounces at sentence boundary');
 assert.equal(k.cameraContinuityV1.stats.plan.groups.length,2);
 assert.equal(k.cameraContinuityV1.stats.plan.segments.length,1,'no transition at sentence 2');
 k.quadro(3.2);const expected=frame;k.quadro(10);k.quadro(3.2);assert.deepEqual(frame,expected);
 assert.equal(k.cameraContinuityV1.stats.precompute_frames,4,'only two poses per shot');
 const cut=A.plan(tl,{plans:{a:{shot:'all'},b:{shot:'all'},c:{shot:'all'}},cuts:[{time:5,kind:'strategic',category:'tempo_local',reason:'A comparação exige passar a outro momento da experiência.'}]});
 assert.equal(cut.groups.length,2);assert.equal(cut.segments[0].mode,'cut');
 console.log('Shot anchors: no per-sentence return, random seek, strategic cut and bounded precompute passed');
}
