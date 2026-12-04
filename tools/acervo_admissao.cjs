// Browser half of tools/acervo_admissao.py (read-only: never writes to the Máquina or to episodes).
//   node tools/acervo_admissao.cjs medir <bundle.js> <Namespace> <out.json>
//     Mounts the staged model as production does (K[NS].criar() from the bundle) and writes the world bounds of
//     each part in "partes", the keys of the staged object and the size of the whole model.
//   node tools/acervo_admissao.cjs amostrar <dir> <out.json> [--fotos]
//     <dir> holds cena.js (compiled by the real compiler), timeline.json and shots.json. Plays every shot like the
//     render (10 frames per second) up to 60% of it and measures its target: the share of sample points no other
//     opaque surface covers, the share of the target's box inside the frame and the frame area it takes.
const fs = require('node:fs'), path = require('node:path');
const machine = '/home/lpao/Desktop/maquina-preguica-3d';
const [mode, ...rest] = process.argv.slice(2);
const pagina = fs.readFileSync(path.join(machine, 'motor/render.js'), 'utf8').match(/const PAGINA = `([\s\S]*?)`;/)[1];
const list = (d) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => path.join(d, f)) : [];
const extras = [...list(path.join(machine, 'motor/modelos')), ...['bichos.js', 'cenarios.js'].map(f => path.join(machine, 'motor', f)).filter(fs.existsSync),
  ...list(path.join(machine, 'canal/pecas'))];

async function page(browser, scripts) {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } }), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.setContent(pagina, { waitUntil: 'networkidle' });
  await p.evaluate(() => { window.LOGO = ''; });
  for (const s of [path.join(machine, 'node_modules/three/build/three.min.js'), path.join(machine, 'motor/kit.js'), ...scripts]) await p.addScriptTag({ path: s });
  return { p, errors };
}

async function medir(browser, [bundle, ns, out]) {
  const { p, errors } = await page(browser, [path.resolve(bundle)]);
  const r = await p.evaluate((ns) => {
    const T = THREE; K.init();
    const m = K[ns].criar(); m.g.updateWorldMatrix(true, true);
    const box = (o) => { const b = new T.Box3(); o.traverseVisible(n => { if (n.isMesh || n.isPoints || n.isLine) b.expandByObject(n); }); return b; };
    const partes = {};
    for (const [id, o] of Object.entries(m.partes || {})) {
      if (!o?.isObject3D) continue;
      const b = box(o); let meshes = 0; o.traverseVisible(n => { if (n.isMesh) meshes++; });
      partes[id] = b.isEmpty() ? null : { min: b.min.toArray(), max: b.max.toArray(), meshes };
    }
    const all = box(m.g);
    return { keys: Object.keys(m), partes, whole: { min: all.min.toArray(), max: all.max.toArray() } };
  }, ns);
  if (errors.length) throw Error(errors.join(' | '));
  fs.writeFileSync(out, JSON.stringify(r, null, 1));
}

async function amostrar(browser, [dir, out]) {
  const { p, errors } = await page(browser, [...extras, path.join(dir, 'cena.js')]);
  const tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  const shots = JSON.parse(fs.readFileSync(path.join(dir, 'shots.json'), 'utf8'));
  await p.evaluate((tl) => { K.init(); K.preparar(tl); CENA.montar(tl); }, tl);
  const result = [];
  let last = 0;
  for (const [i, f] of tl.frases.entries()) {
    const t = f.inicio + (f.fim - f.inicio) * .6, shot = shots[i];
    await p.evaluate(([a, b]) => { for (let x = a; x < b; x += .1) K.quadro(x); K.quadro(b); }, [last, t]); last = t;
    if (!['detalhe', 'conjunto'].includes(shot.camera)) continue;
    const m = await p.evaluate((alvo) => {
      const T = THREE, target = CENA.objetosNarrativos?.[alvo];
      if (!target?.isObject3D) return { erro: 'alvo ausente' };
      const opaque = (o) => [].concat(o.material).some(x => x && x.visible !== false && x.opacity >= .5);
      const own = []; target.traverseVisible(n => { if (n.isMesh) own.push(n); });
      const mine = new Set(own), all = []; K.scene.traverseVisible(n => { if (n.isMesh && !n.isInstancedMesh) all.push(n); });
      const eye = K.camera.position, ray = new T.Raycaster(), dir = new T.Vector3(), ndc = new T.Vector3(), v = new T.Vector3(), c = new T.Vector3(), b = new T.Box3();
      let pts = 0, inside = 0, open = 0;
      for (const mesh of own) {
        mesh.updateWorldMatrix(true, false); b.setFromObject(mesh); b.getCenter(c);
        const pos = mesh.geometry?.attributes?.position, list = [c.clone()];
        if (pos) { const step = Math.max(1, Math.floor(pos.count / 8)); for (let k = 0; k < pos.count && list.length < 9; k += step) list.push(v.fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld).lerp(c, .1).clone()); }
        for (const q of list) {
          pts++; ndc.copy(q).project(K.camera);
          if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || ndc.z > 1) continue;
          inside++; dir.copy(q).sub(eye); const reach = dir.length(); ray.set(eye, dir.normalize()); ray.far = reach;
          const hit = ray.intersectObjects(all, false).find(h => h.distance < reach - 1e-3 && !mine.has(h.object) && opaque(h.object));
          if (!hit) open++;
        }
      }
      const whole = new T.Box3().setFromObject(target), corners = [];
      for (const x of [whole.min.x, whole.max.x]) for (const y of [whole.min.y, whole.max.y]) for (const z of [whole.min.z, whole.max.z]) corners.push(new T.Vector3(x, y, z).project(K.camera));
      const clamp = (u) => Math.max(-1, Math.min(1, u));
      const x0 = clamp(Math.min(...corners.map(q => q.x))), x1 = clamp(Math.max(...corners.map(q => q.x)));
      const y0 = clamp(Math.min(...corners.map(q => q.y))), y1 = clamp(Math.max(...corners.map(q => q.y)));
      return { pontos: pts, no_quadro: pts ? +(inside / pts).toFixed(2) : 0, visivel: inside ? +(open / inside).toFixed(2) : 0,
        area: +(((x1 - x0) * (y1 - y0)) / 4).toFixed(3) };
    }, shot.target);
    result.push({ i: i + 1, camera: shot.camera, alvo: shot.target, ...m });
    if (rest.includes('--fotos')) await p.screenshot({ path: path.join(dir, `${String(i + 1).padStart(2, '0')}-${shot.camera}-${shot.target}.jpg`), type: 'jpeg', quality: 70, timeout: 120000 });
  }
  if (errors.length) throw Error(errors.slice(0, 3).join(' | '));
  fs.writeFileSync(out, JSON.stringify(result, null, 1));
}

(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    if (mode === 'medir') await medir(browser, rest);
    else if (mode === 'amostrar') await amostrar(browser, rest);
    else throw Error('modo: medir | amostrar');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
