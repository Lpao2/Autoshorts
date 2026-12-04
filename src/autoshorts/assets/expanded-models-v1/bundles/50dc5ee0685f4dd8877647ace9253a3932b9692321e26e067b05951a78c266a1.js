;(function(){if(Object.hasOwn(K,"MPM03047VagoneteDesvioVoxelV1")||Object.hasOwn(window,"MPM03047VagoneteDesvioVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03047VagoneteDesvioVoxelV1");})();
/* Acervo 3D: MPM03047VagoneteDesvioVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03047VagoneteDesvioVoxelV1 && root.MPM03047VagoneteDesvioVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03047VagoneteDesvioVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","trilhos","agulhas","alavanca","moega","vagonete","batentes","indicador"]);
  const portas = Object.freeze(["moega","batentes"]);
  const falhas = Object.freeze(['nenhuma', 'desvio_travado']);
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
    const defeito = ativo && c.falha === 'desvio_travado';
    const ciclo = tempo / 6.2;
    const fase = volta(ciclo);
    const rota = Math.floor(ciclo) % 2;
    const x = defeito ? -17 + 9 * rampa(fase, .17, .37)
      : -17 + 36 * (rampa(fase, .17, .55) - rampa(fase, .65, .99));
    const ramal = rota * (rampa(fase, .06, .16) - rampa(fase, .92, 1));
    const comporta = ativo ? rampa(fase, .01, .04) - rampa(fase, .13, .17) : 0;
    return { ativo, tempo, defeito, fase, rota, x: Math.round(x), ramal, comporta };
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03047VagoneteDesvioVoxelV1';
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


    bloco(p.base, 'petroleo', -27, 0, -13, 54, 2, 27);
    bloco(p.base, 'piso', -26, 2, -12, 52, 2, 25);
    bloco(p.base, 'argila', -26, 4, -11, 52, 2, 23);
    bloco(p.base, 'escuro', -25, 6, -11, 50, 2, 22);
    bloco(p.base, 'cinza', -23, 8, -10, 46, 1, 20);
    for (let x = -24; x < 24; x += 4) {
      bloco(p.base, 'madeira', x, 4 + (x % 3 + 3) % 3, 12, 2, 1, 1);
      bloco(p.base, 'aco', x, 7, 11, 1, 1, 1);
    }

    function centroRamal(x) {
      return Math.min(7, -4 + Math.max(0, Math.round((x + 6) * .65)));
    }
    for (let x = -24; x <= 23; x += 3) {
      bloco(p.trilhos, 'madeira', x, 9, -8, 2, 1, 8);
      if (x >= 0) bloco(p.trilhos, 'madeira', x, 9, Math.max(0, centroRamal(x) - 4),
        2, 1, Math.min(8, centroRamal(x) + 4));
    }
    for (const z of [-7, -2]) {
      bloco(p.trilhos, 'aco', -25, 10, z, 19, 1, 1);
      bloco(p.trilhos, 'aco', 4, 10, z, 21, 1, 1);
    }
    for (let x = 0; x <= 13; x++) {
      const z = centroRamal(x);
      bloco(p.trilhos, 'cobre', x, 10, z + 2);
      if (z - 3 > -1) bloco(p.trilhos, 'cobre', x, 10, z - 3);
    }
    for (const z of [4, 9]) bloco(p.trilhos, 'cobre', 14, 10, z, 11, 1, 1);
    const agulhas = [-7, -2].map(z =>
      Array.from({ length: 10 }, (_, i) => bloco(p.agulhas, 'amarelo', -6 + i, 10, z)));
    bloco(p.alavanca, 'escuro', -7, 9, 6, 7, 3, 4);
    bloco(p.alavanca, 'azul', -6, 12, 7, 5, 2, 3);
    bloco(p.alavanca, 'aco', -6, 11, 10, 5, 2, 1);
    const barra = bloco(p.alavanca, 'cobre', -4, 9, -6, 1, 1, 12);

    for (const x of [-24, -12]) bloco(p.moega, 'escuro', x, 9, -10, 2, 16, 2);
    bloco(p.moega, 'amarelo', -24, 24, -10, 14, 1, 1);
    bloco(p.moega, 'marinho', -23, 23, -9, 12, 5, 2);
    for (const x of [-22, -14]) {
      bloco(p.moega, 'marinho', x, 24, -7, 2, 4, 6);
      bloco(p.moega, 'amarelo', x, 24, -1, 2, 4, 1);
      bloco(p.moega, 'aco', x + 1, 23, -7, 2, 1, 6);
    }
    bloco(p.moega, 'aco', -20, 22, -7, 6, 1, 6);
    bloco(p.moega, 'cobre', -19, 21, -7, 4, 1, 5);
    for (let i = 0; i < 6; i++) {
      bloco(p.moega, i % 2 ? 'roxo' : 'cinza', -20 + i, 23, -4 - i % 3, 1, 2, 1);
    }
    const comporta = bloco(p.moega, 'amarelo', -19, 20, -6, 4, 1, 4);

    bloco(p.vagonete, 'marinho', -5, 3, -3, 10, 1, 6);
    bloco(p.vagonete, 'azul', -5, 4, -3, 10, 4, 1);
    bloco(p.vagonete, 'azul', -5, 4, -2, 1, 3, 5);
    bloco(p.vagonete, 'azul', 4, 4, -2, 1, 3, 5);
    bloco(p.vagonete, 'marinho', -4, 4, 2, 8, 1, 1);
    bloco(p.vagonete, 'amarelo', -5, 5, 3, 10, 1, 1);
    for (const x of [-5, -2, 1, 4]) bloco(p.vagonete, 'azul', x, 4, 3, 1, 3, 1);
    const maos = [];
    for (const z of [-3, 2]) {
      for (const x of [-4, 2]) {
        bloco(p.vagonete, 'escuro', x, 0, z, 3, 3, 1);
        bloco(p.vagonete, 'cobre', x, 1, z + 1, 3, 1, 1);
        maos.push({ x, z: z + 2, m: bloco(p.vagonete, 'aco', x, 1, z + 2) });
      }
    }
    const minerio = Array.from({ length: 8 }, (_, i) =>
      bloco(p.vagonete, i % 3 ? 'roxo' : 'aco', -3 + (i % 4) * 2, 4, i < 4 ? -2 : 0, 1, 2 + i % 2, 2));

    for (const z of [-8, 3]) {
      bloco(p.batentes, 'escuro', 23, 11, z, 2, 3, 8);
      bloco(p.batentes, 'amarelo', 22, 13, z, 1, 1, 8);
      for (const dz of [1, 6]) bloco(p.batentes, 'cobre', 22, 11, z + dz, 1, 2, 1);
    }
    const sinal = painel(-25, 17, 8, ['ciano', 'laranja']);
    bloco(p.indicador, 'escuro', -23, 9, 8, 2, 8, 2);
    const queda = Array.from({ length: 5 }, () => bloco(p.fluxo, 'roxo', 0, 0, 0, 1, 1, 1, true));
    const rotaAtiva = Array.from({ length: 6 }, () => bloco(p.fluxo, 'ciano', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      deslocar(p.vagonete, e.x, 11, e.rota && !e.defeito ? centroRamal(e.x) : -4);
      mover(comporta, -19, 20, -6 - e.comporta * 3);
      const desvio = e.defeito ? .12 + .12 * Math.sin(e.tempo * 16) : e.ramal;
      mover(barra, -4, 9, -6 + desvio * 3);
      agulhas.forEach((linha, trilho) => linha.forEach((m, i) =>
        mover(m, -6 + i, 10, [-7, -2][trilho] + desvio * i * .6)));
      maos.forEach(({ m, x, z }) => {
        const a = e.x * .56;
        mover(m, x + 1 + Math.round(Math.cos(a)), 1 + Math.round(Math.sin(a)), z);
      });
      const nivel = e.fase < .62 ? rampa(e.fase, .03, .15) : 1 - rampa(e.fase, .62, .66);
      minerio.forEach((m, i) => { m.visible = e.defeito || nivel * minerio.length > i; });
      sinal(e.defeito ? 0 : e.rota, e.defeito);
      queda.forEach((m, i) => {
        const u = volta(e.tempo * 3 + i / queda.length);
        mover(m, -19 + i % 4, 20 - u * 4, -5 + i % 3);
        m.visible = e.comporta > .2;
      });
      rotaAtiva.forEach((m, i) => {
        const x = -6 + Math.round(volta(e.tempo * .8 + i / rotaAtiva.length) * 26);
        mover(m, x, 11, (e.rota ? centroRamal(x) : -4) + 2);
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
;(function(){const a=window["MPM03047VagoneteDesvioVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03047VagoneteDesvioVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03047VagoneteDesvioVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03047VagoneteDesvioVoxelV1",true);
