(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF18BancadaPrototiposV1 && root.MPF18BancadaPrototiposV1 !== api) throw Error('namespace ocupado'); root.MPF18BancadaPrototiposV1 = api; }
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


  // Junta muitas caixas simples numa malha só (tijolo, tábua, rejunte, nervura, furo): muito detalhe, pouca malha.
  function juntar(T, pecas) {
    const pos = [], nor = [];
    for (const [w, h, d, x, y, z, ry = 0] of pecas) {
      const g = new T.BoxGeometry(w, h, d).toNonIndexed();
      if (ry) g.rotateY(ry);
      g.translate(x, y, z);
      const a = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
      g.dispose();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    geo.computeBoundingSphere();
    return geo;
  }

  // Casca do interior com identidade própria: piso, paredes, teto, aberturas, vista lá fora e luz, cada um por
  // estilo. O teto é um plano visível só por dentro (a câmera alta enxerga por cima). Paredes e teto não fazem
  // sombra. Devolve { anima }: funções de t que o atualizar chama.
  function casca(O, T, E) {
    const { grupos: G, box, cil, pronto, grp } = O;
    const lote = (pai, cor, pecas, o = {}, sombra = false) => pecas.length ? pronto(pai, juntar(T, pecas), cor, o, sombra) : null;
    const fundo = E.fundo, L = E.largura || 10.5, H = E.altura || 7.3, frente = 2.8, prof = frente - fundo, zc = (fundo + frente) / 2;
    const anima = [];

    // ---------- Piso ----------
    const pz = E.piso;
    pronto(G.chao, new T.PlaneGeometry(76, 76).rotateX(-Math.PI / 2), pz.base, { roughness: pz.rough ?? .88 }, false);
    O.anelPalco(E.anel);
    const p1 = [], p2 = [], linhas = [];
    const grade = (passo, cor, w = .022) => {
      for (let x = -L; x <= L + 1e-6; x += passo) linhas.push([w, .006, prof, x, .004, zc]);
      for (let z = fundo; z <= frente + 1e-6; z += passo) linhas.push([2 * L, .006, w, 0, .004, z]);
    };
    if (pz.tipo === 'tabua') {
      const w = .38; let k = 0;
      for (let x = -L; x < L - 1e-6; x += w, k++) {
        const corte = fundo + 1.1 + ((k * 7) % 5) * 1.05;
        (k % 2 ? p2 : p1).push([w - .022, .008, corte - fundo - .02, x + w / 2, .004, (fundo + corte) / 2]);
        (k % 2 ? p1 : p2).push([w - .022, .008, frente - corte - .02, x + w / 2, .004, (corte + frente) / 2]);
      }
    } else if (pz.tipo === 'marmore') {
      const s = 1.5;
      for (let i = 0; i < Math.ceil(2 * L / s); i++) for (let j = 0; j < Math.ceil(prof / s); j++)
        if ((i + j) % 2) p1.push([s - .03, .008, s - .03, -L + s * (i + .5), .004, fundo + s * (j + .5)]);
    } else if (pz.tipo === 'borracha') {
      for (const z of pz.faixas || []) p1.push([2 * L, .008, .09, 0, .004, z]);
      for (const z of pz.faixas2 || []) p2.push([2 * L, .008, .09, 0, .004, z]);
    }
    if (pz.grade) grade(pz.grade, pz.rejunte);
    lote(G.chao, pz.c1 ?? pz.base, p1);
    lote(G.chao, pz.c2 ?? pz.base, p2);
    lote(G.chao, pz.rejunte ?? 0x9aa39c, linhas);
    for (const [x, z, r] of pz.manchas || []) {                         // manchas de óleo
      const m = cil(G.chao, 0x5b5f58, r, r, .004, x, .006, z, 18, { transparent: true, opacity: .32, depthWrite: false }, false);
      m.scale.z = .65;
    }

    // ---------- Paredes (fundo com aberturas, laterais) ----------
    const P = E.parede, ab = E.aberturas || [];
    const xs = [...new Set([-L, L, ...ab.flatMap(a => [a.x - a.w / 2, a.x + a.w / 2])])].sort((a, b) => a - b);
    const trechos = [];                                                  // retângulos de parede do fundo
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1], xm = (x0 + x1) / 2;
      const buracos = ab.filter(a => Math.abs(xm - a.x) < a.w / 2).map(a => [a.y0, a.y1]).sort((a, b) => a[0] - b[0]);
      let y = 0;
      for (const [y0, y1] of buracos) { if (y0 > y + 1e-6) trechos.push([x0, x1, y, y0]); y = Math.max(y, y1); }
      if (H > y + 1e-6) trechos.push([x0, x1, y, H]);
    }
    for (const [x0, x1, y0, y1] of trechos) box(G.estrutura, P.cor, x1 - x0, y1 - y0, .24, (x0 + x1) / 2, (y0 + y1) / 2, fundo, .02, {}, false);
    for (const s of [-1, 1]) box(G.estrutura, P.cor, .24, H, prof, s * L, H / 2, zc, .02, {}, false);
    // Faces internas: z da face do fundo e x das laterais.
    const zf = fundo + .12, xl = L - .12;
    // Detalhes de superfície em dois tons, uma malha por parede (fundo, esquerda, direita).
    const faces = ['fundo', -1, 1], sup = { fundo: [], '-1': [], '1': [] }, sup2 = { fundo: [], '-1': [], '1': [] };
    const naParede = (fn) => {                                           // chama fn(x0,x1,y0,y1,face) por trecho
      for (const [x0, x1, y0, y1] of trechos) fn(x0, x1, y0, y1, 'fundo');
      for (const s of [-1, 1]) fn(fundo, frente, 0, H, s);
    };
    const peca = (face, a, y, w, h, d = .03) => {                        // a = posição ao longo da parede
      return face === 'fundo' ? [w, h, d, a, y, zf + d / 2] : [d, h, w, face * (xl - d / 2), y, a];
    };
    if (P.tipo === 'tijolo') {
      for (const [x0, x1, y0, y1] of trechos) {
        let r = 0;
        for (let y = y0 + .02; y + .2 <= y1; y += .25, r++) {
          for (let x = x0 + (r % 2 ? .27 : .02); x + .5 <= x1; x += .54)
            (((r * 3 + Math.round(x * 7)) % 5) ? sup : sup2).fundo.push([.5, .2, .035, x + .25, y + .1, zf + .017]);
        }
      }
    } else if (P.tipo === 'listrado' || P.tipo === 'papel') {
      const passo = P.tipo === 'listrado' ? .42 : .9, larg = P.tipo === 'listrado' ? .16 : .05;
      naParede((x0, x1, y0, y1, face) => {
        const ya = Math.max(y0, P.lambri || 0), yb = y1;
        if (yb <= ya) return;
        for (let a = x0 + passo / 2; a < x1; a += passo) sup[face].push(peca(face, a, (ya + yb) / 2, larg, yb - ya, .012));
      });
    } else if (P.tipo === 'azulejo') {
      const topo = P.ate || H, s = .3;
      naParede((x0, x1, y0, y1, face) => {
        const yb = Math.min(y1, topo);
        for (let y = y0; y <= yb + 1e-6; y += s) if (y > y0) sup[face].push(peca(face, (x0 + x1) / 2, y, x1 - x0, .018, .01));
        for (let a = x0; a <= x1 + 1e-6; a += s) if (yb > y0) sup[face].push(peca(face, a, (y0 + yb) / 2, .018, yb - y0, .01));
      });
    } else if (P.tipo === 'chapa') {
      naParede((x0, x1, y0, y1, face) => {
        for (let a = x0 + .15; a < x1; a += .32) sup[face].push(peca(face, a, (y0 + y1) / 2, .09, y1 - y0, .06));
      });
    }
    if (P.lambri) {                                                     // lambri de madeira até P.lambri
      naParede((x0, x1, y0, y1, face) => {
        if (y0 > 0) return;
        const h = Math.min(P.lambri, y1);
        sup2[face].push(peca(face, (x0 + x1) / 2, h / 2, x1 - x0, h, .04));
        for (let a = x0 + .11; a < x1; a += .22) sup[face].push(peca(face, a, h / 2, .03, h - .06, .055));
        sup[face].push(peca(face, (x0 + x1) / 2, h + .03, x1 - x0, .07, .08));
      });
    }
    for (const f of faces) {
      lote(G.estrutura, P.detalhe ?? P.cor, sup[f]);
      lote(G.estrutura, P.detalhe2 ?? P.detalhe ?? P.cor, sup2[f]);
    }
    if (P.rodape) {
      const rp = { fundo: [], '-1': [], '1': [] };
      naParede((x0, x1, y0, y1, face) => { if (y0 <= 0) rp[face].push(peca(face, (x0 + x1) / 2, .09, x1 - x0, .18, .05)); });
      for (const f of faces) lote(G.estrutura, P.rodape, rp[f]);
    }

    // ---------- Aberturas: janelas e portões, com o que se vê lá fora ----------
    for (const a of ab) {
      const fr = [], w = a.w, h = a.y1 - a.y0, yc = (a.y0 + a.y1) / 2, e = a.moldura === undefined ? .1 : .12;
      if (a.tipo === 'janela') {
        fr.push([w + .1, e, .2, a.x, a.y0, fundo + .05], [w + .1, e, .2, a.x, a.y1, fundo + .05]);
        fr.push([e, h, .2, a.x - w / 2, yc, fundo + .05], [e, h, .2, a.x + w / 2, yc, fundo + .05]);
        for (let k = 1; k < (a.folhas || 2); k++) fr.push([.06, h, .14, a.x - w / 2 + k * w / (a.folhas || 2), yc, fundo + .05]);
        if (a.travessa) fr.push([w, .06, .14, a.x, a.y0 + h * a.travessa, fundo + .05]);
        fr.push([w + .3, .08, .34, a.x, a.y0 - .02, fundo + .16]);       // peitoril
        lote(G.estrutura, a.moldura ?? 0xf1f2ea, fr, {}, false);
        if (a.noite) {
          box(G.estrutura, 0x1f3147, w, h, .03, a.x, yc, fundo - .02, .005, { emissive: 0x1a2b44, emissiveIntensity: .5 }, false);
          const luzes = [];
          for (let k = 0; k < 18; k++) {                                // luzes da cidade atrás do vidro
            const lx = a.x - w / 2 + .15 + ((k * 37) % 17) / 17 * (w - .3), ly = a.y0 + .12 + ((k * 23) % 11) / 11 * h * .55;
            luzes.push([.07, .07, .01, lx, ly, fundo - .002]);
          }
          lote(G.estrutura, 0xffd98a, luzes, { emissive: 0xffd08a, emissiveIntensity: 1 }, false);
          box(G.estrutura, 0x2c3e55, w, h * .28, .02, a.x, a.y0 + h * .14, fundo - .001, .004, { emissive: 0x152238, emissiveIntensity: .4 }, false);
        } else {
          box(G.estrutura, 0xcfe6ef, w, h, .03, a.x, yc, fundo + .02, .005, { transparent: true, opacity: .22, depthWrite: false, roughness: .1 }, false);
        }
      } else if (a.tipo === 'portao') {
        fr.push([w + .4, .3, .3, a.x, a.y1 + .15, fundo + .05]);
        for (const s of [-1, 1]) fr.push([.22, h, .3, a.x + s * (w / 2 + .1), yc, fundo + .05]);
        lote(G.estrutura, a.moldura ?? 0x9badae, fr, {}, false);
      }
    }
    if (E.vista === 'quintal') {                                         // quintal atrás da parede, de dia
      box(G.fundo, 0x9cb87a, 2 * L + 8, .04, 16, 0, .02, fundo - 8.2, .01, {}, false);
      for (let x = -L - 3; x <= L + 3; x += .5) box(G.fundo, 0xd9c9a8, .08, .9, .08, x, .45, fundo - 3, .01, {}, false);
      box(G.fundo, 0xd9c9a8, 2 * L + 6, .07, .06, 0, .78, fundo - 3, .01, {}, false);
      for (const [x, z, s] of [[-5.5, -6, 1.5], [4.8, -7.5, 1.8], [0, -12, 2.2], [-9, -11, 2]]) O.arvore(G.fundo, x, fundo + z, s);
    } else if (E.vista === 'rua') {                                      // rua do lado de fora do portão
      box(G.fundo, 0x6f7470, 2 * L + 16, .04, 9, 0, .02, fundo - 4.8, .01, {}, false);
      for (let x = -L; x <= L; x += 2.4) box(G.fundo, 0xf1f2ea, 1.2, .045, .14, x, .025, fundo - 4.8, .01, {}, false);
      box(G.fundo, 0xc9c8bb, 2 * L + 16, .18, 2.2, 0, .09, fundo - 10.4, .02, {}, false);
      const predios = [[-8, 5.5, 0xd9c7a8], [-3.2, 7, 0xc9d3c8], [1.8, 4.6, 0xe3c9a6], [6.4, 6.2, 0xbfd0cc], [11, 5, 0xd6c4b0]];
      for (const [x, h, cor] of predios) {
        box(G.fundo, cor, 4.2, h, 3, x, h / 2, fundo - 13, .08, {}, false);
        for (let k = 0; k < 3; k++) for (let j = 0; j < Math.floor(h / 1.6); j++)
          box(G.fundo, 0xbfe0ef, .7, .8, .05, x - 1.2 + k * 1.2, 1.2 + j * 1.6, fundo - 11.48, .02, {}, false);
      }
      const poste = grp(G.fundo, 'poste', 3.2, 0, fundo - 9.4);
      box(poste, 0x5f6b68, .12, 4.4, .12, 0, 2.2, 0, .02, {}, false);
      box(poste, 0xffe7b0, .5, .16, .3, .25, 4.35, 0, .05, { emissive: 0xffe0a0, emissiveIntensity: .6 }, false);
      const carro = grp(G.movimento, 'carro_passando', 0, 0, fundo - 5.8);
      box(carro, 0xc8553d, 2.2, .55, 1.05, 0, .5, 0, .18);
      box(carro, 0xd98a76, 1.2, .45, .95, -.1, .95, 0, .15);
      box(carro, 0xbfe0ef, 1.1, .3, .97, -.1, .98, 0, .1, { roughness: .2 });
      for (const x of [-.7, .7]) for (const z of [-.5, .5]) cil(carro, 0x2f3d3b, .2, .2, .14, x, .22, z, 14).rotation.x = Math.PI / 2;
      anima.push(t => { const u = ((t / 16) % 1 + 1) % 1; carro.position.x = -L - 8 + u * (2 * L + 16); });
    }

    // ---------- Teto (visível só por dentro) ----------
    const tt = E.teto;
    // O teto virado para baixo só pegaria a luz verde do chão do kit: ele tem brilho próprio da sua cor.
    const teto = pronto(G.estrutura, new T.PlaneGeometry(2 * L, prof).rotateX(Math.PI / 2), tt.cor,
      { side: T.FrontSide, emissive: tt.cor, emissiveIntensity: tt.brilho ?? .45 }, false);
    teto.position.set(0, H - .01, zc);
    const tp = [], tl = [];
    if (tt.tipo === 'forro') {                                           // forro de tábua com vigas
      for (let x = -L + .2; x < L; x += .3) tp.push([.02, .015, prof, x, H - .02, zc]);
      for (let z = fundo + 1; z < frente; z += 2) tl.push([2 * L, .26, .2, 0, H - .14, z]);
    } else if (tt.tipo === 'acustico') {                                 // placas acústicas com perfil metálico
      for (let x = -L; x <= L; x += 1.25) tp.push([.035, .03, prof, x, H - .025, zc]);
      for (let z = fundo; z <= frente; z += 1.25) tp.push([2 * L, .03, .035, 0, H - .025, z]);
    } else if (tt.tipo === 'dutos') {                                    // teto baixo com dutos de ar
      for (const x of tt.dutos || [-3.5, 3.5]) {
        cil(G.estrutura, 0xc9d3d6, .34, .34, prof, x, H - .55, zc, 18, { metalness: .3, roughness: .45 }, false).rotation.x = Math.PI / 2;
        for (let z = fundo + 1; z < frente; z += 2.6) tl.push([.05, .4, .05, x, H - .2, z]);
      }
    }
    lote(G.estrutura, tt.detalhe ?? 0xb9c4c2, tp);
    lote(G.estrutura, tt.viga ?? tt.detalhe ?? 0xb9c4c2, tl);
    const lum = [];
    for (const [x, z] of tt.paineis || []) lum.push([1.1, .04, 1.1, x, H - .03, z]);
    for (const [x, z] of tt.tubos || []) lum.push([.16, .08, 2.2, x, H - .06, z]);
    lote(G.luzes, tt.luz ?? 0xf3f6ee, lum, { emissive: tt.luz ?? 0xf3f6ee, emissiveIntensity: .7 });
    for (const pd of E.pendentes || []) {                                // luminárias pendentes de luz quente
      const q = grp(G.luzes, 'pendente', pd.x, H, pd.z);
      box(q, 0x2f3d3b, .03, pd.cabo, .03, 0, -pd.cabo / 2, 0, .01, {}, false);
      const c = pronto(q, new T.ConeGeometry(.42, .36, 18, 1, true), pd.cupula ?? 0xb88052, { side: T.DoubleSide }, false);
      c.position.y = -pd.cabo - .1;
      cil(q, pd.luz ?? 0xffe2a8, .16, .16, .1, 0, -pd.cabo - .24, 0, 14, { emissive: pd.luz ?? 0xffe2a8, emissiveIntensity: 1.3 }, false);
      anima.push(t => { q.rotation.z = .025 * Math.sin(t * .8 + pd.x); });
    }
    for (const lz of (E.luzes || []).slice(0, 2)) {                     // no máximo duas luzes pontuais
      const l = new T.PointLight(lz.cor, lz.forca ?? 10, lz.alcance ?? 16, 1.4);
      l.position.set(...lz.pos); G.luzes.add(l);
    }
    return { anima };
  }

  function criar(op = {}) {
    const T = op.THREE;
    const O = oficina(T, 'MPF18BancadaPrototiposV1', op);
    const { grupos: G, box, cil, grp, tubo, pronto } = O;

    const fase = (t, duracao) => ((t % duracao) + duracao) % duracao / duracao;
    function aro(pai, cor, r, esp, x, y, z, sombra = true, arco = Math.PI * 2) {
      const m = pronto(pai, new T.TorusGeometry(r, esp, 8, 24, arco), cor, {}, sombra);
      m.position.set(x,y,z);
      return m;
    }
    function ceuBaixo(altura, z, largura, cor) {
      const m = pronto(G.fundo, new T.SphereGeometry(1,24,9,0,Math.PI*2,0,Math.PI/2),cor,{},false);
      m.position.z=z; m.scale.set(largura,altura,12);
      return m;
    }

    const metal=0x95aaa9, cinza=0xadbbb4, madeira=0xbca386, placa=0xb1beb5;
    const __casca = casca(O, T, { fundo: -10.8,
      piso: { tipo: 'vinil', base: 0x9aa0a0, grade: .9, rejunte: 0x8b9191, rough: .6 },
      parede: { tipo: 'lisa', cor: 0xe3e6df, rodape: 0x7e8a88 },
      aberturas: [{ tipo: 'janela', x: -7.8, w: 3, y0: 2.8, y1: 5.6, moldura: 0x394f4d, folhas: 3 }],
      vista: 'quintal',
      teto: { tipo: 'acustico', cor: 0xf0f1ec, detalhe: 0xc9cfcb, paineis: [[-3.75, -8.6], [3.75, -8.6], [-3.75, -3.6], [3.75, -3.6]] },
      testeira: 0xc9cfcb,
      luzes: [] });
    ceuBaixo(3.5,-33,19,0xa9b99e);
    const mesa=grp(G.objetos,'bancada',0,0,-7.56);
    box(mesa,madeira,7.53,.18,1.76,0,1.17,0,.064);
    for(const x of [-3.55,-1.35,1.36,3.55]) for(const z of [-.66,.65])
      box(mesa,cinza,.151,1.09,.14,x,.545,z,.029);
    const impressora=grp(mesa,'impressora',-1.47,1.27,-.05);
    box(impressora,P.salvia,2.42,.188,1.37,0,.096,0,.053);
    for(const x of [-1.02,1.02]){
      for(const z of [-.54,.51]) box(impressora,metal,.12,1.99,.13,x,1.155,z,.029);
      box(impressora,metal,.13,.13,1.17,x,2.10,0,.034);
      for(let i=0;i<8;i++) box(impressora,P.metal,.038,.098,.021,x,.42+i*.205,.590,.007);
    }
    for(const z of [-.54,.51]) box(impressora,cinza,2.19,.128,.14,0,2.10,z,.029);
    const mesaImpressao=grp(impressora,'mesa_de_impressao',0,.36,.06);
    box(mesaImpressao,P.petroleo,1.64,.093,.95,0,0,0,.037);
    box(mesaImpressao,P.metal,1.60,.041,.90,0,.064,0,.025);
    const camadas=Array.from({length:30},(_,i)=>{
      const q=grp(mesaImpressao,'camada',0,.088+i*.038,0);
      const cor=i%3?0xe3ad83:0xd69b74;
      const r=.363-.065*Math.sin(i*Math.PI/30);
      const anel=aro(q,cor,r,.021,0,0,0);
      anel.rotation.x=Math.PI/2;
      return q;
    });
    const trilho=grp(impressora,'eixo_z',0,1.20,.19);
    box(trilho,metal,1.99,.105,.132,0,0,0,.025);
    box(trilho,P.metal,1.96,.047,.044,0,.026,.081,.012);
    const cabecote=grp(trilho,'extrusor',0,0,0);
    box(cabecote,P.salvia,.291,.313,.258,0,0,.118,.042);
    box(cabecote,P.creme,.246,.079,.044,0,.098,.255,.018);
    cil(cabecote,P.cobre,.031,.068,.11,0,-.188,.109,14);
    const carretel=grp(impressora,'carretel',1.22,1.77,-.16);
    cil(carretel,P.cobre,.247,.247,.21,0,0,0,24).rotation.x=Math.PI/2;
    for(const z of [-.118,.118]) {
      cil(carretel,P.metal,.258,.258,.046,0,0,z,24).rotation.x=Math.PI/2;
      for(let i=0;i<4;i++) {
        const a=i*Math.PI/2;
        box(carretel,P.cobre,.053,.069,.018,Math.cos(a)*.163,Math.sin(a)*.163,z+Math.sign(z)*.025,.014);
      }
    }
    const osciloscopio=grp(mesa,'osciloscopio',1.57,1.27,0);
    box(osciloscopio,cinza,1.68,.99,.74,0,.495,0,.075);
    box(osciloscopio,P.petroleo,1.10,.67,.058,-.19,.601,.379,.045);
    box(osciloscopio,0x647f78,.99,.57,.054,-.19,.602,.413,.035,
      {emissive:0x647f78,emissiveIntensity:.19},false);
    for(let i=0;i<9;i++) box(osciloscopio,0x91aa9c,.010,.49,.018,-.61+i*.107,.602,.449,.003,{},false);
    for(let i=0;i<6;i++) box(osciloscopio,0x91aa9c,.91,.010,.018,-.187,.361+i*.096,.451,.003,{},false);
    const onda=Array.from({length:26},()=>box(osciloscopio,0xc2d59e,.058,.022,.025,0,.61,.472,.005,
      {emissive:0xc2d59e,emissiveIntensity:.69},false));
    const seletor=grp(osciloscopio,'seletor',.587,.70,.408);
    cil(seletor,P.salvia,.112,.112,.093,0,0,0,18).rotation.x=Math.PI/2;
    box(seletor,P.branco,.023,.076,.019,0,.037,.052,.004,{},false);
    for(const y of [.32,.499]) for(const x of [.45,.65]) cil(osciloscopio,P.metal,.055,.055,.057,x,y,.414,14).rotation.x=Math.PI/2;
    tubo(mesa,P.cobre,[[2.08,1.60,.389],[2.18,1.55,.63],[2.27,1.30,.57],[2.86,1.30,.362]],.028);
    for(const [x,z,w] of [[-3.12,.47,.42],[.03,.60,.40],[2.81,.34,.50],[3.32,-.14,.28]]) {
      box(mesa,placa,w,.066,.34,x,1.303,z,.030);
      for(let i=0;i<4;i++) box(mesa,i%2?P.metal:P.cobre,.061,.067,.093,x-w*.32+i*w*.20,1.367,z,.014);
    }
    const painel=grp(G.estrutura,'painel_de_ferramentas',.45,2.49,-10.535);
    box(painel,placa,4.55,2.14,.14,0,0,0,.049,{},false);
    for(let i=0;i<12;i++) for(let j=0;j<5;j++) box(painel,0x96aaa3,.033,.036,.019,-1.98+i*.358,-.75+j*.37,.081,.008,{},false);
    for(const [i,x] of [-1.39,-.78,-.17,.57,1.34].entries()){
      const q=grp(painel,'ferramenta',x,.19,.12);
      box(q,i%2===0?P.cobre:P.salvia,.077,.331,.076,0,-.201,0,.026);
      box(q,P.metal,.052,.44,.057,0,.095,.019,.014);
      if(i%2) aro(q,P.metal,.090,.025,0,.329,.019);
    }
    const gaveteiro=grp(G.objetos,'gaveteiro',-4.02,0,-5.07);
    box(gaveteiro,P.salvia,.73,1.15,.53,0,.575,0,.057);
    for(const y of [.25,.52,.80,1.00]) {
      box(gaveteiro,P.creme,.59,.167,.061,0,y,.278,.022);
      box(gaveteiro,P.metal,.20,.048,.052,0,y,.323,.014);
    }
    const nuvens = [[-7.4,7.6,-32,.8], [1.2,7.95,-35,1.0], [7.1,7.05,-30,.8]].map(([x,y,z,s]) => {
      const n=grp(G.fundo,'nuvem',x,y,z); n.scale.setScalar(s);
      for (const [dx,dy,w,h] of [[0,0,3.4,.54],[-1.02,-.10,1.58,.41],[.66,.19,1.75,.53]]) {
        box(n,0xdce8ee,w,h,.58,dx,dy,0,.16,{},false);
      }
      return {n,x};
    });
    const bando=grp(G.movimento,'aves');
    const asas=[[-.55,-.33],[0,0],[.55,-.33]].map(([x,z])=>{
      const ave=grp(bando,'ave',x,0,z);
      box(ave,P.branco,.11,.075,.21,0,0,0,.02,{},false);
      return [-1,1].map(lado=>{
        const asa=grp(ave,'asa',lado*.05,0,0);
        box(asa,P.branco,.25,.043,.115,lado*.10,0,-.015,.012,{},false);
        return asa;
      });
    });

    // retrabalho-v2
    // Segunda impressora 3D (imprimindo) sobre o gaveteiro, estante de caixas coloridas e quadro branco rabiscado.
    const imp2=grp(G.objetos,'impressora_2',-4.02,1.15,-5.07);
    for(const [x,z] of [[-.3,-.25],[.3,-.25],[-.3,.25],[.3,.25]]) box(imp2,P.petroleo,.05,.72,.05,x,.36,z,.012);
    box(imp2,P.petroleo,.66,.05,.56,0,.72,0,.012);
    box(imp2,P.metal,.56,.04,.48,0,.08,0,.01);
    const peca2=box(imp2,P.quente,.22,.01,.22,0,.1,0,.03);
    const bico2=box(imp2,P.cobre,.09,.09,.09,0,.6,0,.02);
    cil(imp2,P.salvia,.13,.13,.08,.42,.78,0,16).rotation.x=Math.PI/2;
    __casca.anima.push(t=>{const u=(t%12)/12;peca2.scale.y=1+u*14;peca2.position.y=.1+u*.07;
      bico2.position.set(.13*Math.sin(t*3.1),.2+u*.15,.11*Math.cos(t*2.3));});
    const estante=grp(G.objetos,'estante_caixas',7.2,0,-9.4);
    for(const x of [-1.25,1.25]) box(estante,P.metal,.06,2.6,.06,x,1.3,-.25,.01);
    for(const x of [-1.25,1.25]) box(estante,P.metal,.06,2.6,.06,x,1.3,.25,.01);
    const cores=[P.quente,P.amarelo,P.frio,P.salvia];
    for(let n=0;n<3;n++){
      box(estante,P.metal,2.56,.05,.56,0,.5+n*.8,0,.01);
      for(let k=0;k<4;k++) box(estante,cores[(k+n)%4],.52,.36,.46,-.9+k*.6,.71+n*.8,0,.05);
    }
    const quadro=grp(G.estrutura,'quadro_branco',-5.4,2.7,-10.66);
    box(quadro,P.metal,3.1,1.7,.06,0,0,0,.02,{},false);
    box(quadro,0xf7f8f4,2.96,1.56,.05,0,0,.02,.01,{},false);
    tubo(quadro,0x3c6f9e,[[-1.2,.3,.06],[-.8,.5,.06],[-.4,.2,.06],[0,.45,.06]],.015,{},false);
    tubo(quadro,0xc8553d,[[.3,-.4,.06],[.6,0,.06],[.9,-.3,.06],[1.2,.2,.06]],.015,{},false);
    tubo(quadro,0x2f3d3b,[[-1.1,-.35,.06],[-.7,-.35,.06],[-.7,-.05,.06]],.012,{},false);
    box(quadro,P.metal,1.2,.06,.12,.6,-.84,.06,.01,{},false);
    function atualizar(t) {
      __casca.anima.forEach(f => f(t));

      const u=fase(t,9.1), etapas=5+u*24;
      camadas.forEach((q,i)=>{q.visible=i<=Math.floor(etapas);});
      trilho.position.y=.36+.088+(Math.floor(etapas)+1)*.038+.187;
      cabecote.position.x=.35*Math.cos(t*4.9);
      cabecote.position.z=.31*Math.sin(t*4.9)-.24;
      carretel.rotation.z=-t*1.2;
      seletor.rotation.z=.39*Math.sin(t*.76);
      for(let i=0;i<onda.length;i++){
        const a=i/onda.length,b=(i+1)/onda.length;
        const ya=.602+.135*Math.sin(a*13.8-t*3.1),yb=.602+.135*Math.sin(b*13.8-t*3.1);
        const dx=.90/onda.length,dy=yb-ya;
        onda[i].position.set(-.634+dx*(i+.5),(ya+yb)/2,.472);
        onda[i].rotation.z=Math.atan2(dy,dx);
        onda[i].scale.x=Math.hypot(dx,dy)/.058;
      }
      nuvens.forEach(({n,x},i)=>{n.position.x=x+1.85*Math.sin(t*.14+i*1.4);});
      const voo=t*Math.PI/20;
      bando.position.set(6.7*Math.sin(voo+.05),6.7+.20*Math.sin(voo*2),-31+.9*Math.cos(voo));
      bando.rotation.y=1.1*Math.cos(voo);
      asas.forEach(([e,d],i)=>{const a=.39*Math.sin(t*5.4+i*.54);e.rotation.z=a;d.rotation.z=-a;});

    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.7, 0, -8.2], figurante_2: [4.7, 0, -8.2] }, atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
