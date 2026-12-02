/* X-ray v1: show the mechanism inside, whatever the parts are called.
   For each machine shot, parts that sit fully inside the target's volume are internal;
   rays from the camera to them find what hides them (shell, door, cover), and only those
   occluders fade, in and out with the shot. Models without hidden internals are untouched.
   Materials are cloned per faded mesh, so shared materials on internal parts stay opaque. */
;(function () {
 'use strict';
 const T = window.THREE;
 const CFG = __LIBRARY_XRAY__;
 const SPECIAL = ['personagem', 'esquerda', 'direita', 'mecanismo'];
 const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
 let segments = [], root = null, plans = new Map(), faded = new Map();

 function ancestors(o) { const out = []; for (let n = o; n; n = n.parent) out.push(n); return out; }

 function modelRoot(objects) {
  let common = null;
  for (const o of objects) {
   const chain = ancestors(o);
   common = common ? common.filter(n => chain.includes(n)) : chain;
  }
  const lca = common && common[0];
  return lca && lca !== K.scene ? lca : null;
 }

 function excluded(node) {
  for (let n = node; n; n = n.parent) {
   if (n.name === 'autoshorts-selected-scenery') return true;
   if (CENA.atoresNarrativos && Object.values(CENA.atoresNarrativos).includes(n)) return true;
  }
  return false;
 }

 function meshes(obj) {
  const out = [];
  obj.traverseVisible(n => {
   if (!n.isMesh || n.isInstancedMesh || n.isSkinnedMesh || excluded(n)) return;
   const mats = Array.isArray(n.material) ? n.material : [n.material];
   if (mats.some(m => m && m.visible !== false && m.opacity > 0.05)) out.push(n);
  });
  return out;
 }

 function plan(shot) {
  if (plans.has(shot.id)) return plans.get(shot.id);
  let result = null;
  const target = CENA.objetosNarrativos?.[shot.target];
  const scope = root || target;
  if (target?.isObject3D && scope) {
   target.updateWorldMatrix(true, true);
   const box = new T.Box3().setFromObject(target);
   const size = box.getSize(new T.Vector3()), largest = Math.max(size.x, size.y, size.z);
   const inner = box.clone().expandByVector(size.clone().multiplyScalar(-CFG.margin));
   const all = meshes(scope);
   const internal = [];
   const b = new T.Box3(), c = new T.Vector3(), s = new T.Vector3();
   for (const m of meshes(target)) {
    b.setFromObject(m); b.getCenter(c); b.getSize(s);
    if (inner.containsPoint(c) && Math.max(s.x, s.y, s.z) < largest * CFG.partShare) internal.push({mesh: m, center: c.clone()});
   }
   if (internal.length >= CFG.minInternal) {
    const ray = new T.Raycaster(), eye = K.camera.position.clone(), dir = new T.Vector3();
    const own = new Set(internal.map(i => i.mesh));
    const occluders = new Map();
    let hidden = 0;
    for (const part of internal) {
     dir.copy(part.center).sub(eye);
     const reach = dir.length();
     ray.set(eye, dir.normalize()); ray.far = reach;
     const hits = ray.intersectObjects(all, false).filter(h => h.distance < reach - 1e-3 && !own.has(h.object));
     if (!hits.length) continue;
     hidden++;
     for (const h of hits) {
      b.setFromObject(h.object); b.getSize(s);
      if (Math.max(s.x, s.y, s.z) > largest * CFG.maxOccluder) continue;
      occluders.set(h.object, (occluders.get(h.object) || 0) + 1);
     }
    }
    if (hidden / internal.length >= CFG.minHidden && occluders.size) {
     result = {occluders: [...occluders.keys()], internal: internal.length, hidden};
    }
   }
  }
  plans.set(shot.id, result);
  return result;
 }

 function fade(mesh, amount) {
  let entry = faded.get(mesh);
  if (!entry) {
   if (amount <= 0) return;
   mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => m.clone()) : mesh.material.clone();
   const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
   entry = {mats, base: mats.map(m => ({opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite})), cast: mesh.castShadow};
   faded.set(mesh, entry);
  }
  entry.mats.forEach((m, i) => {
   const base = entry.base[i];
   m.opacity = base.opacity * (1 - (1 - CFG.opacity) * amount);
   m.transparent = base.transparent || amount > 0;
   m.depthWrite = amount > 0.02 ? false : base.depthWrite;
  });
  mesh.castShadow = amount > 0.1 ? false : entry.cast;
 }

 const mount = CENA.montar;
 CENA.montar = function (timeline) {
  const result = mount.apply(this, arguments);
  segments = CFG.shots.map((s, i) => ({...s, start: timeline.frases[i].inicio, end: timeline.frases[i + 1]?.inicio ?? timeline.total}));
  const objects = Object.entries(CENA.objetosNarrativos || {})
   .filter(([id, o]) => !SPECIAL.includes(id) && o?.isObject3D).map(([, o]) => o);
  root = objects.length > 1 ? modelRoot(objects) : null;
  plans = new Map();
  return result;
 };

 const frame = CENA.cena;
 CENA.cena = function (tc, t, cover) {
  const result = frame.apply(this, arguments);
  const time = K.t;
  const shot = !cover && segments.find(s => time >= s.start && time < s.end);
  const active = shot && ['detalhe', 'conjunto'].includes(shot.camera) ? plan(shot) : null;
  const blend = active ? smooth((time - shot.start) / CFG.fadeIn) * smooth((shot.end - time) / CFG.fadeOut) : 0;
  const keep = new Set(active ? active.occluders : []);
  for (const mesh of faded.keys()) if (!keep.has(mesh)) fade(mesh, 0);
  if (active) for (const mesh of active.occluders) fade(mesh, blend);
  window.AUTOSHORTS_XRAY_FRAME = {shot: shot?.id, blend, occluders: active ? active.occluders.length : 0,
   internal: active?.internal ?? 0, hidden: active?.hidden ?? 0};
  return result;
 };
})();
