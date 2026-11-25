/* Check the pixels of the actual part at the spoken cue before choosing an angle. */
;(function () {
 'use strict';
 const T = window.THREE;
 const comparison = 'demonstracao_a';
 const angles = [[.58, .26], [-.58, .26], [0, .78]];
 const adjusted = new Set();

 function prepare(shots, poses, targets, parts, adapter, visual, camera) {
  adjusted.clear();
  const decisions = [];
  window.AUTOSHORTS_PROOF_CAMERA = decisions;
  if (!parts) return;
  const probe = camera.clone();
  const {measure} = window.AutoShortsSubjectVisibilityV1;

  function inspect(indexes, pose) {
   visual.transition(probe, pose, pose, 0);
   const samples = indexes.flatMap(index => {
    const shot = shots[index];
    const contact = window.AUTOSHORTS_ASSEMBLY_CONTACT?.[shot.action];
    const targets = [shot.target];
    if (contact && contact !== shot.target && parts[contact]?.isObject3D) targets.push(contact);
    const cue = window.AUTOSHORTS_ASSEMBLY_CUES?.[shot.action]
     ?? shot.events.find(event => event.word)?.at ?? shot.st;
    const time = Math.min(cue + .40, shot.end - .001);
    adapter.update(time, shot.action);
    return targets.map(id => ({
     id, ...measure(T, K.renderer, K.scene, probe, parts[id]), time,
    }));
   });
   const score = Math.min(...samples.map(row => row.visible_fraction * Math.min(1, row.visible_pixels / 26)));
   const clear = samples.every(row => row.visible_pixels >= 26 && row.visible_fraction >= .32);
   return {samples, score, clear, pose};
  }

  try {
   for (let index = 1; index < shots.length; index++) {
    const shot = shots[index];
    if (!['detalhe', 'conjunto'].includes(shot.camera) || !parts[shot.target]?.isObject3D
        || shot.action === 'demonstracao_b') continue;
    const indexes = shot.action === comparison ? [index, index + 1] : [index];
    const current = poses[index].to;
    const baseline = inspect(indexes, current);
    let best = baseline;
    const box = shot.camera === 'conjunto' ? targets.conjunto : targets[shot.target];
    if (!baseline.clear && box && !box.isEmpty()) {
     const back = new T.Vector3(0, 0, 1).applyQuaternion(new T.Quaternion(...current.quaternion));
     const azimuth = Math.atan2(back.x, back.z);
     for (const [side, height] of angles) {
      const direction = [Math.sin(azimuth + side), Math.max(back.y, height), Math.cos(azimuth + side)];
      const candidate = inspect(indexes, visual.planPose(probe, [box], {
       direction, rect: [.08, .22, .90, .64], fov: current.fov, maxDistance: 250,
      }));
      if (candidate.score > best.score + .08) best = candidate;
      if (best.clear) break;
     }
    }
    if (best !== baseline) {
     for (const i of indexes) {
      poses[i] = {from: best.pose, to: best.pose};
      adjusted.add(i);
     }
    }
    decisions.push({shot: shot.id, target: shot.target, adjusted: best !== baseline,
     before: baseline.samples, after: best.samples});
   }
  } finally {
   adapter.update(0, shots[0].action);
  }
 }

 window.AutoShortsProofCameraV1 = {prepare, changed: index => adjusted.has(index)};
})();
