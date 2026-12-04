;(function(){if(Object.hasOwn(K,"MPM03070OlhoCorteV1")||Object.hasOwn(window,"MPM03070OlhoCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03070OlhoCorteV1");})();
/* Acervo 3D: MPM03070OlhoCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03070OlhoCorteV1 && root.MPM03070OlhoCorteV1 !== api) throw Error('namespace ocupado'); root.MPM03070OlhoCorteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","esclera","coroide","retina","vitreo","cornea","iris","cristalino","corpo_ciliar","nervo_optico","indicador","fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["cornea"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'foco_atras']);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, f) => a + (b - a) * f;
  const suave = n => {
    const f = limite(n);
    return f * f * (3 - 2 * f);
  };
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
      modo: ['perto', 'longe'].includes(c.modo) ? c.modo : defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const tempo = c.ligado && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const onda = .5 - .5 * Math.cos(tempo * TAU / 6);
    const perto = c.modo === 'perto' ? 1 : c.modo === 'longe' ? 0 : suave(onda);
    const erra = c.falha === 'foco_atras';
    return { ativo: c.ligado, tempo, perto, erra, pupila: mistura(.32, .21, perto), espessura: mistura(.78, 1.30, perto) };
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
    g.name = nome || 'MPM03070OlhoCorteV1';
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
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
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
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 6, false), cor, 0, 0, 0, op);
    }
    function torno(q, cor, perfil, x, y, z, eixo = 'y', op, arco = TAU, inicio = 0, n = 36) {
      const m = malha(q, new T.LatheGeometry(perfil.map(([r, h]) => new T.Vector2(r, h)), n, inicio, arco), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      return m;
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
    const esfera = new T.SphereGeometry(1, 10, 8);
    function luz(cor, intensidade) {
      return { emissive: cor, emissiveIntensity: intensidade };
    }
    function pontos(q, quantidade, r, cor, op) {
      return Array.from({ length: quantidade }, () => {
        const m = malha(q, esfera, cor, 0, 0, 0, op);
        m.scale.setScalar(r);
        return m;
      });
    }
    function segmentos(q, quantidade, r, cor, op) {
      const unidade = new T.CylinderGeometry(r, r, 1, 8);
      return Array.from({ length: quantidade }, () => malha(q, unidade, cor, 0, 0, 0, op));
    }
    function raio(linhas, pulsos, nos, fase, ativo) {
      const comprimentos = linhas.map((m, i) => {
        orientar(m, nos[i], nos[i + 1], true);
        m.visible = ativo;
        return nos[i].distanceTo(nos[i + 1]);
      });
      const total = comprimentos.reduce((a, b) => a + b, 0);
      pulsos.forEach((m, i) => {
        let s = total * volta(fase + i / pulsos.length);
        let k = 0;
        while (k < linhas.length - 1 && s > comprimentos[k]) s -= comprimentos[k++];
        m.position.copy(nos[k]).lerp(nos[k + 1], comprimentos[k] ? s / comprimentos[k] : 0);
        m.visible = ativo;
      });
    }

    const altura = 1.78;
    base(4.2, 2.36);
    for (const z of [-.64, .58]) {
      caixa(p.base, salvia, 1.52, .107, .24, .21, .275, z);
      for (const x of [-.43, .84]) {
        barra(p.base, petroleo, .119, .20, [x, .19, z], [x * .87, .72, z * .79]);
        parafuso(p.base, x, .328, z, 'y');
      }
    }
    anel(p.base, salvia, .61, .068, .18, .66, -.07, 'y');

    const pele = { roughness: .85, metalness: 0, side: T.DoubleSide };
    // O eixo do globo é X. As três túnicas abrem em ângulos diferentes e mantêm a curvatura no fundo.
    const centro = .02;
    function tunica(q, cor, raio, largura, abertura, op, segmentos = 36) {
      const amostras = Array.from({ length: 25 }, (_, i) => {
        const a = mistura(-.955, Math.PI / 2, i / 24);
        return [raio * Math.cos(a), largura * Math.sin(a)];
      });
      return torno(q, cor, amostras, centro, altura, 0, 'x', op, abertura, Math.PI - abertura / 2, segmentos);
    }
    tunica(p.esclera, 0xe6dcd1, 1.23, 1.25, Math.PI * 1.01, pele);
    tunica(p.coroide, 0xa17a81, 1.175, 1.192, Math.PI * .91, pele);
    tunica(p.retina, 0xd69787, 1.129, 1.142, Math.PI * .84, pele);
    tunica(p.vitreo, 0xcde3dd, 1.055, 1.126, Math.PI * .64, { ...vidro, opacity: .24 }, 24);

    function borda(q, cor, radius, largura, meiaAbertura, espessura) {
      for (const a of [Math.PI - meiaAbertura, Math.PI + meiaAbertura]) {
        const nos = Array.from({ length: 19 }, (_, i) => {
          const b = mistura(-.955, Math.PI / 2, i / 18);
          const r = radius * Math.cos(b);
          return [centro + largura * Math.sin(b), altura - r * Math.sin(a), r * Math.cos(a)];
        });
        tubo(q, cor, espessura, curva(nos), 38, pele);
      }
    }
    borda(p.esclera, 0xe5cc9a, 1.23, 1.25, Math.PI * .505, .027);
    borda(p.coroide, 0xbd8891, 1.175, 1.192, Math.PI * .455, .024);
    borda(p.retina, 0xeeb29a, 1.129, 1.142, Math.PI * .42, .021);

    function mapaRetina(lat, az) {
      const r = 1.109 * Math.cos(lat);
      return [centro + 1.121 * Math.sin(lat), altura - r * Math.sin(az), r * Math.cos(az)];
    }
    for (const lado of [-1, 1]) {
      const raiz = [[1.48, 3.14], [1.14, 3.11 + lado * .18], [.70, 3.14 + lado * .52], [.26, 3.14 + lado * .78]];
      tubo(p.retina, 0xb57579, .018, curva(raiz.map(args => mapaRetina(...args))), 23, pele);
      for (let i = 1; i < 4; i++) {
        const [a, b] = raiz[i];
        const nos = [[a, b], [a - .21, b - .19 * lado], [a - .45, b - .26 * lado]];
        tubo(p.retina, 0xca8584, .011, curva(nos.map(args => mapaRetina(...args))), 15, pele);
      }
    }

    const azulClaro = 0x94bdc5;
    torno(p.cornea, azulClaro, [[0, -.482], [.19, -.462], [.36, -.393], [.51, -.272], [.63, -.12], [.721, .04]],
      -1.00, altura, 0, 'x', vidro, Math.PI * 1.06, Math.PI * .47, 40);
    torno(p.cornea, 0xb5d4d2, [[.07, -.47], [.29, -.412], [.49, -.289], [.65, -.102], [.721, .04]],
      -1.009, altura, 0, 'x', vidro, .29, Math.PI * .37, 14);
    anel(p.cornea, 0xa4c4c0, .716, .026, -.96, altura, 0, 'x');

    // Mantém o bordo periférico da íris e move só o bordo pupilar.
    const irisGeo = new T.RingGeometry(.25, .66, 56, 4);
    const irisMalha = malha(p.iris, irisGeo, 0x74a29c, -.935, altura, 0, pele);
    irisMalha.rotation.y = -Math.PI / 2;
    const coord = irisGeo.attributes.position;
    const circulos = Array.from({ length: coord.count }, (_, i) => {
      const x = coord.getX(i), y = coord.getY(i);
      const raio = Math.hypot(x, y);
      return { x: x / raio, y: y / raio, u: (raio - .25) / .41 };
    });
    irisGeo.boundingSphere = new T.Sphere(new T.Vector3(), .67);
    const nervurasIris = [];
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24;
      const r = i % 2 ? .45 : .47;
      const q = grupo(p.iris, -.963, altura, 0);
      q.rotation.x = a;
      const m = caixa(q, i % 3 === 0 ? 0x517b77 : 0x90b2a4, .019, .25, .018, 0, r, 0, pele);
      nervurasIris.push(m);
    }
    const bordoPupila = anel(p.iris, 0x587e77, 1, .045, -.95, altura, 0, 'x', TAU, pele, 40);

    const ciliar = anel(p.corpo_ciliar, 0xb48391, .651, .103, -.75, altura, 0, 'x', TAU, pele, 43);
    const zonulas = [];
    for (let i = 0; i < 18; i++) {
      const a = i * TAU / 18;
      const exterior = V([-.735, altura + .632 * Math.cos(a), .632 * Math.sin(a)]);
      const m = segmentos(p.corpo_ciliar, 1, .013, 0xe0b6a4, pele)[0];
      zonulas.push({ m, exterior, a });
    }
    const lente = grupo(p.cristalino, -.637, altura, 0);
    const camadas = [[0, -.233], [.15, -.216], [.27, -.158], [.385, -.054], [.424, .021], [.39, .095],
      [.287, .201], [.151, .247], [0, .264]];
    torno(lente, 0xb5d4d3, camadas, 0, 0, 0, 'x', vidro, TAU, 0, 44);
    anel(lente, 0xe5dbab, .423, .018, .02, 0, 0, 'x', TAU, pele, 40);
    for (const escala of [.53, .76]) {
      const fibra = torno(lente, 0xd7e5d5, camadas.map(([r, x]) => [r * escala, x * escala]),
        0, 0, 0, 'x', { ...vidro, opacity: .18 }, Math.PI, Math.PI / 2, 24);
      fibra.position.x = -.012;
    }

    const nervo = curva([[1.15, 1.59, -.13], [1.39, 1.51, -.12], [1.66, 1.41, -.015], [1.96, 1.40, .065]]);
    tubo(p.nervo_optico, 0xd6a898, .198, nervo, 28, pele);
    for (const [y, z] of [[1.35, .07], [1.41, -.023], [1.46, .11], [1.37, .17]]) {
      tubo(p.nervo_optico, 0xa87d83, .022, curva([[1.43, y + .18, z - .12], [1.72, y + .024, z - .049], [1.974, y, z]]), 12, pele);
    }
    cil(p.nervo_optico, 0xe7c3a0, .185, .037, 1.966, 1.397, .064, 'x', .185, 28, pele);

    const agulha = medidor(1.49, .67, .77, .22);
    barra(p.indicador, petroleo, .094, .11, [1.49, .19, .69], [1.49, .65, .77]);
    const corRaio = 0xf7ce86, corFoco = 0xffd4a1;
    const focos = pontos(p.fluxo, 1, .052, corFoco, luz(corFoco, .95));
    const feixes = [-.31, 0, .31].map((d, i) => ({
      d,
      linhas: segmentos(p.fluxo, 5, .014, corRaio, luz(corRaio, .66)),
      pulsos: pontos(p.fluxo, 7, .029, corRaio, luz(corRaio, .87 - i * .035)),
    }));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const alturaLente = mistura(1.06, .92, e.perto);
      lente.scale.set(e.espessura, alturaLente, alturaLente);
      ciliar.scale.x = ciliar.scale.y = mistura(1, .92, e.perto);
      const raioIris = e.pupila;
      circulos.forEach(({ x, y, u }, i) => {
        const r = mistura(raioIris, .66, u);
        coord.setXY(i, x * r, y * r);
      });
      coord.needsUpdate = true;
      bordoPupila.scale.setScalar(raioIris);
      nervurasIris.forEach((m, i) => {
        m.scale.y = (.60 - raioIris) / .25;
        m.position.y = (raioIris + .60) / 2 + (i % 2) * .01;
      });
      const ponto = new T.Vector3();
      zonulas.forEach(({ m, exterior, a }) => {
        ponto.set(-.62, altura + .414 * alturaLente * Math.cos(a), .414 * alturaLente * Math.sin(a));
        const r = mistura(.632, .584, e.perto);
        exterior.setY(altura + r * Math.cos(a)).setZ(r * Math.sin(a));
        orientar(m, exterior, ponto, true);
      });
      const retinaX = 1.148, z = .048;
      for (const [i, f] of feixes.entries()) {
        const { d } = f;
        const entrada = altura + mistura(d, d * .15, e.perto);
        const corneaY = altura + d * mistura(1, 1.16, e.perto);
        const corneaX = -1.463 + .48 * d * d;
        const pupilaX = -.95;
        const yPupila = altura + d * mistura(.70, .56, e.perto);
        const entradaLenteX = -.637 - .20 * e.espessura;
        const entradaLenteY = mistura(corneaY, yPupila, (entradaLenteX - corneaX) / (pupilaX - corneaX));
        const saidaX = -.637 + .209 * e.espessura;
        const saidaY = mistura(altura, entradaLenteY, .90);
        const desfoque = e.erra ? d * .51 : 0;
        const nos = [[-2.27, entrada, z], [corneaX, corneaY, z], [pupilaX, yPupila, z],
          [entradaLenteX, entradaLenteY, z], [saidaX, saidaY, z],
          [retinaX - 1.7 * desfoque * desfoque, altura + desfoque, z]].map(V);
        raio(f.linhas, f.pulsos, nos, e.tempo * .69 + i * .077, e.ativo);
      }
      focos[0].position.set(retinaX, altura, z);
      focos[0].visible = e.ativo && !e.erra;
      focos[0].scale.setScalar(.048 + .008 * Math.sin(e.tempo * 4));
      agulha.rotation.z = 2.05 - (e.ativo ? 4.1 * e.perto : 0);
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
;(function(){const a=window["MPM03070OlhoCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03070OlhoCorteV1"]=a;})();
;(function(){if(typeof K["MPM03070OlhoCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03070OlhoCorteV1",true);
