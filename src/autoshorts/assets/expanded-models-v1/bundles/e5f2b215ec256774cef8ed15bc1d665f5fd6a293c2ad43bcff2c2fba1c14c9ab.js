;(function(){if(Object.hasOwn(K,"MPM03055PrensaTiposMoveisV1")||Object.hasOwn(window,"MPM03055PrensaTiposMoveisV1"))throw Error("Expanded namespace occupied: "+"MPM03055PrensaTiposMoveisV1");})();
/* Acervo 3D: MPM03055PrensaTiposMoveisV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03055PrensaTiposMoveisV1 && root.MPM03055PrensaTiposMoveisV1 !== api) throw Error('namespace ocupado'); root.MPM03055PrensaTiposMoveisV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "estrutura", "fuso", "platina", "carro", "rama", "tinteiros", "folha", "indicador"]);
  const efeitos = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "curso_interrompido"]);
  const TAU = 2 * Math.PI;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const numero = (n, padrao, min, max) => Number.isFinite(n) ? clamp(n, min, max) : padrao;
  const ciclo = x => x - Math.floor(x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae,
    cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a, brasa: 0xc47943,
    azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  });
  const { creme, salvia, petroleo, escuro, metal, amarelo, brasa, vermelho } = C;

  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: numero(c.comando, defaults.comando, 0, 1),
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const tempo = ativo ? t * c.comando : 0;
    const u=ciclo(.09+tempo/6.6);
    const tra=clamp((u-.22)/.17)*clamp((.91-u)/.19);
    const baixa=falhou ? .19 : clamp((u-.44)/.15)*clamp((.75-u)/.12);
    const abre=u<.48?clamp((.48-u)/.10):clamp((u-.75)/.14);
    return {ativo,falhou,tempo,u,tra,baixa,abre:clamp(abre),impressa:!falhou&&u>.61};
  }

  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), dl = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(clamp(a.x, -w / 2 + b, w / 2 - b), clamp(a.y, -h / 2 + b, h / 2 - b), clamp(a.z, -d / 2 + b, d / 2 - b));
      dl.subVectors(a, q);
      if (dl.lengthSq() > 1e-12) {
        dl.normalize();
        a.copy(q).addScaledVector(dl, b);
        n.setXYZ(i, dl.x, dl.y, dl.z);
      }
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true;
    n.needsUpdate = true;
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03055PrensaTiposMoveisV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }
    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const mats = new Map(), geos = new Set();
    const aco = Object.freeze({ roughness: .46, metalness: .28 });
    function malha(q, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent;
      m.receiveShadow = true;
      q.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op) {
      return malha(q, bloco(T, w, h, d), cor, x, y, z, op);
    }
    function cilindro(q, cor, r, h, x, y, z, eixo = 'y', rBase = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, rBase, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, tubo, x, y, z, eixo = 'z', arco = TAU) {
      const m = malha(q, new T.TorusGeometry(r, tubo, 6, 30, arco), cor, x, y, z, aco);
      if (eixo === 'y') m.rotation.x = -Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    const vetor = a => new T.Vector3(...a);
    function barra(q, cor, w, d, a, b) {
      const meio = vetor(a).lerp(vetor(b), .5);
      const direcao = vetor(b).sub(vetor(a));
      const m = caixa(q, cor, w, direcao.length(), d, ...meio.toArray());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direcao.normalize());
      return m;
    }
    const curva = pontos => new T.CatmullRomCurve3(pontos.map(vetor));
    function tubo(q, cor, r, pontos, op = {}, segmentos = 26) {
      return malha(q, new T.TubeGeometry(curva(pontos), segmentos, r, 8, false), cor, 0, 0, 0, op);
    }
    const parafuso = (q, x, y, z, eixo = 'z', r = .043) => cilindro(q, metal, r, .039, x, y, z, eixo, r, 6);
    function base(w, d) {
      for (const z of [-d / 2 + .12, d / 2 - .12]) {
        caixa(p.base, petroleo, w, .15, .24, 0, .075, z);
        caixa(p.base, salvia, w - .12, .041, .21, 0, .165, z);
        for (const x of [-w / 2 + .17, w / 2 - .17]) parafuso(p.base, x, .202, z, 'y');
      }
      for (const x of [-w / 2 + .31, w / 2 - .31]) caixa(p.base, petroleo, .23, .15, d - .18, x, .084, 0);
    }
    function medidor(q, x, y, z, r = .23, cor = vermelho) {
      const m = grupo(q, x, y, z);
      cilindro(m, petroleo, r, .10, 0, 0, 0, 'z');
      cilindro(m, creme, r * .88, .025, 0, 0, .058, 'z', r * .88, 32);
      anel(m, amarelo, r * .93, .014, 0, 0, .076);
      for (let i = 0; i < 8; i++) {
        const marca = grupo(m, 0, 0, .080);
        marca.rotation.z = 2.12 - i * .605;
        caixa(marca, i >= 6 ? brasa : escuro, .018, r * .18, .016, 0, r * .72, 0);
      }
      const agulha = grupo(m, 0, 0, .101);
      caixa(agulha, cor, .021, r * .74, .018, 0, r * .28, 0);
      cilindro(m, metal, r * .14, .027, 0, 0, .122, 'z');
      return agulha;
    }
    const lerMedidor = (agulha, nivel) => { agulha.rotation.z = 2.12 - 4.24 * clamp(nivel); };
    const esfera = new T.SphereGeometry(1, 8, 6);
    function pontos(q, n, cor, geo = esfera, brilho = .24) {
      return Array.from({ length: n }, () => malha(q, geo, cor, 0, 0, 0, brilho ? { emissive: cor, emissiveIntensity: brilho } : {}));
    }

    base(4.18,2.26);
    const madeira=0xa27a57, escura=0x785641, ferro=0x46514d, latao=0xbe995e;
    for(const x of [-.78,1.02]){
      caixa(p.estrutura,madeira,.27,2.54,.40,x,1.43,-.42);
      caixa(p.estrutura,escura,.37,.25,.53,x,.32,-.42);
      caixa(p.estrutura,ferro,.43,.115,.52,x,.207,-.42);
      for(const y of [.45,1.23,2.44,2.74]){
        caixa(p.estrutura,escura,.304,.101,.434,x,y,-.419);
        parafuso(p.estrutura,x,y,-.177,'z',.046);
      }
      for(const dx of [-.086,.044]){
        barra(p.estrutura,0xb18a63,.016,.018,[x+dx,.56,-.212],[x+dx+.015,2.51,-.212]);
      }
    }
    caixa(p.estrutura,madeira,2.55,.29,.55,.12,2.82,-.36);
    for(const x of [-.66,.90]) barra(p.estrutura,escura,.149,.178,[x,2.41,-.37],[x*.67,2.74,-.37]);
    caixa(p.estrutura,amarelo,2.42,.050,.064,.12,2.95,-.055);
    caixa(p.estrutura,ferro,2.70,.15,.68,.12,1.10,-.22);
    for(const x of [-.76,1.00]) caixa(p.estrutura,madeira,.36,.86,.41,x,.65,-.31);
    const SX=.19,SZ=.30;
    cilindro(p.fuso,ferro,.217,.253,SX,2.68,SZ);
    anel(p.fuso,amarelo,.217,.032,SX,2.803,SZ,'y');
    barra(p.fuso,ferro,.23,.28,[SX,2.76,-.34],[SX,2.76,SZ]);
    const fuso=grupo(p.fuso,SX,0,SZ);
    cilindro(fuso,latao,.096,1.09,0,0,0);
    const rosca=Array.from({length:61},(_,i)=>{
      const a=i*TAU/12;
      return [.116*Math.cos(a),-.47+i*.0156,.116*Math.sin(a)];
    });
    tubo(fuso,latao,.027,rosca,aco,60);
    cilindro(fuso,ferro,.165,.171,0,.28,0);
    barra(fuso,madeira,.083,.083,[-.83,.30,0],[.83,.30,0]);
    for(const x of [-.84,.84]){
      const pomel=malha(fuso,esfera,latao,x,.30,0,aco);
      pomel.scale.set(.112,.104,.100);
    }
    const platina=grupo(p.platina,SX,0,SZ);
    caixa(platina,ferro,1.45,.18,1.18,0,0,-.023);
    caixa(platina,latao,1.36,.053,1.11,0,-.109,-.022);
    caixa(platina,amarelo,1.40,.051,.055,0,-.060,.565);
    for(const x of [-.58,.58]) for(const z of [-.47,.46]) parafuso(platina,x,.117,z,'y',.039);
    cilindro(platina,latao,.169,.158,0,.142,0);
    for(const x of [-.52,.52]) barra(platina,escura,.097,.128,[x,.108,-.36],[x*.63,.212,-.14]);
    for(const z of [-.37,.52]){
      caixa(p.carro,ferro,3.69,.10,.096,-.04,1.19,z);
      for(const x of [-1.78,-.84,.20,1.17,1.67]) parafuso(p.carro,x,1.257,z,'y',.031);
    }
    const carro=grupo(p.carro);
    caixa(carro,madeira,1.63,.142,1.092,0,1.281,.08);
    for(const x of [-.66,.66]) for(const z of [-.43,.53]) cilindro(carro,ferro,.064,.080,x,1.218,z,'z',.064,12);
    caixa(carro,latao,.194,.066,.171,.85,1.295,.16);
    const rama=grupo(p.rama);
    caixa(rama,ferro,1.36,.054,.92,0,1.38,.11);
    for(const z of [-.353,.573]) caixa(rama,latao,1.38,.084,.062,0,1.42,z);
    for(const x of [-.65,.65]) caixa(rama,latao,.062,.081,.95,x,1.42,.105);
    for(let i=0;i<40;i++){
      const x=-.46+(i%8)*.127,z=-.224+.16*Math.floor(i/8);
      caixa(rama,i%3?metal:0x899591,.104,.079,.12,x,1.428,z);
      caixa(rama,ferro,.068+.018*(i%2),.015,.043,x-.007,1.472,z+.005);
    }
    for(const x of [-.535,.55]) caixa(rama,madeira,.078,.09,.40,x,1.428,.117);

    const quadro=grupo(p.folha);
    caixa(quadro,madeira,1.36,.057,.91,0,0,.450);
    caixa(quadro,0xeee2c4,1.26,.026,.813,0,-.046,.450);
    for(const x of [-.653,.653]) caixa(quadro,latao,.046,.071,.89,x,.016,.45);
    for(const z of [.882,.024]) caixa(quadro,amarelo,1.34,.040,.043,0,.029,z);
    const marcas=grupo(quadro);
    for(let i=0;i<22;i++){
      const x=-.43+(i%4)*.246,z=.721-Math.floor(i/4)*.105;
      caixa(marcas,0x63564a,.124+.046*((i*7)%3),.008,.028,x,-.062,z);
    }
    for(const x of [-.57,.57]) cilindro(quadro,latao,.053,.110,x,0,.003,'x');

    caixa(p.tinteiros,ferro,.68,.12,.62,1.61,1.07,.08);
    barra(p.tinteiros,madeira,.115,.147,[1.61,.26,.045],[1.61,1.05,.08]);
    const tinta=Array.from({length:2},(_,i)=>{
      const q=grupo(p.tinteiros,1.51+i*.23,0,0);
      const bola=malha(q,esfera,0x5f5549,0,0,0);
      bola.scale.set(.128,.072,.123);
      anel(q,latao,.108,.020,0,.023,0,'y');
      cilindro(q,madeira,.044,.24,0,.16,0);
      return q;
    });
    const agulha=medidor(p.indicador,1.53,2.71,.19,.229);
    barra(p.indicador,ferro,.071,.081,[1.02,2.42,-.18],[1.52,2.67,.17]);

    const poses = [];
    g.traverse(o => {
      if (o.isMesh) poses.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, orientacao, tamanho] of poses) {
        m.position.copy(pos);
        m.quaternion.copy(orientacao);
        m.scale.copy(tamanho);
        m.visible = true;
      }
      const x=lerp(-1.03,.19,e.tra);
      carro.position.x=x;
      rama.position.x=x;
      quadro.position.set(x,1.52,-.323);
      quadro.rotation.x=-e.abre*1.19;
      marcas.visible=e.impressa;
      fuso.position.y=2.51-.46*e.baixa;
      fuso.rotation.y=e.baixa*6.4;
      platina.position.y=1.97-.298*e.baixa;
      const passa=clamp((e.u-.12)/.18)*clamp((.38-e.u)/.11);
      tinta.forEach((q,i)=>{
        q.position.set(lerp(1.48+i*.26,x-.39+i*.43,passa),1.21+.31*passa,.08+.29*passa);
        q.rotation.x=.15*Math.sin(e.tempo*11+i)*passa;
      });
      lerMedidor(agulha,e.baixa);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada_papel", "saida_folha"]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const material of mats.values()) material.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03055PrensaTiposMoveisV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03055PrensaTiposMoveisV1"]=a;})();
;(function(){if(typeof K["MPM03055PrensaTiposMoveisV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03055PrensaTiposMoveisV1",true);
