;(function(){if(Object.hasOwn(K,"MPM03083TransformadorPosteV1")||Object.hasOwn(window,"MPM03083TransformadorPosteV1"))throw Error("Expanded namespace occupied: "+"MPM03083TransformadorPosteV1");})();
/* Acervo 3D: MPM03083TransformadorPosteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03083TransformadorPosteV1 && root.MPM03083TransformadorPosteV1 !== api) throw Error('namespace ocupado'); root.MPM03083TransformadorPosteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "poste", "rede_media", "protecao", "tanque", "nucleo", "primario", "secundario", "ramais", "casas", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["rede_media", "ramais"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo', carga: 0.8 });
  const falhas = Object.freeze(["nenhuma", "fusivel_aberto"]);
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
      carga: Number.isFinite(c.carga) ? limite(c.carga) : defaults.carga,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const fase = volta(tempo / 5.8 + .055);
    const aberto = ativo && c.falha === 'fusivel_aberto';
    const demanda = (entre(fase,.08,.44) - entre(fase,.60,.91)) * c.carga;
    const alimentado = ativo && !aberto;
    const carga = alimentado ? demanda : 0;
    return { ativo, tempo, fase, aberto, demanda, carga, alimentado };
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
    g.name = nome || 'MPM03083TransformadorPosteV1';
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

    const isolante = 0xa17662, telha = 0xb4775c, cobreClaro = 0xc99769;
    for (const z of [-.64,.67]) caixa(p.base,C.petroleo,5.56,.17,.43,0,.085,z);
    for (const x of [-1.86,.40,1.91]) {
      caixa(p.base,C.salvia,1.49,.15,1.58,x,.245,.01);
      caixa(p.base,C.creme,1.42,.052,1.49,x,.340,.01);
    }
    caixa(p.base,C.petroleo,2.84,.084,.35,.16,.205,-.05);
    caixa(p.base,C.salvia,5.20,.069,.32,0,.239,.66);
    for (let i = 0; i < 10; i++) caixa(p.base,C.metal,.031,.024,.29,-2.46+i*.54,.284,.66);

    const px = .42, pz = -.29;
    cil(p.poste,C.petroleo,.29,.152,px,.422,pz,'y');
    cil(p.poste,C.metal,.097,3.23,px,2.091,pz,'y',22,aco,.158);
    for (const y of [.64,1.37,2.12,2.65,3.19,3.50]) anel(p.poste,C.petroleo,.123,.03,px,y,pz,'y');
    caixa(p.poste,C.petroleo,2.43,.107,.238,px,3.48,pz);
    for (const x of [-.72,1.54]) barra(p.poste,C.salvia,.061,.077,[px,3.00,pz],[x,3.43,pz]);
    caixa(p.poste,C.petroleo,1.81,.10,.39,-.22,1.50,-.29);
    barra(p.poste,C.petroleo,.094,.113,[.43,1.11,-.29],[-1.03,1.50,-.20]);
    caixa(p.poste,C.salvia,.18,.70,.37,.40,2.42,-.29);

    function isolador(q,x,y,z,esc = 1) {
      const sup = grupo(q,x,y,z);
      sup.scale.setScalar(esc);
      cil(sup,C.metal,.051,.26,0,0,0,'y');
      for (const a of [-.073,0,.071]) cil(sup,isolante,.092,.043,0,a,0,'y',16,{},.073);
      cil(sup,C.petroleo,.046,.061,0,.15,0,'y',12);
      return sup;
    }

    for (const [i,x] of [-.68,.43,1.49].entries()) {
      const z = -.36+.13*i;
      isolador(p.rede_media,x,3.622,z,.96);
      const pts = [[-2.72,3.74-.07*i,z-.075],[-1.45,3.71-.065*i,z-.028],
        [x,3.776,z],[2.70,3.75-.066*i,z+.04]].sort((a,b) => a[0]-b[0]);
      tubo(p.rede_media,C.petroleo,.020,curva(pts),26);
    }
    const media = curva([[-2.71,3.74,-.435],[-1.55,3.70,-.402],[-.68,3.775,-.36],
      [-.88,3.46,-.18],[-1.29,3.10,.021]]);
    tubo(p.rede_media,C.cobre,.028,curva([[-.68,3.775,-.36],[-.88,3.46,-.18],[-1.29,3.10,.021]]),18);
    isolador(p.protecao,-1.37,2.902,-.16,.91).rotation.z = -.53;
    barra(p.protecao,C.petroleo,.061,.08,[-1.60,2.65,-.19],[-.93,2.54,-.29]);
    caixa(p.protecao,C.metal,.17,.10,.132,-1.24,3.081,.12,aco);
    caixa(p.protecao,C.metal,.17,.085,.13,-1.45,2.645,.16,aco);
    const chave = grupo(p.protecao,-1.45,2.67,.17);
    cil(chave,isolante,.053,.388,0,.218,0,'y');
    for (const y of [.038,.406]) cil(chave,C.cobre,.067,.072,0,y,0,'y');
    caixa(chave,C.amarelo,.15,.035,.044,-.057,.408,.021);
    const alimentacao = curva([[-1.45,2.68,.17],[-1.27,2.75,.16],[-.89,2.94,.15],[-.68,2.93,.03]]);
    tubo(p.protecao,C.cobre,.027,alimentacao,20);

    const centroTanque = -.55;
    const t = grupo(p.tanque,centroTanque,2.13,-.23);
    // A meia carcaça opaca fica atrás dos enrolamentos. Os dois montantes marcam o plano retirado.
    const meioTanque = new T.LatheGeometry([[.67,-.615],[.76,-.55],[.78,-.46],
      [.78,.46],[.74,.55],[.67,.61]].map(([r,y])=>new T.Vector2(r,y)),34,Math.PI/2,Math.PI);
    malha(t,meioTanque,C.salvia,0,0,0,{...aco,side:T.DoubleSide});
    for (const s of [-1,1]) {
      caixa(t,C.amarelo,.081,1.18,.071,s*.75,0,.047);
      for (const y of [-.50,.49]) parafuso(t,s*.757,y,.102,'z',.028);
    }
    for (const y of [-.601,.594]) {
      const borda = anel(t,C.amarelo,.715,.038,0,y,0,'y',aco,Math.PI);
      borda.rotation.z = Math.PI;
      cil(t,C.petroleo,.67,.093,0,y,0,'y');
    }
    for (let i = 0; i < 7; i++) {
      const a = (i-3)*.35;
      const nervura = caixa(t,C.petroleo,.060,.82,.19,.79*Math.sin(a),.012,-.79*Math.cos(a));
      nervura.rotation.y = -a;
    }

    for (const x of [-.845,-.257]) caixa(p.nucleo,C.escuro,.139,.91,.17,x,2.12,-.063);
    for (const y of [1.672,2.591]) {
      caixa(p.nucleo,C.escuro,.98,.119,.30,-.55,y,-.032);
      for (const d of [-.038,-.013,.013,.038]) {
        caixa(p.nucleo,C.metal,.93,.010,.036,-.55,y+d,.128,aco);
      }
    }
    function enrolar(q,x,r,passo,n,cor,faixa) {
      const y0 = 2.125 - (n-1)*passo/2;
      for (let i = 0; i < n; i++) anel(q,cor,r,.031,x,y0+passo*i,-.025,'y');
      for (const y of [y0-.056,y0+(n-1)*passo+.055]) anel(q,faixa,r+.009,.039,x,y,-.025,'y');
    }
    enrolar(p.primario,-.845,.198,.064,11,C.cobre,C.petroleo);
    enrolar(p.secundario,-.257,.198,.101,7,cobreClaro,C.salvia);
    const bucha = isolador(p.primario,-.68,2.828,.030,.92);
    bucha.rotation.z = -.22;
    const pontePrimaria = curva([[-.68,2.94,.03],[-.927,2.74,.066],[-.845,2.42,.16]]);
    tubo(p.primario,C.cobre,.027,pontePrimaria,19);

    const terminais = [[.08,2.355,.27],[.08,2.15,.293],[.08,1.94,.283]];
    for (const [x,y,z] of terminais) {
      const b = isolador(p.secundario,x,y,z,.65);
      b.rotation.x = Math.PI/2;
    }
    for (const [i,a] of terminais.entries()) {
      tubo(p.secundario,C.cobre,.027,curva([[-.24,2.16+(1-i)*.11,.15],[-.06,a[1],.27],a]),10);
    }

    function casa(x,bar,roof) {
      const q = grupo(p.casas,x,.36,.09);
      caixa(q,bar,1.23,.64,.94,0,.32,0);
      const extr = new T.Shape();
      extr.moveTo(-.714,.635);
      extr.lineTo(0,1.08);
      extr.lineTo(.714,.635);
      extr.closePath();
      malha(q,new T.ExtrudeGeometry(extr,{depth:1.045,bevelEnabled:false}),bar,0,0,-.52);
      for (const f of [-1,1]) {
        const m = caixa(q,roof,.855,.087,1.15,f*.373,.873,0,{},.027);
        m.rotation.z = -f*.558;
        for (const z of [-.35,-.12,.12,.35]) {
          barra(q,C.cobre,.034,.036,[0,1.073,z],[f*.689,.644,z]);
        }
      }
      caixa(q,C.petroleo,.255,.414,.055,-.265,.216,.482);
      caixa(q,C.creme,.389,.299,.076,.254,.409,.489);
      const visor = caixa(q,C.amarelo,.312,.231,.027,.254,.409,.547,
        {emissive:C.amarelo,emissiveIntensity:.21});
      caixa(q,C.petroleo,.027,.229,.026,.254,.410,.565);
      caixa(q,C.petroleo,.312,.020,.026,.254,.410,.565);
      caixa(q,C.metal,.176,.142,.048,-.535,.552,.491,aco);
      parafuso(q,-.535,.552,.530,'z',.020);
      return visor;
    }
    // As duas janelas com a mesma cor compartilham o material no cache.
    const luzDasCasas = casa(-1.87,C.creme,telha).material;
    casa(1.95,C.salvia,0x806b63);

    const ramais = [];
    for (const [s,xe] of [[-1,-1.87],[1,1.95]]) {
      for (let i = 0; i < 2; i++) {
        const xy = (i-.5)*.071;
        const trajeto = curva([[.078,2.18+xy,.36],[.54,2.13+xy,.36],
          [mistura(.54,xe,.56),1.26+xy,.40],[xe-.51,1.06+xy,.59],[xe-.51,.94+xy,.61]]);
        tubo(p.ramais,i === 0 ? C.petroleo : C.metal,.021,trajeto,31);
        if (i === 1) ramais.push(trajeto);
      }
    }
    const ponteiroEntrada = ponteiro(p.indicador,.86,2.43,.56,.190);
    const ponteiroSaida = ponteiro(p.indicador,1.22,1.89,.65,.183);
    caixa(p.indicador,C.salvia,.41,.27,.29,.87,1.23,.29);
    const seletor = roda(p.indicador,.87,1.24,.465,.094,.074,C.salvia);
    barra(p.indicador,C.petroleo,.051,.10,[.46,2.16,-.26],[.86,2.40,.47]);
    barra(p.indicador,C.petroleo,.051,.10,[.46,1.71,-.26],[1.20,1.87,.55]);
    barra(p.indicador,C.petroleo,.051,.10,[.45,1.22,-.26],[.86,1.23,.30]);

    const rede = bolinhas(p.fluxo,C.amarelo,10,.029);
    const prim = bolinhas(p.fluxo,C.amarelo,6,.027);
    const saidas = ramais.map(() => bolinhas(p.fluxo,C.amarelo,7,.029));

    function atualizar(t,controles) {
      const e = calcularEstado(tipo,t,controles);
      chave.rotation.z = (e.aberto ? 2.12 : -.46);
      seletor.rotation.z = 1.67 - 3.30*e.demanda;
      ponteiroEntrada.rotation.z = 2.05 - 4.02*(e.alimentado ? .20+.75*e.carga : 0);
      ponteiroSaida.rotation.z = 2.04 - 4.03*e.carga;
      luzDasCasas.emissiveIntensity = e.alimentado ? .21+.73*e.carga : .012;
      const amostra = (items, caminho, mostra, velocidade) => {
        items.forEach((m,i) => {
          m.position.copy(caminho.getPointAt(volta(e.tempo*velocidade+i/items.length)));
          m.position.z += .028;
          m.visible = mostra;
        });
      };
      amostra(rede,media,e.ativo,.56);
      amostra(prim,alimentacao,e.alimentado,.73);
      saidas.forEach((m,i) => amostra(m,ramais[i],e.alimentado,.46+.15*e.carga));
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
;(function(){const a=window["MPM03083TransformadorPosteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03083TransformadorPosteV1"]=a;})();
;(function(){if(typeof K["MPM03083TransformadorPosteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03083TransformadorPosteV1",true);
