/* Illustrations v1: small 2D sticker cards that show what the narration talks about, in the empty floor
   band just below the captions (y 1475-1665 of 1080x1920): the captions sit around y 1350-1440; the cards
   keep off the Shorts buttons on the right edge and end above the project's bottom limit (1770).
   - The victim: the everyday thing every failure hits (a cup of coffee) sits on the left from the first
     failure; each failure stains it a bit more and shakes it, and in the ending it comes back clean, with
     a green check.
   - Before and now: during the hook, the old way (a bucket, hours) next to the machine's way (seconds).
   - Comparisons: when a fix says "como o cesto da lavadora", the washer card pops up on the right.
   - Products: in the ending, what comes out of the machine (skim milk, cream).
   - Application: where the machine works for real (the bus a fuel cell moves), on the left, in the hook and
     the ending, when the voice names it.
   Timing follows the narration (K.tl): each phrase is one shot, by its "plano". Each card stays at most HOLD
   seconds: a card that lingers past what the speech is saying gets in the way. */
;(function () {
 'use strict';
 const CFG = __LIBRARY_ILLUSTRATIONS__;
 if (typeof K === 'undefined' || !window.CENA || !CFG) return;
 const O = 'stroke="#1b1b1b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
 const ICONS = __LIBRARY_ICON_ART__;
 const OVERLAY = __LIBRARY_STAIN_ART__;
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
  slots.app = card(56, null);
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
  // The newer stains are drawings over the icon (a crack, mould); they get stronger with each failure.
  if (OVERLAY[kind]) return `<g opacity="${Math.min(1, 0.35 + 0.22 * level).toFixed(2)}">${OVERLAY[kind]}</g>`;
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
  for (const w of f.palavras || []) if (words.includes(bare(w.texto))) return w.inicio;
  return part(f, fallback);
 }
 const HOLD = 3.8;
 const bare = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
 const COMPARING = ['como', 'pense', 'imagine', 'feito', 'igual', 'parece', 'lembra'];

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
  // Victim: only in the failures whose speech names it (and in the ending, clean); one stain per failure.
  const v = CFG.vitima;
  const named = v && (v.cenas ? v.cenas.includes(shot) : String(shot).startsWith('falha_'));
  const VW = (v && v.palavras) || [];
  const from = wordTime(f, VW, 0.55) - 0.5;
  if (named && fails.length && i >= fails[0].n && time >= from && time < from + HOLD) {
   const ending = shot === 'fecho';
   let level = 0, last = null;
   for (const {x} of fails) { const at = wordTime(x, VW, 0.55); if (time >= at) { level++; last = at; } }
   level = ending ? 0 : Math.min(level, 4);
   const pop = show(slots.victim, v.icone + ':' + level + ':' + ending,
    svg(ICONS[v.icone], stains(level, v.mancha)) + (ending ? '<div class="ilus-ok">✓</div>' : ''), v.texto, time);
   const shake = last != null && !ending && time - last < 0.45 ? Math.sin((time - last) * 60) * 10 * (1 - (time - last) / 0.45) : 0;
   const tilt = ending ? 0 : level >= 4 ? -6 : 0;
   slots.victim.el.style.transform = `translateX(${shake.toFixed(1)}px) rotate(${tilt}deg) scale(${pop.toFixed(3)})`;
  } else hide(slots.victim);
  // Application, in the hook and in the ending (there only when the victim card is not on the left).
  const app = CFG.aplicacao;
  const said_app = app && (app.cenas || []).includes(shot) ? wordTime(f, app.palavras || [], 0.3) - 0.3 : null;
  if (said_app != null && slots.victim.key === null && time >= said_app && time < said_app + HOLD) {
   const p = show(slots.app, 'app:' + shot, svg(ICONS[app.icone]), app.texto, time);
   slots.app.el.style.transform = `scale(${p.toFixed(3)})`;
  } else hide(slots.app);
  // Before and now, in the hook.
  if (shot === 'gancho' && CFG.antes && CFG.agora && time >= part(f, 0.4) && time < part(f, 0.4) + HOLD) {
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
  const said = cmp ? wordTime(f, COMPARING, 0.4) : 0;
  if (cmp && time >= said && time < said + HOLD) {
   const p = show(slots.right, 'cmp:' + shot, svg(ICONS[cmp.icone]), cmp.texto, time);
   slots.right.el.style.transform = `scale(${p.toFixed(3)})`;
  } else hide(slots.right);
  // What comes out, in the ending.
  const prods = shot === 'fecho' ? (CFG.produtos || []) : [];
  [slots.prodA, slots.prodB].forEach((slot, n) => {
   const item = prods[n];
   if (!item || time < part(f, 0.3 + 0.12 * n) || time >= part(f, 0.3) + HOLD) { hide(slot); return; }
   const p = show(slot, 'prod:' + n, svg(ICONS[item.icone]), item.texto, time);
   slot.el.style.transform = `scale(${p.toFixed(3)})`;
  });
  return result;
 };
})();
