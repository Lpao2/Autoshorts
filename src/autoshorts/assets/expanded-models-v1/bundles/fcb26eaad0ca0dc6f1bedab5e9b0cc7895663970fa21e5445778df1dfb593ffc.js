;(function(){if(Object.hasOwn(K,"MPM03095OrdenhadeiraMecanicaV1")||Object.hasOwn(window,"MPM03095OrdenhadeiraMecanicaV1"))throw Error("Expanded namespace occupied: "+"MPM03095OrdenhadeiraMecanicaV1");})();
/* Acervo 3D: MPM03095OrdenhadeiraMecanicaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03095OrdenhadeiraMecanicaV1 && root.MPM03095OrdenhadeiraMecanicaV1 !== api) throw Error('namespace ocupado'); root.MPM03095OrdenhadeiraMecanicaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "ubere", "teteiras", "coletor", "mangueira_leite", "pulsador", "bomba", "tarro", "indicador", "fluxo"]);
  const portas = Object.freeze(["bomba", "tarro"]);
  const pois = Object.freeze(["centro", "base", "ubere", "teteiras", "coletor", "mangueira_leite", "pulsador", "bomba", "tarro", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'perda_vacuo']);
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
    const pulso = ativo && !falhou ? .5 + .48 * Math.sin(tempo * TAU * 1.12) : 0;
    const nivel = ativo && !falhou ? .21 + .46 * suave(volta(tempo / 6.3), 0, 1) : .21;
    return { ativo, falhou, tempo, pulso, nivel };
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
    g.name = nome || 'MPM03095OrdenhadeiraMecanicaV1';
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

    base(4.74, 2.28);
    for (const z of [-1.02, 1.02]) {
      cilindro(p.base, C.borracha, .255, .14, 1.63, .270, z, 'z', 18);
      cilindro(p.base, C.metal, .13, .16, 1.63, .270, z, 'z', 8);
    }
    barra(p.base, C.petroleo, .094, [-1.98, .35, -.55], [-1.98, 2.48, -.55]);
    barra(p.base, C.petroleo, .066, [-1.98, 2.48, -.55], [-1.04, 2.77, -.55]);

    const pele = 0xc18f7e;
    elipse(p.ubere, pele, -1.21, 2.78, -.14, .78, .41, .54);
    elipse(p.ubere, 0xd2a696, -1.24, 2.67, .24, .66, .31, .30);
    const copos = [[-1.62, .41], [-.88, .41], [-1.81, -.22], [-.79, -.18]];
    const flexiveis = [];
    for (const [x, z] of copos) {
      const y = z > 0 ? 1.78 : 1.87;
      elipse(p.ubere, pele, x, 2.44, z, .115, .26, .107);
      casca(p.teteiras, C.metal, x, y, z, [[.102, 0], [.156, .10], [.155, .53], [.182, .58]]);
      anel(p.teteiras, C.petroleo, .149, .040, x, y + .55, z, 'y', 18);
      flexiveis.push(elipse(p.teteiras, C.escuro, x, y + .30, z, .111, .234, .111));
      tubo(p.coletor, C.creme, .060, curva([[x, y, z], [x, 1.58, z], [-1.20 + (x + 1.2) * .26, 1.40, .35]]));
      tubo(p.pulsador, C.azul, .027, curva([[x + .1, y + .27, z - .05], [x + .13, y - .31, z - .12], [-.35, 1.37, -.19], [.01, 2.16, -.23]]));
    }
    elipse(p.coletor, C.vidro, -1.17, 1.31, .35, .39, .155, .29, vidro);
    anel(p.coletor, C.amarelo, .276, .034, -1.17, 1.30, .35, 'y');
    cilindro(p.coletor, C.metal, .166, .098, -1.17, 1.22, .35);

    const leite = curva([[-1.03, 1.29, .40], [-.67, 1.18, .60], [-.29, 1.41, .64],
      [.08, 1.87, .60], [.55, 2.37, .42], [1.26, 2.41, .27], [1.41, 2.08, .22], [1.41, 1.66, .28]]);
    tubo(p.mangueira_leite, C.vidro, .095, leite, vidro, 43);
    for (const [x, y, z] of [[-1.03, 1.29, .4], [1.26, 2.41, .27]]) anel(p.mangueira_leite, C.cobre, .099, .027, x, y, z, 'x', 16);
    casca(p.tarro, C.metal, 1.44, .37, .08, [[.55, 0], [.64, .13], [.64, 1.40], [.48, 1.67], [.40, 1.73]]);
    cilindro(p.tarro, C.salvia, .49, .12, 1.44, 2.10, .08);
    anel(p.tarro, C.cobre, .46, .034, 1.44, 2.14, .08, 'y');
    for (const x of [.81, 2.07]) anel(p.tarro, C.metal, .16, .038, x, 1.65, .04, 'x', 16);
    const nivel = cilindro(p.tarro, C.creme, .53, .88, 1.44, .92, .065, 'y', 23, vidro);

    cilindro(p.pulsador, C.cobre, .257, .38, .16, 2.25, -.23, 'z', 18);
    anel(p.pulsador, C.amarelo, .214, .029, .16, 2.25, -.026);
    const seletor = grupo(p.pulsador, .16, 2.25, .01);
    caixa(seletor, C.petroleo, .085, .335, .064, 0, 0, 0);
    caixa(seletor, C.creme, .105, .076, .082, 0, .13, .05);

    cilindro(p.bomba, C.petroleo, .27, .77, -.13, .74, .02, 'x');
    for (let i = 0; i < 8; i++) anel(p.bomba, C.metal, .273, .025, -.45 + .084 * i, .74, .02, 'x', 14);
    cilindro(p.bomba, C.vidro, .195, .49, .34, .74, .06, 'x', 16, vidro);
    const pistao = grupo(p.bomba, .38, .74, .06);
    cilindro(pistao, C.cobre, .153, .088, 0, 0, 0, 'x', 16);
    cilindro(pistao, C.metal, .075, .32, -.13, 0, 0, 'x', 12);
    const mostra = medidor(p.indicador, -.37, 2.70, -.02, .233);
    barra(p.indicador, C.petroleo, .042, [-.40, 1.87, -.08], [-.37, 2.65, -.02]);
    const fluxo = particulas(p.fluxo, C.branco, 15, .052, leite);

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
      flexiveis.forEach((m, i) => {
        const pulso = i % 2 === 0 ? e.pulso : e.ativo && !e.falhou ? 1 - e.pulso : 0;
        m.scale.set(.111 * (1 - pulso * .35), .234, .111 * (1 - pulso * .35));
      });
      seletor.rotation.z = (e.pulso - .5) * 1.34;
      pistao.position.x = .38 + (e.ativo ? .106 * Math.sin(e.tempo * 11) : 0);
      nivel.scale.y = e.nivel;
      nivel.position.y = .46 + .44 * e.nivel;
      mostra(e.ativo && !e.falhou ? .51 + e.pulso * .24 : 0);
      fluxo(e.tempo * .73, e.ativo && !e.falhou, .82 + .24 * e.pulso);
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
;(function(){const a=window["MPM03095OrdenhadeiraMecanicaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03095OrdenhadeiraMecanicaV1"]=a;})();
;(function(){if(typeof K["MPM03095OrdenhadeiraMecanicaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03095OrdenhadeiraMecanicaV1",true);
