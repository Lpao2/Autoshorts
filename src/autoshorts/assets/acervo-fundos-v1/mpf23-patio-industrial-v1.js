(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF23PatioIndustrialV1 && root.MPF23PatioIndustrialV1 !== api) throw Error('namespace ocupado'); root.MPF23PatioIndustrialV1 = api; }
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
    const anelPalco = (cor = P.amarelo, raio = 3) => {
      const m = pronto(grupos.chao, new T.RingGeometry(raio - .15, raio + .05, 64).rotateX(-Math.PI / 2), cor, {}, false); m.position.y = .012;
      for (let i = 0; i < 16; i++) {                                               // tracejado do palco
        const a = (i / 16) * Math.PI * 2, tr = box(grupos.chao, P.escuro, .34, .01, .1, Math.cos(a) * (raio - .05), .016, Math.sin(a) * (raio - .05), .004, {}, false);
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
    O.anelPalco(E.anel, E.raio || 3);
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


  // F23 Pátio industrial ao ar livre (compartilhado: Fábrica em Movimento, Fábrica Aberta, Energia em Giro, Canos e
  // Fluxos): pátio de concreto, rack de tubulação elevada, tanques, contêineres, pórtico com carro andando e cerca.
  function criar(op = {}) {
    const T = op.THREE;
    const O = oficina(T, 'MPF23PatioIndustrialV1', op);
    const { grupos: G, box, cil, grp, pronto } = O;
    const lote = (pai, cor, pecas, o = {}, s = false) => pecas.length ? pronto(pai, juntar(T, pecas), cor, o, s) : null;
    const anima = [], concreto = 0xc3c2b6, aco = 0x7f8f8b;

    pronto(G.chao, new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), 0xb9b8ac, {}, false);
    const juntas = [];
    for (let x = -16; x <= 16; x += 4) juntas.push([.04, .01, 30, x, .006, -6]);
    for (let z = -21; z <= 8; z += 4) juntas.push([32, .01, .04, 0, .006, z]);
    lote(G.chao, 0xa3a296, juntas);
    const pintura = [];
    for (const x of [-4.4, 4.4]) pintura.push([.16, .012, 16, x, .009, -5]);
    for (let k = 0; k < 9; k++) pintura.push([.9, .012, .16, -3.6 + k * .9, .009, -9.6]);
    lote(G.chao, P.amarelo, pintura);
    for (const [x, z, r] of [[-2.6, -6, .7], [3.2, -4.4, .5], [-6.5, -2, .6]]) cil(G.chao, 0x8f8e84, r, r, .004, x, .007, z, 18, { transparent: true, opacity: .35, depthWrite: false }, false).scale.z = .6;
    O.anelPalco();

    // Rack de tubulação: pórticos de aço com quatro tubos coloridos correndo ao longo de x.
    for (const x of [-14, -9, -4, 1, 6, 11, 16]) {
      for (const z of [-10.6, -12.4]) box(G.estrutura, aco, .22, 5.2, .22, x, 2.6, z, .03);
      box(G.estrutura, aco, .22, .22, 2.2, x, 5.1, -11.5, .03); box(G.estrutura, aco, .18, .18, 2.2, x, 3.7, -11.5, .03);
    }
    for (const [cor, r, y, z] of [[0x64add1, .26, 5.5, -11], [0xc8553d, .2, 5.48, -12], [0x7fae6a, .22, 4.08, -11], [P.amarelo, .14, 4.02, -12]])
      cil(G.estrutura, cor, r, r, 32, 1, y, z, 18).rotation.z = Math.PI / 2;
    const fluxo = Array.from({ length: 10 }, (_, k) => box(G.movimento, k % 2 ? 0x64add1 : 0x7fae6a, .2, .2, .2, 0, 0, 0, .06, { emissive: k % 2 ? 0x64add1 : 0x7fae6a, emissiveIntensity: .5 }, false));
    anima.push(t => fluxo.forEach((m, k) => { const u = ((t * .06 + k / fluxo.length) % 1 + 1) % 1; m.position.set(-15 + u * 31, k % 2 ? 5.5 : 4.08, k % 2 ? -10.7 : -10.75); }));

    // Tanques de armazenagem com escada em espiral simplificada e corrimão, à direita.
    for (const [x, z, r, h] of [[9.5, -15.5, 2.2, 6], [14.6, -15, 1.7, 5]]) {
      cil(G.objetos, 0xe3e4dc, r, r, h, x, h / 2, z, 32);
      cil(G.objetos, 0xc9cac0, r + .05, r + .05, .25, x, h, z, 32);
      for (let k = 0; k < 10; k++) { const a = -1.2 + k * .16, y = .4 + k * h / 10; box(G.objetos, aco, .5, .06, .3, x + Math.cos(a) * (r + .25), y, z + Math.sin(a) * (r + .25), .01).rotation.y = -a; }
      box(G.objetos, P.amarelo, r * 1.4, .06, .06, x, h + .7, z + r * .6, .01);
    }
    // Contêineres empilhados à esquerda, com nervuras juntadas.
    for (const [x, y, z, cor, rot] of [[-11, 1.3, -15, 0xc8553d, 0], [-11, 3.9, -15.2, 0x68968a, .05], [-6.6, 1.3, -15.8, 0x5f86a6, 0], [-14.5, 1.3, -11.5, P.amarelo, Math.PI / 2]]) {
      const c = grp(G.objetos, 'conteiner', x, y, z); c.rotation.y = rot;
      box(c, cor, 6, 2.6, 2.4, 0, 0, 0, .04);
      const nerv = []; for (let k = -2.8; k <= 2.8; k += .35) nerv.push([.08, 2.4, .05, k, 0, 1.22]);
      lote(c, cor, nerv);
      box(c, 0x2f3d3b, .05, 2.3, .05, 2.6, 0, 1.24, .01);
    }
    // Pórtico rolante ao fundo com o carro indo e voltando e a carga balançando.
    const port = grp(G.fundo, 'portico', 0, 0, -19);
    for (const s of [-1, 1]) { box(port, P.amarelo, .5, 8, .5, s * 8, 4, -1.5, .05); box(port, P.amarelo, .5, 8, .5, s * 8, 4, 1.5, .05); }
    box(port, P.amarelo, 17, .7, .6, 0, 8.2, -1.5, .06); box(port, P.amarelo, 17, .7, .6, 0, 8.2, 1.5, .06);
    const carro = grp(port, 'carro', 0, 8.6, 0);
    box(carro, 0x394f4d, 1.6, .7, 3.4, 0, 0, 0, .08);
    const cabo = grp(carro, 'cabo', 0, -.4, 0); box(cabo, 0x2f3d3b, .05, 3.6, .05, 0, -1.8, 0, .01); box(cabo, 0x5f86a6, 2.4, 1.2, 1.6, 0, -4.2, 0, .05);
    anima.push(t => { carro.position.x = 5 * Math.sin(t * .22); cabo.rotation.z = .05 * Math.sin(t * .9); });
    // Chaminé com vapor e farol giratório no tanque maior.
    cil(G.fundo, 0xd6d6cc, .5, .7, 12, -15, 6, -24, 20);
    const vapor = Array.from({ length: 6 }, (_, k) => pronto(G.movimento, new T.SphereGeometry(.6, 10, 8), 0xf1f2ea, { transparent: true, opacity: .5, depthWrite: false }, false));
    anima.push(t => vapor.forEach((m, k) => { const u = ((t / 10 + k / vapor.length) % 1 + 1) % 1; m.position.set(-15 + u * 2.2, 12.3 + u * 4, -24); m.scale.setScalar(.6 + u * 1.6); m.material.opacity = .5 * (1 - u); }));
    const farol = cil(G.objetos, 0xe4a06a, .15, .15, .2, 9.5, 6.4, -15.5, 12, { emissive: 0xe4a06a, emissiveIntensity: .4 });
    anima.push(t => { farol.material.emissiveIntensity = .2 + .9 * (Math.sin(t * 4) > .3); });
    // Cerca de tela ao fundo e postes de luz.
    const cerca = [];
    for (let x = -20; x <= 20; x += 2.5) cerca.push([.08, 2.2, .08, x, 1.1, -17.2]);
    cerca.push([40, .06, .06, 0, 2.2, -17.2], [40, .06, .06, 0, .1, -17.2]);
    lote(G.objetos, aco, cerca);
    box(G.objetos, 0xbfcac6, 40, 2.1, .02, 0, 1.15, -17.2, .005, { transparent: true, opacity: .25, depthWrite: false }, false);
    for (const x of [-7, 7]) { box(G.objetos, aco, .16, 6, .16, x, 3, -8.6, .02); box(G.objetos, 0xfff1c8, .6, .14, .3, x, 6, -8.4, .04, { emissive: 0xffe7b0, emissiveIntensity: .4 }); }
    // Paletes e tambores perto do pátio.
    for (const [x, z] of [[-5.6, -7.5], [5.8, -7], [-6.4, -4]]) { box(G.objetos, 0xb88052, 1.2, .14, 1, x, .07, z, .02); for (const [dx, dz] of [[-.3, -.25], [.3, -.25], [0, .25]]) cil(G.objetos, 0x5f86a6, .27, .27, .85, x + dx, .58, z + dz, 16); }

    // Guarita, cones de sinalização e tambores soltos.
    const guarita = grp(G.objetos, 'guarita', -9.5, 0, -3.5);
    box(guarita, 0xe3e4dc, 2.2, 2.6, 2.2, 0, 1.3, 0, .06); box(guarita, 0x394f4d, 2.5, .2, 2.5, 0, 2.7, 0, .05);
    box(guarita, 0xbfe0ef, 1.5, .8, .05, 0, 1.7, 1.12, .02, { roughness: .2 }); box(guarita, 0x5f86a6, .7, 1.6, .05, -.5, .8, 1.12, .02);
    for (const [x, z] of [[-4.2, 1.5], [-4.6, 2.6], [4.3, 1.8], [4.6, 3], [-7.8, -6.2], [7.6, -6.6]]) {
      cil(G.objetos, 0xe4a06a, .02, .22, .6, x, .3, z, 12); cil(G.objetos, 0xf1f2ea, .13, .16, .1, x, .32, z, 12); box(G.objetos, 0x2f3d3b, .45, .04, .45, x, .02, z, .01);
    }
    for (const [x, z] of [[7.8, -3.4], [8.4, -3.9]]) cil(G.objetos, 0xc8553d, .3, .3, .9, x, .45, z, 16);

    function atualizar(t) { anima.forEach(f => f(t)); }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { figurante_1: [-4.7, 0, -8.4], figurante_2: [4.7, 0, -8.6] }, atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
