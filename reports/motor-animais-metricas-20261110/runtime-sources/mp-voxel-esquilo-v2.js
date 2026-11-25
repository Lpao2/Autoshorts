/* Máquina Preguiça 3D · L01-I44 · Esquilo Voxel V2 · Three.js 0.160.0
 * Corpo, cabeça, patas e cauda construídos por caixas/prismas angulares.
 * +Y cima, +Z frente, unidades em metros, tempo ABSOLUTO.
 * Dependência K.MPVoxelNucleoV2; nenhuma mudança de instalação/produção.
 */
(function(w){'use strict';
 const K=w.K=w.K||{},NAME='MPVoxelEsquiloV2';
 if(K[NAME])throw new Error(NAME+' ja registrado');
 const ACT=Object.freeze(['repousar','atencao','orientar_orelhas','deslocar_solo','observar_alvo','investigar_objeto','segurar_objeto','examinar_objeto','devolver_objeto','balancar_cauda']);
 const DUR=Object.freeze({repousar:1,atencao:1.15,orientar_orelhas:1.1,deslocar_solo:3.10,observar_alvo:1,investigar_objeto:1.1,segurar_objeto:2.25,examinar_objeto:1,devolver_objeto:1.8,balancar_cauda:1});
 const COLORS=Object.freeze({pelo:0xb97641,dorso:0x9a5a33,peito:0xf1dbb6,rosto:0xc98c54,bochecha:0xe2b989,cauda:0x99542f,caudaLuz:0xc7844d,caudaPonta:0xf0d1a1,orelha:0xc68155,interior:0xcc917d,olho:0x292320,nariz:0x6f443c,pata:0xb27b4b,unha:0x715238,marca:0x87502f});
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
 const num=(x,n)=>{if(typeof x!=='number'||!Number.isFinite(x))throw new TypeError(n+' deve ser numero finito');return x;};
 const vec=(v,n)=>{let a=Array.isArray(v)?v:v&&typeof v==='object'?[v.x,v.y,v.z]:null;if(!a||a.length!==3||a.some(x=>typeof x!=='number'||!Number.isFinite(x)))throw new TypeError(n+' invalido');return a;};
 function criar(op={}){
  if(!op||typeof op!=='object'||Array.isArray(op))throw new TypeError('opcoes invalidas');
  const allowed=['posicao','rotacaoY','escala','cores','tufosOrelhas','faixaDorsal'];
  for(const k of Object.keys(op))if(!allowed.includes(k))throw new RangeError('opcao desconhecida: '+k);
  const pos=vec(op.posicao??[0,0,0],'posicao'),yaw=num(op.rotacaoY??0,'rotacaoY'),scale=num(op.escala??1,'escala');
  if(Math.abs(pos[1])>1e-9||Math.abs(yaw)>Math.PI||scale<.75||scale>1.25)throw new RangeError('posicao, rotacao ou escala fora dos limites');
  const tufos=op.tufosOrelhas??true,faixa=op.faixaDorsal??true;
  if(typeof tufos!=='boolean'||typeof faixa!=='boolean')throw new TypeError('opcoes booleanas invalidas');
  if(op.cores!==undefined&&(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores)))throw new TypeError('cores invalidas');
  const C={...COLORS};for(const[k,v]of Object.entries(op.cores||{})){if(!(k in C)||!Number.isInteger(v)||v<0||v>0xffffff)throw new RangeError('cor invalida: '+k);C[k]=v;}
  const T=w.THREE,core=K.MPVoxelNucleoV2;
  if(!T||T.REVISION!=='160'||!core||core.versao!=='2.0.0')throw new Error('Requer Three.js 0.160.0 e MPVoxelNucleoV2 2.0.0');
  const b=core.builder(),{cube:B,prism:P,eye:E,pivot:V}=b,unit=.245;
  const g=new T.Group();g.name='esquilo-voxel-V2';g.position.set(...pos);g.rotation.y=yaw;g.scale.setScalar(unit*scale);
  const torso=V(g,'corpo');
  // Tronco bipartido e curto, peito quadrado, dorsal plano: sem esfera/cápsula.
  B(torso,'torax-blocado',0,.500,.030,.548,.410,.665,C.pelo);
  B(torso,'quadril-retangular',0,.470,-.301,.597,.450,.322,C.dorso);
  B(torso,'peito-creme-plano',0,.499,.372,.415,.316,.038,C.peito);
  B(torso,'barriga-creme',0,.307,.155,.406,.043,.420,C.peito);
  if(faixa)B(torso,'faixa-dorsal-plana',0,.712,-.188,.236,.013,.390,C.marca);
  const neck=V(torso,'pescoco',0,.664,.291);
  B(neck,'pescoco-em-bloco',0,.012,.063,.345,.325,.293,C.pelo);
  const head=V(neck,'cabeca',0,.087,.152);
  B(head,'cranio-retangular',0,.031,.099,.515,.459,.445,C.rosto);
  B(head,'testa-facetada',0,.220,.175,.428,.082,.333,C.pelo);
  B(head,'maxilar-quadrado',0,-.184,.274,.381,.118,.245,C.bochecha);
  P(head,'focinho-trapezoidal',0,-.108,.361,[[-.163,-.090],[.163,-.090],[.127,.063],[-.127,.063]],.210,C.bochecha);
  B(head,'nariz-pequeno',0,-.094,.488,.110,.069,.051,C.nariz);
  B(head,'boca-reta',0,-.159,.492,.102,.016,.013,C.marca);
  for(const s of [-1,1]){
   const id=s<0?'E':'D';
   B(head,'bochecha-angular-'+id,s*.215,-.102,.287,.089,.178,.166,C.bochecha);
   E(head,'olho-'+id,s*.167,.106,.323,.040,C.olho);
   B(head,'sobrancelha-'+id,s*.167,.190,.336,.106,.018,.018,C.dorso);
  }
  const ears={};for(const s of [-1,1]){
   const id=s<0?'E':'D',e=V(head,'orelha-'+id,s*.191,.234,-.065);
   P(e,'orelha-triangular-'+id,0,.095,0,[[-.108,-.067],[.104,-.067],[.030,.232]],.125,C.orelha);
   P(e,'interior-angular-'+id,0,.088,.071,[[-.056,-.028],[.064,-.028],[.027,.152]],.014,C.interior);
   if(tufos)P(e,'tufo-angular-'+id,s*.022,.283,-.025,[[-.070,-.055],[.071,-.055],[s*.020,.112]],.075,C.dorso);
   e.rotation.z=s*-.09;ears[id]=e;
  }
  // Cauda de esquilo: escova larga, arqueada, com CINCO volumes ANGULARES
  // conectados nas pontas, pivôs reais. Cada segmento tem faces planas.
  const tail=V(torso,'cauda',0,.530,-.499),tailJoints=[],tailTips=[],tailSpecs=[
   {d:[0,.175,-.202],w:.225,depth:.272,c:'cauda'},
   {d:[0,.283,-.166],w:.326,depth:.352,c:'caudaLuz'},
   {d:[0,.355,-.074],w:.408,depth:.408,c:'cauda'},
   {d:[0,.258,.105],w:.370,depth:.342,c:'caudaLuz'},
   {d:[0,.028,.195],w:.221,depth:.247,c:'caudaPonta'}
  ];
  let previous=tail;const upAxis=new T.Vector3(0,1,0);
  for(let i=0;i<tailSpecs.length;i++){
   const sp=tailSpecs[i],j=i===0?tail:V(previous,'cauda-articulacao-'+i,...tailSpecs[i-1].d),v=new T.Vector3(...sp.d),len=v.length();
   const brush=B(j,'escova-facetada-'+i,v.x*.5,v.y*.5,v.z*.5,sp.w,len+.042,sp.depth,C[sp.c]);
   brush.quaternion.setFromUnitVectors(upAxis,v.clone().normalize());
   // Faixa ventral simples, não milhares de cubinhos para pelos.
   if(i===2||i===3){const trim=B(j,'subtom-cauda-'+i,-sp.w*.38,v.y*.5,v.z*.5,sp.w*.13,len*.78,sp.depth*.60,C.caudaPonta);trim.quaternion.copy(brush.quaternion);}
   tailJoints.push(j);tailTips.push(v);previous=j;
  }
  const tailTip=V(previous,'ancora-ponta-cauda',...tailSpecs.at(-1).d);
  // Quatro patas com dois segmentos reorientados por IK local.
  const legs={};
  for(const [id,x,z,front] of [['FE',-.196,.248,true],['FD',.196,.248,true],['HE',-.222,-.307,false],['HD',.222,-.307,false]]){
   const hipY=front?.475:.440;
   const hip=V(g,'ombro-quadril-'+id,x,hipY,z),knee=V(g,'cotovelo-joelho-'+id,x,.24,z),foot=V(g,'pata-'+id,x,0,z);
   const upper=B(g,'antebraco-coxa-'+id,x,.30,z,front?.127:.158,1,front?.145:.190,front?C.pelo:C.dorso);
   const lower=B(g,'canela-'+id,x,.12,z,front?.108:.128,1,front?.128:.156,C.pelo);
   B(foot,'pata-solida-'+id,0,.044,.041,front?.145:.176,.088,front?.206:.221,C.pata);
   B(foot,'dedos-planos-'+id,0,.038,.135,front?.113:.145,.061,.055,C.bochecha);
   legs[id]={hipY,x,z,front,hip,knee,foot,upper,lower,home:z};
  }
  const obj=V(torso,'ancora-objeto-dinamica',0,.090,.650);
  const ancoras={nariz:V(head,'ancora-nariz',0,-.09,.527),olhar:V(head,'ancora-olhar',0,.105,.343),cabeca:V(head,'ancora-cabeca',0,0,.10),orelhas:V(head,'ancora-orelhas',0,.51,-.06),cauda:tailTip,objeto:obj};
  for(const[id,L]of Object.entries(legs)){ancoras['pata'+id]=L.foot;ancoras['quadril'+id]=L.hip;ancoras['joelho'+id]=L.knee;}
  const limites={escala:[.75,1.25],rotacaoY:[-Math.PI,Math.PI],pescocoYaw:[-.48,.48],cabecaYaw:[-.56,.56],cabecaPitch:[-.40,.46],orelha:[-.36,.36],caudaYaw:[-.34,.34],distanciaMaximaM:.52*scale,passadaMaximaM:.115*scale};
  let dead=false,last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0};
  const live=()=>{if(dead)throw new Error('esquilo descartado');};
  function segment(m,a,d){const delta=d.clone().sub(a),len=delta.length();m.position.copy(a).add(d).multiplyScalar(.5);m.quaternion.setFromUnitVectors(upAxis,delta.clone().multiplyScalar(1/Math.max(len,1e-8)));m.scale.y=len;}
  function leg(id,z,y=0,xOverride){
   const L=legs[id],x=xOverride??L.x,a=new T.Vector3(L.x,L.hipY,L.z),d=new T.Vector3(x,.06+y,z),u=L.front?.31:.295,v=L.front?.32:.295,
    dist=d.distanceTo(a),span=clamp(dist,Math.abs(u-v)+1e-6,u+v-1e-6),along=(u*u-v*v+span*span)/(2*span),height=Math.sqrt(Math.max(0,u*u-along*along));
   const delta=d.clone().sub(a).normalize(),out=new T.Vector3(0,-delta.z,delta.y);if(!L.front)out.negate();
   const bend=a.clone().addScaledVector(delta,along).addScaledVector(out,height);
   L.hip.position.copy(a);L.knee.position.copy(bend);segment(L.upper,a,bend);segment(L.lower,bend,d);L.foot.position.set(x,y,z);
  }
  function reset(){
   g.position.set(...pos);g.rotation.set(0,yaw,0);torso.position.set(0,0,0);torso.rotation.set(0,0,0);neck.rotation.set(0,0,0);head.position.set(0,.087,.152);head.rotation.set(0,0,0);
   ears.E.rotation.set(0,0,.09);ears.D.rotation.set(0,0,-.09);tailJoints.forEach((j,i)=>j.rotation.set(0,[.018,.045,.07,-.08,-.09][i],0));
   for(const [id,L] of Object.entries(legs))leg(id,L.home,0);
   obj.position.set(0,.090,.650);
  }
  function pointAt(target,p=1){live();const a=vec(target,'alvo');num(p,'progresso');if(p<0||p>1)throw new RangeError('progresso fora de [0,1]');
   g.updateMatrixWorld(true);const c=new T.Vector3();head.getWorldPosition(c);const d=new T.Vector3(...a).sub(c),
     x=Math.cos(yaw)*d.x-Math.sin(yaw)*d.z,z=Math.sin(yaw)*d.x+Math.cos(yaw)*d.z,angle=Math.atan2(x,z),pitch=-Math.atan2(d.y,Math.hypot(x,z));
   neck.rotation.y=clamp(angle*.43,-.48,.48)*p;head.rotation.y=clamp(angle-neck.rotation.y,-.56,.56)*p;head.rotation.x=clamp(pitch,-.40,.46)*p;
   return{limitado:Math.abs(angle)>1.04||pitch<-.40||pitch>.46,pescocoYawRad:neck.rotation.y,cabecaYawRad:head.rotation.y};
  }
  function atuar(nome,t,opcao={}){
   live();if(!ACT.includes(nome))throw new RangeError('atuacao desconhecida: '+nome);num(t,'tempoLocalAbsoluto');
   if(!opcao||typeof opcao!=='object'||Array.isArray(opcao))throw new TypeError('opcoes invalidas');
   for(const k of Object.keys(opcao))if(!['duracao','intensidade','alvo','distanciaM','ciclos','deslocamentoBaseM'].includes(k))throw new RangeError('opcao de atuacao desconhecida: '+k);
   const duration=num(opcao.duracao??DUR[nome],'duracao'),int=num(opcao.intensidade??1,'intensidade'),dist=num(opcao.distanciaM??(.42*scale),'distanciaM'),cycles=opcao.ciclos??4,base=num(opcao.deslocamentoBaseM??0,'deslocamentoBaseM');
   if(duration<.35||duration>20||int<0||int>1||dist<0||dist>.52*scale||!Number.isInteger(cycles)||cycles<1||cycles>8||dist/cycles>.115*scale||base<0||base>.85)throw new RangeError('opcoes de acao fora dos limites');
   const p=clamp(t/duration,0,1),envelope=Math.sin(Math.PI*p)*int,fade=smooth(p/.18)*smooth((1-p)/.18)*int,wave=Math.sin(2*Math.PI*p)*int;
   reset();g.position.set(pos[0]+Math.sin(yaw)*base,pos[1],pos[2]+Math.cos(yaw)*base);
   const extra={emApoio:true,objetoSeguro:false,deslocamentoM:0,resultado:'esquilo em repouso, quatro patas apoiadas'};
   if(nome==='atencao'){head.rotation.x=-.13*envelope;ears.E.rotation.x=-.10*envelope;ears.D.rotation.x=-.08*envelope;extra.resultado='cabeca e orelhas alertas';}
   if(nome==='orientar_orelhas'){ears.E.rotation.x=.29*wave;ears.D.rotation.x=-.24*Math.sin(2*Math.PI*p+.45)*fade;ears.E.rotation.z=.09+.12*envelope;ears.D.rotation.z=-.09-.11*envelope;extra.resultado='orelhas orientadas independentemente';}
   if(nome==='observar_alvo'){extra.orientacao=opcao.alvo!==undefined?pointAt(opcao.alvo,fade):null;if(opcao.alvo===undefined)head.rotation.y=.22*envelope;extra.resultado='olhar limitado para alvo';}
   if(nome==='investigar_objeto'){neck.rotation.x=.10*envelope;head.rotation.x=.19*envelope;extra.resultado='inspecao de objeto externo no apoio';}
   if(nome==='balancar_cauda'){tailJoints.forEach((j,i)=>{j.rotation.y+=.23*Math.sin(2*Math.PI*p-i*.35)*fade*(1-.13*i);j.rotation.x+=.055*envelope;});extra.resultado='cauda escovada em cinco pivôs';}
   if(nome==='deslocar_solo'){
    const progress=smooth(p),travel=dist*int*progress;g.position.set(pos[0]+Math.sin(yaw)*(base+travel),pos[1],pos[2]+Math.cos(yaw)*(base+travel));
    const step=dist*int/(cycles*unit*scale),swing=.25;
    for(const[id,off]of [['HE',0],['FE',.25],['HD',.5],['FD',.75]]){
     const ph=cycles*progress+off,q=ph-Math.floor(ph),offZ=q<swing?(smooth(q/swing)-q)*step:(1-q)*step;
     leg(id,legs[id].home+offZ,q<swing?.083*int*Math.sin(Math.PI*q/swing):0);
    }
    tailJoints.forEach((j,i)=>{j.rotation.y+=.045*Math.sin(2*Math.PI*cycles*progress-i*.25)*envelope;});
    extra.deslocamentoM=travel;extra.resultado='marcha no solo com quatro patas articuladas';
   }
   // A castanha é EXTERNA. Só nas três ações de manipulação, a âncora objeto a acompanha.
   function grasp(level,amount){
    const q=clamp(amount,0,1),height=.09+level*.34, z=.62;
    for(const id of ['FE','FD']){const L=legs[id];leg(id,L.home+(.61-L.home)*q,height*q,L.x+((id==='FE'?-1:1)*.113-L.x)*q);}
    obj.position.set(0,.09+level*.34,.635);
   }
   if(nome==='segurar_objeto'){
    const pre=smooth(p/.31)*int,raise=smooth((p-.31)/.64)*int;grasp(raise,pre);
    extra.objetoSeguro=p>=.31&&int>.95;extra.elevacaoObjetoM=.34*unit*raise*scale;extra.resultado='patas dianteiras aproximam e elevam objeto externo';
   }
   if(nome==='examinar_objeto'){
    grasp(int,int);head.rotation.x=.12*envelope;head.rotation.z=.10*envelope;tailJoints[1].rotation.y+=.08*wave;
    extra.objetoSeguro=int>.95;extra.elevacaoObjetoM=.34*unit*int*scale;extra.resultado='objeto externo elevado entre patas dianteiras';
   }
   if(nome==='devolver_objeto'){
    const level=(1-smooth(p/.72))*int,grip=(1-smooth((p-.72)/.28))*int;grasp(level,grip);
    extra.objetoSeguro=p<.72&&int>.95;extra.elevacaoObjetoM=.34*unit*level*scale;extra.resultado='objeto externo retorna ao apoio antes de soltar';
   }
   if(opcao.alvo!==undefined&&nome!=='observar_alvo')extra.orientacao=pointAt(opcao.alvo,fade);
   g.updateMatrixWorld(true);last={nome,tempoLocalAbsoluto:t,duracao:duration,progresso:p,deslocamentoBaseM:base,...extra};return JSON.parse(JSON.stringify(last));
  }
  function ancorasMundo(){live();g.updateMatrixWorld(true);const out={};for(const[k,v]of Object.entries(ancoras)){const xyz=new T.Vector3();v.getWorldPosition(xyz);out[k]=xyz.toArray();}return out;}
  function descartar(){if(dead)return;dead=true;if(g.parent)g.parent.remove(g);b.release();}
  const result={g,versao:'2.0.0',dimensoes:{alturaReferencialM:.427*scale,larguraReferencialM:.207*scale,comprimentoIncluindoCaudaM:.504*scale},limites,
   juntas:{corpo:torso,pescoco:neck,cabeca:head,orelhas:ears,cauda:tail,segmentosCauda:tailJoints,pernas:Object.fromEntries(Object.entries(legs).map(([id,L])=>[id,{quadril:L.hip,joelho:L.knee,pata:L.foot}]))},
   ancoras,capacidades:[...ACT],duracoes:{...DUR},atuar,olharPara:pointAt,
   restaurarPose(){live();reset();last={nome:'neutro',tempoLocalAbsoluto:0,duracao:0,progresso:0,emApoio:true};g.updateMatrixWorld(true);return true;},ancorasMundo,estado(){live();return JSON.parse(JSON.stringify(last));},descartar};
  reset();return result;
 }
 K[NAME]=Object.freeze({versao:'2.0.0',criar,capacidades:ACT,duracoes:DUR,capacidadeAnimal:'esquilo_voxel_blocado'});
})(window);
