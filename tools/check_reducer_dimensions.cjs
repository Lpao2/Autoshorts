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
    for (const script of scripts) if (fs.existsSync(script)) await page.addScriptTag({ path: process.argv[4]&&path.basename(script)==='mp-redutores-industriais-v1.js'?process.argv[4]:script });
    await page.evaluate(() => Promise.all([document.fonts.load('900 80px Montserrat'), document.fonts.load('800 80px Montserrat')]));
    const tl = JSON.parse(fs.readFileSync(path.join(episode, 'timeline.json')));
    if(process.env.AS_BASELINE_NO_GUARD==='1')tl.roteiro.direcaoVisual.transitions='baseline-probe';
    if(process.env.AS_TEST_PRIMITIVE_GUARD==='1')await page.addScriptTag({path:path.resolve(__dirname,'../src/autoshorts/assets/physical-dimensions.js')});
    const result=await page.evaluate(timeline=>{
      K.init();K.preparar(timeline);
      const pkg=K.MPRedutoresIndustriaisV1.criar({parametros:{bolhasOleo:18}}),samples=[];
      const size=m=>{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();return m.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(m.scale).toArray().map(Math.abs);};
      const times=[...Array.from({length:121},(_,i)=>i*.5),20,0,20];
      for(const t of times){
        pkg.atualizar(t);pkg.camera('conjunto',t);K.t=K.tc=t;K.renderer.render(K.scene,K.camera);
        samples.push({time:t,leds:pkg.ambiente.leds.map(size),oil:size(pkg.redutor.oleo),bubbles:pkg.redutor.oleoGotas.map(size)});
      }
      let guardRejected=false;
      if(pkg.ambiente.leds[0].userData.mpPrimitiveScaleGuard){
        const m=pkg.ambiente.leds[0];m.scale.setScalar(.9);
        try{m.onBeforeRender();}catch(e){guardRejected=e.message.includes('Physical dimension contract');}
        pkg.atualizar(20);
      }
      const maxLed=Math.max(...samples.flatMap(s=>s.leds.flat())),maxOil=Math.max(...samples.map(s=>s.oil[1]));
      return {frames:samples.length,maxLed,maxOil,guardRejected,deterministic:JSON.stringify(samples[40])===JSON.stringify(samples.at(-1)),samples};
    },tl);
    fs.writeFileSync(process.env.AS_DIMENSION_REPORT||path.join(episode,'testes/reducer-dimensions.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify({frames:result.frames,maxLed:result.maxLed,maxOil:result.maxOil,guardRejected:result.guardRejected,deterministic:result.deterministic}));
    if(process.env.AS_EXPECT_FIXED==='1'&&(!result.deterministic||result.maxLed>.14||result.maxOil>.18||!result.guardRejected))throw Error('Physical dimension regression failed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
