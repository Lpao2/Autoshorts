/* A01 | candidato isolado | Three.js r160 | sem efeitos na cena ao carregar. */
(function () {
  'use strict';
  const K = window.K, T = window.THREE;
  if (!K || !T) throw new Error('A01: carregar THREE e K antes da extensão');
  if (Object.prototype.hasOwnProperty.call(K, 'MPCoberturaVisualV1')) return;
  const VERSION = '1.0.0-rc.1';
  const presets = Object.freeze({
    campo: Object.freeze({ alto: '#78b8dc', horizonte: '#e4ebd3', baixo: '#a7b77c', nuvem: '#fff4de', serras: ['#a5bca8','#88a995','#72957f'], piso: '#789652', neblina: '#dbe5cd' }),
    neutro: Object.freeze({ alto: '#a3c4dc', horizonte: '#e8eef0', baixo: '#c3cdd0', nuvem: '#fffaf0', serras: ['#c2d0d3','#a9bec5','#91a9b2'], piso: '#a5b5b7', neblina: '#e4ecee' }),
    vale: Object.freeze({ alto: '#739fc9', horizonte: '#eedcc3', baixo: '#9ba889', nuvem: '#fff0dc', serras: ['#b1b4a3','#8ea698','#718e83'], piso: '#81965e', neblina: '#dedfc8' })
  });
  const vertexShader = `
    varying vec2 vNdc;
    void main(){ vNdc=position.xy; gl_Position=vec4(position.xy,0.99999,1.0); }
  `;
  const fragmentShader = `
    varying vec2 vNdc;
    uniform mat4 uInvProj, uCamWorld;
    uniform float uOrtho, uCloud, uRidges, uSeed, uTime, uWind, uHillHeight;
    uniform vec3 uTop, uHorizon, uBelow, uCloudColor, uFar, uMid, uNear;
    const float TAU=6.28318530718;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+uSeed*17.31)*43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y); }
    float crest(float a,float k,float off){
      float q=floor((a/TAU+0.5)*144.0+0.5)/144.0*TAU;
      return 0.51+0.20*sin(q*3.0+off)+0.13*sin(q*7.0+k)+0.08*sin(q*13.0+off)+0.04*sin(q*23.0+k);
    }
    void main(){
      vec4 p=uInvProj*vec4(vNdc,1.,1.);
      vec3 local=mix(normalize(p.xyz),vec3(0.,0.,-1.),uOrtho);
      vec3 ray=normalize((uCamWorld*vec4(local,0.)).xyz);
      float h=ray.y;
      vec3 col=mix(uHorizon,uTop,pow(max(h,0.),0.62));
      col=mix(col,uBelow,smoothstep(0.0,0.68,-h));
      // Projection onto a horizontal cloud layer; no UV seam around the world.
      if(h>0.035 && uCloud>0.0){
        vec2 q=ray.xz/max(h,0.08)*0.72+vec2(uTime*uWind,0.0);
        float n=0.65*n2(q)+0.25*n2(q*2.07+7.1)+0.10*n2(q*4.03-2.4);
        float cloud=smoothstep(0.63-0.20*uCloud,0.72-0.17*uCloud,n);
        float band=smoothstep(0.055,0.19,h)*(1.0-0.55*smoothstep(0.72,1.,h));
        col=mix(col,uCloudColor,cloud*band*min(0.86,uCloud*1.5));
      }
      float a=length(ray.xz)>0.00001?atan(ray.z,ray.x):0.0, s=uSeed*0.013;
      if(uRidges>0.0){
        float f=uHillHeight*(0.36+0.65*crest(a,s,1.1));
        float m=uHillHeight*(0.13+0.48*crest(a,s+2.4,5.2));
        float n=uHillHeight*(0.035+0.30*crest(a,s+4.3,2.8));
        float aa=0.0015;
        float bottom=smoothstep(-0.20,-0.035,h);
        col=mix(col,uFar,(1.0-smoothstep(f-aa,f+aa,h))*bottom*uRidges*0.70);
        col=mix(col,uMid,(1.0-smoothstep(m-aa,m+aa,h))*bottom*uRidges*0.78);
        col=mix(col,uNear,(1.0-smoothstep(n-aa,n+aa,h))*bottom*uRidges*0.85);
      }
      gl_FragColor=vec4(col,1.0);
      #include <colorspace_fragment>
    }
  `;
  function number(v, name, lo, hi) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw new RangeError(`A01: ${name} deve estar em [${lo}, ${hi}]`);
    return v;
  }
  function obj(v, name) { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new TypeError('A01: '+name+' deve ser objeto'); return v; }
  function color(v, name) {
    if (v && v.isColor) return v.clone();
    if (!(typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v)) && !(Number.isInteger(v)&&v>=0&&v<=0xffffff)) throw new TypeError('A01: cor inválida: '+name);
    return new T.Color(v);
  }
  const active = new WeakMap();
  function criar(op = {}) {
    obj(op,'opções');
    const scene = op.scene;
    if (!scene || !scene.isScene) throw new TypeError('A01: informe scene (THREE.Scene)');
    if (active.has(scene)) throw new Error('A01: já existe uma cobertura ativa nesta cena');
    const preset = op.preset ?? 'campo';
    if (!Object.prototype.hasOwnProperty.call(presets,preset)) throw new Error('A01: preset desconhecido '+preset);
    const p = {...presets[preset], ...obj(op.cores ?? {},'cores')};
    if (!Array.isArray(p.serras)||p.serras.length!==3) throw new TypeError('A01: serras exige 3 cores');
    const c = {}; for (const k of ['alto','horizonte','baixo','nuvem','piso','neblina']) c[k]=color(p[k],k);
    c.serras=p.serras.map((v,i)=>color(v,'serras '+i));
    const density=number(op.densidade ?? 0.65,'densidade',0,1);
    const ridges=number(op.horizonte ?? 0.85,'horizonte',0,1);
    const seed=number(op.seed ?? 17,'seed',0,10000);
    const hill=number(op.alturaHorizonte ?? .15,'alturaHorizonte',0,.45);
    const wind=number(op.vento ?? .008,'vento',-.1,.1);
    let floor=null, fog=null;
    if (op.piso !== undefined && op.piso !== false) {
      const f=obj(op.piso,'piso');
      const centro=f.centro ?? [0,0];
      if (!Array.isArray(centro)||centro.length!==2) throw new TypeError('A01: piso.centro exige [x,z]');
      floor={ raio:number(f.raio ?? 200,'piso.raio',1,10000), y:number(f.y ?? -.06,'piso.y',-10000,10000), x:number(centro[0],'piso.centro.x',-100000,100000), z:number(centro[1],'piso.centro.z',-100000,100000), cor:color(f.cor ?? c.piso,'piso.cor'), sombra:f.sombra!==false };
    }
    if (op.neblina !== undefined && op.neblina !== false) {
      const f=obj(op.neblina,'neblina');
      const near=number(f.inicio ?? 28,'neblina.inicio',0,10000), far=number(f.fim ?? 95,'neblina.fim',.01,10000);
      if (far<=near) throw new RangeError('A01: fim da neblina deve superar início');
      if (scene.fog && f.substituir!==true) throw new Error('A01: neblina existente; omita a opção ou autorize substituir:true');
      fog=new T.Fog(color(f.cor ?? c.neblina,'neblina.cor'),near,far);
    }
    const uniforms={uInvProj:{value:new T.Matrix4()},uCamWorld:{value:new T.Matrix4()},uOrtho:{value:0},uCloud:{value:density},uRidges:{value:ridges},uSeed:{value:seed},uTime:{value:0},uWind:{value:wind},uHillHeight:{value:hill},uTop:{value:c.alto},uHorizon:{value:c.horizonte},uBelow:{value:c.baixo},uCloudColor:{value:c.nuvem},uFar:{value:c.serras[0]},uMid:{value:c.serras[1]},uNear:{value:c.serras[2]}};
    const root=new T.Group(); root.name='A01_CoberturaVisual';
    const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));
    sky.name='A01_Ceu_360'; sky.frustumCulled=false; sky.renderOrder=-100000; sky.matrixAutoUpdate=false;
    sky.onBeforeRender=function(renderer,sc,camera){uniforms.uInvProj.value.copy(camera.projectionMatrixInverse);uniforms.uCamWorld.value.copy(camera.matrixWorld);uniforms.uOrtho.value=camera.isOrthographicCamera?1:0;sky.material.uniformsNeedUpdate=true;};
    root.add(sky);
    let ground=null;
    if(floor){ground=new T.Mesh(new T.PlaneGeometry(2*floor.raio,2*floor.raio),new T.MeshStandardMaterial({color:floor.cor,roughness:1,metalness:0}));ground.name='A01_PisoReserva';ground.rotation.x=-Math.PI/2;ground.position.set(floor.x,floor.y,floor.z);ground.receiveShadow=floor.sombra;root.add(ground);}
    const oldFog=scene.fog; if(fog) scene.fog=fog;
    scene.add(root); let disposed=false; let api;
    const alive=()=>{if(disposed)throw new Error('A01: cobertura descartada');};
    api={root,sky,piso:ground,preset,version:VERSION,
      atualizar(t=0){alive();uniforms.uTime.value=number(t,'tempo',0,1e7);return api;},
      configurar(d={}){alive();obj(d,'configuração');const next={}; if(d.densidade!==undefined)next.uCloud=number(d.densidade,'densidade',0,1);if(d.horizonte!==undefined)next.uRidges=number(d.horizonte,'horizonte',0,1);if(d.alturaHorizonte!==undefined)next.uHillHeight=number(d.alturaHorizonte,'alturaHorizonte',0,.45);if(d.vento!==undefined)next.uWind=number(d.vento,'vento',-.1,.1);for(const k in next)uniforms[k].value=next[k];return api;},
      validarCamera(camera){alive();if(!camera||(!camera.isPerspectiveCamera&&!camera.isOrthographicCamera))throw new TypeError('A01: câmera Three.js inválida');camera.updateWorldMatrix(true,false);const pos=new T.Vector3().setFromMatrixPosition(camera.matrixWorld);const warnings=[];let limite=null, pisoSeguro=null;const proj=camera.projectionMatrixInverse;let alcance=0;for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const v=new T.Vector3(x,y,z).applyMatrix4(proj).applyMatrix4(camera.matrixWorld);alcance=Math.max(alcance,Math.hypot(v.x-pos.x,v.z-pos.z));}
        if(floor){limite=Math.max(Math.abs(pos.x-floor.x),Math.abs(pos.z-floor.z))+alcance;pisoSeguro=limite<=floor.raio;if(!pisoSeguro)warnings.push('Piso de reserva pode terminar dentro do frustum; aumente raio ou reduza far.');if(pos.y<=floor.y)warnings.push('Câmera no nível do piso ou abaixo dele.');}
        if(camera.isOrthographicCamera)warnings.push('Céu ortográfico é direção única; recomendado perspectiva para paisagens.');
        if(!floor)warnings.push('Piso complementar desativado; validar terreno do ambiente original.');
        return {ceu:true,pisoSeguro,limite,raio:floor?floor.raio:null,avisos:warnings};},
      descartar(){if(disposed)return;disposed=true;root.removeFromParent();sky.geometry.dispose();sky.material.dispose();if(ground){ground.geometry.dispose();ground.material.dispose();}if(fog&&scene.fog===fog)scene.fog=oldFog;active.delete(scene);}
    };
    active.set(scene,api);return api;
  }
  K.MPCoberturaVisualV1=Object.freeze({version:VERSION,presets:Object.freeze(Object.keys(presets)),criar});
})();
