// Render a standalone prototype model with the Máquina's own kit (sky, lights, tone), for review.
// Never touches episodes, voice or publishing.
//   node tools/prototype_preview.cjs <model.js> <Namespace> <out-dir> [--video] [--tipo maquina|pessoa|animal|fundo]
//        [--com <outro.js>:<Namespace>[:x,y,z[:escala[:rotacaoY]]]]   (repeatable; extra models placed in the scene)
// maquina/ator: writes <Namespace>-heroi.png, -frente.png and -corte.png (ator: -perfil.png), framed on the model.
// cenario: writes -plano.png (the production framing, vertical), -aberto.png and -alto.png.
// animal: -heroi.png, -lado.png and -frente.png (the model faces +x).
// --video adds <Namespace>-giro.mp4 (ator/animal: 10 s turning slowly through every action; maquina 6 s orbit;
// cenario 6 s push-in from the wide view to the production framing).
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process'), { once } = require('node:events');
const machine = '/home/lpao/Desktop/maquina-preguica-3d';
const args = process.argv.slice(2);
const [modelFile, ns, outDir] = args;
if (!modelFile || !ns || !outDir) { console.error('uso: prototype_preview.cjs <model.js> <Namespace> <out-dir> [--video] [--tipo maquina|pessoa|animal|fundo] [--com arq.js:NS[:x,y,z[:escala[:rotY]]]]'); process.exit(2); }
const opt = (name) => { const i = args.indexOf(name); return i > 0 ? args[i + 1] : undefined; };
const tipo = ({ pessoa: 'ator', fundo: 'cenario' })[opt('--tipo')] || opt('--tipo') || 'maquina'; // pessoa = ator, fundo = cenario
const extras = args.flatMap((a, i) => a === '--com' ? [args[i + 1]] : []).map((spec) => {
  const [file, extraNs, pos, escala, rot] = spec.split(':');
  return { file: path.resolve(file), ns: extraNs, posicao: pos ? pos.split(',').map(Number) : [0, 0, 0],
    escala: escala ? Number(escala) : 1, rotacaoY: rot ? Number(rot) : 0 };
});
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
    for (const file of new Set(extras.map(e => e.file))) if (file !== path.resolve(modelFile)) await page.addScriptTag({ path: file }); // cada arquivo uma vez
    await page.evaluate(([ns, tipo, extras]) => {
      const T = window.THREE;
      K.init();
      const model = window[ns].criar({ THREE: T });
      K.scene.add(model.g);
      const outros = extras.map((e) => {
        const m = window[e.ns].criar({ THREE: T, posicao: e.posicao, escala: e.escala, rotacaoY: e.rotacaoY });
        K.scene.add(m.g); return m;
      });
      if (tipo !== 'cenario') {
        const chao = new T.Mesh(new T.CircleGeometry(14, 48).rotateX(-Math.PI / 2),
          new T.MeshStandardMaterial({ color: 0xd8cdb8, roughness: .95 }));
        chao.receiveShadow = true; K.scene.add(chao);
      }
      model.g.updateWorldMatrix(true, true);
      const box = new T.Box3().setFromObject(model.g), c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
      const views = tipo === 'ator'
        ? { heroi: [.55, .18, 1], frente: [0, .08, 1], perfil: [1, .1, .05] }
        : tipo === 'animal' ? { heroi: [1, .35, .85], lado: [.08, .15, 1], frente: [1, .12, .02] }
        : { heroi: [.85, .5, 1.15], frente: [.05, .25, 1], corte: [.15, 1.1, .7] };
      // Cenário: câmeras fixas como as da produção (o palco fica na origem, a máquina no meio).
      const fixas = { plano: [[0, 2.6, 11], [0, 2.1, 0]], aberto: [[5, 5.5, 21], [0, 3.2, -3]], alto: [[-10, 12, 16], [0, 2, -4]] };
      window.PROTO = { model, outros, c, r: Math.max(s.x, s.y, s.z), h: s.y, views, fixas, tipo };
      window.CENA = {
        montar() {},
        cena(tc, t) {
          const P = window.PROTO;
          K.camera.fov = 38;
          if (P.tipo === 'cenario') {
            let [pos, alvo] = P.fixas[P.view || 'plano'];
            if (P.orbit) { // 6 s: do aberto até o plano de produção
              const u = Math.min(1, t / 5), e = u * u * (3 - 2 * u), [p0, a0] = P.fixas.aberto, [p1, a1] = P.fixas.plano;
              pos = p0.map((v, i) => v + (p1[i] - v) * e); alvo = a0.map((v, i) => v + (a1[i] - v) * e);
            }
            K.camera.position.set(...pos); K.camera.lookAt(...alvo);
          } else {
            const v = P.views[P.view || 'heroi'], vivo = P.tipo === 'ator' || P.tipo === 'animal', ang = P.orbit ? t * (vivo ? .22 : .35) - (vivo ? .6 : 0) : 0;
            const d = new T.Vector3(...v).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), ang);
            const half = Math.atan(Math.tan(19 * Math.PI / 180) * 1080 / 1920);
            const fit = P.tipo === 'ator' || P.tipo === 'animal' ? Math.max((P.h / 2) / Math.tan(19 * Math.PI / 180) * 1.25, (P.r / 2) / Math.tan(half) * 1.1)
              : (P.r / 2) / Math.tan(half) * 1.05;
            K.camera.position.copy(P.c).addScaledVector(d, fit);
            K.camera.lookAt(P.c);
          }
          K.camera.updateProjectionMatrix();
          P.model.atualizar(t);
          P.outros.forEach(o => o.atualizar(t));
        },
      };
      const tl = { total: 30, roteiro: {}, frases: [{ inicio: 0, fim: 30, plano: 'conjunto', texto: '', palavras: [], marcado: '' }] };
      K.preparar(tl); CENA.montar(tl);
    }, [ns, tipo, extras]);
    const shot = async (view, t, file) => {
      const data = await page.evaluate(([view, t]) => { PROTO.view = view; PROTO.orbit = false; K.quadro(t); return K.canvas.toDataURL('image/png'); }, [view, t]);
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    };
    const vistas = tipo === 'cenario' ? ['plano', 'aberto', 'alto'] : tipo === 'ator' ? ['heroi', 'frente', 'perfil']
      : tipo === 'animal' ? ['heroi', 'lado', 'frente'] : ['heroi', 'frente', 'corte'];
    const tempos = tipo === 'ator' ? [1.6, 4.0, 6.1] : tipo === 'animal' ? [2.6, 5.0, 7.9] : [2.2, 2.2, 2.2];
    const quadros = tipo === 'ator' || tipo === 'animal' ? 300 : 180;
    for (const [i, view] of vistas.entries()) await shot(view, tempos[i], path.join(outDir, `${ns}-${view}.png`));
    if (process.argv.includes('--video')) {
      const ffmpeg = require(path.join(machine, 'node_modules/ffmpeg-static'));
      const dest = path.join(outDir, `${ns}-giro.mp4`);
      const proc = cp.spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-i', '-',
        '-vf', 'scale=540:960', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', dest]);
      for (let f = 0; f < quadros; f++) {
        const data = await page.evaluate((t) => { PROTO.view = PROTO.tipo === 'cenario' ? 'plano' : 'heroi'; PROTO.orbit = true; K.quadro(t); return K.canvas.toDataURL('image/jpeg', .9); }, f / 30);
        if (!proc.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await once(proc.stdin, 'drain');
      }
      proc.stdin.end(); await once(proc, 'close');
    }
    if (errors.length) throw Error(errors.join('; '));
    console.log('ok', outDir);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
