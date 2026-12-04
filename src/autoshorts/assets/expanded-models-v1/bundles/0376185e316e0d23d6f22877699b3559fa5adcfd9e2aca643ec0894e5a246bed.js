;(function(){if(Object.hasOwn(K,"MPM03060PratoOscilanteHelicopteroV1")||Object.hasOwn(window,"MPM03060PratoOscilanteHelicopteroV1"))throw Error("Expanded namespace occupied: "+"MPM03060PratoOscilanteHelicopteroV1");})();
/* Acervo 3D: MPM03060PratoOscilanteHelicopteroV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03060PratoOscilanteHelicopteroV1 && root.MPM03060PratoOscilanteHelicopteroV1 !== api) throw Error('namespace ocupado'); root.MPM03060PratoOscilanteHelicopteroV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "caixa", "transmissao", "mastro", "prato", "atuadores", "rotor", "pas", "bieletas", "indicador"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["acionamento", "rotor"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'ciclico_travado']);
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
    const giro = tempo * 3.8;
    const inclinacao = ativo && !falhou ? .22 * Math.sin(tempo * 2.35) : 0;
    const coletivo = ativo ? .08 + .035 * Math.sin(tempo * 1.3) : .04;
    return { giro, inclinacao, coletivo };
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
    g.name = nome || 'MPM03060PratoOscilanteHelicopteroV1';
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
    berco(4.15, 1.65);
    for (const x of [-.75, .75]) {
      barra(p.base, C.petroleo, .22, .25, [x * 1.5, .19, -.56], [x, 1.17, -.52]);
      caixa(p.base, C.salvia, .45, .12, .73, x * 1.45, .25, -.38);
    }
    for (const z of [-.52, .48]) {
      caixa(p.caixa, C.salvia, 1.64, .16, .13, 0, .49, z);
      caixa(p.caixa, C.salvia, 1.48, .12, .13, 0, 1.17, z);
    }
    caixa(p.caixa, C.petroleo, 1.62, .72, .12, 0, .84, -.57);
    for (const x of [-.75, .75]) {
      caixa(p.caixa, C.salvia, .13, .65, .99, x, .83, -.035);
      barra(p.caixa, C.amarelo, .052, .054, [x, .54, .48], [x, 1.15, .48]);
      for (const y of [.57, 1.10]) pino(p.caixa, x, y, .556);
    }
    const motriz = grupo(p.transmissao, -.42, .83, .14);
    const movida = grupo(p.transmissao, .135, .89, .14);
    for (const [q, r, n] of [[motriz, .18, 10], [movida, .31, 17]]) {
      cilindro(q, C.cobre, r, .24, 0, 0, 0);
      anel(q, C.metal, r * .72, .026, 0, 0, .13);
      for (let i = 0; i < n; i++) {
        const dente = grupo(q);
        dente.rotation.z = TAU * i / n;
        caixa(dente, C.cobre, .079, .078, .22, 0, r, 0);
      }
      pino(q, 0, 0, .18, 'z', r * .29);
    }
    const mastro = grupo(p.mastro, 0, 0, 0);
    cilindro(mastro, C.metal, .13, 1.74, 0, 1.99, 0, 'y');
    for (const y of [1.24, 1.52, 2.35]) {
      cilindro(mastro, C.petroleo, .21, .082, 0, y, 0, 'y');
      anel(mastro, C.cobre, .169, .019, 0, y + .05, 0, 'y');
    }
    const prato = grupo(p.prato, 0, 1.91, 0);
    anel(prato, C.salvia, .55, .085, 0, -.07, 0, 'y');
    anel(prato, C.amarelo, .55, .034, 0, .035, 0, 'y');
    const pratoMovel = grupo(prato);
    anel(pratoMovel, C.metal, .43, .051, 0, .087, 0, 'y');
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      esfera(pratoMovel, C.cobre, Math.cos(a) * .46, .10, Math.sin(a) * .46, .09, .075, .09);
    }
    const atuadores = [];
    for (const [x, z] of [[-.61, .34], [.61, .34], [0, -.53]]) {
      const baixo = [x, 1.26, z];
      cilindro(p.atuadores, C.salvia, .093, .36, x, 1.43, z, 'y');
      atuadores.push([baixo, haste(p.atuadores, C.metal, .041, baixo, [x, 1.91, z])]);
      anel(p.atuadores, C.amarelo, .079, .013, x, 1.6, z, 'y');
    }
    const rotor = grupo(p.rotor, 0, 2.72, 0);
    cilindro(rotor, C.petroleo, .31, .24, 0, 0, 0, 'y', 12);
    cilindro(rotor, C.cobre, .19, .115, 0, .167, 0, 'y', 12, .24);
    const pas = [], links = [];
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4;
      const radial = grupo(p.pas, 0, 2.71, 0);
      const pa = grupo(radial, .26, 0, 0);
      cilindro(pa, C.cobre, .098, .38, .18, 0, 0, 'x', 12);
      caixa(pa, C.salvia, .94, .075, .30, .74, 0, 0, .038);
      caixa(pa, C.claro, .90, .029, .065, .74, -.027, .122);
      caixa(pa, C.amarelo, .21, .081, .30, 1.09, 0, 0);
      caixa(pa, C.petroleo, .27, .103, .27, .40, 0, 0);
      pino(pa, .4, .066, 0, 'y');
      pas.push([radial, pa, a]);
      links.push(haste(p.bieletas, C.cobre, .043, [.43, 2.02, 0], [.6, 2.68, 0]));
    }
    const indicador = relogio(p.indicador, 1.41, 1.71, .49, .24);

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
      motriz.rotation.z = -e.giro * 1.7;
      movida.rotation.z = e.giro + .09;
      mastro.rotation.y = rotor.rotation.y = pratoMovel.rotation.y = e.giro;
      prato.position.y = 1.91 + e.coletivo;
      prato.rotation.z = e.inclinacao;
      for (const [[x, y, z], hasteMovel] of atuadores) {
        estender(hasteMovel, [x, y, z], [x * .78, prato.position.y + x * e.inclinacao, z * .82]);
      }
      for (const [i, [radial, pa, a]] of pas.entries()) {
        const angulo = e.giro + a;
        const x = Math.cos(angulo), z = -Math.sin(angulo);
        radial.rotation.y = angulo;
        pa.rotation.x = e.coletivo + 1.5 * e.inclinacao * x;
        estender(links[i], [.46 * x, prato.position.y + .10 + .46 * x * e.inclinacao, .46 * z],
          [.64 * x, 2.66 - pa.rotation.x * .19, .64 * z]);
      }
      lerRelogio(indicador, .5 + e.inclinacao * 2);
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
;(function(){const a=window["MPM03060PratoOscilanteHelicopteroV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03060PratoOscilanteHelicopteroV1"]=a;})();
;(function(){if(typeof K["MPM03060PratoOscilanteHelicopteroV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03060PratoOscilanteHelicopteroV1",true);
