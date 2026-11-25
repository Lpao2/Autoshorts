/* Screen-space callouts follow the projected part and the spoken cue. */
;(function () {
  'use strict';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const fade = value => {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const plaque = 'background:rgba(19,34,47,.94);color:#fff;border:2px solid #ffd36b;' +
    'border-radius:20px;padding:13px 20px;box-sizing:border-box;' +
    'font:800 32px/1.12 Montserrat,sans-serif;box-shadow:0 4px 12px #0006';

  function mount(K, steps=[]) {
    const layer = document.createElement('div');
    layer.dataset.autoshortsEditorial = '1';
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:8';
    const style = document.createElement('style');
    style.textContent = '.autoshorts-editorial-focus .etiqueta{display:none!important}' +
      '.autoshorts-editorial-rewind .legenda{visibility:hidden}' +
      '.autoshorts-editorial-rewind [data-autoshorts-rewind-picture]' +
      '{filter:grayscale(var(--autoshorts-rewind-strength,1))!important}';
    const annotation = document.createElement('div');
    annotation.style.cssText = 'position:absolute;inset:0;display:none';
    annotation.innerHTML = `
      <svg viewBox="0 0 1080 1920" style="position:absolute;inset:0;width:100%;height:100%">
        <circle fill="none" stroke="#ffd36b" stroke-width="3"/>
        <path fill="none" stroke="#13222f" stroke-width="19" stroke-linecap="round"/>
        <path fill="none" stroke="#ffd36b" stroke-width="10" stroke-linecap="round"/>
        <polygon fill="#ffd36b" stroke="#13222f" stroke-width="5" stroke-linejoin="round"/>
      </svg>`;
    const leaders = annotation.querySelectorAll('path');
    const head = annotation.querySelector('polygon'), pulse = annotation.querySelector('circle');
    const card = document.createElement('div');
    card.style.cssText = 'position:absolute;width:max-content;max-width:440px;overflow-wrap:anywhere;' + plaque;
    annotation.append(card);

    const rewind = document.createElement('div');
    rewind.dataset.autoshortsRewind = 'assembly';
    rewind.style.cssText = 'position:absolute;inset:0;display:none;overflow:hidden;background:' +
      'linear-gradient(180deg,#10101064,transparent 36%,transparent 72%,#1010107a),' +
      'repeating-linear-gradient(to bottom,transparent 0 7px,#10101050 7px 10px)';
    const tracking = document.createElement('div');
    tracking.style.cssText = 'position:absolute;top:0;left:0;right:0;height:164px;background:' +
      'linear-gradient(transparent,#e5e5e55c 43%,#1414146b 48% 60%,transparent)';
    const badge = document.createElement('div');
    badge.style.cssText = 'position:absolute;top:200px;left:50%;transform:translateX(-50%);' + plaque;
    badge.style.background = 'rgba(20,20,20,.90)';
    badge.style.borderColor = '#ddd';
    badge.textContent = '‹‹  VOLTANDO';
    rewind.append(tracking, badge);
    layer.append(annotation, rewind, style);
    const stageWindows = steps.map((shot, index) => ({
      start: shot.start,
      end: Math.min(shot.end-.12, shot.start+3.1, (shot.cues[0]?.inicio ?? Infinity)-.16),
      label: `${index ? 'MONTAGEM' : 'VAMOS MONTAR'} · ${index+1} DE ${steps.length}`,
    }));
    const stepBadge = steps.length ? document.createElement('div') : null;
    if (stepBadge) {
      stepBadge.dataset.autoshortsAssemblyStep = '1';
      stepBadge.style.cssText = 'position:absolute;top:200px;left:50%;transform:translateX(-50%);' +
        'display:none;white-space:nowrap;' + plaque;
      layer.append(stepBadge);
    }
    K.palco.querySelector('[data-autoshorts-editorial]')?.remove();
    K.palco.classList.remove('autoshorts-editorial-focus', 'autoshorts-editorial-rewind');
    K.palco.append(layer);

    const interval = window.AUTOSHORTS_RESULT_REWIND;
    if (interval) {
      K.canvas.dataset.autoshortsRewindPicture = '1';
      const duration = interval.motionEnd - interval.start;
      const assemblySounds = window.AUTOSHORTS_ASSEMBLY_SOUND;
      if (Array.isArray(assemblySounds)) {
        assemblySounds.push({shot:'resultado', sound:'rebobina', at:interval.start, gain:.64, duration});
      } else {
        K.som('rebobina', interval.start, .64, duration);
      }
    }

    let label = '', width = 0, height = 0;
    function frame(time, cover) {
      annotation.style.display = 'none';
      const active = !cover && interval && time >= interval.start && time < interval.end;
      rewind.style.display = active ? 'block' : 'none';
      K.palco.classList.toggle('autoshorts-editorial-focus', Boolean(active));
      K.palco.classList.toggle('autoshorts-editorial-rewind', Boolean(active));
      if (active) {
        const elapsed = time - interval.start;
        const strength = String(fade(elapsed / .13) * fade((interval.end - time) / .21));
        const progress = elapsed / (interval.end - interval.start);
        rewind.style.opacity = strength;
        K.palco.style.setProperty('--autoshorts-rewind-strength', strength);
        tracking.style.transform = `translateY(${-164 + 2084 * progress}px)`;
      }
      if (stepBadge) {
        const stage = !cover && !active && stageWindows.find(s => time >= s.start && time < s.end);
        stepBadge.style.display = stage ? 'block' : 'none';
        if (stage) {
          stepBadge.textContent = stage.label;
          stepBadge.style.opacity = String(fade((time-stage.start)/.15) * fade((stage.end-time)/.19));
          K.palco.classList.add('autoshorts-editorial-focus');
        }
      }
      return Boolean(active);
    }

    function callout(point, cue, time, limit) {
      const start = cue.inicio - .16;
      const end = Math.min(limit, cue.inicio + 3.65,
        interval && cue.inicio < interval.start ? interval.start : Infinity);
      if (time <= start || time >= end ||
          !(point.z > -1 && point.z < 1 && Math.abs(point.x) < .85 && point.y > -.55 && point.y < .65)) {
        return false;
      }
      const content = cue.label.trim().toLocaleUpperCase('pt-BR');
      if (!content) return false;
      annotation.style.display = 'block';
      if (stepBadge) stepBadge.style.display = 'none';
      K.palco.classList.add('autoshorts-editorial-focus');
      if (content !== label) {
        label = content;
        card.textContent = label;
        width = card.offsetWidth;
        height = card.offsetHeight;
      }

      const x = (point.x + 1) * 540, y = (1 - point.y) * 960;
      const left = clamp(x - width / 2 - 115, 54, 1000 - width);
      const top = clamp(y - height - 120, 164, 1120);
      const tailX = left + width / 2, tailY = top + height;
      const dx = x - tailX, dy = y - tailY, length = Math.hypot(dx, dy);
      const ux = dx / length, uy = dy / length;
      const baseX = x - ux * 42, baseY = y - uy * 42;
      const d = `M ${tailX} ${tailY} C ${tailX} ${tailY + dy*.36} ` +
        `${x-ux*76} ${y-uy*76} ${baseX} ${baseY}`;
      for (const leader of leaders) leader.setAttribute('d', d);
      head.setAttribute('points', `${x},${y} ${baseX-uy*21},${baseY+ux*21} ${baseX+uy*21},${baseY-ux*21}`);
      pulse.setAttribute('cx', x);
      pulse.setAttribute('cy', y);
      const age = time - cue.inicio, ping = clamp(age / .54, 0, 1);
      pulse.setAttribute('r', 12 + 22 * fade(ping));
      pulse.setAttribute('opacity', age < 0 ? 0 : .58 * (1 - ping));
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
      annotation.style.opacity = String(fade((time - start) / .16) * fade((end - time) / .23));
      return true;
    }

    return {frame, callout};
  }

  window.AutoShortsEditorialOverlays = {mount};
})();
