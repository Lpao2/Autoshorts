;(function(){if(Object.hasOwn(K,"MPM03094MaquinaCafeEspressoV1")||Object.hasOwn(window,"MPM03094MaquinaCafeEspressoV1"))throw Error("Expanded namespace occupied: "+"MPM03094MaquinaCafeEspressoV1");})();
/* Acervo 3D: MPM03094MaquinaCafeEspressoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03094MaquinaCafeEspressoV1 && root.MPM03094MaquinaCafeEspressoV1 !== api) throw Error('namespace ocupado'); root.MPM03094MaquinaCafeEspressoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "estrutura", "reservatorio", "bomba", "caldeira", "grupo_extracao", "lanca_vapor", "xicara", "indicador", "agua", "vapor"]);
  const portas = Object.freeze(["reservatorio", "grupo_extracao", "lanca_vapor"]);
  const pois = Object.freeze(["centro", "base", "estrutura", "reservatorio", "bomba", "caldeira", "grupo_extracao", "lanca_vapor", "xicara", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'filtro_obstruido']);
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
    const fase = volta(tempo / 6.15 + .17);
    const extrai = ativo ? suave(fase, .05, .23) - suave(fase, .68, .82) : 0;
    const cafe = falhou ? 0 : extrai;
    const vaporiza = ativo && !falhou ? suave(fase, .81, .89) - suave(fase, .93, 1) : 0;
    return { ativo, falhou, tempo, extrai, cafe, vaporiza, pressao: extrai * (falhou ? 1 : .72) };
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
    g.name = nome || 'MPM03094MaquinaCafeEspressoV1';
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
    function elipse(pai, cor, x, y, z, rx, ry, rz, op) {
      const m = malha(pai, new T.SphereGeometry(1, 12, 8), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(vetor), false, 'centripetal');
    }
    function tubo(pai, cor, raio, caminho, op = aco, segmentos = 24) {
      return malha(pai, new T.TubeGeometry(caminho, segmentos, raio, 6, false), cor, 0, 0, 0, op);
    }
    function casca(pai, cor, x, y, z, perfil, op = aco) {
      // O torno ocupa a meia circunferência de trás. O contorno amarelo marca as duas faces do corte.
      const forma = perfil.map(([r, h]) => new T.Vector2(r, h));
      malha(pai, new T.LatheGeometry(forma, 24, Math.PI / 2, Math.PI), cor, x, y, z, { ...op, side: T.DoubleSide });
      for (const lado of [-1, 1]) {
        for (let i = 1; i < perfil.length; i++) {
          const [r0, h0] = perfil[i - 1], [r1, h1] = perfil[i];
          barra(pai, C.amarelo, .027, [x + lado * r0, y + h0, z], [x + lado * r1, y + h1, z], 8);
        }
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

    base(3.89, 1.97);
    caixa(p.estrutura, C.petroleo, 3.52, 2.46, .16, 0, 1.63, -.73);
    for (const x of [-1.69, 1.69]) {
      caixa(p.estrutura, C.salvia, .20, 2.48, .66, x, 1.62, -.40);
      caixa(p.estrutura, C.amarelo, .065, 2.46, .066, x, 1.62, -.045);
      for (let i = 0; i < 7; i++) cilindro(p.estrutura, C.metal, .039, .043, x, .51 + .34 * i, 0, 'z', 6);
    }
    caixa(p.estrutura, C.salvia, 3.55, .17, 1.21, 0, 2.91, -.24);
    for (let i = 0; i < 14; i++) caixa(p.base, C.metal, .045, .053, .93, -.79 + i * .16, .409, .40);

    casca(p.reservatorio, C.vidro, -1.21, .46, -.14, [[.30, 0], [.35, .079], [.35, 1.67], [.31, 1.71]], vidro);
    const aguaTanque = cilindro(p.reservatorio, C.agua, .28, 1.18, -1.21, 1.06, -.13, 'y', 24, vidro);
    cilindro(p.reservatorio, C.petroleo, .355, .112, -1.21, 2.16, -.14);
    anel(p.reservatorio, C.amarelo, .311, .023, -1.21, 2.226, -.14, 'y', 22);

    cilindro(p.bomba, C.petroleo, .212, .74, -.55, 1.49, .36, 'y', 24, vidro);
    for (const y of [1.14, 1.83]) cilindro(p.bomba, C.metal, .226, .107, -.55, y, .36, 'y', 8);
    for (let i = 0; i < 7; i++) anel(p.bomba, C.cobre, .177, .028, -.55, 1.25 + i * .075, .36, 'y', 17);
    const pistao = grupo(p.bomba, -.55, 1.49, .38);
    cilindro(pistao, C.metal, .093, .47, 0, 0, 0);
    cilindro(pistao, C.amarelo, .131, .083, 0, .14, 0);

    casca(p.caldeira, C.cobre, .51, 1.51, -.18, [[.38, 0], [.50, .15], [.50, .96], [.42, 1.09], [.29, 1.14]]);
    for (const y of [1.66, 2.48]) for (const x of [.03, .99]) cilindro(p.caldeira, C.metal, .07, .075, x, y, -.12, 'y', 8);
    const perfil = [];
    for (let i = 0; i < 55; i++) {
      const a = i * TAU / 17;
      perfil.push([.51 + .29 * Math.cos(a), 1.70 + i * .012, -.06 + .24 * Math.sin(a)]);
    }
    const resistencia = tubo(p.caldeira, C.brasa, .041, curva(perfil), luz(C.brasa, .38), 54);
    const fria = curva([[-1.21, .72, .21], [-1.21, .91, .45], [-.67, .95, .46], [-.55, 1.11, .42], [-.55, 1.70, .43], [-.43, 1.97, .35], [-.02, 2.10, .25], [.25, 2.02, .16]]);
    const quente = curva([[.70, 2.44, .13], [.99, 2.30, .27], [.88, 2.06, .28], [.58, 1.82, .35], [.52, 1.51, .53], [.52, 1.27, .53]]);
    tubo(p.bomba, C.azul, .052, fria, vidro);
    tubo(p.caldeira, C.cobre, .055, quente, vidro);

    cilindro(p.grupo_extracao, C.metal, .367, .141, .52, 1.50, .51);
    casca(p.grupo_extracao, C.metal, .52, 1.22, .51, [[.20, 0], [.32, .065], [.32, .22]]);
    cilindro(p.grupo_extracao, 0x795542, .282, .085, .52, 1.377, .51);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39996, r = .065 + .15 * i / 13;
      elipse(p.grupo_extracao, C.cobre, .52 + Math.cos(a) * r, 1.407, .51 + Math.sin(a) * r, .031, .017, .030);
    }
    barra(p.grupo_extracao, C.metal, .066, [.77, 1.32, .55], [1.24, 1.31, .76]);
    barra(p.grupo_extracao, C.petroleo, .104, [1.10, 1.32, .71], [1.70, 1.27, .96], 18);
    cilindro(p.grupo_extracao, C.cobre, .079, .116, .52, 1.19, .51);

    const xicara = grupo(p.xicara, .52, .45, .62);
    const perfilXicara = [[0, .025], [.18, .025], [.24, .16], [.255, .36], [.255, .42], [.216, .42], [.210, .22], [.15, .08], [0, .08]];
    malha(xicara, new T.LatheGeometry(perfilXicara.map(([r, y]) => new T.Vector2(r, y)), 30), C.creme);
    anel(xicara, C.creme, .119, .042, .263, .261, 0);
    cilindro(xicara, C.metal, .325, .042, 0, .028, 0);
    const bebida = cilindro(xicara, 0x985c45, .179, .034, 0, .13, 0);

    const canoVapor = curva([[1.11, 2.20, .29], [1.40, 2.10, .48], [1.47, 1.66, .51], [1.58, 1.32, .61], [1.67, .95, .75]]);
    tubo(p.lanca_vapor, C.metal, .055, canoVapor);
    cilindro(p.lanca_vapor, C.cobre, .077, .115, 1.67, .98, .744);
    const botao = grupo(p.lanca_vapor, 1.38, 2.13, .51);
    cilindro(botao, C.petroleo, .156, .13, 0, 0, 0, 'z', 12);
    caixa(botao, C.amarelo, .051, .222, .044, 0, 0, .078);
    const mostra = medidor(p.indicador, -.50, 2.47, .42, .228);
    const rotaFria = particulas(p.agua, C.agua, 12, .046, fria);
    const rotaQuente = particulas(p.agua, C.laranja, 11, .044, quente);
    const gotas = particulas(p.agua, 0xb88052, 7, .035, curva([[.52, 1.12, .51], [.52, .91, .55], [.52, .64, .60]]));
    const jato = particulas(p.vapor, C.laranja, 8, .041, curva([[1.67, .94, .75], [1.72, .74, .85], [1.76, .68, 1.02]]));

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
      pistao.position.y = 1.50 + e.extrai * .087 * Math.sin(e.tempo * 15);
      resistencia.material.emissiveIntensity = .08 + 1.34 * e.extrai;
      aguaTanque.scale.y = 1 - .15 * e.extrai;
      aguaTanque.position.y = .48 + .59 * aguaTanque.scale.y;
      bebida.position.y = .12 + .17 * suave(e.tempo % 6.15, .63, 4.48);
      bebida.visible = e.cafe > .06;
      botao.rotation.z = -1.16 * e.vaporiza;
      mostra(e.pressao);
      rotaFria(e.tempo * .74, e.extrai > .06);
      rotaQuente(e.tempo * .82, e.extrai > .06, 1, false);
      gotas(e.tempo * 1.37, e.cafe > .13, .66 + .55 * e.cafe);
      jato(e.tempo * 1.17, e.vaporiza > .09);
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
;(function(){const a=window["MPM03094MaquinaCafeEspressoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03094MaquinaCafeEspressoV1"]=a;})();
;(function(){if(typeof K["MPM03094MaquinaCafeEspressoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03094MaquinaCafeEspressoV1",true);
