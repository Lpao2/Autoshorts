/* Local scenery-kit host. The episode still owns the subject, cast and camera. */
;(function () {
  'use strict';
  const T = window.THREE;
  const factories = new Map();

  function hideDemoScenery(subject, config, hide) {
    const { namespace } = config;
    if (namespace === 'MPPneumaticaV1' && config.id === 'estacao-agua-exterior') {
      // In the archived pump episode this rig is the supporting studio, with the pump beside it.
      subject.traverse(node => { if (node.isMesh) hide(node); });
      return;
    }
    if (namespace === 'MPArticulacoesV1') {
      for (const node of subject.children) {
        if (!node.isMesh) continue;
        const b = new T.Box3().setFromObject(node);
        const s = b.getSize(new T.Vector3());
        const floorFinish = s.x > 5.3 && s.z > 3.2 && s.y < .06 && b.max.y < .05;
        if (floorFinish || (b.max.z < -1.31 && b.max.y > .30)) hide(node);
      }
      return;
    }
    if (['MPUsinagemV1', 'MPCaixaEletronicoV1'].includes(namespace)) {
      const minimumChildren = namespace === 'MPUsinagemV1' ? 160 : 29;
      const stage = subject.children.find(node => node.isGroup && node.children.length >= minimumChildren);
      if (!stage) throw Error('Native factory or shop stage binding changed');
      for (const node of stage.children) {
        if (!node.isMesh) continue;
        const b = new T.Box3().setFromObject(node);
        const farWall = b.max.z < -2.04 && b.max.y > 1.1;
        const sideWall = namespace === 'MPUsinagemV1' && b.max.x < -4.49 && b.max.y > 3.0;
        const tileJoints = namespace === 'MPUsinagemV1' && b.max.y < .012
          && b.max.x - b.min.x < .025 && b.max.z - b.min.z > .45;
        if (farWall || sideWall || tileJoints) hide(node);
      }
      return;
    }
    if (namespace === 'MPTalhaoV1') {
      // The archived talhão has its own small barn strip in addition to the actual plot.
      const strip = subject.children.find(node => {
        if (!node.isGroup) return false;
        const box = new T.Box3().setFromObject(node);
        return box.max.z < -1.8 && box.max.x - box.min.x > 12;
      });
      if (!strip) throw Error('Talhão demo scenery binding changed');
      hide(strip);
    }
    if (!['MPGeologiaV1', 'MPRelojoariaV1'].includes(namespace)) return;
    // These native models also supply a base, work surface and display props.
    // Keep those. Remove only backdrop panels and the trim attached to those panels.
    const stage = subject.children.find(node => node.isGroup && node.children.length > 24);
    if (!stage) throw Error('Native display stage binding changed');
    let panels = 0;
    for (const child of stage.children) {
      if (!child.isMesh) continue;
      const b = new T.Box3().setFromObject(child);
      const size = b.getSize(new T.Vector3());
      const rear = b.max.z <= (namespace === 'MPGeologiaV1' ? -1.4 : -1.3);
      const partition = size.y > 2.4 && Math.min(size.x, size.z) < .19;
      const attachedTrim = rear && b.min.y > (namespace === 'MPGeologiaV1' ? .58 : 2.5);
      if (partition || attachedTrim) {
        hide(child);
        if (partition) panels++;
      }
    }
    if (panels !== 2) throw Error('Native demo panels no longer match the admitted shape');
  }

  function createContext(config, subject, layout) {
    const scene = K.scene;
    const ground = layout.stats.sourceFloor;
    const floorY = ground.max.y;
    const group = new T.Group();
    group.name = 'autoshorts-kit:' + config.id;
    scene.add(group);
    const priorVisibility = new Map();
    const materials = new Set(), geometries = new Set(), owned = [];
    const updates = [];
    const beforeFog = scene.fog;
    const dims = { layers: {}, sources: [] };
    const unit = new T.BoxGeometry(1, 1, 1);
    geometries.add(unit);
    let savedDome;
    let activeFog;
    let fogStyle;

    function hide(object) {
      if (!priorVisibility.has(object)) priorVisibility.set(object, object.visible);
      object.visible = false;
    }
    const knownFloors = [];
    subject.updateWorldMatrix(true, true);
    scene.traverse(node => {
      if (!node.isMesh || node === layout.surface.object) return;
      const box = new T.Box3().setFromObject(node);
      if (box.min.distanceTo(ground.min) < .012 && box.max.distanceTo(ground.max) < .012) {
        knownFloors.push(node);
      }
    });
    if (!knownFloors.length) throw Error('Measured floor binding missing for ' + config.namespace);
    if (config.piso === 'talhao') knownFloors.slice(1).forEach(hide);
    else knownFloors.forEach(hide);
    for (const node of scene.children) {
      if (node.name.startsWith('contextual-sky-')) hide(node);
    }
    hide(layout.group);
    if (K.domo) {
      savedDome = K.domo.visible;
      K.domo.visible = false;
    }
    hideDemoScenery(subject, config, hide);

    function layer(name) {
      const g = new T.Group();
      g.name = name;
      group.add(g);
      dims.layers[name] = g;
      return g;
    }

    function material(color, options = {}) {
      const m = new T.MeshStandardMaterial({ color, roughness: .83, ...options });
      materials.add(m);
      return m;
    }

    function mesh(parent, geometry, mat, pos, name) {
      geometries.add(geometry);
      const object = new T.Mesh(geometry, mat);
      object.position.set(...pos);
      object.name = name;
      object.receiveShadow = true;
      parent.add(object);
      return object;
    }

    function box(parent, name, position, size, mat) {
      const object = mesh(parent, unit, mat, position, name);
      object.scale.set(...size);
      return object;
    }

    function cylinder(parent, name, from, to, radius, mat, segments = 12) {
      const a = new T.Vector3(...from), b = new T.Vector3(...to);
      const mid = a.clone().lerp(b, .5);
      const tube = mesh(parent, new T.CylinderGeometry(radius, radius, a.distanceTo(b), segments),
        mat, mid.toArray(), name);
      tube.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
      return tube;
    }

    function use(parent, resource, source) {
      const root = resource.g || resource.root || resource.grupo;
      if (!root?.isObject3D) throw Error('Kit library source lacks scene root: ' + source);
      parent.add(root);
      owned.push(resource);
      if (source && !dims.sources.includes(source)) dims.sources.push(source);
      return resource;
    }

    function sky(opts) {
      const result = use(layer('ceu'), K.MPCoberturaVisualV1.criar({
        scene, horizonte: 0, densidade: opts.clouds, vento: .005, seed: config.seed,
        cores: { alto: opts.top, horizonte: opts.horizon, baixo: opts.horizon,
          nuvem: opts.cloudColor },
      }), 'MPCoberturaVisualV1');
      activeFog = new T.Fog(opts.horizon, opts.fogNear, opts.fogFar);
      fogStyle = opts;
      updates.push(t => result.atualizar(t));
    }

    function bird(parent, position, yaw = -.35) {
      const rig = K.MPCozyPardalV1.criar({ rotacaoY: yaw });
      rig.g.position.set(...position);
      rig.g.traverse(node => { node.castShadow = false; });
      use(parent, rig, 'MPCozyPardalV1');
      updates.push(time => {
        const phase = (time + .6) % 4.2;
        rig.atuar('inclinar_cabeca', Math.min(phase, 1.15), { duracao: 1.15, intensidade: .68 });
      });
    }

    function update(t) {
      if (K.domo) K.domo.visible = false;
      if (activeFog) {
        // The native frame sets default sky and fog in place before drawing the scene.
        activeFog.color.set(fogStyle.horizon);
        activeFog.near = fogStyle.fogNear;
        activeFog.far = fogStyle.fogFar;
        K.scene.fog = activeFog;
      }
      for (const draw of updates) draw(Math.max(0, t));
    }

    function dispose() {
      for (const resource of owned.reverse()) {
        if (resource.descartar) resource.descartar();
        else resource.dispose?.();
      }
      group.removeFromParent();
      for (const geometry of geometries) geometry.dispose();
      for (const m of materials) m.dispose();
      for (const [node, visible] of priorVisibility) node.visible = visible;
      scene.fog = beforeFog;
      if (K.domo && savedDome !== undefined) K.domo.visible = savedDome;
    }

    return {
      config, scene, group, ground, floorY, dims, layer, material, mesh, box, cylinder, use,
      sky, bird, updates, update, dispose, enabled: key => config.camadas.includes(key),
      anchors: { assunto: [0, floorY, 0] },
    };
  }

  function attach(config) {
    const factory = factories.get(config.id);
    if (!factory) throw Error('Unknown scenery kit ' + config.id);
    if (!['kit', 'talhao'].includes(config.piso)) throw Error('Unknown floor owner ' + config.piso);
    const mount = CENA.montar, draw = CENA.cena;
    let current;
    CENA.montar = function () {
      current?.dispose();
      const result = mount.apply(this, arguments);
      current = createContext(config, CENA.scenerySubject, CENA.environmentLayout);
      try {
        factory(current);
        current.update(0);
        window.AUTOSHORTS_SCENE_KIT = {
          id: config.id, seed: config.seed, floorOwner: config.piso,
          anchors: current.anchors, library: current.dims.sources,
          layers: Object.fromEntries(Object.entries(current.dims.layers)
            .map(([name, g]) => [name, g.children.length])),
        };
      } catch (error) {
        current.dispose();
        current = null;
        throw error;
      }
      return result;
    };
    CENA.cena = function (time) {
      const result = draw.apply(this, arguments);
      current.update(time);
      return result;
    };
  }

  function room(host, options) {
    const { box, layer, floorY: y, material } = host;
    const { z, width, height, bay, sill, head } = options;
    const [left, right] = bay;
    const floor = layer('piso');
    const floorMaterial = material(options.floor);
    floorMaterial.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec2 kitFloorXZ;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n'
        + 'kitFloorXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
      shader.fragmentShader = 'varying vec2 kitFloorXZ;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n' + [
          'vec2 kitTiles = kitFloorXZ / ' + options.tile.toFixed(3) + ';',
          'vec2 kitGrid = abs(fract(kitTiles + 0.5) - 0.5) / max(fwidth(kitTiles), vec2(0.004));',
          'float kitSeam = 1.0 - clamp(min(kitGrid.x, kitGrid.y), 0.0, 1.0);',
          'float kitMottle = sin(kitFloorXZ.x * 1.89) * sin(kitFloorXZ.y * 1.3);',
          'diffuseColor.rgb *= 1.0 + kitMottle * 0.022 - kitSeam * 0.072;',
        ].join('\n'));
    };
    // Indoor and outdoor materials meet at the rear wall.
    box(floor, 'interior-floor', [0, y - .09, (z + 55) / 2], [180, .18, 55 - z],
      floorMaterial);
    box(floor, 'exterior-ground', [0, y - .09, z - 220], [520, .18, 440],
      material(options.exterior));
    const g = layer('arquitetura');
    const wall = material(options.wall), trim = material(options.trim);
    const panel = (x0, x1, y0, y1, name) => box(g, name,
      [(x0 + x1) / 2, y + (y0 + y1) / 2, z], [x1 - x0, y1 - y0, .3], wall);
    panel(-width / 2, left, 0, height, 'wall-left');
    panel(right, width / 2, 0, height, 'wall-right');
    panel(left, right, 0, sill, 'wall-below-window');
    panel(left, right, head, height, 'wall-above-window');
    for (const x of [-width / 2 + .15, width / 2 - .15]) {
      box(g, 'room-return', [x, y + height / 2, z + 5], [.27, height, 10], wall);
    }
    const span = right - left;
    for (const level of [sill, head]) {
      box(g, 'window-frame', [(left + right) / 2, y + level, z + .1], [span + .15, .12, .30], trim);
    }
    for (let i = 0; i <= options.panes; i++) {
      const x = left + i * span / options.panes;
      box(g, 'window-mullion', [x, y + (sill + head) / 2, z + .10],
        [.10, head - sill, .21], trim);
    }
    box(g, 'window-sill', [(left + right) / 2, y + sill - .075, z + .18], [span + .38, .085, .5], trim);
    box(g, 'room-plinth', [0, y + .10, z + .15], [width - .2, .19, .06], trim);
    box(g, 'rear-roof', [0, y + height + .09, z - .70], [width + .45, .19, 2.05], trim);
    return g;
  }

  window.AutoShortsSceneKitsV1 = {
    register(id, factory) {
      if (factories.has(id)) throw Error('Duplicate scenery kit ' + id);
      factories.set(id, factory);
    },
    attach,
    room,
  };
})();
