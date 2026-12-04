;(function(){if(Object.hasOwn(K,"MPM03073BracoRoboticoV1")||Object.hasOwn(window,"MPM03073BracoRoboticoV1"))throw Error("Expanded namespace occupied: "+"MPM03073BracoRoboticoV1");})();
/* Acervo 3D: MPM03073BracoRoboticoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03073BracoRoboticoV1 && root.MPM03073BracoRoboticoV1 !== api) throw Error('namespace ocupado'); root.MPM03073BracoRoboticoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","mesa_giratoria","ombro","cotovelo","antebraco","punho","flange","garra","alimentador","bandeja","peca","indicador"]);
  const efeitos = Object.freeze([]);
  const portas = Object.freeze(["alimentador","bandeja"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'garra_aberta']);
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
    const fase = volta(tempo / 6.0 + .07);
    const passagem = entre(fase, .32, .61) - entre(fase, .80, 1);
    const elevacao = entre(fase, .24, .35) - entre(fase, .57, .68)
      + entre(fase, .74, .85) - entre(fase, .92, 1);
    const falhou = ativo && c.falha === 'garra_aberta';
    const fecha = falhou ? 0 : entre(fase, .16, .225) - entre(fase, .685, .755);
    return { ativo, tempo, fase, passagem, elevacao, falhou, fecha, transporte: entre(fase, .75, .98) };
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
    g.name = nome || 'MPM03073BracoRoboticoV1';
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

    const bx = -.86, by = 1.10, bz = -.20;
    const superior = 1.13, inferior = .94, comprimentoGarra = .465;
    const pontoA = [.02, .738, .69], pontoB = [.98, .738, -.46];
    base(4.18, 2.50);
    caixa(p.base, petroleo, 1.34, .168, 1.33, bx, .272, bz);
    cil(p.base, salvia, .58, .235, bx, .46, bz);
    for (const x of [-.47, .47]) for (const z of [-.47, .47]) parafuso(p.base, bx + x, .376, bz + z, 'y', .068);
    for (const z of [-1.01, 1.01]) caixa(p.base, salvia, 2.70, .046, .105, .26, .216, z);

    // Cada eixo de transformação tem um grupo próprio. Os alvos contêm só a peça daquele eixo.
    const a1 = grupo(g, bx, .57, bz);
    const a2 = grupo(a1, 0, by - .57, 0);
    const a3 = grupo(a2, superior, 0, 0);
    const a4 = grupo(a3);
    const a5 = grupo(a4, inferior, 0, 0);
    const a6 = grupo(a5);
    a1.add(p.mesa_giratoria);
    a2.add(p.ombro);
    a3.add(p.cotovelo);
    a4.add(p.antebraco);
    a5.add(p.punho);
    a6.add(p.flange, p.garra);

    cil(p.mesa_giratoria, metal, .477, .11, 0, .026, 0);
    cil(p.mesa_giratoria, salvia, .45, .18, 0, .146, 0);
    anel(p.mesa_giratoria, dourado, .446, .028, 0, .17, 0, 'y');
    for (const z of [-.29, .29]) {
      caixa(p.mesa_giratoria, petroleo, .40, .44, .14, -.01, .313, z);
      caixa(p.mesa_giratoria, salvia, .302, .295, .145, -.015, .347, z, undefined, .07);
      parafuso(p.mesa_giratoria, -.15, .22, z + .080, 'z', .042);
    }

    const casco = 0xd6b276, nervura = 0xe7c690;
    function articula(q, x, r, largura, corte = false) {
      cil(q, petroleo, r, largura, x, 0, 0, 'z');
      for (const lado of [-1, 1]) {
        const z = lado * (largura / 2 + .028);
        if (corte && lado === 1) {
          cil(q, escuro, r * .91, .021, x, 0, z - .024, 'z');
          const capa = new T.CylinderGeometry(r * .89, r * .89, .058, 28, 1, false, .72, Math.PI * 1.12);
          malha(q, capa, metal, x, 0, z + .019, aco).rotation.x = Math.PI / 2;
          anel(q, dourado, r * .876, .018, x, 0, z + .052, 'z', Math.PI * 1.12).rotation.z = -2.29;
          continue;
        }
        cil(q, metal, r * .86, .059, x, 0, z, 'z');
        anel(q, dourado, r * .70, .022, x, 0, z + lado * .039);
        cil(q, salvia, r * .33, .062, x, 0, z + lado * .073, 'z');
        for (let i = 0; i < 5; i++) {
          const a = i * TAU / 5;
          parafuso(q, x + r * .53 * Math.cos(a), r * .53 * Math.sin(a), z + lado * .04, 'z', .023);
        }
        caixa(q, cobre, .033, .141, .035, x, r * .49, z + lado * .053);
      }
    }

    articula(p.ombro, 0, .291, .51, true);
    const redutor = grupo(p.ombro, 0, 0, .305);
    cil(redutor, cobre, .175, .048, 0, 0, 0, 'z');
    cil(redutor, metal, .084, .062, 0, 0, .024, 'z');
    for (let i = 0; i < 16; i++) {
      const dente = grupo(redutor);
      dente.rotation.z = i * TAU / 16;
      caixa(dente, cobre, .048, .043, .052, 0, .169, 0);
    }
    perfil(p.ombro, casco, [[.06, -.229], [.01, .19], [.28, .229], [.90, .163], [1.10, .10],
      [1.11, -.12], [.82, -.167], [.35, -.244]], -.204, .408);
    for (const z of [-.218, .218]) {
      barra(p.ombro, nervura, .082, .062, [.22, .116, z], [.91, .099, z]);
      barra(p.ombro, cobre, .056, .062, [.22, -.141, z], [.84, -.100, z]);
      caixa(p.ombro, petroleo, .358, .093, .046, .49, -.013, z);
      for (const x of [.34, .42, .50, .58, .66]) caixa(p.ombro, salvia, .021, .064, .051, x, -.015, z * 1.13);
    }
    articula(p.cotovelo, 0, .219, .455);
    caixa(p.cotovelo, petroleo, .283, .245, .36, .126, 0, 0);
    for (const z of [-.27, .27]) parafuso(p.cotovelo, .113, -.135, z, 'z', .031);

    cil(p.antebraco, petroleo, .187, .20, .229, 0, 0, 'x');
    anel(p.antebraco, dourado, .177, .021, .21, 0, 0, 'x');
    perfil(p.antebraco, casco, [[.24, -.164], [.27, .164], [.55, .163], [.812, .108], [.90, .07],
      [.90, -.084], [.73, -.116], [.44, -.154]], -.144, .288);
    for (const z of [-.151, .151]) {
      barra(p.antebraco, nervura, .057, .042, [.31, .091, z], [.78, .074, z]);
      for (const x of [.39, .52, .67]) parafuso(p.antebraco, x, -.047, z * 1.14, 'z', .028);
    }
    caixa(p.antebraco, salvia, .32, .069, .17, .50, .153, 0);
    tubo(p.ombro, petroleo, .035, curva([[.052, .218, -.25], [.24, .33, -.26], [.65, .28, -.237], [.94, .235, -.245]]), 22);
    tubo(p.antebraco, escuro, .027, curva([[.22, .042, -.163], [.38, .204, -.164], [.62, .173, -.161], [.83, .071, -.151]]), 20);

    articula(p.punho, 0, .146, .29);
    cil(p.flange, metal, .119, .115, .132, 0, 0, 'x');
    cil(p.flange, salvia, .126, .08, .205, 0, 0, 'x');
    anel(p.flange, dourado, .117, .022, .237, 0, 0, 'x');
    parafuso(p.flange, .258, .088, 0, 'x', .024);
    caixa(p.garra, petroleo, .113, .35, .298, .271, 0, 0);
    caixa(p.garra, metal, .063, .298, .315, .326, 0, 0);
    const dedos = [-1, 1].map(lado => {
      const q = grupo(p.garra, .34, lado * .18, 0);
      caixa(q, metal, .298, .067, .092, .076, 0, 0);
      caixa(q, cobre, .093, .115, .112, .181, -lado * .027, 0);
      for (let i = 0; i < 3; i++) caixa(q, escuro, .016, .028, .107, .157 + i * .023, -lado * .089, 0);
      return q;
    });

    for (const [q, [x, y, z], cor] of [[p.alimentador, pontoA, salvia], [p.bandeja, pontoB, petroleo]]) {
      caixa(q, cor, .67, .164, .67, x, .281, z);
      for (const dx of [-.235, .235]) caixa(q, petroleo, .092, .355, .36, x + dx, .478, z);
      caixa(q, salvia, .672, .105, .69, x, y - .138, z);
      for (const dz of [-.274, .274]) caixa(q, dourado, .668, .055, .065, x, y - .063, z + dz);
      for (const dx of [-.263, .267]) parafuso(q, x + dx, y - .066, z + .19, 'y', .032);
    }
    const carrossel = grupo(p.alimentador, pontoA[0], pontoA[1] - .069, pontoA[2]);
    cil(carrossel, metal, .207, .055, 0, 0, 0);
    for (const a of [0, TAU / 3, 2 * TAU / 3]) {
      const q = grupo(carrossel);
      q.rotation.y = a;
      caixa(q, cobre, .05, .028, .081, .175, .039, 0);
    }
    for (let i = 0; i < 5; i++) cil(p.bandeja, metal, .049, .36, pontoB[0] - .22 + i * .115, .675, pontoB[2], 'z');
    caixa(p.bandeja, salvia, .358, .085, .49, 1.48, .664, pontoB[2]);

    const produto = grupo(p.peca);
    torno(produto, 0x87aeb8, [[0, -.055], [.148, -.055], [.184, -.03], [.187, .048], [.157, .068],
      [.103, .068], [.087, .025], [.087, -.006], [0, -.006]], 0, 0, 0, 'x', aco);
    for (let i = 0; i < 10; i++) {
      const q = grupo(produto);
      q.rotation.x = i * TAU / 10;
      caixa(q, metal, .077, .030, .032, 0, .182, 0);
    }
    const agulha = medidor(1.36, 1.38, .69, .21);
    barra(p.indicador, petroleo, .088, .102, [1.36, .20, .63], [1.36, 1.36, .69]);
    const eX = V([1, 0, 0]), eY = V([0, 1, 0]), eZ = V([0, 0, 1]);
    const acao = new T.Quaternion(), giroY = new T.Quaternion(), giroX = new T.Quaternion(), giroZ = new T.Quaternion();
    const matriz = new T.Matrix4();

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const transporte = !e.falhou && e.fase >= .225 && e.fase < .68;
      const alvo = V(pontoA).lerp(V(pontoB), e.passagem);
      alvo.y += .66 * e.elevacao;
      const torque = Math.sin(Math.PI * e.passagem) * e.elevacao;
      acao.setFromAxisAngle(eZ, -Math.PI / 2 + .18 * torque)
        .multiply(giroY.setFromAxisAngle(eY, .38 * torque))
        .multiply(giroX.setFromAxisAngle(eX, .87 * torque));
      const direcao = eX.clone().applyQuaternion(acao);
      const dx = alvo.x - bx, dz = alvo.z - bz;
      const alvoZ = direcao.z * comprimentoGarra;
      const alvoX = Math.sqrt(Math.max(0, dx * dx + dz * dz - alvoZ * alvoZ));
      const yaw = Math.atan2(alvoZ, alvoX) - Math.atan2(dz, dx);
      const x = alvoX - direcao.x * comprimentoGarra;
      const y = alvo.y - by - direcao.y * comprimentoGarra;
      const cotovelo = -Math.acos(limite((x * x + y * y - superior * superior - inferior * inferior) / (2 * superior * inferior), -1, 1));
      const ombro = Math.atan2(y, x) - Math.atan2(inferior * Math.sin(cotovelo), superior + inferior * Math.cos(cotovelo));
      giroZ.setFromAxisAngle(eZ, -ombro - cotovelo).multiply(acao);
      const m = matriz.makeRotationFromQuaternion(giroZ).elements;
      const dobra = Math.acos(limite(m[0], -1, 1));
      const giroAntebraco = Math.atan2(m[2], m[1]);
      const acabamento = Math.atan2(m[8], -m[4]);
      a1.rotation.y = yaw;
      a2.rotation.z = ombro;
      redutor.rotation.z = -ombro * 2.8;
      a3.rotation.z = cotovelo;
      a4.rotation.x = giroAntebraco;
      a5.rotation.z = dobra;
      a6.rotation.x = acabamento;

      dedos.forEach((q, i) => { q.position.y = (i === 0 ? -1 : 1) * mistura(.333, .278, e.fecha); });
      carrossel.rotation.y = (Math.floor(e.tempo / 6 + .07) + e.transporte) * TAU / 3;
      if (transporte) {
        produto.position.copy(alvo);
        produto.quaternion.copy(giroY.setFromAxisAngle(eY, yaw)).multiply(acao);
      } else {
        const destino = !e.falhou && e.fase >= .68;
        produto.position.set(...(destino ? pontoB : pontoA));
        produto.position.x += destino ? .51 * e.transporte : 0;
        produto.quaternion.setFromAxisAngle(eZ, -Math.PI / 2);
      }
      produto.visible = !(!e.falhou && e.fase > .96);
      agulha.rotation.z = 2.05 - 4.10 * (e.ativo ? (e.falhou ? .83 : .18 + .72 * e.fecha) : 0);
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
;(function(){const a=window["MPM03073BracoRoboticoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03073BracoRoboticoV1"]=a;})();
;(function(){if(typeof K["MPM03073BracoRoboticoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03073BracoRoboticoV1",true);
