/* Protótipo MPProtoTurbofanV1 — motor turbofan em corte, no estilo da biblioteca expandida.
   Metade de cima da carenagem cortada para mostrar o fan, o compressor, a câmara de combustão,
   a turbina e o eixo; ar frio (azul) contorna pelo bypass e ar quente (laranja) sai pelo bocal. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MPProtoTurbofanV1 = api;
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['suporte', 'carenagem', 'fan', 'compressor', 'combustao', 'turbina', 'eixo', 'bocal', 'ar_frio', 'ar_quente']);
  const defaults = Object.freeze({ rpm: 40, ligado: true, chama: 1, duracao: 120 });
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    quente: 0xe4a06a, brasa: 0xc47943, frio: 0x75b9e1, amarelo: 0xe3c07e, escuro: 0x2f3d3b };

  function criar({ THREE: T, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = 'MPProtoTurbofanV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = {};
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = [];
    const mat = (color, o = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: .5, metalness: .1, side: T.DoubleSide, ...o }); mats.push(m); return m; };
    const mesh = (p, geo, color, o) => { const m = new T.Mesh(geo, mat(color, o)); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    const Y = 1.75; // altura do eixo

    // Suporte: berço com duas pernas e base, para o motor não flutuar.
    const s = grupos.suporte;
    mesh(s, new T.BoxGeometry(5.2, .16, 1.6), C.petroleo).position.set(.2, .08, 0);
    for (const x of [-1.2, 1.6]) {
      mesh(s, new T.BoxGeometry(.22, Y - .55, .22), C.salvia).position.set(x, (Y - .55) / 2 + .16, 0);
      const berco = mesh(s, new T.TorusGeometry(1.02, .07, 8, 24, Math.PI), C.salvia);
      berco.rotation.set(0, Math.PI / 2, Math.PI); berco.position.set(x, Y, 0);
    }

    // Carenagem: meia casca de baixo inteira + faixa de corte na de cima, com borda amarela no corte.
    const c = grupos.carenagem;
    const casca = (r1, r2, len, x, start, theta, color) => {
      const m = mesh(c, new T.CylinderGeometry(r1, r2, len, 40, 1, true, start, theta), color);
      m.rotation.z = Math.PI / 2; m.position.set(x, Y, 0); return m;
    };
    casca(1.15, 1.2, 2.2, -1.1, Math.PI, Math.PI, C.creme);              // nacele dianteira (metade de baixo)
    casca(1.2, 1.15, 2.2, -1.1, Math.PI * .62, Math.PI * .3, C.creme); // tira de trás, mostra a espessura
    casca(.82, .9, 3.4, 1.4, Math.PI, Math.PI, C.salvia);                // carcaça do núcleo
    const borda = mesh(c, new T.TorusGeometry(1.17, .045, 6, 40, Math.PI), C.amarelo);
    borda.rotation.set(0, Math.PI / 2, Math.PI); borda.position.set(-2.2, Y, 0);
    mesh(c, new T.TorusGeometry(1.16, .06, 8, 40), C.creme).rotation.y = Math.PI / 2;
    c.children.at(-1).position.set(-2.2, Y, 0);

    // Eixo central.
    const eixo = mesh(grupos.eixo, new T.CylinderGeometry(.09, .09, 5.6, 16), C.metal, { metalness: .35, roughness: .35 });
    eixo.rotation.z = Math.PI / 2; eixo.position.set(.3, Y, 0);

    // Rotores: discos com pás. Cada um gira em volta do eixo X.
    const rotores = [];
    function rotor(p, x, raio, pas, cor, largura = .12, torcao = .5) {
      const r = new T.Group(); r.position.set(x, Y, 0); p.add(r);
      mesh(r, new T.CylinderGeometry(raio * .32, raio * .32, largura * 1.4, 20), C.escuro).rotation.z = Math.PI / 2;
      for (let i = 0; i < pas; i++) {
        const a = (i / pas) * Math.PI * 2, pa = new T.Group(); pa.rotation.x = a; r.add(pa);
        const lamina = mesh(pa, new T.BoxGeometry(largura, raio * .66, .05), cor);
        lamina.position.y = raio * .66; lamina.rotation.y = torcao;
      }
      rotores.push(r); return r;
    }
    const spinner = mesh(grupos.fan, new T.ConeGeometry(.34, .6, 24), C.metal, { metalness: .3 });
    spinner.rotation.z = Math.PI / 2; spinner.position.set(-2.35, Y, 0);
    rotor(grupos.fan, -1.9, 1.08, 16, C.metal, .2, .7);
    [-1.25, -1.0, -.75].forEach((x, i) => rotor(grupos.compressor, x, .78 - i * .05, 18, C.creme, .1));
    [-.35, -.15, .05, .25].forEach((x, i) => rotor(grupos.compressor, x, .62 - i * .04, 22, C.cobre, .08));
    [1.7, 1.95, 2.2].forEach((x, i) => rotor(grupos.turbina, x, .64 + i * .04, 20, C.brasa, .1, -.6));

    // Câmara de combustão: anel com bicos e brilho que pulsa.
    // Câmara em corte (só a metade de baixo), com a chama visível dentro.
    const camara = mesh(grupos.combustao, new T.TorusGeometry(.48, .2, 12, 32, Math.PI), C.petroleo);
    camara.rotation.set(0, Math.PI / 2, Math.PI); camara.position.set(.95, Y, 0);
    const brilho = mesh(grupos.combustao, new T.TorusGeometry(.48, .12, 10, 32), C.quente,
      { emissive: C.quente, emissiveIntensity: 1.2, roughness: .9 });
    brilho.rotation.y = Math.PI / 2; brilho.position.set(.95, Y, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(grupos.combustao, new T.CylinderGeometry(.035, .035, .3, 8), C.cobre)
        .position.set(.62, Y + Math.cos(a) * .48, Math.sin(a) * .48);
    }

    // Bocal de saída (metade de baixo) com o cone central.
    const bocal = mesh(grupos.bocal, new T.CylinderGeometry(.72, .5, 1.1, 32, 1, true, Math.PI, Math.PI), C.salvia);
    bocal.rotation.z = Math.PI / 2; bocal.position.set(3.6, Y, 0);
    const cone = mesh(grupos.bocal, new T.ConeGeometry(.3, .9, 20), C.metal);
    cone.rotation.z = -Math.PI / 2; cone.position.set(3.55, Y, 0);

    // Partículas de ar: bypass (frio, por fora do núcleo) e núcleo (frio → quente depois da câmara).
    const bola = new T.SphereGeometry(.055, 10, 8);
    const frio = Array.from({ length: 26 }, (_, i) => ({ m: mesh(grupos.ar_frio, bola, C.frio, { emissive: C.frio, emissiveIntensity: .35 }), k: i / 26, a: i * 2.4 }));
    const nucleo = Array.from({ length: 22 }, (_, i) => ({ m: mesh(grupos.ar_quente, bola, C.frio), k: i / 22, a: i * 1.7 }));
    const corFrio = new T.Color(C.frio), corQuente = new T.Color(C.quente);

    function atualizar(t, controles = {}) {
      const o = { ...defaults, ...controles };
      const giro = o.ligado ? (o.rpm / 60) * Math.PI * 2 * t : 0;
      rotores.forEach((r, i) => { r.rotation.x = giro * (i < 1 ? .6 : 1.2); });
      spinner.rotation.x = giro * .6;
      brilho.material.emissiveIntensity = o.ligado ? o.chama * (1 + .25 * Math.sin(t * 17) + .15 * Math.sin(t * 29)) : 0;
      brilho.visible = o.ligado && o.chama > 0;
      const passo = o.ligado ? .32 : 0;
      for (const p of frio) {
        const k = (p.k + t * passo) % 1, x = -2.7 + k * 3.6, ang = p.a;
        const r = x < -2.0 ? .5 + ((x + 2.7) / .7) * .5 : 1.02;
        p.m.position.set(x, Y + Math.cos(ang) * r, Math.sin(ang) * r);
        p.m.visible = x < .7;
      }
      for (const p of nucleo) {
        const k = (p.k + t * passo) % 1, x = -1.6 + k * 5.6, r = .28 + .06 * Math.sin(p.a * 3);
        p.m.position.set(x, Y + Math.cos(p.a) * r, Math.sin(p.a) * r);
        p.m.material.color.copy(x < .8 ? corFrio : corQuente);
      }
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, atualizar, descartar() { mats.forEach(m => m.dispose()); } };
  }
  return Object.freeze({ partes, defaults, criar });
});
