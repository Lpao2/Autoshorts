// Local LAB-only FFmpeg override for v18f; no vendor files modified.
'use strict';
const mod = require('node:module');
const cp = require('node:child_process');
const path = require('node:path');
const wrapper = process.env.AUTOSHORTS_LAB_FFMPEG_WRAPPER;
if (!wrapper) throw new Error('AUTOSHORTS_LAB_FFMPEG_WRAPPER missing');
const prev = mod._load;
mod._load = function(request, parent, isMain) {
  if (request === 'ffmpeg-static') return wrapper;
  return prev.apply(this, arguments);
};
for (const name of ['spawn', 'execFile', 'spawnSync', 'execFileSync']) {
  const fn = cp[name];
  cp[name] = function(command, args, ...rest) {
    if (typeof command === 'string' && path.basename(command) === 'ffmpeg'
        && Array.isArray(args) && args.some(x => typeof x === 'string' && x.endsWith('/final.wav'))) {
      command = wrapper;
    }
    return fn.call(this, command, args, ...rest);
  };
}
