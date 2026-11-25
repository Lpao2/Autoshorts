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
      K.renderer.render=function(s,c,...rest){if(c===K.camera)window.__drawn={y:c.position.y,q:c.quaternion.toArray(),zoom:c.zoom};return draw.call(this,s,c,...rest);};
      for(let i=0;i<=Math.floor(K.tl.total*15);i++){
        const t=i/15;K.quadro(t);const d=window.__drawn;
        frames.push({t,y:K.camera.position.y,drawY:d.y,q:d.q,zoom:d.zoom,bias:K.direcaoVisualV1.stats.portraitBias||null});
      }
      return frames;
    });
    const out=process.env.AS_CAMERA_REPORT||path.join(episode,'testes/camera-portrait-audit.json');
    fs.writeFileSync(out,JSON.stringify(result));
    const deltas=result.slice(1).map((f,i)=>({t:f.t,dy:f.drawY-result[i].drawY,correctionDelta:(f.drawY-f.y)-(result[i].drawY-result[i].y),zoomDelta:f.zoom-result[i].zoom}));
    console.log(JSON.stringify({frames:result.length,maxCorrectionJumps:deltas.toSorted((a,b)=>Math.abs(b.correctionDelta)-Math.abs(a.correctionDelta)).slice(0,6),maxZoomJumps:deltas.toSorted((a,b)=>Math.abs(b.zoomDelta)-Math.abs(a.zoomDelta)).slice(0,3)}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
