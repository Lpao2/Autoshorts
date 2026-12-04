;(function(){if(Object.hasOwn(K,"MPM03012GeradorV1")||Object.hasOwn(window,"MPM03012GeradorV1"))throw Error("Expanded namespace occupied: "+"MPM03012GeradorV1");})();
/* Acervo 3D: MPM03012GeradorV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03012GeradorV1 && root.MPM03012GeradorV1 !== api) throw Error('namespace ocupado'); root.MPM03012GeradorV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'carcaca', 'estator', 'bobinas', 'rotor', 'imas', 'eixo', 'turbina', 'cabos', 'lampada', 'corrente', 'excitatriz']);
  const defaults = Object.freeze({ rpm: 30, carga: 1, ligado: true, duracao: 120, falha: 'nenhuma' });
  const falhas = Object.freeze(['nenhuma', 'curto_bobina']);
  const limite = (x, min, max) => Math.max(min, Math.min(max, x));
  const numero = (x, padrao, min, max) => limite(Number.isFinite(x) ? x : padrao, min, max);
  const fase = x => ((x % 1) + 1) % 1;
  function normalizar(c = {}) {
    return { ligado: c.ligado ?? defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : 'nenhuma',
      rpm: numero(c.rpm, defaults.rpm, 0, 100), carga: numero(c.carga, 1, 0, 1) };
  }
  function calcularEstado(tipo, t, controles) {
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const o = normalizar(controles);
    const giro = o.ligado ? o.rpm * Math.PI * t / 30 : 0;
    const curto = o.ligado && o.falha === 'curto_bobina' && t >= 1;
    const potencial = o.ligado ? limite(o.rpm / 30, 0, 1) * limite(t / 1.5, 0, 1) : 0;
    return { giro, curto, potencial, potencia: curto ? 0 : potencial * o.carga,
      corrente: o.ligado ? .42 * o.rpm / 30 : 0 };
  }
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, norte: 0xc8553d, sul: 0x64add1, escuro: 0x2f3d3b, luz: 0xffe08a };

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03012GeradorV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = Object.create(null);
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = new Map(), geos = new Set();
    const mat = (cor, opcoes = {}) => {
      const chave = JSON.stringify([cor, opcoes]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({
        color: cor, roughness: .55, metalness: .12, side: T.DoubleSide, ...opcoes
      }));
      return mats.get(chave);
    };
    const mesh = (pai, geo, cor, opcoes) => {
      geos.add(geo);
      const m = new T.Mesh(geo, mat(cor, opcoes));
      m.castShadow = !m.material.transparent; m.receiveShadow = true;
      pai.add(m); return m;
    };
    const V = (...v) => new T.Vector3(...v);
    for (const grupo of Object.values(grupos)) grupo.position.z = -.2;
    const Y = 1.5; // eixo ao longo de x

    // Base com dois mancais.
    mesh(grupos.base, new T.BoxGeometry(5, .16, 2), C.petroleo).position.set(.2, .08, 0);
    for (const x of [-1.5, 1.5]) {
      mesh(grupos.base, new T.BoxGeometry(.4, Y - .2, .5), C.salvia).position.set(x, (Y - .2) / 2 + .16, 0);
      const anel = mesh(grupos.base, new T.TorusGeometry(.16, .06, 8, 20), C.metal); anel.rotation.y = Math.PI / 2; anel.position.set(x, Y, 0);
    }

    // Carcaça em corte: metade de baixo, com aletas de resfriamento e borda amarela no corte.
    const casca = mesh(grupos.carcaca, new T.CylinderGeometry(1.15, 1.15, 2.2, 40, 1, true, Math.PI, Math.PI), C.creme);
    casca.rotation.z = Math.PI / 2; casca.position.set(0, Y, 0);
    for (let i = 0; i < 6; i++) {
      const aleta = mesh(grupos.carcaca, new T.TorusGeometry(1.2, .04, 6, 40, Math.PI), C.salvia);
      aleta.rotation.set(0, Math.PI / 2, Math.PI); aleta.position.set(-.9 + i * .36, Y, 0);
    }
    for (const x of [-1.1, 1.1]) {
      const borda = mesh(grupos.carcaca, new T.TorusGeometry(1.15, .05, 6, 40, Math.PI), C.amarelo);
      borda.rotation.set(0, Math.PI / 2, Math.PI); borda.position.set(x, Y, 0);
    }

    // Estator em corte: meio anel de ferro com bobinas de cobre voltadas para dentro.
    const anelEst = mesh(grupos.estator, new T.CylinderGeometry(1.02, 1.02, 1.7, 36, 1, true, Math.PI, Math.PI), C.metal, { metalness: .3 });
    anelEst.rotation.z = Math.PI / 2; anelEst.position.set(0, Y, 0);
    const bobinas = [];
    for (let i = 0; i < 7; i++) {  // só na metade de baixo: a de cima está em corte
      const a = Math.PI / 2 + (i + .5) * Math.PI / 7, b = new T.Group(); b.position.set(0, Y, 0); b.rotation.x = a; grupos.bobinas.add(b);
      const nucleo = mesh(b, new T.BoxGeometry(1.4, .2, .22), C.petroleo); nucleo.position.y = .86;
      const fio = mesh(b, new T.BoxGeometry(1.5, .14, .3), C.cobre, { emissive: C.amarelo, emissiveIntensity: 0 }); fio.position.y = .78;
      bobinas.push(fio);
    }

    // Eixo e rotor com quatro ímãs alternados (norte vermelho, sul azul).
    const eixo = mesh(grupos.eixo, new T.CylinderGeometry(.11, .11, 4.6, 16), C.metal, { metalness: .35 });
    eixo.rotation.z = Math.PI / 2; eixo.position.set(-.3, Y, 0);
    const rotor = new T.Group(); rotor.position.set(0, Y, 0); grupos.rotor.add(rotor);
    const tambor = mesh(rotor, new T.CylinderGeometry(.42, .42, 1.5, 24), C.escuro); tambor.rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2, polo = new T.Group(); polo.rotation.x = a; grupos.imas.add(polo); 
      const ima = mesh(polo, new T.BoxGeometry(1.4, .2, .42), i % 2 ? C.sul : C.norte); ima.position.y = .5;
    }

    // Turbina na ponta esquerda: rodinha de pás que recebe o jato.
    const turbina = new T.Group(); turbina.position.set(-2.3, Y, 0); grupos.turbina.add(turbina);
    mesh(turbina, new T.CylinderGeometry(.18, .18, .2, 16), C.escuro).rotation.z = Math.PI / 2;
    for (let i = 0; i < 10; i++) {
      const pa = new T.Group(); pa.rotation.x = (i / 10) * Math.PI * 2; turbina.add(pa);
      const lam = mesh(pa, new T.BoxGeometry(.12, .5, .16), C.salvia); lam.position.y = .38; lam.rotation.y = .6;
    }

    // Caixa de ligação, cabos e lâmpada que acende com a corrente.
    mesh(grupos.cabos, new T.BoxGeometry(.5, .35, .5), C.salvia).position.set(.4, Y - 1.05, .95);
    const caminho = new T.CatmullRomCurve3([V(.4, Y - 1.05, 1.2), V(.9, .3, 1.39), V(2.3, .3, 1.39), V(2.6, .35, 1.2), V(2.6, 1.35, 1.2)]);
    mesh(grupos.cabos, new T.TubeGeometry(caminho, 40, .045, 8, false), C.escuro);
    mesh(grupos.lampada, new T.CylinderGeometry(.14, .18, .5, 16), C.metal).position.set(2.6, 1.6, 1.2);
    mesh(grupos.lampada, new T.CylinderGeometry(.055, .075, 1.18, 12), C.metal).position.set(2.6, .76, 1.2);
    mesh(grupos.lampada, new T.CylinderGeometry(.18, .21, .14, 16), C.petroleo).position.set(2.6, .23, 1.2);
    const bulbo = mesh(grupos.lampada, new T.SphereGeometry(.26, 20, 16), C.luz, { emissive: C.luz, emissiveIntensity: 0, transparent: true, opacity: .9 });
    bulbo.position.set(2.6, 2.05, 1.2);
    const luz = new T.PointLight(C.luz, 0, 4); luz.position.copy(bulbo.position); grupos.lampada.add(luz);

    const excitatriz = new T.Group(); excitatriz.position.set(1.83, Y, 0); grupos.excitatriz.add(excitatriz);
    const estatorExc = mesh(grupos.excitatriz, new T.TorusGeometry(.47, .07, 8, 28, Math.PI * 1.55), C.amarelo);
    estatorExc.rotation.set(0, Math.PI / 2, Math.PI); estatorExc.position.copy(excitatriz.position);
    mesh(excitatriz, new T.CylinderGeometry(.22, .22, .28, 20), C.metal).rotation.z = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const polo = mesh(excitatriz, new T.BoxGeometry(.28, .15, .15), C.cobre);
      polo.position.set(0, .28 * Math.cos(a), .28 * Math.sin(a)); polo.rotation.x = a;
    }
    mesh(grupos.excitatriz, new T.BoxGeometry(.46, .94, .44), C.salvia).position.set(1.84, .62, 0);
    const quente = mat(0xc47943, { emissive: 0xc47943, emissiveIntensity: .8 });
    const normal = bobinas[0].material;
    const bola = new T.SphereGeometry(.05, 8, 6);
    const eletrons = Array.from({ length: 16 }, (_, i) => ({ m: mesh(grupos.corrente, bola, C.amarelo, { emissive: C.amarelo, emissiveIntensity: .8 }), k: i / 16 }));
    const ponto = new T.Vector3();

    function atualizar(t, controles = {}) {
      const e = calcularEstado(tipo, t, controles);
      rotor.rotation.x = e.giro; turbina.rotation.x = e.giro; eixo.rotation.x = e.giro;
      excitatriz.rotation.x = e.giro;
      grupos.imas.position.y = Y;
      grupos.imas.rotation.x = e.giro;
      bobinas[3].material = e.curto ? quente : normal;
      normal.emissiveIntensity = e.potencia * (.25 + .17 * Math.sin(e.giro * 2));
      quente.emissiveIntensity = e.curto ? .65 + .30 * Math.sin(t * 10) : 0;
      bulbo.material.emissiveIntensity = 1.6 * e.potencia;
      luz.intensity = 3 * e.potencia;
      for (const {m,k} of eletrons) {
        m.visible = e.potencia > .05;
        caminho.getPoint(fase(k + t * e.corrente), ponto); m.position.copy(ponto);
      }
      return e;
    }
    const pontos = Object.freeze({ centro: [0, 1.5, -.2], turbina: [-2.3, 1.5, -.2], rotor: [0, 1.5, -.2], bobinas: [0, 1.06, .53], excitatriz: [1.83, 1.5, -.2], lampada: [2.6, 2.05, 1] });
    const pois = Object.freeze(Object.keys(pontos));
    const portas = Object.freeze(['lampada']);
    function pontoInteresse(id) {
      const ponto = pontos[id];
      if (Array.isArray(ponto)) return g.localToWorld(new T.Vector3(...ponto));
      return grupos[id]?.getWorldPosition(new T.Vector3()) ?? null;
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, pois, portas, atualizar,
      componente: id => Object.hasOwn(grupos, id) ? grupos[id] : null,
      pontoInteresse, descartar() {
        for (const geo of geos) geo.dispose();
        for (const material of mats.values()) material.dispose();
      } };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03012GeradorV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03012GeradorV1"]=a;})();
;(function(){if(typeof K["MPM03012GeradorV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03012GeradorV1",true);
