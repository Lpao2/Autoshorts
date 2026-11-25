/* Máquina Preguiça 3D • Coelho L01-I42 • Voxel V2, Three.js 0.160.0.
 * Geometria estrutural em caixas e prismas (apenas olhos são esféricos).
 * +Y cima, +Z frente, metros. Ações por tempo absoluto; nenhum delta acumulado.
 * Requer K.MPVoxelNucleoV2; não altera MPCoelhoV1 nem seus recursos. */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelCoelhoV2';if(K[NAME])return;
 const ACT=['repousar','atencao','orientar_orelhas','salto_curto','aterrissar','observar_alvo','farejar','inclinar_cabeca','descansar'];
 const DUR={repousar:1.3,atencao:1.05,orientar_orelhas:1.45,salto_curto:2.2,aterrissar:1.05,observar_alvo:1.25,farejar:1.35,inclinar_cabeca:.95,descansar:1.3};
 const COL={pelo:0xc6b198,sombra:0xa48e78,barriga:0xf2e7d6,focinho:0xe6d5c0,orelhaInterna:0xbf858c,olho:0x282521,brilho:0xfaf5e9,nariz:0x9a656a,pata:0xb09984,cauda:0xf4e8d6,bigode:0x6e5b50};
 function num(x,name){if(!Number.isFinite(x))throw Error(name+' deve ser finito');return x;}
 function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
 function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x);}
 function criar(op={}){
  if(!op||typeof op!=='object'||Array.isArray(op))throw Error('opcoes invalidas');
  for(const key of Object.keys(op))if(!['posicao','rotacaoY','escala','cores','pelagem','colar'].includes(key))throw Error('Opcao desconhecida: '+key);
  const pos=op.posicao||[0,0,0],yaw=num(op.rotacaoY??0,'rotacaoY'),escala=num(op.escala??1,'escala');
  if(!Array.isArray(pos)||pos.length!==3||pos.some(v=>!Number.isFinite(v))||Math.abs(pos[1])>1e-9)throw Error('posicao invalida; use [x,0,z]');
  if(Math.abs(yaw)>Math.PI)throw Error('rotacaoY fora do limite');
  if(escala<.70||escala>1.30)throw Error('escala fora de [.70,1.30]');
  const pelagem=op.pelagem??'curta',colar=op.colar??false;
  if(!['curta','fofa'].includes(pelagem))throw Error('pelagem invalida');
  if(typeof colar!=='boolean')throw Error('colar deve ser booleano');
  if(op.cores!==undefined&&(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores)))throw Error('cores invalidas');
  const C={...COL};for(const [key,value] of Object.entries(op.cores||{})){if(!(key in C)||!Number.isInteger(value)||value<0||value>0xffffff)throw Error('cor invalida: '+key);C[key]=value;}
  const core=K.MPVoxelNucleoV2,THREE=w.THREE;
  if(!core||!THREE||THREE.REVISION!=='160')throw Error('Requer MPVoxelNucleoV2 e Three.js r160');
  const b=core.builder(),{cube:B,prism:P,eye:E,pivot:V}=b;
  const g=new THREE.Group();g.name=NAME;g.position.set(...pos);g.rotation.y=yaw;
  const SIZE=.62;g.scale.setScalar(SIZE*escala);
  const torso=V(g,'tronco-lagomorfo');
  // Silhueta: costas e garupa em volumes ortogonais, sem elipsoides.
  B(torso,'tronco-retangular',0,.360,-.085,.432,.288,.67,C.pelo);
  B(torso,'garupa-quadrada',0,.378,-.365,.492,.355,.30,C.sombra);
  B(torso,'peito-curto',0,.350,.215,.355,.295,.30,C.pelo);
  B(torso,'ventre-plano',0,.244,-.035,.336,.048,.55,C.barriga);
  if(pelagem==='fofa'){
   B(torso,'pelagem-flanco-E',-.222,.35,-.17,.048,.21,.43,C.focinho);
   B(torso,'pelagem-flanco-D',.222,.35,-.17,.048,.21,.43,C.focinho);
  }
  const pescoco=V(torso,'pescoco',0,.402,.288);
  B(pescoco,'nuca-em-bloco',0,.006,.085,.31,.250,.23,C.sombra);
  const cabeca=V(pescoco,'cabeca',0,.085,.148);
  B(cabeca,'cabeca-cubica',0,.018,.064,.349,.296,.320,C.pelo);
  B(cabeca,'queixo-plano',0,-.123,.206,.275,.094,.237,C.focinho);
  B(cabeca,'bochecha-facetada-E',-.131,-.046,.228,.157,.133,.130,C.focinho);
  B(cabeca,'bochecha-facetada-D',.131,-.046,.228,.157,.133,.130,C.focinho);
  B(cabeca,'focinho-cubo',0,-.079,.294,.215,.137,.147,C.focinho);
  P(cabeca,'nariz-prisma',0,-.036,.384,[[-.075,.034],[.075,.034],[.039,-.041],[-.039,-.041]],.048,C.nariz);
  B(cabeca,'linha-boca',0,-.143,.392,.065,.016,.013,C.sombra);
  const orelhas={};
  for(const s of [-1,1]){
   const id=s<0?'E':'D',p=V(cabeca,'orelha-pivo-'+id,s*.112,.149,-.045);
   const shape=[[-.078,-.008],[.080,-.008],[.087,.160],[.057,.342],[.020,.394],[-.065,.346],[-.087,.195]];
   P(p,'orelha-prisma-'+id,0,.008,0,shape,.092,C.pelo);
   P(p,'interior-da-orelha-'+id,0,.018,.056,[[-.047,.050],[.052,.050],[.044,.166],[.028,.291],[-.041,.300],[-.050,.157]],.013,C.orelhaInterna);
   orelhas[id]=p;
   E(cabeca,'olho-'+id,s*.177,.043,.199,.026,C.olho);
   B(cabeca,'sobrancelha-plana-'+id,s*.142,.116,.228,.083,.019,.025,C.sombra);
  }
  const tail=V(torso,'cauda-raiz',0,.407,-.518);
  B(tail,'cauda-base-quadrada',0,.025,-.048,.158,.165,.155,C.cauda);
  P(tail,'cauda-ponta-trapezoidal',0,.069,-.13,[[-.090,-.062],[.089,-.062],[.055,.065],[-.054,.079]],.115,C.cauda);
  if(colar){B(pescoco,'colar-rigido',0,-.096,.067,.344,.058,.246,C.nariz);B(pescoco,'placa-colar',0,-.115,.205,.056,.080,.028,C.brilho);}
  // Segmentos ósseos retangulares; os traseiros possuem coxa e pés mais robustos.
  const legs={},Y=new THREE.Vector3(0,1,0),meta=[['FE',-.173,.268,true],['FD',.173,.268,true],['HE',-.200,-.355,false],['HD',.200,-.355,false]];
  for(const[id,x,z,frente]of meta){
   const hipY=frente?.325:.349,hip=V(g,'ombro-quadril-'+id,x,hipY,z);
   const knee=V(g,'cotovelo-joelho-'+id,x,.18,z),foot=V(g,'pata-'+id,x,0,z);
   const up=B(g,'perna-superior-'+id,x,.23,z,frente?.105:.175,1,frente?.121:.178,frente?C.pelo:C.sombra);
   const low=B(g,'perna-inferior-'+id,x,.09,z,frente?.088:.116,1,frente?.102:.121,C.pelo);
   B(foot,'pe-retangular-'+id,0,.040,.040,frente?.145:.18,.080,frente?.19:.263,C.pata);
   B(foot,'dedos-quadrados-'+id,0,.036,.124,frente?.105:.125,.055,.062,C.focinho);
   legs[id]={id,x,z,frente,hipY,hip,knee,foot,up,low};
  }
  const ancoras={cabeca:V(cabeca,'ancora-cabeca',0,.03,.20),nariz:V(cabeca,'ancora-nariz',0,-.041,.412),olhar:V(cabeca,'ancora-olhar',0,.055,.20),orelhas:V(cabeca,'ancora-orelhas',0,.54,-.04),cauda:V(tail,'ancora-cauda',0,.08,-.14),lombo:V(torso,'ancora-lombo',0,.545,-.24)};
  for(const[id,L]of Object.entries(legs)){ancoras['pata'+id]=L.foot;ancoras['quadril'+id]=L.hip;ancoras['joelho'+id]=L.knee;}
  const limits={orelhasX:[-.4,.38],orelhasY:[-.26,.26],cabecaYaw:[-.45,.45],cabecaPitch:[-.34,.35],cabecaRoll:[-.26,.26],saltoDistanciaM:.60*escala,saltoAlturaM:.28*escala,escala:[.7,1.3]};
  let descartado=false,ultimo={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};
  function live(){if(descartado)throw Error('Coelho descartado');}
  function segment(m,A,D){const delta=D.clone().sub(A),len=delta.length();m.position.copy(A).add(D).multiplyScalar(.5);m.quaternion.setFromUnitVectors(Y,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));m.scale.y=len;}
  // IK plana usada para manter as pontas físicas no piso quando em apoio.
  function leg(id,z,footY=0){const L=legs[id],A=new THREE.Vector3(L.x,L.hipY,L.z),D=new THREE.Vector3(L.x,.068+footY,z);
    const d=Math.hypot(D.z-A.z,D.y-A.y),u=L.frente?.206:.267,v=L.frente?.197:.224,lc=clamp(d,Math.abs(u-v)+.0001,u+v-.0001),along=(u*u-v*v+lc*lc)/(2*lc),h=Math.sqrt(Math.max(0,u*u-along*along)),bend=L.frente?-1:1,dy=D.y-A.y,dz=D.z-A.z,r=Math.max(1e-9,d);
    const M=new THREE.Vector3(L.x,A.y+(dy*along+bend*dz*h)/r,A.z+(dz*along-bend*dy*h)/r);
    L.hip.position.copy(A);L.knee.position.copy(M);segment(L.up,A,M);segment(L.low,M,D);L.foot.position.set(L.x,footY,z);
  }
  function reset(){g.position.set(...pos);g.rotation.y=yaw;torso.position.set(0,0,0);torso.rotation.set(0,0,0);pescoco.rotation.set(0,0,0);cabeca.rotation.set(0,0,0);tail.rotation.set(0,0,0);for(const p of Object.values(orelhas))p.rotation.set(0,0,0);for(const L of Object.values(legs))leg(L.id,L.z,0);}
  function look(alvo,progress=1){live();let v=Array.isArray(alvo)?alvo:(alvo?[alvo.x,alvo.y,alvo.z]:null);if(!v||v.length!==3||v.some(x=>!Number.isFinite(x)))throw Error('alvo invalido');num(progress,'progresso');progress=clamp(progress,0,1);g.updateMatrixWorld(true);const center=new THREE.Vector3();cabeca.getWorldPosition(center);const d=new THREE.Vector3(...v).sub(center),raw=Math.atan2(d.x,d.z)-yaw,pitch=-Math.atan2(d.y,Math.hypot(d.x,d.z));pescoco.rotation.y=clamp(raw*.32,-.15,.15)*progress;cabeca.rotation.y=clamp(raw-pescoco.rotation.y,-.45,.45)*progress;cabeca.rotation.x=clamp(pitch,-.34,.35)*progress;return{limitado:Math.abs(raw)>.60||pitch<-.34||pitch>.35,yaw:pescoco.rotation.y+cabeca.rotation.y,inclinacao:cabeca.rotation.x};}
  function atuar(nome,t,options={}){
   live();if(!ACT.includes(nome))throw Error('Acao desconhecida: '+nome);num(t,'tempoLocalAbsoluto');
   if(!options||typeof options!=='object'||Array.isArray(options))throw Error('opcoes invalidas');
   for(const k of Object.keys(options))if(!['duracao','intensidade','alvo','distanciaM','alturaM','deslocamentoBaseM'].includes(k))throw Error('Parametro desconhecido: '+k);
   const duration=num(options.duracao??DUR[nome],'duracao'),amp=num(options.intensidade??1,'intensidade'),dist=num(options.distanciaM??.42,'distanciaM'),height=num(options.alturaM??.18,'alturaM'),base=num(options.deslocamentoBaseM??0,'deslocamentoBaseM');
   if(duration<.35||duration>20||amp<0||amp>1||dist<0||dist>.60*escala||height<0||height>.28*escala||base<0||base>1.5)throw Error('opcoes de acao fora dos limites');
   const p=clamp(t/duration,0,1),env=Math.sin(Math.PI*p)*amp,wave=Math.sin(2*Math.PI*p)*amp;reset();
   const extra={emApoio:true,deslocamentoM:0,alturaM:0};
   if(nome==='repousar'||nome==='descansar'){
    const delta=(nome==='repousar'?.045:.058)*smooth(p/.45)*amp/SIZE/escala;
    torso.position.y=-delta;for(const L of Object.values(legs))leg(L.id,L.z,0);
    cabeca.rotation.x=.035*env;orelhas.E.rotation.x=-.09*env;orelhas.D.rotation.x=-.06*env;
   }
   if(nome==='atencao'){cabeca.rotation.x=-.10*env;orelhas.E.rotation.x=-.20*env;orelhas.D.rotation.x=-.12*env;}
   if(nome==='orientar_orelhas'){orelhas.E.rotation.x=.28*wave;orelhas.D.rotation.x=-.18*Math.sin(2*Math.PI*p+.54)*env;orelhas.E.rotation.y=.15*env;orelhas.D.rotation.y=-.10*env;}
   if(nome==='observar_alvo'){if(options.alvo)extra.orientacao=look(options.alvo,env);else cabeca.rotation.y=.28*env;}
   if(nome==='farejar'){pescoco.rotation.x=.09*env;cabeca.rotation.x=.23*env;cabeca.position.y=.085-.028*env;}
   if(nome==='inclinar_cabeca'){cabeca.rotation.z=.23*env;cabeca.rotation.y=.08*env;}
   if(nome==='aterrissar'){const compression=.056*env/(SIZE*escala);torso.position.y=-compression;orelhas.E.rotation.x=-.16*env;orelhas.D.rotation.x=-.13*env;}
   if(nome==='salto_curto'){
     let deltaY=0,x=0,phase='antecipacao',q=0;
     if(p<.18){q=p/.18;deltaY=-.038*smooth(q);torso.position.y=-.022*smooth(q);}
     else if(p<.82){q=(p-.18)/.64;phase='voo';x=dist*amp*smooth(q);deltaY=-.038*(1-q)+height*amp*4*q*(1-q);torso.position.y=0;}
     else{q=(p-.82)/.18;phase='amortecimento';x=dist*amp;deltaY=-.030*Math.sin(Math.PI*q);torso.position.y=-.026*Math.sin(Math.PI*q);}
     const total=base+x;g.position.set(pos[0]+Math.sin(yaw)*total,pos[1]+deltaY,pos[2]+Math.cos(yaw)*total);
     const localOffset=deltaY/(SIZE*escala);
     for(const L of Object.values(legs)){
       if(phase==='voo')leg(L.id,L.z+(L.frente?.06:-.09)*Math.sin(Math.PI*q),.055+(.08*Math.sin(Math.PI*q)));
       else leg(L.id,L.z,-localOffset);
     }
     orelhas.E.rotation.x=-.22*Math.sin(Math.PI*p)*amp;orelhas.D.rotation.x=-.18*Math.sin(Math.PI*p)*amp;
     cabeca.rotation.x=-.08*Math.sin(Math.PI*p)*amp;
     Object.assign(extra,{fase:phase,emApoio:phase!=='voo',deslocamentoM:x,alturaM:deltaY,distanciaM:dist*amp,alturaApexM:height*amp});
   }
   g.updateMatrixWorld(true);ultimo={nome,tempoLocalAbsoluto:t,duracao:duration,progresso:p,deslocamentoBaseM:base,...extra};return JSON.parse(JSON.stringify(ultimo));
  }
  function ancorasMundo(){live();g.updateMatrixWorld(true);const out={};for(const [k,a]of Object.entries(ancoras)){const v=new THREE.Vector3();a.getWorldPosition(v);out[k]=v.toArray();}return out;}
  function descartar(){if(descartado)return;descartado=true;if(g.parent)g.parent.remove(g);b.release();}
  const result={g,versao:'2.0.0',dimensoes:{alturaReferencialM:1.012*SIZE,comprimentoReferencialM:1.55*SIZE,larguraReferencialM:.58*SIZE},limites:limits,juntas:{tronco:torso,pescoco,cabeca,orelhas,cauda:tail,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},ancoras,capacidades:[...ACT],duracoes:{...DUR},atuar,olharPara:look,restaurarPose(){live();reset();ultimo={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};return true;},ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(ultimo));},descartar};
  reset();return result;
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar});
})(window);
