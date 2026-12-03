/* Protótipos de fundo (o cenário atrás da máquina), no estilo da biblioteca: blocos de canto arredondado, paleta
   creme / sálvia / petróleo / cobre / amarelo, e movimento pequeno e constante para o fundo não ficar morto.
     MPProtoFundoHangarV1     — Voo por Dentro: hangar com o portão aberto para a pista, avião de hélice e bancada.
     MPProtoFundoCasaBombasV1 — Canos e Fluxos: casa de bombas com tubulação, tanques, passarela e janelas altas.
     MPProtoFundoUsinaV1      — Energia em Giro: usina ao ar livre com represa, rio, torres de linha, eólicas e solar.
   Regras dos três: o chão é y = 0; o palco é um círculo de raio 3 na origem, livre para a máquina; nada alto fica
   na frente (z > 3); as paredes e o teto não fazem sombra (a luz do kit entra), só os objetos.
   atualizar(t): hélice, luzes, água, nuvens, ponteiros. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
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

  // ---------- Hangar ----------
  const Hangar = Object.freeze({ partes, criar(op = {}) {
    const T = op.THREE, O = oficina(T, 'MPProtoFundoHangarV1', op), { grupos: G, box, cil, grp, M } = O;
    O.chao(0xc9cbc2, 90, 90);
    for (let i = -5; i <= 5; i++) {                                                // juntas do piso
      box(G.chao, 0xb5b8ae, .05, .008, 30, i * 4, .005, -6, .002, {}, false);
      box(G.chao, 0xb5b8ae, 40, .008, .05, 0, .005, -6 + i * 4, .002, {}, false);
    }
    O.anelPalco();
    box(G.chao, P.amarelo, .18, .01, 22, -4.2, .014, -8, .004, {}, false);          // faixa de táxi que sai pelo portão
    box(G.chao, P.amarelo, .18, .01, 22, 4.2, .014, -8, .004, {}, false);

    // Paredes: fundo com o portão aberto no meio, laterais com janelas. Sem sombra.
    const W = 17, Z = -14, H = 7;
    for (const s of [-1, 1]) {
      box(G.estrutura, 0xbfcfc9, W - 6.5, H, .4, s * (6.5 + (W - 6.5) / 2), H / 2, Z, .05, {}, false);
      box(G.estrutura, P.salvia, W - 6.5, 1.4, .45, s * (6.5 + (W - 6.5) / 2), .7, Z + .02, .05, {}, false);
      box(G.estrutura, 0xbfcfc9, .4, H, 22, s * W, H / 2, Z + 11, .05, {}, false);
      box(G.estrutura, P.salvia, .45, 1.4, 22, s * (W - .02), .7, Z + 11, .05, {}, false);
      for (let i = 0; i < 4; i++) {                                                // janelas da lateral
        box(G.estrutura, P.petroleo, .3, 1.5, 3, s * (W - .1), 4.6, Z + 3 + i * 4.5, .05, {}, false);
        box(G.estrutura, 0xbfe0ef, .32, 1.2, 2.7, s * (W - .1), 4.6, Z + 3 + i * 4.5, .03, { emissive: 0xbfe0ef, emissiveIntensity: .5 }, false);
      }
      // Folha do portão de correr, meio aberta, com janelinhas.
      const folha = box(G.estrutura, 0xa9bdb6, 3.2, 6.4, .25, s * 7.6, 3.2, Z + .45, .05, {}, false);
      for (let j = 0; j < 3; j++) box(G.estrutura, 0xbfe0ef, .7, .5, .27, s * 7.6 + (j - 1) * .95, 5.3, Z + .45, .02, { emissive: 0xbfe0ef, emissiveIntensity: .4 }, false);
      box(G.estrutura, P.amarelo, 3.2, .22, .28, s * 7.6, .4, Z + .45, .02, {}, false);
      void folha;
    }
    box(G.estrutura, 0xbfcfc9, 13, H - 6.4 + 3.4, .4, 0, 6.4 + (H - 6.4 + 3.4) / 2, Z, .05, {}, false); // viga do portão
    box(G.estrutura, P.amarelo, 13, .3, .5, 0, 6.5, Z + .05, .04, {}, false);
    for (let i = 0; i < 9; i++) box(G.estrutura, P.escuro, .6, .3, .52, -6 + i * 1.5, 6.5, Z + .06, .02, {}, false); // listras de aviso
    // Arcos do teto e painéis claros entre eles.
    for (const z of [-14, -9.5, -5, -.5]) {
      const arco = O.pronto(G.estrutura, new T.TorusGeometry(W, .16, 8, 48, Math.PI), P.petroleo, {}, false);
      arco.scale.set(1, .26, 1); arco.position.set(0, H, z);
      for (let i = 1; i < 8; i++) {                                                // montantes da treliça
        const a = (i / 8) * Math.PI, x = Math.cos(a) * W, y = H + Math.sin(a) * W * .26;
        box(G.estrutura, P.petroleo, .1, (y - H) * .6 + .3, .1, x * .96, H + ((y - H) * .6 + .3) / 2, z, .02, {}, false);
      }
    }
    const teto = O.pronto(G.estrutura, new T.CylinderGeometry(W, W, 14.5, 48, 1, true, -Math.PI / 2, Math.PI), 0xd9e5d8,
      { side: T.DoubleSide }, false);
    teto.rotation.x = -Math.PI / 2; teto.scale.set(1, 1, .26); teto.position.set(0, H, -7.25);
    const oitao = O.pronto(G.estrutura, new T.CircleGeometry(W, 48, 0, Math.PI), 0xbfcfc9, { side: T.DoubleSide }, false);
    oitao.scale.set(1, .26, 1); oitao.position.set(0, H, Z - .1);                 // fecha o arco da parede do fundo

    // Lá fora, pelo portão: pista, torre de controle, biruta e luzes da pista.
    box(G.fundo, 0x8f9590, 14, .02, 40, 0, .01, -36, .01, {}, false);
    for (let i = 0; i < 8; i++) box(G.fundo, P.branco, .3, .025, 2, 0, .02, -20 - i * 4, .01, {}, false);
    const torre = grp(G.fundo, 'torre_controle', 10, 0, -44);
    box(torre, 0xd9e5d8, 2, 12, 2, 0, 6, 0, .1);
    box(torre, P.petroleo, 3.6, 1.8, 3.6, 0, 12.9, 0, .1);
    box(torre, 0xbfe0ef, 3.7, 1, 3.7, 0, 12.9, 0, .05, { emissive: 0xbfe0ef, emissiveIntensity: .5 });
    box(torre, P.salvia, 4, .3, 4, 0, 13.95, 0, .08);
    const birutaPau = grp(G.fundo, 'biruta', -5, 0, -26);
    cil(birutaPau, P.metal, .06, .06, 4.5, 0, 2.25, 0, 8);
    const biruta = grp(birutaPau, 'saco', 0, 4.3, 0);
    for (let i = 0; i < 4; i++) {
      const anel = O.pronto(biruta, new T.CylinderGeometry(.34 - i * .05, .3 - i * .05, .45, 14, 1, true), i % 2 ? P.branco : P.quente, { side: T.DoubleSide });
      anel.rotation.z = Math.PI / 2; anel.position.x = .3 + i * .45;
    }
    const luzesPista = [];
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
      const l = box(G.luzes, 0xffd27a, .18, .18, .18, s * 6.5, .09, -18 - i * 3.6, .05, { emissive: 0xffd27a, emissiveIntensity: 1 });
      luzesPista.push(l);
    }
    for (const x of [-26, -14, 18, 30]) O.arvore(G.fundo, x, -52, 2.2);

    // Avião de hélice estacionado à esquerda, em manutenção.
    const aviao = grp(G.objetos, 'aviao', -4.2, 0, -9.6); aviao.rotation.y = .3;
    box(aviao, P.creme, 6.2, 1.3, 1.3, 0, 1.6, 0, .45);
    box(aviao, P.salvia, 6.1, .26, 1.34, 0, 1.5, 0, .08);                          // faixa
    box(aviao, P.creme, 1.4, 1.0, 1.0, -3.3, 1.75, 0, .35);                        // cauda afinando
    const deriva = box(aviao, P.creme, 1.3, 1.7, .14, -3.6, 2.8, 0, .06); deriva.rotation.z = -.35;
    box(aviao, P.quente, .7, .5, .16, -3.85, 3.3, 0, .05);
    box(aviao, P.creme, .9, .1, 2.8, -3.7, 2.05, 0, .04);                          // estabilizador
    box(aviao, P.creme, 1.6, .16, 8.6, .6, 1.15, 0, .07);                          // asa
    for (const s of [-1, 1]) box(aviao, P.quente, .6, .17, .4, .6, 1.15, s * 4.15, .05);
    box(aviao, 0x7fb6cf, 1.2, .5, 1.36, 1.2, 2.15, 0, .2, { emissive: 0x7fb6cf, emissiveIntensity: .15, roughness: .3 });
    box(aviao, P.metal, .5, .9, .9, 3.25, 1.6, 0, .25);                            // capô do motor
    const helice = grp(aviao, 'helice', 3.55, 1.6, 0);
    cil(helice, P.escuro, .16, .22, .3, 0, 0, 0, 12).rotation.z = Math.PI / 2;
    for (let i = 0; i < 2; i++) { const pa = box(helice, P.escuro, .08, 1.7, .2, .1, 0, 0, .04); pa.rotation.x = i * Math.PI / 2 + .3; }
    for (const [x, z] of [[1.6, -1.4], [1.6, 1.4], [-3.4, 0]]) {
      box(aviao, P.metal, .1, .8, .1, x, .55, z * .8, .02);
      const roda = cil(aviao, P.escuro, .32, .32, .22, x, .32, z, 16); roda.rotation.x = Math.PI / 2;
    }
    for (const z of [-1.7, 1.7]) box(aviao, P.amarelo, .3, .2, .5, 1.95, .1, z, .05); // calços

    // Bancada à direita: carrinho de ferramentas, painel de ferramentas, pneus, escada e caixotes.
    const banc = grp(G.objetos, 'bancada', 8.5, 0, -9);
    box(banc, P.petroleo, 4.2, .14, 1.4, 0, 1.0, 0, .04);
    box(banc, P.salvia, 4.0, .9, 1.3, 0, .5, 0, .05);
    for (let i = 0; i < 4; i++) box(banc, P.creme, .9, .3, .02, -1.5 + i, .55, .66, .02);
    box(banc, 0xd2b48c, 4.2, 2.4, .12, 0, 2.6, -.7, .04);                          // painel de ferramentas
    for (const [x, y, w, h, cor] of [[-1.5, 3.1, .12, .9, P.quente], [-1.1, 3.0, .5, .12, P.metal], [-.5, 2.7, .1, 1.0, P.petroleo],
      [0, 3.2, .7, .5, P.cobre], [.7, 2.8, .14, .8, P.quente], [1.3, 3.0, .5, .5, P.metal], [1.6, 2.3, .4, .14, P.petroleo]])
      box(banc, cor, w, h, .1, x, y, -.6, .03);
    const carrinho = grp(G.objetos, 'carrinho', 5.2, 0, -5.5); carrinho.rotation.y = -.3;
    box(carrinho, P.quente, 1.2, 1.2, .8, 0, .8, 0, .06);
    for (let i = 0; i < 3; i++) box(carrinho, 0xc98a5c, 1.1, .02, .02, 0, .5 + i * .3, .41, .01);
    for (const [x, z] of [[-.45, -.3], [.45, -.3], [-.45, .3], [.45, .3]]) cil(carrinho, P.escuro, .08, .08, .1, x, .1, z, 10).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const p = cil(G.objetos, P.escuro, .55, .55, .35, 11.5, .18 + i * .36, -4.5, 20); p.scale.set(1, 1, 1); box(G.objetos, 0x4b5150, .5, .36, .5, 11.5, .18 + i * .36, -4.5, .1); }
    const escada = grp(G.objetos, 'escada', 3.4, 0, -11.2);
    for (const s of [-1, 1]) { const l = box(escada, P.amarelo, .1, 3.6, .1, 0, 1.82, s * .5, .03); l.rotation.x = s * .18; }
    for (let i = 0; i < 6; i++) box(escada, P.amarelo, .08, .06, 1 - i * .1, 0, .4 + i * .55, 0, .02);
    for (const [x, z, s] of [[12, -11, 1.2], [13.3, -11.2, .9], [12.5, -11, .8]]) box(G.objetos, 0xc9a26b, s, s, s, x, s / 2 + (s === .8 ? 1.2 : 0), z, .06);

    // Luminárias penduradas.
    const lamp = [];
    for (const [x, z] of [[-2.6, -8], [2.6, -8], [-2.6, -3.5], [2.6, -3.5]]) {
      const l = grp(G.luzes, 'luminaria', x, 11, z);
      box(l, P.escuro, .04, 4.2, .04, 0, -2.1, 0, .01, {}, false);
      const cup = O.pronto(l, new T.ConeGeometry(.55, .45, 18, 1, true), P.petroleo, { side: T.DoubleSide }, false); cup.position.y = -4.3;
      const b = cil(l, 0xfff1c8, .22, .22, .12, 0, -4.52, 0, 14, { emissive: 0xfff1c8, emissiveIntensity: 1.4 }, false);
      lamp.push({ l, b });
    }
    const calor = new T.PointLight(0xffe3b0, 18, 18, 1.6); calor.position.set(0, 6.5, -6); G.luzes.add(calor);
    // Giroflex âmbar no portão.
    const giro = grp(G.luzes, 'giroflex', 6.7, 6.95, Z + .3);
    cil(giro, P.quente, .18, .2, .3, 0, 0, 0, 14, { emissive: P.quente, emissiveIntensity: .6, transparent: true, opacity: .9 }, false);
    const facho = O.pronto(giro, new T.ConeGeometry(.7, 3, 16, 1, true), 0xffc070, { transparent: true, opacity: .14, emissive: 0xffc070, emissiveIntensity: 1, side: T.DoubleSide, depthWrite: false }, false);
    facho.rotation.z = Math.PI / 2; facho.position.x = 1.5;

    function atualizar(t) {
      helice.rotation.x = t * 1.4;
      biruta.rotation.y = .5 + .25 * Math.sin(t * .6); biruta.rotation.z = -.15 + .08 * Math.sin(t * 1.7);
      luzesPista.forEach((l, i) => { l.scale.setScalar(.85 + .3 * Math.max(0, Math.sin(t * 3 - i * .35)) ** 4); });
      lamp.forEach(({ l }, i) => { l.rotation.z = .02 * Math.sin(t * .9 + i); });
      giro.rotation.y = t * 3.5;
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 }, atualizar, descartar: O.descartar };
  } });

  // ---------- Casa de bombas ----------
  const CasaBombas = Object.freeze({ partes, criar(op = {}) {
    const T = op.THREE, O = oficina(T, 'MPProtoFundoCasaBombasV1', op), { grupos: G, box, cil, tubo, grp, M } = O;
    O.chao(0xcbd5cf, 60, 60);
    const grade = new T.GridHelper(26, 26, 0xaebbb4, 0xaebbb4); grade.position.set(0, .006, -3); G.chao.add(grade);
    O.anelPalco();
    box(G.chao, 0x7fb6cf, 1.6, .01, .9, 2.8, .012, 1.9, .3, { transparent: true, opacity: .55, roughness: .15 }, false); // poça
    for (const x of [-3.5, 3.5]) box(G.chao, P.escuro, .9, .015, .5, x, .01, -4.5, .02, {}, false);                    // ralos

    // Paredes: rodapé alto sálvia, parte de cima creme, janelas altas com fachos de luz.
    const Z = -9, W = 12, H = 8.5;
    box(G.estrutura, 0xe4ebe3, 2 * W, H, .4, 0, H / 2, Z, .05, {}, false);
    box(G.estrutura, P.salvia, 2 * W, 2.4, .45, 0, 1.2, Z + .03, .05, {}, false);
    box(G.estrutura, 0x557d72, 2 * W, .12, .5, 0, 2.4, Z + .05, .03, {}, false);
    for (const s of [-1, 1]) {
      box(G.estrutura, 0xe4ebe3, .4, H, 14, s * W, H / 2, Z + 7, .05, {}, false);
      box(G.estrutura, P.salvia, .45, 2.4, 14, s * (W - .02), 1.2, Z + 7, .05, {}, false);
    }
    const fachos = [];
    for (const x of [-7.5, -2.5, 2.5, 7.5]) {
      box(G.estrutura, P.petroleo, 2.6, 2.2, .45, x, 6.6, Z + .02, .05, {}, false);
      box(G.estrutura, 0xd6eef7, 2.3, 1.9, .5, x, 6.6, Z + .02, .02, { emissive: 0xd6eef7, emissiveIntensity: .8 }, false);
      box(G.estrutura, P.petroleo, .08, 1.9, .52, x, 6.6, Z + .02, .01, {}, false);
      box(G.estrutura, P.petroleo, 2.3, .08, .52, x, 6.6, Z + .02, .01, {}, false);
      const f = O.pronto(G.luzes, new T.BoxGeometry(2.1, 7, .05), 0xfff3d6, { transparent: true, opacity: .045, emissive: 0xfff3d6, emissiveIntensity: 1, depthWrite: false, side: T.DoubleSide }, false);
      f.position.set(x + 1.2, 4.6, Z + 2.5); f.rotation.set(-.85, 0, .25); fachos.push(f);
    }

    // Tubulação: dois coletores na parede do fundo, descidas para duas bombas, flanges e registros.
    const CANO = 0x5f93a8, CANO2 = P.salvia;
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
    const vidro = tubo(G.objetos, 0xcfe8f2, [[-2, 5.6, Z + 1.2], [2, 5.6, Z + 1.2]], .34, { transparent: true, opacity: .3, roughness: .1 }, false);
    void vidro;
    cano([[-W + .3, 5.6, Z + 1.2], [-2, 5.6, Z + 1.2]], .32, CANO);
    cano([[2, 5.6, Z + 1.2], [W - .3, 5.6, Z + 1.2]], .32, CANO);
    for (const x of [-2, 2]) { const fl = cil(G.objetos, P.metal, .42, .42, .14, x, 5.6, Z + 1.2, 18); fl.rotation.z = Math.PI / 2; }
    const gotas = Array.from({ length: 14 }, (_, i) => ({ m: box(G.movimento, P.agua, .14, .14, .14, 0, 5.6, Z + 1.2, .06, { emissive: P.agua, emissiveIntensity: .4 }), k: i / 14 }));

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

    // Painel de controle à direita.
    const painel = grp(G.objetos, 'painel', 6.6, 0, -6); painel.rotation.y = -.35;
    box(painel, P.salvia, 2.2, 2.4, .7, 0, 1.2, 0, .06);
    box(painel, P.escuro, 1.4, .7, .05, -.2, 1.75, .36, .03);
    const tela = box(painel, 0x8fd18a, 1.2, .5, .06, -.2, 1.75, .37, .02, { emissive: 0x8fd18a, emissiveIntensity: .7 });
    const leds = [];
    for (let i = 0; i < 6; i++) leds.push(box(painel, i % 3 ? 0x8fd18a : 0xe4a06a, .12, .12, .08, -.75 + i * .3, 1.1, .37, .04, { emissive: i % 3 ? 0x8fd18a : 0xe4a06a, emissiveIntensity: .9 }));
    box(painel, 0xc8553d, .3, .3, .1, .75, 1.75, .37, .1);                         // botão de emergência

    function atualizar(t) {
      registros.forEach((r, i) => { r.rotation.z = .05 * Math.sin(t * .5 + i); });
      ponteiros.forEach((p, i) => { p.rotation.z = -.6 + .08 * Math.sin(t * 7 + i * 2) + .05 * Math.sin(t * 13); });
      niveis.forEach((n, i) => { const h = 2.4 + .5 * Math.sin(t * .45 + i * 1.7); n.scale.y = h; n.position.y = .7 + h / 2; });
      gotas.forEach(({ m, k }) => { const u = (k + t * .45) % 1; m.position.x = -2 + 4 * u; m.position.y = 5.6 + .12 * Math.sin(k * 40); m.position.z = Z + 1.2 + .12 * Math.cos(k * 31); });
      leds.forEach((l, i) => { l.visible = Math.sin(t * (2 + i * .7) + i) > -.6; });
      tela.scale.x = .9 + .1 * Math.sin(t * 2);
      fachos.forEach((f, i) => { f.material.opacity = .04 + .01 * Math.sin(t * .7 + i); });
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 }, atualizar, descartar: O.descartar };
  } });

  // ---------- Usina ----------
  const Usina = Object.freeze({ partes, criar(op = {}) {
    const T = op.THREE, O = oficina(T, 'MPProtoFundoUsinaV1', op), { grupos: G, box, cil, tubo, grp, M } = O;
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
    // Represa ao fundo: paredão curvo, contrafortes, comportas com a água caindo e o lago em cima.
    const Zr = -34;
    const parede = O.pronto(G.fundo, new T.CylinderGeometry(42, 42, 11, 64, 1, true, Math.PI - .42, .84), 0xb7bfb9, { side: T.DoubleSide }, false);
    parede.position.set(0, 5.5, Zr + 42);
    box(G.fundo, 0xb3bab3, 36, .6, 3, 0, 11, Zr - .2, .1, {}, false);              // coroamento
    const lago = O.pronto(G.fundo, new T.PlaneGeometry(90, 40).rotateX(-Math.PI / 2), 0x5f9fc2, { roughness: .2 }, false);
    lago.position.set(0, 10.5, Zr - 21);
    const quedas = [];
    for (const x of [-6, 0, 6]) {
      box(G.fundo, P.petroleo, 3.4, 1.4, .6, x, 10.6, Zr + .4, .1, {}, false);
      box(G.fundo, 0xa9b1ab, .8, 11, 1.4, x - 2.1, 5.5, Zr + .6, .1, {}, false);
      box(G.fundo, 0x8fcbe6, 3, 10.4, .12, x, 5.25, Zr + 1.05, .04, { emissive: 0x6fb4d6, emissiveIntensity: .35 }, false); // lâmina d'água
      for (let i = 0; i < 12; i++) {
        const f = box(G.movimento, 0xf4fbff, .16 + (i % 3) * .06, 1.8, .08, x - 1.25 + ((i * 7) % 12) * .22, 9, Zr + 1.15, .04,
          { emissive: 0xffffff, emissiveIntensity: .5 }, false);
        quedas.push({ f, x, i });
      }
      box(G.fundo, 0xe9f4fa, 3.6, .8, 2.2, x, .42, Zr + 2.2, .3, { transparent: true, opacity: .7, emissive: 0xcfe8f2, emissiveIntensity: .3 }, false); // espuma
    }
    box(G.fundo, 0xa9b1ab, .8, 11, 1.4, 8.1, 5.5, Zr + .6, .1, {}, false);
    // Casa de força ao pé da represa.
    const casa = grp(G.fundo, 'casa_forca', -14, 0, Zr + 5);
    box(casa, P.creme, 9, 4.5, 5, 0, 2.25, 0, .1);
    box(casa, P.salvia, 9.4, .5, 5.4, 0, 4.7, 0, .1);
    for (let i = 0; i < 5; i++) box(casa, 0xbfe0ef, 1, 1.6, .1, -3.6 + i * 1.8, 2.6, 2.52, .04, { emissive: 0xbfe0ef, emissiveIntensity: .3 });
    // Rio saindo da represa e passando à direita do palco.
    const rioPts = [[0, Zr + 3], [3, Zr + 12], [9, -14], [12, -4], [13, 8], [11, 30]];
    const rio = [];
    for (let i = 0; i < rioPts.length - 1; i++) {
      const [x0, z0] = rioPts[i], [x1, z1] = rioPts[i + 1], len = Math.hypot(x1 - x0, z1 - z0);
      const r = box(G.chao, 0x64add1, 6.5, .04, len + 3, (x0 + x1) / 2, .03, (z0 + z1) / 2, .02, { roughness: .2, emissive: 0x2d6f8f, emissiveIntensity: .15 }, false);
      r.rotation.y = Math.atan2(x1 - x0, z1 - z0); rio.push({ x0, z0, x1, z1, len });
    }
    const espumas = Array.from({ length: 26 }, (_, i) => ({ m: box(G.movimento, P.branco, .5, .02, .14, 0, .06, 0, .01, {}, false), k: i / 26, d: ((i * 37) % 9) / 9 - .5 }));
    // Torres de transmissão saindo da casa de força, com cabos e luz vermelha no topo.
    const torres = [[-22, -18], [-20, -2], [-17, 14]].map(([x, z]) => ({ x, z, t: torreTrelica(O, G.fundo, x, z, 11, 2.2, 0x8d9a99) }));
    const pontas = [];
    for (let i = 0; i < torres.length - 1; i++) for (const s of [-1.6, 0, 1.6]) {
      const a = torres[i], b = torres[i + 1];
      tubo(G.fundo, P.escuro, [[a.x + s, 10.1, a.z], [(a.x + b.x) / 2 + s, 8.6, (a.z + b.z) / 2], [b.x + s, 10.1, b.z]], .03, {}, false);
    }
    torres.forEach(({ t }) => { pontas.push(box(t, 0xff5a4a, .25, .25, .25, 0, 11.3, 0, .08, { emissive: 0xff5a4a, emissiveIntensity: 1 }, false)); });
    // Subestação cercada à direita.
    const sub = grp(G.objetos, 'subestacao', -7.5, 0, -13); sub.rotation.y = .3;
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
      cil(e, P.branco, .3, .55, h, 0, h / 2 + 4, 0, 12, {}, false);
      box(e, P.branco, .7, .7, 1.4, 0, h + 4.2, -.1, .2, {}, false);
      const rot = grp(e, 'rotor', 0, h + 4.2, .9);
      cil(rot, P.creme, .25, .25, .4, 0, 0, 0, 10, {}, false).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) { const pa = grp(rot, 'pa'); pa.rotation.z = i * Math.PI * 2 / 3; box(pa, P.branco, .5, 5.5, .1, 0, 2.8, .1, .1, {}, false); }
      rotores.push(rot);
    }
    const solar = grp(G.objetos, 'solar', -17, 0, -4); solar.rotation.y = .5;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const pl = grp(solar, 'placa', c * 3.2 - 3.2, 0, r * 2.4 - 3.6);
      box(pl, P.metal, .1, .9, .1, 0, .45, 0, .02);
      const v = box(pl, 0x2f5470, 3, .08, 1.7, 0, 1.0, 0, .03, { roughness: .35, metalness: .2 }); v.rotation.x = -.45;
      for (let k = 1; k < 4; k++) { const ln = box(pl, 0x8fb8cf, .02, .09, 1.7, -1.5 + k * .75, 1.0, 0, .005); ln.rotation.x = -.45; }
    }
    // Árvores espalhadas e nuvens.
    for (const [x, z, s] of [[-9, 4, 1.1], [-7, 7.5, .9], [-14, 2, 1.3], [18, 2, 1.2], [20, -12, 1.4], [16, 9, 1], [-24, -10, 1.5],
      [26, -26, 1.6], [-30, -22, 1.7], [4, -24, 1.2], [-4, -26, 1.1], [24, 14, 1.3]]) O.arvore(G.objetos, x, z, s);
    const nuvens = [];
    for (const [x, y, z, s] of [[-30, 26, -70, 1.4], [10, 30, -90, 1.8], [40, 24, -60, 1.2], [-5, 22, -50, .9]]) {
      const n = grp(G.fundo, 'nuvem', x, y, z); n.scale.setScalar(s);
      for (const [dx, dy, w, h] of [[0, 0, 7, 2.4], [-2.6, -.4, 4, 1.8], [2.8, -.3, 4.4, 1.9], [.6, 1.1, 3.6, 1.8]])
        box(n, 0xfafcfb, w, h, 3, dx, dy, 0, .9, { emissive: 0xffffff, emissiveIntensity: .25 }, false);
      nuvens.push({ n, x, v: .4 + s * .2 });
    }

    function atualizar(t) {
      rotores.forEach((r, i) => { r.rotation.z = t * (.9 + i * .15); });
      quedas.forEach(({ f, i }) => { const u = (((i * 5) % 12) / 12 + t * .7) % 1; f.position.y = 9.4 - u * 8.6; f.scale.y = .6 + .8 * u; });
      espumas.forEach(({ m, k, d }) => {
        const u = (k + t * .06) % 1, seg = Math.min(rio.length - 1, Math.floor(u * rio.length)), v = u * rio.length - seg, s = rio[seg];
        const ang = Math.atan2(s.x1 - s.x0, s.z1 - s.z0);
        m.position.set(s.x0 + (s.x1 - s.x0) * v + Math.cos(ang) * d * 4, .06, s.z0 + (s.z1 - s.z0) * v - Math.sin(ang) * d * 4);
        m.rotation.y = ang;
      });
      pontas.forEach((p, i) => { p.visible = Math.sin(t * 2.2 + i * .9) > 0; });
      nuvens.forEach(({ n, x, v }) => { n.position.x = x + ((t * v) % 40); });
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 }, atualizar, descartar: O.descartar };
  } });

  return { MPProtoFundoHangarV1: Hangar, MPProtoFundoCasaBombasV1: CasaBombas, MPProtoFundoUsinaV1: Usina };
});
