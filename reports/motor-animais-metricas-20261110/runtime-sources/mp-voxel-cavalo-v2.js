/* Máquina Preguiça 3D — L01-I37 / Cavalo em blocos Voxel V2, Three.js r160. */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelCavaloV2';if(K[NAME])return;
 const ACT=['repouso','atencao','caminhar','observar_alvo','olhar_lado','mexer_orelhas','mover_cauda','parar'];
 const DUR={repouso:1.5,atencao:1.5,caminhar:5.6,observar_alvo:2.0,olhar_lado:1.6,mexer_orelhas:1.2,mover_cauda:1.5,parar:1.0};
 const COLORS={pelagem:0xa87548,ombro:0x97613b,ventre:0xbd8a59,crina:0x3d302a,casco:0x373633,cascoTopo:0x655247,face:0xc89764,olhos:0x221b18,brilho:0xf6e2ca,orelha:0x85553e,cauda:0x433027,metal:0xcab47a,manta:0x53756a,marca:0xf0d7ad};
 function criar(options={}){
  if(!options||typeof options!=='object'||Array.isArray(options))throw Error('op deve ser objeto');
  for(const k of Object.keys(options))if(!['posicao','rotacaoY','escala','cores','cabresto','manta','corManta'].includes(k))throw Error('Opcao desconhecida: '+k);
  const {cabresto=false,manta=false,corManta,...opts}=options;
  if(typeof cabresto!=='boolean'||typeof manta!=='boolean')throw Error('cabresto/manta devem ser booleanos');
  if(corManta!==undefined&&(!Number.isInteger(corManta)||corManta<0||corManta>0xffffff))throw Error('corManta invalida');
  const core=K.MPVoxelNucleoV2;if(!core)throw Error('Carregar mp-voxel-nucleo-v2.js primeiro');
  return core.common(NAME,opts,(b,g,op)=>{
   const {THREE,cube:B,prism:P,pivot:V,eye:E}=b;const C={...COLORS};
   for(const [k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida: '+k);C[k]=v;}
   if(corManta!==undefined)C.manta=corManta;
   const body=V(g,'tronco');
   B(body,'tronco-paralelepipedo',0,1.35,-.07,.67,.61,1.42,C.pelagem);
   B(body,'peito-profundo',0,1.29,.49,.69,.67,.29,C.ombro);
   B(body,'garupa-retangular',0,1.37,-.57,.68,.60,.34,C.pelagem);
   B(body,'ventre-face-inferior',0,1.065,-.10,.52,.055,1.16,C.ventre);
   // O pescoço equino nasce na espádua e sobe DIAGONALMENTE — não é cilindro.
   const neck=V(body,'pescoco',0,1.54,.54);
   const neckBox=B(neck,'pescoco-bloco-inclinado',0,.18,.155,.42,.67,.49,C.pelagem);neckBox.rotation.x=.56;
   const throat=B(neck,'garganta-angulosa',0,.02,.307,.30,.32,.28,C.ombro);throat.rotation.x=.24;
   // Cabeça alongada equina e focinho que avança para +Z.
   const head=V(neck,'cabeca',0,.45,.41);
   B(head,'cranio-retangular',0,.015,.055,.345,.37,.44,C.pelagem);
   B(head,'ganacha-angular',0,-.125,.22,.305,.245,.35,C.ombro);
   const muzzle=B(head,'focinho-eq-em-bloco',0,-.185,.365,.295,.235,.34,C.face);muzzle.rotation.x=-.12;
   B(head,'labio-inferior',0,-.310,.47,.25,.052,.17,C.ombro);
   B(head,'faixa-frontal',0,.044,.283,.057,.235,.017,C.marca);
   const pupil=[];
   for(const s of [-1,1]){
     const side=s<0?'E':'D';
     E(head,'olho-pequeno-'+side,s*.187,.036,.125,.027,C.olhos);
     const p=B(head,'reflexo-ocular-'+side,s*.201,.043,.152,.015,.012,.012,C.brilho);pupil.push(p);
     B(head,'narina-angular-'+side,s*.083,-.208,.550,.048,.027,.012,C.orelha);
   }
   const ears={};
   for(const s of [-1,1]){
     const side=s<0?'E':'D';const e=V(head,'orelha-pivo-'+side,s*.133,.199,-.085);
     P(e,'orelha-prisma-'+side,0,.084,0,[[-.063,-.078],[.060,-.078],[.020,.139]],.083,C.pelagem);
     P(e,'orelha-interna-'+side,0,.073,.048,[[-.034,-.055],[.034,-.055],[.012,.080]],.011,C.orelha);
     ears[side]=e;
   }
   // Crina como poucos degraus retangulares distribuídos ao longo do pescoço.
   for(let i=0;i<5;i++){
     const tuft=B(neck,'crina-degrau-'+i,0,.10+i*.115,-.151+i*.070,.30-(i*.014),.145,.095,C.crina);
     tuft.rotation.x=.45;
   }
   P(head,'topete-prismatico',0,.224,-.009,[[-.144,0],[.13,0],[.073,.095],[-.10,.086]],.11,C.crina);
   const tail0=V(body,'cauda-raiz',0,1.55,-.80),tail1=V(tail0,'cauda-meio',0,-.185,-.125),tail2=V(tail1,'cauda-ponta',0,-.207,-.112);
   const tA=B(tail0,'cauda-base-bloco',0,-.108,-.06,.165,.25,.175,C.cauda);tA.rotation.x=-.30;
   const tB=B(tail1,'cauda-escova-angular',0,-.12,-.045,.205,.305,.22,C.cauda);tB.rotation.x=-.19;
   P(tail2,'cauda-ponta-prisma',0,-.102,0,[[-.100,.075],[.105,.075],[.065,-.105],[-.065,-.180]],.16,C.cauda);
   // Peças opcionais, sem malhas importadas ou texturas externas.
   if(manta)B(body,'manta-de-tecido-blocada',0,1.675,-.23,.64,.037,.73,C.manta);
   if(cabresto){B(head,'cabresto-nariz',0,-.145,.501,.310,.035,.041,C.manta);for(const s of [-1,1])B(head,'cabresto-lateral-'+s,s*.18,-.082,.195,.032,.35,.040,C.manta);}
   // IK em plano Y-Z; cada membro usa barras retangulares sem bolas de articulação.
   const legs={},L1=.55,L2=.55,footTop=.164,hipY=1.225,root=[...(op.posicao||[0,0,0])],yaw=op.rotacaoY||0,scale=op.escala||1;
   for(const [id,x,z,front] of [['FE',-.245,.53,true],['FD',.245,.53,true],['HE',-.255,-.56,false],['HD',.255,-.56,false]]){
      const hip=V(g,'ombro-ou-quadril-'+id,x,hipY,z),knee=V(g,'joelho-ou-jarrete-'+id),foot=V(g,'casco-'+id,x,0,z);
      const upper=B(g,'membro-proximal-retangular-'+id,x,.9,z,.195,.5,.195,front?C.pelagem:C.ombro);
      const lower=B(g,'membro-distal-retangular-'+id,x,.4,z,.153,.48,.155,C.pelagem);
      B(foot,'casco-solido-'+id,0,.083,.036,.215,.166,.275,C.casco);
      B(foot,'banda-casco-'+id,0,.146,.021,.19,.033,.24,C.cascoTopo);
      legs[id]={id,x,z,front,hip,knee,foot,upper,lower};
   }
   const anch={focinho:V(head,'ancora-focinho',0,-.19,.557),cabeca:V(head,'ancora-cabeca'),olhar:V(head,'ancora-olhar',0,.045,.28),garupa:V(body,'ancora-garupa',0,1.35,-.68),cauda:V(tail2,'ancora-cauda',0,-.1,0)};
   for(const [id,L]of Object.entries(legs)){anch['casco'+id]=L.foot;anch['pata'+id]=L.foot;anch['ombro'+id]=L.hip;}
   const UP=new THREE.Vector3(0,1,0);
   function segment(mesh,a,d){const delta=d.clone().sub(a),len=delta.length();mesh.position.copy(a).add(d).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(UP,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));mesh.scale.y=len;}
   function solve(id,worldLocalZ,footY=0,raisedHip=0){
      const L=legs[id],A=new THREE.Vector3(L.x,hipY+raisedHip,L.z),D=new THREE.Vector3(L.x,footY+footTop,worldLocalZ);L.hip.position.copy(A);
      const dz=D.z-A.z,dy=D.y-A.y,dist=Math.hypot(dy,dz),lc=core.clamp(dist,.0001,L1+L2-.00001),along=(L1*L1-L2*L2+lc*lc)/(2*lc),off=Math.sqrt(Math.max(0,L1*L1-along*along));
      const r=Math.max(1e-8,dist),bend=L.front?1:-1;
      const M=new THREE.Vector3(L.x,A.y+(dy*along+bend*dz*off)/r,A.z+(dz*along-bend*dy*off)/r);
      segment(L.upper,A,M);segment(L.lower,M,D);L.knee.position.copy(M);L.foot.position.set(L.x,footY,worldLocalZ);
   }
   function reset(){g.position.set(...root);g.rotation.y=yaw;body.position.set(0,0,0);body.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);ears.E.rotation.set(0,0,0);ears.D.rotation.set(0,0,0);tail0.rotation.set(0,0,0);tail1.rotation.set(0,0,0);tail2.rotation.set(0,0,0);for(const L of Object.values(legs))solve(L.id,L.z);}
   function look(target,progress=1){if(!target)return{limitado:false,yaw:0,inclinacao:0};const v=Array.isArray(target)?target:[target.x,target.y,target.z];if(v.length!==3||v.some(n=>!Number.isFinite(n)))throw Error('alvo invalido');g.updateMatrixWorld(true);const at=new THREE.Vector3();head.getWorldPosition(at);const dir=new THREE.Vector3(...v).sub(at);const rawYaw=Math.atan2(dir.x,dir.z)-yaw,rawPitch=-Math.atan2(dir.y,Math.hypot(dir.x,dir.z));const cl=core.clamp;neck.rotation.y=cl(rawYaw,-.27,.27)*progress;head.rotation.y=cl(rawYaw-neck.rotation.y,-.22,.22)*progress;head.rotation.x=cl(rawPitch,-.24,.30)*progress;return{limitado:Math.abs(rawYaw)>.49||rawPitch<-.24||rawPitch>.30,yaw:head.rotation.y+neck.rotation.y,inclinacao:head.rotation.x};}
   function animate(name,p,amp,o){const env=Math.sin(Math.PI*p)*amp,twopi=2*Math.PI;
      if(name==='atencao'){neck.rotation.x=-.075*env;head.rotation.x=-.08*env;ears.E.rotation.z=-.12*env;ears.D.rotation.z=.12*env;}
      if(name==='observar_alvo'){if(o.alvo)look(o.alvo,env);else {neck.rotation.y=.14*env;head.rotation.y=.15*env;}}
      if(name==='olhar_lado'){neck.rotation.y=.20*env;head.rotation.y=.19*env;}
      if(name==='mexer_orelhas'){ears.E.rotation.x=.26*Math.sin(p*twopi)*env;ears.D.rotation.x=.23*Math.sin(p*twopi+1.3)*env;}
      if(name==='mover_cauda'){tail0.rotation.y=.16*Math.sin(twopi*p)*amp;tail1.rotation.y=.22*Math.sin(twopi*p+.5)*amp;tail2.rotation.z=.13*Math.sin(twopi*p+1)*amp;}
      if(name==='repouso'){tail1.rotation.y=.035*Math.sin(twopi*p)*amp;head.rotation.x=.015*env;}
      if(name==='parar'){ears.E.rotation.x=-.035*env;ears.D.rotation.x=.035*env;}
      if(name==='caminhar'){
        const dist=o.distanciaM||.92,travel=dist*p*amp,cycles=4,stride=dist*amp/cycles,stance=.78;
        g.position.set(root[0]+Math.sin(yaw)*travel,root[1],root[2]+Math.cos(yaw)*travel);
        const support={},feet={};const phaseOffsets={HE:0,FE:.25,HD:.5,FD:.75};
        for(const [id,L]of Object.entries(legs)){
          const u=cycles*p+phaseOffsets[id],n=Math.floor(u),phase=u-n;
          const step=phase<stance?0:core.smooth((phase-stance)/(1-stance));
          const z=L.z+(n+step)*stride/scale-travel/scale;
          const lift=phase<stance?0:.08*Math.sin(Math.PI*(phase-stance)/(1-stance))*amp;
          solve(id,z,lift);support[id]=phase<stance;
        }
        neck.rotation.x=.025*Math.sin(twopi*cycles*p)*env;head.rotation.x=-.018*Math.sin(twopi*cycles*p)*env;
        body.position.y=.012*Math.sin(twopi*cycles*p)*env;tail1.rotation.y=.10*Math.sin(twopi*cycles*p)*env;
        g.updateMatrixWorld(true);for(const [id,L]of Object.entries(legs)){const v=new THREE.Vector3();L.foot.getWorldPosition(v);feet[id]=v.toArray();}
        return{deslocamentoM:travel,emApoio:support,cascos:feet};
      }
      return{deslocamentoM:0,emApoio:Object.fromEntries(Object.keys(legs).map(id=>[id,true]))};
   }
   return{dimensoes:{alturaReferencialM:2.17,comprimentoReferencialM:2.77,larguraCorpoM:.68},limites:{cabecaYaw:[-.22,.22],pescocoYaw:[-.27,.27],cabecaPitch:[-.24,.30]},juntas:{tronco:body,pescoco:neck,cabeca:head,orelhas:ears,cauda:[tail0,tail1,tail2],pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,casco:L.foot}]))},ancoras:anch,reset,animate,look};
  },ACT,DUR);
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar});
})(window);
