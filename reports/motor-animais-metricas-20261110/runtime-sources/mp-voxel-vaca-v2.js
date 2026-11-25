/* Máquina Preguiça 3D — L01-I38 Vaca VOXEL V2, geometria em blocos e cinemática determinística, Three.js r160. */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelVacaV2';if(K[NAME])return;
 const ACT=['repouso','atencao','caminhar','alimentar','observar_alvo','mastigar','mover_orelhas','mover_cauda','parar'];
 const DUR={repouso:1.5,atencao:1.2,caminhar:5.2,alimentar:2.4,observar_alvo:1.8,mastigar:1.8,mover_orelhas:1.25,mover_cauda:1.4,parar:1};
 const COL={pelagem:0xf1e9d5,ombro:0xe3dac5,ventre:0xe5dcc7,manchas:0x443c37,casco:0x49413c,cascoTopo:0x7a6c60,focinho:0xdba5a0,narina:0x674943,orelha:0xc99187,olhos:0x28231f,brilho:0xffffff,chifre:0xc5bba5,ubre:0xe5a3a1,sino:0xc5a44e,metal:0x655244};
 function criar(options={}){
  if(!options||typeof options!=='object'||Array.isArray(options))throw Error('op deve ser objeto');
  for(const k of Object.keys(options))if(!['posicao','rotacaoY','escala','cores','chifres','ubre','sino','manchas'].includes(k))throw Error('Opcao desconhecida: '+k);
  const {chifres=true,ubre=true,sino=false,manchas=true,...opts}=options;
  for(const [name,val]of Object.entries({chifres,ubre,sino,manchas}))if(typeof val!=='boolean')throw Error(name+' deve ser booleano');
  const core=K.MPVoxelNucleoV2;if(!core)throw Error('Carregar mp-voxel-nucleo-v2.js primeiro');
  return core.common(NAME,opts,(b,g,op)=>{
   const {THREE,cube:B,prism:P,pivot:V,eye:E}=b;const C={...COL};
   for(const [k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida: '+k);C[k]=v;}
   const body=V(g,'tronco-bovino');
   // Corpo deliberadamente retangular e PESADO. Nenhuma esfera/cápsula anatômica.
   B(body,'barril-retangular-largo',0,1.28,-.09,.95,.76,1.64,C.pelagem);
   B(body,'peito-bovino-em-caixa',0,1.25,.52,1.02,.79,.39,C.ombro);
   B(body,'quadril-bovino-largo',0,1.29,-.70,1.00,.73,.43,C.pelagem);
   B(body,'ventre-plano',0,.897,-.15,.77,.075,1.33,C.ventre);
   // Manchas grandes PLANAS, não milhares de cubos/pixels de pelagem.
   if(manchas){
    for(const s of [-1,1]){
      B(body,'mancha-costado-'+s,s*.482,1.405,-.36,.017,.34,.47,C.manchas);
      B(body,'mancha-espada-'+s,s*.522,1.485,.47,.017,.25,.20,C.manchas);
    }
    B(body,'mancha-costas-larga',-.15,1.666,-.36,.32,.016,.39,C.manchas);
    B(body,'mancha-costas-pequena',.28,1.664,.45,.21,.016,.24,C.manchas);
   }
   const neck=V(body,'pescoco',0,1.52,.68);
   B(neck,'pescoco-curto-bovino',0,-.035,.155,.60,.48,.52,C.ombro);
   B(neck,'papada-retangular',0,-.232,.275,.38,.14,.33,C.ventre);
   const head=V(neck,'cabeca',0,-.055,.376);
   B(head,'cranio-achatado-retangular',0,.06,.115,.615,.48,.49,C.pelagem);
   B(head,'bochechas-quadriculares',0,-.115,.274,.59,.25,.25,C.ombro);
   B(head,'focinho-largo-em-caixa',0,-.195,.485,.62,.265,.33,C.focinho);
   B(head,'nariz-ponte',0,-.09,.651,.54,.060,.027,C.focinho);
   B(head,'labio-inferior-angular',0,-.337,.534,.50,.050,.195,C.orelha);
   const mouth=V(head,'mandibula',0,-.32,.38);
   B(mouth,'mandibula-mastigavel',0,-.052,.12,.46,.098,.22,C.focinho);
   for(const s of [-1,1]){
      const side=s<0?'E':'D';E(head,'olho-'+side,s*.322,.115,.231,.025,C.olhos);
      B(head,'narina-'+side,s*.171,-.180,.662,.083,.046,.014,C.narina);
   }
   const ears={};
   for(const s of [-1,1]){
     const side=s<0?'E':'D',e=V(head,'orelha-pivo-'+side,s*.292,.211,.035);
     // Lâmina angular que abre LATERALMENTE, diferente das orelhas do cavalo.
     const ear=P(e,'orelha-prisma-horiz-'+side,s*.119,.017,0,[[-.164,-.070],[.164,-.057],[.196,.022],[.057,.098],[-.099,.065]],.14,C.pelagem);
     const inner=B(e,'orelha-interior-'+side,s*.122,.023,.075,.23,.055,.016,C.orelha);
     ears[side]=e;
   }
   if(chifres){for(const s of [-1,1]){
     const shape=s<0?[[-.064,0],[.055,0],[.070,.18],[.027,.25],[-.017,.14]]:[[-.055,0],[.064,0],[.017,.14],[-.027,.25],[-.070,.18]];
     P(head,'chifre-prismatico-'+s,s*.210,.250,-.015,shape,.129,C.chifre);
   }}
   if(ubre){
     B(body,'ubre-bloco',0,.825,-.35,.34,.22,.39,C.ubre);
     for(const s of [-1,1])for(const z of [-.46,-.27])B(body,'teto-'+s+'-'+z,s*.103,.669,z,.064,.145,.064,C.ubre);
   }
   if(sino){
      B(neck,'tira-colar',0,-.165,.414,.48,.055,.075,C.metal);
      P(neck,'sino-prisma',0,-.290,.451,[[-.10,.13],[.10,.13],[.145,-.07],[-.145,-.07]],.135,C.sino);
   }
   const tail0=V(body,'cauda-raiz',0,1.505,-.91),tail1=V(tail0,'cauda-meio',0,-.232,-.124),tail2=V(tail1,'cauda-ponta',0,-.238,-.100);
   const a=B(tail0,'cauda-retangular-a',0,-.137,-.063,.12,.29,.13,C.pelagem);a.rotation.x=-.26;
   const c=B(tail1,'cauda-retangular-b',0,-.129,-.052,.105,.27,.11,C.pelagem);c.rotation.x=-.22;
   P(tail2,'ponta-da-cauda-em-cunha',0,-.090,0,[[-.076,.092],[.077,.092],[.104,-.096],[0,-.165],[-.10,-.096]],.137,C.manchas);
   const legs={},upperLen=.50,lowerLen=.42,hipY=1.035,hoofTop=.135,root=[...(op.posicao||[0,0,0])],yaw=op.rotacaoY||0,scale=op.escala||1;
   for(const [id,x,z,front]of [['FE',-.33,.55,true],['FD',.33,.55,true],['HE',-.34,-.68,false],['HD',.34,-.68,false]]){
     const hip=V(g,'quadril-ou-ombro-'+id,x,hipY,z),knee=V(g,'joelho-ou-jarrete-'+id),foot=V(g,'casco-'+id,x,0,z);
     const upper=B(g,'perna-superior-'+id,x,.72,z,front?.23:.255,.42,.245,front?C.ombro:C.pelagem);
     const lower=B(g,'perna-inferior-'+id,x,.35,z,.196,.37,.208,C.pelagem);
     // Cascos bovinos com DUAS metades e sulco visível.
     for(const s of [-1,1])B(foot,'unha-bipartida-'+id+'-'+s,s*.058,.072,.060,.105,.144,.265,C.casco);
     legs[id]={id,x,z,hip,knee,foot,upper,lower};
   }
   const anch={focinho:V(head,'ancora-focinho',0,-.196,.668),cabeca:V(head,'ancora-cabeca'),olhar:V(head,'ancora-olhar',0,.10,.26),ventre:V(body,'ancora-ventre',0,.90,-.22),garupa:V(body,'ancora-garupa',0,1.25,-.78),cauda:V(tail2,'ancora-cauda',0,-.08,0),cocho:V(head,'ancora-cocho',0,-.35,.52)};
   for(const[id,L]of Object.entries(legs)){anch['casco'+id]=L.foot;anch['pata'+id]=L.foot;anch['ombro'+id]=L.hip;}
   const UP=new THREE.Vector3(0,1,0);
   function segment(mesh,A,D){const delta=D.clone().sub(A),len=delta.length();mesh.position.copy(A).add(D).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(UP,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));mesh.scale.y=len;}
   function solve(id,localZ,footY=0){const L=legs[id],A=new THREE.Vector3(L.x,hipY,L.z),D=new THREE.Vector3(L.x,hoofTop+footY,localZ);L.hip.position.copy(A);
     const dz=D.z-A.z,dy=D.y-A.y,dist=Math.hypot(dy,dz),lc=core.clamp(dist,.0001,upperLen+lowerLen-.00001),along=(upperLen*upperLen-lowerLen*lowerLen+lc*lc)/(2*lc),off=Math.sqrt(Math.max(0,upperLen*upperLen-along*along));
     const r=Math.max(1e-8,dist),bend=L.id.startsWith('F')?1:-1;
     const M=new THREE.Vector3(L.x,A.y+(dy*along+bend*dz*off)/r,A.z+(dz*along-bend*dy*off)/r);
     segment(L.upper,A,M);segment(L.lower,M,D);L.knee.position.copy(M);L.foot.position.set(L.x,footY,localZ);
   }
   function reset(){g.position.set(...root);g.rotation.y=yaw;body.position.set(0,0,0);body.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);mouth.rotation.set(0,0,0);for(const e of Object.values(ears))e.rotation.set(0,0,0);for(const t of [tail0,tail1,tail2])t.rotation.set(0,0,0);for(const L of Object.values(legs))solve(L.id,L.z);}
   function look(target,progress=1){if(!target)return{limitado:false,yaw:0,inclinacao:0};const v=Array.isArray(target)?target:[target.x,target.y,target.z];if(v.length!==3||v.some(n=>!Number.isFinite(n)))throw Error('alvo invalido');g.updateMatrixWorld(true);const p=new THREE.Vector3();head.getWorldPosition(p);const delta=new THREE.Vector3(...v).sub(p),rawYaw=Math.atan2(delta.x,delta.z)-yaw,rawPitch=-Math.atan2(delta.y,Math.hypot(delta.x,delta.z));neck.rotation.y=core.clamp(rawYaw,-.24,.24)*progress;head.rotation.y=core.clamp(rawYaw-neck.rotation.y,-.22,.22)*progress;head.rotation.x=core.clamp(rawPitch,-.28,.32)*progress;return{limitado:Math.abs(rawYaw)>.46||rawPitch<-.28||rawPitch>.32,yaw:head.rotation.y+neck.rotation.y,inclinacao:head.rotation.x};}
   function animate(name,p,amp,o){const env=Math.sin(Math.PI*p)*amp,tw=2*Math.PI;
      if(name==='atencao'){head.rotation.x=-.11*env;ears.E.rotation.z=-.12*env;ears.D.rotation.z=.12*env;}
      if(name==='alimentar'){neck.rotation.x=.22*env;head.rotation.x=.32*env;mouth.rotation.x=.08*Math.sin(tw*4*p)*env;}
      if(name==='observar_alvo'){if(o.alvo)look(o.alvo,env);else head.rotation.y=.21*env;}
      if(name==='mastigar'){mouth.rotation.x=.30*(.5-.5*Math.cos(tw*3*p))*amp;head.rotation.x=.022*Math.sin(tw*3*p)*amp;}
      if(name==='mover_orelhas'){ears.E.rotation.y=.24*Math.sin(tw*p)*amp;ears.D.rotation.y=-.24*Math.sin(tw*p+.6)*amp;}
      if(name==='mover_cauda'){tail0.rotation.y=.22*Math.sin(tw*p)*amp;tail1.rotation.y=.31*Math.sin(tw*p+.8)*amp;tail2.rotation.z=.23*Math.sin(tw*p+.9)*amp;}
      if(name==='repouso'){head.rotation.x=.012*env;tail2.rotation.y=.04*Math.sin(tw*p)*amp;}
      if(name==='parar'){ears.E.rotation.x=-.04*env;ears.D.rotation.x=.04*env;}
      if(name==='caminhar'){
         const dist=o.distanciaM||.78,travel=dist*p*amp,cycles=4,stride=dist*amp/cycles,stance=.78;
         g.position.set(root[0]+Math.sin(yaw)*travel,root[1],root[2]+Math.cos(yaw)*travel);
         const support={},feet={},phaseOffsets={HE:0,FE:.25,HD:.5,FD:.75};
         for(const [id,L]of Object.entries(legs)){
           const u=cycles*p+phaseOffsets[id],n=Math.floor(u),phase=u-n,step=phase<stance?0:core.smooth((phase-stance)/(1-stance));
           const z=L.z+(n+step)*stride/scale-travel/scale;
           const lift=phase<stance?0:.06*Math.sin(Math.PI*(phase-stance)/(1-stance))*amp;
           solve(id,z,lift);support[id]=phase<stance;
         }
         body.position.y=.008*Math.sin(tw*cycles*p)*env;head.rotation.x=.018*Math.sin(tw*cycles*p)*env;tail0.rotation.y=.04*Math.sin(tw*cycles*p)*env;
         g.updateMatrixWorld(true);for(const[id,L]of Object.entries(legs)){const v=new THREE.Vector3();L.foot.getWorldPosition(v);feet[id]=v.toArray();}
         return{deslocamentoM:travel,emApoio:support,cascos:feet};
      }
      return{deslocamentoM:0,emApoio:Object.fromEntries(Object.keys(legs).map(id=>[id,true]))};
   }
   return{dimensoes:{alturaReferencialM:1.82,comprimentoReferencialM:2.35,larguraCorpoM:1.02},limites:{cabecaYaw:[-.22,.22],pescocoYaw:[-.24,.24],cabecaPitch:[-.28,.32]},juntas:{tronco:body,pescoco:neck,cabeca:head,mandibula:mouth,orelhas:ears,cauda:[tail0,tail1,tail2],pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,casco:L.foot}]))},ancoras:anch,reset,animate,look};
  },ACT,DUR);
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar});
})(window);
