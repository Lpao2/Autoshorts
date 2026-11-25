/* Local-only production run. No paid TTS or model network fallback. */
const original=globalThis.fetch;
globalThis.fetch=function(input,options){
 const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 const method=String(options?.method||input?.method||'GET').toUpperCase();
 if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.port!=='3910')throw Error('Production run blocked nonlocal fetch');
 if(method==='POST'){
  if(u.pathname!=='/v1/audio/speech'||JSON.parse(options?.body||'{}').model!=='chatterbox-ptbr-v03')throw Error('Production run blocked unexpected model');
 }else if(method!=='GET'||!['/health','/v1/models'].includes(u.pathname))throw Error('Production run blocked endpoint');
 return original.call(this,input,{...options,redirect:'error'});
};
