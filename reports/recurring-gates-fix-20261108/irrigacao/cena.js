(function(){
  'use strict';
  const IDS=['gancho','entrada','lateral','mecanismo','crescimento','condicoes','tempo','perfil','poros_umidos','resposta'];
  const LABELS=['Gota e raízes','Poros','Para os lados','Bulbo úmido','Tempo acelerado','Condições importam','Modelo ilustrativo','Solo em corte','Poros úmidos','Molhamento no solo'];
  let p,ator,track,blocos,O,baselines,dropData,labels,frames,events,clock;
  const api={montar,cena,capa:()=>cena(0,0,'gancho')};
  window.CENA=api;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const real=x=>x&&x.g&&x.g.isObject3D?x.g:x;
  const box=o=>new THREE.Box3().setFromObject(real(o));
  const center=o=>box(o).getCenter(new THREE.Vector3());
  function block(id){return blocos.find(b=>b.plano===id)||{plano:id,inicio:IDS.indexOf(id)*6,ate:(IDS.indexOf(id)+1)*6};}
  function word(id,text,f){
    const b=block(id),v=K.quando(text,b.inicio);
    return Number.isFinite(v)&&v>=b.inicio&&v<b.ate?v:b.inicio+(b.ate-b.inicio)*f;
  }
  function ramp(tc,at,end){return smooth((tc-at)/Math.max(.18,end-at));}
  function insideExcluded(node,set){for(let q=node;q;q=q.parent)if(set.has(q))return true;return false;}
  function captureBulb(object){
    object=real(object);object.updateWorldMatrix(true,true);
    const world=box(object),top=new THREE.Vector3((world.min.x+world.max.x)/2,world.max.y,(world.min.z+world.max.z)/2);
    const local=object.worldToLocal(top.clone());
    const pos=object.position.clone(),scale=object.scale.clone(),quat=object.quaternion.clone();
    const anchor=local.clone().multiply(scale).applyQuaternion(quat).add(pos);
    return {object,pos,scale,quat,local,anchor};
  }
  function resetBulb(b){b.object.position.copy(b.pos);b.object.scale.copy(b.scale);b.object.quaternion.copy(b.quat);}
  function sizeBulb(b,x,y){
    b.object.quaternion.copy(b.quat);
    b.object.scale.set(b.scale.x*x,b.scale.y*y,b.scale.z*x);
    const offset=b.local.clone().multiply(b.object.scale).applyQuaternion(b.quat);
    b.object.position.copy(b.anchor).sub(offset);b.object.visible=true;
  }
  function stage(tc){
    let x=.10,y=.10;
    let u=ramp(tc,events.entra,clock.entrada.ate-.25);x+=.20*u;y+=.20*u;
    u=ramp(tc,events.lados,clock.lateral.ate-.12);x+=.32*u;y+=.04*u;
    u=ramp(tc,events.gravidade,events.capilaridade);y+=.28*u;
    u=ramp(tc,events.capilaridade,clock.mecanismo.ate-.10);x+=.20*u;y+=.14*u;
    u=ramp(tc,events.cresce,clock.crescimento.ate-.12);x+=.10*u;y+=.12*u;
    u=ramp(tc,events.ampliar,clock.tempo.ate-.20);x+=.08*u;y+=.12*u;
    return [Math.min(1,x),Math.min(1,y)];
  }
  function montar(timeline){
    p=K.MPIrrigacaoV1.criar({escala:1,posicao:[0,0,0],luzPrincipal:1.2,luzPreenchimento:.9,luzRecorte:1.0,parametros:{ciclosGotejoPorMinuto:18,rotacoesAspersorPorMinuto:9,pulsosBombaPorMinuto:60,mostrarAgua:true,mostrarCorte:true,mostrarIndicadores:false}});
    if(!p.g.parent)K.scene.add(p.g);
    blocos=K.blocos(timeline);
    clock={};IDS.forEach(id=>clock[id]=block(id));
    events={pinga:word('gancho','pinga',.14),entra:word('entrada','entra',.48),gotas:word('entrada','gotas',.23),poros:word('entrada','poros',.90),lados:word('lateral','lados',.76),gravidade:word('mecanismo','gravidade',.08),capilaridade:word('mecanismo','capilaridade',.43),bulbo:word('mecanismo','bulbo',.85),cresce:word('crescimento','cresce',.41),acelerado:word('crescimento','acelerado',.73),nao:word('condicoes','Não',.45),ampliar:word('tempo','ampliar',.22),animacao:word('tempo','animação',.58),corte:word('perfil','corte',.58),umidos:word('poros_umidos','úmidos',.22),molhamento:word('resposta','molhamento',.48)};
    p.atualizar(0);p.g.updateMatrixWorld(true);
    const bulbs=p.gotejo.bulbos.map(real),roots=p.gotejo.raizes.map(real);
    const selected=bulbs.slice().sort((a,b)=>center(b).z-center(a).z)[0];
    const bc=center(selected);
    const root=roots.slice().sort((a,b)=>center(a).distanceToSquared(bc)-center(b).distanceToSquared(bc))[0];
    const emitters=p.gotejo.emissores.map(e=>real(e.suporte));
    const distanceToBulb=e=>{const c=center(e);return (c.x-bc.x)*(c.x-bc.x)+(c.z-bc.z)*(c.z-bc.z);};
    let ei=0;for(let i=1;i<emitters.length;i++)if(distanceToBulb(emitters[i])<distanceToBulb(emitters[ei]))ei=i;
    const drop=real(p.gotejo.gotas[ei]);
    const period=60/18,pathBox=new THREE.Box3();
    let high=null,low=null,maximumScale=new THREE.Vector3(),scaleLength=-1;
    for(let i=0;i<72;i++){
      p.atualizar(period*i/72);p.g.updateMatrixWorld(true);
      const local=drop.position.clone();
      if(!high||local.y>high.y)high=local.clone();
      if(!low||local.y<low.y)low=local.clone();
      const n=drop.scale.lengthSq();if(n>scaleLength){scaleLength=n;maximumScale.copy(drop.scale);}
      pathBox.union(box(drop));
    }
    p.atualizar(0);p.g.updateMatrixWorld(true);
    baselines=bulbs.map(captureBulb);
    dropData={drop,high,low,scale:maximumScale,position:drop.position.clone(),quaternion:drop.quaternion.clone(),period,pathBox};
    const excluded=new Set([...bulbs,...roots,...p.gotejo.gotas.map(real),...emitters,real(p.gotejo.linhas)]);
    const candidates=[];
    p.gotejo.g.traverse(node=>{
      if(!node.isMesh||insideExcluded(node,excluded))return;
      const b=box(node),s=b.getSize(new THREE.Vector3());
      if(s.x>0&&s.z>0)candidates.push({object:node,b,area:s.x*s.z});
    });
    candidates.sort((a,b)=>b.area-a.area);
    if(!candidates.length)throw new Error('O canteiro não expôs um sólido mensurável para a composição espacial.');
    const soil=candidates[0].object,soilBox=box(soil),soilSize=soilBox.getSize(new THREE.Vector3());
    ator=K.MPAgricultorV1.criar({posicao:[0,0,0],rotacaoY:0,escala:1,chapeu:true,luvas:true,avental:true,barba:true,cores:{pele:0xab7653,cabelo:0x312923}});
    K.scene.add(ator.g);ator.g.updateMatrixWorld(true);
    const actorSize=box(ator.g).getSize(new THREE.Vector3());
    const nearbySolids=candidates.filter(c=>c.area>=candidates[0].area*.06).map(c=>c.object);
    const fixedSolids=[...nearbySolids,real(p.gotejo.linhas),real(p.rede.linha),real(p.fonte.tanque),real(p.fonte.filtro),real(p.fonte.bomba),...emitters];
    let best=null;
    for(const side of [-1,1]){
      const x=(side<0?soilBox.min.x:soilBox.max.x)+side*(actorSize.x/2+.65);
      ator.g.position.set(x,0,soilBox.max.z+actorSize.z/2+.35);ator.g.updateMatrixWorld(true);
      const a=box(ator.g).expandByScalar(.12);
      const score=fixedSolids.reduce((n,s)=>n+(s&&s.isObject3D&&a.intersectsBox(box(s))?1:0),0);
      if(!best||score<best.score)best={side,score,pos:ator.g.position.clone()};
    }
    ator.g.position.copy(best.pos);ator.g.updateMatrixWorld(true);
    K.espacoSeguro.beside(ator.g,soil,{axis:'x',side:best.side,gap:.65,maxDistance:3});
    K.lugar(ator.g);
    O={solo:soil,linhas:real(p.gotejo.linhas),emissor:emitters[ei],gota:drop,bulbo:selected,raizes:root,personagem:ator.g};
    Object.entries(O).forEach(([name,object])=>K.nomear(name,object));
    api.objetosNarrativos={...O};api.atoresNarrativos={protagonista:ator};
    const actorBox=box(ator.g).expandByScalar(1.2);
    const relevant=[...new Set(fixedSolids)].filter(s=>s&&s.isObject3D&&actorBox.intersectsBox(box(s)));
    if(!relevant.includes(soil))relevant.push(soil);
    api.espaco={version:1,pairs:relevant.map((s,i)=>({id:'agricultor-solido-'+i,a:ator.g,b:s})),supports:[]};
    api.cameraObstacles=[...new Set(nearbySolids)];
    const specs=[
      {id:'pergunta',start:word('gancho','Como',.28),duration:2.6,action:'curiosidade',intensity:.77,target:O.emissor},
      {id:'espera_gotas',start:events.gotas,duration:2.0,action:'apontar',intensity:.75,target:O.emissor,targetMode:'direction'},
      {id:'explica_forcas',start:events.gravidade,duration:Math.max(.4,Math.min(2.0,events.capilaridade-events.gravidade-.1)),action:'explicar',intensity:.75,target:O.bulbo},
      {id:'descobre_bulbo',start:events.capilaridade,duration:2.2,action:'descoberta',intensity:.82,target:O.bulbo},
      {id:'examina_perfil',start:events.corte,duration:2.1,action:'examinar_solo',intensity:.74,target:O.raizes},
      {id:'responde_gancho',start:events.molhamento,duration:Math.min(3,Math.max(.5,clock.resposta.ate-events.molhamento+.5)),action:'descoberta',intensity:.81,target:O.bulbo}
    ].sort((a,b)=>a.start-b.start);
    specs.forEach((b,i)=>{if(i+1<specs.length)b.duration=Math.max(.35,Math.min(b.duration,specs[i+1].start-b.start-.08));});
    track=K.atuacaoV1.create({actor:ator,beats:specs,idle:{action:'repouso',intensity:0}});
    const actorEnvelope=box(ator.g);
    for(const beat of specs)for(const f of [.15,.35,.55,.75,.95]){
      track.apply(beat.start+beat.duration*f);ator.g.updateMatrixWorld(true);actorEnvelope.union(box(ator.g));
    }
    ator.restaurarPose();actorEnvelope.expandByScalar(.12);
    const fullBulb=box(O.bulbo),rootBox=box(O.raizes),emitterBox=box(O.emissor);
    const waterBox=dropData.pathBox.clone();
    const combine=parts=>{const b=new THREE.Box3();parts.forEach(x=>b.union(x.isBox3?x:box(x)));return K.direcaoVisualV1.frameBounds([b],{padding:[.10,.08,.10]});};
    frames={
      gancho:combine([fullBulb,rootBox,emitterBox,waterBox,actorEnvelope]),
      entrada:combine([fullBulb,emitterBox,waterBox]),
      lateral:combine([fullBulb,rootBox]),
      mecanismo:combine([fullBulb,rootBox,actorEnvelope]),
      crescimento:combine([fullBulb,emitterBox,waterBox]),
      condicoes:combine([soilBox,fullBulb]),
      tempo:combine([fullBulb,rootBox]),
      perfil:combine([soilBox,fullBulb,rootBox,actorEnvelope]),
      poros_umidos:combine([fullBulb,rootBox]),
      resposta:combine([fullBulb,rootBox,emitterBox,waterBox,actorEnvelope])
    };
    labels=LABELS.map(text=>K.etiqueta(text,'verde'));
    api.cameraEditing={version:1,plans:{},cuts:[]};
    IDS.forEach(id=>api.cameraEditing.plans[id]={shot:id,intent:['condicoes','poros_umidos'].includes(id)?'manter':id==='resposta'||id==='perfil'?'continuar':'aproximar',reason:['condicoes','poros_umidos'].includes(id)?'Pausa para observar o volume existente e compreender o limite do esquema.':'A transição preserva a orientação do mesmo canteiro e revela a relação causal narrada.'});
    api.geometria={unidade:'metro ilustrativo',solo:[soilSize.x,soilSize.y,soilSize.z],bulbo:fullBulb.getSize(new THREE.Vector3()).toArray(),gota:waterBox.getSize(new THREE.Vector3()).toArray(),raizesFixas:true,topoBulboFixo:true};
    p.atualizar(0);baselines.forEach(b=>sizeBulb(b,.10,.10));track.apply(0);
  }
  function updateDrop(tc){
    const d=dropData,elapsed=tc-events.pinga;
    if(elapsed<0){d.drop.visible=false;d.drop.position.copy(d.high);d.drop.scale.copy(d.scale);return;}
    const phase=(elapsed/d.period)%1,fall=clamp(phase/.78);
    d.drop.position.copy(d.high).lerp(d.low,fall*fall);
    const birth=smooth(phase/.07),end=1-smooth((phase-.73)/.05);
    d.drop.scale.copy(d.scale).multiplyScalar(birth*end);
    d.drop.visible=phase<.78;d.drop.quaternion.copy(d.quaternion);
  }
  function cameraFor(id){
    const directions={gancho:[.12,.20,1],entrada:[.20,.27,1],lateral:[-.08,.08,1],mecanismo:[.13,.16,1],crescimento:[.22,.30,1],condicoes:[.14,.25,1],tempo:[-.10,.10,1],perfil:[.16,.28,1],poros_umidos:[.04,.07,1],resposta:[.12,.21,1]};
    K.direcaoVisualV1.fitCamera(K.camera,[frames[id]],{direction:directions[id],rect:[.06,.18,.94,.585],fov:38});
  }
  function cena(tc,t,plano){
    if(!p)return;
    const current=K.blocoEm(blocos,tc),requested=plano||current.plano||'gancho';
    const id=requested==='capa'?'gancho':requested==='cartao'?'resposta':IDS.includes(requested)?requested:'resposta';
    baselines.forEach(resetBulb);dropData.drop.position.copy(dropData.position);dropData.drop.quaternion.copy(dropData.quaternion);dropData.drop.scale.copy(dropData.scale);
    p.atualizar(Math.max(0,tc));
    const s=stage(tc);baselines.forEach(b=>sizeBulb(b,s[0],s[1]));updateDrop(tc);
    ator.g.visible=true;track.apply(tc);p.g.updateMatrixWorld(true);ator.g.updateMatrixWorld(true);
    cameraFor(id);
    const labelAt={gancho:events.pinga,entrada:events.poros,lateral:events.lados,mecanismo:events.bulbo,crescimento:events.acelerado,condicoes:events.nao,tempo:events.animacao,perfil:events.corte,poros_umidos:events.umidos,resposta:events.molhamento};
    labels[IDS.indexOf(id)].em({tela:[540,310]},tc-labelAt[id]);
  }
})();