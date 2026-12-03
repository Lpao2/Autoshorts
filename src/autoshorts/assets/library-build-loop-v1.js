/* Build loop v1: "você monta errando".
   Each part is hidden until its own shot. In the failure shot before it, the mechanism
   fails on screen without that part (native model failure when the model has one, plus a
   generic visual: leak, splash, shake, overheat...), the Máquina freezes it in grayscale
   ("falha"), rewinds (⏪, "conserta") and the part enters while its name pops up in yellow.
   The native model also gets a looping clock, so it keeps running after its own demo
   length instead of freezing at the end of long episodes. */
;(function () {
 'use strict';
 const T = window.THREE;
 const CFG = __LIBRARY_BUILD_LOOP__;
 const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
 const clamp = x => Math.max(0, Math.min(1, x));
 let segments = [], api = null, leak = null, splash = null, title = null, entrances = [];

 function modelApi() {
  if (api !== null) return api;
  api = Object.values(K).find(v => v && typeof v === 'object' && v.defaults && typeof v.calcularEstado === 'function') || false;
  return api;
 }
 function segmentAt(time) { return segments.find(s => time >= s.start && time < s.end) || null; }
 const object = id => CENA.objetosNarrativos?.[id] || null;

 // Clock and controls handed to the native model by the compiled adapter.
 window.AutoShortsModelClockV1 = Object.freeze({
  time(t) {
   const a = modelApi(), length = a?.defaults?.duracao;
   if (!Number.isFinite(t) || !Number.isFinite(length)) return t;
   const end = length - CFG.tailMargin;
   if (t <= end) return t;
   const start = Math.min(CFG.loopStart, length / 3), span = Math.max(1, end - start);
   return start + ((t - start) % span);
  },
  controls() {
   const a = modelApi(), s = segmentAt(K.tc ?? 0), native = s?.falha?.nativa;
   if (!native || !a || (Array.isArray(a.falhas) && !a.falhas.includes(native))) return undefined;
   return {falha: native};
  },
 });

 function bottomOf(obj) {
  obj.updateWorldMatrix(true, true);
  const box = new T.Box3().setFromObject(obj);
  return box.isEmpty() ? null : box;
 }

 // The model's own liquid colour, so leaks and splashes look like what is inside.
 function liquidColor() {
  let color = null;
  object(CFG.liquid)?.traverse(n => {
   const m = Array.isArray(n.material) ? n.material[0] : n.material;
   if (!color && n.isMesh && m?.color) color = m.color.getHex();
  });
  // No liquid in the model: what escapes is dust or debris, not water.
  return color ?? (CFG.liquid ? (K.cores?.aguaClara ?? 0x9fd8ff) : 0x8c867c);
 }

 function makeLeak() {
  const tint = liquidColor();
  const jet = K.jato(0.035, tint), edge = K.pingos(7, 10, tint), hits = [K.respingo(11, tint, 16), K.respingo(17, tint, 16)];
  const puddleMat = new T.MeshStandardMaterial({color: tint, transparent: true, opacity: 0.8, roughness: 0.15});
  const puddles = [0, 1].map(() => {
   const m = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), puddleMat);
   m.visible = false; K.scene.add(m); return m;
  });
  const comp = K.componente({
   esconder() { puddles.forEach(m => { m.visible = false; }); },
   em(i, c, r) { const m = puddles[i]; m.visible = r > 0.01; m.position.set(c[0], c[1] + 0.006, c[2]); m.scale.setScalar(Math.max(0.01, r)); },
  });
  return {jet, edge, hits, comp};
 }

 // A point on the rim of a part's bounding box, on the side facing the camera.
 function facingRim(box, y, inset = 0.9) {
  const c = box.getCenter(new T.Vector3());
  const d = new T.Vector3(K.camera.position.x - c.x, 0, K.camera.position.z - c.z);
  if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
  d.normalize();
  const r = Math.min(box.max.x - box.min.x, box.max.z - box.min.z) / 2 * inset;
  return [c.x + d.x * r, y, c.z + d.z * r];
 }

 // The liquid escapes where the missing part should seal, runs down the outside of the
 // vessel onto the base, drips over the base edge and pools on the counter.
 function runLeak(seg, tempo) {
  const vessel = bottomOf(object(seg.falha.alvo));
  const base = bottomOf(object(CFG.base));
  if (!vessel || tempo < 0) return;
  const top = base ? base.max.y : 0, floor = base ? base.min.y : 0;
  const out = facingRim(vessel, vessel.min.y + 0.04, 0.95);
  const land = [out[0], top, out[2]];
  const grow = 0.6 + 0.4 * clamp(tempo / 0.8);
  leak.jet.em(out, Math.max(0.02, out[1] - top) * clamp(tempo / 0.3), tempo, grow);
  leak.hits[0].em(land, tempo % 0.6, 0.35);
  leak.comp.em(0, land, 0.12 + 0.35 * clamp(tempo / 2));
  if (base && top - floor > 0.05) {
   const lip = facingRim(base, top, 1.0);
   leak.edge.em(lip, tempo, 4, top - floor);
   const ground = [lip[0], floor, lip[2]];
   leak.hits[1].em(ground, (tempo + 0.3) % 0.7, 0.4);
   leak.comp.em(1, ground, 0.1 + 0.55 * clamp((tempo - 0.6) / 3));
  }
 }

 function runSplash(seg, tempo) {
  const box = bottomOf(object(seg.falha.origem || seg.falha.alvo));
  if (!box || tempo < 0) return;
  const top = [(box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2];
  splash.forEach((h, i) => h.em(top, (tempo + i * 0.27) % 0.9, 2.1));
 }

 function showTitle(time) {
  title.style.display = 'none';
  for (const e of entrances) {
   if (!e.at || time < e.at || time > e.at + CFG.titleHold) continue;
   const d = time - e.at, pop = d < 0.18 ? 0.6 + 0.4 * Math.sin((d / 0.18) * Math.PI / 2) * 1.08 : 1;
   title.textContent = e.nome;
   title.style.display = 'block';
   title.style.opacity = String(clamp((e.at + CFG.titleHold - time) / 0.25));
   title.style.transform = `translateX(-50%) scale(${pop.toFixed(3)})`;
  }
 }

 const mount = CENA.montar;
 CENA.montar = function (timeline) {
  const result = mount.apply(this, arguments);
  segments = CFG.shots.map((s, i) => ({...s, index: i, start: timeline.frases[i].inicio,
   end: timeline.frases[i + 1]?.inicio ?? timeline.total}));
  entrances = [];
  for (const s of segments) {
   if (!s.entra) continue;
   const part = object(s.entra.alvo);
   if (!part) { console.warn('build loop: parte ausente ' + s.entra.alvo); continue; }
   K.entraNo(s.id, part, s.entra.tipo || 'encaixa', {noGancho: true});
   let at = null;
   if (s.entra.nome) {
    const words = timeline.frases[s.index].palavras || [], key = norm(s.entra.nome.split(/\s+/).pop());
    const hit = [...words].reverse().find(w => norm(w.texto) === key);
    at = hit ? hit.inicio - 0.05 : null;
   }
   entrances.push({part, shot: s.index, nome: s.entra.nome ? s.entra.nome.toUpperCase() : null, at});
  }
  leak = makeLeak();
  splash = [23, 29, 31, 37].map(seed => K.respingo(seed, liquidColor(), 26));
  if (!title) {
   const css = document.createElement('style');
   css.textContent = '.peca-titulo{position:absolute;left:50%;top:120px;display:none;z-index:13;white-space:nowrap;'
    + 'font:900 104px Montserrat,"Arial Black",sans-serif;color:#ffd21f;-webkit-text-stroke:18px #111;paint-order:stroke fill;'
    + 'letter-spacing:-1px;transform-origin:50% 50%}';
   document.head.appendChild(css);
   title = document.createElement('div'); title.className = 'peca-titulo';
   K.palco.appendChild(title);
  }
  return result;
 };

 const frame = CENA.cena;
 CENA.cena = function (tc, t, cover) {
  const result = frame.apply(this, arguments);
  if (cover) { if (title) title.style.display = 'none'; return result; }
  const seg = segmentAt(tc);
  // The native model may reset visibility inside its own update; parts stay out until their shot.
  for (const e of entrances) {
   if (seg && seg.id !== 'gancho' && seg.index < e.shot) e.part.visible = false;
  }
  if (seg?.falha) {
   const tempo = tc - (seg.start + CFG.failDelay), target = object(seg.falha.alvo);
   if (seg.falha.tipo === 'vaza') runLeak(seg, tempo);
   else if (seg.falha.tipo === 'espirra') { runSplash(seg, tempo); if (target) K.falhar(target, 'treme', tempo, {forca: 0.35, som: false}); }
   else if (target && K.FALHAS.includes(seg.falha.tipo)) K.falhar(target, seg.falha.tipo, tempo, {forca: seg.falha.forca ?? 1, dur: 0.6});
   if (seg.falha.tipo === 'vaza' && tempo >= 0) K.som('esguicho', seg.start + CFG.failDelay, 0.6);
   if (seg.falha.tipo === 'espirra' && tempo >= 0) K.som('respingo', seg.start + CFG.failDelay, 0.7);
  }
  showTitle(K.t ?? t);
  return result;
 };
})();
