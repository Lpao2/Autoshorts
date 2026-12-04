;(function(){if(Object.hasOwn(K,"MPM03065ArcoPedraChaveV1")||Object.hasOwn(window,"MPM03065ArcoPedraChaveV1"))throw Error("Expanded namespace occupied: "+"MPM03065ArcoPedraChaveV1");})();
/* Acervo 3D: MPM03065ArcoPedraChaveV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03065ArcoPedraChaveV1 && root.MPM03065ArcoPedraChaveV1 !== api) throw Error('namespace ocupado'); root.MPM03065ArcoPedraChaveV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "sapatas", "pilares", "impostas", "aduelas", "chave", "cimbre", "macacos", "carga", "indicador"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["coroa", "fundacoes"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'chave_suspensa']);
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
    const fase = ativo ? ciclo(tempo / 5.7) : 0;
    const suavizar = u => { const a = limitar(u, 0, 1); return a*a*(3-2*a); };
    const assentada = falhou ? 0 : suavizar(fase / .25);
    const retirado = falhou ? 0 : suavizar((fase - .26) / .26);
    const carregado = falhou ? 0 : suavizar((fase - .30) / .31);
    const retorno = suavizar((fase-.83)/.17);
    return { assentada: assentada*(1-retorno), retirado: retirado*(1-retorno), carregado: carregado*(1-retorno) };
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
    g.name = nome || 'MPM03065ArcoPedraChaveV1';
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
    berco(4.84, 1.78);
    const nascenca = 1.17, interno = 1.27, externo = 1.70;
    const calcarios = [0xc9bc9e, 0xc2af91, 0xd4c5a8, 0xb7a58d];
    for (const lado of [-1, 1]) {
      const x = lado * 1.56;
      caixa(p.sapatas, C.petroleo, .94, .15, 1.38, x, .24, 0);
      caixa(p.sapatas, C.metal, .74, .097, 1.21, x, .338, 0);
      for (const z of [-.51, .52]) pino(p.sapatas, x, .398, z, 'y', .051);
      for (let fila = 0; fila < 3; fila++) {
        const y = .48 + fila * .23;
        const larg = .64 + (2-fila)*.10;
        caixa(p.pilares, calcarios[(fila+lado+4)%4], larg, .214, 1.0, x, y, -.07, .034);
        for (let i = 0; i < 3; i++) {
          const w = larg / 3 - .012;
          caixa(p.pilares, calcarios[(i+2*fila+lado+4)%4], w, .214, .21,
            x + (i-1)*(w+.012), y, .485, .025);
        }
      }
      caixa(p.impostas, calcarios[2], .76, .23, 1.16, x-.063*lado, 1.058, 0, .028);
      caixa(p.impostas, C.amarelo, .74, .039, .062, x-.063*lado, 1.125, .583);
      for (const s of [-1,1]) pino(p.impostas, x + s*.24, 1.05, .572, 'z', .028);
    }
    function setor(a, b, min, max, centroY) {
      const pts = [];
      for (let i = 0; i <= 4; i++) {
        const t = lerp(a,b,i/4);
        pts.push([max*Math.cos(t), centroY+max*Math.sin(t)]);
      }
      for (let i = 4; i >= 0; i--) {
        const t = lerp(a,b,i/4);
        pts.push([min*Math.cos(t), centroY+min*Math.sin(t)]);
      }
      return pts;
    }
    const pedras = [];
    for (let i = 0; i < 13; i++) {
      const a = i*Math.PI/13 + .008;
      const b = (i+1)*Math.PI/13 - .008;
      const chave = i === 6, cor = chave ? C.amarelo : calcarios[(i*7)%4];
      const q = grupo(chave ? p.chave : p.aduelas);
      const face = perfil(q, cor, setor(a,b,interno,externo+(chave?.035:0),nascenca), -.585, 1.12, .010);
      const faixa = perfil(q, C.amarelo, setor(a,b,interno+.009,interno+.047,nascenca), .548, .029, .004);
      faixa.material = material(C.amarelo);
      const corPedra = material(cor).clone();
      materiais.set(`aduela:${i}`, corPedra);
      face.material = corPedra;
      pedras.push([q, face, new T.Color(cor)]);
    }

    const cimbre = grupo(p.cimbre);
    for (const z of [-.43, .39]) {
      perfil(cimbre, 0x9a795a, setor(.035, Math.PI-.035, 1.10, 1.248, nascenca), z, .13, .013);
      barra(cimbre, 0xa88560, .116, .14, [-1.20, 1.19, z + .07], [1.20, 1.19, z+.07]);
      for (const x of [-.86, 0, .86]) {
        const y = nascenca + Math.sqrt(1.14**2 - x*x);
        barra(cimbre, 0xb68e65, .115, .135, [x, 1.19, z+.066], [x, y, z+.066]);
        pino(cimbre, x, y-.045, z+.156, 'z', .038);
        pino(cimbre, x, 1.19, z+.156, 'z', .037);
      }
      for (const lado of [-1,1]) barra(cimbre, 0x947455, .082, .099,
        [lado*.84, 1.20, z+.14], [lado*.32, 2.18, z+.14]);
    }
    for (const x of [-.85, 0, .85]) caixa(cimbre, 0x947455, .12, .11, .85, x, 1.14, .06);
    for (const x of [-.66, .66]) {
      caixa(p.macacos, C.petroleo, .34, .10, .89, x, .227, 0);
      cilindro(p.macacos, C.salvia, .118, .41, x, .48, .28, 'y', 14);
      for (const y of [.34, .56, .66]) anel(p.macacos, C.cobre, .12, .015, x, y, .28, 'y');
    }
    const hastes = [-.66,.66].map(x => haste(p.macacos,C.metal,.06,[x,.62,.28],[x,1.10,.28]));
    const carga = grupo(p.carga, 0, 2.982, 0);
    caixa(carga, C.cobre, .66, .095, .53, 0, -.02, .03);
    caixa(carga, C.petroleo, .46, .189, .40, 0, .105, .03);
    anel(carga, C.cobre, .103, .034, 0, .25, .03);
    const medidor = relogio(p.indicador, 1.97, 2.28, .55, .245, .30);
    const compressao = new T.Color(0xc78c62);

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
      p.chave.position.y = .32 * (1-e.assentada);
      cimbre.position.y = -.46 * e.retirado;
      carga.position.y = 3.04 + .30 * (1-e.assentada) - .069 * e.carregado;
      for (const [i, hasteMovel] of hastes.entries()) {
        const x = i ? .66 : -.66;
        estender(hasteMovel, [x, .59, .28], [x, 1.095 + cimbre.position.y, .28]);
      }
      for (const [i, [, face, cor]] of pedras.entries()) {
        const ativacao = limitar(e.carregado * 2.0 - Math.abs(i-6)*.16, 0, 1);
        face.material.color.copy(cor).lerp(compressao, ativacao*.94);
      }
      lerRelogio(medidor, e.carregado);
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
;(function(){const a=window["MPM03065ArcoPedraChaveV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03065ArcoPedraChaveV1"]=a;})();
;(function(){if(typeof K["MPM03065ArcoPedraChaveV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03065ArcoPedraChaveV1",true);
