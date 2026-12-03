// How much of each shot's target the camera really sees, in a rendered library episode (read-only).
//   node tools/xray_probe.cjs <episode-dir> <out-dir> [--cena <other-cena.js>] [--fotos]
// Loads the episode the way motor/render.js does (same page, kit, engine extras, cena.js and timeline.json),
// plays every detalhe/conjunto shot from its start to 55% of it (10 frames per second) and casts rays from the
// camera to points spread over the target: "visivel" is the share of those points not covered by an opaque
// surface of the target's own model (faded covers count as open; scenery, kits and actors are left out). Writes <out-dir>/visibilidade.json, and one JPEG per shot with --fotos. Never writes to the episode.
const fs = require('node:fs'), path = require('node:path');
const machine = '/home/lpao/Desktop/maquina-preguica-3d';
const args = process.argv.slice(2);
const [dir, outDir] = args;
const opt = (n) => { const i = args.indexOf(n); return i > 0 ? args[i + 1] : undefined; };
if (!dir || !outDir) { console.error('uso: xray_probe.cjs <episode-dir> <out-dir> [--cena outra.js] [--fotos]'); process.exit(2); }
const cena = path.resolve(opt('--cena') || path.join(dir, 'cena.js'));
const tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
const roteiro = JSON.parse(fs.readFileSync(path.join(dir, 'roteiro.json'), 'utf8'));
tl.roteiro = tl.roteiro || roteiro;
// Camera and target of each shot come from the compiled plan (roteiro.json only has the shot id).
const shots = JSON.parse(fs.readFileSync(path.join(dir, 'testes/library-build.json'), 'utf8')).plan.shots;
const render = fs.readFileSync(path.join(machine, 'motor/render.js'), 'utf8');
const pagina = render.match(/const PAGINA = `([\s\S]*?)`;/)[1];
const extras = () => {
  const list = (d) => fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => path.join(d, f)) : [];
  return [...list(path.join(machine, 'motor/modelos')), ...['bichos.js', 'cenarios.js'].map(f => path.join(machine, 'motor', f)).filter(fs.existsSync),
    ...list(path.join(machine, 'canal/pecas'))];
};
fs.mkdirSync(outDir, { recursive: true });

(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent(pagina, { waitUntil: 'networkidle' });
    await page.evaluate(() => { window.LOGO = ''; });
    for (const s of [path.join(machine, 'node_modules/three/build/three.min.js'), path.join(machine, 'motor/kit.js'), ...extras(), cena])
      await page.addScriptTag({ path: s });
    await page.evaluate((tl) => { K.init(); K.preparar(tl); CENA.montar(tl); }, tl);
    const result = [];
    for (const [i, f] of tl.frases.entries()) {
      const r = { ...(shots[i] || {}), plano: shots[i]?.camera };
      const alvo = r.target;
      if (!['detalhe', 'conjunto'].includes(r.plano) || !alvo) continue;
      const fim = tl.frases[i + 1]?.inicio ?? tl.total, t = f.inicio + (fim - f.inicio) * .55;
      // Walk the shot from its start like the render does (10 frames per second), so fades have time to happen.
      await page.evaluate(([a, b]) => { for (let x = a; x < b; x += .1) K.quadro(x); K.quadro(b); }, [f.inicio, t]);
      const m = await page.evaluate((alvo) => {
        const T = THREE, target = CENA.objetosNarrativos?.[alvo];
        if (!target?.isObject3D) return { erro: 'alvo ausente' };
        const opaque = (o) => { const ms = [].concat(o.material); return ms.some(x => x && x.visible !== false && x.opacity >= .5); };
        const own = []; target.traverseVisible(n => { if (n.isMesh) own.push(n); });
        // Only the machine's own surfaces count as covers (what the x-ray may fade): scenery, kits and actors don't.
        const actors = Object.values(CENA.atoresNarrativos || {});
        let model = target; while (model.parent && model.parent !== K.scene) model = model.parent;
        const outside = (n) => { for (let p = n; p; p = p.parent) if (actors.includes(p)) return true; return false; };
        const mine = new Set(own), all = []; model.traverseVisible(n => { if (n.isMesh && !n.isInstancedMesh && !outside(n)) all.push(n); });
        const eye = K.camera.position, ray = new T.Raycaster(), dir = new T.Vector3(), ndc = new T.Vector3(), v = new T.Vector3(), c = new T.Vector3(), b = new T.Box3();
        let seen = 0, open = 0; const covers = new Map();
        for (const mesh of own) {
          mesh.updateWorldMatrix(true, false); b.setFromObject(mesh); b.getCenter(c);
          const pos = mesh.geometry?.attributes?.position, pts = [c.clone()];
          if (pos) { const step = Math.max(1, Math.floor(pos.count / 8)); for (let k = 0; k < pos.count && pts.length < 9; k += step) pts.push(v.fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld).lerp(c, .1).clone()); }
          for (const p of pts) {
            ndc.copy(p).project(K.camera); if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || ndc.z > 1) continue;
            seen++; dir.copy(p).sub(eye); const reach = dir.length(); ray.set(eye, dir.normalize()); ray.far = reach;
            const hit = ray.intersectObjects(all, false).find(h => h.distance < reach - 1e-3 && !mine.has(h.object) && opaque(h.object));
            if (!hit) open++; else { const n = hit.object.name || hit.object.parent?.name || 'malha'; covers.set(n, (covers.get(n) || 0) + 1); }
          }
        }
        return { pontos: seen, visivel: seen ? +(open / seen).toFixed(2) : null, cobre: [...covers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n),
          xray: window.AUTOSHORTS_XRAY_FRAME || null };
      }, alvo);
      result.push({ i: i + 1, id: r.id || tl.frases[i].id, plano: r.plano, alvo, t: +t.toFixed(2), ...m });
      if (args.includes('--fotos')) await page.screenshot({ path: path.join(outDir, `${String(i + 1).padStart(2, '0')}-${alvo}.jpg`), type: 'jpeg', quality: 80, timeout: 120000 });
    }
    fs.writeFileSync(path.join(outDir, 'visibilidade.json'), JSON.stringify(result, null, 1));
    for (const r of result) console.log(String(r.i).padStart(2), r.plano.padEnd(9), String(r.alvo).padEnd(20), 'visível', r.visivel, r.cobre?.length ? 'coberto por ' + r.cobre.join(', ') : '');
    if (errors.length) console.error('erros na página:', errors.slice(0, 3).join(' | '));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
