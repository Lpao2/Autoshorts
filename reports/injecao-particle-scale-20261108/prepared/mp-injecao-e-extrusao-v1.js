// C15-P3 / Pacote 73 de 100 — Fábrica Aberta: injeção e extrusão de polímeros.
// THREE r160 global + K da Máquina Preguiça. A importação apenas registra a API.
(function () {
  'use strict';
  const T=window.THREE, K=window.K;
  if(!T||!K) throw new Error('MPInjecaoExtrusaoV1 requer window.THREE e window.K');
  if(K.MPInjecaoExtrusaoV1) throw new Error('MPInjecaoExtrusaoV1 ja registrado');
  const PI=Math.PI,TAU=2*PI;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mod=(v,d)=>((v%d)+d)%d;
  const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
  const pulse=(v,a,b,c,d)=>ease((v-a)/(b-a))*(1-ease((v-c)/(d-c)));
  const DEFAULT=Object.freeze({
    cicloInjecaoS:12,voltasRoscaInjecaoPorS:.65,voltasRoscaExtrusaoPorS:.85,
    cursoMoldeM:.87,cursoDosagemM:.22,granulosPorMaquina:30,
    zonasAquecimento:4,particulasFluxo:18,velocidadePerfilMporS:.48
  });
  function checarNum(nome,n,min,max){
    if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)
      throw new Error(nome+' deve ser numero finito de '+min+' a '+max);
  }
  function configurar(op={}){
    const p={...DEFAULT,...op};
    for(const [nome,min,max] of [
      ['cicloInjecaoS',5,90],['voltasRoscaInjecaoPorS',.05,4],
      ['voltasRoscaExtrusaoPorS',.05,5],['cursoMoldeM',.25,1.35],
      ['cursoDosagemM',.03,.35],['granulosPorMaquina',0,90],
      ['zonasAquecimento',2,6],['particulasFluxo',0,70],
      ['velocidadePerfilMporS',.05,3]
    ]) checarNum(nome,p[nome],min,max);
    for(const n of ['granulosPorMaquina','zonasAquecimento','particulasFluxo'])
      if(!Number.isInteger(p[n]))throw new Error(n+' deve ser inteiro');
    return Object.freeze(p);
  }
  const C=Object.freeze({
    azul:0x365a70,claro:0x4a7f98,painel:0x15394c,base:0x253f50,
    escuro:0x182a37,aco:0x8babbc,aluminio:0xcbdce4,cromo:0xebf2f4,
    grafite:0x485966,borracha:0x1a2832,vidro:0x9edff4,
    granulo:0xf9d7a0,plastico:0x63d3cc,plasticoClaro:0x9df0de,
    aquecer:0xff9b5c,quente:0xffca76,verde:0x6ee6b9,alerta:0xff6477,
    piso:0x788f9a,parede:0x1d3c4b,grade:0x476677,marcacao:0xd5b476,
    branca:0xf1f6fa
  });
  function fabrica(cores={}){
    const cs={...C,...cores};
    const mat=(id,o={})=>K.mat(cs[id],o);
    const m={
      azul:mat('azul',{metalness:.57,roughness:.44}),
      claro:mat('claro',{metalness:.49,roughness:.43}),
      painel:mat('painel',{roughness:.32}),
      base:mat('base',{metalness:.42,roughness:.55}),
      escuro:mat('escuro',{metalness:.36,roughness:.63}),
      aco:mat('aco',{metalness:.78,roughness:.29}),
      aluminio:mat('aluminio',{metalness:.78,roughness:.25}),
      cromo:mat('cromo',{metalness:.85,roughness:.17}),
      grafite:mat('grafite',{metalness:.62,roughness:.44}),
      borracha:mat('borracha',{roughness:.86}),
      vidro:mat('vidro',{transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide,roughness:.09}),
      granulo:mat('granulo',{roughness:.58}),
      plastico:mat('plastico',{metalness:.1,roughness:.43}),
      plasticoClaro:mat('plasticoClaro',{metalness:.13,roughness:.37}),
      aquecer:mat('aquecer',{emissive:cs.aquecer,emissiveIntensity:.37,roughness:.48}),
      quente:mat('quente',{emissive:cs.quente,emissiveIntensity:.31,roughness:.49}),
      verde:mat('verde',{emissive:cs.verde,emissiveIntensity:.17,roughness:.53}),
      alerta:mat('alerta',{emissive:cs.alerta,emissiveIntensity:.16,roughness:.48}),
      piso:mat('piso',{roughness:.89}),parede:mat('parede',{roughness:.84}),
      grade:mat('grade',{roughness:.76}),
      marcacao:mat('marcacao',{roughness:.73}),
      branca:mat('branca',{roughness:.50})
    };
    const geoBox=new T.BoxGeometry(1,1,1),geoBall=new T.SphereGeometry(1,12,9);
    const geoBar=new T.CylinderGeometry(1,1,1,12);
    function grupo(parent,pos=[0,0,0]){const g=new T.Group();g.position.set(...pos);if(parent)parent.add(g);return g;}
    function mesh(parent,geo,material,pos=[0,0,0]){
      const o=K.malha(geo,material);o.position.set(...pos);parent.add(o);return o;
    }
    // Bake physical dimensions into cached geometry. Animation scale is a
    // multiplier, never a replacement for the original centimetre-sized parts.
    const sizedGeometry=new Map();
    function sized(template,dim,shape){
      const key=shape+':'+dim.join(',');
      if(!sizedGeometry.has(key)){
        const geo=template.clone().scale(...dim);
        geo.userData.mpPhysicalDimensions={version:1,shape,dimensions:dim.slice()};
        sizedGeometry.set(key,geo);
      }
      return sizedGeometry.get(key);
    }
    function sizedMesh(parent,template,dim,shape,material,pos){
      const o=mesh(parent,sized(template,dim,shape),material,pos);
      o.onBeforeRender=()=>{
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        const size=o.geometry.boundingBox.getSize(new T.Vector3());
        const factor=shape==='ball'?2:1;
        for(let i=0;i<3;i++){
          const actual=size.getComponent(i)*Math.abs(o.scale.getComponent(i));
          if(!Number.isFinite(actual)||actual>dim[i]*factor*1.25+1e-6)
            throw new Error('Physical dimension contract: '+shape+' exceeds authored dimensions');
        }
      };
      return o;
    }
    function box(parent,dim,material,pos=[0,0,0]){
      return sizedMesh(parent,geoBox,dim,'box',material,pos);
    }
    function ball(parent,dim,material,pos=[0,0,0]){
      return sizedMesh(parent,geoBall,dim,'ball',material,pos);
    }
    function cyl(parent,rTop,rBottom,h,material,pos=[0,0,0],seg=28){
      return mesh(parent,new T.CylinderGeometry(rTop,rBottom,h,seg),material,pos);
    }
    function cylX(parent,r,h,material,pos,seg=28){
      const o=cyl(parent,r,r,h,material,pos,seg);o.rotation.z=PI/2;return o;
    }
    function arcX(parent,r,h,material,pos,start=.40,length=4.50){
      const o=mesh(parent,new T.CylinderGeometry(r,r,h,48,1,true,start,length),material,pos);
      o.rotation.z=PI/2;return o;
    }
    function torus(parent,r,tube,material,pos=[0,0,0],axis='z'){
      const o=mesh(parent,new T.TorusGeometry(r,tube,8,40),material,pos);
      if(axis==='x')o.rotation.y=PI/2;
      if(axis==='y')o.rotation.x=PI/2;
      return o;
    }
    function barra(parent,a,b,r,material){
      const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va);
      const o=mesh(parent,geoBar,material);o.position.copy(va.clone().add(vb).multiplyScalar(.5));
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
      o.scale.set(r,dir.length(),r);return o;
    }
    function rosca(parent,startX,endX,y,z,radius,passo,material){
      const root=grupo(parent,[0,y,z]);
      cylX(root,.18,endX-startX+ .16,m.cromo,[(startX+endX)/2,0,0]);
      const pontos=[],segmentos=Math.ceil((endX-startX)/passo*30);
      for(let i=0;i<=segmentos;i++){
        const u=i/segmentos,angle=TAU*(endX-startX)*u/passo;
        pontos.push(new T.Vector3(startX+(endX-startX)*u,radius*Math.cos(angle),radius*Math.sin(angle)));
      }
      const curve=new T.CatmullRomCurve3(pontos);
      mesh(root,new T.TubeGeometry(curve,segmentos*2,.052,8,false),material);
      for(const x of [startX-.18,endX+.18])cylX(root,.255,.13,m.grafite,[x,0,0]);
      return root;
    }
    function painel(parent,x,y,z){
      const g=grupo(parent,[x,y,z]);
      box(g,[.64,1.0,.38],m.claro,[0,0,0]);
      box(g,[.49,.38,.032],m.painel,[0,.17,.21]);
      for(let i=0;i<3;i++)ball(g,[.052,.052,.027],i===2?m.alerta:m.verde,[-.17+i*.16,-.23,.21]);
      box(g,[.33,.038,.032],m.aluminio,[0,-.39,.21]);
      return g;
    }
    return {m,grupo,mesh,box,ball,cyl,cylX,arcX,torus,barra,rosca,painel,geoBox,geoBall,geoBar};
  }
  function galpao(f){
    const {m,grupo,box,ball}=f,g=grupo();
    box(g,[19.6,.23,8.5],m.piso,[0,-.16,0]);
    for(let x=-9.4;x<=9.4;x+=.95)box(g,[.014,.009,8.3],m.grade,[x,-.032,0]);
    for(let z=-4.12;z<=4.1;z+=.95)box(g,[19.3,.009,.015],m.grade,[0,-.030,z]);
    box(g,[19.55,5.7,.22],m.parede,[0,2.75,-4.25]);
    for(let x=-9.1;x<=9.1;x+=2.25){
      box(g,[.115,5.55,.20],m.claro,[x,2.78,-4.12]);
      box(g,[1.21,.12,.4],m.branca,[x,5.2,-3.65]);
    }
    box(g,[19.4,.16,.32],m.claro,[0,5.26,-4.08]);
    // Faixas nas duas áreas, sem misturar a linha de injeção com a de extrusão.
    for(const x of [-4.4,4.4]){
      for(const s of [-1,1])box(g,[7.95,.014,.07],m.marcacao,[x,-.029,s*3.40]);
      for(const s of [-1,1])box(g,[.07,.014,6.84],m.marcacao,[x+s*4.02,-.027,0]);
    }
    for(const x of [-8.3,-.5,.5,8.3])for(let z=-3.07;z<3.06;z+=.53)
      box(g,[.12,.015,.33],m.marcacao,[x,-.025,z]);
    const indicadores=[];
    for(const x of [-7.65,7.65]){
      const p=grupo(g,[x,4.60,-3.83]);
      box(p,[1.20,.42,.17],m.painel,[0,0,0]);
      for(let j=0;j<5;j++)indicadores.push(ball(p,[.054,.054,.023],j%2?m.verde:m.aquecer,[-.41+.205*j,0,.115]));
    }
    return {g,indicadores};
  }
  function moduloBase(f,parent){
    const {m,box,cylX}=f;
    box(parent,[7.45,.37,2.55],m.base,[0,.27,0]);
    for(const x of [-3.16,3.16])for(const z of [-.97,.97]){
      box(parent,[.31,.30,.29],m.grafite,[x,.08,z]);
      box(parent,[.37,.065,.34],m.borracha,[x,.025,z]);
    }
    box(parent,[6.94,.12,2.26],m.claro,[0,.54,0]);
    for(const x of [-2.75,2.75]){
      box(parent,[.24,.42,2.30],m.azul,[x,.78,0]);
      cylX(parent,.14,.26,m.aluminio,[x,.88,1.17]);
    }
  }
  function alimentador(f,parent,x,y,z,p){
    const {m,grupo,box,cyl,ball,torus}=f,g=grupo(parent,[x,y,z]);
    // Funil com cone inferior e corpo cilíndrico; pellets visíveis dentro.
    cyl(g,.68,.45,.65,m.claro,[0,1.02,0],30);
    cyl(g,.44,.11,.68,m.aluminio,[0,.36,0],28);
    cyl(g,.12,.12,.24,m.escuro,[0,-.12,0],20);
    torus(g,.67,.047,m.cromo,[0,1.35,0],'y');
    const janela=cyl(g,.60,.60,.12,m.vidro,[0,1.18,0],30);
    const pellets=[];
    for(let i=0;i<p.granulosPorMaquina;i++){
      const a=2.3999632297*i,rr=.07+.37*Math.sqrt((i+.5)/Math.max(1,p.granulosPorMaquina));
      pellets.push(ball(g,[.056,.05,.055],m.granulo,[rr*Math.cos(a),.77+.07*(i%6),rr*Math.sin(a)]));
    }
    const fluxo=[];
    for(let i=0;i<Math.min(12,p.particulasFluxo);i++)
      fluxo.push(ball(g,[.042,.045,.04],m.granulo,[0,0,0]));
    function atualizar(t){
      fluxo.forEach((o,i)=>{
        const v=mod(.37*t+i*.173,1);
        o.position.set(.032*Math.sin(i*1.4),.65-v*.90,.028*Math.cos(i*1.7));
        o.visible=v<.92;
      });
      return {pellets:pellets.length};
    }
    return {g,pellets,fluxo,janela,atualizar};
  }
  function barril(f,parent,p,info){
    const {m,grupo,box,cylX,arcX,torus,rosca,ball}=f;
    const {y,z,start,end}=info,g=grupo(parent);
    const mid=(start+end)/2,comprimento=end-start;
    box(g,[comprimento+.18,.29,.54],m.grafite,[mid,y-.54,z]);
    for(const x of [start+.1,mid,end-.1]){
      box(g,[.19,.53,.48],m.claro,[x,y-.34,z]);
      box(g,[.34,.14,.72],m.base,[x,y-.12,z]);
    }
    cylX(g,.45,comprimento+.18,m.grafite,[mid,y,z]);
    // Vista em corte da camisa superior/frontal, permitindo inspecionar a rosca.
    arcX(g,.48,comprimento+.18,m.vidro,[mid,y,z],.32,4.50);
    const heaters=[];
    for(let i=0;i<p.zonasAquecimento;i++){
      const x=start+(i+.5)*comprimento/p.zonasAquecimento;
      torus(g,.525,.043,i%2?m.aquecer:m.quente,[x,y,z],'x');
      const faixa=box(g,[comprimento/p.zonasAquecimento-.07,.13,.10],i%2?m.aquecer:m.quente,
        [x,y+.505,z-.03]);
      heaters.push(faixa);
    }
    const parafus=rosca(g,start+.20,end-.16,y,z,.31,.42,m.aluminio);
    const marcadores=[];
    for(let i=0;i<p.particulasFluxo;i++){
      const o=ball(g,[.055,.053,.055],i%4===0?m.granulo:m.plastico,[0,0,0]);
      marcadores.push(o);
    }
    function atualizar(t,velocidadeRotacao,deslocamento=0){
      parafus.rotation.x=TAU*velocidadeRotacao*t;
      parafus.position.x=deslocamento;
      marcadores.forEach((o,i)=>{
        const u=mod(t*.14+i/Math.max(1,marcadores.length),1);
        const a=TAU*(u*2+i*.11),x=start+.16+u*(comprimento-.32);
        o.position.set(x,y+.17*Math.sin(a),z+.17*Math.cos(a));
        o.visible=true;o.scale.setScalar(.74+.26*u);
      });
      heaters.forEach((o,i)=>o.scale.y=1+.16*Math.sin(t*2.2+i*.9));
      return {giroRad:parafus.rotation.x,deslocamento};
    }
    return {g,heaters,parafus,marcadores,atualizar};
  }
  function injetora(f,p){
    const {m,grupo,box,cyl,cylX,torus,ball,barra}=f,g=grupo();
    moduloBase(f,g);
    // Unidade de plastificação: rosca que dosa e empurra material fundido.
    const barrilInj=barril(f,g,p,{y:2.54,z:-.22,start:-2.48,end:.68});
    const funil=alimentador(f,g,-2.13,3.01,-.22,p);
    const motor=grupo(g,[-3.12,2.54,-.22]);
    box(motor,[.89,.90,.92],m.claro,[0,0,0]);
    for(let j=0;j<7;j++)box(motor,[.70,.043,.95],m.azul,[0,-.27+j*.088,0]);
    cylX(motor,.28,.30,m.cromo,[.52,0,0]);
    const bico=grupo(g,[.95,2.54,-.22]);
    cylX(bico,.32,.37,m.aluminio,[0,0,0]);
    cylX(bico,.15,.39,m.cromo,[.37,0,0]);
    cylX(bico,.08,.11,m.quente,[.59,0,0]);
    // Conjunto de fechamento: placa fixa à esquerda e móvel à direita.
    for(const x of [1.77,3.35]){
      box(g,[.25,2.15,1.65],m.azul,[x,2.16,-.19]);
      box(g,[.24,1.87,1.38],m.aco,[x,2.13,-.18]);
    }
    const fixo=grupo(g,[1.94,2.20,-.19]);
    box(fixo,[.36,1.47,1.37],m.aluminio,[0,0,0]);
    box(fixo,[.10,.85,.78],m.grafite,[.24,0,0]);
    cylX(fixo,.41,.11,m.escuro,[.29,0,0]);
    torus(fixo,.39,.037,m.cromo,[.365,0,0],'x');
    const movel=grupo(g,[2.48,2.20,-.19]);
    box(movel,[.44,1.48,1.38],m.aluminio,[0,0,0]);
    box(movel,[.10,.85,.78],m.grafite,[-.28,0,0]);
    cylX(movel,.31,.08,m.cromo,[-.35,0,0]);
    for(const z of [-.61,.61])for(const y of [1.52,2.88]){
      const zLocal=z-.19;
      // Colunas de guia horizontais nas laterais do molde.
      cylX(g,.062,1.86,m.cromo,[2.66,y,zLocal]);
    }
    const prensa=grupo(g,[3.17,2.2,-.19]);
    box(prensa,[.68,1.75,1.55],m.claro,[0,0,0]);
    const haste=cylX(prensa,.20,.81,m.cromo,[-.71,0,0]);
    const motorClampe=box(g,[.68,.60,.75],m.azul,[3.45,1.00,.63]);
    const produto=grupo(g,[2.29,2.20,-.19]);
    // Uma pequena tampa injetada: miolo, aro e pinos. Aparição é ilustrativa.
    cylX(produto,.33,.105,m.plastico,[0,0,0]);
    torus(produto,.30,.043,m.plasticoClaro,[.06,0,0],'x');
    for(let j=0;j<6;j++){
      const a=j*TAU/6;
      ball(produto,[.043,.043,.043],m.plasticoClaro,[.085,.21*Math.sin(a),.21*Math.cos(a)]);
    }
    const ejetores=[];
    for(const y of [-.17,.17])for(const z of [-.17,.17])
      ejetores.push(cylX(movel,.034,.34,m.cromo,[-.45,y,z]));
    const gotas=[];
    for(let i=0;i<10;i++)gotas.push(ball(g,[.04,.04,.04],m.plastico,[0,0,0]));
    const ctrl=f.painel(g,-3.18,1.55,1.02);
    function atualizar(t){
      const u=mod(t/p.cicloInjecaoS,1),
        fechar=ease(u/.18),abrir=ease((u-.70)/.16),
        abertura=1-fechar+abrir;
      // Começa e termina aberto. O molde fecha para a fase de enchimento/resfriamento.
      const dist=p.cursoMoldeM*clamp(abertura);
      movel.position.x=2.48+dist;
      prensa.position.x=.60*dist;
      haste.scale.x=1+.2*dist;
      const injecao=pulse(u,.23,.36,.51,.62),
        avancar=ease((u-.26)/.19),retornar=ease((u-.62)/.10);
      const deslocamento=-p.cursoDosagemM*clamp(avancar-retornar);
      const barrel=barrilInj.atualizar(t,p.voltasRoscaInjecaoPorS,deslocamento);
      funil.atualizar(t);
      const preenchido=ease((u-.30)/.19),liberar=ease((u-.87)/.08);
      produto.visible=u>=.29&&u<.98;
      produto.scale.setScalar(Math.max(.07,preenchido)*(1-.16*liberar));
      produto.position.x=2.29+(u>.84?.77*ease((u-.85)/.12):0);
      ejetores.forEach(o=>o.position.x=-.45-.12*ease((u-.83)/.12));
      gotas.forEach((o,i)=>{
        const life=mod((u-.89)*8+i*.113,1);
        const active=u>.87&&u<.99;
        o.visible=active;
        o.position.set(2.63+.78*life,2.10+.12*Math.sin(i*2.4)+.18*life,
          -.19+.27*Math.cos(i*2.4));
        o.scale.setScalar(.5+.5*(1-life));
      });
      return {fase: u,aberturaMoldeM:dist,materialPreenchido:preenchido,
        injecaoVisual:injecao,giroRoscaRad:barrel.giroRad,cursoRoscaM:deslocamento};
    }
    return {g,barril:barrilInj,funil,motor,bico,fixo,movel,prensa,produto,gotas,ctrl,atualizar};
  }
  function extrusora(f,p){
    const {m,grupo,box,cyl,cylX,torus,ball,barra}=f,g=grupo();
    moduloBase(f,g);
    const barrilExt=barril(f,g,p,{y:2.37,z:-.18,start:-2.53,end:.98});
    const funil=alimentador(f,g,-2.16,2.84,-.18,p);
    const motor=grupo(g,[-3.12,2.37,-.18]);
    box(motor,[.90,.85,.86],m.claro);
    for(let j=0;j<7;j++)box(motor,[.74,.039,.89],m.azul,[0,-.27+j*.087,0]);
    cylX(motor,.25,.28,m.cromo,[.51,0,0]);
    // Matriz de extrusão: perfil sai continuamente da abertura.
    const matriz=grupo(g,[1.16,2.37,-.18]);
    cylX(matriz,.38,.36,m.aluminio,[0,0,0]);
    torus(matriz,.35,.041,m.cromo,[.20,0,0],'x');
    const boca=box(matriz,[.10,.24,.42],m.grafite,[.26,0,0]);
    const interior=box(matriz,[.085,.11,.25],m.plasticoClaro,[.32,0,0]);
    // Perfis em pedaços de comprimento variável, para representar saída contínua.
    const perfis=[];
    for(let j=0;j<10;j++){
      const peca=box(g,[.52,.10,.25],m.plastico,[0,2.37,-.18]);
      perfis.push(peca);
    }
    // Dois rolos de tração e uma esteira de saída.
    const tracao=grupo(g,[2.45,2.33,-.18]);
    const rolos=[];
    for(const y of [-.27,.27]){
      const r=cyl(tracao,.24,.24,.78,m.grafite,[0,y,0],30);
      r.rotation.x=PI/2;rolos.push(r);
      torus(tracao,.24,.036,m.aluminio,[0,y,.43]);
    }
    box(g,[2.3,.12,.92],m.escuro,[2.24,1.29,-.16]);
    for(let j=0;j<6;j++){
      const x=1.26+j*.38;
      const r=cyl(g,.10,.10,.76,m.aco,[x,1.41,-.16],20);r.rotation.x=PI/2;
    }
    for(const z of [-.65,.33])box(g,[2.7,.09,.08],m.aluminio,[2.12,1.46,z]);
    const guia=grupo(g,[3.22,2.38,-.18]);
    box(guia,[.19,.74,.67],m.claro,[0,0,0]);
    box(guia,[.22,.15,.34],m.aluminio,[0,0,0]);
    const corte=box(guia,[.055,.36,.37],m.cromo,[.12,.48,0]);
    const pacotes=[];
    for(let j=0;j<6;j++)pacotes.push(box(g,[.21,.11,.25],m.plasticoClaro,[0,1.54,-.18]));
    const ctrl=f.painel(g,-3.18,1.55,.98);
    function atualizar(t){
      const barr=barrilExt.atualizar(t,p.voltasRoscaExtrusaoPorS);
      funil.atualizar(t);
      const v=p.velocidadePerfilMporS;
      perfis.forEach((o,j)=>{
        const period=2.1,phase=mod(t*v+j*period/10,period);
        const x=1.57+phase;
        o.position.x=x;o.scale.x=.5;
        o.visible=x<3.45;
      });
      rolos.forEach((r,j)=>r.rotation.y=(j?-1:1)*t*v/.24);
      const cic=mod(t*1.25,1);
      corte.position.y=.48-.41*pulse(cic,.55,.68,.80,.92);
      pacotes.forEach((o,j)=>{
        const u=mod(t*.48+j*.29,1);
        o.position.set(1.7+1.8*u,1.55,-.18+.04*Math.sin(j));
        o.visible=u<.98;
      });
      return {velocidadePerfilMporS:v,giroRoscaRad:barr.giroRad,passoCorte:cic};
    }
    return {g,barril:barrilExt,funil,motor,matriz,boca,interior,perfis,tracao,rolos,guia,corte,pacotes,ctrl,atualizar};
  }
  function criar(op={}){
    const p=configurar(op.parametros||{});
    const escala=op.escala===undefined?1:op.escala;
    checarNum('escala',escala,.1,3);
    const pos=op.posicao||[0,0,0];
    if(!Array.isArray(pos)||pos.length!==3||!pos.every(v=>typeof v==='number'&&Number.isFinite(v)))
      throw new Error('posicao precisa de tres coordenadas finitas');
    const f=fabrica(op.cores||{}),raiz=f.grupo(K.scene,pos),luzes=[];
    raiz.scale.setScalar(escala);
    const ambiente=galpao(f);raiz.add(ambiente.g);
    const injecao=injetora(f,p);injecao.g.position.set(-4.40,0,0);raiz.add(injecao.g);
    const extrusao=extrusora(f,p);extrusao.g.position.set(4.40,0,0);raiz.add(extrusao.g);
    // Iluminação física simples; apenas três luzes do conjunto.
    function luz(cor,intensidade,xyz){
      const l=new T.DirectionalLight(cor,intensidade);l.position.set(...xyz);
      l.target.position.set(0,2,0);raiz.add(l,l.target);luzes.push(l);return l;
    }
    const chave=luz(0xf8fdff,op.luzPrincipal??2.12,[-8,11,9]);
    luz(0x9ad8ff,op.luzPreenchimento??1.05,[9,9,7]);
    luz(0xffc694,op.luzRecorte??.42,[1,8,-7]);
    chave.castShadow=true;chave.shadow.mapSize.set(2048,2048);
    Object.assign(chave.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.2,far:55});
    chave.shadow.bias=-.0002;chave.shadow.normalBias=.016;chave.shadow.radius=3;
    const cameras=Object.freeze({
      conjunto:{pos:[0,8.7,36.2],alvo:[0,2.31,0],fov:51},
      injetora:{pos:[-4.40,5.9,15.2],alvo:[-4.4,2.5,-.15],fov:43},
      funilInjecao:{pos:[-6.40,6.4,6.8],alvo:[-6.52,3.78,-.18],fov:36},
      roscaInjecao:{pos:[-5.30,3.60,8.0],alvo:[-5.35,2.55,-.16],fov:39},
      aquecimentoInjecao:{pos:[-4.65,4.15,8.8],alvo:[-4.35,2.62,-.18],fov:38},
      bico:{pos:[-2.95,3.60,5.35],alvo:[-3.44,2.54,-.18],fov:37},
      moldeFechado:{pos:[-1.64,4.20,7.35],alvo:[-2.03,2.20,-.19],fov:38},
      moldeAberto:{pos:[-1.38,3.95,8.10],alvo:[-1.83,2.20,-.19],fov:38},
      pecaInjetada:{pos:[-1.70,3.38,5.20],alvo:[-2.04,2.24,-.17],fov:31},
      extrusora:{pos:[4.4,5.70,15.3],alvo:[4.40,2.46,-.1],fov:42},
      funilExtrusao:{pos:[2.3,6.25,6.70],alvo:[2.24,3.75,-.17],fov:36},
      roscaExtrusao:{pos:[4.22,3.65,7.4],alvo:[4.17,2.37,-.18],fov:37},
      aquecimentoExtrusao:{pos:[4.50,4.05,8.35],alvo:[4.5,2.44,-.18],fov:38},
      matrizExtrusao:{pos:[5.65,3.58,5.8],alvo:[5.7,2.37,-.18],fov:35},
      perfilContinuo:{pos:[6.68,3.45,8.20],alvo:[6.67,2.3,-.18],fov:37},
      tracaoCorte:{pos:[7.4,4.0,7.35],alvo:[7.13,2.15,-.18],fov:38},
      comparacao:{pos:[0,7.4,25.9],alvo:[0,2.45,-.10],fov:50}
    });
    let descartado=false;
    function atualizar(tempo=0){
      if(descartado)throw new Error('Pacote ja descartado');
      if(typeof tempo!=='number'||!Number.isFinite(tempo))throw new Error('tempo precisa ser finito');
      const t=Math.max(0,tempo);
      const inj=injecao.atualizar(t),ext=extrusao.atualizar(t);
      ambiente.indicadores.forEach((o,i)=>o.scale.setScalar(.83+.20*(.5+.5*Math.sin(t*2.1+i*.47))));
      return {tempo:t,injecao:inj,extrusao:ext,
        aviso:'Esquemas didaticos: nao calculam temperatura, pressao, vazao, reologia nem conformidade industrial.'};
    }
    function camera(nome='conjunto',tempo=0){
      if(descartado)throw new Error('Pacote ja descartado');
      const c=cameras[nome];if(!c)throw new Error('Camera desconhecida: '+nome);
      raiz.updateMatrixWorld(true);
      const xyz=raiz.localToWorld(new T.Vector3(...c.pos)),alvo=raiz.localToWorld(new T.Vector3(...c.alvo));
      if(typeof tempo==='number'&&Number.isFinite(tempo))xyz.x+=.012*Math.sin(tempo*.10)*escala;
      K.camera.position.copy(xyz);K.camera.lookAt(alvo);K.camera.fov=c.fov;K.camera.updateProjectionMatrix();
    }
    function dispose(){
      if(descartado)return;
      descartado=true;K.scene.remove(raiz);
      const geos=new Set([f.geoBox,f.geoBall,f.geoBar]),mats=new Set(Object.values(f.m));
      raiz.traverse(o=>{
        if(o.geometry)geos.add(o.geometry);
        if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(v=>mats.add(v));
      });
      geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
      luzes.forEach(l=>{if(l.shadow&&l.shadow.map)l.shadow.map.dispose();});
    }
    atualizar(0);
    return {g:raiz,ambiente,injecao,extrusao,parametros:p,cameras,atualizar,camera,dispose,
      unidade:'metro',versao:1};
  }
  K.MPInjecaoExtrusaoV1=Object.freeze({criar,configurar,versao:1,tema:'Injeção e extrusão'});
})();
