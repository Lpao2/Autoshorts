/* Captions v1: two or three words at a time instead of a single word, so the sentence reads;
   the word being spoken turns yellow and pops, the rest of its group stays white. Groups break
   at punctuation and never exceed one line. Same element and timing as the Máquina's caption
   (K.legenda, K.tl), so the rewind overlay that hides it keeps working. */
;(function () {
 'use strict';
 if (typeof K === 'undefined' || typeof K.mostrarLegenda !== 'function') return;
 const MAX_WORDS = 3, MAX_CHARS = 14;
 const cache = new WeakMap();
 const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

 function groups(phrase) {
  if (cache.has(phrase)) return cache.get(phrase);
  const out = [];
  let cur = [], chars = 0;
  const words = phrase.palavras || [];
  // Timeline words lose their punctuation; the phrase text has it, with the same whitespace tokens.
  const tokens = String(phrase.texto || '').match(/\S+/g) || [];
  const raw = i => tokens.length === words.length ? tokens[i] : words[i].texto;
  words.forEach((word, i) => {
   const size = String(word.texto).length;
   if (cur.length && (cur.length >= MAX_WORDS || chars + 1 + size > MAX_CHARS)) { out.push(cur); cur = []; chars = 0; }
   cur.push(word);
   chars += (chars ? 1 : 0) + size;
   if (/[.,!?;:…]["”')*]*$/.test(raw(i))) { out.push(cur); cur = []; chars = 0; }
  });
  if (cur.length) out.push(cur);
  cache.set(phrase, out);
  return out;
 }

 const style = document.createElement('style');
 style.textContent = '.legenda{font-size:86px;line-height:1.08;-webkit-text-stroke-width:14px;padding:0 60px}' +
  '.legenda span{margin:0 .14em}';
 document.head.appendChild(style);

 K.mostrarLegenda = function (tl, t) {
  let phrase = null, current = null;
  for (const f of tl.frases) {
   if (t < f.inicio || t > f.fim + 0.12) continue;
   for (const w of f.palavras) if (t >= w.inicio) { current = w; phrase = f; }
  }
  if (!current) { K.legenda.innerHTML = ''; return; }
  const group = groups(phrase).find(g => g.includes(current)) || [current];
  const pop = 0.86 + 0.14 * K.saiVolta(K.clamp((t - current.inicio) / 0.09));
  K.legenda.innerHTML = group.map(w => w === current
   ? `<span class="chave" style="transform:scale(${pop.toFixed(3)})">${esc(w.texto)}</span>`
   : `<span>${esc(w.texto)}</span>`).join(' ');
 };
})();
