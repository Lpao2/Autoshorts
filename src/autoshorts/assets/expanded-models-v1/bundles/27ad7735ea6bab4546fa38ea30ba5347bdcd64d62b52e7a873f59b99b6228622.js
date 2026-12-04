;(function(){if(Object.hasOwn(K,"MPM03030SecadorGraosV1")||Object.hasOwn(window,"MPM03030SecadorGraosV1"))throw Error("Expanded namespace occupied: "+"MPM03030SecadorGraosV1");})();
/* Acervo 3D: MPM03030SecadorGraosV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03030SecadorGraosV1 && root.MPM03030SecadorGraosV1 !== api) throw Error('namespace ocupado'); root.MPM03030SecadorGraosV1 = api; }
})(globalThis, function () {
  'use strict';
  // Secador de grãos de torre com elevador de canecas, em corte (Colheita 3D). O grão úmido entra pela moega
  // (esquerda), sobe nas canecas, desce pela torre atravessado pelo ar quente da fornalha (direita) e sai seco.
  const partes = Object.freeze(['base', 'moega', 'elevador', 'torre', 'calhas', 'fornalha', 'ventilador', 'descarga', 'graos', 'ar', 'indicador']);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'ar_frio']);
  const modos = Object.freeze(['demo']);
  const C = Object.freeze({ creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, vermelho: 0xc8553d, quente: 0xe4a06a, brasa: 0xc47943, umido: 0xa8b56a, seco: 0xe0b44c, vapor: 0xdfe9ee, frio: 0x75b9e1, terra: 0x8d816b });
  const TAU = Math.PI * 2;
  const limite = (x, a, b) => Math.min(b, Math.max(a, x));
  const numero = (x, d, a, b) => limite(Number.isFinite(x) ? x : d, a, b);
  const ciclo = x => ((x % 1) + 1) % 1;
  const suave = x => { const u = limite(x, 0, 1); return u * u * (3 - 2 * u); };
  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: numero(c.comando, defaults.comando, 0, 1),
      modo: modos.includes(c.modo) ? c.modo : defaults.modo,
    };
  }
  function calcularEstado(tipo, t, controles) {
    const o = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = o.ligado, frio = ativo && o.falha === 'ar_frio';
    const vel = ativo ? o.comando : 0;
    // Umidade do grão na saída: com ar quente cai até ~13%; com ar frio fica perto da entrada (~22%).
    const aquece = frio ? 0 : Math.min(1, t / 6);
    return { t, ativo, frio, vel, corre: t * vel, chama: ativo && !frio ? .75 + .25 * Math.sin(t * 9) ** 2 : 0,
      umidadeSaida: ativo ? .62 - .44 * aquece * vel / .86 : .62, temperatura: ativo && !frio ? .35 + .45 * aquece : .12, modo: o.modo };
  }
  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03030SecadorGraosV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => { const q = new T.Group(); q.name = id; g.add(q); return [id, q]; }));
    const mats = new Map(), geos = new Set();
    const vidro = Object.freeze({ transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide });
    const grupo = (pai, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); pai.add(q); return q; };
    function material(cor, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .66, metalness: .08, ...op }));
      return mats.get(chave);
    }
    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const m = new T.Mesh(geo, material(cor, op)); geos.add(geo);
      m.position.set(x, y, z); m.castShadow = !op.transparent; m.receiveShadow = true; pai.add(m); return m;
    }
    const caixa = (pai, cor, w, h, d, x = 0, y = 0, z = 0, op) => malha(pai, new T.BoxGeometry(w, h, d), cor, x, y, z, op);
    function eixo(pai, cor, r, l, x, y, z, direcao = 'y', rBase = r, op, seg = 24) {
      const m = malha(pai, new T.CylinderGeometry(r, rBase, l, seg), cor, x, y, z, op);
      if (direcao === 'x') m.rotation.z = -Math.PI / 2;
      if (direcao === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function barra(pai, cor, r, a, b, op) {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
      const m = eixo(pai, cor, r, d.length(), ...A.clone().lerp(B, .5).toArray(), 'y', r, op, 10);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
    }
    const curva = pts => new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q)));
    const tubo = (pai, cor, r, pts, op, seg = 40) => malha(pai, new T.TubeGeometry(curva(pts), seg, r, 10, false), cor, 0, 0, 0, op);
    function chassi(pai, w, d) {
      caixa(pai, C.petroleo, w, .16, d, 0, .08, 0);
      caixa(pai, C.salvia, w - .19, .055, d - .14, 0, .1875, 0);
      for (const x of [-w / 2 + .18, w / 2 - .18]) for (const z of [-d / 2 + .18, d / 2 - .18]) eixo(pai, C.metal, .062, .038, x, .232, z, 'y', .062, undefined, 8);
    }
    function medidor(pai, x, y, z, r = .25, cores = [C.escuro, C.escuro, C.escuro, C.escuro, C.escuro, C.vermelho, C.vermelho]) {
      const q = grupo(pai, x, y, z);
      eixo(q, C.petroleo, r, .1, 0, 0, 0, 'z'); eixo(q, C.creme, r * .87, .035, 0, 0, .061, 'z');
      for (let i = 0; i < 7; i++) { const k = grupo(q, 0, 0, .083); k.rotation.z = (i - 3) * .62; caixa(k, cores[i], .021, .057, .017, 0, r * .69, 0); }
      const n = grupo(q, 0, 0, .103); caixa(n, C.vermelho, .025, r * .73, .026, 0, r * .33, 0); eixo(q, C.metal, .036, .031, 0, 0, .126, 'z');
      return v => { n.rotation.z = 1.8 - 3.6 * limite(v, 0, 1); };
    }
    function moldura(pai, pts) { for (let i = 0; i < pts.length - 1; i++) barra(pai, C.amarelo, .028, pts[i], pts[i + 1]); }

    chassi(p.base, 5.6, 2.6);

    // Moega: funil no chão onde o caminhão despeja o grão úmido.
    const moega = malha(p.moega, new T.CylinderGeometry(.62, .14, .55, 4, 1, true), C.salvia, -2.25, .58, .1, { side: T.DoubleSide }); moega.rotation.y = Math.PI / 4;
    for (const [a, b] of [[[-2.7, .86, -.35], [-1.8, .86, -.35]], [[-2.7, .86, .55], [-1.8, .86, .55]], [[-2.7, .86, -.35], [-2.7, .86, .55]]]) barra(p.moega, C.amarelo, .025, a, b);
    const montinho = malha(p.moega, new T.ConeGeometry(.42, .2, 18), C.umido, -2.25, .78, .1);
    tubo(p.moega, C.petroleo, .09, [[-2.25, .35, .1], [-2.05, .38, .05], [-1.9, .5, 0]], undefined, 12);

    // Elevador de canecas: caixa alta com a frente de vidro, correia com canecas e as polias.
    const XE = -1.86, Y0 = .55, Y1 = 3.45;
    caixa(p.elevador, C.salvia, .55, Y1 - Y0 + .5, .06, XE, (Y0 + Y1) / 2, -.3);
    caixa(p.elevador, C.creme, .55, Y1 - Y0 + .5, .02, XE, (Y0 + Y1) / 2, .3, vidro);
    for (const x of [XE - .28, XE + .28]) caixa(p.elevador, C.petroleo, .05, Y1 - Y0 + .5, .62, x, (Y0 + Y1) / 2, 0);
    moldura(p.elevador, [[XE - .28, Y0 - .25, .31], [XE - .28, Y1 + .25, .31], [XE + .28, Y1 + .25, .31], [XE + .28, Y0 - .25, .31], [XE - .28, Y0 - .25, .31]]);
    const polias = [Y0, Y1].map(y => { const q = grupo(p.elevador, XE, y, 0); eixo(q, C.metal, .14, .3, 0, 0, 0, 'z'); for (let i = 0; i < 3; i++) { const r = grupo(q); r.rotation.z = i * TAU / 3; caixa(r, C.escuro, .04, .26, .32); } return q; });
    caixa(p.elevador, C.petroleo, .5, .2, .5, XE, Y1 + .35, 0);
    const motorEle = eixo(p.elevador, C.cobre, .15, .3, XE + .42, Y1 + .1, -.15, 'x');
    const laco = curva([[XE - .14, Y0, 0], [XE - .14, (Y0 + Y1) / 2, 0], [XE - .14, Y1, 0], [XE, Y1 + .15, 0], [XE + .14, Y1, 0], [XE + .14, (Y0 + Y1) / 2, 0], [XE + .14, Y0, 0], [XE, Y0 - .15, 0], [XE - .14, Y0, 0]]);
    tubo(p.elevador, C.escuro, .015, laco.getSpacedPoints(60).map(v => v.toArray()), undefined, 120);
    const canecas = Array.from({ length: 16 }, () => { const q = grupo(p.elevador); caixa(q, C.cobre, .12, .08, .22, -.04, 0, 0); const grao = malha(q, new T.SphereGeometry(.05, 8, 6), C.umido, -.05, .05, 0); return { q, grao }; });
    // Bica: do topo do elevador até a torre.
    tubo(p.elevador, C.salvia, .07, [[XE + .2, Y1 + .3, 0], [-1.1, Y1 + .1, 0], [-.35, 3.45, 0]], undefined, 20);

    // Torre de secagem em corte: frente de vidro, colunas de calhas em "V" invertido.
    const TX = 0, TW = 1.5, TY0 = .62, TY1 = 3.35;
    caixa(p.torre, C.salvia, TW, TY1 - TY0, .06, TX, (TY0 + TY1) / 2, -.55);
    caixa(p.torre, C.creme, TW, TY1 - TY0, .02, TX, (TY0 + TY1) / 2, .55, vidro);
    for (const s of [-1, 1]) {
      caixa(p.torre, C.petroleo, .06, TY1 - TY0, 1.14, TX + s * TW / 2, (TY0 + TY1) / 2, 0);
      for (let i = 0; i < 6; i++) caixa(p.torre, C.escuro, .07, .05, .9, TX + s * (TW / 2 + .01), 1.0 + i * .4, 0);   // venezianas
    }
    caixa(p.torre, C.petroleo, TW + .1, .12, 1.2, TX, TY1 + .06, 0);
    const telhado = malha(p.torre, new T.CylinderGeometry(.1, .95, .4, 4), C.petroleo, TX, TY1 + .32, 0); telhado.rotation.y = Math.PI / 4; telhado.scale.z = .7;
    moldura(p.torre, [[TX - TW / 2, TY0, .56], [TX - TW / 2, TY1, .56], [TX + TW / 2, TY1, .56], [TX + TW / 2, TY0, .56], [TX - TW / 2, TY0, .56]]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const q = caixa(p.calhas, j % 2 ? C.metal : C.escuro, .15, .15, .98, TX - .48 + j * .48 + (i % 2) * .24 - .12, 1.0 + i * .48, 0);
      q.rotation.z = Math.PI / 4;   // calha em "V" invertido: o ar corre por baixo dela
    }

    // Fornalha, duto e ventilador: o ar quente entra pela parede direita da torre.
    const FX = 2.15;
    caixa(p.fornalha, C.petroleo, 1.0, 1.35, .95, FX, .9, -.05);
    caixa(p.fornalha, C.escuro, .62, .55, .02, FX, .75, .43, { transparent: true, opacity: .25, depthWrite: false });   // visor da chama
    moldura(p.fornalha, [[FX - .31, .47, .45], [FX - .31, 1.03, .45], [FX + .31, 1.03, .45], [FX + .31, .47, .45], [FX - .31, .47, .45]]);
    const chamas = Array.from({ length: 5 }, (_, i) => malha(p.fornalha, new T.ConeGeometry(.07, .3, 8), i % 2 ? C.brasa : C.quente, FX - .2 + i * .1, .62, .3, { emissive: C.brasa, emissiveIntensity: .8 }));
    for (let i = 0; i < 4; i++) caixa(p.fornalha, C.cobre, .12, .07, .12, FX - .2 + i * .14, .45, .3);
    eixo(p.fornalha, C.petroleo, .13, 1.25, FX + .25, 2.15, -.2);
    caixa(p.fornalha, C.salvia, .9, .55, .7, 1.25, 1.55, 0);                   // duto até a torre
    caixa(p.fornalha, C.creme, .9, .55, .02, 1.25, 1.55, .36, vidro);
    const rotor = grupo(p.ventilador, 1.25, 1.55, .1);
    eixo(rotor, C.metal, .07, .1, 0, 0, 0, 'z');
    for (let i = 0; i < 6; i++) { const r = grupo(rotor); r.rotation.z = i * TAU / 6; const pa = caixa(r, C.cobre, .05, .22, .08, 0, .13, 0); pa.rotation.y = .4; }
    caixa(p.ventilador, C.petroleo, .3, .3, .25, 1.25, 1.55, -.45);

    // Descarga: rolos dosadores no pé da torre e rosca levando o grão seco para fora.
    const dosadores = [-.25, .25].map(x => { const q = grupo(p.descarga, x, .72, 0); eixo(q, C.cobre, .08, .9, 0, 0, 0, 'z', .08, undefined, 8); return q; });
    caixa(p.descarga, C.salvia, 1.3, .2, .6, .55, .38, 0);
    const rosca = grupo(p.descarga, .55, .42, 0);
    const helPts = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * TAU * 7; helPts.push([-.6 + 1.2 * u, .1 * Math.cos(a), .1 * Math.sin(a)]); }
    tubo(rosca, C.amarelo, .018, helPts, undefined, 120);
    eixo(rosca, C.metal, .03, 1.25, 0, 0, 0, 'x');
    const monte = malha(p.descarga, new T.ConeGeometry(.38, .28, 20), C.seco, 1.42, .38, .15);
    tubo(p.descarga, C.salvia, .07, [[1.18, .45, 0], [1.35, .55, .1], [1.42, .62, .15]], undefined, 10);

    // Grãos, ar quente e vapor (bolinhas andando por caminhos).
    const graoGeo = new T.SphereGeometry(.058, 8, 6);
    const coluna = Array.from({ length: 56 }, (_, i) => malha(p.graos, graoGeo, C.umido, TX - .6 + (i % 7) * .2, 2, -.25 + (i % 3) * .25));
    const bica = Array.from({ length: 8 }, () => malha(p.graos, graoGeo, C.umido));
    const caminhoBica = curva([[XE + .2, Y1 + .3, 0], [-1.1, Y1 + .1, 0], [-.35, 3.45, 0], [-.1, 3.2, 0]]);
    const saida = Array.from({ length: 8 }, () => malha(p.graos, graoGeo, C.seco));
    const caminhoSaida = curva([[0, .7, 0], [-.05, .45, 0], [.55, .45, 0], [1.15, .45, 0], [1.38, .58, .12], [1.42, .45, .15]]);
    const arGeo = new T.SphereGeometry(.05, 8, 6);
    const arQuente = Array.from({ length: 24 }, () => malha(p.ar, arGeo, C.quente, 0, 0, 0, { emissive: C.brasa, emissiveIntensity: .5 }));
    const arFrio = Array.from({ length: 24 }, () => malha(p.ar, arGeo, C.frio, 0, 0, 0, { emissive: C.frio, emissiveIntensity: .35 }));
    const vapor = Array.from({ length: 14 }, () => malha(p.ar, new T.SphereGeometry(.08, 8, 6), C.vapor, 0, 0, 0, { transparent: true, opacity: .6, depthWrite: false }));
    const umido = material(C.umido), seco = material(C.seco);

    const ponteiro = medidor(p.indicador, 1.25, 2.55, .2, .26, [C.vermelho, C.amarelo, C.amarelo, C.escuro, C.escuro, C.vermelho, C.vermelho]);
    caixa(p.indicador, C.petroleo, .14, .55, .14, 1.25, 2.05, .1);
    const termo = grupo(p.indicador, 1.7, 2.2, .3);
    caixa(termo, C.creme, .1, .7, .06); const mercurio = caixa(termo, C.vermelho, .05, .6, .07, 0, -.3, 0); mercurio.geometry.translate(0, .3, 0);
    eixo(termo, C.vermelho, .07, .05, 0, -.38, 0, 'z');
    caixa(p.indicador, C.petroleo, .1, .4, .1, 1.7, 1.66, .3);
    const pt = new T.Vector3();

    function animar(e) {
      polias.forEach(q => { q.rotation.z = -e.corre * 3; });
      motorEle.rotation.x = e.corre * 6;
      canecas.forEach(({ q, grao }, i) => {
        const u = ciclo(i / canecas.length + e.corre * .09);
        laco.getPointAt(u, pt); q.position.copy(pt);
        const sobe = u < .45; q.rotation.z = sobe ? 0 : Math.PI; grao.visible = sobe && u > .04;
      });
      bica.forEach((m, i) => { caminhoBica.getPointAt(ciclo(i / bica.length + e.corre * .35), pt); m.position.copy(pt); m.visible = e.ativo; });
      // Coluna de grãos: desce devagar; troca de úmido para seco na metade de baixo (só com ar quente).
      coluna.forEach((m, i) => {
        const u = ciclo(i / coluna.length * 3.7 + e.corre * .045);
        const y = TY1 - .15 - u * (TY1 - TY0 - .25);
        m.position.set(TX - .6 + (i % 7) * .2 + .04 * Math.sin(i * 3.1 + u * 9), y, -.3 + (i % 4) * .2);
        m.material = !e.frio && y < 2.0 ? seco : umido;
      });
      dosadores.forEach((q, i) => { q.rotation.z = (i ? 1 : -1) * e.corre * 2; });
      rosca.rotation.x = e.corre * 8;
      saida.forEach((m, i) => { caminhoSaida.getPointAt(ciclo(i / saida.length + e.corre * .2), pt); m.position.copy(pt); m.material = e.frio ? umido : seco; m.visible = e.ativo; });
      monte.material = e.frio ? umido : seco;
      // Ar: da fornalha pelo duto, atravessa a torre entre as calhas e sai como vapor pela esquerda.
      [arQuente, arFrio].forEach(lista => lista.forEach((m, i) => {
        const u = ciclo(i / lista.length + e.corre * .25), y = 1.0 + (i % 5) * .48 - .1;
        const x = u < .3 ? FX - .2 - (u / .3) * 1.2 : TX + TW / 2 - ((u - .3) / .7) * TW;
        const yy = u < .3 ? 1.55 + (y - 1.55) * suave((u - .12) / .18) : y;     // desce do duto até a fileira
        m.position.set(x, yy, -.1 + (i % 3) * .15);
        m.visible = e.ativo && (lista === arFrio) === e.frio;
      }));
      vapor.forEach((m, i) => {
        const u = ciclo(i / vapor.length + e.corre * .12), linha = i % 5;
        m.position.set(TX - TW / 2 - .12 - u * .35, 1.1 + linha * .48 + u * .6, .2 - (i % 3) * .2); m.scale.setScalar(.6 + u);
        m.visible = e.ativo && !e.frio;
      });
      rotor.rotation.z = e.corre * 9;
      chamas.forEach((m, i) => { m.scale.y = e.chama * (.7 + .3 * Math.sin(e.t * 11 + i * 2)); m.visible = e.chama > 0; });
      ponteiro(e.umidadeSaida); mercurio.scale.y = Math.max(.05, e.temperatura);
    }

    function atualizar(t, controles) { const e = calcularEstado(tipo, t, controles); animar(e); return e; }
    const pois = Object.freeze(['centro', ...partes]);
    const portas = Object.freeze(['entrada', 'saida']);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        if (!q) return null;
        const b = new T.Box3().setFromObject(q);
        return b.isEmpty() ? q.getWorldPosition(new T.Vector3()) : b.getCenter(new T.Vector3());
      },
      descartar() { for (const geo of geos) geo.dispose(); for (const m of mats.values()) m.dispose(); },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03030SecadorGraosV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03030SecadorGraosV1"]=a;})();
;(function(){if(typeof K["MPM03030SecadorGraosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03030SecadorGraosV1",true);
