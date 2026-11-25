const path=require('node:path');
(async()=>{
 const {browser}=await require(path.join(process.argv[2],'motor/navegador.js')).abrir();
 try{
  const page=await browser.newPage();
  const result=await page.evaluate(()=>{
   const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2')||canvas.getContext('webgl');
   if(!gl)throw Error('WebGL unavailable');
   const extension=gl.getExtension('WEBGL_debug_renderer_info');
   return {renderer:gl.getParameter(extension?extension.UNMASKED_RENDERER_WEBGL:gl.RENDERER),vendor:gl.getParameter(extension?extension.UNMASKED_VENDOR_WEBGL:gl.VENDOR)};
  });
  process.stdout.write(JSON.stringify(result));
 }finally{await browser.close();}
})().catch(error=>{process.stderr.write(error.message);process.exitCode=1;});
