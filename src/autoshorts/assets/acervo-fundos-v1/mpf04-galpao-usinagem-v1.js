(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF04GalpaoUsinagemV1 && root.MPF04GalpaoUsinagemV1 !== api) throw Error('namespace ocupado'); root.MPF04GalpaoUsinagemV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['chao', 'estrutura', 'fundo', 'objetos', 'luzes', 'movimento']);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const P = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, quente: 0xe4a06a, frio: 0x75b9e1, agua: 0x64add1, escuro: 0x2f3d3b, branco: 0xf1f2ea };

  function bloco(T, w, h, d, b = .03) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3), p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), dl = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(clamp(a.x, -w / 2 + b, w / 2 - b), clamp(a.y, -h / 2 + b, h / 2 - b), clamp(a.z, -d / 2 + b, d / 2 - b));
      dl.subVectors(a, q);
      if (dl.lengthSq() > 1e-12) { dl.normalize(); a.copy(q).addScaledVector(dl, b); n.setXYZ(i, dl.x, dl.y, dl.z); }
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true; n.needsUpdate = true;
    return geo;
  }

  // Ferramentas comuns de cada cenário (materiais em cache e descarte no fim).
  function oficina(T, nome, { escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome; g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = {};
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = [], geos = [], cache = {};
    const M = (cor, o = {}) => {
      const k = cor + JSON.stringify(o);
      if (!cache[k]) { cache[k] = new T.MeshStandardMaterial({ color: cor, roughness: .88, metalness: 0, ...o }); mats.push(cache[k]); }
      return cache[k];
    };
    const pronto = (pai, geo, cor, o, sombra = true) => {
      geos.push(geo);
      const m = new T.Mesh(geo, typeof cor === 'number' ? M(cor, o) : cor);
      m.castShadow = sombra; m.receiveShadow = true; pai.add(m); return m;
    };
    const box = (pai, cor, w, h, d, x, y, z, b = .04, o, sombra) => { const m = pronto(pai, bloco(T, w, h, d, b), cor, o, sombra); m.position.set(x, y, z); return m; };
    const cil = (pai, cor, rt, rb, h, x, y, z, seg = 20, o, sombra) => { const m = pronto(pai, new T.CylinderGeometry(rt, rb, h, seg), cor, o, sombra); m.position.set(x, y, z); return m; };
    const tubo = (pai, cor, pontos, r, o, sombra) => pronto(pai, new T.TubeGeometry(new T.CatmullRomCurve3(pontos.map(p => new T.Vector3(...p))), Math.max(8, pontos.length * 12), r, 10, false), cor, o, sombra);
    const grp = (pai, nome, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.name = nome; q.position.set(x, y, z); pai.add(q); return q; };
    const chao = (cor, w, d) => { const m = pronto(grupos.chao, new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), cor, {}, false); return m; };
    const anelPalco = (cor = P.amarelo) => {
      const m = pronto(grupos.chao, new T.RingGeometry(2.85, 3.05, 64).rotateX(-Math.PI / 2), cor, {}, false); m.position.y = .012;
      for (let i = 0; i < 16; i++) {                                               // tracejado do palco
        const a = (i / 16) * Math.PI * 2, tr = box(grupos.chao, P.escuro, .34, .01, .1, Math.cos(a) * 2.95, .016, Math.sin(a) * 2.95, .004, {}, false);
        tr.rotation.y = -a + Math.PI / 2;
      }
    };
    // Árvore cozy: tronco e copa de blocos em dois verdes.
    const arvore = (pai, x, z, s = 1) => {
      const a = grp(pai, 'arvore', x, 0, z); a.scale.setScalar(s);
      box(a, 0x7a5638, .3, 1.2, .3, 0, .6, 0, .06);
      box(a, 0x5f8a5c, 1.5, 1.1, 1.5, 0, 1.6, 0, .3);
      box(a, 0x77a26a, 1.1, .8, 1.1, .1, 2.3, .05, .25);
      return a;
    };
    const descartar = () => { mats.forEach(m => m.dispose()); geos.forEach(q => q.dispose()); };
    return { g, grupos, M, box, cil, tubo, grp, chao, anelPalco, arvore, pronto, descartar };
  }

  function criar(op = {}) {
    const T = op.THREE;
    const O = oficina(T, 'MPF04GalpaoUsinagemV1', op);
    const { grupos: G, box, cil, grp } = O;
    const zinco = 0xa4b6af;
    const parede = 0xd6dbcc;
    const piso = 0xcacbc0;
    const cinza = 0x77928b;

    // Os perfis inclinados ligam dois pontos no espaço do grupo pai.
    function perfil(pai, cor, a, b, largura, sombra = false) {
      const inicio = new T.Vector3(...a), fim = new T.Vector3(...b);
      const eixo = fim.clone().sub(inicio);
      const viga = box(pai, cor, largura, eixo.length(), largura, ...inicio.lerp(fim, .5).toArray(), .02, {}, sombra);
      viga.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), eixo.normalize());
      return viga;
    }

    O.chao(piso, 72, 72);
    for (let i = -5; i <= 5; i++) {
      box(G.chao, 0xb1b8ab, .035, .008, 29, i * 3, .005, -5, .002, {}, false);
      box(G.chao, 0xb1b8ab, 32, .008, .035, 0, .005, -4 + i * 3, .002, {}, false);
    }
    O.anelPalco();
    for (const x of [-4.0, 4.0]) {
      box(G.chao, P.amarelo, .14, .014, 15, x, .010, -.9, .004, {}, false);
    }
    for (let i = 0; i < 15; i++) {
      const marca = box(G.chao, P.amarelo, .15, .015, .46, -4 + i * .57, .012, -4.02, .004, {}, false);
      marca.rotation.y = -.59;
    }

    // Fachada posterior com faixa de janelas e paredes laterais abertas para a câmera.
    const zParede = -12.7, largura = 10.4;
    box(G.estrutura, parede, 2 * largura, 5.2, .38, 0, 2.60, zParede, .045, {}, false);
    box(G.estrutura, 0xacbfb1, 2 * largura, 1.16, .43, 0, .58, zParede, .035, {}, false);
    box(G.estrutura, parede, 2 * largura, .46, .38, 0, 7.55, zParede, .045, {}, false);
    for (const x of [-9.35, -5.7, -1.9, 1.9, 5.7, 9.35]) {
      box(G.estrutura, parede, .96, 2.30, .38, x, 6.30, zParede, .04, {}, false);
    }
    for (const x of [-7.55, -3.8, 0, 3.8, 7.55]) {
      box(G.estrutura, 0xc5dce1, 2.74, 2.04, .052, x, 6.18, zParede + .13, .014,
        { transparent: true, opacity: .30, depthWrite: false }, false);
      for (const dx of [-1.40, 0, 1.40]) {
        box(G.estrutura, zinco, .105, 2.18, .16, x + dx, 6.20, zParede + .18, .018, {}, false);
      }
      for (const y of [5.16, 6.2, 7.23]) {
        box(G.estrutura, zinco, 2.89, .11, .18, x, y, zParede + .18, .018, {}, false);
      }
    }
    for (const lado of [-1, 1]) {
      const x = lado * largura;
      box(G.estrutura, parede, .36, 5.3, 15, x, 2.65, -5.25, .042, {}, false);
      box(G.estrutura, 0xacbfb1, .41, 1.16, 15, x, .58, -5.25, .035, {}, false);
      for (const z of [-12.4, -7.85, -3.35, 1.15]) {
        box(G.estrutura, zinco, .35, 7.53, .40, x - lado * .21, 3.765, z, .044, {}, false);
        box(G.estrutura, zinco, 1.72, .24, .32, lado * 9.40, 6.47, z, .03, {}, false);
      }
    }

    // Cada água do shed tem forro opaco e face inclinada de vidro.
    // As normais apontam para baixo, para que a câmera alta veja as estações.
    const alturaBase = 7.43, alturaPico = 7.82;
    for (const z of [-12.77, -8.27, -3.77]) {
      const pico = z + 3.48, fim = z + 4.5;
      for (const x of [-10.15, -5.1, 0, 5.1, 10.15]) {
        perfil(G.estrutura, zinco, [x, alturaBase - .06, z], [x, alturaPico - .06, pico], .17);
        perfil(G.estrutura, zinco, [x, alturaPico - .06, pico], [x, alturaBase - .06, fim], .145);
      }
      for (const [y, zz] of [[alturaBase, z], [alturaPico, pico], [alturaBase, fim]]) {
        box(G.estrutura, zinco, 20.65, .15, .17, 0, y - .08, zz, .026, {}, false);
      }
      for (const x of [-7.8, -2.6, 2.6, 7.8]) {
        for (const [z0, z1, y0, y1, cor, opcoes] of [
          [z, pico, alturaBase, alturaPico, parede, {}],
          [pico, fim, alturaPico, alturaBase, 0xcfe8f2, { transparent: true, opacity: .70, depthWrite: false, emissive: 0xcfe8f2, emissiveIntensity: .24 }]
        ]) {
          const painel = O.pronto(G.estrutura, new T.PlaneGeometry(5.2, Math.hypot(z1 - z0, y1 - y0)),
            cor, { side: T.FrontSide, ...opcoes }, false);
          painel.rotation.x = Math.atan2(z1 - z0, y1 - y0);
          painel.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
        }
      }
      for (const x of [-10.38, 10.38]) {
        const lateral = new T.BufferGeometry();
        lateral.setAttribute('position', new T.Float32BufferAttribute([
          x, alturaBase, z, x, alturaPico, pico, x, alturaBase, fim
        ], 3));
        lateral.computeVertexNormals();
        O.pronto(G.estrutura, lateral, parede, { side: T.DoubleSide }, false);
      }
    }
    for (const x of [-10.4, 10.4]) {
      box(G.estrutura, parede, .35, 2.15, 13.5, x, 6.36, -6.02, .03, {}, false);
    }

    // Volumes do pátio atrás dos vidros.
    for (const x of [-12, 11]) O.arvore(G.fundo, x, -23, 1.6);
    const colina = O.pronto(G.fundo, new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xa5b89b, {}, false);
    colina.position.set(-8, 0, -34);
    colina.scale.set(21, 9, 11);
    box(G.fundo, 0xb5c4bb, 9, 6.1, 6, 8, 3.05, -23, .11, {}, false);
    box(G.fundo, 0x95a99e, 9.4, .24, 6.3, 8, 6.12, -23, .07, {}, false);
    for (const x of [4.7, 7, 9.3, 11.6]) {
      box(G.fundo, 0xc8dedc, 1.72, 1.08, .10, x, 4.85, -19.96, .03, {}, false);
    }


    const dadosNuvens = [[-5.4, 8.25, -27, .94, .6], [1.15, 8.95, -32, 1.12, 1.8], [7.6, 8.10, -29, .93, 3.3]];

    const nuvens = dadosNuvens.map(([x, y, z, escala, fase]) => {
      const n = grp(G.fundo, 'nuvem', x, y, z);
      n.scale.setScalar(escala);
      for (const [dx, dy, largura, altura] of [[0, 0, 3.4, .66], [-1.04, -.13, 1.65, .52], [.86, .22, 1.86, .60]]) {
        box(n, P.branco, largura, altura, .7, dx, dy, 0, .19, {}, false);
      }
      return { n, x, fase };
    });

    const chamine = grp(G.fundo, 'chamine_externa', 4.55, 0, -22.5);
    box(chamine, 0xb6c4bd, 1.12, 7.05 / 2, 1.05, 0, 7.05 / 4, 0, .09, {}, false);
    box(chamine, 0xb6c4bd, .86, 7.05 / 2, .84, 0, 7.05 * .75, 0, .08, {}, false);
    box(chamine, P.creme, 1.0, .18, .97, 0, 7.05, 0, .05, {}, false);
    const vapor = Array.from({ length: 6 }, (_, i) => box(chamine, P.branco, .87, .51, .67,
      0, 7.05, 0, .185, { transparent: true, opacity: .1 + i * .006, depthWrite: false }, false));

    const exaustores = [-2.45, 2.45].map(x => {
      const conjunto = grp(G.objetos, 'exaustor', x, 4.75, zParede + .23);
      box(conjunto, zinco, .84, .83, .13, 0, 0, 0, .074, {}, false);
      cil(conjunto, 0xb1bdb6, .348, .348, .115, 0, 0, .075, 24, {}, false).rotation.x = Math.PI / 2;
      const rotor = grp(conjunto, 'rotor', 0, 0, .15);
      for (let i = 0; i < 5; i++) {
        const pa = grp(rotor, 'pa');
        pa.rotation.z = i * 2 * Math.PI / 5;
        box(pa, P.creme, .115, .25, .038, .041, .19, 0, .024, {}, false).rotation.z = -.27;
      }
      cil(rotor, P.metal, .086, .086, .083, 0, 0, .02, 14, {}, false).rotation.x = Math.PI / 2;
      O.pronto(conjunto, new T.TorusGeometry(.355, .037, 8, 28), P.metal, {}, false).position.z = .18;
      return rotor;
    });

    // Ponte rolante com trilhos fixos, duas longarinas amarelas e carro transversal.
    for (const x of [-8.6, 8.6]) {
      box(G.estrutura, cinza, .37, .34, 14.8, x, 6.51, -5.28, .05, {}, false);
      box(G.estrutura, P.metal, .12, .10, 14.8, x, 6.72, -5.28, .03, {}, false);
    }
    const ponte = grp(G.movimento, 'ponte_rolante', 0, 6.98, -8.65);
    for (const z of [-.44, .44]) {
      box(ponte, P.amarelo, 17.4, .48, .32, 0, 0, z, .065);
      box(ponte, 0xb49a62, 17.3, .078, .41, 0, -.19, z, .02);
    }
    for (const x of [-8.46, 8.46]) {
      box(ponte, P.amarelo, .47, .24, 1.52, x, -.17, 0, .04);
      for (const z of [-.49, .49]) {
        cil(ponte, P.petroleo, .12, .12, .08, x, -.21, z, 14).rotation.z = Math.PI / 2;
      }
    }
    const carro = grp(ponte, 'carro_transversal', .45, 0, 0);
    box(carro, P.quente, .9, .38, 1.2, 0, .37, 0, .06);
    box(carro, P.metal, .42, .32, .66, 0, -.28, 0, .07);
    const cabo = grp(carro, 'talha', 0, -.41, 0);
    for (const x of [-.075, .075]) box(cabo, P.metal, .04, 1.30, .04, x, -.65, 0, .011);
    box(cabo, P.quente, .34, .20, .24, 0, -1.32, 0, .04);
    const gancho = O.pronto(cabo, new T.TorusGeometry(.16, .056, 8, 20, Math.PI * 1.55), P.metal);
    gancho.position.set(0, -1.59, .03);
    gancho.rotation.z = Math.PI * .12;

    // Tornos e fresadoras reconhecíveis em silhueta, com menos contraste que a máquina do palco.
    const tornos = [], fresas = [];
    function torno(x, z, angulo) {
      const g = grp(G.objetos, 'torno', x, 0, z);
      g.rotation.y = angulo;
      for (const dx of [-1.10, 1.10]) box(g, P.salvia, .68, .82, .93, dx, .41, 0, .07);
      box(g, cinza, 3.0, .23, 1.12, 0, .87, 0, .07);
      for (const dz of [-.23, .24]) box(g, P.metal, 2.32, .07, .10, .26, 1.00, dz, .021);
      box(g, P.salvia, .86, .83, .94, -1.08, 1.39, 0, .09);
      box(g, P.creme, .38, .45, .055, -1.10, 1.46, .48, .03);
      for (let i = 0; i < 3; i++) {
        box(g, i === 0 ? P.quente : cinza, .075, .075, .038, -1.22 + i * .12, 1.39, .52, .016);
      }
      const pinola = grp(g, 'placa_torno', -.58, 1.47, 0);
      cil(pinola, P.metal, .29, .29, .18, 0, 0, 0, 18).rotation.z = Math.PI / 2;
      for (let i = 0; i < 3; i++) {
        const mordente = grp(pinola, 'castanha');
        mordente.rotation.x = i * Math.PI * 2 / 3;
        box(mordente, cinza, .13, .22, .11, .12, .16, 0, .02);
      }
      tornos.push(pinola);
      box(g, P.creme, .46, .44, .62, 1.03, 1.21, 0, .07);
      cil(g, P.metal, .074, .074, .30, .72, 1.45, 0, 12).rotation.z = Math.PI / 2;
      box(g, cinza, .62, .24, .64, .25, 1.14, .10, .045);
      box(g, P.metal, .26, .14, .34, .25, 1.32, .16, .04);
    }

    function fresadora(x, z, angulo) {
      const g = grp(G.objetos, 'fresadora', x, 0, z);
      g.rotation.y = angulo;
      box(g, cinza, 1.46, .27, 1.27, 0, .135, 0, .08);
      box(g, P.salvia, .67, 2.2, .62, 0, 1.37, -.34, .08);
      box(g, P.creme, .90, .45, .90, 0, 2.4, .04, .09);
      box(g, cinza, .48, .59, .45, 0, 2.09, .42, .065);
      box(g, P.salvia, .92, .48, .68, 0, .96, .29, .06);
      box(g, P.metal, 1.60, .18, .74, 0, 1.26, .32, .055);
      for (const dz of [.08, .29, .50]) box(g, cinza, 1.42, .018, .041, 0, 1.357, dz, .004);
      const fuso = grp(g, 'fuso_fresadora', 0, 1.74, .44);
      cil(fuso, P.metal, .105, .077, .24, 0, 0, 0, 12);
      box(fuso, P.metal, .10, .21, .066, .049, -.12, 0, .014);
      fresas.push(fuso);
    }
    torno(-2.48, -6.60, -.22);
    torno(4.8, -10.25, .26);
    fresadora(2.23, -6.76, .24);
    fresadora(-4.7, -10.5, -.32);

    // Distribuição de ar comprimido e ferramentas na parede atrás das estações.
    const linha = -12.24;
    cil(G.objetos, P.metal, .078, .078, 14.4, 0, 4.35, linha, 14).rotation.z = Math.PI / 2;
    for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) {
      box(G.objetos, zinco, .12, .30, .24, x, 4.35, linha - .13, .025);
    }
    for (const x of [-4.2, 4.2]) {
      cil(G.objetos, P.metal, .059, .059, 1.85, x, 3.43, linha, 12);
      cil(G.objetos, P.cobre, .115, .115, .16, x, 2.73, linha, 12);
      box(G.objetos, P.salvia, .27, .08, .10, x, 2.76, linha + .09, .018);
    }
    const painel = grp(G.objetos, 'painel_ferramentas', .45, 3.25, -12.40);
    box(painel, 0xc3c4a9, 3.64, 1.23, .14, 0, 0, 0, .067);
    box(painel, P.metal, 3.46, .066, .19, 0, -.51, .056, .018);
    for (const [x, h] of [[-1.46, .49], [-1.08, .68], [-.68, .79]]) {
      box(painel, P.metal, .075, h, .068, x, -.04, .102, .016);
      const ponta = O.pronto(painel, new T.TorusGeometry(.101, .036, 8, 14, Math.PI * 1.40), P.metal);
      ponta.position.set(x, h / 2 - .04, .107);
      ponta.rotation.z = Math.PI * -.20;
    }
    for (const [x, h] of [[.64, .40], [.96, .52], [1.30, .44]]) {
      box(painel, P.metal, .045, h, .052, x, .15, .101, .011);
      box(painel, P.cobre, .105, .22, .095, x, .10 - h / 2, .109, .024);
    }

    const prateleira = grp(G.objetos, 'estante_barras', 7.95, 0, -8.2);
    prateleira.rotation.y = Math.PI / 2;
    for (const x of [-1.55, 1.55]) for (const z of [-.38, .38]) {
      box(prateleira, cinza, .13, 2.66, .13, x, 1.33, z, .025);
    }
    for (const y of [.29, 1.12, 1.94]) {
      box(prateleira, P.salvia, 3.24, .13, .94, 0, y, 0, .034);
      for (let i = 0; i < 5; i++) {
        cil(prateleira, i % 2 ? P.metal : zinco, .063, .063, 2.97, -.07, y + .12, -.29 + i * .143, 10).rotation.z = Math.PI / 2;
      }
    }

    const carrinho = grp(G.objetos, 'carrinho_cavacos', 4.65, 0, -4.65);
    carrinho.rotation.y = -.35;
    box(carrinho, P.quente, .92, .12, .73, 0, .37, 0, .043);
    for (const x of [-.41, .41]) box(carrinho, P.quente, .08, .44, .73, x, .59, 0, .028);
    for (const z of [-.33, .33]) box(carrinho, P.quente, .83, .44, .08, 0, .59, z, .028);
    for (const x of [-.30, .30]) for (const z of [-.24, .24]) {
      box(carrinho, P.metal, .10, .25, .11, x, .25, z, .022);
      cil(carrinho, P.petroleo, .13, .13, .11, x, .13, z, 12).rotation.z = Math.PI / 2;
    }
    for (const x of [-.32, .32]) box(carrinho, P.metal, .065, .8, .065, x, .79, -.42, .016).rotation.x = -.24;
    box(carrinho, P.metal, .71, .065, .07, 0, 1.18, -.51, .016);
    for (let i = 0; i < 13; i++) {
      const apara = box(carrinho, i % 2 ? P.metal : cinza, .16, .055, .07,
        -.32 + ((i * 7) % 13) * .051, .46 + (i % 3) * .056, -.22 + ((i * 9) % 13) * .035, .016);
      apara.rotation.set(i * .4, i * .9, i * .43);
    }

    const esmeril = grp(G.objetos, 'esmeril', -3.65, 0, -4.95);
    box(esmeril, P.salvia, 1.17, .13, .85, 0, .065, 0, .057);
    box(esmeril, cinza, .31, 1.01, .30, 0, .63, 0, .044);
    box(esmeril, P.salvia, 1.16, .16, .64, 0, 1.16, 0, .044);
    box(esmeril, P.creme, .47, .45, .45, 0, 1.46, -.06, .065);
    const roda = grp(esmeril, 'rebolo', .36, 1.48, 0);
    cil(roda, cinza, .255, .255, .13, 0, 0, 0, 18).rotation.x = Math.PI / 2;
    for (const x of [-.105, .105]) {
      box(roda, P.metal, .042, .13, .035, x, 0, .079, .011);
    }
    const protetor = O.pronto(esmeril, new T.TorusGeometry(.25, .060, 8, 20, Math.PI * 1.3), P.salvia);
    protetor.position.set(.36, 1.48, -.02);
    protetor.rotation.z = Math.PI * .22;
    box(esmeril, P.metal, .32, .065, .23, .43, 1.29, .19, .016);
    const faiscas = Array.from({ length: 7 }, () => box(G.movimento, P.quente, .08, .027, .027, 0, 1.4, 0,
      .008, { emissive: P.quente, emissiveIntensity: .6 }, false));

    for (const [x, z] of [[-3.15, -8.8], [3.15, -8.8], [-3.15, -4.8], [3.15, -4.8]]) {
      box(G.luzes, P.metal, 1.36, .20, .32, x, 7.56, z, .045, {}, false);
      box(G.luzes, P.branco, 1.21, .053, .25, x, 7.445, z, .016,
        { emissive: P.branco, emissiveIntensity: .66 }, false);
    }

    function atualizar(t) {
      for (const { n, x, fase } of nuvens) n.position.x = x + 2.2 * Math.sin(t * .13 + fase);

      vapor.forEach((m, i) => {
        const u = ((t / 12 + i / vapor.length) % 1 + 1) % 1;
        const deriva = u * (1.55 + .18 * Math.sin(u * 8 + i));
        m.position.set(deriva, 7.05 + .18 + u * 2.95, -.4 * u);
        m.scale.setScalar(.44 + u * 1.28);
        m.material.opacity = .45 * Math.sin(Math.PI * u) * (1 - u * .62);
      });
      exaustores.forEach((rotor, i) => { rotor.rotation.z = t * (1.7 + i * .23) + i; });

      ponte.position.z = -8.65 + .74 * Math.sin(t * .48);
      carro.position.x = .40 + 1.68 * Math.sin(t * .60 + .2);
      cabo.rotation.x = .055 * Math.sin(t * 1.45);
      cabo.rotation.z = .064 * Math.sin(t * 1.18 + .4);
      tornos.forEach((g, i) => { g.rotation.x = t * (1.45 + i * .19); });
      fresas.forEach((g, i) => { g.rotation.y = t * (2.05 + i * .23); });
      roda.rotation.z = t * 4.1;
      faiscas.forEach((m, i) => {
        const u = ((t + 2.45 - i * .024) % 2.45 + 2.45) % 2.45;
        m.visible = u < .27;
        m.position.set(-3.25 + (1.15 + (i % 4) * .26) * u, 1.48 + (.49 + (i % 3) * .23) * u - 2.1 * u ** 2, -4.73 + u * .48);
        m.rotation.z = .32 - u * 2.1;
      });
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.7, 0, -8.2], figurante_2: [4.7, 0, -8.2] },
      atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
