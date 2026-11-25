/* Máquina Preguiça 3D / L01-I35 / Gato de pelo curto voxel V2. Three.js r160. */
(function (w) {
'use strict';
const K = w.K = w.K || {};
if (K.MPVoxelGatoPeloCurtoV2) return;
const NAME = 'MPVoxelGatoPeloCurtoV2';
const ACT = ['repouso','curiosidade','caminhar','sentar','observar_alvo','acompanhar_objeto','farejar'];
const DUR = {repouso:1.1,curiosidade:1.4,caminhar:5.2,sentar:1.4,observar_alvo:1.7,acompanhar_objeto:2,farejar:1.2};
const COLORS = {pelagem:0xb9a48a,costas:0x96816e,peito:0xe9d6b9,orelhas:0x876f5e,olhos:0xb8c98e,pupilas:0x202622,nariz:0xb9807f,patas:0x877362,coleira:0x507e79,metal:0xe2ce9f};
function create(options={}) {
 const core = K.MPVoxelNucleoV2;
 if (!core) throw Error('Carregar mp-voxel-nucleo-v2.js primeiro');
 // Compatibilidade com posturaSentada (manual V1) sem alterar o núcleo V2 compartilhado.
 let isSittingContext=false;
 const base=core.common(NAME,options,(b,g,opt)=>{
   const B=b.cube,P=b.prism,V=b.pivot,E=b.eye,THREE=b.THREE;
   const C={...COLORS};
   if(opt.cores)for(const [k,v] of Object.entries(opt.cores)){
     if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida ou nao suportada: '+k);
     C[k]=v;
   }
   // Silhueta felina: tronco esguio e comprido, dorso plano, cintura estreita.
   const torso=V(g,'tronco');
   B(torso,'tronco-retangular-esguio',0,.299,-.095,.246,.248,.657,C.pelagem);
   B(torso,'escapulas-em-bloco',0,.310,.195,.268,.255,.215,C.pelagem);
   B(torso,'anca-angulosa',0,.288,-.372,.261,.239,.205,C.pelagem);
   B(torso,'lombo-plano',0,.433,-.111,.229,.020,.59,C.costas);
   B(torso,'peito-em-placa',0,.284,.329,.165,.178,.025,C.peito);
   B(torso,'colarinho-angular-E',-.099,.363,.293,.063,.080,.105,C.peito);
   B(torso,'colarinho-angular-D', .099,.363,.293,.063,.080,.105,C.peito);
   // Cabeça curta e quadrangular — não é um focinho de cachorro reduzido.
   const neck=V(torso,'pescoco',0,.330,.305),head=V(neck,'cabeca',0,.030,.055);
   B(head,'cranio-cubico',0,0,.022,.263,.231,.238,C.pelagem);
   B(head,'face-clara-em-quadrado',0,-.060,.154,.179,.119,.027,C.peito);
   B(head,'bochecha-quadrada-E',-.091,-.060,.144,.085,.089,.072,C.peito);
   B(head,'bochecha-quadrada-D', .091,-.060,.144,.085,.089,.072,C.peito);
   B(head,'focinho-curto-bloco',0,-.094,.178,.130,.063,.075,C.peito);
   P(head,'nariz-triangular',0,-.064,.231,[[-.038,.015],[.038,.015],[0,-.025]],.020,C.nariz);
   B(head,'queixo-facetado',0,-.142,.188,.124,.021,.068,C.pelagem);
   const pupilMeshes=[];
   for(const s of [-1,1]){
     const id=s<0?'E':'D';
     // Olhos são as únicas esferas; pupilas são placas quadradas destacadas.
     E(head,'olho-'+id,s*.069,.027,.156,.026,C.olhos);
     const pupil=B(head,'pupila-'+id,s*.069,.025,.181,.016,.032,.014,C.pupilas);
     pupilMeshes.push(pupil);
     B(head,'sobrancelha-facetada-'+id,s*.070,.085,.15,.072,.012,.012,C.costas);
     for(const k of [-1,1]){
       const whisker=B(head,'bigode-'+id+'-'+k,s*.174,-.081+k*.015,.175,.080,.004,.005,C.peito);
       whisker.rotation.z=s*(-.14+k*.26);
     }
   }
   const ears={};
   for(const s of [-1,1]){
     const id=s<0?'E':'D',e=V(head,'orelha'+id,s*.091,.103,-.006);ears[id]=e;
     // Orelhas são prismas triangulares, pontas assimétricas e base larga.
     P(e,'orelha-triangular-'+id,0,.035,0,[[-.068,-.025],[.067,-.025],[s*.021,.116]],.050,C.costas);
     P(e,'interior-orelha-'+id,0,.027,.030,[[-.035,-.012],[.036,-.012],[s*.008,.073]],.008,C.nariz);
   }
   // Cauda contínua composta de segmentos RETANGULARES, articulados e conectados.
   const tailRoot=V(torso,'cauda',0,.342,-.475);
   const t0=tailRoot, t1=V(t0,'cauda2',0,.067,-.115), t2=V(t1,'cauda3',0,.101,-.079), t3=V(t2,'cauda4',0,.097,-.033);
   B(t0,'cauda-1',0,.030,-.058,.069,.092,.160,C.pelagem);
   B(t1,'cauda-2',0,.046,-.045,.071,.139,.111,C.pelagem);
   B(t2,'cauda-3',0,.048,-.012,.075,.130,.101,C.costas);
   B(t3,'cauda-4-ponta',0,.026,.025,.075,.083,.119,C.costas);
   if(opt.coleira){B(neck,'coleira-quadrada',0,-.028,-.006,.288,.039,.118,C.coleira);B(neck,'medalha-quadrada',0,-.073,.064,.057,.055,.019,C.metal)}
   const nose=V(head,'nariz',0,-.071,.251),look=V(head,'olhar',0,.021,.177);
   const legs={},anchors={cabeca:head,olhar:look,nariz:nose,cauda:t3};
   const L1=.153,L2=.138,ground=.035,upVec=new THREE.Vector3(0,1,0);
   const initial=[['FE',-.097,.286,.184,true],['FD',.097,.286,.184,true],['HE',-.102,.283,-.382,false],['HD',.102,.283,-.382,false]];
   for(const [id,x,y,z,front] of initial){
     const hip=V(g,'ombro'+id,x,y,z),knee=V(g,'cotovelo'+id,x,y-.14,z),foot=V(g,'pata'+id,x,ground,z);
     const upper=B(g,'membro-superior-'+id,x,y-.08,z,.085,1,.088,C.pelagem);
     const lower=B(g,'membro-inferior-'+id,x,y-.21,z,.072,1,.075,C.pelagem);
     B(foot,'pata-angular-'+id,0,-.010,.032,.095,.055,.127,C.patas);
     B(foot,'dedos-em-placa-'+id,0,-.002,.074,.084,.025,.039,C.peito);
     legs[id]={x,y,z,front,hip,knee,foot,upper,lower};anchors['pata'+id]=foot;anchors['ombro'+id]=hip;
   }
   function span(mesh,a,d){const delta=d.clone().sub(a),len=delta.length();mesh.position.copy(a).add(d).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(upVec,delta.multiplyScalar(1/len));mesh.scale.y=len;}
   function solve(id,footZ,footY=ground,hipY){
     const L=legs[id],Y=hipY??L.y;
     L.hip.position.set(L.x,Y,L.z);
     const A=new THREE.Vector3(L.x,Y,L.z),D=new THREE.Vector3(L.x,footY,footZ),dy=D.y-A.y,dz=D.z-A.z;
     const dist=Math.hypot(dy,dz),limited=core.clamp(dist,.02,L1+L2-.000001),along=(L1*L1-L2*L2+limited*limited)/(2*limited),off=Math.sqrt(Math.max(0,L1*L1-along*along));
     const den=Math.max(dist,.000001),sign=L.front?1:-1;
     const M=new THREE.Vector3(L.x,A.y+(dy*along+sign*dz*off)/den,A.z+(dz*along-sign*dy*off)/den);
     span(L.upper,A,M);span(L.lower,M,D);L.knee.position.copy(M);L.foot.position.copy(D);
   }
   const rootPos=[...(opt.posicao||[0,0,0])],yaw=opt.rotacaoY||0,scale=opt.escala||1;
   function reset(){
     g.position.set(...rootPos);g.rotation.y=yaw;
     torso.position.set(0,0,0);torso.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);
     for(const e of Object.values(ears))e.rotation.set(0,0,0);
     for(const t of [t0,t1,t2,t3])t.rotation.set(0,0,0);
     for(let i=0;i<pupilMeshes.length;i++){pupilMeshes[i].position.x=(i===0?-.069:.069);pupilMeshes[i].position.y=.025;}
     for(const id of Object.keys(legs))solve(id,legs[id].z);
   }
   function lookAt(target,progress=1){
     if(!target)return{limitado:false,yaw:0,inclinacao:0};
     const v=Array.isArray(target)?target:[target.x,target.y,target.z];if(v.length!==3||v.some(x=>!Number.isFinite(x)))throw Error('Alvo invalido');
     g.updateMatrixWorld(true);const p=new THREE.Vector3();head.getWorldPosition(p);const dest=new THREE.Vector3(...v).sub(p);
     const rawYaw=Math.atan2(dest.x,dest.z)-g.rotation.y,rawPitch=-Math.atan2(dest.y,Math.hypot(dest.x,dest.z));
     const yy=core.clamp(rawYaw,-.43,.43)*progress,xx=core.clamp(rawPitch,-.25,.46)*progress;
     head.rotation.set(xx,yy,head.rotation.z);
     const slide=core.clamp(rawYaw,-.43,.43)/.43*.007*progress;for(let i=0;i<pupilMeshes.length;i++)pupilMeshes[i].position.x=(i===0?-.069:.069)+slide;
     return{limitado:Math.abs(rawYaw)>.43||rawPitch<-.25||rawPitch>.46,yaw:yy,inclinacao:xx};
   }
   function animate(name,p,amp,o){const env=Math.sin(Math.PI*p)*amp,S=core.smooth;
     if(name==='repouso'){t1.rotation.y=.08*Math.sin(p*2*Math.PI)*amp;ears.E.rotation.z=-.04*env;ears.D.rotation.z=.04*env;}
     if(name==='curiosidade'){head.rotation.z=.17*env;ears.E.rotation.z=-.19*env;ears.D.rotation.z=.11*env;t0.rotation.y=.16*env;t2.rotation.z=.18*env;if(o.alvo)lookAt(o.alvo,env);}
     if(name==='observar_alvo'||name==='acompanhar_objeto'){
       if(o.alvo)lookAt(o.alvo,env);else head.rotation.y=.25*env;
       if(name==='acompanhar_objeto'){t0.rotation.y=.26*env;t1.rotation.z=.14*env;ears.E.rotation.z=-.08*env;ears.D.rotation.z=.08*env;}
     }
     if(name==='farejar'){neck.rotation.x=.30*env;head.rotation.x=.25*env;t0.rotation.z=.08*env;}
     if(name==='sentar'||isSittingContext){
       const pose=S(Math.min(1,p*2))*S(Math.min(1,(1-p)*2))*amp;
       torso.position.y=-.065*pose;torso.rotation.x=-.36*pose;
       for(const [id,L] of Object.entries(legs)){
         const rear=!L.front;
         solve(id,L.z+(rear?.052*pose:0),ground,L.y-(rear?.142*pose:0));
       }
       t0.rotation.x=-.23*pose;head.rotation.x=-.08*pose;
     }
     if(name==='caminhar'){
       const dist=o.distanciaM||.43,cycles=4,stride=dist/cycles,stance=.63,travel=dist*p*amp;
       g.position.set(rootPos[0]+Math.sin(yaw)*travel,rootPos[1],rootPos[2]+Math.cos(yaw)*travel);
       const support={},feet={};
       for(const [id,L] of Object.entries(legs)){
         const phaseOffset=(id==='FE'||id==='HD')?0:.5;
         const u=cycles*p+phaseOffset,n=Math.floor(u),phase=u-n;
         const start=L.z+stride*(n-phaseOffset-.12)/scale;
         const target=phase<stance?start:start+stride/scale*S((phase-stance)/(1-stance));
         const lift=phase<stance?0:.029*Math.sin(Math.PI*(phase-stance)/(1-stance))*amp;
         solve(id,target-travel/scale,ground+lift);
         support[id]=phase<stance;
       }
       torso.position.y=.004*Math.sin(cycles*p*Math.PI*2)*env;
       t0.rotation.y=.15*Math.sin(cycles*p*Math.PI*2);t1.rotation.z=.08*Math.sin(cycles*p*Math.PI*2+.4);
       g.updateMatrixWorld(true);
       for(const [id,L] of Object.entries(legs)){const v=new THREE.Vector3();L.foot.getWorldPosition(v);feet[id]=v.toArray();}
       return{deslocamentoM:travel,emApoio:support,patas:feet};
     }
     return{deslocamentoM:0,emApoio:Object.fromEntries(Object.keys(legs).map(k=>[k,true]))};
   }
   return{juntas:{tronco:torso,pescoco:neck,cabeca:head,orelhas:ears,cauda:[t0,t1,t2,t3],pupilas:pupilMeshes,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},ancoras:anchors,
     dimensoes:{alturaAproxM:.68,comprimentoCorpoM:.90},limites:{cabecaYaw:[-.43,.43],cabecaPitch:[-.25,.46]},reset,animate,look:lookAt};
 },ACT,DUR);
 const innerAtuar=base.atuar;
 return Object.assign(base,{atuar(name,t,opts={}){
   if(!opts||typeof opts!=='object')return innerAtuar(name,t,opts);
   isSittingContext=opts.posturaSentada===true;
   const newOpts={...opts};delete newOpts.posturaSentada;
   try{return innerAtuar(name,t,newOpts);}finally{isSittingContext=false;}
 }});
}
K[NAME]=Object.freeze({versao:'2.2.0',criar:create});
})(window);
