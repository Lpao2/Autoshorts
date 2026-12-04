;(function(){if(Object.hasOwn(K,"MPM03072InjetoraPlasticoV1")||Object.hasOwn(window,"MPM03072InjetoraPlasticoV1"))throw Error("Expanded namespace occupied: "+"MPM03072InjetoraPlasticoV1");})();
/* Acervo 3D: MPM03072InjetoraPlasticoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03072InjetoraPlasticoV1 && root.MPM03072InjetoraPlasticoV1 !== api) throw Error('namespace ocupado'); root.MPM03072InjetoraPlasticoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","funil","motor","rosca","cilindro","aquecimento","bico","molde_fixo","molde_movel","extrator","calha","peca","indicador","fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["funil","calha"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bico_obstruido']);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, f) => a + (b - a) * f;
  const suave = n => {
    const f = limite(n);
    return f * f * (3 - 2 * f);
  };
  const entre = (n, a, b) => suave((n - a) / (b - a));
  const { claro, salvia, petroleo, escuro, metal, cobre, dourado, laranja, brasa, azul, branco, vermelho } = {
    claro: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, dourado: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  };

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const fase = volta(tempo / 6.1 + .215);
    const bloqueado = ativo && c.falha === 'bico_obstruido';
    const fecha = entre(fase, .16, .29) - entre(fase, .50, .68);
    const pressao = entre(fase, .29, .38) - entre(fase, .46, .52);
    const ejetar = entre(fase, .705, .765) - entre(fase, .79, .83);
    const giro = (Math.floor(tempo / 6.1 + .215) + entre(fase, 0, .22) * .65 + entre(fase, .80, 1) * .35) * TAU * 2;
    return { ativo, tempo, fase, bloqueado, abertura: .48 * (1 - fecha), pressao, ejetar, giro };
  }
  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), delta = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(limite(a.x, -w / 2 + b, w / 2 - b), limite(a.y, -h / 2 + b, h / 2 - b), limite(a.z, -d / 2 + b, d / 2 - b));
      delta.subVectors(a, q).normalize();
      a.copy(q).addScaledVector(delta, b);
      p.setXYZ(i, a.x, a.y, a.z);
      n.setXYZ(i, delta.x, delta.y, delta.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03072InjetoraPlasticoV1';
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
    const aco = { roughness: .46, metalness: .27 };
    function malha(pai, geo, cor, x, y, z, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op, raio) {
      return malha(q, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function cil(q, cor, r, h, x, y, z, eixo = 'y', fundo = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', arco = TAU, op = aco, n = 28) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, n, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .039) {
      return cil(q, metal, r, .036, x, y, z, eixo, r, 6);
    }
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    function orientar(m, a, b, escala = false) {
      m.position.copy(a).lerp(b, .5);
      const v = b.clone().sub(a);
      if (escala) m.scale.y = v.length();
      m.quaternion.setFromUnitVectors(vertical, v.normalize());
    }
    function barra(q, cor, w, d, a, b, op) {
      const av = V(a), bv = V(b);
      const m = caixa(q, cor, w, av.distanceTo(bv), d, 0, 0, 0, op);
      orientar(m, av, bv);
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 6, false), cor, 0, 0, 0, op);
    }
    function torno(q, cor, perfil, x, y, z, eixo = 'y', op, arco = TAU, inicio = 0, n = 36) {
      const m = malha(q, new T.LatheGeometry(perfil.map(([r, h]) => new T.Vector2(r, h)), n, inicio, arco), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      return m;
    }
    function perfil(q, cor, pontos, z, profundidade, op) {
      const forma = new T.Shape(pontos.map(([x, y]) => new T.Vector2(x, y)));
      return malha(q, new T.ExtrudeGeometry(forma, { depth: profundidade, bevelEnabled: true,
        bevelThickness: .014, bevelSize: .014, bevelSegments: 1, curveSegments: 1 }), cor, 0, 0, z, op);
    }
    function base(w, d, h = .19) {
      for (const z of [-d / 2 + .115, d / 2 - .115]) {
        caixa(p.base, petroleo, w, h, .23, 0, h / 2, z);
        caixa(p.base, salvia, w - .10, .037, .205, 0, h + .012, z);
        for (const x of [-w / 2 + .15, w / 2 - .15]) parafuso(p.base, x, h + .037, z, 'y');
      }
      for (const x of [-w / 2 + .24, w / 2 - .24]) caixa(p.base, petroleo, .23, h, d - .22, x, h / 2, 0);
    }
    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, petroleo, r, .10, 0, 0, 0, 'z');
      cil(q, claro, r * .88, .029, 0, 0, .056, 'z');
      anel(q, dourado, r * .94, .012, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const marca = grupo(q, 0, 0, .079);
        marca.rotation.z = 2.05 - i * 4.10 / 6;
        caixa(marca, i > 4 ? brasa : escuro, .014, r * .15, .012, 0, r * .72, 0);
      }
      const agulha = grupo(q, 0, 0, .096);
      caixa(agulha, vermelho, .018, r * .82, .018, 0, r * .30, 0);
      cil(q, metal, r * .13, .027, 0, 0, .111, 'z');
      return agulha;
    }
    const esfera = new T.SphereGeometry(1, 10, 8);
    function luz(cor, intensidade) {
      return { emissive: cor, emissiveIntensity: intensidade };
    }
    function pontos(q, quantidade, r, cor, op) {
      return Array.from({ length: quantidade }, () => {
        const m = malha(q, esfera, cor, 0, 0, 0, op);
        m.scale.setScalar(r);
        return m;
      });
    }

    const altura = 1.62, zEixo = -.04;
    base(5.65, 2.55);
    caixa(p.base, petroleo, 5.30, .42, 1.65, 0, .425, -.11);
    caixa(p.base, salvia, 5.28, .11, 1.70, 0, .678, -.10);
    for (const x of [-2.03, -.88, .32, 1.45, 2.23]) {
      caixa(p.base, salvia, x === 2.23 ? .65 : .94, .295, .061, x, .438, .742);
      parafuso(p.base, x + .235, .438, .79, 'z', .027);
      if (x < 0) for (let i = 0; i < 5; i++) caixa(p.base, petroleo, .309, .018, .027, x - .10, .344 + i * .042, .778);
    }
    for (const x of [-1.95, -.57, .72, 2.16]) caixa(p.base, petroleo, .23, .51, .71, x, .97, -.23);

    const fx = -1.57;
    perfil(p.funil, salvia, [[fx - .59, 3.13], [fx + .59, 3.13], [fx + .22, 2.18], [fx - .22, 2.18]], -.57, .12);
    for (const lado of [-1, 1]) {
      const x0 = fx + lado * .59, x1 = fx + lado * .223;
      perfil(p.funil, lado < 0 ? petroleo : salvia,
        [[x0, 3.13], [x0 - lado * .11, 3.13], [x1 - lado * .09, 2.18], [x1, 2.18]], -.45, .92);
      barra(p.funil, dourado, .062, .062, [x1, 2.18, .49], [x0, 3.13, .49]);
      barra(p.funil, metal, .071, .062, [x0, 3.13, -.56], [x0, 3.13, .49]);
      parafuso(p.funil, x0 - lado * .06, 3.07, .525, 'z', .03);
    }
    caixa(p.funil, cobre, .45, .156, .94, fx, 2.10, -.013);
    caixa(p.funil, salvia, .27, .27, .45, fx, 1.919, -.09);
    caixa(p.funil, dourado, .37, .046, .056, fx, 2.19, .50);

    const mx = -2.26;
    cil(p.motor, salvia, .328, .62, mx, altura, zEixo, 'x');
    for (let i = 0; i < 9; i++) anel(p.motor, petroleo, .326, .021, mx - .265 + .058 * i, altura, zEixo, 'x');
    cil(p.motor, metal, .229, .121, -1.89, altura, zEixo, 'x');
    caixa(p.motor, salvia, .44, .20, .25, mx, 1.63, .296);
    for (const x of [mx - .16, mx + .156]) parafuso(p.motor, x, 1.63, .438, 'z', .034);
    const acoplador = grupo(p.motor, -1.89, altura, zEixo);
    caixa(acoplador, dourado, .112, .122, .05, 0, .105, .132);

    const inicio = -1.866, fim = .54;
    const boca = .356;
    // O perfil da meia camisa deixa a hélice livre na direção da câmera.
    const meia = { ...aco, side: T.DoubleSide };
    torno(p.cilindro, salvia, [[boca, inicio], [boca, fim], [.302, fim], [.302, inicio], [boca, inicio]],
      0, altura, zEixo, 'x', meia, Math.PI, Math.PI / 2, 34);
    for (const y of [altura - boca, altura + boca]) {
      barra(p.cilindro, dourado, .049, .051, [inicio, y, zEixo + .02], [fim, y, zEixo + .02]);
      for (let i = 0; i < 7; i++) parafuso(p.cilindro, -1.75 + .359 * i, y, zEixo + .051, 'z', .025);
    }
    for (const x of [-1.79, .49]) {
      const ane = anel(p.cilindro, metal, .342, .034, x, altura, zEixo, 'x', Math.PI);
      ane.rotateZ(Math.PI / 2);
    }

    const rosca = grupo(p.rosca, 0, altura, zEixo);
    cil(rosca, metal, .174, 2.20, -.694, 0, 0, 'x', .118, 26);
    const fios = [];
    for (let i = 0; i <= 96; i++) {
      const u = i / 96, a = TAU * 6.0 * u, x = mistura(-1.76, .40, u);
      fios.push([x, .246 * Math.cos(a), .246 * Math.sin(a)]);
    }
    tubo(rosca, cobre, .056, curva(fios), 115, aco);
    cil(rosca, metal, .088, .18, .43, 0, 0, 'x', .161, 24);

    const cores = [cobre, 0xca9269, 0xd59a72, 0xda9b73];
    const faixas = [];
    for (let i = 0; i < 4; i++) {
      const x = -1.16 + i * .446;
      const faixa = torno(p.aquecimento, cores[i], [[.362, -.108], [.395, -.108], [.395, .108], [.362, .108]],
        x, altura, zEixo, 'x', meia, Math.PI * .99, Math.PI * .502, 24);
      for (const l of [-1, 1]) {
        caixa(p.aquecimento, cores[i], .21, .083, .115, x, altura + l * .367, .007);
        parafuso(p.aquecimento, x, altura + l * .372, .078, 'z', .027);
      }
      caixa(p.aquecimento, petroleo, .105, .11, .13, x, 2.055, -.09);
      tubo(p.aquecimento, petroleo, .018, curva([[x, 2.10, -.11], [x, 2.20, -.22], [x - .04, 2.19, -.50]]), 9);
      faixas.push({ malha: faixa, fria: new T.Color(cores[i]), quente: new T.Color(0xe8aa79) });
    }
    cil(p.bico, metal, .24, .13, .561, altura, zEixo, 'x', .31);
    cil(p.bico, cobre, .081, .26, .712, altura, zEixo, 'x', .19);
    anel(p.bico, dourado, .09, .024, .837, altura, zEixo, 'x');

    const zMolde = .024;
    const verdeMolde = 0x5f857e;
    const fixa = grupo(p.molde_fixo, .948, altura, zMolde);
    const movel = grupo(p.molde_movel, 1.296, altura, zMolde);
    function portaMolde(q, lado) {
      caixa(q, verdeMolde, .16, 1.18, 1.14, lado * -.05, 0, -.11);
      for (const y of [-.46, .46]) {
        caixa(q, metal, .224, .194, 1.13, lado * .018, y, -.11);
        caixa(q, dourado, .20, .043, .075, lado * .015, y, .499);
        parafuso(q, lado * .042, y, .479, 'z', .04);
      }
      caixa(q, cobre, .14, .72, .20, lado * .019, 0, -.623);
    }
    portaMolde(fixa, 1);
    portaMolde(movel, -1);
    torno(fixa, cobre, [[.09, -.059], [.20, .027], [.292, .101], [.327, .129], [.327, .175], [.374, .175]],
      0, 0, 0, 'x', meia, Math.PI * 1.18, Math.PI * .41);
    torno(movel, metal, [[.0, -.14], [.16, -.14], [.237, -.095], [.275, -.025], [.275, .046], [.356, .051]],
      0, 0, 0, 'x', meia, Math.PI * 1.24, Math.PI * .38);
    caixa(p.base, petroleo, .28, 1.17, 1.36, 2.29, altura - .03, -.14);
    for (const y of [1.14, 2.09]) for (const z of [-.66, .52]) {
      if (y > 2 && z > 0) continue;
      cil(p.molde_fixo, metal, .048, 1.42, 1.548, y, z, 'x');
      parafuso(p.base, 2.37, y, z, 'x', .08);
    }
    const haste = grupo(p.extrator, 0, altura, zMolde);
    cil(haste, cobre, .105, .46, .28, 0, 0, 'x');
    cil(p.extrator, salvia, .18, .42, 2.311, altura, zMolde, 'x');
    for (const y of [-.174, .174]) cil(haste, dourado, .037, .33, .08, y, .14, 'x');
    anel(p.extrator, dourado, .165, .021, 2.516, altura, zMolde, 'x');

    const calha = grupo(p.calha, 1.19, .914, .54);
    calha.rotation.x = .39;
    caixa(calha, salvia, .74, .082, 1.14, 0, 0, 0);
    for (const x of [-.35, .35]) {
      caixa(calha, petroleo, .061, .183, 1.14, x, .075, 0);
      caixa(calha, dourado, .067, .043, 1.14, x, .179, 0);
    }
    for (let i = 0; i < 7; i++) caixa(calha, metal, .622, .024, .026, 0, .049, -.447 + i * .15);

    const corPeca = 0x86b7c2;
    const produto = grupo(p.peca, 0, altura, zMolde);
    torno(produto, corPeca, [[0, -.06], [.218, -.06], [.258, -.018], [.259, .103], [.222, .103], [.219, .013], [0, .013]],
      0, 0, 0, 'x', meia);
    for (let i = 0; i < 18; i++) {
      const a = i * TAU / 18, q = grupo(produto);
      q.rotation.x = a;
      caixa(q, 0xa9cdd0, .091, .036, .026, .054, .252, 0);
    }
    const amostra = produto.clone();
    amostra.position.set(1.92, .69, 1.0);
    amostra.rotation.z = -Math.PI / 2;
    p.peca.add(amostra);
    caixa(p.calha, salvia, .65, .08, .62, 1.92, .60, .99);
    for (const x of [1.605, 2.235]) caixa(p.calha, dourado, .051, .115, .62, x, .643, .99);
    const agulha = medidor(2.30, 2.56, .52, .235);
    barra(p.indicador, petroleo, .092, .099, [2.28, 1.86, .48], [2.30, 2.54, .52]);

    const pellets = pontos(p.fluxo, 15, .05, 0xd3a978);
    const fundido = pontos(p.fluxo, 13, .045, 0xe6a279, luz(0xe6a279, .29));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const avanco = e.bloqueado ? e.pressao * .04 : e.pressao * .18;
      rosca.position.x = avanco;
      rosca.rotation.x = e.giro;
      acoplador.rotation.x = e.giro;
      movel.position.x = 1.296 + e.abertura;
      haste.position.x = movel.position.x - .08 - e.ejetar * .23;
      agulha.rotation.z = 2.05 - 4.10 * (e.ativo ? (e.bloqueado ? .25 + e.pressao * .75 : .10 + e.pressao * .78) : 0);
      faixas.forEach(({ malha: m, fria, quente }, i) => {
        m.material.color.copy(fria).lerp(quente, e.ativo ? .14 + e.pressao * (.20 + i * .16) : 0);
      });
      const cai = entre(e.fase, .746, .832), desliza = entre(e.fase, .832, .97);
      produto.visible = !e.bloqueado && e.fase >= .52;
      produto.position.set(mistura(movel.position.x - .19, 1.16, cai), altura - .65 * cai - .279 * desliza, zMolde + .64 * cai + .68 * desliza);
      produto.rotation.set(0, 1.4 * desliza, -1.54 * cai);
      pellets.forEach((m, i) => {
        const u = volta(e.tempo * .86 + i / pellets.length);
        const espalha = ((i * 37) % 11 - 5) * .067 * (1 - u);
        m.position.set(fx + espalha, mistura(3.11, 1.80, u), .27 - .13 * u);
        m.rotation.set(u * 5, 3 * u, i);
        m.visible = e.ativo;
      });
      fundido.forEach((m, i) => {
        const u = volta(e.tempo * .58 + i / fundido.length);
        const a = (u * 6 + .12) * TAU + e.giro;
        const passa = u > .84;
        m.position.set(mistura(-1.53, .84, u), altura + (passa ? 0 : .22 * Math.cos(a)), zEixo + (passa ? .055 : .145 + .087 * Math.sin(a)));
        m.visible = e.ativo && (!passa || e.pressao > .14 && !e.bloqueado);
      });
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const mat of mats.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03072InjetoraPlasticoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03072InjetoraPlasticoV1"]=a;})();
;(function(){if(typeof K["MPM03072InjetoraPlasticoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03072InjetoraPlasticoV1",true);
