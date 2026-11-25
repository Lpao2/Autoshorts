/* Materials lab, with equipment on the interior side and a campus through the glazing. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, config, layer, enabled, material, box, mesh, cylinder, use } = host;
    const rear = -4.95, wallTop = 4.38;
    host.sky({
      top: '#80acd1', horizon: '#d9e8e7', cloudColor: '#fff5e4',
      clouds: .74, fogNear: 40, fogFar: 128,
    });
    const room = AutoShortsSceneKitsV1.room(host, {
      z: rear, width: 24, height: wallTop, bay: [-7.7, 4.45], sill: 1.34, head: 3.63, panes: 6,
      floor: 0x94a7a4, tile: 1.65, exterior: 0x8e9f75, wall: 0xaab8ae, trim: 0x4a686c,
    });
    const steel = material(0x536e73, { metalness: .18, roughness: .64 });
    const chalk = material(0xd4d8c9), jade = material(0x6c8983), graphite = material(0x354c53);
    const light = material(0xededd6, { emissive: 0xededd6, emissiveIntensity: .33 });
    for (const x of [-7.15, -4.0, -.95, 2.12, 5.26]) {
      box(room, 'open-roof-joist', [x, y + 4.24, rear + 1.20], [.15, .18, 2.55], steel);
      box(room, 'ceiling-light', [x, y + 4.12, rear + 1.14], [.27, .065, 1.34], light);
    }
    // Broad upper window strip and a thin technical rail just under it.
    box(room, 'service-rail', [-.8, y + 1.16, rear + .235], [16.7, .11, .13], jade);

    const campus = layer('campus');
    AutoShortsKitWorldV1.street(host, {
      z: -12.5, width: 3.8, crossing: -5.3,
      colors: { asphalt: 0x607073, sidewalk: 0xb0a89a, curb: 0xd0c8b8, paint: 0xdcd6bd },
      carColor: 0x996550, carPhase: 0, walkPhase: 47, twoPedestrians: true,
    });
    for (const [x, z, w, h, color] of [
      [-13.0, -19.8, 6.2, 4.55, 0xb3b7a9], [-6.15, -19.2, 5.4, 4.35, 0xc1aa92],
      [.5, -21.8, 6.4, 4.85, 0xa6b3ae], [8.8, -20.6, 6.2, 5.02, 0xb7afa0],
    ]) {
      use(campus, K.MPCidadeV1.criarEdificio({
        scene, x, y, z, largura: w, profundidade: 5.8, altura: h, cor: color, sombras: false,
      }), 'MPCidadeV1');
    }
    for (const [i, [x, z, species, scale]] of [
      [-7.9, -8.38, 'arvore_frondosa', .78], [3.9, -8.4, 'arvore_frondosa', .7],
      [8.8, -11.5, 'arvore_frondosa', .84], [1.6, -8.1, 'arbusto', 1.05],
      [-5.3, -8.43, 'arbusto', 1.22], [-15.0, -16.4, 'arvore_frondosa', 1.0],
    ].entries()) {
      use(campus, K.MPVegetacaoV1.criarEspecime({
        scene, x, y, z, especie: species, escala: scale, seed: config.seed + i, sombras: false,
      }), 'MPVegetacaoV1');
    }

    if (enabled('bancada')) {
      const benches = layer('bancadas');
      const benchZ = rear + .88;
      for (const [x, w] of [[-5.05, 3.5], [.68, 3.25], [5.25, 2.62]]) {
        box(benches, 'solid-worktop', [x, y + 1.03, benchZ], [w, .135, .81], chalk);
        box(benches, 'under-bench-shelf', [x, y + .28, benchZ], [w - .18, .085, .72], jade);
        for (const dx of [-w / 2 + .14, w / 2 - .14]) {
          for (const dz of [-.30, .30]) {
            box(benches, 'bench-support', [x + dx, y + .515, benchZ + dz], [.09, 1.03, .09], steel);
          }
        }
      }
      use(benches, K.MPDecoracaoIndustrialV1.criarLote({
        scene, lod: 'baixo', sombras: false, itens: [
          { tipo: 'caixa_plastica', posicao: [-5.75, y + .326, benchZ], escala: .64 },
          { tipo: 'caixote_metal', posicao: [-4.16, y + .326, benchZ - .03], escala: .65 },
        ],
      }), 'MPDecoracaoIndustrialV1');
      use(benches, K.MPDecoracaoIndustrialV1.criar({
        scene, tipo: 'painel_comando', posicao: [4.85, y + 1.102, benchZ - .16],
        escala: .68, yaw: -.14, lod: 'baixo', sombras: false,
      }), 'MPDecoracaoIndustrialV1');
      const specimen = [0xaeb4a5, 0xccb091, 0x9f8570].map(color => material(color));
      for (let i = 0; i < 5; i++) {
        const x = -.46 + i * .325;
        box(benches, 'specimen-tray', [x, y + 1.12, benchZ], [.24, .036, .32], graphite);
        mesh(benches, new T.CylinderGeometry(.089, .089, .16 + (i % 3) * .065, 12), specimen[i % 3],
          [x, y + 1.223 + (i % 3) * .0325, benchZ], 'materials-sample');
      }
    }
    if (enabled('ventilacao')) {
      const ducts = layer('ventilacao');
      const conduitZ = rear + .45, rail = y + 3.92;
      cylinder(ducts, 'horizontal-service-pipe', [-8.0, rail, conduitZ], [5.86, rail, conduitZ], .13, steel);
      for (const x of [-7.97, 5.83]) {
        cylinder(ducts, 'vertical-service-pipe', [x, y + .8, conduitZ], [x, rail, conduitZ], .13, steel);
        mesh(ducts, new T.SphereGeometry(.131, 10, 7), steel, [x, rail, conduitZ], 'pipe-elbow');
      }
      for (const x of [-7.25, -4.63, -2.0, .63, 3.3, 5.51]) {
        cylinder(ducts, 'pipe-coupling', [x - .043, rail, conduitZ], [x + .043, rail, conduitZ], .165, graphite);
        box(ducts, 'pipe-wall-bracket', [x, rail, rear + .24], [.105, .095, .36], steel);
      }
      const roofY = y + wallTop + .186, stackX = -2.82, stackZ = rear - .64;
      box(ducts, 'exhaust-base', [stackX, roofY + .09, stackZ], [.80, .18, .73], graphite);
      cylinder(ducts, 'roof-exhaust', [stackX, roofY + .18, stackZ], [stackX, roofY + 1.48, stackZ], .205, steel);
      mesh(ducts, new T.CylinderGeometry(.15, .33, .18, 12), graphite,
        [stackX, roofY + 1.50, stackZ], 'exhaust-cowl');
      const housingX = -4.72, housingY = roofY + .41, housingZ = rear - .69;
      box(ducts, 'vent-housing', [housingX, housingY, housingZ], [1.21, .82, .78], jade);
      mesh(ducts, new T.CylinderGeometry(.305, .305, .042, 24), graphite,
        [housingX, housingY, housingZ + .42], 'vent-aperture').rotation.x = Math.PI / 2;
      const fan = new T.Group();
      fan.position.set(housingX, housingY, housingZ + .46);
      ducts.add(fan);
      for (let i = 0; i < 4; i++) {
        const angle = i / 4 * Math.PI * 2;
        box(fan, 'fan-blade', [.153 * Math.cos(angle), .153 * Math.sin(angle), 0],
          [.234, .078, .021], steel).rotation.z = angle + .24;
      }
      host.updates.push(t => { fan.rotation.z = t * 2.15; });
    }
    if (enabled('pardal')) {
      host.bird(layer('pardal'), [-5.85, y + wallTop + .188, rear - .71], -.42);
    }
    if (enabled('nuvens')) {
      AutoShortsKitWorldV1.clouds(host, [
        [-32.5, 6.9, -54, 13.8], [-17.3, 9.55, -48, 10.6], [15.6, 12.1, -67, 16.5],
      ]);
    }
    Object.assign(host.anchors, {
      janela: [-1.65, y + 1.34, rear], telhado: [0, y + wallTop + .186, rear - .7],
      bancada: [-5.05, y + 1.10, rear + .88], campus: [0, y, -12.5],
    });
  }
  AutoShortsSceneKitsV1.register('laboratorio-materiais-dia', create);
})();
