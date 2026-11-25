"use strict";
const fs=require('fs'),path=require('path');
const [machine,assemblyFile,resultFile]=process.argv.slice(2);
(async()=>{
 const {browser}=await require(path.join(machine,'motor/navegador.js')).abrir();
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:720,height:1280}});
  page.on('pageerror',e=>errors.push(String(e.stack||e)));
  await page.setContent('<!doctype html><html><body>Teste causal 3D</body></html>');
  await page.addScriptTag({path:path.join(machine,'node_modules/three/build/three.min.js')});
  await page.evaluate(()=>{
   window.K={tl:null,tc:0,scene:null,camera:null,bonecos:[],render(){},
    quadro(t){this.tc=t;const api=this.montagemGuiadaV1.mount();api.apply(t);
     window.__eixo.rotation.z=(window.__fault||api.ready('motor',t))?t*.7:0;
     this.scene.updateWorldMatrix(true,true);this.camera.updateMatrixWorld(true);this.camera.updateProjectionMatrix();}};
   window.CENA={objetosNarrativos:{},atoresNarrativos:{}};
  });
  await page.addScriptTag({path:assemblyFile});
  const results=[];
  for(const fault of [false,true]){
   const result=await page.evaluate(fault=>{
    const T=window.THREE,scene=new T.Scene(),system=new T.Group();scene.add(system);
    const base=new T.Group();base.name='base';
    const estrutura=new T.Mesh(new T.BoxGeometry(.9,.4,.55));base.add(estrutura);
    const eixo=new T.Mesh(new T.CylinderGeometry(.1,.1,1.1,12));eixo.name='eixo';
    eixo.rotation.x=Math.PI/2;eixo.position.z=.36;base.add(eixo);
    const motor=new T.Mesh(new T.BoxGeometry(.55,.55,.55));motor.name='motor';motor.position.x=.65;
    system.add(base,motor);
    const camera=new T.PerspectiveCamera(40,720/1280,.01,100);
    camera.position.set(0,1,7);camera.lookAt(0,0,0);
    camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
    const spec={version:1,subject:'machine',mode:'construction',system_object_id:'system',
     foundation_ids:['base'],mechanism_ids:['motor'],goal:'Eixo movido por motor',reward:'Eixo gira',
     causalChecks:[{id:'giro_eixo',object_id:'eixo',observable:'rotation',requires:['motor']}],components:[
     {id:'base',object_id:'base',cue:{plan:'P1',word:'base',occurrence:0},duration:.5,offset:[0,1,0],dependencies:[]},
     {id:'motor',object_id:'motor',cue:{plan:'P2',word:'motor',occurrence:0},duration:.5,offset:[0,1,0],dependencies:['base']}]
    };
    const tl={total:8,roteiro:{montagemGuiada:spec,frases:[{plano:'P1'},{plano:'P2'},{plano:'P3'}]},
      frases:[{plano:'P1',inicio:0,fim:3,palavras:[{texto:'base',inicio:.5}]},
      {plano:'P2',inicio:3,fim:6,palavras:[{texto:'motor',inicio:4}]},
      {plano:'P3',inicio:6,fim:8,palavras:[]}]};
    window.CENA={objetosNarrativos:{system,base,motor,eixo},atoresNarrativos:{}};
    window.K.scene=scene;window.K.camera=camera;window.K.tl=tl;window.K.bonecos=[];
    window.__eixo=eixo;window.__fault=fault;
    try{
     const api=window.K.montagemGuiadaV1.mount();
     const result=window.K.montagemGuiadaV1.audit(window.K,api);
     return {scenario:fault?'premature':'correct',passed:result.passed,
      issues:result.issues.filter(x=>x.kind.startsWith('assembly_operation')||x.kind==='assembly_causality_unverified'),
      causal:result.causal};
    }catch(e){return {scenario:fault?'premature':'correct',error:String(e.stack||e)};}
   },fault);
   results.push(result);
  }
  const good=results[0],bad=results[1];
  const success=good.passed===true&&good.causal?.status==='verified'&&
    bad.passed===false&&bad.issues.some(x=>x.kind==='assembly_operation_before_dependency')&&errors.length===0;
  const output={success,results,browser_errors:errors};
  fs.writeFileSync(resultFile,JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify({success,results:results.map(x=>({scenario:x.scenario,passed:x.passed,
    causal:x.causal?.status,issues:x.issues?.map(v=>v.kind),error:x.error}))},null,2));
  if(!success)process.exitCode=2;
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||e);process.exitCode=1;});
