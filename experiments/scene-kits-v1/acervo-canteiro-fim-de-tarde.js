/* Canteiro de obras com guindaste no fim da tarde, com as luzes de serviço acesas: fundo do acervo 3D
   (mpf15-canteiro-obras-v1.js). */
;(function () {
  'use strict';
  AutoShortsSceneKitsV1.register('acervo-canteiro-fim-de-tarde', host => AutoShortsAcervoFundoV3(host, {
    namespace: 'MPF15CanteiroObrasV1', hora: 'fim-de-tarde', tingir: [{ nome: 'nuvem', cor: 0xffc4a2 }],
    lampadas: [[-2.24, 2.5, -9.05, .1], [.7, 2.5, -9.05, .1], [3.64, 2.5, -9.05, .1], [-2.24, 4.9, -9.05, .1],
      [3.64, 4.9, -9.05, .1], [3.75, 3.6, -6.59, .09], [-3.55, 8.95, -12.23, .12]],
  }));
})();
