/* A reusable construction yard with a perimeter, formwork, materials and a crane. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, enabled, material, box, cylinder, use } = host;
    const style = AutoShortsKitArchitectureV1;
    host.sky({
      top: '#87aec7', horizon: '#dce2d3', cloudColor: '#fff3df',
      clouds: .63, fogNear: 39, fogFar: 125,
    });
    const site = style.terrain(host, {
      preset: 'seco', relief: .83, flat: [62, 51],
      colors: { baixo: '#a49880', alto: '#b8a88b', sombra: '#8c8977', seco: '#c5ac86' },
    });
    const perimeter = layer('tapume');
    use(perimeter, K.MPCercasPortoesMurosV1.criar({
      scene, tipo: 'ripado', altura: 1.58, passo: 1.9, lod: 'baixo',
      pontos: [[-15.4, -6.0], [-14.7, -15.2], [-7.9, -19.5], [16.9, -19.5], [16.9, -9.0]],
      superficie: { altura: site.height }, sombras: false,
    }), 'MPCercasPortoesMurosV1');
    for (const [x, z, h, color] of [
      [-17.3, -31, 5.1, 0xb9baad], [-7.0, -30, 5.65, 0xbdab94],
      [3.8, -32.8, 6.15, 0x9facaa], [15.2, -30.3, 4.35, 0xb9b2a0],
    ]) {
      use(perimeter, K.MPCidadeV1.criarEdificio({
        scene, x, y: site.height(x, z), z, largura: 7.2, profundidade: 6,
        altura: h, cor: color, sombras: false,
      }), 'MPCidadeV1');
    }

    const skeleton = layer('estrutura-em-construcao');
    const concrete = material(0xadb3a8), steel = material(0x5a706c);
    const plywood = material(0xa68a68), terracotta = material(0xae7c62);
    const cx = -9.35, cz = -12.4, width = 8.0, depth = 4.8;
    box(skeleton, 'laje-de-apoio', [cx, y + .079, cz], [width + .22, .16, depth + .18], concrete);
    box(skeleton, 'laje-intermediaria', [cx, y + 2.64, cz], [width + .18, .23, depth], concrete);
    for (const dx of [-3.5, 0, 3.5]) {
      for (const dz of [-2.05, 2.05]) {
        const x = cx + dx, z = cz + dz;
        box(skeleton, 'pilar-de-concreto', [x, y + 1.41, z], [.34, 2.50, .34], concrete);
        box(skeleton, 'pilar-em-forma', [x, y + 3.28, z], [.31, 1.16, .31], plywood);
        for (const ox of [-.105, .105]) {
          cylinder(skeleton, 'arranque-de-armadura', [x + ox, y + 3.8, z],
            [x + ox, y + 4.3, z], .022, steel, 6);
        }
      }
    }
    for (let row = 0; row < 6; row++) {
      for (let i = 0; i < 6 - Math.floor(row / 3); i++) {
        const x = cx - 3.17 + i * .44 + (row % 2) * .18;
        box(skeleton, 'alvenaria-incompleta', [x, y + .274 + .218 * row, cz + 2.07],
          [.425, .204, .205], terracotta);
      }
    }
    const rail = material(0xd0a469);
    for (const x of [cx - 3.75, cx - 2, cx - .25, cx + 1.5, cx + 3.63]) {
      cylinder(skeleton, 'montante-do-guarda-corpo', [x, y + 2.75, cz + 2.28],
        [x, y + 3.74, cz + 2.28], .035, steel, 8);
    }
    for (const h of [3.21, 3.68]) {
      box(skeleton, 'guarda-corpo', [cx - .06, y + h, cz + 2.28], [7.4, .065, .064], rail);
    }

    if (enabled('grua')) {
      const group = layer('grua');
      const crane = use(group, K.MPCanteiroObrasV1.criarGrua({
        scene, preset: 'industrial', x: -.9, y, z: -11.5,
        carga: false, giro: 24, carro: .59, descida: .23, sombras: false,
      }), 'MPCanteiroObrasV1.criarGrua');
      crane.root.scale.setScalar(.79);
      const arm = crane.root.getObjectByName('giro');
      arm.userData.kitMotion = 'giro-da-grua';
      host.updates.push(t => crane.atualizar(t, {
        giro: 24 + 10 * Math.sin(t * .17), carro: .59 + .072 * Math.sin(t * .28),
        descida: .23 + .06 * Math.sin(t * .24),
      }));
    }
    if (enabled('materiais')) {
      const supply = layer('materiais');
      style.industrial(host, supply, [
        ['palete', -3.7, y, -6.1, .91], ['caixote_metal', -4.1, y, -7.1, .85],
        ['cavalete_tubos', 3.3, y, -7.0, .92, .2], ['barreira', 3.42, y, -4.55, .77],
        ['cone_seguranca', -4.7, y, -3.3, .80], ['cone_seguranca', 3.47, y, -3.16, .79],
      ]);
      for (const dx of [-.43, -.16, .12, .40]) {
        cylinder(supply, 'tubo-armazenado', [4.87 + dx, y + .128, -6.6],
          [4.87 + dx, y + .128, -8.4], .124, steel, 8);
      }
    }
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-27.3, 7.85, -50.2, 12.4], [-7.7, 8.7, -53, 14.5], [24.9, 10.0, -63, 16.2],
    ]);
    Object.assign(host.anchors, {
      tapume: [-14.7, y, -15.2], grua: [-.9, y, -11.5],
      estrutura: [cx, y, cz], materiais: [-3.7, y, -6.1],
    });
  }
  AutoShortsSceneKitsV1.register('canteiro-obras-dia', create);
})();
