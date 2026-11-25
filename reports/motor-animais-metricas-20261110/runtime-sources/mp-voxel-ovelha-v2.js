/* Máquina Preguiça 3D · L01-I40 · OVElHA VOXEL V2
 * Three.js 0.160.0 · IIFE · +Y cima / +Z frente · tempo absoluto.
 * Silhueta reconstruída com BoxGeometry/ExtrudeGeometry; apenas olhos usam SphereGeometry. */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelOvelhaV2';if(K[NAME])return;
 const ACT=['repouso','atencao','caminhar','pastar','observar_alvo','descansar','mover_orelhas','mover_cauda','parar'];
 const DUR={repouso:1.2,atencao:1.3,caminhar:4.8,pastar:2.2,observar_alvo:1.5,descansar:1.3,mover_orelhas:1.2,mover_cauda:1.1,parar:.7};
 const COL={pele:0xdacbb6,sombra:0xc6b39e,focinho:0xccb5a5,orelhas:0xd2a89c,casco:0x514943,iris:0x282621,esclera:0xf2eadc,narinas:0x51483f,la:0xf1eee4,laSombra:0xdedbd0,brinco:0xe5b54a};
 function criar(options={}){
  if(!options||typeof options!=='object'||Array.isArray(options))throw Error('Opcoes devem ser objeto');
  for(const k of Object.keys(options))if(!['posicao','rotacaoY','escala','cores','tosquiada','brinco'].includes(k))throw Error('Opcao desconhecida: '+k);
  const {tosquiada=false,brinco=false,...opts}=options;
  if(typeof tosquiada!=='boolean'||typeof brinco!=='boolean')throw Error('tosquiada/brinco devem ser booleanos');
  const core=K.MPVoxelNucleoV2;if(!core)throw Error('Carregar mp-voxel-nucleo-v2.js antes');
  return core.common(NAME,opts,(b,g,op)=>{
   const {THREE,cube:B,prism:P,pivot:V,eye:E}=b,C={...COL};
   for(const[k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida: '+k);C[k]=v;}
   const root=[...(op.posicao||[0,0,0])],yaw=op.rotacaoY||0,scale=op.escala||1,proporcaoOvina=.80;
   // Porte ovino adulto: escala anatômica fixa preserva rig e apoios de piso.
   g.scale.setScalar(scale*proporcaoOvina);
   const body=V(g,'tronco-ovino');
   // Estrutura base retangular da ovelha, visível na alternativa tosquiada.
   B(body,'traseira-base-retangular',0,1.075,-.21,.665,.54,1.20,C.pele);
   B(body,'peito-base-angular',0,1.08,.38,.62,.57,.36,C.sombra);
   B(body,'ventre-plano',0,.788,-.14,.54,.055,1.06,C.sombra);
   // Lã em poucos DEGRAUS grandes. Nem esferas nem centenas de cubinhos.
   if(!tosquiada){
     B(body,'manto-bloco-central',0,1.105,-.15,.77,.67,1.30,C.la);
     B(body,'manto-traseiro-escalonado',0,1.12,-.585,.73,.63,.30,C.laSombra);
     B(body,'lombo-superior-plano',0,1.472,-.16,.72,.105,1.17,C.la);
     for(const [i,z,wid]of [[0,.34,.48],[1,-.04,.57],[2,-.42,.46]]){
       B(body,'dobra-la-superior-'+i,0,1.544,z,wid,.095,.25,i%2?C.la:C.laSombra);
       for(const s of [-1,1])B(body,'dobra-la-lateral-'+i+'-'+s,s*.404,1.145,z,.09,.42,.24,i%2?C.laSombra:C.la);
     }
     B(body,'lã-peito-baixo',0,.986,.503,.64,.48,.27,C.la);
     B(body,'lã-garupa-fixa',0,1.22,-.805,.60,.48,.17,C.laSombra);
   }
   const neck=V(body,'pescoco',0,1.234,.43);
   B(neck,'pescoco-em-prisma-vertical',0,.09,.19,.40,.53,.43,tosquiada?C.pele:C.la);
   if(!tosquiada){B(neck,'gola-la-retangular',0,.17,.20,.59,.36,.41,C.laSombra);B(neck,'franja-peito-angular',0,-.13,.31,.50,.18,.29,C.la);}
   const head=V(neck,'cabeca',0,.245,.30);
   B(head,'cranio-em-bloco',0,.013,.13,.455,.385,.43,C.pele);
   B(head,'bochechas-angulares',0,-.088,.294,.435,.20,.28,C.sombra);
   B(head,'focinho-retangular-comprido',0,-.135,.375,.352,.212,.34,C.focinho);
   B(head,'nariz-plano',0,-.147,.550,.329,.109,.038,C.sombra);
   B(head,'queixo-achatado',0,-.263,.44,.282,.052,.135,C.focinho);
   for(const s of [-1,1]){
     const id=s<0?'E':'D';E(head,'olho-'+id,s*.235,.08,.268,.027,C.iris);
     B(head,'narina-'+id,s*.103,-.118,.578,.055,.045,.018,C.narinas);
   }
   if(!tosquiada){B(head,'topete-geometrico-central',0,.237,.078,.326,.096,.30,C.la);B(head,'topete-degrau',0,.282,-.028,.225,.058,.12,C.laSombra);}
   const ears={};for(const s of [-1,1]){
     const id=s<0?'E':'D',e=V(head,'orelha-pivo-'+id,s*.235,.16,.034);
     // A borda da orelha é uma lâmina POLIGONAL horizontal, não elipse.
     P(e,'orelha-angular-'+id,s*.155,.010,0,[[-.168,-.060],[.137,-.087],[.210,-.032],[.118,.070],[-.130,.063]],.13,C.pele);
     B(e,'interior-orelha-'+id,s*.15,.020,.075,.205,.042,.017,C.orelhas);
     ears[id]=e;
   }
   if(brinco)B(ears.D,'brinco-auricular',.305,-.078,.046,.070,.078,.022,C.brinco);
   const tail0=V(body,'cauda-raiz',0,1.19,-.785),tail1=V(tail0,'cauda-ponta',0,-.115,-.115);
   B(tail0,'cauda-raiz-bloco',0,-.075,-.078,.17,.20,.21,tosquiada?C.pele:C.la);
   P(tail1,'cauda-cunha-angulada',0,-.083,-.025,[[-.110,.095],[.110,.095],[.139,-.015],[.058,-.16],[-.068,-.16]],.18,tosquiada?C.sombra:C.laSombra);
   const legs={},upperLen=.35,lowerLen=.31,hipY=.75,hoofTop=.108;
   for(const[id,x,z,front]of [['FE',-.239,.382,true],['FD',.239,.382,true],['HE',-.245,-.506,false],['HD',.245,-.506,false]]){
     const hip=V(g,'ombro-quadril-'+id,x,hipY,z),knee=V(g,'joelho-'+id,x,.45,z),foot=V(g,'casco-'+id,x,0,z);
     const upper=B(g,'segmento-oco-superior-'+id,x,.65,z,front?.185:.205,1,.184,tosquiada?C.pele:C.laSombra);
     const lower=B(g,'segmento-inferior-'+id,x,.29,z,.167,1,.16,C.pele);
     // cada casco separado em duas metades, bem diferente de uma bolinha.
     for(const s of [-1,1])B(foot,'casco-bipartido-'+id+'-'+s,s*.039,.065,.031,.077,.13,.174,C.casco);
     legs[id]={id,x,z,hip,knee,foot,upper,lower};
   }
   const anch={cabeca:V(head,'ancora-cabeca'),focinho:V(head,'ancora-focinho',0,-.143,.585),olhar:V(head,'ancora-olhar',0,.10,.25),cauda:V(tail1,'ancora-cauda',0,-.083,0),lombo:V(body,'ancora-lombo',0,1.53,-.2),pastagem:V(head,'ancora-pastagem',0,-.3,.47)};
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
   function animate(name,p,amp,o){const env=Math.sin(Math.PI*p)*amp,tw=2*Math.PI;
     if(name==='atencao'){head.rotation.x=-.12*env;ears.E.rotation.z=-.18*env;ears.D.rotation.z=.18*env;}
     if(name==='pastar'){neck.rotation.x=.48*env;head.rotation.x=.32*env;body.rotation.x=.025*env;}
     if(name==='observar_alvo'){if(o.alvo)look(o.alvo,env);else head.rotation.y=.24*env;}
     if(name==='descansar'){body.position.y=-.105*env;neck.rotation.x=.13*env;head.rotation.x=.06*env;}
     if(name==='mover_orelhas'){ears.E.rotation.y=.24*Math.sin(tw*p)*amp;ears.D.rotation.y=-.24*Math.sin(tw*p+.5)*amp;}
     if(name==='mover_cauda'){tail0.rotation.y=.17*Math.sin(tw*p)*amp;tail1.rotation.y=.24*Math.sin(tw*p+.7)*amp;}
     if(name==='repouso'){head.rotation.x=.010*env;tail1.rotation.y=.05*Math.sin(tw*p)*amp;}
     if(name==='parar'){head.rotation.x=-.03*env;}
     if(name==='caminhar'){
       const dist=o.distanciaM||.68,travel=dist*p*amp,cycles=4,stride=dist*amp/cycles,stance=.76;
       g.position.set(root[0]+Math.sin(yaw)*travel,root[1],root[2]+Math.cos(yaw)*travel);
       const support={},feet={},offsets={HE:0,FE:.25,HD:.5,FD:.75};
       for(const [id,L]of Object.entries(legs)){
         const u=cycles*p+offsets[id],n=Math.floor(u),phase=u-n,step=phase<stance?0:core.smooth((phase-stance)/(1-stance));
         const localZ=L.z+(n+step)*stride/(scale*proporcaoOvina)-travel/(scale*proporcaoOvina);
         const lift=phase<stance?0:.064*Math.sin(Math.PI*(phase-stance)/(1-stance))*amp;
         solve(id,localZ,lift);support[id]=phase<stance;
       }
       body.position.y=.007*Math.sin(tw*cycles*p)*env;head.rotation.x=.012*Math.sin(tw*cycles*p)*env;
       g.updateMatrixWorld(true);for(const[id,L]of Object.entries(legs)){const v=new THREE.Vector3();L.foot.getWorldPosition(v);feet[id]=v.toArray();}
       return{deslocamentoM:travel,emApoio:support,cascos:feet};
     }
     return{deslocamentoM:0,emApoio:Object.fromEntries(Object.keys(legs).map(id=>[id,true]))};
   }
   return{dimensoes:{alturaReferencialM:1.44,comprimentoReferencialM:1.87,larguraCorpoM:.93},limites:{pescocoYaw:[-.25,.25],cabecaYaw:[-.3,.3],cabecaPitch:[-.43,.40]},juntas:{tronco:body,pescoco:neck,cabeca:head,orelhas:ears,cauda:[tail0,tail1],pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,casco:L.foot}]))},ancoras:anch,reset,animate,look};
  },ACT,DUR);
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar});
})(window);
