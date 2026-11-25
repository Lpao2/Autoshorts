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
      const spec=K.tl.roteiro.encerramentoAutoShorts;
      if(!spec)throw Error('Fixture missing closing policy');
      K.quadro(K.tl.total-1);const start=K.direcaoVisualV1.stats.closingCard.start;
      const times=[start+2.5,start-.5,start+.4,start+2.5],samples=[];
      for(const t of times){
        K.quadro(t);const card=Array.from(K.palco.querySelectorAll('.seguir')).at(-1);
        samples.push({time:t,visible:getComputedStyle(card).display!=='none',handle:card.querySelector('.nome').textContent,button:card.querySelector('.botao').textContent,logoCorrect:card.querySelector('.avatar').style.backgroundImage.includes(K.tl.roteiro.canalAutoShorts.logo),position:K.camera.position.toArray(),quaternion:K.camera.quaternion.toArray()});
      }
      if(!samples[0].visible||samples[1].visible||!samples[2].visible||!samples[3].visible)throw Error('Follow card visibility is not seek deterministic');
      if(!samples[0].button.includes('Seguindo')||!samples[2].button.includes('Seguir'))throw Error('Native follow animation failed');
      if(samples.some(s=>s.handle!==K.tl.roteiro.arroba||!s.logoCorrect))throw Error('Wrong channel identity on follow card');
      if(JSON.stringify(samples[0])!==JSON.stringify(samples[3]))throw Error('Random seek changed the final frame');
      return {passed:true,start,samples};
    });
    fs.writeFileSync(path.join(episode,'testes/closing-card-review.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify({passed:result.passed,random_seek:true,channel_identity:true,start:result.start}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
