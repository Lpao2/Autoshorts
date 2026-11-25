/* Optional background movement and streets shared by the scenery kits. */
;(function () {
  'use strict';
  const T = window.THREE;
  const distance = (t, speed, phase, span) => (t * speed + phase) % span;

  function movement(host, parent, id, g, dispose, source) {
    g.name = id;
    g.userData.kitMotion = id;
    g.traverse(node => { if (node.isMesh) node.castShadow = false; });
    host.use(parent, { g, descartar: dispose }, source);
  }

  function looseGeometry(g) {
    const geometries = new Set();
    g.traverse(node => { if (node.geometry) geometries.add(node.geometry); });
    return () => { for (const geometry of geometries) geometry.dispose(); };
  }

  function traffic(host, road, options, z, y) {
    const g = K.carro(options.carColor);
    const wheels = g.children.filter(node => node.geometry?.type === 'CylinderGeometry');
    const scale = 1.42;
    g.scale.setScalar(scale);
    movement(host, road, 'carro-de-fundo', g, looseGeometry(g), 'K.carro');
    if (options.night) {
      const tail = host.material(0xa84940, { emissive: 0xa73731, emissiveIntensity: .46 });
      for (const side of [-1, 1]) {
        host.box(g, 'lanterna-traseira', [-1.009, .46, side * .36], [.028, .077, .142], tail);
      }
    }
    host.updates.push(t => {
      const traveled = distance(t, 3.1, options.carPhase, 64);
      g.position.set(-34 + traveled, y, z + .08);
      for (const wheel of wheels) wheel.rotation.z = -traveled / (.22 * scale);
    });
  }

  function pedestrian(host, road, id, options, y, z) {
    const b = K.boneco(options.clothes);
    // Match the native city figurante setup and keep the pedestrian out of the shot targets.
    K.bonecos.splice(K.bonecos.indexOf(b), 1);
    K.semNome(b.g);
    b.fasePisca = options.phase * .054;
    b.g.scale.setScalar(options.scale);
    movement(host, road, 'pedestre-de-fundo-' + id, b.g, looseGeometry(b.g), 'K.boneco');
    host.updates.push(t => {
      const progress = distance(t, options.speed, options.phase, 64);
      b.reset(t);
      b.colocar([options.direction * (progress - 32), y, z], options.direction * Math.PI / 2);
      b.andar(t + options.phase * .039, options.speed * .89);
    });
  }

  function street(host, options) {
    const { box, floorY, material, layer, scene, enabled, use } = host;
    const { z, width, crossing, colors } = options;
    const y = floorY;
    const road = layer('rua');
    const asphalt = material(colors.asphalt);
    const concrete = material(colors.sidewalk);
    const curb = material(colors.curb);
    const paint = material(colors.paint);
    const drain = material(0x3e4949);
    const roadY = y + .024, walkY = y + .128;
    box(road, 'asfalto', [0, roadY - .022, z], [128, .044, width], asphalt);
    const junction = options.junction;
    const walkwayWidth = 1.62;
    const walkOffset = width / 2 + walkwayWidth / 2;
    if (junction) {
      const end = z - width / 2;
      box(road, 'rua-lateral', [junction.x, roadY - .022, end - 13],
        [junction.width, .044, 26], asphalt);
      for (const side of [-1, 1]) {
        const x = junction.x + side * (junction.width / 2 + .71);
        const sideLength = 26 - walkwayWidth;
        box(road, 'calcada-da-rua-lateral', [x, walkY - .064, end - walkwayWidth - sideLength / 2],
          [1.42, .128, sideLength], concrete);
      }
    }
    for (const side of [-1, 1]) {
      const edge = z + side * width / 2;
      const sidewalkZ = z + side * walkOffset;
      const spans = side === -1 && junction
        ? [[-64, junction.x - junction.width / 2], [junction.x + junction.width / 2, 64]]
        : [[-64, 64]];
      for (const [a, b] of spans) {
        const x = (a + b) / 2, length = b - a;
        box(road, 'calcada', [x, walkY - .064, sidewalkZ], [length, .128, walkwayWidth], concrete);
        box(road, 'meio-fio', [x, walkY - .057, edge + side * .105], [length, .117, .219], curb);
        box(road, 'borda-pintada', [x, roadY + .0018, edge - side * .22], [length, .004, .045], paint);
      }
      for (const x of [crossing - 4.9, crossing + 3.8]) {
        box(road, 'boca-de-lobo', [x, roadY + .006, edge - side * .108], [.59, .012, .165], drain);
        for (const dx of [-.19, -.095, 0, .095, .19]) {
          box(road, 'ranhura-da-grade', [x + dx, roadY + .014, edge - side * .109],
            [.021, .004, .116], curb);
        }
      }
    }
    for (let i = -3; i <= 3; i++) {
      box(road, 'faixa-de-pedestres', [crossing, roadY + .0019, z + i * .44], [1.83, .004, .235], paint);
    }
    box(road, 'linha-de-retencao', [crossing - 2.12, roadY + .0027, z], [.12, .005, width - .56], paint);
    for (const [tipo, dx, escala] of [['banco_praca', -2.18, .88], ['lixeira_urbana', -3.30, .73]]) {
      use(road, K.MPDecoracaoUrbanaV1.criar({
        scene, tipo, posicao: [crossing + dx, walkY, z - walkOffset - .53],
        escala, lod: 'baixo', sombras: false,
      }), 'MPDecoracaoUrbanaV1');
    }
    if (enabled('trafego')) traffic(host, road, options, z, roadY);
    if (enabled('pedestres')) {
      pedestrian(host, road, 1, {
        direction: 1, speed: .85, phase: options.walkPhase, scale: 1.05,
        clothes: { roupa: 'moletom', barba: false, cores: {
          moletom: 0x5e7771, calca: 0x495759, cabelo: 0x352e29, pele: 0xa77556,
        } },
      }, walkY, junction ? z + walkOffset - .40 : z - walkOffset + .16);
      if (options.twoPedestrians) {
        pedestrian(host, road, 2, {
          direction: -1, speed: .89, phase: options.walkPhase + 2.7, scale: 1.06,
          clothes: { tipo: 'menina', cores: {
            vestido: 0x8b6b58, cabeloMenina: 0x4a3430, pele: 0xb08464,
          } },
        }, walkY, z + walkOffset + .2);
      }
    }
    Object.assign(host.anchors, {
      rua: [crossing, roadY, z], calcada: [crossing, walkY, z - walkOffset],
    });
    return road;
  }

  function flock(host, { depth = -7.4, altitudeOffset = 0 } = {}) {
    const flight = host.layer('passaros-em-voo');
    for (const [i, [dx, dz, altitude, scale]] of [
      [0, 0, 4.30, 1.24], [-.92, -.53, 3.94, 1.16], [-1.54, .59, 5.05, 1.20],
    ].entries()) {
      const bird = K.MPCozyPardalV1.criar({
        escala: scale, cores: { dorso: 0x52605b, asa: 0x394943, cauda: 0x47524c, pena: 0x869185 },
      });
      for (const leg of Object.values(bird.juntas.pernas)) {
        for (const part of [leg.upper, leg.lower, leg.knee, leg.foot]) part.visible = false;
      }
      const g = bird.g;
      host.use(flight, bird, 'MPCozyPardalV1');
      g.name = 'passaro-em-voo-' + (i + 1);
      g.userData.kitMotion = g.name;
      g.traverse(node => { if (node.isMesh) node.castShadow = false; });
      host.updates.push(t => {
        const x = -22 + distance(t, 3, 16.8, 42);
        const wave = t * .78 + i * .9;
        const flap = .53 * Math.sin(t * 18.8 + i * 1.6);
        g.position.set(x + dx, host.floorY + altitude + altitudeOffset + .26 * Math.sin(wave), depth + dz);
        g.rotation.set(0, Math.PI / 2, .09 * Math.sin(wave));
        for (const [id, wing] of Object.entries(bird.juntas.asas)) {
          const sign = id === 'E' ? -1 : 1;
          wing.rotation.set(.045, -sign * 1.15, sign * flap, 'ZYX');
        }
      });
    }
  }

  function cloudTexture(seed) {
    const canvas = document.createElement('canvas');
    const width = canvas.width = 320;
    const height = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    const random = K.rand(seed);
    const lobes = [
      [.20, .63, .16, .24], [.34, .52, .20, .32], [.50, .44, .20, .38],
      [.63, .51, .19, .29], [.76, .61, .16, .23], [.86, .65, .10, .16],
    ].map(([x, y, w, h]) => [x, y + (random() - .5) * .10, w, h]);
    for (let y = 0; y < height; y++) {
      const v = y / height;
      const light = 251 - 23 * T.MathUtils.smoothstep(v, .46, .93);
      for (let x = 0; x < width; x++) {
        const u = x / width;
        let uncovered = 1;
        const noise = .08 * Math.sin(u * 34 + v * 18) * Math.sin(v * 32 - u * 15);
        for (const [cx, cy, rx, ry] of lobes) {
          const radius = ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
          uncovered *= T.MathUtils.smoothstep(radius + noise, .49, 1.13);
        }
        const pixel = (y * width + x) * 4;
        image.data[pixel] = light;
        image.data[pixel + 1] = light + 2;
        image.data[pixel + 2] = light + 4;
        image.data[pixel + 3] = 240 * (1 - uncovered);
      }
    }
    ctx.putImageData(image, 0, 0);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }

  function clouds(host, positions) {
    const sky = host.layer('nuvens');
    for (const [i, [x, y, z, width]] of positions.entries()) {
      const map = cloudTexture(host.config.seed + i * 19);
      const material = new T.SpriteMaterial({
        map, transparent: true, opacity: .83, depthWrite: false, fog: true, toneMapped: false,
      });
      const cloud = new T.Sprite(material);
      cloud.scale.set(width, width * .40, 1);
      movement(host, sky, 'nuvem-de-fundo-' + (i + 1), cloud, () => {
        material.dispose();
        map.dispose();
      });
      host.updates.push(t => cloud.position.set(x + t * .091, host.floorY + y, z));
    }
  }

  function nativeProp(host, parent, g, source) {
    g.traverse(node => { if (node.isMesh) node.castShadow = false; });
    return host.use(parent, { g, descartar: looseGeometry(g) }, source);
  }

  window.AutoShortsKitWorldV1 = { street, flock, clouds, nativeProp, pedestrian };
})();
