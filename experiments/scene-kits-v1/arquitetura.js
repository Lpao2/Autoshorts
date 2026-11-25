/* Foundation and prefabricated site details for outdoor environments. */
;(function () {
  'use strict';
  const T = window.THREE;

  function terrain(host, options) {
    const { floorY: y, scene, config } = host;
    const ground = host.use(host.layer('terreno'), K.MPTerrenoContinuoV1.criar({
      scene, preset: options.preset, y, seed: config.seed, raio: 300,
      densidade: .76, amplitude: options.relief,
      cores: options.colors,
      areaPlana: { centro: [0, -3], tamanho: options.flat, y, transicao: 12 },
      resolucao: { nucleo: 30, passo: .95, passoDistante: 17 },
    }), 'MPTerrenoContinuoV1');
    return { ground, height: (x, z) => ground.amostra(x, z)?.y ?? y };
  }

  function pavement(host, parent, site, x, z, width, depth, mat) {
    const y = host.floorY;
    window.AutoShortsFloorsV1.mask(site.ground.mesh, [{
      min: { x: x - width / 2, z: z - depth / 2 },
      max: { x: x + width / 2, z: z + depth / 2 },
    }]);
    return host.box(parent, 'superficie-do-patio', [x, y - .092, z], [width, .184, depth], mat);
  }

  function trees(host, parent, height, positions) {
    for (const [i, [x, z, scale, especie = 'arvore_frondosa']] of positions.entries()) {
      host.use(parent, K.MPVegetacaoV1.criarEspecime({
        scene: host.scene, x, z, y: height(x, z), especie, escala: scale,
        seed: host.config.seed + i * 17, sombras: false,
      }), 'MPVegetacaoV1');
    }
  }

  function industrial(host, parent, items) {
    for (const [tipo, x, y, z, escala = 1, yaw = 0] of items) {
      host.use(parent, K.MPDecoracaoIndustrialV1.criar({
        scene: host.scene, tipo, posicao: [x, y, z], escala, yaw, lod: 'baixo', sombras: false,
      }), 'MPDecoracaoIndustrialV1');
    }
  }

  function lines(host, parent, y, z, length, depth, mat) {
    for (const side of [-1, 1]) {
      host.box(parent, 'borda-de-patio', [0, y + .003, z + side * depth / 2],
        [length, .008, .095], mat);
    }
    for (let x = -length / 2 + .8; x < length / 2; x += 3.6) {
      host.box(parent, 'eixo-tracejado', [x, y + .004, z], [1.85, .008, .105], mat);
    }
  }

  window.AutoShortsKitArchitectureV1 = { terrain, pavement, trees, industrial, lines };
})();
