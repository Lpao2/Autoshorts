// Local renderer adapter: reuse native preparation/cache, measure cross-scene gaps.
// Loaded explicitly with node --require; motor/ remains byte-for-byte unchanged.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'.'),scriptPath=path.join(root,'roteiro.json');
if(fs.existsSync(scriptPath)){
 const script=JSON.parse(fs.readFileSync(scriptPath)),MODEL='chatterbox-ptbr-v03';
 if(script.voz?.modelo===MODEL){
  if(script.voz.velocidade!==1||script.voz.acelerar!==1)throw Error('PT-BR v0.3 requires measured natural timing, acelerar=1 and velocidade=1');
  const repo=path.resolve(__dirname,'../../..'),config=JSON.parse(fs.readFileSync(path.join(repo,'config/production/tts-ptbr-v03.json')));
  const native=require(path.join(root,'../../motor/local-tts.js')),generate=native.gerar;
  const python=process.env.AUTOSHORTS_PYTHON||path.join(repo,'.venv/bin/python');
  let job=null,active=null,cursor=0;
  const fetchOriginal=globalThis.fetch;
  globalThis.fetch=async function(url,options){
   if(options?.body&&String(url).endsWith('/v1/audio/speech')){
    const body=JSON.parse(options.body);
    if(body.model===MODEL){
     if(!active)throw Error('Missing v0.3 request context');
     body.direction_version=script.voz.versaoModelo;
     if(active.intent)body.intent=active.intent;
     options={...options,body:JSON.stringify(body)};
    }
   }
   return fetchOriginal(url,options);
  };
  async function prepare(ctx){
   const results=[];
   for(const phrase of script.frases){
    const text=phrase.texto.replace(/\*/g,'');
    const intent=phrase.intencaoVocal||phrase.direcaoVocal?.intencao;
    active={intent};
    const voice={...script.voz,...phrase,versaoModelo:script.voz.versaoModelo+':'+(intent||'infer')};
    const result=await generate(text,voice,ctx);
    if(result.engine==='chatterbox')result.metadata={...result.metadata,
      synthesis_policy:script.voz.voiceDirector||'ptbr-v03 per-segment profiles',
      declared_intent:intent||'automatic',direction_version:script.voz.versaoModelo};
    results.push({...result,text});
   }
   active=null;
   const spec={voice_director:script.voz.voiceDirector,rows:results,target_ms:config.direction.pausas_ms.entre_cenas,threshold:config.direction.silencio_limiar_dbfs};
   const file=path.join(root,'testes','v03-boundary-input.json');fs.mkdirSync(path.dirname(file),{recursive:true});native.atomic(file,JSON.stringify(spec));
   const output=cp.execFileSync(python,['-m','autoshorts.ptbr_v03','gaps',file],{cwd:repo,maxBuffer:4*1024*1024,encoding:'utf8'});
   const adjusted=JSON.parse(output);native.atomic(path.join(root,'testes','v03-boundaries.json'),JSON.stringify({native_gap_ms:100,target_ms:spec.target_ms,rows:adjusted.map(r=>({wav:r.wav,metadata:r.metadata}))},null,2));
   return adjusted;
  }
  native.gerar=async function(text,voice,ctx){
   if(voice.modelo!==MODEL)return generate(text,voice,ctx);
   if(!job)job=prepare(ctx);
   const rows=await job;
   const normalized=text.normalize('NFC').replace(/\s+/g,' ').trim();
   const i=cursor++;
   if(!script.frases[i]||script.frases[i].texto.replace(/\*/g,'').normalize('NFC').replace(/\s+/g,' ').trim()!==normalized)
    throw Error('Phrase order differs from v0.3 snapshot');
   return rows[i];
  };
 }
}
