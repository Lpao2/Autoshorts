/* Force vectors and native load response, synchronized to the speech timeline. */
;(function () {
  'use strict';
  const config = __PART_MOTION_CONFIG__;
  const mount = CENA.montar;
  const previousPositions = new Map();
  const direction = new THREE.Vector3();
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const wordKey = text => normalize(text).replace(/[^a-z0-9]/g, '');
  const force = /\b(?:cargas?|pesos?|forcas?|pressao|pressoes|esforcos?|reacoes?|reacao|flexao|flexiona|recalques?|compressao|deformacao|tensao)\b/;
  const measurement = /\d\s*(?:kn|mpa|kpa|mm|cm|m)\b/;
  const lead = 0.36;
  const settle = 0.66;
  let cues = [];

  function restoreArrows() {
    for (const [arrow, position] of previousPositions) arrow.position.copy(position);
    previousPositions.clear();
  }

  function alignedCues(timeline) {
    const result = [];
    for (const [i, shot] of config.shots.entries()) {
      if (!i || !['detalhe', 'conjunto'].includes(shot.camera)) continue;
      const phrase = timeline.frases[i];
      const end = timeline.frases[i + 1]?.inicio ?? timeline.total;
      const event = shot.events.find(({ word, label }) => force.test(normalize(word + ' ' + label)));
      const word = (event && phrase.palavras.find(w => wordKey(w.texto) === wordKey(event.word)))
        || phrase.palavras.find(w => force.test(wordKey(w.texto)));
      const at = word?.inicio ?? word?.t;
      if (!Number.isFinite(at) || at < phrase.inicio || at + settle > end) continue;
      const text = [shot.text, ...shot.events.map(e => e.label)].join(' ');
      result.push({
        word: word.texto, at, start: Math.max(phrase.inicio, at - lead),
        load: config.load && !measurement.test(normalize(text)),
      });
    }
    return result;
  }

  function smoothstep(x) {
    return x * x * (3 - 2 * x);
  }

  function bounce(elapsed) {
    if (elapsed <= 0 || elapsed >= settle) return 0;
    const first = 0.41;
    if (elapsed < first) return 0.14 * Math.sin(Math.PI * elapsed / first) ** 2;
    return 0.031 * Math.sin(Math.PI * (elapsed - first) / (settle - first)) ** 2;
  }

  function moveArrows(model, offset) {
    if (!offset) return;
    for (const key of config.groups) {
      const group = model.partes[key];
      if (!group?.visible) continue;
      for (const arrow of group.children) {
        if (!arrow.visible || !arrow.isGroup
            || !arrow.children.some(tip => tip.visible && tip.geometry?.type === 'ConeGeometry')) continue;
        previousPositions.set(arrow, arrow.position.clone());
        // The admitted arrow tips face local +Y. Move away from the point of application.
        direction.set(0, -offset, 0).applyQuaternion(arrow.quaternion);
        arrow.position.add(direction);
      }
    }
  }

  window.AutoShortsPartMotionV1 = {
    update(model, time) {
      restoreArrows();
      const cue = cues.find(({ start, at }) => time >= start && time < at + settle);
      let factor = 1;
      let offset = 0;
      if (cue) {
        const elapsed = time - cue.at;
        if (cue.load) {
          const amount = elapsed < 0 ? smoothstep((time - cue.start) / (cue.at - cue.start))
            : 1 - smoothstep(elapsed / settle);
          factor = 1 - 0.32 * amount;
        }
        offset = bounce(elapsed);
      }
      const state = factor < 1 ? model.atualizar(time, { fatorCarga: factor }) : model.atualizar(time);
      moveArrows(model, offset);
      window.AUTOSHORTS_PART_MOTION_FRAME = {
        time, cue: cue?.word ?? null, factor, offset, arrows: previousPositions.size,
      };
      return state;
    },
  };

  CENA.montar = function (timeline) {
    restoreArrows();
    cues = [];
    const result = mount.apply(this, arguments);
    // Mount samples ordinary geometry for coverage; load only eases below that baseline.
    cues = alignedCues(timeline);
    return result;
  };
})();
