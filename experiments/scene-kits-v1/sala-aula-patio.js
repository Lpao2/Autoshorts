/* Classroom with covered veranda, playground and a neighborhood beyond the gate. */
;(function () {
  'use strict';

  function create(host) {
    const { scene, floorY: y, layer, material, box, use, enabled } = host;
    const world = AutoShortsKitWorldV1;
    const style = AutoShortsKitArchitectureV1;
    const rear = -4.52;
    host.sky({ top: '#88b2cc', horizon: '#dce7db', cloudColor: '#fff4df',
      clouds: .66, fogNear: 39, fogFar: 122 });
    const room = AutoShortsSceneKitsV1.room(host, {
      z: rear, width: 22.5, height: 4.36, bay: [-8.20, 8.6], sill: .47, head: 3.66, panes: 5,
      floor: 0xb8b09e, tile: 1.64, exterior: 0x93a681, wall: 0xc8c3b3, trim: 0x608379,
    });
    const beam = material(0x6a897e), shade = material(0xadb9ad);
    box(room, 'beiral-da-varanda', [0, y + 4.24, rear - 1.39], [21.3, .17, 2.82], shade);
    for (const x of [-8.2, -3.5, 3.47, 8.56]) {
      box(room, 'pilar-da-varanda', [x, y + 2.06, rear - 2.59], [.18, 4.12, .20], beam);
    }
    if (enabled('carteiras')) {
      const furniture = layer('sala');
      for (const [x, z, rotacao] of [[-3.2, -3.57, -.15], [-1.4, -2.76, -.28], [.66, -2.61, .13], [2.68, -2.8, .14]]) {
        use(furniture, K.MPSalaAulaV1.criarCarteira({ scene, x, y, z, rotacao, sombras: false }),
          'MPSalaAulaV1.criarCarteira');
      }
      use(furniture, K.MPSalaAulaV1.criarQuadro({
        scene, x: 4.06, y, z: -4.01, rotacao: .14, sombras: false,
      }), 'MPSalaAulaV1.criarQuadro');
      use(furniture, K.MPSalaAulaV1.criarMesaProfessor({
        scene, x: -4.37, y, z: -2.56, rotacao: .12, sombras: false,
      }), 'MPSalaAulaV1.criarMesaProfessor');
    }
    if (enabled('patio')) {
      const patio = layer('patio');
      const ground = material(0xa9afa0), marking = material(0xd1caa8);
      box(patio, 'patio-da-escola', [0, y + .026, -8.95], [26.7, .055, 7.12], ground);
      for (const x of [-11.38, .67]) {
        box(patio, 'beira-da-quadra', [x, y + .057, -9.35], [.081, .007, 4.74], marking);
      }
      for (const z of [-7.0, -11.7]) {
        box(patio, 'linha-de-fundo-da-quadra', [-5.35, y + .057, z], [12.03, .007, .083], marking);
      }
      use(patio, K.MPCercasPortoesMurosV1.criar({
        scene, tipo: 'ripado', altura: .81, passo: 1.82, lod: 'baixo',
        pontos: [[-13.7, -7.2], [-13.7, -13.3], [1.9, -13.3]],
        superficie: { altura: () => y }, sombras: false,
      }), 'MPCercasPortoesMurosV1');
      style.trees(host, patio, () => y, [
        [-9.0, -10.3, .82], [3.6, -11.05, .92], [8.3, -10.79, .85],
        [-13.2, -15.0, .92], [13.3, -14.4, .87, 'arbusto'],
      ]);
      world.street(host, {
        z: -16.15, width: 3.9, crossing: 4.0, carColor: 0x77938e, carPhase: 45, walkPhase: 18.9,
        colors: { asphalt: 0x637271, sidewalk: 0xb7b09d, curb: 0xc7beaa, paint: 0xd8d2bc },
      });
      for (const [x, z, roof] of [[-8.2, -25.2, 0xb08f76], [.2, -24.3, 0x839995], [8.67, -26.15, 0xb89478]]) {
        const g = K.casa();
        g.position.set(x, y, z);
        const tiles = material(roof);
        for (const piece of g.userData.placas) piece.material = tiles;
        world.nativeProp(host, patio, g, 'K.casa');
      }
    }
    if (enabled('nuvens')) world.clouds(host, [
      [-20, 7.20, -47, 12.3], [1.8, 8.02, -50.5, 13.6], [23.55, 9.35, -59, 15.1],
    ]);
    Object.assign(host.anchors, {
      mesa: [-4.37, y, -2.56], quadro: [4.06, y, -4.01], janela: [0, y + .47, rear], patio: [0, y, -8.95],
    });
  }
  AutoShortsSceneKitsV1.register('sala-aula-patio', create);
})();
