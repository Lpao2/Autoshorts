;(function(){if(Object.hasOwn(K,"MPM03099ArieteHidraulicoV1")||Object.hasOwn(window,"MPM03099ArieteHidraulicoV1"))throw Error("Expanded namespace occupied: "+"MPM03099ArieteHidraulicoV1");})();
/* Acervo 3D: MPM03099ArieteHidraulicoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03099ArieteHidraulicoV1 && root.MPM03099ArieteHidraulicoV1 !== api) throw Error('namespace ocupado'); root.MPM03099ArieteHidraulicoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "entrada", "corpo", "valvula_impulso", "retencao", "camara_ar", "descarga_recalque", "indicador", "agua"]);
  const portas = Object.freeze(["entrada", "descarga_recalque"]);
  const pois = Object.freeze(["centro", "base", "entrada", "corpo", "valvula_impulso", "retencao", "camara_ar", "descarga_recalque", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'valvula_travada']);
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
    const fase = volta(tempo * .88 + .13);
    const fecha = ativo && !falhou ? suave(fase, .37, .47) - suave(fase, .68, .90) : 0;
    const pulso = ativo && !falhou ? suave(fase, .43, .52) - suave(fase, .55, .85) : 0;
    return { ativo, falhou, tempo, fecha, pulso };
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
    g.name = nome || 'MPM03099ArieteHidraulicoV1';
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

    base(4.93, 2.20);
    for (const x of [-1.98, 1.71]) {
      caixa(p.base, C.petroleo, .19, x < 0 ? 1.74 : 1.16, .39, x, x < 0 ? 1.21 : .89, -.25);
      caixa(p.base, C.metal, .45, .075, .57, x, .39, -.25);
    }
    casca(p.entrada, C.salvia, -1.86, 2.14, -.26, [[.34, 0], [.46, .08], [.46, .55], [.49, .60]]);
    cilindro(p.entrada, C.agua, .416, .28, -1.86, 2.34, -.26, 'y', 21, vidro);
    const queda = curva([[-1.81, 2.31, .04], [-1.63, 2.04, .17], [-1.13, 1.69, .24],
      [-.61, 1.30, .25], [-.15, 1.16, .26]]);
    tubo(p.entrada, C.azul, .115, queda, vidro, 30);
    for (const [a, b] of [[[-1.66, 2.07, .16], [-1.52, 1.97, .19]], [[-.59, 1.30, .25], [-.44, 1.23, .25]]]) {
      barra(p.entrada, C.cobre, .167, a, b, 12);
    }

    caixa(p.corpo, C.salvia, 1.43, .46, .82, .42, 1.07, .24);
    caixa(p.corpo, C.amarelo, 1.37, .056, .05, .42, 1.20, .671);
    for (const x of [-.22, .32, 1.04]) {
      cilindro(p.corpo, C.metal, .072, .056, x, .97, .666, 'z', 8);
    }
    barra(p.corpo, C.petroleo, .116, [.42, .35, .19], [.42, .89, .19]);

    const xVal = -.22, zVal = .45;
    anel(p.valvula_impulso, C.amarelo, .185, .036, xVal, 1.32, zVal, 'y');
    for (const x of [xVal - .228, xVal + .228]) barra(p.valvula_impulso, C.metal, .034, [x, 1.29, zVal], [x, 1.94, zVal]);
    cilindro(p.valvula_impulso, C.salvia, .246, .10, xVal, 1.92, zVal, 'y', 18);
    const hasteImpulso = grupo(p.valvula_impulso, xVal, 1.53, zVal);
    cilindro(hasteImpulso, C.metal, .046, .48, 0, .13, 0);
    cilindro(hasteImpulso, C.cobre, .168, .064, 0, 0, 0);
    const espiral = [];
    for (let i = 0; i <= 48; i++) {
      const a = i / 48 * TAU * 5;
      espiral.push([xVal + .082 * Math.cos(a), i / 48, zVal + .082 * Math.sin(a)]);
    }
    const mola = tubo(p.valvula_impulso, C.metal, .023, curva(espiral), aco, 44);

    const xCam = .91;
    casca(p.camara_ar, C.salvia, xCam, 1.55, -.03, [[.25, 0], [.46, .24], [.46, 1.36], [.33, 1.63], [.14, 1.76]]);
    for (const y of [1.82, 2.89]) for (const x of [.47, 1.35]) cilindro(p.camara_ar, C.metal, .053, .076, x, y, .022, 'y', 8);
    const compressao = cilindro(p.camara_ar, C.agua, .377, .59, xCam, 2.02, .035, 'y', 20, vidro);
    const placaAr = anel(p.camara_ar, C.amarelo, .38, .030, xCam, 2.34, .039, 'y', 22);
    const sede = grupo(p.retencao, xCam, 1.43, .40);
    anel(sede, C.amarelo, .196, .039, 0, -.06, 0, 'y');
    const disco = grupo(sede, 0, 0, 0);
    cilindro(disco, C.cobre, .165, .064, 0, 0, 0, 'y', 16);
    cilindro(disco, C.metal, .054, .16, 0, .06, 0);

    const sobe = curva([[1.07, 1.18, .42], [1.43, 1.14, .53], [1.68, 1.41, .61],
      [1.67, 2.19, .61], [1.78, 2.79, .63], [2.21, 2.91, .63], [2.39, 2.91, .63]]);
    tubo(p.descarga_recalque, C.azul, .081, sobe, vidro, 40);
    barra(p.base, C.petroleo, .076, [1.71, 1.44, -.25], [1.69, 1.56, .58]);
    anel(p.descarga_recalque, C.petroleo, .102, .036, 1.67, 1.56, .61, 'y', 18);
    for (const y of [1.51, 2.07, 2.57]) anel(p.descarga_recalque, C.metal, .088, .028, 1.70, y, .61, 'y', 16);
    cilindro(p.descarga_recalque, C.cobre, .133, .092, 2.36, 2.91, .63, 'x', 12);
    barra(p.indicador, C.petroleo, .063, [.35, 1.29, .74], [.35, 2.53, .74]);
    const mostra = medidor(p.indicador, .35, 2.55, .74, .222);
    const corrente = particulas(p.agua, C.agua, 13, .049, queda);
    const subida = particulas(p.agua, C.agua, 14, .043, sobe);
    const escape = particulas(p.agua, C.agua, 11, .045, curva([[xVal, 1.49, zVal],
      [-.43, 1.47, .73], [-.62, 1.14, .88], [-.83, .52, .98]]));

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
      hasteImpulso.position.y = 1.61 - .26 * e.fecha;
      mola.position.y = hasteImpulso.position.y + .11;
      mola.scale.y = 1.89 - mola.position.y;
      disco.position.y = .115 * e.pulso;
      compressao.scale.y = .62 + e.pulso * .73;
      compressao.position.y = 1.76 + .295 * compressao.scale.y;
      placaAr.position.y = 1.76 + .59 * compressao.scale.y;
      mostra(e.pulso);
      corrente(e.tempo * .82, e.ativo, 1 - e.fecha * .35);
      subida(e.tempo * .60, e.pulso > .14, .72 + e.pulso * .43);
      escape(e.tempo * 1.2, e.ativo && e.fecha < .76, 1 - e.fecha * .4);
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
;(function(){const a=window["MPM03099ArieteHidraulicoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03099ArieteHidraulicoV1"]=a;})();
;(function(){if(typeof K["MPM03099ArieteHidraulicoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03099ArieteHidraulicoV1",true);
