;(function(){if(Object.hasOwn(K,"MPM03093TorradeiraV1")||Object.hasOwn(window,"MPM03093TorradeiraV1"))throw Error("Expanded namespace occupied: "+"MPM03093TorradeiraV1");})();
/* Acervo 3D: MPM03093TorradeiraV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03093TorradeiraV1 && root.MPM03093TorradeiraV1 !== api) throw Error('namespace ocupado'); root.MPM03093TorradeiraV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "fendas", "resistencias", "pao", "elevador", "bimetal", "trava", "bandeja", "indicador"]);
  const portas = Object.freeze(["fendas", "bandeja"]);
  const pois = Object.freeze(["centro", "base", "carcaca", "fendas", "resistencias", "pao", "elevador", "bimetal", "trava", "bandeja", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'trava_presa']);
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  const lerp = (a, b, u) => a + (b - a) * u;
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
    const fase = volta(tempo / 6 + .11);
    const baixa = ativo ? suave(fase, 0, .17) : 0;
    const salta = falhou ? 0 : suave(fase, .71, .79);
    const calor = ativo ? (suave(fase, .13, .65) - suave(fase, .71, .97)) : 0;
    return { ativo, falhou, baixa, salta, calor, tostado: suave(fase, .25, .71) };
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
    g.name = nome || 'MPM03093TorradeiraV1';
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

    base(3.49, 1.93);
    caixa(p.carcaca, C.salvia, 3.23, 1.54, .18, 0, 1.22, -.70, aco, .10);
    for (const x of [-1.54, 1.54]) {
      caixa(p.carcaca, C.salvia, .18, 1.56, 1.43, x, 1.23, -.02, aco, .11);
      caixa(p.carcaca, C.amarelo, .075, 1.49, .068, x, 1.23, .687);
      for (let i = 0; i < 7; i++) caixa(p.carcaca, C.escuro, .19, .026, .057, x, .69 + i * .115, .71);
    }
    for (const z of [-.69, 0, .69]) caixa(p.fendas, C.metal, 3.08, .12, .168, 0, 2.03, z, aco, .048);
    for (const x of [-1.28, 1.28]) {
      for (const z of [-.35, .35]) caixa(p.fendas, C.petroleo, .13, .063, .57, x, 2.02, z);
    }

    const fios = [];
    for (const z of [-.58, .12, .62]) {
      for (const x of [-1.21, 1.05]) caixa(p.resistencias, C.creme, .12, 1.1, .072, x, 1.31, z);
      const perfil = [];
      for (let i = 0; i < 5; i++) {
        const y = .88 + i * .203, lado = i % 2 === 0 ? 1 : -1;
        perfil.push([-1.18 * lado, y, z], [-.88 * lado, y, z], [.83 * lado, y, z], [1.04 * lado, y + .05, z]);
      }
      fios.push(tubo(p.resistencias, C.cobre, .027, curva(perfil), luz(C.brasa, .21), 73));
    }
    for (const x of [-1.03, -.45, .16, .74]) {
      barra(p.elevador, C.metal, .022, [x, .75, -.02], [x, 1.99, -.02], 8);
    }
    const traseira = grupo(p.pao);
    const migalha = 0xb48158;
    const miolos = [];
    for (const [z, x] of [[-.32, -.35], [.34, -.05]]) {
      const fatia = grupo(traseira, x, 0, z);
      caixa(fatia, migalha, 1.33, .87, .247, 0, .04, 0, undefined, .11);
      elipse(fatia, migalha, -.28, .42, 0, .405, .25, .122);
      elipse(fatia, migalha, .28, .42, 0, .405, .25, .122);
      miolos.push(caixa(fatia, 0xe8c891, 1.17, .70, .257, 0, .067, 0, undefined, .08));
      elipse(fatia, 0xe8c891, -.263, .394, 0, .343, .200, .129);
      elipse(fatia, 0xe8c891, .263, .394, 0, .343, .200, .129);
      for (let i = 0; i < 12; i++) {
        const xPoro = -.47 + (i % 4) * .29 + (i % 3) * .024, y = -.16 + Math.floor(i / 4) * .24;
        elipse(fatia, 0xc79b67, xPoro, y, .130, .022 + (i % 4) * .007, .020, .012);
      }
    }

    const carro = grupo(p.elevador);
    caixa(carro, C.metal, 2.36, .09, 1.10, -.10, -.39, 0);
    barra(carro, C.cobre, .057, [.76, -.34, .46], [1.71, -.34, .46]);
    caixa(carro, C.petroleo, .33, .18, .37, 1.68, -.34, .47);
    barra(p.elevador, C.metal, .055, [1.19, .58, .49], [1.19, 2.11, .49]);
    const espiras = [];
    for (let i = 0; i <= 64; i++) {
      const a = TAU * 7.0 * i / 64;
      espiras.push([1.19 + .095 * Math.cos(a), i / 64, .49 + .095 * Math.sin(a)]);
    }
    const mola = tubo(p.elevador, C.cobre, .029, curva(espiras), aco, 64);
    const segmentos = [];
    for (let i = 0; i < 7; i++) for (const [z, cor] of [[.715, C.cobre], [.738, C.metal]]) {
      segmentos.push([i, z, cilindro(p.bimetal, cor, .029, 1, 0, 0, 0, 'y', 10)]);
    }
    caixa(p.bimetal, C.creme, .13, .19, .16, .07, .61, .704);
    const gancho = grupo(p.trava, .94, .71, .73);
    cilindro(gancho, C.cobre, .092, .14, 0, 0, 0, 'z', 12);
    caixa(gancho, C.petroleo, .15, .35, .089, 0, .11, .04);
    caixa(gancho, C.amarelo, .27, .085, .11, .063, .27, .04);

    caixa(p.bandeja, C.metal, 2.30, .083, .78, -.22, .46, .46);
    caixa(p.bandeja, C.amarelo, 2.27, .045, .052, -.22, .52, .85);
    caixa(p.bandeja, C.petroleo, .50, .095, .156, -.22, .48, .95);
    const mostra = medidor(p.indicador, -1.44, 1.53, .78, .237);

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
      const altura = 2.20 - .86 * e.baixa * (1 - e.salta);
      traseira.position.y = altura;
      carro.position.y = altura;
      mola.position.y = .55;
      mola.scale.y = altura - .93;
      gancho.rotation.z = !e.falhou && e.ativo ? -.58 * e.salta : 0;
      fios[0].material.emissiveIntensity = .05 + 2.3 * e.calor;
      miolos[0].material.color.set(0xe8c891).lerp(new T.Color(0xb6824f), e.ativo ? e.tostado : 0);
      for (const [i, z, m] of segmentos) {
        const y = k => .62 + e.calor * .29 * (k / 7) ** 2;
        haste(m, [.08 + i * .121, y(i), z], [.08 + (i + 1) * .121, y(i + 1), z]);
      }
      mostra(e.calor);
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
;(function(){const a=window["MPM03093TorradeiraV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03093TorradeiraV1"]=a;})();
;(function(){if(typeof K["MPM03093TorradeiraV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03093TorradeiraV1",true);
