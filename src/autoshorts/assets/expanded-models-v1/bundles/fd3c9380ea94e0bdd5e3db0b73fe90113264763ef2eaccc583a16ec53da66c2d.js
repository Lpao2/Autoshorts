;(function(){if(Object.hasOwn(K,"MPM02120ComputadoresV1")||Object.hasOwn(window,"MPM02120ComputadoresV1"))throw Error("Expanded namespace occupied: "+"MPM02120ComputadoresV1");})();
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MPM02120ComputadoresV1=api;})(globalThis,function(){'use strict';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tipos=Object.freeze(['desktop','bancada']);
const partes=Object.freeze(Object.fromEntries(tipos.map(t=>[t,Object.freeze(['gabinete','placa_mae','cpu','cooler_cpu','ram','gpu','ssd','fonte','ventoinhas','barramentos','cabos'].filter(p=>t==='desktop'||p!=='gabinete'))])));
const falhas=Object.freeze(['nenhuma','fonte_desligada','ram_ausente','ventoinha_travada','ssd_desconectado','gpu_desconectada']);
const defaults=Object.freeze({ligado:true,cargaCpu:.45,cargaGpu:.35,potenciaCpuW:95,potenciaGpuW:180,fonteW:450,eficiencia:.88,ambienteC:25,ventilacao:.75,ramGB:16,leituraMBs:1200,limiteSsdMBs:3500,limitePcieMBs:7800,fluxo:true,corte:true,transparencia:0,explodido:0,destaque:null,isolamento:null,falha:'nenhuma',velocidade:1,direcao:1,duracao:120});
function normalizar(tipo,c={}){if(!tipos.includes(tipo)||!c||typeof c!=='object')throw TypeError('tipo/controles');const o={...defaults};for(const [k,a,b]of [['cargaCpu',0,1],['cargaGpu',0,1],['potenciaCpuW',35,250],['potenciaGpuW',50,450],['fonteW',100,1000],['eficiencia',.5,.98],['ambienteC',10,45],['ventilacao',0,1],['ramGB',4,128],['leituraMBs',0,16000],['limiteSsdMBs',300,14000],['limitePcieMBs',500,32000],['velocidade',0,8],['duracao',0,3600],['transparencia',0,1],['explodido',0,1]])if(Number.isFinite(c[k]))o[k]=clamp(c[k],a,b);for(const k of ['ligado','fluxo','corte'])if(typeof c[k]==='boolean')o[k]=c[k];for(const k of ['destaque','isolamento'])if(partes[tipo].includes(c[k]))o[k]=c[k];if(falhas.includes(c.falha))o.falha=c.falha;o.direcao=c.direcao===-1?-1:1;return o;}
// Carga constante durante cada avaliação. Sem previsão de proteção de hardware real.
function termica(P,R,C,t,Ta){const armazenada=P*R*C*(-Math.expm1(-t/(R*C)));return {temperaturaC:Ta+armazenada/C,energiaArmazenadaJ:armazenada,energiaDissipadaJ:P*t-armazenada};}
function calcularEstado(tipo,t,c={}){if(!Number.isFinite(t))throw TypeError('tempo');const o=normalizar(tipo,c),p=clamp(t*o.velocidade,0,o.duracao),tempo=o.direcao===-1?o.duracao-p:p,ramOk=o.falha!=='ram_ausente',ssdOk=o.falha!=='ssd_desconectado',gpuOk=o.falha!=='gpu_desconectada';const cpuReq=o.potenciaCpuW*(.12+.88*o.cargaCpu),gpuReq=gpuOk?o.potenciaGpuW*(.08+.92*o.cargaGpu):0,auxReq=25+(ramOk?8:0)+(ssdOk?5:0),req=cpuReq+gpuReq+auxReq,habilitado=o.ligado&&o.falha!=='fonte_desligada',sobrecarga=habilitado&&req>o.fonteW,ativo=habilitado&&!sobrecarga,post=ativo&&ramOk,boot=post&&ssdOk,cpu=ativo?(post?cpuReq:o.potenciaCpuW*.12):0,gpu=ativo&&gpuOk?(post?gpuReq:o.potenciaGpuW*.08):0,aux=ativo?auxReq:0,dc=cpu+gpu+aux,ac=dc/o.eficiencia,fan=ativo&&o.falha!=='ventoinha_travada'?o.ventilacao:0;const tc=termica(cpu,.20+.95*(1-fan),110,tempo,o.ambienteC),tg=termica(gpu,.14+.72*(1-fan),180,tempo,o.ambienteC),dados=boot?Math.min(o.leituraMBs,o.limiteSsdMBs,o.limitePcieMBs):0;return {tipo,tempo,controles:o,ativo,post,boot,sobrecarga,ramOk,ssdOk,gpuOk,ramDisponivelGB:post?o.ramGB:0,potenciaSolicitadaW:req,potenciaCpuW:cpu,potenciaGpuW:gpu,potenciaAuxW:aux,potenciaDcW:dc,potenciaRedeW:ac,perdaFonteW:ac-dc,energiaRedeJ:ac*tempo,energiaFonteJ:(ac-dc)*tempo,energiaAuxJ:aux*tempo,cpu:tc,gpu:tg,ventoinhaRpm:fan*1800,dadosMBs:dados,dadosTransferidosMB:dados*tempo,alertaTermico:Math.max(tc.temperaturaC,tg.temperaturaC)>=90,estado:!habilitado?'desligado':sobrecarga?'sobrecarga':!post?'sem_post':!boot?'sem_boot':o.falha==='nenhuma'?'operando':o.falha};}
function registrar(K){if(!K||typeof K!=='object')throw TypeError('K');if(K.MPM02120ComputadoresV1&&K.MPM02120ComputadoresV1!==api)throw Error('namespace ocupado');K.MPM02120ComputadoresV1=api;return api;}
function criar({THREE:T,scene,tipo='desktop',nome,posicao=[0,0,0],escala=1,rotacaoY=0,cor=0x83a998}={}){if(!T?.Group||!tipos.includes(tipo)||!Array.isArray(posicao)||posicao.length!==3||!posicao.every(Number.isFinite)||!(escala>0&&Number.isFinite(escala))||!Number.isFinite(rotacaoY))throw TypeError('configuração');const g=new T.Group(),ids=partes[tipo],groups={},mov={},mats=[],geos=new Set(),pois={},ports={},covers=[],fans=[],pulse=[],air=[];let dead=false;g.name=nome||'M02.120_'+tipo;g.position.set(...posicao);g.scale.setScalar(escala);g.rotation.y=rotacaoY;const C={green:cor,pcb:0x477b68,cream:0xe1d9bf,steel:0xa6b7b0,dark:0x344d43,brass:0xc4a46c,copper:0xb78355,blue:0x7ebdd5,chip:0x334b43};const V=(...a)=>new T.Vector3(...a);function sub(p,n){const q=new T.Group();q.name=n;p.add(q);return q;}for(const id of ids){groups[id]=sub(g,id);mov[id]=sub(groups[id],'movel');}
function mesh(p,geo,col,alpha=1){let q=p;while(q&&!ids.includes(q.name))q=q.parent;const mat=new T.MeshStandardMaterial({color:col,roughness:.65,metalness:.12,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,side:T.DoubleSide});const m=new T.Mesh(geo,mat);p.add(m);mats.push({mat,id:q?.name,col,alpha});geos.add(geo);return m;}
function box(p,x,y,z,w,h,d,col,alpha=1){const m=mesh(p,new T.BoxGeometry(w,h,d),col,alpha);m.position.set(x,y,z);return m;}function cyl(p,x,y,z,r,h,col){const m=mesh(p,new T.CylinderGeometry(r,r,h,24),col);m.rotation.x=Math.PI/2;m.position.set(x,y,z);return m;}function rod(p,a,b,r,col){const m=mesh(p,new T.CylinderGeometry(r,r,1,8),col),d=V(...b).sub(V(...a));m.position.copy(V(...a).add(V(...b)).multiplyScalar(.5));m.scale.y=d.length();m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}function pt(map,id,p,a){const q=new T.Object3D();p.add(q);q.position.set(...a);map[id]=q;return q;}
function fan(p,x,y,z,r){const f=sub(p,'rotor_ventoinha');f.position.set(x,y,z);const rim=mesh(p,new T.TorusGeometry(r,.04,8,32),C.dark);rim.position.set(x,y,z);cyl(f,0,0,0,r*.20,.10,C.steel);for(let i=0;i<7;i++){const a=i*TAU/7,b=box(f,r*.48*Math.cos(a),r*.48*Math.sin(a),0,r*.62,r*.22,.075,C.dark);b.rotation.z=a+.32;}fans.push(f);return f;}
if(mov.gabinete){const p=mov.gabinete;box(p,0,.14,0,3.1,.20,1.65,C.green);box(p,0,3.47,0,3.1,.18,1.65,C.green);box(p,0,1.8,-.79,3.1,3.25,.12,C.green);for(const x of [-1.48,1.48])for(const z of [-.72,.72])box(p,x,1.8,z,.13,3.25,.13,C.dark);covers.push(box(p,0,1.8,.79,2.91,3.12,.09,C.green));covers.push(box(p,1.49,1.8,0,.12,3.12,1.45,C.green));for(let j=0;j<7;j++)box(p,-1.49,.8+j*.30,0,.12,.12,1.40,C.dark);}
const mb=mov.placa_mae;box(mb,-.20,2.05,-.55,2.30,2.36,.10,C.pcb);for(let i=0;i<12;i++){const y=1.0+i*.17;box(mb,-.22,y,-.487,2.08,.012,.013,C.brass);}for(let i=0;i<7;i++)box(mb,-1.20,1.0+i*.29,-.41,.20,.17,.18,C.steel);for(let j=0;j<4;j++)box(mb,.18+j*.20,1.38,-.43,.13,.37,.13,C.dark);for(let j=0;j<3;j++)box(mb,-.45,1.12+j*.22,-.41,1.22,.07,.12,C.cream);
const cp=mov.cpu;box(cp,-.56,2.62,-.40,.64,.64,.13,C.dark);box(cp,-.56,2.62,-.30,.48,.48,.08,C.steel);for(let i=0;i<10;i++)box(cp,-.84+i*.062,2.29,-.35,.026,.04,.07,C.brass);
const co=mov.cooler_cpu;box(co,-.56,2.62,-.21,.71,.72,.12,C.copper);for(let i=0;i<9;i++)box(co,-.88+i*.08,2.62,-.05,.035,.73,.30,C.steel);fan(co,-.56,2.62,.19,.34);
const ram=mov.ram;for(let i=0;i<2;i++){const x=.32+i*.28;box(ram,x,2.62,-.30,.17,1.03,.24,C.pcb);for(let j=0;j<6;j++)box(ram,x,2.22+j*.16,-.15,.13,.12,.05,C.chip);box(ram,x,2.62,-.45,.14,1,.035,C.brass);}
const gpu=mov.gpu;box(gpu,-.27,1.45,-.12,1.94,.12,.88,C.pcb);box(gpu,-.27,1.32,-.12,1.91,.17,.82,C.dark);for(let i=0;i<13;i++)box(gpu,-1.13+i*.14,1.23,-.11,.045,.08,.72,C.steel);for(const x of [-.72,.19])fan(gpu,x,1.32,.32,.24);box(gpu,-1.28,1.38,0,.12,.36,.78,C.steel);
const ssd=mov.ssd;box(ssd,.28,1.82,-.38,.88,.22,.09,C.pcb);for(let i=0;i<3;i++)box(ssd,-.02+i*.28,1.82,-.30,.20,.15,.06,C.chip);box(ssd,.70,1.82,-.32,.06,.20,.06,C.brass);
const ps=mov.fonte;box(ps,-.54,.58,-.09,1.45,.68,1.05,C.dark);box(ps,-.54,.58,.46,1.27,.53,.04,C.steel);fan(ps,-.54,.58,.50,.24);for(let i=0;i<7;i++)box(ps,-1.17,.34+i*.08,-.02,.03,.03,.70,C.steel);
for(const y of [1.66,2.66]){box(mov.ventoinhas,1.21,y,.12,.52,.52,.12,C.green);fan(mov.ventoinhas,1.21,y,.21,.23);}
const paths=[[[-.56,2.62,-.10],[.31,2.62,-.10],[.59,2.62,-.10]],[[-.56,2.62,-.10],[-.56,1.82,-.10],[.28,1.82,-.10]],[[-.56,2.62,-.10],[-.56,1.55,-.10],[-.27,1.45,.35]]];for(let k=0;k<paths.length;k++){const points=paths[k];for(let i=0;i<points.length-1;i++)rod(mov.barramentos,points[i],points[i+1],.014,C.blue);for(let i=0;i<5;i++)pulse.push({k,i,m:mesh(mov.barramentos,new T.SphereGeometry(.035,10,8),0xe9cb79)});}for(let i=0;i<4;i++){const x=-.20+i*.06;rod(mov.cabos,[x,.84,.15],[.90,1.03,.15+i*.035],.023,C.copper);rod(mov.cabos,[.90,1.03,.15+i*.035],[.90,2.82,.15+i*.035],.023,C.copper);}for(let i=0;i<15;i++)air.push(mesh(mov.ventoinhas,new T.BoxGeometry(.075,.025,.025),C.blue,.72));
const loc={gabinete:[0,1.8,.8],placa_mae:[-.2,2.05,-.45],cpu:[-.56,2.62,-.25],cooler_cpu:[-.56,2.62,.2],ram:[.46,2.62,-.1],gpu:[-.27,1.45,.35],ssd:[.28,1.82,-.3],fonte:[-.54,.58,.5],ventoinhas:[1.21,2.16,.21],barramentos:[-.25,2.05,-.10],cabos:[.90,1.6,.22]};for(const id of ids)pt(pois,id,mov[id],loc[id]);pt(pois,'centro',g,[0,1.8,0]);for(const [id,part,a]of [['energia','fonte',[-.9,.58,-.6]],['socket_cpu','placa_mae',[-.56,2.62,-.45]],['pcie','placa_mae',[-.45,1.56,-.35]],['m2','placa_mae',[.28,1.82,-.43]],['saida_ar','ventoinhas',[1.21,2.66,.4]]])pt(ports,id,mov[part],a);
function atualizar(t,c={}){if(dead)throw Error('descartado');const s=calcularEstado(tipo,t,c),o=s.controles;for(const [i,id]of ids.entries()){groups[id].visible=(!o.isolamento||o.isolamento===id)&&!(id==='ram'&&!s.ramOk)&&!(id==='ssd'&&!s.ssdOk)&&!(id==='gpu'&&!s.gpuOk);groups[id].position.set((i%3-1)*.33*o.explodido,((i%4)-1.5)*.30*o.explodido,(i+1)*.18*o.explodido);}for(const m of covers)m.visible=!o.corte||o.transparencia>0||o.explodido>0;for(const f of fans)f.rotation.z=-TAU*s.tempo*s.ventoinhaRpm/60;for(const {k,i,m}of pulse){const path=paths[k],u=(s.tempo*(.4+s.dadosMBs/4000)+i/5)%1*(path.length-1),j=Math.min(path.length-2,Math.floor(u));m.position.copy(V(...path[j])).lerp(V(...path[j+1]),u-j);m.visible=o.fluxo&&s.post&&o.explodido<.001&&(k!==1||s.dadosMBs>0)&&(k!==2||s.gpuOk);}for(const [i,m]of air.entries()){m.position.set(1.2-2.4*((s.tempo*s.ventoinhaRpm/1800+i/15)%1),1.66+(i%3)*.45,.45);m.visible=o.fluxo&&s.ventoinhaRpm>0&&o.explodido<.001;}for(const {mat,id,col,alpha}of mats){mat.color.setHex(col);mat.opacity=id==='gabinete'?1-.84*o.transparencia:alpha;mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.emissive.setHex(o.destaque===id?0x654b29:0);}for(const m of mats){if(m.id==='cpu'&&s.cpu.temperaturaC>65)m.mat.emissive.setHex(0x593118);if(m.id==='gpu'&&s.gpu.temperaturaC>65)m.mat.emissive.setHex(0x593118);}g.updateMatrixWorld(true);return s;}
function world(map,id){if(dead)throw Error('descartado');if(!Object.hasOwn(map,id))throw RangeError(id);g.updateWorldMatrix(true,true);return map[id].getWorldPosition(V());}function componente(id){if(!Object.hasOwn(groups,id))throw RangeError(id);return groups[id];}function descartar(){if(dead)return;dead=true;g.removeFromParent();for(const {mat}of mats)mat.dispose();for(const geo of geos)geo.dispose();}const inst={grupo:g,g,partes:groups,pois:Object.keys(pois),portas:Object.keys(ports),componente,atualizar,pontoInteresse:id=>world(pois,id),pontoConexao:id=>world(ports,id),descartar};atualizar(0);if(scene)scene.add(g);return inst;}
const api=Object.freeze({tipos,partes,falhas,defaults,normalizar,calcularEstado,registrar,criar,construir:criar});return api;});

;
;(function(){const a=window["MPM02120ComputadoresV1"];if(typeof a?.registrar!=="function")throw Error("Missing registrar");a.registrar(K);if(K["MPM02120ComputadoresV1"]!==a)throw Error("Invalid registrar");})();
;(function(){if(typeof K["MPM02120ComputadoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM02120ComputadoresV1",true);
