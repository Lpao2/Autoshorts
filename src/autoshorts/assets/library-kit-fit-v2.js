/* Keep a continuous level surface under the mechanism and its presenter. */
;(function () {
  'use strict';
  const kits = window.AutoShortsSceneKitsV1;
  const register = kits.register;

  function createFittedKit(create, host) {
    const factory = K.MPTerrenoContinuoV1;
    if (!factory) return create(host);
    const box = new THREE.Box3().setFromObject(CENA.scenerySubject);
    for (const actor of Object.values(CENA.atoresNarrativos ?? {})) {
      if (actor.g) box.expandByObject(actor.g);
    }
    if (box.isEmpty()) return create(host);
    K.MPTerrenoContinuoV1 = {...factory, criar(options) {
      const area = options.areaPlana;
      if (!area || area.recorte) return factory.criar(options);
      const [x, z] = area.centro;
      const sizes = [
        Math.max(area.tamanho[0], 2 * (Math.max(Math.abs(box.min.x - x), Math.abs(box.max.x - x)) + 3)),
        Math.max(area.tamanho[1], 2 * (Math.max(Math.abs(box.min.z - z), Math.abs(box.max.z - z)) + 3)),
      ];
      return factory.criar({ ...options, areaPlana: { ...area, tamanho: sizes } });
    }};
    try {
      return create(host);
    } finally {
      K.MPTerrenoContinuoV1 = factory;
    }
  }

  kits.register = function (id, create) {
    return register.call(this, id, host => createFittedKit(create, host));
  };
})();
