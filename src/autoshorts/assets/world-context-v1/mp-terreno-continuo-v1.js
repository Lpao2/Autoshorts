/* M01-A02 | Three.js r160 | Extensão isolada: nenhum objeto criado no carregamento. */
(function () {
  'use strict';
  const K=window.K,T=window.THREE;
  if(!K||!T)throw new Error('A02: carregar K e THREE primeiro');
  if(Object.prototype.hasOwnProperty.call(K,'MPTerrenoContinuoV1'))return;
  const VERSION='1.0.0-rc.1';
  const PRESETS=Object.freeze({
    campo:Object.freeze({baixo:'#819957',alto:'#9eaf69',sombra:'#657f4c',seco:'#b3a26d',amplitude:4.5,frequencia:.025}),
    vale:Object.freeze({baixo:'#74936c',alto:'#a1b887',sombra:'#567c65',seco:'#b5ad87',amplitude:9,frequencia:.018}),
    seco:Object.freeze({baixo:'#b6a274',alto:'#d0bc8d',sombra:'#9d8963',seco:'#d7b897',amplitude:3.5,frequencia:.032}),
    neutro:Object.freeze({baixo:'#a3aaa0',alto:'#c0c6bb',sombra:'#858f87',seco:'#c3b9a7',amplitude:0,frequencia:.025})
  });
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=(t)=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  function num(v,n,a,b){if(typeof v!=='number'||!Number.isFinite(v)||v<a||v>b)throw new RangeError(`A02: ${n} em [${a},${b}]`);return v;}
  function obj(v,n){if(!v||typeof v!=='object'||Array.isArray(v))throw new TypeError('A02: objeto esperado em '+n);return v;}
  function pair(v,n,a,b){if(!Array.isArray(v)||v.length!==2)throw new TypeError('A02: par esperado em '+n);return v.map((x,i)=>num(x,n+'['+i+']',a,b));}
  function color(v,n){if(v?.isColor)return v.clone();if(!(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))&&!(Number.isInteger(v)&&v>=0&&v<=0xffffff))throw new TypeError('A02: cor inválida '+n);return new T.Color(v);}
  function hash(x,z,s){let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1442695041);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
  function noise(x,z,s){const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v);}
  function fbm(x,z,s){return .64*noise(x,z,s)+.26*noise(x*2.03+12.7,z*2.03-5.2,s+13)+.10*noise(x*4.07-4.6,z*4.07+6.8,s+31);}
  function rectDistance(x,z,r){return Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));}
  function axis(radius,core,step,outer,extras){
    // Passos simétricos crescentes; quinas compartilhadas por toda a malha (sem T-junction).
    const positive=[0];let p=0;
    while(p<radius){const q=smooth((p-core)/Math.max(radius-core,.001));p=Math.min(radius,p+lerp(step,outer,q));positive.push(p);if(positive.length>1400)throw new RangeError('A02: resolução excessiva');}
    const raw=[...positive.slice(1).reverse().map(x=>-x),...positive];
    // Inserir limites de encaixe exatamente, removendo vizinhos quase coincidentes.
    for(const e of extras){for(let i=raw.length-1;i>=0;i--)if(Math.abs(raw[i]-e)<1e-5&&raw[i]!==e)raw.splice(i,1);if(!raw.includes(e))raw.push(e);}
    return [...new Set(raw.map(Math.fround))].sort((a,b)=>a-b);
  }
  function interval(a,x){if(x<a[0]||x>a[a.length-1])return -1;let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(x<a[m])hi=m;else lo=m;}return lo;}
  function criar(op={}){
    obj(op,'opções'); const scene=op.scene;
    if(!scene?.isScene)throw new TypeError('A02: scene deve ser THREE.Scene');
    const preset=op.preset??'campo';if(!Object.prototype.hasOwnProperty.call(PRESETS,preset))throw new Error('A02: preset desconhecido '+preset);
    const p=PRESETS[preset], centro=pair(op.centro??[0,0],'centro',-100000,100000),raio=Math.fround(num(op.raio??200,'raio',12,1500)),base=num(op.y??0,'y',-10000,10000),seed=num(op.seed??17,'seed',0,2147483647);
    if(!Number.isInteger(seed))throw new RangeError('A02: seed inteiro');
    const res=obj(op.resolucao??{},'resolucao'),core=num(res.nucleo??Math.min(18,raio*.55),'nucleo',1,raio),step=num(res.passo??.75,'passo',.2,12),outer=num(res.passoDistante??12,'passoDistante',step,60),amp=num(op.amplitude??p.amplitude,'amplitude',0,100),freq=num(op.frequencia??p.frequencia,'frequencia',.001,1),density=num(op.densidade??.65,'densidade',0,1);
    const c=obj(op.cores??{},'cores'),colors={};for(const k of ['baixo','alto','sombra','seco'])colors[k]=color(c[k]??p[k],k);
    const pad=op.areaPlana===false?null:obj(op.areaPlana??{},'areaPlana');let area=null;
    if(pad){const pc=pair(pad.centro??[0,0],'areaPlana.centro',-raio,raio),s=pair(pad.tamanho??[Math.min(22,raio),Math.min(18,raio)],'areaPlana.tamanho',.5,2*raio),blend=num(pad.transicao??8,'areaPlana.transicao',.25,raio);area={x0:Math.fround(pc[0]-s[0]/2),x1:Math.fround(pc[0]+s[0]/2),z0:Math.fround(pc[1]-s[1]/2),z1:Math.fround(pc[1]+s[1]/2),blend,y:num(pad.y??base,'areaPlana.y',-10000,10000),recorte:pad.recorte===true};if(area.x0<=-raio||area.x1>=raio||area.z0<=-raio||area.z1>=raio)throw new RangeError('A02: área deve estar estritamente dentro do terreno');}
    const xs=axis(raio,core,step,outer,area?[area.x0,area.x1]:[]),zs=axis(raio,core,step,outer,area?[area.z0,area.z1]:[]);const nx=xs.length,nz=zs.length,n=nx*nz;
    if(n>180000)throw new RangeError('A02: limite de 180000 vértices; reduza raio/núcleo ou aumente passos');
    const pos=new Float32Array(n*3),rgb=new Float32Array(n*3),heights=new Float32Array(n),indices=[],mix=colors.baixo.clone();
    let minY=Infinity,maxY=-Infinity;
    function h(x,z){const a=fbm(x*freq,z*freq,seed),b=noise(x*freq*.48+32,z*freq*.48-17,seed+71);const raw=base+amp*(.78*(a-.42)+.35*(b-.45));return area?lerp(area.y,raw,smooth(rectDistance(x,z,area)/area.blend)):raw;}
    function inside(x,z){return !!area?.recorte&&x>area.x0&&x<area.x1&&z>area.z0&&z<area.z1;}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=xs[i],z=zs[j],k=j*nx+i,y=h(x,z);heights[k]=y;minY=Math.min(minY,heights[k]);maxY=Math.max(maxY,heights[k]);pos.set([x,heights[k],z],k*3);
      const macro=fbm(x*.028+5,z*.028-1,seed+101), micro=noise(x*.32,z*.32,seed+103), patch=noise(x*.063+7,z*.063+3,seed+107);
      mix.copy(colors.baixo).lerp(colors.alto,clamp(.12+macro*.78,0,1)*density).lerp(colors.sombra,clamp((.51-patch)*1.4,0,.42)*density).lerp(colors.seco,clamp((micro-.62)*.7,0,.23)*density);rgb.set([mix.r,mix.g,mix.b],k*3);
    }
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
      if(inside((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2))continue;
      const a=j*nx+i,b=a+1,c=a+nx,d=c+1;indices.push(a,c,b,b,c,d); // +Y, diagonal b-c
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,flatShading:op.facetas===true});
    const root=new T.Group();root.name='A02_TerrenoContinuo';root.position.set(centro[0],0,centro[1]);const mesh=new T.Mesh(geo,mat);mesh.name='A02_Superficie';mesh.receiveShadow=op.sombra!==false;mesh.castShadow=op.projetarSombra===true;root.add(mesh);scene.add(root);
    let dead=false;const alive=()=>{if(dead)throw new Error('A02: terreno descartado');};
    // Consulta da superfície triangulada, não da função procedural original.
    function amostra(wx,wz){alive();num(wx,'x',-1e7,1e7);num(wz,'z',-1e7,1e7);const x=wx-centro[0],z=wz-centro[1],i=interval(xs,x),j=interval(zs,z);if(i<0||j<0||inside(x,z))return null;
      // Nas bordas do recorte, selecione célula vizinha existente (evita normal da face removida).
      let ii=i,jj=j;
      if(area?.recorte&&inside((xs[ii]+xs[ii+1])/2,(zs[jj]+zs[jj+1])/2)){
        if(x===area.x0&&ii>0)ii--;else if(z===area.z0&&jj>0)jj--;
      }
      const a=jj*nx+ii,b=a+1,c=a+nx,d=c+1,dx=xs[ii+1]-xs[ii],dz=zs[jj+1]-zs[jj],u=clamp((x-xs[ii])/dx,0,1),v=clamp((z-zs[jj])/dz,0,1);
      const first=u+v<=1;const y=first?heights[a]+u*(heights[b]-heights[a])+v*(heights[c]-heights[a]):heights[d]+(1-u)*(heights[c]-heights[d])+(1-v)*(heights[b]-heights[d]);
      const gx=(first?heights[b]-heights[a]:heights[d]-heights[c])/dx,gz=(first?heights[c]-heights[a]:heights[d]-heights[b])/dz;
      return {x:wx,y,z:wz,normal:new T.Vector3(-gx,1,-gz).normalize(),inclinacao:Math.atan(Math.hypot(gx,gz))};
    }
    function posicionar(node,x,z,opcao={}){alive();obj(opcao,'posicionar');if(!node?.isObject3D)throw new TypeError('A02: objeto Three.js esperado');if(node===root||node===mesh)throw new Error('A02: não reposicionar a própria malha');const a=amostra(x,z);if(!a)return null;const offset=num(opcao.offset??0,'offset',-1000,1000);const v=new T.Vector3(x,a.y+offset,z);if(node.parent){node.parent.updateWorldMatrix(true,false);node.parent.worldToLocal(v);}node.position.copy(v);return a;}
    function validarCamera(camera){alive();if(!camera||(!camera.isPerspectiveCamera&&!camera.isOrthographicCamera))throw new TypeError('A02: câmera inválida');camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false);let max=0,corners=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const w=new T.Vector3(x,y,z).unproject(camera);max=Math.max(max,Math.abs(w.x-centro[0]),Math.abs(w.z-centro[1]));corners.push([w.x,w.y,w.z]);}const cp=new T.Vector3().setFromMatrixPosition(camera.matrixWorld);max=Math.max(max,Math.abs(cp.x-centro[0]),Math.abs(cp.z-centro[1]));const sample=amostra(cp.x,cp.z);const avisos=[];if(max>raio)avisos.push('Frustum pode ultrapassar o terreno. Aumente raio ou reduza far.');if(!sample)avisos.push('Câmera fora da superfície ou sobre recorte: conferir piso original.');else if(cp.y<=sample.y)avisos.push('Câmera no piso ou abaixo do relevo.');if(area?.recorte)avisos.push('Recorte pressupõe piso original completo na altura e dimensões declaradas.');return {coberturaConservadora:max<=raio,raio,limite:max,margem:raio-max,acimaDoSolo:sample?cp.y>sample.y:null,recorte:!!area?.recorte,avisos};}
    const center=area?[(area.x0+area.x1)/2,(area.z0+area.z1)/2]:[0,0];const world=(x,z)=>[x+centro[0],z+centro[1]];const anchors={demonstracao:world(...center),personagem:world(center[0]-2.2,center[1]+1.5),objeto:world(center[0]+2.2,center[1]),cameraFrente:world(center[0],center[1]+8)};
    for(const key in anchors){const [x,z]=anchors[key];const a=amostra(x,z);anchors[key]=Object.freeze({x,z,y:a?.y??area?.y??base,superficieDisponivel:!!a});}
    const stats=Object.freeze({vertices:n,triangulos:indices.length/3,nx,nz,minY,maxY,raio,seed,recorte:!!area?.recorte});
    return Object.freeze({root,mesh,version:VERSION,preset,stats,ancoras:Object.freeze(anchors),amostra,posicionar,validarCamera,descartar(){if(dead)return;dead=true;root.removeFromParent();geo.dispose();mat.dispose();}});
  }
  K.MPTerrenoContinuoV1=Object.freeze({version:VERSION,presets:Object.freeze(Object.keys(PRESETS)),criar});
})();
