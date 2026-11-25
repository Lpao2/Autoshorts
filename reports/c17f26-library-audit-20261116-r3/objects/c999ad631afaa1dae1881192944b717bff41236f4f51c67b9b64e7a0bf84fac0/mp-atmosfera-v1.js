/* A09 | candidato isolado | Three.js r160 | nenhum efeito na cena ao carregar. */
(function(){
'use strict';
const K=window.K,T=window.THREE;
if(!K||!T) throw Error('A09: carregar THREE e K primeiro');
if(Object.prototype.hasOwnProperty.call(K,'MPAtmosferaV1')) return;
const version='1.0.0-rc.1', active=new WeakMap();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, mod=(x,n)=>((x%n)+n)%n;
const smooth=t=>t*t*(3-2*t);
function num(v,n,a,b){if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw RangeError('A09: '+n+' fora de ['+a+','+b+']');return v;}
function obj(v,n){if(!v||typeof v!=='object'||Array.isArray(v))throw TypeError('A09: '+n+' precisa ser objeto');return v;}
function bool(v,n){if(typeof v!=='boolean')throw TypeError('A09: '+n+' precisa ser booleano');return v;}
function vec(v,n){if(!Array.isArray(v)||v.length!==3)throw TypeError('A09: '+n+' precisa ser [x,y,z]');return v.map((x,i)=>num(x,n+i,-100000,100000));}
function rgb(hex){return new T.Color(hex);}
// hours, top, horizon, lower, cloud, sun, hemisphere, ground bounce, ambient, sun power, clouds, fog near/far
const keys=[
[0,'#152845','#485a77','#35454d','#65728b','#91aeea','#8ba8da','#424b54',.52,.17,.28,32,115],
[5,'#354d78','#d5a2a0','#6d7774','#c1afc2','#ffc397','#a8b9e0','#8d806e',.85,.48,.30,30,110],
[7,'#83bbd8','#f9d9ae','#a1ae83','#fff0d9','#ffdcad','#d3e7ed','#a3a082',1.6,1.55,.36,38,145],
[12,'#73b5db','#e4ecd7','#a7b77c','#fff4de','#fff3d5','#e3f2ff','#9fa47d',2.0,2.15,.48,42,165],
[17,'#83afd3','#ffe0ae','#9eaa70','#fff0d5','#ffcf8d','#d0e2ef','#a39474',1.65,1.75,.42,35,140],
[19,'#485982','#e6a094','#6c7871','#e3bbb1','#ffab7a','#aab9df','#887a75',.9,.55,.36,27,105],
[22,'#152845','#485a77','#35454d','#65728b','#91aeea','#8ba8da','#424b54',.52,.17,.28,32,115],
[24,'#152845','#485a77','#35454d','#65728b','#91aeea','#8ba8da','#424b54',.52,.17,.28,32,115]
];
const weather=Object.freeze({
limpo:['#7db8df','#e9eadb','#a2ae80','#fff3dd',0,1,1,1,1,0,0],
nublado:['#a2b2bf','#d6dcd5','#89998c','#b9c5cb',.87,.65,.91,.80,.95,0,0],
chuva:['#657b92','#a5b6bc','#788b80','#8194a3',.98,.40,.76,.55,.83,1,0],
nevoa:['#a8baca','#d3ddd7','#a1b1a1','#dce4df',.76,.52,.86,.14,.31,0,0],
neve:['#9aafc5','#dee4e2','#bcc7c9','#e5e9ed',.90,.54,.90,.46,.69,0,1],
vento:['#85aecb','#dce3d2','#a0ad80','#e6e9e0',.64,.93,1,.90,.95,0,0]
});
const nomes=Object.freeze(Object.keys(weather));
const defaults={hora:12,clima:'limpo',intensidade:1,vento:[.9,.2]};
function options(o,base=defaults){obj(o,'estado');const hora=mod(num(o.hora??base.hora,'hora',-1e7,1e7),24),clima=o.clima??base.clima;
 if(!nomes.includes(clima))throw Error('A09: clima desconhecido '+clima);
 const vento=o.vento??base.vento;if(!Array.isArray(vento)||vento.length!==2)throw TypeError('A09: vento [x,z]');
 return {hora,clima,intensidade:num(o.intensidade??base.intensidade,'intensidade',0,1),vento:vento.map((v,i)=>num(v,'vento'+i,-20,20))};}
function calcular(o={}){const p=options(o);let i=0;while(i<keys.length-2&&p.hora>=keys[i+1][0])i++;
 const a=keys[i],b=keys[i+1],f=smooth((p.hora-a[0])/(b[0]-a[0])),w=weather[p.clima],s=p.intensidade*(p.clima==='limpo'?0:1);
 const col=idx=>rgb(a[idx]).lerp(rgb(b[idx]),f);const top=col(1),horizon=col(2),lower=col(3),cloud=col(4);
 // weather palettes also darken at night; night must not become daytime during fog/snow.
 const daylight=mix(.28,1,smooth(clamp((Math.sin((p.hora-6)*Math.PI/12)+.18)/.85,0,1)));
 for(const [j,c] of [top,horizon,lower,cloud].entries())c.lerp(rgb(w[j]).multiplyScalar(daylight),s);
 const angle=(p.hora-6)*Math.PI/12,elevation=Math.sin(angle),azimuth=Math.cos(angle);
 const dir=new T.Vector3(-azimuth,Math.max(.12,elevation),.42).normalize();
 const near=mix(a[11],b[11],f)*mix(1,w[7],s),far=mix(a[12],b[12],f)*mix(1,w[8],s);
 return { ...p, sol:dir, cores:{alto:top,horizonte:horizon,baixo:lower,nuvem:cloud,serras:[horizon.clone().lerp(lower,.35),horizon.clone().lerp(lower,.66),lower.clone()],neblina:horizon.clone(),luz:col(5),ceuLuz:col(6),soloLuz:col(7)}, ambiente:mix(a[8],b[8],f)*mix(1,w[6],s),principal:mix(a[9],b[9],f)*mix(1,w[5],s),nuvens:mix(mix(a[10],b[10],f),w[4],s),neblina:{inicio:near,fim:Math.max(near+1,far)},chuva:w[9]*s,neve:w[10]*s,ventoNuvens:clamp(p.vento[0]*.012,-.1,.1)};
}
// Adapter explicitly tied to candidate A01. No shader duplication, no silent unknown versions.
const slots={uTop:'alto',uHorizon:'horizonte',uBelow:'baixo',uCloudColor:'nuvem'};
const skyNames=[...Object.keys(slots),'uFar','uMid','uNear','uCloud','uTime','uWind'];
function adapt(handle,scene){if(handle?.version!==version||handle.root?.parent!==scene)throw Error('A09: cobertura A01 rc.1 ativa na mesma cena exigida');
 const u=handle.sky?.material?.uniforms;if(!u||skyNames.some(k=>!u[k]||u[k].value===undefined))throw Error('A09: uniforms A01 incompatíveis');
 const snapshot=()=>Object.fromEntries(skyNames.map(k=>[k,u[k].value?.isColor?u[k].value.clone():u[k].value]));
 const old=snapshot();let last=null;
 function apply(a,t){if(handle.root.parent!==scene)throw Error('A09: cobertura removida antes da atmosfera');
  Object.entries(slots).forEach(([k,v])=>u[k].value.copy(a.cores[v]));['uFar','uMid','uNear'].forEach((k,i)=>u[k].value.copy(a.cores.serras[i]));u.uCloud.value=a.nuvens;u.uTime.value=t;u.uWind.value=a.ventoNuvens;last=snapshot();}
 function restore(){if(!last||handle.root.parent!==scene)return;for(const k of skyNames){const v=u[k].value,b=last[k];if(v?.isColor?v.equals(b):v===b){if(v?.isColor)v.copy(old[k]);else u[k].value=old[k];}}}
 return {apply,restore};}
function criar(o={}){obj(o,'opções');const scene=o.scene;if(!scene?.isScene)throw TypeError('A09: scene Three.js');if(active.has(scene))throw Error('A09: atmosfera já ativa');
 let p=options(o);const center=vec(o.centro??[0,0,0],'centro'),volume=vec(o.volume??[42,20,42],'volume').map((n,i)=>num(n,'volume'+i,1,1000));
 const seed=num(o.seed??17,'seed',0,4294967295);if(!Number.isInteger(seed))throw TypeError('A09: seed inteiro');
 const count=num(o.particulas??1200,'particulas',0,12000);if(!Number.isInteger(count))throw TypeError('A09: particulas inteiro');
 const lights=bool(o.iluminacao??false,'iluminacao'),fogOn=bool(o.neblina??false,'neblina'),replace=bool(o.substituirNeblina??false,'substituirNeblina'),shadows=bool(o.sombras??true,'sombras');
 const shadowRadius=num(o.raioSombras??18,'raioSombras',2,200),shadowRes=num(o.resolucaoSombras??1024,'resolucaoSombras',256,4096);if(![256,512,1024,2048,4096].includes(shadowRes))throw RangeError('A09: resolução sombras potência de 2');
 if(fogOn&&scene.fog&&!replace)throw Error('A09: neblina existente; autorização explícita necessária');
 const oldFog=scene.fog;let fog=null,own=null,adapter=null,root=null,disposed=false,api=null,hemi=null,sun=null,rain=null,snow=null,last=null;
 const resources=[];let rng=seed>>>0;const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
 const seeds=Array.from({length:count},()=>[rand(),rand(),rand(),rand()]);
 function particles(kind){const isRain=kind==='chuva',stride=isRain?6:3,arr=new Float32Array(count*stride),g=new T.BufferGeometry();resources.push(g);
  const attr=new T.BufferAttribute(arr,3);attr.setUsage(T.DynamicDrawUsage);g.setAttribute('position',attr);g.setDrawRange(0,0);
  const mat=isRain?new T.LineBasicMaterial({color:'#bfd5e3',transparent:true,opacity:.45,depthWrite:false,fog:true}):new T.PointsMaterial({color:'#f4f8f3',size:.12,sizeAttenuation:true,transparent:true,opacity:.84,depthWrite:false,fog:true});resources.push(mat);
  const mesh=isRain?new T.LineSegments(g,mat):new T.Points(g,mat);mesh.name='A09_'+kind;mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);return {mesh,g,attr,arr,stride};}
 function draw(q,n,a,t,where,isRain){const actual=Math.round(n*count);q.mesh.visible=actual>0;q.g.setDrawRange(0,actual*(isRain?2:1));if(!actual)return;
  const v=a.vento;for(let i=0;i<actual;i++){const [x,y,z,r]=seeds[i],speed=(isRain?8:1.1)*(0.7+.6*r),phase=mod(y*volume[1]-speed*t,volume[1]),sway=isRain?0:Math.sin(t*1.8+r*20)*.35;
   const xx=where[0]+mod(x*volume[0]+v[0]*t+sway,volume[0])-volume[0]/2,zz=where[2]+mod(z*volume[2]+v[1]*t,volume[2])-volume[2]/2,yy=where[1]+phase,j=i*q.stride;
   q.arr[j]=xx;q.arr[j+1]=yy;q.arr[j+2]=zz;if(isRain){const len=Math.min(.48+.22*r,volume[1]-phase),dt=len/speed;q.arr[j+3]=xx-v[0]*dt;q.arr[j+4]=yy+len;q.arr[j+5]=zz-v[1]*dt;}}
  q.attr.needsUpdate=true;}
 function alive(){if(disposed)throw Error('A09: descartado');}
 function atualizar(t=0,estado={}){alive();num(t,'tempo',0,1e7);obj(estado,'estado');const candidate=options(estado,p),where=vec(estado.centroChuva??center,'centroChuva'),a=calcular(candidate);
  if(adapter)adapter.apply(a,t);if(fog&&scene.fog===fog){fog.color.copy(a.cores.neblina);fog.near=a.neblina.inicio;fog.far=a.neblina.fim;}
  if(hemi){hemi.color.copy(a.cores.ceuLuz);hemi.groundColor.copy(a.cores.soloLuz);hemi.intensity=a.ambiente;sun.color.copy(a.cores.luz);sun.intensity=a.principal;sun.position.set(center[0]+a.sol.x*shadowRadius*2,center[1]+a.sol.y*shadowRadius*2,center[2]+a.sol.z*shadowRadius*2);sun.target.position.set(...center);}
  draw(rain,a.chuva,a,t,where,true);draw(snow,a.neve,a,t,where,false);p=candidate;last={tempo:t,centroChuva:where,estado:a,chuva:Math.round(a.chuva*count),neve:Math.round(a.neve*count)};return last;}
 function cleanup(){if(adapter&&!own)adapter.restore();if(own)own.descartar();if(root)root.removeFromParent();for(const r of resources)r.dispose();if(sun?.dispose)sun.dispose();else if(sun?.shadow)sun.shadow.dispose();if(fog&&scene.fog===fog)scene.fog=oldFog;}
 try{if(o.cobertura===true){if(K.MPCoberturaVisualV1?.version!==version)throw Error('A09: A01 rc.1 necessário');own=K.MPCoberturaVisualV1.criar({scene,preset:o.presetCeu??'campo',piso:false,neblina:false});adapter=adapt(own,scene);}else if(o.cobertura!==undefined&&o.cobertura!==false){adapter=adapt(o.cobertura,scene);}
  root=new T.Group();root.name='A09_Atmosfera';if(lights){hemi=new T.HemisphereLight('#ffffff','#888888',1);sun=new T.DirectionalLight('#ffffff',1);sun.castShadow=shadows;const c=sun.shadow.camera;c.left=c.bottom=-shadowRadius;c.right=c.top=shadowRadius;c.near=.1;c.far=shadowRadius*5;c.updateProjectionMatrix();sun.shadow.mapSize.set(shadowRes,shadowRes);sun.shadow.bias=-.0002;sun.shadow.normalBias=.035;root.add(hemi,sun,sun.target);}
  if(fogOn){fog=new T.Fog('#ffffff',1,100);scene.fog=fog;}rain=particles('chuva');snow=particles('neve');scene.add(root);
  api={root,version,cobertura:own??(adapter?o.cobertura:null),luzes:{hemisferica:hemi,sol:sun},get estado(){alive();return last;},atualizar,configurar(d={}){return atualizar(last.tempo,{centroChuva:last.centroChuva,...d});},descartar(){if(disposed)return;disposed=true;try{cleanup()}finally{active.delete(scene);}}};atualizar(0);active.set(scene,api);return api;
 }catch(e){cleanup();throw e;}}
K.MPAtmosferaV1=Object.freeze({version,presets:nomes,calcular,criar});
})();
