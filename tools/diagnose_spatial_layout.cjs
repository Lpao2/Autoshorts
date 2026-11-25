// Dense check against the real renderer: no synthesis and no upload.
const fs = require('fs'), path = require('path');
const [machine, episode] = process.argv.slice(2);
(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const source = fs.readFileSync(path.join(machine, 'motor/render.js'), 'utf8');
    const html = source.match(/const PAGINA = `([\s\S]*?)`;/);
    if (!html) throw new Error('Renderer page contract changed');
    await page.setContent(html[1], { waitUntil: 'networkidle' });
    const logo = path.join(machine, 'canal/logo.png');
    if (fs.existsSync(logo)) await page.evaluate(value => { window.LOGO = value; }, 'data:image/png;base64,' + fs.readFileSync(logo).toString('base64'));
    const scripts = [path.join(machine, 'node_modules/three/build/three.min.js'), path.join(machine, 'motor/kit.js')];
    const models = path.join(machine, 'motor/modelos');
    if (fs.existsSync(models)) scripts.push(...fs.readdirSync(models).filter(f => f.endsWith('.js')).sort().map(f => path.join(models, f)));
    scripts.push(...['bichos.js', 'cenarios.js'].map(f => path.join(machine, 'motor', f)));
    const pieces = path.join(machine, 'canal/pecas');
    scripts.push(...fs.readdirSync(pieces).filter(f => f.endsWith('.js')).sort().map(f => path.join(pieces, f)));
    scripts.push(path.join(episode, 'cena.js'));
    for (const script of scripts) if (fs.existsSync(script)) await page.addScriptTag({ path: script });
    await page.evaluate(() => Promise.all([document.fonts.load('900 80px Montserrat'), document.fonts.load('800 80px Montserrat')]));
    const tl = JSON.parse(fs.readFileSync(path.join(episode, 'timeline.json')));
    await page.evaluate(() => {
      window.spatialProbe = {workshops: []};
      const original = K.MPOficinaV1;
      K.MPOficinaV1 = {...original, criar(options) {
        const instance = original.criar(options);
        window.spatialProbe.workshops.push(instance);
        return instance;
      }};
    });
    await page.evaluate(timeline => { K.init(); K.preparar(timeline); CENA.montar(timeline); }, tl);
    const samples=[];
    for (let i=0;i<tl.frases.length;i++) {
      const f=tl.frases[i], end=tl.frases[i+1]?.inicio??tl.total;
      for(const fraction of [.1,.3,.5,.7,.9]){
        const t=f.inicio+fraction*(end-f.inicio);
        const result=await page.evaluate(t=>{
          K.quadro(t);K.scene.updateMatrixWorld(true);
          const candidates=[];
          for(const workshop of spatialProbe.workshops){
            // Diagnostic fixture only: first mesh is the documented solid top.
            const top=workshop.bancada.g.children[0];
            const table=new THREE.Box3().setFromObject(top);
            for(const [id,value] of Object.entries(CENA.atoresNarrativos||{})){
              const actor=value?.g||value;let visible=true;
              for(let p=actor;p;p=p.parent)if(!p.visible)visible=false;
              if(!visible)continue;
              actor.traverse(mesh=>{
                if(!mesh.isMesh)return;
                const b=new THREE.Box3().setFromObject(mesh);
                const depths=['x','y','z'].map(k=>Math.min(b.max[k],table.max[k])-Math.max(b.min[k],table.min[k]));
                if(depths.every(v=>v>.005)) candidates.push({actor:id,mesh:mesh.name||mesh.uuid,depths_m:depths,actor_position:actor.position.toArray()});
              });
            }
          }
          return {candidates};
        },t);
        samples.push({plan:f.plano,time:t,...result});
      }
    }
    const report={schema_version:1,mode:'diagnostic_only',method:'world AABB actor meshes versus documented bench top; broad-phase candidates, not exact mesh collision',sampled_frames:samples.length,frames_with_candidates:samples.filter(s=>s.candidates.length).length,samples,errors};
    const out=path.join(episode,'testes/spatial-baseline.json');fs.writeFileSync(out,JSON.stringify(report,null,2));console.log(JSON.stringify({report:out,frames:report.sampled_frames,candidates:report.frames_with_candidates,errors}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
