;(function(){if(Object.hasOwn(K,"MPM03096HidroponiaNftV1")||Object.hasOwn(window,"MPM03096HidroponiaNftV1"))throw Error("Expanded namespace occupied: "+"MPM03096HidroponiaNftV1");})();
/* Acervo 3D: MPM03096HidroponiaNftV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03096HidroponiaNftV1 && root.MPM03096HidroponiaNftV1 !== api) throw Error('namespace ocupado'); root.MPM03096HidroponiaNftV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "suportes", "canaletas", "cultivo", "raizes", "reservatorio", "bomba", "alimentacao", "retorno", "indicador", "agua"]);
  const portas = Object.freeze(["reservatorio", "alimentacao", "retorno"]);
  const pois = Object.freeze(["centro", "base", "suportes", "canaletas", "cultivo", "raizes", "reservatorio", "bomba", "alimentacao", "retorno", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bomba_parada']);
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
    const fase = volta(tempo / 5.6);
    const filme = ativo && !falhou ? .88 + .11 * Math.sin(tempo * 2.1) :
      falhou ? 1 - suave(fase, 0, .43) : 0;
    return { ativo, falhou, tempo, filme };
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
    g.name = nome || 'MPM03096HidroponiaNftV1';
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

    base(5.0, 2.49);
    for (const x of [-1.87, 1.66]) {
      const y = 2.0 - x * .105;
      for (const z of [-.82, .71]) {
        barra(p.suportes, C.petroleo, .076, [x, .35, z], [x, y, z]);
        caixa(p.suportes, C.metal, .29, .07, .28, x, .40, z);
      }
      barra(p.suportes, C.salvia, .068, [x, 1.39, -.86], [x, 1.39, .81]);
    }

    const leitos = [[2.30, -.54], [1.63, .49]];
    const filmes = [], raizes = [], retornos = [];
    for (const [altura, z] of leitos) {
      function trilho(pai) {
        const q = grupo(pai, -.17, altura, z);
        q.rotation.z = -.104;
        return q;
      }
      const canal = trilho(p.canaletas), folhas = trilho(p.cultivo), fios = trilho(p.raizes), liquido = trilho(p.agua);
      caixa(canal, C.creme, 4.06, .09, .59, 0, 0, 0);
      caixa(canal, C.salvia, 4.06, .29, .082, 0, .16, -.29);
      caixa(canal, C.amarelo, 4.06, .053, .064, 0, .085, .29);
      for (const x of [-1.99, 1.99]) caixa(canal, C.metal, .101, .31, .63, x, .149, -.006);
      filmes.push(caixa(liquido, C.agua, 3.86, .028, .51, 0, .058, 0, vidro));
      for (let i = 0; i < 4; i++) {
        const x = -1.54 + i * 1.02;
        anel(folhas, C.metal, .192, .032, x, .30, 0, 'y', 16);
        for (let j = 0; j < 6; j++) {
          const a = j * TAU / 6;
          barra(folhas, C.petroleo, .017, [x + .183 * Math.cos(a), .289, .183 * Math.sin(a)], [x + .109 * Math.cos(a), .194, .109 * Math.sin(a)], 7);
        }
        for (let j = 0; j < 6; j++) {
          const a = j * TAU / 6 + .23 * i, q = grupo(folhas, x, .37, 0);
          q.rotation.y = a;
          elipse(q, [0x799e63, 0x9ab477, 0x658d67][j % 3], .135, .156, 0, .125, .262, .069).rotation.z = -.62;
          barra(q, 0xa6b983, .009, [.005, .025, .022], [.209, .274, .12], 7);
        }
        const fio = grupo(fios, x, .227, 0);
        raizes.push(fio);
        for (let j = 0; j < 4; j++) {
          const f = j - 1.5;
          tubo(fio, C.creme, .012, curva([[.022 * f, 0, -.035], [.039 * f, -.061, .022],
            [.071 * f + .015, -.109, .15], [.079 * f + .046, -.161, .18]]), aco, 8);
        }
      }
      const caminhos = curva([[1.81, altura - .146, z + .05], [2.07, altura - .25, z + .05],
        [2.01, 1.20, z + .05], [1.75, 1.03, .16], [1.34, .98, .17]]);
      tubo(p.retorno, C.vidro, .056, caminhos, vidro);
      retornos.push(particulas(p.agua, C.agua, 9, .038, caminhos));
      retornos.push(particulas(p.agua, C.agua, 12, .036,
        curva([[-1.99, altura + .255, z + .19], [-.1, altura + .078, z + .19], [1.77, altura - .115, z + .19]])));
    }

    casca(p.reservatorio, C.salvia, .93, .36, -.07, [[.59, 0], [.65, .12], [.65, .61], [.68, .66]]);
    const nivel = cilindro(p.reservatorio, C.agua, .56, .24, .93, .51, -.04, 'y', 21, vidro);
    const rotor = grupo(p.bomba, -.35, .56, .61);
    cilindro(p.bomba, C.petroleo, .207, .20, -.35, .56, .54, 'z', 22);
    anel(p.bomba, C.amarelo, .185, .020, -.35, .56, .628);
    cilindro(rotor, C.metal, .057, .087, 0, 0, .062, 'z', 10);
    for (let i = 0; i < 6; i++) {
      const q = grupo(rotor);
      q.rotation.z = TAU * i / 6;
      caixa(q, C.metal, .057, .092, .040, .01, .115, .056);
    }
    const sobe = curva([[-.35, .58, .57], [-.65, .72, .53], [-1.82, .87, .52],
      [-2.20, 1.39, .39], [-2.19, 2.18, .06], [-2.16, 2.57, -.39], [-1.76, 2.55, -.43]]);
    tubo(p.alimentacao, C.salvia, .073, sobe, vidro);
    const frente = curva([[-2.21, 1.40, .39], [-2.13, 1.85, .49], [-1.79, 1.89, .46]]);
    tubo(p.alimentacao, C.salvia, .061, frente, vidro);
    const elevacao = particulas(p.agua, C.agua, 18, .041, sobe);
    const desvio = particulas(p.agua, C.agua, 7, .036, frente);
    const mostra = medidor(p.indicador, 2.01, .91, .81, .212);
    barra(p.indicador, C.petroleo, .048, [2.01, .35, .81], [2.01, .91, .81]);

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
      const bombeia = e.ativo && !e.falhou;
      rotor.rotation.z = bombeia ? e.tempo * 8 : 0;
      raizes.forEach((q, i) => { q.rotation.x = e.filme * .074 * Math.sin(e.tempo * 2.1 + i * .66); });
      filmes.forEach(m => {
        m.scale.y = .18 + .91 * e.filme;
        m.visible = e.filme > .03;
      });
      nivel.position.y = .52 + .048 * e.filme;
      mostra(bombeia ? e.filme * .85 : 0);
      elevacao(e.tempo * .63, bombeia);
      desvio(e.tempo * .79, bombeia);
      retornos.forEach((anima, i) => anima(e.tempo * (.62 + .06 * i), e.filme > .12, .55 + .45 * e.filme));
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
;(function(){const a=window["MPM03096HidroponiaNftV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03096HidroponiaNftV1"]=a;})();
;(function(){if(typeof K["MPM03096HidroponiaNftV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03096HidroponiaNftV1",true);
