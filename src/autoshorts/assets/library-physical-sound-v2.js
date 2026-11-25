/* Sound sequences for the physical changes marked in the narration. */
;(function () {
  'use strict';
  const shots = __PHYSICAL_SOUND_SHOTS__;
  const mix = K.som;
  const mount = CENA.montar;
  let originalGain = 1;
  const text = value => value.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ');

  // Each clip lists its sound, delay from the cue, gain and optional length.
  const rules = [
    {
      targets: /\b(aquecedor|caldeira|resistencia|panela|evaporador)\b/,
      words: /\b(esquent\w*|aquece\w*|ferve\w*|ebulicao|borbulh\w*)\b/,
      context: /\b(agua|liquido|vapor)\b/,
      clips: [['vapor', 0, .34, 1.65], ['bolhas', .33, .72, 2.35], ['bolhas', 2.57, .53, 1.55]],
    },
    {
      targets: /\b(tubos?|tubulacao|caldeira|evaporador|recipiente)\b/,
      words: /\b(bolhas?|ferve\w*|ebulicao|borbulh\w*)\b/,
      clips: [['bolhas', 0, .88, 2.4], ['agua', .62, .27, 2.28], ['bolhas', 2.26, .67, 2.25]],
    },
    {
      targets: /\b(distribuidor|dreno|leito|filtro|gotejador|torneira|bandeja|ralo)\b/,
      words: /\b(ping\w*|gotas?|gotej\w*|espalha\w*|distribuidor|leito|condens\w*)\b/,
      context: /\b(agua|cafe|gotas?|liquido|condens\w*)\b/,
      clips: [['pingo', 0, .92], ['pingo', .39, .62], ['pingo', .96, .77],
        ['pingo', 1.68, .61], ['pingo', 2.43, .83], ['pingo', 3.18, .59]],
    },
    {
      targets: /\b(tubo\w*|vazao|bica|bomba|torneira|fluido|reservatorio|jato)\b/,
      words: /\b(escoa\w*|vazao|jorr\w*|flui\w*|esguich\w*)\b/,
      context: /\b(agua|liquido|jato)\b/,
      clips: [['agua', 0, .71, 2.6], ['agua', 2.5, .42, 1.22]],
    },
    {
      targets: /\b(trava\w*|pinos?|chave|miolo|trinco|fechadura|lingueta)\b/,
      words: /\b(trav\w*|destrav\w*|destranc\w*|pres[oa]|encaix\w*|liber\w*)\b/,
      exclude: /\b(sem|nao) trav\w*\b/,
      clips: [['trava', 0, .67], ['clique', .17, .54]],
    },
    {
      targets: /\b(botao|interruptor|seletor|gatilho|alavanca|comando|chave)\b/,
      words: /\b(clic\w*|aperta\w*|aciona\w*|encaix\w*|eleva)\b/,
      clips: [['clique', 0, .84], ['clique', .23, .44]],
    },
    {
      targets: /\b(turbina|rotor|ventilador|helice|turbocompressor)\b/,
      words: /\b(gir\w*|rotac\w*|sopr\w*|empurr\w*|ventil\w*)\b/,
      clips: [['turbina', 0, .76, 2.7]],
    },
    {
      targets: /\b(tampa|tampao|porta|alcapao)\b/,
      words: /\b(fech\w*|encaix\w*|assenta\w*)\b/,
      clips: [['tampa', 0, .68], ['clique', .19, .43]],
    },
    {
      targets: /\b(engrenagem|engrenagens|pinhao|cremalheira|eixo|biela|pistao|rolamento|rolete\w*|cursor)\b/,
      words: /\b(engren\w*|encaix\w*|engat\w*|bate\w*|impacto|inverte|empurra|troca de direcao)\b/,
      clips: [['metal', 0, .56], ['metal', .48, .36], ['metal', 1.04, .39]],
    },
    {
      targets: /\b(carga|bloco|apoio|base|martelo|peso)\b/,
      words: /\b(impacto|bate\w*|assenta\w*|toca\w*)\b/,
      clips: [['baque', 0, .64]],
    },
  ];

  K.som = function (name, at, gain = 1, length) {
    return mix.call(this, name, at, gain * originalGain, length);
  };

  function playClips(rule, shot, cue, end, added) {
    let lastEnd = cue.inicio;
    for (const [sound, delay, gain, length] of rule.clips) {
      const at = cue.inicio + delay;
      const remaining = end - at;
      if (remaining < .2) continue;
      const duration = length === undefined ? undefined : Math.min(length, remaining);
      mix.call(K, sound, at, gain, duration);
      added.push({shot: shot.id, sound, at, gain, duration});
      lastEnd = Math.max(lastEnd, at + (duration ?? .3));
    }
    return lastEnd;
  }

  CENA.montar = function (timeline) {
    const gain = timeline.roteiro?.efeitos?.ganho ?? .45;
    originalGain = gain > .12 ? .12 / gain : 1;
    const result = mount.apply(this, arguments);
    const last = new Map(), added = [];
    for (const [index, shot] of shots.entries()) {
      if (!index || !['detalhe', 'conjunto'].includes(shot.camera)) continue;
      const phrase = timeline.frases[index];
      const target = text(shot.target);
      const context = text(phrase.texto);
      let availableAt = phrase.inicio;
      let sequences = 0;
      for (const cue of window.AutoShortsSpokenCues.resolve(shot, phrase.palavras)) {
        if (cue.inicio === null || cue.inicio < availableAt || cue.inicio >= phrase.fim) continue;
        const evidence = text(cue.word + ' ' + cue.label);
        const rule = rules.find(rule => rule.targets.test(target) && rule.words.test(evidence)
          && !rule.exclude?.test(evidence) && (!rule.context || rule.context.test(context)));
        if (!rule || cue.inicio - (last.get(rule) ?? -Infinity) < 4) continue;
        const end = playClips(rule, shot, cue, phrase.fim, added);
        if (end === cue.inicio) continue;
        last.set(rule, cue.inicio);
        availableAt = Math.max(end + .20, cue.inicio + 2.7);
        if (++sequences === 2) break;
      }
    }
    window.AUTOSHORTS_PHYSICAL_SOUND = added;
    return result;
  };
})();
