;(function(){if(Object.hasOwn(K,"MPM03064PonteEstaiadaV1")||Object.hasOwn(window,"MPM03064PonteEstaiadaV1"))throw Error("Expanded namespace occupied: "+"MPM03064PonteEstaiadaV1");})();
/* Acervo 3D: MPM03064PonteEstaiadaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03064PonteEstaiadaV1 && root.MPM03064PonteEstaiadaV1 !== api) throw Error('namespace ocupado'); root.MPM03064PonteEstaiadaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "fundacoes", "encontros", "torre", "travessas", "tabuleiro", "ancoragens", "estais", "carga", "indicador"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["pista", "fundacao"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'carga_parada']);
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
    const fase = ativo && !falhou ? .5 - .5 * Math.cos(tempo * 1.12) : .14;
    const x = lerp(-2.27, 2.22, fase);
    const carga = ativo ? .58 + .42 * c.comando : 0;
    return { x, carga };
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
    g.name = nome || 'MPM03064PonteEstaiadaV1';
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
    berco(5.72, 1.74);
    const torreX = -.66, pista = 1.48;
    for (const x of [-2.60, torreX, 2.56]) {
      caixa(p.fundacoes, C.salvia, x === torreX ? .90 : .39, .16, 1.35, x, .23, -.035);
      for (const z of [-.52, .50]) pino(p.fundacoes, x, .337, z, 'y', .045);
    }
    for (const x of [-2.60, 2.56]) {
      caixa(p.encontros, C.petroleo, .28, 1.02, 1.17, x, .81, -.04);
      caixa(p.encontros, C.metal, .31, .072, 1.16, x, 1.34, -.04);
      for (const z of [-.37, -.08, .22, .49]) {
        caixa(p.encontros, C.salvia, .11, .70, .074, x, .81, z);
        pino(p.encontros, x, 1.23, z, 'y', .026);
      }
    }
    for (const z of [-.54, .54]) {
      barra(p.torre, C.petroleo, .235, .25, [torreX, .29, z], [torreX, 1.39, z * 1.20]);
      barra(p.torre, C.salvia, .20, .218, [torreX, 1.39, z * 1.20], [torreX, 3.21, z * .30]);
      barra(p.torre, C.metal, .071, .065, [torreX+.126, 1.48, z * 1.13], [torreX+.126, 3.17, z*.30]);
      for (const y of [1.00, 1.47, 2.04, 2.59]) pino(p.torre, torreX+.127, y,
        y > 1.48 ? z * lerp(1.13, .30, (y-1.48)/1.69) : z, 'x', .035);
    }
    caixa(p.torre, C.salvia, .29, .24, .49, torreX, 3.35, 0);
    caixa(p.torre, C.amarelo, .33, .045, .53, torreX, 3.49, 0);
    for (const y of [1.19, 2.13]) caixa(p.travessas, C.metal, .25, .118, y > 2 ? .85 : 1.33, torreX, y, 0);
    for (const z of [-.50, .50]) pino(p.travessas, torreX + .146, 1.18, z, 'x', .047);

    const perfilX = [-2.60, -2.16, -1.71, -1.23, -.66, -.15, .39, .94, 1.49, 2.03, 2.56];
    const paineis = [];
    for (let i = 0; i < perfilX.length - 1; i++) {
      const a = perfilX[i], b = perfilX[i+1], centro = (a+b)*.5, w = b-a;
      const q = grupo(p.tabuleiro, centro, pista, 0);
      caixa(q, C.petroleo, w+.005, .143, 1.27, 0, -.066, 0);
      caixa(q, 0x778785, w-.012, .052, 1.08, 0, .029, 0);
      caixa(q, C.amarelo, w-.023, .033, .074, 0, -.026, .636);
      caixa(q, C.creme, w*.40, .013, .039, 0, .061, .018);
      paineis.push([q, centro]);
      for (const z of [-.587, .587]) {
        caixa(q, C.metal, w+.004, .049, .049, 0, .174, z);
        caixa(q, C.salvia, .044, .134, .046, -.36*w, .119, z);
        caixa(p.travessas, C.salvia, .044, .080, .093, centro, 1.317, z);
      }
    }
    const estais = [], ancoras = [];
    // A cor de cada estai responde à aproximação da carga do seu ponto de ancoragem.
    for (const x of [-2.34, -1.86, -1.39, -.09, .48, 1.04, 1.59, 2.20]) {
      const dist = Math.abs(x-torreX);
      const yTopo = 2.43 + Math.min(.83, dist*.37);
      const zTopo = lerp(.648, .162, (yTopo - 1.39) / 1.82);
      const corEstai = material(C.azul, aco).clone();
      materiais.set(`estai:${x}`, corEstai);
      for (const lado of [-1, 1]) {
        const a = [torreX + Math.sign(x-torreX) * .12, yTopo, lado * zTopo];
        const b = [x, 1.62, lado * .584];
        const cabo = haste(p.estais, C.azul, lado > 0 ? .029 : .021, a, b);
        cabo.material = corEstai;
        estais.push([cabo, a, b]);
        const q = grupo(p.ancoragens, ...b);
        caixa(q, C.cobre, .139, .102, .117, 0, 0, 0);
        pino(q, 0, 0, .07, 'z', .038);
        ancoras.push([q, x]);
      }
    }
    const carrinho = grupo(p.carga, -2.27, 1.59, .05);
    caixa(carrinho, C.cobre, .54, .095, .48, 0, .14, 0);
    caixa(carrinho, C.laranja, .24, .228, .455, .23, .233, 0, .049);
    caixa(carrinho, 0x7ba3b2, .25, .101, .388, .30, .278, 0);
    caixa(carrinho, C.salvia, .33, .19, .40, -.11, .268, 0);
    for (const x of [-.21, .22]) for (const z of [-.244, .244]) {
      cilindro(carrinho, C.escuro, .086, .067, x, .064, z, 'z', 12);
      cilindro(carrinho, C.metal, .044, .078, x, .064, z, 'z', 12);
    }
    const ponteiro = relogio(p.indicador, 2.13, 2.43, .60, .245, 1.64);
    const frio = new T.Color(C.azul), quente = new T.Color(C.brasa);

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
      const flecha = x => -.092 * e.carga * Math.exp(-((x-e.x)**2) / .64);
      for (const [q, x] of paineis) {
        q.position.y = pista + flecha(x);
        q.rotation.z = Math.atan2(flecha(x+.19)-flecha(x-.19), .38);
      }
      for (const [q, x] of ancoras) q.position.y = 1.62 + flecha(x);
      for (const [cabo, a, b] of estais) {
        estender(cabo, a, [b[0], b[1]+flecha(b[0]), b[2]]);
        const tracao = .12 + .88 * e.carga * Math.exp(-((b[0]-e.x)**2)/.36);
        cabo.material.color.copy(frio).lerp(quente, tracao);
      }
      carrinho.position.set(e.x, pista + .061 + flecha(e.x), .05);
      carrinho.rotation.z = Math.atan2(flecha(e.x+.19)-flecha(e.x-.19), .38);
      lerRelogio(ponteiro, -flecha(1.58) * 10.6);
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
;(function(){const a=window["MPM03064PonteEstaiadaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03064PonteEstaiadaV1"]=a;})();
;(function(){if(typeof K["MPM03064PonteEstaiadaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03064PonteEstaiadaV1",true);
