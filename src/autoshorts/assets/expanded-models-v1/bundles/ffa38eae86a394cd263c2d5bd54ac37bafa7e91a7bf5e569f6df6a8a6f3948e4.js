;(function(){if(Object.hasOwn(K,"MPM02128TermicaV1")||Object.hasOwn(window,"MPM02128TermicaV1"))throw Error("Expanded namespace occupied: "+"MPM02128TermicaV1");})();
(function(h,f){const api=f();if(typeof module==='object'&&module.exports)module.exports=api;else h.MPM02128TermicaV1=api;})(globalThis,function(){'use strict';
const tipos=Object.freeze(['conducao','conveccao','radiacao','isolamento']),ids=Object.freeze(['base','fonte','corpo','isolante','ambiente','fluxo','ventilador','sondas']),partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,ids]))),falhas=Object.freeze(['nenhuma','isolante_ausente','ventilador_parado','superficie_baixa_emissividade','ponte_termica']);
const SIGMA=5.670374419e-8,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),defaults=Object.freeze({quenteC:100,ambienteC:25,areaM2:.25,espessuraM:.10,condutividade:15,espessuraIsolanteM:.05,kIsolante:.04,hConv:15,emissividade:.85,capacidadeJK:2500,tempoBase:0,velocidade:1,direcao:1,transparencia:0,explodido:0,corte:false,mostrarFluxo:true,destaque:'',isolamento:'',falha:'nenhuma'});
function normalizar(c={}){const o={...defaults};for(const [k,a,b] of [['quenteC',-20,250],['ambienteC',-20,80],['areaM2',.05,1],['espessuraM',.01,.3],['condutividade',.05,400],['espessuraIsolanteM',.01,.2],['kIsolante',.02,.2],['hConv',2,80],['emissividade',0,1],['capacidadeJK',500,10000],['tempoBase',0,600],['velocidade',0,8],['transparencia',0,1],['explodido',0,1]])o[k]=clamp(Number.isFinite(c[k])?c[k]:o[k],a,b);o.direcao=c.direcao===-1?-1:1;for(const k of ['corte','mostrarFluxo'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])o[k]=ids.includes(c[k])?c[k]:'';o.falha=falhas.includes(c.falha)?c.falha:'nenhuma';return o;}
function radiacaoW(T,Ta,A,e){return SIGMA*e*A*((T+273.15)**4-(Ta+273.15)**4);}
function calcularEstado(tipo,t=0,controles={}){if(!tipos.includes(tipo))throw RangeError('tipo');if(!Number.isFinite(t))throw TypeError('tempo');const c=normalizar(controles),tempo=clamp(c.tempoBase+t*c.velocidade*c.direcao,0,600),A=c.areaM2,Ta=c.ambienteC,T0=c.quenteC,C=c.capacidadeJK,delta=T0-Ta,Rb=c.espessuraM/(c.condutividade*A),Ri=tipo==='isolamento'&&c.falha!=='isolante_ausente'?c.espessuraIsolanteM/(c.kIsolante*A):0,bridge=tipo==='isolamento'&&c.falha==='ponte_termica'&&Ri>0?.08:0,h=c.falha==='ventilador_parado'?Math.min(c.hConv,3):c.hConv,e=c.falha==='superficie_baixa_emissividade'?Math.min(c.emissividade,.08):c.emissividade;let T=T0,Q=0,energiaJ=0,interfaceC=null,R=null,fluxoParedeW=null,fluxoPonteW=0;
if(tipo==='conducao'||tipo==='isolamento'){const G=(1-bridge)/(Rb+Ri)+bridge/Rb;R=1/G;fluxoParedeW=delta*(1-bridge)/(Rb+Ri);fluxoPonteW=delta*bridge/Rb;Q=fluxoParedeW+fluxoPonteW;energiaJ=Q*tempo;interfaceC=T0-delta*Rb/(Rb+Ri);}else if(tipo==='conveccao'){T=Ta+delta*Math.exp(-h*A*tempo/C);Q=h*A*(T-Ta);energiaJ=C*(T0-T);}else{const steps=Math.ceil(tempo/2),dt=steps?tempo/steps:0,rate=x=>-radiacaoW(x,Ta,A,e)/C;for(let i=0;i<steps;i++){const k1=rate(T),k2=rate(T+dt*k1/2),k3=rate(T+dt*k2/2),k4=rate(T+dt*k3);T+=dt*(k1+2*k2+2*k3+k4)/6;T=clamp(T,Math.min(T0,Ta),Math.max(T0,Ta));}Q=radiacaoW(T,Ta,A,e);energiaJ=C*(T0-T);}
return {tipo,tempo,controles:c,temperaturaC:T,ambienteC:Ta,interfaceC,fluxoW:Q,energiaJ,resistenciaKW:R,fluxoParedeW,fluxoPonteW,hEfetivo:h,emissividadeEfetiva:e,isolantePresente:Ri>0,estado:Math.abs(Q)<1e-9?'equilibrio':Q>0?'calor_para_ambiente':'calor_do_ambiente'};}
function construir({THREE:T=globalThis.THREE,scene,tipo='conducao',nome='M02.128-'+tipo,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x719e89}={}){if(!T||!tipos.includes(tipo))throw Error('THREE/tipo');const g=new T.Group();g.name=nome;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const ps={},mats=new Map(),v=(x,y,z)=>new T.Vector3(x,y,z);let disposed=false,last;for(const id of ids){ps[id]=new T.Group();ps[id].name=id;g.add(ps[id]);}
function mesh(id,geo,col,x,y,z,opacity=1,parent=ps[id]){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,roughness:.72,flatShading:true,opacity,transparent:opacity<1,depthWrite:opacity===1}));parent.add(m);m.position.set(x,y,z);mats.set(m,{id,col,opacity});return m;}
function box(id,col,x,y,z,l,h,d,opacity=1,parent=ps[id]){const m=mesh(id,new T.BoxGeometry(1,1,1),col,x,y,z,opacity,parent);m.scale.set(l,h,d);return m;}
const colorTemp=t=>new T.Color(0x629fc8).lerp(new T.Color(0xe18a51),clamp((t+20)/270,0,1)).getHex();
box('base',0xa78e68,0,.12,0,6.5,.24,2.45);box('base',0xe1cda4,0,.27,0,6.4,.07,2.36);
const wall=tipo==='conducao'||tipo==='isolamento',left=box('fonte',0xd8915c,-2.05,1.3,0,1.05,1.65,1.5),right=box('ambiente',0x85afc4,2.05,1.3,0,1.05,1.65,1.5,.75),layers=Array.from({length:12},()=>box('corpo',cor,0,1.3,0,.18,1.65,1.5));const insulation=Array.from({length:8},()=>box('isolante',0xe4c17a,0,1.3,0,.12,1.64,1.5));const bridge=box('isolante',0x8c9b97,0,1.3,0,1,.16,.25);
const block=box('corpo',cor,-1.35,1.05,0,1.35,1.35,1.35);const plate=box('corpo',cor,-1.35,1.3,0,.4,1.8,1.65);const stand=box('fonte',0xa8ae9e,-1.35,.43,0,1.55,.24,1.6);const enclosure=box('ambiente',0xa8c3b3,.45,1.32,0,3.93,2,1.86,.17);
const fan=new T.Group();ps.ventilador.add(fan);fan.position.set(2.1,1.3,0);const frame=mesh('ventilador',new T.TorusGeometry(.63,.075,6,24),0x749081,0,0,0,1,fan);frame.rotation.y=Math.PI/2;const rotor=new T.Group();fan.add(rotor);for(let i=0;i<5;i++){const blade=box('ventilador',0x9bb6a8,0,0,0,.09,.49,.17,1,rotor);const a=i*2*Math.PI/5;blade.position.set(0,.30*Math.cos(a),.30*Math.sin(a));blade.rotation.x=a;}const hub=mesh('ventilador',new T.CylinderGeometry(.13,.13,.16,12),0x587366,0,0,0,1,rotor);hub.rotation.z=Math.PI/2;
const arrows=Array.from({length:24},(_,i)=>{const p=new T.Group();ps.fluxo.add(p);box('fluxo',0xd3a063,-.08,0,0,.18,.04,.04,1,p);const head=mesh('fluxo',new T.ConeGeometry(.065,.14,5),0xd3a063,.07,0,0,1,p);head.rotation.z=-Math.PI/2;return p;});const probes=[-1.6,1.6].map(x=>{const p=box('sondas',0x506c61,x,2.43,0,.13,.65,.13);box('sondas',0xf0dbab,x,2.75,0,.31,.22,.22);return p;});
const offsets={base:[0,-.35,0],fonte:[-.65,.2,0],corpo:[0,.4,0],isolante:[.55,.65,.25],ambiente:[.7,.15,0],fluxo:[0,.25,.45],ventilador:[.5,.4,0],sondas:[0,.45,.3]},pois=['centro',...ids],portas=['quente','frio'];
function atualizar(t=0,c={}){if(disposed)throw Error('descartado');const s=calcularEstado(tipo,t,c);last=s;c=s.controles;for(const [id,p] of Object.entries(ps)){p.position.set(...offsets[id].map(v=>v*c.explodido));p.visible=!c.isolamento||id===c.isolamento;}
const side=clamp(Math.sqrt(c.areaM2/.25),.55,1.65),wb=.65+2.5*c.espessuraM,wi=s.isolantePresente?.35+3*c.espessuraIsolanteM:0,span=wb+wi;left.visible=right.visible=wall;left.position.x=-span/2-.525;right.position.x=span/2+.525;for(const m of [left,right])m.scale.set(1.05,1.65*side,1.5*side);mats.get(left).col=colorTemp(c.quenteC);mats.get(right).col=colorTemp(c.ambienteC);
layers.forEach((m,i)=>{m.visible=wall;m.position.x=-span/2+(i+.5)*wb/12;m.scale.set(wb/12,1.65*side,1.5*side*(c.corte?.55:1));mats.get(m).col=colorTemp(c.quenteC+((s.interfaceC??c.ambienteC)-c.quenteC)*(i+.5)/12);});insulation.forEach((m,i)=>{m.visible=wall&&s.isolantePresente;m.position.x=-span/2+wb+(i+.5)*Math.max(.001,wi)/8;m.scale.set(Math.max(.001,wi)/8,1.64*side,1.5*side*(c.corte?.55:1));mats.get(m).col=colorTemp((s.interfaceC??c.quenteC)+(c.ambienteC-(s.interfaceC??c.quenteC))*(i+.5)/8);});bridge.visible=wall&&s.fluxoPonteW!==0;bridge.position.x=0;bridge.scale.x=span;block.visible=tipo==='conveccao';plate.visible=tipo==='radiacao';stand.visible=!wall;enclosure.visible=!wall&&!c.corte;block.scale.setScalar(1.35*side);plate.scale.set(.4,1.8*side,1.65*side);mats.get(block).col=mats.get(plate).col=colorTemp(s.temperaturaC);fan.visible=tipo==='conveccao';rotor.rotation.x=c.falha==='ventilador_parado'?0:s.tempo*s.hEfetivo*.38;
const sign=Math.sign(s.fluxoW),n=Math.min(24,Math.max(3,Math.round(4+3*Math.log1p(Math.abs(s.fluxoW)))));arrows.forEach((p,i)=>{p.visible=c.mostrarFluxo&&sign!==0&&i<n;const u=((i%8/8+s.tempo*.27)%1+1)%1,z=(Math.floor(i/8)-1)*.48;if(wall){p.position.set(sign*(-span/2-.38+u*(span+.76)),1.4+z,.82*side);p.rotation.set(0,sign<0?Math.PI:0,0);}else if(tipo==='radiacao'){const a=(i%8-3.5)*.14,d=.45+u*2.0;p.position.set(-1.2+d*Math.cos(a),1.3+d*Math.sin(a),z);p.rotation.set(0,0,a+(sign<0?Math.PI:0));}else{const a=2*Math.PI*u;p.position.set(.4-1.45*Math.cos(a),1.32+.86*Math.sin(a),z);p.rotation.set(0,0,Math.atan2(.86*Math.cos(a),1.45*Math.sin(a))+(sign<0?Math.PI:0));}});probes[0].visible=probes[1].visible=true;
for(const [m,b] of mats){const mat=m.material,hi=c.destaque===b.id;mat.color.setHex(b.col);mat.emissive.setHex(hi?0x725b2f:0);mat.emissiveIntensity=hi?.45:0;mat.opacity=b.opacity*(1-c.transparencia*.72);mat.transparent=mat.opacity<.999;mat.depthWrite=!mat.transparent;}return s;}
function pontoInteresse(id='centro'){if(!pois.includes(id))throw RangeError(id);g.updateMatrixWorld(true);if(id==='centro')return g.localToWorld(v(0,1.4,0));const b=new T.Box3().setFromObject(ps[id]);return b.isEmpty()?g.localToWorld(v(0,1.4,0)):b.getCenter(v(0,0,0));}function pontoConexao(id){if(!portas.includes(id))throw RangeError(id);g.updateMatrixWorld(true);return g.localToWorld(v(id==='quente'?-2:2,1.3,0).add(ps[id==='quente'?'fonte':'ambiente'].position));}function descartar(){if(disposed)return;disposed=true;g.removeFromParent();for(const m of mats.keys()){m.geometry.dispose();m.material.dispose();}}if(scene)scene.add(g);atualizar();return {grupo:g,g,partes:ps,pois,portas,atualizar,pontoInteresse,pontoConexao,componente:id=>ps[id],descartar};}
const api={tipos,partes,falhas,defaults,normalizar,calcularEstado,radiacaoW,construir,criar:construir,registrar(K){if(K.MPM02128TermicaV1&&K.MPM02128TermicaV1!==api)throw Error('colisão');K.MPM02128TermicaV1=api;return api;}};return Object.freeze(api);});

