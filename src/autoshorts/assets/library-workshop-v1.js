/* Workshop v1: the machine is assembled in a workshop and works in its real place.
   From the first failure to the end of the last fix the episode's scenery kit is hidden and a workshop
   from the acervo stands around the stage instead; outside that window (hook, turn, ending, call to action)
   the real place comes back. The cover keeps the real place. Runs after every other layer. */
;(function () {
 'use strict';
 const T = window.THREE;
 const CFG = __LIBRARY_WORKSHOP__;
 let kit = null, shop = null, win = null;

 function floorY() {
  const floor = K.scene.getObjectByName('expanded-physical-floor');
  if (!floor) return 0;
  const box = new T.Box3().setFromObject(floor);
  return box.isEmpty() ? 0 : box.max.y;
 }
 function scale() {
  const subject = CENA.scenerySubject;
  if (!subject?.isObject3D) return 1;
  const box = new T.Box3().setFromObject(subject);
  if (box.isEmpty()) return 1;
  const reach = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), Math.abs(box.min.z), Math.abs(box.max.z));
  return Math.min(1.3, Math.max(1, reach / 3));
 }

 const mount = CENA.montar;
 CENA.montar = function (timeline) {
  const result = mount.apply(this, arguments);
  try {
   const api = window[CFG.namespace];
   kit = K.scene.children.find(c => /^autoshorts-kit:/.test(c.name)) || null;
   const frases = timeline.frases, at = id => frases.findIndex(f => f.plano === id);
   const a = at(CFG.de), b = at(CFG.ate);
   if (kit && api && typeof api.criar === 'function' && a >= 0 && b >= a) {
    win = {start: frases[a].inicio, end: frases[b + 1]?.inicio ?? timeline.total};
    shop = api.criar({THREE: T, escala: scale(), posicao: [0, floorY(), 0]});
    const g = shop.g || shop.grupo;
    g.name = 'autoshorts-workshop:' + CFG.kit;
    g.visible = false;
    K.scene.add(g);
   }
   window.AUTOSHORTS_WORKSHOP = {kit: CFG.kit, ativo: !!(shop && win), janela: win && [+win.start.toFixed(2), +win.end.toFixed(2)]};
  } catch (error) {
   shop = null; win = null;
   try { console.warn('library-workshop-v1 desativado', error); } catch (_) {}
  }
  return result;
 };

 const frame = CENA.cena;
 CENA.cena = function (tc, t, cover) {
  const result = frame.apply(this, arguments);
  if (!shop || !win) return result;
  // The narration's real time decides the place, so a rewind never flips the set mid-shot.
  const real = K.t ?? t;
  const inside = !cover && real >= win.start && real < win.end;
  const g = shop.g || shop.grupo;
  g.visible = inside;
  kit.visible = !inside;
  if (inside) { try { shop.atualizar?.(tc); } catch (_) { /* a still workshop is still fine */ } }
  return result;
 };
})();
