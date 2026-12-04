;(function(){if(Object.hasOwn(K,"MPM03063PressurizacaoCabineV1")||Object.hasOwn(window,"MPM03063PressurizacaoCabineV1"))throw Error("Expanded namespace occupied: "+"MPM03063PressurizacaoCabineV1");})();
/* Acervo 3D: MPM03063PressurizacaoCabineV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03063PressurizacaoCabineV1 && root.MPM03063PressurizacaoCabineV1 !== api) throw Error('namespace ocupado'); root.MPM03063PressurizacaoCabineV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "fuselagem", "janelas", "piso", "assentos", "motor", "sangria", "condicionador", "duto", "valvula", "indicador", "fluxo"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["ar_do_motor", "ar_de_saida", "altitude_cabine"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'valvula_aberta']);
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
    const pressao = ativo ? (falhou ? .19 : .66 + .24 * Math.sin(tempo * 1.35)) : .24;
    const abertura = ativo ? (falhou ? .96 : .39 + .30 * Math.sin(tempo * 1.35 + .52)) : .88;
    return { pressao, abertura, tempo, ativo };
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
    g.name = nome || 'MPM03063PressurizacaoCabineV1';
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
    berco(4.7, 1.95);
    for (const x of [-1.79, -.56, 1.51]) {
      caixa(p.base, C.petroleo, .18, .57, .25, x, .407, -.38);
      barra(p.base, C.salvia, .103, .14, [x - .23, .21, -.65], [x, .69, -.36]);
    }
    const inicio = -.82, fim = 1.83, meio = (inicio + fim) * .5, raio = 1.07, altura = 1.78;
    const ponto = (x, a) => [x, altura + raio * Math.sin(a), -raio * Math.cos(a) * .81];
    function painel(x, largura, a, arco, cor) {
      const q = grupo(p.fuselagem, x, altura, 0);
      q.scale.z = .81;
      const m = malha(q, new T.CylinderGeometry(raio, raio, largura, 18, 1, true,
        Math.PI + a, arco), cor, 0, 0, 0, { side: T.DoubleSide });
      m.rotation.z = -Math.PI / 2;
    }
    painel(meio, fim-inicio, -Math.PI/2, 1.36, C.creme);
    painel(meio, fim-inicio, .28, Math.PI/2-.28, C.creme);
    const janelas = [-.52, .12, .76, 1.40];
    for (const x of janelas) {
      painel(x + .30, .21, -.22, .52, C.creme);
      caixa(p.janelas, C.metal, .35, .34, .084, x, 1.84, -.856, .095);
      caixa(p.janelas, 0x83b7c5, .266, .252, .088, x, 1.85, -.816, .075);
      caixa(p.janelas, C.claro, .09, .057, .024, x - .065, 1.92, -.76);
    }
    for (const [i, x] of [inicio, -.55, .10, .75, 1.39, fim].entries()) {
      const pts = Array.from({ length: 9 }, (_, k) => ponto(x, lerp(-Math.PI/2, Math.PI/2, k/8)));
      tubo(p.fuselagem, i === 0 || i === 5 ? C.amarelo : C.metal, i === 0 || i === 5 ? .051 : .029, pts, aco, 18);
    }
    for (const y of [altura - raio, altura + raio]) {
      barra(p.fuselagem, C.amarelo, .055, .067, [inicio, y, .015], [fim, y, .015]);
    }
    caixa(p.piso, C.petroleo, 2.68, .12, 1.36, meio, 1.263, -.18);
    caixa(p.piso, C.salvia, 2.65, .061, 1.32, meio, 1.348, -.18);
    barra(p.piso, C.amarelo, .064, .049, [inicio, 1.34, .51], [fim, 1.34, .51]);
    for (let i = 0; i < 9; i++) pino(p.piso, inicio + .15 + i * .291, 1.274, .52, 'z', .025);
    for (const x of [-.36, .44, 1.21]) {
      caixa(p.assentos, C.petroleo, .31, .18, .52, x, 1.459, -.34);
      caixa(p.assentos, 0x788fa5, .42, .13, .51, x, 1.58, -.34, .053);
      const cadeira = caixa(p.assentos, 0x788fa5, .125, .53, .52, x + .19, 1.80, -.34, .047);
      cadeira.rotation.z = .13;
      caixa(p.assentos, C.creme, .13, .138, .36, x + .15, 2.03, -.34, .053);
      for (const z of [-.615, -.066]) caixa(p.assentos, C.metal, .34, .064, .049, x + .02, 1.69, z);
    }

    const carenagem = malha(p.motor, new T.CylinderGeometry(.43, .35, .86, 28, 1, true,
      Math.PI/2, Math.PI), C.salvia, -1.77, 1.37, .10, { side: T.DoubleSide });
    carenagem.rotation.z = -Math.PI / 2;
    for (const y of [1.0, 1.75]) barra(p.motor, C.amarelo, .055, .058, [-2.19, y, .11], [-1.35, y, .11]);
    const fan = grupo(p.motor, -1.72, 1.37, .13);
    cilindro(fan, C.metal, .128, .85, 0, 0, 0, 'x', 16);
    for (const x of [-.37, -.10, .20]) {
      for (let i = 0; i < 8; i++) {
        const q = grupo(fan, x, 0, 0);
        q.rotation.x = i * TAU / 8 + x * 5;
        const pa = caixa(q, x < -.2 ? C.metal : C.cobre, .095, .24 - x * .12, .053, 0, .207 - x * .05, 0);
        pa.rotation.y = .31;
      }
    }
    anel(p.motor, C.metal, .38, .041, -2.22, 1.37, .10, 'x');
    const tomada = [[-1.56, 1.62, .20], [-1.47, 1.93, .30], [-1.23, 2.06, .33], [-1.06, 2.21, .34]];
    tubo(p.sangria, C.cobre, .078, tomada, aco);
    cilindro(p.sangria, C.metal, .115, .104, -1.47, 1.94, .31, 'y', 8);
    const pack = grupo(p.condicionador, -1.20, 2.36, .25);
    caixa(pack, C.salvia, .64, .44, .34, 0, 0, -.19);
    for (let i = 0; i < 8; i++) caixa(pack, C.metal, .045, .36, .29, -.255 + .072*i, 0, .027);
    for (const y of [-.211, .211]) caixa(pack, C.amarelo, .64, .045, .084, 0, y, .195);
    const ventoinha = grupo(pack, -.07, 0, .221);
    anel(pack, C.petroleo, .149, .023, -.07, 0, .232);
    for (let i = 0; i < 5; i++) {
      const q = grupo(ventoinha);
      q.rotation.z = i * TAU / 5;
      caixa(q, C.salvia, .052, .10, .018, .018, .077, 0);
    }
    cilindro(ventoinha, C.cobre, .041, .05, 0, 0, .02);

    const distribuicao = [[-.99, 2.53, .29], [-.66, 2.62, .38], [.32, 2.63, .41], [1.65, 2.62, .35]];
    tubo(p.duto, C.azul, .078, distribuicao, vidro);
    for (const x of [-.53, .08, .72, 1.37]) {
      anel(p.duto, C.metal, .082, .02, x, 2.63, .40, 'x');
      caixa(p.duto, C.salvia, .14, .073, .18, x, 2.529, .41);
      for (let j = 0; j < 3; j++) caixa(p.duto, C.metal, .023, .028, .12, x - .04 + j * .04, 2.48, .41);
    }
    const caixaSaida = grupo(p.valvula, 1.51, 1.02, .31);
    caixa(caixaSaida, C.petroleo, .49, .38, .15, 0, 0, -.08);
    caixa(caixaSaida, C.amarelo, .47, .038, .13, 0, -.17, .001);
    const obturador = grupo(caixaSaida, 0, 0, .12);
    caixa(obturador, C.cobre, .42, .28, .062, 0, 0, 0);
    for (const x of [-.21, .21]) anel(caixaSaida, C.metal, .064, .015, x, 0, .116, 'x');
    const ponteiro = relogio(p.indicador, 2.05, 2.12, .57, .248, .25);
    const quente = particulas(p.fluxo, 9, C.laranja, .048);
    const fresco = particulas(p.fluxo, 14, C.azul, .051);
    const entra = particulas(p.fluxo, 12, C.azul, .046);
    const sai = particulas(p.fluxo, 8, C.azul, .047);
    const trajetoQuente = curva(tomada);
    const trajetoDuto = curva(distribuicao);
    const trajetoCabine = curva([[.10, 2.51, .41], [.13, 2.22, .49], [.36, 1.98, .45], [.73, 1.69, .5], [1.37, 1.51, .46]]);
    const trajetoSaida = curva([[.97, 1.29, .44], [1.24, 1.06, .49], [1.61, .99, .53], [1.88, .83, .71], [2.07, .68, .86]]);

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
      fan.rotation.x = -e.tempo * 9;
      ventoinha.rotation.z = e.tempo * 12;
      obturador.rotation.x = e.abertura * 1.43;
      mover(quente, trajetoQuente, e.tempo * .59, .019, e.ativo);
      mover(fresco, trajetoDuto, e.tempo * .63, .02, e.ativo);
      mover(entra, trajetoCabine, e.tempo * .43, .085, e.ativo);
      mover(sai, trajetoSaida, e.tempo * (.22 + .55 * e.abertura), .06, e.ativo);
      lerRelogio(ponteiro, 1 - e.pressao);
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
;(function(){const a=window["MPM03063PressurizacaoCabineV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03063PressurizacaoCabineV1"]=a;})();
;(function(){if(typeof K["MPM03063PressurizacaoCabineV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03063PressurizacaoCabineV1",true);
