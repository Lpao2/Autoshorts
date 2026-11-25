(function(w){
'use strict';const K=w.K=w.K||{};if(K.MPVoxelCorujaV2)return;
const actions=['repousar','atencao','piscar','olhar_esquerda','olhar_direita','varrer_ambiente','observar_alvo','abrir_asas','ajeitar_penas','acomodar_poleiro'];
const durations={repousar:1.6,atencao:1.3,piscar:1.2,olhar_esquerda:1.5,olhar_direita:1.5,varrer_ambiente:1.7,observar_alvo:1.6,abrir_asas:1.2,ajeitar_penas:1.2,acomodar_poleiro:1.4};
K.MPVoxelCorujaV2={versao:'2.0.0',criar(op){
 const core=K.MPVoxelNucleoV2;if(!core)throw Error('mp-voxel-nucleo-v2.js ausente');
 return core.common('MPVoxelCorujaV2',op,(b,g,opts)=>{
 const box=b.cube,prism=b.prism,pivot=b.pivot,eye=b.eye;g.scale.setScalar(.52*(opts.escala||1));
 const C={body:0x8b6a4a,front:0xcaa982,head:0x9b7955,wing:0x765b48,wing2:0xa88762,face:0xe6cc9f,dark:0x362e2b,gold:0xe5b45b,beak:0xd5a44a,branch:0x766046};
 if(opts.cores){for(const [k,v] of Object.entries(opts.cores)){if(!Number.isInteger(v)||v<0||v>0xffffff)throw Error('Cor invalida');if(k==='plumagem')C.body=v;if(k==='iris')C.gold=v;}}
 const branch=pivot(g,'galho',0,-.10,0);if(opts.galho!==false){box(branch,'galho-hexagonal-em-bloco',0,0,0,1.16,.14,.23,C.branch);box(branch,'galho-base-aresta',0,-.075,0,1.06,.035,.17,C.dark);}
 const feet={};for(const s of [-1,1]){
   const side=s<0?'E':'D';const a=pivot(g,'pata'+side,s*.15,0,.10);feet[side]=a;
   box(a,'tarso-'+side,0,.10,-.018,.105,.23,.125,C.gold);
   for(let i=-1;i<=1;i++)box(a,'dedo-'+side+'-'+i,i*.052,.019,.115,.042,.055,.30,C.gold);
   box(a,'dedo-posterior-'+side,0,.02,-.11,.050,.055,.13,C.gold);
   for(let i=-1;i<=1;i++)prism(a,'garra-'+side+i,i*.052,.035,.25,[[-.017,0],[.018,0],[.017,-.055],[-.014,-.055]],.06,C.dark);
 }
 const trunk=pivot(g,'tronco',0,.35,0);
 box(trunk,'corpo-caixa-profunda',0,.13,-.055,.55,.58,.48,C.body);
 box(trunk,'peito-quadrado',0,.09,.204,.40,.48,.068,C.front);
 box(trunk,'barriga-chata',0,-.11,.155,.35,.14,.08,C.front);
 for(const s of [-1,1]){
  box(trunk,'pluma-lateral-'+s,s*.30,.015,-.11,.12,.32,.32,C.body);
 }
 const head=pivot(trunk,'cabeca',0,.57,.135);
 box(head,'cabeca-retangular',0,.095,0,.61,.49,.47,C.head);
 box(head,'mascara-frontal',0,.08,.258,.55,.38,.052,C.face);
 // angular facial discs, flat exposed planes: square not spherical.
 for(const s of [-1,1]){
  box(head,'disco-facial-'+s,s*.151,.105,.29,.265,.27,.035,C.front);
  eye(head,'iris-'+s,s*.152,.117,.316,.073,C.gold);
  eye(head,'pupila-'+s,s*.152,.120,.381,.037,C.dark);
  eye(head,'brilho-'+s,s*.172,.143,.409,.013,0xffffff);
 }
 const lids={};for(const s of [-1,1]){
   const side=s<0?'E':'D';lids[side]=box(head,'palpebra-'+side,s*.152,.246,.395,.167,.024,.018,C.head);
 }
 prism(head,'bico-triangular',0,-.08,.34,[[-.075,.045],[.075,.045],[0,-.10]],.13,C.beak);
 for(const s of [-1,1]){
  prism(head,'tufo-orelha-'+s,s*.258,.341,-.055,[[-.068,-.10],[.08,-.10],[s*.072,.185]],.15,C.wing);
  prism(head,'pluma-bochecha-'+s,s*.278,-.085,.10,[[-.065,.075],[.058,.075],[0,-.08]],.15,C.head);
 }
 const wings={}, feathers={};for(const s of [-1,1]){
   const side=s<0?'E':'D';const wing=pivot(trunk,'asa'+side,s*.31,.27,-.06);wings[side]=wing;
   box(wing,'asa-raiz-'+side, s*.10,-.15,0,.24,.42,.29,C.wing);
   box(wing,'asa-ponta-'+side,s*.145,-.365,-.025,.22,.22,.26,C.wing2);
   feathers[side]=pivot(wing,'penas'+side,s*.1,-.30,.04);
   for(let i=0;i<3;i++)box(feathers[side],'pena-facetada-'+side+'-'+i,s*(i-1)*.048,-.11-i*.029,0,.058,.23-i*.035,.10,C.wing);
 }
 const tail=pivot(trunk,'cauda',0,-.13,-.29);
 for(let i=-1;i<=1;i++)box(tail,'pena-da-cauda-'+i,i*.11,-.10,-.09,.105,.095,.33,C.wing);
 const gaze=pivot(head,'olhar',0,.14,.42),beak=pivot(head,'bico',0,-.04,.42);
 const a={pataE:feet.E,pataD:feet.D,cabeca:head,bico:beak,olhar:gaze,cauda:tail,asaE:wings.E,asaD:wings.D};
 function reset(){trunk.position.set(0,.35,0);trunk.rotation.set(0,0,0);head.rotation.set(0,0,0);tail.rotation.set(0,0,0);for(const side of ['E','D']){wings[side].rotation.set(0,0,0);feathers[side].rotation.set(0,0,0);lids[side].position.y=.246;lids[side].scale.y=.024;}}
 function look(target,amp=1){if(!target)return {limitado:false,yaw:0,inclinacao:0};const xyz=Array.isArray(target)?target:[target.x,target.y,target.z];if(!xyz||xyz.length!==3||xyz.some(v=>!Number.isFinite(v)))throw Error('alvo invalido');g.updateMatrixWorld(true);let v=new b.THREE.Vector3(...xyz),here=new b.THREE.Vector3();head.getWorldPosition(here);v.sub(here);const y=core.clamp(Math.atan2(v.x,v.z)-g.rotation.y,-1.35,1.35)*amp;const p=core.clamp(-Math.atan2(v.y,Math.hypot(v.x,v.z)),-.38,.38)*amp;head.rotation.y=y;head.rotation.x=p;return {limitado:Math.abs(y)>=1.35,yaw:y,inclinacao:p};}
 function animate(n,p,amp,op){const e=Math.sin(Math.PI*p)*amp, sw=core.smooth;let opening=0;
 if(n==='atencao'){head.rotation.x=-.09*e;if(op.alvo)look(op.alvo,e);}
 if(n==='olhar_esquerda')head.rotation.y=-1.32*e;
 if(n==='olhar_direita')head.rotation.y=1.32*e;
 if(n==='varrer_ambiente')head.rotation.y=1.20*Math.sin((p-.5)*Math.PI)*amp;
 if(n==='observar_alvo')op.alvo?look(op.alvo,e):head.rotation.y=.5*e;
 if(n==='piscar'||n==='repousar'){
    const blink=n==='piscar'?Math.pow(Math.max(0,1-Math.abs(p-.5)*4),1):Math.pow(Math.max(0,Math.sin(p*2*Math.PI)),10)*.45;
    for(const side of ['E','D']){lids[side].position.y=.247-blink*.105;lids[side].scale.y=.024+blink*.16;}
 }
 if(n==='abrir_asas')opening=1.18*e;
 if(n==='ajeitar_penas')opening=.22*e;
 if(opening){wings.E.rotation.z=-opening;wings.D.rotation.z=opening;feathers.E.rotation.z=-.1*e;feathers.D.rotation.z=.1*e;}
 if(n==='acomodar_poleiro')trunk.position.y=.35-.068*e;
 if(n==='repousar')trunk.rotation.z=.012*e;
 return {deslocamentoM:0,emApoio:{pataE:true,pataD:true}};
 }
 return {dimensoes:{alturaAproxM:.85,larguraM:.60},limites:{cabecaYaw:[-1.35,1.35]},juntas:{tronco:trunk,cabeca:head,asas:wings,penas:feathers,cauda:tail,patas:feet,palpebras:lids},ancoras:a,reset,animate,look};
 },actions,durations);
}};
})(window);
