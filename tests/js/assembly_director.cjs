const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=require('/home/lpao/Desktop/maquina-preguica-3d/node_modules/three/build/three.cjs');
const api=require('../../src/autoshorts/assets/assembly-director.js');
const spec={version:1,components:[{id:'base',object_id:'b',cue:{plan:'base',word:'base'},duration:.8,offset:[0,.5,0],dependencies:[]},{id:'motor',object_id:'m',cue:{plan:'motor',word:'motor'},duration:.8,offset:[.4,0,0],dependencies:['base']}],narrativeBeat:{kind:'humor'}};
const tl={total:10,roteiro:{frases:[{plano:'base'},{plano:'motor'},{plano:'final'}]},frases:[{plano:'base',inicio:0,fim:4,palavras:[{texto:'base',inicio:1}]},{plano:'motor',inicio:4,fim:8,palavras:[{texto:'motor',inicio:5}]},{plano:'final',inicio:8,fim:10,palavras:[]}]};
const scene=new T.Scene(),b=new T.Mesh(new T.BoxGeometry(1,.1,1)),m=new T.Mesh(new T.BoxGeometry(.3,.3,.3));b.position.y=.05;m.position.y=.3;scene.add(b,m);scene.updateMatrixWorld(true);
const c=api.create(T,spec,tl,{b,m});const envelope=c.bounds('base').clone();
c.apply(0);assert.equal(b.visible,false);assert.equal(m.visible,false);assert.equal(b.position.y,.55);
c.apply(1.4);assert.equal(b.visible,true);assert.ok(Math.abs(b.position.y-.3)<1e-8);assert.deepEqual(c.bounds('base'),envelope);
c.apply(8);assert.equal(m.visible,true);assert.equal(m.position.x,0);assert.equal(c.ready('motor',5.7),false);assert.ok(Math.abs(c.elapsed('motor',7)-1.2)<1e-10);
const final=m.position.clone();c.apply(0);c.apply(8);assert.ok(final.equals(m.position));
const bad=structuredClone(spec);bad.components[1].cue={plan:'base',word:'base'};assert.throws(()=>api.compile(bad,tl),/dependency/);
const missing=structuredClone(spec);missing.components[0].cue.word='missing';assert.throws(()=>api.compile(missing,tl),/cue/);
// Real global renderer hook applies without author-written component animation.
let calls=0;const K={tl,tc:0,render(){calls++;}};tl.roteiro.montagemGuiada=spec;
const CENA={objetosNarrativos:{b,m}};b.position.y=.05;m.position.x=0;
vm.runInNewContext(fs.readFileSync(require.resolve('../../src/autoshorts/assets/assembly-director.js'),'utf8'),{window:{K,THREE:T,CENA}});
K.render();assert.equal(b.visible,false);K.tc=7;K.render();assert.equal(m.visible,true);assert.equal(calls,2);
// Old episodes do not trigger mounting or object changes.
delete tl.roteiro.montagemGuiada;b.visible=false;K.render();assert.equal(b.visible,false);
console.log('Assembly timeline, persistence, readiness, stable framing, render hook and legacy isolation passed');

assert.equal(c.expected('b',0),false);assert.equal(c.expected('b',2),true);
assert.equal(c.expected('unrelated',0),true);
assert.equal(c.pendingSupport(b,1.4),true);assert.equal(c.pendingSupport(b,2),false);
const child=new T.Group();b.add(child);assert.equal(c.pendingSupport(child,1.4),true);
const contrast=structuredClone(spec),contrastTl=structuredClone(tl);
contrast.narrativeBeat={kind:'contrast_rewind',missing_component:'motor',trial_plan:'base',rewind_event_id:'r'};
contrastTl.roteiro.rewindDirector={events:[{id:'r',at:{plano:'base',word:'base'},duration:.5}]};
assert.equal(api.compile(contrast,contrastTl).length,2);
contrastTl.roteiro.rewindDirector.events[0].at={plano:'motor',word:'motor'};
assert.throws(()=>api.compile(contrast,contrastTl),/after its real rewind/);
// Ready-made unbound geometry inside the mechanism may not bypass construction.
const scope=new T.Group(),extra=new T.Mesh(new T.BoxGeometry(.1,.1,.1));scope.add(b,m,extra);
const scoped=structuredClone(spec);scoped.system_object_id='system';
assert.throws(()=>api.create(T,scoped,tl,{b,m,system:scope}),/omitted from construction/);
scope.remove(extra);assert.ok(api.create(T,scoped,tl,{b,m,system:scope}));
