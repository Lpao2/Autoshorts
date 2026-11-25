/* Run only vetted native controls at the shot boundaries selected by the plan. */
;(function () {
 'use strict';
 const cfg = __DEMONSTRATION_CONFIG__;
 const namespace = cfg.namespace.replace(/^K\./, '');
 const mount = CENA.montar;
 const draw = CENA.cena;
 let phaseWindows, state, label;
 CENA.montar = function (timeline) {
  const factory = K[namespace];
  phaseWindows = Object.entries(cfg.phases).map(([index, step]) => ({
   start: index === '0' ? 0 : timeline.frases[index].inicio,
   end: timeline.frases[Number(index) + 1]?.inicio ?? timeline.total,
   step,
  }));
  K[namespace] = {...factory, criar(...args) {
   const model = factory.criar.apply(this, args);
   const update = model.atualizar.bind(model);
   return {...model, atualizar(time) {
    const phase = phaseWindows.findLast(item => item.start <= time);
    const index = phase?.step ?? 0;
    const localTime = cfg.restartClock ? time - (phase?.start ?? 0) : time;
    state = update(localTime, cfg.states[index]);
    return state;
   }};
  }};
  try {
   const result = mount.apply(this, arguments);
   if (phaseWindows.length) {
    label?.remove();
    label = document.createElement('div');
    label.style.cssText = 'display:none;position:absolute;left:50%;top:425px;transform:translateX(-50%);z-index:8;padding:12px 28px;border-radius:22px;background:#142838;color:white;font:800 42px Montserrat,sans-serif;white-space:nowrap;pointer-events:none';
    K.palco.appendChild(label);
   }
   return result;
  } finally {
   K[namespace] = factory;
  }
 };
 const number = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2});
 CENA.cena = function (time, _, cover) {
  const result = draw.apply(this, arguments);
  if (!label) return result;
  const phase = !cover && phaseWindows.find(item => time >= item.start && time < item.end);
  label.style.display = phase ? 'block' : 'none';
  if (phase && cfg.check === 'shading') {
   label.textContent = 'Potência simulada: ' + Math.round(state.potencia) + ' W';
  } else if (phase && cfg.check === 'gears') {
   label.textContent = '1 pedalada → ' + number.format(state.relacao) + ' voltas na roda';
  }
  return result;
 };
})();
