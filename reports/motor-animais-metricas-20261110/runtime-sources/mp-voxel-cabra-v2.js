/* Máquina Preguiça 3D · L01-I41 · CABRA VOXEL V2
 * Three.js 0.160.0 · IIFE · +Y cima / +Z frente · tempo absoluto.
 * Silhueta reconstruída com BoxGeometry/ExtrudeGeometry; apenas olhos usam SphereGeometry. */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelCabraV2';if(K[NAME])return;
 const ACT=['repouso','atencao','caminhar','inclinar_cabeca','apoiar_degrau','examinar_rocha','observar_alvo','mover_orelhas','mover_cauda','parar'];
 const DUR={repouso:1.2,atencao:1.15,caminhar:4.7,inclinar_cabeca:1.1,apoiar_degrau:2,examinar_rocha:1.35,observar_alvo:1.05,mover_orelhas:.9,mover_cauda:.9,parar:.7};
 const COL={pele:0xb28f6f,sombra:0x856a55,focinho:0xc9ae91,orelhas:0xa98267,casco:0x44403b,iris:0x1e201c,esclera:0xf1e5d2,narinas:0x6c5143,ventre:0xd7c2a2,barba:0x5f4c3f,chifre:0xd9c8a6,brinco:0xd4ae57};
 function criar(options={}){
  if(!options||typeof options!=='object'||Array.isArray(options))throw Error('Opcoes devem ser objeto');
  for(const k of Object.keys(options))if(!['posicao','rotacaoY','escala','cores','barba','chifres','brinco'].includes(k))throw Error('Opcao desconhecida: '+k);
  const {barba=true,chifres=true,brinco=false,...opts}=options;
  if(typeof barba!=='boolean'||typeof chifres!=='boolean'||typeof brinco!=='boolean')throw Error('barba/chifres/brinco devem ser booleanos');
  const core=K.MPVoxelNucleoV2;if(!core)throw Error('Carregar mp-voxel-nucleo-v2.js antes');
  return core.common(NAME,opts,(b,g,op)=>{
   const {THREE,cube:B,prism:P,pivot:V,eye:E}=b,C={...COL};
   for(const[k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida: '+k);C[k]=v;}
   const root=[...(op.posicao||[0,0,0])],yaw=op.rotacaoY||0,scale=op.escala||1,proporcaoCaprina=.69;
   // Porte ovino adulto: escala anatômica fixa preserva rig e apoios de piso.
   g.scale.setScalar(scale*proporcaoCaprina);
   // Anatomia caprina: tronco estreito e alongado, cernelha alta, pescoço ereto,
   // cabeça retangular e focinho prolongado. Não usa lã/esferas no corpo.
   const body=V(g,'tronco-caprino');
   B(body,'torax-caixa',0,1.10,.25,.555,.63,.63,C.pele);
   B(body,'abdomen-caixa',0,1.055,-.27,.51,.54,1.08,C.pele);
   B(body,'garupa-angular',0,1.09,-.645,.565,.61,.41,C.sombra);
   B(body,'linha-dorsal-plana',0,1.402,-.20,.51,.09,1.35,C.pele);
   B(body,'ventre-plano',0,.772,-.14,.425,.065,1.10,C.ventre);
   B(body,'peito-prisma',0,1.02,.50,.465,.65,.37,C.pele);
   const neck=V(body,'pescoco',0,1.26,.48);
   // Inclina o pescoço como um prisma sólido em direção à cabeça.
   const neckBody=B(neck,'pescoco-angular-alto',0,.228,.175,.33,.68,.36,C.pele);
   neckBody.rotation.x=-.20;
   B(neck,'garganta-clara',0,.135,.378,.26,.45,.07,C.ventre);
   const head=V(neck,'cabeca',0,.525,.27);
   B(head,'cranio-em-bloco',0,.01,.135,.38,.355,.465,C.pele);
   B(head,'mandibula-angular',0,-.154,.292,.31,.18,.40,C.sombra);
   B(head,'focinho-retangular-longo',0,-.095,.445,.30,.205,.41,C.focinho);
   B(head,'nariz-trapezoidal',0,-.092,.665,.32,.116,.085,C.sombra);
   B(head,'queixo-caixa',0,-.208,.58,.26,.055,.205,C.focinho);
   for(const s of [-1,1]){
     const id=s<0?'E':'D';E(head,'olho-'+id,s*.205,.080,.26,.027,C.iris);
     B(head,'narina-'+id,s*.093,-.095,.715,.058,.041,.022,C.narinas);
   }
   // Dois chifres curvos resolvidos em segmentos prismáticos bem conectados.
   if(chifres)for(const side of [-1,1]){
     const h=V(head,'raiz-chifre-'+side,side*.130,.170,-.05);
     const s1=B(h,'chifre-base-'+side,0,.125,-.045,.113,.29,.127,C.chifre);s1.rotation.z=side*-.19;
     const s2=B(h,'chifre-ponta-'+side,side*.040,.292,-.095,.078,.195,.089,C.chifre);s2.rotation.z=side*-.37;s2.rotation.x=-.18;
   }
   if(barba){
     P(head,'barba-em-prisma',0,-.285,.466,[[-.097,.075],[.097,.075],[.085,-.10],[.025,-.245],[-.056,-.21]],.16,C.barba);
     B(head,'sombra-barbicha',0,-.31,.55,.10,.11,.08,C.sombra);
   }
   const ears={};for(const s of [-1,1]){
     const id=s<0?'E':'D',e=V(head,'orelha-pivo-'+id,s*.193,.103,.042);
     // Orelha inclinada em prisma fino com ponta, não arredondada.
     P(e,'orelha-folha-angular-'+id,s*.140,.006,-.003,[[-.15,-.036],[.113,-.09],[.24,-.033],[.17,.045],[-.090,.066]],.11,C.pele);
     B(e,'orelha-interior-'+id,s*.135,.012,.055,.205,.034,.017,C.orelhas);
     ears[id]=e;
   }
   if(brinco)B(ears.D,'brinco-identificador',.315,-.055,.045,.059,.081,.018,C.brinco);
   const tail0=V(body,'cauda-raiz',0,1.32,-.79),tail1=V(tail0,'cauda-ponta',0,.09,-.19);
   B(tail0,'cauda-curta-base',0,.020,-.095,.135,.13,.30,C.pele);
   P(tail1,'cauda-bandeira-angular',0,.045,-.06,[[-.105,-.11],[.105,-.11],[.105,.12],[0,.18],[-.105,.12]],.15,C.sombra);
   const legs={},upperLen=.365,lowerLen=.385,hipY=.83,hoofTop=.105;
   for(const[id,x,z,front]of [['FE',-.220,.385,true],['FD',.220,.385,true],['HE',-.224,-.615,false],['HD',.224,-.615,false]]){
     const hip=V(g,'ombro-quadril-'+id,x,hipY,z),knee=V(g,'joelho-'+id,x,.45,z),foot=V(g,'casco-'+id,x,0,z);
     const upper=B(g,'segmento-oco-superior-'+id,x,.65,z,front?.154:.175,1,.156,C.pele);
     const lower=B(g,'segmento-inferior-'+id,x,.29,z,.141,1,.136,C.sombra);
     // cada casco separado em duas metades, bem diferente de uma bolinha.
     for(const s of [-1,1])B(foot,'casco-bipartido-'+id+'-'+s,s*.034,.063,.025,.069,.127,.176,C.casco);
     legs[id]={id,x,z,hip,knee,foot,upper,lower};
   }
   const anch={
     // Âncoras amarradas ao rig real, nunca apenas coordenadas conceituais.
     cabeca:V(head,'ancora-cabeca'),focinho:V(head,'ancora-focinho',0,-.092,.720),olhar:V(head,'ancora-olhar',0,.08,.26),cauda:V(tail1,'ancora-cauda',0,-.083,0),lombo:V(body,'ancora-lombo',0,1.45,-.2),degrau:V(g,'ancora-degrau',0,.09,.65)};
   for(const [id,L]of Object.entries(legs)){anch['casco'+id]=L.foot;anch['origem'+id]=L.hip;anch['articulacao'+id]=L.knee;}
   const UP=new THREE.Vector3(0,1,0);
   function segment(mesh,A,D){const delta=D.clone().sub(A),len=delta.length();mesh.position.copy(A).add(D).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(UP,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));mesh.scale.y=len;}
   function solve(id,localZ,footY=0){const L=legs[id],A=new THREE.Vector3(L.x,hipY,L.z),D=new THREE.Vector3(L.x,hoofTop+footY,localZ);L.hip.position.copy(A);
     const dz=D.z-A.z,dy=D.y-A.y,dist=Math.hypot(dy,dz),lc=core.clamp(dist,.0001,upperLen+lowerLen-.00001),along=(upperLen*upperLen-lowerLen*lowerLen+lc*lc)/(2*lc),off=Math.sqrt(Math.max(0,upperLen*upperLen-along*along));
     const r=Math.max(1e-8,dist),bend=id.startsWith('F')?1:-1;
     const M=new THREE.Vector3(L.x,A.y+(dy*along+bend*dz*off)/r,A.z+(dz*along-bend*dy*off)/r);
     segment(L.upper,A,M);segment(L.lower,M,D);L.knee.position.copy(M);L.foot.position.set(L.x,footY,localZ);
   }
   function reset(){g.position.set(...root);g.rotation.y=yaw;body.position.set(0,0,0);body.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);for(const e of Object.values(ears))e.rotation.set(0,0,0);tail0.rotation.set(0,0,0);tail1.rotation.set(0,0,0);for(const L of Object.values(legs))solve(L.id,L.z);}
   function look(target,progress=1){if(!target)return{limitado:false,yaw:0,inclinacao:0};const v=Array.isArray(target)?target:[target.x,target.y,target.z];if(v.length!==3||v.some(n=>!Number.isFinite(n)))throw Error('alvo invalido');g.updateMatrixWorld(true);const p=new THREE.Vector3();head.getWorldPosition(p);const delta=new THREE.Vector3(...v).sub(p),rawYaw=Math.atan2(delta.x,delta.z)-yaw,rawPitch=-Math.atan2(delta.y,Math.hypot(delta.x,delta.z));neck.rotation.y=core.clamp(rawYaw,-.25,.25)*progress;head.rotation.y=core.clamp(rawYaw-neck.rotation.y,-.3,.3)*progress;head.rotation.x=core.clamp(rawPitch,-.43,.40)*progress;return{limitado:Math.abs(rawYaw)>.55||rawPitch<-.43||rawPitch>.40,yaw:head.rotation.y+neck.rotation.y,inclinacao:head.rotation.x};}
   function animate(name,p,amp,o){
     const env=Math.sin(Math.PI*p)*amp,tw=2*Math.PI;
     if(name==='atencao'){head.rotation.x=-.115*env;ears.E.rotation.z=-.15*env;ears.D.rotation.z=.15*env;}
     if(name==='inclinar_cabeca'){head.rotation.z=.22*env;neck.rotation.z=.06*env;}
     if(name==='observar_alvo'){if(o.alvo)look(o.alvo,env);else head.rotation.y=.24*env;}
     if(name==='examinar_rocha'){
       neck.rotation.x=.12*env;head.rotation.x=.24*env;
       // Os cascos dianteiros sobem juntos só com o apoio explicitamente cenográfico.
       for(const id of ['FE','FD']){const L=legs[id];solve(id,L.z+.18*env/(scale*proporcaoCaprina),.09*env/(scale*proporcaoCaprina));}
     }
     if(name==='apoiar_degrau'){
       const k=core.smooth(p)*amp;
       for(const id of ['FE','FD']){const L=legs[id];solve(id,L.z+.18*k/(scale*proporcaoCaprina),.09*k/(scale*proporcaoCaprina));}
       body.rotation.x=-.032*k;
       g.updateMatrixWorld(true);
       return{degrauAlturaM:.09*k,degrauAvancoM:.18*k,emApoio:{FE:true,FD:true,HE:true,HD:true},aviso:'Apoio cenografico; sem colisao automatica'};
     }
     if(name==='mover_orelhas'){ears.E.rotation.y=.22*Math.sin(tw*p)*amp;ears.D.rotation.y=-.22*Math.sin(tw*p+.5)*amp;}
     if(name==='mover_cauda'){tail0.rotation.y=.18*Math.sin(tw*p)*amp;tail1.rotation.x=.16*Math.sin(tw*p+.7)*amp;}
     if(name==='repouso'){head.rotation.x=.012*env;tail1.rotation.y=.04*Math.sin(tw*p)*amp;}
     if(name==='parar'){head.rotation.x=-.025*env;}
     if(name==='caminhar'){
       const dist=o.distanciaM||.68,travel=dist*p*amp,cycles=4,stride=dist*amp/cycles,stance=.74;
       g.position.set(root[0]+Math.sin(yaw)*travel,root[1],root[2]+Math.cos(yaw)*travel);
       const support={},feet={},offsets={HE:0,FE:.24,HD:.48,FD:.72};
       for(const [id,L]of Object.entries(legs)){
         const u=cycles*p+offsets[id],n=Math.floor(u),phase=u-n,step=phase<stance?0:core.smooth((phase-stance)/(1-stance));
         const localZ=L.z+(n+step)*stride/(scale*proporcaoCaprina)-travel/(scale*proporcaoCaprina);
         const lift=phase<stance?0:.055*Math.sin(Math.PI*(phase-stance)/(1-stance))*amp;
         solve(id,localZ,lift);support[id]=phase<stance;
       }
       body.position.y=.005*Math.sin(tw*cycles*p)*env;head.rotation.x=.01*Math.sin(tw*cycles*p)*env;
       g.updateMatrixWorld(true);for(const [id,L]of Object.entries(legs)){const v=new THREE.Vector3();L.foot.getWorldPosition(v);feet[id]=v.toArray();}
       return{deslocamentoM:travel,emApoio:support,cascos:feet};
     }
     return{deslocamentoM:0,emApoio:Object.fromEntries(Object.keys(legs).map(id=>[id,true]))};
   }
   return{dimensoes:{alturaReferencialM:1.59,comprimentoReferencialM:1.75,larguraCorpoM:.59},limites:{pescocoYaw:[-.25,.25],cabecaYaw:[-.3,.3],cabecaPitch:[-.43,.40]},juntas:{tronco:body,pescoco:neck,cabeca:head,orelhas:ears,cauda:[tail0,tail1],pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,casco:L.foot}]))},ancoras:anch,reset,animate,look};
  },ACT,DUR);
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar});
})(window);
