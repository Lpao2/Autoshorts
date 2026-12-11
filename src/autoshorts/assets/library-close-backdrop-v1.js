/* Studio backdrop for detail shots. Blur the set at low resolution, then compose it inside the original canvas. */
;(function () {
  'use strict';

  let config;
  try { config = __LIBRARY_CLOSE_BACKDROP__; }
  catch (_) { return; }
  const T = window.THREE, sceneAPI = window.CENA;
  if (!T || typeof K === 'undefined' || !sceneAPI?.montar || !sceneAPI.cena || !config) return;

  const FADE = .32, PLATE_ORDER = -100000, WIDTH = 64, HEIGHT = 114;
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const option = (value, fallback) => Number.isFinite(value) ? clamp(value) : fallback;
  const luma = ({r, g, b}) => .2126 * r + .7152 * g + .0722 * b;
  const intensity = option(config.intensidade, 1);
  const blur = option(config.desfoque, .8);
  const hex = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  if (intensity === 0) return;

  let shots = [], selected, resources, disabled = false, covering = false;
  let installedRender, rendering = false;
  let savedVignette;
  const allocated = [];
  function keep(resource) {
    allocated.push(resource);
    return resource;
  }
  function release() {
    resources = undefined;
    for (const resource of allocated.splice(0)) {
      try { resource.dispose(); } catch (_) { /* Keep releasing the remaining resources. */ }
    }
  }
  function disable(error) {
    disabled = true;
    selected = undefined;
    restoreVignette();
    release();
    try { console.warn('library-close-backdrop-v1 desativado', error); } catch (_) {}
  }

  function schedule(timeline) {
    const byId = new Map((config.shots ?? timeline.roteiro?.frases ?? [])
      .map(s => [s.id ?? s.plano, s]));
    const entries = timeline.frases.map((f, i) => {
      const shot = byId.get(f.plano);
      return {
        start: i === 0 ? 0 : f.inicio,
        end: timeline.frases[i + 1]?.inicio ?? timeline.total,
        detail: (shot?.camera ?? f.camera) === 'detalhe',
        target: sceneAPI.objetosNarrativos?.[shot?.target ?? f.mostra?.[0]],
      };
    });
    for (let i = 0; i < entries.length;) {
      if (!entries[i].detail) { i++; continue; }
      let next = i + 1;
      while (entries[next]?.detail) next++;
      for (let j = i; j < next; j++) {
        entries[j].fadeIn = entries[i].start;
        entries[j].fadeOut = entries[next - 1].end;
      }
      i = next;
    }
    return entries.filter(shot => shot.detail);
  }

  function texture(width, height, paint) {
    const pixels = new Uint8Array(width * height * 4);
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i += 4) {
        paint(pixels, i, x / (width - 1), y / (height - 1));
      }
    }
    const map = keep(new T.DataTexture(pixels, width, height));
    map.colorSpace = T.SRGBColorSpace;
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    return map;
  }

  function dominantColor(roots, includeNeutral = false) {
    const color = new T.Color(0, 0, 0), scale = new T.Vector3(), size = new T.Vector3();
    let totalArea = 0;
    for (const root of roots) {
      if (!root?.isObject3D) continue;
      root.updateWorldMatrix(true, true);
      root.traverseVisible(node => {
        const material = node.material;
        if (!node.isMesh || !material?.color?.isColor || !material.visible || material.transparent) return;
        const rgb = material.color.getRGB({}, T.SRGBColorSpace);
        if (!includeNeutral && Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b) < .025) return;
        node.geometry.boundingBox ?? node.geometry.computeBoundingBox();
        scale.setFromMatrixScale(node.matrixWorld);
        const {x, y, z} = node.geometry.boundingBox.getSize(size).multiply(scale);
        // Large painted surfaces carry more of the set palette than small props.
        const area = x * y + y * z + z * x;
        color.r += rgb.r * area;
        color.g += rgb.g * area;
        color.b += rgb.b * area;
        totalArea += area;
      });
    }
    return totalArea > 0 && Number.isFinite(totalArea) ? color.multiplyScalar(1 / totalArea) : null;
  }

  function sceneryTint(scene, scenery, kits) {
    const srgb = color => color.getRGB({}, T.SRGBColorSpace);
    if (hex(config.cor)) return srgb(new T.Color(config.cor));
    const layout = sceneAPI.environmentLayout;
    const dominant = dominantColor(scenery) ?? dominantColor(kits)
      ?? dominantColor([layout?.group ?? layout?.backdrop?.group, layout?.surface?.object]);
    if (dominant) return dominant;
    const channel = K.tl?.roteiro?.cor;
    const surroundings = scene.fog?.color ?? (scene.background?.isColor ? scene.background : K.hemi?.color);
    return srgb(hex(channel) ? new T.Color(channel) : surroundings ?? new T.Color(0x888888));
  }

  function backdropMap(tint, baseTint) {
    const grey = luma(tint);
    const offset = [tint.r - grey, tint.g - grey, tint.b - grey];
    const baseGrey = baseTint && luma(baseTint);
    const sameHue = baseTint && offset[0] * (baseTint.r - baseGrey)
      + offset[1] * (baseTint.g - baseGrey) + offset[2] * (baseTint.b - baseGrey) > 0;
    const saturation = Math.min(.9, (sameHue ? .021 : .069) / Math.max(...offset.map(Math.abs)));
    const lift = baseTint ? Math.max(-.025, Math.min(.025, (.56 - baseGrey) * .20)) : 0;
    return texture(96, 160, (data, i, u, v) => {
      const edge = smooth((Math.max(Math.abs(u * 2 - 1), Math.abs(v * 2 - 1)) - .72) / .28);
      const light = .593 + .113 * v + lift - .024 * edge;
      for (let channel = 0; channel < 3; channel++) {
        data[i + channel] = Math.round(255 * (light + offset[channel] * saturation));
      }
      data[i + 3] = 255;
    });
  }

  function restoreVignette() {
    if (!savedVignette) return;
    const [style, opacity] = savedVignette;
    savedVignette = undefined;
    style.opacity = opacity;
  }

  function softenVignette(style, weight) {
    restoreVignette();
    if (!style) return;
    savedVignette = [style, style.opacity];
    style.opacity = (Number(style.opacity || 1) * (1 - .82 * weight)).toFixed(4);
  }

  function environment(scene) {
    const layout = sceneAPI.environmentLayout;
    const scenery = scene.children.filter(node => node.name === 'autoshorts-selected-scenery');
    const kits = scene.children.filter(node => node.name.startsWith('autoshorts-kit:'));
    const roots = [K.domo, layout?.group, layout?.backdrop?.group, layout?.surface?.object,
      ...kits, ...scenery].filter(node => node?.isObject3D);
    const set = new Set(), orders = [], translucent = new Set();
    for (const root of roots) root.traverse(node => set.add(node));
    for (const node of set) {
      if (node.isGroup || node.material) orders.push(node);
      for (const material of [].concat(node.material ?? [])) {
        if (material?.transparent) translucent.add(material);
      }
    }
    // In particular, leave transparent materials shared with the mechanism or its x-ray alone.
    scene.traverse(node => {
      if (set.has(node)) return;
      for (const material of [].concat(node.material ?? [])) translucent.delete(material);
    });
    return {set, orders, translucent, scenery, kits};
  }

  function localBounds(object) {
    if (!object?.isObject3D) return null;
    object.updateWorldMatrix(true, true);
    const box = new T.Box3().setFromObject(object);
    return box.isEmpty() ? null : box.applyMatrix4(object.matrixWorld.clone().invert());
  }

  function createResources(scene) {
    const {set, orders, translucent, scenery, kits} = environment(scene);
    const base = sceneAPI.objetosNarrativos?.base;
    const gradient = backdropMap(sceneryTint(scene, scenery, kits), dominantColor([base], true));
    const capture = keep(new T.WebGLRenderTarget(WIDTH, HEIGHT));
    const defocused = keep(new T.WebGLRenderTarget(WIDTH, HEIGHT, {depthBuffer: false}));
    const plane = keep(new T.PlaneGeometry(1, 1));
    const filterScene = new T.Scene(), filterCamera = new T.Camera();
    const filter = new T.Mesh(plane, keep(new T.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        scenery: {value: capture.texture},
        gradient: {value: gradient},
        stepUV: {value: new T.Vector2((.45 + 3.1 * blur) / WIDTH, (.45 + 3.1 * blur) / HEIGHT)},
        detail: {value: .28 - .08 * blur},
      },
      vertexShader: `
        varying vec2 screenUV;
        void main() {
          screenUV = uv;
          gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D scenery;
        uniform sampler2D gradient;
        uniform vec2 stepUV;
        uniform float detail;
        varying vec2 screenUV;
        const vec3 LUMA = vec3(.2126, .7152, .0722);
        void main() {
          float blurred = 0.0;
          for (int y = -1; y <= 1; ++y) {
            for (int x = -1; x <= 1; ++x) {
              float weight = (2.0 - abs(float(x))) * (2.0 - abs(float(y)));
              blurred += weight * dot(texture2D(scenery, screenUV + vec2(float(x), float(y)) * stepUV).rgb, LUMA);
            }
          }
          vec3 color = texture2D(gradient, screenUV).rgb;
          float light = dot(color, LUMA);
          float midtone = clamp(.362 + (light - .27) * .83, .36, .57);
          float variation = sqrt(clamp(blurred / 16.0, 0.0, 1.0)) - .58;
          // Leave some contrast at the bottom while keeping the floor subdued.
          float strength = detail * mix(.60, 1.0, smoothstep(.12, .62, screenUV.y));
          float range = variation < 0.0 ? (midtone - .353) / .58 : (.61 - midtone) / .42;
          float shaded = midtone + variation * min(strength, range);
          gl_FragColor = vec4(color * (shaded / light), 1.0);
        }
      `,
    })));
    filter.frustumCulled = false;
    filterScene.add(filter);

    const plateMaterial = keep(new T.MeshBasicMaterial({
      map: defocused.texture, fog: false, toneMapped: false, depthTest: false, depthWrite: false,
      blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
      blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    }));
    const plate = new T.Mesh(plane, plateMaterial);
    plate.name = 'autoshorts-close-backdrop';
    plate.renderOrder = PLATE_ORDER;
    plate.frustumCulled = false;

    const shadowMap = texture(32, 32, (data, i, u, v) => {
      data[i + 3] = Math.round(255 * (1 - smooth(Math.hypot((u - .5) * 2, (v - .5) * 2))));
    });
    const shadowMaterial = keep(new T.MeshBasicMaterial({
      map: shadowMap, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    }));
    const shadow = new T.Mesh(plane, shadowMaterial);
    shadow.name = 'autoshorts-close-contact';
    shadow.rotation.x = -Math.PI / 2;
    shadow.renderOrder = -20;

    const rim = new T.DirectionalLight(K.hemi?.color ?? 0xffffff);
    rim.name = 'autoshorts-close-rim';
    const baseShadow = new T.Mesh(plane, keep(shadowMaterial.clone()));
    baseShadow.name = 'autoshorts-close-base-contact';
    baseShadow.rotation.copy(shadow.rotation);
    baseShadow.renderOrder = shadow.renderOrder - 1;
    return {
      set, orders, translucent, plate, shadow, baseShadow, rim, base, baseBounds: localBounds(base), targets: new Map(),
      capture, defocused, filterScene, filterCamera, vignette: K.palco?.querySelector?.('.vinheta')?.style,
      center: new T.Vector3(), size: new T.Vector3(), targetBox: new T.Box3(), baseBox: new T.Box3(),
    };
  }

  function captureScenery(draw, renderer, scene, camera, state) {
    const masked = [];
    const shadowMap = renderer.shadowMap;
    const shadows = shadowMap?.enabled;
    try {
      scene.traverseVisible(node => {
        if (node.material && !state.set.has(node) && node.layers.test(camera.layers)) {
          masked.push([node, node.layers.mask]);
          node.layers.disable(0);
        }
      });
      // Reuse the camera framing, but skip a second shadow-map render for the blurred set.
      if (shadowMap) shadowMap.enabled = false;
      renderer.setRenderTarget(state.capture);
      renderer.clear(true, true, true);
      draw.call(renderer, scene, camera);
      renderer.setRenderTarget(state.defocused);
      draw.call(renderer, state.filterScene, state.filterCamera);
    } finally {
      for (const [node, mask] of masked) node.layers.mask = mask;
      if (shadowMap) shadowMap.enabled = shadows;
      renderer.setRenderTarget(null);
    }
  }

  function positionEffects(state, camera, target, weight) {
    const {plate, shadow, baseShadow, rim, center, size, targetBox, baseBox, base, baseBounds, targets} = state;
    camera.updateWorldMatrix(true, false);
    const p = camera.projectionMatrix.elements;
    const depth = Math.sqrt(camera.near * camera.far);
    plate.position.set(depth * p[8] / p[0], depth * p[9] / p[5], -depth).applyMatrix4(camera.matrixWorld);
    plate.quaternion.setFromRotationMatrix(camera.matrixWorld);
    plate.scale.set(2.006 * depth / p[0], 2.006 * depth / p[5], 1);
    plate.material.opacity = weight;

    rim.target.position.set(0, 0, -depth).applyMatrix4(camera.matrixWorld);
    rim.position.set(3.6, 3.3, -depth - 5).applyMatrix4(camera.matrixWorld);
    rim.intensity = 1.25 * weight;

    let floorY = sceneAPI.environmentLayout?.stats?.sourceFloor?.max.y;
    const baseVisible = baseBounds && visible(base);
    baseShadow.visible = false;
    if (baseVisible) {
      base.updateWorldMatrix(true, false);
      baseBox.copy(baseBounds).applyMatrix4(base.matrixWorld);
      if (target !== base && Number.isFinite(floorY) && baseBox.min.y >= floorY - .03) {
        baseBox.getCenter(center);
        baseBox.getSize(size);
        baseShadow.position.set(center.x, floorY + .006, center.z);
        baseShadow.scale.set(size.x * 1.32, size.z * 1.32, 1);
        baseShadow.material.opacity = .46 * weight / (1 + Math.max(0, baseBox.min.y - floorY) * 2);
        baseShadow.visible = true;
      }
    }

    shadow.visible = false;
    if (!target?.isObject3D || !visible(target)) return;
    if (!targets.has(target)) targets.set(target, localBounds(target));
    const local = targets.get(target);
    if (!local) return;
    target.updateWorldMatrix(true, false);
    targetBox.copy(local).applyMatrix4(target.matrixWorld);
    targetBox.getCenter(center);
    targetBox.getSize(size);
    let width = Math.max(.06, size.x * 1.12), length = Math.max(.06, size.z * 1.16);
    if (baseVisible && target !== base) {
      const {min, max} = baseBox;
      if (center.x > min.x && center.x < max.x && center.z > min.z && center.z < max.z
          && targetBox.min.y >= max.y - .03) {
        floorY = max.y;
        width = Math.min(width, 2 * Math.min(center.x - min.x, max.x - center.x));
        length = Math.min(length, 2 * Math.min(center.z - min.z, max.z - center.z));
      }
    }
    if (!Number.isFinite(floorY) || targetBox.min.y < floorY - .03) return;
    const height = Math.max(0, targetBox.min.y - floorY);
    shadow.position.set(center.x, floorY + .006, center.z);
    shadow.scale.set(width, length, 1);
    shadow.material.opacity = .55 * weight / (1 + height * 1.35);
    shadow.visible = true;
  }

  function visible(object) {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  }

  function drawBeauty(draw, renderer, args, target, weight) {
    const [scene, camera] = args;
    const changed = [], added = [];
    let error, output;
    const write = (object, key, value) => {
      changed.push([object, key, object[key]]);
      object[key] = value;
    };
    try {
      resources ??= createResources(scene);
      const {orders, translucent, plate, shadow, baseShadow, rim, vignette} = resources;
      positionEffects(resources, camera, target, weight);
      if (renderer.debug) {
        write(renderer.debug, 'onShaderError', () => { throw Error('Falha de shader durante o close'); });
      }
      if (K.hemi) write(K.hemi, 'intensity', K.hemi.intensity * (1 - .24 * weight));
      captureScenery(draw, renderer, scene, camera, resources);
      // Staging's multiply layer and the canvas grade still run on the composed frame.
      softenVignette(vignette, weight);
      // Preserve depth and cast shadows. Only the known set is drawn before the blended plate.
      for (const node of orders) write(node, 'renderOrder', node.renderOrder + 2 * PLATE_ORDER);
      for (const material of translucent) write(material, 'opacity', material.opacity * (1 - weight));

      added.push(plate, shadow, baseShadow, rim, rim.target);
      scene.add(...added);
      output = draw.apply(renderer, args);
    } catch (failure) {
      error = failure ?? Error('Falha durante o close');
    } finally {
      for (const node of added) {
        try { node.removeFromParent(); } catch (failure) { error ??= failure; }
      }
      for (const [object, key, value] of changed.reverse()) {
        try { object[key] = value; } catch (failure) { error ??= failure; }
      }
    }
    if (!error) return output;
    disable(error);
    return draw.apply(renderer, args);
  }

  function installRender() {
    if (K.render === installedRender) return;
    const original = K.render;
    if (typeof original !== 'function') throw Error('K.render indisponível');
    installedRender = function () {
      if (!selected || disabled || K.dividida || rendering) return original.apply(this, arguments);
      const renderer = K.renderer, pending = selected;
      if (!renderer || renderer.sortObjects === false) return original.apply(this, arguments);
      const draw = renderer.render;
      const beauty = function (scene, camera) {
        let eligible;
        try {
          eligible = !disabled && !covering && selected === pending && scene === K.scene && camera === K.camera
            && camera.isPerspectiveCamera && camera.layers.mask === 1 && !scene.overrideMaterial
            && renderer.getRenderTarget() == null;
        } catch (error) { disable(error); }
        return eligible ? drawBeauty(draw, this, arguments, pending.target, pending.weight) : draw.apply(this, arguments);
      };
      try { renderer.render = beauty; }
      catch (error) { disable(error); return original.apply(this, arguments); }
      rendering = true;
      try { return original.apply(this, arguments); }
      finally { rendering = false; renderer.render = draw; }
    };
    K.render = installedRender;
  }

  const mount = sceneAPI.montar, frame = sceneAPI.cena, coverFrame = sceneAPI.capa;
  sceneAPI.montar = function (timeline) {
    selected = undefined;
    restoreVignette();
    release();
    const result = mount.apply(this, arguments);
    if (disabled) return result;
    try {
      shots = schedule(K.tl ?? timeline);
      if (shots.length) installRender();
    } catch (error) { disable(error); }
    return result;
  };

  sceneAPI.cena = function (tc, t, cover) {
    selected = undefined;
    restoreVignette();
    const result = frame.apply(this, arguments);
    if (disabled || cover || covering) return result;
    try {
      // The narration clock keeps the fade moving when the image is frozen or rewinding.
      const time = Number.isFinite(K.t) ? K.t : Number.isFinite(t) ? t : tc;
      const shot = shots.find(s => time >= s.start && time < s.end);
      if (shot) {
        const weight = intensity * smooth(Math.min(time - shot.fadeIn, shot.fadeOut - time) / FADE);
        const actual = shots.find(s => tc >= s.start && tc < s.end);
        if (weight > 0) selected = {target: actual?.target ?? shot.target, weight};
      }
    } catch (error) { disable(error); }
    return result;
  };

  if (typeof coverFrame === 'function') {
    sceneAPI.capa = function () {
      selected = undefined;
      restoreVignette();
      covering = true;
      try { return coverFrame.apply(this, arguments); }
      finally { selected = undefined; covering = false; }
    };
  }
})();
