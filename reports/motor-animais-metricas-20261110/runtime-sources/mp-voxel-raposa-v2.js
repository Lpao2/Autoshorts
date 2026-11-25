/* Máquina Preguiça 3D · L01-I45 · RAPOSA VOXEL V2 · Three.js r160
 * Malhas genuinamente retangulares/prismáticas, sem cápsulas, pelagem esférica,
 * juntas-bolinhas ou texturas externas. +Y vertical, +Z frente, metros.
 * Dependência IIFE: K.MPVoxelNucleoV2 (v2.0.0). Não altera versões V1.
 */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelRaposaV2';
 if(K[NAME])throw new Error(NAME+' ja registrado');
 const ACT=Object.freeze(['repousar','atencao','orientar_orelhas','caminhar','farejar','observar_alvo','acompanhar_alvo','vigiar','abanar_cauda','parar']);
 const DUR=Object.freeze({repousar:1,atencao:1.15,orientar_orelhas:1.1,caminhar:3.8,farejar:1.4,observar_alvo:1.35,acompanhar_alvo:2,vigiar:1.45,abanar_cauda:1.25,parar:.55});
 const COLORS=Object.freeze({pelo:0xc77939,lombar:0xa8582e,peito:0xf0ddc3,face:0xd48a4b,mascara:0xf2ddbe,focinho:0xdcb58c,orelha:0xa45530,interior:0xc98275,patas:0x503a32,cauda:0xb76835,caudaLuz:0xda9354,ponta:0xf6e6cd,olho:0x30241f,nariz:0x3f322d,linha:0x6a4734});
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const num=(x,n)=>{if(typeof x!=='number'||!Number.isFinite(x))throw new TypeError(n+' deve ser finito');return x;};
 const vec=(v,n)=>{const a=Array.isArray(v)?v:v&&typeof v==='object'?[v.x,v.y,v.z]:null;if(!a||a.length!==3||a.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw new TypeError(n+' invalido');return a;};
 function criar(op={}){
  if(!op||typeof op!=='object'||Array.isArray(op))throw new TypeError('opcoes invalidas');
  for(const k of Object.keys(op))if(!['posicao','rotacaoY','escala','cores','manchaCostas'].includes(k))throw new RangeError('opcao desconhecida: '+k);
  const pos=vec(op.posicao??[0,0,0],'posicao'),yaw=num(op.rotacaoY??0,'rotacaoY'),scale=num(op.escala??.78,'escala');
  if(Math.abs(pos[1])>1e-9||Math.abs(yaw)>Math.PI||scale<.68||scale>.92)throw new RangeError('posicao, rotacao ou escala fora dos limites');
  const dorsal=op.manchaCostas??true;
  if(typeof dorsal!=='boolean')throw new TypeError('manchaCostas deve ser booleano');
  if(op.cores!==undefined&&(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores)))throw new TypeError('cores invalidas');
  const C={...COLORS};for(const[k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw new RangeError('cor invalida: '+k);C[k]=v;}
  const T=w.THREE,core=K.MPVoxelNucleoV2;
  if(!T||T.REVISION!=='160'||!core||core.versao!=='2.0.0')throw new Error('Requer Three.js 0.160.0 e MPVoxelNucleoV2 2.0.0');
  const b=core.builder(),{cube:B,prism:P,eye:E,pivot:V}=b,unit=.76,baseUnit=unit*scale;
  const g=new T.Group();g.name='raposa-voxel-v2';g.position.set(...pos);g.rotation.y=yaw;g.scale.setScalar(baseUnit);
  const torso=V(g,'tronco');
  // Dorso, tórax e quadril: volumes de faces inteiramente planas.
  B(torso,'tronco-retangular',0,.660,-.142,.487,.392,.935,C.pelo);
  B(torso,'peito-frontal-estreito',0,.700,.244,.399,.405,.365,C.face);
  B(torso,'garupa-angular',0,.641,-.482,.502,.410,.342,C.lombar);
  B(torso,'barriga-clara-plana',0,.439,-.072,.348,.045,.602,C.peito);
  B(torso,'gola-branca-frontal',0,.682,.447,.293,.295,.033,C.peito);
  if(dorsal)B(torso,'mancha-dorsal',0,.863,-.142,.265,.014,.570,C.lombar);
  const neck=V(torso,'pescoco',0,.752,.345);
  B(neck,'pescoco-inclinado',0,.103,.075,.334,.325,.294,C.pelo);
  B(neck,'peito-gola-branca',0,.090,.234,.258,.312,.025,C.peito);
  const head=V(neck,'cabeca',0,.184,.179);
  B(head,'crânio-prismatico',0,.011,.115,.401,.322,.432,C.face);
  B(head,'testa-angular',0,.156,.139,.347,.069,.336,C.pelo);
  B(head,'maxilar-branco',0,-.143,.248,.331,.098,.230,C.mascara);
  for(const s of [-1,1]){
   const side=s<0?'E':'D';
   P(head,'mascara-angular-'+side,s*.143,-.085,.345,[[-.084,-.081],[.084,-.081],[.065,.079],[-.063,.050]],.175,C.mascara);
   B(head,'bochecha-clara-'+side,s*.196,-.068,.246,.061,.139,.203,C.mascara);
   E(head,'olho-'+side,s*.129,.079,.350,.037,C.olho);
   B(head,'sobrancelha-'+side,s*.133,.147,.362,.090,.015,.018,C.lombar);
  }
  // Focinho projetado como prisma de seção trapezoidal, distinto do cão.
  P(head,'focinho-afilado',0,-.094,.523,[[-.142,-.068],[.142,-.068],[.091,.061],[-.091,.061]],.361,C.focinho);
  B(head,'nariz-retangular',0,-.098,.713,.119,.066,.045,C.nariz);
  B(head,'linha-boca',0,-.156,.693,.118,.012,.014,C.linha);
  const ears={};
  for(const s of [-1,1]){
   const side=s<0?'E':'D',v=V(head,'orelha-articulada-'+side,s*.149,.186,-.010);
   P(v,'orelha-externa-'+side,0,.081,0,[[-.105,-.075],[.107,-.075],[s*.019,.240]],.121,C.orelha);
   P(v,'orelha-interna-'+side,0,.079,.065,[[-.061,-.030],[.060,-.030],[s*.016,.153]],.014,C.interior);
   v.rotation.z=s*-.07;ears[side]=v;
  }
  // Escova posterior: cinco caixotes angulares que se conectam, com ápice claro.
  const tail=V(torso,'cauda-articulada',0,.698,-.685),tailJoints=[],tailSpecs=[
   {d:[0,.020,-.193],w:.217,depth:.238,c:'cauda'},
   {d:[0,.062,-.207],w:.279,depth:.318,c:'caudaLuz'},
   {d:[0,.071,-.216],w:.331,depth:.348,c:'cauda'},
   {d:[0,.042,-.183],w:.261,depth:.306,c:'caudaLuz'},
   {d:[0,-.023,-.158],w:.157,depth:.202,c:'ponta'}
  ];
  let previous=tail;const upAxis=new T.Vector3(0,1,0);
  for(let i=0;i<tailSpecs.length;i++){
   const sp=tailSpecs[i],j=i===0?tail:V(previous,'junta-cauda-'+i,...tailSpecs[i-1].d),v=new T.Vector3(...sp.d),len=v.length();
   const mesh=B(j,'escova-angular-'+i,v.x/2,v.y/2,v.z/2,sp.w,len+.055,sp.depth,C[sp.c]);
   mesh.quaternion.setFromUnitVectors(upAxis,v.clone().normalize());
   tailJoints.push(j);previous=j;
  }
  const tailTip=V(previous,'ancora-ponta-cauda',...tailSpecs.at(-1).d);
  const legs={};
  for(const[id,x,z,front]of [['FE',-.161,.276,true],['FD',.161,.276,true],['HE',-.180,-.482,false],['HD',.180,-.482,false]]){
   const hy=front?.575:.545;
   const hip=V(g,'ombro-quadril-'+id,x,hy,z),knee=V(g,'cotovelo-joelho-'+id,x,.285,z),foot=V(g,'pata-'+id,x,0,z);
   const upper=B(g,'perna-superior-'+id,x,.40,z,front?.108:.149,1,front?.128:.167,front?C.pelo:C.lombar);
   const lower=B(g,'perna-inferior-'+id,x,.18,z,.091,1,.108,C.patas);
   B(foot,'pata-solida-'+id,0,.061,.052,.142,.123,.215,C.patas);
   B(foot,'dedos-chatos-'+id,0,.041,.143,.127,.062,.046,C.nariz);
   legs[id]={hipY:hy,x,z,front,hip,knee,foot,upper,lower,home:z};
  }
  const ancoras={nariz:V(head,'ancora-nariz',0,-.098,.748),olhar:V(head,'ancora-olhar',0,.079,.365),cabeca:V(head,'ancora-cabeca',0,.01,.13),orelhas:V(head,'ancora-orelhas',0,.46,-.01),cauda:tailTip};
  for(const[id,L]of Object.entries(legs)){ancoras['pata'+id]=L.foot;ancoras['quadril'+id]=L.hip;ancoras['joelho'+id]=L.knee;}
  const limites={escala:[.68,.92],rotacaoY:[-Math.PI,Math.PI],pescocoYaw:[-.46,.46],cabecaYaw:[-.56,.56],cabecaPitch:[-.37,.42],orelha:[-.34,.34],caudaYaw:[-.34,.34],distanciaMaximaM:.72*(scale/.78),passadaMaximaM:.24*(scale/.78)};
  let dead=false,last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};
  const live=()=>{if(dead)throw new Error('raposa descartada');};
  function segment(mesh,a,d){const delta=d.clone().sub(a),len=delta.length();mesh.position.copy(a).add(d).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(upAxis,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));mesh.scale.y=len;}
  function leg(id,z,y=0,xOverride){const L=legs[id],x=xOverride??L.x,a=new T.Vector3(L.x,L.hipY,L.z),d=new T.Vector3(x,.063+y,z),u=L.front?.295:.275,v=L.front?.293:.274,
   distance=d.distanceTo(a),span=clamp(distance,Math.abs(u-v)+1e-6,u+v-1e-6),along=(u*u-v*v+span*span)/(2*span),height=Math.sqrt(Math.max(0,u*u-along*along)),delta=d.clone().sub(a).normalize(),out=new T.Vector3(0,-delta.z,delta.y);
   if(!L.front)out.negate();const bend=a.clone().addScaledVector(delta,along).addScaledVector(out,height);
   L.hip.position.copy(a);L.knee.position.copy(bend);segment(L.upper,a,bend);segment(L.lower,bend,d);L.foot.position.set(x,y,z);
  }
  function reset(){g.position.set(...pos);g.rotation.set(0,yaw,0);torso.position.set(0,0,0);torso.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.rotation.set(0,0,0);head.position.set(0,.184,.179);
   ears.E.rotation.set(0,0,.07);ears.D.rotation.set(0,0,-.07);tailJoints.forEach((j,i)=>j.rotation.set(0,[.022,.04,.055,-.05,-.055][i],0));
   for(const[id,L]of Object.entries(legs))leg(id,L.home,0);
  }
  function pointAt(target,p=1){live();const arr=vec(target,'alvo');num(p,'progresso');if(p<0||p>1)throw new RangeError('progresso fora dos limites');
   g.updateMatrixWorld(true);const c=new T.Vector3();head.getWorldPosition(c);const d=new T.Vector3(...arr).sub(c),local=new T.Vector3(d.x,d.y,d.z).applyAxisAngle(upAxis,-yaw),angle=Math.atan2(local.x,local.z),pitch=-Math.atan2(local.y,Math.hypot(local.x,local.z));
   neck.rotation.y=clamp(angle*.42,-.46,.46)*p;head.rotation.y=clamp(angle-neck.rotation.y,-.56,.56)*p;head.rotation.x=clamp(pitch,-.37,.42)*p;
   return{limitado:Math.abs(angle)>1.02||pitch<-.37||pitch>.42,pescocoYawRad:neck.rotation.y,cabecaYawRad:head.rotation.y};
  }
  function atuar(nome,t,opt={}){live();if(!ACT.includes(nome))throw new RangeError('atuacao desconhecida: '+nome);num(t,'tempoLocalAbsoluto');
   if(!opt||typeof opt!=='object'||Array.isArray(opt))throw new TypeError('opcoes invalidas');
   for(const k of Object.keys(opt))if(!['duracao','intensidade','alvo','distanciaM','ciclos','deslocamentoBaseM'].includes(k))throw new RangeError('opcao de atuacao desconhecida: '+k);
   const dur=num(opt.duracao??DUR[nome],'duracao'),int=num(opt.intensidade??1,'intensidade'),dist=num(opt.distanciaM??limites.distanciaMaximaM,'distanciaM'),cycles=opt.ciclos??4,base=num(opt.deslocamentoBaseM??0,'deslocamentoBaseM');
   if(dur<.35||dur>20||int<0||int>1||dist<0||dist>limites.distanciaMaximaM||!Number.isInteger(cycles)||cycles<1||cycles>8||dist/cycles>limites.passadaMaximaM||base<0||base>1.5)throw new RangeError('opcoes de atuacao fora dos limites');
   const p=clamp(t/dur,0,1),env=Math.sin(Math.PI*p)*int,fade=smooth(p/.18)*smooth((1-p)/.18)*int;
   reset();g.position.set(pos[0]+Math.sin(yaw)*base,pos[1],pos[2]+Math.cos(yaw)*base);
   const extra={emApoio:true,deslocamentoM:0,resultado:'raposa em repouso'};
   if(nome==='atencao'){head.rotation.x=-.12*env;ears.E.rotation.x=-.13*env;ears.D.rotation.x=-.13*env;extra.resultado='atencao e orelhas erguidas';}
   if(nome==='orientar_orelhas'){ears.E.rotation.x=.29*Math.sin(2*Math.PI*p)*fade;ears.D.rotation.x=-.23*Math.sin(2*Math.PI*p+.7)*fade;ears.E.rotation.z=.07+.11*env;ears.D.rotation.z=-.07-.11*env;extra.resultado='orelhas independentes';}
   if(nome==='farejar'){neck.rotation.x=.075*env;head.rotation.x=.22*env;extra.resultado='focinho angular fareja solo';}
   if(nome==='vigiar'){neck.rotation.y=.22*env;head.rotation.y=.16*env;head.rotation.x=-.10*env;extra.resultado='varredura cautelosa';}
   if(nome==='abanar_cauda'){tailJoints.forEach((j,i)=>{j.rotation.y+=.20*Math.sin(2*Math.PI*1.7*p-i*.28)*fade*(1-.12*i);});extra.resultado='cauda escovada articulada';}
   if(nome==='caminhar'){
    const progress=smooth(p),travel=dist*int*progress;g.position.set(pos[0]+Math.sin(yaw)*(base+travel),pos[1],pos[2]+Math.cos(yaw)*(base+travel));
    const step=dist*int/(cycles*baseUnit),swing=.25;
    for(const[id,off]of [['HE',0],['FE',.25],['HD',.5],['FD',.75]]){const ph=cycles*progress+off,q=ph-Math.floor(ph),offset=q<swing?(smooth(q/swing)-q)*step:(1-q)*step;leg(id,legs[id].home+offset,q<swing?.063*int*Math.sin(Math.PI*q/swing):0);}
    tailJoints.forEach((j,i)=>j.rotation.y+=.046*Math.sin(2*Math.PI*cycles*progress-i*.23)*env);
    extra.deslocamentoM=travel;extra.resultado='caminhada quadrupede em quatro tempos';
   }
   if(nome==='observar_alvo'||nome==='acompanhar_alvo'){
    extra.orientacao=opt.alvo!==undefined?pointAt(opt.alvo,fade):null;
    if(opt.alvo===undefined)head.rotation.y=.18*env;
    extra.resultado='orientacao limitada da cabeca, sem deslocamento artificial';
   }
   if(opt.alvo!==undefined&&!['observar_alvo','acompanhar_alvo'].includes(nome))extra.orientacao=pointAt(opt.alvo,fade);
   if(nome==='parar')extra.resultado='quatro patas estaveis ao final';
   g.updateMatrixWorld(true);last={nome,tempoLocalAbsoluto:t,duracao:dur,progresso:p,deslocamentoBaseM:base,...extra};return JSON.parse(JSON.stringify(last));
  }
  function ancorasMundo(){live();g.updateMatrixWorld(true);const out={};for(const[k,v]of Object.entries(ancoras)){const world=new T.Vector3();v.getWorldPosition(world);out[k]=world.toArray();}return out;}
  function descartar(){if(dead)return;dead=true;if(g.parent)g.parent.remove(g);b.release();}
  const result={g,versao:'2.0.0',dimensoes:{alturaReferencialM:.85968*scale/.78,larguraReferencialM:.32864*scale/.78,comprimentoIncluindoCaudaM:1.74393*scale/.78},limites,
   juntas:{corpo:torso,pescoco:neck,cabeca:head,orelhas:ears,cauda:tail,segmentosCauda:tailJoints,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},
   ancoras,capacidades:[...ACT],duracoes:{...DUR},atuar,olharPara:pointAt,
   restaurarPose(){live();reset();last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};g.updateMatrixWorld(true);return true;},ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(last));},descartar};
  reset();return result;
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar,capacidades:ACT,duracoes:DUR,especie:'raposa_voxel_bloqueada'});
})(window);
