(function () {
  'use strict';
  const PI = Math.PI;
  const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = x => { x=clamp(x); return x*x*(3-2*x); };
  const fract = x => x-Math.floor(x);
  const CY=.43, R=.30, N=18, H=.043, W=.045, D=.070;
  const ids=['gancho','centro','borda','impulso','divisao','deflexao','reacao','sucessao','energia','perdas','resposta'];
  const nominal=[0,5,10,16,21,26,32,38,43,49,55,60];
  let oficina, ator, track, blocos, maquina, cupsRoot, cups=[], incoming=[], curved=[], outgoing=[];
  let mats, ray, E={}, bounds={}, labels={}, arrows={}, cameraPlans={};
  const O={};

  function material(color,metalness=.1,roughness=.43) {
    return new THREE.MeshStandardMaterial({color,metalness,roughness});
  }
  function mesh(parent,geometry,mat,pos=[0,0,0]) {
    const m=new THREE.Mesh(geometry,mat);
    m.position.set(...pos); m.castShadow=true; m.receiveShadow=true;
    parent.add(m); return m;
  }
  function box(parent,size,pos,mat) { return mesh(parent,new THREE.BoxGeometry(...size),mat,pos); }
  function cylinderZ(parent,r,len,pos,mat) {
    const m=mesh(parent,new THREE.CylinderGeometry(r,r,len,32),mat,pos);
    m.rotation.x=PI/2; return m;
  }
  function group(parent,pos=[0,0,0]) {
    const g=new THREE.Group(); g.position.set(...pos); parent.add(g); return g;
  }
  function shell(parent,zc,outer) {
    const vertices=[], indices=[], nu=14,nv=28;
    const extra=outer?.003:0;
    for(let i=0;i<=nu;i++) {
      const a=(i/nu)*PI/2;
      for(let j=0;j<=nv;j++) {
        const b=(j/nv)*2*PI;
        vertices.push(-.015+(D+extra)*Math.cos(a),(H+extra)*Math.sin(a)*Math.cos(b),zc+(W+extra)*Math.sin(a)*Math.sin(b));
      }
    }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) {
      const a=i*(nv+1)+j,b=a+nv+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices); geo.computeVertexNormals();
    return mesh(parent,geo,outer?mats.outer:mats.inner);
  }
  function splitter(parent) {
    const vertices=[-.044,-.035,0,.046,-.035,-.004,.046,-.035,.004,-.044,.035,0,.046,.035,-.004,.046,.035,.004];
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex([0,2,1,3,4,5,0,1,4,0,4,3,1,2,5,1,5,4,2,0,3,2,3,5]);
    geo.computeVertexNormals(); return mesh(parent,geo,mats.amber);
  }
  function bucket(parent,i) {
    const a=i*2*PI/N, g=group(parent,[R*Math.sin(a),R*Math.cos(a),0]);
    g.rotation.z=-a; g.userData.bucketIndex=i;
    [-1,1].forEach(sign => {
      shell(g,sign*W,false); shell(g,sign*W,true);
      const pts=[];
      for(let j=0;j<=40;j++) {
        const q=j/40*2*PI;
        pts.push(V(-.015,H*Math.cos(q),sign*W+W*Math.sin(q)));
      }
      mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.0023,6,false),mats.lip);
    });
    const ridge=splitter(g);
    box(g,[.024,.070,.110],[.058,-.030,0],mats.outer);
    if(i===0) { O.concha=g; O.aresta=ridge; }
    return g;
  }
  function particle(parent,r=.0055) {
    const m=mesh(parent,new THREE.SphereGeometry(r,10,8),mats.water);
    m.castShadow=false; return m;
  }
  function block(id) {
    const list=Array.isArray(blocos)?blocos:Object.values(blocos||{});
    const b=list.find(x=>x&&x.plano===id);
    const i=Math.max(0,ids.indexOf(id));
    const inicio=b&&Number.isFinite(b.inicio)?b.inicio:nominal[i];
    const ate=b&&Number.isFinite(b.ate)?b.ate:nominal[i+1];
    return {plano:id,inicio,ate,dur:ate-inicio};
  }
  function word(id,text,fraction) {
    const b=block(id), t=K.quando(text,b.inicio);
    return Number.isFinite(t)&&t>=b.inicio&&t<b.ate?t:b.inicio+fraction*b.dur;
  }
  function progress(tc,a,b) { return clamp((tc-a)/Math.max(.001,b-a)); }
  function integral(t,d) {
    if(t<=0) return 0;
    if(t>=d) return t-d/2;
    return t*t*t/(d*d)-t*t*t*t/(2*d*d*d);
  }
  function theta(tc) {
    const end=block('divisao').inicio;
    const span=Math.max(.3,end-E.push), ramp=Math.min(1,span*.35);
    const first=-2*PI*integral(Math.min(Math.max(0,tc-E.push),span),ramp)/integral(span,ramp);
    return first-1.65*integral(tc-E.resume,1.2);
  }
  function world(p) { return maquina.localToWorld(V(...p)); }
  function localBox(min,max) {
    const b=new THREE.Box3();
    for(const x of [min[0],max[0]]) for(const y of [min[1],max[1]]) for(const z of [min[2],max[2]]) b.expandByPoint(world([x,y,z]));
    return b;
  }
  function register(name,obj) { K.lugar(obj); K.nomear(name,obj); }

  function montar(timeline) {
    blocos=K.blocos(timeline);
    oficina=K.MPOficinaV1.criar({cores:{azul:0x244c5a,plastico:0xf59e0b},luzPrincipal:3.8,preenchimento:1.6,recorte:1.5});
    oficina.mecanismo.g.visible=false;
    mats={teal:material(0x244c5a,.28,.43),steel:material(0x9eafb6,.76,.29),outer:material(0x637b87,.72,.36),inner:material(0xc0d4db,.68,.26),lip:material(0xe1e8e7,.82,.24),amber:material(0xf59e0b,.45,.34),dark:material(0x26333d,.45,.4),water:material(0x40bde0,.05,.24)};
    mats.inner.side=THREE.DoubleSide; mats.outer.side=THREE.DoubleSide;
    maquina=group(oficina.g,oficina.bancada.apoio);
    O.maquina=maquina;
    O.base=box(maquina,[1.36,.05,.66],[-.10,.025,0],mats.teal);
    O.coletor=group(maquina);
    box(O.coletor,[1.18,.014,.34],[-.14,.057,0],mats.steel);
    [-1,1].forEach(s=>box(O.coletor,[1.18,.045,.014],[-.14,.0865,s*.177],mats.teal));
    box(O.coletor,[.014,.70,.36],[.51,.40,0],mats.teal);
    O.apoios=group(maquina);
    [-.24,.24].forEach(z=>{
      box(O.apoios,[.105,.32,.09],[0,.21,z],mats.teal);
      mesh(O.apoios,new THREE.TorusGeometry(.042,.018,12,36),mats.dark,[0,CY,z]);
      box(O.apoios,[.16,.018,.14],[0,.059,z],mats.steel);
    });
    box(O.apoios,[.045,CY+R-.05,.045],[-.66,(.05+CY+R)/2,-.25],mats.dark);
    O.rotor=group(maquina,[0,CY,0]);
    O.disco=cylinderZ(O.rotor,.245,.027,[0,0,0],mats.steel);
    O.cubo=cylinderZ(O.rotor,.070,.10,[0,0,0],mats.dark);
    cupsRoot=group(O.rotor);
    cups=Array.from({length:N},(_,i)=>bucket(cupsRoot,i));
    O.eixo=group(maquina,[0,CY,0]);
    cylinderZ(O.eixo,.0215,.81,[0,0,.035],mats.steel);
    cylinderZ(O.eixo,.034,.055,[0,0,.3975],mats.dark);
    box(O.eixo,[.010,.018,.045],[.032,0,.3975],mats.amber);
    O.bico=group(maquina,[-.61,CY,0]);
    const nozzle=mesh(O.bico,new THREE.CylinderGeometry(.015,.039,.18,32,1,true),mats.steel);
    nozzle.rotation.z=-PI/2;
    const lip=mesh(O.bico,new THREE.TorusGeometry(.015,.003,10,28),mats.amber,[.09,0,0]);
    lip.rotation.y=PI/2;
    box(O.bico,[.04,.035,.25],[-.05,-.025,-.125],mats.teal);
    box(O.bico,[.065,.06,.055],[-.05,-.025,-.25],mats.amber);
    O.fluxo_entrada=group(maquina); O.fluxo_concha=group(maquina); O.fluxo_saida=group(maquina);
    incoming=Array.from({length:26},()=>particle(O.fluxo_entrada));
    curved=Array.from({length:28},()=>particle(O.fluxo_concha,.005));
    outgoing=Array.from({length:22},()=>particle(O.fluxo_saida,.0048));
    O.gota_entrada=incoming[0]; O.gota_cuba=curved[0]; O.gota_saida=outgoing[0];
    incoming.forEach((m,i)=>m.position.set(-.52+.44*i/26,CY,0));
    curved.forEach((m,i)=>m.position.set(0,CY+R,(i%2?1:-1)*.045));
    outgoing.forEach((m,i)=>m.position.set(-.10,.10+(i/22)*.35,(i%2?1:-1)*.12));
    arrows.water=K.seta(0x3aaed2,.32); arrows.bucket=K.seta(0xf59e0b,.32);
    O.forca_agua=arrows.water.g; O.forca_concha=arrows.bucket.g;
    O.forca_agua.visible=false; O.forca_concha.visible=false;

    const mesa=oficina.bancada.g;
    if(!mesa||!mesa.isObject3D) throw new Error('A bancada deve expor seu grupo 3D real para o apoio seguro.');
    oficina.g.updateMatrixWorld(true);
    const mesaWorld=new THREE.Box3().setFromObject(mesa), mesaLocal=new THREE.Box3();
    for(const x of [mesaWorld.min.x,mesaWorld.max.x]) for(const y of [mesaWorld.min.y,mesaWorld.max.y]) for(const z of [mesaWorld.min.z,mesaWorld.max.z]) mesaLocal.expandByPoint(mesa.worldToLocal(V(x,y,z)));
    const apoioMundo=oficina.g.localToWorld(V(...oficina.bancada.apoio));
    const apoioLocal=mesa.worldToLocal(apoioMundo.clone());
    const surface={object:mesa,area:[mesaLocal.min.x+.04,mesaLocal.min.z+.04,mesaLocal.max.x-.04,mesaLocal.max.z-.04],y:apoioLocal.y};
    K.espacoSeguro.placeOn(maquina,surface,{maxDistance:2});
    ator=K.MPMecanicaManutencaoV1.criar({posicao:[0,0,.62],rotacaoY:-.30,escala:.985,oculos:true,luvas:true,cores:{casaco:0x244c5a,pele:0xb78263}});
    K.scene.add(ator.g);
    K.espacoSeguro.beside(ator.g,mesa,{axis:'x',side:1,gap:.36,maxDistance:3});
    register('personagem',ator.g);
    Object.entries(O).forEach(([name,obj])=>register(name,obj));
    window.CENA.atoresNarrativos={protagonista:ator};
    window.CENA.objetosNarrativos={...O};
    window.CENA.espaco={version:1,pairs:[{id:'ator-bancada',a:ator.g,b:mesa},...['base','apoios','rotor','eixo','bico','coletor'].map(name=>({id:'ator-'+name,a:ator.g,b:O[name]}))],supports:[{id:'base-na-bancada',object:O.base,surface}]};

    E.jet=word('gancho','jato',.08); E.stopped=word('gancho','parada',.57);
    E.lift=word('borda','leva',.17); E.cups=word('borda','conchas',.76);
    E.push=word('impulso','empurra',.27); E.split=word('divisao','divide',.55);
    E.turn=word('deflexao','inverte',.29); E.force=word('reacao','aplica',.41);
    E.reaction=word('reacao','reage',.69); E.resume=word('sucessao','empurrão',.14);
    E.exit=word('perdas','sai',.25); E.answer=word('resposta','atingir',.30);
    const beats=[
      {id:'pergunta',start:word('gancho','jato',.08),duration:Math.min(3.1,block('gancho').dur*.66),action:'curiosidade',intensity:.76,target:O.cubo},
      {id:'mudar_mira',start:E.lift,duration:Math.min(2.4,block('borda').ate-E.lift-.15),action:'apontar',intensity:.76,target:O.bico,targetMode:'direction'},
      {id:'funcionou',start:E.push,duration:Math.min(2.6,block('impulso').ate-E.push-.10),action:'descoberta',intensity:.82,target:O.rotor},
      {id:'responder',start:E.answer,duration:Math.max(.35,Math.min(3.5,block('resposta').ate-E.answer-.05)),action:'explicar',intensity:.78,target:O.rotor}
    ];
    track=K.atuacaoV1.create({actor:ator,beats,idle:{action:'repouso',intensity:0}});
    const actorEnvelope=new THREE.Box3();
    for(const beat of beats) for(const f of [.2,.5,.8]) {
      track.apply(beat.start+beat.duration*f); ator.g.updateMatrixWorld(true);
      actorEnvelope.union(new THREE.Box3().setFromObject(ator.g));
    }
    track.apply(0);
    actorEnvelope.expandByVector(V(.10,.07,.10));
    maquina.updateMatrixWorld(true);
    const waterEnvelope=localBox([-.53,.065,-.19],[.51,.83,.19]);
    bounds.main=K.direcaoVisualV1.frameBounds([maquina,actorEnvelope,waterEnvelope],{padding:[.08,.06,.08]});
    bounds.center=K.direcaoVisualV1.frameBounds([localBox([-.73,CY-.15,-.13],[.14,CY+.15,.13])],{padding:[.035,.035,.035]});
    bounds.cup=K.direcaoVisualV1.frameBounds([localBox([-.13,CY+R-.13,-.14],[.15,CY+R+.13,.14])],{padding:[.025,.025,.025]});
    bounds.run=K.direcaoVisualV1.frameBounds([maquina,waterEnvelope],{padding:[.045,.045,.045]});
    bounds.loss=K.direcaoVisualV1.frameBounds([localBox([-.30,.05,-.20],[.52,.81,.20])],{padding:[.035,.035,.035]});
    labels={};
    ['Não gira','Linha pelo eixo','Montagem didática','Agora gira','Concha isolada','Duas cubas','Fluxo relativo','Forças opostas','Impactos sucessivos','Água → rotação','Saída esquemática','Jato desviado, roda girando'].forEach(text=>labels[text]=K.etiqueta(text,text==='Agora gira'?'verde':'azul'));
    cameraPlans={
      gancho:{shot:'abertura',intent:'manter',reason:'Estabelecer o jato central, o resultado parado e a pergunta.'},
      centro:{shot:'alinhamento',intent:'corte',reason:'O detalhe revela a linha de aplicação passando pelo eixo.'},
      borda:{shot:'montagem',intent:'corte',reason:'Nova configuração didática com mira tangencial e introdução das conchas.'},
      impulso:{shot:'montagem',intent:'continuar',reason:'A mesma composição permite ver a mudança de parado para girando.'},
      divisao:{shot:'cubas',intent:'corte',reason:'Isolar uma concha na mesma escala para revelar as duas cavidades.'},
      deflexao:{shot:'cubas',intent:'aproximar',reason:'A aproximação revela o retorno da água nas curvaturas.'},
      reacao:{shot:'forcas',intent:'corte',reason:'Uma vista elevada separa o par de forças do percurso da água.'},
      sucessao:{shot:'rotacao',intent:'corte',reason:'Voltar do estudo isolado à sucessão de impactos no rotor completo.'},
      energia:{shot:'rotacao',intent:'continuar',reason:'A mudança gradual de lado revela a extensão e a marca do eixo.'},
      perdas:{shot:'saida',intent:'corte',reason:'A água que deixa a máquina precisa de enquadramento próprio.'},
      resposta:{shot:'retorno',intent:'corte',reason:'Retornar à composição reconhecível do gancho e responder com o resultado.'}
    };
    window.CENA.cameraEditing={version:1,plans:cameraPlans,cuts:['centro','borda','divisao','reacao','sucessao','perdas','resposta'].map(id=>({time:block(id).inicio,reason:cameraPlans[id].reason}))};
    window.CENA.actorContinuity={version:1,actors:{protagonista:{mode:'persistent',initialVisible:true}}};
    ray=new THREE.Raycaster();
  }

  function animateWater(tc,study,active) {
    const y=O.bico.position.y;
    let end=V(-.071,CY,0), hit=null;
    if(tc>=E.cups) {
      maquina.updateMatrixWorld(true);
      const origin=world([-.52,y,0]);
      const direction=world([.48,y,0]).sub(origin).normalize();
      ray.set(origin,direction); ray.far=1.04;
      const candidates=cups.filter(g=>g.visible);
      const intersections=ray.intersectObjects(candidates,true);
      hit=intersections.length?intersections[0]:null;
      end=hit?maquina.worldToLocal(hit.point.clone()):V(.50,y,0);
    }
    O.fluxo_entrada.visible=active;
    incoming.forEach((m,i)=>{
      const f=fract((tc-E.jet)*1.8+i/incoming.length);
      m.position.set(-.52+(end.x+.52)*f,y,0);
    });
    const splitOn=study&&active&&tc>=E.split;
    O.fluxo_concha.visible=splitOn;
    curved.forEach((m,i)=>{
      const sign=i%2?1:-1;
      let s=fract((tc-E.split)*.48+Math.floor(i/2)/14);
      if(i===0&&tc>=E.turn&&tc<block('reacao').inicio) s=progress(tc,E.turn,Math.min(block('deflexao').ate,E.turn+2.0));
      const p=V(-.035+.090*Math.sin(PI*s),0,sign*W*(1-Math.cos(PI*s)));
      O.concha.localToWorld(p); maquina.worldToLocal(p); m.position.copy(p);
    });
    O.fluxo_saida.visible=active&&!study;
    outgoing.forEach((m,i)=>{
      const sign=i%2?1:-1;
      let q=fract((tc-E.jet)*.62+Math.floor(i/2)/11);
      if(i===0&&tc>=E.exit&&tc<block('resposta').inicio) q=progress(tc,E.exit,Math.min(block('perdas').ate,E.exit+2.2));
      if(tc<E.cups) {
        m.position.set(-.078-.07*q,CY-(CY-.07)*q*q,sign*.13*q);
      } else {
        const ey=end.y-.045, z0=sign*.115;
        m.position.set(end.x-.025-.07*q,ey-(ey-.065)*q*q,z0+sign*.035*q);
      }
    });
  }
  function label(text,tc,start,y=300) {
    if(tc>=start) labels[text].em({tela:[540,y]},tc-start);
  }
  function frame(box,movement,p,options) {
    K.filmar([box],movement,p,{plano:'medio',espacoCima:.20,espacoBaixo:.28,...options});
    const c=box.getCenter(V());
    const direction=K.camera.position.clone().sub(c).normalize().toArray();
    K.direcaoVisualV1.fitCamera(K.camera,[box],{direction,rect:[.06,.255,.94,.58],fov:38});
  }
  function cameraFor(id,tc,B) {
    if(id==='gancho') frame(bounds.main,'chegando',B.p,{plano:'aberto',lado:-12,altura:18});
    else if(id==='centro') frame(bounds.center,'chegando',B.p,{plano:'perto',lado:-24+8*smooth(B.p),altura:12});
    else if(id==='borda'||id==='impulso') {
      const p=progress(tc,block('borda').inicio,block('impulso').ate);
      frame(bounds.main,'chegando',p,{plano:'aberto',lado:-17+18*smooth(p),altura:19+7*smooth(p)});
    } else if(id==='divisao'||id==='deflexao') {
      const p=progress(tc,block('divisao').inicio,block('deflexao').ate);
      frame(bounds.cup,'chegando',p,{plano:'detalhe',lado:-78+10*smooth(p),altura:22+13*smooth(p)});
    } else if(id==='reacao') frame(bounds.cup,'subindo',B.p,{plano:'perto',lado:-52,altura:47});
    else if(id==='sucessao'||id==='energia') {
      const p=progress(tc,block('sucessao').inicio,block('energia').ate);
      frame(bounds.run,'chegando',p,{plano:'medio',lado:-30+42*smooth(p),altura:28-10*smooth(p)});
    } else if(id==='perdas') frame(bounds.loss,'descendo',B.p,{plano:'perto',lado:24,altura:32});
    else frame(bounds.main,'afastando',B.p,{plano:'aberto',lado:8,altura:20});
  }
  function draw(tc,forced,cover=false) {
    oficina.atualizar(tc);
    K.direcaoVisualV1.applyLights({...oficina.luzes,ambient:K.hemi,renderer:K.renderer},'depth');
    oficina.mecanismo.g.visible=false;
    let B;
    if(forced) {
      B=block(forced); B.t=tc-B.inicio; B.p=progress(tc,B.inicio,B.ate);
    } else {
      B=K.blocoEm(blocos,tc); B={...B,dur:B.ate-B.inicio};
    }
    const id=B.plano==='cartao'?'resposta':B.plano;
    if(!ids.includes(id)) throw new Error('Plano desconhecido: '+id);
    const study=tc>=block('divisao').inicio&&tc<block('sucessao').inicio;
    const hasCups=tc>=E.cups;
    cupsRoot.visible=hasCups;
    cups.forEach((g,i)=>g.visible=!study||i===0);
    const a=theta(tc);
    O.rotor.rotation.set(0,0,a); O.eixo.rotation.set(0,0,a);
    O.bico.position.set(-.61,CY+R*smooth((tc-E.lift)/1.25),0);
    const assembly=tc>=block('borda').inicio&&tc<E.push;
    const active=tc>=E.jet&&!assembly;
    animateWater(tc,study,active);
    O.forca_agua.visible=false; O.forca_concha.visible=false;
    if(id==='reacao') {
      if(tc>=E.force) arrows.water.em(world([.025,CY+R-.095,-.045]).toArray(),[-1,0,0],.13,tc-E.force);
      if(tc>=E.reaction) arrows.bucket.em(world([-.025,CY+R+.095,.045]).toArray(),[1,0,0],.13,tc-E.reaction);
    }
    ator.g.visible=true;
    track.apply(tc);
    cameraFor(id,tc,B);
    if(cover) return;
    if(id==='gancho') label('Não gira',tc,E.stopped);
    if(id==='centro') label('Linha pelo eixo',tc,word('centro','centro',.08));
    if(id==='borda') label('Montagem didática',tc,B.inicio);
    if(id==='impulso') label('Agora gira',tc,word('impulso','girar',.82));
    if(study) label('Concha isolada',tc,block('divisao').inicio);
    if(id==='divisao') label('Duas cubas',tc,E.split,410);
    if(id==='deflexao') label('Fluxo relativo',tc,B.inicio,410);
    if(id==='reacao') label('Forças opostas',tc,E.reaction,410);
    if(id==='sucessao') label('Impactos sucessivos',tc,E.resume);
    if(id==='energia') label('Água → rotação',tc,word('energia','mecânica',.75));
    if(id==='perdas') label('Saída esquemática',tc,E.exit);
    if(id==='resposta') label('Jato desviado, roda girando',tc,E.answer);
  }
  const P={};
  ids.forEach(id=>P[id]=(B,tc)=>draw(tc,id));
  P.cartao=(B,tc)=>draw(tc,'resposta');
  P.capa=()=>draw(E.jet+.55,'gancho',true);
  window.CENA={
    montar,
    cena:(tc,t,plano)=>plano?(P[plano]?P[plano](null,tc):(()=>{throw new Error('Plano desconhecido: '+plano);})()):draw(tc),
    capa:()=>P.capa(),
    atoresNarrativos:{},objetosNarrativos:{},capacidadesNarrativas:{contatoManual:false,fluxo:'esquematico',rotacao:'analitica-prescrita'}
  };
})();