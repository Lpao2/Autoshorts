/* A night street corner with real curb openings and light behind the shop windows. */
;(function () {
  'use strict';

  function create(host) {
    const { scene, floorY: y, layer, material, box, cylinder, use, enabled } = host;
    const style = AutoShortsKitArchitectureV1;
    host.sky({ top: '#182942', horizon: '#526479', cloudColor: '#9ea7b3',
      clouds: .29, fogNear: 26, fogFar: 82 });
    const site = style.terrain(host, {
      preset: 'neutro', relief: .45, flat: [73, 69],
      colors: { baixo: '#666e6c', alto: '#85877a', sombra: '#525f61', seco: '#9b8d72' },
    });
    const plaza = layer('praca-da-esquina');
    const stone = material(0x818687);
    style.pavement(host, plaza, site, 0, 1.35, 21.0, 9.2, stone);
    const road = AutoShortsKitWorldV1.street(host, {
      z: -6.25, width: 4.15, crossing: -2.9, junction: { x: 8.95, width: 4.15 }, night: true,
      carColor: 0x8b6b63, carPhase: 31.8, walkPhase: 15.2, twoPedestrians: true,
      colors: { asphalt: 0x4c5760, sidewalk: 0x898d8e, curb: 0xa9aaa2, paint: 0xd0c7aa },
    });
    const shops = layer('fachadas');
    const steel = material(0x405762);
    const warm = material(0xe0c39a, { emissive: 0xf4b46c, emissiveIntensity: .69 });
    const blue = material(0xa9c6c6, { emissive: 0x729fab, emissiveIntensity: .37 });
    const shades = [material(0x815d57), material(0x5b786f), material(0x6d7085)];
    for (const [i, [x, z, w, h, color]] of [
      [-10.7, -13.25, 5.6, 4.90, 0x777b83], [-3.75, -12.96, 6.7, 4.33, 0x94918a],
      [2.90, -13.18, 5.8, 4.84, 0x858087], [14.0, -13.6, 5.5, 5.25, 0x747c87],
      [20.31, -14.7, 6.03, 4.83, 0x827e81],
    ].entries()) {
      const depth = 5.65;
      use(shops, K.MPCidadeV1.criarEdificio({
        scene, x, y, z, largura: w, profundidade: depth, altura: h, cor: color, sombras: false,
      }), 'MPCidadeV1');
      if (!enabled('vitrines')) continue;
      const front = z + depth / 2;
      box(shops, 'base-da-vitrine', [x, y + .13, front + .08], [w - .8, .25, .18], steel);
      for (const side of [-1, 1]) {
        const x2 = x + side * (w * .225);
        box(shops, 'caixilho-de-loja', [x2, y + 1.28, front + .082], [w * .38, 1.9, .19], steel);
        box(shops, 'vitrine-iluminada', [x2, y + 1.29, front + .19], [w * .32, 1.62, .045],
          i % 3 === 0 ? blue : warm);
        box(shops, 'divisoria-da-vitrine', [x2, y + 1.30, front + .218], [.043, 1.62, .025], steel);
      }
      box(shops, 'marquise', [x, y + 2.49, front + .60], [w - .42, .18, 1.22], shades[i % 3]);
      box(shops, 'luz-da-marquise', [x, y + 2.392, front + .57], [w - 1.14, .028, .11], warm);
      box(shops, 'fachada-superior', [x, y + 2.85, front + .121], [w - .50, .38, .105], shades[i % 3]);
    }
    for (const x of [-8.9, -.8, 8.85]) {
      cylinder(road, 'poste-da-esquina', [x, y + .128, -3.14], [x, y + 2.91, -3.14], .057, steel);
      box(road, 'tampa-do-poste', [x, y + 2.94, -3.14], [.31, .11, .28], steel);
      box(road, 'luz-do-poste', [x, y + 2.84, -3.14], [.23, .13, .22], warm);
    }
    Object.assign(host.anchors, { vitrine: [2.90, y, -10.355], esquina: [8.95, y, -8.325] });
  }
  AutoShortsSceneKitsV1.register('esquina-comercial-noite', create);
})();
