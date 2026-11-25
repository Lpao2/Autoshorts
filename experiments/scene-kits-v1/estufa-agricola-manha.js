/* A light, open greenhouse with modular crop beds in a continuous landscape. */
;(function () {
  'use strict';
  const T = window.THREE;

  function create(host) {
    const { scene, floorY: y, layer, material, box, mesh, use, enabled } = host;
    const style = AutoShortsKitArchitectureV1;
    host.sky({ top: '#8eb6ce', horizon: '#d8e6d2', cloudColor: '#fff5de',
      clouds: .71, fogNear: 40, fogFar: 137 });
    const site = style.terrain(host, {
      preset: 'campo', relief: 1.34, flat: [54, 48],
      colors: { baixo: '#94a774', alto: '#b0ba81', sombra: '#768e68', seco: '#bcaf86' },
    });
    const habitat = layer('campo');
    style.trees(host, habitat, site.height, [
      [-9.7, -10.7, .94], [-11.4, -13.2, .89], [-7.3, -18.4, 1.12],
      [7.1, -14.2, .99], [9.0, -17.4, 1.06], [11.5, -16.1, .91],
      [-16.6, -27, 1.2], [-12.3, -25.1, 1.18], [14.8, -26.4, 1.22],
      [-8.8, -7.9, .84, 'arbusto'], [6.34, -10.4, .77, 'arbusto'],
    ]);
    const path = layer('acesso');
    const sand = material(0xb0aa8d);
    style.pavement(host, path, site, 0, -4.1, 3.5, 15.0, sand);
    const structure = use(layer('estufa'), K.MPEstufaAgricolaC30V1.criarEstrutura({
      scene, x: -1.6, y, z: -9.25, largura: 14.7, profundidade: 13, peDireito: 3.33,
      elevacaoTelhado: 1.49, baias: 4, preset: 'classico', sombras: false,
      corte: 'fechado', porta: 1, abertura: .65, ventilando: enabled('ventilacao'),
    }), 'MPEstufaAgricolaV1.criarEstrutura');
    structure.root.scale.setScalar(.82);
    host.updates.push(t => structure.atualizar(t, {
      corte: 'fechado', porta: 1, abertura: .65 + .10 * Math.sin(t * .38),
      ventilando: enabled('ventilacao'), rpm: 48,
    }));
    if (enabled('cultivo')) {
      const beds = layer('cultivo');
      const soil = material(0x8e7758), timber = material(0xa99b76);
      const leaf = [material(0x6b8d56), material(0x83a966), material(0x6f9a6b)];
      const geometry = new T.IcosahedronGeometry(1, 0);
      for (const [row, x] of [-5.1, -3.1, .05, 2.0].entries()) {
        const z = -10.0;
        box(beds, 'canteiro-elevado', [x, y + .17, z], [1.37, .34, 6.6], timber);
        box(beds, 'terra-do-canteiro', [x, y + .338, z], [1.24, .076, 6.43], soil);
        for (let i = 0; i < 8; i++) {
          for (const dx of [-.29, .29]) {
            const plant = mesh(beds, geometry, leaf[(row + i) % 3],
              [x + dx, y + .52 + (i % 3) * .04, z - 2.65 + .75 * i], 'folhagem-do-canteiro');
            plant.scale.set(.205, .22 + (i % 3) * .04, .18);
            plant.rotation.y = i * 1.2;
          }
        }
      }
      for (const [tipo, x, z] of [['caixa_colheita', -4.6, -3.28], ['regador', -3.8, -3.57]]) {
        use(beds, K.MPDecoracaoRuralV1.criar({
          scene, tipo, posicao: [x, y, z], escala: .94, lod: 'baixo', sombras: false,
        }), 'MPDecoracaoRuralV1');
      }
    }
    if (enabled('voo')) AutoShortsKitWorldV1.flock(host, { depth: -5.9, altitudeOffset: 1.10 });
    if (enabled('nuvens')) AutoShortsKitWorldV1.clouds(host, [
      [-26, 7.25, -47, 14.4], [-5.6, 8.55, -48, 11.2], [18.8, 9.15, -57, 15.2],
    ]);
    Object.assign(host.anchors, {
      portao: [-1.6, y, -3.92], canteiros: [-3.1, y, -10], ventilacao: [-1.6, y + 2.6, -9.25],
      campo: [0, y, -21],
    });
  }
  AutoShortsSceneKitsV1.register('estufa-agricola-manha', create);
})();
