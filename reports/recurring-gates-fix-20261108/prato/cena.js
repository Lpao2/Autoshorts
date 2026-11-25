(function () {
  'use strict';
  const IDS=['gancho','passagem','mistura','tela','passa','maior','retorno','limites','composicao','desfecho'];
  const DUR=[6,6.2,6.8,6.2,6,6.4,6.6,7.3,7.2,7.3];
  const C={W:1.12,D:.80,T:.035,B:.03,Y:1.35,H:.58,Rf:.026,Rg:.075,slide:1.35};
  let linha,ator,track,blocos,modelo,base,fixture,tela,tabuleiro,finos,grossos,queda,retido,teste,par,coletores,copoFino,copoTeste,copoRet;
  let barrasX=[],barrasZ=[],pecasFinas=[],pecasRetidas=[],pecasTeste=[],pecasPar=[];
  let O={},bounds={},labels={},E={},origem=new THREE.Vector3();
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const mix=(a,b,p)=>a+(b-a)*p;
  const fallback=[];
  let cursor=0;
  IDS.forEach((id,i)=>{fallback.push({plano:id,inicio:cursor,ate:cursor+DUR[i]});cursor+=DUR[i];});
  function block(id){return (blocos||[]).find(b=>b.plano===id)||fallback.find(b=>b.plano===id);}
  function at(id,word,f){const b=block(id);const q=K.quando(word,b.inicio);return Number.isFinite(q)&&q>=b.inicio&&q<b.ate?q:b.inicio+(b.ate-b.inicio)*f;}
  function ramp(t,start,dur){return smooth((t-start)/Math.max(.2,dur));}
  function material(color,metalness,roughness){return new THREE.MeshStandardMaterial({color,metalness:metalness||0,roughness:roughness===undefined?.52:roughness});}
  function box(parent,w,h,d,x,y,z,mat){const m=K.malha(new THREE.BoxGeometry(w,h,d),mat,true);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}
  function group(parent){const g=new THREE.Group();parent.add(g);return g;}
  function grain(parent,r,mat){const m=K.malha(new THREE.SphereGeometry(r,20,12),mat,true);m.receiveShadow=true;parent.add(m);return m;}
  function cup(parent,w,d,mat){const g=group(parent);const h=.22,t=.025;box(g,w,t,d,0,t/2,0,mat);box(g,t,h,d,-w/2+t/2,h/2,0,mat);box(g,t,h,d,w/2-t/2,h/2,0,mat);box(g,w,h,t,0,h/2,-d/2+t/2,mat);box(g,w,h,t,0,h/2,d/2-t/2,mat);return g;}
  function beam(parent,a,b,w,d,mat){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b);const mesh=box(parent,w,av.distanceTo(bv),d,0,0,0,mat);mesh.position.copy(av).add(bv).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());return mesh;}
  function planObjects(id){
    const sets={gancho:[finos,grossos,tabuleiro,ator.g],passagem:[linha.moinho.g],mistura:[finos,grossos,tabuleiro],tela:[tela,tabuleiro,finos,grossos,ator.g],passa:[tela,finos,grossos,copoFino],maior:[tela,teste,copoFino,copoTeste],retorno:[tela,coletores,retido,ator.g],limites:[linha.moinho.g,tela,ator.g],composicao:[par,tela,copoFino],desfecho:[coletores,retido,ator.g]};
    return sets[id];
  }
  function montar(timeline){
    linha=K.MPMoagemPanificacaoV1.criar({posicao:[0,0,0],escala:1,luzPrincipal:2.6,preenchimento:1.15,recorte:.85,cores:{motor:0x2b6977,acento:0xf09010}});
    blocos=K.blocos(timeline);
    linha.atualizar(0);
    linha.transferencias.linha.g.visible=false;
    linha.g.updateMatrixWorld(true);
    const mb=new THREE.Box3().setFromObject(linha.moinho.g);
    origem.set((mb.min.x+mb.max.x)/2,0,mb.max.z+1.12);
    modelo=new THREE.Group();modelo.position.copy(origem);K.scene.add(modelo);
    const inox=material(0xb9c8cd,.68,.33),escuro=material(0x28444d,.40,.44),laranja=material(0xf09010,.25,.40),claro=material(0xf2e4c8,0,.85),castanho=material(0xaa784b,0,.83);
    base=group(modelo);
    box(base,4.4,.10,1.7,0,.53,.25,inox);
    [-1.94,1.94].forEach(x=>[-.39,.88].forEach(z=>{box(base,.12,.48,.12,x,.24,z,escuro);box(base,.23,.035,.23,x,.0175,z,escuro);}));
    fixture=group(modelo);
    const bottom=C.Y-C.T/2,railH=.05,postTop=bottom-railH,postH=postTop-C.H;
    [-.70,.70].forEach(x=>[-.425,.425].forEach(z=>box(fixture,.07,postH,.07,x,C.H+postH/2,z,escuro)));
    [-.425,.425].forEach(z=>box(fixture,C.W+C.slide+.18,railH,.07,C.slide/2,bottom-railH/2,z,inox));
    [-.57,.57].forEach(x=>box(fixture,.055,1.88-C.Y,.055,x,(1.88+C.Y)/2,-.49,inox));
    box(fixture,1.22,.055,.08,0,1.8525,-.49,inox);
    tela=group(modelo);tela.position.set(C.slide,C.Y,0);
    for(let i=0;i<=7;i++)barrasX.push(box(tela,C.B,C.T,C.D,-C.W/2+i*C.W/7,0,0,inox));
    for(let i=0;i<=5;i++)barrasZ.push(box(tela,C.W,C.T,C.B,0,0,-C.D/2+i*C.D/5,inox));
    [-1,1].forEach(s=>{box(tela,.055,.085,C.D+.11,s*(C.W/2+.0275),.025,0,laranja);box(tela,C.W,.085,.055,0,.025,s*(C.D/2+.0275),laranja);});
    tabuleiro=group(modelo);tabuleiro.position.set(0,1.88,-.05);
    box(tabuleiro,1.10,.035,.44,0,0,-.22,inox);
    [-.535,.535].forEach(x=>box(tabuleiro,.03,.12,.44,x,.045,-.22,inox));
    box(tabuleiro,1.10,.12,.03,0,.045,-.425,inox);
    coletores=group(modelo);
    copoFino=cup(coletores,C.W,C.D,escuro);copoFino.position.set(0,C.H,0);
    copoTeste=cup(coletores,C.W,C.D,inox);copoTeste.position.set(1.45,C.H,0);
    copoRet=cup(coletores,.58,.46,laranja);copoRet.position.set(-1.20,C.H,.73);
    const surface={object:base,area:[-2.2,-.60,2.2,1.10],y:C.H};
    [copoFino,copoTeste,copoRet].forEach(g=>K.espacoSeguro.placeOn(g,surface,{maxDistance:2}));
    const ca=[-.56,1.255,.10],cb=[-1.20,.80,.73];
    beam(fixture,ca,cb,.38,.035,inox);
    beam(fixture,[ca[0],ca[1]+.05,ca[2]-.18],[cb[0],cb[1]+.05,cb[2]-.18],.04,.065,escuro);
    beam(fixture,[ca[0],ca[1]+.05,ca[2]+.18],[cb[0],cb[1]+.05,cb[2]+.18],.04,.065,escuro);
    finos=group(modelo);queda=group(finos);par=group(finos);
    grossos=group(modelo);retido=group(grossos);teste=group(grossos);
    for(let i=0;i<12;i++){
      const m=grain(queda,C.Rf,claro);
      pecasFinas.push({m,srcX:-.42+(i%6)*.168,srcZ:-.35+Math.floor(i/6)*.13,x:-C.W/2+C.W/14+(i%7)*C.W/7,z:-C.D/2+C.D/10+Math.floor(i/7)*C.D/5});
    }
    [-.448,-.224,.224,.448].forEach((x,i)=>{const m=grain(retido,C.Rg,castanho);pecasRetidas.push({m,srcX:-.30+i*.20,srcZ:-.20,x,z:i%2?.1:-.1});});
    [-.224,.224].forEach((x,i)=>{const m=grain(teste,C.Rg,castanho);pecasTeste.push({m,srcX:-.14+i*.28,srcZ:-.38,x,z:-.1});});
    [-.08,.08].forEach((x,i)=>{const m=grain(par,C.Rf,i?castanho:claro);m.position.set(x,0,.1);pecasPar.push(m);});
    ator=K.MPTecnicoAlimentosV1.criar({posicao:[origem.x-2.9,0,origem.z+.65],rotacaoY:.35,escala:1,touca:true,mascara:false,oculos:true,luvas:true,tablet:false,cores:{casaco:0xdce9e7,pele:0x936950}});
    K.scene.add(ator.g);
    K.espacoSeguro.beside(ator.g,base,{axis:'x',side:-1,gap:.25,maxDistance:3});
    K.lugar(ator.g);K.nomear('personagem',ator.g);
    O={moinho:linha.moinho.g,amostra:tabuleiro,tela,abertura:barrasX[2],finos,queda_fina:queda,grossos,teste,retido,composicao:par,recipientes:coletores,personagem:ator.g};
    Object.entries(O).forEach(([name,g])=>K.nomear(name,g));
    [tela,tabuleiro,queda,retido,teste,par,copoFino,copoTeste,copoRet].forEach(g=>K.lugar(g));
    E.curioso=at('gancho','pedaços',.48);
    E.moer=at('passagem','puxam',.38);
    E.tela=at('tela','tela',.48);
    E.movimento=at('passa','movimento',.15);
    E.cair=at('passa','caem',.60);
    E.maior=at('maior','maiores',.30);
    E.volta=at('retorno','Voltando',.03);
    E.entendeu=at('retorno','continua',.43);
    E.composicao=at('composicao','parecidos',.47);
    E.destino=at('desfecho','separados',.32);
    const endGesture=(id,start,max)=>Math.max(.35,Math.min(max,block(id).ate-start-.05));
    track=K.atuacaoV1.create({actor:ator,beats:[
      {id:'nota_pedacos',start:E.curioso,duration:endGesture('gancho',E.curioso,3.5),action:'curiosidade',intensity:.78,target:tabuleiro},
      {id:'indica_tela',start:E.tela,duration:endGesture('tela',E.tela,4.0),action:'apontar',intensity:.78,target:tela,targetMode:'direction'},
      {id:'preserva_fino',start:E.entendeu,duration:endGesture('retorno',E.entendeu,3.4),action:'descoberta',intensity:.82,target:copoFino},
      {id:'destino_grosso',start:E.destino,duration:endGesture('desfecho',E.destino,6),action:'apontar',intensity:.78,target:copoRet,targetMode:'direction'}
    ],idle:{action:'repouso',intensity:0}});
    const textos={passagem:'Moagem',mistura:'Fino + grosso',tela:'Modelo ampliado',passa:'Passa / retém',maior:'Outra abertura',retorno:'Frações separadas',limites:'Esquema ampliado',composicao:'Tamanho ≠ composição',desfecho:'Fino separado'};
    Object.entries(textos).forEach(([id,txt])=>{labels[id]=K.etiqueta(txt,id==='desfecho'?'verde':'azul');});
    window.CENA.atoresNarrativos={protagonista:ator};
    window.CENA.objetosNarrativos={...O};
    window.CENA.capacidadesNarrativas={protagonista:ator.capacidades};
    const obstacles=[linha.moinho.g,linha.misturador.g,linha.esteira.g,linha.forno.g,base,fixture,tabuleiro,tela,copoFino,copoTeste,copoRet];
    window.CENA.espaco={version:1,pairs:obstacles.map((g,i)=>({id:'tecnico-solido-'+i,a:ator.g,b:g})),supports:[
      {id:'coletor-fino-apoiado',object:copoFino,surface},
      {id:'coletor-teste-apoiado',object:copoTeste,surface},
      {id:'coletor-retido-apoiado',object:copoRet,surface}
    ]};
    window.CENA.cameraObstacles=[linha.moinho.g,linha.misturador.g,linha.forno.g,base,fixture];
    const shots={gancho:'amostra-e-tecnico',passagem:'moinho-frontal',mistura:'amostra-detalhe',tela:'insercao-da-tela',passa:'aberturas-e-queda',maior:'comparacao-de-aberturas',retorno:'coletores-e-tecnico',limites:'contexto-do-modelo',composicao:'mesma-abertura',desfecho:'destinos-e-tecnico'};
    window.CENA.cameraEditing={version:1,plans:{},cuts:[]};
    IDS.forEach(id=>{window.CENA.cameraEditing.plans[id]={shot:shots[id],intent:['mistura','limites'].includes(id)?'manter':id==='passagem'||id==='composicao'?'aproximar':'continuar',reason:id==='mistura'?'A pausa permite comparar os tamanhos que continuam misturados.':id==='limites'?'A pausa contextualiza a ampliação e os limites da representação.':'A câmera acompanha a mudança causal no mesmo ambiente, por uma rota frontal livre.'};});
    IDS.forEach(id=>{
      const b=block(id),boxAll=new THREE.Box3();
      const times=[];
      for(let j=0;j<=12;j++)times.push(b.inicio+(b.ate-b.inicio)*j/12);
      Object.values(E).forEach(e=>{[e,e+.35,e+.8,e+1.2,e+2].forEach(q=>{if(q>=b.inicio&&q<=b.ate)times.push(q);});});
      times.forEach(t=>{estado(t);K.scene.updateMatrixWorld(true);planObjects(id).forEach(g=>boxAll.union(new THREE.Box3().setFromObject(g)));});
      boxAll.expandByVector(new THREE.Vector3(.17,.16,.13));bounds[id]=boxAll;
    });
    estado(0);
  }
  function estado(tc){
    const t=Math.max(0,tc),bm=block('passagem');
    const active=Math.max(0,Math.min(t,bm.ate)-E.moer);
    const run=Math.max(.5,bm.ate-E.moer),clock=active<run-.6?active:run-.6+.6*smooth((active-(run-.6))/.6);
    linha.atualizar(clock);
    linha.transferencias.linha.g.visible=false;
    const insert=ramp(t,E.tela,.85);
    const pour=ramp(t,E.tela+.9,Math.max(.5,block('tela').ate-E.tela-1.1));
    const wide=ramp(t,E.maior,.85)*(1-ramp(t,E.volta,.85));
    const swap=ramp(t,E.maior-.65,.60)*(1-ramp(t,E.volta+.9,.65));
    const fall=ramp(t,E.cair,Math.max(.5,block('passa').ate-E.cair-.3));
    const trialFall=ramp(t,E.maior+1.05,1.0);
    const pairFall=ramp(t,E.composicao,1.15);
    const route=ramp(t,E.destino,Math.min(3.2,Math.max(1.5,block('desfecho').ate-E.destino-.5)));
    const shakeGate=ramp(t,E.movimento,.45)*(1-ramp(t,E.destino,.4));
    const shake=.012*Math.sin(Math.max(0,t-E.movimento)*12)*shakeGate;
    tela.position.set(C.slide*(1-insert)+shake,C.Y,0);tela.rotation.set(0,0,.17*route);
    const nx=[-.56,-.336,-.112,.112,.336,.56,.56,.56],nz=[-.4,-.2,0,.2,.4,.4];
    barrasX.forEach((m,i)=>m.position.x=mix(-C.W/2+i*C.W/7,nx[i],wide));
    barrasZ.forEach((m,i)=>m.position.z=mix(-C.D/2+i*C.D/5,nz[i],wide));
    tabuleiro.rotation.set(.42*pour,0,0);
    copoFino.position.set(-1.45*swap,C.H,0);copoTeste.position.set(1.45*(1-swap),C.H,0);copoRet.position.set(-1.20,C.H,.73);
    queda.position.set(-1.45*swap+shake*(1-fall),mix(mix(1.925,C.Y+C.T/2+C.Rf,pour),C.H+.065,fall),0);
    pecasFinas.forEach(q=>q.m.position.set(mix(q.srcX,q.x,pour),0,mix(q.srcZ,q.z,pour)));
    const a=clamp(route/.45),b=clamp((route-.45)/.55);
    const rx=route<.45?mix(0,-.56,smooth(a)):mix(-.56,-1.20,smooth(b));
    const ry=route<.45?mix(C.Y+C.T/2+C.Rg,1.275,smooth(a)):mix(1.275,C.H+.10,smooth(b));
    const rz=route<.45?mix(0,.10,smooth(a)):mix(.10,.73,smooth(b));
    retido.position.set(rx+shake,mix(1.975,ry,pour),rz);
    pecasRetidas.forEach((q,i)=>{const spread=1-.77*route;q.m.position.set(mix(q.srcX,q.x,pour)*spread,0,mix(q.srcZ,q.z,pour)*(1-route));});
    teste.position.set((1-trialFall)*shake+trialFall*copoTeste.position.x,mix(mix(1.975,C.Y+C.T/2+C.Rg,pour),C.H+.10,trialFall),0);
    pecasTeste.forEach(q=>q.m.position.set(mix(q.srcX,q.x,pour),0,mix(q.srcZ,q.z,pour)));
    par.position.set(shake*(1-pairFall),mix(mix(1.925,C.Y+C.T/2+C.Rf,pour),C.H+.065,pairFall),mix(-.31,0,pour));
    pecasPar.forEach((m,i)=>m.position.set(i?.08:-.08,0,.1));
    ator.restaurarPose();ator.g.visible=true;track.apply(t);
    modelo.updateMatrixWorld(true);ator.g.updateMatrixWorld(true);
  }
  const directions={gancho:[-.18,.24,1],passagem:[-.65,.60,1],mistura:[.18,.78,1],tela:[-.22,.38,1],passa:[.40,.72,1],maior:[-.38,.86,1],retorno:[-.16,.37,1],limites:[-.45,.62,1],composicao:[.25,.68,1],desfecho:[-.15,.38,1]};
  function renderPlan(id,tc){
    estado(tc);
    if(labels[id])labels[id].em({tela:[540,300]},tc-block(id).inicio);
    K.direcaoVisualV1.fitCamera(K.camera,[bounds[id]],{direction:directions[id],rect:[.06,.19,.94,.58],fov:36});
  }
  const P={};IDS.forEach(id=>P[id]=(B,tc)=>renderPlan(id,tc));
  P.cartao=(B,tc)=>renderPlan('desfecho',tc);
  P.capa=()=>renderPlan('gancho',0);
  function cena(tc,t,plano){
    const B=K.blocoEm(blocos,tc)||{plano:'desfecho'};
    const id=plano==='capa'?'gancho':plano==='cartao'?'desfecho':IDS.includes(plano)?plano:IDS.includes(B.plano)?B.plano:'desfecho';
    P[id](B,tc);
  }
  window.CENA={montar,cena,capa:()=>P.capa(),P,atoresNarrativos:{},objetosNarrativos:{},cameraEditing:{version:1,plans:{},cuts:[]}};
})();