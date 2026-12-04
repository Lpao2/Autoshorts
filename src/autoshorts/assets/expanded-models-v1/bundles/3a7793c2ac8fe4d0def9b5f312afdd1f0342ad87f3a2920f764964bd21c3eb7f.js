;(function(){if(Object.hasOwn(K,"MPM03100HidrometroV1")||Object.hasOwn(window,"MPM03100HidrometroV1"))throw Error("Expanded namespace occupied: "+"MPM03100HidrometroV1");})();
/* Acervo 3D: MPM03100HidrometroV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03100HidrometroV1 && root.MPM03100HidrometroV1 !== api) throw Error('namespace ocupado'); root.MPM03100HidrometroV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "entrada", "carcaca", "turbina", "eixo", "engrenagens", "contador", "mostrador", "saida", "agua"]);
  const portas = Object.freeze(["entrada", "saida"]);
  const pois = Object.freeze(["centro", "base", "entrada", "carcaca", "turbina", "eixo", "engrenagens", "contador", "mostrador", "saida"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'rotor_preso']);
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
    const velocidade = ativo ? .59 + .34 * Math.sin(tempo * 1.47) : 0;
    const giro = ativo && !falhou ? 8 * (.59 * tempo + .34 / 1.47 * (1 - Math.cos(tempo * 1.47))) : 0;
    return { ativo, falhou, tempo, velocidade, giro };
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
    g.name = nome || 'MPM03100HidrometroV1';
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
    function engrenagem(pai, x, y, z, r, n, cor) {
      const q = grupo(pai, x, y, z);
      cilindro(q, cor, r, .10, 0, 0, 0, 'z', n * 2);
      for (let i = 0; i < n; i++) {
        const dente = grupo(q);
        dente.rotation.z = i * TAU / n;
        caixa(dente, cor, r * .33, r * .32, .11, 0, r, 0);
      }
      anel(q, C.escuro, r * .69, .017, 0, 0, .059);
      cilindro(q, C.metal, r * .24, .17, 0, 0, 0, 'z', 8);
      return q;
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

    base(4.90, 2.02);
    for (const x of [-1.66, 1.71]) {
      caixa(p.base, C.petroleo, .24, .78, .69, x, .72, 0);
      caixa(p.base, C.salvia, .43, .096, .71, x, 1.02, 0);
    }
    const entra = curva([[-2.32, 1.18, .05], [-1.44, 1.18, .05], [-.83, 1.22, .12],
      [-.65, 1.36, .40], [-.37, 1.37, .45], [.02, 1.38, .53]]);
    const sai = curva([[.08, 1.39, .42], [.55, 1.34, .22], [.82, 1.22, .08], [1.48, 1.18, .04], [2.34, 1.18, .04]]);
    tubo(p.entrada, C.azul, .118, entra, vidro, 30);
    tubo(p.saida, C.azul, .118, sai, vidro, 30);
    for (const [q, lado] of [[p.entrada, -1], [p.saida, 1]]) {
      for (const x of [1.00, 1.56, 2.31]) {
        cilindro(q, C.metal, .237, .115, lado * x, 1.18, .057, 'x', 8);
        anel(q, C.cobre, .179, .026, lado * (x + .065), 1.18, .057, 'x', 16);
      }
    }
    casca(p.carcaca, C.cobre, 0, .86, -.03, [[.52, 0], [.76, .17], [.76, .75], [.67, .87], [.57, .91]]);
    for (const y of [1.05, 1.61]) {
      for (const x of [-.73, .73]) cilindro(p.carcaca, C.metal, .089, .092, x, y, .015, 'y', 8);
    }
    cilindro(p.carcaca, C.salvia, .71, .084, 0, .96, -.012);
    caixa(p.carcaca, C.amarelo, 1.31, .059, .071, 0, 1.70, .23);

    const rot = grupo(p.turbina, 0, 1.30, .066);
    cilindro(rot, C.petroleo, .421, .089, 0, 0, 0, 'y', 28);
    cilindro(rot, C.cobre, .144, .18, 0, .077, 0);
    for (let i = 0; i < 10; i++) {
      const q = grupo(rot);
      q.rotation.y = TAU * i / 10;
      caixa(q, C.azul, .155, .225, .078, .38, .14, .04).rotation.y = -.39;
    }

    const eixo = grupo(p.eixo, 0, 1.74, .131);
    cilindro(eixo, C.metal, .072, .58, 0, -.093, 0);
    cilindro(eixo, C.cobre, .138, .13, 0, .16, 0, 'y', 8);
    caixa(eixo, C.amarelo, .059, .13, .066, .124, .13, 0);
    const painel = grupo(p.engrenagens, 0, 1.77, .27);
    for (const x of [-.63, .69]) {
      barra(p.engrenagens, C.salvia, .070, [x, 1.69, -.17], [x, 2.48, -.17]);
      cilindro(p.engrenagens, C.metal, .094, .081, x, 1.76, -.17, 'y', 8);
    }
    anel(eixo, C.cobre, .152, .028, 0, .18, 0, 'y', 20);
    caixa(painel, C.petroleo, 1.55, .075, .51, 0, 0, -.20);
    const rodaA = engrenagem(painel, -.31, .19, .11, .221, 11, C.cobre);
    const rodaB = engrenagem(painel, .23, .33, .104, .278, 14, C.metal);
    const rodaC = engrenagem(painel, .56, .67, .09, .157, 8, C.cobre);

    caixa(p.contador, C.salvia, 1.79, .58, .21, -.06, 2.67, -.04);
    for (const y of [2.43, 2.93]) caixa(p.contador, C.amarelo, 1.80, .063, .077, -.06, y, .34);
    barra(p.contador, C.metal, .044, [.65, 2.68, .21], [.84, 2.68, .21]);
    tubo(p.contador, C.cobre, .052,
      curva([[.84, 2.68, .21], [.89, 2.56, .21], [.76, 2.47, .27], [.57, 2.45, .31]]));
    const contadores = [];
    for (let i = 0; i < 5; i++) {
      const q = grupo(p.contador, -.71 + i * .314, 2.68, .22);
      cilindro(q, i === 4 ? C.cobre : C.petroleo, .188, .274, 0, 0, 0, 'x', 16);
      for (let j = 0; j < 8; j++) {
        const faixa = grupo(q);
        faixa.rotation.x = j * TAU / 8;
        caixa(faixa, j % 2 ? C.metal : C.creme, .122 + .022 * (j % 3), .073, .018, 0, 0, .186);
      }
      contadores.push(q);
    }
    caixa(p.contador, C.vidro, 1.70, .41, .062, -.06, 2.68, .431, vidro);
    barra(p.mostrador, C.petroleo, .057, [1.26, .36, .73], [1.26, 2.36, .73]);
    const mostra = medidor(p.mostrador, 1.26, 2.32, .73, .258);
    const afluxo = particulas(p.agua, C.agua, 12, .044, entra);
    const efluxo = particulas(p.agua, C.agua, 12, .044, sai);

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
      rot.rotation.y = -e.giro;
      eixo.rotation.y = -e.giro;
      rodaA.rotation.z = e.giro;
      rodaB.rotation.z = -e.giro * 11 / 14;
      rodaC.rotation.z = e.giro * 11 / 8;
      contadores.forEach((q, i) => {
        const passos = e.giro / (2.5 * 4 ** (4 - i));
        q.rotation.x = (Math.floor(passos) + suave(volta(passos), .80, 1)) * TAU / 8;
      });
      mostra(e.falhou ? 0 : e.velocidade);
      afluxo(e.tempo * .72, e.ativo, .66 + e.velocidade * .51);
      efluxo(e.tempo * .72, e.ativo, .66 + e.velocidade * .51);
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
;(function(){const a=window["MPM03100HidrometroV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03100HidrometroV1"]=a;})();
;(function(){if(typeof K["MPM03100HidrometroV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03100HidrometroV1",true);
