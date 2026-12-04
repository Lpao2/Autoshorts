;(function(){if(Object.hasOwn(K,"MPM03106EmpilhadeiraCorteV1")||Object.hasOwn(window,"MPM03106EmpilhadeiraCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03106EmpilhadeiraCorteV1");})();
/* Acervo 3D: MPM03106EmpilhadeiraCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03106EmpilhadeiraCorteV1 && root.MPM03106EmpilhadeiraCorteV1 !== api) throw Error('namespace ocupado'); root.MPM03106EmpilhadeiraCorteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "chassi", "contrapeso", "cabine", "mastro", "cilindro", "correntes", "garfos", "palete", "indicador", "oleo"]);
  const pois = Object.freeze(["centro", "base", "chassi", "contrapeso", "cabine", "mastro", "cilindro", "correntes", "garfos", "palete", "indicador"]);
  const portas = Object.freeze(["cilindro"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'valvula_travada']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  function suave(n) {
    const u = limite(n);
    return u * u * (3 - 2 * u);
  }

  function normalizar(controles) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const fase = volta(tempo / 5.2);
    const curso = ativo && !falhou ? suave(fase / .38) * (1 - suave((fase - .59) / .38)) : 0;
    const pressao = ativo ? (falhou ? .13 + .13 * Math.sin(tempo * 3) : .24 + .60 * curso) : 0;
    return { ativo, falhou, tempo, curso, pressao };
  }

  function bloco(T, w, h, d, r = .035) {
    r = Math.min(r, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const ponto = new T.Vector3(), centro = new T.Vector3(), normal = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      ponto.fromBufferAttribute(pos, i);
      centro.set(
        limite(ponto.x, -w / 2 + r, w / 2 - r),
        limite(ponto.y, -h / 2 + r, h / 2 - r),
        limite(ponto.z, -d / 2 + r, d / 2 - r),
      );
      normal.subVectors(ponto, centro).normalize();
      ponto.copy(centro).addScaledVector(normal, r);
      pos.setXYZ(i, ponto.x, ponto.y, ponto.z);
      nor.setXYZ(i, normal.x, normal.y, normal.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03106EmpilhadeiraCorteV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const materiais = new Map();
    const geometrias = new Set();
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    const ferro = { roughness: .52, metalness: .23 };
    const luz = (cor, emissiveIntensity = .63) => ({ emissive: cor, emissiveIntensity });

    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, materiais.get(chave));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op, r = .033) {
      return malha(pai, bloco(T, w, h, d, r), cor, x, y, z, op);
    }

    function cilindro(pai, cor, r, h, x, y, z, eixo = 'y', n = 16, op = ferro, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function ajusta(m, a, b) {
      const inicio = V(a), delta = V(b).sub(inicio);
      m.position.copy(inicio).addScaledVector(delta, .5);
      m.scale.y = delta.length();
      m.quaternion.setFromUnitVectors(vertical, delta.normalize());
      return m;
    }

    function barra(pai, cor, r, a, b, n = 8, op = ferro) {
      return ajusta(cilindro(pai, cor, r, 1, 0, 0, 0, 'y', n, op), a, b);
    }

    function viga(pai, cor, w, d, a, b) {
      return ajusta(caixa(pai, cor, w, 1, d, 0, 0, 0), a, b);
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', arco = TAU, n = 22, op = ferro) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n, arco), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      return m;
    }

    function perfil(pai, cor, contorno, z, d, op) {
      const forma = new T.Shape(contorno.map(([x, y]) => new T.Vector2(x, y)));
      const geo = new T.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false, steps: 1 });
      return malha(pai, geo, cor, 0, 0, z, op);
    }

    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V), false, 'centripetal');
    }

    function tubo(pai, cor, r, caminho, n = 24, op = ferro) {
      return malha(pai, new T.TubeGeometry(caminho, n, r, 6, false), cor, 0, 0, 0, op);
    }

    function meiaCasca(pai, cor, x, y, z, r, h, op = ferro) {
      // A meia circunferência traseira deixa todo o eixo à vista de +Z.
      const forma = [[r, -h / 2], [r, h / 2], [r - .035, h / 2], [r - .035, -h / 2], [r, -h / 2]]
        .map(([a, b]) => new T.Vector2(a, b));
      malha(pai, new T.LatheGeometry(forma, 16, Math.PI / 2, Math.PI), cor, x, y, z, { ...op, side: T.DoubleSide });
      for (const lado of [-1, 1]) {
        barra(pai, C.amarelo, .027, [x + lado * r, y - h / 2, z], [x + lado * r, y + h / 2, z], 6);
      }
    }

    function parafuso(pai, x, y, z, eixo = 'z', r = .038) {
      return cilindro(pai, C.metal, r, .042, x, y, z, eixo, 6);
    }

    function base(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.petroleo, .54, .125, d * .96, x, .0625, 0);
        for (const z of [-d * .37, d * .37]) parafuso(p.base, x, .214, z, 'y', .052);
      }
      caixa(p.base, C.petroleo, w, .11, d, 0, .146, 0);
      caixa(p.base, C.salvia, w - .12, .047, d - .115, 0, .223, 0);
      for (const x of [-w * .35, w * .35]) {
        caixa(p.base, C.metal, w * .12, .032, .042, x, .151, d / 2);
      }
    }

    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cilindro(q, C.petroleo, r * 1.09, .112, 0, 0, 0, 'z');
      cilindro(q, C.creme, r * .96, .031, 0, 0, .062, 'z');
      anel(q, C.amarelo, r, .017, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const radial = grupo(q, 0, 0, .085);
        radial.rotation.z = 2.10 - i * .70;
        caixa(radial, i > 4 ? C.vermelho : C.escuro, .019, r * .17, .014, 0, r * .74, 0);
      }
      const ponteiro = grupo(q, 0, 0, .107);
      caixa(ponteiro, C.brasa, .023, r * .87, .022, 0, r * .33, 0);
      cilindro(q, C.petroleo, .037, .026, 0, 0, .125, 'z', 10);
      return valor => { ponteiro.rotation.z = 2.10 - 4.20 * limite(valor); };
    }

    function fluxo(pai, cor, n, r, rota) {
      const geo = new T.SphereGeometry(r, 7, 5);
      const contas = Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, luz(cor)));
      return (fase, visivel, tamanho = 1) => {
        contas.forEach((m, i) => {
          const u = volta(fase + i / n);
          rota.getPointAt(u, m.position);
          m.rotation.set(0, 0, 0);
          m.scale.setScalar(tamanho);
          m.visible = visivel;
        });
      };
    }

    function engrenagem(pai, cor, r, d, x, y, z, n = 12) {
      const q = grupo(pai, x, y, z);
      const pontos = [];
      for (let i = 0; i < n * 4; i++) {
        const a = TAU * i / (n * 4), raio = i % 4 < 2 ? r : r * .83;
        pontos.push([raio * Math.cos(a), raio * Math.sin(a)]);
      }
      perfil(q, cor, pontos, -d / 2, d, ferro);
      cilindro(q, C.petroleo, r * .41, d + .046, 0, 0, 0, 'z', 14);
      cilindro(q, C.metal, r * .18, d + .084, 0, 0, 0, 'z', 8);
      return q;
    }

    base(5.64, 2.68);
    const traseira = -1.91, dianteira = -.16;
    for (const [x, r] of [[traseira,.34], [dianteira,.41]]) {
      for (const z of [-.73, .73]) {
        cilindro(p.chassi, C.escuro, r, .283, x, .253+r, z, 'z', 24);
        anel(p.chassi, C.petroleo, r * .87, .048, x, .253+r, z + .16);
        cilindro(p.chassi, C.metal, r * .54, .031, x, .253+r, z + .16, 'z');
        for (let i = 0; i < 5; i++) {
          const a = TAU * i / 5;
          parafuso(p.chassi, x + r * .34 * Math.cos(a), .253 + r + r * .34 * Math.sin(a), z + .192, 'z', .028);
        }
        for (let i = 0; i < 15; i++) {
          const q = grupo(p.chassi, x, .253 + r, z);
          q.rotation.z = TAU * i / 15;
          caixa(q, C.petroleo, .075, .038, .258, 0, r - .006, 0);
        }
      }
    }
    caixa(p.chassi, C.salvia, 2.42, .31, 1.26, -1.12, .73, -.03);
    caixa(p.chassi, C.amarelo, 1.51, .072, .045, -1.15, .87, .65);
    caixa(p.chassi, C.escuro, .70, .31, .12, -1.25, .95, .51);
    for (let i = 0; i < 6; i++) caixa(p.chassi, C.metal, .395, .022, .048, -1.27, .832 + .045 * i, .61);
    perfil(p.contrapeso, C.laranja, [[-2.41,.74],[-2.4,1.29],[-2.24,1.49],[-1.69,1.49],[-1.65,.98],[-1.94,.83]], -.69, 1.38);
    for (const z of [-.49,.49]) {
      caixa(p.contrapeso, C.amarelo, .63, .054, .091, -2.07, 1.49, z);
      parafuso(p.contrapeso, -2.04, 1.52, z, 'y', .051);
    }
    for (let i = 0; i < 4; i++) caixa(p.contrapeso, C.petroleo, .44, .024, .035, -2.12, 1.10 + .066 * i, .706);

    for (const z of [-.59,.59]) {
      viga(p.cabine, C.petroleo, .13, .114, [-1.77,1.36,z], [-1.80,2.76,z]);
      viga(p.cabine, C.petroleo, .125, .114, [-.44,1.04,z], [-.36,2.76,z]);
      viga(p.cabine, C.salvia, .12, .13, [-1.89,2.78,z], [-.25,2.78,z]);
    }
    for (let i = 0; i < 7; i++) caixa(p.cabine, C.salvia, .10, .067, 1.27, -1.78 + .237 * i, 2.78, 0);
    caixa(p.cabine, C.escuro, .59, .126, .65, -1.39, 1.27, -.02);
    const encosto = caixa(p.cabine, C.escuro, .14, .44, .60, -1.66, 1.48, -.02);
    encosto.rotation.z = .17;
    barra(p.cabine, C.metal, .041, [-.64,1.03,0], [-.84,1.54,0]);
    const volante = anel(p.cabine, C.escuro, .185, .034, -.84, 1.56, 0, 'y');
    volante.rotateY(.36);
    barra(p.cabine, C.metal, .025, [-.84,1.58,-.15], [-.84,1.55,.15]);

    for (const z of [-.46, .55]) {
      caixa(p.mastro, C.escuro, .22, 2.97, .215, .36, 1.79, z);
      caixa(p.mastro, C.metal, .113, 2.95, .067, .478, 1.79, z + .095);
      for (const y of [.46, 1.33, 2.18, 3.13]) parafuso(p.mastro, .37, y, z + .145, 'z', .037);
    }
    for (const y of [.54, 2.84, 3.12]) caixa(p.mastro, C.salvia, .25, .112, 1.24, .34, y, .06);
    meiaCasca(p.cilindro, C.salvia, .21, 1.06, .82, .129, 1.24);
    cilindro(p.cilindro, C.cobre, .145, .10, .21, .46, .82);
    const haste = barra(p.cilindro, C.metal, .064, [.21, .78, .82], [.21, 2.07, .82], 12);
    const par = [];
    for (const z of [-.43, .86]) {
      const polia = engrenagem(p.correntes, C.cobre, .185, .074, .36, 2.89, z, 11);
      const caminho = curva([[.23,.68,z],[.23,2.69,z],[.24,2.92,z],[.37,3.054,z],[.506,2.92,z],[.51,2.71,z],[.51,.69,z]]);
      tubo(p.correntes, C.escuro, .022, caminho, 32);
      const elos = Array.from({ length: 17 }, () => anel(p.correntes, C.metal, .046, .015, 0, 0, 0, 'z', TAU, 8));
      par.push({ polia, caminho, elos });
    }
    const carro = grupo(p.garfos, .66, .42, .06);
    const palete = grupo(p.palete, 1.66, .55, .06);
    caixa(carro, C.salvia, .248, .44, 1.31, 0, .18, 0);
    for (const z of [-.43,.43]) {
      caixa(carro, C.petroleo, .17, .50, .187, .14, .224, z);
      perfil(carro, C.metal, [[.12,-.041],[1.90,-.041],[1.95,.009],[1.86,.061],[.12,.084]], z-.094, .188);
      parafuso(carro, .22, .413, z + .10);
    }
    for (const z of [-.52,-.19,.19,.52]) caixa(palete, C.madeira, 1.65, .067, .175, 0, .066, z);
    for (const x of [-.67, 0, .67]) caixa(palete, C.madeira, .132, .11, 1.20, x, 0, 0);
    for (const x of [-.35,.35]) for (const z of [-.29,.29]) {
      caixa(palete, C.creme, .65, .44, .52, x, .322, z);
      caixa(palete, C.amarelo, .096, .022, .52, x, .55, z);
      caixa(palete, C.madeira, .098, .35, .025, x, .31, z + .273);
    }
    const rota = curva([[-.98,.89,.68],[-.62,.72,1.10],[-.21,.52,1.18],[.21,.51,.87]]);
    tubo(p.cilindro, C.cobre, .041, rota, 20);
    const oleo = fluxo(p.oleo, C.laranja, 9, .047, rota);
    const leitura = medidor(-1.49, .61, 1.11, .218);

    // Poses ocultas também voltam ao repouso antes de calcular cada quadro.
    const repouso = [];
    g.traverse(q => {
      if (q !== g) repouso.push([q, q.position.clone(), q.quaternion.clone(), q.scale.clone(), q.visible]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [q, pos, rot, escala, visivel] of repouso) {
        q.position.copy(pos);
        q.quaternion.copy(rot);
        q.scale.copy(escala);
        q.visible = visivel;
      }
      carro.position.y = .42 + 1.66 * e.curso;
      palete.position.y = .55 + 1.66 * e.curso;
      ajusta(haste, [.21,.58,.82], [.21,1.68 + 1.01 * e.curso,.82]);
      for (const { polia, caminho, elos } of par) {
        polia.rotation.z = -e.curso * 4.9;
        elos.forEach((m, i) => {
          const u = volta(i / elos.length + .28 * e.curso);
          caminho.getPointAt(u, m.position);
          m.rotation.y = i % 2 ? .91 : 0;
        });
      }
      oleo(e.tempo * .68, e.ativo && !e.falhou);
      leitura(e.pressao);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const material of materiais.values()) material.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03106EmpilhadeiraCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03106EmpilhadeiraCorteV1"]=a;})();
;(function(){if(typeof K["MPM03106EmpilhadeiraCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03106EmpilhadeiraCorteV1",true);
