// This rehearsal is forbidden to synthesize new speech; existing cache only.
const nativeFetch=globalThis.fetch;
globalThis.fetch=async function(url,options){
 if(String(url).includes('/v1/audio/speech'))throw Error('LAB CACHE ONLY: synthesis refused; restore the approved voice cache');
 return nativeFetch(url,options);
};
