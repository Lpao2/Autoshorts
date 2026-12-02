/* Cinematic look v1: filmic tone mapping, key/fill contrast, stronger rim and grade.
   The Máquina resets light intensities from its own sky state; this layer scales the
   values it sets right before each draw, so the adjustment never compounds. */
;(function () {
 'use strict';
 const T = window.THREE;
 const LOOK = {exposure: 1.12, key: 1.18, fill: 0.78, rim: 3.0};
 const scale = (light, factor) => {
  if (!light) return;
  if (light.__lookOut !== light.intensity) light.__lookBase = light.intensity;
  light.intensity = light.__lookBase * factor;
  light.__lookOut = light.intensity;
 };
 function install() {
  const r = K.renderer;
  if (!r || r.__lookV1) return;
  r.__lookV1 = true;
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = LOOK.exposure;
  const draw = r.render.bind(r);
  // The Máquina writes the canvas filter every frame (none, or the grayscale of a
  // "falha" freeze); the grade is appended to it so game effects keep working.
  const GRADE = 'saturate(1.16) contrast(1.12) brightness(1.01)';
  r.render = function (scene, camera) {
   scale(K.sol, LOOK.key);
   scale(K.hemi, LOOK.fill);
   scale(K.contra, LOOK.rim);
   const current = (K.canvas.style.filter || '').replace(GRADE, '').trim();
   K.canvas.style.filter = (current && current !== 'none' ? current + ' ' : '') + GRADE;
   return draw(scene, camera);
  };
  const style = document.createElement('style');
  style.textContent = '.vinheta{background:radial-gradient(ellipse 78% 62% at 50% 44%,transparent 52%,rgba(6,10,24,.46) 100%)!important}';
  document.head.appendChild(style);
 }
 if (K.renderer) install();
 const init = K.init;
 K.init = function () { const out = init.apply(this, arguments); install(); return out; };
 const mount = CENA.montar;
 CENA.montar = function () { install(); return mount.apply(this, arguments); };
})();
