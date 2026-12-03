/* Protótipo MPProtoGeradorV1 — gerador elétrico em corte.
   A turbina gira o eixo; os ímãs do rotor (vermelho = norte, azul = sul) passam pelas bobinas de
   cobre do estator; a corrente (bolinhas amarelas) corre pelos cabos e acende a lâmpada. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MPProtoGeradorV1 = api;
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'carcaca', 'estator', 'bobinas', 'rotor', 'imas', 'eixo', 'turbina', 'cabos', 'lampada', 'corrente']);
  const defaults = Object.freeze({ rpm: 30, ligado: true, carga: 1, duracao: 120 });
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, norte: 0xc8553d, sul: 0x64add1, escuro: 0x2f3d3b, luz: 0xffe08a };

  function criar({ THREE: T, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = 'MPProtoGeradorV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = {};
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = [];
    const mat = (color, o = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: .5, metalness: .1, side: T.DoubleSide, ...o }); mats.push(m); return m; };
    const mesh = (p, geo, color, o) => { const m = new T.Mesh(geo, mat(color, o)); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    const V = (...v) => new T.Vector3(...v);
    const Y = 1.5; // eixo ao longo de x

    // Base com dois mancais.
    mesh(grupos.base, new T.BoxGeometry(5, .16, 2), C.petroleo).position.set(.2, .08, 0);
    for (const x of [-1.5, 1.5]) {
      mesh(grupos.base, new T.BoxGeometry(.4, Y - .2, .5), C.salvia).position.set(x, (Y - .2) / 2 + .16, 0);
      const anel = mesh(grupos.base, new T.TorusGeometry(.16, .06, 8, 20), C.metal); anel.rotation.y = Math.PI / 2; anel.position.set(x, Y, 0);
    }

    // Carcaça em corte: metade de baixo, com aletas de resfriamento e borda amarela no corte.
    const casca = mesh(grupos.carcaca, new T.CylinderGeometry(1.15, 1.15, 2.2, 40, 1, true, Math.PI, Math.PI), C.creme);
    casca.rotation.z = Math.PI / 2; casca.position.set(0, Y, 0);
    for (let i = 0; i < 6; i++) {
      const aleta = mesh(grupos.carcaca, new T.TorusGeometry(1.2, .04, 6, 40, Math.PI), C.salvia);
      aleta.rotation.set(0, Math.PI / 2, Math.PI); aleta.position.set(-.9 + i * .36, Y, 0);
    }
    for (const x of [-1.1, 1.1]) {
      const borda = mesh(grupos.carcaca, new T.TorusGeometry(1.15, .05, 6, 40, Math.PI), C.amarelo);
      borda.rotation.set(0, Math.PI / 2, Math.PI); borda.position.set(x, Y, 0);
    }

    // Estator em corte: meio anel de ferro com bobinas de cobre voltadas para dentro.
    const anelEst = mesh(grupos.estator, new T.CylinderGeometry(1.02, 1.02, 1.7, 36, 1, true, Math.PI, Math.PI), C.metal, { metalness: .3 });
    anelEst.rotation.z = Math.PI / 2; anelEst.position.set(0, Y, 0);
    const bobinas = [];
    for (let i = 0; i < 7; i++) {  // só na metade de baixo: a de cima está em corte
      const a = Math.PI / 2 + (i + .5) * Math.PI / 7, b = new T.Group(); b.position.set(0, Y, 0); b.rotation.x = a; grupos.bobinas.add(b);
      const nucleo = mesh(b, new T.BoxGeometry(1.4, .2, .22), C.petroleo); nucleo.position.y = .86;
      const fio = mesh(b, new T.BoxGeometry(1.5, .14, .3), C.cobre, { emissive: C.amarelo, emissiveIntensity: 0 }); fio.position.y = .78;
      bobinas.push(fio);
    }

    // Eixo e rotor com quatro ímãs alternados (norte vermelho, sul azul).
    const eixo = mesh(grupos.eixo, new T.CylinderGeometry(.11, .11, 4.6, 16), C.metal, { metalness: .35 });
    eixo.rotation.z = Math.PI / 2; eixo.position.set(-.3, Y, 0);
    const rotor = new T.Group(); rotor.position.set(0, Y, 0); grupos.rotor.add(rotor);
    const tambor = mesh(rotor, new T.CylinderGeometry(.42, .42, 1.5, 24), C.escuro); tambor.rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2, polo = new T.Group(); polo.rotation.x = a; rotor.add(polo);
      const ima = mesh(polo, new T.BoxGeometry(1.4, .2, .42), i % 2 ? C.sul : C.norte); ima.position.y = .5;
      grupos.imas.add(new T.Object3D());
    }

    // Turbina na ponta esquerda: rodinha de pás que recebe o jato.
    const turbina = new T.Group(); turbina.position.set(-2.3, Y, 0); grupos.turbina.add(turbina);
    mesh(turbina, new T.CylinderGeometry(.18, .18, .2, 16), C.escuro).rotation.z = Math.PI / 2;
    for (let i = 0; i < 10; i++) {
      const pa = new T.Group(); pa.rotation.x = (i / 10) * Math.PI * 2; turbina.add(pa);
      const lam = mesh(pa, new T.BoxGeometry(.12, .5, .16), C.salvia); lam.position.y = .38; lam.rotation.y = .6;
    }

    // Caixa de ligação, cabos e lâmpada que acende com a corrente.
    mesh(grupos.cabos, new T.BoxGeometry(.5, .35, .5), C.salvia).position.set(.4, Y - 1.05, .95);
    const caminho = new T.CatmullRomCurve3([V(.4, Y - 1.05, 1.2), V(.9, .3, 1.6), V(2.3, .3, 1.6), V(2.6, .35, 1.2), V(2.6, 1.35, 1.2)]);
    mesh(grupos.cabos, new T.TubeGeometry(caminho, 40, .045, 8, false), C.escuro);
    mesh(grupos.lampada, new T.CylinderGeometry(.14, .18, .5, 16), C.metal).position.set(2.6, 1.6, 1.2);
    const bulbo = mesh(grupos.lampada, new T.SphereGeometry(.26, 20, 16), C.luz, { emissive: C.luz, emissiveIntensity: 0, transparent: true, opacity: .9 });
    bulbo.position.set(2.6, 2.05, 1.2);
    const luz = new T.PointLight(C.luz, 0, 4); luz.position.copy(bulbo.position); grupos.lampada.add(luz);

    const bola = new T.SphereGeometry(.05, 8, 6);
    const eletrons = Array.from({ length: 16 }, (_, i) => ({ m: mesh(grupos.corrente, bola, C.amarelo, { emissive: C.amarelo, emissiveIntensity: .8 }), k: i / 16 }));
    const ponto = new T.Vector3();

    function atualizar(t, controles = {}) {
      const o = { ...defaults, ...controles };
      const vel = o.ligado ? o.rpm / 60 : 0, giro = vel * Math.PI * 2 * t;
      rotor.rotation.x = giro; turbina.rotation.x = giro; eixo.rotation.x = giro;
      const forca = Math.min(1, vel / .5) * o.carga * (o.ligado ? Math.min(1, t / 1.5) : 0);
      bobinas.forEach((b, i) => { b.material.emissiveIntensity = forca * (.25 + .25 * Math.max(0, Math.sin(giro * 2 - i * Math.PI / 3))); });
      bulbo.material.emissiveIntensity = 1.6 * forca; luz.intensity = 3 * forca;
      for (const e of eletrons) {
        e.m.visible = forca > .05;
        caminho.getPoint((e.k + t * .4 * vel / .5) % 1, ponto); e.m.position.copy(ponto);
      }
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, atualizar, descartar() { mats.forEach(m => m.dispose()); } };
  }
  return Object.freeze({ partes, defaults, criar });
});
