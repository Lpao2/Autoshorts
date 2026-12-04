;(function(){if(Object.hasOwn(K,"MPM03155RodaGiganteVoxelV1")||Object.hasOwn(window,"MPM03155RodaGiganteVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03155RodaGiganteVoxelV1");})();
/* Acervo 3D: MPM03155RodaGiganteVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03155RodaGiganteVoxelV1 && root.MPM03155RodaGiganteVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03155RodaGiganteVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(['base', 'cavaletes', 'aro', 'raios', 'pivos', 'cabines', 'motor', 'eixo', 'embarque', 'indicador']);
  const pois = Object.freeze(['centro', ...partes]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'freio_acionado']);
  const tau = 2 * Math.PI;
  const limitar = (n, a, b) => Math.max(a, Math.min(b, n));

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
    const falha = c.ligado && c.comando > 0 && c.falha !== 'nenhuma';
    const operando = c.ligado && c.comando > 0 && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const giro = Math.PI / 12 + tau * tempo / 7.5;
    return { operando, falha, giro, ritmo: operando ? c.comando : 0 };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03155RodaGiganteVoxelV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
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
      petroleo: 0x394f4d, piso: 0x172339, escuro: 0x41586c, cinza: 0x677d8c,
      aco: 0x91abba, branco: 0xe8f4ff, marinho: 0x255c98, azul: 0x44bbf0,
      ciano: 0x64dafa, verde: 0x5bdb91, amarelo: 0xfdd16c, laranja: 0xff9659,
      vermelho: 0xf46b70, cobre: 0xc88c5d, roxo: 0xae91f5,
    };
    const cubo = new T.BoxGeometry(.1, .1, .1);
    const materiais = new Map();

    function material(cor, luz = false) {
      const chave = cor + (luz ? '-luz' : '');
      if (!materiais.has(chave)) {
        const op = luz ? { emissive: C[cor], emissiveIntensity: .42 } : {};
        materiais.set(chave, new T.MeshStandardMaterial({ color: C[cor], roughness: .82, metalness: .04, ...op }));
      }
      return materiais.get(chave);
    }

    // A origem de cada bloco e cada componente móvel encaixa na grade.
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

    function deslocar(q, x, y, z) {
      q.position.set(Math.round(x) / 10, Math.round(y) / 10, Math.round(z) / 10);
    }

    const cy = 19, raio = 12;
    bloco(p.base, 'petroleo', -19, 0, -10, 38, 2, 25);
    bloco(p.base, 'escuro', -18, 2, -9, 36, 1, 23);
    for (const x of [-16, -10, -4, 2, 8, 14]) bloco(p.base, 'aco', x, 1, 15, 2, 1, 1);

    // Cavaletes em A atrás do aro, com sapatas, escoras e mancal fixo.
    for (const lado of [-1, 1]) {
      const x = lado * 12;
      bloco(p.cavaletes, 'marinho', x - 3, 3, -9, 6, 2, 8);
      bloco(p.cavaletes, 'cinza', x - 2, 5, -8, 4, 2, 6);
      for (let i = 0; i < 7; i++) {
        const u = lado * (11 - 1.5 * i);
        bloco(p.cavaletes, 'marinho', u - 2, 6 + 2 * i, -8, 4, 2, 4);
        bloco(p.cavaletes, 'aco', u - 1, 6 + 2 * i, -4, 2, 2, 1);
      }
      bloco(p.cavaletes, 'amarelo', x - 2, 4, -1, 4, 1, 1);
    }
    bloco(p.cavaletes, 'cinza', -7, 11, -8, 14, 2, 3);
    bloco(p.cavaletes, 'marinho', -4, 18, -9, 8, 5, 6);
    bloco(p.cavaletes, 'aco', -3, 19, -10, 6, 3, 2);

    function aro(z, cor) {
      for (let y = -raio; y <= raio; y++) {
        const externo = Math.floor(Math.sqrt(raio * raio - y * y));
        const interno = Math.abs(y) <= raio - 2 ? Math.floor(Math.sqrt((raio - 2) ** 2 - y * y)) : -1;
        if (interno < 0) {
          bloco(p.aro, cor, -externo, cy + y, z, 2 * externo + 1, 1, 2);
        } else if (externo > interno) {
          bloco(p.aro, cor, -externo, cy + y, z, externo - interno, 1, 2);
          bloco(p.aro, cor, interno + 1, cy + y, z, externo - interno, 1, 2);
        }
      }
    }

    aro(-4, 'marinho');
    aro(1, 'amarelo');

    // Cada raio em movimento é rasterizado em fiadas de cubos adjacentes.
    // O mesmo ângulo posiciona o pino que atravessa os aros e a cabine suspensa.
    function riscar(faixas, x, y) {
      const passos = Math.max(Math.abs(x), Math.abs(y));
      const linhas = new Map();
      let anterior = Math.round(2 * x / passos);
      for (let i = 3; i <= passos; i++) {
        const u = Math.round(x * i / passos);
        const v = Math.round(y * i / passos);
        const [a, b] = linhas.get(v) || [u, u];
        linhas.set(v, [Math.min(a, u, anterior), Math.max(b, u, anterior)]);
        anterior = u;
      }
      const entradas = [...linhas];
      faixas.forEach((m, i) => {
        const [v, [a, b]] = entradas[i] || [0, [0, 0]];
        m.scale.x = b - a + 1;
        mover(m, a, cy + v, 3);
        m.visible = i < entradas.length;
      });
    }

    const suspensoes = ['azul', 'laranja', 'roxo', 'azul', 'laranja', 'roxo'].map(cor => {
      const faixas = Array.from({ length: 12 }, () => bloco(p.raios, 'laranja', 0, cy, 3));
      const pivo = grupo(p.pivos);
      bloco(pivo, 'aco', 0, 0, -5, 1, 1, 12);
      bloco(pivo, 'marinho', -1, -1, 4, 3, 3, 2);
      bloco(pivo, 'amarelo', 0, 0, 7);
      const cabine = grupo(p.cabines);
      bloco(cabine, 'escuro', 0, -2, 7, 1, 2, 1);
      bloco(cabine, cor, -2, -2, 8, 5, 1, 4);
      bloco(cabine, cor, -2, -4, 8, 5, 1, 4);
      bloco(cabine, 'escuro', -2, -3, 8, 5, 1, 1);
      bloco(cabine, 'branco', -1, -3, 9, 3, 1, 1);
      for (const x of [-2, 2]) bloco(cabine, cor, x, -3, 9, 1, 1, 3);
      bloco(cabine, 'amarelo', -1, -4, 12, 3, 1, 1);
      return { faixas, pivo, cabine };
    });

    bloco(p.motor, 'marinho', -3, cy - 3, 5, 7, 1, 5);
    bloco(p.motor, 'marinho', -3, cy + 3, 5, 7, 1, 5);
    bloco(p.motor, 'escuro', -3, cy - 2, 5, 7, 5, 1);
    // A tampa de frente sai, deixando visíveis o rotor e os enrolamentos.
    for (const x of [-3, 3]) {
      bloco(p.motor, 'amarelo', x, cy - 2, 10, 1, 5, 1);
      for (let i = -2; i <= 2; i += 2) bloco(p.motor, 'cobre', x, cy + i, 7, 1, 1, 3);
    }
    for (const y of [cy - 3, cy + 3]) bloco(p.motor, 'amarelo', -3, y, 10, 7, 1, 1);
    bloco(p.motor, 'aco', -2, cy - 2, 6, 5, 5, 2);
    const polos = Array.from({ length: 4 }, () => bloco(p.motor, 'laranja', 0, cy, 8));
    bloco(p.eixo, 'aco', 0, cy, -7, 1, 1, 20);
    bloco(p.eixo, 'marinho', -2, cy - 2, 2, 5, 5, 2);
    bloco(p.eixo, 'aco', -1, cy - 1, 13, 3, 3, 1);
    const chaveta = bloco(p.eixo, 'amarelo', 0, cy, 14);

    bloco(p.embarque, 'cinza', -9, 3, 10, 16, 1, 4);
    bloco(p.embarque, 'amarelo', -9, 4, 13, 16, 1, 1);
    for (const x of [-9, -7, 4, 6]) bloco(p.embarque, 'aco', x, 5, 13, 1, 2, 1);
    for (const x of [-9, 4]) bloco(p.embarque, 'marinho', x, 7, 13, 3, 1, 1);
    for (const x of [-5, -2, 1]) bloco(p.embarque, 'branco', x, 4, 10, 1, 1, 2);

    bloco(p.indicador, 'aco', 14, 3, 9, 2, 4, 2);
    bloco(p.indicador, 'piso', 11, 7, 9, 8, 3, 2);
    bloco(p.indicador, 'aco', 11, 10, 9, 8, 1, 2);
    const cores = ['verde', 'ciano', 'amarelo'];
    const sinais = cores.map((cor, i) => bloco(p.indicador, cor, 12 + 2 * i, 8, 11, 1, 1, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      suspensoes.forEach(({ faixas, pivo, cabine }, i) => {
        const angulo = e.giro + i * tau / suspensoes.length;
        const x = Math.round((raio - 1) * Math.cos(angulo));
        const y = Math.round((raio - 1) * Math.sin(angulo));
        riscar(faixas, x, y);
        deslocar(pivo, x, cy + y, 0);
        // O pino orbita no aro, mas o piso da cabine continua paralelo à base.
        deslocar(cabine, x, cy + y, 0);
      });
      polos.forEach((m, i) => {
        const angulo = e.giro + i * tau / polos.length;
        mover(m, 2 * Math.cos(angulo), cy + 2 * Math.sin(angulo), 8);
      });
      mover(chaveta, Math.cos(e.giro), cy + Math.sin(e.giro), 14);
      sinais.forEach((m, i) => {
        const cor = e.falha && i === 0 ? 'vermelho' : i < Math.ceil(e.ritmo * sinais.length) ? cores[i] : null;
        m.material = cor ? material(cor, i !== 0 || e.falha || Math.cos(3 * e.giro) >= 0) : material('escuro');
      });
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
;(function(){const a=window["MPM03155RodaGiganteVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03155RodaGiganteVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03155RodaGiganteVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03155RodaGiganteVoxelV1",true);
