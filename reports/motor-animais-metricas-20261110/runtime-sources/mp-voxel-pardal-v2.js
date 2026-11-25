/* Máquina Preguiça 3D · L01-I47 · Pardal Voxel V2
 * Geometria autoral feita de caixas e prismas; esferas apenas nos olhos.
 * Three.js 0.160.0; requer K.MPVoxelNucleoV2; IIFE sem efeitos na cena.
 */
(function(w){'use strict';
 const K=w.K=w.K||{}, N='MPVoxelPardalV2';
 if(K[N])throw Error(N+' já registrado');
 const core=K.MPVoxelNucleoV2;
 if(!core||core.versao!=='2.0.0')throw Error('requer K.MPVoxelNucleoV2 2.0.0');
 const ACT=Object.freeze(['repousar','atencao','passos_curtos','inclinar_cabeca','observar_alvo','acompanhar_alvo','bicar_solo','abrir_asas','parar']);
 const DUR=Object.freeze({repousar:1.6,atencao:1.3,passos_curtos:3.6,inclinar_cabeca:1.1,observar_alvo:1.35,acompanhar_alvo:1.35,bicar_solo:1.3,abrir_asas:1.1,parar:.8});
 const BASE=Object.freeze({dorso:0x856347,peito:0xdec7a1,faixa:0x594331,asa:0x75513d,pena:0xb28a60,bico:0xd2a958,olho:0x221c19,brilho:0xfff5dc,perna:0x745343,cauda:0x604838});
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},num=(v,n)=>{if(!Number.isFinite(v))throw TypeError(n+' invalido');return v;};
 function optionsCheck(o){o=o??{};if(!o||typeof o!=='object'||Array.isArray(o))throw TypeError('opcoes de criacao invalidas');
  const allowed=['posicao','rotacaoY','escala','cores'];for(const k of Object.keys(o))if(!allowed.includes(k))throw RangeError('opcao de criacao desconhecida: '+k);
  const pos=o.posicao??[0,0,0];if(!Array.isArray(pos)||pos.length!==3||pos.some(v=>!Number.isFinite(v))||pos[1]!==0)throw RangeError('posicao precisa ser [x,0,z]');
  const yaw=num(o.rotacaoY??0,'rotacaoY'),scale=num(o.escala??1,'escala');if(Math.abs(yaw)>Math.PI||scale<.75||scale>1.25)throw RangeError('opcoes fora dos limites');
  const colors=o.cores??{};if(!colors||typeof colors!=='object'||Array.isArray(colors))throw TypeError('cores invalidas');
  for(const[k,v]of Object.entries(colors))if(!(k in BASE)||!Number.isInteger(v)||v<0||v>0xffffff)throw RangeError('cor desconhecida ou invalida: '+k);
  return{pos,yaw,scale,colors:{...BASE,...colors}};
 }
 function criar(raw){const o=optionsCheck(raw),b=core.builder(),T=b.THREE;
  const g=new T.Group();g.name=N;g.position.set(...o.pos);g.rotation.y=o.yaw;g.scale.setScalar(o.scale);
  const C=o.colors, V=b.pivot,B=b.cube,P=b.prism,E=b.eye;
  const torso=V(g,'tronco',0,0,0);
  // VOLUMES MAIORES SEM SPHERES: caixa de dorso, peito elevado e nuca.
  B(torso,'dorso-paralelepipedo',0,.102,-.025,.091,.076,.129,C.dorso);
  B(torso,'peito-claro-em-bloco',0,.100,.039,.082,.071,.077,C.peito);
  B(torso,'faixa-frontal-do-peito',0,.083,.079,.057,.046,.008,C.brilho);
  B(torso,'nuca-angular',0,.138,.012,.067,.034,.064,C.faixa);
  // Cabeça com crânio CÚBICO, bochechas planas e faixa de pardal.
  const head=V(torso,'cabeca',0,.140,.053);
  B(head,'cranio-cubico',0,.012,.017,.079,.068,.077,C.dorso);
  B(head,'testa-escura',0,.041,.051,.071,.016,.017,C.faixa);
  for(const s of [-1,1]){
   const side=s<0?'E':'D';
   B(head,'bochecha-'+side,s*.031,-.007,.050,.016,.023,.028,C.peito);
   B(head,'faixa-ocular-'+side,s*.029,.026,.063,.019,.005,.010,C.faixa);
   E(head,'olho-'+side,s*.029,.020,.075,.007,C.olho);
   B(head,'supercilio-'+side,s*.029,.034,.068,.015,.004,.004,C.peito);
  }
  P(head,'bico-em-prisma',0,-.012,.070,[[-.015,.007],[.015,.007],[.007,-.008],[0,-.014],[-.007,-.008]],.028,C.bico);
  B(head,'bico-ponta',0,-.017,.088,.013,.005,.008,C.faixa);
  // Asas como placas/volumes angulares articulados, não cápsulas.
  const wings={};for(const s of [-1,1]){
   const side=s<0?'E':'D',wing=V(torso,'asa-'+side,s*.043,.112,-.011);
   B(wing,'cobertura-asa-'+side,s*.013,-.003,-.023,.029,.043,.087,C.asa);
   P(wing,'bordo-angular-'+side,s*.024,-.013,-.039,[[-.011,.025],[.011,.021],[.014,-.023],[-.014,-.024]],.073,C.pena);
   B(wing,'pena-primaria-1-'+side,s*.027,-.023,-.074,.016,.017,.047,C.faixa);
   B(wing,'pena-primaria-2-'+side,s*.016,-.023,-.079,.014,.014,.053,C.asa);
   wings[side]=wing;
  }
  // Cauda curta em três penas retangulares inclinadas, junta própria.
  const tail=V(torso,'cauda',0,.096,-.080);
  for(const s of [-1,0,1]){
   const feather=B(tail,'pena-cauda-'+s,s*.015,-.014,-.032,.020,.014,.071,s===0?C.cauda:C.pena);
   feather.rotation.y=s*.13;feather.rotation.x=-.12;
  }
  // Pernas finas retangulares, joelho cinemático invisível e dedos em caixas.
  const legs={},up=new T.Vector3(0,1,0),localScale=o.scale;
  for(const s of [-1,1]){
   const side=s<0?'E':'D',hip=V(g,'quadril-'+side,s*.023,.087,.019),knee=V(g,'joelho-'+side,s*.023,.040,.019),foot=V(g,'pe-'+side,s*.023,0,.019);
   const upper=B(g,'canela-superior-'+side,s*.023,.066,.019,.010,1,.010,C.perna);
   const lower=B(g,'canela-inferior-'+side,s*.023,.021,.019,.009,1,.009,C.perna);
   B(foot,'planta-'+side,0,.003,.006,.022,.009,.031,C.perna);
   for(const d of [-1,0,1]) B(foot,'dedo-frontal-'+side+'-'+d,d*.008,.004,.027,.006,.007,.026,C.perna);
   B(foot,'dedo-traseiro-'+side,0,.003,-.012,.009,.007,.024,C.perna);
   legs[side]={x:s*.023,hipY:.087,homeZ:.019,hip,knee,foot,upper,lower};
  }
  const ancoras={bico:V(head,'ancora-bico',0,-.017,.092),olhar:V(head,'ancora-olhar',0,.022,.077),cabeca:V(head,'ancora-cabeca',0,.013,.018),peito:V(torso,'ancora-peito',0,.096,.079),cauda:V(tail,'ancora-cauda',0,-.014,-.067),asaE:V(wings.E,'ancora-asa-E',-.026,-.023,-.074),asaD:V(wings.D,'ancora-asa-D',.026,-.023,-.074),peE:legs.E.foot,peD:legs.D.foot};
  const juntas={corpo:torso,cabeca:head,asas:wings,cauda:tail,pernas:Object.fromEntries(Object.entries(legs).map(([k,l])=>[k,{quadril:l.hip,joelho:l.knee,pe:l.foot}]))};
  const limites={escala:[.75,1.25],rotacaoY:[-Math.PI,Math.PI],cabecaYaw:[-.75,.75],cabecaPitch:[-.44,.44],cabecaRoll:[-.20,.20],aberturaAsasRad:.96,distanciaMaximaM:.16*o.scale,passadaMaximaM:.04*o.scale};
  let dead=false,state={nome:'repousar',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:['E','D'],deslocamentoM:0};
  function live(){if(dead)throw Error('pardal descartado');}
  function bar(m,a,d){let v=d.clone().sub(a),len=v.length();m.position.copy(a).add(d).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,v.clone().normalize());m.scale.y=len;}
  function placeFoot(side,z,y=0){const L=legs[side],a=new T.Vector3(L.x,L.hipY,L.homeZ),d=new T.Vector3(L.x,.005+y,z);
   const upper=.050,lower=.048,delta=d.clone().sub(a),rawLen=delta.length(),span=clamp(rawLen,Math.abs(upper-lower)+1e-6,upper+lower-1e-6),along=(upper*upper-lower*lower+span*span)/(2*span),h=Math.sqrt(Math.max(0,upper*upper-along*along));
   const direction=delta.normalize(),normal=new T.Vector3(0,-direction.z,direction.y).normalize(),bend=a.clone().addScaledVector(direction,along).addScaledVector(normal,h);
   L.knee.position.copy(bend);bar(L.upper,a,bend);bar(L.lower,bend,d);L.foot.position.set(L.x,y,z);
  }
  function reset(){g.position.set(...o.pos);g.rotation.set(0,o.yaw,0);torso.position.set(0,0,0);torso.rotation.set(0,0,0);head.rotation.set(0,0,0);tail.rotation.set(0,0,0);
   for(const side of ['E','D']){wings[side].rotation.set(0,0,0);placeFoot(side,legs[side].homeZ);}
  }
  function targetArray(target){if(Array.isArray(target)&&target.length===3&&target.every(Number.isFinite))return target;
   if(target?.isVector3&&[target.x,target.y,target.z].every(Number.isFinite))return[target.x,target.y,target.z];throw TypeError('alvo precisa ser [x,y,z] ou Vector3');}
  function pointAt(target,amount=1){live();num(amount,'progresso');if(amount<0||amount>1)throw RangeError('progresso fora dos limites');
   const tgt=targetArray(target),hp=new T.Vector3();g.updateMatrixWorld(true);head.getWorldPosition(hp);
   let v=new T.Vector3(...tgt).sub(hp);v.applyAxisAngle(up,-o.yaw);
   const az=Math.atan2(v.x,v.z),pitch=-Math.atan2(v.y,Math.hypot(v.x,v.z));head.rotation.y=clamp(az,-.75,.75)*amount;head.rotation.x=clamp(pitch,-.44,.44)*amount;
   return{limitado:Math.abs(az)>.75||Math.abs(pitch)>.44,cabecaYawRad:head.rotation.y,cabecaPitchRad:head.rotation.x};
  }
  function atuar(name,t,opt={}){live();if(!ACT.includes(name))throw RangeError('atuacao desconhecida: '+name);num(t,'tempoLocalAbsoluto');
   if(!opt||typeof opt!=='object'||Array.isArray(opt))throw TypeError('opcoes de atuacao invalidas');
   const allowed=['duracao','intensidade','alvo','distanciaM','ciclos','deslocamentoBaseM'];for(const k of Object.keys(opt))if(!allowed.includes(k))throw RangeError('opcao de atuacao desconhecida: '+k);
   const dur=num(opt.duracao??DUR[name],'duracao'),int=num(opt.intensidade??1,'intensidade'),dist=num(opt.distanciaM??.12*o.scale,'distanciaM'),cycles=opt.ciclos??4,base=num(opt.deslocamentoBaseM??0,'deslocamentoBaseM');
   if(dur<.3||dur>18||int<0||int>1||dist<0||dist>.16*o.scale||base<0||base>.6||!Number.isInteger(cycles)||cycles<2||cycles>6||dist/cycles>.04*o.scale)throw RangeError('atuacao fora dos limites');
   const tgt=opt.alvo===undefined?null:targetArray(opt.alvo),p=clamp(t/dur,0,1),env=smooth(p/.22)*smooth((1-p)/.22)*int;
   reset();let moved=0,emApoio=['E','D'],result='pardal em repouso',limitation=false;
   function setRoot(travel){const total=base+travel;g.position.set(o.pos[0]+Math.sin(o.yaw)*total,o.pos[1],o.pos[2]+Math.cos(o.yaw)*total);}
   setRoot(0);
   if(name==='repousar'){head.rotation.x=.025*Math.sin(p*Math.PI*2)*env;tail.rotation.x=.042*Math.sin(2*Math.PI*p)*env;result='postura bipede calma';}
   if(name==='atencao'){head.rotation.x=-.12*env;head.rotation.y=.14*env;result='cabeca alerta';}
   if(name==='inclinar_cabeca'){head.rotation.z=.19*env;head.rotation.x=.12*Math.sin(2*Math.PI*p)*env;result='cabeca inclinada';}
   if(name==='bicar_solo'){head.rotation.x=.38*env;torso.rotation.x=.055*env;result='gesto de bicar; sem colisao com solo';}
   if(name==='abrir_asas'){wings.E.rotation.z=-.95*env;wings.D.rotation.z=.95*env;wings.E.rotation.y=-.18*env;wings.D.rotation.y=.18*env;tail.rotation.x=-.10*env;result='abre asas em postura estacionaria; nao voa';}
   if(name==='passos_curtos'){
    const progress=smooth(p),localD=dist*int/o.scale,rootLocal=localD*progress,step=localD/cycles,swing=.29;
    moved=dist*int*progress;
    setRoot(moved);emApoio=[];
    for(const [side,off] of [['E',0],['D',.5]]){
     const phase=cycles*progress+off,k=Math.floor(phase),q=phase-k;
     const localFootZ=legs[side].homeZ+step*(k+(q<swing?smooth(q/swing):1))-rootLocal;
     const footY=q<swing?.015*int*Math.sin(Math.PI*q/swing):0;
     placeFoot(side,localFootZ,footY);if(q>=swing)emApoio.push(side);
    }
    torso.position.y=.0015*Math.sin(progress*Math.PI*cycles*4);tail.rotation.y=.07*Math.sin(progress*Math.PI*cycles*2)*env;result='passos curtos no solo, sem voo';
   }
   if(name==='observar_alvo'||name==='acompanhar_alvo'){
    if(tgt){const look=pointAt(tgt,env);limitation=look.limitado;}else head.rotation.y=.27*env;
    result='orientacao limitada da cabeca';
   }else if(tgt){const look=pointAt(tgt,env);limitation=look.limitado;}
   if(name==='parar')result='duas patas apoiadas';
   g.updateMatrixWorld(true);state={nome:name,tempoLocalAbsoluto:t,duracao:dur,progresso:p,intensidade:int,deslocamentoM:moved,deslocamentoBaseM:base,emApoio,olharLimitado:limitation,resultado:result};
   return JSON.parse(JSON.stringify(state));
  }
  function ancorasMundo(){live();g.updateMatrixWorld(true);const res={};for(const[k,v]of Object.entries(ancoras)){const p=new T.Vector3();v.getWorldPosition(p);res[k]=p.toArray();}return res;}
  function descartar(){if(dead)return;dead=true;if(g.parent)g.parent.remove(g);b.release();}
  function restaurarPose(){live();reset();state={nome:'repousar',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:['E','D'],deslocamentoM:0};g.updateMatrixWorld(true);return true;}
  reset();g.updateMatrixWorld(true);const size=new T.Vector3();new T.Box3().setFromObject(g).getSize(size);
  return{g,versao:'2.0.0',dimensoes:{alturaReferencialM:size.y,larguraReferencialM:size.x,comprimentoIncluindoCaudaM:size.z},limites,juntas,ancoras,capacidades:[...ACT],duracoes:{...DUR},atuar,olharPara:pointAt,restaurarPose,ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(state));},descartar};
 }
 K[N]=Object.freeze({versao:'2.0.0',especie:'pardal',criar,capacidades:ACT,duracoes:DUR});
})(window);
