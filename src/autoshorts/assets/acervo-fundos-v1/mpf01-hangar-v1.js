(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF01HangarV1 && root.MPF01HangarV1 !== api) throw Error('namespace ocupado'); root.MPF01HangarV1 = api; }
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
    const T = op.THREE, O = oficina(T, 'MPF01HangarV1', op), { grupos: G, box, cil, grp } = O;
    O.chao(0xc9cbc2, 160, 240).position.z = -72;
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
      box(G.estrutura, 0xbfcfc9, .4, H, 17, s * W, H / 2, Z + 8.5, .05, {}, false);
      box(G.estrutura, P.salvia, .45, 1.4, 17, s * (W - .02), .7, Z + 8.5, .05, {}, false);
      for (let i = 0; i < 4; i++) {                                                // janelas da lateral
        box(G.estrutura, P.petroleo, .3, 1.5, 3, s * (W - .1), 4.6, Z + 3 + i * 4, .05, {}, false);
        box(G.estrutura, 0xbfe0ef, .32, 1.2, 2.7, s * (W - .1), 4.6, Z + 3 + i * 4, .03, { emissive: 0xbfe0ef, emissiveIntensity: .5 }, false);
      }
      // Folha do portão de correr, meio aberta, com janelinhas.
      box(G.estrutura, 0xa9bdb6, 3.2, 6.4, .25, s * 7.6, 3.2, Z + .45, .05, {}, false);
      for (let j = 0; j < 3; j++) box(G.estrutura, 0xbfe0ef, .7, .5, .27, s * 7.6 + (j - 1) * .95, 5.3, Z + .45, .02, { emissive: 0xbfe0ef, emissiveIntensity: .4 }, false);
      box(G.estrutura, P.amarelo, 3.2, .22, .28, s * 7.6, .4, Z + .45, .02, {}, false);
    }
    box(G.estrutura, 0xbfcfc9, 13, H - 6.4 + 3.4, .4, 0, 6.4 + (H - 6.4 + 3.4) / 2, Z, .05, {}, false); // viga do portão
    box(G.estrutura, P.amarelo, 13, .3, .5, 0, 6.5, Z + .05, .04, {}, false);
    for (let i = 0; i < 9; i++) box(G.estrutura, P.escuro, .6, .3, .52, -6 + i * 1.5, 6.5, Z + .06, .02, {}, false); // listras de aviso
    // Arcos abertos e montantes da treliça.
    for (const z of [-14, -9.5, -5, -.5]) {
      const arco = O.pronto(G.estrutura, new T.TorusGeometry(W, .16, 8, 48, Math.PI), P.petroleo, {}, false);
      arco.scale.set(1, .26, 1); arco.position.set(0, H, z);
      box(G.estrutura, P.metal, 34, .22, .25, 0, H, z, .045, {}, false);
      for (let i = 1; i < 8; i++) {                                                // montantes da treliça
        const a = (i / 8) * Math.PI, x = Math.cos(a) * W, y = H + Math.sin(a) * W * .26;
        box(G.estrutura, P.metal, .16, y - H, .16, x, (H + y) / 2, z, .025, {}, false);
      }
    }

    // Painéis curvos orientados para dentro, com claraboias entre os arcos.
    const aguas = [-14.18, -9.5, -5, -.5, 2.85];
    for (let faixa = 0; faixa < aguas.length - 1; faixa++) {
      for (let setor = 0; setor < 8; setor++) {
        const pontos = [], faces = [];
        for (let i = 0; i <= 6; i++) {
          const ang = (setor + i / 6) * Math.PI / 8;
          for (const z of [aguas[faixa], aguas[faixa + 1]]) {
            pontos.push(W * Math.cos(ang), H + W * .26 * Math.sin(ang) - .03, z);
          }
          if (i < 6) {
            const k = i * 2;
            faces.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
          }
        }
        const painel = new T.BufferGeometry();
        painel.setAttribute('position', new T.Float32BufferAttribute(pontos, 3));
        painel.setIndex(faces);
        painel.computeVertexNormals();
        const clara = (faixa === 1 && setor === 3) || (faixa === 2 && setor === 4);
        O.pronto(G.estrutura, painel, clara ? 0xcfe8f2 : P.creme, clara
          ? { side: T.FrontSide, emissive: 0xcfe8f2, emissiveIntensity: .26 }
          : { side: T.FrontSide }, false);
      }
    }
    const oitao = O.pronto(G.estrutura, new T.CircleGeometry(W, 48, 0, Math.PI), 0xbfcfc9, { side: T.DoubleSide }, false);
    oitao.scale.set(1, .26, 1); oitao.position.set(0, H, Z - .1);                 // fecha o arco da parede do fundo

    // Lá fora, pelo portão: pista, torre de controle, biruta e luzes da pista.
    // A pista parte do pátio e termina depois do alcance da névoa do kit.
    const inicioPista = -16, fimPista = -180;
    box(G.fundo, 0x8f9590, 14, .02, inicioPista - fimPista, 0, .01,
      (inicioPista + fimPista) / 2, .01, {}, false);
    for (let z = inicioPista - 4; z > fimPista + 4; z -= 4) {
      box(G.fundo, P.branco, .3, .025, 2, 0, .02, z, .01, {}, false);
    }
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
    for (let i = 0; i < 35; i++) for (const s of [-1, 1]) {
      const l = box(G.luzes, 0xffd27a, .18, .18, .18, s * 6.5, .09, inicioPista - 2 - i * 3.6, .05, { emissive: 0xffd27a, emissiveIntensity: 1 });
      luzesPista.push(l);
    }
    for (const x of [-16, -10, 12, 18]) O.arvore(G.fundo, x, -32, 1.35);


    // Hangar secundário no pátio lateral, além da torre e fora da pista.
    const hangarLonge = grp(G.fundo, 'hangar_distante', -12.6, 0, -77);
    const fachada = 0xbac7c6, cobertura = 0xadbfc2;
    box(hangarLonge, fachada, 9.6, 3.8, 6.7, 0, 1.9, 0, .12, {}, false);
    const abobada = new T.CylinderGeometry(4.8, 4.8, 7, 24, 1, true, -Math.PI / 2, Math.PI);
    abobada.rotateX(-Math.PI / 2).scale(1, .32, 1);
    O.pronto(hangarLonge, abobada, cobertura, {}, false).position.y = 3.8;
    const empena = new T.CircleGeometry(4.8, 24, 0, Math.PI).scale(1, .32, 1);
    O.pronto(hangarLonge, empena, fachada, {}, false).position.set(0, 3.8, 3.45);
    box(hangarLonge, 0x95a7ac, 6.8, 2.8, .13, 0, 1.4, 3.37, .08, {}, false);
    for (const x of [-2.2, 0, 2.2]) {
      box(hangarLonge, cobertura, .07, 2.7, .04, x, 1.38, 3.45, .01, {}, false);
    }
    box(hangarLonge, 0xaab4b0, 10.15, .024, 8.8, .25, .012, 7.05, .01, {}, false);
    for (const [x, z, altura] of [[-30, -108, 4.8], [34, -115, 5.5]]) {
      const relevo = new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      const morro = O.pronto(G.fundo, relevo, 0x9faa91, {}, false);
      morro.position.set(x, 0, z);
      morro.scale.set(22, altura, 11);
    }

    const dadosNuvens = [[-12.5, 11.6, -76, .8, .28], [1.3, 12.7, -91, .86, 1.5], [13.2, 10.8, -84, .77, 3.1]];

    const nuvens = dadosNuvens.map(([x, y, z, escala, fase]) => {
      const n = grp(G.fundo, 'nuvem', x, y, z);
      n.scale.setScalar(escala);
      for (const [dx, dy, largura, altura] of [[0, 0, 3.4, .66], [-1.04, -.13, 1.65, .52], [.86, .22, 1.86, .60]]) {
        box(n, 0xdce8ee, largura, altura, .53, dx, dy, 0, .19, {}, false);
      }
      return { n, x, fase };
    });

    const bando = grp(G.movimento, 'bando_em_v');
    const asas = [];
    for (const [x, z] of [[.62, 0], [0, -.66], [0, .66], [-.62, 1.32]]) {
      const ave = grp(bando, 'ave_distante', x, 0, z);
      box(ave, P.branco, .29, .12, .13, 0, 0, 0, .032, {}, false);
      asas.push([-1, 1].map(lado => {
        const asa = grp(ave, 'asa', 0, 0, lado * .06);
        box(asa, P.creme, .17, .046, .39, -.032, 0, lado * .177, .014, {}, false);
        return asa;
      }));
    }
    const aviaoLonge = grp(G.movimento, 'aviao_distante');
    box(aviaoLonge, P.branco, 1.65, .24, .25, 0, 0, 0, .068, {}, false);
    box(aviaoLonge, P.creme, .41, .065, 1.70, .05, -.035, 0, .019, {}, false);
    box(aviaoLonge, P.creme, .26, .055, .63, -.62, .036, 0, .016, {}, false);
    box(aviaoLonge, P.branco, .24, .28, .074, -.62, .17, 0, .023, {}, false);
    box(aviaoLonge, 0xb9cdd2, .26, .086, .24, .47, .118, 0, .025, {}, false);

    // Avião de hélice estacionado à esquerda, em manutenção.
    const aviao = grp(G.objetos, 'aviao', -3.85, 0, -9.6); aviao.rotation.y = .3;
    box(aviao, P.creme, 6.2, 1.3, 1.3, 0, 1.6, 0, .45);
    box(aviao, P.salvia, 6.1, .26, 1.34, 0, 1.5, 0, .08);                          // faixa
    box(aviao, P.creme, 1.4, 1.0, 1.0, -3.3, 1.75, 0, .35);                        // cauda afinando
    const deriva = box(aviao, P.creme, 1.3, 1.7, .14, -3.6, 2.8, 0, .06); deriva.rotation.z = -.35;
    box(aviao, P.quente, .7, .5, .16, -3.85, 3.3, 0, .05);
    box(aviao, P.creme, .9, .1, 2.8, -3.7, 2.05, 0, .04);                          // estabilizador
    box(aviao, P.creme, 1.6, .16, 8.6, .6, 1.15, 0, .07);                          // asa
    const navegacao = [];
    for (const lado of [-1, 1]) {
      box(aviao, P.quente, .6, .17, .4, .6, 1.15, lado * 4.15, .05);
      const cor = lado === -1 ? 0xc8553d : P.salvia;
      const luz = box(aviao, cor, .24, .13, .20, .53, 1.3, lado * 4.18, .04,
        { emissive: cor, emissiveIntensity: .45 });
      navegacao.push(luz);
    }
    for (const x of [-2.3, -.6, .9, 2.55]) {
      box(aviao, P.metal, .025, .65, .045, x, 1.81, .64, .007);
    }
    for (let i = 0; i < 19; i++) {
      box(aviao, P.metal, .045, .045, .025, -2.7 + i * .30, 1.82, .659, .01);
    }
    for (const z of [-2.7, -.7, 1.1, 2.9]) {
      box(aviao, P.metal, 1.22, .025, .035, .6, 1.237, z, .006);
    }
    box(aviao, P.petroleo, .07, .39, .065, -.32, 2.38, 0, .012).rotation.z = .2;
    box(aviao, 0x7fb6cf, 1.2, .5, 1.36, 1.2, 2.15, 0, .2, { emissive: 0x7fb6cf, emissiveIntensity: .15, roughness: .4 });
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
    const banc = grp(G.objetos, 'bancada', 7.9, 0, -9);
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
    // Escada inclinada com o topo apoiado na lateral do capô.
    const escada = grp(aviao, 'escada_manutencao', 3.22, 0, .50);
    for (const x of [-.18, .18]) {
      const lateral = box(escada, P.amarelo, .075, Math.hypot(1.66, .56), .075, x, .86, .28, .018);
      lateral.rotation.x = -Math.atan2(.56, 1.66);
    }
    for (let i = 0; i < 5; i++) {
      const u = (i + 1) / 6;
      box(escada, P.amarelo, .42, .065, .16, 0, .04 + u * 1.66, (1 - u) * .56, .014);
    }
    const caixa = grp(G.objetos, 'caixa_aberta', 2.5, 0, -5.4);
    caixa.rotation.y = -.22;
    box(caixa, P.quente, .94, .09, .62, 0, .045, 0);
    for (const x of [-.43, .43]) box(caixa, P.quente, .08, .27, .62, x, .17, 0);
    for (const z of [-.27, .27]) box(caixa, P.quente, .82, .27, .08, 0, .17, z);
    box(caixa, P.quente, .94, .43, .08, 0, .44, -.34).rotation.x = -.37;
    box(caixa, P.metal, .58, .07, .08, -.02, .13, .06).rotation.y = .16;
    box(caixa, P.salvia, .27, .12, .09, .02, .15, -.12);
    for (const [x, z, s] of [[12, -11, 1.2], [13.3, -11.2, .9], [12.5, -11, .8]]) box(G.objetos, 0xc9a26b, s, s, s, x, s / 2 + (s === .8 ? 1.2 : 0), z, .06);

    // Luminárias penduradas.
    const lamp = [];
    for (const [x, z] of [[-2.6, -8], [2.6, -8], [-2.6, -3.5], [2.6, -3.5]]) {
      if (x < 0) box(G.estrutura, P.metal, 34, .2, .24, 0, 7.15, z, .035, {}, false);
      const l = grp(G.luzes, 'luminaria', x, 6.91, z);
      box(l, P.metal, .08, .26, .08, 0, -.13, 0, .01, {}, false);
      const cup = O.pronto(l, new T.ConeGeometry(.55, .45, 18, 1, true), P.petroleo, { side: T.DoubleSide }, false); cup.position.y = -.42;
      cil(l, 0xfff1c8, .22, .22, .12, 0, -.64, 0, 14, { emissive: 0xfff1c8, emissiveIntensity: 1.4 }, false);
      lamp.push(l);
    }
    const calor = new T.PointLight(0xffe3b0, 18, 18, 1.6); calor.position.set(0, 6.5, -6); G.luzes.add(calor);
    // Giroflex âmbar no portão.
    const giro = grp(G.luzes, 'giroflex', 6.7, 6.95, Z + .3);
    cil(giro, P.quente, .18, .2, .3, 0, 0, 0, 14, { emissive: P.quente, emissiveIntensity: .6, transparent: true, opacity: .9 }, false);
    const facho = O.pronto(giro, new T.ConeGeometry(.7, 3, 16, 1, true), 0xffc070, { transparent: true, opacity: .05, emissive: 0xffc070, emissiveIntensity: 1, side: T.DoubleSide, depthWrite: false }, false);
    facho.rotation.z = Math.PI / 2; facho.position.x = 1.5;

    function atualizar(t) {
      for (const { n, x, fase } of nuvens) n.position.x = x + 2.2 * Math.sin(t * .13 + fase);

      const vooAves = t * (2 * Math.PI / 36) + .09;
      bando.position.set(-3.85 + 7 * Math.sin(vooAves), 5.55 + .16 * Math.sin(2 * vooAves),
        -30.6 + 1.4 * Math.cos(vooAves));
      bando.rotation.y = -Math.atan2(-1.4 * Math.sin(vooAves), 7 * Math.cos(vooAves));
      asas.forEach(([e, d], i) => {
        const bater = .42 * Math.sin(t * Math.PI * 2 + i * .65);
        e.rotation.x = bater;
        d.rotation.x = -bater;
      });
      const vooAviao = t * (2 * Math.PI / 30) + .11;
      aviaoLonge.position.set(-1.2 + 9.5 * Math.sin(vooAviao), 6.25 + .65 * Math.sin(vooAviao),
        -72 - 4.4 * Math.cos(vooAviao));
      aviaoLonge.rotation.y = -Math.atan2(4.4 * Math.sin(vooAviao), 9.5 * Math.cos(vooAviao));
      aviaoLonge.rotation.z = .055 * Math.cos(vooAviao);

      helice.rotation.x = t * 1.4;
      biruta.rotation.y = .5 + .25 * Math.sin(t * .6); biruta.rotation.z = -.15 + .08 * Math.sin(t * 1.7);
      luzesPista.forEach((l, i) => { l.scale.setScalar(.85 + .3 * Math.max(0, Math.sin(t * 3 - i * .35)) ** 4); });
      lamp.forEach((l, i) => { l.rotation.z = .02 * Math.sin(t * .9 + i); });
      giro.rotation.y = t * 1.5;
      navegacao.forEach((l, i) => {
        l.material.emissiveIntensity = .2 + .75 * (.5 + .5 * Math.sin(t * 2.3 + i * .55)) ** 3;
      });
    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.1, 0, -5], figurante_2: [4.7, 0, -8.2] },
      atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
