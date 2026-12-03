/* Build loop v1: "você monta errando".
   Each part is hidden until its own shot. In the failure shot before it, the mechanism
   fails on screen without that part (native model failure when the model has one, plus a
   generic visual: leak, splash, shake, overheat...), the Máquina freezes it in grayscale
   ("falha"), rewinds (⏪, "conserta") and the part enters while its name pops up in yellow.
   The native model also gets a looping clock, so it keeps running after its own demo
   length instead of freezing at the end of long episodes.
   The hook shows the finished machine; the first machine shot opens on it whole, then the
   missing parts fly off ("DESMONTOU!") and each leaves a blue holographic outline (a
   ghost) where it goes, until it lands there in its own shot. So nothing vanishes unexplained, and what is already in
   place never floats in the air: it sits inside the outline of what is still to come. */
;(function () {
 'use strict';
 const T = window.THREE;
 const CFG = __LIBRARY_BUILD_LOOP__;
 const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
 const clamp = x => Math.max(0, Math.min(1, x));
 let segments = [], api = null, leak = null, splash = null, title = null, entrances = [], hook = null, burstSeg = null, burstAt = null, burstEnd = null, layout = null;
 const ENTRY = {cai: 0.7, desliza: 0.55, encaixa: 0.4, cresce: 0.45, gira: 0.85, sobe: 0.6, surge: 0.3};
 const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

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

 // A ghost is a frozen copy of the part's meshes, in the scene root (outside the model, so
 // the x-ray never fades it), drawn as a faint blue fill with bright edges.
 const edgeCache = new Map();
 function edgesOf(geometry) {
  if (!edgeCache.has(geometry)) edgeCache.set(geometry, new T.EdgesGeometry(geometry, CFG.ghost.angle));
  return edgeCache.get(geometry);
 }
 function ghostOf(part) {
  const others = new Set(Object.values(CENA.objetosNarrativos || {}).filter(o => o?.isObject3D && o !== part));
  const shown = n => {
   for (let x = n; x && x !== part; x = x.parent) if (!x.visible || others.has(x)) return false;
   return true;
  };
  K.scene.updateWorldMatrix(true, false);
  part.updateWorldMatrix(true, true);
  const inverse = K.scene.matrixWorld.clone().invert();
  const look = {color: CFG.ghost.color, transparent: true, depthWrite: false, toneMapped: false};
  const fill = new T.MeshBasicMaterial({...look, opacity: CFG.ghost.fill});
  // Scanlines: reads as a projection of the part to come, not as a rendering glitch.
  fill.onBeforeCompile = shader => {
   shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>',
    '#include <dithering_fragment>\n gl_FragColor.a *= mod(gl_FragCoord.y, 7.0) < 2.5 ? 2.2 : 0.7;');
  };
  const edge = new T.LineBasicMaterial({...look, opacity: CFG.ghost.edge});
  const group = new T.Group();
  group.name = 'autoshorts-build-ghost';
  part.traverse(n => {
   if (!n.isMesh || n.isInstancedMesh || n.isSkinnedMesh || !n.geometry?.attributes?.position || !shown(n)) return;
   const mats = Array.isArray(n.material) ? n.material : [n.material];
   if (!mats.some(m => m && m.visible !== false && m.opacity > 0.05)) return;
   const copy = new T.Mesh(n.geometry, fill);
   copy.matrixAutoUpdate = false;
   copy.matrix.multiplyMatrices(inverse, n.matrixWorld);
   copy.renderOrder = 3;
   const lines = new T.LineSegments(edgesOf(n.geometry), edge);
   lines.renderOrder = 4;
   copy.add(lines);
   group.add(copy);
  });
  group.visible = false;
  K.scene.add(group);
  return {group, fill, edge};
 }
 function showGhost(e, amount, time) {
  if (!e.ghost) return;
  e.ghost.group.visible = amount > 0.01;
  e.ghost.fill.opacity = CFG.ghost.fill * amount;
  e.ghost.edge.opacity = CFG.ghost.edge * amount * (0.8 + 0.2 * Math.sin(time * 4.5));
 }

 function home(e) {
  const c = e.part.userData.casa;
  if (!c) return;
  e.part.position.copy(c.pos); e.part.rotation.copy(c.rot); e.part.scale.copy(c.esc);
  e.moved = false;
 }

 // Where each part flies in the burst: away from the machine's centre and up, never at the
 // lens. Worked out once, with every part at home and the hook camera in place.
 function burstLayout() {
  if (layout) return layout;
  entrances.forEach(home);
  const all = new T.Box3();
  const boxes = entrances.map(e => { e.part.updateWorldMatrix(true, true); const b = new T.Box3().setFromObject(e.part); all.union(b); return b; });
  const base = bottomOf(object(CFG.base));
  if (base) all.union(base);
  const center = all.getCenter(new T.Vector3()), size = all.getSize(new T.Vector3());
  const reach = Math.max(size.x, size.y, size.z) || 1;
  const toCam = K.camera.position.clone().sub(center).setY(0);
  if (toCam.lengthSq() > 1e-6) toCam.normalize();
  layout = entrances.map((e, i) => {
   const box = boxes[i];
   if (box.isEmpty() || e.flyAt == null) return null;
   const dir = box.getCenter(new T.Vector3()).sub(center).setY(0);
   if (dir.length() < reach * 0.12) dir.set(0, 0, 0);
   else dir.normalize();
   const facing = dir.dot(toCam);
   if (facing > 0) dir.addScaledVector(toCam, -facing);
   dir.multiplyScalar(reach * 0.9).add(new T.Vector3(0, reach * (dir.lengthSq() ? 0.45 : 1.1), 0));
   const parent = e.part.parent, from = e.part.getWorldPosition(new T.Vector3());
   const local = parent.worldToLocal(from.clone().add(dir)).sub(parent.worldToLocal(from.clone()));
   return {delta: local, spin: (i % 2 ? -1 : 1) * 0.7};
  });
  return layout;
 }

 // The first machine shot: the finished machine, then the parts still to come fly off one
 // by one (the outermost, installed last, goes first) and their ghosts fade in where they were.
 function runBurst(tc, time) {
  const plan = burstLayout();
  for (const e of entrances) {
   const x = (tc - e.flyAt) / CFG.burst.flight, way = plan[entrances.indexOf(e)];
   if (!way) continue;
   if (x < 0) { e.part.visible = true; showGhost(e, 0, time); continue; }
   if (x >= 1) { home(e); e.part.visible = false; showGhost(e, 1, time); continue; }
   const c = e.part.userData.casa, k = x * x;
   e.part.visible = true;
   e.part.position.copy(c.pos).addScaledVector(way.delta, k);
   e.part.rotation.copy(c.rot); e.part.rotation.y += way.spin * k;
   e.part.scale.copy(c.esc).multiplyScalar(1 - 0.35 * k);
   e.moved = true;
   showGhost(e, smooth(x * 1.4), time);
  }
  K.som('estalo', burstAt, 0.55);
  K.som('whoosh', burstAt + 0.05, 0.5);
 }
 // The failure waits for the burst in the shot that opens with it.
 const failStart = seg => (seg === burstSeg ? burstEnd : seg.start) + CFG.failDelay;

 // After the hook: a ghost stays until its part lands in its own shot, then fades out.
 function ghostAmount(e, seg, tc) {
  if (seg.index < e.shot) return 1;
  if (seg.index > e.shot) return 0;
  const rewind = K.tl?.frases?.[seg.index]?.reb || 0;
  const landed = seg.start + rewind + (ENTRY[e.tipo] || 0.5);
  return 1 - clamp((tc - landed) / CFG.ghost.fadeOut);
 }

 function showTitle(time) {
  title.style.display = 'none';
  for (const e of titles()) {
   if (!e.at || time < e.at || time > e.at + CFG.titleHold) continue;
   const d = time - e.at, pop = d < 0.18 ? 0.6 + 0.4 * Math.sin((d / 0.18) * Math.PI / 2) * 1.08 : 1;
   title.textContent = e.nome;
   title.style.display = 'block';
   title.style.opacity = String(clamp((e.at + CFG.titleHold - time) / 0.25));
   title.style.transform = `translateX(-50%) scale(${pop.toFixed(3)})`;
  }
 }
 function titles() {
  return burstAt == null ? entrances : [{nome: CFG.burst.title, at: burstAt}, ...entrances];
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
   entrances.push({part, shot: s.index, tipo: s.entra.tipo || 'encaixa', nome: s.entra.nome ? s.entra.nome.toUpperCase() : null, at,
    ghost: ghostOf(part), moved: false});
  }
  hook = segments[0]?.id === 'gancho' ? segments[0] : null;
  burstSeg = hook && segments[1] ? segments[1] : null;
  layout = null;
  const flying = burstSeg ? entrances.filter(e => e.shot > burstSeg.index).sort((a, b) => b.shot - a.shot) : [];
  if (!flying.length) burstSeg = null;
  burstAt = burstSeg ? burstSeg.start + CFG.burst.hold : null;
  burstEnd = burstSeg ? burstAt + (flying.length - 1) * CFG.burst.stagger + CFG.burst.flight : null;
  entrances.forEach(e => { e.flyAt = null; });
  flying.forEach((e, i) => { e.flyAt = burstAt + i * CFG.burst.stagger; });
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
  const time = K.t ?? t;
  if (cover) {
   if (title) title.style.display = 'none';
   for (const e of entrances) { if (e.moved) home(e); showGhost(e, 0, time); }
   return result;
  }
  const seg = segmentAt(tc);
  for (const e of entrances) if (e.moved) home(e);
  if (seg && seg === hook) entrances.forEach(e => showGhost(e, 0, time));
  else if (seg) {
   for (const e of entrances) {
    // The native model may reset visibility inside its own update; parts stay out until their shot.
    if (seg.index < e.shot) e.part.visible = false;
    showGhost(e, ghostAmount(e, seg, tc), time);
   }
   // A rewind passing back through the burst shot shows it taken apart, not rebuilt.
   if (seg === burstSeg && time < burstSeg.end) runBurst(tc, time);
  }
  if (seg?.falha) {
   const start = failStart(seg), tempo = tc - start, target = object(seg.falha.alvo);
   if (seg.falha.tipo === 'vaza') runLeak(seg, tempo);
   else if (seg.falha.tipo === 'espirra') { runSplash(seg, tempo); if (target) K.falhar(target, 'treme', tempo, {forca: 0.35, som: false}); }
   else if (target && K.FALHAS.includes(seg.falha.tipo)) K.falhar(target, seg.falha.tipo, tempo, {forca: seg.falha.forca ?? 1, dur: 0.6});
   if (seg.falha.tipo === 'vaza' && tempo >= 0) K.som('esguicho', start, 0.6);
   if (seg.falha.tipo === 'espirra' && tempo >= 0) K.som('respingo', start, 0.7);
  }
  showTitle(time);
  return result;
 };
})();
