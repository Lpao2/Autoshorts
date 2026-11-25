/* One landscape. The production subject can sit on the field or supply its own plot. */
;(function () {
  'use strict';
  const T = window.THREE;

  function colorTrail(terrain) {
    const positions = terrain.mesh.geometry.attributes.position;
    const colors = terrain.mesh.geometry.attributes.color;
    const ochre = new T.Color(0xa88a61), shadow = new T.Color(0x6d8457);
    const color = new T.Color();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      const trailZ = -8.0 - .14 * x + Math.sin(x * .15) * 1.35;
      const trail = 1 - T.MathUtils.smoothstep(Math.abs(z - trailZ), .8, 1.9);
      const meadow = T.MathUtils.smoothstep(-z, 8, 24) * (.5 + .5 * Math.cos(x * .23 + z * .12));
      const pasture = .5 + .5 * Math.sin(x * .29 + z * .12) * Math.cos(z * .29);
      color.fromBufferAttribute(colors, i).lerp(shadow, meadow * .21 + pasture * .16)
        .lerp(ochre, trail * .90);
      colors.setXYZ(i, color.r, color.g, color.b);
    }
    colors.needsUpdate = true;
  }

  function create(host) {
    const { scene, floorY, ground, config, layer, enabled, material, box, mesh, use } = host;
    host.sky({
      top: '#6c9fc4', horizon: '#cedcc7', cloudColor: '#fff5dc',
      clouds: .82, fogNear: 49, fogFar: 174,
    });
    const terrain = use(layer('terreno'), K.MPTerrenoContinuoV1.criar({
      scene, preset: 'campo', seed: config.seed, y: floorY, raio: 340,
      amplitude: 3.6, frequencia: .028, densidade: .82,
      cores: { baixo: '#77954b', alto: '#a1b26a', sombra: '#587748', seco: '#a99364' },
      areaPlana: { centro: [0, 0], tamanho: [19, 13], y: floorY, transicao: 10 },
      resolucao: { nucleo: 26, passo: .80, passoDistante: 18 },
    }), 'MPTerrenoContinuoV1');
    colorTrail(terrain);
    if (config.piso === 'talhao') window.AutoShortsFloorsV1.mask(terrain.mesh, [ground]);
    const height = (x, z) => terrain.amostra(x, z)?.y ?? floorY;

    const foliage = layer('vegetacao');
    const trees = [
      [-10.1, -9.5, 1.08], [-8.8, -11.5, .86], [-12.3, -11.6, 1.28],
      [6.1, -10.6, .85], [8.4, -12.2, 1.08], [10.1, -13.0, .78],
      [-18, -18, 1.36], [2.6, -20, 1.08], [12.7, -21, 1.08], [-3.4, -22.5, .82],
      [-25, -31, 1.55], [-20, -31, 1.3], [-16, -29, 1.45], [-14, -34, 1.28],
      [11, -35, 1.48], [16, -37, 1.30], [20, -37, 1.55], [23, -34, 1.4],
    ];
    for (const [i, [x, z, scale]] of trees.entries()) {
      use(foliage, K.MPVegetacaoV1.criarEspecime({
        scene, especie: 'arvore_frondosa', x, z, y: height(x, z), escala: scale,
        seed: config.seed + i, sombras: false,
      }), 'MPVegetacaoV1');
    }
    use(foliage, K.MPVegetacaoV1.criar({
      scene, superficie: terrain, area: { centro: [0, 0], tamanho: [49, 38] },
      mistura: { graminea: 1 }, quantidade: 3150, densidade: 1, escala: [.17, .39],
      exclusoes: [
        { tipo: 'retangulo', centro: [0, .25], tamanho: [12.5, 8.6] },
        { tipo: 'retangulo', centro: [0, -8], tamanho: [14, 2.0] },
      ],
      seed: config.seed + 2, distancia: .08, sombras: false,
    }), 'MPVegetacaoV1');

    const structures = layer('entorno');
    const fenceZ = -5.9;
    use(structures, K.MPCercasPortoesMurosV1.criar({
      scene, tipo: 'rural', altura: .92, passo: 1.65, lod: 'baixo',
      pontos: [[-15, -3], [-11.8, fenceZ], [-3.2, fenceZ], [.5, fenceZ - .45],
        [4.8, -7.4], [10.8, -7.7], [13.5, -10.4]],
      superficie: { altura: height }, sombras: false,
    }), 'MPCercasPortoesMurosV1');
    for (const [x, z, color, h] of [[-4.4, -16, 0xc9a582, 3.3], [7.5, -22, 0xa4aea1, 3.65]]) {
      const y = height(x, z);
      use(structures, K.MPCidadeV1.criarEdificio({
        scene, x, y, z, largura: 4.7, profundidade: 4.2, altura: h,
        cor: color, sombras: false,
      }), 'MPCidadeV1');
      const gable = new T.Shape();
      gable.moveTo(-2.1, 0);
      gable.lineTo(0, .78);
      gable.lineTo(2.1, 0);
      gable.closePath();
      const wall = material(color);
      const roof = material(x < 0 ? 0xa46c50 : 0x727f70);
      mesh(structures, new T.ExtrudeGeometry(gable, { depth: 4.7, bevelEnabled: false }),
        wall, [x - 2.35, y + h + .025, z], 'barn-gable').rotation.y = Math.PI / 2;
      for (const side of [-1, 1]) {
        box(structures, 'barn-roof', [x, y + h + .415, z + side * 1.14], [5.05, .136, 2.45], roof)
          .rotation.x = side * .355;
      }
    }

    if (enabled('colheita')) {
      const crops = layer('colheita');
      const objects = [
        ['rolo_feno', 2.9, -6.9, 1.3], ['rolo_feno', 4.45, -7.1, 1.1],
        ['rolo_feno', -7.4, -10.6, 1.05], ['rolo_feno', -8.9, -9.8, 1.2],
        ['fardo_feno', 6.3, -6.1, 1.15], ['caixa_colheita', 6.9, -6.0, 1],
      ];
      use(crops, K.MPDecoracaoRuralV1.criarLote({
        scene, lod: 'baixo', sombras: false, itens: objects.map(([tipo, x, z, escala], i) => ({
          tipo, posicao: [x, height(x, z), z], escala, yaw: i * .43,
        })),
      }), 'MPDecoracaoRuralV1');
      const clay = material(0x9d7957);
      const stems = material(0x81964a), leaves = material(0x9cab61);
      for (const z of [-11.8, -12.55, -13.3]) {
        box(crops, 'raised-row', [3.5, height(3.5, z) - .03, z], [5.7, .12, .40], clay);
        for (let i = 0; i < 12; i++) {
          const x = .95 + .46 * i, y = height(x, z);
          box(crops, 'plant', [x, y + .15, z], [.065, .31, .065], stems);
          box(crops, 'leaves', [x, y + .28, z], [.26, .10, .15], leaves).rotation.z = (i % 2 ? .45 : -.45);
        }
      }
    }
    if (enabled('geologia')) {
      const stones = layer('afloramento');
      const rockGeometry = new T.DodecahedronGeometry(1, 0);
      const shades = [0x817d6b, 0x998571, 0x776f61].map(color => material(color, { flatShading: true }));
      const rockLocations = [
        [-3.75, -2.7, .53], [-4.3, -3.2, .39], [-4.9, -2.76, .24],
        [2.8, -3.65, .58], [3.45, -4.0, .35], [3.8, -3.37, .29],
        [-6.2, -7.65, .81], [-7.05, -7.3, .58],
      ];
      for (const [i, [x, z, size]] of rockLocations.entries()) {
        const stone = mesh(stones, rockGeometry, shades[i % shades.length],
          [x, height(x, z) + size * .35, z], 'rock-outcrop');
        stone.scale.set(size * 1.16, size * .60, size * .79);
        stone.rotation.set(.18 + i * .21, i * 1.4, -.14 + i * .13);
      }
    }
    if (enabled('pardal')) {
      host.bird(layer('pardal'), [-3.23, height(-3.23, fenceZ) + .94, fenceZ], .22);
    }
    if (enabled('voo')) AutoShortsKitWorldV1.flock(host);
    if (enabled('nuvens')) {
      AutoShortsKitWorldV1.clouds(host, [
        [-34, 9.8, -61, 16.4], [-17.6, 10.5, -51, 11.6], [9.6, 13.8, -66, 17.2],
      ]);
    }
    Object.assign(host.anchors, {
      talhao: [0, floorY, 0], trilha: [0, height(0, -8), -8],
      cerca: [-3.2, height(-3.2, fenceZ), fenceZ], horizonte: [0, height(0, -38), -38],
    });
  }
  AutoShortsSceneKitsV1.register('campo-verde-dia', create);
})();
