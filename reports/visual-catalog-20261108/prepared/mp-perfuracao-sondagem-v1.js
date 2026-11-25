/*
 * C08-P4 — Perfuração e sondagem, modelo 3D procedural didático.
 * Three.js r160, K.malha, K.camera. IIFE isolada: registrar namespace é
 * o único efeito colateral no carregamento. Metros, Y vertical, +Z frontal.
 * Sondagem de testemunho ilustrativa; NÃO é planejamento de perfuração real.
 */
(function () {
  'use strict';
  var K=window.K;
  if(!K || typeof K!=='object')throw new Error('MPPerfuracaoSondagemV1 requer window.K.');
  if(K.MPPerfuracaoSondagemV1)throw new Error('MPPerfuracaoSondagemV1: namespace duplicado.');
  var PI=Math.PI,VERSION='1.0.0',EIXO=[-1.45,-.40];
  var LIM=Object.freeze({duracaoS:10.8,profundidadeM:[.8,1.45],
    rotacoesPorSegundo:[.6,3],velocidadeAnimacao:[.65,1.35],
    tempoS:[0,86400],comprimentoTestemunhoM:.78});
  var PALETA=Object.freeze({piso:0x5c6465, solo:0x956d53,
    sedimento:0xc69e6b,arenito:0xb68961, folhelho:0x686f72,
    basalto:0x454d57, quartzito:0xb4a9a0, chapa:0x344b56,
    aro:0xc5a15d, maquina:0xe0b74c, metal:0xaeb9c0,
    escuro:0x27353c, detalhe:0xd9e6e8, acrilico:0x92bdc8,
    borracha:0x2c3238, painel:0x284956, amostra:0xcb9c6e});
  function numero(n,nome,min,max){
    if(typeof n!=='number'||!Number.isFinite(n)||n<min||n>max)
      throw new RangeError(nome+' precisa estar entre '+min+' e '+max+'.');
    return n;
  }
  function opcoes(o){o=o||{};
    if(typeof o!=='object'||Array.isArray(o))throw new TypeError('Opções inválidas.');
    return Object.freeze({profundidadeM:numero(o.profundidadeM===undefined?1.32:o.profundidadeM,
      'profundidadeM',.8,1.45),rotacoesPorSegundo:numero(o.rotacoesPorSegundo===undefined?1.8:o.rotacoesPorSegundo,
      'rotacoesPorSegundo',.6,3),velocidadeAnimacao:numero(o.velocidadeAnimacao===undefined?1:o.velocidadeAnimacao,
      'velocidadeAnimacao',.65,1.35)});
  }
  function c01(x){return Math.min(1,Math.max(0,x));}
  function ease(t,a,b){var u=c01((t-a)/(b-a));return u*u*(3-2*u);}
  function lerp(a,b,p){return a+(b-a)*p;}
  function congelarPos(p){return Object.freeze(p.map(function(v){return +v.toFixed(12);}));}
  function estado(o){
    o=o||{};var p=opcoes(o),tempo=numero(o.tempoS===undefined?0:o.tempoS,'tempoS',0,86400);
    var t=tempo*p.velocidadeAnimacao;
    var avanço=ease(t,.75,4.7),recuperacao=ease(t,5.25,6.95);
    var profundidade=p.profundidadeM*avanço*(1-recuperacao);
    var comprimento=LIM.comprimentoTestemunhoM*avanço;
    var pontaY=.08-profundidade;
    var giro=2*PI*p.rotacoesPorSegundo*Math.min(t,5.25);
    var fase=t<.75?'apresentacao':t<4.7?'perfuracao':t<5.25?'amostragem':
      t<6.95?'retirada-da-haste':t<7.2?'acoplar-extrator':
      t<8.15?'extrair-testemunho':t<9.45?'transferencia-ao-berco':
      t<10.25?'assentar-testemunho':'inspecao';
    var levantamento=ease(t,7.2,8.15),transporte=ease(t,8.15,9.45),
      assentamento=ease(t,9.45,10.25);
    var cx=lerp(EIXO[0],1.34,transporte),cz=lerp(EIXO[1],.22,transporte);
    var cy=pontaY+.10+comprimento/2 + .90*levantamento;
    // Lado direito da bandeja fica em y=.91; girar já acima da bancada.
    cy=lerp(cy,.99,assentamento);
    var angulo=-PI/2*ease(t,9.45,10.10);
    var pontaSuperior=[cx-Math.sin(angulo)*comprimento/2,
      cy+Math.cos(angulo)*comprimento/2,cz];
    var aperto= t>=7.2 && t<10.25;
    var elevacaoPinça=.27*ease(t,10.25,10.8);
    var pinça=[pontaSuperior[0],pontaSuperior[1]+elevacaoPinça,pontaSuperior[2]];
    return Object.freeze({tempoS:tempo,tempoAnimadoS:t,fase:fase,
      perfuracao:Object.freeze({profundidadeM:profundidade,
        profundidadeAlvoM:p.profundidadeM,
        velocidadeDeRotacaoRps:p.rotacoesPorSegundo,
        anguloHasteRad:giro,pontaBrocaY:pontaY,alturaCabecoteY:pontaY+2.35,
        eixoXZ:Object.freeze(EIXO.slice()),
        aberturaNoMaciçoM:.46,diametroExternoBrocaM:.30}),
      testemunho:Object.freeze({comprimentoM:comprimento,
        posicao:congelarPos([cx,cy,cz]),
        orientacaoZRad:angulo,
        noBerco:t>=10.25,
        camadas:'quatro camadas decorativas da amostra (não um perfil estratigráfico medido)'}),
      extrator:Object.freeze({ativo:t>=7.2,
        pinçaFechada:aperto,aberturaPinçaM:.075+.065*ease(t,10.25,10.50),
        posicao:congelarPos(pinça),
        carroX:pinça[0],caboComprimentoM:Math.max(.02,2.90-pinça[1])}),
      hipoteses:Object.freeze({maciço:'abertura previamente representada para visibilidade',
        cinemática:'avanço e retirada impostos; sem torque, RPM sob carga ou forças',
        recuperação:'amostra completa idealizada, sem perdas ou travamento de testemunho',
        profundidade:'modelo curto em corte, não se aplica a procedimentos de campo'})});
  }
  function obterThree(){if(!window.THREE||typeof window.THREE.Group!=='function')
    throw new Error('MPPerfuracaoSondagemV1 precisa de window.THREE r160.');
    return window.THREE;}
  function criar(op){
    op=op||{};var T=obterThree(),base=opcoes(op);
    var c=Object.assign({},PALETA,op.cores||{}),g=new T.Group();
    g.name='C08-P4-Perfuracao-Sondagem';
    var geo=[],materiais=[],pecas={},descartado=false,atual;
    function material(k,more){var m=new T.MeshStandardMaterial(Object.assign({
      color:c[k],roughness:['solo','sedimento','arenito','folhelho','basalto','quartzito'].indexOf(k)>=0?.92:.53,
      metalness:['metal','chapa'].indexOf(k)>=0?.32:.07},more||{}));
      materiais.push(m);return m;}
    var M={};Object.keys(PALETA).forEach(function(k){M[k]=material(k);});
    M.vidro=material('acrilico',{transparent:true,opacity:.24,depthWrite:false,
      side:T.DoubleSide,metalness:0});
    function grupo(p,n,xyz){var a=new T.Group();a.name=n;
      if(xyz)a.position.set(xyz[0],xyz[1],xyz[2]);if(p)p.add(a);return a;}
    function malha(p,geom,mat,pos,n){geo.push(geom);var m=K.malha(geom,mat);
      m.name=n||'';if(pos)m.position.set(pos[0],pos[1],pos[2]);p.add(m);return m;}
    function caixa(p,s,m,xyz,n){return malha(p,new T.BoxGeometry(s[0],s[1],s[2]),m,xyz,n);}
    function cil(p,r,h,m,xyz,n){return malha(p,new T.CylinderGeometry(r,r,h,24),m,xyz,n);}
    function aro(p,r,tube,m,xyz,n){var a=malha(p,new T.TorusGeometry(r,tube,8,32),m,xyz,n);
      a.rotation.x=PI/2;return a;}
    function cabo(p,a,b,r,m,n){var d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      var v=cil(p,r,d.length(),m,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],n);
      v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return v;}
    // Corte estratigráfico: volumes sólidos divididos ao redor da abertura quadrada.
    // O vazado de 0,46 m é explícito; não atravessamos uma caixa maciça invisível.
    var limites={xmin:-3.45,xmax:-.25,zmin:-1.8,zmax:1.04};
    var meioX=EIXO[0],meioZ=EIXO[1],h=.23;
    var camada=[['solo',-.20],['sedimento',-.54],['arenito',-.88],
      ['folhelho',-1.22],['basalto',-1.56],['quartzito',-1.90]];
    var yTopo=.04,yBaixo=-.16;
    for(var k=0;k<camada.length;k++){
      var alto=yTopo-k*.34,baixo=alto-.34,centro=(alto+baixo)/2;
      var mat=M[camada[k][0]],d=alto-baixo;
      var left=(meioX-h-limites.xmin),right=limites.xmax-(meioX+h);
      caixa(g,[left,d,limites.zmax-limites.zmin],mat,
        [(limites.xmin+meioX-h)/2,centro,(limites.zmin+limites.zmax)/2],
        'estrato-'+k+'-oeste');
      caixa(g,[right,d,limites.zmax-limites.zmin],mat,
        [(meioX+h+limites.xmax)/2,centro,(limites.zmin+limites.zmax)/2],
        'estrato-'+k+'-leste');
      caixa(g,[2*h,d,meioZ-h-limites.zmin],mat,
        [meioX,centro,(limites.zmin+meioZ-h)/2],'estrato-'+k+'-fundo');
      caixa(g,[2*h,d,limites.zmax-(meioZ+h)],mat,
        [meioX,centro,(meioZ+h+limites.zmax)/2],'estrato-'+k+'-frente');
    }
    // Porção frontal recuada para destacar profundidade do corte.
    caixa(g,[4.0,.18,3.3],M.piso,[-1.86,-2.07,-.40],'pedestal-rochoso');
    var contorno=aro(g,.235,.031,M.aro,[meioX,.055,meioZ],'colar-boca-do-furo');
    pecas.furo=contorno;
    for(var aa=0;aa<4;aa++){
      var al=aa*PI/2;
      caixa(g,[.11,.10,.12],M.chapa,
        [meioX+.33*Math.cos(al),.09,meioZ+.33*Math.sin(al)],'grampo-camisa');
    }
    // Plataforma lateral de inspeção, afastada da vertical da broca.
    caixa(g,[2.65,.18,2.5],M.piso,[1.25,-.04,.05],'chao-plataforma');
    for(var fx of [.3,2.3])for(var fz of [-.75,.8])
      caixa(g,[.12,.67,.12],M.chapa,[fx,.34,fz],'pé-bancada');
    caixa(g,[2.45,.10,1.56],M.metal,[1.30,.71,0],'tampo-inspecao');
    caixa(g,[1.39,.085,.45],M.chapa,[1.34,.815,.22],'berco-suporte');
    for(var bx of [.99,1.69]){
      var garfo=caixa(g,[.08,.10,.30],M.aro,[bx,.84,.22],'apoio-testemunho');
      garfo.rotation.x=.1;
    }
    for(var li=0;li<7;li++)
      caixa(g,[.015,.012,.17],M.detalhe,[.75+li*.19,.865,.50],'escala-metrica-ilustrativa');
    // Torre/mastro com duas colunas e travessas; não é equipamento comercial.
    var eixoG=grupo(g,'base-do-equipamento',[meioX,0,meioZ]);
    caixa(eixoG,[1.37,.12,.95],M.chapa,[0,.10,-.26],'base-metalica-perfuratriz');
    for(var xi of [-.58,.58]){
      caixa(eixoG,[.12,3.28,.12],M.metal,[xi,1.82,-.28],'guia-mastro');
      for(var jo of [1.12,2.10,3.33])
        caixa(eixoG,[.18,.10,.14],M.escuro,[xi,jo,-.28],'fixacao-guia');
    }
    for(var yy of [.72,2.26,3.45])
      caixa(eixoG,[1.26,.11,.16],M.maquina,[0,yy,-.28],'travessa-mastro');
    // Ferramenta translada no eixo vertical; broca anelar + camisa de amostra oca.
    var ferr=grupo(eixoG,'ferramenta-axial-deslizante',[0,0,0]);pecas.ferramenta=ferr;
    var rotor=grupo(ferr,'rotor-haste-broca',[0,0,0]);pecas.rotor=rotor;
    var ponta=aro(rotor,.145,.035,M.metal,[0,.08,0],'broca-anular');pecas.broca=ponta;
    for(var bt=0;bt<10;bt++){
      var alfa=2*PI*bt/10;
      var den=caixa(rotor,[.045,.055,.058],M.aro,
        [.145*Math.cos(alfa),.04,.145*Math.sin(alfa)],'dente-coroa');
      den.rotation.y=-alfa;
    }
    malha(rotor,new T.CylinderGeometry(.155,.155,.89,24,1,true),M.vidro,
      [0,.545,0],'barrilete-corte-externo-transparente');
    aro(rotor,.155,.018,M.metal,[0,.965,0],'anel-superior-barrilete');
    aro(rotor,.155,.018,M.metal,[0,.115,0],'anel-inferior-barrilete');
    cil(rotor,.06,1.50,M.metal,[0,1.65,0],'haste-metalica');
    for(var ar of [.995,1.32,1.66,2.04])aro(rotor,.064,.012,M.escuro,[0,ar,0],'luva-haste');
    var cabe=grupo(ferr,'cabecote-que-desliza',[0,2.43,0]);pecas.cabecote=cabe;
    caixa(cabe,[.74,.42,.65],M.maquina,[0,0,-.15],'cabecote-motor');
    cil(cabe,.14,.15,M.escuro,[0,-.23,0],'acoplamento-motor');
    for(var ps of [-.24,.24])caixa(cabe,[.09,.26,.10],M.escuro,[ps,.15,.20],'guia-cabecote');
    caixa(eixoG,[.41,.22,.22],M.painel,[-.64,2.75,.32],'comando-lateral');
    for(var led=0;led<3;led++)
      cil(eixoG,.045,.045,[M.aro,M.detalhe,M.maquina][led],
        [-.75+led*.13,2.77,.45],'botao-painel').rotation.x=PI/2;
    // Linha do extrator usa pórtico real com trilho, cabo e pinça, sem objeto teleportado.
    for(var px of [-2.45,2.45]){
      caixa(g,[.13,3.0,.13],M.chapa,[px,1.66,-.48],'coluna-portico');
      caixa(g,[.28,.12,.30],M.metal,[px,3.16,-.48],'cabeca-coluna');
    }
    caixa(g,[5.05,.16,.17],M.maquina,[0,3.19,-.48],'viga-portico');
    var carr=grupo(g,'carro-extrator',[-1.45,3.01,-.40]);pecas.carroExtrator=carr;
    caixa(carr,[.48,.28,.33],M.escuro,[0,.08,0],'carrinho-trilho');
    for(var rx of [-.14,.14])
      cil(carr,.075,.10,M.metal,[rx,.24,0],'roda-carrinho').rotation.x=PI/2;
    var fio=cil(g,.017,1,M.aro,[-1.45,2.4,-.40],'cabo-extrator');pecas.caboExtrator=fio;
    var pinca=grupo(g,'pinça-extracao',[-1.45,.95,-.40]);pecas.pinca=pinca;
    caixa(pinca,[.24,.10,.20],M.escuro,[0,.04,0],'suporte-pinça');
    var dedos=[];
    for(var dx of [-1,1]){
      var dedo=caixa(pinca,[.055,.24,.07],M.aro,[dx*.092,-.13,0],'dedo-pinça');
      dedos.push(dedo);
    }
    pecas.dedos=dedos;
    // Um único testemunho: não há substituição por cópia quando sai da broca.
    var amostra=grupo(g,'testemunho-continuo',[-1.45,.57,-.40]);pecas.testemunho=amostra;
    var larguras=[.17,.21,.19,.21],coresCamadas=['sedimento','arenito','folhelho','quartzito'];
    var offset=-.39;
    pecas.camadas=[];
    for(var ci=0;ci<larguras.length;ci++){
      var L=larguras[ci],y=offset+L/2;
      var s=cil(amostra,.096,L,M[coresCamadas[ci]],[0,y,0],
        'testemunho-camada-'+(ci+1));
      pecas.camadas.push(s);offset+=L;
    }
    // Marcas concêntricas e estratigrafia do corte, sem labels comerciais.
    var legenda=grupo(g,'painel-corte',[-3.13,1.08,.65]);
    caixa(legenda,[.48,1.68,.08],M.painel,[0,0,0],'quadro-de-estratos');
    for(var tc=0;tc<5;tc++)
      caixa(legenda,[.26,.16,.035],M[camada[tc][0]],
        [0,.60-tc*.30,.07],'amostra-de-cor-'+tc);
    pecas.painel=legenda;
    var cameras=Object.freeze({
      conjunto:{pos:[5.8,4.2,8.9],alvo:[-.13,.73,-.39],fov:44},
      estratos:{pos:[1.65,2.55,5.6],alvo:[-1.54,-.84,-.42],fov:38},
      perfuracao:{pos:[1.5,3.3,5.3],alvo:[-1.42,1.15,-.38],fov:37},
      retirada:{pos:[2.1,3.35,5.3],alvo:[-1.13,1.28,-.29],fov:38},
      transferencia:{pos:[4.2,3.25,6.5],alvo:[.4,1.13,0],fov:39},
      testemunho:{pos:[3.15,2.15,4.1],alvo:[1.32,.99,.22],fov:36}});
    function atualizar(t,extra){
      if(descartado)throw new Error('MPPerfuracaoSondagemV1 descartado.');
      var args=Object.assign({},base,extra||{}, {tempoS:t});var s=estado(args),n=s.testemunho;
      ferr.position.y=-s.perfuracao.profundidadeM;
      rotor.rotation.y=s.perfuracao.anguloHasteRad;
      amostra.position.set(n.posicao[0],n.posicao[1],n.posicao[2]);
      amostra.rotation.z=n.orientacaoZRad;
      amostra.scale.set(1,n.comprimentoM/LIM.comprimentoTestemunhoM,1);
      amostra.visible=n.comprimentoM>1e-5;
      pinca.visible=s.extrator.ativo;
      carr.visible=s.extrator.ativo;
      fio.visible=s.extrator.ativo;
      { // Reset inactive extractor pose too: absolute random-access state.
        var q=s.extrator.posicao;
        pinca.position.set(q[0],q[1],q[2]);
        for(var j=0;j<dedos.length;j++)dedos[j].position.x=(j===0?-1:1)*
          s.extrator.aberturaPinçaM;
        carr.position.set(s.extrator.carroX,3.01,q[2]);
        var h=s.extrator.caboComprimentoM;
        fio.scale.y=h;fio.position.set(q[0],2.90-h/2,q[2]);
      }
      atual=s;return s;
    }
    function camera(nome,t){
      if(!cameras[nome])throw new RangeError('Plano desconhecido: '+nome);
      numero(t===undefined?0:t,'tempoCamera',0,86400);
      if(!K.camera)throw new Error('K.camera não disponível.');
      var o=cameras[nome];g.updateMatrixWorld(true);
      K.camera.position.copy(g.localToWorld(new T.Vector3(o.pos[0],o.pos[1],o.pos[2])));
      K.camera.lookAt(g.localToWorld(new T.Vector3(o.alvo[0],o.alvo[1],o.alvo[2])));
      K.camera.fov=o.fov;K.camera.updateProjectionMatrix();
    }
    function dispose(){if(descartado)return;descartado=true;
      if(g.parent)g.parent.remove(g);
      geo.forEach(function(o){o.dispose();});materiais.forEach(function(o){o.dispose();});}
    atualizar(0);
    return Object.freeze({g:g,pecas:pecas,versao:VERSION,
      dimensoes:Object.freeze({largura:5.3,altura:3.6,profundidade:3.25}),
      ancoras:Object.freeze({eixoBrocaXZ:EIXO.slice(),bocaFuroY:.055,
        fundoModeloY:-2,superficieBancadaY:.865,bercoCentro:[1.34,.99,.22]}),
      capacidades:Object.freeze(['perfuracao-axial', 'sondagem-testemunho',
        'rotacao-e-avanco-por-tempo-absoluto','retirada-haste',
        'transferencia-continua-da-amostra','estratos-em-corte']),
      limites:LIM,cameras:cameras,atualizar:atualizar,estado:function(){return atual;},
      camera:camera,dispose:dispose});
  }
  K.MPPerfuracaoSondagemV1=Object.freeze({versao:VERSION,
    limites:LIM,parametros:opcoes,calcular:estado,criar:criar});
})();
