/* Illustrations v1: small 2D sticker cards that show what the narration talks about, in the empty floor
   band just below the captions (y 1475-1665 of 1080x1920): the captions sit around y 1350-1440; the cards
   keep off the Shorts buttons on the right edge and end above the project's bottom limit (1770).
   - The victim: the everyday thing every failure hits (a cup of coffee) sits on the left from the first
     failure; each failure stains it a bit more and shakes it, and in the ending it comes back clean, with
     a green check.
   - Before and now: during the hook, the old way (a bucket, hours) next to the machine's way (seconds).
   - Comparisons: when a fix says "como o cesto da lavadora", the washer card pops up on the right.
   - Products: in the ending, what comes out of the machine (skim milk, cream).
   Timing follows the narration (K.tl): each phrase is one shot, by its "plano". */
;(function () {
 'use strict';
 const CFG = __LIBRARY_ILLUSTRATIONS__;
 if (typeof K === 'undefined' || !window.CENA || !CFG) return;
 const O = 'stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
 const ICONS = {
  xicara: `<ellipse cx="60" cy="98" rx="44" ry="9" fill="#e9eef2" ${O}/><path d="M24 46h62l-6 42a10 10 0 0 1-10 8H40a10 10 0 0 1-10-8z" fill="#fff" ${O}/><path d="M86 54c14 0 16 20 0 22" fill="none" ${O}/><ellipse cx="55" cy="46" rx="31" ry="7" fill="#7a4a2a" ${O}/><path d="M44 30c-4-6 4-10 0-16M60 30c-4-6 4-10 0-16" fill="none" stroke="#b8c2cc" stroke-width="4" stroke-linecap="round"/>`,
  copo: `<path d="M30 22h60l-8 80H38z" fill="#dff3ff" ${O}/><path d="M33 46h54l-6 54H39z" fill="#8fd3ff"/><path d="M30 22h60l-8 80H38z" fill="none" ${O}/>`,
  caixa_leite: `<path d="M34 40l10-22h32l10 22v66H34z" fill="#fff" ${O}/><path d="M34 40h52" fill="none" ${O}/><rect x="34" y="58" width="52" height="30" fill="#3a8edb"/><path d="M34 40l10-22h32l10 22v66H34z" fill="none" ${O}/><path d="M46 74c6-8 12 8 18 0s10 6 12 2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  pote_creme: `<rect x="28" y="24" width="64" height="18" rx="6" fill="#e2574c" ${O}/><path d="M30 42h60v52a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10z" fill="#fff6dc" ${O}/><path d="M38 62c8-8 14 6 22-2s14 4 22-2" fill="none" stroke="#e8c770" stroke-width="5" stroke-linecap="round"/>`,
  garrafa: `<path d="M50 14h20v20l10 14v58a6 6 0 0 1-6 6H46a6 6 0 0 1-6-6V48l10-14z" fill="#7ccf8a" ${O}/><rect x="40" y="62" width="40" height="26" fill="#fff" ${O}/>`,
  balde: `<path d="M24 40h72l-10 66H34z" fill="#b9c4cc" ${O}/><ellipse cx="60" cy="40" rx="36" ry="9" fill="#fffdf4" ${O}/><path d="M28 40c0-34 64-34 64 0" fill="none" ${O}/>`,
  jarra: `<path d="M38 20h40l-4 10 8 70a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8l8-70z" fill="#eaf6ff" ${O}/><path d="M82 40c18 2 16 30 -2 32" fill="none" ${O}/><path d="M38 20l-12-4" fill="none" ${O}/><path d="M40 52h38l5 46a6 6 0 0 1-6 6H43a6 6 0 0 1-6-6z" fill="#fff"/>`,
  panela: `<path d="M22 48h76v40a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14z" fill="#9aa7b2" ${O}/><path d="M22 58H8M98 58h14" fill="none" ${O}/><rect x="20" y="40" width="80" height="10" rx="5" fill="#c4ced6" ${O}/><circle cx="60" cy="34" r="6" fill="#c4ced6" ${O}/>`,
  prato: `<ellipse cx="60" cy="74" rx="50" ry="22" fill="#fff" ${O}/><ellipse cx="60" cy="72" rx="32" ry="12" fill="#f2f2f2" ${O}/><path d="M44 66c6-14 26-14 32 0z" fill="#f0a64a" ${O}/>`,
  relogio: `<circle cx="60" cy="62" r="44" fill="#fff" ${O}/><path d="M60 62V34M60 62l20 12" fill="none" ${O}/><circle cx="60" cy="62" r="4" fill="#1b1b1b"/><path d="M60 22v6M60 96v6M20 62h6M94 62h6" fill="none" ${O}/>`,
  cronometro: `<rect x="52" y="10" width="16" height="10" rx="3" fill="#e2574c" ${O}/><circle cx="60" cy="66" r="40" fill="#fff" ${O}/><path d="M60 66 82 48" fill="none" stroke="#e2574c" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="66" r="5" fill="#1b1b1b"/><path d="M90 30l8-8" fill="none" ${O}/>`,
  lavadora: `<rect x="20" y="12" width="80" height="96" rx="10" fill="#f4f7fa" ${O}/><path d="M20 32h80" fill="none" ${O}/><circle cx="60" cy="70" r="26" fill="#8fd3ff" ${O}/><path d="M44 72c8-8 16 8 32-2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="34" cy="22" r="4" fill="#1b1b1b"/><circle cx="48" cy="22" r="4" fill="#1b1b1b"/>`,
  camisa: `<path d="M42 16 24 26 12 48l18 8 6-10v58h48V46l6 10 18-8-12-22-18-10c-2 10-30 10-36 0z" fill="#5aa9e6" ${O}/>`,
  lampada: `<path d="M60 14a34 34 0 0 0-20 62c4 4 6 8 6 14h28c0-6 2-10 6-14a34 34 0 0 0-20-62z" fill="#ffe066" ${O}/><rect x="46" y="90" width="28" height="16" rx="4" fill="#b9c4cc" ${O}/>`,
  carro: `<path d="M14 80V64l14-4 12-20h40l14 20 12 4v16z" fill="#e2574c" ${O}/><path d="M44 44h32l8 16H36z" fill="#dff3ff" ${O}/><circle cx="36" cy="82" r="12" fill="#3b3f45" ${O}/><circle cx="86" cy="82" r="12" fill="#3b3f45" ${O}/>`,
  casa: `<path d="M18 58 60 22l42 36" fill="none" ${O}/><path d="M28 52v52h64V52" fill="#ffd8a8" ${O}/><rect x="50" y="72" width="20" height="32" fill="#a0673e" ${O}/><path d="M14 60 60 20l46 40" fill="none" stroke="#e2574c" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
  gelo: `<path d="M30 40 60 26l30 14v40L60 96 30 80z" fill="#cfefff" ${O}/><path d="M30 40l30 14 30-14M60 54v42" fill="none" ${O}/>`,
  fogo: `<path d="M60 12c20 24 36 36 36 62a36 36 0 0 1-72 0c0-14 8-24 14-30 0 12 6 18 12 20-4-18 2-34 10-52z" fill="#ff8a1f" ${O}/><path d="M60 64c10 10 16 16 16 26a16 16 0 0 1-32 0c0-8 6-14 16-26z" fill="#ffd23f"/>`,
  gota: `<path d="M60 14c18 26 34 44 34 62a34 34 0 0 1-68 0c0-18 16-36 34-62z" fill="#6cc4ff" ${O}/><path d="M44 80c0 8 6 14 14 14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  bolo: `<path d="M20 60 96 40v58H20z" fill="#ffe2b0" ${O}/><path d="M20 60 96 40v16L20 76z" fill="#f28db2" ${O}/><circle cx="76" cy="32" r="8" fill="#e2574c" ${O}/>`,
 };
 const STAIN = {gordura: '#f2d77e', agua: '#5fb8f5', sujeira: '#7a5a3a', fumaca: '#8a8f96', queimado: '#3b2a1e',
  fogo: '#ff7a1a', gelo: '#bfe9ff'};
 const svg = (body, extra = '') => `<svg viewBox="0 0 120 120" width="136" height="136">${body}${extra}</svg>`;
 const css = document.createElement('style');
 css.textContent = '.ilus{position:absolute;top:1475px;width:196px;display:none;z-index:14;text-align:center;'
  + 'transform-origin:50% 100%}'
  + '.ilus .ilus-card{background:#fff;border:6px solid #111;border-radius:30px;padding:10px 8px 8px;'
  + 'box-shadow:0 10px 0 rgba(0,0,0,.25)}'
  + '.ilus .ilus-texto{display:block;margin-top:4px;font:900 23px/1.05 Montserrat,"Arial Black",sans-serif;'
  + 'color:#1b1b1b;text-transform:uppercase;white-space:nowrap;overflow:hidden}'
  + '.ilus .ilus-ok{position:absolute;right:-14px;top:-14px;width:70px;height:70px;border-radius:50%;'
  + 'background:#3ad46b;border:6px solid #111;color:#fff;font:900 44px/58px Montserrat,sans-serif}'
  + '.ilus-seta{position:absolute;top:1535px;left:465px;width:80px;display:none;z-index:14;'
  + 'font:900 80px/1 Montserrat,sans-serif;color:#fff;-webkit-text-stroke:12px #111;paint-order:stroke fill;text-align:center}';
 document.head.appendChild(css);
 function card(left, right) {
  const el = document.createElement('div');
  el.className = 'ilus';
  if (left != null) el.style.left = left + 'px';
  if (right != null) el.style.right = right + 'px';
  el.innerHTML = '<div class="ilus-card"><div class="ilus-arte"></div><span class="ilus-texto"></span></div>';
  K.palco.appendChild(el);
  return {el, art: el.querySelector('.ilus-arte'), label: el.querySelector('.ilus-texto'), key: null, since: null};
 }
 const slots = {};
 let arrow = null;
 function ensure() {
  if (slots.victim) return;
  slots.victim = card(56, null);
  slots.right = card(null, 150);
  slots.before = card(258, null);
  slots.now = card(566, null);
  slots.prodA = card(400, null);
  slots.prodB = card(630, null);
  arrow = document.createElement('div');
  arrow.className = 'ilus-seta';
  arrow.textContent = '→';
  K.palco.appendChild(arrow);
 }
 function stains(level, kind) {
  if (!level) return '';
  const c = STAIN[kind] || STAIN.sujeira;
  const blobs = [
   `<path d="M78 18c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="${c}" ${O}/>`,
   `<ellipse cx="48" cy="72" rx="12" ry="7" fill="${c}" opacity=".9"/><circle cx="70" cy="80" r="5" fill="${c}"/>`,
   `<path d="M26 60c10-8 22 6 34-2s20 4 30-2v14c-12 8-22-4-32 2s-22-4-32 2z" fill="${c}" opacity=".95"/>`,
   `<ellipse cx="60" cy="108" rx="52" ry="9" fill="${c}" ${O}/><path d="M92 50c6 10 4 30-4 50" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`,
  ];
  return blobs.slice(0, Math.min(level, blobs.length)).join('');
 }
 function show(slot, key, html, text, t) {
  if (slot.key !== key) {
   slot.key = key;
   slot.since = t;
   slot.art.innerHTML = html;
   slot.label.textContent = text || '';
   slot.label.style.display = text ? 'block' : 'none';
  }
  const d = t - slot.since;
  const pop = d < 0.3 ? 0.6 + 0.4 * K.saiVolta(K.clamp(d / 0.3)) : 1;
  slot.el.style.display = 'block';
  return pop;
 }
 function hide(slot) { if (slot) { slot.el.style.display = 'none'; slot.key = null; } }
 function hideAll() { Object.values(slots).forEach(hide); if (arrow) arrow.style.display = 'none'; }
 const part = (f, a, b) => f.inicio + a * (f.fim - f.inicio);
 function wordTime(f, words, fallback) {
  for (const w of f.palavras || []) if (words.includes(String(w.texto).toLowerCase())) return w.inicio;
  return part(f, fallback);
 }

 const frame = CENA.cena;
 CENA.cena = function (tc, t, cover) {
  const result = frame.apply(this, arguments);
  ensure();
  const frases = K.tl?.frases || [];
  const time = K.t ?? t;
  const i = frases.findIndex((f, n) => time >= f.inicio && time < (frases[n + 1]?.inicio ?? K.tl.total));
  if (cover || i < 0) { hideAll(); return result; }
  const f = frases[i], shot = f.plano;
  const fails = frases.map((x, n) => ({x, n})).filter(({x}) => String(x.plano).startsWith('falha_'));
  // Victim: from the first failure until the call to follow; one stain per failure, clean in the ending.
  const v = CFG.vitima;
  if (v && fails.length && i >= fails[0].n && shot !== 'cta') {
   const ending = shot === 'fecho';
   let level = 0, last = null;
   for (const {x} of fails) { const at = part(x, 0.55); if (time >= at) { level++; last = at; } }
   level = ending ? 0 : Math.min(level, 4);
   const pop = show(slots.victim, v.icone + ':' + level + ':' + ending,
    svg(ICONS[v.icone], stains(level, v.mancha)) + (ending ? '<div class="ilus-ok">✓</div>' : ''), v.texto, time);
   const shake = last != null && !ending && time - last < 0.45 ? Math.sin((time - last) * 60) * 10 * (1 - (time - last) / 0.45) : 0;
   const tilt = ending ? 0 : level >= 4 ? -6 : 0;
   slots.victim.el.style.transform = `translateX(${shake.toFixed(1)}px) rotate(${tilt}deg) scale(${pop.toFixed(3)})`;
  } else hide(slots.victim);
  // Before and now, in the hook.
  if (shot === 'gancho' && CFG.antes && CFG.agora && time >= part(f, 0.4)) {
   const a = show(slots.before, 'antes', svg(ICONS[CFG.antes.icone]), CFG.antes.texto, time);
   slots.before.el.style.transform = `scale(${a.toFixed(3)})`;
   if (time >= part(f, 0.55)) {
    const b = show(slots.now, 'agora', svg(ICONS[CFG.agora.icone]), CFG.agora.texto, time);
    slots.now.el.style.transform = `scale(${b.toFixed(3)})`;
    arrow.style.display = 'block';
   } else { hide(slots.now); arrow.style.display = 'none'; }
  } else { hide(slots.before); hide(slots.now); arrow.style.display = 'none'; }
  // Comparison of the fix, from the word "como" on.
  const cmp = CFG.comparacoes?.[shot];
  if (cmp && time >= wordTime(f, ['como'], 0.4)) {
   const p = show(slots.right, 'cmp:' + shot, svg(ICONS[cmp.icone]), cmp.texto, time);
   slots.right.el.style.transform = `scale(${p.toFixed(3)})`;
  } else hide(slots.right);
  // What comes out, in the ending.
  const prods = shot === 'fecho' ? (CFG.produtos || []) : [];
  [slots.prodA, slots.prodB].forEach((slot, n) => {
   const item = prods[n];
   if (!item || time < part(f, 0.3 + 0.12 * n)) { hide(slot); return; }
   const p = show(slot, 'prod:' + n, svg(ICONS[item.icone]), item.texto, time);
   slot.el.style.transform = `scale(${p.toFixed(3)})`;
  });
  return result;
 };
})();
