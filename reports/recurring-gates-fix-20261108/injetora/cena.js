(function(){
  'use strict';
  const K=window.K, T=window.THREE;
  let fabrica,operadora,blocos,track,O={},E={},bounds={},labels={};
  let base,axisParent,shiftParent;
  const ciclo=12,curso=.22;
  const specs=[
    {id:'gancho',dur:4.8,word:'vazio',f:.27,show:['movel','fixo','funil','personagem'],label:'Molde vazio',a:[.08,.24,1],b:[.03,.21,1]},
    {id:'tentativa',dur:5.2,word:'fecha',f:.12,show:['fixo','movel','personagem'],label:'Só fechar?',a:[.03,.21,1],b:[.15,.18,1]},
    {id:'alimentacao',dur:6,word:'descem',f:.25,show:['funil','cilindro','rosca','personagem'],label:'Alimentação',a:[.15,.28,1],b:[.08,.34,1]},
    {id:'fusao',dur:7,word:'aquecimento',f:.34,show:['cilindro','rosca'],label:'Calor + movimento',a:[.08,.32,1],b:[-.08,.27,1]},
    {id:'dosagem',dur:6,word:'recua',f:.29,show:['cilindro','rosca','bico'],label:'Dosagem',a:[-.08,.27,1],b:[.05,.20,1]},
    {id:'fechamento',dur:5,word:'fechadas',f:.35,show:['fixo','movel','personagem'],label:'Fechamento',a:[.05,.24,1],b:[.13,.28,1]},
    {id:'injecao',dur:7,word:'avança',f:.36,show:['rosca','cilindro','bico','fixo','movel'],label:'Injeção',a:[.13,.23,1],b:[-.04,.18,1]},
    {id:'resfriamento',dur:7,word:'esfria',f:.55,show:['fixo','movel'],label:'Resfriamento',a:[-.04,.24,1],b:[.02,.27,1]},
    {id:'abertura',dur:6,word:'abre',f:.27,show:['fixo','movel'],label:'Abertura',a:[.02,.27,1],b:[.12,.35,1]},
    {id:'desfecho',dur:6,word:'sai',f:.22,show:['produto','fixo','movel','personagem'],label:'Tampa formada',a:[.12,.30,1],b:[.05,.26,1]}
  ];
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const box=o=>new T.Box3().setFromObject(o);
  const center=o=>box(o).getCenter(new T.Vector3());
  function bloco(id){return blocos.find(b=>b.plano===id);}
  function quando(id,word,f){
    const b=bloco(id),fallback=b.inicio+(b.ate-b.inicio)*f;
    const q=K.quando(word,b.inicio);
    return Number.isFinite(q)&&q>=b.inicio&&q<b.ate?q:fallback;
  }
  function duration(id,start,wanted){return Math.max(.35,Math.min(wanted,bloco(id).ate-start-.04));}
  function integralRampa(x,d){
    if(x<=0)return 0;
    if(x>=d)return x-d/2;
    const u=x/d;
    return d*(u*u*u-.5*u*u*u*u);
  }
  function fase(tc){
    const nodes=[
      [E.fecha,.20,duration('tentativa',E.fecha,1.8)],
      [E.descem,.28,duration('alimentacao',E.descem,2.8)],
      [E.calor,.40,duration('fusao',E.calor,2.2)],
      [E.recua,.50,duration('dosagem',E.recua,2)],
      [E.fechadas,.52,duration('fechamento',E.fechadas,1)],
      [E.avanca,.64,duration('injecao',E.avanca,2.2)],
      [E.esfria,.69,duration('resfriamento',E.esfria,1.5)],
      [E.abre,.86,duration('abertura',E.abre,2.3)],
      [E.sai,.985,duration('desfecho',E.sai,2.1)]
    ];
    let old=0;
    for(const [at,value,d] of nodes){
      if(tc<at)return old;
      if(tc<at+d)return old+(value-old)*smooth((tc-at)/d);
      old=value;
    }
    return old;
  }
  function mecanismo(tc){
    fabrica.atualizar(ciclo*fase(tc));
    const retreat=smooth((tc-E.recua)/duration('dosagem',E.recua,2));
    const advance=smooth((tc-E.avanca)/duration('injecao',E.avanca,1.8));
    O.rosca.position.copy(base.position).addScaledVector(shiftParent,-retreat+advance);
    const angle=2*Math.PI*.65*(integralRampa(tc-E.gira,.6)-integralRampa(tc-E.para,.6));
    O.rosca.quaternion.copy(new T.Quaternion().setFromAxisAngle(axisParent,angle).multiply(base.quaternion));
    O.rosca.scale.copy(base.scale);
    operadora.g.visible=true;
    if(track)track.apply(tc);
    fabrica.g.updateMatrixWorld(true);
    operadora.g.updateMatrixWorld(true);
  }
  function medirGeometria(){
    const medidas={unidade:'metro conceitual',escalaConjunto:1,cursoDosagem:curso,cursoMolde:.87,objetos:{}};
    for(const name of ['funil','cilindro','rosca','bico','fixo','movel','produto','personagem']){
      const b=box(O[name]),s=b.getSize(new T.Vector3());
      medidas.objetos[name]={dimensoes:s.toArray(),min:b.min.toArray(),max:b.max.toArray()};
    }
    const s=medidas.objetos.rosca.dimensoes;
    medidas.razoes={roscaPorCilindro:Math.max(...s)/Math.max(...medidas.objetos.cilindro.dimensoes)};
    return medidas;
  }
  function montar(timeline){
    fabrica=K.MPInjecaoExtrusaoV1.criar({escala:1,posicao:[0,0,0],parametros:{cicloInjecaoS:ciclo,cursoMoldeM:.87,cursoDosagemM:curso,granulosPorMaquina:30,zonasAquecimento:4,particulasFluxo:18}});
    fabrica.atualizar(0);
    fabrica.g.updateMatrixWorld(true);
    const ib=box(fabrica.injecao.g),eb=box(fabrica.extrusao.g),fb=box(fabrica.injecao.fixo);
    operadora=K.MPOperadoraIndustrialV1.criar({posicao:[fb.min.x-.75,0,Math.max(ib.max.z,eb.max.z)+1],rotacaoY:0,escala:1,oculos:true,luvas:true,colete:true,cores:{pele:0xa97859,cabelo:0x242d31}});
    K.scene.add(operadora.g);
    K.espacoSeguro.beside(operadora.g,fabrica.injecao.g,{axis:'z',side:1,gap:.55+Math.max(0,eb.max.z-ib.max.z),maxDistance:3});
    K.lugar(operadora.g);
    O={injecao:fabrica.injecao.g,funil:fabrica.injecao.funil.g,cilindro:fabrica.injecao.barril.g,rosca:fabrica.injecao.barril.parafus,bico:fabrica.injecao.bico,fixo:fabrica.injecao.fixo,movel:fabrica.injecao.movel,produto:fabrica.injecao.produto,personagem:operadora.g};
    for(const [name,obj] of Object.entries(O))K.nomear(name,obj);
    CENA.objetosNarrativos=O;
    CENA.atoresNarrativos={protagonista:operadora};
    CENA.espaco={version:1,pairs:[
      {id:'operadora-injetora',a:operadora.g,b:fabrica.injecao.g},
      {id:'operadora-extrusora',a:operadora.g,b:fabrica.extrusao.g},
      {id:'operadora-molde-movel',a:operadora.g,b:O.movel},
      {id:'operadora-molde-fixo',a:operadora.g,b:O.fixo}
    ],supports:[]};
    CENA.cameraObstacles=[O.fixo,O.movel,O.bico];
    CENA.cameraEditing={version:1,plans:{},cuts:[]};
    CENA.actorContinuity={version:1,actors:{protagonista:{mode:'persistent',initialVisible:true}}};
    blocos=K.blocos(timeline);
    let cursor=0;
    for(const s of specs){
      if(!blocos.some(b=>b.plano===s.id))blocos.push({plano:s.id,inicio:cursor,ate:cursor+s.dur});
      cursor+=s.dur;
      labels[s.id]=K.etiqueta(s.label,s.id==='tentativa'?'laranja':s.id==='desfecho'?'verde':'azul');
      CENA.cameraEditing.plans[s.id]={shot:s.id,intent:['gancho','fechamento','resfriamento'].includes(s.id)?'manter':s.id==='desfecho'?'continuar':'aproximar',reason:s.id==='resfriamento'?'Manter as metades fechadas torna visível a espera antes da abertura.':s.id==='gancho'?'O vão vazio e o funil estabelecem a transformação que falta.':s.id==='fechamento'?'Sustentar a posição fechada permite entender sua função contra a pressão.':'A câmera acompanha a causa narrada pelo lado frontal livre do mecanismo.'};
    }
    E={vazio:quando('gancho','vazio',.27),granulos:quando('gancho','grânulos',.62),fecha:quando('tentativa','fecha',.12),descem:quando('alimentacao','descem',.25),gira:quando('alimentacao','gira',.73),calor:quando('fusao','aquecimento',.34),recua:quando('dosagem','recua',.29),fechadas:quando('fechamento','fechadas',.35),para:quando('injecao','para',.12),avanca:quando('injecao','avança',.36),esfria:quando('resfriamento','esfria',.55),abre:quando('abertura','abre',.27),sai:quando('desfecho','sai',.22)};
    base={position:O.rosca.position.clone(),quaternion:O.rosca.quaternion.clone(),scale:O.rosca.scale.clone()};
    const rb=box(O.rosca),rs=rb.getSize(new T.Vector3()),rc=rb.getCenter(new T.Vector3());
    const sizes=[rs.x,rs.y,rs.z],axis=sizes.indexOf(Math.max(...sizes));
    const worldAxis=new T.Vector3(axis===0?1:0,axis===1?1:0,axis===2?1:0);
    if(center(O.bico).sub(rc).dot(worldAxis)<0)worldAxis.negate();
    const parent=O.rosca.parent;
    parent.updateMatrixWorld(true);
    const inv=parent.matrixWorld.clone().invert();
    shiftParent=rc.clone().addScaledVector(worldAxis,curso).applyMatrix4(inv).sub(rc.clone().applyMatrix4(inv));
    axisParent=shiftParent.clone().normalize();
    const beat=(id,start,dur,action,intensity,target,direction)=>({id,start,duration:dur,action,intensity,target,...(direction?{targetMode:'direction'}:{})});
    const firstPoint=Math.min(E.granulos,bloco('gancho').ate-.45);
    const beats=[
      beat('percebe_vazio',E.vazio,Math.max(.35,Math.min(1.35,firstPoint-E.vazio-.04)),'curiosidade',.76,O.movel),
      beat('indica_entrada',firstPoint,duration('gancho',firstPoint,1.6),'apontar',.74,O.funil,true),
      beat('tenta_fechar',E.fecha,duration('tentativa',E.fecha,2),'apontar',.76,O.movel,true),
      beat('sem_resultado',Math.max(E.fecha+2.1,bloco('tentativa').ate-1.6),1.4,'curiosidade',.73,O.fixo),
      beat('indica_funil',E.descem,Math.max(.35,Math.min(1.7,E.gira-E.descem-.08)),'apontar',.77,O.funil,true),
      beat('entende_transporte',E.gira,duration('alimentacao',E.gira,1.9),'explicar',.76,O.cilindro),
      beat('explica_fechamento',E.fechadas,duration('fechamento',E.fechadas,2.2),'explicar',.78,O.fixo),
      beat('acompanha_saida',E.sai,duration('desfecho',E.sai,2.1),'acompanhar_peca',.78,O.produto),
      beat('resultado',Math.max(E.sai+2.2,bloco('desfecho').ate-2.1),2,'descoberta',.82,O.produto)
    ];
    track=K.atuacaoV1.create({actor:operadora,beats,idle:{action:'repouso',intensity:0}});
    CENA.geometria=medirGeometria();
    const samples=new Set([0]);
    for(const s of specs){const b=bloco(s.id);for(let i=0;i<=12;i++)samples.add(b.inicio+(b.ate-b.inicio)*i/12);}
    for(const b of beats)for(const p of [0,.25,.5,.75,1])samples.add(b.start+b.duration*p);
    const envelopes={};
    for(const name of Object.keys(O))envelopes[name]=new T.Box3();
    for(const tc of [...samples].sort((a,b)=>a-b)){
      mecanismo(tc);
      for(const [name,obj] of Object.entries(O))envelopes[name].union(box(obj));
    }
    for(const s of specs){
      const union=new T.Box3();
      for(const name of s.show)union.union(envelopes[name]);
      bounds[s.id]=K.direcaoVisualV1.frameBounds([union],{padding:[.20,.12,.20]});
    }
    CENA.sincronizacao={...E};
    mecanismo(0);
  }
  function renderPlano(id,tc){
    const s=specs.find(v=>v.id===id)||specs[0],b=bloco(s.id);
    mecanismo(tc);
    const p=clamp((tc-b.inicio)/(b.ate-b.inicio)),u=smooth(p);
    const direction=s.a.map((v,i)=>v+(s.b[i]-v)*u);
    K.direcaoVisualV1.fitCamera(K.camera,[bounds[s.id]],{direction,rect:[.06,.25,.94,.59],fov:38});
    const event=quando(s.id,s.word,s.f);
    labels[s.id].em({tela:[540,350]},tc-event);
  }
  const P={};
  for(const s of specs)P[s.id]=(B,tc)=>renderPlano(s.id,tc);
  function cena(tc,t,plano){
    const b=K.blocoEm(blocos,tc),id=plano&&P[plano]?plano:(b&&P[b.plano]?b.plano:'desfecho');
    P[id](b,tc);
  }
  function capa(){renderPlano('gancho',0);}
  const CENA={montar,cena,capa,P,atoresNarrativos:{},objetosNarrativos:{}};
  window.CENA=CENA;
})();