/* Build loop v1: "você monta errando".
   Each part is hidden until its own shot. In the failure shot before it, the mechanism
   fails on screen without that part (native model failure when the model has one, plus a
   generic visual: leak, splash, shake, overheat...), the Máquina freezes it in grayscale
   ("falha"), rewinds (⏪, "conserta") and the part enters while its name pops up in yellow.
   The native model also gets a looping clock, so it keeps running after its own demo
   length instead of freezing at the end of long episodes.
   The hook shows the finished machine; the first machine shot opens on it whole, then the
   missing parts fly off ("DESMONTOU!") and each leaves a blue holographic outline (a
   ghost) where it goes, until it lands there in its own shot. So nothing vanishes
   unexplained, and what is already in place never floats in the air: it sits inside the
   outline of what is still to come.
   Pacing: the hook opens full screen on the finished machine, long shots cut to a new
   framing at sentence breaks (whole machine, close on the part, back), the ⏸ after each
   rewind stays only a moment, and a meter counts the parts until "FUNCIONANDO". */
;(function () {
 'use strict';
 const T = window.THREE;
 const CFG = __LIBRARY_BUILD_LOOP__;
 // Long-format phrases can last past 24 s, and the cinematic runtime gestures for half a phrase; the cozy rigs
 // refuse gestures over 12 s (Motor Aberto, 11/12). The cinematic executor is hash-pinned, so the gesture length
 // is kept in the rig's range here, around each actor it creates.
 try {
  for (const name of Object.keys(K)) {
   const ns = K[name];
   if (!/^MPCozy\w*V\d+$/.test(name) || !ns || typeof ns.criar !== 'function') continue;
   const make = ns.criar;
   K[name] = Object.freeze({...ns, criar(...args) {
    const actor = make.apply(ns, args);
    const act = actor && actor.atuar;
    if (typeof act === 'function') actor.atuar = (gesture, time, cfg) => act(gesture, time,
     cfg && Number.isFinite(cfg.duracao) ? {...cfg, duracao: Math.min(12, Math.max(0.35, cfg.duracao))} : cfg);
    return actor;
   }});
  }
 } catch (error) { /* keep the original rigs */ }
 const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
 const clamp = x => Math.max(0, Math.min(1, x));
 let segments = [], api = null, leak = null, splash = null, title = null, entrances = [], hook = null, burstSeg = null, burstAt = null, burstEnd = null, layout = null;
 let cutsBySeg = new Map(), poses = new Map(), boxes = new Map(), meter = null, finale = null;
 const PEOPLE = ['ator', 'cta'], SPECIAL = ['personagem', 'esquerda', 'direita', 'mecanismo'];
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

 const prepareGame = K.prepararJogo;
 K.prepararJogo = function () {
  const result = prepareGame.apply(this, arguments);
  if (Number.isFinite(CFG.pauseHold)) for (const e of K.eventosJogo || []) if (e.tipo === 'pausa') e.fim = Math.min(e.fim, e.ini + CFG.pauseHold);
  if (CFG.sfx?.falhou) for (const e of K.eventosJogo || []) if (e.tipo === 'falha') K.som(CFG.sfx.falhou, Math.max(0, e.ini - 0.05), 0.5);
  return result;
 };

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
 const GLOW = new T.Color(0xffd60a), BLUE = new T.Color();
 function showGhost(e, amount, time, glow = 0) {
  if (!e.ghost) return;
  e.ghost.group.visible = amount > 0.01;
  e.ghost.fill.depthTest = e.ghost.edge.depthTest = true;
  BLUE.set(CFG.ghost.color);
  e.ghost.fill.color.copy(BLUE).lerp(GLOW, glow);
  e.ghost.edge.color.copy(BLUE).lerp(GLOW, glow);
  e.ghost.fill.opacity = (CFG.ghost.fill + 0.4 * glow) * amount;
  e.ghost.edge.opacity = CFG.ghost.edge * amount * (0.8 + 0.2 * Math.sin(time * (glow ? 14 : 4.5)));
 }

 // When the speech names the part ("Esse é o disco dosador"), its outline lights up for a moment: the edges glow,
 // the fill stays faint, so the viewer sees which piece the name belongs to without covering its colours.
 const NAMED = {rise: 0.2, hold: 1.0, fade: 0.45, fill: 0.1, edge: 0.95};
 function namedGlow(e, seg, time) {
  if (!e.at || !seg || seg.index < e.shot) return 0;
  const d = time - e.at;
  if (d < 0 || d > NAMED.rise + NAMED.hold + NAMED.fade) return 0;
  const k = d < NAMED.rise ? d / NAMED.rise : d < NAMED.rise + NAMED.hold ? 1 : 1 - (d - NAMED.rise - NAMED.hold) / NAMED.fade;
  return k * k * (3 - 2 * k);
 }
 function showNamed(e, k, time) {
  if (!e.ghost || k <= 0) return;
  e.ghost.group.visible = true;
  // The outline sits exactly on the installed part: drawn over it (and over what hides it, like a disc inside a case).
  e.ghost.fill.depthTest = e.ghost.edge.depthTest = false;
  e.ghost.fill.color.copy(GLOW);
  e.ghost.edge.color.copy(GLOW);
  e.ghost.fill.opacity = Math.max(e.ghost.fill.opacity, NAMED.fill * k);
  e.ghost.edge.opacity = Math.max(e.ghost.edge.opacity, NAMED.edge * k * (0.85 + 0.15 * Math.sin(time * 6)));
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
  K.som(CFG.sfx?.burst || 'estalo', burstAt, 0.55);
  K.som(CFG.sfx?.whoosh || 'whoosh', burstAt + 0.05, 0.5);
 }
 // The failure waits for the burst in the shot that opens with it.
 const failStart = seg => (seg === burstSeg ? burstEnd : seg.start) + CFG.failDelay;

 // After the hook: a ghost stays until its part lands in its own shot, then fades out.
 function landedAt(e, seg) {
  const rewind = K.tl?.frases?.[seg.index]?.reb || 0;
  return seg.start + rewind + (ENTRY[e.tipo] || 0.5);
 }
 function ghostAmount(e, seg, tc) {
  if (seg.index < e.shot) return 1;
  if (seg.index > e.shot) return 0;
  return 1 - clamp((tc - landedAt(e, seg) - (CFG.ghost.glow || 0)) / CFG.ghost.fadeOut);
 }
 function ghostGlow(e, seg, tc) {
  if (seg.index !== e.shot || !CFG.ghost.glow) return 0;
  const d = tc - landedAt(e, seg);
  return d < -0.15 ? 0 : clamp(1 - Math.max(0, d) / (CFG.ghost.glow + CFG.ghost.fadeOut));
 }

 // ---- Framing: hero hook, and new angles at sentence breaks in long shots ----
 function sentenceStarts(frase) {
  const tokens = String(frase?.texto || '').split(/\s+/).filter(Boolean), words = frase?.palavras || [];
  if (!tokens.length || tokens.length !== words.length) return [];
  const out = [];
  tokens.forEach((tok, i) => { if (/[.!?…]["”']?$/.test(tok) && words[i + 1]) out.push(words[i + 1].inicio); });
  return out;
 }
 function homeBoxes() {
  boxes = new Map();
  const whole = new T.Box3();
  for (const [id, o] of Object.entries(CENA.objetosNarrativos || {})) {
   if (SPECIAL.includes(id) || !o?.isObject3D) continue;
   o.updateWorldMatrix(true, true);
   const b = new T.Box3().setFromObject(o);
   if (b.isEmpty()) continue;
   boxes.set(id, b); whole.union(b);
  }
  if (!whole.isEmpty()) boxes.set('*', whole);
 }
 function planCuts(timeline) {
  cutsBySeg = new Map();
  const C = CFG.cuts;
  if (!C) return;
  for (const s of segments) {
   if (s === hook) { cutsBySeg.set(s.index, [{at: s.start, view: 'hero'}]); continue; }
   if (PEOPLE.includes(s.camera)) continue;
   const list = [{at: s.start, view: s === burstSeg ? 'wide' : 'orig'}];
   let last = s.start;
   if (s === burstSeg) { last = Math.max(burstEnd + 0.6, s.start + C.settle); list.push({at: last, view: 'orig'}); }
   let k = 0;
   for (const at of sentenceStarts(timeline.frases[s.index])) {
    if (at < last + C.min || at > s.end - C.tail) continue;
    list.push({at, view: C.order[k++ % C.order.length]});
    last = at;
   }
   cutsBySeg.set(s.index, list);
  }
 }
 function viewPose(view, s) {
  const key = s.index + ':' + view;
  if (poses.has(key)) return poses.get(key);
  const spec = CFG.cuts?.views?.[view], V = K.direcaoVisualV1;
  const focus = s.falha?.alvo || s.entra?.alvo || s.target;
  const host = CENA.objetosNarrativos?.personagem;
  let box = view === 'close' ? (boxes.get(focus) || boxes.get(s.target)) : boxes.get('*');
  if (view === 'hero' && box && host?.isObject3D) box = box.clone().union(new T.Box3().setFromObject(host));
  let pose = null;
  if (spec && V && box) {
   const side = view === 'hero' ? 1 : (s.index % 2 ? -1 : 1);
   const plan = turn => {
    const d = new T.Vector3(spec.direction[0] * side, spec.direction[1], spec.direction[2]).applyAxisAngle(new T.Vector3(0, 1, 0), turn);
    return V.planPose(K.camera, [box], {direction: d.toArray(), rect: spec.rect, fov: spec.fov, maxDistance: 250});
   };
   try {
    pose = spec.orbit ? {from: plan(-spec.orbit / 2), to: plan(spec.orbit / 2)} : plan(0);
   } catch (e) { pose = null; }
  }
  poses.set(key, pose);
  return pose;
 }
 function applyFraming(seg, tc) {
  const list = cutsBySeg.get(seg.index);
  if (!list) return;
  let cut = list[0];
  for (const c of list) if (tc >= c.at) cut = c;
  if (cut.view === 'orig') return;
  const pose = viewPose(cut.view, seg);
  if (!pose) return;
  if (pose.from) K.direcaoVisualV1.transition(K.camera, pose.from, pose.to, clamp((tc - seg.start) / Math.max(0.1, seg.end - seg.start)));
  else K.direcaoVisualV1.transition(K.camera, pose, pose, 1);
 }
 // The hook's picture-in-picture repeats the machine the hero shot already fills the screen with.
 function insetHidden(hidden) {
  for (const el of K.palco.querySelectorAll('.autoshorts-opening-preview')) el.style.visibility = hidden ? 'hidden' : '';
 }

 // ---- Assembly meter: how many parts are in, which one just failed, and the finish ----
 function makeMeter() {
  const css = document.createElement('style');
  css.textContent = '.monta-medidor{position:absolute;right:30px;top:22px;z-index:12;display:none;padding:11px 20px 13px;'
   + 'border-radius:24px;background:rgba(17,20,26,.84);transform-origin:100% 0;box-shadow:0 6px 18px rgba(0,0,0,.28)}'
   + '.monta-medidor .monta-texto{display:block;white-space:nowrap;color:#fff;font:800 32px/1.1 Montserrat,"Arial Black",sans-serif;letter-spacing:.5px}'
   + '.monta-medidor .monta-barra{display:flex;gap:8px;margin-top:9px}'
   + '.monta-medidor .monta-seg{display:block;height:12px;flex:1;min-width:28px;border-radius:6px;background:rgba(255,255,255,.22)}'
   + '.monta-medidor .monta-seg.ok{background:#3ad46b}.monta-medidor .monta-seg.falha{background:#ff4b3a}';
  document.head.appendChild(css);
  const el = document.createElement('div'); el.className = 'monta-medidor';
  el.innerHTML = '<span class="monta-texto"></span><span class="monta-barra"></span>';
  K.palco.appendChild(el);
  return el;
 }
 function installedAt(e, seg, tc) {
  if (!seg || seg.index > e.shot) return true;
  if (seg.index < e.shot) return false;
  const rewind = K.tl?.frases?.[seg.index]?.reb || 0;
  return tc >= seg.start + rewind + (ENTRY[e.tipo] || 0.5);
 }
 function showMeter(seg, tc, time) {
  if (!meter) return;
  const total = entrances.length;
  if (!seg || !total || seg === hook || (burstAt != null && tc < burstAt) || seg.camera === 'cta') { meter.style.display = 'none'; return; }
  const done = entrances.filter(e => installedAt(e, seg, tc)).length;
  const failing = seg.falha && tc >= failStart(seg) ? entrances.find(e => e.shot === seg.index + 1) : null;
  const bar = meter.querySelector('.monta-barra');
  if (bar.childElementCount !== total) bar.innerHTML = '<i class="monta-seg"></i>'.repeat(total);
  const order = [...entrances].sort((a, b) => a.shot - b.shot);
  [...bar.children].forEach((el, i) => {
   el.className = 'monta-seg' + (installedAt(order[i], seg, tc) ? ' ok' : order[i] === failing && Math.sin(time * 9) > -0.3 ? ' falha' : '');
  });
  const label = meter.querySelector('.monta-texto');
  let text = CFG.meter.label + ' ' + done + '/' + total, pop = 1;
  if (failing) text = seg.falha.grito || CFG.meter.failed;
  if (done === total) {
   const at = finale ?? 0, d = tc - at;
   text = CFG.meter.done;
   pop = d >= 0 && d < 0.25 ? 1 + 0.25 * Math.sin((d / 0.25) * Math.PI) : 1;
  }
  label.textContent = text;
  label.style.color = failing ? '#ff7a6b' : done === total ? '#5cf08a' : '#fff';
  meter.style.transform = `scale(${pop.toFixed(3)})`;
  meter.style.display = 'block';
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
   const entry = {noGancho: true, destaque: false};
   if (CFG.sfx?.entra) entry.som = CFG.sfx.entra;
   K.entraNo(s.id, part, s.entra.tipo || 'encaixa', entry);
   let at = null;
   if (s.entra.nome) {
    const words = timeline.frases[s.index].palavras || [], key = norm(s.entra.nome.split(/\s+/).pop());
    const hit = [...words].reverse().find(w => norm(w.texto) === key);
    at = hit ? hit.inicio - 0.05 : null;
   }
   entrances.push({part, shot: s.index, tipo: s.entra.tipo || 'encaixa', nome: s.entra.nome ? s.entra.nome.toUpperCase() : null, at,
    ghost: ghostOf(part), moved: false});
  }
  hook = segments[0] && !segments[0].entra && !segments[0].falha && (CFG.cuts || segments[0].id === 'gancho') ? segments[0] : null;
  burstSeg = hook && segments[1] ? segments[1] : null;
  layout = null;
  const flying = burstSeg ? entrances.filter(e => e.shot > burstSeg.index).sort((a, b) => b.shot - a.shot) : [];
  if (!flying.length) burstSeg = null;
  burstAt = burstSeg ? burstSeg.start + CFG.burst.hold : null;
  burstEnd = burstSeg ? burstAt + (flying.length - 1) * CFG.burst.stagger + CFG.burst.flight : null;
  entrances.forEach(e => { e.flyAt = null; });
  flying.forEach((e, i) => { e.flyAt = burstAt + i * CFG.burst.stagger; });
  homeBoxes();
  poses = new Map();
  planCuts(timeline);
  const lastIn = [...entrances].sort((a, b) => b.shot - a.shot)[0];
  finale = CFG.meter && lastIn ? segments[lastIn.shot].start + (timeline.frases[lastIn.shot].reb || CFG.rewind || 0.8) + (ENTRY[lastIn.tipo] || 0.5) : null;
  if (!meter && CFG.meter) meter = makeMeter();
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
   if (meter) meter.style.display = 'none';
   insetHidden(false);
   for (const e of entrances) { if (e.moved) home(e); showGhost(e, 0, time); }
   return result;
  }
  const seg = segmentAt(tc);
  for (const e of entrances) if (e.moved) home(e);
  if (seg) applyFraming(seg, tc);
  insetHidden(seg === hook && cutsBySeg.get(seg.index)?.[0]?.view === 'hero' && !!viewPose('hero', seg));
  if (seg && seg === hook) entrances.forEach(e => { e.part.visible = true; showGhost(e, 0, time); });
  else if (seg) {
   for (const e of entrances) {
    // The native model may reset visibility inside its own update; parts stay out until their shot.
    if (seg.index < e.shot) e.part.visible = false;
    showGhost(e, ghostAmount(e, seg, tc), time, ghostGlow(e, seg, tc));
    showNamed(e, namedGlow(e, seg, time), time);
   }
   // A rewind passing back through the burst shot shows it taken apart, not rebuilt.
   if (seg === burstSeg && time < burstSeg.end) runBurst(tc, time);
  }
  if (seg?.falha) {
   const start = failStart(seg), tempo = tc - start, target = object(seg.falha.alvo);
   if (seg.falha.tipo === 'vaza') runLeak(seg, tempo);
   else if (seg.falha.tipo === 'espirra') { runSplash(seg, tempo); if (target) K.falhar(target, 'treme', tempo, {forca: 0.35, som: false}); }
   else if (target && K.FALHAS.includes(seg.falha.tipo)) {
    const som = CFG.sfx?.falha?.[seg.falha.tipo];
    K.falhar(target, seg.falha.tipo, tempo, som ? {forca: seg.falha.forca ?? 1, dur: 0.6, som} : {forca: seg.falha.forca ?? 1, dur: 0.6});
   }
   if (seg.falha.tipo === 'vaza' && tempo >= 0) { K.som('esguicho', start, 0.6); if (CFG.sfx?.vaza) K.som(CFG.sfx.vaza, start + 0.35, 0.55); }
   if (seg.falha.tipo === 'espirra' && tempo >= 0) { K.som('respingo', start, 0.7); if (CFG.sfx?.espirra) K.som(CFG.sfx.espirra, start, 0.45); }
  }
  if (finale != null && tc >= finale - 2) {
   K.som('brilho', finale, 0.9);
   if (CFG.sfx) { K.som(CFG.sfx.virada, Math.max(0, finale - 1.8), 0.6); K.som(CFG.sfx.liga, finale + 0.1, 0.65); }
   else K.som('whoosh', Math.max(0, finale - 0.25), 0.5);
  }
  showMeter(seg, tc, time);
  showTitle(time);
  return result;
 };
})();
