;(function(){if(Object.hasOwn(K,"MPM03107PonteRolanteV1")||Object.hasOwn(window,"MPM03107PonteRolanteV1"))throw Error("Expanded namespace occupied: "+"MPM03107PonteRolanteV1");})();
/* Acervo 3D: MPM03107PonteRolanteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03107PonteRolanteV1 && root.MPM03107PonteRolanteV1 !== api) throw Error('namespace ocupado'); root.MPM03107PonteRolanteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "colunas", "trilhos", "ponte", "carro", "talha", "gancho", "carga", "indicador"]);
  const pois = Object.freeze(["centro", "base", "colunas", "trilhos", "ponte", "carro", "talha", "gancho", "carga", "indicador"]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'fim_de_curso']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, u) => a + (b - a) * u;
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
    const fase = volta(tempo / 6.7);
    const z = ativo ? .55 * Math.sin(tempo * .98) : 0;
    const x = falhou ? mistura(.2,1.80,suave(tempo / 1.8)) : ativo ? 1.61 * Math.sin(tempo * 1.07 - .53) : -.81;
    const altura = falhou ? .75 + .38 * suave(tempo / 1.7) : .44 + .80 * suave(fase / .40) * (1 - suave((fase - .58) / .39));
    return { z, x, altura };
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
    g.name = nome || 'MPM03107PonteRolanteV1';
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

    base(5.65, 2.82);
    for (const x of [-2.48, 2.48]) {
      for (const z of [-1.01,.98]) {
        caixa(p.colunas, C.petroleo, .38, .11, .34, x, .292, z);
        caixa(p.colunas, C.salvia, .15, 2.79, .22, x, 1.70, z);
        caixa(p.colunas, C.metal, .057, 2.65, .048, x + (x < 0 ? .09 : -.09), 1.70, z + .10);
        viga(p.colunas, C.petroleo, .092, .095, [x,2.48,z], [x,3.05,z * .53]);
        for (const dx of [-.124,.124]) parafuso(p.colunas, x + dx, .36, z + .101, 'y', .036);
      }
      caixa(p.trilhos, C.petroleo, .23, .19, 2.55, x, 3.10, 0);
      caixa(p.trilhos, C.metal, .096, .078, 2.55, x, 3.222, 0);
      for (const z of [-1.16,-.79,-.40,0,.40,.79,1.16]) caixa(p.trilhos, C.cobre, .176, .037, .092, x, 3.229, z);
      for (const z of [-1.19,1.19]) caixa(p.trilhos, C.amarelo, .21, .18, .108, x, 3.27, z);
    }

    const ponte = grupo(p.ponte);
    for (const z of [-.27,.27]) {
      caixa(ponte, C.laranja, 4.99, .27, .145, 0, 3.39, z);
      for (const y of [3.265,3.515]) caixa(ponte, C.amarelo, 5.02, .056, .228, 0, y, z);
      for (let i = 0; i < 11; i++) {
        const x = -2.28 + .455 * i;
        caixa(ponte, C.cobre, .063, .209, .051, x, 3.394, z + .079);
      }
    }
    const rodasPonte = [];
    for (const x of [-2.48,2.48]) {
      caixa(ponte, C.petroleo, .32, .16, .83, x, 3.46, 0);
      for (const z of [-.32,.32]) {
        const q = grupo(ponte, x, 3.326, z);
        cilindro(q, C.metal, .122, .17, 0, 0, 0, 'x');
        cilindro(q, C.cobre, .046, .21, 0, 0, 0, 'x');
        caixa(q, C.petroleo, .026, .054, .042, .111, .069, 0);
        rodasPonte.push(q);
      }
    }

    const carro = grupo(p.carro);
    caixa(carro, C.petroleo, .659, .10, .814, 0, 3.632, 0);
    for (const x of [-.239,.239]) for (const z of [-.27,.27]) {
      cilindro(carro, C.metal, .093, .083, x, 3.579, z, 'z', 12);
      parafuso(carro, x, 3.58, z + .068, 'z', .032);
    }
    for (const x of [-.32,.32]) caixa(carro, C.amarelo, .05, .073, .75, x, 3.693, 0);
    const talha = grupo(p.talha);
    caixa(talha, C.salvia, .62, .31, .331, 0, 3.174, .265);
    caixa(talha, C.amarelo, .598, .047, .041, 0, 3.307, .437);
    const coroa = engrenagem(talha, C.cobre, .167, .065, .09, 3.164, .495, 12);
    const pinhao = engrenagem(talha, C.metal, .107, .056, -.14, 3.18, .495, 9);
    const tambor = grupo(talha, 0, 2.965, .22);
    cilindro(tambor, C.metal, .11, .47, 0, 0, 0, 'x');
    for (let i = 0; i < 9; i++) anel(tambor, C.escuro, .106, .012, -.206 + i * .052, 0, 0, 'x', TAU, 14);
    caixa(tambor, C.cobre, .041, .033, .48, 0, .096, 0).rotation.y = Math.PI / 2;

    const qGancho = grupo(p.gancho);
    const cabos = [-.113,.113].map(x => barra(p.gancho, C.escuro, .022, [x,2.95,.23], [x,1.42,.23]));
    caixa(qGancho, C.salvia, .37, .132, .19, 0, .083, 0);
    for (const x of [-.09,.09]) parafuso(qGancho, x, .088, .101);
    const gancho = anel(qGancho, C.cobre, .121, .039, 0, -.116, .012, 'z', Math.PI * 1.65, 18);
    gancho.rotation.z = .17;
    const qCarga = grupo(p.carga);
    caixa(qCarga, C.madeira, .93, .50, .65, 0, -.51, 0);
    for (const x of [-.35,.35]) {
      caixa(qCarga, C.creme, .081, .514, .668, x, -.51, 0);
      barra(qCarga, C.cobre, .026, [x,-.26,.29], [0,-.14,0]);
      barra(qCarga, C.cobre, .026, [x,-.26,-.29], [0,-.14,0]);
      caixa(qCarga, C.petroleo, .101, .054, .647, x, -.776, 0);
    }
    for (const y of [-.65,-.52,-.38]) caixa(qCarga, C.solo, .69, .021, .027, 0, y, .331);
    const leitura = medidor(2.04,.62,1.40,.226);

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
      ponte.position.z = e.z;
      carro.position.set(e.x, 0, e.z);
      talha.position.set(e.x, 0, e.z);
      rodasPonte.forEach(q => { q.rotation.x = e.z * 7.2; });
      qGancho.position.set(e.x, .64 + e.altura, .22 + e.z);
      qCarga.position.copy(qGancho.position);
      cabos.forEach((q, i) => {
        const dx = (i ? 1 : -1) * .113;
        ajusta(q, [e.x + dx,2.938,.22 + e.z], [e.x + dx,.74 + e.altura,.22 + e.z]);
      });
      tambor.rotation.x = e.altura * 7.7;
      coroa.rotation.z = e.altura * 7.7;
      pinhao.rotation.z = -e.altura * 11.6;
      leitura((e.altura - .44) / .8);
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
;(function(){const a=window["MPM03107PonteRolanteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03107PonteRolanteV1"]=a;})();
;(function(){if(typeof K["MPM03107PonteRolanteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03107PonteRolanteV1",true);
