/* Applied only to recipes with verified native parts and controls. */
;(function () {
  'use strict';
  const config = __ASSEMBLY_CONFIG__;
  const name = config.namespace.replace(/^K\./, '');
  const mount = CENA.montar;
  const draw = CENA.cena;
  const drawCover = CENA.capa;
  let cover = false;
  const wordKey = text => text.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');

  function windowsFor(timeline) {
    let parts = [...config.initial_parts];
    return config.steps.map((step, index) => {
      const phrase = timeline.frases[index + 1];
      const end = timeline.frases[index + 2]?.inicio ?? timeline.total;
      const word = phrase.palavras.find(token => wordKey(token.texto) === wordKey(config.cues[index]));
      const at = word?.inicio ?? word?.t;
      if (!Number.isFinite(at)) throw Error('Missing assembly speech cue: ' + config.cues[index]);
      const cue = Math.max(phrase.inicio, Math.min(at, end - .55));
      const before = parts;
      parts = [...parts, ...(step.add ?? [])];
      return {
        ...step, start: phrase.inicio, cue, before, parts,
        duration: Math.min(1.2, end - cue),
        from: config.states[index - 1] ?? config.initial_controls,
        controls: config.states[index],
      };
    });
  }

  function poseAt(time, windows) {
    if (cover) {
      const final = windows.at(-1);
      return {controls: final.controls, visible: final.parts};
    }
    const stage = windows.findLast(step => step.start <= time);
    if (!stage) return {controls: config.initial_controls, visible: config.initial_parts};
    const fraction = Math.max(0, Math.min(1, (time - stage.cue) / stage.duration));
    const progress = fraction * fraction * (3 - 2 * fraction);
    let controls = stage.controls;
    if (stage.animate) {
      const key = stage.animate;
      const start = stage.from[key];
      controls = {...controls, [key]: start + (controls[key] - start) * progress};
    }
    return {
      controls,
      visible: time >= stage.cue ? stage.parts : stage.before,
      raised: stage.slide,
      lift: .24 * (1 - progress),
    };
  }

  window.AutoShortsAssemblyDemoV1 = {
    frame(poses, shots, targets, adapter, total, visual) {
      // All steps share the reference points in the assembled pose.
      const ids = new Set(config.steps.map(step => step.target));
      adapter.update(total, 'default');
      const bounds = visual.frameBounds([...ids].map(id => targets[id]), {padding: [.12, .10, .12]});
      adapter.update(0, 'default');
      const pose = visual.planPose(K.camera, [bounds], {
        direction: [.18, .28, 1], rect: [.07, .23, .93, .65], fov: 37, maxDistance: 250,
      });
      const first = shots[0].camera === 'ator' ? 1 : 0;
      for (let index = first; index <= config.steps.length; index++) {
        poses[index] = {from: pose, to: pose};
      }
    },
  };

  CENA.montar = function (timeline) {
    const windows = windowsFor(timeline);
    const factory = K[name];
    K[name] = {...factory, criar(...args) {
      const model = factory.criar.apply(this, args);
      const update = model.atualizar.bind(model);
      return {...model, atualizar(time) {
        const pose = poseAt(time, windows);
        const state = update(time, pose.controls);
        for (const [id, part] of Object.entries(model.partes)) {
          part.visible = part.visible && pose.visible.includes(id);
          if (part.visible && pose.raised?.includes(id)) part.position.y += pose.lift;
        }
        model.grupo.updateMatrixWorld(true);
        return state;
      }};
    }};
    try {
      return mount.apply(this, arguments);
    } finally {
      K[name] = factory;
    }
  };

  CENA.cena = function (time, _, drawingCover) {
    cover = drawingCover === true || drawingCover === 'thumbnail';
    try {
      return draw.apply(this, arguments);
    } finally {
      cover = false;
    }
  };

  CENA.capa = function () {
    cover = true;
    try {
      return drawCover.apply(this, arguments);
    } finally {
      cover = false;
    }
  };
})();
