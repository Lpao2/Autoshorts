/* Offline WebGL evidence for a reviewed candidate. Never uses production motor. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
async function main(){
 const [lab,output]=process.argv.slice(2).map(x=>path.resolve(x));
 if(!lab||!output)throw Error('usage: capture_candidate_demo.cjs LAB OUTPUT');
 const machine=path.join(require('node:os').homedir(),'Desktop/maquina-preguica-3d');
 const {chromium}=require(path.join(machine,'node_modules/playwright'));
 const chrome=chromium.executablePath(),chromeDir=path.dirname(chrome);
 fs.mkdirSync(output,{recursive:true});
 const wrapper=path.join(output,'browser-isolated.sh');
 const quote=x=>"'"+x.replace(/'/g,"'\\''")+"'";
 const args=['bwrap','--unshare-all','--die-with-parent','--new-session','--clearenv',
 '--ro-bind','/usr','/usr','--symlink','usr/bin','/bin','--symlink','usr/lib','/lib',
 '--symlink','usr/lib64','/lib64','--proc','/proc','--dev','/dev','--tmpfs','/tmp',
 '--ro-bind',chromeDir,'/browser','--ro-bind',lab,'/lab','--ro-bind',
 path.join(machine,'node_modules/three'),'/lab/node_modules/three',
 '--setenv','HOME','/tmp','--setenv','PATH','/bin','/browser/chrome'];
 fs.writeFileSync(wrapper,'#!/bin/sh\nexec '+args.map(quote).join(' ')+' "$@"\n',{mode:0o700});
 const browser=await chromium.launch({executablePath:wrapper,headless:true,
 args:['--no-sandbox','--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1000,height:900},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('file:///lab/demo/index.html');
  await page.waitForFunction(()=>document.querySelector('canvas')&&document.querySelector('#stats').textContent.includes('RPM'),{timeout:20000});
  await page.click('#play');
  const cases=[['reta','montado','0'],['curva','corte','0'],['curva','transparente','0'],['curva','corte','0.65']];
  for(let i=0;i<cases.length;i++){
   const [mode,view,explode]=cases[i];await page.selectOption('#modo',mode);await page.selectOption('#vista',view);
   await page.locator('#ex').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));},explode);
   await page.locator('#time').evaluate(el=>{el.value='3.25';el.dispatchEvent(new Event('input'));});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await page.locator('canvas').screenshot({path:path.join(output,`case-${i+1}.png`)});
  }
  const evidence=await page.evaluate(()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');return {stats:document.querySelector('#stats').textContent,error:document.querySelector('#err').textContent,renderer:g.getParameter(g.RENDERER),version:g.getParameter(g.VERSION)};});
  fs.writeFileSync(path.join(output,'webgl-result.json'),JSON.stringify({errors,evidence,hardwareGPU:false,network:'unshared',approval:'NOT_GRANTED'},null,2));
  if(errors.length||evidence.error)throw Error(JSON.stringify({errors,evidence}));
  console.log(JSON.stringify(evidence));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
