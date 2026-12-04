;(function(){if(Object.hasOwn(K,"MPM03075SerraFitaV1")||Object.hasOwn(window,"MPM03075SerraFitaV1"))throw Error("Expanded namespace occupied: "+"MPM03075SerraFitaV1");})();
/* Acervo 3D: MPM03075SerraFitaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03075SerraFitaV1 && root.MPM03075SerraFitaV1 !== api) throw Error('namespace ocupado'); root.MPM03075SerraFitaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","cabecote","volante_motriz","volante_livre","fita","guias","motor","morsa","avanco","material","calha","indicador","cavacos"]);
  const efeitos = Object.freeze(["cavacos"]);
  const portas = Object.freeze(["avanco","calha"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'fita_parada']);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const suave = n => {
    const f = limite(n);
    return f * f * (3 - 2 * f);
  };
  const entre = (n, a, b) => suave((n - a) / (b - a));
  const { claro, salvia, petroleo, escuro, metal, cobre, dourado, laranja, brasa, azul, branco, vermelho } = {
    claro: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, dourado: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  };

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha === 'fita_parada';
    const tempo = ativo && !falhou && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const fase = volta(tempo / 4.8 + .065);
    const avanco = entre(fase, .065, .24);
    const mordida = entre(fase, .22, .29) - entre(fase, .68, .77);
    const curso = entre(fase, .28, .61) - entre(fase, .67, .91);
    return { ativo, falhou, tempo, fase, avanco, mordida, curso, corte: fase >= .61, queda: entre(fase, .62, .88), percurso: tempo * 1.32 };
  }
  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), delta = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(limite(a.x, -w / 2 + b, w / 2 - b), limite(a.y, -h / 2 + b, h / 2 - b), limite(a.z, -d / 2 + b, d / 2 - b));
      delta.subVectors(a, q).normalize();
      a.copy(q).addScaledVector(delta, b);
      p.setXYZ(i, a.x, a.y, a.z);
      n.setXYZ(i, delta.x, delta.y, delta.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03075SerraFitaV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }
    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const mats = new Map(), geos = new Set();
    const aco = { roughness: .46, metalness: .27 };
    function malha(pai, geo, cor, x, y, z, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op, raio) {
      return malha(q, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function cil(q, cor, r, h, x, y, z, eixo = 'y', fundo = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', arco = TAU, op = aco, n = 28) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, n, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .039) {
      return cil(q, metal, r, .036, x, y, z, eixo, r, 6);
    }
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    function orientar(m, a, b, escala = false) {
      m.position.copy(a).lerp(b, .5);
      const v = b.clone().sub(a);
      if (escala) m.scale.y = v.length();
      m.quaternion.setFromUnitVectors(vertical, v.normalize());
    }
    function barra(q, cor, w, d, a, b, op) {
      const av = V(a), bv = V(b);
      const m = caixa(q, cor, w, av.distanceTo(bv), d, 0, 0, 0, op);
      orientar(m, av, bv);
      return m;
    }
    function base(w, d, h = .19) {
      for (const z of [-d / 2 + .115, d / 2 - .115]) {
        caixa(p.base, petroleo, w, h, .23, 0, h / 2, z);
        caixa(p.base, salvia, w - .10, .037, .205, 0, h + .012, z);
        for (const x of [-w / 2 + .15, w / 2 - .15]) parafuso(p.base, x, h + .037, z, 'y');
      }
      for (const x of [-w / 2 + .24, w / 2 - .24]) caixa(p.base, petroleo, .23, h, d - .22, x, h / 2, 0);
    }
    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, petroleo, r, .10, 0, 0, 0, 'z');
      cil(q, claro, r * .88, .029, 0, 0, .056, 'z');
      anel(q, dourado, r * .94, .012, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const marca = grupo(q, 0, 0, .079);
        marca.rotation.z = 2.05 - i * 4.10 / 6;
        caixa(marca, i > 4 ? brasa : escuro, .014, r * .15, .012, 0, r * .72, 0);
      }
      const agulha = grupo(q, 0, 0, .096);
      caixa(agulha, vermelho, .018, r * .82, .018, 0, r * .30, 0);
      cil(q, metal, r * .13, .027, 0, 0, .111, 'z');
      return agulha;
    }
    const meio = 1.24, raio = .61, centroY = 2.30, linhaZ = .394;
    const nivelMesa = 1.18;
    const rBanda = .643, reta = 2 * meio, arco = Math.PI * rBanda, total = 2 * (reta + arco);
    base(5.01, 2.82);
    caixa(p.base, petroleo, 4.35, .39, 1.86, 0, .398, -.10);
    caixa(p.base, salvia, 4.40, .118, 1.89, 0, .65, -.10);
    caixa(p.base, metal, 2.53, .14, 1.64, .06, 1.058, -.203);
    caixa(p.base, salvia, 2.54, .067, 1.67, .06, 1.132, -.205);
    for (const x of [-1.59, -.54, .52, 1.59]) {
      caixa(p.base, salvia, .91, .274, .067, x, .436, .866);
      caixa(p.base, petroleo, .245, .044, .056, x + .02, .493, .918);
      for (const d of [-.368, .368]) parafuso(p.base, x + d, .428, .918, 'z', .03);
    }
    for (const x of [-1.91, 1.91]) {
      caixa(p.base, petroleo, .222, 1.92, .31, x, 1.638, -.49);
      cil(p.base, metal, .062, 1.78, x, 1.736, -.298);
      caixa(p.base, salvia, .32, .15, .42, x, 2.542, -.413);
      for (const y of [.879, 2.54]) parafuso(p.base, x, y, -.184, 'z', .043);
    }

    const apoiados = [p.cabecote, p.volante_motriz, p.volante_livre, p.fita, p.guias, p.motor];
    const duplo = { ...aco, side: T.DoubleSide };
    const carro = p.cabecote;
    caixa(carro, salvia, 2.52, 1.21, .154, 0, centroY, -.185);
    for (const x of [-meio, meio]) {
      cil(carro, salvia, .731, .191, x, centroY, -.192, 'z');
      anel(carro, petroleo, .684, .056, x, centroY, -.011, 'z');
      const borda = anel(carro, dourado, .73, .027, x, centroY, .202, 'z', Math.PI * 1.06);
      borda.rotation.z = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      const chapa = new T.CylinderGeometry(.729, .729, .42, 28, 1, true, x < 0 ? Math.PI : 0, Math.PI);
      malha(carro, chapa, salvia, x, centroY, .004, duplo).rotation.x = Math.PI / 2;
      caixa(carro, petroleo, .178, .564, .317, Math.sign(x) * 1.93, 2.14, -.32);
      for (const y of [1.985, 2.29]) parafuso(carro, Math.sign(x) * 1.93, y, -.144, 'z', .035);
    }
    caixa(carro, petroleo, 2.48, .148, .475, 0, 3.009, -.018);
    caixa(carro, dourado, 2.47, .033, .05, 0, 2.955, .235);
    for (const x of [-.80, -.40, 0, .40, .80]) {
      caixa(carro, salvia, .121, .054, .054, x, 3.019, .235);
      parafuso(carro, x, 2.975, .257, 'z', .027);
    }
    caixa(carro, salvia, .52, .095, .34, .0, 2.38, -.042);
    for (const y of [2.18, 2.25, 2.32, 2.39]) caixa(carro, petroleo, .449, .023, .040, 0, y, -.079);

    const rodas = [[p.volante_motriz, meio, cobre], [p.volante_livre, -meio, salvia]].map(([q, x, cor]) => {
      const roda = grupo(q, x, centroY, .212);
      anel(roda, metal, raio - .048, .053, 0, 0, .058);
      anel(roda, petroleo, raio - .003, .026, 0, 0, .131);
      anel(roda, dourado, raio - .096, .018, 0, 0, .106);
      cil(roda, petroleo, .183, .18, 0, 0, 0, 'z');
      cil(roda, metal, .117, .13, 0, 0, .132, 'z');
      for (let i = 0; i < 7; i++) {
        const q = grupo(roda);
        q.rotation.z = i * TAU / 7;
        barra(q, i === 0 ? dourado : cor, .104, .118, [0, .126, 0], [.075, .538, .071]);
        parafuso(q, .075, .490, .139, 'z', .03);
      }
      return roda;
    });

    function trajeto(s) {
      s = total * volta(s / total);
      if (s < reta) return [-meio + s, centroY + rBanda, 0];
      if (s < reta + arco) {
        const a = Math.PI / 2 - (s - reta) / rBanda;
        return [meio + rBanda * Math.cos(a), centroY + rBanda * Math.sin(a), a - Math.PI / 2];
      }
      if (s < 2 * reta + arco) return [meio - (s - reta - arco), centroY - rBanda, -Math.PI];
      const a = -Math.PI / 2 - (s - 2 * reta - arco) / rBanda;
      return [-meio + rBanda * Math.cos(a), centroY + rBanda * Math.sin(a), a - Math.PI / 2];
    }
    const fitaVertices = [], fitaFaces = [];
    for (let i = 0; i < 86; i++) {
      const [x, y, a] = trajeto(i * total / 86);
      for (const z of [linhaZ - .052, linhaZ + .052]) fitaVertices.push(x, y, z);
      const k = i * 2, n = (k + 2) % 172;
      fitaFaces.push(k, n, k + 1, k + 1, n, n + 1);
    }
    const fita = new T.BufferGeometry();
    fita.setAttribute('position', new T.Float32BufferAttribute(fitaVertices, 3));
    fita.setIndex(fitaFaces);
    fita.computeVertexNormals();
    malha(p.fita, fita, 0x769696, 0, 0, 0, duplo);
    const denteBase = new T.Shape([new T.Vector2(-.034, -.014), new T.Vector2(.037, -.014), new T.Vector2(.017, .033)]);
    const denteGeo = new T.ExtrudeGeometry(denteBase, { depth: .041, bevelEnabled: false });
    const dentes = Array.from({ length: 81 }, () => malha(p.fita, denteGeo, 0xd2d3b5, 0, 0, linhaZ + .028, aco));
    for (const x of [-.485, .485]) {
      caixa(p.guias, petroleo, .158, .65, .20, x, 1.986, .218);
      caixa(p.guias, dourado, .142, .31, .074, x, 1.878, .358);
      cil(p.guias, cobre, .096, .111, x, 1.707, .468, 'z');
      cil(p.guias, metal, .061, .091, x, 1.707, .546, 'z');
      parafuso(p.guias, x, 1.707, .603, 'z', .031);
    }

    cil(p.motor, salvia, .247, .59, 1.82, 2.65, -.368, 'x');
    for (let i = 0; i < 8; i++) anel(p.motor, petroleo, .245, .019, 1.57 + i * .067, 2.65, -.368, 'x');
    const eixoMotor = grupo(p.motor, 2.13, 2.65, -.368);
    cil(eixoMotor, metal, .121, .113, 0, 0, 0, 'x');
    caixa(eixoMotor, dourado, .057, .147, .030, .062, 0, 0);
    caixa(p.motor, salvia, .32, .17, .163, 1.83, 2.712, -.11);
    for (const x of [1.73, 1.95]) parafuso(p.motor, x, 2.71, -.012, 'z', .029);

    const morsa = [-1, 1].map(lado => {
      const q = grupo(p.morsa, lado * .467, 0, -.059);
      caixa(q, cobre, .31, .245, .596, 0, 1.27, 0);
      caixa(q, metal, .119, .217, .583, -lado * .126, 1.31, 0);
      for (let i = 0; i < 5; i++) caixa(q, dourado, .12, .023, .032, -lado * .139, 1.404, -.244 + i * .12);
      parafuso(q, lado * .045, 1.336, .323, 'z', .041);
      return { q, lado };
    });
    for (const x of [-.74, .74]) caixa(p.morsa, petroleo, .47, .092, .71, x, 1.164, -.059);

    const roletes = [-1.16, -.82, -.48].map(z => {
      const q = grupo(p.avanco, 0, 1.105, z);
      cil(q, metal, .071, .911, 0, 0, 0, 'x');
      cil(q, cobre, .062, .044, .481, 0, 0, 'x');
      caixa(q, salvia, .032, .109, .025, .512, 0, 0);
      return q;
    });
    for (const x of [-.47, .47]) caixa(p.avanco, petroleo, .103, .153, 1.08, x, 1.06, -.88);

    function perfilTubular(q, comprimento) {
      const caixaVazada = new T.Shape([
        new T.Vector2(-.198, -.176), new T.Vector2(.198, -.176),
        new T.Vector2(.224, -.150), new T.Vector2(.224, .150), new T.Vector2(.198, .176),
        new T.Vector2(-.198, .176), new T.Vector2(-.224, .150), new T.Vector2(-.224, -.150),
      ]);
      const furo = new T.Path();
      furo.moveTo(-.163, -.116); furo.lineTo(-.163, .116); furo.lineTo(.163, .116);
      furo.lineTo(.163, -.116); furo.closePath();
      caixaVazada.holes.push(furo);
      const geo = new T.ExtrudeGeometry(caixaVazada, { depth: comprimento, bevelEnabled: false });
      return malha(q, geo, 0xb4bec0, 0, 0, 0, aco);
    }
    const perfilInteiro = perfilTubular(p.material, 1);
    const corte = perfilTubular(p.material, .37);
    const amostra = perfilTubular(p.material, .333);
    amostra.position.set(.54, .988, .891);
    amostra.rotation.set(.453, -.16, 0);

    const calha = grupo(p.calha, .27, .858, .812);
    calha.rotation.x = .453;
    caixa(calha, salvia, 1.43, .083, 1.02, 0, 0, 0);
    for (const x of [-.684, .683]) {
      caixa(calha, petroleo, .063, .179, 1.02, x, .051, 0);
      caixa(calha, dourado, .070, .033, 1.02, x, .148, 0);
    }
    for (let i = 0; i < 6; i++) caixa(calha, metal, 1.25, .033, .029, 0, .049, -.389 + i * .149);

    const agulha = medidor(2.10, 1.14, .66, .221);
    barra(p.indicador, petroleo, .112, .116, [2.10, .54, .59], [2.10, 1.08, .66]);
    const lasca = new T.IcosahedronGeometry(1, 0);
    const cavacos = Array.from({ length: 21 }, (_, i) => malha(p.cavacos, lasca, i % 4 ? metal : cobre, 0, 0, 0, aco));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      apoiados.forEach(pai => { pai.position.y = -.494 * e.curso; });
      rodas.forEach(q => { q.rotation.z = -e.percurso / rBanda; });
      eixoMotor.rotation.x = -2.84 * e.percurso / rBanda;
      dentes.forEach((m, k) => {
        const [x, y, a] = trajeto(e.percurso + k * total / dentes.length);
        m.position.set(x, y, linhaZ + .029);
        m.rotation.z = a;
      });
      const n = Math.floor(e.tempo / 4.8 + .065);
      roletes.forEach(q => { q.rotation.x = (n + e.avanco) * .45 / .071; });
      morsa.forEach(({ q, lado }) => { q.position.x = lado * (.467 - .075 * e.mordida); });
      const topo = e.corte ? linhaZ : .243 + .522 * e.avanco;
      perfilInteiro.position.set(0, nivelMesa + .171, -.941 + e.avanco * .080);
      perfilInteiro.scale.z = topo - perfilInteiro.position.z;
      corte.position.set(.14 * e.queda, nivelMesa + .171 - .45 * e.queda, linhaZ + .66 * e.queda);
      corte.rotation.set(.43 * e.queda, .28 * e.queda, .31 * e.queda);
      corte.visible = e.ativo && !e.falhou && e.corte && e.fase < .918;
      const serrando = e.ativo && !e.falhou && e.curso > .27 && !e.corte;
      cavacos.forEach((m, i) => {
        const s = volta(e.tempo * 2.5 + i * .049);
        const sinal = i % 3 - 1;
        const y = centroY - rBanda - .494 * e.curso;
        m.position.set(-.195 + s * sinal * .39, y + s * .12 - s * s * .46, linhaZ + s * (.36 + (i % 5) * .11));
        m.rotation.set(s * 6, s * 9, i + s * 3);
        m.scale.set(.025, .013 + (i % 4) * .003, .019);
        m.visible = serrando;
      });
      agulha.rotation.z = 2.05 - 4.10 * (e.falhou ? 1 : serrando ? .76 + .09 * Math.sin(e.tempo * 14) : e.ativo ? .16 : 0);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const mat of mats.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03075SerraFitaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03075SerraFitaV1"]=a;})();
;(function(){if(typeof K["MPM03075SerraFitaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03075SerraFitaV1",true);
