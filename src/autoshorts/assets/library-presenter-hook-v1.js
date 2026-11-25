/* First phrase remains a single narration clip; only its camera cuts. */
;(function () {
 'use strict';
 let hook;
 const mechanical = shot => ['detalhe', 'conjunto'].includes(shot?.camera);

 function cutTime(timeline, first) {
  const last = Math.min(2.2, first.end-.65);
  if (last <= .65) return first.end*.45;
  const cues = first.events.filter(e => e.word && e.at >= .65 && e.at <= last);
  if (cues.length) return cues[0].at;
  const starts = (timeline.frases[0].palavras || []).map(word => word.inicio)
   .filter(time => Number.isFinite(time) && time >= .65 && time <= last);
  return starts.reduce((best,time) => Math.abs(time-1.45)<Math.abs(best-1.45)?time:best,
   starts[0] ?? Math.min(1.45,last));
 }

 function prepare(timeline, shots, poses, actorBox, visual, camera) {
  hook = null;
  const first = shots[0], following = shots[1];
  if (!first) return;
  const reveal = mechanical(first) ? 0 : first.camera === 'ator' && mechanical(following) ? 1 : -1;
  if (reveal < 0) return;
  const presenterPose = reveal === 1 ? poses[0].from : visual.planPose(camera,[actorBox],{
   direction:[.03,.03,1], rect:[.105,.195,.895,.645], fov:37, maxDistance:250,
  });
  hook = {cut:cutTime(timeline,first), presenterPose,
   nextPose:reveal === 1 ? poses[1].from : null, shot:shots[reveal]};
  if (hook.nextPose) poses[0].to = hook.nextPose;
  if (!document.getElementById('autoshorts-presenter-hook')) {
   const style = document.createElement('style');
   style.id = 'autoshorts-presenter-hook';
   style.textContent = '.autoshorts-hook-presenter .etiqueta{display:none!important}';
   document.head.appendChild(style);
  }
 }

 function apply(index, time, cover, visual, camera) {
  const active = Boolean(hook && !cover && index === 0);
  const presenter = active && time < hook.cut;
  K.palco.classList.toggle('autoshorts-hook-presenter', presenter);
  window.AUTOSHORTS_HOOK_FRAME = active ? {
   presenter, time, cut:hook.cut, camera:presenter?'ator':hook.shot.camera, target:hook.shot.target,
  } : null;
  const pose = presenter ? hook.presenterPose : active ? hook.nextPose : null;
  if (pose) visual.transition(camera,pose,pose,0);
 }
 window.AutoShortsPresenterHookV1 = {prepare,apply};
})();
