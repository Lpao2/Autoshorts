(function(){
  'use strict';
  const IDS=['gancho','modelo_didatico','espiral','troca','energia','passo','compromisso','contato','liberacao','conclusao'];
  const DUR=[7,7,8,9,5,6,8,7,5,8];
  const api={montar,cena,capa,atoresNarrativos:{},objetosNarrativos:{}};
  let oficina,ator,track,B={},O={},E={},labels={},bounds={},shots={},movimentos=[],curso=0,passo=0,eixo;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const box=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o);};
  const centro=o=>box(o).getCenter(new THREE.Vector3());
  const descendente=(o,p)=>{for(let n=o;n;n=n.parent)if(n===p)return true;return false;};
  function palavra(id,p,fracao){
    const b=B[id];let v;
    try{v=K.quando(p,b.inicio);}catch(_){v=NaN;}
    return Number.isFinite(v)&&v>=b.inicio&&v<b.ate?v:b.inicio+(b.ate-b.inicio)*fracao;
  }
  function progresso(s,a,b){return smooth((s-a)/Math.max(.001,b-a));}
  function prepararBlocos(timeline){
    const brutos=Object.values(K.blocos(timeline)||{});let inicio=0;
    IDS.forEach((id,i)=>{
      const achado=brutos.find(b=>b&&b.plano===id&&Number.isFinite(b.inicio)&&Number.isFinite(b.ate));
      B[id]=achado||{plano:id,inicio,ate:inicio+DUR[i]};inicio=B[id].ate;
    });
    E.arco=palavra('gancho','arco',.20);
    E.gira=palavra('espiral','gira',.13);
    E.ponta=palavra('troca','ponta',.30);
    E.volta=palavra('passo','volta',.52);
    E.avanco=palavra('compromisso','avanço',.30);
    E.reduz=palavra('compromisso','reduz',.52);
    E.inverte=palavra('liberacao','Invertendo',0);
  }
  function capturar(o,gira){
    o.updateWorldMatrix(true,false);
    return {o,gira,mundo:o.matrixWorld.clone(),pos:o.position.clone(),quat:o.quaternion.clone(),escala:o.scale.clone()};
  }
  function escreverMundo(o,m){
    o.parent.updateWorldMatrix(true,false);
    const local=new THREE.Matrix4().copy(o.parent.matrixWorld).invert().multiply(m);
    local.decompose(o.position,o.quaternion,o.scale);o.updateMatrix();o.updateWorldMatrix(false,true);
  }
  function restaurarLocais(){
    movimentos.forEach(m=>{m.o.position.copy(m.pos);m.o.quaternion.copy(m.quat);m.o.scale.copy(m.escala);m.o.updateMatrix();});
  }
  function aplicarMecanica(q,tempoBiblioteca){
    restaurarLocais();oficina.atualizar(tempoBiblioteca);
    const dy=-curso*q,angulo=-2*Math.PI*curso*q/passo;
    const translacao=new THREE.Matrix4().makeTranslation(0,dy,0);
    const giro=new THREE.Matrix4().makeTranslation(eixo.x,0,eixo.z)
      .multiply(new THREE.Matrix4().makeRotationY(angulo))
      .multiply(new THREE.Matrix4().makeTranslation(-eixo.x,0,-eixo.z));
    movimentos.forEach(m=>{
      const matriz=translacao.clone();if(m.gira)matriz.multiply(giro);
      matriz.multiply(m.mundo);escreverMundo(m.o,matriz);
    });
    oficina.prensa.folha.visible=tempoBiblioteca<7.9;
    if(oficina.luzes)K.direcaoVisualV1.applyLights({...oficina.luzes,ambient:K.hemi,renderer:K.renderer},'depth');
  }
  function estado(s){
    if(s<B.espiral.inicio)return {q:.15*progresso(s,E.arco,B.gancho.ate),tv:4.4+.15*progresso(s,E.arco,B.gancho.ate)};
    let q=.15;
    if(s<B.troca.inicio)q=.15+.10*progresso(s,E.gira,B.espiral.ate);
    else if(s<B.passo.inicio)q=.25+.25*progresso(s,E.ponta,B.troca.ate);
    else if(s<B.liberacao.inicio)q=.5+.5*progresso(s,E.volta,B.passo.ate);
    else if(s<B.conclusao.inicio){
      const r=progresso(s,E.inverte,B.liberacao.ate);
      return {q:1-r,tv:5.4+3.6*r};
    }else return {q:0,tv:9};
    return {q,tv:4.4+q};
  }
  function montar(timeline){
    prepararBlocos(timeline);
    ator=K.MPCozyRelojoeiraInventoraV1.criar({escala:.98,figurino:'oficina',oculos:true,avental:true,lupa:false,cintoFerramentas:false,luvas:false});
    K.scene.add(ator.g);
    const parametros={ciclosPorMinuto:6,mostrarTipoMovel:false,mostrarRolos:false,mostrarPapel:true,mostrarGuias:true};
    oficina=K.MPOficinaImpressaoV1.criar({escala:1,parametros});oficina.atualizar(4.4);
    const alturaAtor=box(ator.g).getSize(new THREE.Vector3()).y;
    const alturaPrensa=box(oficina.prensa.g).getSize(new THREE.Vector3()).y;
    const escala=Math.max(.1,Math.min(3,1.45*alturaAtor/alturaPrensa));
    if(Math.abs(escala-1)>.01){oficina.dispose();oficina=K.MPOficinaImpressaoV1.criar({escala,parametros});}
    oficina.atualizar(4.4);
    const topoPlaca=centro(oficina.prensa.platina).y;
    oficina.atualizar(5.4);const fundoPlaca=centro(oficina.prensa.platina).y;
    curso=topoPlaca-fundoPlaca;
    if(!(curso>.00001))throw new Error('Não foi possível medir o curso vertical documentado da platina.');
    passo=curso/2;oficina.atualizar(4.4);
    const haste=oficina.prensa.haste,barra=oficina.prensa.alavanca,platina=oficina.prensa.platina;
    const hasteBox=box(haste),tam=hasteBox.getSize(new THREE.Vector3());eixo=hasteBox.getCenter(new THREE.Vector3());
    if(!(tam.y>Math.max(tam.x,tam.z)))throw new Error('A haste exposta não apresenta o eixo vertical necessário a este episódio.');
    const raio=Math.max(tam.x,tam.z)/2,raioFilete=Math.min(raio*.09,passo*.09);
    const pontos=[],n=Math.max(96,Math.ceil(tam.y/passo*36));
    for(let i=0;i<=n;i++){
      const y=hasteBox.min.y+tam.y*i/n,phi=2*Math.PI*(y-hasteBox.min.y)/passo;
      pontos.push(new THREE.Vector3(eixo.x+(raio+raioFilete)*Math.cos(phi),y,eixo.z-(raio+raioFilete)*Math.sin(phi)));
    }
    const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos),n,raioFilete,8,false);
    haste.updateWorldMatrix(true,false);geo.applyMatrix4(haste.matrixWorld.clone().invert());
    const filete=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x99764b,roughness:.48,metalness:.28}));
    filete.castShadow=true;filete.receiveShadow=true;haste.add(filete);
    const candidatos=[];
    oficina.prensa.g.traverse(o=>{
      if(!o.isMesh||descendente(o,haste)||descendente(o,barra)||descendente(o,platina)||descendente(o,oficina.prensa.carro)||descendente(o,oficina.prensa.rolos)||descendente(o,oficina.prensa.folha))return;
      const b=box(o),d=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
      if(b.min.x<=eixo.x&&b.max.x>=eixo.x&&b.min.z<=eixo.z&&b.max.z>=eixo.z&&b.max.y>hasteBox.min.y&&b.min.y<hasteBox.max.y&&d.x>raio*4&&d.y<tam.y*.65)candidatos.push({o,dist:Math.abs(c.y-(hasteBox.max.y-tam.y*.15))});
    });
    candidatos.sort((a,b)=>a.dist-b.dist);
    if(!candidatos.length)throw new Error('É necessário identificar a travessa estrutural real que contém o apoio fixo do fuso.');
    O={prensa:oficina.prensa.g,fuso:haste,barra,platina,apoio_fixo:candidatos[0].o,mesa:oficina.prensa.carro,papel:oficina.prensa.folha,folha_impressa:oficina.entrega.folha};
    movimentos=[capturar(haste,true),capturar(barra,true),capturar(platina,false)];
    const profundidade=o=>{let n=0;for(let p=o.parent;p;p=p.parent)n++;return n;};
    movimentos.sort((a,b)=>profundidade(a.o)-profundidade(b.o));
    O.papel.traverse(o=>{if(!o.isMesh)return;const orig=Array.isArray(o.material)?o.material:[o.material];const novos=orig.map(m=>{const c=m.clone();c.transparent=true;c.opacity=.58;c.depthWrite=false;return c;});o.material=Array.isArray(o.material)?novos:novos[0];});
    const seta=new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(),.001,0xe3b84f,.0004,.0002);
    K.scene.add(seta);O.medida_passo=seta;
    const solidos=[oficina.prensa.g,oficina.gaveta.g,oficina.entrega.g];
    const envolvente=new THREE.Box3().makeEmpty();let frontal={z:-Infinity,q:0,tv:4.4,obj:solidos[0]};
    const envelopes={};Object.keys(O).forEach(id=>{envelopes[id]=new THREE.Box3().makeEmpty();});
    for(let i=0;i<=16;i++){
      const q=i/16;aplicarMecanica(q,4.4+q);
      solidos.forEach(o=>{const b=box(o);envolvente.union(b);if(b.max.z>frontal.z)frontal={z:b.max.z,q,tv:4.4+q,obj:o};});
      Object.entries(O).forEach(([id,o])=>{if(id!=='medida_passo')envelopes[id].union(box(o));});
    }
    for(let i=0;i<=12;i++){
      const r=i/12;aplicarMecanica(1-r,5.4+3.6*r);
      Object.entries(O).forEach(([id,o])=>{if(id!=='medida_passo')envelopes[id].union(box(o));});
    }
    aplicarMecanica(frontal.q,frontal.tv);
    const dimensaoAtor=box(ator.g).getSize(new THREE.Vector3()),cp=centro(oficina.prensa.g);
    ator.g.position.set(cp.x,0,envolvente.max.z+dimensaoAtor.z/2+.35);ator.g.updateWorldMatrix(true,true);
    K.espacoSeguro.beside(ator.g,frontal.obj,{axis:'z',side:1,gap:.35,maxDistance:3});
    api.environmentLayout=K.ambienteSeguroV1.create({scene:K.scene,source:oficina.g,actors:{protagonista:ator},subjects:[oficina.prensa.g,oficina.entrega.g],mode:'studio',padding:2,grid:false,colors:{wall:0x514b42}});
    api.espaco={version:1,pairs:solidos.map((o,i)=>({id:'guia-solido-'+i,a:ator.g,b:o})),supports:[]};
    api.atoresNarrativos={protagonista:ator};api.objetosNarrativos=O;
    api.cameraObstacles=solidos;
    const durBeat=(id,start,max)=>Math.max(.35,Math.min(max,B[id].ate-start-.08));
    track=K.atuacaoV1.create({actor:ator,beats:[
      {id:'investiga',start:B.gancho.inicio,duration:durBeat('gancho',B.gancho.inicio,1.8),action:'curiosidade',intensity:.76,target:platina},
      {id:'indica_barra',start:Math.max(E.arco,B.gancho.inicio+1.9),duration:durBeat('gancho',Math.max(E.arco,B.gancho.inicio+1.9),2.2),action:'apontar',intensity:.76,target:barra,targetMode:'direction'},
      {id:'delimita_modelo',start:B.modelo_didatico.inicio,duration:durBeat('modelo_didatico',B.modelo_didatico.inicio,2.2),action:'explicar',intensity:.72,target:haste},
      {id:'conclui',start:B.conclusao.inicio,duration:durBeat('conclusao',B.conclusao.inicio,4),action:'explicar',intensity:.8,target:oficina.entrega.folha}
    ],idle:{action:'repouso',intensity:0}});
    K.lugar(ator.g);K.nomear('personagem',ator.g);
    Object.entries(O).forEach(([id,o])=>K.nomear(id,o));K.nomear('papel',oficina.entrega.folha);
    const atorEnvelope=new THREE.Box3().makeEmpty();
    const amostras=[B.gancho.inicio,B.gancho.inicio+.8,E.arco+1,B.modelo_didatico.inicio+1,B.conclusao.inicio+1,B.conclusao.inicio+3];
    amostras.forEach(s=>{ator.restaurarPose();track.apply(s);atorEnvelope.union(box(ator.g));});
    atorEnvelope.expandByVector(new THREE.Vector3(.12,.08,.12));
    aplicarMecanica(.5,4.9);
    const placaBase=box(platina),origemMedida=new THREE.Vector3(hasteBox.max.x+raio*.8,placaBase.max.y,hasteBox.max.z+raio*.8);
    seta.userData.origem=origemMedida.clone();
    envelopes.medida_passo.set(new THREE.Vector3(origemMedida.x-raio*.2,origemMedida.y-passo,origemMedida.z-raio*.2),new THREE.Vector3(origemMedida.x+raio*.2,origemMedida.y,origemMedida.z+raio*.2));
    const juntar=ids=>{const b=new THREE.Box3().makeEmpty();ids.forEach(id=>b.union(id==='personagem'?atorEnvelope:envelopes[id]));return b.expandByScalar(.06);};
    bounds.investigacao=juntar(['prensa','barra','platina','personagem']);
    bounds.engate=juntar(['fuso','apoio_fixo','platina']);
    bounds.percursos=juntar(['barra','platina']);
    bounds.passo_axial=juntar(['fuso','barra','platina','medida_passo']);
    bounds.contato=juntar(['platina','papel','mesa']);
    bounds.saida=juntar(['platina','mesa','papel','folha_impressa']);
    bounds.resultado=juntar(['barra','platina','folha_impressa','personagem']);
    shots={gancho:'investigacao',modelo_didatico:'investigacao',espiral:'engate',troca:'percursos',energia:'percursos',passo:'passo_axial',compromisso:'passo_axial',contato:'contato',liberacao:'saida',conclusao:'resultado'};
    api.cameraEditing={version:1,plans:{},cuts:[]};
    IDS.forEach(id=>{const hold=['modelo_didatico','energia','compromisso','contato','conclusao'].includes(id);api.cameraEditing.plans[id]={shot:shots[id],intent:hold?'manter':id==='espiral'||id==='contato'?'aproximar':'continuar',hold,reason:hold?'Observar a relação causal já alcançada sem movimento mecânico artificial.':'Acompanhar a mesma prensa pelo lado frontal livre, preservando sua orientação.'};});
    const textos={gancho:'Giro → descida',modelo_didatico:'Modelo didático',espiral:'Fuso',troca:'Distância por força',energia:'Energia do operador',passo:'Passo',mais:'Mais avanço',menos:'Menos ganho',contato:'Papel translúcido',liberacao:'Giro inverso'};
    Object.entries(textos).forEach(([id,txt])=>{labels[id]=K.etiqueta(txt,id==='menos'?'laranja':'azul');});
    aplicarMecanica(0,4.4);ator.restaurarPose();track.apply(0);
  }
  function desenhar(id,s){
    const st=estado(s);aplicarMecanica(st.q,st.tv);
    ator.restaurarPose();track.apply(s);
    O.medida_passo.visible=id==='passo'||id==='compromisso';
    if(O.medida_passo.visible){
      const d=Math.max(.00001,curso*Math.max(0,st.q-.5));
      O.medida_passo.position.copy(O.medida_passo.userData.origem);
      O.medida_passo.setDirection(new THREE.Vector3(0,-1,0));
      O.medida_passo.setLength(d,Math.min(d*.24,passo*.2),Math.min(d*.12,passo*.10));
    }
    const shot=shots[id]||'resultado';
    K.direcaoVisualV1.fitCamera(K.camera,[bounds[shot]],{direction:shot==='contato'?[.10,.40,1]:[.12,.22,1],rect:[.07,.23,.93,.58],fov:54});
    if(id==='conclusao')return;
    let label=id,desde=B[id].inicio;
    if(id==='gancho'){desde=E.arco;if(s<desde)return;}
    if(id==='compromisso'){label=s>=E.reduz?'menos':'mais';desde=s>=E.reduz?E.reduz:E.avanco;if(s<desde)return;}
    if(labels[label])labels[label].em({tela:[540,405]},s-desde);
  }
  const P={};IDS.forEach(id=>{P[id]=(s)=>desenhar(id,s);});
  function cena(tc,t,plano){
    const s=Number.isFinite(tc)?tc:0;
    const id=IDS.includes(plano)?plano:IDS.find(k=>s>=B[k].inicio&&s<B[k].ate)||(s<B.gancho.inicio?'gancho':'conclusao');
    P[id](s);
  }
  function capa(){desenhar('gancho',B.gancho.inicio);}
  window.CENA=api;
})();