;(function(){if(Object.hasOwn(K,"MPM03150LocomotivaVaporV1")||Object.hasOwn(window,"MPM03150LocomotivaVaporV1"))throw Error("Expanded namespace occupied: "+"MPM03150LocomotivaVaporV1");})();
/* Acervo 3D: MPM03150LocomotivaVaporV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03150LocomotivaVaporV1 && root.MPM03150LocomotivaVaporV1 !== api) throw Error('namespace ocupado'); root.MPM03150LocomotivaVaporV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "fornalha", "caldeira", "chamine", "cilindro", "bielas", "rodas", "cabine", "indicador", "vapor"]);
  const portas = Object.freeze(["chamine", "cilindro"]);
  const efeitos = Object.freeze(["vapor"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'fogo_apagado']);
  const tau = 2 * Math.PI;
  const volta = n => n - Math.floor(n);
  const limitar = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));

  function normalizar(controles = {}) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const falha = c.ligado && c.comando > 0 && c.falha !== 'nenhuma';
    const operando = c.ligado && c.comando > 0 && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const giro = -tau * tempo / 1.85;
    return { operando, falha, tempo, giro, pressao: operando ? .42 + .5 * c.comando : 0 };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03150LocomotivaVaporV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = grupo(null);
    g.name = nome;
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map(), geometrias = new Set();

    function grupo(pai, x = 0, y = 0, z = 0, nomeGrupo = '') {
      const q = new T.Group();
      q.name = nomeGrupo;
      q.position.set(x, y, z);
      if (pai) pai.add(q);
      return q;
    }

    function material(cor, op) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      }
      return materiais.get(chave);
    }

    function malha(pai, geo, cor, x, y, z, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    const C = {
      base: 0x394f4d, ferro: 0x45514b, grafite: 0x373833, madeira: 0x906044,
      tabua: 0xb1835c, latao: 0xc79b58, ouro: 0xe3c07e, cobre: 0xb88052,
      creme: 0xf1e2ba, aco: 0x9badae, agua: 0x64add1, vermelho: 0xb75642,
    };
    const metal = { roughness: .52, metalness: .27 };
    const luz = cor => ({ emissive: cor, emissiveIntensity: .55 });
    const V = xyz => new T.Vector3(...xyz);

    function bloco(w, h, d, b = .035) {
      const r = Math.min(b, w * .27, h * .27, d * .27);
      const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
      const { position, normal } = geo.attributes;
      const ponto = new T.Vector3(), centro = new T.Vector3(), n = new T.Vector3();
      for (let i = 0; i < position.count; i++) {
        ponto.fromBufferAttribute(position, i);
        centro.set(limitar(ponto.x, r - w / 2, w / 2 - r), limitar(ponto.y, r - h / 2, h / 2 - r),
          limitar(ponto.z, r - d / 2, d / 2 - r));
        n.subVectors(ponto, centro).normalize();
        ponto.copy(centro).addScaledVector(n, r);
        position.setXYZ(i, ponto.x, ponto.y, ponto.z);
        normal.setXYZ(i, n.x, n.y, n.z);
      }
      return geo;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op) {
      return malha(pai, bloco(w, h, d), cor, x, y, z, op);
    }

    function cil(pai, cor, r, h, x, y, z, eixo = 'z', op = metal, baixo = r, n = 20) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', arco = tau) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 6, 30, arco), cor, x, y, z, metal);
      if (eixo === 'x') m.rotation.y = -Math.PI / 2;
      if (eixo === 'y') m.rotation.x = -Math.PI / 2;
      return m;
    }

    function alinhar(m, a, b) {
      const delta = V(b).sub(V(a));
      m.position.copy(V(a)).addScaledVector(delta, .5);
      m.scale.y = Math.max(.001, delta.length());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    }

    function barra(pai, cor, w, d, a, b, op) {
      const m = caixa(pai, cor, w, 1, d, 0, 0, 0, op);
      alinhar(m, a, b);
      return m;
    }

    function pino(pai, x, y, z, eixo = 'z', r = .042) {
      return cil(pai, C.ouro, r, .035, x, y, z, eixo, metal, r, 6);
    }

    function bancada(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.base, .42, .16, d, x, .08, 0);
        for (const z of [-d * .42, d * .42]) pino(p.base, x, .29, z, 'y');
      }
      caixa(p.base, C.base, w, .12, d, 0, .22, 0);
      for (let i = -2; i <= 2; i++) caixa(p.base, i % 2 ? C.madeira : C.tabua, w - .08, .065, d / 5 - .013, 0, .306, i * d / 5);
      caixa(p.base, C.latao, w * .5, .036, .028, 0, .234, d / 2);
    }

    function volante(pai, x, y, z, r, cor = C.latao, raios = 6) {
      const q = grupo(pai, x, y, z);
      anel(q, cor, r, r * .10, 0, 0, 0);
      anel(q, C.grafite, r * .97, r * .055, 0, 0, -.073);
      for (let i = 0; i < raios; i++) {
        const a = i * tau / raios;
        barra(q, cor, r * .12, .10, [0, 0, 0], [r * Math.cos(a), r * Math.sin(a), 0], metal);
      }
      cil(q, C.aco, r * .28, .20, 0, 0, 0);
      pino(q, 0, 0, .11, 'z', r * .16);
      return q;
    }

    function medidor(x, y, z, r = .23) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, C.grafite, r * 1.14, .113, 0, 0, 0);
      cil(q, C.creme, r, .028, 0, 0, .059);
      anel(q, C.ouro, r, .022, 0, 0, .080);
      for (let i = -3; i <= 3; i++) {
        const a = i * .60;
        caixa(q, i === -3 ? C.vermelho : C.ferro, .018, .048, .015,
          -Math.sin(a) * r * .77, Math.cos(a) * r * .77, .085).rotation.z = a;
      }
      const ponteiro = grupo(q, 0, 0, .11);
      caixa(ponteiro, C.vermelho, .024, r * .78, .019, 0, r * .25, 0);
      pino(ponteiro, 0, 0, .025, 'z', .032);
      return v => { ponteiro.rotation.z = 1.8 - 3.6 * limitar(v); };
    }

    bancada(5.52, 2.11);
    for (let i = 0; i < 11; i++) caixa(p.base, C.madeira, .23, .105, 1.78, -2.5 + i * .5, .348, 0);
    for (const z of [-.68, .68]) caixa(p.base, C.aco, 5.47, .091, .105, 0, .425, z, metal);

    const fornalha = p.fornalha;
    caixa(fornalha, C.ferro, .89, 1.11, .20, 1.01, 1.87, -.55);
    for (const x of [.59, 1.43]) {
      caixa(fornalha, C.madeira, .13, 1.12, .84, x, 1.87, -.17);
      caixa(fornalha, C.ouro, .062, 1.08, .076, x, 1.87, .28, metal);
      for (const y of [1.43, 1.73, 2.04, 2.34]) pino(fornalha, x, y, .326);
    }
    for (const y of [1.30, 2.44]) caixa(fornalha, C.latao, .96, .105, .80, 1.01, y, -.13, metal);
    for (let i = 0; i < 7; i++) caixa(fornalha, C.grafite, .083, .079, .71, .69 + i * .107, 1.48, -.08);
    const calor = grupo(p.vapor, 0, 0, 0, 'calor');
    const brasas = Array.from({ length: 9 }, (_, i) =>
      malha(calor, new T.IcosahedronGeometry(.15, 0), 0xc47943, .74 + (i % 3) * .235, 1.54, -.33 + .23 * Math.floor(i / 3), luz(0xe4a06a)));

    const boiler = p.caldeira, yB = 2.07, rB = .64, wB = 2.42, xB = -.76;
    const traseira = new T.CylinderGeometry(rB, rB, wB, 30, 1, true, -Math.PI / 2, Math.PI);
    traseira.rotateY(Math.PI).rotateZ(-Math.PI / 2);
    malha(boiler, traseira, C.ferro, xB, yB, 0, { ...metal, side: T.DoubleSide });
    for (const x of [-1.94, -1.2, -.47, .43]) {
      anel(boiler, C.latao, rB, .043, x, yB, 0, 'x', Math.PI).rotateZ(Math.PI / 2);
      for (const y of [yB - rB, yB + rB]) pino(boiler, x, y, .042);
    }
    for (const y of [yB - rB, yB + rB]) caixa(boiler, C.ouro, wB, .056, .056, xB, y, .017, metal);
    for (let i = 0; i < 7; i++) {
      const y = 1.69 + .128 * i;
      cil(boiler, i % 2 ? C.cobre : C.latao, .047, wB, xB, y, -.30 + .055 * (i % 2), 'x');
      cil(boiler, C.ouro, .062, .064, -1.945, y, -.30 + .055 * (i % 2), 'x');
    }
    caixa(boiler, C.agua, wB - .16, .20, .42, xB, 1.67, -.07, { transparent: true, opacity: .40 });
    cil(boiler, C.latao, .205, .24, -.48, 2.78, -.06, 'y');
    cil(boiler, C.ouro, .13, .115, -.48, 2.94, -.06, 'y');

    cil(p.chamine, C.ferro, .65, .43, -2.12, yB, 0, 'x');
    anel(p.chamine, C.latao, .58, .045, -2.35, yB, 0, 'x');
    cil(p.chamine, C.ferro, .147, .64, -2.13, 2.95, -.08, 'y', metal, .22);
    cil(p.chamine, C.latao, .242, .09, -2.13, 3.28, -.08, 'y');
    cil(p.chamine, C.grafite, .175, .03, -2.13, 3.33, -.08, 'y');
    cil(p.chamine, C.latao, .14, .24, -2.55, 2.54, 0, 'x');
    cil(p.chamine, C.creme, .11, .027, -2.681, 2.54, 0, 'x');

    // A cabine conserva o fundo, o teto curvo e a moldura da janela.
    caixa(p.cabine, C.ferro, 1.42, .18, 1.43, 1.85, 1.29, 0);
    for (let i = 0; i < 7; i++) caixa(p.cabine, i % 2 ? C.tabua : C.madeira, .197, 1.78, .10, 1.25 + i * .196, 2.20, -.66);
    for (const x of [1.23, 2.53]) {
      caixa(p.cabine, C.madeira, .115, 1.84, .14, x, 2.25, .59);
      caixa(p.cabine, C.ouro, .045, 1.78, .038, x, 2.24, .67, metal);
      barra(p.cabine, C.latao, .035, .035, [x, 1.43, .68], [x, 2.07, .68], metal);
    }
    for (let i = -3; i <= 3; i++) {
      const z = i * .249;
      caixa(p.cabine, C.ferro, 1.57, .104, .249, 1.88, 3.39 - z * z * .25, z);
    }
    caixa(p.cabine, C.tabua, .64, .12, .51, 2.16, 1.79, -.22);
    caixa(p.cabine, C.latao, .90, .091, .089, 1.88, 2.41, -.53, metal);
    for (let i = 0; i < 3; i++) cil(p.cabine, C.latao, .08, .26, 1.56 + i * .26, 2.33, -.46, 'y');
    const pressao = medidor(1.85, 2.64, -.33, .24);

    const yR = .94, raioR = .458, excentricidade = .125;
    caixa(p.rodas, C.ferro, 4.55, .18, 1.17, .06, 1.19, 0);
    const volantes = [];
    for (const x of [-1.18, .10, 1.38]) {
      cil(p.rodas, C.aco, .087, 1.5, x, yR, 0, 'z');
      for (const z of [-.66, .66]) {
        const q = volante(p.rodas, x, yR, z, raioR, C.latao, 7);
        anel(q, C.ferro, raioR + .009, .050, 0, 0, -.055);
        pino(q, excentricidade, 0, .126, 'z', .077);
        volantes.push(q);
      }
    }
    const xC = -1.98, yC = 1.19, zC = .65, rC = .208;
    const meiaCamisa = new T.CylinderGeometry(rC, rC, .89, 22, 1, true, -Math.PI / 2, Math.PI);
    meiaCamisa.rotateY(Math.PI).rotateZ(-Math.PI / 2);
    malha(p.cilindro, meiaCamisa, C.aco, xC, yC, zC, { ...metal, side: T.DoubleSide });
    for (const y of [yC - rC, yC + rC]) caixa(p.cilindro, C.ouro, .89, .04, .043, xC, y, zC, metal);
    for (const x of [-2.44, -1.52]) cil(p.cilindro, C.latao, rC, .079, x, yC, zC, 'x');
    const pistao = grupo(p.cilindro, xC, yC, zC + .027);
    cil(pistao, C.cobre, .178, .123, 0, 0, 0, 'x');
    cil(pistao, C.aco, .065, .61, .34, 0, 0, 'x');
    caixa(pistao, C.latao, .15, .15, .16, .60, 0, .11, metal);
    const biela = barra(p.bielas, C.aco, .108, .115, [-1.38, yC, .83], [.10, yR, .83], metal);
    const acoplamento = grupo(p.bielas);
    caixa(acoplamento, C.cobre, 2.56, .098, .089, .10, 0, .86, metal);
    for (const x of [-1.18, .10, 1.38]) cil(acoplamento, C.ouro, .081, .079, x, 0, .89);
    const gotas = Array.from({ length: 12 }, () =>
      malha(p.vapor, new T.SphereGeometry(.038, 8, 6), C.creme, 0, 0, 0, luz(C.creme)));
    const percurso = new T.CatmullRomCurve3([[-.68, 2.55, .04], [-1.36, 2.48, .25],
      [-1.77, 2.18, .42], [-1.97, 1.62, .53], [-2.32, 1.26, .71]].map(V));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const dx = excentricidade * Math.cos(e.giro), dy = excentricidade * Math.sin(e.giro);
      const fim = [.10 + dx, yR + dy, .84];
      // A projeção horizontal da biela mantém o comprimento entre os pinos.
      const cruzeta = fim[0] - Math.sqrt(1.48 ** 2 - (fim[1] - yC) ** 2);
      pistao.position.x = cruzeta - .60;
      volantes.forEach(q => { q.rotation.z = e.giro; });
      alinhar(biela, [cruzeta, yC, .84], fim);
      acoplamento.position.set(dx, yR + dy, 0);
      gotas.forEach((m, i) => {
        m.position.copy(percurso.getPointAt(volta(e.tempo * .8 + i / gotas.length)));
        m.visible = e.operando;
      });
      brasas.forEach((m, i) => {
        m.scale.set(1, .7 + .38 * Math.sin(e.tempo * 4 + i), 1);
        m.visible = e.operando;
      });
      pressao(e.pressao + (e.operando ? .045 * Math.sin(e.giro) : 0));
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const alvo = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return alvo ? new T.Box3().setFromObject(alvo).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03150LocomotivaVaporV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03150LocomotivaVaporV1"]=a;})();
;(function(){if(typeof K["MPM03150LocomotivaVaporV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03150LocomotivaVaporV1",true);
