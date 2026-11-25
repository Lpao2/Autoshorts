/* Keep the approved look and give each mechanical detail a clear subject. */
;(function () {
 'use strict';
 const T = window.THREE;

 function bounds(group) {
  for (let node = group; node; node = node.parent) if (!node.visible) return null;
  group.updateWorldMatrix(true, true);
  const box = new T.Box3(), sample = new T.Box3();
  group.traverseVisible(node => {
   if (!node.isMesh || node.isInstancedMesh || node.isSkinnedMesh) return;
   const mats = Array.isArray(node.material) ? node.material : [node.material];
   if (!mats.some(material => material?.visible && material.opacity > 0)) return;
   if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
   box.union(sample.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld));
  });
  if (box.isEmpty()) return null;
  const size = box.getSize(new T.Vector3());
  const pad = Math.max(.025, Math.max(size.x, size.y, size.z) * .018);
  return box.expandByScalar(pad);
 }

 function rect(camera) {
  return camera === 'detalhe' ? [.06, .22, .91, .66] : [.07, .23, .93, .65];
 }

 function direction(shot, box, original) {
  if (shot.camera !== 'detalhe' || !box || box.isEmpty()) return original;
  const {x, y, z} = box.getSize(new T.Vector3());
  const largest = Math.max(x, y, z);
  if (largest < .35) return original;
  const side = Math.sign(original[0]) || 1;
  if (y < .13 * Math.min(x, z)) return [side * .20, 1.25, 1];
  return original;
 }

 function lockComparison(shots, poses) {
  const index = shots.findIndex(s => s.action === 'demonstracao_a');
  if (index < 0 || shots[index + 1]?.action !== 'demonstracao_b') return;
  const settled = poses[index].to;
  for (const i of [index, index + 1]) {
   poses[i] = {...poses[i], from: settled, to: settled};
  }
 }

 function backdropMaterials() {
  const backdrop = K.scene.getObjectByName('autoshorts-selected-scenery');
  const clones = new Map();
  backdrop?.traverse(node => {
   if (!node.isMesh || node.isInstancedMesh) return;
   // Surface ownership and its joined materials stay with the room layer.
   for (let parent = node; parent && parent !== backdrop; parent = parent.parent) {
    if (/piso|laje|ch[aã]o|floor|ground|parede|wall|teto|roof/i.test(parent.name)) return;
   }
   const clone = material => {
    if (!material?.color?.isColor || !material.clone || material.isShaderMaterial) return material;
    if (!clones.has(material)) {
     const copy = material.clone(), color = material.color.clone();
     const grey = .2126 * color.r + .7152 * color.g + .0722 * color.b;
     clones.set(material, {copy, color, neutral: new T.Color(grey, grey, grey)});
    }
    return clones.get(material).copy;
   };
   node.material = Array.isArray(node.material) ? node.material.map(clone) : clone(node.material);
  });
  return [...clones.values()];
 }

 function attach(config) {
  const mount = CENA.montar, draw = CENA.cena;
  const measurements = new Set(config.measurements);
  let shots = [], materials = [], focusWindows = [];
  const fade = x => {
   const t = Math.max(0, Math.min(1, x));
   return t * t * (3 - 2 * t);
  };
  CENA.montar = function (timeline) {
   const result = mount.apply(this, arguments);
   shots = config.shots.map((shot, i) => ({
    ...shot, start: i ? timeline.frases[i].inicio : 0,
    end: timeline.frases[i+1]?.inicio ?? timeline.total,
   }));
   focusWindows = [];
   for (const shot of shots) {
    if (shot.camera !== 'detalhe' && !measurements.has(shot.id)) continue;
    const previous = focusWindows.at(-1);
    if (previous?.end === shot.start) previous.end = shot.end;
    else focusWindows.push({start:shot.start, end:shot.end});
   }
   materials = backdropMaterials();
   if (!document.getElementById('autoshorts-single-cue')) {
    const style = document.createElement('style');
    style.id = 'autoshorts-single-cue';
    // Native labels are painted after CENA.cena; a CSS gate also covers those deferred calls.
    style.textContent = '.autoshorts-single-cue .etiqueta{display:none!important}';
    document.head.appendChild(style);
   }
   return result;
  };
  CENA.cena = function (time, _, cover) {
   const result = draw.apply(this, arguments);
   const shot = shots.find(s => time >= s.start && time < s.end);
   const focus = !cover && focusWindows.find(w => time >= w.start && time < w.end);
   const blend = focus
    ? (focus.start === 0 ? 1 : fade((time-focus.start)/.45)) * fade((focus.end-time)/.45) : 0;
   for (const {copy, color, neutral} of materials) {
    copy.color.copy(color).lerp(neutral, .45*blend).multiplyScalar(1-.18*blend);
   }
   const arrow = window.AUTOSHORTS_PRESENTATION_FRAME;
   const hasArrow = arrow?.shot === shot?.id && arrow?.time === time && arrow?.arrow;
   const nativeArrow = (window.AUTOSHORTS_CANDIDATE_EFFECTS?.arrow_calls || 0) > 0;
   const measurement = !cover && measurements.has(shot?.id);
   const muteTag = Boolean(!cover && (measurement || hasArrow || nativeArrow));
   K.palco.classList.toggle('autoshorts-single-cue', muteTag);
   window.AUTOSHORTS_VISUAL_FOCUS_FRAME = {
    shot: shot?.id, blend, backdropMaterials: materials.length,
    cue: measurement ? 'measurement' : !cover && (hasArrow || nativeArrow) ? 'arrow' : 'label',
   };
   return result;
  };
 }

 window.AutoShortsVisualFocusV1 = {bounds, rect, direction, lockComparison, attach};
})();
