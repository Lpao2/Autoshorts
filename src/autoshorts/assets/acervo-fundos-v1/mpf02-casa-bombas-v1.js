(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF02CasaBombasV1 && root.MPF02CasaBombasV1 !== api) throw Error('namespace ocupado'); root.MPF02CasaBombasV1 = api; }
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
    const T = op.THREE, O = oficina(T, 'MPF02CasaBombasV1', op), { grupos: G, box, cil, tubo, grp } = O;
    O.chao(0xcbd5cf, 60, 60);
    for (let i = -13; i <= 13; i++) {
      box(G.chao, 0xaebbb4, .027, .008, 26, i, .006, -3, .002, {}, false);
      box(G.chao, 0xaebbb4, 26, .008, .027, 0, .006, i - 3, .002, {}, false);
    }
    O.anelPalco();
    box(G.chao, 0x7fb6cf, 1.6, .01, .9, 2.8, .012, 1.9, .3, { transparent: true, opacity: .55, roughness: .38 }, false); // poça
    for (const x of [-3.5, 3.5]) box(G.chao, P.escuro, .9, .015, .5, x, .01, -4.5, .02, {}, false);                    // ralos

    // Paredes: rodapé alto sálvia, parte de cima creme, janelas altas com fachos de luz.
    const Z = -9, W = 12, H = 8.5;
    box(G.estrutura, 0xe4ebe3, 2 * W, 5.5, .4, 0, 2.75, Z, .05, {}, false);
    box(G.estrutura, 0xe4ebe3, 2 * W, .8, .4, 0, 8.1, Z, .05, {}, false);
    for (const x of [-10.45, 10.45]) {
      box(G.estrutura, 0xe4ebe3, 3.1, 2.2, .4, x, 6.6, Z, .035, {}, false);
    }
    for (const x of [-5, 0, 5]) {
      box(G.estrutura, 0xe4ebe3, 2.4, 2.2, .4, x, 6.6, Z, .035, {}, false);
    }

    // A face inferior dos painéis fecha a tomada vertical e some no plano alto.
    const colunasTeto = [-12, -5, -1.65, 1.65, 5, 12];
    const fileirasTeto = [-9.16, -6, -3, 0, 2.96];
    for (let i = 0; i < colunasTeto.length - 1; i++) {
      for (let j = 0; j < fileirasTeto.length - 1; j++) {
        const x0 = colunasTeto[i], x1 = colunasTeto[i + 1];
        const z0 = fileirasTeto[j], z1 = fileirasTeto[j + 1];
        const clara = j === 0 && (i === 1 || i === 3);
        const painel = O.pronto(G.estrutura, new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(Math.PI / 2),
          clara ? 0xcfe8f2 : P.creme, clara
            ? { side: T.FrontSide, emissive: 0xcfe8f2, emissiveIntensity: .28 }
            : { side: T.FrontSide }, false);
        painel.position.set((x0 + x1) / 2, 8.45, (z0 + z1) / 2);
      }
    }
    for (const z of [-8.8, -6, -3, 0]) {
      box(G.estrutura, P.metal, 24, .15, .21, 0, 8.36, z, .028, {}, false);
      box(G.estrutura, P.metal, 24, .14, .16, 0, 7.88, z, .023, {}, false);
      for (let i = 0; i < 12; i++) {
        const diagonal = box(G.estrutura, P.metal, 1.12, .08, .12, -11 + 2 * i, 8.12, z, .018, {}, false);
        diagonal.rotation.z = (i % 2 ? -1 : 1) * .44;
      }
    }
    for (const x of [-1.65, 1.65]) {
      box(G.estrutura, P.metal, .11, .13, 11.8, x, 8.35, -3.05, .025, {}, false);
    }
    // Talude e silhuetas de árvores aparecem além das janelas do galpão.
    const talude = O.pronto(G.fundo, new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xa0b59b, {}, false);
    talude.position.set(4, 0, -37);
    talude.scale.set(24, 10, 12);
    for (const x of [-17, -9, 4, 14]) O.arvore(G.fundo, x, -23, 1.3);
    box(G.estrutura, 0xa9c0b2, 2 * W, 2.4, .45, 0, 1.2, Z + .03, .05, {}, false);
    box(G.estrutura, 0x8ca99e, 2 * W, .12, .5, 0, 2.4, Z + .05, .03, {}, false);
    for (const s of [-1, 1]) {
      box(G.estrutura, 0xe4ebe3, .4, H, 12, s * W, H / 2, Z + 6, .05, {}, false);
      box(G.estrutura, 0xa9c0b2, .45, 2.4, 12, s * (W - .02), 1.2, Z + 6, .05, {}, false);
    }

    const dadosNuvens = [[-4.8, 9.35, -25, .90, .2], [2.3, 10.0, -31, 1.05, 2.1], [8.4, 9.75, -28, .84, 3.0]];

    const nuvens = dadosNuvens.map(([x, y, z, escala, fase]) => {
      const n = grp(G.fundo, 'nuvem', x, y, z);
      n.scale.setScalar(escala);
      for (const [dx, dy, largura, altura] of [[0, 0, 3.4, .66], [-1.04, -.13, 1.65, .52], [.86, .22, 1.86, .60]]) {
        box(n, P.branco, largura, altura, .7, dx, dy, 0, .19, {}, false);
      }
      return { n, x, fase };
    });

    const chamine = grp(G.fundo, 'chamine_externa', 4.1, 0, -23);
    box(chamine, 0xb6c4bd, 1.12, 8.25 / 2, 1.05, 0, 8.25 / 4, 0, .09, {}, false);
    box(chamine, 0xb6c4bd, .86, 8.25 / 2, .84, 0, 8.25 * .75, 0, .08, {}, false);
    box(chamine, P.creme, 1.0, .18, .97, 0, 8.25, 0, .05, {}, false);
    const vapor = Array.from({ length: 6 }, (_, i) => box(chamine, P.branco, .87, .51, .67,
      0, 8.25, 0, .185, { transparent: true, opacity: .1 + i * .006, depthWrite: false }, false));
    const fachos = [];
    for (const x of [-7.5, -2.5, 2.5, 7.5]) {
      for (const dy of [-1.04, 1.04]) {
        box(G.estrutura, P.petroleo, 2.6, .14, .45, x, 6.6 + dy, Z + .02, .02, {}, false);
      }
      for (const dx of [-1.22, 1.22]) {
        box(G.estrutura, P.petroleo, .16, 2.09, .45, x + dx, 6.6, Z + .02, .02, {}, false);
      }
      box(G.estrutura, 0xd6eef7, 2.3, 1.9, .05, x, 6.6, Z + .20, .014,
        { transparent: true, opacity: .23, depthWrite: false, roughness: .38 }, false);
      box(G.estrutura, P.petroleo, .08, 1.9, .52, x, 6.6, Z + .02, .01, {}, false);
      box(G.estrutura, P.petroleo, 2.3, .08, .52, x, 6.6, Z + .02, .01, {}, false);
      const f = O.pronto(G.luzes, new T.BoxGeometry(2.1, 7, .05), 0xfff3d6, { transparent: true, opacity: .045, emissive: 0xfff3d6, emissiveIntensity: 1, depthWrite: false, side: T.DoubleSide }, false);
      f.position.set(x + 1.2, 4.6, Z + 2.5); f.rotation.set(-.85, 0, .25); fachos.push(f);
    }

    // Tubulação: dois coletores na parede do fundo, descidas para duas bombas, flanges e registros.
    const CANO = 0x5f93a8, CANO2 = 0x7ca99e;
    const cano = (pts, r, cor) => tubo(G.objetos, cor, pts, r);
    cano([[-W + .3, 3.4, Z + .9], [W - .3, 3.4, Z + .9]], .32, CANO);
    cano([[-W + .3, 1.3, Z + 1.6], [W - .3, 1.3, Z + 1.6]], .26, CANO2);
    for (let x = -10; x <= 10; x += 2.5) {
      const fl = cil(G.objetos, P.metal, .4, .4, .12, x, 3.4, Z + .9, 18); fl.rotation.z = Math.PI / 2;
      box(G.objetos, P.escuro, .14, 1.2, .2, x, 4.1, Z + .4, .03);                // suporte
    }
    const registros = [], ponteiros = [];
    for (const x of [-3.4, 3.4]) {
      const b = grp(G.objetos, 'bomba', x, 0, Z + 3.2);
      box(b, P.petroleo, 1.8, .25, 1.2, 0, .13, 0, .05);
      const motor = cil(b, CANO2, .45, .45, 1.1, -.35, .75, 0, 20); motor.rotation.z = Math.PI / 2;
      const vol = cil(b, CANO, .55, .55, .4, .45, .75, 0, 20); vol.rotation.z = Math.PI / 2;
      cano([[.45, 1.2, 0], [.45, 2.4, 0], [.45, 3.2, -1.3], [.45, 3.4, -2.25]].map(([a, y, c]) => [x + a, y, Z + 3.2 + c]), .17, CANO);
      const reg = grp(b, 'registro', .45, 2.2, .2);
      const vol2 = O.pronto(reg, new T.TorusGeometry(.28, .045, 8, 24), P.cobre, {}); vol2.rotation.x = 0;
      for (let i = 0; i < 3; i++) box(reg, P.cobre, .5, .04, .04, 0, 0, 0, .01).rotation.z = i * Math.PI / 3;
      reg.position.z = .25; registros.push(reg);
      const man = grp(b, 'manometro', 1.0, 1.9, .1);
      const corpo = cil(man, P.petroleo, .26, .26, .1, 0, 0, 0, 20); corpo.rotation.x = Math.PI / 2;
      cil(man, P.branco, .22, .22, .02, 0, 0, .06, 20).rotation.x = Math.PI / 2;
      const pt = grp(man, 'ponteiro', 0, 0, .08); box(pt, 0xc8553d, .025, .17, .01, 0, .07, 0, .005);
      ponteiros.push(pt);
    }
    // Trecho de vidro no coletor com a água correndo.
    const vidro = { transparent: true, opacity: .32, roughness: .38, depthWrite: false };
    tubo(G.objetos, 0xcfe8f2, [[-2, 5.6, Z + 1.2], [2, 5.6, Z + 1.2]], .34, vidro, false);
    cano([[-W + .3, 5.6, Z + 1.2], [-2, 5.6, Z + 1.2]], .32, CANO);
    cano([[2, 5.6, Z + 1.2], [W - .3, 5.6, Z + 1.2]], .32, CANO);
    for (const x of [-2, 2]) { const fl = cil(G.objetos, P.metal, .42, .42, .14, x, 5.6, Z + 1.2, 18); fl.rotation.z = Math.PI / 2; }
    const gotas = Array.from({ length: 14 }, (_, i) => ({ m: box(G.movimento, P.agua, .14, .14, .14, 0, 5.6, Z + 1.2, .06, { emissive: P.agua, emissiveIntensity: .4 }, false), k: i / 14 }));

    // Visor vertical ligado aos coletores. As bolhas ascendem entre as flanges.
    const xVisor = 1.55, zVisor = -5.5;
    cano([[xVisor, 1.3, Z + 1.6], [xVisor, 1.3, -5.95], [xVisor, 1.65, zVisor]], .21, CANO2);
    cil(G.objetos, 0xcfe8f2, .235, .235, 1.64, xVisor, 2.47, zVisor, 18, vidro, false);
    for (const y of [1.64, 3.3]) cil(G.objetos, P.metal, .31, .31, .14, xVisor, y, zVisor, 18);
    cano([[xVisor, 3.3, zVisor], [xVisor, 3.8, -6.1], [xVisor, 3.8, -7.55], [xVisor, 3.4, Z + .9]], .21, CANO);
    const fluxoVertical = Array.from({ length: 8 }, (_, i) => ({
      m: box(G.movimento, P.agua, .10, .17, .10, xVisor, 2.4, zVisor, .027,
        { emissive: P.agua, emissiveIntensity: .4 }, false),
      fase: i / 8
    }));

    // Filtro em Y com tampão e dreno sobre um pequeno ralo.
    const f = grp(G.objetos, 'filtro_y', -1.7, 1.28, -5.35);
    cil(f, CANO2, .24, .24, 1.20, 0, 0, 0, 18).rotation.z = Math.PI / 2;
    for (const x of [-.56, .56]) cil(f, P.metal, .31, .31, .13, x, 0, 0, 18).rotation.z = Math.PI / 2;
    cil(f, CANO2, .22, .22, .84, .27, -.27, 0, 18).rotation.z = Math.PI / 4;
    cil(f, P.metal, .27, .27, .13, .56, -.56, 0, 18).rotation.z = Math.PI / 4;
    cil(f, P.cobre, .075, .075, .20, .60, -.70, 0, 12);
    cano([[-2.3, 1.28, -5.35], [-2.78, 1.28, -5.43], [-3.18, 1.28, -5.95]], .17, CANO2);
    cano([[-1.10, 1.28, -5.35], [-.70, 1.28, -5.62], [-.65, 1.3, Z + 1.6]], .17, CANO2);
    box(G.chao, P.metal, .56, .04, .42, -1.1, .024, -5.35, .03, {}, false);
    for (let i = -2; i <= 2; i++) {
      box(G.chao, P.petroleo, .03, .011, .33, -1.1 + i * .085, .047, -5.35, .004, {}, false);
    }
    const dreno = box(G.movimento, P.agua, .046, .084, .046, -1.1, .46, -5.35, .012,
      { emissive: P.agua, emissiveIntensity: .4 }, false);

    const placaGota = grp(G.objetos, 'placa_gota', 1.52, 2.95, -5.14);
    box(placaGota, P.creme, .48, .44, .08, 0, 0, 0, .035);
    cil(placaGota, CANO, .116, .116, .024, 0, -.055, .053, 18).rotation.x = Math.PI / 2;
    const pontaGota = cil(placaGota, CANO, 0, .115, .18, 0, .034, .053, 3);
    pontaGota.scale.z = .12;
    const placaFluxo = grp(G.objetos, 'placa_fluxo', -1.95, 1.29, -5.04);
    box(placaFluxo, P.creme, .55, .34, .07, 0, 0, 0, .032);
    box(placaFluxo, P.petroleo, .28, .052, .028, -.05, 0, .047, .01);
    for (const d of [-1, 1]) {
      box(placaFluxo, P.petroleo, .15, .052, .028, .11, d * .038, .047, .01).rotation.z = -d * .66;
    }

    // Tanques grandes nas laterais, com régua de nível e escada.
    const niveis = [];
    const R = 1.3;
    for (const s of [-1, 1]) {
      const tq = grp(G.objetos, 'tanque', s * 6.1, 0, -6.9);
      cil(tq, P.creme, R, R, 5.4, 0, 3, 0, 32);
      O.pronto(tq, new T.SphereGeometry(R, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), P.creme).position.y = 5.7;
      for (const y of [1.2, 3.1, 5]) cil(tq, P.cobre, R + .03, R + .03, .14, 0, y, 0, 32);
      box(tq, P.petroleo, .2, 4.8, .2, -s * .75, 2.9, R - .1, .04);              // régua de nível
      box(tq, 0xcfe8f2, .14, 4.4, .14, -s * .75, 2.9, R - .02, .04, { transparent: true, opacity: .5 });
      const nivel = box(tq, P.agua, .1, 1, .1, -s * .75, 0, R - .02, .03, { emissive: P.agua, emissiveIntensity: .5 });
      niveis.push(nivel);
      for (let i = 0; i < 4; i++) cil(tq, P.escuro, .12, .12, .5, Math.cos(i * 1.57 + .78) * .9, .25, Math.sin(i * 1.57 + .78) * .9, 8);
      for (let i = 0; i < 11; i++) box(tq, P.amarelo, .5, .05, .05, s * .45, .5 + i * .45, R + .05, .01);
      for (const dx of [-.25, .25]) box(tq, P.amarelo, .05, 5, .05, s * .45 + dx, 2.7, R + .05, .01);
    }

    // Passarela amarela no alto do fundo, com escada.
    box(G.objetos, P.escuro, 12, .12, 1.3, 0, 4.4, Z + 2.2, .03);
    for (let i = 0; i <= 12; i++) box(G.objetos, P.amarelo, .07, 1, .07, -6 + i, 4.95, Z + 2.85, .02);
    box(G.objetos, P.amarelo, 12, .08, .08, 0, 5.45, Z + 2.85, .02);
    box(G.objetos, P.amarelo, 12, .06, .06, 0, 4.95, Z + 2.85, .02);
    for (const x of [-5.5, 5.5]) box(G.objetos, P.escuro, .2, 4.4, .2, x, 2.2, Z + 2.8, .04);

    const escada = grp(G.objetos, 'escada_passarela', -5.85, 0, -5.55);
    for (const x of [-.32, .32]) box(escada, P.metal, .09, 4.48, .09, x, 2.24, 0, .02);
    for (let i = 1; i <= 12; i++) box(escada, P.metal, .64, .055, .08, 0, i * .35, 0, .015);
    box(G.objetos, P.metal, .85, .12, .8, -5.85, 4.4, -5.84, .02);

    // Painel de controle à direita.
    const painel = grp(G.objetos, 'painel', 5.25, 0, -4.9); painel.rotation.y = -.35;
    box(painel, P.salvia, 2.2, 2.4, .7, 0, 1.2, 0, .06);
    box(painel, P.escuro, 1.4, .7, .05, -.2, 1.75, .36, .03);
    const tela = box(painel, 0x8fd18a, 1.2, .5, .06, -.2, 1.75, .37, .02, { emissive: 0x8fd18a, emissiveIntensity: .7 });
    const leds = [];
    for (let i = 0; i < 6; i++) leds.push(box(painel, i % 3 ? 0x8fd18a : 0xe4a06a, .12, .12, .08, -.75 + i * .3, 1.1, .37, .04, { emissive: i % 3 ? 0x8fd18a : 0xe4a06a, emissiveIntensity: .9 }));
    box(painel, 0xc8553d, .3, .3, .1, .75, 1.75, .37, .1);                         // botão de emergência

    function atualizar(t) {
      for (const { n, x, fase } of nuvens) n.position.x = x + 2.2 * Math.sin(t * .13 + fase);

      vapor.forEach((m, i) => {
        const u = ((t / 12 + i / vapor.length) % 1 + 1) % 1;
        const deriva = u * (1.55 + .18 * Math.sin(u * 8 + i));
        m.position.set(deriva, 8.25 + .18 + u * 2.95, -.4 * u);
        m.scale.setScalar(.44 + u * 1.28);
        m.material.opacity = .45 * Math.sin(Math.PI * u) * (1 - u * .62);
      });

      registros.forEach((r, i) => { r.rotation.z = .05 * Math.sin(t * .5 + i); });
      ponteiros.forEach((p, i) => { p.rotation.z = -.6 + .08 * Math.sin(t * 2.5 + i * 2) + .05 * Math.sin(t * 3.8); });
      niveis.forEach((n, i) => { const h = 2.4 + .5 * Math.sin(t * .45 + i * 1.7); n.scale.y = h; n.position.y = .7 + h / 2; });
      gotas.forEach(({ m, k }) => { const u = (k + t * .45) % 1; m.position.x = -2 + 4 * u; m.position.y = 5.6 + .12 * Math.sin(k * 40); m.position.z = Z + 1.2 + .12 * Math.cos(k * 31); });
      leds.forEach((l, i) => { l.visible = Math.sin(t * (1.6 + i * .3) + i) > -.6; });
      fluxoVertical.forEach(({ m, fase }, i) => {
        const u = ((fase + t * .36) % 1 + 1) % 1;
        m.position.set(xVisor + .09 * Math.sin(i * 2.4), 1.72 + u * 1.49,
          zVisor + .075 * Math.cos(i * 2.4));
      });
      const faseDreno = ((t % 2.75) + 2.75) % 2.75;
      dreno.visible = faseDreno < .6;
      dreno.position.y = .47 - .36 * (faseDreno / .6) ** 2;
      tela.scale.x = .9 + .1 * Math.sin(t * 2);
      for (const f of fachos) f.material.opacity = .04 + .01 * Math.sin(t * .7);
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.2, 0, -8.1], figurante_2: [7.05, 0, -4.55] },
      atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
