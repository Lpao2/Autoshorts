/* Protótipos de personagens no estilo "cozy em blocos" dos apresentadores (blocos de canto arredondado,
   cabeça grande, olho escuro com brilho, cores quentes e foscas). Um corpo comum com rig simples e três
   figurinos, um para cada canal crítico:
     MPProtoMecanicaAviacaoV1 — Voo por Dentro: macacão, colete refletivo e abafador de ouvido.
     MPProtoEncanadorV1       — Canos e Fluxos: boné, jardineira jeans, barba e chave grifo.
     MPProtoEletricistaV1     — Energia em Giro: capacete, óculos de proteção, cinto de ferramentas e multímetro.
   Pés em y = 0, de frente para +z, ~2,1 de altura.
   atualizar(t, { acao, fala }): acao 'demo' (padrão, passa por todas) | 'repouso' | 'acenar' | 'explicar' |
   'apontar' | 'surpresa'; fala true mexe a boca. Piscar, respirar e o peso trocando de perna são sempre. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['quadril', 'tronco', 'cabeca', 'rosto', 'braco_d', 'braco_e', 'perna_d', 'perna_e', 'acessorios']);
  const acoes = Object.freeze(['repouso', 'acenar', 'explicar', 'apontar', 'surpresa']);
  const DEMO = [['repouso', .8], ['acenar', 2.2], ['explicar', 2.6], ['apontar', 2.2], ['surpresa', 1.8]];
  const DEMO_TOTAL = DEMO.reduce((s, [, d]) => s + d, 0);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const suave = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

  // Bloco de canto arredondado: as quinas viram um pedaço de esfera e a luz escorrega pela borda.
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

  // Pose de cada ação (radianos). R = braço direito do personagem (lado -x), L = esquerdo.
  const ZERO = { Rx: 0, Rz: 0, REx: 0, REz: 0, Lx: 0, Lz: 0, LEx: 0, LEz: 0, cx: 0, cy: 0, cz: 0, inclina: 0, sobrancelha: 0, oh: 0, sorriso: 0 };
  function pose(acao, u, t) {
    const p = { ...ZERO };
    if (acao === 'acenar') {
      const onda = Math.sin(t * 10);
      Object.assign(p, { Rz: -1.95, REz: -.75 + .38 * onda, Lz: .12, cz: .1, cy: -.12, sorriso: 1, sobrancelha: .5 });
    } else if (acao === 'explicar') {
      const w = Math.sin(t * 4.2);
      Object.assign(p, { Rx: -.55 - .12 * w, Rz: -.25, REx: -1.05, Lx: -.5 + .12 * w, Lz: .25, LEx: -1.0,
        cy: .1 * Math.sin(t * 1.7), cx: -.04, sorriso: .5 });
    } else if (acao === 'apontar') {
      Object.assign(p, { Rx: -1.35, Rz: -.55, REx: -.08, Lz: .14, LEx: -.3, cy: -.38, cx: .05, sobrancelha: .3,
        inclina: .04 * Math.sin(t * 2), sorriso: .6 });
    } else if (acao === 'surpresa') {
      const tremor = .03 * Math.sin(t * 30) * (1 - u);
      Object.assign(p, { Rx: -.4, Rz: -.75, REx: -1.3, Lx: -.4, Lz: .75, LEx: -1.3, cx: -.18 + tremor, inclina: -.08,
        sobrancelha: 1, oh: 1 });
    }
    return p;
  }

  function fabricar(nome, cfg, figurino) {
    const defaults = Object.freeze({ acao: 'demo', fala: true });
    function criar({ THREE: T, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
      const g = new T.Group();
      g.name = nome;
      g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
      const mats = [], geos = [], cache = {};
      const M = (cor, o = {}) => {
        const k = cor + JSON.stringify(o);
        if (!cache[k]) { cache[k] = new T.MeshStandardMaterial({ color: cor, roughness: .85, metalness: 0, ...o }); mats.push(cache[k]); }
        return cache[k];
      };
      const grp = (pai, nome, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.name = nome; q.position.set(x, y, z); pai.add(q); return q; };
      const box = (pai, cor, w, h, d, x, y, z, b = .03, o) => {
        const geo = bloco(T, w, h, d, b); geos.push(geo);
        const m = new T.Mesh(geo, typeof cor === 'number' ? M(cor, o) : cor);
        m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
      };
      const c = cfg.cores, L = cfg.largura || 1;

      // Esqueleto.
      const quadril = grp(g, 'quadril', 0, .95, 0);
      const tronco = grp(quadril, 'tronco');
      const pescoco = grp(tronco, 'pescoco', 0, .6, 0);
      const cabeca = grp(pescoco, 'cabeca', 0, .03, 0);
      cabeca.scale.setScalar(cfg.cabeca || 1.1);
      const rosto = grp(cabeca, 'rosto', 0, 0, .252);
      const lado = {};
      for (const [s, k] of [[-1, 'd'], [1, 'e']]) {
        const ombro = grp(tronco, 'ombro_' + k, s * (.39 * L), .5, 0);
        const cotovelo = grp(ombro, 'cotovelo_' + k, 0, -.31, 0);
        const mao = grp(cotovelo, 'mao_' + k, 0, -.3, 0);
        const perna = grp(quadril, 'perna_' + k, s * .155, 0, 0);
        lado[k] = { ombro, cotovelo, mao, perna, s };
      }

      // Tronco, pernas e botas.
      box(tronco, c.roupa, .64 * L, .62, .38 * (cfg.barriga || 1), 0, .3, 0, .05);
      for (const k of ['d', 'e']) {
        const { perna, s } = lado[k];
        box(perna, c.calca, .27, .74, .3, 0, -.4, 0, .045);
        box(perna, c.calcaBarra || c.calca, .3, .1, .32, 0, -.72, 0, .03);
        box(perna, c.bota, .3, .19, .4, 0, -.84, .05, .05);
        box(perna, c.sola || 0x2c2a28, .32, .055, .42, 0, -.93, .055, .015);
        void s;
      }

      // Braços: manga, antebraço (manga ou pele), punho e mão.
      for (const k of ['d', 'e']) {
        const { ombro, cotovelo, mao } = lado[k];
        box(ombro, c.manga || c.roupa, .2, .36, .22, 0, -.14, 0, .04);
        box(cotovelo, cfg.mangaCurta ? c.pele : (c.manga || c.roupa), .18, .3, .2, 0, -.13, 0, .035);
        if (!cfg.mangaCurta) box(cotovelo, c.punho || c.roupa, .2, .07, .22, 0, -.27, 0, .02);
        box(mao, c.pele, .17, .2, .1, 0, -.09, .01, .035);                     // mão aberta (luva de bloco)
        box(mao, c.pele, .055, .1, .07, (k === 'd' ? 1 : -1) * .1, -.05, .035, .02); // polegar
        if (k === 'd') { lado.d.indicador = box(mao, c.pele, .055, .13, .06, -.04, -.22, .02, .02); lado.d.indicador.visible = false; }
      }

      // Cabeça: bloco grande, orelhas e rosto.
      box(cabeca, c.pele, .58, .54, .5, 0, .29, 0, .06);
      box(pescoco, c.pele, .2, .08, .18, 0, .0, 0, .02);
      for (const s of [-1, 1]) box(cabeca, c.peleSombra, .07, .13, .11, s * .3, .27, -.01, .02);
      const olhos = [];
      for (const s of [-1, 1]) {
        const o = grp(rosto, 'olho', s * .125, .31, 0);
        box(o, 0x2a211d, .1, .13, .03, 0, 0, 0, .014);
        box(o, 0xffffff, .035, .035, .02, .02, .03, .014, .006, { emissive: 0xffffff, emissiveIntensity: .3 });
        if (cfg.cilios) { const l = box(o, 0x2a211d, .05, .025, .02, s * .06, .055, .006, .006); l.rotation.z = s * -.5; }
        olhos.push(o);
      }
      const sobr = [];
      for (const s of [-1, 1]) sobr.push(box(rosto, c.cabelo, .13, .036, .03, s * .125, .41, .004, .01));
      box(rosto, c.peleSombra, .075, .07, .06, 0, .22, .02, .02);                    // nariz
      for (const s of [-1, 1]) box(rosto, 0xe0897a, .075, .038, .02, s * .2, .175, -.004, .01, { transparent: true, opacity: .55 }); // bochecha
      const boca = grp(rosto, 'boca', 0, .115, .002);
      const sorriso = grp(boca, 'sorriso');
      box(sorriso, 0x5b2f28, .1, .022, .02, 0, -.012, 0, .008);
      for (const s of [-1, 1]) { const m = box(sorriso, 0x5b2f28, .05, .022, .02, s * .065, 0, 0, .008); m.rotation.z = s * .45; }
      const aberta = box(boca, 0x4a2420, .11, .08, .02, 0, -.02, .002, .02);
      box(aberta, 0xd98b84, .07, .025, .01, 0, -.022, .006, .006);                  // língua

      const extra = figurino({ T, box, grp, M, quadril, tronco, cabeca, rosto, lado, c, L }) || {};

      function atualizar(t, controles = {}) {
        const o = { ...defaults, ...controles };
        let acao = o.acao, u = 0, e = 1;
        if (acao === 'demo') {
          let r = t % DEMO_TOTAL;
          for (const [a, d] of DEMO) { if (r < d) { acao = a; u = r / d; e = suave(r / .4) * suave((d - r) / .4); break; } r -= d; }
        }
        const alvo = pose(acao, u, t), p = {};
        for (const k in ZERO) p[k] = ZERO[k] + (alvo[k] - ZERO[k]) * e;
        // Respiração, peso e balanço parado.
        const resp = Math.sin(t * 2.1);
        tronco.scale.y = 1 + .012 * resp; tronco.position.y = .004 * resp;
        quadril.rotation.z = .02 * Math.sin(t * .8); quadril.position.y = .95 - .006 * Math.abs(Math.sin(t * .8));
        tronco.rotation.x = p.inclina; tronco.rotation.z = -.015 * Math.sin(t * .8);
        lado.d.perna.rotation.z = -quadril.rotation.z; lado.e.perna.rotation.z = -quadril.rotation.z;
        cabeca.rotation.set(p.cx + .02 * Math.sin(t * 1.3), p.cy + .05 * Math.sin(t * .7), p.cz + .02 * Math.sin(t * .9));
        const R = lado.d, Le = lado.e;
        R.ombro.rotation.set(p.Rx + .03 * resp, 0, -.07 + p.Rz); R.cotovelo.rotation.set(p.REx - .1, 0, p.REz);
        Le.ombro.rotation.set(p.Lx + .03 * resp, 0, .07 + p.Lz); Le.cotovelo.rotation.set(p.LEx - .1, 0, p.LEz);
        R.mao.rotation.y = acao === 'acenar' ? -1.2 * e : acao === 'explicar' ? -.7 * e : 0;
        Le.mao.rotation.y = acao === 'explicar' ? .7 * e : 0;
        R.indicador.visible = acao === 'apontar' && e > .3;
        // Rosto: piscar, sobrancelha, boca falando ou de susto.
        const ciclo = (t + cfg.fase) % 3.4, pisca = ciclo > 1.6 && ciclo < 1.73 ? .12 : 1;
        olhos.forEach(ol => { ol.scale.y = pisca * (1 + .12 * p.oh); });
        sobr.forEach(sb => { sb.position.y = .41 + .03 * p.sobrancelha; });
        const fala = o.fala && acao !== 'surpresa' ? clamp(.5 + .5 * Math.sin(t * 15) * (.6 + .4 * Math.sin(t * 3.3)), 0, 1) : 0;
        const abre = Math.max(fala * .9, p.oh);
        aberta.visible = abre > .08; aberta.scale.set(p.oh > .5 ? .8 : 1, .3 + abre, 1);
        sorriso.visible = !aberta.visible; sorriso.scale.y = 1 + p.sorriso * .5;
        if (extra.atualizar) extra.atualizar(t, p, acao, e);
      }
      atualizar(0);
      const grupos = { quadril, tronco, cabeca, rosto, braco_d: lado.d.ombro, braco_e: lado.e.ombro,
        perna_d: lado.d.perna, perna_e: lado.e.perna, acessorios: extra.acessorios || tronco };
      return { g, grupo: g, partes: grupos, acoes, atualizar, descartar() { mats.forEach(m => m.dispose()); geos.forEach(q => q.dispose()); } };
    }
    return Object.freeze({ partes, acoes, defaults, criar });
  }

  // ---------- Mecânica de aviação ----------
  const MecanicaAviacao = fabricar('MPProtoMecanicaAviacaoV1', {
    fase: .3, cilios: true,
    cores: { pele: 0x9c6644, peleSombra: 0x80513a, cabelo: 0x2b211d, roupa: 0x3d5b6b, manga: 0x3d5b6b, calca: 0x3d5b6b,
      punho: 0x2f4754, calcaBarra: 0x2f4754, bota: 0x3a3330 },
  }, ({ box, grp, tronco, cabeca, c }) => {
    // Cabelo preso: topo, nuca e rabo de cavalo que balança.
    box(cabeca, c.cabelo, .62, .14, .54, 0, .54, -.01, .05);
    box(cabeca, 0x3b2c25, .46, .08, .4, .02, .63, -.03, .04);                      // degrau de cima
    box(cabeca, c.cabelo, .62, .36, .14, 0, .37, -.2, .04);
    for (const s of [-1, 1]) box(cabeca, c.cabelo, .1, .3, .3, s * .28, .38, .06, .03);  // mechas do lado
    box(cabeca, c.cabelo, .26, .12, .07, -.14, .46, .25, .03);                     // franja de lado
    box(cabeca, 0x3b2c25, .16, .08, .07, .06, .49, .25, .025);
    const rabo = grp(cabeca, 'rabo', 0, .5, -.27);
    box(rabo, c.cabelo, .1, .08, .1, 0, 0, 0, .025);
    box(rabo, c.cabelo, .15, .3, .13, 0, -.16, -.04, .05);
    // Abafador de ouvido laranja com arco.
    box(cabeca, 0x2f3d3b, .07, .08, .1, -.31, .5, 0, .02); box(cabeca, 0x2f3d3b, .07, .08, .1, .31, .5, 0, .02);
    box(cabeca, 0x2f3d3b, .66, .07, .1, 0, .62, 0, .03);
    for (const s of [-1, 1]) { box(cabeca, 0xe4a06a, .1, .2, .19, s * .33, .27, 0, .04); box(cabeca, 0x2f3d3b, .02, .13, .12, s * .385, .27, 0, .01); }
    // Macacão: gola, zíper, bolsos; colete amarelo com faixas refletivas por cima.
    for (const s of [-1, 1]) { const gola = box(tronco, 0x2f4754, .2, .07, .12, s * .1, .6, .16, .02); gola.rotation.z = s * .35; }
    for (const s of [-1, 1]) {
      box(tronco, 0xe3c07e, .2, .5, .04, s * .21, .32, .2, .02);
      box(tronco, 0xf1f2ea, .2, .05, .05, s * .21, .38, .205, .01, { emissive: 0xf1f2ea, emissiveIntensity: .15 });
      box(tronco, 0xf1f2ea, .2, .05, .05, s * .21, .22, .205, .01, { emissive: 0xf1f2ea, emissiveIntensity: .15 });
    }
    box(tronco, 0xe3c07e, .6, .5, .04, 0, .32, -.2, .02);
    box(tronco, 0xf1f2ea, .6, .05, .05, 0, .3, -.205, .01);
    box(tronco, 0x9badae, .025, .5, .03, 0, .3, .2, .008);                        // zíper
    box(tronco, 0xd9e5d8, .12, .06, .03, .2, .47, .225, .01);                     // crachá
    box(tronco, 0x2f4754, .66, .07, .4, 0, .03, 0, .02);                          // cintura
    return { atualizar(t) { rabo.rotation.x = .12 + .08 * Math.sin(t * 2.3); rabo.rotation.z = .1 * Math.sin(t * 1.6); } };
  });

  // ---------- Encanador ----------
  const Encanador = fabricar('MPProtoEncanadorV1', {
    fase: 1.6, largura: 1.08, barriga: 1.12, mangaCurta: true,
    cores: { pele: 0xd09a74, peleSombra: 0xb07c5b, cabelo: 0x5a3a28, roupa: 0xe6dcc4, manga: 0xe6dcc4, calca: 0x4c6a86,
      calcaBarra: 0x3c5670, bota: 0x6a4a34 },
  }, ({ box, grp, tronco, cabeca, rosto, lado, c }) => {
    // Boné sálvia com aba, cabelo curto aparecendo e barba cheia.
    box(cabeca, 0x68968a, .62, .17, .54, 0, .6, -.01, .06);
    box(cabeca, 0x557d72, .5, .04, .22, 0, .54, .32, .02);
    box(cabeca, 0xd9e5d8, .14, .08, .02, 0, .62, .265, .01);                      // logo da gota
    box(cabeca, 0x64add1, .05, .06, .02, 0, .62, .275, .01);
    for (const s of [-1, 1]) box(cabeca, c.cabelo, .08, .2, .36, s * .28, .42, -.04, .03);
    box(cabeca, c.cabelo, .6, .2, .1, 0, .45, -.22, .04);
    box(rosto, c.cabelo, .5, .14, .06, 0, .06, .0, .04);                          // barba (queixo)
    for (const s of [-1, 1]) box(rosto, c.cabelo, .08, .24, .08, s * .25, .13, -.04, .03);
    box(rosto, c.cabelo, .2, .045, .04, 0, .155, .01, .015);                      // bigode
    // Jardineira jeans: peito, alças, botões de latão, bolso com lápis.
    box(tronco, c.calca, .5, .34, .06, 0, .2, .2, .03);
    for (const s of [-1, 1]) {
      box(tronco, c.calca, .1, .4, .44, s * .22, .42, 0, .02);
      box(tronco, 0xe3c07e, .045, .045, .03, s * .19, .36, .235, .01);
    }
    box(tronco, 0x3c5670, .18, .12, .03, .08, .22, .235, .015);
    box(tronco, 0xe3c07e, .03, .14, .03, .14, .3, .245, .01);
    box(tronco, c.calca, .72, .3, .45, 0, .08, 0, .04);                           // cintura da jardineira
    // Chave grifo na mão esquerda.
    const chave = grp(lado.e.mao, 'chave_grifo', 0, -.08, .07);
    box(chave, 0xc8553d, .06, .5, .07, 0, -.18, 0, .02);
    box(chave, 0x9badae, .08, .14, .1, 0, -.48, 0, .02, { metalness: .35, roughness: .4 });
    box(chave, 0x9badae, .16, .05, .1, .05, -.56, 0, .015, { metalness: .35, roughness: .4 });
    box(chave, 0x9badae, .16, .05, .1, .05, -.44, 0, .015, { metalness: .35, roughness: .4 });
    chave.rotation.x = -.2;
    return { acessorios: chave };
  });

  // ---------- Eletricista ----------
  const Eletricista = fabricar('MPProtoEletricistaV1', {
    fase: 2.4,
    cores: { pele: 0x6e4632, peleSombra: 0x58382a, cabelo: 0x1e1814, roupa: 0x68968a, manga: 0x68968a, calca: 0x394f4d,
      punho: 0x557d72, calcaBarra: 0x2f403e, bota: 0x4a3a2c },
  }, ({ T, box, grp, M, tronco, cabeca, rosto, lado, c }) => {
    // Cabelo crespo em blocos saindo do capacete.
    const cachos = [[-.3, .38, -.1], [.3, .38, -.1], [-.29, .3, -.2], [.29, .3, -.2], [-.18, .34, -.27], [0, .34, -.29],
      [.18, .34, -.27], [-.31, .44, .05], [.31, .44, .05], [-.1, .26, -.28], [.1, .26, -.28]];
    for (const [x, y, z] of cachos) box(cabeca, c.cabelo, .14, .14, .14, x, y, z, .05);
    // Capacete amarelo: casco, aba, nervura.
    box(cabeca, 0xe8b84a, .64, .34, .6, 0, .64, -.01, .16);                        // casco redondo
    box(cabeca, 0xd09c33, .67, .04, .63, 0, .49, -.01, .02);
    box(cabeca, 0xd09c33, .1, .06, .5, 0, .8, -.01, .03);                          // nervura
    box(cabeca, 0xd09c33, .5, .045, .14, 0, .5, .33, .02);                         // pala da frente
    box(cabeca, 0xf1f2ea, .12, .1, .02, 0, .64, .3, .02);                          // raio no capacete
    box(cabeca, 0xe8b84a, .04, .07, .03, 0, .64, .312, .01);
    // Óculos de proteção: armação escura e lente azulada transparente.
    box(rosto, 0x2f3d3b, .5, .04, .03, 0, .38, .02, .01);
    for (const s of [-1, 1]) box(rosto, 0x75b9e1, .2, .15, .02, s * .125, .31, .03, .02, { transparent: true, opacity: .35, roughness: .2 });
    // Faixas refletivas na camisa e nas mangas, bolso com caneta de teste.
    box(tronco, 0xf1f2ea, .66, .05, .4, 0, .2, 0, .01, { emissive: 0xf1f2ea, emissiveIntensity: .12 });
    for (const s of [-1, 1]) box(tronco, 0xf1f2ea, .05, .4, .03, s * .14, .4, .2, .01, { emissive: 0xf1f2ea, emissiveIntensity: .12 });
    for (const k of ['d', 'e']) box(lado[k].cotovelo, 0xf1f2ea, .2, .045, .22, 0, -.2, 0, .01);
    box(tronco, 0x557d72, .16, .14, .03, -.17, .3, .2, .015);
    box(tronco, 0xc8553d, .03, .14, .03, -.13, .38, .21, .01);
    // Cinto de ferramentas com bolsas e alicate.
    box(tronco, 0x7a5638, .7, .08, .42, 0, .02, 0, .02);
    box(tronco, 0xb88052, .07, .06, .03, 0, .02, .215, .01);
    for (const s of [-1, 1]) box(tronco, 0x8a6544, .16, .2, .14, s * .3, -.06, .12, .03);
    box(tronco, 0xc8553d, .035, .14, .035, .32, .08, .14, .01);
    box(tronco, 0xc8553d, .035, .14, .035, .27, .08, .14, .01);
    // Multímetro na mão esquerda: corpo amarelo, visor que pisca e as pontas de prova.
    const multi = grp(lado.e.mao, 'multimetro', 0, -.1, .1);
    box(multi, 0xe3c07e, .2, .28, .07, 0, -.06, 0, .03);
    const visor = box(multi, 0x8fd18a, .14, .07, .02, 0, .01, .035, .01, { emissive: 0x8fd18a, emissiveIntensity: .6 });
    box(multi, 0x2f3d3b, .07, .07, .02, 0, -.1, .035, .03);
    const fio = (cor, x) => {
      const curva = new T.CatmullRomCurve3([new T.Vector3(x, -.2, .02), new T.Vector3(x * 2, -.35, .06), new T.Vector3(x * 3, -.42, .02)]);
      const m = new T.Mesh(new T.TubeGeometry(curva, 10, .012, 6), M(cor));
      m.castShadow = true; multi.add(m);
    };
    fio(0xc8553d, .04); fio(0x2f3d3b, -.04);
    multi.rotation.x = -.35;
    return { acessorios: multi, atualizar(t) { visor.material.emissiveIntensity = .45 + .25 * (Math.sin(t * 6) > 0 ? 1 : 0); } };
  });

  return {
    MPProtoMecanicaAviacaoV1: MecanicaAviacao,
    MPProtoEncanadorV1: Encanador,
    MPProtoEletricistaV1: Eletricista,
  };
});
