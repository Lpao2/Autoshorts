/* Máquina Preguiça 3D · L01-I43 · Camundongo Voxel V2 · Three.js 0.160.0
 * Recriação em caixas e prismas, sem esfera no tronco/cabeça/membros/orelhas.
 * +Y para cima, +Z frente, coordenadas métricas. Nenhuma alteração em V1.
 * Dependência: K.MPVoxelNucleoV2. Sem criação de recursos a cada quadro. */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelCamundongoV2';
 if(K[NAME])throw new Error(NAME+' ja registrado');
 const ACT=Object.freeze(['repousar','atencao','andar_curto','farejar','observar_alvo','orientar_orelhas','investigar_semente','balancar_cauda','descansar']);
 const DUR=Object.freeze({repousar:1.05,atencao:1.0,andar_curto:3.2,farejar:1.45,observar_alvo:1.2,orientar_orelhas:1.0,investigar_semente:1.3,balancar_cauda:.9,descansar:1.7});
 const DEFAULT=Object.freeze({pelo:0xa78e76,sombra:0x8b745f,ventre:0xd7c6ad,rosto:0xb9a189,interior:0xc38d91,olho:0x211b1b,nariz:0xb8757c,patas:0xb28d81,cauda:0xad8581,marca:0x796451,brilho:0xfcf5e7,bigode:0x655b54});
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const num=(v,n)=>{if(typeof v!=='number'||!Number.isFinite(v))throw new TypeError(n+' deve ser finito');return v;};
 const vec=(v,n)=>{let a=Array.isArray(v)?v:(v&&typeof v==='object'?[v.x,v.y,v.z]:null);if(!a||a.length!==3||a.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw new TypeError(n+' invalido');return a;};
 function criar(op={}){
  if(!op||typeof op!=='object'||Array.isArray(op))throw new TypeError('opcoes invalidas');
  for(const k of Object.keys(op))if(!['posicao','rotacaoY','escala','cores','pelagem','marcaDorsal'].includes(k))throw new RangeError('opcao desconhecida: '+k);
  const pos=vec(op.posicao??[0,0,0],'posicao'),yaw=num(op.rotacaoY??0,'rotacaoY'),escala=num(op.escala??1,'escala');
  if(Math.abs(pos[1])>1e-9||Math.abs(yaw)>Math.PI||escala<.75||escala>1.25)throw new RangeError('posicao, rotacao ou escala fora dos limites');
  const pelagem=op.pelagem??'curta',marcaDorsal=op.marcaDorsal??true;
  if(!['curta','suave'].includes(pelagem))throw new RangeError('pelagem invalida');
  if(typeof marcaDorsal!=='boolean')throw new TypeError('marcaDorsal deve ser booleano');
  if(op.cores!==undefined&&(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores)))throw new TypeError('cores invalidas');
  const C={...DEFAULT};for(const [k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw new RangeError('cor invalida: '+k);C[k]=v;}
  const core=K.MPVoxelNucleoV2,T=w.THREE;
  if(!core||core.versao!=='2.0.0'||!T||T.REVISION!=='160')throw new Error('Requer MPVoxelNucleoV2 2.0.0 e Three.js 0.160.0');
  const b=core.builder(),{cube:B,prism:P,eye:E,pivot:V}=b,unit=.125;
  const g=new T.Group();
  g.name='camundongo-voxel-V2';g.position.set(...pos);g.rotation.y=yaw;g.scale.setScalar(unit*escala);
  const torso=V(g,'corpo');
  // Tronco não esférico: peito estreito, quadril quadrado, barriga plana.
  B(torso,'tronco-retangular',0,.291,-.142,.452,.295,.68,C.pelo);
  B(torso,'garupa-blocada',0,.296,-.369,.485,.311,.255,C.sombra);
  B(torso,'peito-em-bloco',0,.300,.170,.404,.263,.228,C.pelo);
  B(torso,'ventre-plano',0,.179,-.105,.346,.063,.488,C.ventre);
  if(marcaDorsal){B(torso,'faixa-dorsal',0,.447,-.172,.200,.011,.435,C.marca);}
  if(pelagem==='suave'){
   B(torso,'pelagem-angular-E',-.225,.312,-.236,.034,.15,.300,C.rosto);
   B(torso,'pelagem-angular-D',.225,.312,-.236,.034,.15,.300,C.rosto);
  }
  const pescoco=V(torso,'pescoco',0,.339,.222);
  B(pescoco,'pescoco-curto',0,0,.053,.299,.193,.185,C.sombra);
  const cabeca=V(pescoco,'cabeca',0,.018,.126);
  B(cabeca,'cranio-quadrado',0,.024,.100,.427,.318,.367,C.rosto);
  B(cabeca,'mandibula-quadrada',0,-.111,.256,.302,.106,.25,C.ventre);
  P(cabeca,'focinho-afunilado',0,-.072,.353,[[-.119,-.072],[.122,-.072],[.088,.051],[-.082,.051]],.256,C.rosto);
  B(cabeca,'nariz-cubico-rosa',0,-.055,.492,.103,.070,.065,C.nariz);
  B(cabeca,'linha-boca',0,-.115,.502,.061,.013,.011,C.sombra);
  // Pequenos bigodes em barras retilíneas; no máximo 4 pares, sem partículas.
  for(const s of [-1,1]){
   for(let i=0;i<2;i++){const p=V(cabeca,'bigode-pivo-'+(s<0?'E':'D')+'-'+i,s*.098,-.095-i*.025,.440);
    p.rotation.y=s*(.40+i*.15);p.rotation.z=s*(.08+i*.17);B(p,'bigode-segmentado',s*.084,0,0,.169,.009,.010,C.bigode);}
  }
  const ears={};for(const s of [-1,1]){
   const id=s<0?'E':'D',e=V(cabeca,'orelha-articulada-'+id,s*.152,.154,-.029);
   P(e,'orelha-hexagonal-'+id,0,.139,0,[[-.122,-.105],[.118,-.103],[.137,.055],[.066,.182],[-.061,.186],[-.139,.049]],.076,C.pelo);
   P(e,'interior-placa-'+id,0,.145,.044,[[-.073,-.054],[.072,-.052],[.081,.033],[.041,.111],[-.040,.113],[-.078,.032]],.015,C.interior);
   e.rotation.z=s*-.13;ears[id]=e;
   E(cabeca,'olho-'+id,s*.195,.071,.278,.029,C.olho);
   B(cabeca,'sobrancelha-plana-'+id,s*.160,.127,.299,.087,.018,.017,C.sombra);
  }
  // Cauda longa e fina em CINCO prismas retangulares, pivôs contínuos, sem cilindros.
  const cauda=V(torso,'cauda',0,.320,-.484),tailParts=[];
  let prev=cauda;const lengths=[.173,.172,.170,.163,.156],widths=[.090,.078,.063,.050,.035];
  for(let i=0;i<5;i++){
   const p=i===0?cauda:V(prev,'cauda-junta-'+i,0,0,-lengths[i-1]);
   B(p,'cauda-segmento-'+i,0,0,-lengths[i]/2,widths[i],widths[i]*.88,lengths[i]+.008,C.cauda);
   tailParts.push(p);prev=p;
  }
  const tailTip=V(prev,'cauda-ponta-real',0,0,-lengths[4]);
  // Patas: 2 segmentos por membro, quadrados e articulados; nenhuma junta esférica.
  const legs={},upAxis=new T.Vector3(0,1,0);
  for(const [id,x,z,front] of [['FE',-.158,.190,true],['FD',.158,.190,true],['HE',-.169,-.362,false],['HD',.169,-.362,false]]){
   const hipY=front?.271:.272;
   const hip=V(g,'ombro-quadril-'+id,x,hipY,z),knee=V(g,'joelho-'+id,x,.146,z),foot=V(g,'pata-'+id,x,0,z);
   const upper=B(g,'segmento-superior-'+id,x,.19,z,front?.105:.128,1,front?.113:.144,front?C.pelo:C.sombra);
   const lower=B(g,'segmento-inferior-'+id,x,.09,z,front?.087:.108,1,front?.096:.114,C.pelo);
   B(foot,'pata-plana-'+id,0,.030,.043,front?.121:.151,.062,front?.156:.177,C.patas);
   B(foot,'dedos-quadrados-'+id,0,.025,.103,.097,.047,.050,C.ventre);
   legs[id]={id,x,z,front,hipY,hip,knee,foot,upper,lower,home:z};
  }
  const ancoras={nariz:V(cabeca,'ancora-nariz',0,-.054,.526),olhar:V(cabeca,'ancora-olhar',0,.073,.301),cabeca:V(cabeca,'ancora-cabeca',0,.020,.117),cauda:tailTip,orelhas:V(cabeca,'ancora-orelhas',0,.45,-.025)};
  for(const[id,L]of Object.entries(legs)){ancoras['pata'+id]=L.foot;ancoras['quadril'+id]=L.hip;ancoras['joelho'+id]=L.knee;}
  const limites={escala:[.75,1.25],rotacaoY:[-Math.PI,Math.PI],pescocoYaw:[-.55,.55],cabecaYaw:[-.56,.56],cabecaPitch:[-.44,.52],orelhas:[-.38,.38],caudaYaw:[-.38,.38],distanciaMarchaM:.10*escala,passadaMaximaM:.032*escala};
  let disposed=false,last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0};
  function live(){if(disposed)throw new Error('camundongo descartado');}
  function segment(m,a,d){const delta=d.clone().sub(a),len=delta.length();m.position.copy(a).add(d).multiplyScalar(.5);m.quaternion.setFromUnitVectors(upAxis,delta.clone().multiplyScalar(1/Math.max(len,1e-10)));m.scale.y=len;}
  function leg(id,z,y=0){const L=legs[id],a=new T.Vector3(L.x,L.hipY,L.z),d=new T.Vector3(L.x,.047+y,z),u=.159,v=.155,dist=d.distanceTo(a),span=clamp(dist,Math.abs(u-v)+1e-6,u+v-1e-6),along=(u*u-v*v+span*span)/(2*span),height=Math.sqrt(Math.max(0,u*u-along*along));
   const dz=d.z-a.z,dy=d.y-a.y,r=Math.max(1e-9,Math.hypot(dz,dy)),sign=L.front?-1:1;
   const bend=new T.Vector3(L.x,a.y+(dy*along+sign*dz*height)/r,a.z+(dz*along-sign*dy*height)/r);
   L.hip.position.copy(a);L.knee.position.copy(bend);segment(L.upper,a,bend);segment(L.lower,bend,d);L.foot.position.set(L.x,y,z);
  }
  function reset(){g.position.set(...pos);g.rotation.set(0,yaw,0);torso.position.set(0,0,0);torso.rotation.set(0,0,0);pescoco.rotation.set(0,0,0);cabeca.position.set(0,.018,.126);cabeca.rotation.set(0,0,0);
   ears.E.rotation.set(0,0,.13);ears.D.rotation.set(0,0,-.13);
   tailParts.forEach((v,i)=>v.rotation.set(-.05-i*.024,[.025,.11,.13,-.10,-.12][i],0));
   for(const L of Object.values(legs))leg(L.id,L.home,0);
  }
  function pointAt(target,p=1){live();const a=vec(target,'alvo');num(p,'progresso');if(p<0||p>1)throw new RangeError('progresso fora de [0,1]');
   g.updateMatrixWorld(true);const center=new T.Vector3();cabeca.getWorldPosition(center);
   const d=new T.Vector3(...a).sub(center),x=Math.cos(yaw)*d.x-Math.sin(yaw)*d.z,z=Math.sin(yaw)*d.x+Math.cos(yaw)*d.z;
   const angle=Math.atan2(x,z),pitch=-Math.atan2(d.y,Math.hypot(x,z));
   pescoco.rotation.y=clamp(angle*.48,-.55,.55)*p;cabeca.rotation.y=clamp(angle-pescoco.rotation.y,-.56,.56)*p;cabeca.rotation.x=clamp(pitch,-.44,.52)*p;
   return{limitado:Math.abs(angle)>1.11||pitch<-.44||pitch>.52,pescocoYawRad:pescoco.rotation.y,cabecaYawRad:cabeca.rotation.y};
  }
  function atuar(nome,t,options={}){
   live();if(!ACT.includes(nome))throw new RangeError('atuacao desconhecida: '+nome);num(t,'tempoLocalAbsoluto');
   if(!options||typeof options!=='object'||Array.isArray(options))throw new TypeError('opcoes invalidas');
   for(const k of Object.keys(options))if(!['duracao','intensidade','alvo','distanciaM','ciclos','deslocamentoBaseM'].includes(k))throw new RangeError('opcao de atuacao desconhecida: '+k);
   const dur=num(options.duracao??DUR[nome],'duracao'),int=num(options.intensidade??1,'intensidade'),dist=num(options.distanciaM??(.09*escala),'distanciaM'),cycles=options.ciclos??4,base=num(options.deslocamentoBaseM??0,'deslocamentoBaseM');
   if(dur<.35||dur>20||int<0||int>1||dist<0||dist>.10*escala||!Number.isInteger(cycles)||cycles<1||cycles>8||dist/cycles>.032*escala||base<0||base>.75)throw new RangeError('opcoes de acao fora dos limites');
   const p=clamp(t/dur,0,1),env=Math.sin(Math.PI*p)*int,fade=smooth(p/.18)*smooth((1-p)/.18)*int,wave=Math.sin(2*Math.PI*p)*int;
   reset();g.position.set(pos[0]+Math.sin(yaw)*base,pos[1],pos[2]+Math.cos(yaw)*base);const extra={emApoio:true,deslocamentoM:0,resultado:'camundongo com quatro patas apoiadas'};
   if(nome==='repousar'){torso.position.y=-.005*smooth(p/.4)*int;extra.resultado='repouso em postura quadrupede';}
   if(nome==='atencao'){cabeca.rotation.x=-.12*env;ears.E.rotation.x=-.14*env;ears.D.rotation.x=-.09*env;extra.resultado='cabeca e orelhas alertas';}
   if(nome==='farejar'){pescoco.rotation.x=.18*env;cabeca.rotation.x=.17*env;cabeca.position.y=.018-.022*env;extra.resultado='focinho orientado para o solo';}
   if(nome==='observar_alvo'){extra.orientacao=options.alvo!==undefined?pointAt(options.alvo,fade):null;if(options.alvo===undefined)cabeca.rotation.y=.26*env;extra.resultado='olhar articulado e limitado';}
   if(nome==='orientar_orelhas'){ears.E.rotation.x=.26*wave;ears.D.rotation.x=-.22*Math.sin(2*Math.PI*p+.47)*env;ears.E.rotation.z=.13+.13*env;ears.D.rotation.z=-.13-.10*env;extra.resultado='orelhas orientadas separadamente';}
   if(nome==='investigar_semente'){pescoco.rotation.x=.16*env;cabeca.rotation.x=.17*env;cabeca.rotation.z=.10*env;extra.resultado='observacao de semente sem pegar nem ingerir';}
   if(nome==='balancar_cauda'){tailParts.forEach((v,i)=>{v.rotation.y+=.25*Math.sin(Math.PI*2*p-i*.5)*env*(1-.10*i);v.rotation.x-=.04*env;});extra.resultado='cauda movida em cinco pivôs';}
   if(nome==='descansar'){torso.position.y=-.033*smooth(p/.38)*int;cabeca.rotation.x=.07*env;ears.E.rotation.x=.10*env;ears.D.rotation.x=.07*env;extra.resultado='descanso baixo sem mover os apoios';}
   if(nome==='andar_curto'){
    const progress=smooth(p),travel=dist*int*progress;g.position.set(pos[0]+Math.sin(yaw)*(base+travel),pos[1],pos[2]+Math.cos(yaw)*(base+travel));
    const step=dist*int/(cycles*unit*escala),swing=.25;
    for(const [id,offset]of [['HE',.00],['FE',.25],['HD',.50],['FD',.75]]){
     const ph=cycles*progress+offset,k=Math.floor(ph),q=ph-k;
     const footOffset=q<swing?(smooth(q/swing)-q)*step:(1-q)*step;
     const lift=q<swing?.056*int*Math.sin(Math.PI*q/swing):0;
     leg(id,legs[id].home+footOffset,lift);
    }
    tailParts.forEach((v,i)=>{v.rotation.y+=.07*Math.sin(2*Math.PI*cycles*progress-i*.45)*env;});
    extra.deslocamentoM=travel;extra.emApoio=true;extra.resultado='marcha curta com fase de balanço e apoio das patas';
   }
   if(options.alvo!==undefined&&nome!=='observar_alvo'){extra.orientacao=pointAt(options.alvo,fade);}
   g.updateMatrixWorld(true);last={nome,tempoLocalAbsoluto:t,duracao:dur,progresso:p,deslocamentoBaseM:base,...extra};return JSON.parse(JSON.stringify(last));
  }
  function ancorasMundo(){live();g.updateMatrixWorld(true);const out={};for(const[k,obj]of Object.entries(ancoras)){const v=new T.Vector3();obj.getWorldPosition(v);out[k]=v.toArray();}return out;}
  function descartar(){if(disposed)return;disposed=true;if(g.parent)g.parent.remove(g);b.release();}
  const result={g,versao:'2.0.0',dimensoes:{alturaReferencialM:.82*unit,larguraReferencialM:.50*unit,comprimentoCorpoCabecaM:1.34*unit,comprimentoComCaudaM:2.02*unit},limites,juntas:{corpo:torso,pescoco,cabeca,orelhas:ears,cauda,segmentosCauda:tailParts,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},ancoras,capacidades:[...ACT],duracoes:{...DUR},atuar,olharPara:pointAt,restaurarPose(){live();reset();last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};g.updateMatrixWorld(true);return true;},ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(last));},descartar};
  reset();return result;
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar,capacidades:ACT,duracoes:DUR,capacidadeAnimal:'roedor_pequeno_voxel'});
})(window);
