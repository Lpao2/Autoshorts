/* Keep the episode question legible from the first rendered frame. */
;(function () {
 'use strict';
 let headline;

 function prepare(question, head, visual, camera) {
  if (!headline) {
   const style = document.createElement('style');
   style.textContent = '#palco .autoshorts-opening-preview[hidden]{display:none}';
   document.head.appendChild(style);
   headline = document.createElement('div');
   headline.id = 'autoshorts-opening-question';
   K.palco.appendChild(headline);
  }
  headline.hidden = true;
  headline.textContent = question;
  const fontSize = question.length <= 48 ? 72 : question.length <= 70 ? 62 : 54;
  headline.style.cssText = 'position:absolute;left:7%;right:12%;top:8%;z-index:4;'
   + 'padding:24px 36px;background:#102338f2;border-bottom:6px solid #e5b455;border-radius:28px;'
   + 'color:#fff8e7;text-align:center;text-wrap:balance;overflow-wrap:anywhere;'
   + 'font:800 ' + fontSize + "px/1.09 Montserrat,'Arial Black',sans-serif;pointer-events:none";
  const portrait = head.clone();
  portrait.min.y -= (head.max.y - head.min.y) * .45;
  return visual.planPose(camera, [portrait], {
   direction: [.03, .02, 1], rect: [.47, .27, .96, .63], fov: 37, maxDistance: 250,
  });
 }

 function apply(time, hook, cover) {
  const end = hook ? Math.min(3.35, hook.start) : 0;
  const visible = !cover && time < end;
  headline.hidden = !visible;
  if (visible) headline.style.opacity = String(Math.min(1, (end - time) / .35));
 }

 window.AutoShortsFirstFrameV1 = { prepare, apply };
})();
