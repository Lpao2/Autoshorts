;(function(){if(Object.hasOwn(K,"MPM03066AmortecedorMassaPredioV1")||Object.hasOwn(window,"MPM03066AmortecedorMassaPredioV1"))throw Error("Expanded namespace occupied: "+"MPM03066AmortecedorMassaPredioV1");})();
/* Acervo 3D: MPM03066AmortecedorMassaPredioV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03066AmortecedorMassaPredioV1 && root.MPM03066AmortecedorMassaPredioV1 !== api) throw Error('namespace ocupado'); root.MPM03066AmortecedorMassaPredioV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "fundacao", "lajes", "pilares", "contraventos", "fachada", "casa", "suspensao", "hastes", "massa", "amortecedores", "indicador"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["fundacao", "pavimento_tecnico"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'massa_bloqueada']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, claro: 0xf1f2ea, vermelho: 0xc8553d,
  });
  const TAU = 2 * Math.PI;
  const limitar = (n, min, max) => Math.max(min, Math.min(n, max));
  const ciclo = n => n - Math.floor(n);
  const lerp = (a, b, u) => a + (b - a) * u;

  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando, 0, 1) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const tempo = ativo && Number.isFinite(t) ? Math.max(t, 0) * c.comando : 0;
    const fase = ciclo(tempo / 6.4);
    const envelope = Math.exp(-fase * (falhou ? .34 : 2.4));
    const oscilacao = ativo ? .31 * envelope * Math.sin(TAU * 2 * fase) : 0;
    const contra = ativo && !falhou ? -.57 * Math.sin(Math.PI*fase) * Math.sin(TAU*2*fase-.38) : 0;
    return { oscilacao, contra, leitura: Math.min(1, Math.abs(oscilacao) * 3.5) };
  }

  function bloco(T, w, h, d, raio = .035) {
    const r = Math.min(raio, w * .34, h * .34, d * .34);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const { position, normal } = geo.attributes;
    const v = new T.Vector3(), q = new T.Vector3(), n = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      q.set(limitar(v.x, -w / 2 + r, w / 2 - r), limitar(v.y, -h / 2 + r, h / 2 - r),
        limitar(v.z, -d / 2 + r, d / 2 - r));
      n.subVectors(v, q).normalize();
      v.copy(q).addScaledVector(n, r);
      position.setXYZ(i, v.x, v.y, v.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03066AmortecedorMassaPredioV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, x = 0, y = 0, z = 0) {
      const obj = new T.Group();
      obj.position.set(x, y, z);
      pai.add(obj);
      return obj;
    }
    const p = Object.fromEntries(partes.map(id => {
      const obj = grupo(g);
      obj.name = id;
      return [id, obj];
    }));
    const materiais = new Map(), geometrias = new Set(), formas = new Map();
    const aco = { roughness: .53, metalness: .26 };
    const vidro = { opacity: .38, transparent: true, depthWrite: false, side: T.DoubleSide };
    function forma(chave, construir) {
      if (!formas.has(chave)) formas.set(chave, construir());
      return formas.get(chave);
    }
    function material(cor, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .77, metalness: .06, ...op }));
      }
      return materiais.get(chave);
    }
    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = true;
      pai.add(m);
      return m;
    }
    function caixa(pai, cor, w, h, d, x, y, z, r = .035, op = {}) {
      return malha(pai, forma(['bloco', w, h, d, r].join(), () => bloco(T, w, h, d, r)), cor, x, y, z, op);
    }
    function cilindro(pai, cor, r, l, x, y, z, eixo = 'z', seg = 24, rBaixo = r, op = aco) {
      const geo = forma(['cil', r, rBaixo, l, seg].join(), () => new T.CylinderGeometry(r, rBaixo, l, seg));
      const m = malha(pai, geo, cor, x, y, z, op);
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      return m;
    }
    function esfera(pai, cor, x, y, z, sx, sy, sz, op = {}) {
      const geo = forma('esfera', () => new T.SphereGeometry(1, 14, 9));
      const m = malha(pai, geo, cor, x, y, z, op);
      m.scale.set(sx, sy, sz);
      return m;
    }
    function anel(pai, cor, r, esp, x, y, z, eixo = 'z', ang = TAU) {
      const geo = forma(['anel', r, esp, ang].join(), () => new T.TorusGeometry(r, esp, 6, 26, ang));
      const m = malha(pai, geo, cor, x, y, z, aco);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    const vetor = a => new T.Vector3(...a);
    const yUnitario = new T.Vector3(0, 1, 0);
    function estender(m, a, b) {
      const A = vetor(a), B = vetor(b), direcao = B.clone().sub(A);
      m.position.copy(A).lerp(B, .5);
      m.scale.y = direcao.length();
      m.quaternion.setFromUnitVectors(yUnitario, direcao.normalize());
    }
    function barra(pai, cor, w, d, a, b) {
      const m = caixa(pai, cor, w, 1, d, 0, 0, 0);
      estender(m, a, b);
      return m;
    }
    function haste(pai, cor, raio, a, b, op = aco) {
      const m = cilindro(pai, cor, raio, 1, 0, 0, 0, 'y', 10, raio, op);
      estender(m, a, b);
      return m;
    }
    const pino = (pai, x, y, z, eixo = 'z', r = .047) => cilindro(pai, C.metal, r, .036, x, y, z, eixo, 6);
    function berco(w, d) {
      for (const z of [-d / 2, d / 2]) {
        caixa(p.base, C.petroleo, w, .17, .21, 0, .085, z);
        caixa(p.base, C.salvia, w - .16, .034, .16, 0, .183, z);
      }
      for (const x of [-w * .43, w * .43]) {
        caixa(p.base, C.petroleo, .21, .16, d, x, .085, 0);
        for (const z of [-d / 2, d / 2]) pino(p.base, x, .218, z, 'y');
      }
    }
    function relogio(pai, x, y, z, r, suporteY = .24) {
      const q = grupo(pai, x, y, z);
      barra(pai, C.petroleo, .09, .12, [x, suporteY, z - .12], [x, y, z - .12]);
      cilindro(q, C.petroleo, r, .14, 0, 0, 0);
      cilindro(q, C.creme, r * .86, .025, 0, 0, .077);
      anel(q, C.cobre, r * .92, .018, 0, 0, .081);
      for (let i = 0; i < 9; i++) {
        const a = lerp(-2.15, 2.15, i / 8);
        const marca = caixa(q, i > 6 ? C.brasa : C.petroleo, .022, r * .13, .018,
          Math.sin(a) * r * .7, Math.cos(a) * r * .7, .101);
        marca.rotation.z = -a;
      }
      const ponteiro = grupo(q, 0, 0, .126);
      caixa(ponteiro, C.vermelho, .035, r * .8, .023, 0, r * .26, 0);
      cilindro(q, C.cobre, r * .16, .033, 0, 0, .151);
      return ponteiro;
    }
    function lerRelogio(ponteiro, nivel) {
      ponteiro.rotation.z = lerp(2.08, -2.08, limitar(nivel, 0, 1));
    }
    berco(3.25, 1.82);
    caixa(p.fundacao, C.petroleo, 1.91, .16, 1.47, -.21, .214, -.08);
    caixa(p.fundacao, C.salvia, 1.69, .107, 1.33, -.21, .344, -.08);
    for (const x of [-.96, .54]) for (const z of [-.57,.50]) {
      caixa(p.fundacao, C.metal, .214, .058, .212, x, .417, z);
      pino(p.fundacao, x, .466, z, 'y');
    }
    const pisos = [ .46, .86, 1.25, 1.64, 2.03, 2.42, 2.81 ];
    const pavimentos = [], fachada = [], pilares = [], contraventamentos = [];
    for (const y of pisos) {
      const q = grupo(p.lajes, -.21, y, -.06);
      caixa(q, C.metal, 1.79, .104, 1.30, 0, 0, 0);
      caixa(q, C.salvia, 1.76, .067, 1.28, 0, -.074, 0);
      caixa(q, C.amarelo, 1.75, .043, .077, 0, -.018, .65);
      for (const x of [-.68, -.33, .31, .68]) pino(q, x, -.018, .705, 'z', .020);
      pavimentos.push([q,y]);
    }
    for (let i = 0; i < pisos.length-1; i++) {
      const a = pisos[i], b = pisos[i+1], y = (a+b)/2;
      for (const x of [-.94, .52]) for (const z of [-.57, .46]) {
        const pa = [x,a,z], pb = [x,b,z];
        pilares.push([barra(p.pilares, C.petroleo, .132, .139, pa, pb),pa,pb]);
      }
      for (const [ax,bx] of [[-.91,.50],[.50,-.91]]) {
        const pa = [ax,a,-.59], pb = [bx,b,-.59];
        contraventamentos.push([haste(p.contraventos, C.cobre, .028, pa, pb),pa,pb]);
      }
      const q = grupo(p.fachada, -.21, y, -.522);
      for (const x of [-.50,-.16,.18,.52]) {
        caixa(q, C.azul, .27, .255, .044, x, 0, 0, .024, vidro);
        caixa(q, C.metal, .026, .28, .057, x-.155, 0, .03);
        caixa(q, C.salvia, .28, .025, .067, x, -.130, .031);
      }
      caixa(q, C.salvia, .064, .28, .073, .68, 0, .029);
      caixa(q, C.salvia, .052, .265, .869, -.706, .005, .455, .024, vidro);
      caixa(q, C.salvia, .064, .037, .935, -.729, -.128, .421);
      for (const x of [-.66, -.39]) {
        caixa(q, C.azul, .246, .277, .031, x, .007, 1.135, .018, vidro);
        caixa(q, C.metal, .025, .299, .047, x-.128, .006, 1.144);
      }
      caixa(q,C.amarelo,.029,.285,.041,-.251,0,1.143);
      fachada.push([q,y]);
    }

    const topo = grupo(p.casa, -.21, 2.83, -.06);
    for (const x of [-.75,.75]) {
      caixa(topo, C.petroleo, .126, .933, .128, x, .472, -.53);
      caixa(topo, C.salvia, .120, .934, .128, x, .472, .49);
      caixa(topo, C.amarelo, .058, .927, .095, x, .472, .571);
      for (const y of [.12,.86]) pino(topo,x,y,.635,'z',.038);
    }
    caixa(topo, C.salvia, 1.74, .133, 1.29, 0, .971, .01);
    caixa(topo, C.amarelo, 1.69, .041, .086, 0, .986, .672);
    caixa(topo, C.petroleo, 1.48, .059, .25, 0, 1.064, -.325);
    for (const x of [-.60, -.33, -.06, .21, .48]) caixa(topo, C.metal, .031, .047, .21, x, 1.10, -.33);
    const suspensao = grupo(p.suspensao, -.21, 3.695, .12);
    cilindro(suspensao, C.metal, .125, .37, 0, 0, -.10);
    anel(suspensao, C.cobre, .10, .018, 0, 0, .089);
    caixa(suspensao, C.petroleo, .34, .096, .37, 0, .125, -.08);
    cilindro(suspensao, C.salvia, .122, .204, 0, -.034, .208);
    anel(suspensao, C.cobre, .102, .022, 0, -.034, .323);
    pino(suspensao, 0, -.034, .354, 'z', .061);
    const pendulo = grupo(p.hastes, -.21, 3.675, .12);
    for (const z of [-.20,.19]) haste(pendulo, C.metal, .04, [0,0,z], [0,-.44,z]);
    const massa = grupo(p.massa, -.21, 3.18, .12);
    caixa(massa, C.cobre, .52, .27, .46, 0, 0, 0, .047);
    for (const y of [-.088, .088]) caixa(massa, C.amarelo, .535, .039, .47, 0, y, 0);
    for (const x of [-.16,.16]) pino(massa, x, 0, .247, 'z', .041);

    const amortecedores = [];
    for (const lado of [-1,1]) {
      const a = [lado*.69, .25, .49], b = [lado*.25, .31, .37];
      const cilindroAmort = haste(p.amortecedores, C.cobre, .074, a, b);
      const hasteAmort = haste(p.amortecedores, C.metal, .037, a, b);
      const artic = esfera(p.amortecedores, C.salvia, 0, 0, 0, .081, .074, .073);
      amortecedores.push([cilindroAmort, hasteAmort, artic, lado]);
    }
    const ponteiro = relogio(p.indicador, 1.16, 2.46, .80, .269, .25);

    const poses = [];
    g.traverse(obj => {
      if (obj.isMesh) poses.push([obj, obj.position.clone(), obj.quaternion.clone(), obj.scale.clone()]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, orientacao, tamanho] of poses) {
        m.position.copy(pos);
        m.quaternion.copy(orientacao);
        m.scale.copy(tamanho);
        m.visible = true;
      }
      const deslocamento = y => e.oscilacao * (Math.max(0,y-.43)/3.47)**1.47;
      for (const [q,y] of [...pavimentos,...fachada]) q.position.x = -.21 + deslocamento(y);
      for (const [m,a,b] of [...pilares,...contraventamentos]) {
        estender(m, [a[0]+deslocamento(a[1]),a[1],a[2]], [b[0]+deslocamento(b[1]),b[1],b[2]]);
      }
      topo.position.x = -.21 + deslocamento(3.53);
      suspensao.position.x = pendulo.position.x = topo.position.x;
      pendulo.rotation.z = e.contra;
      massa.position.set(pendulo.position.x + .50*Math.sin(e.contra), 3.675-.50*Math.cos(e.contra), .12);
      massa.rotation.z = e.contra;
      for (const [cil, hasteAmort, artic, lado] of amortecedores) {
        const a = [topo.position.x+lado*.68, 3.055, .45];
        const b = [massa.position.x+lado*.24, massa.position.y-.035, .349];
        const meio = a.map((v,i) => lerp(v,b[i],.58));
        estender(cil,a,meio);
        estender(hasteAmort,meio,b);
        artic.position.set(...a);
      }
      lerRelogio(ponteiro, e.leitura);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const obj = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return obj ? new T.Box3().setFromObject(obj).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03066AmortecedorMassaPredioV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03066AmortecedorMassaPredioV1"]=a;})();
;(function(){if(typeof K["MPM03066AmortecedorMassaPredioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03066AmortecedorMassaPredioV1",true);
