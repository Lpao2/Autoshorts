;(function(){if(Object.hasOwn(K,"MPM03044ElevadorVoxelV1")||Object.hasOwn(window,"MPM03044ElevadorVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03044ElevadorVoxelV1");})();
/* Acervo 3D: MPM03044ElevadorVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03044ElevadorVoxelV1 && root.MPM03044ElevadorVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03044ElevadorVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","estrutura","andares","guias","cabine","contrapeso","cabos","polia","motor","indicador"]);
  const portas = Object.freeze(["andares"]);
  const falhas = Object.freeze(['nenhuma', 'bloqueio']);
  const defaults = Object.freeze({ duracao: 120, ligado: true, falha: 'nenhuma', comando: 1 });
  const C = Object.freeze({
    petroleo: 0x394f4d, piso: 0x172339, escuro: 0x41586c, cinza: 0x677d8c,
    aco: 0x91abba, branco: 0xe8f4ff, azul: 0x44bbf0, marinho: 0x255c98,
    ciano: 0x64dafa, verde: 0x5bdb91, amarelo: 0xfdd16c, laranja: 0xff9659,
    vermelho: 0xf46b70, roxo: 0xae91f5, cobre: 0xc88c5d, madeira: 0x976545,
    palha: 0xd99f4c, milho: 0xf7d168, claro: 0xd5ae77, argila: 0x9d6b3f,
  });
  const limite = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const volta = n => n - Math.floor(n);
  function rampa(n, a, b) {
    const u = limite((n - a) / (b - a));
    return u * u * (3 - 2 * u);
  }

  function normalizar(controles) {
    const c = controles || {};
    return {
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const defeito = ativo && c.falha === 'bloqueio';
    const fase = volta(tempo / 8);
    const curso = rampa(fase, .04, .22) + rampa(fase, .37, .54) - 2 * rampa(fase, .70, .98);
    const altura = Math.round(4 + 9 * (defeito ? .55 : curso));
    const abertura = ativo && !defeito ? 3 * (rampa(fase, .22, .26) - rampa(fase, .32, .37)
      + rampa(fase, .54, .58) - rampa(fase, .65, .70)) : 0;
    return { ativo, tempo, defeito, fase, altura, abertura };
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03044ElevadorVoxelV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, id = '') {
      const q = new T.Group();
      q.name = id;
      pai.add(q);
      return q;
    }
    const p = Object.fromEntries([...partes, 'fluxo'].map(id => [id, grupo(g, id)]));
    const geo = new T.BoxGeometry(.1, .1, .1);
    const mats = new Map();

    function material(cor, luz = false) {
      const chave = cor + (luz ? ':luz' : '');
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({
          color: C[cor], roughness: .83, metalness: 0,
          emissive: luz ? C[cor] : 0, emissiveIntensity: luz ? .58 : 0,
        }));
      }
      return mats.get(chave);
    }

    // Cada unidade inteira é um voxel de 0,1 m. Volumes retangulares coalescem células da mesma cor.
    // x, y, z indicam o canto inferior de um bloco, não seu centro.
    function mover(m, x, y, z) {
      m.position.set((Math.round(x) + m.scale.x / 2) / 10,
        (Math.round(y) + m.scale.y / 2) / 10, (Math.round(z) + m.scale.z / 2) / 10);
    }

    function bloco(pai, cor, x, y, z, w = 1, h = 1, d = 1, luz = false) {
      const m = new T.Mesh(geo, material(cor, luz));
      m.scale.set(w, h, d);
      mover(m, x, y, z);
      m.castShadow = !luz;
      m.receiveShadow = !luz;
      pai.add(m);
      return m;
    }

    function deslocar(q, x, y, z) {
      q.position.set(Math.round(x) / 10, Math.round(y) / 10, Math.round(z) / 10);
    }

    function painel(x, y, z, cores) {
      bloco(p.indicador, 'piso', x, y, z, 2 + 2 * cores.length, 4, 2);
      bloco(p.indicador, 'aco', x, y + 3, z + 2, 2 + 2 * cores.length, 1, 1);
      const leds = cores.map((cor, i) => bloco(p.indicador, cor, x + 1 + i * 2, y + 1, z + 2, 1, 2, 1, true));
      return (indice, alerta) => leds.forEach((m, i) => {
        m.material = i === indice ? material(alerta ? 'vermelho' : cores[i], true) : material('escuro');
      });
    }

    bloco(p.base, 'petroleo', -21, 0, -8, 40, 2, 17);
    bloco(p.base, 'escuro', -20, 2, -7, 38, 1, 15);
    for (const x of [-20, -12, 4, 16]) bloco(p.base, 'cinza', x, 1, 9, 3, 1, 1);
    for (const x of [-10, -3, 5, 10]) bloco(p.base, 'cobre', x, 3, -1, 2, 1, 2);

    for (const x of [-14, 13]) {
      bloco(p.estrutura, 'escuro', x, 3, -7, 2, 34, 3);
      bloco(p.estrutura, 'aco', x, 3, 5, 2, 34, 2);
      bloco(p.estrutura, 'amarelo', x, 3, 7, 1, 34, 1);
      for (const y of [4, 13, 22, 31, 35]) {
        bloco(p.estrutura, 'marinho', x, y, -4, 2, 2, 9);
        bloco(p.estrutura, 'escuro', x - 1, y, 7, 3, 2, 1);
      }
    }
    bloco(p.estrutura, 'marinho', -14, 36, -7, 29, 2, 5);
    bloco(p.estrutura, 'amarelo', -14, 37, 7, 29, 1, 1);
    for (const x of [-14, -5, 4, 13]) bloco(p.estrutura, 'aco', x, 36, -2, 2, 2, 9);
    bloco(p.estrutura, 'escuro', -14, 30, -7, 29, 2, 2);
    for (const y of [4, 13, 22]) {
      bloco(p.andares, 'cinza', -21, y - 1, 0, 7, 1, 9);
      bloco(p.andares, 'amarelo', -21, y - 1, 9, 7, 1, 1);
      bloco(p.andares, 'piso', -21, y, 1, 6, 7, 1);
      for (const x of [-20, -17]) {
        bloco(p.andares, 'aco', x - 1, y, 2, 3, 6, 1);
        bloco(p.andares, 'marinho', x, y + 1, 3, 1, 4, 1);
      }
    }
    for (const x of [-12, 1, 5, 11]) {
      bloco(p.guias, 'aco', x, 3, -2, 1, 28, 1);
      for (const y of [6, 12, 18, 24, 29]) {
        bloco(p.guias, 'cinza', x, y, -5, 1, 1, 3);
        bloco(p.guias, 'branco', x, y, -1);
      }
    }
    bloco(p.cabine, 'marinho', -11, -1, -2, 12, 1, 8);
    bloco(p.cabine, 'azul', -11, 7, -2, 12, 1, 8);
    bloco(p.cabine, 'marinho', -10, 0, -2, 10, 7, 1);
    for (const x of [-11, 0]) {
      bloco(p.cabine, 'azul', x, 0, -2, 1, 7, 8);
      bloco(p.cabine, 'amarelo', x, 0, 6, 1, 8, 1);
    }
    for (let x = -10; x < 0; x += 2) bloco(p.cabine, x % 4 ? 'cinza' : 'aco', x, 0, 0, 2, 1, 6);
    bloco(p.cabine, 'amarelo', -10, 0, 6, 10, 1, 1);
    bloco(p.cabine, 'branco', -8, 6, -1, 6, 1, 1);
    bloco(p.cabine, 'aco', -6, 8, 1, 4, 1, 3);
    const porta = grupo(p.cabine);
    for (const x of [-10, -8, -6]) {
      bloco(porta, 'escuro', x, 1, 5, 1, 4, 1);
      bloco(porta, 'aco', x, 5, 5, 2, 1, 1);
    }
    bloco(p.contrapeso, 'marinho', 6, 0, 0, 5, 7, 4);
    for (const y of [0, 2, 4, 6]) {
      bloco(p.contrapeso, 'aco', 6, y, 4, 5, 1, 1);
      bloco(p.contrapeso, 'cobre', 8, y, 5);
    }
    bloco(p.contrapeso, 'amarelo', 7, 7, 1, 3, 1, 3);
    const posCabos = [-5, -3, 7, 9];
    const cabos = posCabos.map(x => bloco(p.cabos, 'cinza', x, 12, 2));
    bloco(p.cabos, 'cinza', -5, 33, 2, 15, 1, 1);
    bloco(p.cabos, 'aco', -4, 34, 2, 12, 1, 1);
    bloco(p.polia, 'cobre', -4, 31, 3, 12, 2, 3);
    bloco(p.polia, 'cobre', -3, 30, 3, 10, 4, 2);
    bloco(p.polia, 'cobre', -1, 29, 3, 6, 6, 1);
    bloco(p.polia, 'escuro', -2, 31, 6, 8, 2, 1);
    bloco(p.polia, 'escuro', 1, 30, 6, 2, 1, 1);
    bloco(p.polia, 'escuro', 1, 33, 6, 2, 1, 1);
    bloco(p.polia, 'aco', 1, 31, 7, 2, 2, 1);
    const marcas = Array.from({ length: 4 }, () => bloco(p.polia, 'amarelo', 0, 0, 7));
    bloco(p.motor, 'marinho', 8, 29, 3, 9, 6, 4);
    bloco(p.motor, 'amarelo', 8, 35, 3, 9, 1, 4);
    for (const x of [8, 10, 12, 14, 16]) bloco(p.motor, 'azul', x, 29, 7, 1, 6, 1);
    bloco(p.motor, 'aco', 14, 30, 8, 3, 4, 2);
    bloco(p.motor, 'cobre', 7, 31, 4, 1, 2, 2);
    const sinal = painel(12, 17, 8, ['ciano', 'ciano', 'ciano']);
    const pulsos = Array.from({ length: 6 }, () => bloco(p.fluxo, 'amarelo', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const yPeso = 27 - e.altura;
      deslocar(p.cabine, 0, e.altura, 0);
      deslocar(porta, e.abertura, 0, 0);
      deslocar(p.contrapeso, 0, yPeso, 0);
      cabos.forEach((m, i) => {
        const inicio = i < 2 ? e.altura + 9 : yPeso + 8;
        m.scale.y = 33 - inicio;
        mover(m, posCabos[i], inicio, 2);
      });
      marcas.forEach((m, i) => {
        const a = i * Math.PI / 2 + .47 * (e.altura - 4);
        mover(m, 1.5 + 4.4 * Math.cos(a), 31.5 + 2.3 * Math.sin(a), 7);
      });
      sinal(limite(Math.round((e.altura - 4) / 9), 0, 2), e.defeito);
      pulsos.forEach((m, i) => {
        const sentido = e.fase < .70 ? 1 : -1;
        const u = volta(sentido * e.tempo * .9 + i / pulsos.length);
        mover(m, -5, e.altura + 9 + (23 - e.altura) * u, 3);
        m.visible = e.ativo && !e.defeito;
      });
      return e;
    }

    const pois = Object.freeze(['centro', ...partes]);
    function componente(id) { return Object.hasOwn(p, id) ? p[id] : null; }
    function pontoInteresse(id) {
      const q = id === 'centro' ? g : componente(id);
      return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
    }
    function descartar() {
      g.removeFromParent();
      geo.dispose();
      mats.forEach(m => m.dispose());
    }

    atualizar(0);
    return { g, grupo: g, partes: p, pois, portas, atualizar, componente, pontoInteresse, descartar };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03044ElevadorVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03044ElevadorVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03044ElevadorVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03044ElevadorVoxelV1",true);
