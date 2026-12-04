;(function(){if(Object.hasOwn(K,"MPM03085DebulhadoraMilhoV1")||Object.hasOwn(window,"MPM03085DebulhadoraMilhoV1"))throw Error("Expanded namespace occupied: "+"MPM03085DebulhadoraMilhoV1");})();
/* Acervo 3D: MPM03085DebulhadoraMilhoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03085DebulhadoraMilhoV1 && root.MPM03085DebulhadoraMilhoV1 !== api) throw Error('namespace ocupado'); root.MPM03085DebulhadoraMilhoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "moega", "carcaca", "cilindro", "concavo", "calha_graos", "saida_sabugos", "transmissao", "indicador", "fluxo"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["entrada_espigas", "saida_graos", "saida_sabugos"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'cilindro_bloqueado']);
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
    const roda = ativo && !falhou;
    const giro = roda ? tempo * 9 : 0;
    return { roda, giro, tempo };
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
    g.name = nome || 'MPM03085DebulhadoraMilhoV1';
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
    berco(4.78, 1.87);
    for (const x of [-1.65, 1.28]) {
      for (const z of [-.48, .44]) {
        caixa(p.base, C.petroleo, .21, 1.12, .22, x, .73, z);
        caixa(p.base, C.salvia, .32, .10, .35, x, .22, z);
        barra(p.base, C.salvia, .116, .15, [x + (x>0 ? .42 : -.43), .25, z], [x, 1.22, z]);
        pino(p.base, x, 1.12, z + .13);
      }
    }
    caixa(p.base, C.salvia, 3.34, .13, 1.12, -.17, 1.25, -.04);

    const entrada = [[-2.16, 3.16], [-.72, 3.16], [-1.02, 2.42], [-1.66, 2.42]];
    perfil(p.moega, C.salvia, entrada, -.57, .12);
    perfil(p.moega, C.petroleo, [[-2.16, 3.16], [-2.05, 3.16], [-1.57, 2.42], [-1.66, 2.42]], -.45, .98);
    perfil(p.moega, C.salvia, [[-.72, 3.16], [-.84, 3.16], [-1.13, 2.42], [-1.02, 2.42]], -.45, .98);
    for (const [x, fx] of [[-2.16, -1.66], [-.72, -1.02]]) {
      barra(p.moega, C.amarelo, .061, .074, [x, 3.16, .54], [fx, 2.42, .54]);
      barra(p.moega, C.amarelo, .06, .058, [x, 3.18, -.57], [x, 3.18, .54]);
    }
    for (let i = 0; i < 7; i++) caixa(p.moega, C.metal, .035, .044, .91, -1.62 + i*.09, 2.435, .047);

    // Tambor longitudinal e côncavo por baixo. A metade voltada a +Z fica aberta.
    const cx = -.30, cy = 1.94, cz = .022;
    caixa(p.carcaca, C.salvia, 2.76, .91, .135, cx, cy, -.57);
    caixa(p.carcaca, C.petroleo, 2.75, .13, .42, cx, 2.42, -.44);
    for (const x of [-1.68, 1.08]) {
      caixa(p.carcaca, C.salvia, .145, .96, .996, x, cy, -.091);
      caixa(p.carcaca, C.amarelo, .073, .92, .07, x, cy, .425);
      for (const y of [1.53, 2.34]) pino(p.carcaca, x, y, .477, 'z', .047);
    }
    for (const x of [-1.45, -.89, -.31, .24, .81]) {
      caixa(p.carcaca, C.petroleo, .043, .32, .087, x, 2.15, -.486);
    }

    const tambor = grupo(p.cilindro, cx, cy, cz);
    cilindro(tambor, 0xa26e58, .275, 2.67, 0, 0, 0, 'x', 25);
    for (const x of [-1.29, -.64, -.01, .63, 1.26]) {
      cilindro(tambor, C.cobre, .33, .08, x, 0, 0, 'x', 20);
      anel(tambor, C.metal, .276, .015, x+.056, 0, 0, 'x');
    }
    for (let i = 0; i < 7; i++) {
      const q = grupo(tambor);
      q.rotation.x = i * TAU / 7;
      caixa(q, C.petroleo, 2.45, .054, .062, 0, .275, 0);
      for (let j = 0; j < 6; j++) {
        const batedor = caixa(q, C.metal, .138, .092, .07, -1.02 + .402*j + .030*Math.sin(i), .334, 0);
        batedor.rotation.x = .2;
        batedor.rotation.z = -.24;
      }
    }

    const tela = grupo(p.concavo);
    const r = .489;
    for (const x of [-1.62, -1.30, -.96, -.61, -.28, .05, .38, .71, 1.04]) {
      const pts = Array.from({length: 7}, (_, i) => {
        const a = lerp(-1.48, 1.48, i / 6);
        return [x, cy - r*Math.cos(a), cz + r*Math.sin(a)];
      });
      tubo(tela, C.metal, .025, pts, aco, 10);
    }
    for (let i = 0; i < 9; i++) {
      const a = lerp(-1.43, 1.43, i/8);
      barra(tela, i === 8 ? C.amarelo : C.metal, i === 8 ? .05 : .032, .04,
        [-1.63, cy - r*Math.cos(a), cz + r*Math.sin(a)], [1.04, cy - r*Math.cos(a), cz + r*Math.sin(a)]);
    }

    const calha = grupo(p.calha_graos, -.27, .89, .28);
    calha.rotation.x = .34;
    caixa(calha, C.salvia, 2.12, .095, 1.12, 0, 0, .20);
    for (const x of [-1.04, 1.04]) {
      caixa(calha, C.petroleo, .059, .16, 1.11, x, .054, .20);
      caixa(calha, C.amarelo, .051, .033, 1.10, x, .142, .20);
    }
    caixa(calha, C.cobre, 2.06, .052, .081, 0, .031, .76);
    for (let i = 0; i < 5; i++) caixa(calha, C.metal, 1.99, .022, .037, 0, .058, -.26+i*.222);

    const saida = grupo(p.saida_sabugos, 1.66, 1.51, .26);
    saida.rotation.z = -.31;
    caixa(saida, C.cobre, 1.24, .091, .76, 0, 0, 0);
    for (const z of [-.37, .37]) {
      caixa(saida, C.salvia, 1.24, .187, .061, 0, .08, z);
      caixa(saida, C.amarelo, 1.23, .031, .061, 0, .18, z);
    }
    for (let i = 0; i < 6; i++) caixa(saida, C.metal, .045, .027, .67, -.51 + .197*i, .048, 0);

    const moverPolia = grupo(p.transmissao, 1.18, 1.96, .505);
    for (const [y, r] of [[1.96, .197], [1.16, .146]]) {
      cilindro(p.transmissao, C.petroleo, r, .11, 1.18, y, .516);
      anel(p.transmissao, C.cobre, r*.91, .023, 1.18, y, .586);
    }
    caixa(moverPolia, C.amarelo, .032, .268, .03, 0, 0, .095);
    for (const lado of [-1, 1]) barra(p.transmissao, C.escuro, .039, .045,
      [1.18 + lado*.185, 1.95, .548], [1.18 + lado*.135, 1.16, .548]);
    const medidor = relogio(p.indicador, 1.57, 2.62, .58, .254, 1.67);

    function espiga(pai, comGraos) {
      const q = grupo(pai);
      cilindro(q, comGraos ? C.amarelo : 0xc39a72, .101, .43, 0, 0, 0, 'x', 10, .126);
      for (let j = 0; j < 5; j++) {
        if (comGraos) for (let i = 0; i < 5; i++) {
          const a = i * TAU / 5 + j * .19;
          esfera(q, (i + j) % 3 ? 0xe1b768 : 0xc99542, -.16 + .077*j,
            .092*Math.cos(a), .092*Math.sin(a), .051, .048, .048);
        }
        else anel(q, 0xb28763, .097 - j*.003, .013, -.16 + .076*j, 0, 0, 'x');
      }
      return q;
    }
    const espigas = [espiga(p.fluxo, true), espiga(p.fluxo, true)];
    const sabugos = [espiga(p.fluxo, false), espiga(p.fluxo, false)];
    const graos = particulas(p.fluxo, 23, 0xe1b768, .045, 0);
    const entradaEspiga = curva([[-1.75, 3.08, .21], [-1.52, 2.77, .27], [-1.41, 2.49, .29], [-1.33, 2.23, .37]]);
    const saidaSabugo = curva([[.99, 2.01, .32], [1.25, 1.72, .38], [1.68, 1.59, .38], [2.30, 1.43, .39]]);
    const quedaGrao = curva([[-.62, 1.78, .456], [-.54, 1.44, .52], [-.41, 1.16, .66], [-.34, .93, .91], [-.31, .65, 1.06]]);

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
      tambor.rotation.x = -e.giro;
      moverPolia.rotation.z = e.giro * 1.2;
      tela.position.x = .032 * Math.sin(e.giro * 2.7);
      for (const [pecas, caminho, ritmo] of [[espigas, entradaEspiga, .50], [sabugos, saidaSabugo, .42]]) {
        for (const [i, q] of pecas.entries()) {
          const u = ciclo(e.tempo * ritmo + i*.49);
          caminho.getPoint(u, q.position);
          q.rotation.set(u * 2.4, -u * .5, -Math.PI / 4 + u*.7);
          q.visible = e.roda;
        }
      }
      mover(graos, quedaGrao, e.tempo*.62, .14, e.roda);
      for (const [i, m] of graos.entries()) m.position.x += ((i*31)%17 - 8) * .082;
      lerRelogio(medidor, e.roda ? .55 + .27*Math.sin(e.giro*.36) : .12);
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
;(function(){const a=window["MPM03085DebulhadoraMilhoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03085DebulhadoraMilhoV1"]=a;})();
;(function(){if(typeof K["MPM03085DebulhadoraMilhoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03085DebulhadoraMilhoV1",true);
