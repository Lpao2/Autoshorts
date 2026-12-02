/* VFX v1, all driven by the frame time (every frame is captured on its own):
   - event words turn into yellow key words in the caption;
   - a short whip blur on real cuts (camera or target changes);
   - on the payoff event: light burst, shockwave ring and sparks around the subject.
   The layer sits above the 3D canvas and below vignette, callouts and captions. */
;(function () {
 'use strict';
 const CFG = __LIBRARY_VFX__;
 const FOCUS = [540, 691];
 const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
 const out = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
 let marks = null, layer = null, blur = null, burst = null, ring = null, sparks = [];

 const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9']/g, '');

 function prepare() {
  if (marks || !K.tl || !K.tl.frases) return;
  const phrases = K.tl.frases;
  const cuts = [];
  phrases.forEach((f, i) => {
   const a = CFG.shots[i - 1], b = CFG.shots[i];
   if (i > 0 && a && b && (a.camera !== b.camera || a.target !== b.target)) cuts.push(f.inicio);
  });
  const hits = [];
  phrases.forEach((f, i) => {
   for (const word of (CFG.shots[i] || {}).events || []) {
    const w = f.palavras.find(p => norm(p.texto) === norm(word));
    if (!w) continue;
    w.chave = true;
    if (!['ator', 'cta'].includes((CFG.shots[i] || {}).camera)) hits.push(w.inicio);
   }
  });
  marks = {cuts, payoff: hits.length ? hits[hits.length - 1] : null};
 }

 function build() {
  if (layer || !K.palco) return;
  const css = document.createElement('style');
  css.textContent = '.vfx-v1{position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden}'
   + '.vfx-v1 .blur{position:absolute;inset:0;opacity:0}'
   + '.vfx-v1 .burst{position:absolute;inset:0;opacity:0;background:radial-gradient(circle at '
   + FOCUS[0] + 'px ' + FOCUS[1] + 'px,rgba(255,250,225,.95) 0,rgba(255,236,170,.45) 230px,rgba(255,236,170,0) 560px)}'
   + '.vfx-v1 .ring{position:absolute;border-radius:50%;border:10px solid rgba(255,248,215,.9);opacity:0}'
   + '.vfx-v1 .spark{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;'
   + 'background:#fff6c8;box-shadow:0 0 14px 4px rgba(255,214,90,.75);opacity:0}';
  document.head.appendChild(css);
  layer = document.createElement('div');
  layer.className = 'vfx-v1';
  blur = document.createElement('div'); blur.className = 'blur';
  burst = document.createElement('div'); burst.className = 'burst';
  ring = document.createElement('div'); ring.className = 'ring';
  layer.append(blur, burst, ring);
  for (let i = 0; i < 16; i++) {
   const s = document.createElement('div'); s.className = 'spark';
   const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.21;
   sparks.push({el: s, angle, reach: 300 + ((i * 53) % 140)});
   layer.appendChild(s);
  }
  K.canvas.insertAdjacentElement('afterend', layer);
 }

 function hide() {
  if (!layer) return;
  blur.style.opacity = burst.style.opacity = ring.style.opacity = '0';
  blur.style.backdropFilter = 'none';
  for (const s of sparks) s.el.style.opacity = '0';
 }

 function frame(t, cover) {
  prepare();
  build();
  hide();
  if (!marks || cover || !(t > 0)) return;
  for (const c of marks.cuts) {
   const d = t - c;
   if (d > -CFG.cutBefore && d < CFG.cutAfter) {
    const k = d < 0 ? ease((d + CFG.cutBefore) / CFG.cutBefore) : 1 - ease(d / CFG.cutAfter);
    blur.style.opacity = '1';
    blur.style.backdropFilter = `blur(${(CFG.cutBlur * k).toFixed(2)}px) brightness(${(1 + 0.18 * k).toFixed(3)})`;
   }
  }
  if (marks.payoff == null) return;
  const d = t - marks.payoff;
  if (d < -0.02 || d > CFG.payoffLength) return;
  const p = d / CFG.payoffLength;
  burst.style.opacity = (CFG.burst * (d < 0.05 ? ease((d + 0.02) / 0.07) : 1 - out((d - 0.05) / 0.4))).toFixed(3);
  const r = 70 + 520 * out(d / 0.55);
  Object.assign(ring.style, {
   left: FOCUS[0] - r + 'px', top: FOCUS[1] - r + 'px', width: 2 * r + 'px', height: 2 * r + 'px',
   opacity: Math.max(0, 0.85 * (1 - d / 0.55)).toFixed(3),
  });
  for (const s of sparks) {
   const dist = s.reach * out(p * 1.4);
   Object.assign(s.el.style, {
    left: FOCUS[0] + Math.cos(s.angle) * dist + 'px',
    top: FOCUS[1] + Math.sin(s.angle) * dist * 0.85 + 'px',
    opacity: Math.max(0, 1 - p * 1.15).toFixed(3),
    transform: `scale(${(1.25 - p).toFixed(3)})`,
   });
  }
 }

 const scene = CENA.cena;
 CENA.cena = function (tc, t, cover) {
  const result = scene.apply(this, arguments);
  frame(K.t, cover);
  return result;
 };
 if (CENA.capa) {
  const coverFrame = CENA.capa;
  CENA.capa = function () { const result = coverFrame.apply(this, arguments); hide(); return result; };
 }
})();
