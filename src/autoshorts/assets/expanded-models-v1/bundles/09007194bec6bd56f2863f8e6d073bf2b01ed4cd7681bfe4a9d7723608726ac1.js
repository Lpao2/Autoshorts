;(function(){if(Object.hasOwn(K,"MPM03046EsteiraSeparadorVoxelV1")||Object.hasOwn(window,"MPM03046EsteiraSeparadorVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03046EsteiraSeparadorVoxelV1");})();
/* Acervo 3D: MPM03046EsteiraSeparadorVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03046EsteiraSeparadorVoxelV1 && root.MPM03046EsteiraSeparadorVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03046EsteiraSeparadorVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","alimentador","esteira","motor","sensor","desviador","volumes","coletores","indicador"]);
  const portas = Object.freeze(["alimentador","coletores"]);
  const falhas = Object.freeze(['nenhuma', 'enrosco']);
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
    const defeito = ativo && c.falha === 'enrosco';
    const passagem = tempo / 2.6;
    const fase = defeito ? .54 : volta(passagem);
    const classe = defeito ? 0 : Math.floor(passagem) % 2;
    const desvio = rampa(fase, .46, .66);
    const saida = rampa(fase, .62, .97);
    const direcao = classe ? -1 : 1;
    return {
      ativo, tempo, defeito, fase, classe, direcao,
      pulso: defeito ? .45 + .2 * Math.sin(tempo * 18) : rampa(fase, .43, .56) - rampa(fase, .64, .78),
      x: Math.round(-19 + 20 * limite(fase / .48) + 18 * saida),
      y: Math.round(17 - 9 * rampa(fase, .76, .99)),
      z: Math.round(-1 + direcao * 7 * desvio),
    };
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03046EsteiraSeparadorVoxelV1';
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


    bloco(p.base, 'petroleo', -26, 0, -14, 52, 2, 28);
    bloco(p.base, 'piso', -25, 2, -13, 50, 1, 26);
    for (const x of [-20, -4, 8]) {
      bloco(p.base, 'escuro', x, 3, -7, 3, 11, 11);
      for (const z of [-7, 3]) {
        bloco(p.base, 'aco', x, 3, z, 3, 1, 2);
        bloco(p.base, 'cinza', x + 1, 4, z + 1, 1, 9, 1);
      }
    }
    for (const x of [-24, -14, -4, 6, 16, 22]) bloco(p.base, 'cinza', x, 1, 14, 2, 1, 1);

    bloco(p.alimentador, 'marinho', -25, 15, -7, 7, 2, 12);
    bloco(p.alimentador, 'aco', -25, 17, -7, 7, 5, 2);
    bloco(p.alimentador, 'aco', -25, 17, 3, 5, 3, 2);
    bloco(p.alimentador, 'amarelo', -25, 20, 4, 5, 1, 1);
    bloco(p.alimentador, 'amarelo', -25, 22, -7, 7, 1, 2);
    bloco(p.alimentador, 'roxo', -24, 17, -3, 4, 4, 4);
    bloco(p.alimentador, 'branco', -23, 21, -2, 2, 1, 2);

    bloco(p.esteira, 'marinho', -22, 15, -6, 26, 1, 10);
    bloco(p.esteira, 'escuro', -22, 11, -5, 26, 1, 8);
    bloco(p.esteira, 'amarelo', -21, 16, -6, 22, 1, 1);
    for (const x of [-21, -14, -7, 0]) {
      bloco(p.esteira, 'aco', x, 12, 3, 3, 3, 2);
      bloco(p.esteira, 'cobre', x + 1, 13, 5, 1, 1, 1);
    }
    const taliscas = Array.from({ length: 12 }, () => [
      bloco(p.esteira, 'cinza', 0, 16, -5, 1, 1, 9),
      bloco(p.esteira, 'aco', 0, 11, 4),
    ]);
    bloco(p.esteira, 'escuro', 1, 15, -10, 8, 2, 20);
    for (const z of [-10, 9]) bloco(p.esteira, 'amarelo', 3, 17, z, 6, 1, 1);

    bloco(p.motor, 'marinho', -23, 7, 3, 8, 5, 6);
    for (const x of [-23, -21, -19, -17]) bloco(p.motor, 'azul', x, 7, 9, 1, 5, 1);
    bloco(p.motor, 'aco', -23, 12, 4, 6, 3, 3);
    bloco(p.motor, 'cobre', -22, 12, 7, 4, 3, 1);
    const cuboMotor = bloco(p.motor, 'amarelo', -21, 13, 8);

    for (const z of [-9, 6]) {
      bloco(p.sensor, 'marinho', -10, 16, z, 2, 9, 2);
      bloco(p.sensor, 'aco', -10, 23, z, 3, 3, 2);
    }
    bloco(p.sensor, 'azul', -10, 25, -9, 4, 2, 17);
    bloco(p.sensor, 'piso', -9, 24, -4, 2, 1, 9);
    const leitor = bloco(p.sensor, 'ciano', -8, 24, -2, 1, 1, 4, true);
    bloco(p.sensor, 'amarelo', -10, 26, 8, 4, 1, 1);

    const empurroes = [-1, 1].map(lado => {
      const z = lado < 0 ? -11 : 8;
      bloco(p.desviador, 'marinho', -1, 18, z, 6, 3, 3);
      bloco(p.desviador, 'cobre', 0, 20, z, 4, 1, 3);
      const q = grupo(p.desviador);
      const haste = bloco(q, 'aco', 1, 18, z, 2, 1, 3);
      const emFrente = lado < 0 ? z + 3 : z - 1;
      const sapata = bloco(q, 'amarelo', 0, 17, emFrente, 4, 3, 1);
      return { lado, z, haste, sapata };
    });
    const volumes = ['laranja', 'roxo'].map(cor => {
      const q = grupo(p.volumes);
      bloco(q, cor, -2, 0, -2, 4, 4, 4);
      bloco(q, 'claro', -2, 4, -2, 4, 1, 4);
      bloco(q, 'escuro', -1, 1, 2, 1, 2, 1);
      return q;
    });

    for (const [z, cor] of [[-11, 'roxo'], [3, 'laranja']]) {
      for (let i = 0; i < 5; i++) {
        bloco(p.coletores, 'aco', 8 + i * 2, 16 - i * 2, z + 1, 2, 1, 7);
        bloco(p.coletores, cor, 8 + i * 2, 17 - i * 2, z + 8, 2, 1, 1);
      }
      bloco(p.coletores, 'marinho', 16, 5, z, 9, 2, 10);
      bloco(p.coletores, cor, 16, 7, z + 9, 9, 2, 1);
      bloco(p.coletores, cor, 24, 7, z, 1, 3, 9);
      bloco(p.coletores, 'escuro', 23, 3, z, 2, 2, 10);
    }
    const sinal = painel(8, 19, 11, ['laranja', 'roxo']);
    bloco(p.indicador, 'escuro', 10, 12, 11, 2, 7, 2);
    const pulsos = Array.from({ length: 5 }, () => bloco(p.fluxo, 'ciano', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const passo = e.defeito ? 1 : Math.floor(e.tempo * 13);
      taliscas.forEach(([ida, volta], i) => {
        mover(ida, -21 + (i * 2 + passo) % 24, 16, -5);
        mover(volta, -21 + (47 + i * 2 - passo % 24) % 24, 11, 4);
      });
      mover(cuboMotor, -21 + passo % 2, 12 + Math.floor(passo / 2) % 2, 8);
      leitor.material = material(e.defeito ? 'vermelho' : e.classe ? 'roxo' : 'ciano', e.ativo);
      for (const { lado, z, haste, sapata } of empurroes) {
        const curso = lado === -e.direcao && e.ativo ? Math.round(e.pulso * 7) : 0;
        haste.scale.z = 3 + curso;
        mover(haste, 1, 18, lado < 0 ? z : z - curso);
        mover(sapata, 0, 17, lado < 0 ? z + 3 + curso : z - 1 - curso);
      }
      volumes.forEach((q, i) => {
        deslocar(q, e.x, e.y, e.z);
        q.visible = i === e.classe;
      });
      sinal(e.classe, e.defeito);
      pulsos.forEach((m, i) => {
        const u = volta(e.tempo * 1.4 + i / pulsos.length);
        mover(m, -8, 18 + u * 6, 1);
        m.visible = e.ativo && !e.defeito && e.fase > .20 && e.fase < .45;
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
;(function(){const a=window["MPM03046EsteiraSeparadorVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03046EsteiraSeparadorVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03046EsteiraSeparadorVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03046EsteiraSeparadorVoxelV1",true);
