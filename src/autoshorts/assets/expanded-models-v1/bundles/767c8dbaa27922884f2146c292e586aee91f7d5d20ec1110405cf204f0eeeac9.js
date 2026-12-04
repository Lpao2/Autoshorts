;(function(){if(Object.hasOwn(K,"MPM03061ComandosVooV1")||Object.hasOwn(window,"MPM03061ComandosVooV1"))throw Error("Expanded namespace occupied: "+"MPM03061ComandosVooV1");})();
/* Acervo 3D: MPM03061ComandosVooV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03061ComandosVooV1 && root.MPM03061ComandosVooV1 !== api) throw Error('namespace ocupado'); root.MPM03061ComandosVooV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "fuselagem", "cabine", "manche", "pedais", "polias", "cabos", "deriva", "leme", "profundor", "indicador", "fluxo"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["comando", "profundor", "leme"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'cabo_afrouxado']);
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
    const arfagem = ativo ? Math.sin(tempo * 2.3) : 0;
    const guinada = ativo ? Math.sin(tempo * 1.45 + .4) : 0;
    return { arfagem, guinada, falhou, ativo };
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
    g.name = nome || 'MPM03061ComandosVooV1';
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
    function haste(pai, cor, raio, a, b, op = aco) {
      const m = cilindro(pai, cor, raio, 1, 0, 0, 0, 'y', 10, raio, op);
      estender(m, a, b);
      return m;
    }
    function perfil(pai, cor, pontos, z, d, chanfro = .025, op = {}) {
      const shape = new T.Shape();
      for (const [i, [x, y]] of pontos.entries()) {
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const geo = new T.ExtrudeGeometry(shape, {
        depth: d, bevelEnabled: chanfro > 0, bevelThickness: chanfro,
        bevelSize: chanfro, bevelSegments: 1, curveSegments: 2,
      });
      return malha(pai, geo, cor, 0, 0, z, op);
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
    berco(4.65, 1.63);
    for (const x of [-1.52, 1.34]) {
      const topo = x < 0 ? .86 : 1.11;
      caixa(p.base, C.petroleo, .24, topo - .14, .30, x, (topo + .14) / 2, -.15);
      caixa(p.base, C.salvia, .36, .071, .42, x, topo, -.18);
      barra(p.base, C.salvia, .13, .17, [x - .23, .19, -.59], [x, .77, -.2]);
    }
    // Casca lateral afastada para deixar visíveis os caminhos paralelos dos cabos.
    const casco = [[-2.22, 1.03], [-2.03, 1.60], [-1.40, 1.80], [-.98, 1.55],
      [1.63, 1.55], [2.19, 1.72], [2.28, 1.41], [1.46, 1.14], [-1.77, .79]];
    perfil(p.fuselagem, C.salvia, casco, -.60, .11, .048);
    for (const z of [-.45, .41]) {
      barra(p.fuselagem, z > 0 ? C.amarelo : C.petroleo, .062, .077, [-2.15, .99, z], [-1.77, .80, z]);
      barra(p.fuselagem, z > 0 ? C.amarelo : C.petroleo, .064, .083, [-1.77, .80, z], [2.25, 1.40, z * .67]);
    }
    for (const [i, x] of [-1.90, -1.54, -1.10, -.67, -.25, .19, .63, 1.07, 1.54, 1.99].entries()) {
      barra(p.fuselagem, C.metal, .037, .046, [x, .94 + Math.max(0, x) * .18, -.46],
        [x + .09, i < 3 ? 1.62 : 1.47, -.46]);
      pino(p.fuselagem, x, .93 + Math.max(0, x) * .14, -.42, 'z', .028);
    }
    const vidroCabine = [[-1.83, 1.62], [-1.47, 2.22], [-.79, 2.24], [-.43, 1.62]];
    perfil(p.cabine, C.azul, vidroCabine, -.43, .028, 0, vidro);
    for (let i = 0; i < vidroCabine.length - 1; i++) {
      barra(p.cabine, C.metal, .056, .062, [...vidroCabine[i], -.38], [...vidroCabine[i+1], -.38]);
    }
    caixa(p.cabine, C.petroleo, .57, .16, .55, -.97, 1.12, -.06);
    const encosto = caixa(p.cabine, 0xa8876d, .16, .55, .54, -.72, 1.38, -.06);
    encosto.rotation.z = .19;
    caixa(p.cabine, 0xa8876d, .43, .10, .46, -1.01, 1.245, -.06);

    const manche = grupo(p.manche, -1.56, 1.14, .29);
    cilindro(manche, C.petroleo, .118, .08, 0, 0, 0, 'y', 12);
    haste(manche, C.metal, .055, [0, 0, 0], [-.095, .62, 0]);
    caixa(manche, C.escuro, .13, .24, .14, -.108, .60, 0);
    esfera(manche, C.brasa, -.12, .728, .025, .036, .028, .035);
    const pedal = grupo(p.pedais, -1.92, 1.16, .14);
    for (const z of [-.12, .16]) {
      haste(pedal, C.metal, .027, [.11, -.18, z], [0, .05, z]);
      const placa = caixa(pedal, C.petroleo, .09, .25, .15, 0, .07, z);
      placa.rotation.z = .30;
      for (const y of [.02, .085, .145]) caixa(pedal, C.metal, .032, .017, .14, -.05, y, z);
    }
    const pontos = [[-1.45, 1.25, .35], [-.55, 1.34, .40], [.48, 1.40, .41],
      [1.46, 1.57, .40], [2, 1.81, .29]];
    const polias = [];
    for (const [x, y, z] of pontos.slice(1, -1)) {
      caixa(p.polias, C.petroleo, .2, .27, .14, x, y, z - .15);
      const q = grupo(p.polias, x, y, z);
      cilindro(q, C.metal, .146, .10, 0, 0, 0);
      anel(q, C.cobre, .114, .022, 0, 0, .057);
      caixa(q, C.petroleo, .034, .16, .027, 0, 0, .07);
      pino(q, 0, 0, .097);
      polias.push(q);
    }
    for (const [indice, off] of [-.09, .105].entries()) {
      const c = pontos.map(([x,y,z]) => [x, y + off, z + .035]);
      tubo(p.cabos, indice ? C.cobre : C.azul, .026, c, aco);
    }
    const curso = curva(pontos.map(([x, y, z]) => [x, y + .106, z + .075]));
    const terminais = particulas(p.fluxo, 10, C.amarelo, .038, 0);

    const deriva = [[1.07, 1.52], [1.53, 2.49], [1.94, 2.61], [1.94, 1.52]];
    perfil(p.deriva, C.salvia, deriva, -.38, .13, .05);
    for (const y of [1.72, 1.99, 2.25, 2.44]) {
      barra(p.deriva, C.metal, .035, .032, [1.46 + (y - 1.72) * .30, y, -.205], [1.9, y, -.205]);
      pino(p.deriva, 1.87, y, -.171, 'z', .027);
    }
    const leme = grupo(p.leme, 1.99, 1.54, -.29);
    perfil(leme, C.cobre, [[0, 0], [0, 1.07], [.24, .98], [.36, .63], [.29, .07]], -.064, .10, .033);
    for (const y of [.20, .52, .84]) anel(leme, C.metal, .062, .014, 0, y, 0, 'y');
    barra(p.deriva, C.amarelo, .042, .06, [1.96, 1.57, -.19], [1.96, 2.57, -.19]);

    const profundor = grupo(p.profundor, 1.61, 1.77, .08);
    for (const z of [-.59, .58]) {
      caixa(p.profundor, C.salvia, .63, .09, .64, 1.27, 1.77, z, .038);
      caixa(profundor, C.azul, .39, .079, .65, .19, 0, z, .033);
      caixa(profundor, C.metal, .33, .023, .051, .19, .047, z + Math.sign(z) * .28);
      pino(profundor, .058, .056, z, 'y', .036);
    }
    const indicador = relogio(p.indicador, -2.0, 2.08, .40, .23, 1.14);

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
      manche.rotation.z = -.31 * e.arfagem;
      pedal.rotation.y = .33 * e.guinada;
      profundor.rotation.z = e.falhou ? 0 : .35 * e.arfagem;
      leme.rotation.y = .42 * e.guinada;
      for (const [i, q] of polias.entries()) q.rotation.z = (i % 2 ? -1 : 1) * e.arfagem * .7;
      mover(terminais, curso, .11 * e.arfagem, 0, e.ativo && !e.falhou);
      lerRelogio(indicador, .5 + profundor.rotation.z);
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
;(function(){const a=window["MPM03061ComandosVooV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03061ComandosVooV1"]=a;})();
;(function(){if(typeof K["MPM03061ComandosVooV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03061ComandosVooV1",true);
