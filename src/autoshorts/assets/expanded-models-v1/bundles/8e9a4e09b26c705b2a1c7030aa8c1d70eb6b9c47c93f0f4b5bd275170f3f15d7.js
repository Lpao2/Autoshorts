;(function(){if(Object.hasOwn(K,"MPM03090CelulaCombustivelHidrogenioV1")||Object.hasOwn(window,"MPM03090CelulaCombustivelHidrogenioV1"))throw Error("Expanded namespace occupied: "+"MPM03090CelulaCombustivelHidrogenioV1");})();
/* Acervo 3D: MPM03090CelulaCombustivelHidrogenioV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03090CelulaCombustivelHidrogenioV1 && root.MPM03090CelulaCombustivelHidrogenioV1 !== api) throw Error('namespace ocupado'); root.MPM03090CelulaCombustivelHidrogenioV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "placas", "entrada_hidrogenio", "entrada_oxigenio", "anodo", "catodo", "membrana", "circuito", "separador_agua", "indicador", "agua", "fluxo"]);
  const portas = Object.freeze(["entrada_hidrogenio", "entrada_oxigenio", "separador_agua"]);
  const pois = Object.freeze(["centro", "base", "placas", "entrada_hidrogenio", "entrada_oxigenio", "anodo", "catodo", "membrana", "circuito", "separador_agua", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'falta_hidrogenio']);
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
    const carga = ativo && !falhou ? .58 + .31 * Math.sin(tempo * 1.6 - .6) : 0;
    return { ativo, falhou, tempo, carga };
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
    g.name = nome || 'MPM03090CelulaCombustivelHidrogenioV1';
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

    base(4.45, 1.94);
    for (const x of [-1.50, 1.50]) {
      caixa(p.placas, C.petroleo, .20, 2.10, 1.08, x, 1.46, -.04);
      caixa(p.placas, C.amarelo, .083, 2.02, .071, x, 1.46, .52);
      for (const y of [.61, 2.32]) {
        barra(p.placas, C.metal, .058, [-1.69, y, .54], [1.69, y, .54]);
        cilindro(p.placas, C.cobre, .12, .096, x, y, .54, 'x', 8);
      }
    }
    const placas = [[p.anodo, -1, C.salvia], [p.catodo, 1, 0x839dac]];
    const gas = [];
    const ar = grupo(p.fluxo);
    ar.name = "ar";
    for (const [q, lado, cor] of placas) {
      const x = lado * .79;
      caixa(q, cor, 1.24, 1.62, .28, x, 1.48, .12);
      caixa(q, C.creme, 1.17, 1.51, .046, x, 1.48, .29);
      const trajeto = [[x + lado * .58, 2.13, .37]];
      for (let i = 0; i < 4; i++) {
        const y = 2.05 - .38 * i;
        const a = lado * (i % 2 === 0 ? 1 : -1);
        trajeto.push([x + a * .49, y, .37], [x - a * .48, y, .37],
          [x - a * .50, y - .104, .37]);
      }
      const perfil = curva(trajeto);
      tubo(q, C.escuro, .055, perfil, aco, 54);
      const pai = lado < 0 ? p.fluxo : ar;
      gas.push(particulas(pai, lado < 0 ? C.creme : C.agua, 13, .049,
        curva(trajeto.map(([px, y, z]) => [px, y, z + .062]))));
      for (const dx of [-.54, .54]) for (const y of [.77, 2.18]) {
        cilindro(q, C.cobre, .045, .045, x + dx, y, .33, 'z', 6);
      }
    }
    caixa(p.membrana, C.amarelo, .12, 1.57, .85, 0, 1.48, .15);
    for (const x of [-.095, .095]) {
      caixa(p.membrana, C.cobre, .04, 1.57, .87, x, 1.48, .15);
      for (let i = 0; i < 8; i++) caixa(p.membrana, C.metal, .047, .029, .041, x, .80 + .19 * i, .605);
    }
    for (const [q, lado, cor] of [[p.entrada_hidrogenio, -1, C.creme], [p.entrada_oxigenio, 1, C.azul]]) {
      tubo(q, cor, .076, curva([[lado * 2.07, 2.20, .18], [lado * 1.79, 2.20, .18],
        [lado * 1.64, 2.18, .35], [lado * 1.37, 2.14, .38]]));
      cilindro(q, C.metal, .144, .119, lado * 2.06, 2.20, .18, 'x', 8);
      anel(q, C.amarelo, .104, .022, lado * 2.126, 2.20, .18, 'x');
    }

    const fio = curva([[-.96, 2.37, .34], [-1.07, 2.86, .34], [-.56, 3.09, .39],
      [0, 3.19, .37], [.57, 3.09, .38], [1.02, 2.83, .35], [.96, 2.37, .34]]);
    tubo(p.circuito, C.petroleo, .046, fio);
    cilindro(p.circuito, C.cobre, .14, .19, 0, 3.00, .41);
    for (const y of [2.95, 3.00, 3.05]) anel(p.circuito, C.metal, .13, .016, 0, y, .41, 'y', 18);
    elipse(p.circuito, C.vidro, 0, 3.26, .41, .24, .27, .24, vidro);
    const luzFilamento = elipse(p.circuito, C.amarelo, 0, 3.22, .41, .112, .10, .112, luz(C.amarelo, .4));

    casca(p.separador_agua, C.azul, 1.09, .41, .72, [[.14, 0], [.31, .08], [.31, .49], [.37, .53]]);
    const nivel = cilindro(p.separador_agua, C.agua, .26, .14, 1.09, .59, .72, 'y', 20, vidro);
    const dreno = curva([[.38, .91, .41], [.44, .73, .62], [.81, .84, .70], [1.09, .84, .73], [1.09, .60, .73]]);
    tubo(p.separador_agua, C.vidro, .070, dreno, vidro);
    const gotas = particulas(p.agua, C.agua, 9, .048, dreno);
    const eletrons = particulas(p.fluxo, C.amarelo, 12, .047, curva(fio.points.map(v => [v.x, v.y, v.z + .053])));
    const protons = [1.25, 1.55, 1.85].map(y => particulas(p.fluxo, C.laranja, 5, .043,
      curva([[-.54, y, .53], [-.22, y - .05, .60], [.22, y + .04, .61], [.52, y, .54]])));
    barra(p.indicador, C.petroleo, .042, [-1.65, .35, .67], [-1.65, .96, .67]);
    const mostra = medidor(p.indicador, -1.65, .95, .66, .205);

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
      const reacao = e.carga > 0;
      luzFilamento.material.emissiveIntensity = e.carga * 2.35;
      nivel.scale.y = .36 + e.carga * 1.5;
      nivel.position.y = .51 + nivel.scale.y * .07;
      mostra(e.carga);
      gas[0](e.tempo * .48, reacao);
      gas[1](e.tempo * .54, e.ativo);
      protons.forEach((reproduzir, i) => reproduzir(e.tempo * .9 + .14 * i, reacao));
      eletrons(e.tempo * .78, reacao);
      gotas(e.tempo * .54, reacao, .7 + e.carga * .35);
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
;(function(){const a=window["MPM03090CelulaCombustivelHidrogenioV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03090CelulaCombustivelHidrogenioV1"]=a;})();
;(function(){if(typeof K["MPM03090CelulaCombustivelHidrogenioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03090CelulaCombustivelHidrogenioV1",true);
