/* Auto shop with a service bay, tools and an open view to the street. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, enabled, material, box, mesh, use } = host;
    const rear = -3.9;
    host.sky({
      top: '#8eb3ca', horizon: '#dae3d9', cloudColor: '#fff7e3',
      clouds: .56, fogNear: 23, fogFar: 74,
    });
    const room = AutoShortsSceneKitsV1.room(host, {
      z: rear, width: 25, height: 4.9, bay: [-5.95, 2.8], sill: .18, head: 3.85, panes: 1,
      floor: 0x89918e, tile: 2.5, exterior: 0x87917c, wall: 0xb1b5aa, trim: 0x345760,
    });
    const steel = material(0x3c616b, { metalness: .21, roughness: .62 });
    const roller = material(0x6d8387), dark = material(0x304247);
    const yellow = material(0xccaa61), light = material(0xecebd7, {
      emissive: 0xecebd7, emissiveIntensity: .28,
    });
    for (let i = 0; i < 8; i++) {
      box(room, 'lamina-do-portao', [-1.575, y + 3.40 + i * .064, rear + .16],
        [8.62, .058, .19], i % 2 ? roller : steel);
    }
    for (const x of [-4.9, -1.8, 2.13, 5.2]) {
      box(room, 'longarina-da-oficina', [x, y + 4.72, rear + 1.1], [.15, .18, 2.52], steel);
      box(room, 'luminaria-linear', [x, y + 4.57, rear + .98], [.23, .065, 1.44], light);
    }
    const street = AutoShortsKitWorldV1.street(host, {
      z: -9.45, width: 3.88, crossing: -4.7, carColor: 0xaf7961, carPhase: 14, walkPhase: 9,
      colors: { asphalt: 0x5b696b, sidewalk: 0xbab5a1, curb: 0xc7beaa, paint: 0xe3dbc5 },
    });
    for (const [x, z, color] of [[-7.2, -17, 0xbbac95], [0, -16.4, 0x9aa8a6], [6.7, -18.2, 0xc4b7a2]]) {
      use(street, K.MPCidadeV1.criarEdificio({
        scene, x, y, z, largura: 5.9, profundidade: 4.7,
        altura: 3.54, cor: color, sombras: false,
      }), 'MPCidadeV1');
    }

    if (enabled('elevador')) {
      const bay = layer('elevador');
      const x = -4.15, z = rear + .83;
      box(bay, 'plataforma-de-servico', [x, y + .135, z], [3.25, .27, 1.95], dark);
      for (const side of [-1, 1]) {
        box(bay, 'coluna-de-apoio', [x + side * 1.72, y + 1.24, z - .62], [.19, 2.48, .22], steel);
        box(bay, 'protetor-de-coluna', [x + side * 1.72, y + .49, z - .47], [.19, .52, .085], yellow);
        box(bay, 'guia-do-elevador', [x, y + .276, z + side * .76], [3.13, .026, .044], yellow);
      }
      const car = K.carro(0x627d8a);
      car.position.set(x, y + .272, z);
      car.rotation.y = -.07;
      car.scale.setScalar(1.34);
      AutoShortsKitWorldV1.nativeProp(host, bay, car, 'K.carro');
    }
    if (enabled('ferramentas')) {
      const tools = layer('ferramentas');
      const z = rear + .48;
      const oilBlue = material(0x546e73), timber = material(0xa28c70);
      for (const x of [2.15, 3.77]) {
        box(tools, 'gaveteiro', [x, y + .45, z], [1.50, .90, .67], oilBlue);
        box(tools, 'tampo-da-bancada', [x, y + .953, z], [1.62, .105, .81], timber);
        for (const level of [.2, .45, .7]) {
          box(tools, 'gaveta', [x, y + level, z + .347], [1.41, .225, .033], steel);
          box(tools, 'puxador', [x, y + level + .037, z + .384], [.36, .028, .037], roller);
        }
      }
      for (const [tipo, x, h, depth, escala] of [
        ['caixa_ferramentas', 1.87, 1.008, 0, .94],
        ['chave_combinada', 2.51, 1.025, .194, 1.13],
        ['oleo', 3.37, 1.01, -.11, 1.05],
        ['morsa', 4.12, 1.01, .09, .88],
        ['painel_perfurado', 3.17, 1.36, -.29, 1.47],
      ]) {
        use(tools, K.MPFerramentasOficinaV1.criar({
          scene, tipo, posicao: [x, y + h, z + depth], escala, lod: 'baixo', sombras: false,
        }), 'MPFerramentasOficinaV1');
      }
      const rubber = material(0x333d3e);
      for (const leve of [.19, .39, .59, .79]) {
        mesh(tools, new T.TorusGeometry(.37, .092, 8, 20), rubber,
          [-1.56, y + leve, rear + .83], 'pneu-empilhado').rotation.x = -Math.PI / 2;
      }
      AutoShortsKitArchitectureV1.industrial(host, tools, [
        ['tambor', -2.18, y, rear + 1.27, .73], ['carretel_cabo', 5.1, y, z + .42, .74],
      ]);
    }
    Object.assign(host.anchors, {
      portao: [-1.58, y, rear], bancada: [2.15, y + 1.006, rear + .48],
      elevador: [-4.15, y + .272, rear + .83],
    });
  }
  AutoShortsSceneKitsV1.register('oficina-automotiva-dia', create);
})();
