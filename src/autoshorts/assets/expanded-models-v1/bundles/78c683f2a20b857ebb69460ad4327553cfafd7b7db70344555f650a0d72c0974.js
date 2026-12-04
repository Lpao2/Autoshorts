;(function(){if(Object.hasOwn(K,"MPM03031PulverizadorV1")||Object.hasOwn(window,"MPM03031PulverizadorV1"))throw Error("Expanded namespace occupied: "+"MPM03031PulverizadorV1");})();
/* Acervo 3D: MPM03031PulverizadorV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03031PulverizadorV1 && root.MPM03031PulverizadorV1 !== api) throw Error('namespace ocupado'); root.MPM03031PulverizadorV1 = api; }
})(globalThis, function () {
  'use strict';
  // Pulverizador de barras em corte (Colheita 3D): a calda sai do tanque, passa pelo filtro, ganha pressão na
  // bomba de pistões, o regulador divide entre a barra e o retorno, e os bicos abrem leques de gotas na lavoura.
  const partes = Object.freeze(['base', 'lavoura', 'tanque', 'agitador', 'filtro', 'bomba', 'cardan', 'regulador', 'barra', 'bicos', 'calda', 'indicador']);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bico_entupido']);
  const modos = Object.freeze(['demo']);
  const C = Object.freeze({ creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, vermelho: 0xc8553d, calda: 0x3f9e94, gota: 0x8fd3d0, planta: 0x6f9e55, planta2: 0x86b462, terra: 0x8d816b });
  const TAU = Math.PI * 2, NBICOS = 10, ENTUPIDO = 6;
  const limite = (x, a, b) => Math.min(b, Math.max(a, x));
  const numero = (x, d, a, b) => limite(Number.isFinite(x) ? x : d, a, b);
  const ciclo = x => ((x % 1) + 1) % 1;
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
    const ativo = o.ligado, entupido = ativo && o.falha === 'bico_entupido';
    const vel = ativo ? o.comando : 0;
    const pressao = ativo ? limite(.25 + .45 * vel + (entupido ? .22 : 0) + .03 * Math.sin(t * 6), 0, 1) : 0;
    return { t, ativo, entupido, vel, corre: t * vel, pressao, giro: t * vel * TAU * 1.6,
      nivel: ativo ? .25 + .6 * (1 - ciclo(t * vel / o.duracao)) : .85, modo: o.modo };
  }
  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03031PulverizadorV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => { const q = new T.Group(); q.name = id; g.add(q); return [id, q]; }));
    const mats = new Map(), geos = new Set();
    const vidro = Object.freeze({ transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide });
    const grupo = (pai, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); pai.add(q); return q; };
    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .66, metalness: .08, ...op }));
      const m = new T.Mesh(geo, mats.get(chave)); geos.add(geo);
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
    const tubo = (pai, cor, r, pts, op, seg = 40) => malha(pai, new T.TubeGeometry(curva(pts), seg, r, 8, false), cor, 0, 0, 0, op);
    function chassi(pai, w, d) {
      caixa(pai, C.petroleo, w, .16, d, 0, .08, 0);
      caixa(pai, C.salvia, w - .19, .055, d - .14, 0, .1875, 0);
      for (const x of [-w / 2 + .18, w / 2 - .18]) for (const z of [-d / 2 + .18, d / 2 - .18]) eixo(pai, C.metal, .062, .038, x, .232, z, 'y', .062, undefined, 8);
    }
    function medidor(pai, x, y, z, r = .24) {
      const q = grupo(pai, x, y, z);
      eixo(q, C.petroleo, r, .1, 0, 0, 0, 'z'); eixo(q, C.creme, r * .87, .035, 0, 0, .061, 'z');
      for (let i = 0; i < 7; i++) { const k = grupo(q, 0, 0, .083); k.rotation.z = (i - 3) * .62; caixa(k, i >= 5 ? C.vermelho : C.escuro, .021, .057, .017, 0, r * .69, 0); }
      const n = grupo(q, 0, 0, .103); caixa(n, C.vermelho, .025, r * .73, .026, 0, r * .33, 0); eixo(q, C.metal, .036, .031, 0, 0, .126, 'z');
      return v => { n.rotation.z = 1.8 - 3.6 * limite(v, 0, 1); };
    }

    chassi(p.base, 5.6, 2.6);
    // Lavoura: faixa de terra com plantas debaixo da barra.
    caixa(p.lavoura, C.terra, 5.3, .06, .8, 0, .245, .62);
    for (let i = 0; i < 26; i++) {
      const x = -2.5 + i * .2, h = .16 + .08 * ((i * 7) % 3);
      const q = grupo(p.lavoura, x, .28, .62 + ((i % 2) ? .14 : -.14));
      eixo(q, C.planta, .015, h, 0, h / 2, 0, 'y', .015, undefined, 6);
      for (let k = 0; k < 2; k++) { const f = caixa(q, k % 2 ? C.planta : C.planta2, .16, .02, .07, 0, h * (.6 + k * .3), 0); f.rotation.set(.3, k * 1.6 + i, .25); }
    }
    // Carreta: longarinas, roda de trás (a da frente foi cortada) e cabeçalho.
    caixa(p.base, C.petroleo, 3.0, .12, .16, .1, .95, -.45);
    caixa(p.base, C.petroleo, 3.0, .12, .16, .1, .95, .15);
    for (const x of [-1.2, 1.3]) caixa(p.base, C.petroleo, .14, .75, .14, x, .58, -.45);
    eixo(p.base, C.escuro, .42, .24, -.2, .48, -.92, 'z', .42, undefined, 24); eixo(p.base, C.metal, .22, .26, -.2, .48, -.92, 'z');
    eixo(p.base, C.metal, .05, .55, -.2, .48, -.66, 'z');

    // Tanque transparente com a calda (o nível baixa com o uso) e o agitador girando dentro.
    const TXc = -.3, TYc = 1.72, TR = .55, TL = 1.9;
    eixo(p.tanque, C.creme, TR, TL, TXc, TYc, -.15, 'x', TR, vidro, 32);
    for (const s of [-1, 1]) { const tampa = malha(p.tanque, new T.SphereGeometry(TR, 24, 12, 0, TAU, 0, Math.PI / 2), C.creme, TXc + s * TL / 2, TYc, -.15, vidro); tampa.rotation.z = -s * Math.PI / 2; tampa.scale.y = .35; }
    for (const x of [TXc - .7, TXc, TXc + .7]) { const a = malha(p.tanque, new T.TorusGeometry(TR + .01, .025, 6, 32), C.amarelo, x, TYc, -.15); a.rotation.y = Math.PI / 2; }
    eixo(p.tanque, C.petroleo, .14, .12, TXc + .4, TYc + TR + .03, -.15);
    for (const x of [TXc - .65, TXc + .65]) caixa(p.tanque, C.petroleo, .16, .5, .7, x, 1.22, -.15);
    const liquido = grupo(p.tanque, TXc, TYc - TR, -.15);
    const corpoCalda = caixa(liquido, C.calda, TL - .06, 1, TR * 1.7, 0, .5, 0, { transparent: true, opacity: .72, depthWrite: false });
    const agit = grupo(p.agitador, TXc, TYc - .25, -.15);
    eixo(agit, C.metal, .03, TL - .2, 0, 0, 0, 'x');
    for (const x of [-.6, 0, .6]) for (let i = 0; i < 3; i++) { const r = grupo(agit, x, 0, 0); r.rotation.x = i * TAU / 3; caixa(r, C.cobre, .06, .2, .04, 0, .12, 0); }
    // Visor de nível na lateral do tanque.
    caixa(p.indicador, C.creme, .08, .9, .05, TXc - 1.12, TYc, .2, vidro);
    const visor = caixa(p.indicador, C.calda, .05, .86, .06, TXc - 1.12, TYc - .43, .2);
    visor.geometry.translate(0, .43, 0);

    // Filtro, bomba de pistões e cardan.
    const filtro = grupo(p.filtro, .9, .98, .1);
    eixo(filtro, C.creme, .12, .4, 0, 0, 0, 'y', .12, vidro, 16); eixo(filtro, C.metal, .07, .32, 0, 0, 0, 'y', .07, undefined, 12);
    for (const y of [-.2, .2]) eixo(filtro, C.petroleo, .13, .05, 0, y, 0);
    const BX = 1.6, BY = .9;
    caixa(p.bomba, C.petroleo, .62, .3, .5, BX, BY - .2, -.1);
    const pistoes = [-.17, 0, .17].map((x, i) => {
      eixo(p.bomba, C.creme, .07, .34, BX + x, BY + .15, .1, 'y', .07, vidro, 14);
      const q = grupo(p.bomba, BX + x, BY, .1); eixo(q, C.metal, .055, .14, 0, 0, 0, 'y', .055, undefined, 12); eixo(q, C.escuro, .015, .2, 0, -.15, 0);
      return q;
    });
    eixo(p.bomba, C.salvia, .2, .1, BX + .38, BY - .2, -.1, 'x');
    barra(p.bomba, C.amarelo, .025, [BX - .3, BY + .33, .3], [BX + .3, BY + .33, .3]);
    const cardan = grupo(p.cardan, 2.35, BY - .2, -.1);
    const eixoCardan = eixo(cardan, C.metal, .05, .75, 0, 0, 0, 'x');
    for (const x of [-.36, .36]) { const cr = grupo(cardan, x, 0, 0); caixa(cr, C.amarelo, .08, .16, .04); caixa(cr, C.amarelo, .08, .04, .16); }
    eixo(cardan, C.amarelo, .1, .5, 0, 0, 0, 'x', .1, { transparent: true, opacity: .4 });

    // Regulador com manômetro e linha de retorno para o tanque.
    const RX = 1.6, RY = 1.45;
    caixa(p.regulador, C.cobre, .3, .22, .22, RX, RY, .1);
    eixo(p.regulador, C.vermelho, .09, .08, RX, RY + .17, .1);
    const ponteiro = medidor(p.indicador, RX + .02, RY + .5, .28, .24);
    caixa(p.indicador, C.petroleo, .06, .3, .06, RX + .02, RY + .2, .2);
    tubo(p.regulador, C.salvia, .045, [[TXc + .2, TYc - TR - .03, -.1], [.4, 1.05, .1], [.9, 1.2, .1]], undefined, 16);           // tanque → filtro
    tubo(p.regulador, C.salvia, .045, [[.9, .76, .1], [1.2, .7, .1], [BX - .2, BY - .02, .1]], undefined, 16);                      // filtro → bomba
    tubo(p.regulador, C.salvia, .045, [[BX, BY + .32, .1], [RX, RY - .12, .1]], undefined, 8);                                          // bomba → regulador
    tubo(p.regulador, C.salvia, .04, [[RX - .15, RY + .05, .05], [.9, 2.1, -.05], [TXc + .5, TYc + .45, -.1]], undefined, 20);        // retorno
    tubo(p.regulador, C.salvia, .045, [[RX + .15, RY, .1], [2.0, 1.3, .3], [2.2, 1.18, .38]], undefined, 16);                         // regulador → barra

    // Barra de pulverização com treliça e bicos.
    const BY0 = 1.18, BZ = .38, XB0 = -2.55, XB1 = 2.35;
    eixo(p.barra, C.salvia, .045, XB1 - XB0, (XB0 + XB1) / 2, BY0, BZ, 'x');
    barra(p.barra, C.petroleo, .03, [XB0, BY0 + .42, BZ - .05], [XB1, BY0 + .42, BZ - .05]);
    for (let i = 0; i <= 8; i++) { const x = XB0 + i * (XB1 - XB0) / 8; barra(p.barra, C.petroleo, .02, [x, BY0, BZ], [x, BY0 + .42, BZ - .05]); if (i < 8) barra(p.barra, C.petroleo, .02, [x, BY0, BZ], [x + (XB1 - XB0) / 8, BY0 + .42, BZ - .05]); }
    barra(p.barra, C.petroleo, .05, [-1.2, .95, .15], [-1.3, BY0 + .4, BZ - .05]);
    barra(p.barra, C.petroleo, .05, [1.3, .95, .15], [1.3, BY0 + .4, BZ - .05]);
    const xsBico = Array.from({ length: NBICOS }, (_, i) => XB0 + .2 + i * (XB1 - XB0 - .4) / (NBICOS - 1));
    xsBico.forEach((x, i) => { eixo(p.bicos, i === ENTUPIDO ? C.vermelho : C.amarelo, .04, .1, x, BY0 - .08, BZ, 'y', .025, undefined, 10); caixa(p.bicos, C.escuro, .06, .03, .03, x, BY0 - .14, BZ); });

    // Calda: bolinhas no circuito e leques de gotas saindo de cada bico.
    const gotaGeo = new T.SphereGeometry(.04, 8, 6), leque = new T.SphereGeometry(.028, 6, 5);
    const circuito = curva([[TXc + .2, TYc - TR - .03, -.1], [.4, 1.05, .1], [.9, 1.2, .1], [.9, .76, .1], [1.2, .7, .1], [BX - .2, BY - .02, .1], [BX, BY + .32, .1], [RX + .15, RY, .1], [2.0, 1.3, .3], [2.2, 1.18, .38], [XB1, BY0, BZ]]);
    const fluxo = Array.from({ length: 16 }, () => malha(p.calda, gotaGeo, C.calda, 0, 0, 0, { emissive: C.calda, emissiveIntensity: .35 }));
    const naBarra = Array.from({ length: 14 }, () => malha(p.calda, gotaGeo, C.calda, 0, 0, 0, { emissive: C.calda, emissiveIntensity: .35 }));
    const gotas = xsBico.map(() => Array.from({ length: 7 }, () => malha(p.calda, leque, C.gota, 0, 0, 0, { emissive: C.gota, emissiveIntensity: .45, transparent: true, opacity: .85 })));
    const pt = new T.Vector3();

    function animar(e) {
      // A calda ocupa a altura h do tanque redondo; a largura acompanha a corda do círculo no meio dessa altura.
      const h = Math.max(.04, e.nivel * TR * 1.9), corda = 2 * Math.sqrt(Math.max(0, TR * TR - (TR - h / 2) ** 2)) * .95;
      liquido.scale.set(1, h, Math.max(.05, corda / (TR * 1.7)));
      visor.scale.y = Math.max(.03, e.nivel);
      agit.rotation.x = e.giro * .6;
      pistoes.forEach((q, i) => { q.position.y = BY + .07 * Math.sin(e.giro * 1.5 + i * TAU / 3); });
      eixoCardan.rotation.x = e.giro * 2;
      fluxo.forEach((m, i) => { circuito.getPointAt(ciclo(i / fluxo.length + e.corre * .3), pt); m.position.copy(pt); m.visible = e.ativo; });
      naBarra.forEach((m, i) => { const u = ciclo(i / naBarra.length + e.corre * .4); m.position.set(XB1 - u * (XB1 - XB0), BY0, BZ); m.visible = e.ativo; });
      gotas.forEach((lista, b) => lista.forEach((m, k) => {
        const u = ciclo(k / lista.length + e.corre * 1.1 + b * .13), abre = (k / (lista.length - 1) - .5) * .9;
        m.position.set(xsBico[b] + abre * u * 1.05, BY0 - .16 - u * (BY0 - .55), BZ + .03 * Math.sin(k * 2.3 + b));
        m.visible = e.ativo && !(e.entupido && b === ENTUPIDO);
      }));
      ponteiro(e.pressao);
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
;(function(){const a=window["MPM03031PulverizadorV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03031PulverizadorV1"]=a;})();
;(function(){if(typeof K["MPM03031PulverizadorV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03031PulverizadorV1",true);
