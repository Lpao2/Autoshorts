/* Share word timing between the presentation and the native review. */
;(function () {
 'use strict';

 const key = word => String(word ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]/g, '');

 function resolve(shot, words) {
  return shot.events.map(event => {
   const requested = key(event.word);
   const matches = words.filter(word => requested && key(word.texto) === requested);
   const at = matches.length === 1 ? matches[0].inicio : null;
   return {...event, inicio: Number.isFinite(at) ? at : null};
  });
 }

 function measure(time, target) {
  K.quadro(time);
  const {pecas: [part], textos} = K.medir([target]);
  const framed = Boolean(part.achou && part.visivel && !part.atras && part.tam >= .06
   && (part.dentro >= .6 || part.ocupa >= .2 || part.tam >= .5));
  const presentation = window.AUTOSHORTS_PRESENTATION_FRAME;
  const focus = window.AUTOSHORTS_VISUAL_FOCUS_FRAME;
  const callout = focus?.cue === 'measurement' ? 'measurement'
   : presentation?.time === time && presentation.arrow ? 'arrow'
    : textos.some(text => text.tipo === 'etiqueta') ? 'label' : null;
  return {time, framed, callout, part};
 }

 function review(shots, timeline, fps) {
  const cues = [], shotsWithoutCue = [];
  for (let index = 1; index < shots.length; index++) {
   const shot = shots[index];
   if (!['detalhe', 'conjunto'].includes(shot.camera)) continue;
   const phrase = timeline.frases[index];
   const end = timeline.frases[index + 1]?.inicio ?? timeline.total;
   if (!shot.events.length) shotsWithoutCue.push(shot.id);
   for (const event of resolve(shot, phrase.palavras)) {
    const record = {shot: shot.id, target: shot.target, camera: shot.camera,
     action: shot.action, word: event.word, label: event.label, time: event.inicio};
    if (event.inicio === null || phrase.plano !== shot.id
        || event.inicio < phrase.inicio || event.inicio >= end) {
     cues.push({...record, status: 'cue_unavailable'});
     continue;
    }
    const frame = Math.ceil(event.inicio * fps) / fps;
    const first = measure(frame < end ? frame : event.inicio, shot.target);
    const later = Math.min(first.time + .45, end - 1 / fps);
    const followUp = first.framed || later <= first.time ? null : measure(later, shot.target);
    const status = first.framed ? 'in_frame' : followUp?.framed ? 'after_cue' : 'out_of_frame';
    cues.push({...record, status, frame: first, ...(followUp && {followUp})});
   }
  }
  return {version: 1, scope: 'projected_geometry', cues, shots_without_cue: shotsWithoutCue};
 }

 window.AutoShortsSpokenCues = {resolve, review};
})();
