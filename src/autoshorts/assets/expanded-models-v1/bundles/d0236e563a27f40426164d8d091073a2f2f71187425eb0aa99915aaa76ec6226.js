;(function(){if(Object.hasOwn(K,"MPM03081ElevadorPredioV1")||Object.hasOwn(window,"MPM03081ElevadorPredioV1"))throw Error("Expanded namespace occupied: "+"MPM03081ElevadorPredioV1");})();
/* Acervo 3D: MPM03081ElevadorPredioV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03081ElevadorPredioV1 && root.MPM03081ElevadorPredioV1 !== api) throw Error('namespace ocupado'); root.MPM03081ElevadorPredioV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "andares", "cabine", "portas_cabine", "guias", "contrapeso", "cabos", "motor", "freio_seguranca", "limitador", "indicador"]);
  const efeitos = Object.freeze([]);
  const portas = Object.freeze(["andares"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "sobrevelocidade"]);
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
    const fase = volta(tempo / 8 + .025);
    const disparo = ativo && c.falha === 'sobrevelocidade';
    const parada = disparo ? entre(fase, .17, .25) : 0;
    const posicao = disparo ? .53 * entre(fase, .04, .23)
      : .5 * entre(fase, .06, .24) + .5 * entre(fase, .40, .54) - entre(fase, .68, .98);
    const porta = ativo && !disparo ? entre(fase,.24,.29) - entre(fase,.35,.40)
      + entre(fase,.54,.58) - entre(fase,.63,.68) : 0;
    return { ativo, tempo, fase, disparo, parada, posicao, porta };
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
    g.name = nome || 'MPM03081ElevadorPredioV1';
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
    function luz(q, cor, r, x, y, z, eixo = 'z') {
      const acesa = { roughness: .51, emissive: cor, emissiveIntensity: 0 };
      const m = cil(q, cor, r, .032, x, y, z, eixo, 18, acesa);
      return m;
    }
    function ponteiro(q, x, y, z, r) {
      const d = grupo(q, x, y, z);
      cil(d, C.petroleo, r * 1.12, .132, 0, 0, 0);
      cil(d, C.creme, r, .031, 0, 0, .072, 'z', 28, {});
      anel(d, C.amarelo, r * 1.016, r * .072, 0, 0, .093);
      for (let i = 0; i < 7; i++) {
        const v = grupo(d, 0, 0, .102);
        v.rotation.z = 2.06 - i * .687;
        caixa(v, i < 6 ? C.petroleo : C.brasa, .03, r * .18, .018, 0, r * .77, 0);
      }
      const agulha = grupo(d, 0, 0, .122);
      caixa(agulha, C.vermelho, .035, r * .87, .026, 0, r * .31, 0);
      cil(d, C.cobre, r * .14, .038, 0, 0, .144);
      return agulha;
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

    const xCabine = -.68, xPeso = .69;
    for (const z of [-.73,.69]) caixa(p.base,C.petroleo,3.58,.18,.35,-.05,.09,z);
    caixa(p.base,C.salvia,3.38,.15,1.63,-.05,.255,-.02);
    for (const x of [-1.59,1.45]) {
      caixa(p.base,C.petroleo,.19,3.27,.23,x,1.965,-.63);
      for (const y of [.47,1.47,2.42,3.39]) caixa(p.base,C.salvia,.185,.13,1.10,x,y,-.098);
      caixa(p.base,C.amarelo,.064,3.34,.082,x,1.999,.47);
      for (const y of [.46,1.47,2.42,3.40]) parafuso(p.base,x,y,.532);
    }
    caixa(p.base,C.amarelo,3.10,.063,.09,-.07,3.669,.46);
    caixa(p.base,C.amarelo,3.12,.064,.084,-.07,.340,.52);
    caixa(p.base,C.petroleo,3.15,.16,1.25,-.07,3.234,-.182);
    for (const x of [-.97,-.40,.66]) {
      cil(p.base,C.petroleo,.12,.092,x,.368,-.05,'y');
      cil(p.base,C.metal,.062,.145,x,.449,-.05,'y');
      for (let i = 0; i < 4; i++) anel(p.base,C.cobre,.079,.014,x,.404+i*.035,-.05,'y');
    }

    for (const y of [.52,1.49,2.46]) {
      caixa(p.andares,C.creme,.84,.105,1.22,-1.86,y-.038,-.094);
      caixa(p.andares,C.salvia,.85,.065,.081,-1.86,y-.037,.535);
      caixa(p.andares,C.petroleo,1.29,.82,.087,-.69,y+.405,-.673);
      for (const x of [-1.22,-.17]) caixa(p.andares,C.metal,.067,.79,.071,x,y+.41,-.608,aco);
      for (const x of [-.95,-.43]) {
        caixa(p.andares,C.salvia,.49,.735,.047,x,y+.391,-.607);
        caixa(p.andares,C.creme,.024,.68,.027,x+.18,y+.391,-.572);
      }
      caixa(p.andares,C.amarelo,1.23,.052,.095,-.69,y,-.554);
    }

    for (const x of [-1.29,-.071,.459,.924]) {
      caixa(p.guias,C.metal,.078,2.94,.076,x,1.88,-.025,aco);
      caixa(p.guias,C.petroleo,.138,2.94,.059,x,1.88,-.074);
      for (const y of [.61,1.25,1.89,2.53,3.11]) {
        caixa(p.guias,C.salvia,.147,.074,.40,x,y,-.271);
        parafuso(p.guias,x,y,-.062);
      }
    }

    const cab = grupo(p.cabine,xCabine,.52,.055);
    caixa(cab,C.petroleo,1.18,.121,.88,0,-.016,.015);
    caixa(cab,C.creme,1.03,.042,.78,0,.055,.032);
    caixa(cab,C.salvia,1.17,.104,.88,0,.836,.018);
    caixa(cab,C.creme,.82,.031,.62,0,.779,.001);
    caixa(cab,C.azul,.99,.662,.043,0,.428,-.397,vidro);
    for (const x of [-.54,.54]) {
      caixa(cab,C.azul,.035,.676,.78,x,.422,.016,vidro);
      for (const z of [-.40,.43]) caixa(cab,C.salvia,.083,.78,.076,x,.428,z);
      caixa(cab,C.metal,.073,.040,.64,x,.374,.008,aco);
    }
    for (const x of [-.38,-.13,.13,.38]) caixa(cab,C.metal,.021,.012,.685,x,.077,.059);
    caixa(cab,C.amarelo,1.13,.041,.052,0,.079,.47);
    caixa(cab,C.amarelo,1.13,.047,.051,0,.79,.47);

    const portasCabine = [-1,1].map(s => {
      const q = grupo(p.portas_cabine,xCabine,.52,.548);
      caixa(q,C.azul,.49,.654,.047,0,.427,0,vidro);
      for (const x of [-.242,.242]) caixa(q,C.metal,.027,.665,.047,x,.427,0,aco);
      for (const y of [.104,.75]) caixa(q,C.salvia,.49,.039,.053,0,y,0);
      caixa(q,C.petroleo,.051,.152,.037,-s*.139,.441,.036);
      return q;
    });

    const peso = grupo(p.contrapeso,xPeso,2.60,.033);
    for (const x of [-.203,.203]) caixa(peso,C.petroleo,.07,.81,.53,x,0,0);
    caixa(peso,C.amarelo,.49,.085,.54,0,.40,.01);
    caixa(peso,C.amarelo,.49,.085,.54,0,-.40,.01);
    for (let i = 0; i < 6; i++) {
      caixa(peso, i % 2 ? C.metal : C.salvia,.35,.094,.465,0,-.287+i*.116,.014);
      if (i % 2 === 0) parafuso(peso,0,-.287+i*.116,.258);
    }
    cil(peso,C.metal,.052,.137,0,.463,.06,'y');

    const motor = grupo(p.motor,-.07,3.53,-.17);
    cil(motor,C.salvia,.238,.53,0,0,-.11);
    for (let i = 0;i < 11;i++) {
      const q = grupo(motor,0,0,-.11);
      q.rotation.z = i * TAU / 11;
      caixa(q,C.petroleo,.048,.058,.50,0,.235,0);
    }
    caixa(motor,C.petroleo,.44,.105,.49,0,-.27,-.122);
    const tracao = roda(motor,0,0,.31,.249,.216,C.salvia);
    const polias = [];
    const cabos = [];
    for (const [x, q] of [[xCabine,p.cabos],[xPeso,p.cabos]]) {
      const polia = roda(q,x,3.48,-.035,.133,.21,C.salvia);
      polias.push(polia);
      for (const z of [-.111,-.047,.017]) {
        const m = cil(q,C.escuro,.015,1,x,2.55,z,'y',8);
        cabos.push([m,x,z]);
        barra(q,C.escuro,.027,.027,[x,3.57,z],[-.07,3.70,z]);
      }
    }

    const limitador = roda(p.limitador,1.135,2.99,.29,.153,.099,C.cobre);
    const retorno = roda(p.limitador,1.135,.587,.29,.11,.094,C.salvia);
    for (const x of [.99,1.28]) barra(p.limitador,C.cobre,.026,.027,[x,.59,.29],[x,2.99,.29]);
    const relo = ponteiro(p.indicador,1.165,2.12,.38,.188);
    const alerta = luz(p.indicador,C.vermelho,.046,1.175,1.82,.512);
    const freio = grupo(p.freio_seguranca,xCabine,.52,.24);
    caixa(freio,C.petroleo,1.27,.070,.139,0,.111,0);
    const cunhas = [-1,1].map(s => {
      const q = grupo(freio,s*.623,.16,.154);
      caixa(q,C.petroleo,.147,.22,.211,0,0,-.043);
      const mordente = caixa(q,C.cobre,.105,.145,.086,s*.026,-.015,.087,aco);
      mordente.rotation.z = s*.32;
      parafuso(q,0,.073,.088,'z',.026);
      return [mordente,s];
    });
    const alavanca = grupo(freio,.447,.167,.177);
    caixa(alavanca,C.amarelo,.39,.055,.044,.109,.026,0);
    parafuso(alavanca,0,0,.047,'z',.026);

    function atualizar(t,controles) {
      const e = calcularEstado(tipo,t,controles);
      const nivel = .52 + 1.94 * e.posicao;
      const nivelPeso = 2.60 - 1.92 * e.posicao;
      cab.position.y = nivel;
      portasCabine.forEach((q,i) => {
        q.position.x = xCabine + (i ? 1 : -1) * (.246 + .230 * e.porta);
        q.position.y = nivel;
      });
      peso.position.y = nivelPeso;
      const giro = -9.4 * e.posicao;
      tracao.rotation.z = giro;
      polias.forEach(q => { q.rotation.z = giro * 1.48; });
      cabos.forEach(([m,x,z]) => {
        const y = x === xCabine ? nivel + .88 : nivelPeso + .463;
        m.position.set(x,(3.49+y)/2,z);
        m.scale.y = 3.49-y;
      });
      limitador.rotation.z = 1.43 * giro;
      retorno.rotation.z = 2.0 * giro;
      freio.position.y = nivel;
      alavanca.rotation.z = -.19 + .83 * e.parada;
      cunhas.forEach(([m,s]) => { m.position.set(s*(.026+.035*e.parada),-.015+.061*e.parada,.087); });
      relo.rotation.z = 2.0 - 4.0 * e.posicao;
      alerta.material.emissiveIntensity = .02 + .71 * e.parada;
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
;(function(){const a=window["MPM03081ElevadorPredioV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03081ElevadorPredioV1"]=a;})();
;(function(){if(typeof K["MPM03081ElevadorPredioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03081ElevadorPredioV1",true);
