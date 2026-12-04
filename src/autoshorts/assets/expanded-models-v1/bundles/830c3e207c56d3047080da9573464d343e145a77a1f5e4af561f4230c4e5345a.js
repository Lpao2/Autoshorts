;(function(){if(Object.hasOwn(K,"MPM03074EstampagemProgressivaV1")||Object.hasOwn(window,"MPM03074EstampagemProgressivaV1"))throw Error("Expanded namespace occupied: "+"MPM03074EstampagemProgressivaV1");})();
/* Acervo 3D: MPM03074EstampagemProgressivaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03074EstampagemProgressivaV1 && root.MPM03074EstampagemProgressivaV1 !== api) throw Error('namespace ocupado'); root.MPM03074EstampagemProgressivaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","colunas","volante","carro","alimentador","tira","puncao","recorte","dobra","separador","calha","produto","indicador"]);
  const efeitos = Object.freeze([]);
  const portas = Object.freeze(["alimentador","calha"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'tira_travada']);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, f) => a + (b - a) * f;
  const suave = n => {
    const f = limite(n);
    return f * f * (3 - 2 * f);
  };
  const entre = (n, a, b) => suave((n - a) / (b - a));
  const { claro, salvia, petroleo, escuro, metal, cobre, dourado, laranja, brasa, azul, branco, vermelho } = {
    claro: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, dourado: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  };

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha === 'tira_travada';
    const tempo = ativo && !falhou && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const ciclo = tempo / 2.80 + .04;
    const fase = volta(ciclo);
    const passo = entre(fase, .04, .30);
    const curso = entre(fase, .30, .52) - entre(fase, .60, .84);
    return { ativo, falhou, tempo, fase, passo, curso, giro: TAU * ciclo,
      furo: fase >= .53, corte: fase >= .55, dobra: entre(fase, .53, .595), saida: entre(fase, .59, .94) };
  }
  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), delta = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(limite(a.x, -w / 2 + b, w / 2 - b), limite(a.y, -h / 2 + b, h / 2 - b), limite(a.z, -d / 2 + b, d / 2 - b));
      delta.subVectors(a, q).normalize();
      a.copy(q).addScaledVector(delta, b);
      p.setXYZ(i, a.x, a.y, a.z);
      n.setXYZ(i, delta.x, delta.y, delta.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03074EstampagemProgressivaV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }
    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const mats = new Map(), geos = new Set();
    const aco = { roughness: .46, metalness: .27 };
    function malha(pai, geo, cor, x, y, z, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op, raio) {
      return malha(q, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function cil(q, cor, r, h, x, y, z, eixo = 'y', fundo = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', arco = TAU, op = aco, n = 28) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, n, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .039) {
      return cil(q, metal, r, .036, x, y, z, eixo, r, 6);
    }
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    function orientar(m, a, b, escala = false) {
      m.position.copy(a).lerp(b, .5);
      const v = b.clone().sub(a);
      if (escala) m.scale.y = v.length();
      m.quaternion.setFromUnitVectors(vertical, v.normalize());
    }
    function barra(q, cor, w, d, a, b, op) {
      const av = V(a), bv = V(b);
      const m = caixa(q, cor, w, av.distanceTo(bv), d, 0, 0, 0, op);
      orientar(m, av, bv);
      return m;
    }
    function perfil(q, cor, pontos, z, profundidade, op) {
      const forma = new T.Shape(pontos.map(([x, y]) => new T.Vector2(x, y)));
      return malha(q, new T.ExtrudeGeometry(forma, { depth: profundidade, bevelEnabled: true,
        bevelThickness: .014, bevelSize: .014, bevelSegments: 1, curveSegments: 1 }), cor, 0, 0, z, op);
    }
    function base(w, d, h = .19) {
      for (const z of [-d / 2 + .115, d / 2 - .115]) {
        caixa(p.base, petroleo, w, h, .23, 0, h / 2, z);
        caixa(p.base, salvia, w - .10, .037, .205, 0, h + .012, z);
        for (const x of [-w / 2 + .15, w / 2 - .15]) parafuso(p.base, x, h + .037, z, 'y');
      }
      for (const x of [-w / 2 + .24, w / 2 - .24]) caixa(p.base, petroleo, .23, h, d - .22, x, h / 2, 0);
    }
    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, petroleo, r, .10, 0, 0, 0, 'z');
      cil(q, claro, r * .88, .029, 0, 0, .056, 'z');
      anel(q, dourado, r * .94, .012, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const marca = grupo(q, 0, 0, .079);
        marca.rotation.z = 2.05 - i * 4.10 / 6;
        caixa(marca, i > 4 ? brasa : escuro, .014, r * .15, .012, 0, r * .72, 0);
      }
      const agulha = grupo(q, 0, 0, .096);
      caixa(agulha, vermelho, .018, r * .82, .018, 0, r * .30, 0);
      cil(q, metal, r * .13, .027, 0, 0, .111, 'z');
      return agulha;
    }

    const altura = 1.33, fundo = .10;
    const passo = .85;
    const xs = [-1.14, -.29, .56, 1.41];
    base(5.60, 2.43);
    caixa(p.base, petroleo, 4.46, .49, 1.59, .18, .445, -.23);
    caixa(p.base, salvia, 4.37, .11, 1.65, .19, .708, -.23);
    caixa(p.base, metal, 3.83, .136, 1.13, .20, 1.088, .02);
    caixa(p.base, dourado, 3.82, .046, .061, .20, 1.10, .60);
    for (const x of [-1.42, -.54, .34, 1.22, 2.10]) {
      caixa(p.base, salvia, .62, .30, .085, x, .459, .59);
      for (const dx of [-.24, .22]) parafuso(p.base, x + dx, .453, .649, 'z', .032);
    }

    for (const x of [-1.86, 2.18]) {
      caixa(p.colunas, petroleo, .33, 2.67, .466, x, 2.024, -.65);
      caixa(p.colunas, salvia, .255, 2.33, .171, x, 1.985, -.415);
      caixa(p.colunas, metal, .51, .15, .62, x, 1.095, -.54);
      for (const y of [1.174, 2.24, 3.03]) {
        caixa(p.colunas, dourado, .308, .042, .066, x, y, -.303);
        parafuso(p.colunas, x, y - .095, -.297, 'z', .041);
      }
    }
    caixa(p.colunas, petroleo, 4.47, .41, .58, .14, 3.215, -.63);
    caixa(p.colunas, salvia, 4.44, .108, .62, .14, 3.435, -.63);
    for (const x of [-1.48, -.61, .22, 1.05, 1.90]) caixa(p.colunas, salvia, .34, .082, .10, x, 3.224, -.294);

    const volante = grupo(p.volante, -1.67, 2.827, -.17);
    anel(volante, petroleo, .492, .058, 0, 0, 0);
    anel(volante, dourado, .493, .018, 0, 0, .059);
    cil(volante, cobre, .147, .13, 0, 0, 0, 'z');
    cil(volante, metal, .091, .09, 0, 0, .085, 'z');
    for (let i = 0; i < 6; i++) {
      const q = grupo(volante);
      q.rotation.z = i * TAU / 6;
      caixa(q, i === 0 ? dourado : salvia, .075, .39, .11, 0, .30, 0);
      parafuso(q, 0, .425, .071, 'z', .027);
    }
    const came = grupo(p.volante, .05, 2.88, .015);
    cil(came, cobre, .227, .104, 0, 0, 0, 'z');
    cil(came, metal, .076, .119, 0, -.112, .063, 'z');
    for (const y of [2.65, 3.05]) barra(p.volante, escuro, .035, .046, [-1.63, y, -.089], [.05, y, -.089]);
    const biela = cil(p.carro, metal, .078, 1, 0, 0, 0, 'y', .078, 14);

    const carro = grupo(p.carro);
    caixa(carro, petroleo, 3.73, .183, .87, .14, 2.277, -.009);
    caixa(carro, salvia, 3.73, .085, .10, .14, 2.29, .453);
    for (let i = 0; i < 8; i++) parafuso(carro, -1.54 + .48 * i, 2.27, .520, 'z', .036);
    for (const x of [-1.63, 1.95]) {
      cil(p.carro, metal, .059, 1.57, x, 1.91, -.34);
      cil(carro, cobre, .099, .18, x, 2.29, -.34);
    }

    function ferramenta(q, x, cor, tipoFerramenta) {
      const topo = grupo(q, x, 0, fundo);
      caixa(topo, cor, .62, .12, .63, 0, 2.131, 0);
      caixa(topo, dourado, .613, .035, .070, 0, 2.136, .335);
      caixa(q, petroleo, .655, .121, .64, x, 1.212, fundo);
      for (const z of [-.25, .25]) {
        caixa(q, cor, .61, .057, .116, x, 1.302, fundo + z);
        parafuso(q, x + .25, 1.35, fundo + z, 'y', .031);
        parafuso(topo, .24, 2.133, z + .065, 'z', .031);
      }
      if (tipoFerramenta === 'furar') {
        cil(topo, metal, .155, .165, 0, 2.02, 0);
        cil(topo, cobre, .104, .242, 0, 1.811, 0);
        anel(q, metal, .110, .027, x, 1.309, fundo, 'y');
      } else if (tipoFerramenta === 'recortar') {
        for (const z of [-.186, .186]) caixa(topo, metal, .42, .33, .084, 0, 1.868, z);
        for (const z of [-.172, .172]) caixa(q, metal, .45, .062, .05, x, 1.301, fundo + z);
      } else if (tipoFerramenta === 'dobrar') {
        perfil(topo, metal, [[-.28, 2.079], [.28, 2.079], [.234, 1.817], [.14, 1.72], [-.14, 1.72], [-.234, 1.817]], -.14, .28);
        for (const z of [-.195, .195]) caixa(q, cobre, .55, .135, .081, x, 1.36, fundo + z);
      } else {
        caixa(topo, metal, .088, .394, .527, .315, 1.86, .024);
        caixa(topo, cobre, .314, .26, .107, -.162, 1.904, -.21);
      }
      return topo;
    }
    const ferramentas = [
      ferramenta(p.puncao, xs[0], 0x83a6a8, 'furar'),
      ferramenta(p.recorte, xs[1], cobre, 'recortar'),
      ferramenta(p.dobra, xs[2], 0x77a294, 'dobrar'),
      ferramenta(p.separador, xs[3], 0xb89164, 'separar'),
    ];

    const roletes = [1.160, 1.525].map((y, i) => {
      const q = grupo(p.alimentador, -2.12, y, fundo);
      cil(q, i ? cobre : metal, .147, .80, 0, 0, 0, 'z');
      for (let k = 0; k < 10; k++) {
        const a = grupo(q);
        a.rotation.z = k * TAU / 10;
        caixa(a, i ? dourado : salvia, .039, .031, .745, 0, .145, 0);
      }
      cil(q, salvia, .089, .15, 0, 0, .449, 'z');
      caixa(q, dourado, .033, .12, .03, 0, 0, .532);
      return q;
    });
    for (const z of [-.45, .526]) {
      caixa(p.alimentador, salvia, .41, .723, .115, -2.13, 1.132, z);
      parafuso(p.alimentador, -2.13, .92, z + .073);
    }
    caixa(p.alimentador, petroleo, .65, .13, .78, -2.44, 1.22, fundo);
    for (let i = 0; i < 4; i++) caixa(p.alimentador, metal, .033, .033, .69, -2.62 + .092 * i, 1.299, fundo);

    const partida = [-.415, -.395, -.308, .310, .398, .415];
    function chapa(q, cor, vistoria, bordas) {
      const pontosChapa = bordas || [[-.421, -.28], [.421, -.28], [.421, .28], [-.421, .28]];
      const shape = new T.Shape(pontosChapa.map(a => new T.Vector2(...a)));
      if (vistoria) {
        const furo = new T.Path();
        furo.absarc(0, 0, .101, 0, TAU, true);
        shape.holes.push(furo);
      }
      const geo = new T.ExtrudeGeometry(shape, { depth: .042, bevelEnabled: false, curveSegments: 12 });
      return malha(q, geo, cor, 0, 0, 0, aco).rotateX(-Math.PI / 2);
    }
    const bordasCentrais = partida.map((x, i) => [x, i === 0 || i === 5 ? -.114 : -.194])
      .concat(partida.slice().reverse().map((x, i) => [x, i === 0 || i === 5 ? .114 : .194]));
    function recortada(q, cor) {
      chapa(q, cor, true, bordasCentrais);
      return [-1, 1].map(lado => {
        const flange = grupo(q, 0, .021, lado * .146);
        caixa(flange, cor, .614, .044, .145, 0, 0, lado * .067);
        return { flange, lado };
      });
    }

    const chapas = Array.from({ length: 6 }, (_, i) => {
      const q = grupo(p.tira, 0, altura, fundo);
      const lisa = grupo(q), furada = grupo(q), formas = grupo(q), trilho = grupo(q);
      chapa(lisa, metal, false);
      chapa(furada, metal, true);
      const abas = recortada(formas, 0xbec9c5);
      for (const z of [-.257, .257]) caixa(trilho, 0x8ca8a8, .85, .045, .052, 0, .020, z);
      return { q, lisa, furada, formas, trilho, abas, estacao: i - 1 };
    });
    const produto = grupo(p.produto, 1.72, .85, 1.02);
    const abasSaida = recortada(produto, 0xb2c5bd);
    const amostra = grupo(p.produto, 2.16, .547, 1.05);
    amostra.rotation.set(.30, .04, -.07);
    recortada(amostra, 0xb2c5bd).forEach(({ flange, lado }) => { flange.rotation.x = -lado * 1.22; });
    const calha = grupo(p.calha, 1.86, .833, .80);
    calha.rotation.set(.47, .24, -.064);
    caixa(calha, salvia, 1.27, .09, .95, 0, 0, 0);
    for (const x of [-.60, .60]) caixa(calha, dourado, .062, .161, .95, x, .066, 0);
    for (let i = 0; i < 6; i++) caixa(calha, metal, 1.13, .031, .029, 0, .052, -.369 + .142 * i);
    caixa(p.calha, petroleo, .68, .126, .84, 2.06, .417, .64);

    const agulha = medidor(1.38, 2.87, .429, .226);
    barra(p.indicador, salvia, .092, .088, [1.38, 3.26, -.32], [1.38, 2.87, .42]);
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const desloca = -.442 * e.curso;
      carro.position.y = desloca;
      ferramentas.forEach(q => { q.position.y = desloca; });
      volante.rotation.z = -e.giro;
      came.rotation.z = -e.giro;
      orientar(biela, V([.05 - .112 * Math.sin(e.giro), 2.88 - .112 * Math.cos(e.giro), .09]), V([.05, 2.37 + desloca, .09]), true);
      roletes.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * (e.passo + Math.floor(e.tempo / 2.80 + .04)) * passo / .147; });
      chapas.forEach(({ q, lisa, furada, formas, trilho, abas, estacao }) => {
        const x = xs[0] + (estacao - 1 + e.passo) * passo;
        const esquerda = Math.max(-2.76, x - .421);
        const direita = x + .421;
        q.visible = direita > esquerda;
        q.scale.x = Math.max(.01, direita - esquerda) / .842;
        q.position.x = (esquerda + direita) / 2;
        const perfurada = estacao >= 1 || estacao === 0 && e.furo;
        const recorte = estacao >= 2 || estacao === 1 && e.corte;
        const separada = estacao >= 4 || estacao === 3 && e.fase >= .59;
        lisa.visible = !perfurada;
        furada.visible = perfurada && !recorte;
        formas.visible = recorte && !separada;
        trilho.visible = recorte;
        const f = estacao > 2 ? 1 : estacao === 2 ? e.dobra : 0;
        abas.forEach(({ flange, lado }) => { flange.rotation.x = -lado * 1.22 * f; });
      });
      produto.position.set(mistura(xs[3], 2.26, e.saida), mistura(altura, .56, e.saida), mistura(fundo, 1.22, e.saida));
      produto.rotation.set(.61 * e.saida, .19 * e.saida, -.22 * e.saida);
      abasSaida.forEach(({ flange, lado }) => { flange.rotation.x = -lado * 1.22; });
      produto.visible = e.ativo && !e.falhou && e.fase >= .59 && e.fase < .96;
      agulha.rotation.z = 2.05 - (e.falhou ? 4.1 : e.ativo ? .36 + 3.49 * e.curso : 0);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const mat of mats.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03074EstampagemProgressivaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03074EstampagemProgressivaV1"]=a;})();
;(function(){if(typeof K["MPM03074EstampagemProgressivaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03074EstampagemProgressivaV1",true);
