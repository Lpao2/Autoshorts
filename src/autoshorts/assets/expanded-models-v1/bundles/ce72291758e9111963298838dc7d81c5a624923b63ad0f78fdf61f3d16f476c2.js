;(function(){if(Object.hasOwn(K,"MPM03033BritadorMandibulaV1")||Object.hasOwn(window,"MPM03033BritadorMandibulaV1"))throw Error("Expanded namespace occupied: "+"MPM03033BritadorMandibulaV1");})();
/* Acervo 3D: MPM03033BritadorMandibulaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03033BritadorMandibulaV1 && root.MPM03033BritadorMandibulaV1 !== api) throw Error('namespace ocupado'); root.MPM03033BritadorMandibulaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze([
    'base', 'moega', 'mandibula_fixa', 'mandibula_movel', 'excentrico', 'volante',
    'articulacao', 'regulagem', 'descarga', 'indicador', 'fluxo',
  ]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, abertura: null, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bloqueio']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, brasa: 0xc47943,
    vermelho: 0xc8553d, rochas: [0x978570, 0xac9a7e, 0x7a7060, 0xcbb495],
  });
  const TAU = 2 * Math.PI;
  const EIXO_X = .77, EIXO_Y = 1.96, RAIO_EXCENTRICO = .103;
  const MANDIBULA_X = -.70, MANDIBULA_Y = -1.10;
  const ASSENTO_X = 1.10, ASSENTO_Y = .62;
  const COMPRIMENTO_MANDIBULA = Math.hypot(MANDIBULA_X, MANDIBULA_Y);
  const COMPRIMENTO_PLACA = Math.hypot(ASSENTO_X - EIXO_X - MANDIBULA_X, ASSENTO_Y - EIXO_Y - MANDIBULA_Y);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const numero = (x, d, a, b) => Number.isFinite(x) ? clamp(x, a, b) : d;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ciclo = x => x - Math.floor(x);
  function suave(x) {
    const u = clamp(x, 0, 1);
    return u * u * (3 - 2 * u);
  }
  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: numero(c.comando, defaults.comando, 0, 1),
      abertura: numero(c.abertura, defaults.abertura, 0, 1),
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = c.ligado && c.comando > 0;
    const bloqueio = ativo && c.falha === 'bloqueio';
    const voltas = ativo && !bloqueio ? .62 * c.comando * t : 0;
    const giro = bloqueio ? 2.6 : TAU * ciclo(voltas + .12);
    const demonstracao = ativo && !bloqueio ? .5 - .4 * Math.cos(TAU * ciclo(t / 6)) : .1;
    const ajuste = c.abertura ?? demonstracao;
    const assentoX = ASSENTO_X + .27 * (ajuste - .5);
    const topoX = EIXO_X + RAIO_EXCENTRICO * Math.cos(giro);
    const topoY = EIXO_Y + RAIO_EXCENTRICO * Math.sin(giro);

    // O pé da mandíbula é a interseção dos arcos do excêntrico e da placa de articulação.
    const dx = assentoX - topoX, dy = ASSENTO_Y - topoY;
    const d = Math.hypot(dx, dy);
    const a = (COMPRIMENTO_MANDIBULA ** 2 - COMPRIMENTO_PLACA ** 2 + d ** 2) / (2 * d);
    const h = Math.sqrt(Math.max(0, COMPRIMENTO_MANDIBULA ** 2 - a ** 2));
    const peX = topoX + (a * dx + h * dy) / d;
    const peY = topoY + (a * dy - h * dx) / d;
    const angulo = Math.atan2(peY - topoY, peX - topoX) - Math.atan2(MANDIBULA_Y, MANDIBULA_X);
    // Posição da crista inferior, medida a partir da crista fixa no mesmo nível.
    const cristaX = topoX - .93 * Math.cos(angulo) + 1.065 * Math.sin(angulo);
    const cristaY = topoY - .93 * Math.sin(angulo) - 1.065 * Math.cos(angulo);
    const abertura = cristaX - (-.52 - .34 * (cristaY - .85));
    return { ativo, bloqueio, voltas, giro, ajuste, assentoX, topoX, topoY, peX, peY, angulo, abertura };
  }

  function bloco(T, w, h, d, b = .03) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3), p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), dl = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(clamp(a.x, -w / 2 + b, w / 2 - b), clamp(a.y, -h / 2 + b, h / 2 - b), clamp(a.z, -d / 2 + b, d / 2 - b));
      dl.subVectors(a, q);
      if (dl.lengthSq() > 1e-12) {
        dl.normalize();
        a.copy(q).addScaledVector(dl, b);
        n.setXYZ(i, dl.x, dl.y, dl.z);
      }
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true;
    n.needsUpdate = true;
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03033BritadorMandibulaV1';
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
    const aco = { roughness: .48, metalness: .28 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false };
    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      pai.add(m);
      return m;
    }
    const caixa = (pai, cor, w, h, d, x, y, z, b) => malha(pai, bloco(T, w, h, d, b), cor, x, y, z);
    function cilindro(pai, cor, r, l, x, y, z, eixo = 'z', seg = 24, op = aco) {
      const m = malha(pai, new T.CylinderGeometry(r, r, l, seg), cor, x, y, z, op);
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.z = Math.PI / 2;
      return m;
    }
    function barra(pai, cor, w, d, ax, ay, bx, by, z) {
      const m = caixa(pai, cor, Math.hypot(bx - ax, by - ay), w, d, (ax + bx) / 2, (ay + by) / 2, z);
      m.rotation.z = Math.atan2(by - ay, bx - ax);
      return m;
    }
    function perfil(pai, cor, pontos, z, espessura, op = {}, chanfro = .018) {
      const shape = new T.Shape();
      pontos.forEach(([x, y], i) => i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y));
      shape.closePath();
      const geo = new T.ExtrudeGeometry(shape, {
        depth: espessura, bevelEnabled: chanfro > 0, bevelThickness: chanfro,
        bevelSize: chanfro, bevelSegments: 1, curveSegments: 1,
      });
      return malha(pai, geo, cor, 0, 0, z, op);
    }
    const parafuso = (pai, x, y, z, eixo = 'z') => cilindro(pai, C.metal, .050, .034, x, y, z, eixo, 6);
    const toro = (pai, cor, r, tubo, x, y, z) =>
      malha(pai, new T.TorusGeometry(r, tubo, 8, 44), cor, x, y, z, aco);

    // Berço soldado: longarinas no piso e travessas livres sob a boca de descarga.
    for (const z of [-.93, .92]) {
      const comprimento = z < 0 ? 3.40 : 3.67;
      caixa(p.base, C.petroleo, comprimento, .16, .24, 0, .08, z, .043);
      caixa(p.base, C.salvia, comprimento - .12, .047, .24, 0, .181, z);
      for (const x of [-1.61, 1.61]) parafuso(p.base, x, .219, z, 'y');
    }
    for (const x of [-1.28, 1.29]) {
      caixa(p.base, C.petroleo, .27, .19, 1.68, x, .25, 0);
      for (const z of [-.66, .52]) {
        caixa(p.base, C.petroleo, .24, .51, .28, x, .58, z, .045);
        barra(p.base, C.salvia, .13, .22, x, .8, x * .73, .36, z);
        parafuso(p.base, x, .56, z + .145);
      }
    }
    caixa(p.base, C.petroleo, 2.56, .20, .24, 0, .85, -.64);
    barra(p.base, C.salvia, .23, .23, 1.28, .84, .98, 1.89, -.67);
    barra(p.base, C.petroleo, .22, .20, -1.27, .84, -1.36, 2.22, -.64);
    // Placa lateral traseira da câmara. A placa de +Z foi retirada para mostrar a britagem.
    perfil(p.base, C.salvia, [[-1.27, 2.26], [.58, 2.26], [-.12, .86], [-.70, .86]], -.71, .10);
    for (const y of [1.14, 1.40, 1.66, 1.92, 2.18]) {
      const x = -.62 - .28 * (y - 1.14);
      parafuso(p.base, x, y, -.598);
    }

    // Moega. O contorno amarelo marca a lateral frontal removida.
    const moega = [[-1.54, 3.06], [1.05, 3.06], [.68, 2.25], [-1.16, 2.25]];
    perfil(p.moega, C.salvia, moega, -.73, .12);
    perfil(p.moega, C.petroleo, [[-1.54, 3.06], [-1.16, 2.25], [-1.05, 2.25], [-1.42, 3.06]], -.64, 1.17);
    perfil(p.moega, C.salvia, [[1.05, 3.06], [.68, 2.25], [.56, 2.25], [.93, 3.06]], -.64, 1.10);
    for (const x of [-1.49, 1.0]) caixa(p.moega, C.amarelo, .15, .095, 1.34, x, 3.08, -.08);
    caixa(p.moega, C.salvia, 2.53, .11, .16, -.24, 3.07, -.68);
    barra(p.moega, C.amarelo, .071, .085, -1.54, 3.06, -1.16, 2.25, .56);
    barra(p.moega, C.amarelo, .071, .085, 1.05, 3.06, .68, 2.25, .50);
    for (const x of [-1.10, -.66, -.22, .22, .66]) {
      barra(p.moega, C.petroleo, .065, .07, x - .09, 2.40, x, 2.94, -.749);
      parafuso(p.moega, x, 2.98, -.59);
    }

    // Câmara em V. Os dentes atravessam a largura útil; as placas e suas nervuras ficam expostas no corte.
    perfil(p.mandibula_fixa, C.petroleo, [[-1.38, 2.25], [-1.13, 2.25], [-.63, .83], [-1.23, .83]], -.65, 1.17);
    perfil(p.mandibula_fixa, C.metal, [[-1.18, 2.24], [-1.04, 2.24], [-.55, .84], [-.69, .84]], -.61, 1.16, aco);
    for (let i = 0; i < 8; i++) {
      const y = .91 + i * .176, x = -.55 - (y - .84) * .35;
      perfil(p.mandibula_fixa, C.metal, [[x - .06, y - .066], [x + .055, y - .018], [x + .04, y + .035], [x - .095, y + .078]], -.60, 1.12, aco, .012);
      caixa(p.mandibula_fixa, C.salvia, .18, .068, .075, x - .21, y, .544);
    }
    barra(p.mandibula_fixa, C.amarelo, .055, .072, -1.36, 2.22, -1.21, .84, .558);
    for (const [x, y] of [[-1.25, 2.14], [-1.17, 1.54], [-1.13, .92]]) parafuso(p.mandibula_fixa, x, y, .59);

    const movel = grupo(p.mandibula_movel);
    perfil(movel, C.salvia, [[-.24, .25], [.25, .25], [.22, -.23], [-.55, -1.14], [-.83, -1.14]], -.55, 1.08);
    perfil(movel, C.cobre, [[-.34, .29], [-.20, .29], [-.77, -1.14], [-.92, -1.14]], -.59, 1.14, aco);
    for (let i = 0; i < 8; i++) {
      const y = -1.065 + i * .174, x = -.89 + (y + 1.065) * .407;
      perfil(movel, C.cobre, [[x + .045, y - .065], [x - .04, y - .022], [x - .04, y + .028], [x + .10, y + .075]], -.58, 1.11, aco, .012);
      caixa(movel, C.petroleo, .22, .079, .066, x + .24, y, .54);
    }
    barra(movel, C.petroleo, .081, .076, .10, .16, -.61, -1.06, .559);
    for (const [x, y] of [[-.04, .16], [-.32, -.42], [-.72, -1.05]]) parafuso(movel, x, y, .597);
    cilindro(movel, C.petroleo, .211, .16, 0, 0, .55);

    // Volante traseiro e excêntrico à vista no lado cortado, ambos solidários ao eixo Z.
    const volante = grupo(p.volante, EIXO_X, EIXO_Y, -.99);
    for (const z of [-.073, .073]) toro(volante, C.petroleo, .66, .064, 0, 0, z);
    toro(volante, C.salvia, .67, .059, 0, 0, 0);
    toro(volante, C.amarelo, .69, .023, 0, 0, .101);
    cilindro(volante, C.petroleo, .19, .23, 0, 0, 0);
    cilindro(volante, C.metal, .102, 1.48, 0, 0, .60);
    for (let i = 0; i < 5; i++) {
      const q = grupo(volante);
      q.rotation.z = i * TAU / 5;
      caixa(q, C.salvia, .52, .11, .125, .38, 0, 0, .026);
      parafuso(q, .60, 0, .078);
    }
    perfil(volante, C.cobre, [[.17, -.12], [.51, -.25], [.64, -.10], [.64, .10], [.51, .25], [.17, .12]], .064, .048);
    const excentrico = grupo(p.excentrico, EIXO_X, EIXO_Y, .67);
    cilindro(excentrico, C.cobre, .183, .109, RAIO_EXCENTRICO, 0, 0);
    cilindro(excentrico, C.metal, .072, .080, 0, 0, .067);
    toro(excentrico, C.amarelo, .174, .016, RAIO_EXCENTRICO, 0, .065);
    cilindro(excentrico, C.brasa, .039, .027, RAIO_EXCENTRICO + .111, 0, .069, 'z', 12);

    // A placa liga o pé da mandíbula ao assento movido pela cunha; comprimento constante.
    const Z_PLACA = .43;
    const placa = grupo(p.articulacao, 0, 0, Z_PLACA);
    caixa(placa, C.cobre, COMPRIMENTO_PLACA, .12, .47, COMPRIMENTO_PLACA / 2, 0, 0);
    caixa(placa, C.amarelo, COMPRIMENTO_PLACA - .20, .047, .055, COMPRIMENTO_PLACA / 2, .024, .236);
    for (const x of [0, COMPRIMENTO_PLACA]) {
      cilindro(placa, C.petroleo, .114, .54, x, 0, 0);
      parafuso(placa, x, 0, .286);
    }

    const RX = 1.25, RZ = .25, RY = ASSENTO_Y;
    caixa(p.regulagem, C.petroleo, .41, .58, .57, 1.41, .72, RZ);
    caixa(p.regulagem, C.salvia, .43, .096, .61, 1.40, 1.00, RZ);
    perfil(p.regulagem, C.metal, [[1.27, .46], [1.41, .46], [1.41, .88]], RZ - .20, .40, aco);
    const assento = grupo(p.regulagem, 0, RY, RZ);
    caixa(assento, C.metal, .30, .29, .56, .072, 0, 0);
    perfil(assento, C.amarelo, [[.045, -.16], [.25, -.16], [.25, .16]], .30, .047);
    const fuso = grupo(p.regulagem, RX, .75, .68);
    cilindro(fuso, C.metal, .050, .36, 0, 0, -.10);
    for (let i = 0; i < 6; i++) toro(fuso, C.metal, .055, .010, 0, 0, -.23 + i * .035);
    toro(fuso, C.amarelo, .154, .028, 0, 0, .096);
    for (let i = 0; i < 3; i++) {
      const q = grupo(fuso, 0, 0, .096);
      q.rotation.z = i * TAU / 3;
      caixa(q, C.cobre, .137, .030, .043, .065, 0, 0);
    }
    cilindro(fuso, C.petroleo, .039, .075, 0, 0, .10);

    // Calha em chapa, descendo para a frente, entre as travessas do berço.
    const calha = grupo(p.descarga, -.41, .557, .26);
    calha.rotation.x = .305;
    caixa(calha, C.petroleo, 1.09, .12, 1.83, 0, 0, .03);
    caixa(calha, C.salvia, .96, .05, 1.79, 0, .068, .03);
    for (const x of [-.52, .52]) caixa(calha, C.amarelo, .079, .17, 1.83, x, .075, .03);
    for (const z of [.20, .44, .68, .88]) caixa(calha, C.metal, .90, .030, .034, 0, .096, z);

    // Mostrador da abertura instantânea, com divisões sem texto.
    const painel = grupo(p.indicador, 1.32, 2.53, .19);
    barra(p.indicador, C.petroleo, .105, .12, .91, 2.22, 1.32, 2.53, .11);
    cilindro(painel, C.petroleo, .264, .13, 0, 0, 0);
    cilindro(painel, C.creme, .231, .026, 0, 0, .069, 'z', 36, {});
    toro(painel, C.amarelo, .242, .021, 0, 0, .083);
    for (let i = 0; i < 9; i++) {
      const marca = grupo(painel, 0, 0, .09);
      marca.rotation.z = 2.12 - i * .53;
      caixa(marca, i < 2 ? C.brasa : C.escuro, .024, i % 2 ? .039 : .055, .016, 0, .176, 0);
    }
    const ponteiro = grupo(painel, 0, 0, .118);
    perfil(ponteiro, C.vermelho, [[-.018, -.035], [.018, -.035], [.013, .126], [0, .184], [-.013, .126]], 0, .017, {}, .003);
    cilindro(painel, C.metal, .043, .032, 0, 0, .147, 'z', 16);
    const luzApagada = { roughness: .58, metalness: .05 };
    const luzAcesa = { ...luzApagada, emissive: C.vermelho, emissiveIntensity: .55 };
    cilindro(painel, C.escuro, .042, .035, 0, -.139, .091);
    const led = cilindro(painel, C.vermelho, .028, .026, 0, -.139, .110, 'z', 12, luzApagada);
    const ledFalha = cilindro(painel, C.vermelho, .028, .026, 0, -.139, .110, 'z', 12, luzAcesa);
    const visor = cilindro(painel, C.creme, .229, .016, 0, 0, .164, 'z', 36, vidro);
    visor.castShadow = false;

    // Rochas angulares em lotes: entram inteiras, se partem na compressão e descem pela calha.
    const rochas = C.rochas.map((_, k) => {
      const geo = new T.IcosahedronGeometry(1, 0);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const faceta = .85 + .14 * Math.sin(x * 7 + y * 5 - z * 8 + k * 13);
        pos.setXYZ(i, x * faceta + y * .17, y * faceta, z * faceta);
      }
      geo.computeVertexNormals();
      return geo;
    });
    const lotes = Array.from({ length: 3 }, (_, i) => ({
      pedra: malha(p.fluxo, rochas[i], C.rochas[i]),
      britas: Array.from({ length: 5 }, (_, j) => malha(p.fluxo, rochas[(i + j) % 4], C.rochas[(i + j) % 4])),
    }));
    const monte = [
      [-.61, 1.21, .099], [-.48, 1.26, .106], [-.73, 1.25, .075], [-.36, 1.20, .101],
      [-.25, 1.26, .07], [-.55, 1.33, .083], [-.43, 1.35, .068], [-.71, 1.37, .066],
    ];
    monte.forEach(([x, z, r], i) => {
      const m = malha(p.fluxo, rochas[i % 4], C.rochas[i % 4], x, .22, z);
      m.rotation.set(i * .75, i * 1.12, i * .62);
      m.scale.set(r, r * .74, r * .9);
    });
    const geoPo = new T.SphereGeometry(1, 7, 5);
    const po = Array.from({ length: 8 }, () => malha(p.fluxo, geoPo, C.amarelo, 0, 0, 0,
      { emissive: C.amarelo, emissiveIntensity: .15 }));

    const poses = [];
    g.traverse(m => {
      if (m.isMesh) poses.push([m, m.position.clone(), m.quaternion.clone(), m.scale.clone()]);
    });

    function animarRochas(e) {
      lotes.forEach(({ pedra, britas }, i) => {
        // Um lote por giro. A transição em .42 coincide com a aproximação das mandíbulas.
        const u = e.bloqueio ? (i === 0 ? .39 : 0) : ciclo((e.voltas + .10 + i) / 3) * 3;
        const queda = suave(u / .30);
        const desce = suave((u - .28) / .14);
        const z = .18 - i * .105;
        const r = .29 + i * .032;
        pedra.position.set(lerp(-.31, -.26, queda), 3.22 - 1.14 * queda - .50 * desce, z);
        pedra.rotation.set(.31 + u * 3, i * 2.6 + u * 2.3, .22 + u * 1.7);
        pedra.scale.set(r * (1 - .10 * desce), r, r * .94);
        pedra.visible = e.ativo && (e.bloqueio ? i === 0 : u < .42);

        britas.forEach((m, j) => {
          const f = (j - 2) / 2, v = u - .42 - .033 * j;
          const nip = suave(v / .26), queda = clamp((v - .21) / .32, 0, 1);
          const calha = suave((v - .46) / .36);
          const x = lerp(-.26 + f * .18, -.40 + f * .11, nip) + calha * f * .21;
          const y = 1.56 - .50 * nip - .39 * queda ** 2 - .41 * calha;
          const desvio = f * .073 * suave(v / .14);
          const frente = lerp(z + desvio, 1.32 + f * .063, calha);
          const r = (.105 + .016 * ((j + i) % 3)) * (1 - .37 * nip + .34 * e.ajuste);
          m.position.set(x, y + .09 * Math.sin(j * 2) * (1 - calha), frente);
          m.rotation.set(j * 1.4 + 9 * v, i + j * 1.7 + 4 * v, f + 5 * v);
          m.scale.set(r, r * .84, r * .91);
          m.visible = e.ativo && !e.bloqueio && v >= 0 && v <= .83;
        });
      });
      po.forEach((m, i) => {
        const u = ciclo(e.voltas + .10) - .42;
        const v = clamp(u * 5, 0, 1);
        const a = i * 2.39996;
        m.position.set(-.27 + Math.cos(a) * (.09 + .17 * v), 1.57 - .38 * v, .29 + Math.sin(a) * (.08 + .16 * v));
        m.rotation.set(0, 0, 0);
        m.scale.setScalar(.022 * (1 - .68 * v));
        m.visible = e.ativo && !e.bloqueio && u >= 0 && u < .2;
      });
    }

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, rot, scale] of poses) {
        m.position.copy(pos);
        m.quaternion.copy(rot);
        m.scale.copy(scale);
        m.visible = true;
      }
      volante.rotation.z = e.giro;
      excentrico.rotation.z = e.giro;
      movel.position.set(e.topoX, e.topoY, 0);
      movel.rotation.z = e.angulo;
      placa.position.set(e.peX, e.peY, Z_PLACA);
      placa.rotation.z = Math.atan2(RY - e.peY, e.assentoX - e.peX);
      assento.position.x = e.assentoX;
      fuso.rotation.z = (e.ajuste - .5) * TAU * 1.7;
      ponteiro.rotation.z = 2.12 - 4.24 * clamp((e.abertura - .22) / .31, 0, 1);
      led.visible = !e.bloqueio;
      ledFalha.visible = e.bloqueio;
      animarRochas(e);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => id !== 'fluxo')]);
    const portas = Object.freeze(['entrada', 'saida']);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        if (id === 'entrada') return g.localToWorld(new T.Vector3(-.24, 3.04, -.04));
        if (id === 'saida') return g.localToWorld(new T.Vector3(-.41, .36, 1.13));
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const m of mats.values()) m.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03033BritadorMandibulaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03033BritadorMandibulaV1"]=a;})();
;(function(){if(typeof K["MPM03033BritadorMandibulaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03033BritadorMandibulaV1",true);
