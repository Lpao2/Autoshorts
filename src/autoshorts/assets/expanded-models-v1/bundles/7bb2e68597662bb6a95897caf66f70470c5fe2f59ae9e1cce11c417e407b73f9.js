;(function(){if(Object.hasOwn(K,"MPM03098DrenoSubterraneoV1")||Object.hasOwn(window,"MPM03098DrenoSubterraneoV1"))throw Error("Expanded namespace occupied: "+"MPM03098DrenoSubterraneoV1");})();
/* Acervo 3D: MPM03098DrenoSubterraneoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03098DrenoSubterraneoV1 && root.MPM03098DrenoSubterraneoV1 !== api) throw Error('namespace ocupado'); root.MPM03098DrenoSubterraneoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "horizontes", "cultivo", "envelope", "tubo_perfurado", "valo", "saida", "indicador", "agua"]);
  const portas = Object.freeze(["tubo_perfurado", "saida"]);
  const pois = Object.freeze(["centro", "base", "horizontes", "cultivo", "envelope", "tubo_perfurado", "valo", "saida", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'saida_bloqueada']);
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
    const fase = volta(tempo / 6.1 + .17);
    const chuva = ativo ? suave(fase, 0, .22) - suave(fase, .56, .80) : 0;
    const nivel = ativo ? falhou ? .66 + .23 * suave(fase, .05, .58) :
      .23 + .62 * (suave(fase, .06, .46) - suave(fase, .56, .98)) : .18;
    const vazao = ativo && !falhou ? suave(nivel, .21, .80) : 0;
    return { ativo, falhou, tempo, chuva, nivel, vazao };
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
    g.name = nome || 'MPM03098DrenoSubterraneoV1';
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

    base(5.32, 2.19);
    const estratos = [[0x9b785a, .58, 3.51, -1.73], [0xb39775, .99, 3.44, -1.92],
      [0xa48265, 1.43, 3.37, -2.10], [0x836a51, 1.87, 3.30, -2.28], [0x83966b, 2.19, 3.22, -2.43]];
    for (let i = 0; i < estratos.length; i++) {
      const [cor, y, w, ponta] = estratos[i], h = i === 4 ? .18 : .435;
      const x = ponta + w / 2;
      caixa(p.horizontes, cor, w, h, 1.44, x, y, -.24);
      caixa(p.horizontes, i === 4 ? C.amarelo : 0xb89670, w, .031, .055, x, y + h * .46, .491);
      for (let j = 0; j < 11; j++) {
        const f = ((j * 13 + i * 7) % 19) / 18;
        elipse(p.horizontes, estratos[(i + 1) % 5][0], ponta + .14 + j * .29, y + (f - .5) * h * .72,
          .487, .043 + .031 * f, .024 + .017 * f, .026);
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = -2.28 + i * .217, z = -.13 + .16 * (i % 3);
      elipse(p.cultivo, i % 2 ? 0x799661 : 0x95a875, x, 2.35, z, .098, .166 + .03 * (i % 3), .075).rotation.z = -.32;
      if (i < 9) tubo(p.cultivo, C.creme, .013, curva([[x, 2.29, .46], [x + .036, 2.13, .52], [x - .078, 1.99, .51]]), aco, 9);
    }
    for (let i = 0; i < 37; i++) {
      const x = -2.14 + i % 13 * .273, y = .77 + Math.floor(i / 13) * .26 - .078 * x;
      const r = .072 + .029 * (i % 4);
      const pedra = malha(p.envelope, new T.DodecahedronGeometry(r), [0x9e9990, 0xc1bba4, 0x938c7b][i % 3], x, y, .54 + .04 * (i % 3));
      pedra.rotation.set(i * .51, i * .81, i * .41);
      pedra.scale.set(1.24, .78, .8);
    }

    const linha = grupo(p.tubo_perfurado, -.17, 1.01, .75);
    linha.rotation.z = -.082;
    const falange = grupo(linha);
    falange.rotation.z = -Math.PI / 2;
    casca(falange, C.azul, 0, 0, 0, [[.181, -1.98], [.181, 1.89]]);
    for (let i = 0; i < 16; i++) {
      const x = -1.88 + i * .233;
      anel(linha, C.petroleo, .181, .019, x, 0, 0, 'x', 16);
      for (const y of [-.101, .10]) cilindro(linha, C.escuro, .040, .015, x + .092, y, -.119, 'z', 9);
    }
    const xBoca = 1.73, yBoca = .855, zBoca = .75;
    cilindro(p.saida, C.metal, .222, .117, xBoca, yBoca, zBoca, 'x', 18);
    anel(p.saida, C.amarelo, .176, .038, xBoca + .067, yBoca, zBoca, 'x', 20);
    const tampa = grupo(p.saida, xBoca + .105, yBoca + .17, zBoca);
    barra(tampa, C.cobre, .039, [0, 0, -.161], [0, 0, .16]);
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * .064, h = Math.sqrt(.163 ** 2 - z ** 2);
      barra(tampa, C.metal, .019, [0, -.17 + h, z], [0, -.17 - h, z], 8);
    }
    caixa(p.valo, C.salvia, 1.76, .16, 1.55, 1.64, .43, .13);
    for (const z of [-.64, .94]) {
      const talude = caixa(p.valo, 0x8b836c, 1.78, .25, .189, 1.66, .56, z);
      talude.rotation.x = z > 0 ? .37 : -.37;
    }
    const poça = caixa(p.agua, C.agua, 1.53, .039, 1.31, 1.76, .527, .18, vidro);
    const lencol = caixa(p.agua, C.agua, 2.77, .10, .041, -1.02, 1.46, .533, vidro);

    const coluna = grupo(p.indicador, 1.32, 1.89, .36);
    barra(coluna, C.petroleo, .071, [0, -1.42, -.16], [0, .86, -.16]);
    cilindro(coluna, C.vidro, .107, 1.15, 0, -.30, .18, 'y', 20, vidro);
    const boia = cilindro(coluna, C.amarelo, .090, .081, 0, -.54, .18, 'y', 14);
    for (let i = 0; i < 6; i++) caixa(coluna, C.metal, .124, .026, .038, .11, -.84 + i * .203, .265);
    const mostra = medidor(p.indicador, 1.32, 2.45, .49, .235);
    const infiltra = [-1.95, -1.45, -.94, -.39, .2].map(x => particulas(p.agua, C.agua, 6, .042,
      curva([[x, 2.62, .51], [x + .08, 2.0, .55], [x -.05, 1.52, .62], [x + .06, 1.04 - .08 * x, .77]])));
    const escoamento = particulas(p.agua, C.agua, 16, .050,
      curva([[-2.05, 1.172, .775], [-.10, 1.02, .775], [1.66, .867, .77], [2.00, .70, .77], [2.36, .55, .52]]));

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
      lencol.position.y = 1.06 + .70 * e.nivel;
      lencol.scale.y = 1 + e.nivel * .55;
      boia.position.y = -.81 + .95 * e.nivel;
      tampa.rotation.z = e.vazao * (1.07 + .11 * Math.sin(e.tempo * 11));
      poça.scale.z = .61 + .37 * e.vazao;
      mostra(e.nivel);
      infiltra.forEach((reproduzir, i) => reproduzir(e.tempo * .71 + i * .11, e.chuva > .07, .55 + .5 * e.chuva));
      escoamento(e.tempo * .86, e.vazao > .05, .54 + e.vazao * .60);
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
;(function(){const a=window["MPM03098DrenoSubterraneoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03098DrenoSubterraneoV1"]=a;})();
;(function(){if(typeof K["MPM03098DrenoSubterraneoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03098DrenoSubterraneoV1",true);
