/* Render a question cover from the same 3D scene and cast as the episode. */
;(function () {
 'use strict';

 const config = __QUESTION_COVER_CONFIG__;
 const T = window.THREE, mount = CENA.montar, frame = CENA.cena, legacyCover = CENA.capa;
 const width = 1080, height = 1920;
 let shots, poster;

 const CSS = `
   #palco.question-cover > .capa-titulo { display:none!important }
   .question-poster { position:absolute;inset:0;overflow:hidden;z-index:60;pointer-events:none;
                     font-family:Montserrat,'DejaVu Sans',sans-serif;color:white }
   .question-poster .cover-world { position:absolute;inset:0;width:100%;height:100%;
                                  filter:saturate(1.16) contrast(1.06) }
   .question-poster[data-layout="comparison"] .cover-world { filter:blur(8px) saturate(.88) }
   .question-poster .cover-shade { position:absolute;inset:0;
     background:linear-gradient(180deg,#0e213aa8 0%,#0e213a3d 29%,transparent 42% 61%,#0b1b2de0 86%,#0b1b2d 100%) }
   .question-poster .cover-heading { position:absolute;left:0;top:204px }
   .question-poster .cover-cast { position:absolute;left:25px;bottom:205px;width:475px;height:525px;
     filter:drop-shadow(5px 13px 12px #0b162ad0);
     mask-image:linear-gradient(#000 0% 72%,transparent 99%) }
   .question-poster .cover-brand { position:absolute;right:54px;bottom:240px;max-width:525px;
     display:flex;align-items:center;gap:17px;padding:12px 24px 12px 12px;box-sizing:border-box;
     border:2px solid #ffffff57;border-radius:60px;background:#132337ed;box-shadow:0 7px 25px #06101970 }
   .question-poster .cover-brand img { width:78px;height:78px;border-radius:50%;border:4px solid #ffe178;object-fit:cover }
   .question-poster .cover-brand strong { display:block;font-size:33px;font-weight:900;line-height:1.07 }
   .question-poster .cover-brand small { display:block;font-size:24px;color:#e1edfa;margin-top:4px }
   .question-poster .cover-compare { position:absolute;left:44px;right:44px;top:559px;height:645px;
     display:grid;grid-template-columns:1fr 1fr;gap:21px }
   .question-poster .cover-side { position:relative;overflow:hidden;border-radius:42px;
     border:5px solid #ffffffd9;box-shadow:0 9px 24px #09131e99;background:#284159 }
   .question-poster .cover-side canvas { width:100%;height:100%;filter:saturate(1.13) contrast(1.07) }
   .question-poster .cover-side-label { position:absolute;left:12px;right:12px;bottom:18px;text-align:center;
     border-radius:28px;background:#142235ed;padding:15px 5px;font-size:34px;font-weight:900 }
   .question-poster .cover-mark { position:absolute;left:50%;top:26px;transform:translateX(-50%);
     display:grid;place-items:center;width:106px;height:106px;border:7px solid #18212a;
     border-radius:100%;background:#fcfff9;color:#16843b;font:900 78px/1 'DejaVu Sans',sans-serif;
     box-shadow:0 5px 0 #16202bd6 }
   .question-poster .cover-mark.no { color:#ca262d }
 `;

 function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
 }

 function canvas(w, h, className) {
  const node = element('canvas', className);
  node.width = w;
  node.height = h;
  return node;
 }

 function questionHeadline() {
  const image = canvas(width, 360, 'cover-heading');
  const ctx = image.getContext('2d');
  const words = config.headline.toLocaleUpperCase('pt-BR').split(/\s+/).filter(Boolean);
  const rows = words.length <= 5 ? 2 : words.length <= 10 ? 3 : 4;
  let lines = [], size = 132;
  for (; size >= 44; size -= 4) {
   ctx.font = `900 ${size}px Montserrat, 'DejaVu Sans', sans-serif`;
   lines = [];
   let line = '';
   for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > 920) {
     lines.push(line);
     line = word;
    } else line = next;
   }
   lines.push(line);
   if (lines.length <= rows && lines.length * size <= 355 && lines.every(text => ctx.measureText(text).width <= 920)) break;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(10, size * .133);
  const step = size * .95;
  for (const [i, text] of lines.entries()) {
   const y = 180 - (lines.length - 1) * step / 2 + i * step;
   ctx.strokeStyle = '#0e1925';
   ctx.strokeText(text, width / 2, y + 8, 940);
   ctx.strokeText(text, width / 2, y, 940);
   ctx.fillStyle = i === lines.length - 1 ? '#ffe06b' : '#fffefa';
   ctx.fillText(text, width / 2, y, 940);
  }
  return image;
 }

 function drawShot(shot) {
  const time = shot.start + (shot.end - shot.start) * .66;
  CENA.cena(time, time, 'thumbnail');
 }

 function frameSubject(shotsToFit) {
  const world = CENA.objetosNarrativos;
  const targets = new Set(shotsToFit.map(s => world?.[s.target]).filter(node => node?.isObject3D));
  if (!targets.size) return;
  const bounds = new T.Box3();
  for (const target of targets) {
   const visible = window.AutoShortsVisualFocusV1?.bounds(target);
   if (visible) bounds.union(visible);
   else if (target.visible) bounds.union(new T.Box3().setFromObject(target));
  }
  if (bounds.isEmpty()) return;
  const direction = K.camera.getWorldDirection(new T.Vector3()).negate().toArray();
  const planned = K.camera.clone();
  try {
   K.direcaoVisualV1.fitCamera(planned, [bounds], {
    direction, rect: [.08, .30, .92, .67], fov: 39, minDistance: .25, maxDistance: 250,
   });
   K.camera.copy(planned);
  } catch (error) {
   console.warn('Capa usa a câmera do plano: ' + error.message);
  }
  CENA.environmentLayout?.frame(K.camera);
 }

 function capture(actor, crop = false) {
  const original = K.renderer.domElement;
  const image = crop ? canvas(485, 635, '') : canvas(width, height, 'cover-world');
  const hidden = actor?.g?.visible;
  if (actor?.g) actor.g.visible = false;
  try {
   K.render();
   const ctx = image.getContext('2d');
   if (crop) {
    const cropHeight = original.width * image.height / image.width;
    ctx.drawImage(original, 0, .49 * original.height - cropHeight / 2,
      original.width, cropHeight, 0, 0, image.width, image.height);
   } else ctx.drawImage(original, 0, 0, image.width, image.height);
  } finally {
   if (actor?.g) actor.g.visible = hidden;
  }
  return image;
 }

 function castPortrait(actor) {
  if (!actor?.g?.isObject3D) return null;
  actor.restaurarPose();
  actor.atuar(shots[0].gesture, .55, {duracao: 2.8, intensidade: .62});
  const figure = actor.g.clone();
  figure.position.set(0, 0, 0);
  figure.rotation.set(0, .16, 0);
  figure.visible = true;
  const stage = new T.Scene();
  stage.add(figure, new T.HemisphereLight(0xfff4dd, 0xb9d0e2, 1.85));
  const key = new T.DirectionalLight(0xffe5b8, 2.05);
  key.position.set(-3, 4, 6);
  stage.add(key);
  const fill = new T.DirectionalLight(0xc4eaff, 1.3);
  fill.position.set(4, 3, -4);
  stage.add(fill);
  const bounds = new T.Box3().setFromObject(figure, true);
  if (bounds.isEmpty()) return null;
  bounds.min.y += (bounds.max.y - bounds.min.y) * .42;
  const image = canvas(475, 525, '');
  const camera = new T.PerspectiveCamera(34, image.width / image.height, .025, 65);
  K.direcaoVisualV1.fitCamera(camera, [bounds], {
   direction: [0, .015, 1], rect: [.09, .06, .91, .94], fov: 34, minDistance: .17, maxDistance: 65,
  });
  const renderer = new T.WebGLRenderer({alpha: true, antialias: true, preserveDrawingBuffer: true});
  try {
   renderer.setSize(image.width, image.height, false);
   renderer.outputColorSpace = K.renderer.outputColorSpace;
   renderer.toneMapping = K.renderer.toneMapping;
   renderer.toneMappingExposure = .95;
   renderer.setClearColor(0, 0);
   renderer.render(stage, camera);
   image.getContext('2d').drawImage(renderer.domElement, 0, 0);
  } finally {
   renderer.dispose();
   renderer.forceContextLoss();
  }
  return cropPortrait(image);
 }

 function cropPortrait(source) {
  const {width: w, height: h} = source;
  const pixels = source.getContext('2d').getImageData(0, 0, w, h).data;
  let left = w, right = 0, top = h, bottom = 0;
  for (let y = 0; y < h; y++) {
   for (let x = 0; x < w; x++) {
    if (pixels[(y * w + x) * 4 + 3] < 24) continue;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
   }
  }
  if (right <= left || bottom <= top) return null;
  const cropWidth = right - left + 1;
  const cropHeight = Math.ceil((bottom - top + 1) * .72);
  const figure = canvas(w, h, 'cover-cast');
  const scale = Math.min((w - 18) / cropWidth, (h - 16) / cropHeight);
  const imageWidth = cropWidth * scale;
  figure.getContext('2d').drawImage(source, left, top, cropWidth, cropHeight,
     (w - imageWidth) / 2, 10, imageWidth, cropHeight * scale);
  return figure;
 }

 function channelBadge() {
  const badge = element('div', 'cover-brand');
  const logo = element('img', '');
  logo.src = config.channel.logo || window.LOGO;
  const label = element('div', '');
  label.append(element('strong', '', config.channel.name), element('small', '', config.channel.handle));
  badge.append(logo, label);
  return badge;
 }

 function comparison(actor) {
  const phaseA = shots.find(s => s.action === 'demonstracao_a');
  const phaseB = shots.find(s => s.action === 'demonstracao_b');
  if (!config.comparison || !phaseA || !phaseB || phaseA.target !== phaseB.target) return null;
  drawShot(phaseA);
  frameSubject([phaseA]);
  const pose = K.camera.clone();
  const grid = element('div', 'cover-compare');
  for (const [i, shot] of [phaseA, phaseB].entries()) {
   drawShot(shot);
   K.camera.copy(pose);
   CENA.environmentLayout?.frame(K.camera);
   const side = element('div', 'cover-side');
   const label = config.comparison[i];
   side.append(capture(actor, true));
   if (label.style) side.append(element('div', 'cover-mark ' + label.style, label.style === 'yes' ? '✓' : '×'));
   side.append(element('div', 'cover-side-label', label.text));
   grid.append(side);
  }
  return grid;
 }

 function clearPoster() {
  poster?.remove();
  K.palco.classList.remove('question-cover');
 }

 CENA.montar = function (timeline) {
  const result = mount.apply(this, arguments);
  shots = config.shots.map((shot, i) => ({
   ...shot, start: i ? timeline.frases[i].inicio : 0,
   end: timeline.frases[i + 1]?.inicio ?? timeline.total,
  }));
  const style = element('style', '');
  style.textContent = CSS;
  document.head.append(style);
  return result;
 };

 CENA.cena = function (time, t, cover) {
  if (!cover) clearPoster();
  return frame.apply(this, arguments);
 };

 CENA.capa = function () {
  const mechanism = shots.filter(s => s.camera === 'detalhe' || s.camera === 'conjunto');
  const main = mechanism.find(s => s.camera === 'conjunto') ?? mechanism[0];
  if (!main) return legacyCover.apply(this, arguments);
  try {
   const actor = CENA.atoresNarrativos?.protagonista;
   let figure;
   try {
    figure = castPortrait(actor);
   } catch (error) {
    console.warn('Retrato da capa: ' + error.message);
   }
   drawShot(main);
   frameSubject(main.camera === 'conjunto' ? mechanism : [main]);
   const world = capture(actor);
   const pair = comparison(actor);
   clearPoster();
   poster = element('div', 'question-poster');
   poster.dataset.layout = pair ? 'comparison' : 'single';
   poster.append(world, element('div', 'cover-shade'), questionHeadline());
   if (pair) poster.append(pair);
   if (figure) poster.append(figure);
   poster.append(channelBadge());
   K.palco.classList.add('question-cover');
   K.palco.append(poster);
  } catch (error) {
   clearPoster();
   console.warn('Capa de pergunta: ' + error.message);
   return legacyCover.apply(this, arguments);
  }
 };
})();
