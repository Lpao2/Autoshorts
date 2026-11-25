/*
 * MPPrismasFibrasV1 — C09-P5 (Lente Aberta), r160.
 * Geometria em metros, Y para cima, raios no plano XY (sobrepostos ao corte em +Z).
 * Prisma: Snell vetorial nas duas faces e Cauchy ilustrativo, sem difração.
 * Fibra: guia planar RETO núcleo/revestimento; reflexão total / vazamento por Snell.
 * Carregamento IIFE só registra namespace; objetos 3D são criados sob demanda.
 */
(function(){
  'use strict';
  var K=window.K;
  if(!K||typeof K!=='object')throw new Error('MPPrismasFibrasV1 requer window.K.');
  if(K.MPPrismasFibrasV1)throw new Error('MPPrismasFibrasV1: namespace duplicado.');
  var NS='MPPrismasFibrasV1',VERSION='1.0.0',RAD=Math.PI/180;
  var BASE=Object.freeze({duracaoS:11,indiceCauchyA:1.49,indiceCauchyB:0.010,
    nNucleo:1.49,nRevestimento:1.42,anguloGuiadoDeg:12,anguloVazamentoDeg:27,
    meiaAlturaNucleoM:.14,meiaAlturaExternaM:.315,comprimentoFibraM:3.0});
  var COLORS=Object.freeze({chao:0x314954,parede:0x718b92,faixa:0x96afb5,
    mesa:0x9a775e,metal:0x526977,metalClaro:0xb5ccd2,escuro:0x1d303a,
    dourado:0xe2bb70,vidro:0xa0e5ef,nucleo:0x81d9df,revestimento:0x5d8995,
    branco:0xf7f7e6,raioGuia:0x70f4c4,raioEscape:0xffa76c,
    painel:0x243a43,azul:0x516dff,verde:0x63e2b4});
  var ONDAS=Object.freeze([450,500,550,600,650,680]);
  var TINTAS=Object.freeze([0x586dff,0x3bbafa,0x57df91,0xf4d75c,0xff9665,0xff5260]);
  function numero(v,k,min,max){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)
    throw new RangeError(NS+': '+k+' fora de ['+min+', '+max+'].');return v;}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function ease(v){v=clamp(v,0,1);return v*v*(3-2*v);}
  function fase(t,a,b){return ease((t-a)/(b-a));}
  function unit(v){var n=Math.hypot(v[0],v[1]);if(n<1e-12)throw new Error(NS+': direção nula.');return [v[0]/n,v[1]/n];}
  function dot(a,b){return a[0]*b[0]+a[1]*b[1];}
  function add(a,b,s){return [a[0]+b[0]*s,a[1]+b[1]*s];}
  function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
  function cross(a,b){return a[0]*b[1]-a[1]*b[0];}
  function parametros(op){
    if(op===undefined)op={};
    if(!op||typeof op!=='object'||Array.isArray(op))throw new TypeError(NS+': op deve ser objeto.');
    var extra=op.parametros||{};
    if(!extra||typeof extra!=='object'||Array.isArray(extra))throw new TypeError(NS+': parametros deve ser objeto.');
    Object.keys(extra).forEach(function(k){if(!Object.prototype.hasOwnProperty.call(BASE,k))
      throw new RangeError(NS+': parâmetro desconhecido '+k);});
    var p=Object.assign({},BASE,extra);
    if(p.duracaoS!==11)throw new RangeError(NS+': duração demonstrativa fixa de 11 s.');
    numero(p.indiceCauchyA,'indiceCauchyA',1.48,1.51);
    numero(p.indiceCauchyB,'indiceCauchyB',.006,.012);
    numero(p.nNucleo,'nNucleo',1.47,1.52);
    numero(p.nRevestimento,'nRevestimento',1.38,1.45);
    if(p.nRevestimento>=p.nNucleo)throw new RangeError(NS+': nRevestimento < nNucleo obrigatório.');
    numero(p.anguloGuiadoDeg,'anguloGuiadoDeg',4,15);
    numero(p.anguloVazamentoDeg,'anguloVazamentoDeg',24,35);
    numero(p.meiaAlturaNucleoM,'meiaAlturaNucleoM',.12,.16);
    numero(p.meiaAlturaExternaM,'meiaAlturaExternaM',.30,.34);
    numero(p.comprimentoFibraM,'comprimentoFibraM',2.8,3.2);
    var crit=Math.asin(p.nRevestimento/p.nNucleo)/RAD;
    if(90-p.anguloGuiadoDeg<=crit+1e-7 || 90-p.anguloVazamentoDeg>=crit-1e-7)
      throw new RangeError(NS+': ângulos precisam produzir uma reflexão total e uma transmissão ao revestimento.');
    return Object.freeze(p);
  }
  function dispersao(lambda,p){numero(lambda,'comprimentoDeOndaNm',420,700);
    return p.indiceCauchyA+p.indiceCauchyB/Math.pow(lambda/1000,2);}
  // normal aponta do primeiro meio para o segundo; se k<0 há reflexão interna total.
  function snell(d,normal,n1,n2){
    var v=unit(d),nn=unit(normal),a=dot(v,nn);
    if(a<=0)throw new RangeError(NS+': normal sem orientação transmissiva.');
    var eta=n1/n2,tangent=[eta*(v[0]-a*nn[0]),eta*(v[1]-a*nn[1])];
    var k=1-dot(tangent,tangent);
    if(k<0){var reflected=[v[0]-2*a*nn[0],v[1]-2*a*nn[1]];
      return Object.freeze({reflexaoTotal:true,direcao:unit(reflected),cossenoIncidencia:a,
        senoIncidencia:Math.sqrt(Math.max(0,1-a*a)),senoTransmissao:Math.sqrt(Math.max(0,dot(tangent,tangent)))});
    }
    var out=unit(add(tangent,nn,Math.sqrt(Math.max(0,k))));
    return Object.freeze({reflexaoTotal:false,direcao:out,cossenoIncidencia:a,
      senoIncidencia:Math.sqrt(Math.max(0,1-a*a)),
      senoTransmissao:Math.sqrt(Math.max(0,dot(tangent,tangent)))});
  }
  function cruzarRaioSegmento(orig,d,a,b){
    var ab=[b[0]-a[0],b[1]-a[1]],ao=[a[0]-orig[0],a[1]-orig[1]],den=cross(d,ab);
    if(Math.abs(den)<1e-10)throw new RangeError(NS+': feixe paralelo à face.');
    var t=cross(ao,ab)/den,u=cross(ao,d)/den;
    if(t<=1e-10||u<0||u>1)throw new RangeError(NS+': feixe não intersecta face do prisma.');
    return {ponto:add(orig,d,t),distancia:t,fracFace:u};
  }
  // Prisma de seção triangular: fonte -> face esquerda -> face direita -> anteparo.
  function prisma(lambda,op){
    var p=parametros(op),n=dispersao(lambda,p);
    var A=[-.55,-.12],B=[.55,-.12],C=[0,1.10];
    var fonte=[-1.67,.34],entrada=[A[0]+(C[0]-A[0])*(.34-A[1])/(C[1]-A[1]),.34];
    var nEntrar=unit([C[1]-A[1],-(C[0]-A[0])]);
    var d1=[1,0],r1=snell(d1,nEntrar,1,n);
    var inter=cruzarRaioSegmento(entrada,r1.direcao,C,B),saida=inter.ponto;
    var nSair=unit([C[1]-B[1],B[0]-C[0]]);
    var r2=snell(r1.direcao,nSair,n,1);
    if(r2.reflexaoTotal)throw new RangeError(NS+': configuração do prisma provoca RIT indesejada na saída.');
    var screenX=1.52,ds=(screenX-saida[0])/r2.direcao[0];
    if(!(ds>0))throw new RangeError(NS+': anteparo atrás do feixe.');
    var tela=add(saida,r2.direcao,ds);
    return Object.freeze({ondaNm:lambda,indice:n,entrada:entrada,saida:saida,tela:tela,
      fonte:fonte,pontos:[fonte,entrada,saida,tela],direcaoDentro:r1.direcao,
      direcaoSaida:r2.direcao,normalEntrada:nEntrar,normalSaida:nSair,
      incidenciaEntradaDeg:Math.acos(dot(d1,nEntrar))/RAD,
      refracaoEntradaDeg:Math.acos(dot(r1.direcao,nEntrar))/RAD,
      incidenciaSaidaDeg:Math.acos(dot(r1.direcao,nSair))/RAD,
      refracaoSaidaDeg:Math.acos(dot(r2.direcao,nSair))/RAD});
  }
  function fibra(anguloGraus,op){
    var p=parametros(op),angle=numero(anguloGraus,'anguloInternoComEixoDeg',1,50)*RAD;
    var thetaCrit=Math.asin(p.nRevestimento/p.nNucleo)/RAD;
    var h=p.meiaAlturaNucleoM,he=p.meiaAlturaExternaM;
    var x0=-p.comprimentoFibraM/2,x1=p.comprimentoFibraM/2;
    var points=[[x0,0]],eventos=[];
    var dir=unit([Math.cos(angle),Math.sin(angle)]),curr=points[0],escaped=false,hitOuter=false;
    for(var i=0;i<25;i++){
      var target=dir[1]>0?h:-h,travel=(target-curr[1])/dir[1];
      var dx=travel*dir[0];
      if(travel<=1e-10)throw new RangeError(NS+': trajetória tangente inválida.');
      if(curr[0]+dx>=x1){points.push([x1,curr[1]+(x1-curr[0])*dir[1]/dir[0]]);break;}
      var point=[curr[0]+dx,target],n=[0,dir[1]>0?1:-1],test=snell(dir,n,p.nNucleo,p.nRevestimento);
      points.push(point);eventos.push({ponto:point,tipo:test.reflexaoTotal?'reflexao-total':'transmissao-revestimento',
        thetaIncidenciaDeg:Math.acos(dot(dir,n))/RAD});
      if(test.reflexaoTotal){dir=test.direcao;curr=point;continue;}
      // Transmissão para o revestimento, que NÃO é o ar exterior. Sem propagação na casca além da parede externa.
      escaped=true;dir=test.direcao;var outer=dir[1]>0?he:-he;
      var tc=(outer-point[1])/dir[1],tx=(x1-point[0])/dir[0],dt=Math.min(tc,tx);
      points.push(add(point,dir,dt));hitOuter=tc<=tx;break;
    }
    if(points.length<2)throw new Error(NS+': fibra sem caminho.');
    return Object.freeze({anguloInternoComEixoDeg:anguloGraus,indiceNucleo:p.nNucleo,
      indiceRevestimento:p.nRevestimento,anguloCriticoDeg:thetaCrit,
      incidenciaNaParedeDeg:90-anguloGraus,reflexaoTotal:!escaped,
      vazamentoParaRevestimento:escaped,atingeParedeExterna:hitOuter,
      fimNoNucleo:!escaped,reflexoes:eventos.filter(function(e){return e.tipo==='reflexao-total';}).length,
      pontos:points,eventos:eventos});
  }
  function calcular(op){
    op=op||{};var p=parametros({parametros:op.parametros});
    var t=numero(op.tempoS===undefined?0:op.tempoS,'tempoS',-1e6,1e6),time=clamp(t,0,11);
    var indiceVisivel=fase(time,.4,1.0),disp=fase(time,1.0,4.4);
    var guided=fase(time,6.0,8.1),escape=fase(time,8.1,10.1);
    return Object.freeze({tempoS:time,fase:time<1?'incidencia':time<4.4?'dispersao':time<6?'comparar':
      time<8.1?'reflexao-total':time<10.1?'vazamento':'conclusao',
      entradaVisivel:indiceVisivel,dispersaoVisivel:disp,guiaVisivel:guided,
      vazamentoVisivel:escape,indices:ONDAS.map(function(l){return dispersao(l,p);}),
      anguloCriticoDeg:Math.asin(p.nRevestimento/p.nNucleo)/RAD,
      parametros:p});
  }
  function three(){if(!window.THREE||typeof window.THREE.Group!=='function')
    throw new Error(NS+': window.THREE r160 indisponível.');return window.THREE;}
  function criar(op){
    op=op||{};var p=parametros(op),T=three();
    if(typeof K.malha!=='function')throw new Error(NS+': K.malha ausente.');
    var cores=Object.assign({},COLORS,op.cores||{}),g=new T.Group(),parts={},geos=[],mats=[];
    var destroyed=false,last=null;g.name='C09-P5-Prismas-e-Fibras';
    function material(key,options){var m=new T.MeshStandardMaterial(Object.assign({color:cores[key],roughness:.52,
      metalness:['metal','metalClaro','dourado'].includes(key)?.32:.03},options||{}));mats.push(m);return m;}
    function basic(color){var m=new T.MeshBasicMaterial({color:color,transparent:true,opacity:.93,
      depthWrite:false});mats.push(m);return m;}
    var M={};Object.keys(COLORS).forEach(function(k){M[k]=material(k);});
    M.glas=material('vidro',{transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide,roughness:.10});
    M.core=material('nucleo',{transparent:true,opacity:.25,depthWrite:false,roughness:.14});
    M.clad=material('revestimento',{transparent:true,opacity:.17,depthWrite:false,roughness:.26});
    function group(par,name,at){var v=new T.Group();v.name=name;if(at)v.position.set(at[0],at[1],at[2]);if(par)par.add(v);return v;}
    function shape(par,geo,mat,at,name){geos.push(geo);var v=K.malha(geo,mat);v.name=name||'';
      if(at)v.position.set(at[0],at[1],at[2]);par.add(v);return v;}
    function box(par,dim,mat,at,name){return shape(par,new T.BoxGeometry(dim[0],dim[1],dim[2]),mat,at,name);}
    function cyl(par,r,h,mat,at,name){return shape(par,new T.CylinderGeometry(r,r,h,18),mat,at,name);}
    function sphere(par,r,mat,at,name){return shape(par,new T.SphereGeometry(r,12,8),mat,at,name);}
    // Oficina física compartilhável: piso, parede estratificada, duas bancadas.
    box(g,[8.25,.14,3.15],M.chao,[0,.03,0],'piso-fisico');
    box(g,[8.25,3.48,.10],M.parede,[0,1.79,-1.60],'parede-pesquisa');
    for(var j=0;j<8;j++)box(g,[.028,3.1,.05],M.faixa,[-3.8+j*1.06,1.8,-1.53],'coluna-parede');
    for(var bx of [-1.74,1.75]){
      box(g,[3.70,.13,1.22],M.mesa,[bx,.76,0],'bancada-tampo');
      for(var xx of [-1.6,1.6])for(var zz of [-.44,.44])box(g,[.09,.61,.09],M.escuro,[bx+xx,.39,zz],'bancada-perna');
    }
    // PRISMA; seção real em XY e espessura em Z, sem textura ou imagem falsa.
    var prismGroup=group(g,'estacao-prisma',[-1.80,1.19,.20]);parts.estacaoPrisma=prismGroup;
    var sh=new T.Shape();sh.moveTo(-.55,-.12);sh.lineTo(.55,-.12);sh.lineTo(0,1.10);sh.closePath();
    var prism=shape(prismGroup,new T.ExtrudeGeometry(sh,{depth:.33,bevelEnabled:false,steps:1}),
      M.glas,[0,0,-.17],'corpo-prisma-vidro');parts.prisma=prism;
    for(var a of [[-.55,-.12],[.55,-.12]])cyl(prismGroup,.045,.095,M.dourado,[a[0],-.165,0],'apoio-do-prisma');
    var laser=group(prismGroup,'fonte-branca',[-1.69,.34,0]);parts.fonte=laser;
    box(laser,[.30,.19,.28],M.escuro,[0,0,0],'projetor');
    cyl(laser,.065,.12,M.metalClaro,[.21,0,0],'colimador').rotation.z=-Math.PI/2;
    var screen=group(prismGroup,'anteparo-dispersao',[1.52,-.42,0]);parts.anteparo=screen;
    box(screen,[.075,.53,.38],M.escuro,[0,0,0],'moldura');
    box(screen,[.012,.45,.32],M.painel,[-.048,0,0],'superficie');
    box(prismGroup,[.07,.35,.1],M.metalClaro,[1.52,-.75,-.04],'pe-anteparo');
    box(prismGroup,[.24,.035,.30],M.dourado,[1.52,-.93,-.04],'base-anteparo');
    // Réguas para leitura do espectro sem inventar separação artificial entre hits.
    var spectra=[],markers=[],prismData=ONDAS.map(function(l){return prisma(l,{parametros:p});});
    var cylinderUnit=new T.CylinderGeometry(1,1,1,8);geos.push(cylinderUnit);
    function pathVisual(parent,tag,color,maxSeg){var arr=[],mat=basic(color);
      for(var i=0;i<maxSeg;i++){var v=K.malha(cylinderUnit,mat);v.name=tag+'-segmento-'+i;
        parent.add(v);arr.push(v);}return arr;}
    function seg(m,a,b,width){var dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,.205);
      m.scale.set(width,len,width);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/len,dy/len,0));}
    function caminho(visual,points,frac){var length=0;for(var i=1;i<points.length;i++)length+=dist(points[i],points[i-1]);
      var left=clamp(frac,0,1)*length;
      for(var j=0;j<visual.length;j++){
        var mesh=visual[j],a=points[j],b=points[j+1];
        if(!a||!b){mesh.visible=false;continue;}
        var size=dist(a,b),used=Math.min(size,Math.max(0,left));left-=used;
        if(used<=1e-10){mesh.visible=false;mesh.position.set(0,0,0);mesh.quaternion.identity();mesh.scale.set(1,1,1);continue;}
        mesh.visible=true;seg(mesh,a,add(a,unit([b[0]-a[0],b[1]-a[1]]),used),.011);
      }
    }
    var input=pathVisual(prismGroup,'feixe-incidente-branco',cores.branco,1);parts.feixeBranco=input[0];
    prismData.forEach(function(q,i){
      var r=pathVisual(prismGroup,'espectro-'+q.ondaNm+'nm',TINTAS[i],3);
      spectra.push(r);var marker=box(screen,[.022,.013,.225],basic(TINTAS[i]),[-.062,q.tela[1]+.42,0],
        'marcador-'+q.ondaNm+'nm');markers.push(marker);
    });
    parts.raioPrismaInterno=spectra[0][1];parts.raioPrismaSaida=spectra[0][2];parts.marcadorEspectro=markers[0];
    // FIBRAS: duas guias planares retas em corte, uma guiada e outra com perda.
    var fibersGroup=group(g,'estacao-fibras',[1.76,1.59,.18]);parts.estacaoFibras=fibersGroup;
    var guide=fibra(p.anguloGuiadoDeg,{parametros:p});
    var leaking=fibra(p.anguloVazamentoDeg,{parametros:p});
    var fiberRigs=[];
    function fiberBench(id,y,trace,color){
      var fg=group(fibersGroup,id,[0,y,0]);
      box(fg,[p.comprimentoFibraM+.16,p.meiaAlturaExternaM*2,.35],M.clad,[0,0,-.065],id+'-revestimento');
      box(fg,[p.comprimentoFibraM,p.meiaAlturaNucleoM*2,.38],M.core,[0,0,-.055],id+'-nucleo');
      for(var sgn of [-1,1]){
        box(fg,[p.comprimentoFibraM+.05,.022,.09],M.metalClaro,[0,sgn*p.meiaAlturaExternaM,-.24],id+'-parede-externa');
        box(fg,[p.comprimentoFibraM,.014,.05],M.dourado,[0,sgn*p.meiaAlturaNucleoM,.20],id+'-fronteira-nucleo');
      }
      box(fg,[.10,.28,.17],M.escuro,[-p.comprimentoFibraM/2-.09,0,0],id+'-acoplador');
      box(fg,[.11,.36,.17],M.metalClaro,[p.comprimentoFibraM/2+.09,0,0],id+'-receptor');
      var rays=pathVisual(fg,id+'-raio',color,8);
      var bounce=trace.eventos.map(function(ev,i){return sphere(fg,.032,basic(color),
        [ev.ponto[0],ev.ponto[1],.225],id+'-incidencia-'+i);});
      return {grupo:fg,raios:rays,eventos:bounce,trace:trace};
    }
    fiberRigs.push(fiberBench('fibra-guiada',.44,guide,cores.raioGuia));
    fiberRigs.push(fiberBench('fibra-com-perda',-.40,leaking,cores.raioEscape));
    parts.fibraGuiada=fiberRigs[0].grupo;parts.fibraPerda=fiberRigs[1].grupo;
    parts.raioGuiado=fiberRigs[0].raios[0];parts.raioVazamento=fiberRigs[1].raios[0];
    parts.interfaceGuiada=fiberRigs[0].eventos[0];parts.interfaceVazamento=fiberRigs[1].eventos[0];
    // Letreiros físicos geométricos codificados por cor; sem logo ou nome de canal.
    box(fibersGroup,[.56,.055,.06],M.verde,[-1.04,.83,.20],'indicador-guiada');
    box(fibersGroup,[.56,.055,.06],M.raioEscape,[-1.04,-.02,.20],'indicador-revestimento');
    var cameras=Object.freeze({
      conjunto:{pos:[.55,3.55,8.35],alvo:[0,1.65,0],fov:43},
      prisma:{pos:[-1.82,2.55,3.9],alvo:[-1.85,1.57,.18],fov:39},
      dispersao:{pos:[-1.16,2.43,3.8],alvo:[-1.13,1.36,.16],fov:36},
      fibra:{pos:[1.78,2.55,4.55],alvo:[1.76,1.65,.10],fov:40},
      guiada:{pos:[1.68,2.48,3.27],alvo:[1.76,2.02,.17],fov:34},
      vazamento:{pos:[1.69,1.90,3.28],alvo:[1.76,1.20,.17],fov:34}});
    function atualizar(t){if(destroyed)throw new Error(NS+': extensão descartada.');
      var s=calcular({tempoS:t,parametros:p});
      caminho(input,[[ -1.67,.34],prismData[0].entrada],s.entradaVisivel);
      for(var j=0;j<prismData.length;j++){
        var q=prismData[j],frac=s.dispersaoVisivel;
        // A fonte incidente é branca; componentes espectrais passam a surgir na entrada.
        caminho(spectra[j],[q.entrada,q.entrada,q.saida,q.tela],frac);
        // O primeiro segmento repetido é ocultado para não produzir um feixe fictício.
        spectra[j][0].visible=false;
        markers[j].visible=frac>=1-1e-9;
      }
      for(var k=0;k<fiberRigs.length;k++){
        var rig=fiberRigs[k],f=k===0?s.guiaVisivel:s.vazamentoVisivel;
        caminho(rig.raios,rig.trace.pontos,f);
        var total=0,points=rig.trace.pontos;
        for(var qk=1;qk<points.length;qk++)total+=dist(points[qk],points[qk-1]);
        rig.eventos.forEach(function(marker,idx){
          var ev=rig.trace.eventos[idx];
          var len=0;for(var ii=1;ii<points.length;ii++){
            len+=dist(points[ii],points[ii-1]);if(dist(points[ii],ev.ponto)<1e-7)break;}
          marker.visible=f*total>=len-1e-9;
        });
      }
      last=s;return s;
    }
    function camera(name,t){if(!Object.prototype.hasOwnProperty.call(cameras,name))
      throw new RangeError(NS+': plano de câmera inválido '+name);
      numero(t===undefined?0:t,'tempoCamera',0,86400);
      if(!K.camera)throw new Error(NS+': K.camera indisponível.');
      g.updateMatrixWorld(true);var c=cameras[name];
      K.camera.position.copy(g.localToWorld(new T.Vector3(c.pos[0],c.pos[1],c.pos[2])));
      K.camera.lookAt(g.localToWorld(new T.Vector3(c.alvo[0],c.alvo[1],c.alvo[2])));
      K.camera.fov=c.fov;K.camera.updateProjectionMatrix();
    }
    function dispose(){if(destroyed)return;destroyed=true;
      if(g.parent)g.parent.remove(g);
      geos.forEach(function(o){o.dispose();});mats.forEach(function(o){o.dispose();});}
    atualizar(0);
    return Object.freeze({g:g,pecas:parts,versao:VERSION,parametros:p,
      limites:Object.freeze({duracaoS:11,ondasNm:ONDAS.slice(),
        angulosInternosGraus:[p.anguloGuiadoDeg,p.anguloVazamentoDeg]}),
      dimensoes:Object.freeze({largura:8.25,altura:3.60,profundidade:3.15}),
      ancoras:Object.freeze({prisma:[-1.80,1.19,.20],anteparo:[-.28,.77,.20],
        fibraGuiada:[1.76,2.03,.18],fibraPerda:[1.76,1.19,.18]}),
      capacidades:Object.freeze(['snell-prisma','cauchy-dispersao','anteparo-espectral',
        'reflexao-interna-total','vazamento-revestimento','fibra-guia-planar',
        'tempo-absoluto','cameras-sem-escala-artificial']),cameras:cameras,
      atualizar:atualizar,estado:function(){return last;},camera:camera,dispose:dispose});
  }
  K.MPPrismasFibrasV1=Object.freeze({versao:VERSION,limites:BASE,ondas:ONDAS.slice(),
    parametros:parametros,dispersao:function(nm,op){return dispersao(nm,parametros(op));},
    snell:snell,prisma:prisma,fibra:fibra,calcular:calcular,criar:criar});
})();
