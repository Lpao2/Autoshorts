;(function(){if(Object.hasOwn(K,"MPM03151MaquinaCosturaAntigaV1")||Object.hasOwn(window,"MPM03151MaquinaCosturaAntigaV1"))throw Error("Expanded namespace occupied: "+"MPM03151MaquinaCosturaAntigaV1");})();
/* Acervo 3D: MPM03151MaquinaCosturaAntigaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03151MaquinaCosturaAntigaV1 && root.MPM03151MaquinaCosturaAntigaV1 !== api) throw Error('namespace ocupado'); root.MPM03151MaquinaCosturaAntigaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "pedal", "volante", "agulha", "lancadeira", "transporte", "carretel", "indicador"]);
  const portas = Object.freeze([]);
  const efeitos = Object.freeze([]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'linha_rompida']);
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
    // O pedal continua a ser acionado após a ruptura da linha.
    const ciclo = falha && Number.isFinite(t) ? Math.max(0, t) * c.comando : tempo;
    return { operando: operando || falha, falha, tempo: ciclo, fase: volta(ciclo / 1.25 + .14),
      cadencia: operando || falha ? c.comando : 0 };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03151MaquinaCosturaAntigaV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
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

    bancada(4.65, 2.23);
    const tampo = 1.60;
    for (const x of [-1.63, 1.63]) {
      for (const z of [-.63, .63]) {
        barra(p.base, C.ferro, .16, .20, [x, .34, z], [x * .86, tampo, z * .86], metal);
        caixa(p.base, C.latao, .28, .08, .27, x, .405, z, metal);
      }
      for (const y of [.66, 1.33]) caixa(p.base, C.ferro, .19, .15, 1.17, x, y, 0, metal);
    }
    for (let j = -2; j <= 1; j++) caixa(p.base, j % 2 ? C.madeira : C.tabua, 4.33, .145, .366, 0, tampo, j * .373);
    caixa(p.base, C.tabua, .64, .145, .366, -1.84, tampo, .746);
    caixa(p.base, C.tabua, 2.82, .145, .366, .756, tampo, .746);
    caixa(p.base, C.madeira, 4.38, .085, 1.51, 0, 1.50, -.189);
    caixa(p.base, C.madeira, .64, .085, .38, -1.84, 1.50, .75);
    caixa(p.base, C.madeira, 2.82, .085, .38, .756, 1.50, .75);
    for (const x of [-1.61, 1.70]) {
      caixa(p.base, C.madeira, .62, .37, .65, x, 1.27, -.43);
      caixa(p.base, C.tabua, .55, .30, .075, x, 1.27, -.061);
      anel(p.base, C.latao, .087, .021, x, 1.28, .003);
    }

    // A curva externa do braço e a janela de corte usam a mesma seção.
    const silhueta = new T.Shape();
    silhueta.moveTo(-1.32, 2.37);
    silhueta.lineTo(-1.40, 2.79);
    silhueta.bezierCurveTo(-1.36, 3.08, -.93, 3.12, -.50, 3.07);
    silhueta.lineTo(.72, 3.02);
    silhueta.bezierCurveTo(1.23, 3.00, 1.38, 2.73, 1.34, 2.33);
    silhueta.lineTo(1.28, 1.73);
    silhueta.lineTo(.62, 1.73);
    silhueta.lineTo(.65, 2.38);
    silhueta.bezierCurveTo(.63, 2.57, .37, 2.60, .08, 2.59);
    silhueta.lineTo(-.90, 2.57);
    silhueta.lineTo(-.96, 2.37);
    silhueta.closePath();
    const ferragem = new T.ExtrudeGeometry(silhueta, { depth: .22, bevelEnabled: true,
      bevelSize: .055, bevelThickness: .035, bevelSegments: 2, curveSegments: 13 });
    malha(p.carcaca, ferragem, C.ferro, 0, 0, -.40, metal);
    const perimetro = silhueta.getPoints(13);
    const contorno = new T.CatmullRomCurve3(perimetro.slice(0, -1).map(v => new T.Vector3(v.x, v.y, -.15)), true);
    malha(p.carcaca, new T.TubeGeometry(contorno, 98, .031, 6, true), C.ouro, 0, 0, 0, metal);
    cil(p.carcaca, C.aco, .063, 2.21, -.02, 2.79, -.006, 'x');
    for (const x of [-.92, .16, .95]) cil(p.carcaca, C.latao, .12, .14, x, 2.79, -.006, 'x');
    caixa(p.carcaca, C.ferro, .70, .086, .58, .99, 1.72, -.05, metal);
    caixa(p.carcaca, C.latao, .043, .53, .064, 1.16, 2.12, .01, metal);
    for (const y of [1.86, 2.11, 2.37]) pino(p.carcaca, 1.16, y, .11);

    const pedal = grupo(p.pedal, -.16, .59, .28);
    for (let i = 0; i < 8; i++) caixa(pedal, C.ferro, .086, .07, .72, (i - 3.5) * .18, 0, 0, metal);
    for (const z of [-.31, .31]) caixa(pedal, C.latao, 1.47, .073, .092, 0, 0, z, metal);
    const rodaInferior = volante(p.pedal, 1.04, .91, .05, .44, C.ferro);
    const tirante = barra(p.pedal, C.latao, .058, .063, [.54, .57, .51], [1.17, 1.04, .13], metal);
    const rodaSuperior = volante(p.volante, 1.53, 2.65, .15, .48);
    const trajetoria = new T.CatmullRomCurve3([
      [1.54, 3.12, .14], [1.94, 2.79, .15], [1.59, 1.37, .145], [1.35, .64, .14],
      [.96, .485, .135], [.62, .94, .141], [.85, 1.62, .145], [1.07, 2.69, .143],
    ].map(V), true);
    malha(p.volante, new T.TubeGeometry(trajetoria, 48, .031, 7, true), C.grafite, 0, 0, 0);
    const emenda = cil(p.volante, C.tabua, .044, .07, 0, 0, 0, 'z', {});
    const indicador = medidor(.67, 2.27, .30, .205);

    const xA = -1.15, zA = .10;
    const barraAgulha = grupo(p.agulha, xA, 2.26, zA);
    cil(barraAgulha, C.aco, .048, .51, 0, .19, 0, 'y');
    cil(barraAgulha, C.latao, .092, .105, 0, -.046, 0, 'y');
    cil(barraAgulha, C.aco, .017, .36, 0, -.224, .02, 'y', metal, .004);
    const came = volante(p.agulha, xA, 2.78, .13, .154, C.cobre, 3);
    const articulacao = barra(p.agulha, C.latao, .043, .051, [xA, 2.69, .22], [xA, 2.26, .19], metal);
    cil(p.agulha, C.aco, .036, .58, xA + .20, 2.05, zA, 'y');
    caixa(p.agulha, C.aco, .22, .065, .23, xA + .11, 1.77, zA, metal);

    // Janela de demonstração no bordo do tampo, alinhada à agulha.
    p.lancadeira.position.z = .22;
    caixa(p.lancadeira, C.ferro, .79, .38, .14, -1.08, 1.385, .55, metal);
    const gancho = grupo(p.lancadeira, -1.08, 1.39, .665);
    anel(gancho, C.latao, .228, .038, 0, 0, 0, 'z', tau * .84);
    cil(gancho, C.cobre, .065, .12, .20, -.12, .016);
    cil(p.lancadeira, C.aco, .141, .102, -1.08, 1.39, .714);
    for (const z of [.675, .77]) anel(p.lancadeira, C.ouro, .135, .021, -1.08, 1.39, z);
    const lacada = anel(p.lancadeira, C.vermelho, .188, .014, -1.08, 1.39, .796);
    const ponte = caixa(p.lancadeira, C.ouro, .65, .07, .068, -1.08, 1.62, .72, metal);
    ponte.castShadow = false;

    caixa(p.transporte, C.aco, 1.62, .075, .74, -1.13, 1.704, .19, metal);
    const pano = grupo(p.transporte, -.08, 0, 0);
    caixa(pano, 0x88a69e, 1.33, .045, .51, -1.17, 1.756, .29);
    caixa(pano, 0xb7c7aa, 1.32, .013, .071, -1.17, 1.783, .50);
    const pontos = Array.from({ length: 7 }, (_, i) =>
      caixa(pano, C.vermelho, .077, .013, .024, -1.78 + i * .107, 1.786, .315));
    const dentes = grupo(p.transporte, -1.14, 1.729, .575);
    for (let i = 0; i < 5; i++) caixa(dentes, C.latao, .046, .06, .105, i * .073 - .146, 0, 0, metal);

    const carretel = grupo(p.carretel, -.31, 3.15, -.17);
    cil(carretel, C.vermelho, .138, .194, 0, .112, 0, 'y', {});
    for (const y of [.015, .209]) cil(carretel, C.madeira, .174, .046, 0, y, 0, 'y', {});
    pino(carretel, 0, .252, 0, 'y', .075);
    const linha = new T.CatmullRomCurve3([[-.31, 3.28, -.03], [-.59, 3.17, .08],
      [-.93, 2.94, .17], [-1.22, 2.53, .22], [-1.16, 2.13, .22]].map(V));
    const fio = malha(p.carretel, new T.TubeGeometry(linha, 26, .015, 6), C.vermelho, 0, 0, 0);

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles), a = e.fase * tau;
      const altura = 2.14 + .18 * Math.cos(a);
      pedal.rotation.x = .25 * Math.sin(a);
      rodaInferior.rotation.z = -a;
      rodaSuperior.rotation.z = -a;
      alinhar(tirante, [.54, .59 - .06 * Math.sin(a), .54],
        [1.04 + .14 * Math.cos(a), .91 - .14 * Math.sin(a), .14]);
      emenda.position.copy(trajetoria.getPointAt(volta(e.tempo / 1.4)));
      barraAgulha.position.y = altura;
      came.rotation.z = -a;
      alinhar(articulacao, [xA + .11 * Math.sin(a), 2.78 - .10 * Math.cos(a), .23], [xA, altura + .25, .18]);
      gancho.rotation.z = -a;
      lacada.scale.setScalar(.60 + .4 * (1 - Math.cos(a)) / 2);
      lacada.rotation.z = -a;
      lacada.visible = e.operando && !e.falha && e.fase > .40 && e.fase < .78;
      const avanco = limitar((e.fase - .76) / .22);
      pano.position.x = -.11 * avanco;
      dentes.position.x = -1.14 - .11 * avanco;
      dentes.position.y = 1.70 + .085 * Math.max(0, Math.sin(avanco * Math.PI));
      carretel.rotation.y = e.tempo * .47;
      pontos.forEach(m => { m.visible = !e.falha; });
      fio.visible = !e.falha;
      indicador(e.cadencia * (.72 + .13 * Math.sin(a)));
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
;(function(){const a=window["MPM03151MaquinaCosturaAntigaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03151MaquinaCosturaAntigaV1"]=a;})();
;(function(){if(typeof K["MPM03151MaquinaCosturaAntigaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03151MaquinaCosturaAntigaV1",true);
