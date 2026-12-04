;(function(){if(Object.hasOwn(K,"MPM03068FarolLenteFresnelV1")||Object.hasOwn(window,"MPM03068FarolLenteFresnelV1"))throw Error("Expanded namespace occupied: "+"MPM03068FarolLenteFresnelV1");})();
/* Acervo 3D: MPM03068FarolLenteFresnelV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03068FarolLenteFresnelV1 && root.MPM03068FarolLenteFresnelV1 !== api) throw Error('namespace ocupado'); root.MPM03068FarolLenteFresnelV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","torre","varanda","cupula","acionamento","lampada","lente","indicador","fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["saida"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'lampada_queimada']);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const { claro, salvia, petroleo, escuro, metal, cobre, dourado, laranja, brasa, azul, branco, vermelho } = {
    claro: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, dourado: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  };

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const acesa = ativo && c.falha === 'nenhuma';
    const angulo = -.63 + .414 * tempo;
    return { ativo, acesa, angulo, tempo, passagem: .5 + .5 * Math.cos(angulo + .45) };
  }
  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), delta = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(limite(a.x, -w / 2 + b, w / 2 - b), limite(a.y, -h / 2 + b, h / 2 - b), limite(a.z, -d / 2 + b, d / 2 - b));
      delta.subVectors(a, q).normalize();
      a.copy(q).addScaledVector(delta, b);
      p.setXYZ(i, a.x, a.y, a.z);
      n.setXYZ(i, delta.x, delta.y, delta.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03068FarolLenteFresnelV1';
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
    const mats = new Map(), geos = new Set();
    const aco = { roughness: .46, metalness: .27 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    function malha(pai, geo, cor, x, y, z, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op, raio) {
      return malha(q, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function cil(q, cor, r, h, x, y, z, eixo = 'y', fundo = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', arco = TAU, op = aco, n = 28) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, n, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .039) {
      return cil(q, metal, r, .036, x, y, z, eixo, r, 6);
    }
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    function orientar(m, a, b, escala = false) {
      m.position.copy(a).lerp(b, .5);
      const v = b.clone().sub(a);
      if (escala) m.scale.y = v.length();
      m.quaternion.setFromUnitVectors(vertical, v.normalize());
    }
    function barra(q, cor, w, d, a, b, op) {
      const av = V(a), bv = V(b);
      const m = caixa(q, cor, w, av.distanceTo(bv), d, 0, 0, 0, op);
      orientar(m, av, bv);
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 6, false), cor, 0, 0, 0, op);
    }
    function torno(q, cor, perfil, x, y, z, eixo = 'y', op, arco = TAU, inicio = 0, n = 36) {
      const m = malha(q, new T.LatheGeometry(perfil.map(([r, h]) => new T.Vector2(r, h)), n, inicio, arco), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      return m;
    }
    function base(w, d, h = .19) {
      for (const z of [-d / 2 + .115, d / 2 - .115]) {
        caixa(p.base, petroleo, w, h, .23, 0, h / 2, z);
        caixa(p.base, salvia, w - .10, .037, .205, 0, h + .012, z);
        for (const x of [-w / 2 + .15, w / 2 - .15]) parafuso(p.base, x, h + .037, z, 'y');
      }
      for (const x of [-w / 2 + .24, w / 2 - .24]) caixa(p.base, petroleo, .23, h, d - .22, x, h / 2, 0);
    }
    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, petroleo, r, .10, 0, 0, 0, 'z');
      cil(q, claro, r * .88, .029, 0, 0, .056, 'z');
      anel(q, dourado, r * .94, .012, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const marca = grupo(q, 0, 0, .079);
        marca.rotation.z = 2.05 - i * 4.10 / 6;
        caixa(marca, i > 4 ? brasa : escuro, .014, r * .15, .012, 0, r * .72, 0);
      }
      const agulha = grupo(q, 0, 0, .096);
      caixa(agulha, vermelho, .018, r * .82, .018, 0, r * .30, 0);
      cil(q, metal, r * .13, .027, 0, 0, .111, 'z');
      return agulha;
    }
    const esfera = new T.SphereGeometry(1, 10, 8);
    function luz(cor, intensidade) {
      return { emissive: cor, emissiveIntensity: intensidade };
    }
    function pontos(q, quantidade, r, cor, op) {
      return Array.from({ length: quantidade }, () => {
        const m = malha(q, esfera, cor, 0, 0, 0, op);
        m.scale.setScalar(r);
        return m;
      });
    }
    function segmentos(q, quantidade, r, cor, op) {
      const unidade = new T.CylinderGeometry(r, r, 1, 8);
      return Array.from({ length: quantidade }, () => malha(q, unidade, cor, 0, 0, 0, op));
    }
    function raio(linhas, pulsos, nos, fase, ativo) {
      const comprimentos = linhas.map((m, i) => {
        orientar(m, nos[i], nos[i + 1], true);
        m.visible = ativo;
        return nos[i].distanceTo(nos[i + 1]);
      });
      const total = comprimentos.reduce((a, b) => a + b, 0);
      pulsos.forEach((m, i) => {
        let s = total * volta(fase + i / pulsos.length);
        let k = 0;
        while (k < linhas.length - 1 && s > comprimentos[k]) s -= comprimentos[k++];
        m.position.copy(nos[k]).lerp(nos[k + 1], comprimentos[k] ? s / comprimentos[k] : 0);
        m.visible = ativo;
      });
    }

    const eixo = [-.67, 1.96, .01];
    base(3.76, 2.42);
    for (const x of [-1.72, -.80, .12, 1.72]) {
      caixa(p.base, petroleo, .26, .15, .36, x, .075, 1.25);
      caixa(p.base, salvia, .19, .037, .23, x, .165, 1.295);
      parafuso(p.base, x, .197, 1.32, 'y');
    }
    cil(p.torre, claro, .68, 1.03, -.67, .74, 0, 'y', .92, 40);
    cil(p.torre, salvia, .88, .13, -.67, .285, 0, 'y', .94, 36);
    for (let i = 0; i < 5; i++) anel(p.torre, metal, .88 - i * .048, .012, -.67, .31 + i * .204, 0, 'y');
    caixa(p.torre, petroleo, .37, .57, .11, -.67, .58, .825);
    caixa(p.torre, cobre, .29, .49, .09, -.67, .57, .871);
    for (const y of [.42, .71]) caixa(p.torre, petroleo, .31, .044, .046, -.67, y, .931);
    parafuso(p.torre, -.58, .55, .967);

    cil(p.varanda, petroleo, 1.07, .145, -.67, 1.285, 0);
    for (const y of [1.36, 1.58]) anel(p.varanda, dourado, 1.016, .025, -.67, y, 0, 'y');
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      cil(p.varanda, salvia, .024, .24, -.67 + 1.01 * Math.cos(a), 1.46, 1.01 * Math.sin(a), 'y', .024, 8);
    }
    cil(p.cupula, salvia, .79, .092, -.67, 2.70, 0);
    torno(p.cupula, petroleo, [[.79, 0], [.73, .11], [.60, .22], [.40, .34], [.18, .41], [.06, .43]], -.67, 2.75, 0, 'y', aco);
    cil(p.cupula, cobre, .082, .15, -.67, 3.19, 0, 'y', .105);
    for (const a of [3.14, 3.90, 4.71, 5.50, 6.28]) {
      const x = -.67 + .727 * Math.cos(a);
      const z = .727 * Math.sin(a) - .045;
      barra(p.cupula, a === 3.14 || a === 6.28 ? dourado : salvia, .061, .061, [x, 1.49, z], [x, 2.68, z]);
      parafuso(p.cupula, x, 2.62, z + .045, 'z', .027);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      tubo(p.cupula, salvia, .014, curva([[.77, .02], [.60, .22], [.40, .34], [.10, .425]].map(([r,y]) =>
        [-.67 + r * Math.cos(a), 2.75 + y, r * Math.sin(a)])), 8);
    }

    const corLuz = 0xf6d193;
    const trem = grupo(p.acionamento, eixo[0], 1.44, eixo[2]);
    cil(trem, salvia, .54, .165, 0, 0, 0);
    anel(trem, cobre, .51, .037, 0, .085, 0, 'y');
    for (let i = 0; i < 24; i++) {
      const q = grupo(trem);
      q.rotation.y = i * TAU / 24;
      caixa(q, cobre, .102, .09, .077, .555, .052, 0);
    }
    const motor = grupo(p.acionamento, -.01, 1.44, .38);
    cil(motor, metal, .127, .14, 0, 0, 0);
    for (let i = 0; i < 8; i++) {
      const q = grupo(motor);
      q.rotation.y = i * TAU / 8;
      caixa(q, salvia, .061, .075, .055, .135, .058, 0);
    }

    cil(p.lampada, cobre, .16, .24, eixo[0], 1.66, eixo[2]);
    for (const y of [1.59, 1.65, 1.71]) anel(p.lampada, dourado, .154, .018, eixo[0], y, eixo[2], 'y');
    const bulbo = pontos(p.lampada, 1, 1, 0xb3d9da, vidro)[0];
    bulbo.position.set(...eixo);
    bulbo.scale.set(.179, .269, .179);
    for (const x of [-.055, .055]) barra(p.lampada, metal, .024, .022, [eixo[0] + x, 1.78, .025], [eixo[0] + x, 1.985, .025]);
    const filamento = tubo(p.lampada, corLuz, .033, curva([[-.065, 0, 0], [-.032, .043, 0], [0, 0, .02], [.032, .043, 0], [.065, 0, 0]]), 14, luz(corLuz, .94));
    filamento.position.set(...eixo);

    p.lente.position.set(...eixo);
    const lente = grupo(p.lente, .61);
    const azulVidro = 0x84bdc8;
    anel(lente, dourado, .639, .039, 0, 0, 0, 'x');
    cil(lente, azulVidro, .622, .057, -.038, 0, 0, 'x', .622, 40, vidro);
    const sulcos = [[.13, .05], [.24, .085], [.36, .12], [.48, .158], [.61, .206]];
    let anterior = 0;
    for (const [r, largura] of sulcos) {
      torno(lente, azulVidro, [[anterior, 0], [anterior, largura], [r, 0], [r, -.035]], 0, 0, 0, 'x', vidro, TAU, 0, 40);
      anel(lente, 0xc1e1d9, r, .013, .004, 0, 0, 'x');
      anterior = r;
    }
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * TAU / 8;
      parafuso(lente, .034, .638 * Math.cos(a), .638 * Math.sin(a), 'x', .026);
    }
    for (const y of [-.68, .68]) {
      barra(lente, salvia, .068, .066, [0, y, 0], [-.43, y, 0]);
      parafuso(lente, .032, y, 0, 'x');
    }
    const agulha = medidor(.49, 1.15, .75, .22);
    barra(p.indicador, petroleo, .069, .096, [.38, .22, .69], [.49, 1.13, .75]);
    p.fluxo.position.set(...eixo);
    const feixes = Array.from({ length: 5 }, (_, i) => {
      const y = (i - 2) * .205;
      const z = (i % 2) * .15;
      return {
        nos: [[0, .015, .015], [.58, y, z], [.71, y + .014, z], [2.25, y + .014, z]].map(V),
        linhas: segmentos(p.fluxo, 3, .015, corLuz, luz(corLuz, .68)),
        pulsos: pontos(p.fluxo, 5, .031, corLuz, luz(corLuz, .9)),
      };
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      p.lente.rotation.y = -e.angulo;
      p.fluxo.rotation.y = -e.angulo;
      trem.rotation.y = -e.angulo;
      motor.rotation.y = e.angulo * 4.2;
      filamento.material.emissiveIntensity = e.acesa ? .94 : 0;
      agulha.rotation.z = 2.05 - 4.1 * (e.acesa ? e.passagem : 0);
      for (const f of feixes) raio(f.linhas, f.pulsos, f.nos, e.tempo * .74, e.acesa);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const mat of mats.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03068FarolLenteFresnelV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03068FarolLenteFresnelV1"]=a;})();
;(function(){if(typeof K["MPM03068FarolLenteFresnelV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03068FarolLenteFresnelV1",true);
