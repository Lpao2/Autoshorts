// Reuse the native player and the exact episode timestamps. No synthesis or uploads.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const [machine, output, mode, ...ids] = process.argv.slice(2);
const examples = JSON.parse(fs.readFileSync(path.join(output, 'montagens.json')));
const native = file => path.join(machine, file);
const jsFiles = dir => fs.readdirSync(native(dir)).filter(file => file.endsWith('.js'))
  .sort().map(file => native(path.join(dir, file)));
const scripts = [
  native('node_modules/three/build/three.min.js'), native('motor/kit.js'),
  ...jsFiles('motor/modelos'), ...['motor/bichos.js', 'motor/cenarios.js'].map(native),
  ...jsFiles('canal/pecas'),
];
const source = fs.readFileSync(native('motor/render.js'), 'utf8');
const html = source.match(/const PAGINA = \x60([\s\S]*?)\x60;/)?.[1];
assert(html, 'Native player HTML unavailable');
const fps = 25;

async function loadEpisode(browser, row) {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 2 / 3,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && /THREE.WebGLProgram|shader/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  await page.route('**/*', route => route.abort());
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  for (const script of [...scripts, path.join(row.folder, 'cena.js')]) {
    await page.addScriptTag({ path: script });
  }
  const timeline = JSON.parse(fs.readFileSync(path.join(row.original, 'timeline.json')));
  const graphics = await page.evaluate(timeline => {
    K.init();
    K.preparar(timeline);
    CENA.montar(timeline);
    const gl = K.renderer.getContext();
    const renderer = gl.getExtension('WEBGL_debug_renderer_info');
    return gl.getParameter(renderer ? renderer.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  }, timeline);
  assert(/AMD|Radeon|Nvidia|Intel|Apple|Mali|Adreno/i.test(graphics)
    && !/SwiftShader|llvmpipe|softpipe|software/i.test(graphics), graphics);
  return { page, errors, graphics };
}

async function frameReport(page, time, includeGeometry) {
  return page.evaluate(({ time, includeGeometry }) => {
    K.quadro(time);
    const packBox = b => [b.min.toArray(), b.max.toArray()];
    const subject = CENA.scenerySubject;
    const scenery = window.AUTOSHORTS_SCENE_KIT;
    const exterior = window.AUTOSHORTS_EXTERIOR_V2;
    const movement = {};
    const root = scenery ? 'autoshorts-kit:' + scenery.id : 'autoshorts-room-exterior';
    K.scene.getObjectByName(root)?.traverse(object => {
      const id = object.userData.kitMotion;
      if (!id) return;
      const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
      movement[id] = {
        position: object.getWorldPosition(new THREE.Vector3()).toArray(),
        rotation: object.getWorldQuaternion(new THREE.Quaternion()).toArray(),
        screen: center.project(K.camera).toArray(),
      };
    });
    const report = {
      time, camera: [K.camera.position.toArray(), K.camera.quaternion.toArray(), K.camera.fov],
      shot: window.AUTOSHORTS_LIBRARY_DEBUG?.shot,
      subject: packBox(new THREE.Box3().setFromObject(subject)),
      model: window.AUTOSHORTS_LIBRARY_DEBUG?.outputs,
      scenery, exterior, movement,
    };
    if (includeGeometry) {
      report.floor = packBox(CENA.environmentLayout.stats.sourceFloor);
      report.roots = subject.children.filter(node => node.isGroup || node.isMesh).map(node => [
        node.name, node.children.length, packBox(new THREE.Box3().setFromObject(node)),
      ]);
    }
    return report;
  }, { time, includeGeometry });
}

async function renderClip(page, row) {
  const full = mode === 'full';
  const [start, end] = full
    ? [0, JSON.parse(fs.readFileSync(path.join(row.original, 'timeline.json'))).total]
    : row.trecho;
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'scene-kit-frames-'));
  const count = Math.round((end - start) * fps);
  const base = row.id + (full ? '-completo' : '');
  const destination = path.join(output, base + '.mp4');
  const partial = path.join(output, base + '.partial.mp4');
  try {
    for (let i = 0; i < count; i++) {
      await page.evaluate(time => K.quadro(time), start + i / fps);
      await page.screenshot({
        path: path.join(scratch, 'f' + String(i).padStart(5, '0') + '.jpg'), quality: 88,
      });
      if (full && (i + 1) % 300 === 0) {
        console.log(base, Math.floor((i + 1) * 100 / count) + '%');
      }
    }
    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(scratch, 'f%05d.jpg'),
      '-ss', String(start), '-i', path.join(row.original, 'narracao.wav'),
      '-map', '0:v:0', '-map', '1:a:0', '-t', String(count / fps),
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '19', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', partial,
    ], { stdio: 'inherit' });
    fs.renameSync(partial, destination);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
    fs.rmSync(partial, { force: true });
  }
  return destination;
}

(async () => {
  const { browser } = await require(native('motor/navegador.js')).abrir();
  try {
    for (const row of examples.filter(item => ids.includes(item.id))) {
      const { page, errors, graphics } = await loadEpisode(browser, row);
      try {
        const frames = [];
        for (const [i, time] of row.amostras.entries()) {
          frames.push(await frameReport(page, time, i === 0 && mode === 'probe'));
          if (mode !== 'probe') {
            await page.screenshot({ path: path.join(row.folder, 'quadro-' + i + '.jpg'), quality: 92 });
          }
        }
        if (mode !== 'probe') {
          if (row.kit) assert(frames[0].scenery?.id === row.kit, 'Kit did not mount');
          if (row.exterior) assert(frames[0].exterior?.profile === row.exterior, 'Exterior did not mount');
          const seek = await frameReport(page, row.amostras[0], false);
          assert.deepEqual(seek, frames[0], 'Revisiting the same frame changed the composition');
        }
        assert.equal(errors.length, 0, errors.join('\n'));
        fs.writeFileSync(path.join(row.folder, 'render.json'), JSON.stringify({ graphics, frames }, null, 2));
        console.log(row.id, graphics);
        if (mode === 'video' || mode === 'full') console.log(await renderClip(page, row));
        assert.equal(errors.length, 0, errors.join('\n'));
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
