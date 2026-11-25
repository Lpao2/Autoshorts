(function(w){
'use strict';const K=w.K=w.K||{};if(K.MPVoxelQuadrupedesV2)return;
function build(spec){
 const core=K.MPVoxelNucleoV2;if(!core)throw Error('mp-voxel-nucleo-v2.js ausente');
 const actions=spec.kind==='pig'?['repouso','atencao','caminhar','farejar_solo','observar_alvo','descansar','mover_orelhas','mexer_cauda','parar']:['repouso','atencao','andar','sentar','farejar','acompanhar_objeto'];
 const durations=spec.kind==='pig'?{repouso:1.2,atencao:1.4,caminhar:4.8,farejar_solo:2.1,observar_alvo:1.5,descansar:1.3,mover_orelhas:1.2,mexer_cauda:1.1,parar:.8}:{repouso:1.2,atencao:1.3,andar:6,sentar:1.8,farejar:1.4,acompanhar_objeto:1.6};
 return {versao:'2.0.0',criar(op){return core.common(spec.namespace,op,(b,g,opts)=>{
 const pig=spec.kind==='pig',worldScale=(pig?1:.80)*(opts.escala||1);g.scale.setScalar(worldScale);const C=pig?{fur:0xd9928a,side:0xf1b3a5,back:0xb86668,face:0xf6c1b0,nose:0xed8a95,inner:0xc56f7a,hoof:0x6a5550,eye:0x241c1e,collar:0x508a78}:{fur:0xa8794a,side:0xba9060,back:0x79523a,face:0xd8ad78,nose:0x322b29,inner:0x815748,hoof:0x6a5239,eye:0x231a15,collar:0x438779};
 if(opts.cores){for(const [k,v] of Object.entries(opts.cores)){if(!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida');if(k==='pelo')C.fur=v;if(k==='costas')C.back=v;}}
 const box=b.cube,prism=b.prism,pivot=b.pivot,eye=b.eye;
 const trunk=pivot(g,'tronco');
 if(pig){
   box(trunk,'abdomen-retangular',0,.45,-.09,.64,.42,.99,C.fur);
   box(trunk,'peito-bloco',0,.48,.29,.68,.47,.39,C.side);
   box(trunk,'quadril-bloco',0,.45,-.50,.62,.40,.35,C.fur);
   box(trunk,'dorso-plano',0,.68,-.09,.57,.045,.87,C.back);
   if(opts.manchas!==false){box(trunk,'mancha-facetada-ombro',-.318,.51,.2,.026,.17,.22,C.back);box(trunk,'mancha-quadril',.313,.47,-.38,.028,.14,.26,C.back)}
 } else {
   box(trunk,'torax-bloco',0,.67,.27,.54,.62,.52,C.side);
   box(trunk,'barriga-retangular',0,.63,-.21,.46,.38,.74,C.fur);
   box(trunk,'quadril-bloco',0,.65,-.55,.49,.46,.31,C.fur);
   box(trunk,'dorso-angular',0,.89,-.18,.49,.052,.92,C.back);
   box(trunk,'peito-claro',0,.59,.523,.28,.34,.035,C.face);
 }
 const neck=pivot(trunk,'pescoco',0,pig?.52:.89,pig?.53:.53);
 const head=pivot(neck,'cabeca');
 if(pig){
  box(head,'cranio-cubico',0,.02,.13,.51,.39,.43,C.face);
  box(head,'bochecha-esquerda',-.18,-.075,.28,.14,.14,.16,C.side);
  box(head,'bochecha-direita',.18,-.075,.28,.14,.14,.16,C.side);
  box(head,'focinho-bloco',0,-.074,.416,.39,.235,.23,C.nose);
  for(const s of [-1,1]){
    box(head,'narina'+s,s*.105,-.065,.537,.052,.07,.018,C.inner);
    eye(head,'olho'+s,s*.207,.106,.332,.038,C.eye);
    box(head,'sobrancelha'+s,s*.207,.154,.33,.11,.023,.035,C.back);
  }
 } else {
  box(head,'cranio-angular',0,.05,.13,.47,.39,.43,C.fur);
  box(head,'focinho-alongado',0,-.105,.44,.315,.22,.39,C.face);
  box(head,'nariz-bloco',0,-.085,.655,.19,.095,.07,C.nose);
  box(head,'mandibula',0,-.233,.43,.28,.05,.31,C.side);
  for(const s of [-1,1]){
   eye(head,'olho'+s,s*.205,.135,.322,.037,C.eye);
   box(head,'sobrancelha'+s,s*.21,.187,.327,.092,.025,.043,C.back);
  }
 }
 const ears={};for(const s of [-1,1]){
   const name=s<0?'E':'D', ex=pig?s*.205:s*.175, ey=pig?.225:.23;
   const ear=pivot(head,'orelha'+name,ex,ey,pig?.08:.05);ears[name]=ear;
   if(pig){
     prism(ear,'orelha-externa-'+name,0,.03,0,[[-.095,-.07],[.085,-.07],[.08,.07],[.014,.19],[-.095,.145]],.09,C.fur);
     prism(ear,'orelha-interna-'+name,0,.04,.055,[[-.06,-.05],[.045,-.05],[.04,.045],[0,.125],[-.06,.105]],.015,C.inner);
   }else{
     prism(ear,'orelha-triangulo-'+name,0,.04,-.02,[[-.095,-.09],[.085,-.09],[.05,.10],[0,.235],[-.05,.19]],.10,C.back);
     prism(ear,'orelha-interior-'+name,0,.053,.04,[[-.055,-.06],[.05,-.06],[.022,.07],[0,.16],[-.025,.125]],.018,C.inner);
   }
 }
 const nose=pivot(head,'focinho',0,pig?-.075:-.09,pig?.551:.69);const gaze=pivot(head,'olhar',0,.09,pig?.47:.54);
 const tail=pivot(trunk,'cauda',0,pig?.48:.66,pig?-.69:-.76);
 if(pig){
   const pieces=[[0,.02,-.03,.105,.08,.13],[.09,.055,-.14,.13,.075,.095],[.13,.16,-.18,.085,.12,.08],[.09,.23,-.2,.12,.07,.08],[0,.23,-.22,.09,.08,.09]];
   pieces.forEach((p,i)=>box(tail,'segmento-cauda-espiral-'+i,...p,C.fur));
 }else{
   const s1=pivot(tail,'cauda-segmento1',0,.08,-.15);
   box(tail,'cauda-base',0,.04,-.15,.15,.15,.35,C.fur);
   box(s1,'cauda-escova',0,.12,-.16,.21,.20,.35,C.back);
 }
 if(opts.coleira){box(neck,'coleira',0,-.14,-.05,pig?.56:.50,.07,.09,C.collar);}
 const legSpecs={FE:{x:pig?-.242:-.205,z:pig?.32:.34,y:pig?.32:.68,front:true},FD:{x:pig?.242:.205,z:pig?.32:.34,y:pig?.32:.68,front:true},HE:{x:pig?-.225:-.196,z:pig?-.45:-.56,y:pig?.305:.63,front:false},HD:{x:pig?.225:.196,z:pig?-.45:-.56,y:pig?.305:.63,front:false}};
 const legs={},joints={};const anchors={focinho:nose,olhar:gaze,cabeca:head,cauda:tail};
 const up=pig?.183:.37,lo=pig?.157:.32,footY=pig?.037:.055,footD=pig?.14:.17;
 for(const [id,p] of Object.entries(legSpecs)){
   const hip=pivot(g,'articulacao'+id,p.x,p.y,p.z), knee=pivot(g,'joelho'+id), ankle=pivot(g,'pata'+id,p.x,footY,p.z);
   const upper=box(g,'perna-superior-'+id,p.x,p.y-up/2,p.z,pig?.165:.15,up,pig?.17:.18,C.fur);
   const lower=box(g,'perna-inferior-'+id,p.x,p.y-up-lo/2,p.z,pig?.143:.127,lo,pig?.14:.14,C.side);
   box(ankle,'casco-'+id,0,-footY/2,footD*.12,pig?.18:.17,footY*1.55,footD,C.hoof);
   // Toe notch is physical gap between two angular front tips.
   if(pig){box(ankle,'casco-parte-esquerda-'+id,-.052,0,.07,.068,.065,.085,C.hoof);box(ankle,'casco-parte-direita-'+id,.052,0,.07,.068,.065,.085,C.hoof);}
   legs[id]={...p,hip,knee,ankle,upper,lower};joints[id]={quadril:hip,joelho:knee,pata:ankle};anchors[pig?'casco'+id:'pata'+id]=ankle;anchors['articulacao'+id]=hip;
 }
 const vec=new b.THREE.Vector3(),upAxis=new b.THREE.Vector3(0,1,0);
 function setSeg(mesh,a,z){const mid=a.clone().add(z).multiplyScalar(.5);mesh.position.copy(mid);const v=z.clone().sub(a);mesh.quaternion.setFromUnitVectors(upAxis,v.clone().normalize());mesh.scale.y=v.length();}
 function legSolve(id,z,y=footY){const l=legs[id],hyp=new b.THREE.Vector3(l.x,l.y,l.z),end=new b.THREE.Vector3(l.x,y,z);
   const dy=end.y-hyp.y,dz=end.z-hyp.z,d=Math.hypot(dy,dz),L1=up,L2=lo;
   const dc=core.clamp(d,.03,L1+L2-.00001), q=(L1*L1-L2*L2+dc*dc)/(2*dc), h=Math.sqrt(Math.max(0,L1*L1-q*q));
   const ky=hyp.y+(dy*q + dz*h*(l.front?1:-1))/d;
   const kz=hyp.z+(dz*q - dy*h*(l.front?1:-1))/d;
   const k=new b.THREE.Vector3(l.x,ky,kz);
   setSeg(l.upper,hyp,k);setSeg(l.lower,k,end);l.knee.position.copy(k);l.ankle.position.copy(end);
 }
 const reset=()=>{g.position.set(...(opts.posicao||[0,0,0]));head.rotation.set(0,0,0);neck.rotation.set(0,0,0);trunk.position.set(0,0,0);for(const e of Object.values(ears))e.rotation.set(0,0,0);tail.rotation.set(0,0,0);for(const [id,l]of Object.entries(legs))legSolve(id,l.z);};
 function look(target,a=1){if(!target)return{limitado:false,yaw:0,inclinacao:0};let xyz=Array.isArray(target)?target:[target.x,target.y,target.z];if(xyz.length!==3||xyz.some(v=>!Number.isFinite(v)))throw Error('alvo invalido');g.updateMatrixWorld(true);const v=new b.THREE.Vector3(...xyz);head.getWorldPosition(vec);v.sub(vec);const yaw=core.clamp(Math.atan2(v.x,v.z)-g.rotation.y,-.49,.49)*a;const pitch=core.clamp(-Math.atan2(v.y,Math.hypot(v.x,v.z)),-.35,.4)*a;head.rotation.y=yaw;head.rotation.x=pitch;return{limitado:Math.abs(yaw)>=.49,yaw,inclinacao:pitch};}
 function animate(name,p,amp,op){const sw=core.smooth,env=Math.sin(Math.PI*p)*amp;
  if(name==='atencao'||name==='observar_alvo'||name==='acompanhar_objeto'){neck.rotation.y=.12*env;if(op.alvo)look(op.alvo,env);else head.rotation.y=.28*env;ears.E.rotation.z=-.13*env;ears.D.rotation.z=.13*env;}
  if(name==='farejar_solo'||name==='farejar'){neck.rotation.x=.5*env;head.rotation.x=.34*env;}
  if(pig&&name==='observar_alvo'&&op.transicaoFarejar){neck.rotation.x=.48*(1-p)*amp;head.rotation.x+=.24*(1-p)*amp;}
  if(name==='mover_orelhas'){ears.E.rotation.z= -.28*env;ears.D.rotation.z=.25*env;}
  if(name==='mexer_cauda'||name==='repouso'||name==='atencao'||name==='acompanhar_objeto'){tail.rotation.y=.32*env;}
  if(name==='descansar'||name==='sentar'){
     const d=sw(Math.min(1,p*2))*sw(Math.min(1,(1-p)*2))*amp;
     trunk.position.y=-d*(pig?.065:.17);trunk.rotation.x=d*(pig?.07:-.13);
     for(const [id,l]of Object.entries(legs))legSolve(id,l.z+(l.front?d*.035:-d*.14),footY);
  }
  if(name==='caminhar'||name==='andar'){
   const dist=op.distanciaM|| (pig?.64:1.2);const cycles=pig?4:5;const stride=dist/cycles;
   g.position.z=(opts.posicao?.[2]||0)+op.deslocamentoBaseM+dist*p*amp;
   let feet={};let support={};
   for(const [id,l]of Object.entries(legs)){
    const off=(id==='FE'||id==='HD')?0:.5;const u=cycles*p+off;const n=Math.floor(u);const phase=u-n;const stance=.62;
    const start=l.z+(stride/worldScale)*(n-off)-stride*.15/worldScale;
    const wz=phase<stance?start:start+stride*sw((phase-stance)/(1-stance));
    const lift=phase<stance?0:(pig?.048:.082)*Math.sin(Math.PI*(phase-stance)/(1-stance));
    legSolve(id,wz-dist*p*amp/worldScale,footY+lift*amp);
    const world=new b.THREE.Vector3();l.ankle.getWorldPosition(world);
    feet[id]=world.toArray();support[id]=phase<stance;
   }
   trunk.position.y=(pig?.007:.012)*Math.sin(cycles*p*Math.PI*2)*env;
   tail.rotation.y=.09*Math.sin(p*Math.PI*cycles*2);
   return{deslocamentoM:dist*p*amp,emApoio:support,patas:feet};
  }
  return {deslocamentoM:0};
 }
 return {juntas:{tronco:trunk,pescoco:neck,cabeca:head,orelhas:ears,cauda:tail,pernas:joints},ancoras:anchors,dimensoes:pig?{alturaAproxM:.93,comprimentoAproxM:2.01}:{alturaAproxM:1.18,comprimentoAproxM:1.98},limites:{cabecaYaw:[-.49,.49]},reset,animate,look};
 },actions,durations);}};
}
K.MPVoxelQuadrupedesV2=Object.freeze({versao:'2.0.0',build});
})(window);
