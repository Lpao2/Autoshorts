/* A warm workspace against a quiet blue-hour street. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, enabled, material, box, mesh, cylinder, use } = host;
    const rear = -4.15;
    host.sky({
      top: '#23395b', horizon: '#79859b', cloudColor: '#aeb3c7',
      clouds: .38, fogNear: 26, fogFar: 74,
    });
    const architecture = AutoShortsSceneKitsV1.room(host, {
      z: rear, width: 21, height: 4.65, bay: [-5.8, 2.5], sill: 1.52, head: 3.86, panes: 5,
      floor: 0x646965, tile: 2.25, exterior: 0x5b665e, wall: 0x445b63, trim: 0x283b42,
    });
    const brass = material(0xb08954, { metalness: .30, roughness: .58 });
    const dark = material(0x293d44);
    const timber = material(0x82674e);
    const bright = material(0xffbe6e, { emissive: 0xffaa4b, emissiveIntensity: .63 });
    for (const x of [-5.4, -2.55, .18, 2.65]) {
      box(architecture, 'ceiling-runner', [x, y + 4.48, rear + 1.6], [.105, .17, 3.28], dark);
    }
    for (const x of [-4.25, -.75, 2.75]) {
      cylinder(architecture, 'lamp-cable', [x, y + 4.53, rear + 1.1], [x, y + 3.82, rear + 1.1], .022, dark);
      mesh(architecture, new T.CylinderGeometry(.11, .27, .20, 12), brass,
        [x, y + 3.75, rear + 1.1], 'lamp-shade');
      mesh(architecture, new T.CylinderGeometry(.207, .207, .018, 12), bright,
        [x, y + 3.646, rear + 1.1], 'lamp-diffuser');
    }

    const neighborhood = AutoShortsKitWorldV1.street(host, {
      z: -9.7, width: 3.72, crossing: -6.2, night: true,
      colors: { asphalt: 0x454e59, sidewalk: 0x878b88, curb: 0xa0a49a, paint: 0xb9bbb2 },
      carColor: 0x597982, carPhase: 36, walkPhase: 22,
    });
    for (const [x, z, h, color] of [
      [-9, -17.6, 4.1, 0x646e7e], [-3.1, -19, 4.9, 0x787480],
      [3.4, -18.3, 4.35, 0x64757e], [9.3, -21.1, 5.1, 0x6d737b],
    ]) {
      use(neighborhood, K.MPCidadeV1.criarEdificio({
        scene, x, y, z, largura: 5.4, profundidade: 5.0, altura: h, cor: color, sombras: false,
      }), 'MPCidadeV1');
    }
    for (const x of [-7.3, .8, 7.4]) {
      cylinder(neighborhood, 'street-lamp', [x, y + .128, -7.23], [x, y + 2.65, -7.23], .06, dark);
      box(neighborhood, 'street-lamp-cap', [x, y + 2.69, -7.23], [.28, .13, .27], dark);
      box(neighborhood, 'street-lamp-glow', [x, y + 2.57, -7.23], [.21, .15, .21], bright);
    }

    if (enabled('armazenamento')) {
      const storage = layer('armazenamento');
      for (const x of [-6.5, -4.7, 4.9]) {
        box(storage, 'drawer-cabinet', [x, y + .55, rear + .83], [1.43, 1.10, .68], dark);
        box(storage, 'oak-top', [x, y + 1.125, rear + .83], [1.53, .10, .73], timber);
        for (const level of [.24, .54, .84]) {
          box(storage, 'drawer-front', [x, y + level, rear + 1.18], [1.33, .245, .034], timber);
          box(storage, 'drawer-handle', [x, y + level + .02, rear + 1.212], [.27, .036, .036], brass);
        }
      }
      use(storage, K.MPDecoracaoIndustrialV1.criarLote({
        scene, lod: 'baixo', sombras: false, itens: [
          { tipo: 'caixote_metal', posicao: [-4.87, y + 1.175, rear + .83], escala: .72 },
          { tipo: 'caixa_plastica', posicao: [-6.52, y + 1.175, rear + .86], escala: .66 },
        ],
      }), 'MPDecoracaoIndustrialV1');
      use(storage, K.MPDecoracaoIndustrialV1.criar({
        scene, tipo: 'carretel_cabo', posicao: [5.92, y, rear + 1.45],
        escala: .74, lod: 'baixo', sombras: false,
      }), 'MPDecoracaoIndustrialV1');
    }
    if (enabled('ferramentas')) {
      const tools = layer('ferramentas');
      box(tools, 'tool-board', [4.65, y + 2.24, rear + .20], [2.62, 1.32, .12], dark);
      const steel = material(0xa9bdc1, { metalness: .35, roughness: .6 });
      for (let i = 0; i < 5; i++) {
        const x = 3.71 + i * .44, top = y + 2.62 - .17 * (i % 2);
        cylinder(tools, 'hanging-handle', [x, top - .48, rear + .35], [x, top, rear + .35], .034, steel, 8);
        box(tools, 'tool-grip', [x, top - .36, rear + .35], [.105, .25, .092], i % 2 ? timber : brass);
      }
    }
    Object.assign(host.anchors, {
      parede: [0, y, rear], janela: [-1.65, y + 1.52, rear],
      armario: [-4.7, y, rear + .83], fundos: [0, y, -14.5],
    });
  }
  AutoShortsSceneKitsV1.register('oficina-precisao-anoitecer', create);
})();
