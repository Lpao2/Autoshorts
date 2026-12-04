;(function(){if(Object.hasOwn(K,"MPM03080SemaforoSensorV1")||Object.hasOwn(window,"MPM03080SemaforoSensorV1"))throw Error("Expanded namespace occupied: "+"MPM03080SemaforoSensorV1");})();
/* Acervo 3D: MPM03080SemaforoSensorV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03080SemaforoSensorV1 && root.MPM03080SemaforoSensorV1 !== api) throw Error('namespace ocupado'); root.MPM03080SemaforoSensorV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "via", "laco", "veiculo", "eletroduto", "controlador", "poste", "semaforo", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["laco", "semaforo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "laco_aberto"]);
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
    const fase = volta(tempo / 7.1 + .09);
    const aberto = ativo && c.falha === 'laco_aberto';
    const entrada = entre(fase, 0, .30);
    const libera = ativo && !aberto ? entre(fase, .50, .92) : 0;
    const x = -2.12 + 1.19 * entrada + 3.01 * libera;
    const deteccao = ativo && !aberto ? entre(fase,.19,.32) - entre(fase,.52,.65) : 0;
    const sinal = !ativo ? -1 : aberto || fase < .43 || fase > .93 ? 0 : fase < .82 ? 2 : 1;
    return { ativo, tempo, fase, aberto, x, deteccao, sinal };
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
    g.name = nome || 'MPM03080SemaforoSensorV1';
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

    const asfalto = 0x535f64;
    const pedra = 0xadad9f;
    caixa(p.base,C.petroleo,5.61,.17,2.73,0,.085,0);
    caixa(p.base,C.salvia,5.48,.15,2.60,0,.25,0);
    caixa(p.base,pedra,5.37,.091,2.55,0,.363,0);
    caixa(p.base,C.creme,5.38,.19,.56,0,.465,-1.00);
    for (let i = 0; i < 10; i++) {
      caixa(p.base,pedra,.024,.021,.49,-2.60+i*.57,.565,-1.01);
    }

    // A camada superior do asfalto contém uma janela baixa sobre o sensor.
    caixa(p.via,asfalto,1.29,.090,1.94,-2.042,.431,.213);
    caixa(p.via,asfalto,2.29,.090,1.94,1.537,.431,.213);
    caixa(p.via,asfalto,1.82,.090,.55,-.502,.431,-.482);
    
    caixa(p.via,C.azul,1.81,.041,1.381,-.502,.458,.466,vidro);
    for (const x of [-1.406,.403]) caixa(p.via,C.amarelo,.042,.054,1.39,x,.457,.468);
    for (const z of [-.222,1.162]) caixa(p.via,C.amarelo,1.85,.054,.041,-.502,.460,z);
    for (const z of [-.54,-.19,.16,.51,.86]) caixa(p.via,C.branco,.20,.014,.17,.94,.484,z);
    caixa(p.via,C.branco,.042,.014,1.65,.475,.485,.22);
    for (const x of [-2.36,-1.73,1.56,2.27]) caixa(p.via,C.amarelo,.28,.013,.029,x,.484,-.412);

    // A espira fica abaixo do vidro e do nível da via.
    function perimetro(recuo, y) {
      const x0 = -1.333 + recuo, x1 = .330 - recuo, z0 = -.156 + recuo, z1 = 1.12 - recuo;
      return curva([[x0,y,z0+.10],[x0+.10,y,z0],[x1-.10,y,z0],[x1,y,z0+.10],
        [x1,y,z1-.10],[x1-.10,y,z1],[x0+.10,y,z1],[x0,y,z1-.10],[x0,y,z0+.10]]);
    }
    for (let i = 0; i < 3; i++) tubo(p.laco,C.cobre,.021,perimetro(.092 * i,.431),43,aco);
    for (const x of [-1.306,.318]) {
      for (const z of [-.141,1.09]) cil(p.laco,C.petroleo,.043,.035,x,.409,z,'y',10);
    }
    // Janela lateral abaixo da capa do pavimento. O chicote sobe pela frente do gabinete.
    caixa(p.eletroduto,C.petroleo,1.13,.125,.086,-1.57,.347,1.247);
    const conduites = [-1,1].map(f => curva([[-1.25,.428,1.06],[-1.37,.356+f*.022,1.267],
      [-1.70,.350+f*.022,1.267],[-2.14,.35+f*.022,1.263],[-2.17,.39+f*.022,.37],
      [-2.09,.46+f*.022,-.23],[-1.90,.63+f*.022,-.53],[-1.74,.83+f*.024,-.49],[-1.58,1.40,-.502]]));
    for (const c of conduites) tubo(p.eletroduto,C.cobre,.023,c,40,aco);
    for (const y of [.79,1.03,1.21]) caixa(p.eletroduto,C.petroleo,.122,.039,.047,-1.78+(y-.79)*.40,y,-.484);

    const carro = grupo(p.veiculo,0,0,.166);
    caixa(carro,C.salvia,1.16,.206,.668,0,.652,0,{},.081);
    caixa(carro,C.laranja,1.24,.182,.700,.005,.756,0,{},.080);
    const cabine = caixa(carro,C.azul,.627,.245,.543,-.085,.915,0,{},.088);
    cabine.rotation.z = -.075;
    caixa(carro,C.laranja,.50,.046,.49,-.125,1.026,0,{},.026);
    for (const z of [-.288,.288]) {
      caixa(carro,C.petroleo,.041,.149,.022,-.13,.944,z);
      caixa(carro,C.cobre,.181,.028,.026,.025,.807,z * 1.22);
    }
    for (const x of [-.599,.619]) {
      caixa(carro,C.petroleo,.046,.082,.625,x,.676,0);
      for (const z of [-.23,.23]) caixa(carro,x < 0 ? C.vermelho : C.creme,.044,.070,.137,x,.789,z);
    }
    const rodas = [];
    for (const x of [-.37,.38]) for (const z of [-.319,.319]) {
      const q = grupo(carro,x,.598,z);
      cil(q,C.escuro,.115,.102,0,0,0,'z',16);
      cil(q,C.metal,.066,.043,0,0,Math.sign(z)*.058,'z',12);
      const raio = caixa(q,C.petroleo,.084,.020,.015,0,0,Math.sign(z)*.083);
      raio.rotation.z = .37;
      rodas.push(q);
    }

    caixa(p.controlador,C.petroleo,.21,.84,.24,-1.43,.948,-.83);
    caixa(p.controlador,C.salvia,.95,.94,.41,-1.44,1.65,-.83);
    for (const x of [-1.91,-.974]) caixa(p.controlador,C.amarelo,.053,.94,.063,x,1.65,-.599);
    for (const y of [1.19,2.12]) caixa(p.controlador,C.amarelo,.95,.058,.063,-1.44,y,-.599);
    caixa(p.controlador,C.petroleo,.74,.65,.081,-1.42,1.631,-.599);
    caixa(p.controlador,C.metal,.34,.18,.076,-1.48,1.79,-.527,aco);
    for (let i = 0; i < 6; i++) caixa(p.controlador,C.amarelo,.047,.094,.052,-1.73+i*.102,1.43,-.516);
    for (const x of [-1.72,-1.20]) parafuso(p.controlador,x,1.93,-.533);
    const rele = grupo(p.controlador,-1.41,1.70,-.457);
    caixa(rele,C.cobre,.27,.046,.077,.083,0,0);
    parafuso(rele,0,0,.049,'z',.026);
    const agulha = ponteiro(p.indicador,-.74,1.77,-.43,.177);
    caixa(p.indicador,C.salvia,.27,.15,.081,-.76,1.47,-.437);
    const erro = luz(p.indicador,C.vermelho,.055,-.76,1.47,-.382);

    cil(p.poste,C.petroleo,.14,.17,1.89,.65,-.86,'y');
    cil(p.poste,C.metal,.073,2.92,1.89,2.12,-.86,'y');
    for (const y of [.77,2.51,3.28]) anel(p.poste,C.salvia,.088,.026,1.89,y,-.86,'y');
    for (const y of [2.54,3.32]) barra(p.poste,C.petroleo,.076,.12,[1.10,y,-.73],[1.89,y,-.86]);
    caixa(p.semaforo,C.petroleo,.63,1.49,.46,1.04,2.94,-.59);
    caixa(p.semaforo,C.salvia,.53,1.37,.057,1.04,2.94,-.331);
    const focos = [C.vermelho,C.amarelo,0x6baf83].map((c,i) => {
      const y = 3.37 - .43*i;
      cil(p.semaforo,C.escuro,.177,.086,1.04,y,-.285);
      anel(p.semaforo,C.metal,.143,.017,1.04,y,-.238);
      const visor = anel(p.semaforo,C.petroleo,.184,.051,1.04,y+.019,-.189,'z',aco,Math.PI);
      visor.position.z += .023;
      return luz(p.semaforo,c,.120,1.04,y,-.222);
    });
    for (const y of [2.25,3.64]) parafuso(p.semaforo,1.04,y,-.29);

    const pulsoLaco = bolinhas(p.fluxo,C.amarelo,8,.023);
    const pulsoPoste = bolinhas(p.fluxo,C.amarelo,7,.025);
    const relacao = curva([[-1.38,1.42,-.56],[-1.41,.68,-.61],[.20,.60,-.62],[1.86,.68,-.73],
      [1.91,1.75,-.75],[1.91,2.94,-.75],[1.33,3.00,-.54]]);
    tubo(p.poste,C.cobre,.021,relacao,33);

    function atualizar(t,controles) {
      const e = calcularEstado(tipo,t,controles);
      carro.position.x = e.x;
      rodas.forEach(q => { q.rotation.z = -(e.x + 2.12) / .115; });
      agulha.rotation.z = 1.99 - 3.92 * e.deteccao;
      rele.rotation.z = -.42 + (e.sinal === 2 ? .80 : .37 * e.deteccao);
      focos.forEach((m,i) => {
        m.material.emissiveIntensity = e.sinal === i ? .78 : .012;
        m.material.color.setHex(e.sinal === i ? [C.vermelho,C.amarelo,0x6baf83][i] : [0x7e4539,0x857249,0x456957][i]);
      });
      erro.material.emissiveIntensity = e.aberto ? .66 : .015;
      pulsoLaco.forEach((m,i) => {
        m.position.copy(conduites[0].getPointAt(volta(e.tempo * .84 + i / pulsoLaco.length)));
        m.position.z += .032;
        m.visible = e.deteccao > .12;
      });
      pulsoPoste.forEach((m,i) => {
        m.position.copy(relacao.getPointAt(volta(e.tempo * .64 + i / pulsoPoste.length)));
        m.position.z += .028;
        m.visible = e.sinal === 2 || e.sinal === 1;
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
;(function(){const a=window["MPM03080SemaforoSensorV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03080SemaforoSensorV1"]=a;})();
;(function(){if(typeof K["MPM03080SemaforoSensorV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03080SemaforoSensorV1",true);
