/* X-ray v2: v1 plus the hidden target.
   v1 only fades what hides the parts that sit inside the shot's target, so a shot that points at an inner
   part itself (the piston inside the cylinder, the rings, the bearing shells) kept the cover opaque and
   showed only the outside. v2 also casts rays from the camera to points spread over the target; whatever
   covers them (any size: cylinder, casing, lid) fades while the shot lasts. Shots marked closed (build
   loop, after the casing is in) keep the product whole and only reveal a covered target.
   Inside a shot the camera moves (motion, orbit, cuts) and so do the parts (a piston going up and down, a
   crank turning): the plan is redone every CFG.replanEvery seconds of the shot or when the eye moves, and
   covers found later are added, each fading in from the moment it was found; none is removed before the shot
   ends. Materials are cloned per faded mesh. */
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

 // The model a part belongs to: its topmost ancestor below the scene.
 function topOf(node) { let n = node; while (n.parent && n.parent !== K.scene) n = n.parent; return n; }

 function excluded(node) {
  for (let n = node; n; n = n.parent) {
   if (n.name === 'autoshorts-selected-scenery') return true;
   if (CENA.atoresNarrativos && Object.values(CENA.atoresNarrativos).includes(n)) return true;
  }
  return false;
 }

 // Opacity as authored, not as currently faded by this module.
 function baseOpacity(mesh) {
  const entry = faded.get(mesh);
  const mats = entry ? entry.base : (Array.isArray(mesh.material) ? mesh.material : [mesh.material]);
  return Math.max(...mats.map(m => (m && m.visible !== false ? m.opacity : 0)));
 }

 function meshes(obj) {
  const out = [];
  obj.traverseVisible(n => {
   if (!n.isMesh || n.isInstancedMesh || n.isSkinnedMesh || excluded(n)) return;
   if (baseOpacity(n) > 0.05) out.push(n);
  });
  return out;
 }

 // v1: parts inside the target's volume, and the covers that hide them (bounded by the target's size).
 function inside(target, all, eye) {
  const box = new T.Box3().setFromObject(target);
  const size = box.getSize(new T.Vector3()), largest = Math.max(size.x, size.y, size.z);
  const inner = box.clone().expandByVector(size.clone().multiplyScalar(-CFG.margin));
  const internal = [];
  const b = new T.Box3(), c = new T.Vector3(), s = new T.Vector3();
  for (const m of meshes(target)) {
   b.setFromObject(m); b.getCenter(c); b.getSize(s);
   if (inner.containsPoint(c) && Math.max(s.x, s.y, s.z) < largest * CFG.partShare) internal.push({mesh: m, center: c.clone()});
  }
  if (internal.length < CFG.minInternal) return null;
  const ray = new T.Raycaster(), dir = new T.Vector3();
  const own = new Set(internal.map(i => i.mesh));
  const occluders = new Set();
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
    occluders.add(h.object);
   }
  }
  return hidden / internal.length >= CFG.minHidden && occluders.size ? occluders : null;
 }

 // v2: points spread over the target itself; covers in front of them fade, whatever their size.
 function covered(target, all, eye) {
  const own = meshes(target);
  if (!own.length) return null;
  const mine = new Set(own), points = [], v = new T.Vector3(), c = new T.Vector3(), b = new T.Box3();
  const per = Math.max(2, Math.ceil(CFG.samples / own.length));
  for (const m of own) {
   m.updateWorldMatrix(true, false);
   b.setFromObject(m); b.getCenter(c); points.push(c.clone());
   const pos = m.geometry?.attributes?.position;
   if (!pos) continue;
   const step = Math.max(1, Math.floor(pos.count / per));
   for (let i = 0, n = 0; i < pos.count && n < per; i += step, n++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
    points.push(v.clone().lerp(c, CFG.pullIn));          // a bit inside the surface: no grazing hits on itself
   }
   if (points.length >= CFG.samples * 2) break;
  }
  // The camera drifts inside a shot (motion, orbit): covers are also looked for from two eyes beside it.
  const ray = new T.Raycaster(), dir = new T.Vector3(), ndc = new T.Vector3(), side = new T.Vector3();
  side.setFromMatrixColumn(K.camera.matrixWorld, 0).multiplyScalar(eye.distanceTo(c) * CFG.eyeSpread);
  const eyes = [eye.clone(), eye.clone().add(side), eye.clone().sub(side)];
  const occluders = new Set();
  let seen = 0, hidden = 0;
  for (const p of points) {
   ndc.copy(p).project(K.camera);
   if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || ndc.z > 1) continue;
   seen++;
   let blocked = false;
   for (const [k, from] of eyes.entries()) {
    dir.copy(p).sub(from);
    const reach = dir.length();
    ray.set(from, dir.normalize()); ray.far = reach;
    const hits = ray.intersectObjects(all, false)
     .filter(h => h.distance < reach - 1e-3 && !mine.has(h.object) && baseOpacity(h.object) >= CFG.solid);
    if (!hits.length) continue;
    if (k === 0) blocked = true;
    for (const h of hits) occluders.add(h.object);
   }
   if (blocked) hidden++;
  }
  return seen && hidden / seen >= CFG.minHiddenTarget && occluders.size ? occluders : null;
 }

 // Plan for the current eye; when the eye moves inside the shot, new covers are added (never removed).
 function plan(shot, time) {
  const target = CENA.objetosNarrativos?.[shot.target];
  if (!target?.isObject3D) return null;
  const eye = K.camera.position;
  let entry = plans.get(shot.id);
  if (entry) {
   const reach = eye.distanceTo(entry.center);
   const moved = entry.eye.distanceTo(eye) > CFG.replan * Math.max(reach, 1e-3);
   const due = Math.abs(time - entry.at) >= CFG.replanEvery;
   if ((!moved && !due) || entry.replans >= CFG.maxReplans) return entry;
  }
  target.updateWorldMatrix(true, true);
  const scope = root || topOf(target);
  const all = meshes(scope);
  const found = new Set();
  if (!shot.closed) for (const m of inside(target, all, eye) || []) found.add(m);
  for (const m of covered(target, all, eye) || []) found.add(m);
  if (!entry) {
   entry = {occluders: new Map(), center: new T.Box3().setFromObject(target).getCenter(new T.Vector3()), replans: 0};
   plans.set(shot.id, entry);
  } else entry.replans++;
  entry.eye = eye.clone(); entry.at = time;
  const since = entry.replans ? time : shot.start;      // the first plan fades in with the shot
  for (const m of found) if (!entry.occluders.has(m)) entry.occluders.set(m, since);
  return entry;
 }

 function fade(mesh, amount) {
  let entry = faded.get(mesh);
  if (!entry) {
   if (amount <= 0) return;
   mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => m.clone()) : mesh.material.clone();
   const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
   entry = {mats, base: mats.map(m => ({opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite, visible: m.visible})), cast: mesh.castShadow};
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
  const active = shot && ['detalhe', 'conjunto'].includes(shot.camera) ? plan(shot, time) : null;
  const out = active ? smooth((shot.end - time) / CFG.fadeOut) : 0;
  const keep = new Set(active ? active.occluders.keys() : []);
  for (const mesh of faded.keys()) if (!keep.has(mesh)) fade(mesh, 0);
  if (active) for (const [mesh, since] of active.occluders) fade(mesh, smooth((time - since) / CFG.fadeIn) * out);
  window.AUTOSHORTS_XRAY_FRAME = {shot: shot?.id, closed: !!shot?.closed, occluders: active ? active.occluders.size : 0,
   replans: active?.replans ?? 0};
  return result;
 };
})();
