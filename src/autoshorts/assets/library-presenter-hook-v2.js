/* Ease the camera toward the subject when the presenter finishes the question. */
;(function () {
 'use strict';
 const MOVE_SECONDS = 1.15;
 let opening;

 function questionEnd(phrase) {
  const question = phrase.texto.indexOf('?');
  if (question < 0) return phrase.fim;
  // Timeline words use the renderer's whitespace tokenization.
  const words = phrase.texto.slice(0, question).match(/\S+/g) || [];
  const aligned = phrase.palavras?.[words.length - 1];
  if (!Number.isFinite(aligned?.fim) || aligned.fim < phrase.inicio) return phrase.fim;
  return Math.min(phrase.fim, aligned.fim + .12);
 }

 function prepare(timeline, shots, poses, actorBox, visual, camera) {
  opening = null;
  const [first, following] = shots;
  const reveal = shots.findIndex(shot => ['detalhe', 'conjunto'].includes(shot.camera));
  if (reveal < 0 || !following) return;
  const start = questionEnd(timeline.frases[0]);
  const land = Math.min(start + MOVE_SECONDS, following.end);
  if (land <= start) return;
  const from = reveal === 0 ? visual.planPose(camera, [actorBox], {
   direction: [.03, .03, 1], rect: [.105, .195, .895, .645], fov: 37, maxDistance: 250,
  }) : poses[0].from;
  const to = poses[reveal].from;
  const openingExit = reveal === 0 && land < first.end ? poses[0].to : to;
  poses[0].to = openingExit;
  opening = {start, land, from, to, openingExit, firstEnd: first.end,
   nextEnd: following.end, nextPose: poses[1], reveal: shots[reveal]};
  if (!document.getElementById('autoshorts-presenter-hook')) {
   const style = document.createElement('style');
   style.id = 'autoshorts-presenter-hook';
   style.textContent = '.autoshorts-hook-presenter .etiqueta{display:none!important}';
   document.head.appendChild(style);
  }
 }

 function apply(index, time, cover, visual, camera) {
  const enabled = opening && !cover;
  const approaching = enabled && time < opening.land;
  const active = enabled && (index === 0 || approaching);
  K.palco.classList.toggle('autoshorts-hook-presenter', Boolean(approaching));
  window.AUTOSHORTS_HOOK_FRAME = active ? {
   presenter: approaching, time, start: opening.start, land: opening.land,
   camera: approaching ? 'ator' : opening.reveal.camera, target: opening.reveal.target,
  } : null;
  if (!enabled) return;

  const {start, land, from, to, openingExit, firstEnd, nextEnd, nextPose} = opening;
  if (approaching) {
   visual.transition(camera, from, to, (time - start) / (land - start));
  } else if (index === 0) {
   visual.transition(camera, to, openingExit, (time - land) / (firstEnd - land));
  } else if (index === 1 && land > firstEnd) {
   // Start the next camera's normal entrance from the reveal pose if the
   // move straddled the narration boundary.
   const duration = nextEnd - land;
   const entry = Math.min(2.5, duration * .28);
   const dt = time - land;
   if (dt < entry) visual.transition(camera, to, nextPose.from, dt / entry);
   else visual.transition(camera, nextPose.from, nextPose.to, (dt - entry) / Math.max(.1, duration - entry));
  }
 }

 window.AutoShortsPresenterHookV2 = {prepare, apply};
})();
