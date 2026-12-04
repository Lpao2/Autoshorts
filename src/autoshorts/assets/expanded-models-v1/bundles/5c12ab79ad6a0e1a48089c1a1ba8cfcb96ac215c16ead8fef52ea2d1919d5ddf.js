;(function(){if(Object.hasOwn(K,"MPM03078DetectorCedulasV1")||Object.hasOwn(window,"MPM03078DetectorCedulasV1"))throw Error("Expanded namespace occupied: "+"MPM03078DetectorCedulasV1");})();
/* Acervo 3D: MPM03078DetectorCedulasV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03078DetectorCedulasV1 && root.MPM03078DetectorCedulasV1 !== api) throw Error('namespace ocupado'); root.MPM03078DetectorCedulasV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "entrada", "roletes", "modulo_uv", "sensor_magnetico", "notas", "separador", "saida_aceita", "saida_rejeitada", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["entrada", "saida_aceita", "saida_rejeitada"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "luz_uv_apagada"]);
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
    const sequencia = tempo / 4.2 + .018;
    const fase = volta(sequencia);
    const mostraPadrao = Math.floor(sequencia) % 2 === 0;
    const semUV = ativo && c.falha === 'luz_uv_apagada';
    const aceita = mostraPadrao && !semUV;
    const uv = ativo && !semUV ? entre(fase, .21, .30) - entre(fase, .50, .59) : 0;
    const magnetico = ativo && mostraPadrao ? entre(fase, .47, .56) - entre(fase, .64, .73) : 0;
    const desvio = ativo && !aceita ? entre(fase, .58, .68) - entre(fase, .92, 1) : 0;
    return { ativo, tempo, fase, mostraPadrao, aceita, semUV, uv, magnetico, desvio };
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
    g.name = nome || 'MPM03078DetectorCedulasV1';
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

    const violeta = 0x9d87bc;
    for (const z of [-.70, .67]) caixa(p.base, C.petroleo, 5.18, .18, .33, .05, .09, z);
    caixa(p.base, C.salvia, 4.93, .16, 1.46, .10, .25, 0);
    caixa(p.base, C.petroleo, 3.14, 2.00, .13, -.22, 1.34, -.74);
    for (const x of [-1.67, 1.19]) {
      caixa(p.base, C.salvia, .15, 2.06, x < 0 ? 1.17 : .54, x, 1.36, x < 0 ? -.21 : -.515);
      caixa(p.base, C.amarelo, .058, 2.05, .074, x, 1.36, .40);
      for (const y of [.45, .96, 2.20]) parafuso(p.base, x, y, .452);
    }
    for (const y of [.37, 2.36]) caixa(p.base, C.amarelo, 2.90, .068, .081, -.239, y, .40);
    for (const y of [.56,.76,.96,1.15]) caixa(p.base, C.salvia, .83, .047, .05, -.84, y, -.655);

    // Via a 31 graus da horizontal. A frente recortada mantém visíveis rolos e amostras.
    // As partes de leitura são irmãs, com a mesma transformação do plano da via.
    for (const id of ['entrada','roletes','notas','saida_aceita','saida_rejeitada','separador']) {
      p[id].position.set(0, 1.52, .10);
      p[id].rotation.x = .55;
    }
    caixa(p.entrada, C.salvia, 1.03, .60, .11, -2.02, 0, -.10);
    for (const y of [-.319, .319]) caixa(p.entrada, C.amarelo, 1.05, .06, .18, -2.01, y, -.055);
    for (let i = 0; i < 5; i++) caixa(p.entrada, C.metal, .88, .029, .027, -2.02, (i - 2) * .101, -.033);
    for (const z of [-.45, .24]) {
      barra(p.base,C.petroleo,.108,.135,[-2.35,.32,z],[-2.35,1.38,z]);
      caixa(p.base,C.salvia,.21,.11,.30,-2.35,.39,z);
      parafuso(p.base,-2.35,.456,z,'y');
    }
    for (const y of [-.336, .336]) {
      caixa(p.roletes, C.petroleo, 2.59, .093, .17, -.21, y, -.058);
      for (const x of [-1.47,-.79,.25,.94]) parafuso(p.roletes, x, y, .044);
    }
    const tracao = [];
    for (const x of [-1.34,-.66,.34,.99]) {
      const q = grupo(p.roletes, x, 0, .130);
      q.rotation.x = Math.PI / 2;
      const eixo = roda(q, 0, 0, 0, .098, .70, C.salvia);
      for (const z of [-.22, -.11, .11, .22]) anel(eixo, C.escuro, .100, .012, 0, 0, z);
      tracao.push(eixo);
      cil(p.roletes, C.metal, .07, .68, x, 0, -.116, 'y', 16);
    }

    caixa(p.modulo_uv, C.petroleo, .68, .47, .90, -.40, 2.11, -.12);
    caixa(p.modulo_uv, C.amarelo, .68, .064, .81, -.40, 1.893, .046);
    caixa(p.modulo_uv, C.metal, .44, .13, .44, -.40, 1.878, .189, aco);
    const emissor = caixa(p.modulo_uv, violeta, .34, .088, .38, -.40, 1.815, .202,
      { emissive: violeta, emissiveIntensity: .56 });
    for (const x of [-.63, -.17]) parafuso(p.modulo_uv, x, 2.18, .344);
    for (let i = 0; i < 4; i++) caixa(p.modulo_uv, C.salvia, .39, .025, .036, -.40, 2.023 + i * .056, .346);
    const feixe = caixa(p.fluxo, violeta, .42, .34, .44, -.40, 1.65, .233,
      { transparent: true, opacity: .36, depthWrite: false, emissive: violeta, emissiveIntensity: .29 });
    feixe.rotation.x = .20;

    caixa(p.sensor_magnetico, C.salvia, .55, .41, .62, .56, 2.00, -.15);
    caixa(p.sensor_magnetico, C.metal, .31, .25, .31, .56, 1.81, .244, aco);
    caixa(p.sensor_magnetico, C.cobre, .16, .19, .061, .56, 1.77, .433, aco);
    caixa(p.sensor_magnetico, C.escuro, .021, .164, .018, .56, 1.77, .47);
    for (const x of [.391,.729]) parafuso(p.sensor_magnetico, x, 2.08, .183);
    const fio = curva([[.67,2.14,-.20],[.95,2.26,-.13],[1.08,2.10,.43],[1.63,2.10,.52]]);
    tubo(p.sensor_magnetico, C.cobre, .028, fio);
    const pulsos = bolinhas(p.fluxo, C.amarelo, 6, .025);

    for (const [q, y, z, ang] of [[p.saida_aceita,-.015,-.113,0],[p.saida_rejeitada,-.329,.325,.29]]) {
      const calha = grupo(q, 1.96, y, z);
      calha.rotation.z = ang;
      caixa(calha, C.salvia, 1.20, .60, .10, 0, 0, 0);
      for (const f of [-1,1]) caixa(calha, C.amarelo, 1.24, .051, .206, 0, f * .307, .043);
      for (let i = 0; i < 4; i++) caixa(calha, C.metal, 1.04, .028, .022, .018, (i - 1.5) * .128, .063);
      caixa(calha, C.petroleo, .064, .55, .085, .57, 0, .078);
    }
    const aleta = grupo(p.separador, 1.205, 0, -.066);
    caixa(aleta, C.cobre, .42, .515, .052, .19, 0, 0, aco);
    for (const y of [-.17,0,.17]) caixa(aleta, C.amarelo, .34, .032, .028, .19, y, .035);
    cil(p.separador, C.petroleo, .087, .618, 1.205, 0, -.067, 'y');
    const braco = grupo(p.separador, 1.245, .432, .050);
    braco.rotation.x = Math.PI / 2;
    const came = roda(braco, 0, 0, 0, .126, .081, C.salvia);
    barra(p.separador,C.petroleo,.065,.079,[1.24,.43,-.32],[1.24,.43,.072]);

    const papel = grupo(p.notas);
    caixa(papel, C.creme, .82, .447, .021, 0, 0, 0);
    const comum = grupo(papel), divergente = grupo(papel);
    caixa(comum, C.salvia, .108, .37, .008, -.277, 0, .015);
    anel(comum, C.salvia, .106, .021, .12, 0, .015, 'z', {});
    caixa(comum, C.azul, .15, .057, .008, .257, -.112, .016);
    caixa(divergente, C.cobre, .134, .30, .008, -.25, .01, .015);
    for (const y of [-.116,0,.116]) caixa(divergente, C.cobre, .26, .041, .008, .16, y, .015);
    const marcasUV = [.00,.07,.14].map((x, i) => caixa(comum, violeta, .036, .10 + .031 * i, .009, x, .053, .024,
      { emissive: violeta, emissiveIntensity: .64 }));

    caixa(p.indicador, C.petroleo, .93, .34, .31, 1.80, 2.115, .27);
    caixa(p.indicador, C.salvia, .77, .26, .08, 1.80, 2.115, .44);
    const status = [violeta, C.salvia, C.vermelho].map((c, i) => luz(p.indicador, c, .071, 1.57 + i * .23, 2.115, .498));
    const ponte = ponteiro(p.indicador, .92, .72, .37, .244);

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const v = entre(e.fase, .08, .86);
      const rejeicao = e.aceita ? 0 : entre(e.fase, .66, .86);
      papel.position.set(mistura(-2.03, 2.08, v), -.31 * rejeicao, .086 + .329 * rejeicao);
      papel.rotation.set(0, -.56 * rejeicao * (1 - rejeicao), .29 * rejeicao);
      comum.visible = e.mostraPadrao;
      divergente.visible = !e.mostraPadrao;
      marcasUV.forEach(m => { m.visible = e.uv > .18; });
      tracao.forEach(r => { r.rotation.z = -v * 32; });
      aleta.rotation.y = -.76 * e.desvio;
      came.rotation.z = .46 + 1.63 * e.desvio;
      emissor.material.emissiveIntensity = .04 + .63 * e.uv;
      feixe.visible = e.uv > .13;
      ponte.rotation.z = 2.06 - 3.95 * Math.max(e.magnetico, e.uv * .56);
      const resultado = e.fase > .72;
      status.forEach((m, i) => {
        const ligado = i === 0 ? e.uv > .2 : resultado && i === (e.aceita ? 1 : 2);
        m.material.emissiveIntensity = e.ativo && ligado ? .61 : .02;
      });
      pulsos.forEach((m, i) => {
        m.position.copy(fio.getPointAt(volta(e.tempo * 1.10 + i / 6)));
        m.visible = e.magnetico > .12;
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
;(function(){const a=window["MPM03078DetectorCedulasV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03078DetectorCedulasV1"]=a;})();
;(function(){if(typeof K["MPM03078DetectorCedulasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03078DetectorCedulasV1",true);
