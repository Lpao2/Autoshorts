;(function(){if(Object.hasOwn(K,"MPM03088ReatorNuclearCorteV1")||Object.hasOwn(window,"MPM03088ReatorNuclearCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03088ReatorNuclearCorteV1");})();
/* Acervo 3D: MPM03088ReatorNuclearCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03088ReatorNuclearCorteV1 && root.MPM03088ReatorNuclearCorteV1 !== api) throw Error('namespace ocupado'); root.MPM03088ReatorNuclearCorteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "vaso", "nucleo", "barras_controle", "primario", "bomba", "gerador_vapor", "secundario", "indicador", "agua", "vapor"]);
  const portas = Object.freeze(["primario", "secundario"]);
  const pois = Object.freeze(["centro", "base", "vaso", "nucleo", "barras_controle", "primario", "bomba", "gerador_vapor", "secundario", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'parada_automatica']);
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);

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
    const insercao = !ativo || falhou ? 1 : .27 + .64 * (.5 + .5 * Math.sin(tempo * 1.26 - .8));
    const potencia = ativo && !falhou ? 1 - insercao : 0;
    const calorResidual = ativo ? .15 + potencia * .85 : 0;
    return { ativo, tempo, falhou, insercao, potencia, calorResidual };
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
    g.name = nome || 'MPM03088ReatorNuclearCorteV1';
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

    base(4.75, 2.13);

    casca(p.vaso, C.salvia, -1.24, .36, -.19, [[.46, 0], [.67, .29], [.70, .56], [.70, 2.37], [.62, 2.49], [.43, 2.68]]);
    for (const y of [.94, 2.69, 2.82]) {
      for (const x of [-1.91, -.57]) cilindro(p.vaso, C.metal, .073, .071, x, y, -.14, 'y', 8);
    }
    caixa(p.nucleo, C.metal, 1.03, .125, .64, -1.24, .82, .14);
    caixa(p.nucleo, C.metal, 1.03, .105, .64, -1.24, 1.56, .14);
    const aceso = luz(C.brasa, .3);
    const filamentos = [];
    const calor = grupo(p.agua);
    calor.name = "calor";
    for (let i = 0; i < 6; i++) for (const z of [-.02, .18, .37]) {
      const x = -1.69 + i * .18;
      cilindro(p.nucleo, C.cobre, .055, .81, x, 1.20, z, 'y', 10);
      if (z > .3) filamentos.push(cilindro(calor, C.brasa, .035, .59, x, 1.21, z + .044, 'y', 8, aceso));
    }
    const inseridor = grupo(p.barras_controle, -1.24, 2.5, .28);
    for (const dx of [-.38, 0, .38]) {
      cilindro(p.vaso, C.metal, .085, .33, -1.24 + dx, 2.99, .20, 'y', 16);
      cilindro(inseridor, C.escuro, .043, 1.01, dx, 0, 0, 'y', 10);
      cilindro(inseridor, C.amarelo, .069, .12, dx, -.43, 0, 'y', 12);
    }
    caixa(inseridor, C.petroleo, .96, .12, .20, 0, .28, 0);

    casca(p.gerador_vapor, C.creme, 1.26, .44, -.31, [[.51, 0], [.63, .27], [.63, 2.42], [.46, 2.69], [.22, 2.84]]);
    for (const y of [1.12, 2.39]) caixa(p.gerador_vapor, C.metal, 1.04, .10, .60, 1.26, y, -.10);
    for (let i = 0; i < 5; i++) {
      const x = 1.26 + (i - 2) * .215;
      const loop = curva([[x - .062, .73, .10], [x - .06, 2.41 - i * .04, .10],
        [x, 2.59 - i * .04, .12], [x + .063, 2.37 - i * .04, .19], [x + .063, .73, .19]]);
      tubo(p.gerador_vapor, C.cobre, .034, loop);
    }

    const quente = curva([[-.64, 2.13, -.06], [-.15, 2.24, .06], [.35, 2.08, .08], [.72, 1.91, -.03]]);
    const retorno = curva([[1.32, .74, .08], [1.28, .65, .51], [.67, .70, .65],
      [-.20, .70, .52], [-.62, .88, .21]]);
    tubo(p.primario, C.cobre, .082, quente);
    tubo(p.primario, C.azul, .082, retorno);
    for (const [x, y, z] of [[-.59, 2.16, -.06], [.69, 1.92, -.03], [-.58, .87, .22]]) {
      cilindro(p.primario, C.metal, .142, .085, x, y, z, 'x', 14);
    }
    const rotor = grupo(p.bomba, .30, .70, .64);
    cilindro(p.bomba, C.petroleo, .247, .19, .30, .70, .61, 'z');
    anel(p.bomba, C.amarelo, .211, .026, .30, .70, .73);
    cilindro(rotor, C.metal, .083, .15, 0, 0, .15, 'z', 12);
    for (let i = 0; i < 7; i++) {
      const q = grupo(rotor);
      q.rotation.z = i * TAU / 7;
      caixa(q, C.metal, .075, .13, .048, .024, .126, .13).rotation.z = -.32;
    }
    const saida = curva([[1.29, 2.25, .38], [1.32, 2.86, .38], [1.31, 3.42, .09], [1.76, 3.47, -.05], [2.04, 3.47, -.05]]);
    const entrada = curva([[2.25, 1.01, .20], [1.99, 1.01, .20], [1.80, 1.18, .24], [1.34, 1.25, .36]]);
    tubo(p.secundario, C.metal, .093, curva([[1.26, 3.18, -.29], [1.30, 3.47, -.12], [1.73, 3.47, -.05], [2.04, 3.47, -.05]]));
    tubo(p.secundario, C.azul, .066, entrada, vidro);
    cilindro(p.secundario, C.cobre, .144, .10, 2.04, 3.47, -.05, 'x', 14);

    barra(p.indicador, C.petroleo, .059, [2.05, .34, .55], [2.05, 1.93, .55]);
    const mostra = medidor(p.indicador, 2.05, 1.93, .55, .251);
    const aguaQuente = particulas(p.agua, C.laranja, 8, .051, curva(quente.points.map(v => [v.x, v.y, v.z + .09])));
    const aguaFria = particulas(p.agua, C.agua, 10, .049, curva(retorno.points.map(v => [v.x, v.y + .078, v.z + .038])));
    const aguaSec = particulas(p.agua, C.agua, 5, .043, entrada);
    const vapor = particulas(p.vapor, C.laranja, 10, .050, saida);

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
      inseridor.position.y = 2.62 - .74 * e.insercao;
      rotor.rotation.z = -e.tempo * 5;
      filamentos[0].material.emissiveIntensity = .06 + e.calorResidual * 1.8;
      mostra(e.potencia);
      aguaQuente(e.tempo * .62, e.ativo, .65 + .35 * e.calorResidual);
      aguaFria(e.tempo * .53, e.ativo);
      aguaSec(e.tempo * .55, e.ativo);
      vapor(e.tempo * (.35 + .55 * e.potencia), e.ativo, .50 + .60 * e.calorResidual);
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
;(function(){const a=window["MPM03088ReatorNuclearCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03088ReatorNuclearCorteV1"]=a;})();
;(function(){if(typeof K["MPM03088ReatorNuclearCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03088ReatorNuclearCorteV1",true);
