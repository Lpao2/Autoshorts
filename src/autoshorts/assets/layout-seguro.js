// Optional channel layout: reserve captions, separate overlays and repair named camera plans.
(function (root) {
  'use strict';
  const VERSION = 1;
  const intersects = (a, b, pad = 0) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad;
  function placeRect(rect, obstacles, width = 1080, height = 1920) {
    const w = rect[2] - rect[0], h = rect[3] - rect[1], margin = 48;
    if (!(w > 0 && h > 0) || w > width - 2 * margin || h > height - 2 * margin) return null;
    const x0 = Math.max(margin, Math.min(width - margin - w, rect[0]));
    const y0 = Math.max(120, Math.min(height - 150 - h, rect[1]));
    const xs = [x0, margin, width - margin - w, (width - w) / 2];
    const ys = [y0, 1137 - 24 - h, 1343 + 24];
    obstacles.forEach(b => ys.push(b[1] - 24 - h, b[3] + 24));
    for (let y = 160; y <= height - 150 - h; y += 64) ys.push(y);
    const options = [];
    xs.forEach(x => ys.forEach(y => {
      const b = [x, y, x + w, y + h];
      if (x < margin || b[2] > width - margin || y < 120 || b[3] > height - 150) return;
      if (obstacles.some(o => intersects(b, o, 20))) return;
      options.push({ box: b, cost: Math.abs(y - rect[1]) + .6 * Math.abs(x - rect[0]) });
    }));
    options.sort((a, b) => a.cost - b.cost || a.box[1] - b.box[1] || a.box[0] - b.box[0]);
    return options.length ? options[0].box : null;
  }
  if (typeof module !== 'undefined') module.exports = { placeRect, intersects, VERSION };
  const K = root.K;
  if (!K || K.layoutSeguro) return;
  const preparar = K.preparar;
  K.preparar = function (tl, ...args) {
    const channel = tl && tl.roteiro && tl.roteiro.canalAutoShorts;
    if (channel && channel.version === 1) root.LOGO = channel.logo || '';
    return preparar.call(this, tl, ...args);
  };
  let timeline, blocks;
  const diagrams = new Set();
  const stats = { version: VERSION, movedText: 0, unresolved: [], cameras: [] };
  const policy = () => K.tl && K.tl.roteiro && K.tl.roteiro.layoutSeguro;
  const enabled = () => policy() && policy().version === VERSION;
  // Some kit factories return a controller {g, ...}, not an Object3D.
  // Opted-in scenes may use either contract; preserve controller fields and .g.
  const faucet = K.torneira;
  if (faucet) K.torneira = function (...args) {
    const value = faucet.apply(this, args);
    if (!enabled() || value?.isObject3D || !value?.g?.isObject3D) return value;
    const object = value.g;
    for (const [name, field] of Object.entries(value)) {
      if (!(name in object)) object[name] = field;
    }
    return object;
  };
  const named = new Map();
  const normalize = name => String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  const nameObject = K.nomear;
  if (nameObject) K.nomear = function (name, value) {
    const result = nameObject.apply(this, arguments);
    if (enabled()) {
      const object = value?.isObject3D ? value : value?.g;
      if (object?.isObject3D) {
        const key = normalize(name);
        if (!named.has(key)) named.set(key, new Set());
        named.get(key).add(object);
      }
    }
    return result;
  };
  const currentPlan = () => {
    if (timeline !== K.tl) { timeline = K.tl; blocks = K.blocos(timeline); }
    return K.blocoEm(blocks, K.tc).plano;
  };
  const film = K.filmar;
  K.filmar = function (target, motion, progress, options = {}) {
    if (!enabled()) return film.apply(this, arguments);
    const plan = currentPlan();
    const actorRepair = (policy().cameraPlans || []).includes(plan);
    const objectNames = (policy().objectPlans || {})[plan] || [];
    if (!actorRepair && !objectNames.length) return film.apply(this, arguments);
    const actors = actorRepair ? K.bonecos.filter(b => b.g.visible) : [];
    const objects = objectNames.flatMap(name => [...(named.get(normalize(name)) || [])]).filter(o => o.visible);
    if (!actors.length && !objects.length) return film.apply(this, arguments);
    const values = { detalhe: .62, perto: .9, medio: 1.25, aberto: 1.7 };
    const zoom = typeof options.plano === 'number' ? options.plano : (values[options.plano] || 1.25);
    if (!stats.cameras.includes(plan)) stats.cameras.push(plan);
    const minimum = (policy().cameraZoom || {})[plan] || 1.25;
    return film.call(this, [target, ...actors, ...objects], motion, progress, { ...options, plano: Math.max(minimum, zoom) });
  };
  const render = K.render;
  K.render = function (...args) {
    if (enabled()) {
      for (const object of diagrams) {
        if (!object.visible) continue;
        const facing = K.camera.getWorldQuaternion(new root.THREE.Quaternion());
        if (object.parent) facing.premultiply(object.parent.getWorldQuaternion(new root.THREE.Quaternion()).invert());
        object.quaternion.copy(facing);
      }
      const host = K.palco.getBoundingClientRect();
      const local = d => { const b = d.getBoundingClientRect(); return [b.left - host.left, b.top - host.top, b.right - host.left, b.bottom - host.top]; };
      const visible = d => getComputedStyle(d).display !== 'none' && d.getBoundingClientRect().width > .5 && d.getBoundingClientRect().height > .5;
      const obstacles = [[76, 1137, 1004, 1343]];
      K.palco.querySelectorAll(':scope > .capa-titulo, :scope > .seguir').forEach(d => { if (visible(d)) obstacles.push(local(d)); });
      const overlays = [...K.palco.querySelectorAll(':scope > .rotulo, :scope > .etiqueta, :scope > .marca, :scope > .contador')].filter(visible);
      for (const d of overlays) {
        // Wrap long headings at the original readable font size. Keep a margin
        // for the kit's entry animation overshoot; never clip or hide the text.
        if (d.classList.contains('rotulo')) {
          d.style.width = '820px';
          d.style.maxWidth = '820px';
          d.style.whiteSpace = 'normal';
          d.style.overflowWrap = 'normal';
          d.style.wordBreak = 'normal';
        }
        const original = local(d);
        const target = placeRect(original, obstacles);
        if (!target) {
          const key = currentPlan() + ':' + d.className;
          if (stats.unresolved.length < 64 && !stats.unresolved.includes(key)) stats.unresolved.push(key);
          obstacles.push(original); continue;
        }
        const dx = target[0] - original[0], dy = target[1] - original[1];
        if (Math.abs(dx) + Math.abs(dy) > .1) {
          d.style.left = (parseFloat(d.style.left) + dx) + 'px';
          d.style.top = (parseFloat(d.style.top) + dy) + 'px';
          stats.movedText++;
        }
        obstacles.push(local(d));
      }
    }
    return render.apply(this, args);
  };
  K.layoutSeguro = { version: VERSION, stats, placeRect, diagram: object => diagrams.add(object) };
})(typeof window === 'undefined' ? globalThis : window);
