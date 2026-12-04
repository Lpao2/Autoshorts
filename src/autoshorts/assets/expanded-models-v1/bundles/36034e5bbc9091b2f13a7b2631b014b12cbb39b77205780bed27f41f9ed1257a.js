;(function(){if(Object.hasOwn(K,"MPM03105DegeloPneumaticoAsaV1")||Object.hasOwn(window,"MPM03105DegeloPneumaticoAsaV1"))throw Error("Expanded namespace occupied: "+"MPM03105DegeloPneumaticoAsaV1");})();
/* Acervo 3D: MPM03105DegeloPneumaticoAsaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03105DegeloPneumaticoAsaV1 && root.MPM03105DegeloPneumaticoAsaV1 !== api) throw Error('namespace ocupado'); root.MPM03105DegeloPneumaticoAsaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "asa", "bota", "gelo", "bomba", "distribuidor", "mangueiras", "indicador", "fluxo"]);
  const pois = Object.freeze(["centro", "base", "asa", "bota", "gelo", "bomba", "distribuidor", "mangueiras", "indicador"]);
  const portas = Object.freeze(["distribuidor"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bota_furada']);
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
    const fase = volta(tempo / 4.5);
    const pressao = ativo ? suave((fase - .08) / .24) * (1 - suave((fase - .48) / .27)) * (falhou ? .19 : 1) : 0;
    return { ativo, falhou, tempo, fase, pressao };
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
    g.name = nome || 'MPM03105DegeloPneumaticoAsaV1';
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

    function elipse(pai, cor, x, y, z, rx, ry, rz, op, n = 12, h = 7) {
      const m = malha(pai, new T.SphereGeometry(1, n, h), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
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

    base(5.48, 2.38);
    const ys = 2.17;
    perfil(p.asa, C.salvia, [[-2.54,2.24],[2.37,2.4],[2.6,2.21],[2.42,1.81],[-2.51,1.64],[-2.68,1.91]], -.9, .36);
    viga(p.asa, C.metal, .16, .22, [-2.54,1.91,-.53], [2.55,2.10,-.53]);
    viga(p.asa, C.amarelo, .067, .086, [-2.54,1.66,.57], [2.51,1.85,.57]);
    viga(p.asa, C.amarelo, .067, .086, [-2.54,2.24,.31], [2.36,2.41,.31]);
    for (let i = 0; i < 9; i++) {
      const x = -2.40 + i * .61, y = ys + .04 * x;
      const q = grupo(p.asa, x, y, 0);
      q.rotation.y = -Math.PI / 2;
      perfil(q, i % 2 ? C.creme : C.metal, [[-.58,-.43],[.45,-.25],[.65,-.066],[.60,.075],[.31,.18],[-.61,.15]], -.034, .068);
      parafuso(p.asa, x, 1.77 + .04 * x, .62, 'z', .029);
    }
    for (const x of [-2.05, 2.05]) {
      viga(p.base, C.petroleo, .255, .49, [x, .25, -.43], [x, 1.74 + x * .04, -.43]);
    }

    const celulas = [], lascas = [];
    for (let i = 0; i < 10; i++) {
      const x = -2.23 + i * .493, y = ys + .04 * x;
      const q = grupo(p.bota, x, y, .48);
      elipse(q, i % 2 ? C.petroleo : C.escuro, 0, 0, 0, .275, .285, .29, {}, 14, 8);
      viga(q, C.salvia, .024, .031, [-.23,-.15,.188], [-.23,.12,.261]);
      celulas.push(q);
      const fragmento = grupo(p.gelo, x, y + .24, .68);
      const a = .036 * (i % 3);
      perfil(fragmento, i % 2 ? C.gelo : C.creme,
        [[-.235,-.073],[-.174,.105],[.012,.118+a],[.148,.078+a],[.23,-.018],[.182,-.128],[-.012,-.10]], -.078, .14);
      barra(fragmento, C.branco, .017, [-.165,.073,.067], [.12,.084+a,.068]);
      lascas.push(fragmento);
    }

    cilindro(p.bomba, C.salvia, .301, .46, -1.72, .73, .20, 'z');
    for (let j = 0; j < 5; j++) anel(p.bomba, C.petroleo, .291, .022, -1.72, .73, .025 + j * .073);
    cilindro(p.bomba, C.escuro, .245, .04, -1.72, .73, .454, 'z');
    anel(p.bomba, C.amarelo, .277, .028, -1.72, .73, .46);
    const impulsor = engrenagem(p.bomba, C.metal, .212, .065, -1.72, .73, .501, 9);
    caixa(p.distribuidor, C.salvia, .82, .43, .31, -.75, .90, .37);
    caixa(p.distribuidor, C.amarelo, .75, .068, .048, -.75, 1.075, .55);
    const carretel = grupo(p.distribuidor, -.75, .87, .58);
    barra(carretel, C.metal, .036, [-.28,0,0], [.28,0,0]);
    for (const x of [-.16,.12]) cilindro(carretel, C.cobre, .088, .083, x, 0, 0, 'x');
    for (const x of [-1.07,-.43]) parafuso(p.distribuidor, x, .74, .55);

    const principal = curva([[-1.51,.85,.56],[-1.29,.98,.64],[-.97,.97,.63],[-.57,1.03,.63],[.08,1.28,.61],[1.95,1.28,.58]]);
    tubo(p.mangueiras, C.cobre, .042, principal, 34);
    const ar = grupo(p.fluxo);
    ar.name = 'ar';
    const ramos = [];
    for (const x of [-1.78, -.79, .19, 1.18, 2.16]) {
      const caminho = curva([[x * .84,1.29,.57],[x,1.40,.62],[x,1.93 + .04 * x,.50]]);
      tubo(p.mangueiras, C.azul, .033, caminho, 16);
      ramos.push(fluxo(ar, C.agua, 4, .039, caminho));
    }
    const circulacao = fluxo(ar, C.azul, 9, .043, principal);
    const leitura = medidor(2.08, .70, .89, .255);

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
      impulsor.rotation.z = e.tempo * 7.5;
      carretel.position.x = -.75 + .145 * e.pressao;
      celulas.forEach((q, i) => {
        const u = e.ativo ? suave((e.fase - .08 - .012 * i) / .20) *
          (1 - suave((e.fase - .48) / .27)) * (e.falhou ? .19 : 1) : 0;
        q.scale.set(1, 1 + .29 * u, 1 + .63 * u);
      });
      lascas.forEach((q, i) => {
        const u = e.ativo && !e.falhou ? suave((e.fase - .28 - .008 * i) / .23) : 0;
        q.position.x = -2.23 + i * .493 + ((i % 3) - 1) * .11 * u;
        q.position.y = ys + .04 * (-2.23 + i * .493) + .24 + .48 * u - .26 * u * suave((e.fase - .6) / .3);
        q.position.z = .68 + u * .58;
        q.rotation.set(.76 * u, (i % 2 ? .72 : -.61) * u, u * .37);
        q.visible = e.fase < .82 || e.falhou;
      });
      circulacao(e.tempo * .53, e.ativo, .68 + e.pressao * .4);
      ramos.forEach((onda, i) => onda(e.tempo * .78 + i * .13, e.pressao > .12));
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
;(function(){const a=window["MPM03105DegeloPneumaticoAsaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03105DegeloPneumaticoAsaV1"]=a;})();
;(function(){if(typeof K["MPM03105DegeloPneumaticoAsaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03105DegeloPneumaticoAsaV1",true);
