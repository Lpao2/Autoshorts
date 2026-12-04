/* Fazenda com celeiro e lavoura no fim da tarde, com a luz do celeiro acesa: fundo do acervo 3D (mpf12-fazenda-v1.js). */
;(function () {
  'use strict';
  AutoShortsSceneKitsV1.register('acervo-fazenda-fim-de-tarde', host => AutoShortsAcervoFundoV3(host, {
    namespace: 'MPF12FazendaV1', hora: 'fim-de-tarde', tingir: [{ nome: 'nuvem', cor: 0xffc4a2 }],
    acender: [{ nome: 'celeiro', cor: 0xb8d0d3, emissive: 0xffc27a, intensidade: .95 }],
    lampadas: [[-.55, 3.3, -9.72, .11], [5.82, 1.3, -6.47, .08]],
  }));
})();
