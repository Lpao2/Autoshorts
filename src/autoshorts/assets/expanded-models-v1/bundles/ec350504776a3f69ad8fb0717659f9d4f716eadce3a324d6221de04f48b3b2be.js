;(function(){if(Object.hasOwn(K,"MPM03091TurbinaPeltonV1")||Object.hasOwn(window,"MPM03091TurbinaPeltonV1"))throw Error("Expanded namespace occupied: "+"MPM03091TurbinaPeltonV1");})();
/* Acervo 3D: MPM03091TurbinaPeltonV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03091TurbinaPeltonV1 && root.MPM03091TurbinaPeltonV1 !== api) throw Error('namespace ocupado'); root.MPM03091TurbinaPeltonV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "roda", "eixo", "mancal", "bico", "agulha", "calha", "indicador", "jato", "agua"]);
  const portas = Object.freeze(["bico", "calha"]);
  const pois = Object.freeze(["centro", "base", "carcaca", "roda", "eixo", "mancal", "bico", "agulha", "calha", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bico_obstruido']);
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
    const abertura = ativo && !falhou ? .49 + .33 * Math.sin(tempo * 1.4 + .5) : 0;
    // Integral da rotação ao longo do ciclo de vazão.
    const giro = abertura > 0 ? 3.0 * (.49 * tempo + .33 / 1.4 * (Math.cos(.5) - Math.cos(tempo * 1.4 + .5))) : 0;
    return { ativo, falhou, tempo, abertura, giro };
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
    g.name = nome || 'MPM03091TurbinaPeltonV1';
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

    base(4.65, 2.02);
    const xRoda = .62, yRoda = 1.75;
    const ancoragem = grupo(p.carcaca, xRoda, yRoda, -.51);
    malha(ancoragem, new T.RingGeometry(.99, 1.23, 48), C.salvia, 0, 0, 0, { ...aco, side: T.DoubleSide });
    for (const z of [-.54, -.26]) anel(p.carcaca, z < -.5 ? C.petroleo : C.amarelo, 1.205, .040, xRoda, yRoda, z);
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      barra(p.carcaca, C.salvia, .058,
        [xRoda + Math.cos(a) * 1.18, yRoda + Math.sin(a) * 1.18, -.55],
        [xRoda + Math.cos(a) * 1.18, yRoda + Math.sin(a) * 1.18, -.26]);
    }
    const rotor = grupo(p.roda, xRoda, yRoda, .04);
    cilindro(rotor, C.petroleo, .53, .19, 0, 0, -.09, 'z', 36);
    anel(rotor, C.cobre, .47, .037, 0, 0, .019);
    pinos(rotor, C.metal, 0, 0, .066, .39, 9);
    const perfilConcha = [[0, .07], [.074, .044], [.14, -.012], [.152, -.085], [.137, -.102], [.123, -.052], [.069, .007], [0, .036]];
    const colher = new T.LatheGeometry(perfilConcha.map(([r, y]) => new T.Vector2(r, y)), 14);
    for (let i = 0; i < 13; i++) {
      const q = grupo(rotor);
      q.rotation.z = i * TAU / 13;
      caixa(q, C.cobre, .133, .39, .17, 0, .632, -.02);
      for (const z of [-.115, .174]) {
        const m = malha(q, colher, C.metal, .015, .954, z, { ...aco, side: T.DoubleSide });
        m.rotation.z = -1.18;
        m.scale.set(.97, 1, .97);
      }
      caixa(q, C.cobre, .145, .19, .067, .021, .959, .03).rotation.z = -.36;
    }

    for (const x of [.30, .94]) barra(p.mancal, C.petroleo, .116, [x, .36, -.55], [xRoda, yRoda, -.50]);
    cilindro(p.mancal, C.salvia, .245, .29, xRoda, yRoda, -.48, 'z', 20);
    const ponta = grupo(p.eixo, xRoda, yRoda, .1);
    cilindro(ponta, C.metal, .139, .52, 0, 0, -.055, 'z', 18);
    cilindro(ponta, C.cobre, .204, .082, 0, 0, .17, 'z', 10);
    caixa(ponta, C.amarelo, .094, .148, .073, .064, .092, .225);

    const yJato = .83, zJato = .07;
    cilindro(p.bico, C.salvia, .196, .68, -1.71, yJato, zJato, 'x');
    cilindro(p.bico, C.creme, .092, .38, -1.23, yJato, zJato, 'x', 22, vidro, .184);
    for (const [x, r] of [[-2.02, .235], [-1.41, .206], [-1.045, .099]]) {
      anel(p.bico, C.amarelo, r, .027, x, yJato, zJato, 'x');
    }
    caixa(p.bico, C.petroleo, .51, .44, .57, -1.76, .52, .06);
    const agulha = grupo(p.agulha, -1.44, yJato, zJato);
    cilindro(agulha, C.metal, .048, .55, 0, 0, 0, 'x', 12);
    cilindro(agulha, C.cobre, .007, .21, .31, 0, 0, 'x', 14, aco, .083);
    cilindro(agulha, C.cobre, .145, .12, -.38, 0, 0, 'x', 8);

    caixa(p.calha, C.salvia, 2.25, .086, 1.46, .74, .43, .16);
    for (const z of [-.57, .89]) {
      caixa(p.calha, C.salvia, 2.25, .19, .062, .74, .55, z);
      caixa(p.calha, C.amarelo, 2.25, .032, .063, .74, .65, z);
    }
    for (let i = 0; i < 8; i++) caixa(p.calha, C.metal, .031, .026, 1.36, -.28 + i * .28, .49, .16);
    barra(p.indicador, C.petroleo, .065, [-1.28, .35, -.34], [-1.28, 2.26, -.34]);
    const mostra = medidor(p.indicador, -1.28, 2.25, -.31, .264);
    const jato = particulas(p.jato, C.agua, 13, .052, curva([[-1.06, yJato, zJato], [-.42, yJato, zJato],
      [.18, yJato - .018, zJato], [.68, yJato - .034, zJato]]));
    const desviados = [-.41, .77].map(z => particulas(p.agua, C.azul, 9, .050,
      curva([[.61, .82, .06], [.90, .75, z * .73], [1.25, .54, z], [1.78, .52, z]])));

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
      agulha.position.x = -1.40 - .27 * e.abertura;
      rotor.rotation.z = e.giro;
      ponta.rotation.z = e.giro;
      mostra(e.abertura);
      jato(e.tempo * 1.4, e.abertura > 0, .52 + e.abertura * .8);
      desviados.forEach((reproduzir, i) => reproduzir(e.tempo * 1.15 + i * .13, e.abertura > 0, .6 + e.abertura * .68));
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
;(function(){const a=window["MPM03091TurbinaPeltonV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03091TurbinaPeltonV1"]=a;})();
;(function(){if(typeof K["MPM03091TurbinaPeltonV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03091TurbinaPeltonV1",true);
