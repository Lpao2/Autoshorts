/* Fundos do acervo 3D como kits de cenário, versão com palco configurável. Igual ao acervo-fundo.js (que fica como
   está, porque episódios já montados apontam para ele), mais dois parâmetros: o raio do palco (3 ou 5) e o quanto o
   fundo pode crescer para caber a máquina (até 1,3 vez no palco de raio 3; até 2,1 vezes no de raio 5). */
;(function () {
  'use strict';
  window.AutoShortsAcervoFundoV2 = function (host, opts) {
    const api = window[opts.namespace];
    if (typeof api?.criar !== 'function') throw Error('Fundo do acervo indisponível: ' + opts.namespace);
    if (opts.ceu) host.sky(opts.ceu);
    const raio = opts.raio || 3, maximo = opts.escalaMax || 1.3;
    const box = new THREE.Box3().setFromObject(CENA.scenerySubject);
    const reach = box.isEmpty() ? 0 : Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z));
    const escala = Math.min(maximo, Math.max(1, reach / raio));
    const fundo = api.criar({ THREE, escala, posicao: [0, host.floorY, 0] });
    host.use(host.layer('acervo'), fundo, opts.namespace);
    host.updates.push(t => fundo.atualizar(t));
    const ancoras = Object.entries(fundo.ancoras || {}).map(([nome, [x, y, z]]) => [nome, [x * escala, host.floorY + y * escala, z * escala]]);
    host.anchors = { ...host.anchors, ...Object.fromEntries(ancoras) };
    window.AUTOSHORTS_ACERVO_FUNDO = { namespace: opts.namespace, escala: +escala.toFixed(3), alcance: +reach.toFixed(2), raio };
  };
})();
