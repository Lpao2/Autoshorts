/* Motion v1: slow push-in through every shot, a short punch-in on each event word,
   a whoosh on shot changes and a highlight on the last machine event (the payoff).
   The zoom is a camera view offset set before the scene draws, so callouts and arrows
   are projected through the same zoomed camera and keep pointing at their parts. */
;(function () {
 'use strict';
 const CFG = __LIBRARY_MOTION__;
 const FOCUS = [0.5, 0.36];
 const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
 let marks = null;

 function prepare() {
  if (marks || !K.tl || !K.tl.frases) return;
  const phrases = K.tl.frases;
  const shots = phrases.map((f, i) => ({
   start: f.inicio,
   end: phrases[i + 1] ? phrases[i + 1].inicio : K.tl.total,
   person: (f.mostra || []).includes('personagem'),
  }));
  const hits = [];
  phrases.forEach((f, i) => {
   for (const word of (CFG.shots[i] || {}).events || []) {
    const t = K.quando(word, f.inicio);
    if (t != null && t < shots[i].end) hits.push({t, shot: i});
   }
  });
  marks = {shots, hits};
 }

 function zoom(t) {
  const shot = marks.shots.find(s => t >= s.start && t < s.end);
  if (!shot) return 1;
  const progress = (t - shot.start) / Math.max(0.5, shot.end - shot.start);
  let z = 1 + (shot.person ? CFG.personPush : CFG.push) * ease(progress);
  for (const hit of marks.hits) {
   const d = t - hit.t;
   if (d > -CFG.punchIn && d < CFG.punchHold + CFG.punchOut) {
    const up = ease((d + CFG.punchIn) / CFG.punchIn);
    const down = d > CFG.punchHold ? 1 - ease((d - CFG.punchHold) / CFG.punchOut) : 1;
    z *= 1 + CFG.punch * Math.min(up, down);
   }
  }
  return z;
 }

 function sounds() {
  marks.shots.forEach((s, i) => { if (i > 0) K.som('whoosh', Math.max(0, s.start - 0.12), CFG.whooshGain); });
  const payoff = marks.hits.filter(h => !marks.shots[h.shot].person).pop();
  if (payoff) K.som('brilho', payoff.t, CFG.payoffGain);
 }

 // The visual direction clears the view offset whenever it applies a pose, so the
 // frame's zoom is re-applied right there, before callouts are projected.
 let active = null;
 function guard(camera) {
  if (!camera || camera.__motionV1) return;
  camera.__motionV1 = true;
  const clearView = camera.clearViewOffset.bind(camera);
  camera.clearViewOffset = function () {
   clearView();
   if (active) camera.setViewOffset(...active);
  };
 }

 function clear() {
  active = null;
  const c = K.camera;
  if (c && c.view && c.view.enabled) c.clearViewOffset();
 }

 function frame(t) {
  clear();
  prepare();
  if (!marks || K.dividida || !(t > 0)) return;
  sounds();
  const z = zoom(t);
  if (z <= 1.001) return;
  guard(K.camera);
  const W = K.canvas.width, H = K.canvas.height, w = W / z, h = H / z;
  active = [W, H, FOCUS[0] * (W - w), FOCUS[1] * (H - h), w, h];
  K.camera.setViewOffset(...active);
 }

 const scene = CENA.cena;
 CENA.cena = function () { frame(K.t); return scene.apply(this, arguments); };
 if (CENA.capa) {
  const cover = CENA.capa;
  CENA.capa = function () { clear(); return cover.apply(this, arguments); };
 }
 window.AutoShortsMotionV1 = {zoom: t => (prepare(), marks ? zoom(t) : 1)};
})();
