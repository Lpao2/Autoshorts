// Render a standalone prototype model with the Máquina's own kit (sky, lights, tone), for review.
// Never touches episodes, voice or publishing.
//   node tools/prototype_preview.cjs <model.js> <Namespace> <out-dir> [--video]
// Writes <out-dir>/<Namespace>-heroi.png, -frente.png, -corte.png (and -giro.mp4 with --video).
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), { once } = require('node:events');
const machine = '/home/lpao/Desktop/maquina-preguica-3d';
const [modelFile, ns, outDir] = process.argv.slice(2);
if (!modelFile || !ns || !outDir) { console.error('uso: prototype_preview.cjs <model.js> <Namespace> <out-dir> [--video]'); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const render = fs.readFileSync(path.join(machine, 'motor/render.js'), 'utf8');
    await page.setContent(render.match(/const PAGINA = `([\s\S]*?)`;/)[1]);
    for (const s of ['node_modules/three/build/three.min.js', 'motor/kit.js']) await page.addScriptTag({ path: path.join(machine, s) });
    await page.addScriptTag({ path: path.resolve(modelFile) });
    await page.evaluate((ns) => {
      const T = window.THREE;
      K.init();
      const model = window[ns].criar({ THREE: T });
      K.scene.add(model.g);
      const chao = new T.Mesh(new T.CircleGeometry(14, 48).rotateX(-Math.PI / 2),
        new T.MeshStandardMaterial({ color: 0xd8cdb8, roughness: .95 }));
      chao.receiveShadow = true; K.scene.add(chao);
      model.g.updateWorldMatrix(true, true);
      const box = new T.Box3().setFromObject(model.g), c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
      const views = {
        heroi: [.85, .5, 1.15], frente: [.05, .25, 1], corte: [.15, 1.1, .7],
      };
      window.PROTO = { model, c, r: Math.max(s.x, s.y, s.z), views };
      window.CENA = {
        montar() {},
        cena(tc, t) {
          const P = window.PROTO, v = P.views[P.view || 'heroi'], ang = P.orbit ? t * .35 : 0;
          const d = new T.Vector3(...v).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), ang);
          K.camera.fov = 38; const half = Math.atan(Math.tan(19 * Math.PI / 180) * 1080 / 1920);
          K.camera.position.copy(P.c).addScaledVector(d, (P.r / 2) / Math.tan(half) * 1.05);
          K.camera.lookAt(P.c); K.camera.updateProjectionMatrix();
          P.model.atualizar(t);
        },
      };
      const tl = { total: 30, roteiro: {}, frases: [{ inicio: 0, fim: 30, plano: 'conjunto', texto: '', palavras: [], marcado: '' }] };
      K.preparar(tl); CENA.montar(tl);
    }, ns);
    const shot = async (view, t, file, orbit = false) => {
      const data = await page.evaluate(([view, t, orbit]) => { PROTO.view = view; PROTO.orbit = orbit; K.quadro(t); return K.canvas.toDataURL('image/png'); }, [view, t, orbit]);
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    };
    for (const view of ['heroi', 'frente', 'corte']) await shot(view, 2.2, path.join(outDir, `${ns}-${view}.png`));
    if (process.argv.includes('--video')) {
      const ffmpeg = require(path.join(machine, 'node_modules/ffmpeg-static'));
      const dest = path.join(outDir, `${ns}-giro.mp4`);
      const proc = cp.spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-i', '-',
        '-vf', 'scale=540:960', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', dest]);
      for (let f = 0; f < 180; f++) {
        const data = await page.evaluate((t) => { PROTO.view = 'heroi'; PROTO.orbit = true; K.quadro(t); return K.canvas.toDataURL('image/jpeg', .9); }, f / 30);
        if (!proc.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await once(proc.stdin, 'drain');
      }
      proc.stdin.end(); await once(proc, 'close');
    }
    if (errors.length) throw Error(errors.join('; '));
    console.log('ok', outDir);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
