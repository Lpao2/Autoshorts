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
    const vm=require('node:vm');
    const begin=source.indexOf('const NOME_TEXTO ='),end=source.indexOf('async function montarFolha');
    if(begin<0||end<begin)throw Error('Native reviewer contract changed');
    const context={fs,path,RAIZ:machine,pasta:episode};vm.createContext(context);
    vm.runInContext(source.slice(begin,end)+';globalThis.review=revisarCenas;',context);
    const result=await context.review(page,tl,false);
    const scenes=result.r.map((r,i)=>({n:i+1,plano:r.f.plano,corrigir:r.corrigir}));
    fs.writeFileSync(path.join(episode,'testes/native-camera-review.json'),JSON.stringify({cenas:scenes,corrections:result.nCorrigir},null,2));
    fs.writeFileSync(path.join(episode,'testes/native-camera-review.txt'),result.linhas.join('\n'));
    fs.writeFileSync(path.join(episode,'testes/cenas.json'),JSON.stringify({cenas:scenes},null,2));
    fs.writeFileSync(path.join(episode,'testes/revisao.txt'),result.linhas.join('\n'));
    console.log(JSON.stringify({corrections:result.nCorrigir,failures:scenes.filter(s=>s.corrigir.length)}));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
