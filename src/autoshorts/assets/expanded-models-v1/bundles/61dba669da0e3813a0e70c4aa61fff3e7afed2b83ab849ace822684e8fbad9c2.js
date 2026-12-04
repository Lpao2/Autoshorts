;(function(){if(Object.hasOwn(K,"MPM03062TuboPitotVelocimetroV1")||Object.hasOwn(window,"MPM03062TuboPitotVelocimetroV1"))throw Error("Expanded namespace occupied: "+"MPM03062TuboPitotVelocimetroV1");})();
/* Acervo 3D: MPM03062TuboPitotVelocimetroV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03062TuboPitotVelocimetroV1 && root.MPM03062TuboPitotVelocimetroV1 !== api) throw Error('namespace ocupado'); root.MPM03062TuboPitotVelocimetroV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "sonda", "estatica", "linha_total", "linha_estatica", "carcaca", "capsula", "alavanca", "indicador", "fluxo"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["entrada_pitot", "tomada_estatica", "velocidade_indicada"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'pitot_obstruido']);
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
    const velocidade = ativo ? .58 + .37 * Math.sin(tempo * 1.22) : 0;
    const diferenca = falhou ? .17 : velocidade ** 2;
    return { velocidade, diferenca, tempo, ativo, falhou };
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
    g.name = nome || 'MPM03062TuboPitotVelocimetroV1';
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
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(vetor));
    }
    function tubo(pai, cor, r, pontos, op = {}, seg = 20) {
      return malha(pai, new T.TubeGeometry(curva(pontos), seg, r, 7, false), cor, 0, 0, 0, op);
    }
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
    function particulas(pai, n, cor, tamanho, brilho = .22) {
      const geo = forma('particula', () => new T.IcosahedronGeometry(1, 0));
      const op = brilho ? { emissive: cor, emissiveIntensity: brilho } : {};
      return Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, op)).map(m => {
        m.scale.setScalar(tamanho);
        return m;
      });
    }
    function mover(lista, caminho, fase, abertura, visivel) {
      for (const [i, m] of lista.entries()) {
        const u = ciclo(fase + i / lista.length);
        caminho.getPoint(u, m.position);
        m.position.z += abertura * Math.sin(i * 2.4 + u * 6);
        m.rotation.set(u * 8, i * .7 + u * 4, u * 3);
        m.visible = visivel;
      }
    }
    berco(4.1, 1.61);
    for (const x of [-1.43, .19, 1.53]) {
      caixa(p.base, C.petroleo, .19, 1.03, .22, x, .69, -.37);
      barra(p.base, C.salvia, .13, .15, [x + .24, .22, -.55], [x, 1.17, -.38]);
    }
    caixa(p.base, C.salvia, 3.25, .13, .27, .13, 1.18, -.35);

    // A sonda abre longitudinalmente para +Z, e a tomada frontal continua vazada.
    const concha = malha(p.sonda, new T.CylinderGeometry(.23, .23, 1.38, 26, 1, true,
      Math.PI / 2, Math.PI), C.metal, -1.29, 2.59, .22, { ...aco, side: T.DoubleSide });
    concha.rotation.z = -Math.PI / 2;
    for (const y of [2.37, 2.81]) {
      barra(p.sonda, C.amarelo, .049, .046, [-2.0, y, .226], [-.63, y, .226]);
    }
    anel(p.sonda, C.cobre, .215, .044, -1.99, 2.59, .22, 'x');
    anel(p.sonda, C.petroleo, .167, .022, -2.015, 2.59, .22, 'x');
    cilindro(p.sonda, C.salvia, .26, .14, -.58, 2.59, .22, 'x');
    caixa(p.sonda, C.salvia, .19, .32, .41, -.56, 2.29, .04);
    barra(p.sonda, C.metal, .11, .14, [-.55, 2.23, -.10], [-.93, 1.24, -.28]);
    for (const x of [-1.55, -1.22, -.89]) pino(p.sonda, x, 2.78, .182, 'z', .032);

    caixa(p.estatica, C.salvia, .76, .62, .17, -1.24, 1.71, .04, .075);
    caixa(p.estatica, C.metal, .69, .24, .12, -1.24, 1.73, .15);
    for (const z of [.212, .264]) anel(p.estatica, C.cobre, .105, .022, -1.24, 1.73, z);
    cilindro(p.estatica, C.petroleo, .076, .028, -1.24, 1.73, .224);
    for (const x of [-1.50, -.98]) for (const y of [1.49, 1.93]) pino(p.estatica, x, y, .14, 'z', .031);

    const linhaTotal = [[-.64, 2.59, .22], [-.36, 2.58, .27], [-.25, 2.36, .30],
      [-.24, 1.69, .31], [-.08, 1.47, .39], [.41, 1.47, .39]];
    const linhaEstatica = [[-1.24, 1.73, .27], [-1.04, 1.58, .36], [-.72, 1.42, .43],
      [-.65, .91, .46], [0, .86, .49], [.83, .96, .52], [1.02, 1.29, .44]];
    tubo(p.linha_total, C.cobre, .064, linhaTotal, aco);
    tubo(p.linha_estatica, C.azul, .064, linhaEstatica, aco);
    for (const [x, y, z] of [[-.62, 2.59, .22], [.37, 1.47, .39]]) cilindro(p.linha_total, C.metal, .10, .11, x, y, z, 'x', 8);
    for (const [x, y, z] of [[-.69, 1.09, .44], [1.00, 1.16, .46]]) cilindro(p.linha_estatica, C.metal, .089, .083, x, y, z, 'y', 8);

    caixa(p.carcaca, C.petroleo, 1.05, 1.04, .14, .71, 1.82, -.28);
    for (const x of [.23, 1.19]) {
      caixa(p.carcaca, C.salvia, .112, 1.00, .70, x, 1.82, .05);
      barra(p.carcaca, C.amarelo, .047, .065, [x, 1.35, .41], [x, 2.28, .41]);
      for (const y of [1.40, 2.23]) pino(p.carcaca, x, y, .453);
    }
    caixa(p.carcaca, C.metal, .96, .128, .71, .72, 1.33, .07);
    const capsula = grupo(p.capsula, .69, 1.47, .32);
    cilindro(capsula, C.cobre, .25, .087, 0, .02, 0, 'y');
    for (let i = 0; i < 7; i++) {
      cilindro(capsula, i % 2 ? C.cobre : C.amarelo, i % 2 ? .22 : .25, .043, 0, .066 + i * .046, 0, 'y');
    }
    cilindro(capsula, C.metal, .095, .14, 0, .42, 0, 'y');
    const alavanca = grupo(p.alavanca, .71, 2.09, .48);
    barra(alavanca, C.metal, .062, .073, [-.11, -.25, 0], [.35, .17, 0]);
    for (const [x,y] of [[-.1,-.23],[.15,0],[.35,.17]]) cilindro(alavanca, C.cobre, .061, .054, x, y, 0, 'z', 12);
    const ponteiro = relogio(p.indicador, 1.49, 2.60, .36, .45, 1.20);
    const ar = particulas(p.fluxo, 13, C.azul, .054);
    const entrada = curva([[-2.10, 2.59, .27], [-1.89, 2.59, .29], [-1.10, 2.59, .29], ...linhaTotal]);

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
      capsula.scale.y = .79 + .67 * e.diferenca;
      alavanca.rotation.z = .25 - e.diferenca * .58;
      mover(ar, entrada, e.tempo * (.22 + .16 * e.velocidade), .018, e.ativo && !e.falhou);
      lerRelogio(ponteiro, Math.sqrt(e.diferenca));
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
;(function(){const a=window["MPM03062TuboPitotVelocimetroV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03062TuboPitotVelocimetroV1"]=a;})();
;(function(){if(typeof K["MPM03062TuboPitotVelocimetroV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03062TuboPitotVelocimetroV1",true);
