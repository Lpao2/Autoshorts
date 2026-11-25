/* A production hall that opens straight onto a logistics yard. */
;(function () {
  'use strict';

  function create(host) {
    const { scene, floorY: y, layer, material, box, use, enabled } = host;
    const site = AutoShortsKitArchitectureV1;
    const rear = -5.25;
    host.sky({ top: '#83afc7', horizon: '#d8e4d8', cloudColor: '#fff3e1',
      clouds: .62, fogNear: 36, fogFar: 119 });
    const room = AutoShortsSceneKitsV1.room(host, {
      z: rear, width: 28, height: 5.25, bay: [-8.9, 8.6], sill: .074, head: 4.20, panes: 2,
      floor: 0x9c9e90, tile: 2.6, exterior: 0x8c9688, wall: 0xaeb6aa, trim: 0x4d696a,
    });
    const steel = material(0x50676e), warning = material(0xcba65a);
    const pale = material(0xe5e7d1, { emissive: 0xe7e8d7, emissiveIntensity: .25 });
    box(room, 'travessa-de-apoio', [0, y + 4.58, rear + .05], [20.5, .26, .35], steel);
    for (const x of [-8.5, -4.3, -.18, 4.0, 8.2]) {
      box(room, 'viga-da-doca', [x, y + 4.58, rear + .83], [.20, .24, 2.7], steel);
      box(room, 'luminaria-do-galpao', [x, y + 4.43, rear + .81], [.38, .08, 1.61], pale);
    }
    for (const x of [-9, -.1, 8.6]) {
      for (let i = 0; i < 5; i++) {
        box(room, 'protecao-de-coluna', [x, y + .22 + .19 * i, rear + .25],
          [.18, .12, .12], i % 2 ? steel : warning);
      }
    }
    if (enabled('esteira')) {
      const line = layer('linha-em-operacao');
      const conveyor = use(line, K.MPLinhaProducaoV1.criarEsteira({
        scene, x: 4.4, y, z: -3.80, comprimento: 8.4, quantidade: 5, velocidade: .52,
        preset: 'moderno', sombras: false,
      }), 'MPLinhaProducaoV1.criarEsteira');
      conveyor.root.scale.setScalar(.86);
      conveyor.root.rotation.y = -.10;
      host.updates.push(t => conveyor.atualizar(t));
      site.industrial(host, line, [
        ['painel_comando', -.23, y, -4.12, .80], ['caixa_plastica', 1.55, y, -2.59, 1.13],
        ['palete', 8.2, y, -2.94, 1.0], ['cavalete_tubos', 8.80, y, -4.05, .8],
      ]);
    }
    if (enabled('doca')) {
      const dock = layer('doca');
      const slab = material(0xaab1a2), asphalt = material(0x697778);
      box(dock, 'concreto-da-doca', [0, y + .025, -9.45], [62, .052, 7.5], slab);
      box(dock, 'via-da-doca', [0, y + .014, -16.4], [99, .03, 5.1], asphalt);
      site.lines(host, dock, y + .029, -16.4, 68, 4.55, pale);
      for (const [x, z, h, color] of [
        [-12.7, -23.9, 4.6, 0xa3aeaa], [-2.65, -23, 4.05, 0xc3b59d], [9.44, -24.3, 4.45, 0x9fadab],
      ]) {
        use(dock, K.MPCidadeV1.criarEdificio({
          scene, x, y, z, largura: 8.15, profundidade: 6.4, altura: h, cor: color, sombras: false,
        }), 'MPCidadeV1');
      }
      site.industrial(host, dock, [
        ['palete', -6.4, y + .051, -8.8, 1.2], ['caixote_metal', -5.6, y + .051, -9.2, 1.1],
        ['carrinho_carga', 3.3, y + .051, -9.7, 1.1, .33], ['tambor', 7.05, y + .051, -8.8, .92],
        ['barreira', -3.2, y + .051, -10.8, .94],
      ]);
    }
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-22, 7.75, -45, 13.6], [3.4, 8.5, -51, 15.3], [27, 9.5, -57, 16.1],
    ]);
    Object.assign(host.anchors, { esteira: [4.4, y, -3.80], doca: [0, y, -9.45], estoque: [8.80, y, -4.05] });
  }
  AutoShortsSceneKitsV1.register('linha-montagem-doca', create);
})();
