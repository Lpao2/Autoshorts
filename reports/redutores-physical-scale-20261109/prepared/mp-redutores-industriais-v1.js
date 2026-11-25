// C15-P4 / Pacote 74/100: redutor de duas etapas, engrenagens, eixos e mancais.
// Compatível com window.THREE r160 e window.K. O carregamento só registra a API.
(function () {
  'use strict';
  const T = window.THREE, K = window.K;
  if (!T || !K) throw new Error('MPRedutoresIndustriaisV1 requer window.THREE e window.K');
  if (K.MPRedutoresIndustriaisV1) throw new Error('MPRedutoresIndustriaisV1 ja registrado');
  const PI = Math.PI, TAU = PI*2;
  const N = Object.freeze({entrada:16,intermediaria:32,pinhao2:14,saida:42});
  const MODULO = .065; // módulo geométrico conceitual, em metros, sem certificação dimensional.
  const C = Object.freeze({
    azul:0x345a77, azulClaro:0x659cb8, escuro:0x142d3d, base:0x243f52,
    prata:0xc2d0db, aco:0x829baa, grafite:0x455561, metal:0xdce4e7,
    bronze:0xe0aa4d, ouro:0xf6cd78, verde:0x6ce5a8, ciano:0x65d8e6,
    amarelo:0xf5cd5d, laranja:0xff9b5c, alerta:0xff6576, vidro:0xa8e4f3,
    oleo:0x287bb4, piso:0x657f8d, parede:0x214154, grade:0x496a7b,
    faixa:0xe2b862, branco:0xf4f7fa, borracha:0x1c2a35
  });
  const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mod = (v,d)=>((v%d)+d)%d;
  function numero(nome,n,min,max) {
    if(typeof n!=='number' || !Number.isFinite(n) || n<min || n>max)
      throw new Error(nome+' deve ser finito entre '+min+' e '+max);
  }
  const DEFAULT = Object.freeze({rpmEntrada:90,bolhasOleo:18,transparenciaTampa:.18,
    amplitudeVibracaoM:.004,mostrarCarenagem:true});
  function configurar(op={}) {
    const p={...DEFAULT,...op};
    numero('rpmEntrada',p.rpmEntrada,1,180);
    numero('bolhasOleo',p.bolhasOleo,0,60);
    if(!Number.isInteger(p.bolhasOleo)) throw new Error('bolhasOleo deve ser inteiro');
    numero('transparenciaTampa',p.transparenciaTampa,.06,.8);
    numero('amplitudeVibracaoM',p.amplitudeVibracaoM,0,.012);
    if(typeof p.mostrarCarenagem!=='boolean')throw new Error('mostrarCarenagem deve ser booleano');
    return Object.freeze(p);
  }
  function fabrica(p,cores={}) {
    const cs={...C,...cores};
    const mat=(id,opts={})=>K.mat(cs[id],opts);
    const m={
      azul:mat('azul',{metalness:.57,roughness:.39}),
      azulClaro:mat('azulClaro',{metalness:.46,roughness:.45}),
      escuro:mat('escuro',{metalness:.28,roughness:.58}),
      base:mat('base',{metalness:.48,roughness:.50}),
      prata:mat('prata',{metalness:.76,roughness:.28}),
      aco:mat('aco',{metalness:.77,roughness:.31}),
      grafite:mat('grafite',{metalness:.62,roughness:.47}),
      metal:mat('metal',{metalness:.81,roughness:.24}),
      bronze:mat('bronze',{metalness:.61,roughness:.31}),
      ouro:mat('ouro',{metalness:.58,roughness:.36}),
      verde:mat('verde',{emissive:cs.verde,emissiveIntensity:.15,roughness:.45}),
      ciano:mat('ciano',{emissive:cs.ciano,emissiveIntensity:.17,roughness:.43}),
      amarelo:mat('amarelo',{roughness:.47}),
      laranja:mat('laranja',{emissive:cs.laranja,emissiveIntensity:.20,roughness:.51}),
      alerta:mat('alerta',{emissive:cs.alerta,emissiveIntensity:.20}),
      vidro:mat('vidro',{transparent:true,opacity:p.transparenciaTampa,
        depthWrite:false,side:T.DoubleSide,roughness:.09}),
      oleo:mat('oleo',{transparent:true,opacity:.52,depthWrite:false,roughness:.24}),
      piso:mat('piso',{roughness:.89}),parede:mat('parede',{roughness:.82}),
      grade:mat('grade',{roughness:.69}),faixa:mat('faixa',{roughness:.58}),
      branco:mat('branco',{roughness:.48}),borracha:mat('borracha',{roughness:.78})
    };
    const geoBox=new T.BoxGeometry(1,1,1),geoBall=new T.SphereGeometry(1,12,10);
    function grupo(parent,pos=[0,0,0]){const g=new T.Group();g.position.set(...pos);if(parent)parent.add(g);return g;}
    function mesh(parent,geo,material,pos=[0,0,0]) {
      const o=K.malha(geo,material);o.position.set(...pos);parent.add(o);return o;
    }
    function box(parent,size,material,pos=[0,0,0]) {
      const o=mesh(parent,geoBox,material,pos);o.scale.set(...size);o.userData.mpPhysicalBaseScale=o.scale.toArray();return o;
    }
    function ball(parent,size,material,pos=[0,0,0]) {
      const o=mesh(parent,geoBall,material,pos);o.scale.set(...size);o.userData.mpPhysicalBaseScale=o.scale.toArray();return o;
    }
    function cyl(parent,r1,r2,len,material,pos=[0,0,0],seg=24) {
      return mesh(parent,new T.CylinderGeometry(r1,r2,len,seg),material,pos);
    }
    function cylZ(parent,r,len,material,pos=[0,0,0],seg=28){
      const c=cyl(parent,r,r,len,material,pos,seg);c.rotation.x=PI/2;return c;
    }
    function ringZ(parent,r,tube,material,pos=[0,0,0]) {
      return mesh(parent,new T.TorusGeometry(r,tube,8,40),material,pos);
    }
    function barra(parent,a,b,r,material){
      const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va);
      const o=mesh(parent,new T.CylinderGeometry(r,r,d.length(),10),material);
      o.position.copy(va.clone().add(vb).multiplyScalar(.5));
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());return o;
    }
    return {m,grupo,mesh,box,ball,cyl,cylZ,ringZ,barra,geoBox,geoBall};
  }
  function galpao(f){
    const {m,grupo,box,ball}=f,g=grupo();
    box(g,[12.8,.24,9.2],m.piso,[0,-.17,0]);
    for(let x=-6.05;x<6.0;x+=.82)box(g,[.012,.01,8.94],m.grade,[x,-.043,0]);
    for(let z=-4.30;z<4.40;z+=.85)box(g,[12.45,.01,.012],m.grade,[0,-.04,z]);
    box(g,[12.7,6.3,.20],m.parede,[0,3.02,-4.50]);
    for(let x=-5.88;x<5.90;x+=1.9){
      box(g,[.10,5.9,.2],m.azul,[x,2.92,-4.38]);
      box(g,[.8,.12,.28],m.branco,[x,5.54,-4.1]);
    }
    for(const s of [-1,1]){
      box(g,[10.9,.014,.065],m.faixa,[0,-.036,s*3.70]);
      box(g,[.065,.014,7.40],m.faixa,[s*5.52,-.036,0]);
    }
    const leds=[];
    const painel=grupo(g,[4.75,3.96,-3.70]);
    box(painel,[1.7,.89,.12],m.escuro,[0,0,0]);
    box(painel,[1.46,.54,.05],m.azulClaro,[0,.12,.092]);
    for(let i=0;i<5;i++)leds.push(ball(painel,[.065,.065,.026],i%2?m.verde:m.ciano,[-.49+.25*i,-.25,.12]));
    const graficas=[];
    for(let i=0;i<9;i++)graficas.push(box(painel,[.09,.13,.032],i%3===0?m.amarelo:m.verde,[-.58+i*.145,.10,.14]));
    return {g,leds,graficas};
  }
  // Contorno de uma engrenagem externa: dentes simplificados, furo central e espessura real.
  // Não utiliza involuta CAD, folga mecânica ou tolerâncias industriais.
  function engrenagem(f,parent,centro,dentes,modulo,espessura,material,op={}) {
    const p=TAU/dentes,pitch=dentes*modulo/2;
    const raiz=pitch-.47*modulo,topo=pitch+.53*modulo;
    const sh=new T.Shape();
    const fracs=[0,.11,.20,.40,.60,.80,.89,1];
    const rs=[raiz,raiz,topo,topo,topo,topo,raiz,raiz];
    for(let k=0;k<dentes;k++)for(let j=0;j<fracs.length-1;j++){
      const a=(k+fracs[j])*p,r=rs[j],x=r*Math.cos(a),y=r*Math.sin(a);
      if(k===0&&j===0)sh.moveTo(x,y);else sh.lineTo(x,y);
    }
    sh.closePath();
    const hole=new T.Path();hole.absarc(0,0,.132,0,TAU,true);sh.holes.push(hole);
    const geo=new T.ExtrudeGeometry(sh,{depth:espessura,steps:1,
      bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:8});
    const g=f.grupo(parent,centro);
    const rotor=f.mesh(g,geo,material,[0,0,-espessura/2]);
    f.cylZ(g,pitch*.38,espessura+.13,f.m.aco,[0,0,0]);
    f.cylZ(g,.21,espessura+.28,op.cubo||f.m.bronze,[0,0,0]);
    // Furos de alívio tornam o desenho legível em planos fechados.
    const aliviamentos=[];
    const n=op.furos||0;
    if(n)for(let i=0;i<n;i++){
      const a=TAU*i/n,rr=pitch*.62;
      aliviamentos.push(f.ringZ(g,.095,.018,f.m.grafite,[rr*Math.cos(a),rr*Math.sin(a),espessura*.52]));
    }
    const marca=f.box(g,[pitch*.34,.065,.06],op.marca||f.m.amarelo,[pitch*.58,0,espessura/2+.055]);
    return {g,rotor,marca,pitchRadius:pitch,dentes,espessura,aliviamentos};
  }
  function mancal(f,parent,x,y,z,frente) {
    const {m,grupo,box,cyl,cylZ,ringZ,ball}=f,g=grupo(parent,[x,y,z]);
    // Pedestal + mancal de rolamento. Os anéis internos giram solidários ao eixo.
    box(g,[.82,.19,.43],m.azul,[0,-.62,0]);
    box(g,[.53,.65,.42],m.azul,[0,-.30,0]);
    cylZ(g,.42,.43,m.aco,[0,0,0]);
    cylZ(g,.32,.46,m.escuro,[0,0,.003]);
    ringZ(g,.36,.043,m.metal,[0,0,frente?.245:-.245]);
    const interno=grupo(g,[0,0,frente?.28:-.28]);
    ringZ(interno,.20,.050,m.bronze,[0,0,0]);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      ball(interno,[.052,.052,.046],m.prata,[.29*Math.cos(a),.29*Math.sin(a),0]);
    }
    for(const sx of [-.25,.25])for(const sz of [-.13,.13]){
      cyl(g,.062,.062,.07,m.metal,[sx,-.69,sz],12);
    }
    return {g,interno,frente};
  }
  function montagem(f,p){
    const {m,grupo,box,ball,cyl,cylZ,ringZ,barra}=f;
    const g=grupo(),carcaca=grupo(g),estrutura=grupo(g);
    // Bandeja de óleo e base com pés antivibração.
    box(estrutura,[6.65,.40,4.42],m.base,[-.14,.30,0]);
    box(estrutura,[6.42,.13,4.16],m.azulClaro,[-.14,.56,0]);
    for(const x of [-2.9,2.66])for(const z of [-1.81,1.81]){
      box(estrutura,[.64,.27,.55],m.grafite,[x,.015,z]);
      box(estrutura,[.73,.058,.60],m.borracha,[x,-.064,z]);
      cyl(estrutura,.07,.07,.08,m.metal,[x,.63,z],12);
    }
    box(estrutura,[5.98,.16,3.52],m.oleo,[-.14,.67,-.01]);
    // Caixa aberta por cima e janela frontal transparente removível.
    box(carcaca,[6.26,.65,.21],m.azul,[-.14,.91,-1.95]);
    box(carcaca,[6.26,.32,.21],m.azul,[-.14,4.05,-1.95]);
    box(carcaca,[6.02,2.66,.12],m.vidro,[-.14,2.47,-1.95]);
    box(carcaca,[.24,3.30,3.90],m.azul,[-3.24,2.40,0]);
    box(carcaca,[.24,3.30,3.90],m.azul,[2.96,2.40,0]);
    // Teto em quadro aberto, para a câmera superior enxergar os engrenamentos.
    for(const z of [-2.02,2.02])box(carcaca,[6.48,.17,.15],m.prata,[-.14,4.29,z]);
    for(const x of [-3.31,3.03])box(carcaca,[.15,.17,3.95],m.prata,[x,4.29,0]);
    const visores=[];
    for(const z of [1.98,-1.78])visores.push(box(carcaca,[6.05,3.15,.12],m.vidro,[-.14,2.38,z]));
    const parafusos=[];
    for(const z of [-1.76,2.035])for(const x of [-2.82,0,2.55])for(const y of [.94,3.77])
      parafusos.push(cylZ(carcaca,.058,.055,m.metal,[x,y,z],12));
    // Superfície do óleo vista através do corte; nível meramente ilustrativo.
    const oleo=box(g,[5.89,.045,3.42],m.oleo,[-.14,.77,0]);
    const eixos=[-2.28,-.72,1.10];const altura=2.50;
    const eixosVisuais=[],mancais=[],ponteiros=[];
    for(let idx=0;idx<3;idx++){
      const x=eixos[idx],shaft=grupo(g,[x,altura,0]);
      cylZ(shaft,.155,3.59,m.aco,[0,0,0]);
      for(const z of [-1.20,1.26])ringZ(shaft,.21,.032,m.metal,[0,0,z]);
      cylZ(shaft,.21,.48,idx===0?m.bronze:m.prata,[0,0,1.77]);
      // Ponteiro frontal: marca de revolução presa ao eixo.
      const pointer=grupo(shaft,[0,0,1.97]);
      ringZ(pointer,.28,.027,idx===0?m.laranja:idx===1?m.ciano:m.verde);
      box(pointer,[.33,.05,.09],idx===0?m.laranja:idx===1?m.ciano:m.verde,[.155,0,.022]);
      ball(pointer,[.060,.060,.060],m.metal,[.31,0,.035]);
      ponteiros.push(pointer);eixosVisuais.push(shaft);
      for(const z of [-1.46,1.46]){
        const b=mancal(f,g,x,altura,z,z>0);mancais.push(b);
      }
    }
    // Engrenagens em dois planos axiais, sem choques entre pares.
    const entrada=engrenagem(f,g,[eixos[0],altura,-.65],N.entrada,MODULO,.36,m.bronze,{marca:m.laranja});
    const intermediaria=engrenagem(f,g,[eixos[1],altura,-.65],N.intermediaria,MODULO,.36,m.prata,{furos:6,marca:m.ciano});
    const pinhao2=engrenagem(f,g,[eixos[1],altura,.64],N.pinhao2,MODULO,.36,m.bronze,{marca:m.ciano});
    const saida=engrenagem(f,g,[eixos[2],altura,.64],N.saida,MODULO,.36,m.prata,{furos:8,marca:m.verde});
    // Separadores/arruelas axiais fixos aos eixos.
    for(const [x,z] of [[eixos[0],-.65],[eixos[1],-.65],[eixos[1],.64],[eixos[2],.64]]){
      ringZ(g,.27,.037,m.metal,[x,altura,z+.28]);
      ringZ(g,.27,.037,m.metal,[x,altura,z-.28]);
    }
    // Motor alinhado com o eixo de entrada, atrás da caixa.
    const motor=grupo(g,[eixos[0],altura,-2.71]);
    cylZ(motor,.59,1.10,m.azulClaro,[0,0,-.24]);
    for(let k=0;k<12;k++){
      const a=k*TAU/12;
      const fin=box(motor,[.29,.055,1.08],m.azul,[.58*Math.cos(a),.58*Math.sin(a),-.24]);
      fin.rotation.z=a;
    }
    cylZ(motor,.65,.16,m.escuro,[0,0,-.82]);
    cylZ(motor,.20,.22,m.metal,[0,0,-.99]);
    ringZ(motor,.30,.030,m.ciano,[0,0,.40]);
    // Carga na saída: acoplamento e disco volumoso na frente da caixa.
    const carga=grupo(g,[eixos[2],altura,2.63]);
    cylZ(carga,.28,.54,m.bronze,[0,0,-.14]);
    const volante=grupo(carga,[0,0,.29]);
    cylZ(volante,.89,.24,m.grafite);
    ringZ(volante,.81,.077,m.laranja,[0,0,.15]);
    for(let k=0;k<8;k++){
      const a=TAU*k/8;
      ball(volante,[.080,.08,.046],m.metal,[.65*Math.cos(a),.65*Math.sin(a),.145]);
    }
    for(let k=0;k<6;k++){
      const a=TAU*k/6;
      barra(volante,[0,0,.17],[.63*Math.cos(a),.63*Math.sin(a),.17],.049,m.prata);
    }
    // Legibilidade didática: barras de alimentação e sinalização independentes.
    const indicadores=[];
    for(let j=0;j<3;j++){
      const h=grupo(g,[-2.48+2.02*j,.96,2.21]);
      box(h,[1.64,.32,.16],m.escuro);
      for(let k=0;k<6;k++)indicadores.push(box(h,[.16,.15,.035],
        j===0?m.laranja:j===1?m.ciano:m.verde,[-.55+k*.21,0,.112]));
    }
    const oleoGotas=[];
    for(let i=0;i<p.bolhasOleo;i++)oleoGotas.push(ball(g,[.036,.044,.035],m.ciano));
    visores.forEach(v=>v.visible=p.mostrarCarenagem);
    function atualizar(t){
      const rev=t*p.rpmEntrada/60;
      const a0=TAU*rev, a1=-a0*N.entrada/N.intermediaria;
      const a2=-a1*N.pinhao2/N.saida;
      // Eixos: o pinhão 2 e a engrenagem 1 compartilhando eixo e rotação.
      eixosVisuais[0].rotation.z=a0;
      eixosVisuais[1].rotation.z=a1;
      eixosVisuais[2].rotation.z=a2;
      // Corrigir fase apenas dos dentes, preservando razão angular com o eixo.
      entrada.g.rotation.z=a0;
      intermediaria.g.rotation.z=a1+PI/N.intermediaria;
      pinhao2.g.rotation.z=a1+PI/N.intermediaria;
      saida.g.rotation.z=a2+PI/N.saida;
      ponteiros[0].rotation.z=a0;
      ponteiros[1].rotation.z=a1;
      ponteiros[2].rotation.z=a2;
      for(let i=0;i<mancais.length;i++){
        const idx=Math.floor(i/2);
        mancais[i].interno.rotation.z=[a0,a1,a2][idx];
      }
      volante.rotation.z=a2;
      oleoGotas.forEach((b,i)=>{
        const u=mod(t*.22+i*.187,1),ang=TAU*u+i*.43;
        b.position.set(-.72+.47*Math.cos(ang),.84+.30*u,.1+.31*Math.sin(ang));
        b.visible=u<.92;
        b.scale.fromArray(b.userData.mpPhysicalBaseScale).multiplyScalar(.65+.35*(1-u));
      });
      indicadores.forEach((o,i)=>o.scale.y=o.userData.mpPhysicalBaseScale[1]*(.8+.20*(.5+.5*Math.sin(t*2.5+i*.47))));
      oleo.scale.y=oleo.userData.mpPhysicalBaseScale[1]*(1+.08*Math.sin(t*.8));
      // Pequena vibração do conjunto motor (sem balançar os mancais nem a malha).
      motor.position.y=altura+p.amplitudeVibracaoM*Math.sin(t*TAU*p.rpmEntrada/60);
      return {tempo:t,rpmEntrada:p.rpmEntrada,rpmIntermediario:-p.rpmEntrada/2,
        rpmSaida:p.rpmEntrada/6,reducaoTotal:6,
        angulosRad:[a0,a1,a2],dentes:{...N}};
    }
    return {g,carcaca,estrutura,oleo,oleoGotas,visores,motor,carga,volante,
      engrenagens:{entrada,intermediaria,pinhao2,saida},eixos:eixosVisuais,
      mancais,ponteiros,indicadores,atualizar};
  }
  function criar(op={}) {
    const p=configurar(op.parametros||{});
    const escala=op.escala===undefined?1:op.escala;
    numero('escala',escala,.1,3);
    const pos=op.posicao||[0,0,0];
    if(!Array.isArray(pos)||pos.length!==3||!pos.every(v=>typeof v==='number'&&Number.isFinite(v)))
      throw new Error('posicao deve conter tres coordenadas finitas');
    const f=fabrica(p,op.cores||{}),raiz=f.grupo(K.scene,pos),luzes=[];
    raiz.scale.setScalar(escala);
    const ambiente=galpao(f);raiz.add(ambiente.g);
    const redutor=montagem(f,p);raiz.add(redutor.g);
    function luz(cor,intensidade,xyz){
      const l=new T.DirectionalLight(cor,intensidade);l.position.set(...xyz);
      l.target.position.set(0,2,0);raiz.add(l,l.target);luzes.push(l);return l;
    }
    const principal=luz(0xf6fcff,op.luzPrincipal??2.10,[-7,10,9]);
    luz(0xa3dfff,op.luzPreenchimento??1.02,[8,7,6]);
    luz(0xffc796,op.luzRecorte??.38,[1,8,-6]);
    principal.castShadow=true;principal.shadow.mapSize.set(2048,2048);
    Object.assign(principal.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.3,far:45});
    principal.shadow.bias=-.0002;principal.shadow.normalBias=.016;principal.shadow.radius=3;
    const cameras=Object.freeze({
      conjunto:{pos:[.2,7.2,20.3],alvo:[0,2.6,0],fov:48},
      carcaca:{pos:[.2,5.15,13.2],alvo:[-.15,2.45,.2],fov:47},
      corte:{pos:[-.2,7.1,10.1],alvo:[-.15,2.6,.1],fov:45},
      motor:{pos:[-2.55,4.38,5.50],alvo:[-2.28,2.50,-2.76],fov:37},
      eixoEntrada:{pos:[-2.55,3.65,7.15],alvo:[-2.28,2.50,-.30],fov:35},
      pinhaoEntrada:{pos:[-2.12,3.80,5.64],alvo:[-2.28,2.50,-.65],fov:32},
      primeiroEngrenamento:{pos:[-1.53,4.00,5.91],alvo:[-1.52,2.50,-.65],fov:35},
      eixoIntermediario:{pos:[-.8,4.35,7.24],alvo:[-.72,2.50,0],fov:34},
      segundoPinhao:{pos:[-.75,3.81,5.56],alvo:[-.72,2.50,.64],fov:32},
      segundoEngrenamento:{pos:[.40,4.20,7.21],alvo:[.20,2.50,.64],fov:36},
      eixoSaida:{pos:[1.23,3.95,6.52],alvo:[1.10,2.50,.84],fov:34},
      mancal:{pos:[1.75,3.45,5.31],alvo:[1.10,2.50,1.46],fov:29},
      lubrificacao:{pos:[-.43,3.38,5.55],alvo:[-.15,.88,.05],fov:36},
      comparacaoVelocidades:{pos:[-.05,5.78,12.45],alvo:[-.28,2.28,1.63],fov:44},
      carga:{pos:[1.34,4.18,8.25],alvo:[1.10,2.50,2.63],fov:35},
      vistaSuperior:{pos:[.05,13.65,4.65],alvo:[-.12,2.52,0],fov:46}
    });
    let descartado=false;
    function atualizar(tempo=0){
      if(descartado)throw new Error('Pacote ja descartado');
      numero('tempo',tempo,0,1e8);
      const q=redutor.atualizar(tempo);
      ambiente.leds.forEach((o,i)=>o.scale.fromArray(o.userData.mpPhysicalBaseScale).multiplyScalar(.83+.19*(.5+.5*Math.sin(tempo*2+i*.34))));
      ambiente.graficas.forEach((o,i)=>o.scale.y=o.userData.mpPhysicalBaseScale[1]*(.65+.35*(.5+.5*Math.sin(tempo*3+i*.6))));
      return {...q,aviso:'Engrenagens, velocidade, lubrificacao e esforcos ilustrativos. Nao e projeto de redutor real.'};
    }
    function camera(nome='conjunto',tempo=0){
      if(descartado)throw new Error('Pacote ja descartado');
      const c=cameras[nome];if(!c)throw new Error('Camera desconhecida: '+nome);
      raiz.updateMatrixWorld(true);
      const xyz=raiz.localToWorld(new T.Vector3(...c.pos));
      const alvo=raiz.localToWorld(new T.Vector3(...c.alvo));
      if(typeof tempo==='number'&&Number.isFinite(tempo))xyz.x+=.009*Math.sin(tempo*.12)*escala;
      K.camera.position.copy(xyz);K.camera.lookAt(alvo);K.camera.fov=c.fov;K.camera.updateProjectionMatrix();
    }
    function dispose(){
      if(descartado)return;
      descartado=true;K.scene.remove(raiz);
      const geos=new Set([f.geoBox,f.geoBall]),mats=new Set(Object.values(f.m));
      raiz.traverse(o=>{
        if(o.geometry)geos.add(o.geometry);
        if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(v=>mats.add(v));
      });
      geos.forEach(geo=>geo.dispose());mats.forEach(mat=>mat.dispose());
      luzes.forEach(l=>{if(l.shadow&&l.shadow.map)l.shadow.map.dispose();});
    }
    atualizar(0);
    return {g:raiz,redutor,ambiente,parametros:p,cameras,atualizar,camera,dispose,versao:1,unidade:'metro'};
  }
  K.MPRedutoresIndustriaisV1=Object.freeze({criar,configurar,versao:1,tema:'Redutores industriais'});
})();
