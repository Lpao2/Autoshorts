// Pacote 78/100 — C16-P3 — Cronosfera: Oficina de impressao historica.
// Three.js 0.160.0 global + window.K. Sem efeitos de cena durante importacao.
// Hibrido didatico de prensa manual com entintagem por rolos (praticas de epocas distintas).
(function(){
  'use strict';
  const T=window.THREE,K=window.K;
  if(!T||!K)throw new Error('MPOficinaImpressaoV1 requer window.THREE e window.K');
  if(K.MPOficinaImpressaoV1)throw new Error('MPOficinaImpressaoV1 ja registrado');
  const PI=Math.PI,TAU=2*PI;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  const fract=x=>((x%1)+1)%1;
  const BASE=Object.freeze({ciclosPorMinuto:6,mostrarTipoMovel:true,mostrarRolos:true,
    mostrarPapel:true,mostrarGuias:true});
  const CORES=Object.freeze({parede:0x1a2835,piso:0x3e4853,estrutura:0x26313f,
    madeira:0x815839,madeiraEscura:0x503826,latão:0xd7a65d,cobre:0xb77449,
    aço:0x9aa8b1,ferro:0x34404b,tinta:0x202d41,azul:0x598dc0,
    papel:0xf1e4c8,branco:0xf1efe8,vermelho:0xed9259,verde:0x8cc2a1,
    vidro:0xc5e3e7,amarelo:0xffd58d,cinza:0x748394});
  function numero(nome,x,min,max){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)
    throw new Error(nome+' deve ser numero finito entre '+min+' e '+max);}
  function configurar(d={}){
    if(!d||typeof d!=='object'||Array.isArray(d))throw new Error('parametros invalidos');
    const p={...BASE,...d};numero('ciclosPorMinuto',p.ciclosPorMinuto,2,20);
    for(const n of ['mostrarTipoMovel','mostrarRolos','mostrarPapel','mostrarGuias'])
      if(typeof p[n]!=='boolean')throw new Error(n+' deve ser booleano');
    return Object.freeze(p);
  }
  function ferramentas(cores){
    const c={...CORES,...cores},m={};
    for(const [nome,cor] of Object.entries(c)){
      const op={roughness:.78};
      if(['aço','ferro','latão','cobre'].includes(nome)){op.metalness=.72;op.roughness=.35;}
      if(nome==='tinta'){op.roughness=.18;op.metalness=.1;}
      if(nome==='vidro'){op.transparent=true;op.opacity=.22;op.side=T.DoubleSide;op.depthWrite=false;}
      if(nome==='amarelo'){op.emissive=cor;op.emissiveIntensity=.21;}
      m[nome]=K.mat(cor,op);
    }
    const caixaG=new T.BoxGeometry(1,1,1),bolaG=new T.SphereGeometry(1,12,10);
    const grupo=(pai,pos=[0,0,0])=>{const g=new T.Group();g.position.set(...pos);pai?.add(g);return g;};
    const mesh=(pai,geo,mat,pos=[0,0,0])=>{const o=K.malha(geo,mat);o.position.set(...pos);pai.add(o);return o;};
    const caixa=(pai,dim,mat,pos=[0,0,0])=>{const o=mesh(pai,caixaG,mat,pos);o.scale.set(...dim);o.userData.mpLampPhysicalScale=o.scale.toArray();return o;};
    const bola=(pai,dim,mat,pos=[0,0,0])=>{const o=mesh(pai,bolaG,mat,pos);o.scale.set(...dim);o.userData.mpLampPhysicalScale=o.scale.toArray();return o;};
    const cilindro=(pai,r,h,mat,pos=[0,0,0],s=24)=>mesh(pai,new T.CylinderGeometry(r,r,h,s),mat,pos);
    const cilindroX=(pai,r,h,mat,pos=[0,0,0],s=24)=>{const o=cilindro(pai,r,h,mat,pos,s);o.rotation.z=PI/2;return o;};
    const cilindroZ=(pai,r,h,mat,pos=[0,0,0],s=24)=>{const o=cilindro(pai,r,h,mat,pos,s);o.rotation.x=PI/2;return o;};
    const aro=(pai,r,esp,mat,pos=[0,0,0])=>mesh(pai,new T.TorusGeometry(r,esp,8,40),mat,pos);
    const barra=(pai,a,b,r,mat)=>{
      const v=new T.Vector3(...a),w=new T.Vector3(...b),d=w.clone().sub(v),l=d.length();
      if(l<1e-8)throw new Error('barra degenerada');
      const o=cilindro(pai,r,l,mat);o.position.copy(v.add(w).multiplyScalar(.5));
      o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.multiplyScalar(1/l));return o;
    };
    return {m,caixaG,bolaG,grupo,mesh,caixa,bola,cilindro,cilindroX,cilindroZ,aro,barra};
  }
  function ambiente(f,raiz){
    const {caixa,bola,m,grupo}=f,g=grupo(raiz),lampadas=[];
    caixa(g,[15,.22,9],m.piso,[0,-.2,0]);
    caixa(g,[15,7.6,.18],m.parede,[0,3.55,-4.45]);
    for(let i=0;i<7;i++){
      const x=-6.6+i*2.15;
      caixa(g,[.16,7.2,.18],m.madeiraEscura,[x,3.52,-4.32]);
      caixa(g,[.10,.15,1.20],m.madeira,[x,6.55,-3.88]);
    }
    for(let j=0;j<3;j++)for(let i=0;i<5;i++){
      const x=-5.6+2.8*i,y=6.3-.28*j;
      lampadas.push(bola(g,[.07,.07,.05],m.amarelo,[x,y,-4.08]));
    }
    caixa(g,[14.4,.04,.04],m.latão,[0,-.04,2.7]);
    caixa(g,[14.4,.04,.04],m.latão,[0,-.04,-2.7]);
    return {g,lampadas};
  }
  function impressora(f,raiz,p){
    const {caixa,cilindro,cilindroX,cilindroZ,bola,aro,barra,grupo,m}=f,g=grupo(raiz,[-2.45,0,.10]);
    // Mesa e base da prensa de platina com carro deslizante: modelo conceitual hibrido.
    caixa(g,[5.25,.27,4.85],m.madeiraEscura,[0,.23,0]);
    for(const x of [-2.12,2.12])for(const z of [-1.65,1.65]){
      caixa(g,[.43,3.94,.43],m.madeira,[x,2.28,z]);
      caixa(g,[.53,.16,.53],m.latão,[x,1.18,z]);
      caixa(g,[.53,.16,.53],m.latão,[x,4.18,z]);
    }
    for(const z of [-1.66,1.66])caixa(g,[4.7,.35,.47],m.madeiraEscura,[0,4.26,z]);
    caixa(g,[4.4,.44,.46],m.madeiraEscura,[0,4.39,0]);
    const guias=[];
    for(const x of [-1.62,1.62]){
      guias.push(caixa(g,[.15,.14,4.8],m.aço,[x,1.37,.10]));
      for(const z of [-2,2])guias.push(caixa(g,[.25,.20,.35],m.latão,[x,1.28,z]));
    }
    // Tipo movel distribuido em linhas e colunas, preso ao carro.
    const carro=grupo(g,[0,1.48,.98]);
    caixa(carro,[3.35,.22,2.45],m.madeiraEscura,[0,0,0]);
    caixa(carro,[3.02,.06,2.16],m.aço,[0,.14,0]);
    const tipos=[];
    for(let i=0;i<7;i++)for(let j=0;j<12;j++){
      const x=-1.34+j*.242,z=-.72+i*.23;
      const bloco=grupo(carro,[x,.23,z]);
      caixa(bloco,[.20,.19,.195],m.ferro);
      // Glifos geometrizados em relevo: nao sao tipografia legivel ou espelhamento perfeito.
      if((i+j)%3===0){caixa(bloco,[.12,.028,.025],m.latão,[0,.107,-.039]);
        caixa(bloco,[.025,.028,.11],m.latão,[-.042,.107,0]);}
      else if((i+j)%3===1){caixa(bloco,[.025,.028,.12],m.latão,[-.04,.107,0]);
        caixa(bloco,[.025,.028,.12],m.latão,[.04,.107,0]);}
      else {caixa(bloco,[.12,.028,.025],m.latão,[0,.107,-.045]);
        caixa(bloco,[.12,.028,.025],m.latão,[0,.107,.045]);}
      tipos.push(bloco);
    }
    // Moldura do composicao, com quatro guias e cantoneiras.
    for(const x of [-1.52,1.52])caixa(carro,[.075,.14,2.01],m.cobre,[x,.23,.0]);
    for(const z of [-.99,.99])caixa(carro,[3.02,.14,.07],m.cobre,[0,.23,z]);
    const folha=grupo(carro,[0,.355,0]);
    caixa(folha,[2.94,.024,1.85],m.papel);
    const marcas=[];
    for(let i=0;i<7;i++){
      marcas.push(caixa(folha,[2.26-.10*(i%3),.004,.055],m.tinta,[0,.017,-.67+i*.21]));
    }
    for(let i=0;i<3;i++)caixa(folha,[.06,.005,.06],m.cobre,[1.3,.02,-.7+i*.66]);
    // Rolos com borracha de entintagem atravessam a forma tipografica quando ela esta fora da prensa.
    const rolos=grupo(carro,[0,.54,-.85]);
    const cilindros=[];
    for(let i=0;i<2;i++){
      const z=i*.53;
      const giro=grupo(rolos,[0,0,z]);
      cilindroX(giro,.19,2.68,m.tinta,[0,0,0],32);
      cilindros.push(giro);
      for(const x of [-1.47,1.47]){
        cilindroX(rolos,.095,.28,m.aço,[x,0,z]);
        caixa(rolos,[.20,.21,.19],m.cobre,[x,0,z]);
      }
    }
    caixa(rolos,[3.26,.13,.13],m.madeira,[0,.28,.24]);
    for(const x of [-1.46,1.46])caixa(rolos,[.085,.34,.73],m.latão,[x,.19,.20]);
    // Placa, guia vertical e parafuso acima da folha (conduzidos por tempo absoluto).
    const platina=grupo(g,[0,2.36,-1.00]);
    caixa(platina,[3.55,.31,2.75],m.ferro,[0,0,0]);
    caixa(platina,[3.18,.07,2.36],m.aço,[0,-.19,0]);
    for(const x of [-1.82,1.82])for(const z of [-1.33,1.33])
      caixa(platina,[.21,.13,.21],m.latão,[x,.1,z]);
    const haste=grupo(platina,[0,1.26,0]);
    cilindro(haste,.23,1.45,m.aço,[0,0,0]);
    for(let i=0;i<9;i++)cilindro(haste,.28,.045,m.latão,[0,-.60+i*.15,0]);
    const coroa=grupo(g,[0,4.9,-1.0]);
    cilindro(coroa,.34,.15,m.cobre);
    for(let k=0;k<5;k++){
      const a=TAU*k/5;
      barra(coroa,[0,0,0],[1.05*Math.cos(a),0,1.05*Math.sin(a)],.07,m.latão);
      bola(coroa,[.16,.16,.16],m.madeira,[1.05*Math.cos(a),0,1.05*Math.sin(a)]);
    }
    const alavanca=grupo(g,[1.58,4.51,-1.0]);
    barra(alavanca,[0,0,0],[.8,-.12,.12],.072,m.cobre);
    bola(alavanca,[.16,.16,.16],m.madeira,[.8,-.12,.12]);
    // Regua/sinais de orientacao e parafusos.
    for(let i=0;i<13;i++){
      const z=-1.7+i*.3;
      guias.push(caixa(g,[.11,.035,.028],m.latão,[-2.30,1.56,z]));
    }
    guias.forEach(x=>{x.visible=p.mostrarGuias;});
    return {g,carro,tipos,folha,marcas,rolos,cilindros,platina,haste,coroa,alavanca,guias,
      atualizar(u){
        const entrando=smooth((u-.30)/.13),saindo=smooth((u-.64)/.14);
        carro.position.z=.98-1.98*entrando+1.98*saindo;
        const contato=smooth((u-.44)/.09)-smooth((u-.56)/.09);
        platina.position.y=2.36-.305*contato;
        coroa.rotation.y=TAU*(u*1.1);alavanca.rotation.z=.23*Math.sin(TAU*u);
        const rolando=smooth((u-.07)/.20);
        rolos.position.z=-.83+1.33*rolando;
        cilindros.forEach((r,i)=>{r.rotation.x=-4.6*rolando+i*.2;});
        rolos.visible=p.mostrarRolos&&u<.31;
        folha.visible=p.mostrarPapel&&u>=.34&&u<.80;
        marcas.forEach(x=>{x.visible=u>=.52;});
        return {entrada:entrando,saida:saindo,contato,progressoEntintagem:rolando,
          zCarro:carro.position.z,yPlatina:platina.position.y,folhaNaForma:folha.visible};
      }};
  }
  function tiposEMateriais(f,raiz,p){
    const {grupo,caixa,cilindroX,cilindroZ,bola,m}=f,g=grupo(raiz,[3.65,0,-1.40]);
    // Gaveteiro frontal de composicao tipografica, com divisorias e glifos simbolicos.
    caixa(g,[3.75,3.18,.40],m.madeiraEscura,[0,2.22,0]);
    caixa(g,[3.52,2.68,.07],m.madeira,[0,2.33,.28]);
    const celulas=[];
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=-1.55+j*.44,y=1.37+i*.58;
      const c=grupo(g,[x,y,.39]);
      caixa(c,[.40,.53,.07],m.madeiraEscura);
      caixa(c,[.34,.43,.05],m.ferro,[0,0,.07]);
      for(let k=0;k<3;k++){
        const xx=-.09+k*.09;
        caixa(c,[.038,.17,.035],m.aço,[xx,-.03,.12]);
      }
      celulas.push(c);
    }
    const bancada=grupo(g,[0,.72,1.08]);
    caixa(bancada,[3.7,.21,1.58],m.madeira);
    for(const x of [-1.52,1.52])caixa(bancada,[.15,.73,.14],m.madeiraEscura,[x,-.42,.58]);
    // Rolo de amostra e caixa de tinta, independentes do mecanismo principal.
    const tinteiro=grupo(bancada,[.96,.24,-.30]);
    cilindroZ(tinteiro,.31,.16,m.cobre,[0,0,0]);
    cilindroZ(tinteiro,.24,.18,m.tinta,[0,0,.13]);
    const roloSolto=grupo(bancada,[-.78,.27,-.15]);
    cilindroX(roloSolto,.14,1.15,m.tinta,[0,0,0]);
    for(const x of [-.69,.69])cilindroX(roloSolto,.078,.28,m.madeira,[x,0,0]);
    for(let j=0;j<3;j++)caixa(bancada,[.33,.17,.27],m.aço,[-1.35+j*.42,.22,.48]);
    return {g,celulas,bancada,tinteiro,roloSolto,atualizar(t){
      tinteiro.rotation.z=.018*Math.sin(t*.4);roloSolto.rotation.x=.03*Math.sin(t*.55);
      g.visible=p.mostrarTipoMovel;}};
  }
  function saida(f,raiz,p){
    const {grupo,caixa,bola,m}=f,g=grupo(raiz,[3.63,0,2.52]);
    caixa(g,[3.79,.25,2.18],m.madeira,[0,1.31,0]);
    for(const x of [-1.57,1.57])for(const z of [-.76,.76])
      caixa(g,[.19,1.26,.18],m.madeiraEscura,[x,.63,z]);
    for(let j=0;j<4;j++)caixa(g,[2.85,.018,1.59],m.papel,[0,1.49+j*.022,0]);
    const folha=grupo(g,[0,1.59,0]);
    caixa(folha,[2.86,.025,1.65],m.papel);
    const linhas=[];
    for(let i=0;i<7;i++)linhas.push(caixa(folha,[2.19-.12*(i%3),.006,.045],m.tinta,
      [0,.018,-.61+i*.19]));
    for(let i=0;i<3;i++)bola(g,[.13,.13,.13],m.cobre,[1.54,1.55,-.58+i*.58]);
    return {g,folha,linhas,atualizar(u){folha.visible=p.mostrarPapel&&u>=.79;
      folha.position.y=1.59+.28*smooth((u-.79)/.12);}};
  }
  function criar(op={}){
    if(!op||typeof op!=='object'||Array.isArray(op))throw new Error('opcoes invalidas');
    const p=configurar(op.parametros??{}),escala=op.escala??1;
    numero('escala',escala,.1,3);
    const pos=op.posicao??[0,0,0];
    if(!Array.isArray(pos)||pos.length!==3||!pos.every(n=>typeof n==='number'&&Number.isFinite(n)))
      throw new Error('posicao precisa de tres numeros finitos');
    if(op.cores!==undefined&&(!op.cores||typeof op.cores!=='object'||Array.isArray(op.cores)))
      throw new Error('cores invalidas');
    for(const [nome,cor] of Object.entries(op.cores??{}))
      if(!(nome in CORES)||!Number.isInteger(cor)||cor<0||cor>0xffffff)
        throw new Error('cor invalida: '+nome);
    for(const nome of ['luzPrincipal','luzPreenchimento','luzRecorte'])
      if(op[nome]!==undefined)numero(nome,op[nome],0,10);
    // Validacao completa antes de construir qualquer recurso.
    const f=ferramentas(op.cores||{}),g=f.grupo(K.scene,pos),luzes=[];
    g.scale.setScalar(escala);
    const sala=ambiente(f,g),prensa=impressora(f,g,p),gaveta=tiposEMateriais(f,g,p),
      entrega=saida(f,g,p);
    function iluminar(cor,int,pos){const luz=new T.DirectionalLight(cor,int);
      luz.position.set(...pos);luz.target.position.set(0,2.6,0);
      g.add(luz,luz.target);luzes.push(luz);return luz;}
    const principal=iluminar(0xffdfb5,op.luzPrincipal??2.0,[-5,10,9]);
    iluminar(0xcce6ff,op.luzPreenchimento??1.05,[7,8,6]);
    iluminar(0xffb98b,op.luzRecorte??.65,[0,7,-6]);
    principal.castShadow=true;principal.shadow.mapSize.set(2048,2048);
    Object.assign(principal.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:40});
    principal.shadow.normalBias=.012;principal.shadow.bias=-.0002;
    const cameras=Object.freeze({
      conjunto:{pos:[0,8.9,31.0],alvo:[0,2.65,0],fov:46},
      panorama:{pos:[0,6.9,27],alvo:[0,2.7,0],fov:50},
      estrutura:{pos:[-2.45,5.5,11.8],alvo:[-2.45,2.65,.1],fov:41},
      parafuso:{pos:[-2.5,7.5,8.0],alvo:[-2.45,4.18,-.9],fov:36},
      alavanca:{pos:[-.8,6.0,7.0],alvo:[-.9,4.51,-.9],fov:36},
      platina:{pos:[-2.55,3.8,7.5],alvo:[-2.45,2.13,-.9],fov:37},
      mesa:{pos:[-2.45,3.6,8.5],alvo:[-2.45,1.7,1.1],fov:41},
      tipos:{pos:[-2.5,3.6,5.7],alvo:[-2.45,1.85,1.0],fov:33},
      gaveta:{pos:[3.65,4.2,8.8],alvo:[3.65,2.3,-1.16],fov:40},
      caracteres:{pos:[3.9,2.9,4.9],alvo:[3.6,2.0,-1.0],fov:31},
      tinteiro:{pos:[4.6,3.2,5.1],alvo:[4.61,1.0,-.6],fov:35},
      rolos:{pos:[-2.45,3.25,5.5],alvo:[-2.45,2.0,1.25],fov:35},
      entintagem:{pos:[-2.30,4.4,8.4],alvo:[-2.45,1.93,1.00],fov:37},
      papel:{pos:[-2.50,3.8,6.3],alvo:[-2.45,1.87,1.0],fov:32},
      registro:{pos:[-2.30,3.9,7.2],alvo:[-2.45,1.75,.65],fov:35},
      prensagem:{pos:[-2.45,4.25,8.4],alvo:[-2.45,2.12,-.9],fov:40},
      retorno:{pos:[-2.1,4.4,9.4],alvo:[-2.45,1.88,.30],fov:43},
      folhaImpressa:{pos:[3.6,4.3,9.1],alvo:[3.63,1.73,2.52],fov:37},
      ciclo:{pos:[0,9.1,29],alvo:[0,2.35,.2],fov:47},
      superior:{pos:[0,18.2,17],alvo:[0,1.7,.2],fov:49}
    });
    let removido=false;
    function atualizar(t=0){
      if(removido)throw new Error('Pacote descartado');numero('tempo',t,0,1e8);
      const u=fract(t*p.ciclosPorMinuto/60);
      const cin=prensa.atualizar(u);
      gaveta.atualizar(t);entrega.atualizar(u);
      sala.lampadas.forEach((o,i)=>o.scale.fromArray(o.userData.mpLampPhysicalScale).multiplyScalar(.97+.03*(.5+.5*Math.sin(t*.72+i))));
      const fase=u<.07?'composicao':u<.30?'entintagem':u<.44?'registro do papel':
        u<.64?'impressao':u<.79?'retorno da mesa':'folha impressa';
      return {tempo:t,cicloNormalizado:u,fase,ciclosPorMinuto:p.ciclosPorMinuto,...cin,
        folhaEntregue:entrega.folha.visible,
        nota:'Demonstracao hibrida e didatica; nao reproduz uma prensa historica especifica.'};
    }
    function camera(nome='conjunto',t=0){
      if(removido)throw new Error('Pacote descartado');
      if(!cameras[nome])throw new Error('Camera desconhecida: '+nome);
      numero('tempo de camera',t,0,1e8);
      const c=cameras[nome];g.updateMatrixWorld(true);
      const posicao=g.localToWorld(new T.Vector3(...c.pos)),alvo=g.localToWorld(new T.Vector3(...c.alvo));
      posicao.x+=.005*Math.sin(t*.12)*escala;
      K.camera.position.copy(posicao);K.camera.lookAt(alvo);
      K.camera.fov=c.fov;K.camera.updateProjectionMatrix();
    }
    function dispose(){
      if(removido)return;removido=true;K.scene.remove(g);
      const geos=new Set([f.caixaG,f.bolaG]),mats=new Set(Object.values(f.m));
      g.traverse(o=>{if(o.geometry)geos.add(o.geometry);
        if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(x=>mats.add(x));});
      geos.forEach(geo=>geo.dispose());mats.forEach(mat=>mat.dispose());
      luzes.forEach(l=>{if(l.shadow?.map)l.shadow.map.dispose();});
    }
    atualizar(0);
    return {g,ambiente:sala,prensa,gaveta,entrega,cameras,parametros:p,
      atualizar,camera,dispose,versao:1,unidade:'metro'};
  }
  K.MPOficinaImpressaoV1=Object.freeze({criar,configurar,versao:1,tema:'Oficina de impressao historica'});
})();
