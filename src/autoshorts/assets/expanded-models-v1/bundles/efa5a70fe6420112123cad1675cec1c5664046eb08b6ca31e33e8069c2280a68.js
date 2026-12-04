;(function(){if(Object.hasOwn(K,"MPM03076CaixaEletronicoCorteV1")||Object.hasOwn(window,"MPM03076CaixaEletronicoCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03076CaixaEletronicoCorteV1");})();
/* Acervo 3D: MPM03076CaixaEletronicoCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03076CaixaEletronicoCorteV1 && root.MPM03076CaixaEletronicoCorteV1 !== api) throw Error('namespace ocupado'); root.MPM03076CaixaEletronicoCorteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "console", "cassetes", "empurrador", "separador", "correias", "desvio", "boca", "cedula", "indicador"]);
  const efeitos = Object.freeze([]);
  const portas = Object.freeze(["cassetes", "boca"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "folha_retida"]);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  function entre(n, a, b) {
    const f = limite((n - a) / (b - a));
    return f * f * (3 - 2 * f);
  }

  const C = {
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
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
    const fase = volta(tempo / 5.6 + .09);
    const presa = ativo && c.falha === 'folha_retida';
    const ciclo = presa ? .48 : fase;
    const giro = (presa ? .85 : tempo * 1.7) * TAU;
    const entrega = ativo && !presa ? entre(fase, .53, .68) - entre(fase, .89, .99) : 0;
    const apoio = ativo ? entre(ciclo, .10, .25) - entre(ciclo, .36, .52) : 0;
    return { ativo, tempo, fase, ciclo, presa, giro, entrega, apoio };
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
    g.name = nome || 'MPM03076CaixaEletronicoCorteV1';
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
    const aco = { roughness: .48, metalness: .25 };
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
    function cil(q, cor, r, h, x, y, z, eixo = 'z', n = 20, op = aco, fundo = r) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', op = aco, arco = TAU) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, 24, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .033) {
      return cil(q, C.metal, r, .035, x, y, z, eixo, 6);
    }
    function barra(q, cor, w, d, a, b, op) {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b);
      const v = vb.clone().sub(va);
      const c = va.lerp(vb, .5);
      const m = caixa(q, cor, w, v.length(), d, c.x, c.y, c.z, op);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(a => new T.Vector3(...a)));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 7, false), cor, 0, 0, 0, op);
    }
    function luz(q, cor, r, x, y, z, eixo = 'z') {
      const acesa = { roughness: .51, emissive: cor, emissiveIntensity: 0 };
      const m = cil(q, cor, r, .032, x, y, z, eixo, 18, acesa);
      return m;
    }
    function roda(q, x, y, z, r, largura, cor = C.petroleo) {
      const v = grupo(q, x, y, z);
      cil(v, cor, r, largura, 0, 0, 0);
      for (const f of [-1, 1]) {
        cil(v, C.metal, r * 1.04, .044, 0, 0, f * largura / 2);
        anel(v, C.petroleo, r * .81, .018, 0, 0, f * (largura / 2 + .025));
      }
      cil(v, C.cobre, r * .35, .075, 0, 0, largura / 2 + .048);
      caixa(v, C.amarelo, r * .42, .028, .025, r * .61, 0, largura / 2 + .045);
      return v;
    }

    // Painel do usuário à esquerda e lateral técnica aberta à direita.
    for (const z of [-.69, .62]) caixa(p.base, C.petroleo, 3.42, .18, .43, 0, .09, z);
    caixa(p.base, C.salvia, 3.22, .17, 1.52, 0, .26, -.06);
    caixa(p.base, C.petroleo, .22, 2.98, 1.40, -1.56, 1.81, -.13);
    caixa(p.base, C.salvia, 3.11, 2.93, .14, 0, 1.83, -.77);
    caixa(p.base, C.petroleo, 3.24, .17, 1.50, 0, 3.37, -.10);
    for (const y of [.42, 1.27, 2.77, 3.28]) parafuso(p.base, 1.56, y, .55);

    caixa(p.console, C.creme, 1.41, 2.91, .20, -.83, 1.82, .57);
    caixa(p.console, C.salvia, 1.34, .53, .22, -.83, 3.02, .63);
    const monitor = grupo(p.console, -.83, 2.70, .73);
    monitor.rotation.x = -.13;
    caixa(monitor, C.petroleo, 1.20, .70, .17, 0, 0, 0);
    const tela = caixa(monitor, C.azul, 1.04, .55, .045, 0, 0, .101, { emissive: C.azul, emissiveIntensity: .12 });
    caixa(monitor, C.creme, .44, .063, .02, -.20, .11, .129);
    caixa(monitor, C.creme, .27, .04, .02, -.285, -.052, .129);
    caixa(monitor, C.amarelo, .17, .12, .02, .31, -.10, .129);
    const teclado = grupo(p.console, -.94, 2.09, .81);
    teclado.rotation.x = -1.05;
    caixa(teclado, C.petroleo, .72, .41, .20, 0, 0, 0);
    for (let i = 0; i < 12; i++) {
      caixa(teclado, i < 9 ? C.metal : [C.vermelho, C.amarelo, C.salvia][i - 9],
        .155, .065, .035, (i % 3 - 1) * .187, (.14 - Math.floor(i / 3) * .092), .117);
    }
    caixa(p.console, C.petroleo, .35, .18, .17, -.26, 2.11, .70);
    caixa(p.console, C.escuro, .25, .035, .025, -.26, 2.11, .797);
    for (const y of [.55, .66, .77, .88]) caixa(p.console, C.salvia, .81, .027, .023, -.84, y, .68);
    caixa(p.console, C.salvia, .065, .40, .035, -1.29, 1.03, .69);

    // Casco cortado com nervuras traseiras e arestas amarelas no plano frontal.
    caixa(p.base, C.petroleo, .17, 2.90, .21, 1.55, 1.82, -.59);
    for (const x of [-.10, 1.55]) caixa(p.base, C.amarelo, .053, 2.86, .059, x, 1.82, .595);
    for (const y of [.39, 3.25]) caixa(p.base, C.amarelo, 1.67, .057, .059, .72, y, .595);
    for (const y of [.60, 1.11, 1.62, 2.13, 2.64, 3.14]) {
      caixa(p.base, C.petroleo, 1.55, .045, .065, .71, y, -.676);
    }

    // Dois cassetes fechados e um cassete superior seccionado.
    for (const y of [.57, .86]) {
      caixa(p.cassetes, C.petroleo, 1.22, .23, 1.08, .66, y, -.10);
      caixa(p.cassetes, C.salvia, 1.20, .18, .07, .66, y, .472);
      caixa(p.cassetes, C.amarelo, .24, .049, .045, .66, y, .534);
      for (const x of [.19, 1.13]) parafuso(p.cassetes, x, y, .518);
    }
    caixa(p.cassetes, C.salvia, 1.33, .081, 1.11, .66, 1.025, -.09);
    for (const x of [.013, 1.31]) caixa(p.cassetes, C.amarelo, .065, .32, 1.08, x, 1.18, -.09);
    caixa(p.cassetes, C.salvia, 1.25, .32, .105, .66, 1.18, -.62);
    const prensa = grupo(p.empurrador, 0, 1.09, 0);
    caixa(prensa, C.metal, 1.12, .056, .92, .65, 0, -.09, aco);
    for (let i = 0; i < 9; i++) {
      caixa(prensa, i % 2 ? C.creme : C.branco, 1.02, .018, .75, .69 + .012 * Math.sin(i), .036 + i * .020, -.10);
    }
    for (const x of [.21, 1.14]) {
      cil(p.empurrador, C.cobre, .047, .21, x, 1.06, .34, 'y');
      for (let i = 0; i < 4; i++) anel(p.empurrador, C.metal, .067, .012, x, .99 + .047 * i, .34, 'y');
    }

    const coleta = roda(p.separador, 1.03, 1.40, -.04, .155, .92, C.salvia);
    const retencao = roda(p.separador, 1.35, 1.40, -.04, .121, .76);
    for (const z of [-.38, -.12, .15, .35]) anel(coleta, C.escuro, .156, .018, 0, 0, z);
    const polias = [roda(p.correias, 1.19, 1.68, .025, .136, .91), roda(p.correias, 1.19, 2.72, .025, .136, .91)];
    for (const z of [-.30, .29]) {
      const percurso = curva([[1.02, 1.68, z], [1.02, 2.71, z], [1.19, 2.87, z], [1.36, 2.71, z],
        [1.36, 1.68, z], [1.19, 1.52, z], [1.02, 1.68, z]]);
      tubo(p.correias, C.escuro, .032, percurso, 36);
    }
    const marcas = Array.from({ length: 12 }, () => caixa(p.correias, C.salvia, .063, .047, .093, 0, 0, 0));
    for (const z of [-.40, .36]) {
      tubo(p.desvio, C.metal, .041, curva([[1.21, 2.63, z], [1.02, 2.90, z], [.66, 2.90, z], [.43, 2.76, z]]));
    }
    for (const y of [2.26, 2.49]) barra(p.correias, C.metal, .041, .062, [.98, y, -.52], [.98, y, .46]);
    const aleta = grupo(p.desvio, .66, 2.84, .04);
    caixa(aleta, C.cobre, .30, .078, .83, -.14, 0, 0);
    cil(aleta, C.azul, .075, .87, 0, 0, 0);
    parafuso(aleta, 0, 0, .465);

    caixa(p.boca, C.petroleo, .88, .28, .24, .38, 2.69, .60);
    caixa(p.boca, C.escuro, .69, .14, .028, .38, 2.68, .73);
    caixa(p.boca, C.amarelo, .87, .071, .30, .38, 2.59, .70);
    caixa(p.boca, C.salvia, .78, .060, .42, .38, 2.58, .87);
    const obturador = caixa(p.boca, C.metal, .66, .115, .035, .38, 2.68, .759);
    for (const x of [.01, .75]) parafuso(p.boca, x, 2.74, .742);

    const folha = grupo(p.cedula);
    caixa(folha, C.creme, .45, .025, .63, 0, 0, 0);
    caixa(folha, C.salvia, .063, .009, .55, -.14, .016, 0);
    caixa(folha, C.salvia, .077, .009, .21, .14, .016, -.12);
    const marca = cil(folha, C.azul, .081, .009, .024, .017, .087, 'y', 12);
    marca.scale.z = 1.26;
    const trajeto = curva([[.78, 1.264, -.06], [1.20, 1.46, -.055], [1.22, 1.96, -.038],
      [1.22, 2.59, -.02], [.99, 2.88, .014], [.52, 2.81, .08], [.38, 2.69, .49], [.38, 2.68, .88]]);

    caixa(p.indicador, C.petroleo, .52, .14, .089, .48, 3.115, .546);
    const leds = [C.salvia, C.amarelo, C.vermelho].map((cor, i) => luz(p.indicador, cor, .041, .31 + i * .172, 3.115, .605));
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      prensa.position.y = 1.09 + .028 * e.apoio;
      coleta.rotation.z = -e.giro;
      retencao.rotation.z = e.giro * .54;
      polias.forEach(q => { q.rotation.z = -e.giro; });
      marcas.forEach((m, i) => {
        m.position.set(i < 6 ? 1.016 : 1.366, 1.69 + volta(i / 6 + (i < 6 ? -1 : 1) * e.giro / (TAU * 3)) * 1.01, .33);
      });
      aleta.rotation.z = -.10 + .39 * e.entrega;
      obturador.position.y = 2.68 + .115 * e.entrega;
      const u = limite((e.ciclo - .12) / .69);
      folha.position.copy(trajeto.getPointAt(u));
      folha.position.z += .104 * (entre(u,.08,.28) - entre(u,.62,.84));
      const tangent = trajeto.getTangentAt(u);
      folha.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), tangent);
      folha.rotateX(.49 * (entre(u,.11,.31) - entre(u,.65,.88)));
      folha.visible = e.ativo && e.ciclo < .94;
      tela.material.emissiveIntensity = e.ativo ? .17 + .26 * e.entrega : .02;
      const faseLed = e.presa ? 2 : e.entrega > .5 ? 0 : 1;
      leds.forEach((m, i) => { m.material.emissiveIntensity = e.ativo && faseLed === i ? .60 : .015; });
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
;(function(){const a=window["MPM03076CaixaEletronicoCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03076CaixaEletronicoCorteV1"]=a;})();
;(function(){if(typeof K["MPM03076CaixaEletronicoCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03076CaixaEletronicoCorteV1",true);
