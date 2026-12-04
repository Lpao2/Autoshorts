(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF03UsinaHidreletricaV1 && root.MPF03UsinaHidreletricaV1 !== api) throw Error('namespace ocupado'); root.MPF03UsinaHidreletricaV1 = api; }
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

  // Treliça de torre (quatro pernas que afinam, travessas e diagonais).
  function torreTrelica(O, pai, x, z, h, base, cor) {
    const { box, grp } = O, t = grp(pai, 'torre', x, 0, z), topo = base * .28, n = 6;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const perna = box(t, cor, .12, h * 1.002, .12, 0, h / 2, 0, .02);
      const inc = Math.atan2((base - topo) / 2, h);
      perna.position.set(sx * (base + topo) / 4, h / 2, sz * (base + topo) / 4);
      perna.rotation.set(-sz * inc, 0, sx * inc);
    }
    for (let i = 1; i <= n; i++) {
      const y = (i / n) * h * .92, w = base - (base - topo) * (y / h);
      for (const [rx, ry] of [[0, 0], [0, Math.PI / 2]]) {
        for (const s of [-1, 1]) {
          const tr = box(t, cor, w, .07, .07, 0, y, 0, .015);
          tr.rotation.y = ry; tr.position.x = ry ? s * w / 2 : 0; tr.position.z = ry ? 0 : s * w / 2; void rx;
        }
      }
    }
    for (let i = 0; i < n; i++) {                                                  // diagonais em X numa face
      const y0 = (i / n) * h * .92, y1 = ((i + 1) / n) * h * .92, w = base - (base - topo) * ((y0 + y1) / 2 / h);
      for (const s of [-1, 1]) for (const face of [-1, 1]) {
        const d = box(t, cor, .05, Math.hypot(w, y1 - y0), .05, 0, (y0 + y1) / 2, face * w / 2, .01);
        d.rotation.z = s * Math.atan2(w, y1 - y0);
      }
    }
    box(t, cor, base * 1.6, .14, .14, 0, h * .92, 0, .02);                         // braço dos cabos
    box(t, cor, base * 1.1, .12, .12, 0, h * .78, 0, .02);
    return t;
  }

  function criar(op = {}) {
    const T = op.THREE, O = oficina(T, 'MPF03UsinaHidreletricaV1', op), { grupos: G, box, cil, tubo, grp } = O;
    O.chao(0x9cb87a, 260, 260);
    cil(G.chao, 0xc9cbc2, 3.6, 3.7, .1, 0, .05, 0, 48, {}, false);                // base de concreto do palco
    O.anelPalco();
    box(G.chao, 0xb8a888, 2.2, .02, 14, 0, .012, 10, .01, {}, false);              // caminho de terra até o palco

    // Morros em volta.
    for (const [x, z, r, h, cor] of [[-40, -60, 26, 12, 0x86a76e], [10, -75, 34, 16, 0x7f9f69], [55, -55, 24, 10, 0x8aab72],
      [-70, -30, 22, 9, 0x8fae76], [70, -20, 20, 8, 0x8fae76]]) {
      const m = O.pronto(G.fundo, new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), cor, {}, false);
      m.scale.set(r, h, r * .7); m.position.set(x, 0, z);
    }
    // A barragem em arco ocupa o plano intermediário. As três comportas
    // alimentam um vertedouro compartilhado, com uma só lâmina de água.
    const Zr = -16.8;
    const parede = O.pronto(G.estrutura, new T.CylinderGeometry(29, 29, 8.5, 48, 1, true, Math.PI - .53, 1.06),
      0xb7bfb9, { side: T.DoubleSide }, false);
    parede.position.set(0, 4.25, Zr + 29);
    box(G.estrutura, 0xb3bab3, 26, .38, 1.9, 0, 8.58, Zr - .24, .09, {}, false);
    const lago = O.pronto(G.fundo, new T.PlaneGeometry(58, 28).rotateX(-Math.PI / 2), 0x5f9fc2, { roughness: .38 }, false);
    lago.position.set(0, 8.15, Zr - 14.8);
    for (const x of [-3.62, 3.62]) {
      box(G.estrutura, 0xa9b1ab, .6, 8.4, 2.5, x, 4.2, Zr + .6, .12, {}, false);
    }
    for (const x of [-2.22, 0, 2.22]) {
      box(G.estrutura, 0x83a29d, 1.98, .68, .60, x, 8.11, Zr + .48, .09, {}, false);
      box(G.estrutura, P.metal, 2.03, .15, .71, x, 8.43, Zr + .57, .035, {}, false);
      box(G.estrutura, P.amarelo, .12, .54, .1, x, 8.11, Zr + .84, .02, {}, false);
    }
    const vertedouro = grp(G.fundo, 'vertedouro', 0, 4.0, Zr + 1.16);
    vertedouro.rotation.x = -.14;
    box(vertedouro, 0x8fcbe6, 6.70, 7.44, .17, 0, 0, 0, .08,
      { roughness: .4, emissive: 0x6fb4d6, emissiveIntensity: .22 }, false);
    const quedas = Array.from({ length: 46 }, (_, i) => {
      const x = -3.28 + ((i * 19) % 46) * .143;
      const risca = box(vertedouro, P.branco, .047 + (i % 4) * .024, .76, .042, x, 0, .11, .012,
        { transparent: true, opacity: .5, emissive: 0xcfe8f2, emissiveIntensity: .34, depthWrite: false }, false);
      return { risca, fase: ((i * 31) % 47) / 47 };
    });
    const nevoa = [];
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * .395;
      const z = Zr + 2.4 + ((i * 5) % 7) * .14;
      const m = box(G.movimento, P.branco, 1.4, .41, .88, x, .35, z, .30,
        { transparent: true, opacity: .21, depthWrite: false }, false);
      nevoa.push({ m, x, z });
    }

    // Casa de força ao pé da represa, com janelas quentes e luminárias externas.
    const casa = grp(G.objetos, 'casa_forca', 11.35, 0, Zr + 2.4);
    box(casa, P.creme, 5.8, 3.9, 3.9, 0, 1.95, 0, .12, {}, false);
    box(casa, P.salvia, 6.2, .32, 4.22, 0, 4.03, 0, .1, {}, false);
    for (const x of [-2.1, -.7, .7, 2.1]) {
      box(casa, P.metal, 1.04, 1.25, .11, x, 2.68, 1.96, .055);
      box(casa, 0xf2d8a6, .89, 1.11, .12, x, 2.68, 2.008, .04,
        { emissive: 0xf2d8a6, emissiveIntensity: .72 }, false);
      box(casa, P.metal, .05, 1.11, .13, x, 2.68, 2.04, .012);
    }
    box(casa, P.salvia, 1.25, 1.75, .10, 0, .875, 1.99, .07);
    box(casa, 0xf2d8a6, .42, .18, .18, 0, 1.99, 2.09, .05,
      { emissive: 0xf2d8a6, emissiveIntensity: .9 }, false);

    // Rio contínuo, mais largo no pé do vertedouro e afastado do palco na curva.
    box(G.chao, P.agua, 7.75, .035, 2.80, .26, .019, Zr + 2.22, .012,
      { roughness: .4, emissive: 0x2d6f8f, emissiveIntensity: .15 }, false);
    const margens = [[.42, -15, 7.9], [3.4, -11.25, 8.4], [7.7, -7.2, 7], [9.9, -3.5, 6.3],
      [11.3, 2, 5.8], [12.5, 9, 6.5], [13.5, 20, 7.4], [11, 47, 9]];
    const curva = new T.CatmullRomCurve3(margens.map(([x, z]) => new T.Vector3(x, .035, z)));
    const amostras = 72, vertices = [], indices = [];
    for (let i = 0; i <= amostras; i++) {
      const u = i / amostras, p = curva.getPoint(u), d = curva.getTangent(u);
      const trecho = Math.min(margens.length - 2, Math.floor(u * (margens.length - 1)));
      const f = u * (margens.length - 1) - trecho;
      const metade = (margens[trecho][2] * (1 - f) + margens[trecho + 1][2] * f) / 2;
      for (const lado of [-1, 1]) vertices.push(p.x + d.z * lado * metade, p.y, p.z - d.x * lado * metade);
      if (i < amostras) {
        const k = 2 * i;
        indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const leito = new T.BufferGeometry();
    leito.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    leito.setIndex(indices);
    leito.computeVertexNormals();
    O.pronto(G.chao, leito, P.agua, { roughness: .4, emissive: 0x2d6f8f, emissiveIntensity: .15, side: T.DoubleSide }, false);
    const espumas = Array.from({ length: 26 }, (_, i) => ({
      m: box(G.movimento, 0xcfe8f2, .19, .02, .57, 0, .06, 0, .01, {}, false),
      k: i / 26, d: ((i * 37) % 9) / 9 - .5
    }));

    // Torres de transmissão saindo da casa de força, com cabos e luz vermelha no topo.
    const torres = [[-26, -35], [-20, -19], [-23, -9]].map(([x, z]) => ({ x, z, t: torreTrelica(O, G.fundo, x, z, 11, 2.2, 0x8d9a99) }));
    const pontas = [];
    for (let i = 0; i < torres.length - 1; i++) for (const s of [-1.6, 0, 1.6]) {
      const a = torres[i], b = torres[i + 1];
      tubo(G.fundo, 0x8d9a99, [[a.x + s, 10.1, a.z], [(a.x + b.x) / 2 + s, 8.6, (a.z + b.z) / 2], [b.x + s, 10.1, b.z]], .03, {}, false);
    }
    torres.forEach(({ t }) => { pontas.push(box(t, 0xc8553d, .25, .25, .25, 0, 11.3, 0, .08, { emissive: 0xc8553d, emissiveIntensity: 1 }, false)); });
    // Subestação à esquerda do canal de fuga.
    const sub = grp(G.objetos, 'subestacao', -6.8, 0, -10.1); sub.rotation.y = .3;
    box(sub, 0xc9cbc2, 7, .1, 5, 0, .05, 0, .02, {}, false);
    for (const x of [-2, 0, 2]) {
      box(sub, P.salvia, 1.2, 1.6, 1.2, x, .9, -.6, .08);
      for (let i = 0; i < 4; i++) box(sub, P.petroleo, .06, 1.3, 1.25, x - .45 + i * .3, .85, -.6, .02);
      for (const dx of [-.3, 0, .3]) { cil(sub, P.creme, .07, .1, .7, x + dx, 2.05, -.6, 10); for (let k = 0; k < 3; k++) cil(sub, P.creme, .14, .14, .05, x + dx, 1.85 + k * .18, -.6, 10); }
    }
    for (let i = 0; i <= 14; i++) box(sub, P.metal, .06, 1.3, .06, -3.5 + i * .5, .65, 2.5, .01);
    box(sub, P.metal, 7, .05, .05, 0, 1.25, 2.5, .01); box(sub, P.metal, 7, .05, .05, 0, .5, 2.5, .01);
    box(sub, P.amarelo, .7, .5, .04, 0, .9, 2.53, .02);
    box(sub, P.escuro, .12, .26, .02, 0, .9, 2.56, .01);
    // Eólicas no morro da esquerda e campo solar.
    const rotores = [];
    for (const [x, z, h] of [[-30, -48, 12], [-44, -40, 11], [-18, -58, 13]]) {
      const e = grp(G.fundo, 'eolica', x, 0, z);
      cil(e, P.branco, .3, .55, h, 0, h / 2, 0, 12, {}, false);
      box(e, P.branco, .7, .7, 1.4, 0, h + .2, -.1, .2, {}, false);
      const rot = grp(e, 'rotor', 0, h + .2, .9);
      cil(rot, P.creme, .25, .25, .4, 0, 0, 0, 10, {}, false).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) { const pa = grp(rot, 'pa'); pa.rotation.z = i * Math.PI * 2 / 3; box(pa, P.branco, .5, 5.5, .1, 0, 2.8, .1, .1, {}, false); }
      rotores.push(rot);
    }
    const solar = grp(G.objetos, 'solar', -17, 0, -7); solar.rotation.y = .5;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const pl = grp(solar, 'placa', c * 3.2 - 3.2, 0, r * 2.4 - 3.6);
      box(pl, P.metal, .1, .9, .1, 0, .45, 0, .02);
      const v = box(pl, 0x2f5470, 3, .08, 1.7, 0, 1.0, 0, .03, { roughness: .35, metalness: .2 }); v.rotation.x = -.45;
      for (let k = 1; k < 4; k++) { const ln = box(pl, 0x8fb8cf, .02, .09, 1.7, -1.5 + k * .75, 1.0, 0, .005); ln.rotation.x = -.45; }
    }
    // Vegetação baixa na margem próxima e árvores nas camadas seguintes.
    for (const [x, z, r] of [[-4.8, -5.2, .68], [4.3, -5.5, .65], [-6, -6.4, .82], [7, -4.6, .47]]) {
      box(G.objetos, 0xa8ab93, r, .34, .65, x, .17, z, .13);
      box(G.objetos, 0x88a970, r * .7, .35, .60, x - .32, .175, z - .33, .10);
    }
    for (const [x, z, s] of [[-12, -5.8, 1.1], [15, -3.8, 1.2], [17, -10.5, 1.2], [-22, -11, 1.5],
      [26, -26, 1.6], [-30, -22, 1.7], [13.7, -22, 1.2], [-14, -25, 1.1]]) {
      O.arvore(G.objetos, x, z, s);
    }
    const aves = Array.from({ length: 3 }, (_, i) => {
      const n = grp(G.movimento, 'ave_distante');
      box(n, P.branco, .19, .17, .54, 0, 0, 0, .044, {}, false);
      box(n, P.branco, .14, .14, .22, 0, .075, .29, .039, {}, false);
      box(n, P.cobre, .071, .05, .15, 0, .075, .46, .011, {}, false);
      const asas = [-1, 1].map(lado => {
        const asa = grp(n, 'asa', lado * .07, 0, -.03);
        box(asa, P.branco, .46, .066, .22, lado * .225, 0, 0, .017, {}, false);
        box(asa, P.metal, .20, .058, .16, lado * .52, 0, -.055, .016, {}, false);
        return asa;
      });
      return { n, asas, fase: i * .42 };
    });
    const nuvens = [];
    for (const [x, y, z, s] of [[-30, 26, -70, 1.4], [10, 30, -90, 1.8], [40, 24, -60, 1.2], [-5, 22, -50, .9]]) {
      const n = grp(G.fundo, 'nuvem', x, y, z); n.scale.setScalar(s);
      for (const [dx, dy, w, h] of [[0, 0, 7, 2.4], [-2.6, -.4, 4, 1.8], [2.8, -.3, 4.4, 1.9], [.6, 1.1, 3.6, 1.8]])
        box(n, P.branco, w, h, 3, dx, dy, 0, .9, {}, false);
      nuvens.push({ n, x, v: .4 + s * .2 });
    }

    function atualizar(t) {
      rotores.forEach((r, i) => { r.rotation.z = t * (.9 + i * .15); });
      quedas.forEach(({ risca, fase }, i) => {
        const u = ((fase + t * (.25 + (i % 3) * .024)) % 1 + 1) % 1;
        risca.position.y = 3.40 - u * 6.85;
        risca.scale.y = Math.max(.05, Math.sin(Math.PI * u)) * (1 + (i % 4) * .25);
      });
      nevoa.forEach(({ m, x, z }, i) => {
        const onda = Math.sin(t * 1.25 + i * 1.8);
        m.position.set(x + .13 * onda, .34 + .08 * onda, z);
        m.scale.set(1 + .19 * onda, .82 + .18 * onda, 1 + .1 * onda);
      });
      espumas.forEach(({ m, k, d }) => {
        const u = ((k + t * .055) % 1 + 1) % 1;
        const p = curva.getPoint(u), tangente = curva.getTangent(u);
        m.position.set(p.x + tangente.z * d * 4, .06, p.z - tangente.x * d * 4);
        m.rotation.y = Math.atan2(tangente.x, tangente.z);
      });
      pontas.forEach((p, i) => { p.scale.setScalar(.85 + .15 * Math.sin(t * 2.2 + i * .9)); });
      nuvens.forEach(({ n, x, v }) => { n.position.x = x + 7 * Math.sin(t * v * .12); });
      aves.forEach(({ n, asas, fase }) => {
        const a = t * .20 + fase + .65;
        n.position.set(10 * Math.sin(a), 10.2 + .36 * Math.sin(a * 2), -24 - 5 * Math.cos(a));
        n.rotation.y = Math.atan2(10 * Math.cos(a), 5 * Math.sin(a));
        asas[0].rotation.z = -.37 * Math.sin(t * 4.6 + fase);
        asas[1].rotation.z = .37 * Math.sin(t * 4.6 + fase);
      });
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.3, 0, -6.2], figurante_2: [4.7, 0, -8.2] },
      atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
