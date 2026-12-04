/* Fundos do acervo 3D como kits de cenário: o fundo inteiro é o lugar, com o palco (raio 3) na origem, onde a
   máquina já está. Máquina maior: o fundo cresce até 1,3 vez (o catálogo só oferece o kit quando ela cabe).
   As âncoras do fundo (figurantes) entram nas âncoras do kit, já na escala e na altura do chão. */
;(function () {
  'use strict';
  window.AutoShortsAcervoFundoV1 = function (host, opts) {
    const api = window[opts.namespace];
    if (typeof api?.criar !== 'function') throw Error('Fundo do acervo indisponível: ' + opts.namespace);
    if (opts.ceu) host.sky(opts.ceu);
    const box = new THREE.Box3().setFromObject(CENA.scenerySubject);
    const reach = box.isEmpty() ? 0 : Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z));
    const escala = Math.min(1.3, Math.max(1, reach / 3));
    const fundo = api.criar({ THREE, escala, posicao: [0, host.floorY, 0] });
    host.use(host.layer('acervo'), fundo, opts.namespace);
    host.updates.push(t => fundo.atualizar(t));
    const ancoras = Object.entries(fundo.ancoras || {}).map(([nome, [x, y, z]]) => [nome, [x * escala, host.floorY + y * escala, z * escala]]);
    host.anchors = { ...host.anchors, ...Object.fromEntries(ancoras) };
    window.AUTOSHORTS_ACERVO_FUNDO = { namespace: opts.namespace, escala: +escala.toFixed(3), alcance: +reach.toFixed(2) };
  };
})();