;
;(function(){const a=window["MPM02128TermicaV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02128TermicaV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02128TermicaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;

/* Separate stage for standalone models. Does not modify module bytes, scale or animation. */
(function(){'use strict';
const T=window.THREE;
function install(ns,globalExport){
 const api=K[ns];if(!api||typeof api.criar!=='function')throw Error('Factory missing');
 const wrapper=Object.freeze({...api,criar:function(){
   const a=globalExport?api.criar({THREE:T}):api.criar();
   const original=a.g||a.grupo||a.root;
   if(!original?.isObject3D||typeof a.atualizar!=='function')throw Error('Factory incompatible');
   a.atualizar(0);original.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(original),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)||Math.max(...size.toArray())>200)throw Error('Invalid model bounds');
   const stage=new T.Group();stage.name='expanded-model-stage';K.scene.add(stage);
   if(original.parent)original.removeFromParent();stage.add(original);
   const tabletop=Math.max(size.x,size.y,size.z)<1.1;
   const surfaceY=tabletop?.94:0;
   stage.position.set(-center.x,surfaceY-b.min.y,-center.z);
   const mesh=(w,h,d,x,y,z,color,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;K.scene.add(m);return m;};
   const floor=mesh(Math.max(8,size.x+6),.12,Math.max(8,size.z+6),0,-.06,0,0x849691,'expanded-physical-floor');
   let stand=null;if(tabletop){stand=mesh(Math.max(.65,size.x+.22),.94,Math.max(.55,size.z+.22),0,.47,0,0x697e7c,'expanded-display-plinth');}
   stage.updateWorldMatrix(true,true);
   // The executor points to the real floor mesh; model bounds never include furniture.
   const out={...a,g:stage,_expandedFloor:floor,_expandedStand:stand,_expandedPresentation:{tabletop,surfaceY,translation:stage.position.toArray(),scaleUnchanged:true},atualizar:t=>a.atualizar(t)};
   // Preserve live state: some M02 modules use a getter, others a method.
   if ('estado' in a) out.estado=(...args)=>typeof a.estado==='function'?a.estado(...args):a.estado;
   if(typeof a.indicadores==='function')out.indicadores=(...args)=>a.indicadores(...args);
   return out;
 }});
 K[ns]=wrapper;if(K[ns]!==wrapper)throw Error('Factory cannot be adapted');
}
window.AutoShortsExpandedStageV1=Object.freeze({install});
})();

;

;window.AutoShortsExpandedStageV1.install("MPM02128TermicaV1",true);
