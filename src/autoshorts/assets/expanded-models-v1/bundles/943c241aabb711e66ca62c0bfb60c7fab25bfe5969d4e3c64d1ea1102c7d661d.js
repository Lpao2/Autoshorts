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
    pedra: 0xb5a694, calcario: 0xd2c2a8, lona: 0xf3f2e8,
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

    const rotor = { x: -12, y: 23, z: 12, inclinacao: .23 };
    const alturaEixo = z => Math.round(rotor.y + (z - rotor.z) * rotor.inclinacao);

    // As velas giram no plano perpendicular ao eixo. Amostramos o plano na grade de voxels.
    const coresPas = ['madeira', 'claro', 'lona'];
    function silhueta(angulo) {
      const cos = Math.cos(angulo), sen = Math.sin(angulo);
      const fatorY = Math.hypot(1, rotor.inclinacao);
      const quadrosPas = Array.from({ length: 4 }, () => coresPas.map(() => []));
      for (let y = -17; y <= 17; y++) {
        const z = rotor.z - Math.round(y * rotor.inclinacao);
        for (let x = -17; x <= 17; x++) {
          let u = Math.round(x * cos + y * fatorY * sen);
          let v = Math.round(y * fatorY * cos - x * sen);
          for (let pa = 0; pa < 4; pa++) {
            let cor = -1;
            if (v >= 1 && v <= 16 && u >= -1 && u <= 0) {
              cor = 0;
            } else if (v >= 6 && v <= 16 && u >= 1 && u <= 5) {
              if (u === 5 || v === 6 || v === 9 || v === 12 || v === 16 || (u === 3 && v < 12)) cor = 1;
              else if (v > 12) cor = 2;
            }
            if (cor >= 0) {
              const segmentos = quadrosPas[pa][cor];
              const ultimo = segmentos.at(-1);
              if (ultimo?.y === y && ultimo.x + ultimo.w === x) ultimo.w++;
              else segmentos.push({ x, y, z, w: 1, d: cor === 2 ? 1 : 2 });
              break;
            }
            [u, v] = [v, -u];
          }
        }
      }
      return quadrosPas.flat().map(malhaPas);
    }

    // Agrupa as células de cada material por pá, mantendo os vãos do ripado.
    function malhaPas(segmentos) {
      const pos = geo.attributes.position;
      const vertices = [], indices = [], normais = [];
      for (const { x, y, z, w, d } of segmentos) {
        const offset = vertices.length / 3;
        for (let i = 0; i < pos.count; i++) {
          vertices.push(
            (rotor.x + x + w / 2) / 10 + pos.getX(i) * w,
            (rotor.y + y + .5) / 10 + pos.getY(i),
            (z + d / 2) / 10 + pos.getZ(i) * d,
          );
        }
        for (const n of geo.attributes.normal.array) normais.push(n);
        for (const i of geo.index.array) indices.push(offset + i);
      }
      const forma = new T.BufferGeometry();
      forma.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      forma.setAttribute('normal', new T.Float32BufferAttribute(normais, 3));
      forma.setIndex(indices);
      forma.computeBoundingBox();
      forma.computeBoundingSphere();
      return forma;
    }

    bloco(p.base, 'petroleo', -29, 0, -12, 50, 2, 17);
    bloco(p.base, 'petroleo', -21, 0, 5, 40, 2, 11);
    bloco(p.base, 'escuro', -28, 2, -11, 48, 1, 15);
    bloco(p.base, 'escuro', -20, 2, 4, 38, 1, 11);
    for (const x of [-15, -8, 0, 8, 14]) bloco(p.base, 'aco', x, 1, 16, 2, 1, 1);
    for (let x = -13; x <= 11; x += 3) {
      bloco(p.base, x % 2 ? 'madeira' : 'argila', x, 3, -8, 3, 1, 21);
    }

    // Meia torre afunilada. As fiadas retornam nos cantos, com toda a face +Z em corte.
    for (let fiada = 0; fiada < 8; fiada++) {
      const y = 4 + fiada * 3, r = 14 - Math.floor(fiada * .7);
      const cor = fiada % 2 ? 'pedra' : 'calcario';
      bloco(p.carcaca, cor, -r + 3, y, -11, 2 * r - 6, 3, 2);
      for (const x of [-r, r - 2]) {
        const esquerda = x < 0;
        bloco(p.carcaca, cor, esquerda ? x + 2 : x - 1, y, -10, 1, 3, 3);
        if (esquerda && (fiada === 4 || fiada === 5)) {
          bloco(p.carcaca, cor, x, y, -9, 2, 3, 3);
          continue;
        }
        bloco(p.carcaca, cor, x, y, -9, 2, 3, 11);
        bloco(p.carcaca, cor, esquerda ? x + 1 : x - 1, y, 2, 2, 3, 2);
        bloco(p.carcaca, 'amarelo', esquerda ? x + 2 : x - 1, y, 4, 1, 3, 1);
        if (!esquerda || fiada < 4) {
          bloco(p.carcaca, fiada % 2 ? 'calcario' : 'pedra', esquerda ? x - 1 : x + 2,
            y + 1, -8 + (fiada % 3) * 3, 1, 1, 4);
        }
      }
    }
    bloco(p.carcaca, 'amarelo', -8, 28, 4, 16, 1, 1);
    bloco(p.carcaca, 'madeira', -10, 28, -10, 20, 1, 14);
    bloco(p.carcaca, 'escuro', -10, 29, -11, 20, 1, 16);
    for (let i = 0; i < 4; i++) {
      const r = 9 - i * 2, z = -10 + i * 2, d = 14 - 3 * i;
      const cor = i % 2 ? 'escuro' : 'marinho';
      bloco(p.carcaca, cor, -r, 30 + i, z + 1, 2 * r, 1, d - 2);
      for (const ponta of [z, z + d - 1]) bloco(p.carcaca, cor, -r + 2, 30 + i, ponta, 2 * r - 4);
    }
    bloco(p.carcaca, 'aco', -2, 34, -4, 4, 1, 3);

    const quadros = Array.from({ length: 48 }, (_, i) => silhueta(i * Math.PI / 24));
    const velas = quadros[0].map((forma, i) => {
      const m = new T.Mesh(forma, material(coresPas[i % coresPas.length]));
      m.castShadow = m.receiveShadow = true;
      p.pas.add(m);
      return m;
    });
    const xEixo = rotor.x, zRoda = 1, yRoda = alturaEixo(zRoda);
    for (let z = -9; z <= rotor.z;) {
      const y = alturaEixo(z);
      const mancal = z === -7 || z === 6;
      const cor = mancal ? 'escuro' : 'aco';
      const w = mancal ? 5 : 3;
      let fim = z + 1;
      while (!mancal && fim <= rotor.z && fim !== -7 && fim !== 6 && alturaEixo(fim) === y) fim++;
      bloco(p.eixo, cor, xEixo - (w - 1) / 2, y - (w - 1) / 2, z, w, w, fim - z);
      z = fim;
    }
    bloco(p.carcaca, 'madeira', xEixo - 1, alturaEixo(6) + 2, 2, 3, 4, 5);
    bloco(p.eixo, 'cobre', xEixo - 2, rotor.y - 2, rotor.z + 2, 5, 5);
    bloco(p.eixo, 'escuro', xEixo - 1, rotor.y - 1, rotor.z + 3, 3, 3, 1);
    const marcaEixo = bloco(p.eixo, 'amarelo', xEixo, rotor.y, rotor.z + 4);

    const xMoinho = 0, zMoinho = 6, yCoroa = 14;
    discoVertical(p.engrenagens, 'madeira', xEixo, yRoda, zRoda - 1, 6, 2);
    discoVertical(p.engrenagens, 'cobre', xMoinho, yRoda, zRoda, 5, 2);
    bloco(p.eixo, 'aco', xMoinho - 1, yRoda - 1, zRoda + 2, 3, 3, 2);
    bloco(p.eixo, 'madeira', xMoinho - 1, 11, zMoinho - 1, 3, 6, 3);
    bloco(p.eixo, 'aco', xMoinho - 1, 12, zMoinho + 2, 3, 1, 1);
    discoHorizontal(p.engrenagens, 'cobre', xMoinho, yCoroa, zMoinho, 4, 2);
    const dentes = [
      { x: xEixo, raio: 6.7, z: zRoda, n: 10, cor: 'claro' },
      { x: xMoinho, raio: 5.7, z: zRoda + 1, n: 8, cor: 'amarelo' },
    ].map(({ x, raio, z, n, cor }) => ({
      x, raio, z, malhas: Array.from({ length: n }, () => bloco(p.engrenagens, cor, x, yRoda, z)),
    }));
    const coroa = Array.from({ length: 8 }, () => bloco(p.engrenagens, 'amarelo', xMoinho, yCoroa + 2, zMoinho));

    discoHorizontal(p.mo, 'escuro', xMoinho, 6, zMoinho, 5, 2);
    discoHorizontal(p.mo, 'aco', xMoinho, 9, zMoinho, 5, 2);
    bloco(p.mo, 'cobre', xMoinho - 2, 8, zMoinho - 4, 4, 1, 11);
    const ranhuras = Array.from({ length: 8 }, () => bloco(p.mo, 'cinza', 0, 11, 0));

    bloco(p.tremonha, 'madeira', 6, 17, 4, 8, 1, 6);
    bloco(p.tremonha, 'claro', 6, 18, 3, 8, 3, 1);
    for (const x of [6, 13]) {
      bloco(p.tremonha, 'claro', x, 18, 4, 1, 3, 6);
      bloco(p.tremonha, 'amarelo', x, 20, 10, 1, 1, 1);
    }
    bloco(p.tremonha, 'palha', 7, 17, 10, 6, 2, 1);
    for (let i = 0; i < 6; i++) {
      bloco(p.tremonha, 'milho', 7 + i, 18, 5 + (i * 3) % 4, 1, 1 + i % 2, 1);
      bloco(p.tremonha, 'madeira', 10 - i * 2, 16 - i, 9, 2, 1, 2);
    }
    const retidos = Array.from({ length: 4 }, (_, i) => bloco(p.tremonha, 'laranja', 4 + i * 2, 14 + i, 10));

    for (let i = 0; i < 5; i++) {
      const z = 8 + Math.floor(i / 2);
      bloco(p.bica, 'claro', 5 + i, 8 - Math.floor(i / 2), z, 1, 1, 3);
      bloco(p.bica, 'cobre', 5 + i, 9 - Math.floor(i / 2), z + 2, 1, 1, 1);
    }
    bloco(p.bica, 'madeira', 6, 4, 7, 8, 1, 7);
    bloco(p.bica, 'claro', 6, 5, 13, 8, 1, 1);
    bloco(p.bica, 'claro', 13, 5, 7, 1, 2, 6);
    bloco(p.bica, 'branco', 8, 5, 9, 4, 1, 4);
    const sinal = painel(5, 22, 5, ['ciano', 'verde', 'amarelo', 'amarelo']);
    bloco(p.indicador, 'madeira', 9, 22, 3, 2, 3, 2);

    const vento = Array.from({ length: 6 }, () => bloco(p.fluxo, 'ciano', 0, 0, 0, 1, 1, 1, true));
    const graos = Array.from({ length: 6 }, () => bloco(p.fluxo, 'milho', 0, 0, 0, 1, 1, 1, true));
    const farinha = Array.from({ length: 6 }, () => bloco(p.fluxo, 'branco', 0, 0, 0, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const fasePas = e.giro + Math.PI / 6;
      const quadro = quadros[Math.floor(volta(fasePas / (2 * Math.PI)) * quadros.length)];
      velas.forEach((m, i) => { m.geometry = quadro[i]; });
      mover(marcaEixo, xEixo + Math.cos(e.giro), rotor.y + Math.sin(e.giro), rotor.z + 4);
      const giroMo = -e.giro * dentes[0].malhas.length / dentes[1].malhas.length;
      dentes.forEach(({ x, raio, z, malhas }, roda) => malhas.forEach((m, i) => {
        const a = i * 2 * Math.PI / malhas.length + (roda ? giroMo : e.giro);
        mover(m, x + raio * Math.cos(a), yRoda + raio * Math.sin(a), z);
      }));
      coroa.forEach((m, i) => {
        const a = giroMo + i * 2 * Math.PI / coroa.length;
        mover(m, xMoinho + 4 * Math.cos(a), yCoroa + 2, zMoinho + 4 * Math.sin(a));
      });
      ranhuras.forEach((m, i) => {
        const a = giroMo + i * 2 * Math.PI / ranhuras.length;
        mover(m, xMoinho + 4 * Math.cos(a), 11, zMoinho + 4 * Math.sin(a));
      });
      vento.forEach((m, i) => {
        const u = volta(e.tempo * (.4 + .22 * e.ritmo) + i / vento.length);
        mover(m, -17 + (i * 6) % 25, 24 + (i * 3) % 12, 15 - u * 10);
        m.visible = e.ativo;
      });
      graos.forEach((m, i) => {
        const u = volta(e.tempo * 1.1 + i / graos.length);
        mover(m, 12 - 12 * u, 19 - 8 * u, 10 - 3 * u);
        m.visible = e.ativo && !e.defeito;
      });
      farinha.forEach((m, i) => {
        const u = volta(e.tempo + i / farinha.length);
        mover(m, 4 + 7 * u, 9 - 3 * u, 9 + 2 * u);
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
      quadros.forEach(quadro => quadro.forEach(forma => forma.dispose()));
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
