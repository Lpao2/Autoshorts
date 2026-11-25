/* Frame each assembly stage using the geometry actually visible in that stage. */
;(function () {
  'use strict';
  const T = window.THREE;
  const mechanical = shot => ['detalhe', 'conjunto'].includes(shot.camera);
  let moves = new Map();

  function prepare(poses, shots, targets, adapter, visual, config) {
    moves = new Map();
    const ids = new Set([...config.initial_parts, ...config.steps.flatMap(step => step.add ?? [])]);
    const groups = [...ids].map(id => targets[id]).filter(Boolean);
    const {bounds} = window.AutoShortsVisualFocusV1;

    function sample(shot, time) {
      adapter.update(time, shot.action);
      const box = new T.Box3();
      for (const group of groups) {
        const visible = bounds(group);
        if (visible) box.union(visible);
      }
      if (box.isEmpty()) throw Error('Assembly has no visible parts to frame: ' + shot.id);
      return box;
    }

    function fit(box, direction = [0, .17, 1], inset = .11) {
      return visual.planPose(K.camera, [box], {
        direction, rect: [inset, .22, 1 - inset, .60], fov: 37, maxDistance: 250,
      });
    }

    const first = sample(shots[0], 0);
    if (mechanical(shots[0])) {
      const opening = fit(first);
      poses[0] = {from: opening, to: opening};
    }
    for (let index = 1; index <= config.steps.length; index++) {
      const shot = shots[index];
      const cue = Math.max(shot.st, Math.min(shot.events.find(event => event.word).at, shot.end - .55));
      const end = Math.min(cue + 1.2, shot.end - .001);
      const before = sample(shot, Math.max(shot.st, cue - .001));
      const entry = sample(shot, cue);
      const after = sample(shot, end);
      const settled = before.union(after);
      const travel = settled.clone().union(entry).union(sample(shot, (cue + end) / 2));
      const size = box => box.getSize(new T.Vector3()).x;
      const needsRoom = size(travel) > 1.25 * size(settled);
      const steady = fit(needsRoom ? settled : travel);
      poses[index] = {from: steady, to: steady};
      if (needsRoom) {
        moves.set(index, {start: Math.max(shot.st, cue - .55), cue, end,
          steady, entry: fit(travel, [0, .17, 1], .10)});
      }
    }

    // When the explanation continues on the assembled mechanism, keep the
    // whole mechanism readable through the camera change as well.
    for (let index = config.steps.length + 1; index < shots.length; index++) {
      const shot = shots[index];
      if (!mechanical(shot) || !ids.has(shot.target)) continue;
      const box = sample(shot, shot.st);
      const side = index % 2 ? 1 : -1;
      const wide = shot.camera === 'conjunto';
      const from = fit(box, [side * .19, wide ? .30 : .17, 1], wide ? .16 : .11);
      const to = fit(box, [side * .24, wide ? .34 : .19, 1], wide ? .13 : .085);
      poses[index] = {from, to};
    }
    adapter.update(0, shots[0].action);
  }

  function apply(index, time, cover, visual, camera) {
    const move = moves.get(index);
    if (cover || !move || time < move.start || time >= move.end) return;
    if (time < move.cue) {
      visual.transition(camera, move.steady, move.entry, (time - move.start) / (move.cue - move.start));
    } else {
      visual.transition(camera, move.entry, move.steady, (time - move.cue) / (move.end - move.cue));
    }
  }

  window.AutoShortsAssemblyFramingV2 = {prepare, apply};
})();
