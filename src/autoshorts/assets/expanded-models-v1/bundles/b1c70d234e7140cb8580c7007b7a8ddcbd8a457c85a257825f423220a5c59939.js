;(function(){if(Object.hasOwn(K,"MPM03154TelefericoVoxelV1")||Object.hasOwn(window,"MPM03154TelefericoVoxelV1"))throw Error("Expanded namespace occupied: "+"MPM03154TelefericoVoxelV1");})();
/* Acervo 3D: MPM03154TelefericoVoxelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03154TelefericoVoxelV1 && root.MPM03154TelefericoVoxelV1 !== api) throw Error('namespace ocupado'); root.MPM03154TelefericoVoxelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(['base', 'estacao', 'motor', 'polia', 'retorno', 'torre', 'cabo', 'cabines', 'indicador']);
  const pois = Object.freeze(['centro', ...partes]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'acionamento_travado']);
  const tau = 2 * Math.PI;
  const limitar = (n, a, b) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);

  function normalizar(controles = {}) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando, 0, 1) : defaults.comando,
    };
  }

  // Dois ramais inclinados ligados por meias-voltas nas estações.
  const esquerda = -19, direita = 19, baixa = 19, alta = 29, raio = 6;
  const vao = Math.hypot(direita - esquerda, alta - baixa);
  const curva = Math.PI * raio;
  const percurso = 2 * (vao + curva);

  function trajeto(distancia) {
    let d = volta(distancia / percurso) * percurso;
    if (d < vao) return [esquerda + (direita - esquerda) * d / vao, baixa + (alta - baixa) * d / vao, raio];
    d -= vao;
    if (d < curva) return [direita + raio * Math.sin(d / raio), alta, raio * Math.cos(d / raio)];
    d -= curva;
    if (d < vao) return [direita - (direita - esquerda) * d / vao, alta - (alta - baixa) * d / vao, -raio];
    d -= vao;
    return [esquerda - raio * Math.sin(d / raio), baixa, -raio * Math.cos(d / raio)];
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const falha = c.ligado && c.comando > 0 && c.falha !== 'nenhuma';
    const operando = c.ligado && c.comando > 0 && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const distancia = tempo * 13;
    return { operando, falha, distancia, giro: -distancia / raio, velocidade: operando ? c.comando : 0 };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03154TelefericoVoxelV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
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
      vermelho: 0xf46b70, cobre: 0xc88c5d, pedra: 0xb5a694, calcario: 0xd2c2a8,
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

    bloco(p.base, 'petroleo', -29, 0, -13, 58, 2, 27);
    bloco(p.base, 'escuro', -28, 2, -12, 56, 1, 25);
    for (const x of [-26, -18, -10, -2, 6, 14, 22]) {
      bloco(p.base, 'aco', x, 1, 14, 3, 1, 1);
    }

    function plataforma(cx, piso) {
      bloco(p.estacao, 'pedra', cx - 8, 3, -11, 16, piso - 4, 3);
      bloco(p.estacao, 'cinza', cx - 8, piso - 1, -11, 16, 1, 22);
      bloco(p.estacao, 'amarelo', cx - 8, piso, 10, 16, 1, 1);
      for (const x of [cx - 7, cx + 6]) {
        bloco(p.estacao, 'escuro', x, 3, 8, 2, piso - 4, 2);
        bloco(p.estacao, 'aco', x, piso, -11, 2, 12, 2);
        bloco(p.estacao, 'laranja', x, piso + 11, -9, 2, 1, 2);
      }
      bloco(p.estacao, 'marinho', cx - 8, piso + 12, -11, 16, 2, 5);
      for (let x = cx - 7; x <= cx + 7; x += 2) bloco(p.estacao, 'azul', x, piso + 14, -10, 1, 1, 3);
      for (let x = cx - 8; x <= cx + 6; x += 2) bloco(p.estacao, 'piso', x, piso, 8);
    }

    plataforma(esquerda, 8);
    plataforma(direita, 18);
    for (let i = 0; i < 5; i++) {
      bloco(p.estacao, i % 2 ? 'pedra' : 'calcario', 12 + i, 3 + 3 * i, -8, 14 - i, 2, 3);
    }
    for (let i = 0; i < 6; i++) {
      bloco(p.estacao, 'cinza', 3 + 2 * i, 3, 11, 2, 2 * i + 2, 2);
      bloco(p.estacao, 'aco', 3 + 2 * i, 5 + 2 * i, 10, 2, 1, 3);
    }

    // Mancal e motor vertical dentro da estação baixa. O aro amarelo marca a abertura em +Z.
    bloco(p.motor, 'marinho', esquerda - 5, 8, -4, 10, 2, 9);
    bloco(p.motor, 'marinho', esquerda - 5, 10, -4, 10, 5, 2);
    bloco(p.motor, 'cinza', esquerda - 5, 15, -4, 10, 2, 9);
    for (const x of [esquerda - 5, esquerda + 4]) bloco(p.motor, 'amarelo', x, 10, 4, 1, 5, 1);
    for (const y of [9, 15]) bloco(p.motor, 'amarelo', esquerda - 5, y, 5, 10, 1, 1);
    bloco(p.motor, 'aco', esquerda - 1, 10, -1, 2, 9, 2);
    for (const x of [esquerda - 4, esquerda + 2]) {
      for (let i = 0; i < 3; i++) bloco(p.motor, 'cobre', x, 10 + 2 * i, 0, 2, 1, 4);
    }
    const rotor = Array.from({ length: 3 }, (_, i) => bloco(p.motor, 'laranja', esquerda, 10 + 2 * i, 0));

    function polia(pai, cx, cy) {
      // Disco em fiadas, com duas flanges e um núcleo na altura do cabo.
      for (let z = -5; z <= 5; z++) {
        const largura = Math.floor(Math.sqrt(27 - z * z));
        bloco(pai, 'marinho', cx - largura, cy - 2, z, 2 * largura + 1, 1, 1);
        bloco(pai, 'aco', cx - largura, cy + 1, z, 2 * largura + 1, 1, 1);
      }
      bloco(pai, 'cobre', cx - 2, cy + 2, -2, 4, 1, 4);
      const marcas = Array.from({ length: 4 }, (_, i) => bloco(pai, i % 2 ? 'laranja' : 'amarelo', cx, cy + 2, 0));
      return angulo => marcas.forEach((m, i) => {
        const a = angulo + i * tau / marcas.length;
        mover(m, cx + 3.8 * Math.cos(a), cy + 2, 3.8 * Math.sin(a));
      });
    }

    const moverMotriz = polia(p.polia, esquerda, baixa);
    const moverRetorno = polia(p.retorno, direita, alta);
    bloco(p.retorno, 'escuro', direita - 2, 19, -2, 4, 8, 4);
    bloco(p.retorno, 'cobre', direita - 3, 24, -3, 6, 2, 6);

    bloco(p.torre, 'marinho', -3, 3, -3, 6, 2, 6);
    bloco(p.torre, 'aco', -2, 5, -2, 4, 21, 4);
    for (let y = 7; y < 22; y += 3) bloco(p.torre, 'escuro', -2, y, 2, 4, 1, 1);
    bloco(p.torre, 'amarelo', -3, 26, -8, 6, 1, 16);
    for (const z of [-7, 5]) {
      bloco(p.torre, 'escuro', -4, 25, z, 8, 1, 2);
      for (const x of [-3, 2]) bloco(p.torre, 'cobre', x, 25, z - 1, 1, 1, 1);
    }

    // Segmentos horizontais unidos por degraus na subida. A mesma curva posiciona as cabines.
    let inicio = esquerda;
    let nivel = baixa;
    for (let x = esquerda + 1; x <= direita + 1; x++) {
      const proximo = x <= direita ? Math.round(baixa + (alta - baixa) * (x - esquerda) / (direita - esquerda)) : alta + 1;
      if (proximo === nivel) continue;
      for (const z of [-raio, raio]) {
        bloco(p.cabo, 'piso', inicio, nivel, z, x - inicio, 1, 1);
        if (x <= direita) bloco(p.cabo, 'piso', x, nivel, z);
      }
      inicio = x;
      nivel = proximo;
    }
    for (const [cx, cy, lado] of [[esquerda, baixa, -1], [direita, alta, 1]]) {
      let anterior = cx;
      for (let z = -raio + 1; z < raio; z++) {
        const x = cx + lado * Math.round(Math.sqrt(raio * raio - z * z));
        bloco(p.cabo, 'piso', Math.min(x, anterior), cy, z, Math.abs(x - anterior) + 1);
        anterior = x;
      }
      bloco(p.cabo, 'piso', Math.min(cx + lado, anterior), cy, raio, Math.abs(cx - anterior));
    }
    const marcasCabo = Array.from({ length: 7 }, () => bloco(p.cabo, 'branco', 0, 0, 0));
    const cabines = ['azul', 'laranja'].map(cor => {
      const q = grupo(p.cabines);
      bloco(q, 'aco', 0, -4, 0, 1, 4, 1);
      bloco(q, 'amarelo', -1, -2, 0, 3, 1, 1);
      bloco(q, cor, -3, -5, -2, 7, 1, 5);
      bloco(q, 'escuro', -3, -9, -2, 7, 4, 1);
      bloco(q, cor, -3, -10, -2, 7, 1, 5);
      bloco(q, 'branco', -2, -9, -1, 5, 1, 1);
      for (const x of [-3, 3]) bloco(q, cor, x, -9, -1, 1, 4, 4);
      for (const x of [-3, 0, 3]) bloco(q, 'amarelo', x, -9, 3, 1, 4, 1);
      bloco(q, 'ciano', -2, -8, -3, 5, 2, 1);
      return q;
    });

    bloco(p.indicador, 'aco', -9, 3, 11, 2, 8, 2);
    bloco(p.indicador, 'piso', -12, 10, 11, 8, 4, 2);
    bloco(p.indicador, 'aco', -12, 14, 11, 8, 1, 2);
    const cores = ['verde', 'ciano', 'amarelo'];
    const sinais = cores.map((cor, i) => bloco(p.indicador, cor, -11 + 2 * i, 11, 13, 1, 2, 1, true));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      moverMotriz(e.giro);
      moverRetorno(e.giro);
      rotor.forEach((m, i) => mover(m, esquerda + 1.4 * Math.cos(3 * e.giro + i), 10 + 2 * i,
        1.4 * Math.sin(3 * e.giro + i)));
      cabines.forEach((q, i) => deslocar(q, ...trajeto(e.distancia + i * percurso / cabines.length)));
      marcasCabo.forEach((m, i) => {
        const [x, y, z] = trajeto(e.distancia + i * percurso / marcasCabo.length);
        mover(m, x, y + 1, z);
      });
      sinais.forEach((m, i) => {
        const cor = e.falha && i === 0 ? 'vermelho' : i < Math.ceil(e.velocidade * sinais.length) ? cores[i] : null;
        m.material = cor ? material(cor, true) : material('escuro');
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
;(function(){const a=window["MPM03154TelefericoVoxelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03154TelefericoVoxelV1"]=a;})();
;(function(){if(typeof K["MPM03154TelefericoVoxelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03154TelefericoVoxelV1",true);
