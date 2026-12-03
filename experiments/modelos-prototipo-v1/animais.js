/* Protótipos de animais no mesmo estilo "cozy em blocos" dos personagens: blocos de canto arredondado,
   olho escuro com brilho na frente da cara, patas que tocam o chão e cores foscas.
     MPProtoVacaV1          — malhada, com sino; especial: abaixa e pasta mastigando.
     MPProtoCachorroV1      — vira-lata caramelo de coleira; especial: inclina a cabeça, abana o rabo e põe a língua.
     MPProtoCapivaraV1      — com a laranja na cabeça; especial: fecha os olhos e mastiga, tranquila.
   Patas em y = 0, de frente para +x.
   atualizar(t, { acao }): 'demo' (padrão, passa por todas) | 'parado' | 'olhar' | 'andar' | 'especial'.
   Piscar, respirar, orelha e rabo mexem sempre. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['corpo', 'cabeca', 'pata_fd', 'pata_fe', 'pata_td', 'pata_te', 'rabo', 'acessorios']);
  const acoes = Object.freeze(['parado', 'olhar', 'andar', 'especial']);
  const DEMO = [['parado', 1.4], ['olhar', 2.2], ['andar', 2.8], ['especial', 2.8]];
  const DEMO_TOTAL = DEMO.reduce((s, [, d]) => s + d, 0);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const suave = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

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

  // cfg: altura do centro do corpo (H), corpo [comprimento, altura, largura], pata [largura, recuo x, recuo z],
  // pescoco [x, y] (pivô da cabeça no corpo), rabo [x, y], cores e a função que veste o bicho.
  function fabricar(nome, cfg, vestir) {
    const defaults = Object.freeze({ acao: 'demo' });
    function criar({ THREE: T, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
      const g = new T.Group();
      g.name = nome;
      g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
      const mats = [], geos = [], cache = {};
      const M = (cor, o = {}) => {
        const k = cor + JSON.stringify(o);
        if (!cache[k]) { cache[k] = new T.MeshStandardMaterial({ color: cor, roughness: .88, metalness: 0, ...o }); mats.push(cache[k]); }
        return cache[k];
      };
      const grp = (pai, nome, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.name = nome; q.position.set(x, y, z); pai.add(q); return q; };
      const box = (pai, cor, w, h, d, x, y, z, b = .03, o) => {
        const geo = bloco(T, w, h, d, b); geos.push(geo);
        const m = new T.Mesh(geo, M(cor, o));
        m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
      };
      const c = cfg.cores, [CL, CA, CW] = cfg.corpo, H = cfg.H;
      const raiz = grp(g, 'raiz', 0, H, 0);
      const corpo = grp(raiz, 'corpo');
      box(corpo, c.pelo, CL, CA, CW, 0, 0, 0, cfg.arredonda || .08);
      // Patas: o pivô fica embaixo do corpo; a pata desce até o chão.
      const [PW, RX, RZ] = cfg.pata, topo = -CA / 2 + .08, comp = H + topo;
      const patas = {};
      for (const [k, sx, sz] of [['fd', 1, 1], ['fe', 1, -1], ['td', -1, 1], ['te', -1, -1]]) {
        const piv = grp(raiz, 'pata_' + k, sx * (CL / 2 - RX), topo, sz * (CW / 2 - RZ));
        box(piv, c.pata || c.pelo, PW, comp - .06, PW * 1.05, 0, -(comp - .06) / 2, 0, .035);
        box(piv, c.casco, PW * 1.12, cfg.casco || .1, PW * 1.2, .015, -comp + (cfg.casco || .1) / 2, 0, .025);
        patas[k] = piv;
      }
      const pescoco = grp(raiz, 'pescoco', ...cfg.pescoco, 0);
      const cabeca = grp(pescoco, 'cabeca');
      cabeca.scale.setScalar(cfg.cabeca || 1);
      const rabo = grp(raiz, 'rabo', ...cfg.rabo, 0);
      // Olhos na frente da cara (ou dos lados), com brilho e piscar.
      const olhos = [];
      const olho = (pai, x, y, z, ry = 0, tam = 1) => {
        const o = grp(pai, 'olho', x, y, z); o.rotation.y = ry;
        box(o, 0x2a211d, .03, .1 * tam, .085 * tam, 0, 0, 0, .012);
        box(o, 0xffffff, .02, .032 * tam, .032 * tam, .012, .025 * tam, .018 * tam, .006, { emissive: 0xffffff, emissiveIntensity: .3 });
        olhos.push(o); return o;
      };
      const extra = vestir({ T, box, grp, M, raiz, corpo, cabeca, pescoco, rabo, patas, olho, c, CL, CA, CW, H }) || {};

      function atualizar(t, controles = {}) {
        const o = { ...defaults, ...controles };
        let acao = o.acao, e = 1, u = 0;
        if (acao === 'demo') {
          let r = t % DEMO_TOTAL;
          for (const [a, d] of DEMO) { if (r < d) { acao = a; u = r / d; e = suave(r / .45) * suave((d - r) / .45); break; } r -= d; }
        }
        const resp = Math.sin(t * 2.4);
        corpo.scale.set(1, 1 + .015 * resp, 1 + .02 * resp);
        // Passada em diagonal: dianteira direita com traseira esquerda.
        const andar = acao === 'andar' ? e : 0, fase = t * (cfg.passo || 7);
        const amp = .42 * andar;
        patas.fd.rotation.z = amp * Math.sin(fase); patas.te.rotation.z = amp * Math.sin(fase);
        patas.fe.rotation.z = amp * Math.sin(fase + Math.PI); patas.td.rotation.z = amp * Math.sin(fase + Math.PI);
        raiz.position.y = H + .035 * andar * Math.abs(Math.sin(fase)) - .006 * resp;
        raiz.rotation.z = .025 * andar * Math.sin(fase * 2);
        // Cabeça: olhar para a câmera, balançar no passo.
        const olhar = acao === 'olhar' ? e : 0;
        cabeca.rotation.set(.06 * Math.sin(t * .9) + .1 * olhar * Math.sin(t * 1.4), .05 * Math.sin(t * .7) - .75 * olhar,
          .04 * andar * Math.sin(fase));
        rabo.rotation.x = .25 * Math.sin(t * (cfg.raboVel || 3));
        const ciclo = (t + cfg.fase) % 3.1, pisca = ciclo > 1.5 && ciclo < 1.63 ? .12 : 1;
        olhos.forEach(ol => { ol.scale.y = pisca; });
        if (extra.atualizar) extra.atualizar(t, { acao, e, u, andar, olhar, fase, olhos, pisca });
      }
      atualizar(0);
      const grupos = { corpo, cabeca, pata_fd: patas.fd, pata_fe: patas.fe, pata_td: patas.td, pata_te: patas.te, rabo,
        acessorios: extra.acessorios || corpo };
      return { g, grupo: g, partes: grupos, acoes, atualizar, descartar() { mats.forEach(m => m.dispose()); geos.forEach(q => q.dispose()); } };
    }
    return Object.freeze({ partes, acoes, defaults, criar });
  }

  // ---------- Vaca malhada ----------
  const Vaca = fabricar('MPProtoVacaV1', {
    H: 1.08, corpo: [1.6, .82, .84], pata: [.21, .2, .17], pescoco: [.78, .22], rabo: [-.8, .3], fase: .4, passo: 5.5, cabeca: 1.3,
    cores: { pelo: 0xf1ece2, casco: 0x3a302b, mancha: 0x3d332e, rosa: 0xe9a9a0, chifre: 0xe8dcc0 },
  }, ({ box, grp, corpo, cabeca, pescoco, rabo, olho, c, CA, CW }) => {
    // Manchas grandes e irregulares (blocos finos colados na pele).
    const M2 = c.mancha, s = CW / 2 + .005;
    for (const [x, y, w, h, z] of [[.3, .12, .42, .34, s], [-.35, -.05, .36, .4, s], [-.05, .22, .2, .18, s],
      [.1, .05, .5, .36, -s], [-.45, .15, .28, .3, -s]]) box(corpo, M2, w, h, .02, x, y, z, .01);
    box(corpo, M2, .5, .02, .4, -.2, CA / 2 + .004, .1, .01);
    box(corpo, M2, .3, .02, .3, .35, CA / 2 + .004, -.15, .01);
    // Úbere rosado.
    box(corpo, c.rosa, .34, .16, .34, -.45, -CA / 2 - .04, 0, .06);
    for (const [x, z] of [[-.38, .08], [-.38, -.08], [-.52, .08], [-.52, -.08]]) box(corpo, c.rosa, .04, .08, .04, x, -CA / 2 - .14, z, .015);
    // Pescoço grosso, coleira e sino de cobre.
    box(pescoco, c.pelo, .34, .4, .46, -.05, -.02, 0, .08);
    box(pescoco, 0x7a5638, .1, .44, .5, .02, -.06, 0, .03);
    const sino = grp(pescoco, 'sino', .1, -.32, 0);
    box(sino, 0xb88052, .12, .14, .12, 0, -.05, 0, .04, { metalness: .3, roughness: .45 });
    box(sino, 0x8a5e38, .14, .03, .14, 0, -.12, 0, .01);
    // Cabeça: bloco branco, focinho rosa, narinas, chifres, orelhas e topete.
    box(cabeca, c.pelo, .5, .48, .46, .24, .06, 0, .08);
    box(cabeca, M2, .02, .22, .2, .49, .14, .12, .01);                           // mancha no olho
    box(cabeca, c.rosa, .2, .26, .44, .52, -.08, 0, .07);
    for (const z of [-.1, .1]) box(cabeca, 0x8c5a52, .02, .06, .06, .625, -.04, z, .01);
    const boca = box(cabeca, 0x8c5a52, .02, .03, .2, .625, -.15, 0, .008);
    olho(cabeca, .49, .16, .12); olho(cabeca, .49, .16, -.12);
    for (const z of [-1, 1]) {
      const ch = box(cabeca, c.chifre, .07, .16, .07, .16, .36, z * .19, .025); ch.rotation.x = z * -.4;
      const or = grp(cabeca, 'orelha', .15, .2, z * .25); or.rotation.x = z * -1.1;
      box(or, c.pelo, .1, .2, .06, 0, .1, 0, .025); box(or, c.rosa, .06, .13, .02, .02, .1, z * .02, .01);
    }
    box(cabeca, 0x8a6a52, .16, .1, .2, .32, .31, 0, .04);                        // topete
    // Rabo com tufo.
    box(rabo, c.pelo, .06, .62, .06, -.04, -.3, 0, .02);
    box(rabo, M2, .1, .16, .1, -.05, -.64, 0, .035);
    const orelhas = cabeca.children.filter(x => x.name === 'orelha');
    return {
      acessorios: sino,
      atualizar(t, { acao, e }) {
        const pasta = acao === 'especial' ? e : 0;
        pescoco.rotation.z = -.85 * pasta;
        boca.scale.y = 1 + 2.5 * pasta * Math.max(0, Math.sin(t * 9));
        cabeca.position.y = -.02 * pasta * Math.abs(Math.sin(t * 9));
        sino.rotation.x = .2 * Math.sin(t * 3.1); sino.rotation.z = .15 * Math.sin(t * 2.3);
        orelhas.forEach((or, i) => { or.rotation.z = .2 * Math.max(0, Math.sin(t * 1.7 + i * 2)) ** 8; });
        rabo.rotation.z = -.15 + .1 * Math.sin(t * 1.3);
      },
    };
  });

  // ---------- Cachorro caramelo ----------
  const Cachorro = fabricar('MPProtoCachorroV1', {
    H: .6, corpo: [.84, .4, .4], pata: [.14, .12, .09], pescoco: [.36, .18], rabo: [-.42, .14], fase: 1.1, passo: 9, cabeca: 1.12,
    raboVel: 9, casco: .07,
    cores: { pelo: 0xc98a4b, pata: 0xc98a4b, casco: 0xeccfa3, claro: 0xeccfa3, escuro: 0xa26a37 },
  }, ({ box, grp, corpo, cabeca, pescoco, rabo, olho, c, CA, CW }) => {
    box(corpo, c.claro, .34, .2, CW + .01, .24, -.11, 0, .06);                    // peito claro
    box(corpo, c.escuro, .46, .03, .26, -.08, CA / 2 - .01, 0, .012);              // dorso mais escuro
    box(pescoco, c.pelo, .24, .3, .3, -.02, .02, 0, .07);
    box(pescoco, 0xc8553d, .08, .32, .34, .02, -.02, 0, .025);                    // coleira
    const plaquinha = box(pescoco, 0xe3c07e, .02, .07, .07, .065, -.16, 0, .015, { metalness: .4, roughness: .35 });
    // Cabeça: bloco caramelo, focinho claro, nariz preto, sobrancelhas claras.
    box(cabeca, c.pelo, .38, .36, .38, .14, .12, 0, .08);
    box(cabeca, c.claro, .2, .16, .22, .38, .02, 0, .05);
    box(cabeca, 0x2a211d, .07, .06, .1, .48, .08, 0, .025);
    const lingua = box(cabeca, 0xe07a7a, .1, .02, .08, .44, -.07, 0, .01);
    box(cabeca, 0x6e4a2c, .02, .02, .1, .485, -.04, 0, .006);
    olho(cabeca, .335, .17, .095, 0, .9); olho(cabeca, .335, .17, -.095, 0, .9);
    for (const z of [-1, 1]) box(cabeca, c.claro, .02, .03, .06, .335, .24, z * .1, .01);
    // Orelhas semi-caídas: a base em pé e a ponta dobrando para a frente.
    const orelhas = [];
    for (const z of [-1, 1]) {
      const or = grp(cabeca, 'orelha', .06, .28, z * .15); or.rotation.x = z * -.5;
      box(or, c.escuro, .07, .15, .19, 0, .06, 0, .03);
      box(or, 0xe0a8a0, .02, .1, .11, .035, .05, 0, .01);                         // dentro da orelha
      const ponta = grp(or, 'ponta', 0, .12, 0); ponta.rotation.z = -1.3;
      box(ponta, c.escuro, .07, .11, .15, 0, .05, 0, .03);
      orelhas.push(or);
    }
    // Rabo enrolado para cima.
    const r1 = grp(rabo, 'r1'); r1.rotation.z = .55;
    box(r1, c.pelo, .08, .22, .08, 0, .1, 0, .03);
    const r2 = grp(r1, 'r2', 0, .2, 0); r2.rotation.z = -.9;
    box(r2, c.claro, .08, .14, .08, 0, .06, 0, .03);
    return {
      acessorios: plaquinha,
      atualizar(t, { acao, e, andar }) {
        const feliz = acao === 'especial' ? e : 0;
        rabo.rotation.x = (.25 + .35 * feliz + .2 * andar) * Math.sin(t * (9 + 8 * feliz));
        cabeca.rotation.x += .38 * feliz;                                            // cabeça inclinada, curiosa
        lingua.visible = feliz > .2 || andar > .2;
        lingua.position.y = -.07 - .02 * Math.abs(Math.sin(t * 12));
        orelhas.forEach((or, i) => { or.rotation.z = .25 * feliz + .12 * Math.max(0, Math.sin(t * 2.1 + i)) ** 6; });
        plaquinha.rotation.x = .3 * Math.sin(t * 5);
      },
    };
  });

  // ---------- Capivara com laranja ----------
  const Capivara = fabricar('MPProtoCapivaraV1', {
    H: .56, corpo: [1.08, .56, .56], pata: [.16, .16, .1], pescoco: [.46, .14], rabo: [-.54, .1], fase: 2.2, passo: 6, cabeca: 1.15,
    arredonda: .14, casco: .06,
    cores: { pelo: 0x9a7350, pata: 0x8a6544, casco: 0x4d3a2a, escuro: 0x7d5a3e, claro: 0xb89068 },
  }, ({ box, grp, corpo, cabeca, pescoco, olho, c, CA, CW }) => {
    box(corpo, c.escuro, .74, .03, .34, -.04, CA / 2 - .012, 0, .012);            // lombo mais escuro
    box(corpo, c.claro, .7, .08, .4, .02, -CA / 2 + .02, 0, .03);                // barriga
    box(pescoco, c.pelo, .26, .36, .4, -.02, .0, 0, .1);
    // Cabeça em dois blocos: a testa alta com os olhos na frente e o focinho comprido e quadrado embaixo.
    box(cabeca, c.pelo, .42, .44, .38, .14, .08, 0, .11);
    box(cabeca, 0x8d6747, .26, .28, .34, .43, -.02, 0, .08);
    box(cabeca, 0x4a382b, .05, .1, .24, .56, .06, 0, .04);                        // nariz largo
    for (const z of [-1, 1]) box(cabeca, 0x1e1712, .02, .045, .05, .587, .07, z * .06, .012);
    box(cabeca, 0xa98262, .04, .09, .26, .555, -.09, 0, .03);                     // beiço claro
    const boca = box(cabeca, 0x3a2c22, .02, .02, .14, .577, -.135, 0, .006);
    olho(cabeca, .355, .2, .1, 0, .9); olho(cabeca, .355, .2, -.1, 0, .9);
    for (const z of [-1, 1]) box(cabeca, c.escuro, .08, .09, .09, .0, .33, z * .14, .035);
    // A laranja na cabeça, com folhinha.
    const laranja = grp(cabeca, 'laranja', .14, .3, 0);
    box(laranja, 0xe4a06a, .18, .15, .18, 0, .075, 0, .07);
    box(laranja, 0xc47943, .03, .02, .03, 0, .155, 0, .01);
    const folha = box(laranja, 0x68968a, .09, .02, .05, .04, .17, .01, .01); folha.rotation.z = .4;
    const orelhas = cabeca.children.filter(x => x.position.y > .32 && x.position.y < .34);
    return {
      acessorios: laranja,
      atualizar(t, { acao, e, olhos, pisca }) {
        const calma = acao === 'especial' ? e : 0;
        olhos.forEach(ol => { ol.scale.y = Math.min(pisca, 1 - .82 * calma); });
        boca.scale.z = 1 + .4 * calma * Math.max(0, Math.sin(t * 7));
        cabeca.position.y = -.012 * calma * Math.abs(Math.sin(t * 7));
        laranja.rotation.z = .04 * Math.sin(t * 1.9);
        orelhas.forEach((or, i) => { or.rotation.x = .5 * Math.max(0, Math.sin(t * 2.6 + i * 1.3)) ** 10; });
        pescoco.rotation.z = -.08 * calma;
      },
    };
  });

  return { MPProtoVacaV1: Vaca, MPProtoCachorroV1: Cachorro, MPProtoCapivaraV1: Capivara };
});
