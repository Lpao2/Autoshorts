;(function(){if(Object.hasOwn(K,"MPM03045GuindasteTorreVoxelV1")||Object.hasOwn(window,"MPM03045GuindasteTorreVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03045GuindasteTorreVoxelV1");})();
/* Acervo 3D: MPM03045GuindasteTorreVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03045GuindasteTorreVoxelV1 && root.MPM03045GuindasteTorreVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03045GuindasteTorreVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","torre","lanca","contrapeso","guincho","carrinho","gancho","carga","indicador"]);
  const portas = Object.freeze(["carga"]);
  const falhas = Object.freeze(['nenhuma', 'sobrecarga']);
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
    const defeito = ativo && c.falha === 'sobrecarga';
    const fase = volta(tempo / 8.8);
    const curso = rampa(fase, .20, .43) - rampa(fase, .66, .88);
    const altura = rampa(fase, .02, .20) - rampa(fase, .43, .54)
      + rampa(fase, .57, .66) - rampa(fase, .88, .99);
    return {
      ativo, tempo, defeito, fase,
      x: Math.round(4 + (defeito ? 0 : 16 * curso)),
      y: Math.round(13 + (defeito ? 0 : 8 * altura)),
    };
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03045GuindasteTorreVoxelV1';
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


    bloco(p.base, 'petroleo', -24, 0, -8, 49, 2, 17);
    bloco(p.base, 'piso', -23, 2, -7, 47, 1, 15);
    bloco(p.base, 'cinza', -13, 3, -5, 13, 2, 11);
    for (const x of [-13, -2, 2, 18]) bloco(p.base, 'aco', x, 3, 7, 2, 1, 1);
    for (const x of [0, 16]) {
      bloco(p.base, 'escuro', x, 3, -1, 8, 1, 9);
      for (const b of [0, 7]) bloco(p.base, 'amarelo', x + b, 4, -1, 1, 1, 9);
      for (let b = 1; b < 7; b += 2) bloco(p.base, 'cinza', x + b, 3, 8, 1, 1, 1);
    }

    for (const x of [-11, -3]) {
      for (const z of [-4, 3]) bloco(p.torre, 'laranja', x, 5, z, 2, 24, 2);
    }
    for (const y of [5, 12, 19, 26]) {
      bloco(p.torre, 'amarelo', -11, y, 4, 10, 1, 1);
      bloco(p.torre, 'cobre', -11, y, -4, 10, 1, 1);
      for (const x of [-10, -3]) bloco(p.torre, 'cobre', x, y, -3, 1, 1, 7);
    }
    for (let andar = 0; andar < 3; andar++) {
      for (let i = 0; i < 7; i++) {
        bloco(p.torre, 'cobre', andar % 2 ? -9 + i : -3 - i, 6 + 7 * andar + i, 3, 1, 2, 1);
        bloco(p.torre, 'escuro', andar % 2 ? -3 - i : -9 + i, 6 + 7 * andar + i, -3, 1, 2, 1);
      }
    }
    bloco(p.torre, 'escuro', -12, 28, -5, 12, 2, 11);
    bloco(p.torre, 'aco', -10, 30, -4, 8, 1, 9);
    bloco(p.torre, 'marinho', -11, 25, 5, 5, 4, 3);
    bloco(p.torre, 'azul', -10, 26, 8, 3, 2, 1);

    bloco(p.lanca, 'laranja', -22, 30, 1, 47, 2, 3);
    bloco(p.lanca, 'amarelo', -22, 30, 4, 47, 1, 1);
    bloco(p.lanca, 'aco', -21, 32, -4, 46, 1, 2);
    bloco(p.lanca, 'laranja', -22, 36, 1, 47, 1, 3);
    for (let i = 0; i < 7; i++) {
      const x = -20 + 6 * i;
      bloco(p.lanca, 'cobre', x, 32, 2, 1, 4, 1);
      for (let j = 0; j < 5; j++) {
        bloco(p.lanca, 'amarelo', x + j + 1, 32 + (i % 2 ? 3 - Math.min(j, 3) : Math.min(j, 3)), 2);
      }
    }
    bloco(p.lanca, 'amarelo', 23, 32, 2, 2, 4, 1);
    bloco(p.lanca, 'laranja', -9, 37, 0, 4, 2, 4);
    bloco(p.lanca, 'amarelo', -8, 39, 1, 2, 1, 2);

    bloco(p.contrapeso, 'escuro', -22, 24, -2, 9, 1, 8);
    for (const y of [25, 27, 29]) {
      bloco(p.contrapeso, 'aco', -21, y, -2, 7, 1, 7);
      bloco(p.contrapeso, 'cinza', -21, y + 1, -1, 7, 1, 5);
      for (const x of [-20, -16]) bloco(p.contrapeso, 'cobre', x, y, 5, 1, 1, 1);
    }
    bloco(p.guincho, 'marinho', -16, 32, 4, 6, 4, 3);
    for (const x of [-16, -14, -12]) bloco(p.guincho, 'azul', x, 32, 7, 1, 4, 1);
    bloco(p.guincho, 'aco', -10, 33, 5, 2, 2, 2);
    bloco(p.guincho, 'cobre', -8, 32, 4, 5, 4, 3);
    for (const x of [-8, -5]) bloco(p.guincho, 'amarelo', x, 32, 7, 1, 4, 1);
    const sulco = bloco(p.guincho, 'escuro', -7, 33, 7, 2, 1, 1);

    bloco(p.carrinho, 'marinho', -3, 28, 2, 7, 2, 5);
    bloco(p.carrinho, 'amarelo', -3, 28, 7, 7, 1, 1);
    for (const x of [-3, 2]) {
      bloco(p.carrinho, 'aco', x, 29, 5, 2, 2, 3);
      bloco(p.carrinho, 'piso', x, 30, 8);
    }
    const fio = bloco(p.gancho, 'aco', 0, 14, 5);
    const moito = grupo(p.gancho);
    bloco(moito, 'marinho', -2, 0, 4, 5, 2, 3);
    bloco(moito, 'amarelo', -2, 0, 7, 5, 1, 1);
    bloco(moito, 'aco', 0, -2, 5, 1, 2, 1);
    bloco(moito, 'aco', 0, -3, 5, 3, 1, 1);
    bloco(moito, 'cobre', 2, -2, 5);
    for (const lado of [-1, 1]) {
      for (let i = 0; i < 3; i++) bloco(moito, 'cinza', 1 + lado * (i + 1), -4 - i, 5);
    }

    bloco(p.carga, 'madeira', -3, -9, 1, 7, 1, 7);
    bloco(p.carga, 'azul', -3, -8, 2, 4, 3, 5);
    bloco(p.carga, 'marinho', 1, -8, 2, 3, 2, 5);
    for (const x of [-2, 2]) bloco(p.carga, 'claro', x, -8, 7, 1, 3, 1);
    const sinal = painel(-13, 17, 5, ['verde', 'verde', 'amarelo']);
    const pulsos = Array.from({ length: 6 }, () => bloco(p.fluxo, 'amarelo', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      deslocar(p.carrinho, e.x, 0, 0);
      deslocar(p.gancho, e.x, 0, 0);
      deslocar(moito, 0, e.y, 0);
      deslocar(p.carga, e.x, e.y, 0);
      fio.scale.y = 28 - (e.y + 2);
      mover(fio, 0, e.y + 2, 5);
      mover(sulco, -7, 32 + (e.y - 13) % 4, 7);
      sinal(limite(Math.floor((e.x - 4) / 6), 0, 2), e.defeito);
      pulsos.forEach((m, i) => {
        const u = volta(e.tempo * .85 + i / pulsos.length);
        mover(m, e.x, e.y + 2 + (25 - e.y) * u, 6);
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
;(function(){const a=window["MPM03045GuindasteTorreVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03045GuindasteTorreVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03045GuindasteTorreVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03045GuindasteTorreVoxelV1",true);
