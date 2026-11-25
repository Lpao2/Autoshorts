/* Outdoor waterworks with separate process, service and perimeter layers. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, material, box, mesh, cylinder, use, enabled } = host;
    const style = AutoShortsKitArchitectureV1;
    host.sky({ top: '#81afc9', horizon: '#d2e5df', cloudColor: '#fff3e0',
      clouds: .65, fogNear: 49, fogFar: 144 });
    const site = style.terrain(host, {
      preset: 'campo', relief: 1.05, flat: [74, 71],
      colors: { baixo: '#95a382', alto: '#a8b391', sombra: '#788e76', seco: '#b8b69a' },
    });
    const deck = layer('circulacao');
    const concrete = material(0xa4b0a9), teal = material(0x5c7c7a);
    const line = material(0xd6c794);
    style.pavement(host, deck, site, 0, -3.2, 47, 31, concrete);
    for (const z of [-2.05, -14.0]) {
      box(deck, 'faixa-de-servico', [0, y + .005, z], [39, .010, .096], line);
    }
    const reserve = layer('perimetro');
    use(reserve, K.MPCercasPortoesMurosV1.criar({
      scene, tipo: 'rural', altura: 1.10, passo: 2.45, lod: 'baixo',
      pontos: [[-19.3, -6.0], [-20.8, -20.3], [17.7, -20.3], [20.2, -9.4]],
      superficie: { altura: site.height }, sombras: false,
    }), 'MPCercasPortoesMurosV1');
    style.trees(host, reserve, site.height, [
      [-18.7, -13.2, 1.25], [-14.6, -21.4, 1.25], [-6.2, -24.2, 1.10],
      [3.9, -22.3, 1.05], [13.5, -22.1, 1.2], [17.4, -17.05, .87],
      [-9.6, -22.2, .90, 'arbusto'], [8.75, -21.4, .97, 'arbusto'],
    ]);
    if (enabled('tanques')) {
      const treatment = layer('tratamento');
      const process = use(treatment, K.MPEstacaoTratamentoAguaV1.criarProcesso({
        scene, x: -1.2, y, z: -5.72, vazao: 12, nivel: .79, rpm: 9,
        preset: 'classico', sombras: false,
      }), 'MPEstacaoTratamentoAguaV1.criarProcesso');
      process.root.scale.setScalar(1.28);
      host.updates.push(t => process.atualizar(t));
      const water = material(0x609395, { roughness: .40, metalness: .12 });
      const rim = material(0x93aaa0);
      for (const [i, x] of [-6.65, 1.15].entries()) {
        const z = -12.28;
        mesh(treatment, new T.CylinderGeometry(2.46, 2.46, .91, 34), rim,
          [x, y + .456, z], 'parede-do-reservatorio');
        mesh(treatment, new T.CylinderGeometry(2.31, 2.31, .034, 34), water,
          [x, y + .924, z], 'superficie-da-agua');
        mesh(treatment, new T.TorusGeometry(2.398, .071, 8, 42), rim,
          [x, y + .953, z], 'borda-do-tanque').rotation.x = -Math.PI / 2;
        const pivot = new T.Group();
        pivot.position.set(x, y + 1.04, z);
        pivot.userData.kitMotion = 'raspador-do-tanque-' + i;
        treatment.add(pivot);
        box(pivot, 'passarela-do-raspador', [0, 0, 0], [4.64, .11, .31], teal);
        host.updates.push(t => { pivot.rotation.y = .12 * t + i * 1.23; });
      }
    }
    if (enabled('bombeamento')) {
      const pumps = layer('bombeamento');
      const pipe = material(0x537e7d, { metalness: .21, roughness: .58 });
      const metal = material(0xa3b0a5);
      for (const x of [6.5, 8.3, 10.1]) {
        cylinder(pumps, 'tronco-vertical', [x, y + .08, -4.1], [x, y + 1.22, -4.1], .145, pipe);
        cylinder(pumps, 'tubo-de-servico', [x, y + 1.22, -4.1], [x, y + 1.22, -8.48], .14, pipe);
        for (const z of [-4.35, -6.25, -8.17]) {
          cylinder(pumps, 'flange', [x, y + 1.22, z - .058], [x, y + 1.22, z + .058], .19, metal);
        }
      }
      box(pumps, 'casa-de-bombas', [9.5, y + 1.36, -12.25], [6.1, 2.72, 4], material(0xb8c3b8));
      box(pumps, 'cobertura-da-casa-de-bombas', [9.5, y + 2.77, -12.25], [6.45, .15, 4.34], teal);
      style.industrial(host, pumps, [
        ['painel_comando', 7.65, y, -10.05, .9], ['caixote_metal', 10.2, y, -9.9, .90],
        ['barreira', 11.9, y, -6.5, .85],
      ]);
    }
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-25.3, 7.4, -52, 13.9], [-4.5, 7.95, -55, 14.3], [21.5, 9.7, -63, 15.9],
    ]);
    Object.assign(host.anchors, {
      tanques: [-1.2, y, -5.72], bombeamento: [8.3, y, -4.1],
      passarela: [0, y, -2.05], perimetro: [0, y, -20.3],
    });
  }
  AutoShortsSceneKitsV1.register('estacao-agua-exterior', create);
})();
