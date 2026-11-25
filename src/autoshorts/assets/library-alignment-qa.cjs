/* Diagnostic transcript policy: validate alignment independently of text fidelity. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
module.exports.install=function(root){
 const native=require(path.resolve(root,'../../motor/alinhamento.js')),original=native.carregar;
 native.carregar=function(folder,filename,index,wav,tokens,factor,duration,preparation){
  const file=path.resolve(folder,filename),qa=JSON.parse(fs.readFileSync(file));
  if(qa.speech_policy_mode!=='diagnostic')return original(...arguments);
  const r=qa.frases?.[index],rawDuration=duration*factor;
  if(qa.kind!=='caption-alignment'||qa.alignment_passed!==true||r?.alignment_passed!==true||
     !Number.isFinite(factor)||factor<=0||!Number.isFinite(duration)||duration<=0||
     r.sha256!==crypto.createHash('sha256').update(fs.readFileSync(wav)).digest('hex')||
     !Array.isArray(r.words)||!r.words.length)throw Error('Diagnostic alignment integrity failed');
  let previous=0;
  for(const w of r.words){
   if(typeof w.text!=='string'||![w.start,w.end].every(Number.isFinite)||w.start<previous||w.end<w.start||w.end>rawDuration+.05)throw Error('Invalid diagnostic alignment timing');
   previous=w.start;
  }
  if(preparation?.alterado){
   if(preparation.tokens.length!==tokens.length)throw Error('Speech token map stale');
   const expanded=[],groups=[];
   for(const [i,p]of preparation.tokens.entries()){
    const start=expanded.length;for(const texto of p.falado.split(/\s+/).filter(Boolean))expanded.push({texto,chave:tokens[i].chave});
    groups.push([start,expanded.length-1]);
   }
   const mapped=native.mapear(expanded,r.words,factor,duration);
   return tokens.map((t,i)=>({...t,inicio:mapped[groups[i][0]].inicio,fim:mapped[groups[i][1]].fim}));
  }
  return native.mapear(tokens,r.words,factor,duration);
 };
};
