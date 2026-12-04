;(function(){if(Object.hasOwn(K,"MPM03028EnfardadeiraV1")||Object.hasOwn(window,"MPM03028EnfardadeiraV1"))throw Error("Expanded namespace occupied: "+"MPM03028EnfardadeiraV1");})();
/* Acervo 3D: MPM03028EnfardadeiraV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03028EnfardadeiraV1 && root.MPM03028EnfardadeiraV1 !== api) throw Error('namespace ocupado'); root.MPM03028EnfardadeiraV1 = api; }
})(globalThis, function () {
  'use strict';
  // Enfardadeira de fardos retangulares em corte (Colheita 3D). Frente da câmera = +z; o feno entra pela direita
  // (+x), sobe para a câmara e sai enfardado pela rampa da esquerda.
  const partes = Object.freeze(['base', 'cardan', 'recolhedor', 'alimentador', 'camara', 'pistao', 'volante', 'agulhas', 'atador', 'fardo', 'indicador']);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'embuchamento']);
  const modos = Object.freeze(['demo']);
  const C = Object.freeze({ creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, brasa: 0xc47943, vermelho: 0xc8553d, barbante: 0xd8452a, verde: 0x7fae6a, feno: 0xd9b25f, feno2: 0xc49a4c, palha: 0xe6c97c, terra: 0x8d816b });
  const TAU = Math.PI * 2, FATIAS = 12, ESP = .1;
  const limite = (x, a, b) => Math.min(b, Math.max(a, x));
  const numero = (x, d, a, b) => limite(Number.isFinite(x) ? x : d, a, b);
  const ciclo = x => ((x % 1) + 1) % 1;
  const suave = x => { const u = limite(x, 0, 1); return u * u * (3 - 2 * u); };
  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: numero(c.comando, defaults.comando, 0, 1),
      modo: modos.includes(c.modo) ? c.modo : defaults.modo,
    };
  }
  // Uma volta do volante = um golpe do pistão = uma fatia de feno prensada. 12 fatias fecham um fardo.
  function calcularEstado(tipo, t, controles) {
    const o = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = o.ligado, embucha = ativo && o.falha === 'embuchamento';
    const vel = ativo ? o.comando : 0;
    const golpes = t * vel * .62 * (embucha ? .18 : 1) + 30.6;   // começa com a câmara cheia: dois fardos prontos
    const k = Math.floor(golpes), frac = golpes - k;
    const empurra = suave((frac - .3) / .2);                     // a fatia nova é prensada entre .3 e .5 da volta
    const coluna = k + empurra;
    const naFatia = k % FATIAS;
    const amarra = naFatia === FATIAS - 1 ? Math.sin(Math.PI * limite((frac - .5) / .45, 0, 1)) : 0;
    const pressao = ativo ? limite(.25 + .65 * Math.max(0, -Math.cos(TAU * frac)) + (embucha ? .45 : 0), 0, 1) : 0;
    return { t, ativo, embucha, vel, golpes, k, frac, coluna, empurra, naFatia, amarra, pressao,
      giro: TAU * golpes, recolhe: t * vel * (embucha ? .35 : 1) * 3.1, fardoPronto: naFatia / (FATIAS - 1), modo: o.modo };
  }
  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03028EnfardadeiraV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => { const q = new T.Group(); q.name = id; g.add(q); return [id, q]; }));
    const mats = new Map(), geos = new Set();
    const vidro = Object.freeze({ transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide });
    const grupo = (pai, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); pai.add(q); return q; };
    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .66, metalness: .08, ...op }));
      const m = new T.Mesh(geo, mats.get(chave)); geos.add(geo);
      m.position.set(x, y, z); m.castShadow = !op.transparent; m.receiveShadow = true; pai.add(m); return m;
    }
    const caixa = (pai, cor, w, h, d, x = 0, y = 0, z = 0, op) => malha(pai, new T.BoxGeometry(w, h, d), cor, x, y, z, op);
    function eixo(pai, cor, r, l, x, y, z, direcao = 'y', rBase = r, op, seg = 24) {
      const m = malha(pai, new T.CylinderGeometry(r, rBase, l, seg), cor, x, y, z, op);
      if (direcao === 'x') m.rotation.z = -Math.PI / 2;
      if (direcao === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function barra(pai, cor, r, a, b, op) {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
      const m = eixo(pai, cor, r, d.length(), ...A.clone().lerp(B, .5).toArray(), 'y', r, op, 10);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
    }
    const curva = pts => new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q)));
    function chassi(pai, w, d) {
      caixa(pai, C.petroleo, w, .16, d, 0, .08, 0);
      caixa(pai, C.salvia, w - .19, .055, d - .14, 0, .1875, 0);
      for (const x of [-w / 2 + .18, w / 2 - .18]) for (const z of [-d / 2 + .18, d / 2 - .18]) eixo(pai, C.metal, .062, .038, x, .232, z, 'y', .062, undefined, 8);
    }
    function medidor(pai, x, y, z, r = .26) {
      const q = grupo(pai, x, y, z);
      eixo(q, C.petroleo, r, .1, 0, 0, 0, 'z'); eixo(q, C.creme, r * .87, .035, 0, 0, .061, 'z');
      for (let i = 0; i < 7; i++) { const k = grupo(q, 0, 0, .083); k.rotation.z = (i - 3) * .62; caixa(k, i >= 5 ? C.vermelho : C.escuro, .021, .057, .017, 0, r * .69, 0); }
      const n = grupo(q, 0, 0, .103); caixa(n, C.vermelho, .025, r * .73, .026, 0, r * .33, 0); eixo(q, C.metal, .036, .031, 0, 0, .126, 'z');
      return v => { n.rotation.z = 1.8 - 3.6 * limite(v, 0, 1); };
    }
    function luz(pai, cor, x, y, z, r = .11) {
      eixo(pai, C.escuro, r * .86, r * .48, x, y - r * .26, z);
      const lamp = malha(pai, new T.SphereGeometry(r, 12, 8), cor, x, y + r * .27, z, { emissive: cor, emissiveIntensity: .02 });
      return v => { lamp.material.emissiveIntensity = .04 + limite(v, 0, 1) * .95; };
    }

    // Base, leira de feno e roda (a da frente foi cortada para abrir a vista).
    chassi(p.base, 5.62, 2.62);
    caixa(p.base, C.terra, 1.25, .08, 1.9, 2.15, .25, .1);
    for (let i = 0; i < 9; i++) caixa(p.base, i % 2 ? C.feno : C.feno2, .5, .12, .1, 2.2 + (i % 3) * .14, .33, -.7 + i * .17).rotation.y = .4 + i * .7;
    eixo(p.base, C.escuro, .5, .26, -.35, .5, -.95, 'z'); eixo(p.base, C.metal, .27, .28, -.35, .5, -.95, 'z');
    eixo(p.base, C.metal, .06, .6, -.35, .5, -.62, 'z');
    caixa(p.base, C.petroleo, .16, .85, .16, -.35, .93, -.62);
    caixa(p.base, C.petroleo, .16, .9, .16, 1.15, .7, -.62);

    // Câmara de prensagem: canal ao longo de x, aberta para a câmera, com aro amarelo na borda do corte.
    const CY = 1.55, H = .84, D = .84, X0 = -2.2, X1 = 1.35;
    caixa(p.camara, C.salvia, X1 - X0, H + .1, .08, (X0 + X1) / 2, CY, -D / 2 - .04);
    // Piso com o vão por onde o alimentador enfia o feno (entre x = .45 e 1.1).
    caixa(p.camara, C.petroleo, .45 - X0, .08, D + .1, (X0 + .45) / 2, CY - H / 2 - .04, 0);
    caixa(p.camara, C.petroleo, X1 - 1.1, .08, D + .1, (1.1 + X1) / 2, CY - H / 2 - .04, 0);
    caixa(p.camara, C.salvia, X1 - X0, .08, D * .45, (X0 + X1) / 2, CY + H / 2 + .04, -D * .27);
    caixa(p.camara, C.creme, X1 - X0, .02, D * .52, (X0 + X1) / 2, CY + H / 2 + .04, D * .22, vidro);
    for (let i = 0; i < 8; i++) caixa(p.camara, C.petroleo, .06, H + .16, .06, X0 + .2 + i * .45, CY, -D / 2 - .1);
    for (const [y, z] of [[CY + H / 2 + .02, D / 2], [CY - H / 2 - .02, D / 2]]) barra(p.camara, C.amarelo, .03, [X0, y, z], [X1, y, z]);
    barra(p.camara, C.amarelo, .03, [X0, CY - H / 2, D / 2], [X0, CY + H / 2, D / 2]);
    barra(p.camara, C.amarelo, .03, [X1, CY - H / 2, D / 2], [X1, CY + H / 2, D / 2]);
    // Rampa de saída do fardo.
    const rampa = grupo(p.camara, X0, CY - H / 2, 0); rampa.rotation.z = .55;
    caixa(rampa, C.petroleo, .75, .06, D, -.37, 0, 0);
    for (const z of [-D / 2, D / 2]) caixa(rampa, C.salvia, .75, .12, .05, -.37, .06, z);
    barra(p.camara, C.petroleo, .05, [X0 - .5, .26, 0], [X0 - .55, CY - H / 2 - .32, 0]);

    // Volante, biela e pistão (biela-manivela: uma volta, um golpe).
    const VX = 2.25, VZ = -.55, RM = .28, LB = 1.0;
    const vol = grupo(p.volante, VX, CY, VZ);
    eixo(vol, C.cobre, .55, .12, 0, 0, 0, 'z', .55, undefined, 32);
    eixo(vol, C.petroleo, .45, .14, 0, 0, 0, 'z', .45, undefined, 32);
    for (let i = 0; i < 5; i++) { const r = grupo(vol); r.rotation.z = i * TAU / 5; caixa(r, C.cobre, .07, .42, .1, 0, .22, .02); }
    eixo(vol, C.metal, .09, .3, 0, 0, .1, 'z');
    const pino = malha(vol, new T.SphereGeometry(.07, 10, 8), C.amarelo, RM, 0, .14);
    caixa(p.volante, C.petroleo, .7, .6, .5, VX, CY - .2, -.92);
    caixa(p.volante, C.petroleo, .2, CY - .5, .2, VX, (CY - .3) / 2 + .2, VZ - .05);
    const biela = eixo(p.pistao, C.metal, .055, 1, 0, 0, 0, 'y', .055, undefined, 12);
    const pist = grupo(p.pistao, 0, CY, 0);
    caixa(pist, C.metal, .34, H - .06, D - .06, 0, 0, 0);
    caixa(pist, C.vermelho, .04, H - .1, D - .1, -.19, 0, 0);
    for (const z of [-.25, .25]) caixa(pist, C.escuro, .36, .05, .05, 0, H / 2 - .06, z);

    // Cardan da tomada de força do trator.
    const tdp = grupo(p.cardan, 2.95, 1.05, 0);
    const tubo1 = eixo(tdp, C.metal, .06, .6, -.1, 0, 0, 'x');
    const cruz = grupo(tdp, -.42, 0, 0); caixa(cruz, C.amarelo, .1, .2, .05); caixa(cruz, C.amarelo, .1, .05, .2);
    barra(p.cardan, C.metal, .065, [2.55, 1.05, 0], [VX + .2, CY - .3, -.25]);
    caixa(p.cardan, C.petroleo, .4, .4, .4, VX + .15, CY - .38, -.3);
    eixo(tdp, C.amarelo, .14, .5, -.05, 0, 0, 'x', .14, { transparent: true, opacity: .45 });

    // Recolhedor: tambor com dedos de mola girando; o feno sobe dele para o alimentador.
    const rec = grupo(p.recolhedor, 1.95, .62, 0);
    eixo(rec, C.petroleo, .18, 1.6, 0, 0, 0, 'z');
    const dedos = grupo(rec);
    for (let i = 0; i < 6; i++) for (const z of [-.6, -.2, .2, .6]) {
      const d = grupo(dedos); d.rotation.z = i * TAU / 6 + z;
      barra(d, C.amarelo, .018, [0, .17, z], [.05, .4, z]);
    }
    const capo = malha(p.recolhedor, new T.CylinderGeometry(.44, .44, 1.7, 24, 1, true, Math.PI, Math.PI * .8), C.salvia, 1.95, .62, 0, { side: T.DoubleSide });
    capo.rotation.x = Math.PI / 2;
    caixa(p.recolhedor, C.petroleo, .7, .5, .05, 1.95, .7, -.86);   // a chapa da frente foi cortada

    // Alimentador: garfos que fazem uma volta em "feijão" e enfiam o feno por baixo da câmara.
    const garfos = [0, 1, 2].map(i => {
      const q = grupo(p.alimentador, .9, 1.0, -.25 + i * .25);
      barra(q, C.cobre, .03, [0, 0, 0], [-.18, .32, 0]);
      barra(q, C.cobre, .03, [-.18, .32, 0], [-.05, .5, 0]);
      return q;
    });
    caixa(p.alimentador, C.petroleo, .9, .06, D, 1.05, CY - H / 2 - .32, 0).rotation.z = -.35;
    for (const z of [-D / 2, D / 2]) caixa(p.alimentador, C.salvia, .9, .3, .04, 1.05, CY - H / 2 - .2, z).rotation.z = -.35;

    // Agulhas (sobem por baixo para levar o barbante) e atador (discos no teto).
    const agulhas = [-.2, .2].map(z => {
      const q = grupo(p.agulhas, -.25, CY - H / 2 - .35, z);
      const arc = malha(q, new T.TorusGeometry(.62, .025, 6, 20, Math.PI * .55), C.metal, -.62, 0, 0);
      caixa(q, C.amarelo, .06, .06, .06, -.62 + .62 * Math.cos(Math.PI * .55), .62 * Math.sin(Math.PI * .55), 0);
      return q;
    });
    caixa(p.agulhas, C.petroleo, .12, .25, .7, -.25, CY - H / 2 - .4, 0);
    const discos = [-.2, .2].map(z => {
      const q = grupo(p.atador, -.75, CY + H / 2 + .2, z);
      eixo(q, C.cobre, .15, .06, 0, 0, 0, 'z', .15, undefined, 16);
      caixa(q, C.amarelo, .04, .16, .07, .1, 0, 0);
      return q;
    });
    caixa(p.atador, C.petroleo, .5, .12, .7, -.75, CY + H / 2 + .08, 0);
    eixo(p.atador, C.metal, .04, .8, -.75, CY + H / 2 + .2, 0, 'z');
    const carretel = [-.2, .2].map(z => eixo(p.atador, C.vermelho, .1, .14, .35, CY + H / 2 + .2, z * 1.6, 'z', .1, undefined, 14));

    // Fatias de feno e barbantes (uma janela de três fardos andando pela câmara e pela rampa).
    const XN = .58;                       // centro da fatia recém-prensada (encosta na face do pistão)
    const fatias = Array.from({ length: FATIAS * 3 + 1 }, (_, j) => caixa(p.fardo, j % 2 ? C.feno : C.feno2, ESP * .94, H - .16, D - .12, 0, CY, 0));
    const barbantes = Array.from({ length: 3 }, () => {
      const q = grupo(p.fardo);
      for (const z of [-.2, .2]) {
        caixa(q, C.barbante, 1, .045, .05, 0, H / 2 - .06, z);     // por cima do fardo
        caixa(q, C.barbante, 1, .045, .05, 0, -H / 2 + .06, z);
        caixa(q, C.barbante, .045, H - .12, .05, .5, 0, z);         // e pelas pontas
      }
      return q;
    });
    const palha = Array.from({ length: 16 }, (_, i) => caixa(p.recolhedor, i % 3 ? C.palha : C.feno2, .16, .025, .03, 0, 0, 0));
    const caminho = curva([[2.75, .34, .2], [2.25, .45, .1], [1.95, .95, 0], [1.45, .95, 0], [.95, 1.0, 0], [.55, CY - H / 2 + .05, 0]]);
    const pt = new T.Vector3();
    function posFatia(x) {
      if (x >= X0) return [x, CY, 0];
      const s = X0 - x;                    // na rampa: desce inclinada
      return [X0 - s * Math.cos(.55), CY - s * Math.sin(.55), .55];
    }

    const ponteiro = medidor(p.indicador, .9, 2.5, .18);
    caixa(p.indicador, C.petroleo, .14, .34, .14, .9, 2.17, .12);
    const lampada = luz(p.indicador, C.amarelo, .45, 2.2, .2);
    const contador = Array.from({ length: FATIAS }, (_, i) => caixa(p.indicador, C.escuro, .05, .1, .05, -1.95 + i * .1, CY + H / 2 + .2, D / 2));

    function animar(e) {
      vol.rotation.z = -e.giro;
      // Pino da manivela e pistão: o pistão avança (para -x) quando o pino passa por trás.
      const a = -e.giro + Math.PI, px = VX + RM * Math.cos(a), py = CY + RM * Math.sin(a);
      const traseira = px - Math.sqrt(LB * LB - (py - CY) ** 2);
      pist.position.x = traseira - .17;
      biela.position.set((px + traseira) / 2, (py + CY) / 2, VZ + .2);
      biela.scale.y = Math.hypot(px - traseira, py - CY);
      biela.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(px - traseira, py - CY, 0).normalize());
      dedos.rotation.z = e.recolhe; tdp.rotation.x = e.giro * 1.5;
      garfos.forEach((q, i) => { const u = TAU * e.frac + i * .4; q.position.set(.95 + .22 * Math.cos(u), 1.02 + .14 * Math.sin(u), q.position.z); q.rotation.z = .3 * Math.sin(u); });
      palha.forEach((m, i) => {
        const u = ciclo(i / palha.length + e.recolhe * .05);
        caminho.getPointAt(u, pt); m.position.copy(pt); m.rotation.set(i * .7, i * 1.3, u * 6);
        m.visible = e.ativo && !(e.embucha && u > .55);
      });
      // Coluna de feno: a fatia i fica em XN quando acabou de ser prensada e anda uma espessura por golpe.
      fatias.forEach((m, j) => {
        const i = e.k - j;
        const x = XN - ESP * (e.coluna - i - 1);
        const nova = i === e.k;
        m.visible = i >= 0 && (!nova || e.empurra > 0) && x > X0 - 1.1;
        const [fx, fy, rz] = posFatia(x);
        m.position.set(fx, fy, 0); m.rotation.z = rz;
        m.scale.x = nova ? 1.6 - .6 * e.empurra : 1;   // fatia solta é mais grossa até ser prensada
      });
      const fardoAtual = Math.floor(e.k / FATIAS);
      barbantes.forEach((q, j) => {
        const b = fardoAtual - 1 - j, ultima = b * FATIAS + FATIAS - 1;
        const xc = XN - ESP * (e.coluna - ultima - 1) + ESP * (FATIAS - 1) / 2;
        const [fx, fy, rz] = posFatia(xc);
        q.visible = b >= 0 && xc > X0 - 1.0;
        q.position.set(fx, fy, 0); q.rotation.z = rz; q.scale.x = ESP * FATIAS * .98;
      });
      agulhas.forEach(q => { q.rotation.z = 1.0 - 1.4 * e.amarra; });   // em repouso, abaixo da câmara
      discos.forEach((q, i) => { q.rotation.z = e.amarra * TAU * 1.5 + i; });
      carretel.forEach(m => { m.rotation.y = e.amarra * 4; });
      contador.forEach((m, i) => { m.material = mats.get(JSON.stringify([i <= e.naFatia ? C.amarelo : C.escuro, {}])) || m.material; });
      ponteiro(e.pressao); lampada(e.amarra);
    }

    function atualizar(t, controles) { const e = calcularEstado(tipo, t, controles); animar(e); return e; }
    const pois = Object.freeze(['centro', ...partes]);
    const portas = Object.freeze(['entrada', 'saida']);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        if (!q) return null;
        const b = new T.Box3().setFromObject(q);
        return b.isEmpty() ? q.getWorldPosition(new T.Vector3()) : b.getCenter(new T.Vector3());
      },
      descartar() { for (const geo of geos) geo.dispose(); for (const m of mats.values()) m.dispose(); },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03028EnfardadeiraV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03028EnfardadeiraV1"]=a;})();
;(function(){if(typeof K["MPM03028EnfardadeiraV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03028EnfardadeiraV1",true);
