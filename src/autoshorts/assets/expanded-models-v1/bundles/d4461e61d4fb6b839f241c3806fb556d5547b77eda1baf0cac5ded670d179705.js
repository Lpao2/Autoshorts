;(function(){if(Object.hasOwn(K,"MPM03069PeriscopioV1")||Object.hasOwn(window,"MPM03069PeriscopioV1"))throw Error("Expanded namespace occupied: "+"MPM03069PeriscopioV1");})();
/* Acervo 3D: MPM03069PeriscopioV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03069PeriscopioV1 && root.MPM03069PeriscopioV1 !== api) throw Error('namespace ocupado'); root.MPM03069PeriscopioV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","tubo","janela","espelho_superior","espelho_inferior","ocular","obturador","alvo","indicador","fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["janela","ocular"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'janela_tapada']);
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
    const livre = ativo && c.falha === 'nenhuma';
    return { ativo, livre, tempo, visor: .07 * Math.sin(tempo * 2.5), alvo: .45 * Math.sin(tempo * 1.9) };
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
    g.name = nome || 'MPM03069PeriscopioV1';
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

    const alta = 2.96, baixa = 1.03;
    base(3.88, 2.02);
    caixa(p.tubo, petroleo, .80, .20, .86, 0, .29, -.14);
    caixa(p.tubo, salvia, .58, 3.04, .14, 0, 1.89, -.52);
    for (const x of [-.38, .38]) {
      caixa(p.tubo, petroleo, .13, 1.49, .78, x, 1.995, -.18);
      caixa(p.tubo, dourado, .058, 1.49, .05, x, 1.995, .232);
      for (const y of [1.34, 1.64, 1.95, 2.25, 2.58]) parafuso(p.tubo, x, y, .263, 'z', .027);
    }
    for (const y of [1.36, 2.02, 2.64]) {
      caixa(p.tubo, salvia, .82, .085, .15, 0, y, -.40);
      caixa(p.tubo, salvia, .12, .086, .8, -.38, y, -.15);
      caixa(p.tubo, salvia, .12, .086, .8, .38, y, -.15);
    }
    for (const [x, y] of [[-.71, alta], [.67, baixa]]) {
      for (const d of [-.34, .34]) caixa(p.tubo, salvia, 1.39, .10, .79, x / 2, y + d, -.16);
      caixa(p.tubo, petroleo, 1.37, .63, .10, x / 2, y, -.54);
      for (const d of [-.34, .34]) caixa(p.tubo, dourado, 1.38, .035, .049, x / 2, y + d, .242);
    }

    const profundidade = .115;
    function espelho(q, y, lado) {
      const suporte = grupo(q, 0, y, profundidade);
      suporte.rotation.z = -Math.PI / 4;
      caixa(suporte, cobre, .76, .056, .64, 0, 0, -.08);
      caixa(suporte, 0xb8d8dd, .682, .023, .546, 0, lado * .039, -.074, { roughness: .36, metalness: .34 });
      caixa(suporte, branco, .615, .019, .032, 0, lado * .045, .19, aco);
      caixa(suporte, dourado, .748, .046, .037, 0, 0, .243);
      for (const x of [-.335, .335]) {
        caixa(suporte, salvia, .079, .12, .636, x, 0, -.069);
        parafuso(suporte, x, 0, .265, 'z', .031);
      }
    }
    espelho(p.espelho_superior, alta, -1);
    espelho(p.espelho_inferior, baixa, 1);

    for (const x of [-.963, -.90]) anel(p.janela, x < -.94 ? dourado : salvia, .279, .036, x, alta, profundidade, 'x');
    cil(p.janela, 0x90bac9, .26, .036, -.94, alta, profundidade, 'x', .26, 36, vidro);
    for (const y of [alta - .29, alta + .29]) barra(p.janela, metal, .06, .07, [-.97, y, .15], [-.36, y, .19]);

    const gaveta = grupo(p.obturador, -.76, alta + .21, profundidade);
    caixa(gaveta, cobre, .056, .52, .53, 0, 0, 0);
    caixa(gaveta, dourado, .073, .067, .57, 0, -.258, 0);
    for (const z of [-.21, .22]) caixa(p.obturador, petroleo, .084, .49, .049, -.76, alta + .14, profundidade + z);
    parafuso(gaveta, 0, .11, .292);

    for (const x of [.81, .95]) anel(p.ocular, salvia, .235, .039, x, baixa, profundidade, 'x');
    const portaOcular = grupo(p.ocular, 1.0, baixa, profundidade);
    torno(portaOcular, petroleo, [[.155, -.28], [.212, -.28], [.219, -.14], [.26, -.08], [.26, .02], [.174, .02]], 0, 0, 0, 'x', aco);
    cil(portaOcular, 0x88b4c4, .173, .039, .023, 0, 0, 'x', .173, 32, vidro);
    anel(portaOcular, dourado, .223, .027, .023, 0, 0, 'x');
    const botao = grupo(p.ocular, .73, 1.075, .385);
    cil(botao, cobre, .105, .097, 0, 0, 0, 'z');
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10;
      cil(botao, cobre, .019, .091, .10 * Math.cos(a), .10 * Math.sin(a), 0, 'z', .019, 8);
    }
    caixa(botao, dourado, .023, .13, .032, 0, 0, .06);

    barra(p.alvo, petroleo, .072, .090, [-1.62, .20, -.15], [-1.62, alta - .05, -.15]);
    caixa(p.alvo, salvia, .48, .10, .63, -1.62, .255, -.12);
    const placa = grupo(p.alvo, -1.62, alta, profundidade);
    caixa(placa, petroleo, .49, .56, .088, 0, 0, 0);
    caixa(placa, claro, .405, .48, .027, 0, 0, .054);
    for (const [y, w, cor] of [[.13, .24, azul], [0, .32, dourado], [-.13, .24, salvia]]) {
      caixa(placa, cor, w, .061, .032, 0, y, .075);
    }
    const agulha = medidor(1.21, .53, .64, .19);
    caixa(p.indicador, salvia, .41, .28, .16, 1.21, .355, .56);

    const raios = [-.107, 0, .107].map((d, i) => {
      const cor = [0x9cdbe2, 0xf5cb83, 0x8fcdbe][i];
      const z = profundidade + .015;
      const entrada = V([-1.40, alta + d, z]);
      return {
        entrada, d, z,
        linhas: segmentos(p.fluxo, 3, .016, cor, luz(cor, .75)),
        pulsos: pontos(p.fluxo, 5, .029, cor, luz(cor, .9)),
      };
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      placa.rotation.y = .32 + e.alvo;
      gaveta.position.y = alta + (e.ativo && !e.livre ? 0 : .512);
      portaOcular.position.x = 1.03 + e.visor;
      botao.rotation.z = -8 * e.visor;
      agulha.rotation.z = 2.05 - (e.livre ? 3.6 * Math.cos(e.alvo) : 0);
      raios.forEach((r, i) => {
        const { d, z } = r;
        // Planos paralelos a 45 graus. A coordenada lateral se conserva entre as reflexões.
        const interno = -.05 - d;
        const espelhoDeCima = V([interno, alta + d, z]);
        const espelhoDeBaixo = V([interno, baixa + .10 + d, z]);
        const fim = V([1.52 + e.visor, baixa + .10 + d, z]);
        const bloqueio = V([-.795, alta + d, z]);
        const nos = e.livre ? [r.entrada, espelhoDeCima, espelhoDeBaixo, fim] : [r.entrada, bloqueio, bloqueio, bloqueio];
        raio(r.linhas, r.pulsos, nos, e.tempo * .93 + i * .09, e.ativo);
        if (!e.livre) r.linhas.slice(1).forEach(m => { m.visible = false; });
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
;(function(){const a=window["MPM03069PeriscopioV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03069PeriscopioV1"]=a;})();
;(function(){if(typeof K["MPM03069PeriscopioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03069PeriscopioV1",true);
