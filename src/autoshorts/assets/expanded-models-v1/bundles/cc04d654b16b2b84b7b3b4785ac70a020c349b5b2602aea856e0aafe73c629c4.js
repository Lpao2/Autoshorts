;(function(){if(Object.hasOwn(K,"MPM03049MoinhoVentoVoxelV1")||Object.hasOwn(window,"MPM03049MoinhoVentoVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03049MoinhoVentoVoxelV1");})();
/* Acervo 3D: MPM03049MoinhoVentoVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03049MoinhoVentoVoxelV1 && root.MPM03049MoinhoVentoVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03049MoinhoVentoVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","carcaca","pas","eixo","engrenagens","mo","tremonha","bica","indicador"]);
  const portas = Object.freeze(["tremonha","bica"]);
  const falhas = Object.freeze(['nenhuma', 'mo_emperrada']);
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
    const defeito = ativo && c.falha === 'mo_emperrada';
    const ritmo = ativo && !defeito ? .68 + .29 * Math.sin(tempo * 1.1) : 0;
    const giro = ativo && !defeito ? .31 + tempo * 1.36 + .28 * (1 - Math.cos(tempo * 1.1)) : .31;
    return { ativo, tempo, defeito, giro, ritmo };
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03049MoinhoVentoVoxelV1';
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

    function painel(x, y, z, cores) {
      bloco(p.indicador, 'piso', x, y, z, 2 + 2 * cores.length, 4, 2);
      bloco(p.indicador, 'aco', x, y + 3, z + 2, 2 + 2 * cores.length, 1, 1);
      const leds = cores.map((cor, i) => bloco(p.indicador, cor, x + 1 + i * 2, y + 1, z + 2, 1, 2, 1, true));
      return (indice, alerta) => leds.forEach((m, i) => {
        m.material = i === indice ? material(alerta ? 'vermelho' : cores[i], true) : material('escuro');
      });
    }

    function discoVertical(pai, cor, x, y, z, raio, espessura) {
      for (let dy = -raio; dy <= raio; dy++) {
        const metade = Math.round(Math.sqrt(raio ** 2 - dy ** 2));
        bloco(pai, cor, x - metade, y + dy, z, 2 * metade + 1, 1, espessura);
      }
    }

    function discoHorizontal(pai, cor, x, y, z, raio, espessura) {
      for (let dz = -raio; dz <= raio; dz++) {
        const metade = Math.round(Math.sqrt(raio ** 2 - dz ** 2));
        bloco(pai, cor, x - metade, y, z + dz, 2 * metade + 1, espessura, 1);
      }
    }

    // Amostragem inversa de silhuetas, em vez de girar as malhas fora da grade.
    function silhueta(angulo) {
      const cos = Math.cos(angulo), sen = Math.sin(angulo);
      const segmentos = [];
      for (let y = -14; y <= 14; y++) {
        for (let x = -14; x <= 14; x++) {
          let u = Math.round(x * cos + y * sen), v = Math.round(y * cos - x * sen);
          let cor;
          for (let pa = 0; pa < 4; pa++) {
            if (v >= 2 && v <= 7 && u === 0) {
              cor = 'madeira';
              break;
            }
            if (v >= 6 && v <= 13 && u >= 0 && u <= (v > 7 && v < 13 ? 3 : 2)) {
              cor = u === 0 || v === 13 ? 'palha' : 'branco';
              break;
            }
            [u, v] = [v, -u];
          }
          if (!cor) continue;
          const ultimo = segmentos.at(-1);
          if (ultimo?.y === y && ultimo.cor === cor && ultimo.x + ultimo.w === x) ultimo.w++;
          else segmentos.push({ x, y, cor, w: 1 });
        }
      }
      return segmentos;
    }

    bloco(p.base, 'petroleo', -25, 0, -12, 50, 2, 26);
    bloco(p.base, 'escuro', -24, 2, -11, 48, 1, 24);
    for (const x of [-23, -17, -8, 1, 10, 20]) bloco(p.base, 'aco', x, 1, 14, 2, 1, 1);
    for (let x = -19; x <= 20; x += 3) {
      bloco(p.base, x % 2 ? 'cinza' : 'aco', x, 3, 1, 2, 1, 9);
    }

    bloco(p.carcaca, 'madeira', -18, 4, -11, 39, 2, 10);
    for (const [x, w] of [[-17, 8], [9, 11]]) {
      for (let y = 6; y < 24; y += 3) {
        bloco(p.carcaca, y % 2 ? 'claro' : 'argila', x, y, -10, w, 2, 2);
      }
      bloco(p.carcaca, 'madeira', x, 6, -8, w, 17, 1);
    }
    for (const x of [-18, 20]) {
      bloco(p.carcaca, 'madeira', x, 4, -10, 2, 20, 3);
      bloco(p.carcaca, 'madeira', x, 4, 4, 2, 20, 2);
      bloco(p.carcaca, 'amarelo', x, 4, 6, 1, 20, 1);
      for (const y of [5, 11, 22]) bloco(p.carcaca, 'claro', x, y, -7, 2, 2, 11);
    }
    for (let i = 0; i < 10; i++) {
      bloco(p.carcaca, i % 2 ? 'marinho' : 'escuro', -18 + 2 * i, 24 + i, -11, 2, 2, 12);
      bloco(p.carcaca, i % 2 ? 'marinho' : 'escuro', 20 - 2 * i, 24 + i, -11, 2, 2, 12);
    }
    bloco(p.carcaca, 'aco', 1, 35, -11, 2, 1, 12);
    for (const z of [-9, 1]) bloco(p.carcaca, 'claro', -19, 23, z, 42, 1, 1);
    bloco(p.carcaca, 'amarelo', -18, 23, 6, 40, 1, 1);
    for (const x of [-16, 17]) bloco(p.carcaca, 'cobre', x, 23, -7, 3, 1, 13);

    const quadros = Array.from({ length: 48 }, (_, i) => silhueta(i * Math.PI / 24));
    const nPas = Math.max(...quadros.map(perfil => perfil.length));
    const cubosPas = Array.from({ length: nPas }, () => bloco(p.pas, 'madeira', -11, 19, 10, 1, 1, 2));
    bloco(p.eixo, 'madeira', -12, 18, -8, 3, 3, 20);
    bloco(p.eixo, 'escuro', -14, 17, -6, 7, 4, 2);
    bloco(p.eixo, 'aco', -13, 17, -4, 5, 4, 2);
    bloco(p.eixo, 'cobre', -12, 18, 6, 3, 3, 2);
    bloco(p.eixo, 'aco', -12, 18, 12, 3, 3, 1);
    bloco(p.eixo, 'marinho', -11, 19, 13, 1, 1, 2);
    const marcaEixo = bloco(p.eixo, 'amarelo', -10, 20, 13);

    discoVertical(p.engrenagens, 'cobre', -11, 19, 2, 5, 3);
    discoVertical(p.engrenagens, 'palha', 0, 19, 2, 4, 3);
    bloco(p.eixo, 'madeira', -1, 11, 1, 3, 8, 3);
    bloco(p.eixo, 'aco', -1, 12, 4, 3, 2, 1);
    bloco(p.eixo, 'cobre', 0, 14, 4, 1, 4, 1);
    bloco(p.engrenagens, 'aco', -1, 18, 5, 3, 3, 1);
    discoHorizontal(p.engrenagens, 'cobre', 0, 15, 2, 4, 1);
    const dentes = [
      { x: -11, raio: 5.7, cor: 'branco', n: 10 },
      { x: 0, raio: 4.8, cor: 'madeira', n: 8 },
    ].map(({ x, raio, cor, n }) => ({
      x, raio, malhas: Array.from({ length: n }, () => bloco(p.engrenagens, cor, 0, 0, 5, 1, 1, 1)),
    }));
    const coroa = Array.from({ length: 8 }, () => bloco(p.engrenagens, 'amarelo', 0, 16, 0));

    discoHorizontal(p.mo, 'escuro', 0, 6, 2, 6, 2);
    discoHorizontal(p.mo, 'aco', 0, 9, 2, 6, 2);
    bloco(p.mo, 'cobre', -1, 8, -4, 3, 1, 13);
    const ranhuras = Array.from({ length: 8 }, () => bloco(p.mo, 'cinza', 0, 11, 0));

    bloco(p.tremonha, 'madeira', 10, 17, -4, 9, 1, 10);
    bloco(p.tremonha, 'claro', 10, 18, -5, 9, 3, 1);
    for (const x of [10, 18]) {
      bloco(p.tremonha, 'claro', x, 18, -4, 1, 3, 10);
      bloco(p.tremonha, 'amarelo', x, 20, 6, 1, 1, 1);
    }
    bloco(p.tremonha, 'palha', 11, 17, 6, 7, 2, 1);
    for (let i = 0; i < 7; i++) {
      bloco(p.tremonha, 'milho', 11 + i, 18, -2 + (i * 3) % 5, 1, 1 + i % 2, 1);
      bloco(p.tremonha, 'madeira', 10 - i, 16 - Math.floor(i / 2), 3, 1, 1, 4);
    }
    bloco(p.tremonha, 'amarelo', 14, 13, -2, 2, 4, 2);
    const retidos = Array.from({ length: 4 }, (_, i) => bloco(p.tremonha, 'laranja', 5 + i, 15 + Math.floor(i / 2), 6));

    for (let i = 0; i < 6; i++) {
      bloco(p.bica, 'claro', 4 + i, 8 - Math.floor(i / 2), 7, 1, 1, 4);
      bloco(p.bica, 'cobre', 4 + i, 9 - Math.floor(i / 2), 10, 1, 1, 1);
    }
    bloco(p.bica, 'madeira', 10, 4, 5, 9, 1, 8);
    bloco(p.bica, 'claro', 10, 5, 12, 9, 1, 1);
    bloco(p.bica, 'claro', 18, 5, 5, 1, 2, 7);
    bloco(p.bica, 'branco', 12, 5, 7, 4, 1, 4);
    const sinal = painel(9, 24, 4, ['ciano', 'verde', 'amarelo', 'amarelo']);
    bloco(p.indicador, 'madeira', 14, 21, 4, 2, 3, 2);

    const vento = Array.from({ length: 6 }, () => bloco(p.fluxo, 'ciano', 0, 0, 0, 1, 1, 1, true));
    const graos = Array.from({ length: 6 }, () => bloco(p.fluxo, 'milho', 0, 0, 0, 1, 1, 1, true));
    const farinha = Array.from({ length: 6 }, () => bloco(p.fluxo, 'branco', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const quadro = quadros[Math.floor(volta(e.giro / (2 * Math.PI)) * quadros.length)];
      cubosPas.forEach((m, i) => {
        const segmento = quadro[i];
        m.scale.x = segmento?.w ?? 1;
        m.material = material(segmento?.cor ?? 'madeira');
        mover(m, -11 + (segmento?.x ?? 0), 19 + (segmento?.y ?? 0), 10);
        m.visible = Boolean(segmento);
      });
      mover(marcaEixo, -11 + Math.round(Math.cos(e.giro)), 19 + Math.round(Math.sin(e.giro)), 13);
      dentes.forEach(({ x, raio, malhas }, roda) => malhas.forEach((m, i) => {
        const a = i * 2 * Math.PI / malhas.length + (roda ? -1.25 * e.giro : e.giro);
        mover(m, x + raio * Math.cos(a), 19 + raio * Math.sin(a), 5);
      }));
      coroa.forEach((m, i) => {
        const a = -e.giro * 1.25 + i * Math.PI / 4;
        mover(m, 4 * Math.cos(a), 16, 2 + 4 * Math.sin(a));
      });
      ranhuras.forEach((m, i) => {
        const a = -e.giro * 1.25 + i * Math.PI / 4;
        mover(m, 5 * Math.cos(a), 11, 2 + 5 * Math.sin(a));
      });
      vento.forEach((m, i) => {
        const u = volta(e.tempo * (.4 + .22 * e.ritmo) + i / vento.length);
        mover(m, -22 + (i * 7) % 18, 16 + (i * 3) % 12, 13 - u * 10);
        m.visible = e.ativo;
      });
      graos.forEach((m, i) => {
        const u = volta(e.tempo * 1.1 + i / graos.length);
        mover(m, 13 - 12 * u, 19 - 7 * u, 5);
        m.visible = e.ativo && !e.defeito;
      });
      farinha.forEach((m, i) => {
        const u = volta(e.tempo + i / farinha.length);
        mover(m, 5 + 10 * u, 9 - 3 * u, 9);
        m.visible = e.ativo && !e.defeito;
      });
      retidos.forEach(m => { m.visible = e.defeito; });
      sinal(e.defeito ? 3 : limite(Math.floor(e.ritmo * 4), 0, 3), e.defeito);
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
;(function(){const a=window["MPM03049MoinhoVentoVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03049MoinhoVentoVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03049MoinhoVentoVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03049MoinhoVentoVoxelV1",true);
