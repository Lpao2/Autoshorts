;(function(){if(Object.hasOwn(K,"MPM03092TurbocompressorCorteV1")||Object.hasOwn(window,"MPM03092TurbocompressorCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03092TurbocompressorCorteV1");})();
/* Acervo 3D: MPM03092TurbocompressorCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03092TurbocompressorCorteV1 && root.MPM03092TurbocompressorCorteV1 !== api) throw Error('namespace ocupado'); root.MPM03092TurbocompressorCorteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "coletor_quente", "voluta_quente", "turbina", "eixo", "voluta_fria", "compressor", "admissao", "descarga", "valvula_alivio", "indicador", "fluxo"]);
  const portas = Object.freeze(["coletor_quente", "admissao", "descarga"]);
  const pois = Object.freeze(["centro", "base", "coletor_quente", "voluta_quente", "turbina", "eixo", "voluta_fria", "compressor", "admissao", "descarga", "valvula_alivio", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'alivio_aberto']);
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  function suave(n, a, b) {
    const u = limite((n - a) / (b - a));
    return u * u * (3 - 2 * u);
  }

  function normalizar(controles) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const fase = volta(tempo / 5.8 + .1);
    const demanda = .27 + .68 * (suave(fase, .0, .42) - suave(fase, .62, 1));
    const valvula = falhou ? 1 : ativo ? suave(demanda, .55, .87) : 0;
    const pressao = ativo ? demanda * (1 - .61 * valvula) : 0;
    const giro = ativo ? tempo * (falhou ? 2.5 : 7) : 0;
    return { ativo, falhou, tempo, valvula, pressao, giro };
  }

  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, vidro: 0xb7d3ca, borracha: 0x455451,
  });

  function bloco(T, w, h, d, r = .035) {
    r = Math.min(r, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const ponto = new T.Vector3(), centro = new T.Vector3(), normal = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      ponto.fromBufferAttribute(pos, i);
      centro.set(
        limite(ponto.x, -w / 2 + r, w / 2 - r),
        limite(ponto.y, -h / 2 + r, h / 2 - r),
        limite(ponto.z, -d / 2 + r, d / 2 - r),
      );
      normal.subVectors(ponto, centro).normalize();
      ponto.copy(centro).addScaledVector(normal, r);
      pos.setXYZ(i, ponto.x, ponto.y, ponto.z);
      nor.setXYZ(i, normal.x, normal.y, normal.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03092TurbocompressorCorteV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }

    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const materiais = new Map(), geometrias = new Set();

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .7, metalness: .09, ...op }));
      }
      const m = new T.Mesh(geo, materiais.get(chave));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    const aco = { roughness: .47, metalness: .26 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    const luz = (cor, intensidade = .7) => ({ emissive: cor, emissiveIntensity: intensidade });
    const vetor = ponto => new T.Vector3(...ponto);

    function caixa(pai, cor, w, h, d, x, y, z, op, raio) {
      return malha(pai, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function haste(m, a, b) {
      const inicio = vetor(a), delta = vetor(b).sub(inicio);
      m.position.copy(inicio).addScaledVector(delta, .5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize());
      m.scale.y = delta.length();
      return m;
    }
    function cilindro(pai, cor, r, h, x, y, z, eixo = 'y', n = 24, op = aco, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function barra(pai, cor, raio, a, b, n = 12, op = aco) {
      return haste(cilindro(pai, cor, raio, 1, 0, 0, 0, 'y', n, op), a, b);
    }
    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 28, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(vetor), false, 'centripetal');
    }
    function tubo(pai, cor, raio, caminho, op = aco, segmentos = 24) {
      return malha(pai, new T.TubeGeometry(caminho, segmentos, raio, 6, false), cor, 0, 0, 0, op);
    }
    function pinos(pai, cor, x, y, z, raio, numero, tamanho = .039) {
      for (let i = 0; i < numero; i++) {
        const a = i * TAU / numero;
        cilindro(pai, cor, tamanho, .048, x + raio * Math.cos(a), y + raio * Math.sin(a), z, 'z', 6);
      }
    }
    function base(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.petroleo, .48, .16, d * .94, x, .08, 0);
        for (const z of [-d * .38, d * .38]) cilindro(p.base, C.metal, .07, .05, x, .18, z, 'y', 6);
      }
      caixa(p.base, C.petroleo, w, .17, d, 0, .24, 0);
      caixa(p.base, C.salvia, w * .94, .043, d * .92, 0, .337, 0);
      for (const x of [-w * .38, w * .38]) {
        caixa(p.base, C.metal, w * .14, .048, .035, x, .23, d / 2);
      }
    }
    function medidor(pai, x, y, z, r) {
      cilindro(pai, C.petroleo, r * 1.12, .13, x, y, z, 'z');
      cilindro(pai, C.creme, r * .98, .025, x, y, z + .07, 'z');
      anel(pai, C.amarelo, r, .024, x, y, z + .09);
      for (let i = 0; i < 9; i++) {
        const a = 2.25 - i * .56;
        const q = grupo(pai, x, y, z + .092);
        q.rotation.z = a;
        caixa(q, i > 6 ? C.vermelho : C.petroleo, .021, r * .18, .012, 0, r * .78, 0);
      }
      const ponteiro = grupo(pai, x, y, z + .12);
      caixa(ponteiro, C.cobre, .027, r * .91, .021, 0, r * .33, 0);
      cilindro(pai, C.petroleo, .041, .035, x, y, z + .135, 'z', 12);
      return valor => { ponteiro.rotation.z = 2.25 - 4.48 * limite(valor); };
    }
    function particulas(pai, cor, n, r, caminho) {
      const geo = new T.SphereGeometry(r, 7, 5);
      const pontos = Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, luz(cor)));
      return (fase, visivel, tamanho = 1, reverso = false) => {
        pontos.forEach((m, i) => {
          const u = volta(fase + i / n);
          caminho.getPointAt(reverso ? 1 - u : u, m.position);
          m.rotation.set(0, 0, 0);
          m.scale.setScalar(tamanho);
          m.visible = visivel;
        });
      };
    }

    base(4.83, 2.45);
    const angulo = 1.18, altura = 1.64;
    function axial(pai, z) {
      const q = grupo(pai, Math.sin(angulo) * z, altura, Math.cos(angulo) * z);
      q.rotation.y = angulo;
      return q;
    }
    function voluta(pai, posicao, cor, inicio) {
      const q = axial(pai, posicao);
      const pontos = [];
      for (let i = 0; i <= 34; i++) {
        const a = inicio + i * TAU / 35, r = .75 + .18 * i / 34;
        pontos.push([r * Math.cos(a), r * Math.sin(a), -.05]);
      }
      tubo(q, cor, .195, curva(pontos), aco, 52);
      tubo(q, C.amarelo, .031, curva(pontos.map(([x, y]) => [x, y, .154])), aco, 52);
      malha(q, new T.RingGeometry(.695, .87, 36), C.metal, 0, 0, -.205, { ...aco, side: T.DoubleSide });
      pinos(q, C.metal, 0, 0, .14, .81, 8, .050);
    }
    voluta(p.voluta_quente, -1.03, C.cobre, Math.PI * .57);
    voluta(p.voluta_fria, 1.03, C.salvia, Math.PI * .74);
    const centro = axial(p.eixo, 0);
    cilindro(centro, C.petroleo, .223, .83, 0, 0, 0, 'z');
    for (const z of [-.41, -.27, .27, .41]) anel(centro, C.cobre, .21, .041, 0, 0, z);
    const eixo = grupo(centro);
    cilindro(eixo, C.metal, .099, 2.19, 0, 0, 0, 'z', 20);
    for (const z of [-.65, .65]) {
      cilindro(eixo, C.cobre, .169, .17, 0, 0, z, 'z', 8);
      caixa(eixo, C.amarelo, .085, .046, .12, .14, 0, z);
    }
    const apoios = [[-.96, -.40], [.88, .36]];
    for (const [x, z] of apoios) {
      caixa(p.base, C.petroleo, .26, .75, .51, x, .72, z);
      caixa(p.base, C.metal, .47, .086, .61, x, .38, z);
    }

    function rotor(pai, z, cor, raio, numero) {
      const suporte = axial(pai, z);
      const q = grupo(suporte);
      cilindro(q, cor, raio * .96, .085, 0, 0, -.10, 'z');
      cilindro(q, C.metal, .183, .26, 0, 0, .02, 'z', 16, aco, .227);
      for (let i = 0; i < numero; i++) {
        const pa = grupo(q);
        pa.rotation.z = TAU * i / numero;
        tubo(pa, cor, .070, curva([[.17, .025, .10], [.33, -.04, .12], [.50, -.16, .06], [raio * .96, -.21, -.042]]), aco, 9);
      }
      cilindro(q, C.cobre, .099, .10, 0, 0, .177, 'z', 6);
      return q;
    }
    const quente = rotor(p.turbina, -1.03, C.brasa, .622, 11);
    const frio = rotor(p.compressor, 1.03, C.metal, .652, 13);
    const arEntrada = axial(p.admissao, 1.29);
    anel(arEntrada, C.azul, .247, .070, 0, 0, .30);
    malha(arEntrada, new T.CylinderGeometry(.25, .23, .34, 28, 1, true), C.vidro, 0, 0, .13, vidro).rotation.x = Math.PI / 2;

    const escape = curva([[-2.22, 2.52, -.54], [-1.81, 2.52, -.54], [-1.39, 2.62, -.58],
      [-1.00, 2.44, -.27], [-.92, 2.24, -.40], [-.74, 1.87, -.46]]);
    tubo(p.coletor_quente, C.cobre, .147, curva(escape.points.slice(0, 4)));
    cilindro(p.coletor_quente, C.metal, .242, .083, -2.22, 2.52, -.54, 'x', 8);
    const saida = curva([[.94, 1.73, .87], [.81, 2.09, .79], [.70, 2.36, .79], [1.14, 2.65, .71], [1.64, 2.83, .40], [2.28, 2.81, .16]]);
    tubo(p.descarga, C.azul, .134, curva(saida.points.slice(2)));
    cilindro(p.descarga, C.metal, .21, .081, 2.27, 2.81, .16, 'x', 8);
    const desvio = curva([[-1.76, 2.55, -.47], [-1.85, 2.25, .02], [-1.89, 1.83, .27],
      [-1.57, 1.47, .28], [-1.12, 1.35, -.02]]);
    tubo(p.valvula_alivio, C.cobre, .090, desvio, vidro);
    cilindro(p.valvula_alivio, C.petroleo, .168, .30, -1.90, 2.13, .51, 'y');
    const hasteValvula = grupo(p.valvula_alivio, -1.89, 1.90, .30);
    cilindro(hasteValvula, C.metal, .046, .46, 0, 0, .11);
    const borboleta = grupo(p.valvula_alivio, -1.89, 1.82, .27);
    cilindro(borboleta, C.amarelo, .128, .033, 0, 0, 0, 'x', 16);
    barra(p.indicador, C.petroleo, .065, [1.92, .35, .27], [1.92, 1.36, .27]);
    const mostra = medidor(p.indicador, 1.92, 1.36, .27, .252);
    const gases = particulas(p.fluxo, C.laranja, 12, .051, curva(escape.points.map(v => [v.x, v.y, v.z + .13])));
    const arFrio = particulas(p.fluxo, C.agua, 11, .047, curva(saida.points.map(v => [v.x, v.y, v.z + .115])));
    const arAxial = particulas(p.fluxo, C.agua, 6, .052, curva([[1.68, 1.64, .67], [1.42, 1.64, .56], [.99, 1.64, .39]]));
    const alivio = particulas(p.fluxo, C.laranja, 8, .042, desvio);

    // Repõe também as poses dos elementos ocultos antes de avaliar o quadro pedido.
    const repouso = [];
    g.traverse(m => {
      if (m.isMesh) repouso.push([m, m.position.clone(), m.quaternion.clone(), m.scale.clone(), m.visible]);
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, rot, scale, visivel] of repouso) {
        m.position.copy(pos);
        m.quaternion.copy(rot);
        m.scale.copy(scale);
        m.visible = visivel;
      }
      eixo.rotation.z = e.giro;
      quente.rotation.z = e.giro;
      frio.rotation.z = e.giro;
      borboleta.rotation.z = e.valvula * 1.5;
      hasteValvula.position.y = 1.84 + e.valvula * .17;
      mostra(e.pressao);
      gases(e.tempo * .76, e.ativo, 1 - .36 * e.valvula);
      arAxial(e.tempo * 1.05, e.ativo);
      arFrio(e.tempo * .82, e.ativo, .54 + e.pressao);
      alivio(e.tempo * .83, e.valvula > .10, .64 + .40 * e.valvula);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03092TurbocompressorCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03092TurbocompressorCorteV1"]=a;})();
;(function(){if(typeof K["MPM03092TurbocompressorCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03092TurbocompressorCorteV1",true);
