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
    const samples=await page.evaluate(()=>{
      const samples=[],draw=K.renderer.render,cena=CENA.cena;
      let planned,observed;
      CENA.cena=function(...args){const result=cena.apply(this,args);planned=K.camera.quaternion.clone();return result;};
      K.renderer.render=function(scene,camera,...args){if(camera===K.camera)observed={position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),jitter_radians:planned.angleTo(camera.quaternion)};return draw.call(this,scene,camera,...args);};
      try{
        const blocks=K.blocos(K.tl);
        for(let f=0;f<300;f++){
          const t=19+f/30;K.quadro(t);samples.push({time:t,plan:K.blocoEm(blocks,K.tc).plano,...observed});
        }
      }finally{CENA.cena=cena;K.renderer.render=draw;}
      return samples;
    });
    let maxStep=0;
    for(let i=1;i<samples.length;i++)if(samples[i].plan===samples[i-1].plan){
      const a=samples[i].position,b=samples[i-1].position;maxStep=Math.max(maxStep,Math.hypot(...a.map((v,j)=>v-b[j])));
    }
    const report={frames:samples.length,max_render_jitter_degrees:Math.max(...samples.map(s=>s.jitter_radians))*180/Math.PI,max_position_step_m:maxStep,errors,samples};
    fs.writeFileSync(path.join(episode,'testes/camera-motion.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify({frames:report.frames,max_render_jitter_degrees:report.max_render_jitter_degrees,max_position_step_m:maxStep,errors}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
