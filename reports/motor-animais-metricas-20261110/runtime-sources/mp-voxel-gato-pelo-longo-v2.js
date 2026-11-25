/* Máquina Preguiça 3D / L01-I36 / Gato de pelo longo voxel V2. Three.js r160. */
(function (w) {
'use strict';
const K = w.K = w.K || {};
if (K.MPVoxelGatoPeloLongoV2) return;
const NAME = 'MPVoxelGatoPeloLongoV2';
const ACT = ['repouso','curiosidade','caminhar','sentar','descansar','observar_alvo','acompanhar_objeto'];
const DUR = {repouso:1.4,curiosidade:1.5,caminhar:5.4,sentar:1.5,descansar:1.8,observar_alvo:1.7,acompanhar_objeto:2.1};
const COLORS = {pelagem:0xc5af91,costas:0x927a66,peito:0xf0debb,orelhas:0x927565,olhos:0xb6c89c,pupilas:0x242722,nariz:0xb77f78,patas:0x8e7765,coleira:0x47786e,metal:0xe2ce9f,juba:0xe7d2b1,tufos:0xc8a88b,cauda:0x947a65};
function create(options={}) {
 const core = K.MPVoxelNucleoV2;
 if (!core) throw Error('Carregar mp-voxel-nucleo-v2.js primeiro');
 const {juba=1,corJuba,corTufos,corCauda,...coreOptions}=options;
 if (!Number.isFinite(juba)||juba<.7||juba>1.3) throw Error('juba fora de [0.7,1.3]');
 for(const [k,v] of Object.entries({corJuba,corTufos,corCauda})) {
   if(v!==undefined&&(!Number.isInteger(v)||v<0||v>0xffffff)) throw Error('Cor invalida: '+k);
 }

 // Compatibilidade com posturaSentada (manual V1) sem alterar o núcleo V2 compartilhado.
 let isSittingContext=false;
 const base=core.common(NAME,coreOptions,(b,g,opt)=>{
   const B=b.cube,P=b.prism,V=b.pivot,E=b.eye,THREE=b.THREE;
   const C={...COLORS};
   if(opt.cores)for(const [k,v] of Object.entries(opt.cores)){
     if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida ou nao suportada: '+k);
     C[k]=v;
   }
   if(corJuba!==undefined)C.juba=corJuba;
   if(corTufos!==undefined)C.tufos=corTufos;
   if(corCauda!==undefined)C.cauda=corCauda;
   // Pelão em blocos, não esferas: tronco mais alto, colar de placas e quadris texturizados em degraus.
   const torso=V(g,'tronco');
   B(torso,'tronco-retangular-pelagem-longa',0,.301,-.100,.286,.283,.682,C.pelagem);
   B(torso,'escapulas-em-bloco',0,.317,.205,.320,.300,.245,C.pelagem);
   B(torso,'anca-angular',0,.297,-.374,.300,.267,.234,C.pelagem);
   B(torso,'peito-placa-principal',0,.294,.339,.237,.236,.040,C.peito);
   // Juba escalonada: seis blocos angulares, sem pompons/bolas. A escala varia pelo parâmetro juba.
   B(torso,'juba-nuca-centro',0,.479,.310,.240,.100*juba,.205,C.juba);
   B(torso,'juba-peito-escalonada',0,.216,.348,.240,.190*juba,.085,C.juba);
   for(const s of [-1,1]){
     const id=s<0?'E':'D';
     const side=B(torso,'juba-ombro-'+id,s*.163,.345,.269,.078*juba,.233*juba,.231,C.juba);
     side.rotation.z=s*.075;
   }
   // Cabeça curta e quadrangular — não é um focinho de cachorro reduzido.
   const neck=V(torso,'pescoco',0,.358,.309),head=V(neck,'cabeca',0,.030,.058);
   B(head,'cranio-cubico',0,.006,.022,.281,.258,.250,C.pelagem);
   B(head,'face-clara-em-quadrado',0,-.069,.157,.192,.139,.034,C.peito);
   B(head,'bochecha-quadrada-E',-.124,-.083,.132,.115,.138,.098,C.juba);
   B(head,'bochecha-quadrada-D', .124,-.083,.132,.115,.138,.098,C.juba);
   // Tufos discretos em prismas, integrados à face e nunca bolinhas.
   for(const s of [-1,1]){
      P(head,'tufo-bochecha-'+s,s*.159,-.123,.151,[[-.058,.076],[.036,.081],[s*.026,-.077]],.050,C.tufos);
   }
   B(head,'focinho-bloco-compacto',0,-.114,.190,.146,.071,.076,C.peito);
   P(head,'nariz-triangular',0,-.097,.238,[[-.038,.018],[.038,.018],[0,-.029]],.020,C.nariz);
   B(head,'queixo-angular',0,-.167,.193,.132,.028,.071,C.peito);
   const pupilMeshes=[];
   for(const s of [-1,1]){
     const id=s<0?'E':'D';
     // Olhos são as únicas esferas; pupilas são placas quadradas destacadas.
     E(head,'olho-'+id,s*.076,.030,.165,.025,C.olhos);
     const pupil=B(head,'pupila-'+id,s*.076,.028,.188,.016,.032,.014,C.pupilas);
     pupilMeshes.push(pupil);
     for(const k of [0]){
       const whisker=B(head,'bigode-'+id+'-'+k,s*.192,-.094+k*.015,.187,.085,.004,.005,C.peito);
       whisker.rotation.z=s*(-.14+k*.26);
     }
   }
   const ears={};
   for(const s of [-1,1]){
     const id=s<0?'E':'D',e=V(head,'orelha'+id,s*.105,.121,-.014);ears[id]=e;
     // Orelhas são prismas triangulares, pontas assimétricas e base larga.
     P(e,'orelha-triangular-'+id,0,.039,0,[[-.074,-.022],[.072,-.020],[s*.021,.133]],.056,C.costas);
     P(e,'interior-orelha-'+id,0,.032,.034,[[-.041,-.008],[.040,-.008],[s*.008,.090]],.010,C.nariz);
     P(e,'tufo-orelha-angular-'+id,s*.034,.129,-.006,[[-.030,-.040],[.029,-.033],[s*.019,.057]],.033,C.tufos);
   }
   // Cauda volumosa em CINCO blocos articulados conectados (escada angular, sem cápsulas).
   const tailRoot=V(torso,'cauda',0,.352,-.474);
   const t0=tailRoot,t1=V(t0,'cauda2',0,.043,-.115),t2=V(t1,'cauda3',0,.047,-.124),t3=V(t2,'cauda4',0,.032,-.125),t4=V(t3,'cauda5',0,.024,-.092);
   B(t0,'cauda-1-base',0,.023,-.069,.109,.114,.191,C.pelagem);
   B(t1,'cauda-2-escova',0,.025,-.063,.142,.133,.209,C.cauda);
   B(t2,'cauda-3-escova',0,.019,-.058,.172,.146,.218,C.tufos);
   B(t3,'cauda-4-escova',0,.030,-.043,.182,.141,.202,C.cauda);
   B(t4,'cauda-5-ponta',0,.030,-.028,.119,.126,.161,C.juba);
   if(opt.coleira){B(neck,'coleira-quadrada',0,-.028,-.006,.288,.039,.118,C.coleira);B(neck,'medalha-quadrada',0,-.073,.064,.057,.055,.019,C.metal)}
   const nose=V(head,'nariz',0,-.106,.253),look=V(head,'olhar',0,.028,.183);
   const legs={},anchors={cabeca:head,olhar:look,nariz:nose,cauda:t4};
   const L1=.153,L2=.138,ground=.035,upVec=new THREE.Vector3(0,1,0);
   const initial=[['FE',-.097,.286,.184,true],['FD',.097,.286,.184,true],['HE',-.102,.283,-.382,false],['HD',.102,.283,-.382,false]];
   for(const [id,x,y,z,front] of initial){
     const hip=V(g,'ombro'+id,x,y,z),knee=V(g,'cotovelo'+id,x,y-.14,z),foot=V(g,'pata'+id,x,ground,z);
     const upper=B(g,'membro-superior-'+id,x,y-.08,z,.085,1,.088,C.pelagem);
     const lower=B(g,'membro-inferior-'+id,x,y-.21,z,.072,1,.075,C.pelagem);
     B(foot,'pata-angular-'+id,0,-.010,.032,.095,.055,.127,C.patas);
     B(foot,'tufo-dorso-pata-'+id,0,.050,.026,.105,.042,.087,C.peito);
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
     for(const t of [t0,t1,t2,t3,t4])t.rotation.set(0,0,0);
     for(let i=0;i<pupilMeshes.length;i++){pupilMeshes[i].position.x=(i===0?-.076:.076);pupilMeshes[i].position.y=.028;}
     for(const id of Object.keys(legs))solve(id,legs[id].z);
   }
   function lookAt(target,progress=1){
     if(!target)return{limitado:false,yaw:0,inclinacao:0};
     const v=Array.isArray(target)?target:[target.x,target.y,target.z];if(v.length!==3||v.some(x=>!Number.isFinite(x)))throw Error('Alvo invalido');
     g.updateMatrixWorld(true);const p=new THREE.Vector3();head.getWorldPosition(p);const dest=new THREE.Vector3(...v).sub(p);
     const rawYaw=Math.atan2(dest.x,dest.z)-g.rotation.y,rawPitch=-Math.atan2(dest.y,Math.hypot(dest.x,dest.z));
     const yy=core.clamp(rawYaw,-.43,.43)*progress,xx=core.clamp(rawPitch,-.25,.46)*progress;
     head.rotation.set(xx,yy,head.rotation.z);
     const slide=core.clamp(rawYaw,-.43,.43)/.43*.007*progress;for(let i=0;i<pupilMeshes.length;i++)pupilMeshes[i].position.x=(i===0?-.076:.076)+slide;
     return{limitado:Math.abs(rawYaw)>.43||rawPitch<-.25||rawPitch>.46,yaw:yy,inclinacao:xx};
   }
   function animate(name,p,amp,o){const env=Math.sin(Math.PI*p)*amp,S=core.smooth;
     if(name==='repouso'){t1.rotation.y=.08*Math.sin(p*2*Math.PI)*amp;t3.rotation.z=.08*Math.sin(p*Math.PI*2)*amp;ears.E.rotation.z=-.04*env;ears.D.rotation.z=.04*env;}
     if(name==='curiosidade'){head.rotation.z=.17*env;ears.E.rotation.z=-.19*env;ears.D.rotation.z=.11*env;t0.rotation.y=.16*env;t2.rotation.z=.18*env;t4.rotation.z=.12*env;if(o.alvo)lookAt(o.alvo,env);}
     if(name==='observar_alvo'||name==='acompanhar_objeto'){
       if(o.alvo)lookAt(o.alvo,env);else head.rotation.y=.25*env;
       if(name==='acompanhar_objeto'){t0.rotation.y=.26*env;t1.rotation.z=.14*env;ears.E.rotation.z=-.08*env;ears.D.rotation.z=.08*env;}
     }
     if(name==='descansar'){
       // Descanso sentado e sem deitar: frente apoiada, quadril abaixado, cabeça baixa.
       const q=core.smooth(Math.min(1,p*2))*amp;
       torso.position.y=-.090*q;torso.rotation.x=-.13*q;
       neck.rotation.x=.21*q;head.rotation.z=.07*Math.sin(2*Math.PI*p)*amp;
       for(const [id,L]of Object.entries(legs)) solve(id,L.z+(!L.front?.045*q:0),ground,L.y-(!L.front?.13*q:0));
       t0.rotation.x=-.12*q;t1.rotation.y=.07*q;t3.rotation.z=.12*q;
     }
     if(name==='sentar'||isSittingContext){
       const pose=S(Math.min(1,p*2))*S(Math.min(1,(1-p)*2))*amp;
       torso.position.y=-.085*pose;torso.rotation.x=-.13*pose;
       for(const [id,L] of Object.entries(legs)){
         const rear=!L.front;
         solve(id,L.z+(rear?.095*pose:0),ground,L.y-(rear?.13*pose:0));
       }
       t0.rotation.x=-.23*pose;head.rotation.x=-.08*pose;t2.rotation.y=.07*pose;t3.rotation.z=.10*pose;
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
       t0.rotation.y=.13*Math.sin(cycles*p*Math.PI*2);t1.rotation.z=.06*Math.sin(cycles*p*Math.PI*2+.4);t3.rotation.z=.10*Math.sin(cycles*p*Math.PI*2+.5);
       g.updateMatrixWorld(true);
       for(const [id,L] of Object.entries(legs)){const v=new THREE.Vector3();L.foot.getWorldPosition(v);feet[id]=v.toArray();}
       return{deslocamentoM:travel,emApoio:support,patas:feet};
     }
     return{deslocamentoM:0,emApoio:Object.fromEntries(Object.keys(legs).map(k=>[k,true]))};
   }
   return{juntas:{tronco:torso,pescoco:neck,cabeca:head,orelhas:ears,cauda:[t0,t1,t2,t3,t4],pupilas:pupilMeshes,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},ancoras:anchors,
     dimensoes:{alturaAproxM:.73,comprimentoCorpoM:1.02},limites:{cabecaYaw:[-.43,.43],cabecaPitch:[-.25,.46]},reset,animate,look:lookAt};
 },ACT,DUR);
 const innerAtuar=base.atuar;
 return Object.assign(base,{atuar(name,t,opts={}){
   if(!opts||typeof opts!=='object')return innerAtuar(name,t,opts);
   isSittingContext=opts.posturaSentada===true;
   const newOpts={...opts};delete newOpts.posturaSentada;
   try{return innerAtuar(name,t,newOpts);}finally{isSittingContext=false;}
 }});
}
K[NAME]=Object.freeze({versao:'2.3.0',criar:create});
})(window);
