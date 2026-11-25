/* Outdoor exercise court with a separate park circuit and optional gym machines. */
;(function () {
  'use strict';

  function create(host) {
    const { scene, floorY: y, layer, material, box, cylinder, use, enabled } = host;
    const style = AutoShortsKitArchitectureV1;
    const world = AutoShortsKitWorldV1;
    host.sky({ top: '#8ab4cf', horizon: '#d8e7d9', cloudColor: '#fff4e0',
      clouds: .65, fogNear: 35, fogFar: 125 });
    const site = style.terrain(host, {
      preset: 'campo', relief: .75, flat: [65, 49],
      colors: { baixo: '#94ad73', alto: '#bac490', sombra: '#758f68', seco: '#c4b68f' },
    });
    const park = layer('parque');
    style.trees(host, park, site.height, [
      [-9.75, -8.05, 1.07], [-6.15, -10.3, 1.25], [-2.85, -14.25, .94],
      [2.75, -11.65, 1.19], [6.45, -9.26, 1.10], [11.35, -10.48, 1.05],
      [-6.97, -4.3, .92, 'arbusto'], [6.9, -4.9, .87, 'arbusto'],
      [-12.7, -20.1, 1.18], [14.5, -22.8, 1.17],
    ]);
    const court = layer('treino');
    const teal = material(0x87a49b), cream = material(0xc7c7aa), steel = material(0x597f7c);
    const amber = material(0xcba36e);
    style.pavement(host, court, site, 0, .72, 12.8, 10.0, teal);
    for (const x of [-5.98, 5.98]) {
      box(court, 'borda-da-academia', [x, y + .006, .72], [.10, .012, 9.68], cream);
    }
    box(court, 'extremo-da-academia', [0, y + .006, -4.05], [11.94, .012, .10], cream);
    const barsZ = -4.06;
    for (const x of [-3.15, -1.67, .30, 1.85]) {
      cylinder(court, 'poste-do-aparelho', [x, y, barsZ], [x, y + 2.12, barsZ], .059, steel, 10);
    }
    cylinder(court, 'barra-fixa-alta', [-3.15, y + 2.04, barsZ], [-1.67, y + 2.04, barsZ], .043, amber, 10);
    cylinder(court, 'barra-fixa-media', [.30, y + 1.58, barsZ], [1.85, y + 1.58, barsZ], .043, amber, 10);
    if (enabled('equipamentos')) {
      const props = layer('equipamentos');
      use(props, K.MPAcademiaV1.criarSupino({
        scene, x: -3.39, y, z: -2.46, rotacao: .32, escala: .93, sombras: false,
      }), 'MPAcademiaV1.criarSupino');
      use(props, K.MPAcademiaV1.criarPuxador({
        scene, x: 3.87, y, z: -3.07, rotacao: -.21, escala: .92, sombras: false,
      }), 'MPAcademiaV1.criarPuxador');
      use(props, K.MPAcademiaV1.criarHalteres({
        scene, x: 4.57, y, z: -1.13, rotacao: .61, escala: .89, sombras: false,
      }), 'MPAcademiaV1.criarHalteres');
    }
    const walk = layer('caminhada');
    const walkY = y + .071, pathZ = -7.0;
    box(walk, 'trilha-de-caminhada', [0, y + .036, pathZ], [89, .070, 2.35], material(0xbcaa8b));
    for (const x of [-5.2, 5.7]) {
      use(walk, K.MPDecoracaoUrbanaV1.criar({
        scene, tipo: 'banco_praca', posicao: [x, walkY, pathZ - .78], escala: .91, lod: 'baixo',
        sombras: false,
      }), 'MPDecoracaoUrbanaV1');
    }
    if (enabled('pedestres')) {
      world.pedestrian(host, walk, 1, {
        direction: 1, speed: .91, phase: 33.7, scale: 1.04,
        clothes: { roupa: 'moletom', barba: false, cores: { moletom: 0xa17c65, calca: 0x455958 } },
        ...host.config.pedestre,
      }, walkY, pathZ + .20);
    }
    if (enabled('nuvens')) world.clouds(host, [
      [-25.4, 6.9, -47, 11.5], [-2.02, 7.45, -51.7, 14.5], [24.2, 8.95, -59.0, 15.1],
    ]);
    Object.assign(host.anchors, {
      treino: [0, y, .72], barras: [-1.67, y, barsZ], caminhada: [0, walkY, pathZ],
    });
  }
  AutoShortsSceneKitsV1.register('academia-parque', create);
})();
