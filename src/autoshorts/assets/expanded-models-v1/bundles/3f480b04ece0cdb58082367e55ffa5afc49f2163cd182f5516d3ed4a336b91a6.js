;(function(){if(Object.hasOwn(K,"MPM03153RodaDAguaV1")||Object.hasOwn(window,"MPM03153RodaDAguaV1"))throw Error("Expanded namespace occupied: "+"MPM03153RodaDAguaV1");})();
/* Acervo 3D: MPM03153RodaDAguaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03153RodaDAguaV1 && root.MPM03153RodaDAguaV1 !== api) throw Error('namespace ocupado'); root.MPM03153RodaDAguaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "canal", "suportes", "roda", "eixo", "baldes", "calha", "indicador", "agua", "comporta"]);
  const portas = Object.freeze(["canal", "calha"]);
  const efeitos = Object.freeze(["agua"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'correnteza_fraca']);
  const tau = 2 * Math.PI;
  const volta = n => n - Math.floor(n);
  const limitar = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));

  function normalizar(controles = {}) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const falha = c.ligado && c.comando > 0 && c.falha !== 'nenhuma';
    const operando = c.ligado && c.comando > 0 && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    return { operando, falha, tempo, giro: -tau * tempo / 5.6, vazao: operando ? c.comando : 0 };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03153RodaDAguaV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = grupo(null);
    g.name = nome;
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map(), geometrias = new Set();

    function grupo(pai, x = 0, y = 0, z = 0, nomeGrupo = '') {
      const q = new T.Group();
      q.name = nomeGrupo;
      q.position.set(x, y, z);
      if (pai) pai.add(q);
      return q;
    }

    function material(cor, op) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      }
      return materiais.get(chave);
    }

    function malha(pai, geo, cor, x, y, z, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    const C = {
      petroleo: 0x394f4d, piso: 0x172339, escuro: 0x41586c, cinza: 0x677d8c,
      aco: 0x91abba, branco: 0xe8f4ff, azul: 0x44bbf0, marinho: 0x255c98,
      ciano: 0x64dafa, verde: 0x5bdb91, amarelo: 0xfdd16c, laranja: 0xff9659,
      vermelho: 0xf46b70, roxo: 0xae91f5, cobre: 0xc88c5d, madeira: 0x976545,
      claro: 0xd5ae77, pedra: 0xb5a694, calcario: 0xd2c2a8,
    };
    const cubo = new T.BoxGeometry(.1, .1, .1);
    const fosco = { roughness: .83, metalness: 0 };
    const led = cor => ({ ...fosco, emissive: C[cor], emissiveIntensity: .42 });

    // Os argumentos inteiros descrevem cantos e dimensões em células de 0,1.
    // Cubos adjacentes de uma cor podem ocupar uma única caixa retangular.
    function mover(m, x, y, z) {
      m.position.set((Math.round(x) + m.scale.x / 2) / 10,
        (Math.round(y) + m.scale.y / 2) / 10, (Math.round(z) + m.scale.z / 2) / 10);
    }

    function bloco(pai, cor, x, y, z, w = 1, h = 1, d = 1, luz = false) {
      const m = malha(pai, cubo, C[cor], 0, 0, 0, luz ? led(cor) : fosco);
      m.scale.set(w, h, d);
      mover(m, x, y, z);
      return m;
    }

    function transladar(q, x, y, z) {
      q.position.set(Math.round(x) / 10, Math.round(y) / 10, Math.round(z) / 10);
    }

    function estrado(w, d) {
      const x = -Math.floor(w / 2), z = -Math.floor(d / 2);
      bloco(p.base, 'petroleo', x, 0, z, w, 2, d);
      bloco(p.base, 'escuro', x + 1, 2, z + 1, w - 2, 1, d - 2);
      for (let i = 3; i < w - 2; i += 6) {
        bloco(p.base, i % 4 === 3 ? 'aco' : 'cinza', x + i, 1, z + d - 1, 3, 1, 1);
      }
    }

    function aro(pai, cor, cx, cy, z, r, espessura, d = 1) {
      for (let y = -r; y <= r; y++) {
        const fora = Math.floor(Math.sqrt(r * r - y * y));
        const ri = r - espessura;
        if (Math.abs(y) > ri || ri < 0) {
          bloco(pai, cor, cx - fora, cy + y, z, 2 * fora + 1, 1, d);
        } else {
          const dentro = Math.floor(Math.sqrt(ri * ri - y * y));
          if (fora <= dentro) continue;
          bloco(pai, cor, cx - fora, cy + y, z, fora - dentro, 1, d);
          bloco(pai, cor, cx + dentro + 1, cy + y, z, fora - dentro, 1, d);
        }
      }
    }

    function tira(pai, cor, n, w = 1, z = 0) {
      const pontos = Array.from({ length: n }, () => bloco(pai, cor, 0, 0, z, w, w, 1));
      return (x, y, tangenteX, tangenteY) => {
        for (const [i, m] of pontos.entries()) {
          mover(m, x + i * tangenteX, y + i * tangenteY, z);
        }
      };
    }

    function painel(x, y, z, cores) {
      bloco(p.indicador, 'piso', x, y, z, 2 + 2 * cores.length, 4, 2);
      bloco(p.indicador, 'aco', x, y + 4, z, 2 + 2 * cores.length, 1, 2);
      const sinais = cores.map((cor, i) => bloco(p.indicador, cor, x + i * 2 + 1, y + 1, z + 2, 1, 2, 1, true));
      return (v, falha) => sinais.forEach((m, i) => {
        const cor = falha && i === 0 ? 'vermelho' : !falha && i <= v ? cores[i] : null;
        m.material = cor ? material(C[cor], led(cor)) : material(C.escuro, fosco);
      });
    }

    estrado(51, 25);
    bloco(p.canal, 'marinho', -25, 3, -8, 49, 1, 15);
    for (const z of [-9, 9]) {
      bloco(p.canal, 'pedra', -25, 3, z, 49, z > 0 ? 3 : 2, 2);
      for (let j = 0; j < 9; j++) bloco(p.canal, j % 2 ? 'calcario' : 'pedra', -24 + 5 * j, z > 0 ? 6 : 5, z, 4, 1, 2);
    }
    for (const x of [-25, 24]) bloco(p.canal, 'aco', x, 3, -8, 1, 2, 15);

    const cx = -7, cy = 17, r = 12;
    for (const x of [cx - 15, cx + 12]) {
      bloco(p.suportes, 'madeira', x, 3, -11, 3, 16, 4);
      bloco(p.suportes, 'claro', x - 1, 3, -12, 5, 2, 5);
      for (let y = 6; y < 17; y += 4) bloco(p.suportes, 'cobre', x + 1, y, -7, 1, 1, 1);
    }
    bloco(p.suportes, 'claro', cx - 15, 16, -11, 29, 3, 3);
    // Ferro de amarração e cabeças do berço nas laterais, livres da face da roda.
    for (const x of [-25, 8]) {
      bloco(p.suportes, 'madeira', x, 3, -8, 2, 13, 3);
      bloco(p.suportes, 'cobre', x, 13, -5, 2, 3, 1);
      for (let i = 0; i < 7; i++) bloco(p.suportes, 'claro', x, 7 + i, 2 - i, 2, 2, 2);
    }

    bloco(p.suportes, 'madeira', cx - 4, 15, -11, 9, 5, 5);
    bloco(p.eixo, 'escuro', cx - 2, cy - 2, -7, 5, 5, 14);
    bloco(p.eixo, 'amarelo', cx - 3, cy - 3, 6, 7, 7, 2);
    bloco(p.eixo, 'aco', cx - 2, cy - 2, 8, 5, 5, 2);
    const marca = bloco(p.eixo, 'laranja', cx, cy, 10);

    aro(p.roda, 'marinho', cx, cy, -1, r, 3, 5);
    const raios = Array.from({ length: 8 }, () => tira(p.roda, 'claro', 6, 2, 4));
    const canecas = Array.from({ length: 8 }, (_, i) => {
      const q = grupo(p.baldes);
      const cor = i % 2 ? 'laranja' : 'cobre';
      bloco(q, 'cobre', -1, -1, -6, 3, 2, 4);
      bloco(q, cor, -2, -2, -3, 5, 1, 5);
      bloco(q, 'madeira', -2, -1, 2, 5, 2, 1);
      bloco(q, cor, -2, -1, -2, 1, 2, 4);
      bloco(q, cor, 2, -1, -2, 1, 2, 4);
      bloco(q, 'amarelo', -2, -2, -4, 5, 1, 2);
      return q;
    });

    p.calha.position.z = -.40;
    for (const x of [8, 19]) {
      bloco(p.calha, 'madeira', x, 6, 6, 2, 20, 2);
      bloco(p.calha, 'claro', x - 1, 6, 5, 4, 2, 4);
      for (let j = 0; j < 7; j++) bloco(p.calha, 'claro', x - j, 18 + j, 8, 2, 2, 1);
    }
    bloco(p.calha, 'claro', -2, 26, 7, 24, 1, 6);
    bloco(p.calha, 'amarelo', -2, 27, 12, 24, 2, 1);
    bloco(p.calha, 'madeira', -2, 27, 7, 24, 2, 1);
    bloco(p.calha, 'aco', 21, 26, 8, 2, 2, 4);
    bloco(p.indicador, 'madeira', -20, 3, 10, 2, 7, 2);
    const indicar = painel(-25, 9, 10, ['azul', 'ciano', 'verde', 'amarelo']);

    // A comporta de entrada atravessa o canal e tem a guia visível na margem.
    for (const z of [-7, 7]) {
      bloco(p.comporta, 'aco', 21, 5, z, 2, 10, 2);
      bloco(p.comporta, 'amarelo', 20, 14, z, 4, 2, 2);
    }
    bloco(p.comporta, 'escuro', 21, 13, -6, 2, 2, 15);
    const prancha = grupo(p.comporta);
    bloco(prancha, 'madeira', 21, 5, -6, 2, 4, 13);
    bloco(prancha, 'laranja', 20, 8, -6, 1, 2, 13);
    bloco(prancha, 'aco', 20, 9, 6, 1, 6, 2);
    for (let i = 0; i < 3; i++) bloco(prancha, 'claro', 19, 9 + 2 * i, 7);
    const espuma = Array.from({ length: 14 }, (_, i) =>
      bloco(p.agua, i % 3 ? 'azul' : 'ciano', 0, 4, 0, 2 + i % 3, 1, 1, true));
    const cargas = canecas.map(() => bloco(p.agua, 'azul', 0, 0, 0, 3, 1, 3, true));
    const gotas = Array.from({ length: 8 }, () => bloco(p.agua, 'ciano', 0, 0, 0, 2, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      canecas.forEach((q, i) => {
        const a = e.giro + i * tau / canecas.length;
        const ux = Math.cos(a), uy = Math.sin(a), fase = volta(a / tau);
        const x = cx + (r + .5) * ux, y = cy + (r + .5) * uy;
        transladar(q, x, y, 8);
        // A boca da caçamba aponta no sentido de avanço, em quartos de volta.
        const quartos = Math.round((a - Math.PI) / (Math.PI / 2));
        q.rotation.z = quartos * Math.PI / 2;
        raios[i](cx - .5 + 2 * ux, cy - .5 + 2 * uy, 1.65 * ux, 1.65 * uy);
        mover(cargas[i], x - 1, y - 1, 7);
        cargas[i].visible = e.operando && fase > .26 && fase < .76;
      });
      mover(marca, cx + 1.6 * Math.cos(e.giro), cy + 1.6 * Math.sin(e.giro), 10);
      espuma.forEach((m, i) => {
        const u = volta(e.tempo * .36 + i / espuma.length);
        mover(m, 22 - 45 * u, 4, -6 + (i * 7) % 13);
        m.visible = e.operando;
      });
      gotas.forEach((m, i) => {
        const u = volta(e.tempo * .75 + i / gotas.length);
        mover(m, -1 + 22 * u, 27 + 2 * Math.sin(u * Math.PI), 5 + i % 2);
        m.visible = e.operando;
      });
      transladar(prancha, 0, e.vazao * 3, 0);
      indicar(e.operando ? Math.floor(e.vazao * 3) : -1, e.falha);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const alvo = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return alvo ? new T.Box3().setFromObject(alvo).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03153RodaDAguaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03153RodaDAguaV1"]=a;})();
;(function(){if(typeof K["MPM03153RodaDAguaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03153RodaDAguaV1",true);
