;(function(){if(Object.hasOwn(K,"MPM03013TransformadorV1")||Object.hasOwn(window,"MPM03013TransformadorV1"))throw Error("Expanded namespace occupied: "+"MPM03013TransformadorV1");})();
/* Acervo 3D: MPM03013TransformadorV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03013TransformadorV1 && root.MPM03013TransformadorV1 !== api) throw Error('namespace ocupado'); root.MPM03013TransformadorV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'tanque', 'nucleo', 'primario', 'secundario', 'buchas', 'oleo', 'radiador', 'medidores', 'corrente']);
  const defaults = Object.freeze({ tensao: .72, razao: .56, ligado: true, duracao: 120, falha: 'nenhuma' });
  const falhas = Object.freeze(['nenhuma', 'sobrecarga']);
  const limite = (x, min, max) => Math.max(min, Math.min(max, x));
  const numero = (x, padrao, min, max) => limite(Number.isFinite(x) ? x : padrao, min, max);
  const fase = x => ((x % 1) + 1) % 1;
  function normalizar(c = {}) {
    return { ligado: c.ligado ?? defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : 'nenhuma',
      tensao: numero(c.tensao, .72, 0, 1), razao: numero(c.razao, .56, .2, 1) };
  }
  function calcularEstado(tipo, t, controles) {
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const o = normalizar(controles);
    const sobrecarga = o.ligado && o.falha === 'sobrecarga';
    const entrada = o.ligado ? o.tensao * limite(t / 1.25, 0, 1) : 0;
    return { entrada, saida: entrada * o.razao * (sobrecarga ? .53 : 1),
      fluxo: entrada * .29, calor: sobrecarga ? limite(t / 3, 0, 1) : 0 };
  }
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, norte: 0xc8553d, sul: 0x64add1, escuro: 0x2f3d3b, luz: 0xffe08a };

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03013TransformadorV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = Object.create(null);
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = new Map(), geos = new Set();
    const mat = (cor, opcoes = {}) => {
      const chave = JSON.stringify([cor, opcoes]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({
        color: cor, roughness: .55, metalness: .12, side: T.DoubleSide, ...opcoes
      }));
      return mats.get(chave);
    };
    const mesh = (pai, geo, cor, opcoes) => {
      geos.add(geo);
      const m = new T.Mesh(geo, mat(cor, opcoes));
      m.castShadow = !m.material.transparent; m.receiveShadow = true;
      pai.add(m); return m;
    };
    const caixa = (grupo, cor, largura, altura, fundo, x, y, z, opcoes) => {
      const m = mesh(grupo, new T.BoxGeometry(largura, altura, fundo), cor, opcoes);
      m.position.set(x,y,z); return m;
    };
    const cilindro = (grupo, cor, r, h, x, y, z, opcoes) => {
      const m = mesh(grupo, new T.CylinderGeometry(r,r,h,24), cor, opcoes);
      m.position.set(x,y,z); return m;
    };
    const pivo = (grupo, x, y, z) => {
      const p = new T.Group(); p.position.set(x,y,z); grupo.add(p); return p;
    };
    function medidor(grupo, x, y, z, raio = .27) {
      const suporte = pivo(grupo,x,y,z);
      cilindro(suporte,C.petroleo,raio,.105,0,0,0).rotation.x = Math.PI / 2;
      cilindro(suporte,C.creme,raio*.86,.029,0,0,.063).rotation.x = Math.PI / 2;
      const agulha = pivo(suporte,0,0,.09);
      caixa(agulha,C.norte,.028,raio*.73,.023,0,raio*.35,0);
      for (let i=0;i<7;i++) {
        const a = -.7*Math.PI + i*.235*Math.PI;
        caixa(suporte,C.escuro,.016,.042,.012,Math.sin(a)*raio*.69,Math.cos(a)*raio*.69,.084).rotation.z = -a;
      }
      return agulha;
    }

    const { base, tanque, nucleo, primario, secundario, buchas, oleo, radiador, medidores, corrente } = grupos;
    const vidro = { transparent: true, opacity: .36, depthWrite: false };
    caixa(base,C.petroleo,4.95,.18,2.6,0,.09,0);
    caixa(tanque,C.salvia,3.84,2.65,.18,-.28,1.54,-.83);
    caixa(tanque,C.salvia,3.84,.21,1.64,-.28,.285,0);
    caixa(tanque,C.salvia,3.84,.20,1.68,-.28,2.84,0);
    for (const y of [.22,2.85]) caixa(tanque,C.amarelo,3.9,.075,.085,-.28,y,.86);
    for(const x of [-2.18,1.62]) {
      caixa(tanque,C.amarelo,.085,2.7,.086,x,1.54,.86);
      for (const y of [.38,2.7]) cilindro(tanque,C.metal,.08,.065,x,y,.87).rotation.x=Math.PI/2;
    }
    caixa(tanque,0xb3cfe0,3.75,.43,.055,-.28,.58,.82,vidro);
    for(let i=0;i<13;i++) {
      const z=-.44 + i*.058, cor=i%2===0? C.metal : 0x80948e;
      for (const y of [.58,2.44]) caixa(nucleo,cor,3.09,.25,.045,-.33,y,z);
      for (const x of [-1.37,-.33,.71]) caixa(nucleo,cor,.29,1.67,.045,x,1.51,z);
    }
    const enrolar = (grupo,x,cor,voltas) => {
      for(const y of [.78,2.23]) cilindro(grupo,C.creme,.47,.10,x,y,.10);
      const pontos=[];
      for(let i=0;i<=voltas*15;i++) {
        const a=i*Math.PI*2/15;
        pontos.push(new T.Vector3(x+.39*Math.cos(a),.87+i/(voltas*15)*1.29,.10+.39*Math.sin(a)));
      }
      return mesh(grupo,new T.TubeGeometry(new T.CatmullRomCurve3(pontos),voltas*20,.041,6,false),cor);
    };
    const prim = enrolar(primario,-1.37,C.cobre,12);
    const sec = enrolar(secundario,.71,C.sul,7);
    const materialPrim = prim.material;
    const quente = mat(0xc47943,{emissive:0xc47943,emissiveIntensity:.9});
    for(const x of [-1.5,-.91,.35,.93]) {
      cilindro(buchas,C.creme,.10,.64,x,3.12,0);
      for(let i=0;i<4;i++) cilindro(buchas,C.creme,.18-i*.013,.071,x,2.91+i*.127,0);
      cilindro(buchas,C.cobre,.074,.13,x,3.53,0);
    }
    for (let i=0;i<8;i++) caixa(radiador,C.salvia,.71,1.79,.062,1.95,1.52,-.61+i*.16);
    for(const y of [.57,2.46]) caixa(radiador,C.metal,.75,.13,1.22,1.95,y,-.04);
    const o = new T.CatmullRomCurve3([[.76,.46,.63],[1.95,.55,.60],[2.18,1.6,.61],[1.97,2.56,.61],
      [.73,2.59,.61],[-.52,2.52,.66],[-.74,1.32,.68],[-.65,.51,.68]].map(p=>new T.Vector3(...p)),true);
    mesh(oleo,new T.TubeGeometry(o,64,.105,8,true),0xa8c8d4,vidro);
    const trajetos = [-1.50,.93].map((x,i) => new T.CatmullRomCurve3([[x,3.53,.02],[x,2.87,.09],[i? .71:-1.37,2.63,.38],[i? .71:-1.37,2.05,.49]].map(p=>new T.Vector3(...p))));
    trajetos.forEach(p => mesh(corrente,new T.TubeGeometry(p,20,.035,8,false),C.cobre));
    const bola=new T.SphereGeometry(.051,8,6);
    const amostras=Array.from({length:24},()=>mesh(oleo,bola,C.sul,{emissive:C.sul,emissiveIntensity:.5}));
    const pulsos=trajetos.map(()=>Array.from({length:7},()=>mesh(corrente,bola,C.amarelo,{emissive:C.amarelo,emissiveIntensity:.8})));
    const entrada=medidor(medidores,-.87,2.76,1.10,.255), saida=medidor(medidores,.32,2.76,1.10,.255);
    function atualizar(t,controles={}) {
      const e=calcularEstado(tipo,t,controles);
      entrada.rotation.z=1.88-3.63*e.entrada;
      saida.rotation.z=1.88-3.63*e.saida;
      amostras.forEach((m,i)=>m.position.copy(o.getPoint(fase(i/amostras.length + t*e.fluxo))));
      pulsos.forEach((lista,j)=>lista.forEach((m,i)=>{
        m.visible=(j?e.saida:e.entrada)>.02;
        m.position.copy(trajetos[j].getPoint(fase(i/lista.length + t*.62)));
      }));
      prim.material=e.calor>0?quente:materialPrim;
      quente.emissiveIntensity=.86*e.calor;
      sec.scale.x=1+.004*e.saida*Math.sin(t*16);
      return e;
    }
    const pontos = Object.freeze({ centro: [0,1.55,0], nucleo: [-.33,1.51,-.10], primario: [-1.37,1.51,.1], secundario: [.71,1.51,.1], buchas: [-.3,3.4,0], oleo: [1.95,1.5,.6], medidores: [-.26,2.76,1.15], entrada: [-1.50,3.53,.02], saida: [.93,3.53,.02] });
    const pois = Object.freeze(Object.keys(pontos));
    const portas = Object.freeze(['entrada','saida']);
    function pontoInteresse(id) {
      const ponto = pontos[id];
      if (Array.isArray(ponto)) return g.localToWorld(new T.Vector3(...ponto));
      return grupos[id]?.getWorldPosition(new T.Vector3()) ?? null;
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, pois, portas, atualizar,
      componente: id => Object.hasOwn(grupos, id) ? grupos[id] : null,
      pontoInteresse, descartar() {
        for (const geo of geos) geo.dispose();
        for (const material of mats.values()) material.dispose();
      } };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03013TransformadorV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03013TransformadorV1"]=a;})();
;(function(){if(typeof K["MPM03013TransformadorV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

;
/* Separate stage for standalone models. Does not modify module bytes, scale or animation. */
(function(){'use strict';
const T=window.THREE;
function install(ns,globalExport){
 const api=K[ns];if(!api||typeof api.criar!=='function')throw Error('Factory missing');
 const wrapper=Object.freeze({...api,criar:function(){
   const a=globalExport?api.criar({THREE:T}):api.criar();
   const original=a.g||a.grupo||a.root;
   if(!original?.isObject3D||typeof a.atualizar!=='function')throw Error('Factory incompatible');
   a.atualizar(0);original.updateWorldMatrix(true,true);
   const b=new T.Box3().setFromObject(original),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   if(b.isEmpty()||![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite)||Math.max(...size.toArray())>200)throw Error('Invalid model bounds');
   const stage=new T.Group();stage.name='expanded-model-stage';K.scene.add(stage);
   if(original.parent)original.removeFromParent();stage.add(original);
   const tabletop=Math.max(size.x,size.y,size.z)<1.1;
   const surfaceY=tabletop?.94:0;
   stage.position.set(-center.x,surfaceY-b.min.y,-center.z);
   const mesh=(w,h,d,x,y,z,color,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.85}));m.name=name;m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;K.scene.add(m);return m;};
   const floor=mesh(Math.max(8,size.x+6),.12,Math.max(8,size.z+6),0,-.06,0,0x849691,'expanded-physical-floor');
   let stand=null;if(tabletop){stand=mesh(Math.max(.65,size.x+.22),.94,Math.max(.55,size.z+.22),0,.47,0,0x697e7c,'expanded-display-plinth');}
   stage.updateWorldMatrix(true,true);
   // The executor points to the real floor mesh; model bounds never include furniture.
   const out={...a,g:stage,_expandedFloor:floor,_expandedStand:stand,_expandedPresentation:{tabletop,surfaceY,translation:stage.position.toArray(),scaleUnchanged:true},atualizar:t=>a.atualizar(t)};
   // Preserve live state: some M02 modules use a getter, others a method.
   if ('estado' in a) out.estado=(...args)=>typeof a.estado==='function'?a.estado(...args):a.estado;
   if(typeof a.indicadores==='function')out.indicadores=(...args)=>a.indicadores(...args);
   return out;
 }});
 K[ns]=wrapper;if(K[ns]!==wrapper)throw Error('Factory cannot be adapted');
}
window.AutoShortsExpandedStageV1=Object.freeze({install});
})();

;

;window.AutoShortsExpandedStageV1.install("MPM03013TransformadorV1",true);
