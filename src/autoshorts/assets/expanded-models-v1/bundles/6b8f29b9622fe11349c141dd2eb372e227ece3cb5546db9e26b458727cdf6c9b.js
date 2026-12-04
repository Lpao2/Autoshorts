;(function(){if(Object.hasOwn(K,"MPM03101SprinklerIncendioV1")||Object.hasOwn(window,"MPM03101SprinklerIncendioV1"))throw Error("Expanded namespace occupied: "+"MPM03101SprinklerIncendioV1");})();
/* Acervo 3D: MPM03101SprinklerIncendioV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03101SprinklerIncendioV1 && root.MPM03101SprinklerIncendioV1 !== api) throw Error('namespace ocupado'); root.MPM03101SprinklerIncendioV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "alimentacao", "registro", "bocal", "armacao", "ampola", "obturador", "defletor", "indicador", "agua", "jato", "fluxo"]);
  const portas = Object.freeze(["alimentacao", "bocal"]);
  const pois = Object.freeze(["centro", "base", "alimentacao", "registro", "bocal", "armacao", "ampola", "obturador", "defletor", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'pressao_baixa']);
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
    const fase = volta(tempo / 6.25 + .18);
    const aquece = ativo ? suave(fase, .12, .55) : 0;
    const aberto = ativo && fase >= .57;
    const queda = aberto ? suave(fase, .57, .70) : 0;
    const vazao = aberto ? (falhou ? .40 : 1) * suave(fase, .57, .69) : 0;
    const pressao = ativo ? (falhou ? .34 : .87) - vazao * .20 : 0;
    return { ativo, falhou, tempo, fase, aquece, aberto, queda, vazao, pressao };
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
    g.name = nome || 'MPM03101SprinklerIncendioV1';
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

    base(4.51, 2.35);
    const dx = .3, dz = .18;
    for (const x of [-1.79, 1.93]) {
      barra(p.base, C.petroleo, .085, [x, .35, -.85], [x, 3.39, -.85]);
      barra(p.base, C.petroleo, .069, [x, 3.38, -.85], [x, 3.38, .18]);
      caixa(p.base, C.metal, .36, .072, .47, x, .39, -.76);
    }
    barra(p.base, C.petroleo, .061, [-1.79, 3.38, -.85], [1.93, 3.38, -.85]);
    barra(p.base, C.metal, .052, [1.93, 3.38, .18], [.25, 3.38, .18]);
    const suprimento = curva([[-2.08, 2.87, .19], [-1.89, 3.17, .19], [-1.63, 3.39, .18],
      [-.83, 3.38, .18], [-.11, 3.38, .18], [.30, 3.29, .18], [.30, 2.95, .18]]);
    tubo(p.alimentacao, C.azul, .119, suprimento, vidro, 38);
    for (const x of [-1.73, -.66, -.18]) {
      cilindro(p.alimentacao, C.metal, .192, .112, x, 3.38, .18, 'x', 8);
      anel(p.alimentacao, C.cobre, .177, .024, x - .062, 3.38, .18, 'x', 16);
    }
    cilindro(p.registro, C.salvia, .239, .31, -1.10, 3.37, .18, 'x', 18);
    cilindro(p.registro, C.cobre, .100, .268, -1.10, 3.37, .401, 'z', 16);
    const volante = grupo(p.registro, -1.10, 3.37, .565);
    anel(volante, C.vermelho, .244, .052, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      barra(volante, C.cobre, .034, [0, 0, 0], [.228 * Math.cos(a), .228 * Math.sin(a), 0], 8);
    }
    cilindro(volante, C.metal, .064, .054, 0, 0, .048, 'z', 8);

    casca(p.bocal, C.cobre, dx, 2.45, dz, [[.21, 0], [.25, .06], [.25, .24], [.29, .29], [.26, .41], [.18, .58]]);
    for (let i = 0; i < 5; i++) anel(p.bocal, C.metal, .18, .022, dx, 2.84 + i * .037, dz, 'y', 20);
    anel(p.obturador, C.escuro, .181, .035, dx, 2.47, dz, 'y', 18);
    const selo = grupo(p.obturador, dx, 2.432, dz);
    cilindro(selo, C.metal, .156, .071, 0, 0, 0, 'y', 18);
    cilindro(selo, C.petroleo, .110, .047, 0, .045, 0, 'y', 14);

    for (const lado of [-1, 1]) {
      const braco = curva([[dx + lado * .228, 2.56, dz], [dx + lado * .374, 2.37, dz],
        [dx + lado * .395, 2.04, dz], [dx + lado * .244, 1.77, dz], [dx + lado * .069, 1.66, dz]]);
      tubo(p.armacao, C.cobre, .074, braco);
      cilindro(p.armacao, C.metal, .092, .063, dx + lado * .315, 2.31, dz + .055, 'z', 8);
    }
    const vidroAmpola = elipse(p.ampola, 0xc6d7cb, dx, 2.12, dz + .03, .113, .291, .113, vidro);
    const liquido = elipse(p.ampola, C.vermelho, dx, 2.095, dz + .055, .089, .235, .089, luz(C.brasa, .08));
    const bolha = elipse(p.ampola, C.creme, dx, 2.269, dz + .096, .045, .043, .036);
    const fragmentos = [];
    for (let i = 0; i < 12; i++) {
      fragmentos.push(malha(p.fluxo, new T.TetrahedronGeometry(.070), i % 2 ? C.vermelho : C.vidro));
    }
    cilindro(p.defletor, C.cobre, .335, .068, dx, 1.57, dz, 'y', 32);
    cilindro(p.defletor, C.metal, .132, .095, dx, 1.622, dz, 'y', 12);
    for (let i = 0; i < 16; i++) {
      const q = grupo(p.defletor, dx, 1.56, dz);
      q.rotation.y = i * TAU / 16;
      caixa(q, i % 2 ? C.cobre : C.amarelo, .101, .062, .184, 0, -.012, .376).rotation.x = i % 2 ? .28 : .52;
    }
    tubo(p.indicador, C.cobre, .047, curva([[.17, 3.33, .18], [.64, 3.19, .18],
      [1.26, 3.16, .24], [1.41, 2.93, .32], [1.41, 2.72, .39]]));
    cilindro(p.indicador, C.metal, .091, .105, 1.41, 2.79, .39, 'y', 8);
    const mostra = medidor(p.indicador, 1.41, 2.56, .411, .283);

    const entrada = particulas(p.agua, C.agua, 17, .045, suprimento);
    const cai = particulas(p.jato, C.agua, 10, .057, curva([[dx, 2.52, dz], [dx, 2.19, dz], [dx, 1.64, dz]]));
    const leque = [];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * .42 + i * Math.PI * .84 / 8;
      const lado = i < 4 ? -1 : 1;
      const comprimento = .87 + .73 * Math.abs(Math.sin(a));
      const x = Math.sin(a), z = Math.cos(a) * (i % 2 ? 1.15 : -.65);
      const r = i === 4 ? .59 : comprimento;
      const caminho = curva([[dx, 1.58, dz], [dx + lado * .30, 1.50, dz + z * .24], [dx + x * r * .68, 1.18, dz + z * .58],
        [dx + x * r, .54 + .14 * (i % 3), dz + z * .85]]);
      const q = grupo(p.jato, dx, 1.58, dz);
      const relativo = curva(caminho.points.map(v => [v.x - dx, v.y - 1.58, v.z - dz]));
      leque.push([q, particulas(q, C.agua, 8, .051, relativo)]);
    }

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
      vidroAmpola.visible = !e.aberto;
      liquido.visible = !e.aberto;
      bolha.visible = !e.aberto;
      liquido.scale.y = .221 + .041 * e.aquece;
      liquido.material.emissiveIntensity = .03 + e.aquece * 1.04;
      bolha.scale.setScalar(.045 - .023 * e.aquece);
      bolha.position.y = 2.266 + .052 * e.aquece;
      selo.position.set(dx + .25 * e.queda, 2.432 - .77 * e.queda, dz + .29 * e.queda);
      selo.rotation.z = -2.2 * e.queda;
      selo.visible = !e.aberto || e.queda < .98;
      fragmentos.forEach((m, i) => {
        const a = i * 2.399963, f = limite((e.fase - .57) / .17);
        m.position.set(dx + Math.cos(a) * f * .67, 2.12 - f ** 2 * 1.56, dz + Math.sin(a) * f * .62);
        m.rotation.set(i + 5 * f, 4 * f, i);
        m.scale.setScalar(1 - .52 * f);
        m.visible = e.aberto && f < 1;
      });
      mostra(e.pressao);
      entrada(e.tempo * .76, e.vazao > .05);
      cai(e.tempo * 1.46, e.vazao > .07, .44 + .60 * e.vazao);
      leque.forEach(([q, anima], i) => {
        const alcance = .27 + .73 * e.vazao;
        q.scale.set(alcance, .63 + .37 * e.vazao, alcance);
        anima(e.tempo * 1.32 + i * .137, e.vazao > .07, .50 + .55 * e.vazao);
      });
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
;(function(){const a=window["MPM03101SprinklerIncendioV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03101SprinklerIncendioV1"]=a;})();
;(function(){if(typeof K["MPM03101SprinklerIncendioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03101SprinklerIncendioV1",true);
