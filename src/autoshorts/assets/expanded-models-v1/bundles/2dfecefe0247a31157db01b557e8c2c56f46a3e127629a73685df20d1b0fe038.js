;(function(){if(Object.hasOwn(K,"MPM03084EnsiladeiraV1")||Object.hasOwn(window,"MPM03084EnsiladeiraV1"))throw Error("Expanded namespace occupied: "+"MPM03084EnsiladeiraV1");})();
/* Acervo 3D: MPM03084EnsiladeiraV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03084EnsiladeiraV1 && root.MPM03084EnsiladeiraV1 !== api) throw Error('namespace ocupado'); root.MPM03084EnsiladeiraV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "bandeja", "rolos", "camara", "rotor", "contrafaca", "bica", "defletor", "reboque", "carga", "indicador", "fluxo"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["entrada_milho", "descarga_reboque"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'alimentacao_travada']);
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
    const giro = falhou ? 0 : tempo * 10.5;
    const corte = !falhou && ativo;
    const deflexao = corte ? .13 + .12 * Math.sin(tempo * 1.63) : .12;
    const enchimento = corte ? .54 + .39 * ciclo(tempo / 9) : .35;
    return { giro, corte, deflexao, enchimento, tempo };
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
    g.name = nome || 'MPM03084EnsiladeiraV1';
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
    berco(4.93, 1.73);
    for (const x of [-1.65, -.44]) {
      for (const z of [-.53, .34]) {
        caixa(p.base, C.petroleo, .20, .96, .23, x, .645, z);
        barra(p.base, C.salvia, .13, .14, [x - .27, .23, z], [x, .99, z]);
        pino(p.base, x, .87, z + .14);
      }
    }
    caixa(p.base, C.salvia, 1.95, .14, 1.09, -1.04, 1.12, -.09);
    const bandeja = grupo(p.bandeja, -1.64, 1.76, .07);
    bandeja.rotation.z = -.25;
    caixa(bandeja, C.salvia, 1.45, .12, .92, -.25, 0, 0);
    for (const z of [-.451, .451]) {
      caixa(bandeja, C.petroleo, 1.44, .22, .079, -.25, .12, z);
      caixa(bandeja, C.amarelo, 1.44, .044, .09, -.25, .249, z);
      for (const x of [-.85, -.53, -.20, .14, .40]) pino(bandeja, x, .122, z + .043, 'z', .032);
    }
    for (let i = 0; i < 9; i++) caixa(bandeja, C.metal, .031, .036, .81, -.86 + i*.15, .081, 0);

    const rolos = [];
    for (const [x, y] of [[-1.29, 1.95], [-1.33, 1.64]]) {
      const q = grupo(p.rolos, x, y, .03);
      cilindro(q, C.cobre, .148, .77, 0, 0, 0, 'z', 16);
      for (let i = 0; i < 7; i++) {
        const nervura = grupo(q);
        nervura.rotation.z = i * TAU / 7;
        caixa(nervura, C.metal, .04, .036, .73, 0, .147, 0);
      }
      anel(q, C.amarelo, .125, .021, 0, 0, .41);
      pino(q, 0, 0, .472, 'z', .062);
      rolos.push(q);
    }

    const eixoX = -.57, eixoY = 1.77;
    cilindro(p.camara, C.salvia, .644, .17, eixoX, eixoY, -.44, 'z', 36);
    const parede = malha(p.camara, new T.CylinderGeometry(.61, .61, .81, 24, 1, true,
      -.20, 2.48), C.salvia, eixoX, eixoY, -.02, { ...aco, side: T.DoubleSide });
    parede.rotation.x = Math.PI / 2;
    const corte = malha(p.camara, new T.TorusGeometry(.615, .035, 7, 26, 2.48),
      C.amarelo, eixoX, eixoY, .39, aco);
    corte.rotation.z = -1.38;
    for (const a of [-1.29, -.65, -.03, .59, 1.02]) {
      pino(p.camara, eixoX + .635*Math.cos(a), eixoY + .635*Math.sin(a), .412, 'z', .036);
    }
    const rotor = grupo(p.rotor, eixoX, eixoY, -.005);
    cilindro(rotor, C.metal, .185, .85, 0, 0, 0, 'z', 18);
    for (const z of [-.34, .33]) {
      cilindro(rotor, C.petroleo, .418, .063, 0, 0, z, 'z', 22);
      anel(rotor, C.cobre, .313, .025, 0, 0, z + .034);
    }
    for (let i = 0; i < 6; i++) {
      const q = grupo(rotor);
      q.rotation.z = i * TAU / 6;
      const pa = caixa(q, C.cobre, .112, .14, .73, 0, .461, 0);
      pa.rotation.y = .11;
      const fio = caixa(q, C.claro, .045, .05, .75, -.068, .523, 0);
      fio.rotation.y = .11;
      pino(q, 0, .356, .377, 'z', .042);
    }
    cilindro(rotor, C.metal, .116, .16, 0, 0, .428);
    caixa(p.contrafaca, C.amarelo, .12, .084, .99, -1.104, 1.60, .092);
    for (const z of [-.28, 0, .29]) pino(p.contrafaca, -1.102, 1.666, z, 'y', .036);
    caixa(p.contrafaca, C.metal, .192, .086, .096, -1.104, 1.59, .598);
    pino(p.contrafaca, -1.104, 1.589, .656, 'z', .045);

    const canal = [[-.30, 2.30, -.06], [-.19, 2.84, -.06], [.06, 3.32, -.06],
      [.38, 3.52, -.06], [.82, 3.46, -.06], [1.19, 3.29, -.06]];
    const linhaBica = curva(canal);
    tubo(p.bica, C.petroleo, .206, canal, aco, 28);
    tubo(p.bica, C.amarelo, .035, canal.map(([x,y,z]) => [x, y + .145, z + .148]), aco, 25);
    tubo(p.bica, C.metal, .071, canal.map(([x,y,z]) => [x, y - .04, z - .17]), aco, 25);
    for (const u of [.1, .32, .59, .85]) {
      const pos = linhaBica.getPoint(u), tan = linhaBica.getTangent(u);
      const r = cilindro(p.bica, C.salvia, .229, .094, pos.x, pos.y, pos.z, 'y', 22);
      r.quaternion.setFromUnitVectors(yUnitario, tan.normalize());
      pino(p.bica, pos.x, pos.y, pos.z+.217, 'z', .035);
    }
    const defletor = grupo(p.defletor, 1.20, 3.28, -.06);
    caixa(defletor, C.salvia, .44, .09, .51, .12, -.052, 0);
    for (const z of [-.25, .25]) {
      caixa(defletor, C.amarelo, .44, .147, .051, .12, -.009, z);
      pino(defletor, 0, 0, z + .034, 'z', .036);
    }

    const corCarreta = 0x7e9a77;
    caixa(p.reboque, C.petroleo, 1.61, .13, 1.02, 1.55, .55, .04);
    caixa(p.reboque, corCarreta, 1.61, .59, .09, 1.55, .87, -.46);
    for (const x of [.77, 2.33]) {
      caixa(p.reboque, corCarreta, .093, .56, 1.05, x, .848, .03);
      caixa(p.reboque, C.amarelo, .073, .055, 1.08, x, 1.149, .03);
      caixa(p.reboque, C.petroleo, .10, .58, .12, x, .87, .55);
    }
    for (let i = 0; i < 7; i++) caixa(p.reboque, C.salvia, .044, .54, .047, .86 + .224*i, .86, -.395);
    for (const z of [-.56, .65]) {
      cilindro(p.reboque, C.escuro, .295, .184, 1.55, .34, z);
      cilindro(p.reboque, C.metal, .169, .205, 1.55, .34, z);
      anel(p.reboque, C.escuro, .248, .023, 1.55, .34, z + .094);
      pino(p.reboque, 1.55, .34, z + .125, 'z', .076);
    }
    const carga = grupo(p.carga, 1.54, .61, .05);
    for (let i = 0; i < 16; i++) {
      const u = (i % 8) / 7;
      esfera(carga, i%3 ? 0xaab271 : 0xc7b077, -.57 + 1.14*u, .071 + .042*Math.sin(Math.PI*u),
        i < 8 ? -.18 : .19, .19, .12 + .054*Math.sin(Math.PI*u), .221);
    }
    const ponteiro = relogio(p.indicador, -1.66, 2.59, .56, .225, 1.92);
    const folhas = particulas(p.fluxo, 10, 0x9bad64, .067, 0);
    const picado = particulas(p.fluxo, 25, 0xcbbb6e, .062, 0);
    const caminhoFolhas = curva([[-2.31, 2.03, .25], [-1.70, 1.94, .27], [-1.32, 1.79, .29], [-.82, 1.75, .32]]);
    const caminhoPicado = curva([[.19, 3.51, .13], [.77, 3.49, .18], [1.19, 3.30, .20],
      [1.50, 2.93, .22], [1.65, 2.37, .20], [1.68, 1.57, .19], [1.56, .92, .19]]);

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
      rotor.rotation.z = -e.giro;
      rolos[0].rotation.z = e.giro * .48;
      rolos[1].rotation.z = -e.giro * .48;
      defletor.rotation.z = -e.deflexao;
      carga.scale.y = e.enchimento * 2.1;
      mover(folhas, caminhoFolhas, e.tempo * .71, .12, e.corte);
      mover(picado, caminhoPicado, e.tempo * .64, .14, e.corte);
      lerRelogio(ponteiro, e.corte ? .59 + .24 * Math.sin(e.tempo * 2.6) : .07);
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
;(function(){const a=window["MPM03084EnsiladeiraV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03084EnsiladeiraV1"]=a;})();
;(function(){if(typeof K["MPM03084EnsiladeiraV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03084EnsiladeiraV1",true);
