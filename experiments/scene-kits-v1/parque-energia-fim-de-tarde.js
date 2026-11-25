/* Energy park at golden hour, with service aisles, solar rows and a distant rotor. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, enabled, material, box, mesh, cylinder, use } = host;
    const style = AutoShortsKitArchitectureV1;
    host.sky({
      top: '#8ea9bf', horizon: '#e2c9a7', cloudColor: '#ffe6ca',
      clouds: .68, fogNear: 31, fogFar: 97,
    });
    const site = style.terrain(host, {
      preset: 'seco', relief: 1.42, flat: [44, 43],
      colors: { baixo: '#a6a184', alto: '#b8b091', sombra: '#898d75', seco: '#c7ae91' },
    });
    const aisles = layer('servico');
    const gravel = material(0xa7a79d);
    style.pavement(host, aisles, site, 0, -1.72, 4.6, 16.4, gravel);
    const rack = layer('fileiras-solares');
    const graphite = material(0x394c54), steel = material(0x829698);
    const cellA = material(0x365d77, { metalness: .14, roughness: .39 });
    const cellB = material(0x436681, { metalness: .19, roughness: .44 });
    for (const z of [-3.95, -6.55, -9.2]) {
      for (const x of [-7.35, -4.44, 4.43, 7.34]) {
        for (const side of [-1, 1]) {
          box(rack, 'sapata-da-fileira', [x + side * .91, y + .045, z], [.20, .09, .30], graphite);
          box(rack, 'cavalete-solar', [x + side * .91, y + .38, z], [.077, .69, .084], steel);
        }
        const deck = new T.Group();
        deck.position.set(x, y + .77, z);
        deck.rotation.x = .30;
        rack.add(deck);
        box(deck, 'moldura-do-modulo', [0, 0, 0], [2.48, .069, 1.39], steel);
        for (const side of [-1, 1]) {
          for (let i = 0; i < 6; i++) {
            box(deck, 'superficie-fotovoltaica', [i * .394 - .987, .037, side * .332],
              [.376, .014, .642], (i + side + (x < 0 ? 1 : 0)) % 2 ? cellA : cellB);
          }
        }
      }
    }
    const fence = layer('perimetro');
    use(fence, K.MPCercasPortoesMurosV1.criar({
      scene, tipo: 'rural', altura: .86, passo: 2.39, lod: 'baixo',
      pontos: [[-15.0, -2.9], [-15.0, -15.5], [14.9, -15.5], [14.9, -3.6]],
      superficie: { altura: site.height }, sombras: false,
    }), 'MPCercasPortoesMurosV1');
    style.trees(host, fence, site.height, [
      [-20, -23, .95], [-13.4, -21, .91], [14.2, -20, .82], [19.3, -21.8, 1.0],
      [-11.6, -18, .83, 'arbusto'], [10.8, -17.6, 1.06, 'arbusto'],
    ]);

    if (enabled('inversores')) {
      const cabinets = layer('inversores');
      style.industrial(host, cabinets, [
        ['painel_comando', -2.8, y, -6.75, .87, .1], ['painel_comando', 2.84, y, -7.1, .83, -.08],
        ['caixote_metal', -3.42, y, -5.9, .72], ['cavalete_tubos', 3.55, y, -7.9, .71],
      ]);
    }
    if (enabled('turbina')) {
      const station = layer('turbina');
      const x = 4.65, z = -16.6, ground = site.height(x, z);
      const alloy = material(0xb7bdb1), rim = material(0x8e9691);
      mesh(station, new T.CylinderGeometry(.085, .174, 4.7, 12), alloy,
        [x, ground + 2.35, z], 'mastro-eolico');
      box(station, 'nacele-da-turbina', [x, ground + 4.71, z], [.41, .34, .74], alloy);
      const rotor = new T.Group();
      rotor.position.set(x, ground + 4.73, z + .42);
      rotor.name = 'rotor-da-turbina';
      rotor.userData.kitMotion = rotor.name;
      station.add(rotor);
      cylinder(rotor, 'cubo', [0, 0, 0], [0, 0, .19], .206, rim, 12);
      for (let i = 0; i < 3; i++) {
        const arm = new T.Group();
        arm.rotation.z = i * Math.PI * 2 / 3;
        rotor.add(arm);
        box(arm, 'raiz-da-pa', [0, .44, .063], [.23, .67, .075], alloy);
        box(arm, 'pa', [-.049, .99, .067], [.17, .51, .071], alloy).rotation.z = .14;
      }
      host.updates.push(t => { rotor.rotation.z = t * .47; });
    }
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-23.7, 4.3, -37.5, 11.8], [1.85, 5.6, -39.8, 13.6], [23.7, 5.4, -47.5, 13.9],
    ]);
    Object.assign(host.anchors, {
      fileiras: [4.43, y, -3.95], inversores: [-2.8, y, -6.75],
      servico: [0, y, -1.72], perimetro: [0, y, -15.5],
    });
  }
  AutoShortsSceneKitsV1.register('parque-energia-fim-de-tarde', create);
})();
