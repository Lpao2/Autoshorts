/* Use the native local sound library at the same spoken cues as the visual callouts. */
;(function () {
  'use strict';
  const shots = __PHYSICAL_SOUND_SHOTS__;
  const mix = K.som;
  const mount = CENA.montar;
  let originalGain = 1;
  const text = value => value.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  const rules = [
    {sound: 'bolhas', targets: /\b(tubos?|aquecedor|tubulacao|caldeira|evaporador)\b/,
      words: /\b(bolhas?|ferve\w*|ebulicao|borbulh\w*)\b/, gain: .72, length: 1.05},
    {sound: 'pingo', targets: /\b(distribuidor|dreno|leito|filtro|gotejador|torneira|bandeja|ralo)\b/,
      words: /\b(ping\w*|gotas?|gotej\w*|espalha\w*|distribuidor|leito|condens\w*)\b/,
      context: /\b(agua|cafe|gotas?|liquido|condens\w*)\b/, gain: .90, offsets: [0, .48, 1.05]},
    {sound: 'agua', targets: /\b(tubo\w*|vazao|bica|bomba|torneira|fluido|reservatorio)\b/,
      words: /\b(escoa\w*|vazao|jorr\w*|flui\w*)\b/,
      context: /\b(agua|liquido|jato)\b/, gain: .65, length: .9},
    {sound: 'trava', targets: /\b(trava\w*|pinos?|chave|miolo|trinco|fechadura|lingueta)\b/,
      words: /\b(trav\w*|destrav\w*|destranc\w*|pres[oa]|encaix\w*|liber\w*)\b/,
      exclude: /\b(sem|nao) trav\w*\b/, gain: .58},
    {sound: 'clique', targets: /\b(botao|interruptor|seletor|gatilho|alavanca|comando|chave)\b/,
      words: /\b(clic\w*|aperta\w*|aciona\w*|encaix\w*|eleva)\b/, gain: .80},
    {sound: 'turbina', targets: /\b(turbina|rotor|ventilador|helice|turbocompressor)\b/,
      words: /\b(gir\w*|rotac\w*|sopr\w*|empurr\w*|ventil\w*)\b/, gain: .67, length: .85},
    {sound: 'tampa', targets: /\b(tampa|tampao|porta|alcapao)\b/,
      words: /\b(fech\w*|encaix\w*|assenta\w*)\b/, gain: .62},
    {sound: 'metal', targets: /\b(engrenagem|engrenagens|pinhao|cremalheira|eixo|biela|pistao|rolamento|rolete\w*|cursor)\b/,
      words: /\b(engren\w*|encaix\w*|engat\w*|bate\w*|impacto|inverte|empurra|troca de direcao)\b/, gain: .49},
  ];

  K.som = function (name, at, gain = 1, length) {
    return mix.call(this, name, at, gain * originalGain, length);
  };

  CENA.montar = function (timeline) {
    // Older scene events keep their level when the physical effects bus is louder.
    const gain = timeline.roteiro?.efeitos?.ganho ?? .40;
    originalGain = gain > .12 ? .12 / gain : 1;
    const result = mount.apply(this, arguments);
    const last = new Map(), added = [];
    for (const [index, shot] of shots.entries()) {
      if (!index || !['detalhe', 'conjunto'].includes(shot.camera)) continue;
      const phrase = timeline.frases[index];
      const target = text(shot.target);
      const context = text(phrase.texto);
      const cues = window.AutoShortsSpokenCues.resolve(shot, phrase.palavras);
      for (const cue of cues) {
        if (cue.inicio === null || cue.inicio < phrase.inicio || cue.inicio >= phrase.fim) continue;
        const evidence = text(cue.word + ' ' + cue.label);
        const rule = rules.find(rule => rule.targets.test(target) && rule.words.test(evidence)
          && !rule.exclude?.test(evidence) && (!rule.context || rule.context.test(context)));
        if (!rule || cue.inicio - (last.get(rule.sound) ?? -Infinity) < 4) continue;
        for (const [i, offset] of (rule.offsets ?? [0]).entries()) {
          const at = cue.inicio + offset;
          if (at >= phrase.fim) break;
          const gain = rule.gain * (i === 1 ? .79 : i === 2 ? .86 : 1);
          mix.call(K, rule.sound, at, gain, rule.length);
          added.push({shot: shot.id, sound: rule.sound, at, gain});
        }
        last.set(rule.sound, cue.inicio);
        break;
      }
    }
    window.AUTOSHORTS_PHYSICAL_SOUND = added;
    return result;
  };
})();
