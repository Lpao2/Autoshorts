;(function(){if(Object.hasOwn(K,"MPM03087ColunaLombarV1")||Object.hasOwn(window,"MPM03087ColunaLombarV1"))throw Error("Expanded namespace occupied: "+"MPM03087ColunaLombarV1");})();
/* Acervo 3D: MPM03087ColunaLombarV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03087ColunaLombarV1 && root.MPM03087ColunaLombarV1 !== api) throw Error('namespace ocupado'); root.MPM03087ColunaLombarV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "sacro", "corpos", "placas", "arcos", "facetas", "discos", "nucleo", "nervos", "canal", "ligamento", "carga", "indicador"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["carga_axial", "sacro"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'carga_elevada']);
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
    const carga = ativo ? .47-.42*Math.cos(tempo*1.85) : .04;
    const cargaLocal = falhou ? Math.min(1,carga*1.39+.15) : carga;
    return { carga, cargaLocal };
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
    g.name = nome || 'MPM03087ColunaLombarV1';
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
      const geo = forma('esfera', () => new T.SphereGeometry(1, 12, 8));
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
      return malha(pai, new T.TubeGeometry(curva(pontos), seg, r, 6, false), cor, 0, 0, 0, op);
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
    berco(3.62, 1.82);
    caixa(p.base, C.petroleo, 1.75, .108, 1.43, -.10, .228, -.07);
    caixa(p.base, C.salvia, 1.57, .059, 1.30, -.10, .298, -.07);
    for (const x of [-.78, .57]) for (const z of [-.64,.49]) pino(p.base,x,.343,z,'y',.043);

    const osso = 0xdfcbb0, cortical = 0xe8d6bd, trabecular = 0xcdb098;
    const cartilagem = 0xcfada8, periferia = 0xc29e9c, lamela = 0xdfc3ba;
    const nervo = 0xe4c581, duramater = 0xd4a798, nucleo = 0x9abbba;
    const niveis = [
      { x: -.37, y: .969, rx: .563, rz: .560, h: .366 },
      { x: -.48, y: 1.557, rx: .548, rz: .534, h: .361 },
      { x: -.56, y: 2.059, rx: .523, rz: .498, h: .351 },
      { x: -.55, y: 2.555, rx: .485, rz: .465, h: .336 },
      { x: -.48, y: 3.038, rx: .449, rz: .424, h: .319 },
    ];

    // Superfície contínua entre contornos horizontais. O rebaixo posterior dá a forma reniforme.
    function volume(camadas, seg = 22) {
      const pos = [], ids = [];
      for (const [y, rx, rz, cx, entrada, recorte = 0] of camadas) {
        for (let k = 0; k < seg; k++) {
          const t = k*TAU/seg;
          const c = Math.cos(t), s = Math.sin(t);
          const rebaixo = entrada * Math.max(0,c)**9;
          pos.push(cx + rx*(c-rebaixo), y + .019*Math.cos(t*2)*c + recorte*Math.max(0,s)**3, rz*s*(1+.095*c));
        }
      }
      for (let j = 0; j < camadas.length-1; j++) for (let k=0; k<seg;k++) {
        const a = j*seg+k, b = j*seg+(k+1)%seg;
        ids.push(a,a+seg,b+seg,a,b+seg,b);
      }
      for (const [base, sentido] of [[0,-1],[(camadas.length-1)*seg,1]]) {
        const c = pos.length/3, [y,,,x] = camadas[base/seg];
        pos.push(x,y,0);
        for(let k=0;k<seg;k++) {
          const a=base+k, b=base+(k+1)%seg;
          if (sentido < 0) ids.push(c,a,b);
          else ids.push(c,b,a);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setIndex(ids);
      geo.computeVertexNormals();
      return geo;
    }
    function corpoOsseo(pai, rx, rz, h, cor, corte = 0) {
      const contornos = [
        [-.50,.66,.69],[-.475,.88,.89],[-.36,.994,.997],[-.17,.963,.963],
        [.11,.969,.958],[.34,1,1],[.46,.91,.92],[.50,.68,.71],
      ].map(([y,x,z]) => [h*y,rx*x,rz*z,0,.155,corte*Math.max(0,Math.sign(-corte)*y*2)**2]);
      return malha(pai,volume(contornos),cor);
    }
    function ossoEntre(pai, cor, a, b, w, d) {
      const m = esfera(pai,cor,0,0,0,w,1,d);
      estender(m,a,b);
      m.scale.y *= .66;
      return m;
    }

    const sacro = grupo(p.sacro, -.08, 0, 0);
    malha(sacro, volume([
      [.324,.175,.21,.025,.17],[.355,.255,.33,.01,.14],[.435,.31,.48,-.015,.18],
      [.565,.37,.60,-.045,.18],[.652,.39,.56,-.079,.18],[.739,.35,.46,-.112,.16],
    ]), 0xd6bda4);
    for (const lado of [-1,1]) {
      const z = lado*.438;
      const asa = esfera(sacro,osso,-.17,.649,z,.305,.121,.264);
      asa.rotation.x = lado*.18;
      for (let j=0;j<3;j++) {
        const marcador = esfera(sacro,0xbb998b,-.362+j*.039,.591-j*.077,lado*(.325-j*.062),
          .038,.026,.061);
        marcador.rotation.z = -.27;
      }
    }
    for (let j=0;j<4;j++) esfera(sacro,trabecular,.232-j*.033,.641-j*.074,0,.091,.062,.085);

    const corpos = [], arcos = [], facetas = [], placas = [];
    for (const [i, nivel] of niveis.entries()) {
      const { x,y,rx,rz,h } = nivel;
      const corpo = grupo(p.corpos,x,y,0);
      corpoOsseo(corpo,rx,rz,h,i%2 ? cortical : osso,i===0 ? -.052 : i===1 ? .063 : 0);
      corpos.push(corpo);
      const placa = grupo(p.placas,x,y,0);
      for (const lado of [-1,1]) {
        const seccionada = (i===0 && lado===1) || (i===1 && lado===-1);
        const q = grupo(placa,0,lado*h*.5,seccionada ? -.137 : 0);
        corpoOsseo(q,rx*.78,rz*(seccionada ? .59 : .78),.025,0xd3b5a5);
      }
      placas.push(placa);

      const arco = grupo(p.arcos,x,y,0);
      const apofise = grupo(p.facetas,x,y,0);
      const abertura = .26 + .034*(4-i)/4;
      for (const lado of [-1,1]) {
        const z = lado*abertura;
        ossoEntre(arco,osso,[rx*.54,.01,z],[rx+.163,.045,z*.76],.122,.105);
        ossoEntre(arco,osso,[rx+.133,.045,z*.96],[rx+.404,-.008,z*.24],.091,.104);
        ossoEntre(arco,cortical,[rx+.105,.041,z*.82],[rx+.23,-.013,z+lado*.34],.073,.103);
        const sup = esfera(apofise,cortical,rx+.176,.151,z*.83,.13,.124,.109);
        sup.rotation.z = -.35;
        const inf = esfera(apofise,trabecular,rx+.279,-.111,z*.69,.125,.118,.094);
        inf.rotation.z = -.40;
        esfera(apofise,cartilagem,rx+.142,.197,z*.94,.099,.040,.091);
      }
      ossoEntre(arco,osso,[rx+.316,.025,0],[rx+.733,-.103,0],.117,.122);
      esfera(arco,cortical,rx+.676,-.083,0,.109,.098,.12);
      arcos.push(arco);
      facetas.push(apofise);
    }

    function anulo(pai, cor, rx, rz, h, min, max, abertura) {
      const geometria = new T.BufferGeometry(), pos = [], ids = [];
      const a = abertura ? 2.46 : 0, b = abertura ? TAU+.55 : TAU;
      const corte = [[max-.031,-.5],[max,-.28],[max,.28],[max-.031,.50],
        [min+.021,.50],[min,.267],[min,-.262],[min+.021,-.50]];
      const c = corte.length, segmentos = 22;
      for (let i=0;i<=segmentos;i++) {
        const t = lerp(a,b,i/segmentos), x = Math.cos(t), z = Math.sin(t);
        for (const [f,y] of corte) pos.push(rx*f*(x-.105*Math.max(0,x)**7),h*y,rz*f*z);
      }
      for(let i=0;i<segmentos;i++) for(let j=0;j<c;j++) {
        const a=i*c+j, b=i*c+(j+1)%c;
        ids.push(a,b,b+c,a,b+c,a+c);
      }
      if (abertura) for (let j=1;j<c-1;j++) {
        const l = segmentos*c;
        ids.push(0,j+1,j,l,l+j,l+j+1);
      }
      geometria.setAttribute('position', new T.Float32BufferAttribute(pos,3));
      geometria.setIndex(ids);
      geometria.computeVertexNormals();
      return malha(pai,geometria,cor,0,0,0,{ side:T.DoubleSide });
    }
    const discos = [], raizes = [];
    const juntas = [[-.30,.763,.435,.463,.088]];
    for (const [i, v] of niveis.entries()) {
      if (i === 0) continue;
      const inf = niveis[i-1];
      juntas.push([(v.x+inf.x)/2,(v.y+inf.y)/2,(v.rx+inf.rx)*.475,
        (v.rz+inf.rz)*.490,v.y-inf.y-(v.h+inf.h)*.50]);
    }
    for (const [i,[x,y,rx,rz,h]] of juntas.entries()) {
      const q = grupo(p.discos,x,y,0), aberto = i === 1;
      anulo(q,periferia,rx,rz,h,.80,1,aberto);
      if (aberto) {
        anulo(q,0xe1c6af,rx,rz,h*.94,.67,.81,true);
        anulo(q,cartilagem,rx,rz,h*.84,.48,.68,true);
      } else {
        anulo(q,lamela,rx,rz,h*.30,.99,1.016,false);
        anulo(q,cartilagem,rx,rz,h*.97,.43,.81,false);
        esfera(q,lamela,0,0,0,rx*.48,h*.475,rz*.48);
      }
      const gel = i===1 ? grupo(p.nucleo,x,y,0) : null;
      if (gel) {
        esfera(gel,nucleo,rx*.10,0,rz*.175,rx*.47,h*.43,rz*.48);
        esfera(gel,0xbdd0c6,-rx*.07,h*.28,rz*.26,rx*.23,h*.17,rz*.26);
      }
      discos.push([q,gel,x,y,i]);

      for (const lado of [-1,1]) {
        const n = grupo(p.nervos,x+.60,y,0);
        const pts = [[.07,.07,lado*.075],[.085,.033,lado*.19],[.08,-.045,lado*.36],
          [.19,-.083,lado*.57],[.34,-.092,lado*.73],[.57,-.136,lado*.88]];
        tubo(n,nervo,i===1 ? .055 : .044,pts,{},24);
        tubo(n,0xe0b784,.027,[[.19,-.083,lado*.57],[.24,-.135,lado*.62],
          [.31,-.22,lado*.68],[.45,-.255,lado*.77]],{},16);
        esfera(n,0xe8cb94,.16,-.067,lado*.49,.083,.063,.078);
        raizes.push([n,x+.60,y,i,lado]);
      }
    }
    const canal = grupo(p.canal,0,.73,0);
    tubo(canal,duramater,.132,[[.227,0,0],[.157,.46,0],[.046,1.03,0],
      [.025,1.57,0],[.057,2.0,0],[.085,2.46,0]],{},26);
    for (const z of [-.064,0,.061]) {
      tubo(canal,0xe2c28d,.021,[[.325,.06,z],[.267,.45,z*.89],[.158,.93,z*1.08],
        [.13,1.48,z*.88],[.15,1.99,z],[.188,2.36,z]],{},22);
    }
    const ligamento = grupo(p.ligamento,0,.74,0);
    tubo(ligamento,0xc3a49a,.031,[[-.78,.01,-.218],[-.905,.42,-.218],[-.991,.94,-.218],
      [-1.055,1.46,-.209],[-1.005,1.96,-.198],[-.897,2.41,-.184]],{},28);

    const carga = grupo(p.carga,-.47,3.235,0);
    caixa(carga,C.metal,1.03,.086,.97,0,0,0,.032);
    caixa(carga,C.petroleo,.72,.094,.65,0,.081,-.04);
    cilindro(carga,C.salvia,.147,.228,0,.225,-.04,'y',16);
    anel(carga,C.cobre,.143,.026,0,.324,-.04,'y');
    for(const x of [-.36,.36]) pino(carga,x,.063,.327,'y',.033);
    const medidor = relogio(p.indicador,1.52,1.96,.54,.235,.26);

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
      for (const [i,{x,y}] of niveis.entries()) {
        const abaixo = .023 + .037 * i;
        for (const q of [corpos[i],arcos[i],facetas[i],placas[i]]) {
          q.position.set(x + .022 * i * e.carga, y - abaixo * e.carga, 0);
        }
      }
      for (const [q,gel,x,y,i] of discos) {
        const baixa = i === 0 ? .013 : .023 + (i-.5)*.037;
        q.position.set(x + .020 * i * e.carga, y - baixa*e.carga, 0);
        q.scale.set(1+.088*e.carga, 1-(i===1 ? .26*e.cargaLocal : .29*e.carga), 1+.096*e.carga);
        if (gel) {
          gel.position.copy(q.position);
          gel.scale.copy(q.scale);
          gel.position.x += .056*e.cargaLocal;
        }
      }
      for (const [q,x,y,i,lado] of raizes) {
        q.position.set(x+.019*i*e.carga,y-(i === 0 ? .021 : .022+i*.044)*e.carga,lado*.019*e.cargaLocal);
        q.rotation.x = lado*.052*e.cargaLocal;
      }
      ligamento.scale.y = canal.scale.y = 1-.069*e.carga;
      carga.position.set(corpos[4].position.x,corpos[4].position.y+.197,0);
      lerRelogio(medidor,e.carga);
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
;(function(){const a=window["MPM03087ColunaLombarV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03087ColunaLombarV1"]=a;})();
;(function(){if(typeof K["MPM03087ColunaLombarV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03087ColunaLombarV1",true);
