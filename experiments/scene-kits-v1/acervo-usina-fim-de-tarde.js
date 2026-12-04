/* Usina hidrelétrica com represa e eólicas no fim da tarde, com a crista da barragem iluminada: fundo do acervo 3D
   (mpf03-usina-hidreletrica-v1.js). */
;(function () {
  'use strict';
  AutoShortsSceneKitsV1.register('acervo-usina-fim-de-tarde', host => AutoShortsAcervoFundoV3(host, {
    namespace: 'MPF03UsinaHidreletricaV1', hora: 'fim-de-tarde', tingir: [{ nome: 'nuvem', cor: 0xffc4a2 }],
    lampadas: [[-11, 9.05, -17.0, .14], [-6.5, 9.05, -17.0, .14], [6.5, 9.05, -17.0, .14], [11, 9.05, -17.0, .14]],
  }));
})();
