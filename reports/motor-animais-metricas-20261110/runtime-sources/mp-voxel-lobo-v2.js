/* Máquina Preguiça 3D · L01-I46 · LOBO VOXEL V2 · Three.js 0.160.0
 * Silhueta reconstruída em caixas/prismas. Olhos são as únicas esferas.
 * Carregamento: mp-voxel-nucleo-v2.js -> este arquivo. Nenhuma alteração à V1.
 * Eixos +Y cima, +Z frente, medidas em metros. IIFE isolada em window.K.
 */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelLoboV2';if(K[NAME])throw Error(NAME+' já registrado');
 const ACT=Object.freeze(['repousar','atencao','orientar_orelhas','caminhar','farejar','observar_alvo','acompanhar_alvo','vigiar','uivar_silencioso','parar']);
 const DUR=Object.freeze({repousar:1,atencao:1.15,orientar_orelhas:1.1,caminhar:3.8,farejar:1.4,observar_alvo:1.35,acompanhar_alvo:2,vigiar:1.5,uivar_silencioso:1.3,parar:.6});
 const COLORS=Object.freeze({pelo:0x8a8980,costas:0x4a5050,peito:0xccc6ae,face:0x99968b,focinho:0xa5a198,orelha:0x55534c,interior:0x9b8278,patas:0x65635d,cauda:0x787870,ponta:0x484a48,olho:0x2d2b27,nariz:0x33332f,mandibula:0xc4bda7,linha:0x54483f});
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const number=(x,n)=>{if(typeof x!=='number'||!Number.isFinite(x))throw TypeError(n+' deve ser finito');return x;};
 const vec=(x,n)=>{const v=Array.isArray(x)?x:x&&typeof x==='object'?[x.x,x.y,x.z]:null;if(!v||v.length!==3||v.some(a=>typeof a!=='number'||!Number.isFinite(a)))throw TypeError(n+' invalido');return v;};
 function criar(op={}){
  if(!op||typeof op!=='object'||Array.isArray(op))throw TypeError('opcoes invalidas');
  for(const k of Object.keys(op))if(!['posicao','rotacaoY','escala','cores','pelagemDorsal'].includes(k))throw RangeError('opcao desconhecida: '+k);
  const pos=vec(op.posicao??[0,0,0],'posicao'),yaw=number(op.rotacaoY??0,'rotacaoY'),scale=number(op.escala??1,'escala'),dorsal=op.pelagemDorsal??true;
  if(Math.abs(pos[1])>1e-9||Math.abs(yaw)>Math.PI||scale<.9||scale>1.2)throw RangeError('posicao, rotacao ou escala fora dos limites');
  if(typeof dorsal!=='boolean')throw TypeError('pelagemDorsal deve ser booleano');
  if(op.cores!==undefined&&(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores)))throw TypeError('cores invalidas');
  const C={...COLORS};for(const[k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw RangeError('cor invalida '+k);C[k]=v;}
  const T=w.THREE,core=K.MPVoxelNucleoV2;if(!T||T.REVISION!=='160'||!core||core.versao!=='2.0.0')throw Error('Requer Three.js 0.160.0 e MPVoxelNucleoV2 2.0.0');
  const b=core.builder(),{cube:B,prism:P,eye:E,pivot:V}=b,UNIT=.75,unitScale=UNIT*scale;
  const g=new T.Group();g.name='lobo-voxel-v2';g.position.set(...pos);g.rotation.y=yaw;g.scale.setScalar(unitScale);const torso=V(g,'tronco');
  // Omoplatas altas, tórax profundo, cintura/garupa compactas. NÃO é raposa ampliada.
  B(torso,'torax-profundo-angular',0,.801,.115,.654,.615,.690,C.pelo);
  B(torso,'cintura-retangular',0,.788,-.406,.520,.480,.790,C.pelo);
  B(torso,'escapulas-projetadas',0,1.018,.337,.707,.187,.373,C.pelo);
  B(torso,'garupa-solida',0,.805,-.676,.575,.533,.370,C.pelo);
  if(dorsal)B(torso,'manto-dorsal-plano',0,1.073,-.244,.454,.029,.853,C.costas);
  B(torso,'peito-bib-claro',0,.781,.480,.380,.487,.034,C.peito);
  const neck=V(torso,'pescoco',0,.923,.376);
  B(neck,'pescoco-robusto-em-bloco',0,.124,.160,.534,.445,.460,C.pelo);
  B(neck,'gola-clara-angular',0,-.006,.367,.383,.254,.026,C.peito);
  const head=V(neck,'cabeca',0,.224,.363);
  B(head,'cranio-largo-cubico',0,0,.155,.516,.421,.486,C.face);
  for(const s of [-1,1]){
   const side=s<0?'E':'D';
   B(head,'bochecha-quadrada-'+side,s*.222,-.102,.302,.108,.194,.247,C.peito);
   B(head,'sobrancelha-angular-'+side,s*.158,.147,.412,.140,.042,.035,C.pelo);
   E(head,'olho-'+side,s*.168,.061,.413,.035,C.olho);
  }
  // Focinho largo com seção trapezoidal; mandíbula independente para uivo visual.
  P(head,'focinho-trapezoidal-largo',0,-.091,.596,[[-.209,-.090],[.209,-.090],[.183,.096],[-.183,.096]],.458,C.focinho);
  B(head,'nariz-grande-retangular',0,-.084,.839,.196,.087,.050,C.nariz);
  const jaw=V(head,'mandibula-articulada',0,-.170,.365);
  B(jaw,'mandibula-retangular',0,-.030,.228,.375,.089,.455,C.mandibula);
  B(jaw,'linha-da-boca',0,.015,.429,.250,.014,.022,C.linha);
  const ears={};for(const s of [-1,1]){
   const side=s<0?'E':'D',j=V(head,'orelha-'+side,s*.173,.216,-.047);
   P(j,'orelha-externa-'+side,0,.065,0,[[-.103,-.057],[.103,-.057],[s*.009,.191]],.131,C.orelha);
   P(j,'orelha-interior-'+side,0,.055,.068,[[-.054,-.026],[.055,-.026],[s*.007,.114]],.013,C.interior);
   ears[side]=j;
  }
  // Cauda baixa, 4 prismas/cubos conectados; não é a escova alta da raposa.
  const tail=V(torso,'cauda',0,.776,-.864),tailJoints=[],tailSpecs=[
   {d:[0,-.045,-.205],w:.228,h:.235,c:'cauda'},
   {d:[0,-.049,-.207],w:.270,h:.286,c:'cauda'},
   {d:[0,-.025,-.208],w:.236,h:.262,c:'cauda'},
   {d:[0,.001,-.168],w:.155,h:.185,c:'ponta'}];
  const up=new T.Vector3(0,1,0);let lastJoint=tail;
  for(let i=0;i<tailSpecs.length;i++){
   const sp=tailSpecs[i],j=i===0?tail:V(lastJoint,'junta-cauda-'+i,...tailSpecs[i-1].d),d=new T.Vector3(...sp.d),len=d.length();
   const mesh=B(j,'segmento-cauda-'+i,d.x/2,d.y/2,d.z/2,sp.w,len+.045,sp.h,C[sp.c]);
   mesh.quaternion.setFromUnitVectors(up,d.clone().normalize());tailJoints.push(j);lastJoint=j;
  }
  const tip=V(lastJoint,'ancora-ponta-cauda',...tailSpecs.at(-1).d);
  // Pernas altas, com tornozelos estreitos e patas sólidas, sem esferas nas juntas.
  const legs={};for(const[id,x,z,front]of [['FE',-.260,.414,true],['FD',.260,.414,true],['HE',-.217,-.647,false],['HD',.217,-.647,false]]){
   const hipY=front?.832:.822,hip=V(g,'ombro-quadril-'+id,x,hipY,z),knee=V(g,'cotovelo-joelho-'+id,x,.396,z),foot=V(g,'pata-'+id,x,0,z);
   const upper=B(g,'segmento-superior-'+id,x,.61,z,front?.185:.198,1,front?.196:.186,front?C.pelo:C.costas);
   const lower=B(g,'segmento-inferior-'+id,x,.23,z,.139,1,.145,C.patas);
   B(foot,'pata-solida-'+id,0,.073,.067,.228,.148,.290,C.patas);
   B(foot,'dedos-planos-'+id,0,.051,.207,.207,.055,.059,C.cauda);
   legs[id]={x,z,hipY,front,hip,knee,foot,upper,lower,home:z};
  }
  const ancoras={nariz:V(head,'ancora-nariz',0,-.084,.868),olhar:V(head,'ancora-olhar',0,.061,.44),cabeca:V(head,'ancora-cabeca',0,0,.17),orelhas:V(head,'ancora-orelhas',0,.411,-.05),mandibula:V(jaw,'ancora-mandibula',0,-.03,.415),cauda:tip};
  for(const[id,L]of Object.entries(legs)){ancoras['pata'+id]=L.foot;ancoras['quadril'+id]=L.hip;ancoras['joelho'+id]=L.knee;}
  const limites={escala:[.90,1.20],rotacaoY:[-Math.PI,Math.PI],pescocoYaw:[-.52,.52],cabecaYaw:[-.62,.62],cabecaPitch:[-.40,.46],mandibula:[0,.27],orelha:[-.35,.35],caudaYaw:[-.32,.32],distanciaMaximaM:.80*scale,passadaMaximaM:.25*scale};
  let dead=false,state={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};
  function live(){if(dead)throw Error('lobo descartado');}
  function segment(mesh,a,d){const delta=d.clone().sub(a),len=delta.length();mesh.position.copy(a).add(d).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));mesh.scale.y=len;}
  function leg(id,z,y=0,xOverride){const L=legs[id],x=xOverride??L.x,a=new T.Vector3(L.x,L.hipY,L.z),d=new T.Vector3(x,.086+y,z),u=L.front?.435:.426,v=L.front?.423:.419;
   const distance=d.distanceTo(a),span=clamp(distance,Math.abs(u-v)+1e-6,u+v-1e-6),along=(u*u-v*v+span*span)/(2*span),height=Math.sqrt(Math.max(0,u*u-along*along));
   const delta=d.clone().sub(a).normalize(),out=new T.Vector3(0,-delta.z,delta.y);if(!L.front)out.negate();
   const bend=a.clone().addScaledVector(delta,along).addScaledVector(out,height);
   L.hip.position.copy(a);L.knee.position.copy(bend);segment(L.upper,a,bend);segment(L.lower,bend,d);L.foot.position.set(x,y,z);
  }
  function reset(){g.position.set(...pos);g.rotation.set(0,yaw,0);torso.position.set(0,0,0);torso.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);jaw.rotation.set(0,0,0);
   for(const s of [-1,1]){const id=s<0?'E':'D';ears[id].rotation.set(0,0,s*-.055);}
   tailJoints.forEach((j,i)=>j.rotation.set(0,[.02,-.025,.025,-.01][i],0));for(const[id,L]of Object.entries(legs))leg(id,L.home);
  }
  function pointAt(target,p=1){live();const arr=vec(target,'alvo');number(p,'progresso');if(p<0||p>1)throw RangeError('progresso fora dos limites');
   g.updateMatrixWorld(true);const c=new T.Vector3();head.getWorldPosition(c);const d=new T.Vector3(...arr).sub(c),local=d.applyAxisAngle(up,-yaw),angle=Math.atan2(local.x,local.z),pitch=-Math.atan2(local.y,Math.hypot(local.x,local.z));
   neck.rotation.y=clamp(angle*.43,-.52,.52)*p;head.rotation.y=clamp(angle-neck.rotation.y,-.62,.62)*p;head.rotation.x=clamp(pitch,-.4,.46)*p;
   return{limitado:Math.abs(angle)>1.14||pitch<-.4||pitch>.46,pescocoYawRad:neck.rotation.y,cabecaYawRad:head.rotation.y};
  }
  function atuar(nome,t,opt={}){live();if(!ACT.includes(nome))throw RangeError('atuacao desconhecida: '+nome);number(t,'tempoLocalAbsoluto');
   if(!opt||typeof opt!=='object'||Array.isArray(opt))throw TypeError('opcoes invalidas');
   for(const k of Object.keys(opt))if(!['duracao','intensidade','alvo','distanciaM','ciclos','deslocamentoBaseM'].includes(k))throw RangeError('opcao de atuacao desconhecida: '+k);
   const dur=number(opt.duracao??DUR[nome],'duracao'),int=number(opt.intensidade??1,'intensidade'),dist=number(opt.distanciaM??limites.distanciaMaximaM,'distanciaM'),cycles=opt.ciclos??4,base=number(opt.deslocamentoBaseM??0,'deslocamentoBaseM');
   if(dur<.35||dur>20||int<0||int>1||dist<0||dist>limites.distanciaMaximaM||!Number.isInteger(cycles)||cycles<2||cycles>8||dist/cycles>limites.passadaMaximaM||base<0||base>3)throw RangeError('opcoes de atuacao fora dos limites');
   const p=clamp(t/dur,0,1),env=Math.sin(Math.PI*p)*int,fade=smooth(p/.16)*smooth((1-p)/.16)*int;
   reset();g.position.set(pos[0]+Math.sin(yaw)*base,pos[1],pos[2]+Math.cos(yaw)*base);
   const extra={emApoio:true,deslocamentoM:0,resultado:'lobo em repouso'};
   if(nome==='atencao'){head.rotation.x=-.095*env;ears.E.rotation.x=-.14*env;ears.D.rotation.x=-.14*env;extra.resultado='postura de alerta';}
   if(nome==='orientar_orelhas'){ears.E.rotation.x=.29*Math.sin(2*Math.PI*p)*fade;ears.D.rotation.x=-.24*Math.sin(2*Math.PI*p+.7)*fade;extra.resultado='orelhas orientadas independentemente';}
   if(nome==='farejar'){neck.rotation.x=.095*env;head.rotation.x=.21*env;extra.resultado='farejar com inclinacao do pescoco';}
   if(nome==='vigiar'){neck.rotation.y=.28*env;head.rotation.y=.20*env;head.rotation.x=-.08*env;tailJoints.forEach((j,i)=>j.rotation.y+=.035*Math.sin(2*Math.PI*p-i*.29)*fade);extra.resultado='vigia com cabeca e cauda';}
   if(nome==='uivar_silencioso'){neck.rotation.x=-.17*env;head.rotation.x=-.33*env;jaw.rotation.x=.27*env;ears.E.rotation.x=-.06*env;ears.D.rotation.x=-.06*env;extra.resultado='uivo estritamente visual, sem audio';}
   if(nome==='caminhar'){
    const progress=smooth(p),travel=dist*int*progress;g.position.set(pos[0]+Math.sin(yaw)*(base+travel),pos[1],pos[2]+Math.cos(yaw)*(base+travel));
    const step=dist*int/(cycles*unitScale),swing=.25;
    for(const[id,off]of [['HE',0],['FE',.25],['HD',.5],['FD',.75]]){const phase=cycles*progress+off,q=phase-Math.floor(phase),offset=q<swing?(smooth(q/swing)-q)*step:(1-q)*step;
     leg(id,legs[id].home+offset,q<swing?.073*int*Math.sin(Math.PI*q/swing):0);}
    tailJoints.forEach((j,i)=>j.rotation.y+=.038*Math.sin(2*Math.PI*cycles*progress-i*.26)*env);
    extra.deslocamentoM=travel;extra.resultado='marcha de quatro tempos com apoios';
   }
   if(nome==='observar_alvo'||nome==='acompanhar_alvo'){extra.orientacao=opt.alvo!==undefined?pointAt(opt.alvo,fade):null;
    if(opt.alvo===undefined)head.rotation.y=.18*env;extra.resultado='orientacao limitada do olhar';}
   if(opt.alvo!==undefined&&!['observar_alvo','acompanhar_alvo'].includes(nome))extra.orientacao=pointAt(opt.alvo,fade);
   if(nome==='parar')extra.resultado='parada com quatro apoios';
   g.updateMatrixWorld(true);state={nome,tempoLocalAbsoluto:t,duracao:dur,progresso:p,deslocamentoBaseM:base,...extra};return JSON.parse(JSON.stringify(state));
  }
  function ancorasMundo(){live();g.updateMatrixWorld(true);const out={};for(const[k,v]of Object.entries(ancoras)){const wp=new T.Vector3();v.getWorldPosition(wp);out[k]=wp.toArray();}return out;}
  function descartar(){if(dead)return;dead=true;if(g.parent)g.parent.remove(g);b.release();}
  const obj={g,versao:'2.0.0',dimensoes:{alturaReferencialM:1.21858*scale,larguraReferencialM:.57525*scale,comprimentoIncluindoCaudaM:2.45905*scale},limites,
   juntas:{corpo:torso,pescoco:neck,cabeca:head,mandibula:jaw,orelhas:ears,cauda:tail,segmentosCauda:tailJoints,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},
   ancoras,capacidades:[...ACT],duracoes:{...DUR},atuar,olharPara:pointAt,
   restaurarPose(){live();reset();state={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};g.updateMatrixWorld(true);return true;},ancorasMundo,
   estado(){live();return JSON.parse(JSON.stringify(state));},descartar};reset();return obj;
 }
 K[NAME]=Object.freeze({versao:'2.0.0',especie:'lobo',criar,capacidades:ACT,duracoes:DUR});
})(window);
