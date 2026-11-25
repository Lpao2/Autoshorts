(function () {
  'use strict';
  const T = window.THREE, K = window.K;
  const V = a => new T.Vector3(...a);
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
  const O = {}, M = {}, labels = {}, bounds = {}, E = {};
  let ambiente, root, atriz, track, blocos, origem;
  const D = { pipeX:-.35, pipeZ:.04, r:.033, slabTop:3.32, tankBottom:3.32,
    waterBottom:3.38, high:4.08, low:3.68, tapX:.65, branchY:1.26,
    outlet:[.65,1.32,.50], cupBase:.84, cupH:.25, cupR:.115, valveY:1.85 };
  const ids = ['gancho','tentativa','percurso','pressao_estatica','altura','nivel_baixo','perdas','gargalo','liberacao','desfecho'];
  const tempos = [4.8,5,6,5.8,6.5,5.6,8,5.2,7,6.1];
  const world = p => p.map((v,i)=>v+origem[i]);
  function mat(c,opacity=1,metalness=.04) {
    return new T.MeshStandardMaterial({color:c,roughness:metalness>.4?.3:.58,
      metalness,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide});
  }
  function mesh(parent,geometry,material,pos=[0,0,0]) {
    const o=new T.Mesh(geometry,material); o.position.set(...pos);
    o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;
  }
  function group(parent,pos=[0,0,0]) {
    const g=new T.Group(); g.position.set(...pos); parent.add(g); return g;
  }
  function box(parent,size,pos,material) { return mesh(parent,new T.BoxGeometry(...size),material,pos); }
  function cylinder(parent,r,h,pos,material) {
    return mesh(parent,new T.CylinderGeometry(r,r,h,32),material,pos);
  }
  function segment(parent,a,b,r,material) {
    const av=V(a),bv=V(b),d=bv.clone().sub(av);
    const o=cylinder(parent,r,d.length(),av.clone().add(bv).multiplyScalar(.5).toArray(),material);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()); return o;
  }
  function pathMesh(parent,points,r,material) {
    const g=group(parent);
    for(let i=1;i<points.length;i++) segment(g,points[i-1],points[i],r,material);
    points.slice(1,-1).forEach(p=>mesh(g,new T.SphereGeometry(r,16,12),material,p));
    return g;
  }
  function makeMarkers(points,n,r) {
    const g=group(root), lengths=[0]; let total=0;
    for(let i=1;i<points.length;i++){total+=V(points[i]).distanceTo(V(points[i-1]));lengths.push(total);}
    const markers=[];
    for(let i=0;i<n;i++) markers.push(mesh(g,new T.SphereGeometry(r,12,8),M.marker));
    const sample=f=>{
      const s=clamp(f)*total; let j=1;
      while(j<lengths.length-1 && lengths[j]<s)j++;
      return V(points[j-1]).lerp(V(points[j]),(s-lengths[j-1])/(lengths[j]-lengths[j-1]));
    };
    markers.forEach((m,i)=>m.position.copy(sample(i/(n-1))));
    return {g,markers,sample};
  }
  function block(id) {
    const found=blocos.find(b=>b.plano===id); if(found)return found;
    const i=ids.indexOf(id); let inicio=0;
    for(let j=0;j<i;j++)inicio+=tempos[j];
    return {plano:id,inicio,ate:inicio+tempos[i]};
  }
  function when(id,word,frac) {
    const b=block(id),q=K.quando(word,b.inicio);
    return Number.isFinite(q)&&q>=b.inicio&&q<b.ate?q:b.inicio+(b.ate-b.inicio)*frac;
  }
  const ramp=(t,start,dur=.8)=>smooth((t-start)/dur);
  function reg(name,obj) { O[name]=obj; K.lugar(obj); K.nomear(name,obj); }
  function label(name,text,color='azul') { labels[name]=K.etiqueta(text,color); }
  function showLabel(name,tc,start,slot=0) {
    labels[name].em({tela:[540,220+slot*96]},tc-start);
  }
  function makePressureArrow(parent,x,sign) {
    const g=group(parent,[x,1.43,.12]);
    const shaft=cylinder(g,.009,.075,[sign*.0375,0,0],M.pressure); shaft.rotation.z=Math.PI/2;
    const head=mesh(g,new T.ConeGeometry(.025,.045,16),M.pressure,[sign*.093,0,0]);
    head.rotation.z=-sign*Math.PI/2; return g;
  }
  function montar(timeline) {
    blocos=K.blocos(timeline);
    ambiente=K.cenario('casa'); origem=[...ambiente.centro];
    root=new T.Group();root.position.set(...origem);K.scene.add(root);
    M.wall=mat('#e9decf');M.edge=mat('#703010');M.slab=mat('#a8a39a');
    M.tile=mat('#f6f0e6');M.chrome=mat('#abb8bd',1,.8);M.brass=mat('#a98240',1,.62);
    M.pipe=mat('#596e79');M.tank=mat('#234a5d');M.tankFront=mat('#234a5d');
    M.water=mat('#249dcc',.64);M.marker=mat('#a0e4ed');M.jet=mat('#46b9da',.86);
    M.glass=mat('#d4edf0',.22);M.measure=mat('#703010');M.pressure=mat('#cb8335');
    M.valveFront=mat('#b6985f');
    const wall=group(root);box(wall,[2.3,3.2,.16],[0,1.6,-.15],M.wall);
    box(wall,[.08,3.2,.02],[-1.11,1.6,-.055],M.edge);
    O.parede=wall;
    O.laje=box(root,[2.3,.12,1.35],[0,D.slabTop-.06,-.1],M.slab);
    O.parede_corte=box(root,[.72,2.82,.045],[D.pipeX,1.81,.105],M.tile);
    const tank=group(root,[D.pipeX,D.tankBottom,D.pipeZ]);O.caixa=tank;
    cylinder(tank,.61,.06,[0,.03,0],M.tank);
    mesh(tank,new T.CylinderGeometry(.61,.61,.84,48,1,true,Math.PI/2,Math.PI),M.tank,[0,.48,0]);
    const front=mesh(tank,new T.CylinderGeometry(.61,.61,.84,48,1,true,-Math.PI/2,Math.PI),M.tankFront,[0,.48,0]);
    O.frente_caixa=front;
    const rim=mesh(tank,new T.TorusGeometry(.61,.024,8,48),M.tank,[0,.9,0]);rim.rotation.x=Math.PI/2;
    O.nivel=cylinder(root,.565,1,[D.pipeX,D.waterBottom+.35,D.pipeZ],M.water);
    O.coluna=pathMesh(root,[[D.pipeX,D.waterBottom,D.pipeZ],[D.pipeX,D.branchY,D.pipeZ]],D.r,M.pipe);
    O.ramal=pathMesh(root,[[D.pipeX,D.branchY,D.pipeZ],[D.tapX,D.branchY,D.pipeZ],[D.tapX,D.branchY,.10]],D.r,M.pipe);
    O.torneira=pathMesh(root,[[D.tapX,D.branchY,.10],[D.tapX,1.42,.10],[D.tapX,1.42,.50],D.outlet],D.r,M.chrome);
    O.comando=group(root,[D.tapX,1.43,.10]);
    cylinder(O.comando,.047,.035,[0,.0175,0],M.chrome);
    box(O.comando,[.16,.025,.035],[.05,.045,0],M.chrome);
    const valve=group(root,[D.pipeX,D.valveY,D.pipeZ]);O.registro=valve;
    box(valve,[.13,.13,.045],[0,0,-.05],M.brass);
    box(valve,[.025,.13,.14],[-.065,0,0],M.brass);
    box(valve,[.025,.13,.14],[.065,0,0],M.brass);
    O.frente_registro=box(valve,[.155,.13,.018],[0,0,.075],M.valveFront);
    O.obturador=group(root,[D.pipeX+.008,D.valveY,D.pipeZ]);
    box(O.obturador,[D.r*2,.012,D.r*2],[0,0,0],M.brass);
    const stem=segment(O.obturador,[0,0,0],[.22,0,0],.009,M.chrome);
    O.volante=group(O.obturador,[.22,0,0]);
    const wheel=mesh(O.volante,new T.TorusGeometry(.055,.009,8,32),M.edge);wheel.rotation.y=Math.PI/2;
    segment(O.volante,[0,-.055,0],[0,.055,0],.006,M.edge);
    segment(O.volante,[0,0,-.055],[0,0,.055],.006,M.edge);
    const sink=group(root);O.pia=sink;
    box(sink,[.8,.04,.7],[.65,.82,.55],M.tile);
    box(sink,[.8,.13,.045],[.65,.905,.22],M.tile);
    box(sink,[.045,.13,.7],[.2725,.905,.55],M.tile);
    box(sink,[.045,.13,.7],[1.0275,.905,.55],M.tile);
    box(sink,[.8,.06,.045],[.65,.87,.8775],M.tile);
    box(sink,[.12,.80,.12],[.36,.4,.30],M.edge);
    box(sink,[.12,.80,.12],[.94,.4,.30],M.edge);
    O.copo=group(root,[D.tapX,D.cupBase,D.outlet[2]]);
    mesh(O.copo,new T.CylinderGeometry(D.cupR,D.cupR,D.cupH,32,1,true),M.glass,[0,D.cupH/2,0]);
    cylinder(O.copo,D.cupR,.008,[0,.004,0],M.glass);
    O.agua_copo=cylinder(root,D.cupR-.008,1,[D.tapX,D.cupBase+.01,D.outlet[2]],M.water);
    O.jato=group(root,D.outlet);
    cylinder(O.jato,1,1,[0,-.5,0],M.jet);
    O.fluxo_percurso_ctl=makeMarkers([[D.pipeX,D.waterBottom-.04,D.pipeZ],[D.pipeX,D.branchY,D.pipeZ],[D.tapX,D.branchY,D.pipeZ],[D.tapX,D.branchY,.10]],18,.013);
    O.fluxo_percurso=O.fluxo_percurso_ctl.g;
    O.fluxo_local_ctl=makeMarkers([[D.pipeX,2.08,D.pipeZ],[D.pipeX,1.62,D.pipeZ]],7,.012);
    O.fluxo_local=O.fluxo_local_ctl.g;
    O.desnivel=group(root,[1.25,D.outlet[1],.14]);
    cylinder(O.desnivel,.009,1,[0,.5,0],M.measure);
    box(O.desnivel,[.14,.007,.018],[0,0,0],M.measure);
    box(O.desnivel,[.14,.007,.018],[0,1,0],M.measure);
    O.pressao=group(root);
    makePressureArrow(O.pressao,D.pipeX,-1);makePressureArrow(O.pressao,D.pipeX,1);
    atriz=K.MPApresentadoraCuriosaV1.criar({posicao:world([-1.85,0,.85]),rotacaoY:.12,escala:1,
      cores:{casaco:0x703010,camisa:0xf2d5a2}});
    K.scene.add(atriz.g);
    K.espacoSeguro.beside(atriz.g,wall,{axis:'x',side:-1,gap:.35,maxDistance:3});
    const cupSurface={object:sink,area:[.30,.30,1.0,.82],y:D.cupBase};
    K.espacoSeguro.placeOn(O.copo,cupSurface,{maxDistance:2});
    const tankSurface={object:O.laje,area:[-1.15,-.675,1.15,.675],y:.06};
    K.espacoSeguro.placeOn(tank,tankSurface,{maxDistance:2});
    root.updateMatrixWorld(true);atriz.g.updateMatrixWorld(true);
    window.CENA.espaco={version:1,pairs:[
      {id:'atriz-parede',a:atriz.g,b:wall},{id:'atriz-pia',a:atriz.g,b:sink},
      {id:'atriz-laje',a:atriz.g,b:O.laje},{id:'atriz-caixa',a:atriz.g,b:tank}],
      supports:[{id:'copo-na-pia',object:O.copo,surface:cupSurface},{id:'caixa-na-laje',object:tank,surface:tankSurface}]};
    const actorNear=new T.Box3().setFromObject(atriz.g).expandByScalar(.65);
    Object.entries(ambiente.objetos||{}).forEach(([id,value])=>{
      const obj=value&&value.g?value.g:value;
      if(!obj||!obj.isObject3D||obj===ambiente.grupo)return;
      const b=new T.Box3().setFromObject(obj),size=b.getSize(new T.Vector3());
      if(!b.isEmpty()&&size.y>.15&&actorNear.intersectsBox(b))window.CENA.espaco.pairs.push({id:'atriz-nativo-'+id,a:atriz.g,b:obj});
    });
    const names=['parede','parede_corte','laje','caixa','nivel','coluna','ramal','torneira','comando','registro','obturador','volante','pia','copo','agua_copo','jato','fluxo_percurso','fluxo_local','desnivel','pressao'];
    names.forEach(n=>reg(n,O[n]));reg('personagem',atriz.g);
    window.CENA.atoresNarrativos={protagonista:atriz};
    window.CENA.objetosNarrativos=Object.fromEntries(names.map(n=>[n,O[n]]));
    window.CENA.objetosNarrativos.personagem=atriz.g;
    window.CENA.cameraObstacles=[wall,sink,O.laje,tank];
    E.fio=when('gancho','fiozinho',.58);E.gira=when('tentativa','gira',.12);
    E.corte=when('percurso','parede',.20);E.caixa=when('percurso','caixa',.54);
    E.fecha=when('pressao_estatica','fechada',.48);E.pressao=when('pressao_estatica','pressão',.64);
    E.altura=when('altura','desnível',.24);E.baixa=when('nivel_baixo','baixa',.20);
    E.retorno=when('perdas','inicial',.13);E.abre=when('perdas','abrir',.40);
    E.estreita=when('perdas','estreita',.86);E.registro=when('gargalo','registro',.16);
    E.libera=when('liberacao','liberamos',.15);E.passa=when('liberacao','passa',.43);
    E.enche=when('desfecho','enche',.22);
    label('pouca','Pouca água','laranja');label('aberta','Já está aberta');
    label('corte','Corte didático');label('gravidade','Por gravidade');
    label('estatica','Pressão sem fluxo');label('altura','Desnível vertical');
    label('comparacao','Comparação');label('menor','Menor desnível');
    label('inicial','Caso inicial');label('estreita','Passagem estreita','laranja');
    label('registro','Registro','laranja');label('mesmo','Mesmo nível');
    label('vazao','Mais vazão','verde');label('enche','Agora enche','verde');
    const beat=(id,plano,start,action,target,intensity=.77)=>{
      const b=block(plano);return {id,start,duration:Math.max(.35,Math.min(2.8,b.ate-start-.12)),action,intensity,target,
        ...(action==='apontar'?{targetMode:'direction'}:{})};
    };
    track=K.atuacaoV1.create({actor:atriz,beats:[
      {...beat('curiosa','gancho',block('gancho').inicio+.08,'curiosidade',O.jato),duration:Math.min(2.1,Math.max(.35,E.fio-block('gancho').inicio-.2))},
      beat('nota_fio','gancho',E.fio,'duvida',O.jato),
      beat('indica_comando','tentativa',E.gira,'apontar',O.comando),
      beat('origem_agua','percurso',E.caixa,'apontar',O.caixa),
      beat('explica_pressao','pressao_estatica',E.pressao,'explicar',O.ramal),
      beat('indica_altura','altura',E.altura,'apontar',O.nivel),
      beat('acompanha_nivel','nivel_baixo',E.baixa,'curiosidade',O.nivel),
      beat('acha_restricao','perdas',E.estreita,'descoberta',O.registro,.82),
      beat('mostra_registro','gargalo',E.registro,'apontar',O.registro),
      beat('explica_vazao','liberacao',E.passa,'explicar',O.jato),
      beat('resultado','desfecho',E.enche,'descoberta',O.copo,.81)
    ],idle:{action:'repouso',intensity:0}});
    // Capture envelopes once, including all planned endpoints and gesture margins.
    const actorBox=K.direcaoVisualV1.frameBounds([atriz.g],{padding:[.40,.13,.30]});
    const range=(a,b)=>new T.Box3(V(world(a)),V(world(b)));
    const cupBox=range([.50,.84,.35],[.80,1.10,.65]);
    const jetBox=range([.62,.85,.47],[.68,1.32,.53]);
    const levelBox=range([-.92,D.waterBottom,-.53],[.22,D.high,.61]);
    const heightBox=range([1.16,D.outlet[1],.10],[1.34,D.high,.18]);
    const envelope=(objects)=>K.direcaoVisualV1.frameBounds(objects,{padding:[.12,.10,.12]});
    bounds.gancho=envelope([O.torneira,O.comando,cupBox,jetBox,actorBox]);
    bounds.tentativa=envelope([O.torneira,O.comando,jetBox,actorBox]);
    bounds.percurso=envelope([O.caixa,O.coluna,O.ramal,O.fluxo_percurso,actorBox]);
    bounds.pressao_estatica=envelope([O.ramal,O.torneira,O.pressao]);
    bounds.altura=envelope([levelBox,O.torneira,heightBox]);
    bounds.nivel_baixo=envelope([levelBox,O.torneira,heightBox]);
    bounds.perdas=envelope([levelBox,O.registro,O.fluxo_local,jetBox]);
    bounds.gargalo=envelope([O.registro,O.obturador,O.fluxo_local]);
    bounds.liberacao=envelope([O.registro,O.obturador,O.torneira,O.fluxo_local,jetBox]);
    bounds.desfecho=envelope([O.torneira,cupBox,jetBox,actorBox]);
    const intents={gancho:'continuar',tentativa:'aproximar',percurso:'continuar',pressao_estatica:'aproximar',altura:'continuar',nivel_baixo:'continuar',perdas:'continuar',gargalo:'manter',liberacao:'continuar',desfecho:'continuar'};
    const reasons={gancho:'Mostrar o fio de água junto à reação da moradora.',tentativa:'Relacionar o giro do comando à pequena mudança no jato.',percurso:'Conectar a pia ao reservatório sem atravessar a parede.',pressao_estatica:'Observar o fechamento e a pressão sem escoamento.',altura:'Mostrar simultaneamente a superfície e o ponto de consumo.',nivel_baixo:'Comparar os extremos do nível com a mesma escala.',perdas:'Voltar ao caso inicial e localizar a restrição no percurso.',gargalo:'Dar tempo para enxergar a gaveta e o vão estreito.',liberacao:'Conectar a retirada da gaveta ao aumento do jato.',desfecho:'Retornar à pia e à apresentadora para mostrar o resultado.'};
    window.CENA.cameraEditing={version:1,plans:Object.fromEntries(ids.map(id=>[id,{shot:id,intent:intents[id],reason:reasons[id]}])),cuts:[]};
  }
  function moveMarkers(ctl,tc,start,speed,visible) {
    ctl.g.visible=visible;
    ctl.markers.forEach((p,i)=>{
      const u=((Math.max(0,tc-start)*speed+i/ctl.markers.length)%1+1)%1;
      p.position.copy(ctl.sample(u));
    });
  }
  function applyState(tc,id) {
    const reveal=ramp(tc,E.corte,1.1);
    O.parede_corte.scale.set(Math.max(.0001,1-reveal),1,1);
    O.parede_corte.visible=reveal<.999;
    M.tankFront.opacity=1-reveal;M.tankFront.transparent=true;M.tankFront.depthWrite=false;
    O.frente_caixa.visible=reveal<.999;
    M.pipe.opacity=1-.78*reveal;M.pipe.transparent=true;M.pipe.depthWrite=false;
    const lower=ramp(tc,E.baixa,1.3),restore=ramp(tc,E.retorno,.95);
    const surface=D.high-(D.high-D.low)*lower*(1-restore);
    const waterH=surface-D.waterBottom;
    O.nivel.scale.set(1,waterH,1);O.nivel.position.set(D.pipeX,D.waterBottom+waterH/2,D.pipeZ);
    const more=ramp(tc,E.gira,.7),closed=ramp(tc,E.fecha,.65),reopened=ramp(tc,E.abre,.7);
    const opening=(.88+.12*more)*(1-closed+closed*reopened);
    O.comando.rotation.y=-opening*Math.PI*.5;
    const gate=ramp(tc,E.libera,1.2);
    O.obturador.position.set(D.pipeX+.008+.073*gate,D.valveY,D.pipeZ);
    O.volante.rotation.x=gate*Math.PI*2;
    const cutValve=ramp(tc,E.estreita,.8);
    M.valveFront.opacity=1-.88*cutValve;M.valveFront.transparent=true;M.valveFront.depthWrite=false;
    O.frente_registro.visible=cutValve<.999;
    const first=ramp(tc,E.fio,.55),strong=ramp(tc,Math.max(E.passa,E.libera+.9),1.0);
    const stream=first*(1-closed+closed*reopened);
    const radius=(.0085+.001*more+.009*strong)*stream;
    // Accumulation is an illustrative volume history, rebuilt from absolute time.
    const weak1=clamp((tc-E.fio)/Math.max(.1,E.fecha-E.fio));
    const weak2=clamp((tc-E.abre)/Math.max(.1,E.libera-E.abre));
    const filled=clamp((tc-E.enche)/Math.max(.1,block('desfecho').ate-E.enche-.25));
    const cupH=.012+.020*weak1+.012*weak2+.035*strong+.145*filled;
    O.agua_copo.scale.set(1,cupH,1);
    O.agua_copo.position.set(D.tapX,D.cupBase+.008+cupH/2,D.outlet[2]);
    O.jato.position.set(...D.outlet);
    O.jato.scale.set(Math.max(.00001,radius),Math.max(.00001,(D.outlet[1]-D.cupBase-.008-cupH)*stream),Math.max(.00001,radius));
    O.jato.visible=stream>.002;
    O.desnivel.scale.set(1,Math.max(.001,(surface-D.outlet[1])*ramp(tc,E.altura,.9)),1);
    O.desnivel.visible=['altura','nivel_baixo'].includes(id);
    const pa=ramp(tc,E.pressao,.6);O.pressao.scale.set(pa,pa,pa);
    O.pressao.visible=id==='pressao_estatica'&&pa>.001;
    moveMarkers(O.fluxo_percurso_ctl,tc,E.corte,.085,id==='percurso'&&reveal>.1);
    moveMarkers(O.fluxo_local_ctl,tc,E.abre,.18+.28*gate,['perdas','gargalo','liberacao'].includes(id)&&tc>=E.abre);
    // Local markers pass through the free edge of the nearly inserted gate.
    O.fluxo_local_ctl.markers.forEach(p=>{p.position.x=D.pipeX-.027+.027*gate;});
    atriz.g.visible=true;track.apply(tc);
  }
  const direction={gancho:[.12,.12,1],tentativa:[-.10,.16,1],percurso:[.10,.17,1],pressao_estatica:[.12,.15,1],altura:[.06,.12,1],nivel_baixo:[.10,.22,1],perdas:[.08,.13,1],gargalo:[.13,.12,1],liberacao:[.08,.13,1],desfecho:[.12,.12,1]};
  function camera(id) {
    K.direcaoVisualV1.fitCamera(K.camera,[bounds[id]],{direction:direction[id],rect:[.06,.22,.94,.58],fov:38});
  }
  const P={
    gancho(B,tc){showLabel('pouca',tc,E.fio);camera('gancho');},
    tentativa(B,tc){showLabel('aberta',tc,E.gira+.5);camera('tentativa');},
    percurso(B,tc){showLabel('corte',tc,E.corte);showLabel('gravidade',tc,E.caixa,1);camera('percurso');},
    pressao_estatica(B,tc){showLabel('estatica',tc,E.pressao);camera('pressao_estatica');},
    altura(B,tc){showLabel('altura',tc,E.altura);camera('altura');},
    nivel_baixo(B,tc){showLabel('comparacao',tc,B.inicio);showLabel('menor',tc,E.baixa,1);camera('nivel_baixo');},
    perdas(B,tc){if(tc<E.estreita)showLabel('inicial',tc,E.retorno);else showLabel('estreita',tc,E.estreita);camera('perdas');},
    gargalo(B,tc){showLabel('registro',tc,E.registro);camera('gargalo');},
    liberacao(B,tc){showLabel('mesmo',tc,E.libera);showLabel('vazao',tc,E.passa,1);camera('liberacao');},
    desfecho(B,tc){showLabel('enche',tc,E.enche);camera('desfecho');},
    cartao(B,tc){camera('desfecho');},
    capa(){camera('gancho');}
  };
  function cena(tc,t,plano) {
    let B=plano?{plano,inicio:0,ate:2,p:.5,t:1}:K.blocoEm(blocos,tc);
    if(!B)B={plano:'desfecho',inicio:block('desfecho').inicio,ate:block('desfecho').ate,p:1,t:6};
    const id=B.plano==='cartao'?'desfecho':B.plano==='capa'?'gancho':B.plano;
    if(!P[B.plano])throw new Error('Plano desconhecido: '+B.plano);
    applyState(tc,id);P[B.plano](B,tc);
  }
  window.CENA={montar,cena,capa:()=>{
    applyState(E.fio+.7,'gancho');atriz.atuar('curiosidade',1,{duracao:2.4,intensidade:.8,alvo:world(D.outlet)});P.capa();
  }};
})();