// Dense check against the real renderer: no synthesis and no upload.
const fs = require('fs'), path = require('path');
const [machine, episode] = process.argv.slice(2);
(async () => {
  const { browser } = await require(path.join(machine, 'motor/navegador.js')).abrir();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text());});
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
    const data=await page.evaluate(()=>{
      const head=CENA.atoresNarrativos.protagonista.g.getObjectByName('rig-cabeca');
      const samples=[];for(const time of [2.49,2.5,2.51,3.59,3.6,3.61]){K.quadro(time);samples.push({time,q:head.quaternion.toArray()});}
      const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((s,v,i)=>s+v*b[i],0))));
      const jumps=samples.slice(1).filter((s,i)=>s.time-samples[i].time<.02).map(s=>{const i=samples.indexOf(s);return angle(samples[i-1].q,s.q);});
      K.quadro(1.8);const first=head.quaternion.toArray();K.quadro(7);K.quadro(1.8);
      const repeat=angle(first,head.quaternion.toArray());
      if(Math.max(...jumps)>.04||repeat>1e-5)throw Error('Head continuity failed');
      K.quadro(19);
      return {maxHeadStep:Math.max(...jumps),repeatDifference:repeat,world:window.AUTOSHORTS_WORLD_SETUP};
    });
    if(errors.length)throw Error(errors.join(';'));
    fs.writeFileSync(path.join(episode,'testes/visual-continuity.json'),JSON.stringify(data,null,2));
    console.log(JSON.stringify(data));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
