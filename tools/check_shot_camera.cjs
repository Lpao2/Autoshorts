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
    await page.evaluate(timeline => { K.init(); K.preparar(timeline); CENA.montar(timeline); }, tl);
    const result=await page.evaluate(()=>{
      const frames=[],draw=K.renderer.render;
      K.renderer.render=function(s,c,...rest){if(c===K.camera)window.__drawn={y:c.position.y,p:c.position.toArray(),q:c.quaternion.toArray(),zoom:c.zoom};return draw.call(this,s,c,...rest);};
      for(let i=0;i<=Math.floor(K.tl.total*15);i++){
        const t=i/15;K.quadro(t);const d=window.__drawn;
        frames.push({transition:!!K.cameraContinuityV1.active(K.cameraContinuityV1.stats.plan,t),p:d.p,group:K.cameraContinuityV1.stats.plan.groups.findIndex(g=>t>=g.start&&t<g.end),t,y:K.camera.position.y,drawY:d.y,q:d.q,zoom:d.zoom,bias:K.direcaoVisualV1.stats.portraitBias||null});
      }
      return frames;
    });
    const out=process.env.AS_CAMERA_REPORT||path.join(episode,'testes/camera-shot-audit.json');
    fs.writeFileSync(out,JSON.stringify(result));
    const groups=[...new Set(result.map(f=>f.group))].filter(g=>g>=0).map(group=>{
      const frames=result.filter(f=>f.group===group);
      const interior=frames.filter(f=>!f.transition);
      let reversals=0;
      for(let axis=0;axis<3;axis++){
        const deltas=interior.slice(1).map((f,i)=>f.p[axis]-interior[i].p[axis]).filter(d=>Math.abs(d)>1e-7);
        reversals+=deltas.slice(1).filter((d,i)=>d*deltas[i]<0).length;
      }
      return {group,frames:frames.length,trajectory_frames:interior.length,position_reversals_outside_focus_transitions:reversals};
    });
    console.log(JSON.stringify({frames:result.length,groups}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
