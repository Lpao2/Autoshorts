/* Finish the visible exterior of a room whose own geometry must stay in place. */
;(function () {
  'use strict';
  const T = window.THREE;
  const profile = __EXTERIOR_PROFILE__;
  const palettes = {
    residencial: { ground: 0x94a682, walls: [0xc6b498, 0x9fac9f, 0xc6bba9] },
    campus: { ground: 0x99a988, walls: [0xb7beb2, 0xc3b7a3, 0xa4afa9] },
    servico: { ground: 0xa4a68f, walls: [0xa9b3ad, 0xc4bba8, 0x9eaea7] },
  };
  const palette = palettes[profile];
  const mount = CENA.montar, draw = CENA.cena;
  let exterior;

  function makeExterior(stage, layout) {
    const scene = K.scene;
    const bounds = new T.Box3().setFromObject(stage);
    if (bounds.isEmpty()) return null;
    const group = new T.Group();
    group.name = 'autoshorts-room-exterior';
    group.position.x = bounds.getCenter(new T.Vector3()).x;
    scene.add(group);
    const rear = bounds.min.z - .16, floorY = layout.stats.sourceFloor.max.y + .026;
    const updates = [], owned = [], materials = [], geometries = [];
    const anchors = {};
    function layer(name) {
      const node = new T.Group();
      node.name = name;
      group.add(node);
      return node;
    }
    function material(color, opts = {}) {
      const value = new T.MeshStandardMaterial({ color, roughness: .87, ...opts });
      materials.push(value);
      return value;
    }
    function box(parent, name, position, size, mat) {
      const geometry = new T.BoxGeometry(...size);
      geometries.push(geometry);
      const mesh = new T.Mesh(geometry, mat);
      mesh.name = name;
      mesh.position.set(...position);
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function use(parent, resource) {
      parent.add(resource.g || resource.root || resource.grupo);
      owned.push(resource);
    }
    const host = { scene, floorY, layer, material, box, use, updates, anchors,
      config: { seed: 47 }, enabled: key => key === 'trafego' || key === 'pedestres' };
    box(layer('terreno'), 'solo-externo', [0, floorY - .12, rear - 230], [500, .24, 460], material(palette.ground));
    const world = window.AutoShortsKitWorldV1;
    world.street(host, {
      z: rear - 8.5, width: 4.2, crossing: 2.8, carColor: 0x789a90, carPhase: 23.3, walkPhase: 34.8,
      colors: { asphalt: 0x646e6d, sidewalk: 0xbeb8ab, curb: 0xc9c1ad, paint: 0xe1dbca },
    });
    const distant = layer('vizinhos');
    for (const [i, x] of [-28, -17, -6.4, 5, 16.8, 29].entries()) {
      use(distant, K.MPCidadeV1.criarEdificio({
        scene, x, y: floorY, z: rear - 17 - (i % 2) * 3.6, largura: 7.2,
        profundidade: 6, altura: (profile === 'residencial' ? 3.5 : 4.5) + i % 3 * .62,
        cor: palette.walls[i % 3], sombras: false,
      }));
    }
    for (const [i, x] of [-13, -3.5, 11, 23].entries()) {
      use(distant, K.MPVegetacaoV1.criarEspecime({
        scene, x, y: floorY, z: rear - 12 - i % 2 * 2,
        especie: 'arvore_frondosa', escala: .90 + i % 3 * .11, seed: 59 + i, sombras: false,
      }));
    }
    const horizon = '#d7e4dc';
    const sky = K.MPCoberturaVisualV1.criar({
      scene, horizonte: 0, densidade: .62, vento: .005, seed: 47,
      cores: { alto: '#85adc8', horizonte: horizon, baixo: horizon, nuvem: '#fff1db' },
    });
    owned.push(sky);
    world.clouds(host, [[-24, 6.6, rear - 42, 12], [0, 7.5, rear - 48, 14], [23, 9.0, rear - 54, 16]]);
    const fog = new T.Fog(horizon, 34, 137);
    const wall = layout.group?.getObjectByName('background-wall');
    window.AUTOSHORTS_EXTERIOR_V2 = { profile, rear, floorY, buildings: 6, trees: 4 };
    return {
      update(t) {
        if (wall) wall.visible = false;
        if (K.domo) K.domo.visible = false;
        // The native player resets fog parameters at the start of each frame.
        fog.color.set(horizon);
        fog.near = 34;
        fog.far = 137;
        scene.fog = fog;
        sky.atualizar(t);
        for (const animate of updates) animate(t);
      },
      dispose() {
        for (const item of owned.reverse()) item.descartar?.();
        for (const value of geometries) value.dispose();
        for (const value of materials) value.dispose();
        group.removeFromParent();
      },
    };
  }

  CENA.montar = function () {
    exterior?.dispose();
    const result = mount.apply(this, arguments);
    const stage = K.scene.getObjectByName('autoshorts-selected-scenery') || CENA.scenerySubject;
    exterior = stage ? makeExterior(stage, CENA.environmentLayout) : null;
    exterior?.update(0);
    return result;
  };
  CENA.cena = function (time) {
    const result = draw.apply(this, arguments);
    exterior?.update(Math.max(0, time));
    return result;
  };
})();
