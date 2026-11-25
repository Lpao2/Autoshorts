
const fs=require('fs'),path=require('path'),cp=require('child_process'),Module=require('module'),assert=require('assert/strict');
const root=process.argv[2],hook=process.argv[3],load=Module._load;
const native={atomic(file,data){fs.writeFileSync(file,data);},async gerar(text,voice){return {wav:'fake.wav',metadata:{intent:voice.intencaoVocal}};}};
Module._load=function(name,...args){
 if(name===path.resolve(root,'../../motor/local-tts.js'))return native;
 if(name===path.resolve(root,'../../motor/alinhamento.js'))return {carregar(){}};
 return load.call(this,name,...args);
};
let gapCalls=0;
cp.execFileSync=function(python,args){
 const spec=JSON.parse(fs.readFileSync(args[3]));
 assert.equal(spec.rows[0].text,'Agora sim.');
 if(++gapCalls===1)assert.equal(spec.voice_director,'voice-director-ptbr-v0.5');
 else{assert.equal(spec.target_ms,1350);assert.equal(spec.voice_director,undefined);}
 return JSON.stringify(spec.rows);
};
require(hook);
(async()=>{const ctx={pasta:root},voice={modelo:'chatterbox-ptbr-v03'};const a=await native.gerar('Agora sim.',voice,ctx),b=await native.gerar('Agora sim.',voice,ctx);assert.equal(a.metadata.intent,'explicacao');assert.equal(b.metadata.intent,'alerta');assert.equal(gapCalls,2);})();
