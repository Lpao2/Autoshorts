/* A neighborhood street and square for household systems and everyday mobility. */
;(function () {
  'use strict';

  function create(host) {
    const { scene, floorY: y, layer, enabled, material, box, use } = host;
    const style = AutoShortsKitArchitectureV1;
    const world = AutoShortsKitWorldV1;
    host.sky({
      top: '#8ab0cb', horizon: '#dbebdf', cloudColor: '#fff3de',
      clouds: .66, fogNear: 45, fogFar: 134,
    });
    const site = style.terrain(host, {
      preset: 'campo', relief: .7, flat: [68, 52],
      colors: { baixo: '#94a76e', alto: '#aeba83', sombra: '#768e64', seco: '#c0b48a' },
    });
    const square = layer('praca');
    const stone = material(0xaaa598);
    style.pavement(host, square, site, 0, .85, 14.1, 10.4, stone);
    for (const x of [-6.76, 6.76]) {
      box(square, 'borda-da-praca', [x, y + .028, .85], [.13, .058, 10.25], material(0xc5bca8));
    }
    const fountain = use(square, K.MPParqueV1.criarFonte({
      scene, x: -5.95, y, z: -4.55, preset: 'jardim', sombras: false,
    }), 'MPParqueV1.criarFonte');
    fountain.root.scale.setScalar(.59);
    host.updates.push(t => fountain.atualizar(t, { agua: .62 }));

    const street = world.street(host, {
      z: -8.15, width: 4.05, crossing: -3.8, carColor: 0x977963, carPhase: 39,
      walkPhase: 11.5, twoPedestrians: true,
      colors: { asphalt: 0x606a69, sidewalk: 0xc0b8a9, curb: 0xcdc5b3, paint: 0xd9d6be },
    });
    const houses = layer('casas');
    for (const [x, z, yaw, facade, roof] of [
      [-15.6, -17.8, .08, 0xa3ad9b, 0x846e5a],
      [-7.55, -16.1, -.04, 0xcbb79d, 0xa97059],
      [1.0, -16.8, .05, 0xb3c2b6, 0x688480],
      [9.75, -16.2, -.04, 0xc4b2a2, 0x997562],
      [18.2, -18.7, .09, 0xc2c1ac, 0x76807c],
    ]) {
      const home = K.casa();
      home.position.set(x, site.height(x, z), z);
      home.rotation.y = yaw;
      const walls = material(facade), tiles = material(roof);
      home.traverse(node => {
        if (node.isMesh && node.material === home.userData.matParede) node.material = walls;
      });
      for (const piece of home.userData.placas) piece.material = tiles;
      world.nativeProp(host, houses, home, 'K.casa');
      const sidewalkZ = z + 3.37;
      box(houses, 'caminho-da-entrada', [x + .52, y + .016, sidewalkZ],
        [1.17, .035, 1.69], stone);
    }
    const garden = layer('jardins');
    use(garden, K.MPCercasPortoesMurosV1.criar({
      scene, tipo: 'ripado', altura: .73, passo: 1.65, lod: 'baixo',
      pontos: [[-20.3, -13.05], [-9.0, -13.05], [-5.2, -12.82]],
      superficie: { altura: site.height }, sombras: false,
    }), 'MPCercasPortoesMurosV1');
    style.trees(host, garden, site.height, [
      [-8.6, -5.1, .84], [6.95, -4.34, .91], [-13.4, -13.0, 1.04],
      [-3.45, -15.2, .82], [4.88, -14.3, .9], [14.2, -14.8, .94],
      [-4.4, -12.1, .78, 'arbusto'], [5.7, -13.5, .87, 'arbusto'],
    ]);
    const post = material(0x6d7d78);
    const lamp = material(0xd2c9ad);
    for (const x of [-10.8, -.8, 10.4]) {
      box(street, 'poste-da-calcada', [x, y + 1.38, -5.79], [.075, 2.50, .085], post);
      box(street, 'luminaria-da-calcada', [x - .14, y + 2.64, -5.79], [.39, .14, .23], lamp);
    }
    if (enabled('nuvens')) world.clouds(host, [
      [-22.2, 7.9, -49.5, 14.2], [-1.7, 8.4, -43.7, 12.7], [22.8, 9.8, -55, 15.4],
    ]);
    Object.assign(host.anchors, { casa: [-7.55, y, -16.1], praca: [0, y, .85] });
  }
  AutoShortsSceneKitsV1.register('bairro-residencial-manha', create);
})();
