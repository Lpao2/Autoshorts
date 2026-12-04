;(function(){if(Object.hasOwn(K,"MPM03077LeitorCartaoV1")||Object.hasOwn(window,"MPM03077LeitorCartaoV1"))throw Error("Expanded namespace occupied: "+"MPM03077LeitorCartaoV1");})();
/* Acervo 3D: MPM03077LeitorCartaoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03077LeitorCartaoV1 && root.MPM03077LeitorCartaoV1 !== api) throw Error('namespace ocupado'); root.MPM03077LeitorCartaoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "terminal", "entrada", "cartao", "roletes", "cabeca_magnetica", "contatos", "placa", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["entrada"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "contato_interrompido"]);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, f) => a + (b - a) * f;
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
    const fase = volta(tempo / 6 + .135);
    const defeito = ativo && c.falha === 'contato_interrompido';
    const entrada = entre(fase, .10, .43);
    const retorno = entre(fase, .66, .91);
    const percurso = entrada - retorno;
    const pressao = ativo && !defeito ? entre(fase, .43, .50) - entre(fase, .61, .67) : 0;
    const verso = (1 - entre(fase, .03, .13)) + entre(fase, .91, 1);
    return { ativo, tempo, fase, defeito, percurso, pressao, verso, tarja: ativo && fase > .16 && fase < .39 };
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
    g.name = nome || 'MPM03077LeitorCartaoV1';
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
    function bolinhas(q, cor, n, r) {
      const geo = new T.SphereGeometry(r, 8, 6);
      return Array.from({ length: n }, () => malha(q, geo, cor, 0, 0, 0, { emissive: cor, emissiveIntensity: .48 }));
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

    for (const z of [-.70, .63]) caixa(p.base, C.petroleo, 4.35, .18, .35, .12, .09, z);
    caixa(p.base, C.salvia, 4.21, .19, 1.55, .11, .256, -.02);
    caixa(p.base, C.petroleo, 3.92, 1.77, .115, .26, 1.16, -.73);
    for (const x of [-1.58, 2.14]) caixa(p.base, C.salvia, .17, 1.91, 1.44, x, 1.21, -.07);
    for (const x of [-1.57, 2.13]) caixa(p.base, C.amarelo, .062, 1.90, .068, x, 1.21, .68);
    caixa(p.base, C.amarelo, 3.72, .058, .071, .28, .375, .68);
    caixa(p.base, C.amarelo, 3.72, .055, .071, .28, 2.10, .68);
    for (const y of [.46, 1.02, 1.43, 2.01]) {
      parafuso(p.base, 2.13, y, .727);
      parafuso(p.base, -1.57, y, .727);
    }

    const painel = grupo(p.terminal, .38, 2.23, -.16);
    painel.rotation.x = -.53;
    caixa(painel, C.salvia, 3.59, .62, 1.19, 0, 0, 0);
    caixa(painel, C.petroleo, 1.67, .46, .15, -.80, .01, .60);
    caixa(painel, C.azul, 1.49, .332, .045, -.80, .01, .692, { emissive: C.azul, emissiveIntensity: .21 });
    caixa(painel, C.creme, .63, .056, .022, -.96, .067, .724);
    caixa(painel, C.branco, .35, .033, .022, -1.09, -.041, .725);
    caixa(painel, C.amarelo, .15, .13, .022, -.27, -.042, .728);
    caixa(painel, C.petroleo, 1.37, .49, .11, .81, 0, .60);
    for (let i = 0; i < 15; i++) {
      caixa(painel, i < 12 ? C.creme : [C.vermelho,C.amarelo,C.salvia][i - 12],
        .194, .082, .053, .36 + (i % 5) * .227, .13 - .13 * Math.floor(i / 5), .675);
    }

    // Uma fenda em cada extremidade do funil de alinhamento.
    for (const y of [1.13, 1.82]) {
      caixa(p.entrada, C.petroleo, .33, .18, .72, -1.62, y, .20);
      barra(p.entrada, C.amarelo, .069, .076, [-1.94, y, .56], [-1.43, y, .56]);
      barra(p.entrada, C.metal, .055, .080, [-1.76, y, .17], [-.38, y, .17]);
    }
    for (const y of [1.22, 1.72]) barra(p.entrada, C.salvia, .063, .09, [-1.62, y, -.13], [1.79, y, -.13]);

    const cartao = grupo(p.cartao);
    caixa(cartao, C.azul, 1.08, .61, .061, 0, 0, 0, {}, .018);
    caixa(cartao, C.creme, .33, .07, .013, -.30, -.17, .037);
    caixa(cartao, C.salvia, .135, .14, .014, .37, -.16, .038);
    caixa(cartao, C.petroleo, .90, .133, .017, 0, .153, -.039);
    caixa(cartao, C.creme, .49, .066, .014, -.18, -.10, -.039);
    caixa(cartao, C.cobre, .249, .211, .024, .276, .105, .041);
    for (const x of [.197,.276,.355]) {
      for (const y of [.036,.105,.174]) caixa(cartao, C.amarelo, .065, .051, .01, x, y, .057);
    }

    const rolos = [];
    for (const x of [-1.03, 1.42]) {
      for (const [y, sinal] of [[1.18, 1], [1.83, -1]]) {
        const r = roda(p.roletes, x, y, .25, .127, .51, C.salvia);
        for (const z of [-.13, 0, .13]) anel(r, C.escuro, .131, .015, 0, 0, z);
        rolos.push([r, sinal]);
      }
    }
    const m = grupo(p.cabeca_magnetica, -.31, 1.65, .14);
    caixa(m, C.salvia, .52, .31, .31, 0, .212, -.275);
    caixa(m, C.metal, .36, .24, .18, 0, .071, -.144, aco);
    caixa(m, C.metal, .31, .131, .227, 0, .012, .049, aco);
    caixa(m, C.escuro, .22, .091, .025, 0, .003, .154);
    caixa(m, C.metal, .071, .077, .023, .022, .003, .168, aco);
    caixa(m, C.salvia, .48, .112, .222, 0, .231, .030);
    caixa(m, C.amarelo, .37, .044, .121, 0, .253, .153);
    for (const x of [-.16,.16]) barra(m,C.cobre,.036,.042,[x,.214,.129],[x,.017,.113]);
    for (const x of [-.194,.194]) parafuso(m, x, .217, -.103);
    tubo(p.cabeca_magnetica, C.cobre, .027, curva([[-.53, 1.80, -.12], [-.70, 1.92, -.26], [-.77, .83, -.43]]));

    caixa(p.contatos, C.petroleo, .73, .21, .43, .79, 1.97, .25);
    for (const x of [.50,1.08]) {
      cil(p.contatos, C.metal, .043, .35, x, 1.77, .42, 'y');
      for (let i = 0; i < 4; i++) anel(p.contatos, C.cobre, .054, .012, x, 1.79 + .032 * i, .42, 'y');
    }
    const pente = grupo(p.contatos, .79, 1.67, .52);
    caixa(pente, C.salvia, .59, .134, .17, 0, .12, 0);
    for (const x of [-.079,0,.079]) {
      for (const [i,y] of [.127, .196, .265].entries()) {
        tubo(pente, C.amarelo, .0135, curva([[x, .11, .081 + i * .036], [x, .07 - i * .027, .089 + i * .029],
          [x, y - .226, -.13]]), 10);
      }
    }

    caixa(p.placa, C.salvia, 2.50, .55, .13, .19, .728, .02);
    caixa(p.placa, C.petroleo, .45, .31, .087, -.01, .746, .115);
    for (let i = 0; i < 8; i++) {
      for (const s of [-1, 1]) caixa(p.placa, C.metal, .028, .068, .035, -.185 + i * .049, .746 + s * .159, .139);
    }
    for (const x of [-.86, -.66, .69, .91]) {
      cil(p.placa, C.cobre, .065, .10, x, .739, .131);
      caixa(p.placa, C.amarelo, .112, .021, .029, x, .738, .189);
      barra(p.placa, C.amarelo, .021, .018, [x, .701, .095], [x + .11, .525, .095]);
    }
    caixa(p.indicador, C.petroleo, .47, .46, .16, 1.71, .685, .50);
    const leds = [C.azul, C.amarelo, C.vermelho].map((c, i) => luz(p.indicador, c, .043, 1.71, .813 - .122 * i, .591));
    const trilha = curva([[.82,.72,.145],[1.25,.73,.16],[1.45,.80,.30],[1.66,.80,.57]]);
    const pulsos = bolinhas(p.fluxo, C.amarelo, 5, .022);

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      cartao.position.set(mistura(-2.13, .514, e.percurso), 1.506, .345);
      cartao.rotation.y = Math.PI * e.verso;
      rolos.forEach(([r, sinal]) => { r.rotation.z = -sinal * e.percurso * 20; });
      pente.position.z = .56 - .088 * e.pressao;
      const canal = e.fase > .46 && e.fase < .67 ? (e.defeito ? 2 : 1) : e.tarja ? 0 : -1;
      leds.forEach((v, i) => { v.material.emissiveIntensity = e.ativo && i === canal ? .62 : .025; });
      pulsos.forEach((v, i) => {
        v.position.copy(trilha.getPointAt(volta(e.tempo * .92 + i / 5)));
        v.visible = e.ativo && (canal === 0 || canal === 1);
      });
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
;(function(){const a=window["MPM03077LeitorCartaoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03077LeitorCartaoV1"]=a;})();
;(function(){if(typeof K["MPM03077LeitorCartaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03077LeitorCartaoV1",true);
