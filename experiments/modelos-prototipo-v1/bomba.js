/* Protótipo MPProtoBombaCentrifugaV1 — bomba centrífuga com a tampa da frente aberta.
   A água entra pelo centro do rotor, é jogada para fora pelas pás, corre pela voluta (a caracol)
   e sobe pela saída; o manômetro mostra a pressão subindo com a rotação. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MPProtoBombaCentrifugaV1 = api;
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'motor', 'acoplamento', 'voluta', 'rotor', 'entrada', 'saida', 'manometro', 'agua']);
  const defaults = Object.freeze({ rpm: 35, ligado: true, duracao: 120 });
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, agua: 0x64add1, escuro: 0x2f3d3b, branco: 0xf2f0e6, vermelho: 0xc8553d };

  function criar({ THREE: T, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = 'MPProtoBombaCentrifugaV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = {};
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = [];
    const mat = (color, o = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: .5, metalness: .1, side: T.DoubleSide, ...o }); mats.push(m); return m; };
    const mesh = (p, geo, color, o) => { const m = new T.Mesh(geo, mat(color, o)); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
    const V = (...v) => new T.Vector3(...v);
    const Y = 1.35; // altura do eixo; o eixo aponta para a câmera (+z)

    // Base com pés e parafusos.
    mesh(grupos.base, new T.BoxGeometry(2.8, .16, 3.4), C.petroleo).position.set(0, .08, -.9);
    for (const x of [-1.2, 1.2]) for (const z of [.6, -2.4])
      mesh(grupos.base, new T.CylinderGeometry(.07, .07, .08, 10), C.metal).position.set(x, .2, z);

    // Motor atrás: corpo com aletas, tampa e caixa de ligação.
    const m = grupos.motor;
    const corpo = mesh(m, new T.CylinderGeometry(.6, .6, 1.7, 32), C.salvia);
    corpo.rotation.x = Math.PI / 2; corpo.position.set(0, Y, -1.75);
    for (let i = 0; i < 9; i++) {
      const aleta = mesh(m, new T.TorusGeometry(.62, .035, 6, 32), C.petroleo);
      aleta.position.set(0, Y, -1.05 - i * .17);
    }
    mesh(m, new T.BoxGeometry(.42, .3, .5), C.creme).position.set(0, Y + .72, -1.7);
    const tampa = mesh(m, new T.CylinderGeometry(.5, .6, .2, 32), C.petroleo);
    tampa.rotation.x = Math.PI / 2; tampa.position.set(0, Y, -2.7);
    mesh(m, new T.BoxGeometry(.9, Y - .3, .25), C.petroleo).position.set(0, (Y - .3) / 2 + .16, -1.75);

    // Acoplamento girando entre motor e bomba.
    const acop = new T.Group(); acop.position.set(0, Y, -.62); grupos.acoplamento.add(acop);
    const disco = mesh(acop, new T.CylinderGeometry(.24, .24, .22, 20), C.cobre);
    disco.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) mesh(acop, new T.BoxGeometry(.05, .05, .24), C.amarelo).position.set(Math.cos(i * Math.PI / 2) * .18, Math.sin(i * Math.PI / 2) * .18, 0);

    // Voluta: placa de trás, aro da tampa aberta e o caracol que cresce até a saída.
    const vol = grupos.voluta;
    mesh(vol, new T.CylinderGeometry(1.08, 1.08, .12, 40), C.salvia).rotation.x = Math.PI / 2;
    vol.children.at(-1).position.set(0, Y, -.28);
    const espiral = [];
    for (let i = 0; i <= 36; i++) {
      const a = -Math.PI / 2 + (i / 36) * Math.PI * 1.75, r = .78 + (i / 36) * .3;
      espiral.push(V(Math.cos(a) * r, Y + Math.sin(a) * r, -.05));
    }
    const curvaVoluta = new T.CatmullRomCurve3(espiral);
    // Só a metade de trás do tubo do caracol: a frente está aberta para mostrar a água.
    mesh(vol, new T.TubeGeometry(curvaVoluta, 80, .2, 10, false), C.creme, { transparent: true, opacity: .35 });
    mesh(vol, new T.TorusGeometry(1.16, .045, 6, 48), C.amarelo).position.set(0, Y, .12);

    // Rotor: cubo e pás curvas, gira em volta do eixo z.
    const rotor = new T.Group(); rotor.position.set(0, Y, -.12); grupos.rotor.add(rotor);
    mesh(rotor, new T.CylinderGeometry(.66, .66, .06, 36), C.metal, { metalness: .3 }).rotation.x = Math.PI / 2;
    const cubo = mesh(rotor, new T.CylinderGeometry(.16, .2, .28, 20), C.escuro); cubo.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 4; j++) {
        const r = .22 + j * .12, a = i * Math.PI / 3 + j * .22;
        const pa = mesh(rotor, new T.BoxGeometry(.14, .045, .22), C.cobre);
        pa.position.set(Math.cos(a) * r, Math.sin(a) * r, .1); pa.rotation.z = a + .9;
      }
    }

    // Entrada: cano que vem pela direita e faz a curva até o olho do rotor (metade de baixo, em corte).
    const ent = new T.CatmullRomCurve3([V(2.2, .55, .9), V(1.1, .55, .9), V(.45, .7, .9), V(0, 1.0, .75), V(0, Y, .45)]);
    mesh(grupos.entrada, new T.TubeGeometry(ent, 60, .2, 12, false), C.salvia, { transparent: true, opacity: .45 });
    mesh(grupos.entrada, new T.TorusGeometry(.24, .05, 6, 20), C.metal).position.set(2.2, .55, .9);
    grupos.entrada.children.at(-1).rotation.y = Math.PI / 2;

    // Saída: sobe pela tangente do caracol, com flange e manômetro.
    const fim = espiral.at(-1);
    const sai = new T.CatmullRomCurve3([fim, V(fim.x + .05, fim.y + .4, -.05), V(fim.x + .05, 3.1, -.05)]);
    mesh(grupos.saida, new T.TubeGeometry(sai, 30, .2, 12, false), C.salvia, { transparent: true, opacity: .45 });
    mesh(grupos.saida, new T.CylinderGeometry(.3, .3, .08, 20), C.metal).position.set(fim.x + .05, 3.1, -.05);

    // Manômetro: mostrador branco e ponteiro vermelho que sobe com a rotação.
    const man = new T.Group(); man.position.set(fim.x + .4, 2.45, -.05); grupos.manometro.add(man);
    mesh(man, new T.CylinderGeometry(.05, .05, .35, 8), C.metal).rotation.z = Math.PI / 2;
    const corpoMan = mesh(man, new T.CylinderGeometry(.28, .28, .1, 28), C.petroleo); corpoMan.rotation.x = Math.PI / 2; corpoMan.position.x = .3;
    const mostrador = mesh(man, new T.CircleGeometry(.24, 28), C.branco); mostrador.position.set(.3, 0, .06);
    const ponteiro = new T.Group(); ponteiro.position.set(.3, 0, .08); man.add(ponteiro);
    mesh(ponteiro, new T.BoxGeometry(.03, .2, .01), C.vermelho).position.y = .09;

    // Água: bolinhas que entram, giram com o rotor, correm pelo caracol e sobem.
    const bola = new T.SphereGeometry(.06, 10, 8);
    const gotas = Array.from({ length: 40 }, (_, i) => ({ m: mesh(grupos.agua, bola, C.agua, { emissive: C.agua, emissiveIntensity: .3 }), k: i / 40 }));
    const ponto = new T.Vector3();

    function atualizar(t, controles = {}) {
      const o = { ...defaults, ...controles };
      const giro = o.ligado ? (o.rpm / 60) * Math.PI * 2 * t : 0;
      rotor.rotation.z = -giro; acop.rotation.z = -giro;
      const pressao = o.ligado ? Math.min(1, t / 3) * Math.min(1, o.rpm / 35) : 0;
      ponteiro.rotation.z = Math.PI * .75 - pressao * Math.PI * 1.2;
      const passo = o.ligado ? .12 * Math.max(.2, o.rpm / 35) : 0;
      for (const p of gotas) {
        const k = (p.k + t * passo) % 1;
        if (k < .25) ent.getPoint(k / .25, ponto);                                  // entrada
        else if (k < .4) { const u = (k - .25) / .15, a = -giro * .2 + p.k * 40, r = .15 + u * .6; // pás
          ponto.set(Math.cos(a) * r, Y + Math.sin(a) * r, -.02); }
        else if (k < .8) curvaVoluta.getPoint((k - .4) / .4, ponto);                // caracol
        else sai.getPoint((k - .8) / .2, ponto);                                     // saída
        p.m.position.copy(ponto);
      }
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, atualizar, descartar() { mats.forEach(mt => mt.dispose()); } };
  }
  return Object.freeze({ partes, defaults, criar });
});
