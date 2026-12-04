;(function(){if(Object.hasOwn(K,"MPM03048PonteLevadicaVoxelV1")||Object.hasOwn(window,"MPM03048PonteLevadicaVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03048PonteLevadicaVoxelV1");})();
/* Acervo 3D: MPM03048PonteLevadicaVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03048PonteLevadicaVoxelV1 && root.MPM03048PonteLevadicaVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03048PonteLevadicaVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","canal","acessos","pivo","tabuleiro","contrapeso","correntes","guincho","barco","indicador"]);
  const portas = Object.freeze(["acessos","canal"]);
  const falhas = Object.freeze(['nenhuma', 'corrente_travada']);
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
    const defeito = ativo && c.falha === 'corrente_travada';
    const fase = volta(tempo / 7.2);
    const abertura = defeito ? .30 : rampa(fase, .04, .33) - rampa(fase, .72, .96);
    const barco = defeito ? 0 : rampa(fase, .34, .70);
    return { ativo, tempo, defeito, fase, abertura, angulo: abertura * .98, barco };
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03048PonteLevadicaVoxelV1';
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


    bloco(p.base, 'petroleo', -28, 0, -13, 56, 2, 26);
    for (const x of [-26, -18, 18, 24]) bloco(p.base, 'aco', x, 1, 13, 3, 1, 1);

    const agua = p.agua = grupo(g, 'agua');
    const superficie = bloco(agua, 'marinho', -6, 2, -13, 24, 1, 26);
    superficie.castShadow = false;
    for (const [x, w] of [[-28, 22], [18, 10]]) {
      bloco(p.canal, 'cinza', x, 2, -13, w, 2, 26);
      bloco(p.canal, 'escuro', x, 4, -12, w, 3, 5);
      bloco(p.canal, 'aco', x, 7, -11, w, 3, 4);
      for (let i = 0; i < w - 2; i += 3) {
        bloco(p.canal, 'aco', x + i, 2, 12, 2, 1, 1);
      }
    }
    bloco(p.canal, 'escuro', -28, 4, -7, 6, 8, 19);
    bloco(p.canal, 'escuro', 18, 4, -7, 10, 8, 19);
    for (const y of [5, 8, 11]) {
      bloco(p.canal, 'cinza', -28, y, 12, 6, 1, 1);
      bloco(p.canal, 'cinza', 18, y, 12, 10, 1, 1);
    }
    for (const z of [-8, 7]) {
      bloco(p.canal, 'cinza', -8, 4, z, 3, 7, 3);
      bloco(p.canal, 'aco', -9, 10, z, 4, 2, 3);
    }
    for (const [x, w] of [[-28, 22], [18, 10]]) {
      bloco(p.acessos, 'escuro', x, 12, -8, w, 2, 16);
      bloco(p.acessos, 'amarelo', x, 13, 8, w, 1, 1);
      bloco(p.acessos, 'aco', x, 14, -9, w, 1, 1);
      for (let i = 2; i < w; i += 4) {
        bloco(p.acessos, 'branco', x + i, 14, 0, 2, 1, 1);
      }
    }
    for (const z of [-9, 8]) {
      bloco(p.pivo, 'marinho', -8, 11, z, 4, 4, 2);
      bloco(p.pivo, 'aco', -7, 12, z + 1, 2, 2, 2);
      bloco(p.pivo, 'cobre', -7, 12, z + 2, 2, 2, 1);
    }
    bloco(p.pivo, 'aco', -7, 12, -8, 2, 2, 17);

    const comprimento = 24;
    const ripas = Array.from({ length: comprimento }, (_, i) => ({
      piso: bloco(p.tabuleiro, 'marinho', 0, 0, -8, 1, 2, 16),
      borda: bloco(p.tabuleiro, i % 4 < 2 ? 'amarelo' : 'cobre', 0, 0, 8),
      guarda: bloco(p.tabuleiro, 'aco', 0, 0, -9),
      coluna: i % 4 === 0 ? bloco(p.tabuleiro, 'cinza', 0, 0, -9, 1, 2, 1) : null,
      faixa: i % 4 < 2 ? bloco(p.tabuleiro, 'branco', 0, 0, 0) : null,
    }));

    const bracos = [-5, 5].map(z => Array.from({ length: 7 }, (_, i) =>
      bloco(p.contrapeso, i % 2 ? 'cobre' : 'amarelo', 0, 0, z, 1, 2, 2)));
    const placas = grupo(p.contrapeso);
    bloco(placas, 'marinho', -4, -3, -5, 7, 4, 12);
    for (const y of [-3, -2, 0]) {
      bloco(placas, 'aco', -4, y, 7, 7, 1, 1);
      bloco(placas, 'cobre', -2, y, 8, 3, 1, 1);
    }
    const elos = [-8, 7].map(z => ({
      z, malhas: Array.from({ length: 33 }, (_, i) =>
        bloco(p.correntes, i % 3 ? 'aco' : 'cobre', 0, 0, z, 1, 1, i % 3 ? 1 : 2)),
    }));

    for (const z of [-8, 7]) {
      bloco(p.guincho, 'marinho', -15, 14, z, 3, 14, 2);
      bloco(p.guincho, 'amarelo', -15, 27, z, 5, 1, 2);
    }
    bloco(p.guincho, 'escuro', -16, 27, -8, 6, 2, 17);
    bloco(p.guincho, 'cobre', -11, 25, -8, 2, 3, 17);
    for (const z of [-8, 1, 7]) bloco(p.guincho, 'aco', -12, 25, z, 4, 3, 1);
    const eixo = bloco(p.guincho, 'laranja', -10, 26, 8, 2, 1, 2);
    bloco(p.guincho, 'azul', -18, 25, 4, 4, 4, 5);
    for (const x of [-18, -16]) bloco(p.guincho, 'aco', x, 25, 9, 1, 4, 1);
    const sinal = painel(-25, 18, 9, ['verde', 'amarelo', 'vermelho']);
    bloco(p.indicador, 'escuro', -22, 14, 9, 2, 4, 2);

    bloco(p.barco, 'cobre', -3, 3, -4, 6, 1, 7);
    bloco(p.barco, 'claro', -2, 3, 3, 4, 1, 1);
    bloco(p.barco, 'marinho', -3, 4, -3, 6, 1, 5);
    bloco(p.barco, 'marinho', -2, 4, 2, 4, 1, 1);
    bloco(p.barco, 'branco', -2, 5, -2, 4, 2, 3);
    bloco(p.barco, 'azul', -1, 6, 1, 2, 1, 1);
    bloco(p.barco, 'cobre', 0, 7, -1, 1, 1, 1);

    const aguaMovel = Array.from({ length: 7 }, () => {
      const m = bloco(agua, 'azul', 0, 0, 0, 2, 1, 1, true);
      m.castShadow = false;
      return m;
    });
    const carga = Array.from({ length: 5 }, () => bloco(p.fluxo, 'amarelo', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const cos = Math.cos(e.angulo), sen = Math.sin(e.angulo);
      const alcance = Math.round(comprimento * cos);
      const espessura = Math.ceil(2 / cos);
      ripas.forEach(({ piso, borda, guarda, coluna, faixa }, i) => {
        const x = Math.min(i, alcance - 1);
        const y = 12 + Math.round(x * sen / cos);
        piso.scale.y = espessura;
        guarda.scale.y = Math.max(1, Math.ceil(sen / cos));
        mover(piso, -6 + x, y, -8);
        mover(borda, -6 + x, y + espessura - 1, 8);
        mover(guarda, -6 + x, y + espessura + 2, -9);
        piso.visible = borda.visible = guarda.visible = i < alcance;
        if (coluna) {
          mover(coluna, -6 + x, y + espessura, -9);
          coluna.visible = i < alcance;
        }
        if (faixa) {
          mover(faixa, -6 + x, y + espessura, 0);
          faixa.visible = i < alcance;
        }
      });
      bracos.forEach((lado, j) => lado.forEach((m, i) => {
        mover(m, -7 - i * cos, 12 - i * sen, j ? 5 : -5);
      }));
      deslocar(placas, -7 - 6 * cos, 11 - 6 * sen, 0);

      const fimX = -6 + Math.round(18 * cos), fimY = 13 + Math.round(18 * sen);
      const dx = fimX + 10, dy = fimY - 26;
      const passos = Math.max(dx, Math.abs(dy));
      for (const { z, malhas } of elos) malhas.forEach((m, i) => {
        const u = Math.min(i, passos) / passos;
        mover(m, -10 + dx * u, 26 + dy * u, z);
        m.visible = i <= passos;
      });
      mover(eixo, -10, 25 + Math.round(e.abertura * 2), 8);
      deslocar(p.barco, 9, 0, -9 + 18 * e.barco);
      aguaMovel.forEach((m, i) => {
        const u = volta(e.tempo * .32 + i / aguaMovel.length);
        mover(m, -5 + (i * 7) % 21, 3, -12 + 23 * u);
        m.visible = e.ativo;
      });
      carga.forEach((m, i) => {
        const u = volta(e.tempo * .95 + i / carga.length);
        mover(m, -10 + dx * u, 26 + dy * u, 9);
        m.visible = e.ativo && !e.defeito;
      });
      sinal(e.defeito ? 2 : e.abertura > .55 ? 1 : 0, e.defeito);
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
;(function(){const a=window["MPM03048PonteLevadicaVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03048PonteLevadicaVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03048PonteLevadicaVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03048PonteLevadicaVoxelV1",true);
