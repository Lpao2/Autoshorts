;(function(){if(Object.hasOwn(K,"MPM03140AradoAivecaV1")||Object.hasOwn(window,"MPM03140AradoAivecaV1"))throw Error("Expanded namespace occupied: "+"MPM03140AradoAivecaV1");})();
/* Acervo 3D: MPM03140AradoAivecaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03140AradoAivecaV1 && root.MPM03140AradoAivecaV1 !== api) throw Error('namespace ocupado');
    root.MPM03140AradoAivecaV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "solo", "sulco", "engate", "roda", "disco", "relhas", "aivecas", "leivas", "indicador"]);
  const portas = Object.freeze(["engate", "sulco"]);
  const pois = Object.freeze(["centro", "base", "solo", "sulco", "engate", "roda", "disco", "relhas", "aivecas", "leivas", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'relha_suspensa']);
  const C = Object.freeze({
    petroleo: 0x394f4d, escuro: 0x2f3d3b, salvia: 0x68968a, creme: 0xd9e5d8,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, brasa: 0xc47943,
    sinal: 0xc8553d, verde: 0x7a9062, terra: 0x786451, argila: 0xa77a5b,
    areia: 0xcfad87,
  });
  const tau = Math.PI * 2;
  const limitar = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const volta = x => x - Math.floor(x);
  const suave = x => limitar(x) ** 2 * (3 - 2 * limitar(x));
  const misturar = (a, b, f) => a + (b - a) * f;

  function normalizar(controles) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ligado = c.ligado && c.comando > 0;
    const falha = ligado && c.falha !== 'nenhuma';
    const operando = ligado && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(t, 0) * c.comando : 0;
    const fase = volta(tempo / 5.4 + .12);
    const giro = tau * tempo;
    const fundo = operando ? .57 + .19 * Math.sin(fase * tau) : .04;
    return { operando, falha, tempo, giro, fase, fundo };
  }

  function bloco(T, w, h, d, raio) {
    const r = Math.min(raio, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
    const { position, normal } = geo.attributes;
    const ponto = new T.Vector3(), miolo = new T.Vector3(), direcao = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      ponto.fromBufferAttribute(position, i);
      miolo.set(limitar(ponto.x, r - w / 2, w / 2 - r), limitar(ponto.y, r - h / 2, h / 2 - r),
        limitar(ponto.z, r - d / 2, d / 2 - r));
      direcao.subVectors(ponto, miolo).normalize();
      ponto.copy(miolo).addScaledVector(direcao, r);
      position.setXYZ(i, ponto.x, ponto.y, ponto.z);
      normal.setXYZ(i, direcao.x, direcao.y, direcao.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03140AradoAivecaV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map(), geometrias = new Set();
    const aco = { roughness: .53, metalness: .24 };
    const luz = cor => ({ emissive: cor, emissiveIntensity: .66 });
    const V = a => new T.Vector3(...a);

    function grupo(pai, x = 0, y = 0, z = 0, nome = '') {
      const q = new T.Group();
      q.name = nome;
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }

    function material(cor, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      return materiais.get(chave);
    }

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op, raio = .045) {
      return malha(pai, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }

    function cil(pai, cor, r, h, x, y, z, eixo = 'z', n = 16, op = aco, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 24, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      return m;
    }

    function elipse(pai, cor, x, y, z, rx, ry, rz, op, n = 10) {
      const m = malha(pai, new T.SphereGeometry(1, n, 7), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
      return m;
    }

    function eixoEntre(m, a, b) {
      const u = V(a), d = V(b).sub(u);
      m.position.copy(u).addScaledVector(d, .5);
      m.scale.y = Math.max(.001, d.length());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      return m;
    }

    function haste(pai, cor, r, a, b, n = 9, op = aco) {
      return eixoEntre(cil(pai, cor, r, 1, 0, 0, 0, 'y', n, op), a, b);
    }

    function barra(pai, cor, w, d, a, b, op) {
      return eixoEntre(caixa(pai, cor, w, 1, d, 0, 0, 0, op), a, b);
    }

    function trilha(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }

    function tubo(pai, cor, r, pontos, op = aco, segmentos = 22) {
      return malha(pai, new T.TubeGeometry(trilha(pontos), segmentos, r, 7, false), cor, 0, 0, 0, op);
    }

    function pontos(pai, cor, r, n, caminho, op = luz(cor)) {
      const curva = trilha(caminho);
      const contas = Array.from({ length: n }, () => elipse(pai, cor, 0, 0, 0, r, r, r, op, 8));
      return (ritmo, visivel) => contas.forEach((m, i) => {
        m.position.copy(curva.getPointAt(volta(ritmo + i / n)));
        m.visible = visivel;
      });
    }

    function pino(pai, x, y, z, eixo = 'z', r = .05) {
      return cil(pai, C.metal, r, .046, x, y, z, eixo, 6);
    }

    function base(w, d) {
      for (const x of [-w * .35, w * .35]) {
        caixa(p.base, C.petroleo, .43, .14, d, x, .07, 0);
        for (const z of [-d * .40, d * .40]) pino(p.base, x, .255, z, 'y');
      }
      caixa(p.base, C.petroleo, w, .12, d, 0, .17, 0);
      caixa(p.base, C.salvia, w - .10, .037, d - .09, 0, .245, 0);
      for (const z of [-d / 2, d / 2]) caixa(p.base, C.escuro, w - .15, .037, .027, 0, .155, z);
    }

    function engrenagem(pai, x, y, z, r, dentes, cor = C.cobre) {
      const q = grupo(pai, x, y, z);
      anel(q, cor, r * .82, r * .14, 0, 0, 0);
      cil(q, C.metal, r * .28, .15, 0, 0, 0, 'z', 12);
      for (let j = 0; j < dentes; j++) {
        const a = tau * j / dentes;
        const m = caixa(q, cor, r * .26, r * .31, .135, -Math.sin(a) * r, Math.cos(a) * r, 0, aco, .014);
        m.rotation.z = a;
      }
      for (let j = 0; j < 4; j++) {
        const a = tau * j / 4;
        barra(q, cor, r * .27, .105, [0, 0, 0], [Math.cos(a) * r * .80, Math.sin(a) * r * .80, 0]);
      }
      pino(q, 0, 0, .09);
      return q;
    }

    function medidor(x, y, z, r = .24) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, C.petroleo, r + .039, .113, 0, 0, 0, 'z');
      cil(q, C.creme, r, .028, 0, 0, .06, 'z', 22);
      anel(q, C.amarelo, r, .021, 0, 0, .079);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * .62;
        const m = caixa(q, i > 4 ? C.sinal : C.petroleo, .017, .05, .018,
          -Math.sin(a) * r * .79, Math.cos(a) * r * .79, .083);
        m.rotation.z = a;
      }
      const ponteiro = grupo(q, 0, 0, .112);
      caixa(ponteiro, C.brasa, .025, r * .80, .021, 0, r * .29, 0);
      pino(ponteiro, 0, 0, .011, 'z', .032);
      return v => { ponteiro.rotation.z = misturar(1.85, -1.85, limitar(v)); };
    }

    function mancal(pai, x, y, z, r) {
      caixa(pai, C.salvia, r * 2.4, r * 1.7, .21, x, y, z);
      cil(pai, C.petroleo, r, .28, x, y, z);
      anel(pai, C.amarelo, r * .8, .027, x, y, z + .15);
      for (const lado of [-1, 1]) pino(pai, x + lado * r, y - r * .48, z + .135);
    }

    function esteira(pai, x1, x2, y, z, d, n, inclinacao = 0) {
      const q = grupo(pai, x1, y, z);
      q.rotation.z = inclinacao;
      const l = x2 - x1, r = .112;
      const roletes = [0, l].map(x => grupo(q, x, 0, 0));
      for (const rolete of roletes) {
        cil(rolete, C.escuro, r, d, 0, 0, 0);
        caixa(rolete, C.metal, .19, .032, .035, 0, 0, d / 2 + .018);
        pino(rolete, 0, 0, d / 2 + .033);
      }
      for (const lado of [-1, 1]) {
        caixa(q, C.petroleo, l, .086, .073, l / 2, -.032, lado * d * .51);
      }
      caixa(q, C.escuro, l, .042, d * .91, l / 2, .062, 0);
      const taliscas = Array.from({ length: n }, () => caixa(q, C.metal, .052, .031, d * .94, 0, .108, 0));
      return ritmo => {
        roletes.forEach(m => { m.rotation.z = -ritmo * l / r; });
        taliscas.forEach((m, i) => { m.position.x = l * volta(i / n + ritmo); });
      };
    }

    function meiaCamara(pai, cor, r, comprimento, x, y, z) {
      const geo = new T.CylinderGeometry(r, r, comprimento, 26, 1, true, Math.PI, Math.PI);
      geo.rotateY(-Math.PI / 2).rotateZ(-Math.PI / 2);
      return malha(pai, geo, cor, x, y, z, { ...aco, side: T.DoubleSide });
    }

    function roda(pai, x, y, z, r, d) {
      const q = grupo(pai, x, y, z);
      cil(q, C.escuro, r * .93, d, 0, 0, 0, 'z', 24);
      for (const lado of [-1, 1]) {
        anel(q, C.escuro, r * .78, r * .18, 0, 0, lado * d * .32);
        cil(q, C.amarelo, r * .55, .075, 0, 0, lado * (d / 2 + .006), 'z');
        cil(q, C.metal, r * .29, .10, 0, 0, lado * (d / 2 + .045), 'z');
      }
      for (let i = 0; i < 12; i++) {
        const a = tau * i / 12;
        const m = caixa(q, C.petroleo, r * .34, r * .15, d * .97, -Math.sin(a) * r * .93, Math.cos(a) * r * .93, 0);
        m.rotation.z = a;
      }
      for (let i = 0; i < 5; i++) {
        const a = tau * i / 5;
        pino(q, Math.cos(a) * r * .19, Math.sin(a) * r * .19, d / 2 + .096, 'z', .029);
      }
      return q;
    }

    base(5.66,2.72);
    for (let i=0;i<4;i++) {
      const cor=[C.terra,C.argila,C.areia,C.terra][i];
      caixa(p.solo,cor,2.02,.15,2.38,-1.67,.34+i*.14,-.10);
      caixa(p.solo,cor,3.20,.15,1.06, .57,.34+i*.14,-.77);
    }
    caixa(p.sulco,C.argila,3.26,.18,1.28,.57,.35,.48);
    barra(p.sulco,C.areia,.097,.083,[-.92,.67,-.19],[2.20,.66,-.19]);
    barra(p.sulco,C.terra,.18,.37,[-.85,.59,.00],[2.60,.59,.00]);
    for (let i=0;i<17;i++) {
      const x=-2.57+i*.302;
      elipse(p.solo,i%2 ? C.verde : C.argila,x,.807,.77-(i%4)*.47,.13,.053,.12);
      if (i<12) elipse(p.sulco,i%2 ? C.terra : C.areia,-.95+i*.31,.463,.24+i%3*.21,.097,.053,.087);
    }
    const quadro = grupo(p.engate);
    barra(quadro,C.salvia,.25,.25,[-2.33,1.93,-.20],[2.53,2.04,-.20]);
    barra(quadro,C.amarelo,.064,.083,[-2.34,2.05,-.03],[2.51,2.16,-.03]);
    for (const z of [-.57,.32]) barra(quadro,C.petroleo,.14,.15,[-2.62,1.83,-.03],[-1.56,2.00,z]);
    barra(quadro,C.cobre,.14,.13,[-2.62,1.83,-.03],[-1.87,2.61,-.15]);
    barra(quadro,C.metal,.097,.11,[-1.87,2.61,-.15],[-.90,2.09,-.17]);
    pino(quadro,-2.62,1.83,.06,'z',.065);
    const pneu=roda(p.roda,2.16,1.26,-.72,.46,.34);
    barra(p.roda,C.petroleo,.16,.17,[2.16,1.26,-.74],[2.16,2.05,-.23]);
    const disco = grupo(p.disco,-1.69,1.12,.76);
    cil(disco,C.metal,.396,.072,0,0,0,'z',28);
    anel(disco,C.amarelo,.358,.022,0,0,.047);
    for (let i=0;i<6;i++) {
      const a=tau*i/6;
      pino(disco,.24*Math.cos(a),.24*Math.sin(a),.049,'z',.036);
    }
    haste(p.disco,C.cobre,.067,[-1.69,1.12,.70],[-1.60,1.91,.50]);
    const relhas = grupo(p.relhas), aivecas = grupo(p.aivecas);
    for (const x of [-.64,1.16]) {
      // Parâmetros da chapa: u segue a leiva, v atravessa sua largura.
      function superficie(u,v) {
        return [x-.63+u*1.36+v*.17,
          .67+.92*u*u+v*.39*Math.sin(u*2.04),
          .79-.59*u+v*(.64-.19*u)+.20*Math.sin(u*Math.PI)];
      }
      const formas = [], faces = [];
      for (const lado of [0,1]) for (let j=0;j<=8;j++) for (let k=0;k<=5;k++) {
        const [a,b,c] = superficie(j/8,k/5-.50);
        formas.push(a,b-lado*.067,c);
      }
      const face = (a,b,c,d) => faces.push(a,b,d,b,c,d);
      for (let j=0;j<8;j++) for (let k=0;k<5;k++) {
        const a=j*6+k;
        face(a,a+1,a+7,a+6);
        face(a+54,a+60,a+61,a+55);
      }
      for (let j=0;j<8;j++) {
        face(j*6,j*6+6,j*6+60,j*6+54);
        face(j*6+5,j*6+59,j*6+65,j*6+11);
      }
      for (let j=0;j<5;j++) {
        face(j,j+54,j+55,j+1);
        face(j+48,j+49,j+103,j+102);
      }
      const chapa = new T.BufferGeometry();
      chapa.setAttribute('position',new T.Float32BufferAttribute(formas,3));
      chapa.setIndex(faces);
      chapa.computeVertexNormals();
      malha(aivecas,chapa,C.metal,0,0,0,{ ...aco, side:T.DoubleSide });
      tubo(aivecas,C.amarelo,.038,Array.from({length:7},(_,i)=>superficie(i/6,.5)));
      barra(aivecas,C.petroleo,.12,.14,[x+.14,1.99,-.16],[x+.45,1.15,.47]);
      for (const u of [.29,.61,.86]) {
        const [a,b,c]=superficie(u,.27);
        pino(aivecas,a,b+.038,c,'y',.044);
      }
      const lamina=caixa(relhas,C.cobre,.86,.105,.68,x-.63,.713,.96);
      lamina.rotation.y=.34;
      barra(relhas,C.amarelo,.048,.077,[x-1.04,.756,1.11],[x-.37,.742,.64]);
      for (const dx of [-.25,.02]) pino(relhas,x-.63+dx,.782,.97,'y',.047);
    }
    const leivas = Array.from({length:8},(_,i) => {
      const q=grupo(p.leivas);
      caixa(q,i%2 ? C.argila : C.terra,.29,.136,.33,0,0,0);
      caixa(q,C.verde,.268,.062,.31,0,.092,0);
      return q;
    });
    barra(p.indicador,C.petroleo,.062,.063,[2.46,2.13,-.10],[2.47,2.18,.59]);
    const ler=medidor(2.47,2.23,.69,.197);

    // Reaplica a pose de repouso também aos objetos ocultos.
    const repouso = [];
    g.traverse(objeto => {
      if (objeto !== g) repouso.push([objeto, objeto.position.clone(), objeto.quaternion.clone(), objeto.scale.clone(), objeto.visible]);
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [objeto, pos, rot, dim, visivel] of repouso) {
        objeto.position.copy(pos);
        objeto.quaternion.copy(rot);
        objeto.scale.copy(dim);
        objeto.visible = visivel;
      }
      pneu.rotation.z=-e.giro*.41;
      disco.rotation.z=-e.giro*.57;
      const sobe=e.operando ? .13*(1-e.fundo) : .32;
      quadro.position.y=sobe*.24;
      relhas.position.y=sobe;
      aivecas.position.y=sobe;
      leivas.forEach((q,i)=>{
        const f=volta(e.tempo*.46+i*.237);
        const vira=suave((f-.15)/.56);
        q.position.set(-1.52+f*2.12+1.72*(i%2),.75+.62*Math.sin(Math.PI*vira),.95-.77*vira);
        q.rotation.set(vira*2.4,-.20*vira,.28*Math.sin(Math.PI*vira));
        q.visible=e.operando;
      });
      ler(e.fundo);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const alvo = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return alvo ? new T.Box3().setFromObject(alvo).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03140AradoAivecaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03140AradoAivecaV1"]=a;})();
;(function(){if(typeof K["MPM03140AradoAivecaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;
/* Separate stage for standalone models. Does not modify module bytes, scale or animation. */
(function(){'use strict';
const T=window.THREE;
function install(ns,globalExport){
 const api=K[ns];if(!api||typeof api.criar!=='function')throw Error('Factory missing');
 const wrapper=Object.freeze({...api,criar:function(){
   const a=globalExport?api.criar({THREE:T}):api.criar();
   const original=a.g||a.grupo||a.root;
   if(!original?.isObject3D||typeof a.atualizar!=='function')throw Error('Factory incompatible');
   a.atualizar(0);original.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(original),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)||Math.max(...size.toArray())>200)throw Error('Invalid model bounds');
   const stage=new T.Group();stage.name='expanded-model-stage';K.scene.add(stage);
   if(original.parent)original.removeFromParent();stage.add(original);
   const tabletop=Math.max(size.x,size.y,size.z)<1.1;
   const surfaceY=tabletop?.94:0;
   stage.position.set(-center.x,surfaceY-b.min.y,-center.z);
   const mesh=(w,h,d,x,y,z,color,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;K.scene.add(m);return m;};
   const floor=mesh(Math.max(8,size.x+6),.12,Math.max(8,size.z+6),0,-.06,0,0x849691,'expanded-physical-floor');
   let stand=null;if(tabletop){stand=mesh(Math.max(.65,size.x+.22),.94,Math.max(.55,size.z+.22),0,.47,0,0x697e7c,'expanded-display-plinth');}
   stage.updateWorldMatrix(true,true);
   // The executor points to the real floor mesh; model bounds never include furniture.
   const out={...a,g:stage,_expandedFloor:floor,_expandedStand:stand,_expandedPresentation:{tabletop,surfaceY,translation:stage.position.toArray(),scaleUnchanged:true},atualizar:t=>a.atualizar(t)};
   // Preserve live state: some M02 modules use a getter, others a method.
   if ('estado' in a) out.estado=(...args)=>typeof a.estado==='function'?a.estado(...args):a.estado;
   if(typeof a.indicadores==='function')out.indicadores=(...args)=>a.indicadores(...args);
   return out;
 }});
 K[ns]=wrapper;if(K[ns]!==wrapper)throw Error('Factory cannot be adapted');
}
window.AutoShortsExpandedStageV1=Object.freeze({install});
})();

;

;window.AutoShortsExpandedStageV1.install("MPM03140AradoAivecaV1",true);
