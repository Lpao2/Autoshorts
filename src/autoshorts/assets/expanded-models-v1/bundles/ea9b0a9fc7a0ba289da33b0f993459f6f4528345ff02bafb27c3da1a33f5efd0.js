;(function(){if(Object.hasOwn(K,"MPM03156RelogioEngrenagensVoxelV1")||Object.hasOwn(window,"MPM03156RelogioEngrenagensVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03156RelogioEngrenagensVoxelV1");})();
/* Acervo 3D: MPM03156RelogioEngrenagensVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03156RelogioEngrenagensVoxelV1 && root.MPM03156RelogioEngrenagensVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03156RelogioEngrenagensVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze([
    'base', 'caixa', 'mostrador', 'ponteiros', 'tambor', 'trem', 'escape', 'pendulo', 'peso', 'indicador',
  ]);
  const pois = Object.freeze(['centro', ...partes]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'escape_travado']);
  const tau = 2 * Math.PI;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const volta = v => v - Math.floor(v);

  function normalizar(controles = {}) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando, 0, 1) : defaults.comando,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const travado = c.ligado && c.comando > 0 && c.falha === 'escape_travado';
    const operando = c.ligado && c.comando > 0 && !travado;
    const tempo = operando && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const pulso = tempo / .72;
    const passo = Math.floor(pulso) + limitar(volta(pulso) / .28, 0, 1);
    const reserva = 1 - volta(passo / 13);
    const minutos = tau * passo / 15;
    return {
      operando, travado, reserva, minutos: Math.PI / 4 + minutos,
      horas: -Math.PI / 3 + minutos / 12,
      balanco: .28 * Math.sin(Math.PI * pulso),
      tambor: tau * passo / 12,
      trem: -tau * passo / 8,
      escape: tau * passo / 8,
    };
  }

  // Uma fiada contínua equivale a vários voxels vizinhos numa única malha.
  function fiadas(raio, ocupa) {
    const linhas = [];
    for (let y = -raio; y <= raio; y++) {
      let inicio = null;
      for (let x = -raio; x <= raio + 1; x++) {
        if (x <= raio && ocupa(x, y)) {
          if (inicio === null) inicio = x;
        } else if (inicio !== null) {
          linhas.push([inicio, y, x - inicio]);
          inicio = null;
        }
      }
    }
    return linhas;
  }

  function criar({ THREE: T, tipo, nome = 'MPM03156RelogioEngrenagensVoxelV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    function grupo(pai, id = '') {
      const q = new T.Group();
      q.name = id;
      if (pai) pai.add(q);
      return q;
    }

    const g = grupo(null, nome);
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, id)]));
    const C = {
      petroleo: 0x394f4d, piso: 0x172339, escuro: 0x41586c, aco: 0x91abba,
      marinho: 0x255c98, azul: 0x44bbf0, ciano: 0x64dafa, cobre: 0xc88c5d,
      laranja: 0xff9659, amarelo: 0xfdd16c, creme: 0xf1e5c9, madeira: 0x865b47,
      nogueira: 0x60463e, vermelho: 0xf46b70, verde: 0x5bdb91,
    };
    const cubo = new T.BoxGeometry(.1, .1, .1);
    const materiais = new Map();

    function material(cor, luz = false) {
      const chave = cor + (luz ? '-luz' : '');
      if (!materiais.has(chave)) {
        const op = luz ? { emissive: C[cor], emissiveIntensity: .42 } : {};
        materiais.set(chave, new T.MeshStandardMaterial({ color: C[cor], roughness: .81, metalness: .10, ...op }));
      }
      return materiais.get(chave);
    }

    function mover(m, x, y, z) {
      m.position.set((Math.round(x) + m.scale.x / 2) / 10,
        (Math.round(y) + m.scale.y / 2) / 10, (Math.round(z) + m.scale.z / 2) / 10);
    }

    function bloco(pai, cor, x, y, z, w = 1, h = 1, d = 1, luz = false) {
      const m = new T.Mesh(cubo, material(cor, luz));
      m.scale.set(w, h, d);
      mover(m, x, y, z);
      m.castShadow = !luz;
      m.receiveShadow = !luz;
      pai.add(m);
      return m;
    }

    function perfil(pai, cor, cx, cy, z, profundidade, linhas) {
      for (const [x, y, w] of linhas) bloco(pai, cor, cx + x, cy + y, z, w, 1, profundidade);
    }

    function haste(pai, cor, n, z) {
      const blocos = Array.from({ length: n }, () => bloco(pai, cor, 0, 0, z));
      return (x, y, dx, dy) => {
        const fiadas = new Map();
        let anterior = Math.round(x);
        for (let i = 1; i <= n; i++) {
          const u = Math.round(x + dx * i);
          const v = Math.round(y + dy * i);
          const [a, b] = fiadas.get(v) || [u, u];
          fiadas.set(v, [Math.min(anterior, u, a), Math.max(anterior, u, b)]);
          anterior = u;
        }
        const linhas = [...fiadas];
        blocos.forEach((m, i) => {
          const [v, [a, b]] = linhas[i] || [y, [x, x]];
          m.scale.x = b - a + 1;
          mover(m, a, v, z);
          m.visible = i < linhas.length;
        });
      };
    }

    bloco(p.base, 'petroleo', -22, 0, -10, 44, 2, 24);
    bloco(p.base, 'escuro', -21, 2, -9, 42, 1, 22);
    for (const x of [-20, -12, -4, 4, 12, 19]) bloco(p.base, 'aco', x, 1, 14, 2, 1, 1);

    // Caixa aberta, com ferragens de corte na face +Z e travessas atrás do mecanismo.
    bloco(p.caixa, 'nogueira', -20, 3, -7, 40, 2, 15);
    bloco(p.caixa, 'madeira', -19, 5, -8, 38, 1, 15);
    for (const x of [-19, 17]) {
      bloco(p.caixa, 'madeira', x, 6, -7, 2, 24, 8);
      bloco(p.caixa, 'cobre', x, 7, 1, 2, 22, 1);
      for (const y of [8, 16, 24]) bloco(p.caixa, 'amarelo', x, y, 2, 2, 1, 1);
      bloco(p.caixa, 'nogueira', x - 1, 29, -8, 4, 3, 11);
      bloco(p.caixa, 'amarelo', x - 1, 30, 3, 4, 1, 1);
    }
    bloco(p.caixa, 'nogueira', -17, 17, -7, 34, 2, 2);
    bloco(p.caixa, 'nogueira', -17, 28, -7, 34, 2, 2);
    for (const x of [-9, 3, 11]) bloco(p.caixa, 'madeira', x, 6, -7, 2, 23, 2);
    for (let i = 0; i < 7; i++) {
      bloco(p.caixa, i % 2 ? 'marinho' : 'escuro', -20 + i * 2, 31 + i, -8, 40 - i * 4, 1, 12);
    }
    bloco(p.caixa, 'amarelo', -3, 38, -1, 6, 1, 5);

    const dx = -7, dy = 27;
    perfil(p.mostrador, 'marinho', dx, dy, 2, 4, fiadas(9, (x, y) => x * x + y * y <= 81));
    perfil(p.mostrador, 'creme', dx, dy, 6, 1, fiadas(8, (x, y) => x * x + y * y <= 61));
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      const maior = i % 3 === 0;
      bloco(p.mostrador, maior ? 'cobre' : 'escuro',
        dx + 6 * Math.sin(a) - (maior && i === 3 ? 1 : 0),
        dy + 6 * Math.cos(a) - (maior && i === 0 ? 1 : 0),
        7, maior && i % 6 === 3 ? 2 : 1, maior && i % 6 === 0 ? 2 : 1);
    }
    for (const y of [19, 35]) bloco(p.mostrador, 'amarelo', dx, y, 6, 1, 1, 1);
    bloco(p.ponteiros, 'cobre', dx - 1, dy - 1, 7, 3, 3, 2);
    bloco(p.ponteiros, 'piso', dx, dy, 10);
    const hora = haste(p.ponteiros, 'laranja', 4, 8);
    const minuto = haste(p.ponteiros, 'marinho', 7, 9);

    function rodaDentada(pai, cor, detalhe, cx, cy, z, raio, dentes, fase) {
      const perfis = Array.from({ length: 48 }, (_, i) =>
        fiadas(Math.ceil(raio), (x, y) => {
          const r = Math.hypot(x, y);
          return r <= raio - 1.25 || (r <= raio &&
            volta(Math.atan2(y, x) * dentes / tau - i / 48 + .25) < .5);
        }));
      const capacidade = Math.max(...perfis.map(linhas => linhas.length));
      const corpo = Array.from({ length: capacidade }, () => bloco(pai, cor, cx, cy, z, 1, 1, 2));
      bloco(pai, 'escuro', cx, cy, -5, 1, 1, z + 5);
      bloco(pai, 'aco', cx - 1, cy - 1, z + 2, 3, 3, 1);
      bloco(pai, 'escuro', cx, cy, z + 3);
      const marcas = Array.from({ length: 3 }, () => bloco(pai, detalhe, cx, cy, z + 2));
      return angulo => {
        const a = angulo + fase;
        const quadro = Math.round(volta(a * dentes / tau) * perfis.length) % perfis.length;
        const linhas = perfis[quadro];
        corpo.forEach((m, i) => {
          const [x, y, w] = linhas[i] || [0, 0, 1];
          m.scale.x = w;
          mover(m, cx + x, cy + y, z);
          m.visible = i < linhas.length;
        });
        marcas.forEach((m, i) => {
          const b = a + i * tau / marcas.length;
          mover(m, cx + (raio - 2) * Math.cos(b), cy + (raio - 2) * Math.sin(b), z + 2);
        });
      };
    }

    const rodarTambor = rodaDentada(p.tambor, 'cobre', 'amarelo', 11, 15, 3, 5.8, 12, Math.PI / 8);
    const rodarTrem = rodaDentada(p.trem, 'amarelo', 'madeira', 13, 23, 3, 4, 8, Math.PI / 8);
    const rodarEscape = rodaDentada(p.escape, 'marinho', 'ciano', 6, 26, 3, 4, 8, Math.PI / 5);
    bloco(p.tambor, 'cobre', 9, 13, 6, 5, 5, 2);
    bloco(p.tambor, 'nogueira', 10, 14, 8, 3, 3, 1);
    const marcaTambor = bloco(p.tambor, 'amarelo', 11, 15, 9);

    // A forquilha oscila junto com o pêndulo e libera um dente em cada passagem.
    bloco(p.escape, 'escuro', 5, 30, 4, 3, 3, 2);
    bloco(p.escape, 'aco', 4, 30, 6, 5, 1, 1);
    const palhetas = [3, 9].map(x => [
      bloco(p.escape, 'aco', x, 30, 6), bloco(p.escape, 'amarelo', x, 28, 6, 1, 2, 1),
    ]);
    bloco(p.escape, 'cobre', 6, 30, 7, 1, 1, 1);

    const px = -6, py = 18;
    bloco(p.pendulo, 'escuro', px - 1, py, 0, 3, 1, 6);
    bloco(p.pendulo, 'aco', px - 1, py - 1, 6, 3, 3, 1);
    const vareta = haste(p.pendulo, 'cobre', 9, 6);
    const disco = grupo(p.pendulo);
    perfil(disco, 'amarelo', 0, 0, 6, 2, fiadas(2, (x, y) => x * x + y * y <= 5));
    bloco(disco, 'cobre', -1, -1, 8, 3, 3, 1);
    bloco(disco, 'amarelo', 0, -3, 6, 1, 1, 1);

    bloco(p.peso, 'cobre', 13, 17, 7, 4, 1, 2);
    const corda = bloco(p.peso, 'piso', 16, 11, 8, 1, 4, 1);
    const massa = grupo(p.peso);
    bloco(massa, 'escuro', 14, 0, 7, 5, 5, 4);
    bloco(massa, 'aco', 14, 5, 7, 5, 1, 4);
    bloco(massa, 'aco', 14, 0, 11, 5, 1, 1);
    for (const x of [14, 18]) bloco(massa, 'cobre', x, 1, 11, 1, 4, 1);
    bloco(massa, 'amarelo', 16, 6, 8);

    bloco(p.indicador, 'escuro', -14, 5, 8, 4, 8, 2);
    bloco(p.indicador, 'aco', -14, 12, 10, 4, 1, 1);
    for (let i = 0; i < 3; i++) bloco(p.indicador, 'creme', -11, 6 + 2 * i, 10);
    const cursor = bloco(p.indicador, 'verde', -13, 11, 10, 2, 1, 1, true);

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      rodarTambor(e.tambor);
      rodarTrem(e.trem);
      rodarEscape(e.escape);
      mover(marcaTambor, 11 + Math.cos(e.tambor), 15 + Math.sin(e.tambor), 9);
      palhetas.forEach(([ombro, ponta], i) => {
        const altura = Math.round((i ? -4 : 4) * e.balanco);
        const x = i ? 9 : 3;
        mover(ombro, x, 30 + altura, 6);
        mover(ponta, x, 28 + altura, 6);
      });
      hora(dx, dy, Math.sin(e.horas), Math.cos(e.horas));
      minuto(dx, dy, Math.sin(e.minutos), Math.cos(e.minutos));
      const x = Math.sin(e.balanco);
      const y = -Math.cos(e.balanco);
      vareta(px, py, x, y);
      disco.position.set(Math.round(px + x * 10) / 10, Math.round(py + y * 10) / 10, 0);
      const nivel = 5 + Math.round(4 * e.reserva);
      massa.position.y = nivel / 10;
      corda.scale.y = 17 - nivel - 7;
      mover(corda, 16, nivel + 7, 8);
      mover(cursor, -13, 6 + 5 * e.reserva, 10);
      cursor.material = e.travado ? material('vermelho', true) : material(e.operando ? 'verde' : 'aco', e.operando);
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
        cubo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03156RelogioEngrenagensVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03156RelogioEngrenagensVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03156RelogioEngrenagensVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03156RelogioEngrenagensVoxelV1",true);
