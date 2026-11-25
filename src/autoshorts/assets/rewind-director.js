// AutoShorts-owned optional time mapping and audiovisual overlay. No kit edits.
(function(root){'use strict';
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function create(spec){
 if(!spec||spec.version!==1||!Array.isArray(spec.events))throw Error('Invalid rewind runtime');
 const events=JSON.parse(JSON.stringify(spec.events));
 const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};freeze(events);
 if(events.some((e,i)=>!Number.isFinite(e.start)||e.end<=e.start||e.end-e.start>1.500001||e.to>=e.from||(i&&e.start<events[i-1].end)))throw Error('Invalid compiled rewind interval');
 function sample(t){
  if(!Number.isFinite(t)||t<0)throw Error('Invalid absolute time');
  let offset=0,cameraOffset=0,branch=0,state={};
  for(const event of events){
   if(t<event.start)break;
   if(t<event.end){const p=(t-event.start)/(event.end-event.start);return {editorialTime:t,cameraTime:event.start-cameraOffset,sourceTime:event.from+(event.to-event.from)*smooth(p),branch,active:true,progress:p,event,state:JSON.parse(JSON.stringify(state))};}
   cameraOffset+=event.end-event.start;offset=event.end-event.to;if(event.type==='causal_branch')branch++;
   state=event.checkpoint_state;
  }
  return {editorialTime:t,cameraTime:t-cameraOffset,sourceTime:t-offset,branch,active:false,progress:0,event:null,state:JSON.parse(JSON.stringify(state))};
 }
 return {sample};
}
function overlay(K){
 const box=document.createElement('div');box.dataset.autoshortsRewind='v1';
 Object.assign(box.style,{position:'absolute',inset:'0',pointerEvents:'none',display:'none',zIndex:40});
 const noise=document.createElement('canvas');noise.width=270;noise.height=480;
 Object.assign(noise.style,{position:'absolute',inset:'0',width:'100%',height:'100%',opacity:'.035',imageRendering:'pixelated'});
 const badge=document.createElement('div');
 Object.assign(badge.style,{position:'absolute',left:'50%',top:'29%',transform:'translateX(-50%)',display:'flex',alignItems:'center',gap:'16px',padding:'14px 24px',borderRadius:'20px',background:'rgba(15,25,35,.78)',color:'white',font:'800 32px Montserrat,sans-serif'});
 badge.innerHTML='<svg width="64" height="46" viewBox="0 0 64 46"><path fill="white" d="M31 3L3 23l28 20V3zm30 0L33 23l28 20V3z"/></svg><span>VOLTANDO</span>';
 box.append(noise,badge);K.palco.append(box);const context=noise.getContext('2d'),base=K.canvas.style.filter;let current=null;
 const nativeRender=K.render;
 const wrappedRender=function(...args){const result=nativeRender.apply(this,args);if(current)draw(current.t,current.s);return result;};
 K.render=wrappedRender;
 function draw(t,s){
    box.style.display=s.active?'block':'none';badge.style.display=(s.active && s.event?.overlay?.icon!=='none')?'flex':'none';
    // Reaplicar SEM acumular filtros; restaurar o valor original após o rewind.
    K.canvas.style.filter=s.active?(base&&base!=='none'?base+' ':'')+'grayscale('+(s.event?.overlay?.desaturate??.72)+')':base;
    if(s.active)noise.style.opacity=String(s.event?.overlay?.static??.035);
  if(s.active){const image=context.createImageData(270,480);let seed=(Math.floor(t*24)+1)*2654435761;
   for(let i=0;i<image.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=seed>>>24;image.data[i]=image.data[i+1]=image.data[i+2]=v;image.data[i+3]=255;}context.putImageData(image,0,0);
  }
 }
 return {apply(t,s){current={t,s};},dispose(){box.remove();K.canvas.style.filter=base;if(K.render===wrappedRender)K.render=nativeRender;}};
}
function compile(contract,tl){
 if(!contract)return null;
 if(contract.version!==1||tl.roteiro?.jogo)throw Error('Invalid/double rewind contract');
 const word=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
 const last=tl.roteiro.frases.at(-1).plano;
 const limit=tl.frases.find(p=>p.plano===last).inicio;
 let offset=0,end=-1;
 const events=contract.events.map(e=>{
  const phrases=tl.frases.filter(p=>p.plano===e.at.plano);
  if(phrases.length!==1)throw Error('Ambiguous rewind plan');
  const phrase=phrases[0],hits=phrase.palavras.filter(w=>word(w.texto)===word(e.at.word));
  const cue=hits[e.at.occurrence||0],cp=contract.checkpoints.find(c=>c.id===e.checkpoint);
  if(!cue||!cp)throw Error('Missing aligned rewind cue/checkpoint');
  const start=cue.inicio,stop=start+e.duration;
  if(!Number.isFinite(start)||start<phrase.inicio||start>=phrase.fim||start<end||stop>limit||cp.time>=start-offset)throw Error('Invalid rewind interval or CTA overlap');
  const result={...e,start,end:stop,from:start-offset,to:cp.time,checkpoint_state:cp.state};
  offset=stop-cp.time;end=stop;return result;
 });
 return {version:1,events,editorial_total:tl.total,cue_source:'timeline-word-boundaries',content_end:limit};
}
const api={create,overlay,compile};if(typeof module!=='undefined')module.exports=api;
if(root.K){
 root.K.rewindDirectorV1=api;
 const prepare=root.K.preparar;
 root.K.preparar=function(tl,...args){
  const result=prepare.call(this,tl,...args);
  if(tl.roteiro?.rewindDirector)root.AS_REWIND=compile(tl.roteiro.rewindDirector,tl);
  return result;
 };
}
})(typeof window==='undefined'?globalThis:window);
