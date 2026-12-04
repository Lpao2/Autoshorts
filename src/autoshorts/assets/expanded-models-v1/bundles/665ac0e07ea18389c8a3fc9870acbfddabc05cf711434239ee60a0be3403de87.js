;(function(){if(Object.hasOwn(K,"MPM03029ColhedoraCanaV1")||Object.hasOwn(window,"MPM03029ColhedoraCanaV1"))throw Error("Expanded namespace occupied: "+"MPM03029ColhedoraCanaV1");})();
/* Acervo 3D: MPM03029ColhedoraCanaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03029ColhedoraCanaV1 && root.MPM03029ColhedoraCanaV1 !== api) throw Error('namespace ocupado'); root.MPM03029ColhedoraCanaV1 = api; }
})(globalThis, function () {
  'use strict';
  // Colhedora de cana em corte (Colheita 3D). A máquina avança para +x: a cana em pé entra pela direita, vira
  // toletes no picador e sobe pelo elevador da esquerda. Frente da câmera = +z (a lateral da frente foi cortada).
  const partes = Object.freeze(['base', 'esteira', 'despontador', 'divisores', 'corte_base', 'rolos', 'picador', 'extrator', 'elevador', 'cabine', 'cana', 'indicador']);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'extrator_parado']);
  const modos = Object.freeze(['demo']);
  const C = Object.freeze({ creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, vermelho: 0xc8553d, terra: 0x8d816b, cana: 0xb7b25a, no: 0x8a8440, folha: 0x7fa05a, palha: 0xc4b27a, tolete: 0xd1c27a });
  const TAU = Math.PI * 2, NCANA = 7, TOLETES = 4;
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
  function calcularEstado(tipo, t, controles) {
    const o = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = o.ligado, parado = ativo && o.falha === 'extrator_parado';
    const vel = ativo ? o.comando : 0;
    return { t, ativo, parado, vel, avanco: t * vel * .075 + .21, giro: t * vel * TAU * .9, esteiraAnda: t * vel * .55,
      impureza: ativo ? (parado ? .82 + .06 * Math.sin(t * 2.3) : .14 + .04 * Math.sin(t * 1.7)) : 0, modo: o.modo };
  }
  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03029ColhedoraCanaV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => { const q = new T.Group(); q.name = id; g.add(q); return [id, q]; }));
    const mats = new Map(), geos = new Set();
    const vidro = Object.freeze({ transparent: true, opacity: .36, depthWrite: false, side: T.DoubleSide });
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
    const tubo = (pai, cor, r, pts, op, seg = 40) => malha(pai, new T.TubeGeometry(curva(pts), seg, r, 8, false), cor, 0, 0, 0, op);
    function chassi(pai, w, d) {
      caixa(pai, C.petroleo, w, .16, d, 0, .08, 0);
      caixa(pai, C.salvia, w - .19, .055, d - .14, 0, .1875, 0);
      for (const x of [-w / 2 + .18, w / 2 - .18]) for (const z of [-d / 2 + .18, d / 2 - .18]) eixo(pai, C.metal, .062, .038, x, .232, z, 'y', .062, undefined, 8);
    }
    function medidor(pai, x, y, z, r = .25) {
      const q = grupo(pai, x, y, z);
      eixo(q, C.petroleo, r, .1, 0, 0, 0, 'z'); eixo(q, C.creme, r * .87, .035, 0, 0, .061, 'z');
      for (let i = 0; i < 7; i++) { const k = grupo(q, 0, 0, .083); k.rotation.z = (i - 3) * .62; caixa(k, i >= 5 ? C.vermelho : C.escuro, .021, .057, .017, 0, r * .69, 0); }
      const n = grupo(q, 0, 0, .103); caixa(n, C.vermelho, .025, r * .73, .026, 0, r * .33, 0); eixo(q, C.metal, .036, .031, 0, 0, .126, 'z');
      return v => { n.rotation.z = 1.8 - 3.6 * limite(v, 0, 1); };
    }
    function luz(pai, cor, x, y, z, r = .1) {
      eixo(pai, C.escuro, r * .86, r * .48, x, y - r * .26, z);
      const lamp = malha(pai, new T.SphereGeometry(r, 12, 8), cor, x, y + r * .27, z, { emissive: cor, emissiveIntensity: .02 });
      return v => { lamp.material.emissiveIntensity = .04 + limite(v, 0, 1) * .95; };
    }
    function moldura(pai, pts) { for (let i = 0; i < pts.length - 1; i++) barra(pai, C.amarelo, .028, pts[i], pts[i + 1]); }

    // Base e o talhão de cana na frente da máquina.
    chassi(p.base, 5.7, 2.6);
    caixa(p.base, C.terra, 1.15, .08, 2.2, 2.3, .25, 0);
    for (let i = 0; i < 6; i++) caixa(p.base, C.palha, .3, .03, .06, 1.95 + (i % 3) * .35, .3, -.8 + i * .32).rotation.y = i * 1.1;

    // Esteira (só a de trás: a da frente foi cortada) e o chassi da colhedora.
    const ZE = -.95;
    for (const [x, r] of [[-1.25, .3], [1.15, .3], [-.05, .22], [.55, .22], [-.65, .22]]) eixo(p.esteira, C.metal, r, .3, x, .55, ZE, 'z', r, undefined, 18);
    const rodasEsteira = [-1.25, 1.15].map(x => { const q = grupo(p.esteira, x, .55, ZE + .17); for (let i = 0; i < 4; i++) { const r = grupo(q); r.rotation.z = i * TAU / 8; caixa(r, C.escuro, .5, .05, .04); } return q; });
    const garras = Array.from({ length: 22 }, () => caixa(p.esteira, C.escuro, .16, .07, .34, 0, 0, ZE));
    const laco = curva([[-1.25, .25, ZE], [1.15, .25, ZE], [1.47, .55, ZE], [1.15, .86, ZE], [-1.25, .86, ZE], [-1.57, .55, ZE], [-1.25, .25, ZE]]);
    caixa(p.base, C.petroleo, 2.9, .14, .22, -.05, .98, ZE + .3);
    caixa(p.base, C.salvia, 3.0, 1.15, .07, .2, 1.55, -.62);                   // parede de trás do corpo
    caixa(p.base, C.petroleo, 3.0, .1, 1.24, .2, 2.16, 0);                     // teto
    caixa(p.base, C.petroleo, .14, 1.5, .14, -1.25, 1.35, -.55);
    caixa(p.base, C.petroleo, .14, 1.0, .14, 1.62, 1.62, -.55);
    moldura(p.base, [[-1.3, .98, .62], [-1.3, 2.12, .62], [1.7, 2.12, .62], [1.7, 1.05, .62]]);   // aro amarelo do corte

    // Cabine do operador, em cima à direita.
    caixa(p.cabine, C.petroleo, .8, .08, .9, 1.25, 2.24, -.05);
    caixa(p.cabine, C.creme, .74, .62, .84, 1.25, 2.58, -.05, vidro);
    for (const x of [.88, 1.62]) for (const z of [-.47, .37]) caixa(p.cabine, C.petroleo, .05, .66, .05, x, 2.58, z);
    caixa(p.cabine, C.petroleo, .84, .07, .94, 1.25, 2.92, -.05);
    caixa(p.cabine, C.escuro, .2, .25, .2, 1.15, 2.4, -.2);
    eixo(p.cabine, C.escuro, .09, .03, 1.38, 2.52, -.15, 'x');

    // Despontador: tambor com facas que corta a ponta (o palmito) da cana antes de ela entrar.
    barra(p.despontador, C.petroleo, .05, [1.62, 2.15, -.3], [2.25, 2.05, -.3]);
    const desp = grupo(p.despontador, 2.32, 2.0, 0);
    eixo(desp, C.metal, .07, 1.1, 0, 0, 0, 'z');
    const facasDesp = grupo(desp);
    for (let i = 0; i < 3; i++) { const r = grupo(facasDesp); r.rotation.z = i * TAU / 3; caixa(r, C.amarelo, .05, .26, 1.0, 0, .15, 0); }

    // Divisores de linha: dois cones com espiral que levantam a cana tombada.
    const divisores = [-.55, .55].map(z => {
      const q = grupo(p.divisores, 2.15, .82, z); q.rotation.z = .55;
      const corpo = grupo(q);
      eixo(corpo, C.salvia, .07, 1.05, 0, 0, 0, 'y', .19, z > 0 ? vidro : undefined, 16);   // o da frente é de vidro: deixa ver o corte de base
      const hel = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * TAU * 3, r = .09 + .12 * (1 - u); hel.push([r * Math.cos(a), -.5 + u, r * Math.sin(a)]); }
      tubo(corpo, C.amarelo, .022, hel, undefined, 80);
      return corpo;
    });

    // Corte de base: dois discos horizontais com facas, rente ao chão.
    const discos = [-.24, .24].map(z => {
      const q = grupo(p.corte_base, 1.78, .38, z);
      eixo(q, C.metal, .28, .04, 0, 0, 0, 'y', .28, undefined, 28);
      for (let i = 0; i < 5; i++) { const r = grupo(q); r.rotation.y = i * TAU / 5; caixa(r, C.amarelo, .2, .025, .06, .33, 0, 0); }
      eixo(q, C.petroleo, .05, .5, 0, .25, 0);
      return q;
    });
    caixa(p.corte_base, C.petroleo, .4, .12, 1.0, 1.78, .72, -.1);

    // Rolos: levantador e pares alimentadores que puxam a cana deitada até o picador.
    const linhaRolos = x => .55 + (1.55 - x) * .3;       // a cana sobe um pouco até o picador
    const rolos = [];
    for (const x of [1.45, 1.15, .85, .55]) for (const s of [-1, 1]) {
      const q = grupo(p.rolos, x, linhaRolos(x) + s * .17, 0);
      eixo(q, s > 0 ? C.salvia : C.metal, .1, .95, 0, 0, 0, 'z', .1, undefined, 16);
      for (let i = 0; i < 4; i++) { const r = grupo(q); r.rotation.z = i * TAU / 4; caixa(r, C.escuro, .03, .23, .95); }
      rolos.push([q, s]);
    }

    // Picador: dois tambores com facas, girando um contra o outro.
    const XP = .22, YP = linhaRolos(.22);
    const picador = [-1, 1].map(s => {
      const q = grupo(p.picador, XP, YP + s * .2, 0);
      eixo(q, C.cobre, .16, .95, 0, 0, 0, 'z', .16, undefined, 24);
      for (let i = 0; i < 2; i++) { const r = grupo(q); r.rotation.z = i * Math.PI; caixa(r, C.amarelo, .05, .2, .9, 0, .2, 0); }
      return [q, s];
    });
    caixa(p.picador, C.petroleo, .62, .1, 1.0, XP, YP + .48, -.05);

    // Extrator primário: coifa com ventilador que sopra a palha para fora, acima da entrada do elevador.
    const XE = -.42, YE = 1.75;
    const coifa = malha(p.extrator, new T.CylinderGeometry(.42, .42, .55, 28, 1, true, Math.PI / 2, Math.PI), C.salvia, XE, YE, 0, { side: T.DoubleSide });
    for (const y of [YE - .27, YE + .27]) { const a = malha(p.extrator, new T.TorusGeometry(.42, .02, 6, 28, Math.PI), C.amarelo, XE, y, 0); a.rotation.x = Math.PI / 2; a.rotation.z = Math.PI; }
    tubo(p.extrator, C.salvia, .2, [[XE, YE + .27, -.1], [XE, YE + .7, -.15], [XE + .35, YE + .95, -.15]], { side: T.DoubleSide }, 20);
    const helice = grupo(p.extrator, XE, YE, 0);
    eixo(helice, C.metal, .06, .16, 0, 0, 0);
    for (let i = 0; i < 4; i++) { const r = grupo(helice); r.rotation.y = i * TAU / 4; const pa = caixa(r, C.cobre, .34, .02, .12, .19, 0, 0); pa.rotation.x = .35; }

    // Elevador: esteira inclinada de taliscas levando os toletes para o transbordo.
    const P0 = new T.Vector3(-.3, .95, 0), P1 = new T.Vector3(-2.55, 2.85, 0), dir = P1.clone().sub(P0), LE = dir.length(); dir.normalize();
    const ang = Math.atan2(dir.y, dir.x);
    const ele = grupo(p.elevador, (P0.x + P1.x) / 2, (P0.y + P1.y) / 2, 0); ele.rotation.z = ang;
    caixa(ele, C.petroleo, LE + .3, .08, .9, 0, -.18, 0);
    caixa(ele, C.salvia, LE + .3, .3, .05, 0, -.05, -.45);
    caixa(ele, C.creme, LE + .3, .3, .02, 0, -.05, .45, vidro);
    barra(ele, C.amarelo, .025, [-(LE + .3) / 2, .1, .46], [(LE + .3) / 2, .1, .46]);
    const taliscas = Array.from({ length: 14 }, () => caixa(ele, C.escuro, .04, .12, .82, 0, -.08, 0));
    caixa(p.elevador, C.petroleo, .14, 1.9, .14, -1.9, 1.15, -.4);
    barra(p.elevador, C.petroleo, .05, [-1.9, 2.0, -.4], [-1.95, 2.35, -.1]);
    const capelo = grupo(p.elevador, P1.x + .05, P1.y + .2, 0);
    eixo(capelo, C.salvia, .26, .4, 0, 0, 0, 'y', .3, undefined, 20);
    const helice2 = grupo(capelo, 0, .05, 0);
    for (let i = 0; i < 3; i++) { const r = grupo(helice2); r.rotation.y = i * TAU / 3; caixa(r, C.cobre, .22, .02, .08, .12, 0, 0); }

    // Cana: colmos em pé (com nós e ponteiro de folhas), deitados nos rolos, e toletes no elevador.
    const colmos = Array.from({ length: NCANA }, (_, i) => {
      const q = grupo(p.cana);
      const haste = grupo(q);
      eixo(haste, C.cana, .045, 1.6, 0, .8, 0, 'y', .05, undefined, 10);
      for (let k = 1; k < 5; k++) eixo(haste, C.no, .056, .035, 0, k * .32, 0, 'y', .056, undefined, 10);
      const ponta = grupo(q, 0, 1.6, 0);
      for (let k = 0; k < 4; k++) { const f = caixa(ponta, C.folha, .04, .55, .12, 0, .22, 0); f.rotation.set(.5 * Math.cos(k * 1.7 + i), k * 1.6, .5 * Math.sin(k * 1.7 + i)); }
      return { q, haste, ponta };
    });
    const toletes = Array.from({ length: NCANA * TOLETES }, () => { const m = eixo(p.cana, C.tolete, .05, .3, 0, 0, 0, 'y', .05, undefined, 10); return m; });
    const palhas = Array.from({ length: 16 }, (_, i) => caixa(p.cana, i % 2 ? C.palha : C.folha, .14, .02, .06, 0, 0, 0));
    const naEsteira = Array.from({ length: 6 }, (_, i) => caixa(p.cana, C.palha, .16, .02, .08, 0, 0, 0));

    const ponteiro = medidor(p.indicador, .35, 2.6, .25);
    caixa(p.indicador, C.petroleo, .14, .3, .14, .35, 2.32, .2);
    const lampada = luz(p.indicador, C.amarelo, -.1, 2.4, .25);
    const pt = new T.Vector3(), up = new T.Vector3(0, 1, 0), xdir = new T.Vector3(1, 0, 0);

    function animar(e) {
      facasDesp.rotation.z = -e.giro * 2.2;
      divisores.forEach((q, i) => { q.rotation.y = (i ? -1 : 1) * e.giro * 1.4; });
      discos.forEach((q, i) => { q.rotation.y = (i ? -1 : 1) * e.giro * 3.5; });
      rolos.forEach(([q, s]) => { q.rotation.z = s * e.giro * 2.2; });
      picador.forEach(([q, s]) => { q.rotation.z = s * e.giro * 5; });
      helice.rotation.y = e.parado ? 0 : e.giro * 6; helice2.rotation.y = e.giro * 5;
      rodasEsteira.forEach(q => { q.rotation.z = -e.esteiraAnda * 3; });
      garras.forEach((m, i) => {
        const u = ciclo(i / garras.length - e.esteiraAnda * .12); laco.getPointAt(u, pt); m.position.copy(pt);
        const tg = laco.getTangentAt(u); m.rotation.z = Math.atan2(tg.y, tg.x);
      });
      taliscas.forEach((m, i) => { m.position.x = (ciclo(i / taliscas.length + e.avanco * 2.2) - .5) * LE; });
      // Cada colmo percorre: em pé até o corte de base, deitado nos rolos, picado em toletes no elevador.
      colmos.forEach(({ q, haste, ponta }, i) => {
        const s = ciclo(i / NCANA + e.avanco);
        q.visible = e.ativo || s < .4;
        if (s < .4) {
          const x = 2.85 - (s / .4) * 1.08;                 // em pé, chegando
          q.position.set(x, .3, ((i * 37) % 5 - 2) * .1); q.rotation.set(0, 0, 0); haste.scale.y = 1;
          ponta.visible = x > 2.36;                         // o despontador já cortou a ponta
        } else if (s < .72) {
          const u = (s - .4) / .32, pe = 1.77 - u * (1.77 - (XP - 1.6));   // o pé da cana anda pelos rolos
          const picado = Math.max(0, XP - pe);                               // o picador consome o que passou dele
          const tomb = suave(u * 5);                                         // tomba logo depois do corte de base
          q.position.set(Math.max(pe, XP), linhaRolos(Math.max(pe, XP)) * tomb + .3 * (1 - tomb), 0);
          q.rotation.set(0, 0, -Math.PI / 2 * tomb);
          haste.scale.y = Math.max(.04, (1.6 - picado) / 1.6); ponta.visible = false;
        } else { q.visible = false; q.position.set(XP, YP, 0); q.rotation.set(0, 0, 0); haste.scale.y = 1; ponta.visible = false; }   // pose fixa: o quadro não depende do anterior
      });
      toletes.forEach((m, j) => {
        const i = Math.floor(j / TOLETES), k = j % TOLETES, s = ciclo(i / NCANA + e.avanco);
        const w = (s - .56) / .36 - k * .06;
        m.visible = e.ativo && s >= .56 && w >= 0 && w <= 1;
        pt.copy(P0).addScaledVector(dir, w * LE); m.position.set(pt.x, pt.y + .1, -.25 + k * .17);
        m.quaternion.setFromUnitVectors(up, xdir); m.rotateX(k * .9);
      });
      // Palha: sai pela coifa do extrator; com o extrator parado, sobe junto com os toletes.
      palhas.forEach((m, j) => {
        const u = ciclo(j / palhas.length + e.t * .45 * e.vel);
        if (!e.parado) m.position.set(XE + .35 * u + .1 * Math.sin(j * 2.1 + u * 5), YE + .2 + 1.3 * u, -.1 + .3 * Math.sin(j * 1.3));
        else { pt.copy(P0).addScaledVector(dir, u * LE); m.position.set(pt.x, pt.y + .16, -.35 + (j % 5) * .17); }
        m.rotation.set(j + u * 9, j * 2.3, u * 7); m.visible = e.ativo;
      });
      naEsteira.forEach((m, j) => { const u = ciclo(j / 6 + e.t * .1); m.position.set(2.85 - u * 1.0, .31, -.9 + j * .35); m.rotation.y = j * 1.7; m.visible = e.ativo; });
      ponteiro(e.impureza); lampada(e.ativo ? .6 + .4 * Math.sin(e.giro * 2) ** 2 : 0);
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
;(function(){const a=window["MPM03029ColhedoraCanaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03029ColhedoraCanaV1"]=a;})();
;(function(){if(typeof K["MPM03029ColhedoraCanaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03029ColhedoraCanaV1",true);
