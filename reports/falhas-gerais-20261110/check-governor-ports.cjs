const fs=require('node:fs'),path=require('node:path');
const m='/home/lpao/Desktop/maquina-preguica-3d';
(async()=>{const{browser}=await require(path.join(m,'motor/navegador.js')).abrir();try{
const page=await browser.newPage();await page.route('**/*',r=>r.abort());
const html=fs.readFileSync(path.join(m,'motor/render.js'),'utf8').match(/const PAGINA = `([\s\S]*?)`;/)[1];await page.setContent(html);
for(const n of ['node_modules/three/build/three.min.js','motor/kit.js','canal/pecas/mp-maquina-vapor-v1.js'])await page.addScriptTag({path:path.join(m,n)});
const result=await page.evaluate(()=>{K.init();const p=K.MPMaquinaVaporV1.criar({});const parts=Object.fromEntries(['grupo','rotor','colar','alavanca'].map(k=>[k,!!p.regulador[k]?.isObject3D]));p.dispose();return{parts,all_present:Object.values(parts).every(Boolean)};});
fs.writeFileSync(path.join(__dirname,'governor-ports.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!result.all_present)process.exitCode=2;
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
