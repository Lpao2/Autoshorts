/* Staging v1: a bigger stage around the machine.
   - Opening: the hook starts high and far, showing the whole set the machine stands in, and cranes
     down onto the hero shot in its first seconds.
   - Tour: in the closing shot ("tudo funcionando junto") the camera glides close past every part
     the episode installed, in the order they went in, then settles back on the build loop's framing.
   - Mood: the light follows the story. A failure darkens the frame and turns it red; the part that
     fixes it lands in a warm flash; the closing shot ends warm.
   Runs after the build loop: it only takes over the camera inside its own windows, and blends back
   into whatever pose the earlier layers set, so the cuts around it stay the same. */
;(function () {
 'use strict';
 const T = window.THREE;
 const CFG = __LIBRARY_STAGING__;
 const SPECIAL = ['personagem', 'esquerda', 'direita', 'mecanismo', 'ator', 'cta'];
 const clamp = x => Math.max(0, Math.min(1, x));
 const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
 let crane = null, tour = null, moods = [], shade = null;

 function boxOf(id) {
  const o = CENA.objetosNarrativos?.[id];
  if (!o?.isObject3D) return null;
  o.updateWorldMatrix(true, true);
  const b = new T.Box3().setFromObject(o);
  return b.isEmpty() ? null : b;
 }
 function machineBox() {
  const whole = new T.Box3();
  for (const id of Object.keys(CENA.objetosNarrativos || {})) {
   if (SPECIAL.includes(id)) continue;
   const b = boxOf(id);
   if (b) whole.union(b);
  }
  return whole.isEmpty() ? null : whole;
 }
 function current(camera) {
  return {position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov,
   near: camera.near, far: camera.far};
 }

 // ---- Opening crane ----
 function planCrane(timeline, whole) {
  const first = timeline.frases[0], V = K.direcaoVisualV1, C = CFG.opening;
  if (!C || !V || !whole || !first || !String(first.plano || '').startsWith('gancho')) return null;
  const end = Math.min(C.seconds, ((timeline.frases[1]?.inicio ?? timeline.total) - first.inicio) * 0.5);
  try {
   const from = V.planPose(K.camera, [whole], {direction: C.direction, rect: C.rect, fov: C.fov, maxDistance: C.maxDistance});
   return {start: first.inicio, end: first.inicio + end, from};
  } catch (e) { return null; }
 }

 // ---- Closing tour ----
 function planTour(timeline, whole) {
  const C = CFG.tour, index = timeline.frases.findIndex(f => f.plano === 'fecho');
  if (!C || !whole || index < 0) return null;
  const parts = (CFG.parts || []).map(boxOf).filter(Boolean);
  if (parts.length < 2) return null;
  const start = timeline.frases[index].inicio + C.delay;
  const span = (timeline.frases[index + 1]?.inicio ?? timeline.total) - start;
  const seconds = Math.min(C.seconds, span * C.share);
  if (seconds < C.min) return null;
  const center = whole.getCenter(new T.Vector3()), size = whole.getSize(new T.Vector3());
  const reach = Math.max(size.x, size.y, size.z);
  // The camera keeps to the front of the machine (the side the build loop films from) and leans
  // out toward each part, so it glides along the outside instead of through the housing.
  const front = new T.Vector3(...C.direction).normalize();
  const looks = [], spots = [];
  for (const b of parts) {
   const c = b.getCenter(new T.Vector3());
   const out = c.clone().sub(center).setY(0);
   if (out.lengthSq() > 1e-6) out.normalize().multiplyScalar(C.lean);
   const dir = front.clone().add(out).normalize();
   // Each stop frames the part with some of the machine around it, so the viewer sees where it sits.
   const view = b.clone().expandByScalar(reach * C.context);
   try {
    const pose = K.direcaoVisualV1.planPose(K.camera, [view], {direction: dir.toArray(), rect: C.rect, fov: C.fov, maxDistance: 250});
    spots.push(new T.Vector3(...pose.position)); looks.push(new T.Quaternion(...pose.quaternion));
   } catch (e) { /* a part the planner cannot frame is skipped */ }
  }
  if (spots.length < 2) return null;
  return {start, end: start + seconds, path: new T.CatmullRomCurve3(spots), turns: looks};
 }

 // ---- Mood ----
 function planMoods(timeline) {
  const M = CFG.mood, out = [];
  if (!M) return out;
  timeline.frases.forEach((f, i) => {
   const end = timeline.frases[i + 1]?.inicio ?? timeline.total, plano = String(f.plano || '');
   if (plano.startsWith('falha_')) out.push({kind: 'falha', start: f.inicio + M.failDelay, end});
   else if (plano.startsWith('conserto_')) {
    // The part lands when the ⏸ after the rewind lets go; without the Máquina's events, a rewind's length later.
    const pause = (K.eventosJogo || []).find(e => e.tipo === 'pausa' && e.ini >= f.inicio - 0.05 && e.ini < end);
    const at = pause ? pause.fim : f.inicio + (CFG.rewind || 0.8) + M.fixDelay;
    // The warm flash belongs to its own shot: never into the next failure.
    if (at < end) out.push({kind: 'conserto', start: at, end: Math.min(end, at + M.fixHold)});
   } else if (plano === 'fecho') out.push({kind: 'fecho', start: f.inicio, end});
  });
  return out;
 }
 function makeShade() {
  const css = document.createElement('style');
  css.textContent = '.palco-clima{position:absolute;inset:0;pointer-events:none;z-index:7;opacity:0;mix-blend-mode:multiply}'
   + '.palco-brilho{position:absolute;inset:0;pointer-events:none;z-index:7;opacity:0;mix-blend-mode:screen}';
  document.head.appendChild(css);
  const dark = document.createElement('div'), warm = document.createElement('div');
  dark.className = 'palco-clima'; warm.className = 'palco-brilho';
  dark.style.background = 'radial-gradient(ellipse 78% 58% at 50% 38%,rgba(255,255,255,1) 28%,rgba(255,150,140,1) 58%,rgba(90,8,14,1) 100%)';
  warm.style.background = 'radial-gradient(ellipse 80% 60% at 50% 36%,rgba(255,200,90,.95) 0,rgba(255,150,40,.35) 45%,rgba(255,120,30,0) 80%)';
  K.palco.appendChild(dark); K.palco.appendChild(warm);
  return {dark, warm};
 }
 function showMood(time, cover) {
  if (!shade) return;
  let dark = 0, warm = 0;
  if (!cover) for (const m of moods) {
   if (time < m.start || time >= m.end) continue;
   const into = time - m.start, left = m.end - time;
   if (m.kind === 'falha') dark = Math.max(dark, CFG.mood.fail * smooth(into / CFG.mood.ramp) * smooth(left / 0.25));
   else if (m.kind === 'conserto') warm = Math.max(warm, CFG.mood.fix * smooth(into / 0.15) * smooth(left / (m.end - m.start - 0.15)));
   else warm = Math.max(warm, CFG.mood.close * smooth(into / 1.5) * smooth(left / 0.6));
  }
  shade.dark.style.opacity = dark.toFixed(3);
  shade.warm.style.opacity = warm.toFixed(3);
 }

 const mount = CENA.montar;
 CENA.montar = function (timeline) {
  const result = mount.apply(this, arguments);
  const whole = machineBox();
  crane = planCrane(timeline, whole);
  tour = planTour(timeline, whole);
  moods = planMoods(timeline);
  if (!shade && moods.length) shade = makeShade();
  window.AUTOSHORTS_STAGING = {crane: !!crane, tour: !!tour, moods: moods.map(m => m.kind[0] + m.start.toFixed(1))};
  return result;
 };

 const frame = CENA.cena;
 CENA.cena = function (tc, t, cover) {
  const result = frame.apply(this, arguments);
  // The scene clock runs backwards in a rewind; the mood follows the narration's real time.
  showMood(K.t ?? t, cover);
  if (cover) return result;
  const V = K.direcaoVisualV1, camera = K.camera, real = K.t ?? t;
  if (!V) return result;
  const base = current(camera);
  try {
   // A rewind can carry the scene clock back into these windows: they also need the narration's real time.
   if (crane && tc >= crane.start && tc < crane.end && real < crane.end + 0.5) {
    // Blend from the wide set into the pose the earlier layers chose for this very frame.
    V.transition(camera, crane.from, base, (tc - crane.start) / (crane.end - crane.start));
   } else if (tour && tc >= tour.start && tc < tour.end && real >= tour.start - 0.5) {
    // Ease out of the build loop's framing, glide past the parts, ease back into it.
    const C = CFG.tour, p = (tc - tour.start) / (tour.end - tour.start), enter = C.settle * 0.6;
    const s = clamp((p - enter) / (1 - enter - C.settle));
    const n = tour.turns.length - 1, k = s * n, i = Math.min(n - 1, Math.floor(k)), u = smooth(k - i);
    const pose = {position: tour.path.getPoint((i + u) / n).toArray(),
     quaternion: tour.turns[i].clone().slerp(tour.turns[i + 1], u).normalize().toArray(),
     fov: C.fov, near: base.near, far: base.far};
    if (p < enter) V.transition(camera, base, pose, p / enter);
    else if (p > 1 - C.settle) V.transition(camera, pose, base, (p - (1 - C.settle)) / C.settle);
    else V.transition(camera, pose, pose, 1);
   }
  } catch (e) {
   // A pose the camera director refuses must not stop the render: keep the earlier layers' framing.
   camera.position.fromArray(base.position); camera.quaternion.fromArray(base.quaternion);
   camera.fov = base.fov; camera.near = base.near; camera.far = base.far;
   camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  return result;
 };
})();
