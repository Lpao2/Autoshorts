;(function(){if(Object.hasOwn(K,"MPM03137ColhedoraAlgodaoV1")||Object.hasOwn(window,"MPM03137ColhedoraAlgodaoV1"))throw Error("Expanded namespace occupied: "+"MPM03137ColhedoraAlgodaoV1");})();
/* Acervo 3D: MPM03137ColhedoraAlgodaoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03137ColhedoraAlgodaoV1 && root.MPM03137ColhedoraAlgodaoV1 !== api) throw Error('namespace ocupado');
    root.MPM03137ColhedoraAlgodaoV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "rodas", "cabine", "algodao", "cabecote", "fusos", "desfibradores", "ventoinha", "duto", "cesto", "pluma", "indicador", "ar"]);
  const portas = Object.freeze(["cabecote", "cesto"]);
  const pois = Object.freeze(["centro", "base", "rodas", "cabine", "algodao", "cabecote", "fusos", "desfibradores", "ventoinha", "duto", "cesto", "pluma", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'duto_obstruido']);
  const C = Object.freeze({
    petroleo: 0x394f4d, escuro: 0x2f3d3b, salvia: 0x68968a, creme: 0xd9e5d8,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, brasa: 0xc47943,
    azul: 0x64add1, claro: 0xf1f2ea, sinal: 0xc8553d, vidro: 0xb7d3ca,
    verde: 0x7a9062, folha: 0x557454,
  });
  const tau = Math.PI * 2;
  const limitar = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const volta = x => x - Math.floor(x);
  const misturar = (a, b, f) => a + (b - a) * f;

  function normalizar(controles) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ligado = c.ligado && c.comando > 0;
    const falha = ligado && c.falha !== 'nenhuma';
    const operando = ligado && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(t, 0) * c.comando : 0;
    const fase = volta(tempo / 5.6 + .15);
    const giro = tau * tempo;
    return { operando, falha, tempo, giro, fase };
  }

  function bloco(T, w, h, d, raio) {
    const r = Math.min(raio, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
    const { position, normal } = geo.attributes;
    const ponto = new T.Vector3(), miolo = new T.Vector3(), direcao = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      ponto.fromBufferAttribute(position, i);
      miolo.set(limitar(ponto.x, r - w / 2, w / 2 - r), limitar(ponto.y, r - h / 2, h / 2 - r),
        limitar(ponto.z, r - d / 2, d / 2 - r));
      direcao.subVectors(ponto, miolo).normalize();
      ponto.copy(miolo).addScaledVector(direcao, r);
      position.setXYZ(i, ponto.x, ponto.y, ponto.z);
      normal.setXYZ(i, direcao.x, direcao.y, direcao.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03137ColhedoraAlgodaoV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map(), geometrias = new Set();
    const aco = { roughness: .53, metalness: .24 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    const luz = cor => ({ emissive: cor, emissiveIntensity: .66 });
    const V = a => new T.Vector3(...a);

    function grupo(pai, x = 0, y = 0, z = 0, nome = '') {
      const q = new T.Group();
      q.name = nome;
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }

    function material(cor, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      return materiais.get(chave);
    }

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op, raio = .045) {
      return malha(pai, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }

    function cil(pai, cor, r, h, x, y, z, eixo = 'z', n = 16, op = aco, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 24, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      return m;
    }

    function elipse(pai, cor, x, y, z, rx, ry, rz, op, n = 10) {
      const m = malha(pai, new T.SphereGeometry(1, n, 7), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
      return m;
    }

    function eixoEntre(m, a, b) {
      const u = V(a), d = V(b).sub(u);
      m.position.copy(u).addScaledVector(d, .5);
      m.scale.y = Math.max(.001, d.length());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      return m;
    }

    function haste(pai, cor, r, a, b, n = 9, op = aco) {
      return eixoEntre(cil(pai, cor, r, 1, 0, 0, 0, 'y', n, op), a, b);
    }

    function barra(pai, cor, w, d, a, b, op) {
      return eixoEntre(caixa(pai, cor, w, 1, d, 0, 0, 0, op), a, b);
    }

    function trilha(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }

    function tubo(pai, cor, r, pontos, op = aco, segmentos = 22) {
      return malha(pai, new T.TubeGeometry(trilha(pontos), segmentos, r, 7, false), cor, 0, 0, 0, op);
    }

    function pontos(pai, cor, r, n, caminho, op = luz(cor)) {
      const curva = trilha(caminho);
      const contas = Array.from({ length: n }, () => elipse(pai, cor, 0, 0, 0, r, r, r, op, 8));
      return (ritmo, visivel) => contas.forEach((m, i) => {
        m.position.copy(curva.getPointAt(volta(ritmo + i / n)));
        m.visible = visivel;
      });
    }

    function pino(pai, x, y, z, eixo = 'z', r = .05) {
      return cil(pai, C.metal, r, .046, x, y, z, eixo, 6);
    }

    function base(w, d) {
      for (const x of [-w * .35, w * .35]) {
        caixa(p.base, C.petroleo, .43, .14, d, x, .07, 0);
        for (const z of [-d * .40, d * .40]) pino(p.base, x, .255, z, 'y');
      }
      caixa(p.base, C.petroleo, w, .12, d, 0, .17, 0);
      caixa(p.base, C.salvia, w - .10, .037, d - .09, 0, .245, 0);
      for (const z of [-d / 2, d / 2]) caixa(p.base, C.escuro, w - .15, .037, .027, 0, .155, z);
    }

    function engrenagem(pai, x, y, z, r, dentes, cor = C.cobre) {
      const q = grupo(pai, x, y, z);
      anel(q, cor, r * .82, r * .14, 0, 0, 0);
      cil(q, C.metal, r * .28, .15, 0, 0, 0, 'z', 12);
      for (let j = 0; j < dentes; j++) {
        const a = tau * j / dentes;
        const m = caixa(q, cor, r * .26, r * .31, .135, -Math.sin(a) * r, Math.cos(a) * r, 0, aco, .014);
        m.rotation.z = a;
      }
      for (let j = 0; j < 4; j++) {
        const a = tau * j / 4;
        barra(q, cor, r * .27, .105, [0, 0, 0], [Math.cos(a) * r * .80, Math.sin(a) * r * .80, 0]);
      }
      pino(q, 0, 0, .09);
      return q;
    }

    function medidor(x, y, z, r = .24) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, C.petroleo, r + .039, .113, 0, 0, 0, 'z');
      cil(q, C.creme, r, .028, 0, 0, .06, 'z', 22);
      anel(q, C.amarelo, r, .021, 0, 0, .079);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * .62;
        const m = caixa(q, i > 4 ? C.sinal : C.petroleo, .017, .05, .018,
          -Math.sin(a) * r * .79, Math.cos(a) * r * .79, .083);
        m.rotation.z = a;
      }
      const ponteiro = grupo(q, 0, 0, .112);
      caixa(ponteiro, C.brasa, .025, r * .80, .021, 0, r * .29, 0);
      pino(ponteiro, 0, 0, .011, 'z', .032);
      return v => { ponteiro.rotation.z = misturar(1.85, -1.85, limitar(v)); };
    }

    function mancal(pai, x, y, z, r) {
      caixa(pai, C.salvia, r * 2.4, r * 1.7, .21, x, y, z);
      cil(pai, C.petroleo, r, .28, x, y, z);
      anel(pai, C.amarelo, r * .8, .027, x, y, z + .15);
      for (const lado of [-1, 1]) pino(pai, x + lado * r, y - r * .48, z + .135);
    }

    function esteira(pai, x1, x2, y, z, d, n, inclinacao = 0) {
      const q = grupo(pai, x1, y, z);
      q.rotation.z = inclinacao;
      const l = x2 - x1, r = .112;
      const roletes = [0, l].map(x => grupo(q, x, 0, 0));
      for (const rolete of roletes) {
        cil(rolete, C.escuro, r, d, 0, 0, 0);
        caixa(rolete, C.metal, .19, .032, .035, 0, 0, d / 2 + .018);
        pino(rolete, 0, 0, d / 2 + .033);
      }
      for (const lado of [-1, 1]) {
        caixa(q, C.petroleo, l, .086, .073, l / 2, -.032, lado * d * .51);
      }
      caixa(q, C.escuro, l, .042, d * .91, l / 2, .062, 0);
      const taliscas = Array.from({ length: n }, () => caixa(q, C.metal, .052, .031, d * .94, 0, .108, 0));
      return ritmo => {
        roletes.forEach(m => { m.rotation.z = -ritmo * l / r; });
        taliscas.forEach((m, i) => { m.position.x = l * volta(i / n + ritmo); });
      };
    }

    function meiaCamara(pai, cor, r, comprimento, x, y, z) {
      const geo = new T.CylinderGeometry(r, r, comprimento, 26, 1, true, Math.PI, Math.PI);
      geo.rotateY(-Math.PI / 2).rotateZ(-Math.PI / 2);
      return malha(pai, geo, cor, x, y, z, { ...aco, side: T.DoubleSide });
    }

    function roda(pai, x, y, z, r, d) {
      const q = grupo(pai, x, y, z);
      cil(q, C.escuro, r * .93, d, 0, 0, 0, 'z', 24);
      for (const lado of [-1, 1]) {
        anel(q, C.escuro, r * .78, r * .18, 0, 0, lado * d * .32);
        cil(q, C.amarelo, r * .55, .075, 0, 0, lado * (d / 2 + .006), 'z');
        cil(q, C.metal, r * .29, .10, 0, 0, lado * (d / 2 + .045), 'z');
      }
      for (let i = 0; i < 12; i++) {
        const a = tau * i / 12;
        const m = caixa(q, C.petroleo, r * .34, r * .15, d * .97, -Math.sin(a) * r * .93, Math.cos(a) * r * .93, 0);
        m.rotation.z = a;
      }
      for (let i = 0; i < 5; i++) {
        const a = tau * i / 5;
        pino(q, Math.cos(a) * r * .19, Math.sin(a) * r * .19, d / 2 + .096, 'z', .029);
      }
      return q;
    }

    base(5.62, 2.67);
    const rodas = [];
    for (const z of [-.67, .35]) {
      rodas.push(roda(p.rodas, -.50, .77, z, .48, .31), roda(p.rodas, 1.73, .86, z, .56, .37));
    }
    caixa(p.cabine, C.petroleo, 3.02, .24, .88, .51, 1.15, -.25);
    caixa(p.cabine, C.salvia, 1.19, .20, .85, -.63, 2.66, -.22);
    for (const x of [-1.14, -.15]) {
      barra(p.cabine, C.amarelo, .072, .076, [x+.09, 1.58, .23], [x, 2.57, .22]);
      barra(p.cabine, C.salvia, .082, .087, [x+.09, 1.58, -.61], [x, 2.57, -.61]);
    }
    caixa(p.cabine, C.vidro, .96, .89, .044, -.64, 2.11, .22, vidro);
    caixa(p.cabine, C.petroleo, .43, .29, .36, -.40, 1.85, -.17);
    for (const x of [-2.57, -2.10]) {
      const z = .70 - (x + 2.57) * .32;
      tubo(p.algodao, C.folha, .037, [[x, .26, z], [x-.035, .84, z], [x+.11, 1.39, z]], undefined, 7);
      for (let i = 0; i < 4; i++) {
        const lado = i % 2 ? -1 : 1, y = .68 + i * .20;
        haste(p.algodao, C.verde, .022, [x, y, z], [x+lado*.16, y+.14, z+.09]);
        elipse(p.algodao, C.folha, x+lado*.13, y-.01, z+.067, .13, .044, .076).rotation.z = lado*.40;
        for (const dx of [-.050, .040]) elipse(p.algodao, C.claro, x+lado*.16+dx, y+.15, z+.11, .086, .089, .082);
      }
    }
    for (const z of [.20, 1.08]) {
      barra(p.cabecote, C.salvia, .22, .32, [-2.37, .51, z], [-1.49, .72, z]);
      barra(p.cabecote, C.amarelo, .05, .11, [-2.38, .64, z+.11], [-1.46, .83, z+.11]);
    }
    caixa(p.cabecote, C.petroleo, 1.19, .20, .86, -1.47, .57, .54);
    caixa(p.cabecote, C.salvia, 1.21, .16, .86, -1.47, 1.99, .45);
    caixa(p.cabecote, C.amarelo, 1.20, .057, .061, -1.47, 1.95, .88);
    const tambor = grupo(p.fusos, -1.69, 1.24, .62);
    cil(tambor, C.cobre, .18, 1.28, 0, 0, 0, 'y');
    const fusos = [];
    for (let i = 0; i < 4; i++) {
      const face = grupo(tambor);
      face.rotation.y = tau * i / 4;
      for (let j = 0; j < 4; j++) {
        const q = grupo(face, .32, -.43 + j * .28, 0);
        cil(q, C.metal, .040, .30, 0, 0, 0, 'x', 8, aco, .068);
        for (const dx of [-.035, .08]) caixa(q, C.amarelo, .058, .026, .13, dx, 0, 0);
        fusos.push(q);
      }
    }
    const discos = grupo(p.desfibradores, -.92, 1.30, .66);
    cil(discos, C.metal, .078, 1.25, 0, 0, 0, 'y');
    for (let i = 0; i < 5; i++) {
      const y = -.48 + i * .215;
      cil(discos, C.petroleo, .21, .087, 0, y, 0, 'y', 14);
      for (let j = 0; j < 4; j++) {
        const a = tau * j / 4;
        caixa(discos, C.amarelo, .077, .059, .12, Math.sin(a)*.180, y, Math.cos(a)*.180).rotation.y = a;
      }
    }
    mancal(p.ventoinha, -.12, 1.38, .73, .33);
    const rotor = grupo(p.ventoinha, -.12, 1.38, .955);
    anel(rotor, C.salvia, .329, .061, 0, 0, -.024);
    for (let i = 0; i < 6; i++) {
      const q = grupo(rotor);
      q.rotation.z = tau * i / 6;
      caixa(q, C.metal, .111, .218, .085, .052, .153, 0).rotation.z = -.44;
    }
    cil(rotor, C.cobre, .105, .13, 0, 0, 0);
    const subida = [[-.77, 1.54, .79], [-.12, 1.68, .80], [.30, 2.35, .72], [.80, 2.92, .50], [1.52, 2.92, .33]];
    tubo(p.duto, C.salvia, .167, subida.map(([x,y,z]) => [x,y,z-.14]));
    tubo(p.duto, C.amarelo, .037, subida.map(([x,y,z]) => [x,y+.115,z+.022]));
    tubo(p.duto, C.metal, .037, subida.map(([x,y,z]) => [x,y-.12,z+.022]));
    const corrente = pontos(p.ar, C.azul, .037, 12, subida);
    caixa(p.cesto, C.salvia, 1.85, .19, 1.27, 1.52, 1.83, -.26);
    for (const x of [.57, 2.46]) {
      for (const z of [-.88, .39]) barra(p.cesto, C.petroleo, .095, .095, [x, 1.91, z], [x-.10, 3.38, z]);
    }
    for (const z of [-.90, .43]) {
      caixa(p.cesto, C.amarelo, 1.92, .087, .086, 1.44, 3.41, z);
      for (let j = 0; j < 9; j++) barra(p.cesto, z < 0 ? C.salvia : C.metal, .047, .051,
        [.65+j*.193, 1.92, z], [.55+j*.193, 3.39, z]);
      for (const y of [2.13, 2.76]) caixa(p.cesto, C.petroleo, 1.84, .067, .07, 1.45, y, z);
    }
    const fiapos = pontos(p.pluma, C.claro, .086, 8, [[-2.10, 1.25, .82], [-1.68, 1.38, .96], ...subida, [1.85, 2.12, .07]], {});
    for (let i = 0; i < 9; i++) elipse(p.cesto, C.claro, .73 + i % 5 * .37, 2.00 + (i % 3) * .14, -.08 - (i % 2) * .36, .24, .15, .23);
    for (const x of [.73,2.16]) barra(p.cesto,C.petroleo,.13,.18,[x,1.17,-.24],[x,1.78,-.22]);
    const ler = medidor(2.38, 1.56, .66, .195);
    haste(p.indicador,C.petroleo,.048,[2.38,1.48,.66],[2.29,1.18,.44]);

    // Reaplica a pose de repouso também aos objetos ocultos.
    const repouso = [];
    g.traverse(objeto => {
      if (objeto !== g) repouso.push([objeto, objeto.position.clone(), objeto.quaternion.clone(), objeto.scale.clone(), objeto.visible]);
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [objeto, pos, rot, dim, visivel] of repouso) {
        objeto.position.copy(pos);
        objeto.quaternion.copy(rot);
        objeto.scale.copy(dim);
        objeto.visible = visivel;
      }
      rodas.forEach(q => { q.rotation.z = -e.giro * .28; });
      tambor.rotation.y = -e.giro * .52;
      fusos.forEach(q => { q.rotation.x = e.giro * 2.4; });
      discos.rotation.y = e.giro * 1.1;
      rotor.rotation.z = -e.giro * 2.2;
      corrente(e.tempo * .89, e.operando && e.tempo > .06);
      fiapos(e.operando ? e.tempo * .37 : .11, true);
      ler(e.operando ? .60 + .27 * Math.sin(tau * e.fase) : .06);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const alvo = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return alvo ? new T.Box3().setFromObject(alvo).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03137ColhedoraAlgodaoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03137ColhedoraAlgodaoV1"]=a;})();
;(function(){if(typeof K["MPM03137ColhedoraAlgodaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03137ColhedoraAlgodaoV1",true);
