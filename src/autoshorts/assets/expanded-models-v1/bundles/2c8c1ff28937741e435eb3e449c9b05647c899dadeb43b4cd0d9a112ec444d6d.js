;(function(){if(Object.hasOwn(K,"MPM03108PaletizadoraRoboticaV1")||Object.hasOwn(window,"MPM03108PaletizadoraRoboticaV1"))throw Error("Expanded namespace occupied: "+"MPM03108PaletizadoraRoboticaV1");})();
/* Acervo 3D: MPM03108PaletizadoraRoboticaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03108PaletizadoraRoboticaV1 && root.MPM03108PaletizadoraRoboticaV1 !== api) throw Error('namespace ocupado'); root.MPM03108PaletizadoraRoboticaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "esteira", "caixas_entrada", "coluna", "braco", "garra", "caixa_transportada", "palete", "indicador"]);
  const pois = Object.freeze(["centro", "base", "esteira", "caixas_entrada", "coluna", "braco", "garra", "caixa_transportada", "palete", "indicador"]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'caixa_ausente']);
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
    const ciclo = tempo / 4.15 + .32;
    const indice = Math.floor(ciclo) % 4;
    const fase = volta(ciclo);
    const fecha = suave((fase - .13) / .13) * (1 - suave((fase - .69) / .10));
    return { ativo, falhou, tempo, fase, indice, fecha };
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
    g.name = nome || 'MPM03108PaletizadoraRoboticaV1';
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

    base(5.65, 2.54);
    const esteiraY = .89;
    for (const z of [-.38,.42]) {
      caixa(p.esteira, C.salvia, 1.93, .18, .095, -1.63, .77, z);
      caixa(p.esteira, C.amarelo, 1.93, .048, .055, -1.63, .884, z);
      for (const x of [-2.40,-.89]) {
        caixa(p.esteira, C.petroleo, .15, .59, .142, x, .54, z);
        parafuso(p.esteira, x, .77, z + .064);
      }
    }
    const roletes = [];
    for (let i = 0; i < 11; i++) {
      const x = -2.51 + i * .17;
      const q = grupo(p.esteira, x, esteiraY, .014);
      cilindro(q, C.metal, .058, .743, 0, 0, 0, 'z', 12);
      caixa(q, C.cobre, .055, .022, .56, 0, .054, 0);
      roletes.push(q);
    }
    caixa(p.coluna, C.petroleo, .76, .119, .83, .13, .30, -.30);
    cilindro(p.coluna, C.salvia, .31, .84, .13, .786, -.30);
    for (let i = 0; i < 7; i++) anel(p.coluna, C.petroleo, .304, .017, .13, .45 + .098 * i, -.30, 'y', TAU, 16);
    caixa(p.coluna, C.salvia, .46, .89, .49, .13, 1.56, -.25);
    caixa(p.coluna, C.amarelo, .34, .045, .042, .13, 1.97, .018);
    for (const x of [-.12,.38]) for (const z of [-.62,-.04]) parafuso(p.coluna, x, .365, z, 'y');
    const ombro = [.13,1.95,.16];
    const primeiro = grupo(p.braco, ...ombro);
    const segundo = grupo(p.braco);
    const comprimentos = [1.10,1.07];
    for (const [i, q] of [primeiro,segundo].entries()) {
      const L = comprimentos[i];
      caixa(q, i ? C.amarelo : C.laranja, .24, L - .15, .28, 0, L / 2, 0);
      caixa(q, C.petroleo, .099, L * .72, .087, 0, L / 2, .148);
      barra(q, C.metal, .039, [-.117,.13,.087], [-.117,L - .11,.087]);
      cilindro(q, C.salvia, .185, .26, 0, 0, 0, 'z');
      anel(q, C.amarelo, .149, .024, 0, 0, .145);
      engrenagem(q, C.cobre, .112, .057, 0, 0, .16, 9);
      for (let j = 0; j < 3; j++) parafuso(q, 0, .28 + .17 * j, .211, 'z', .026);
    }
    const cabeca = grupo(p.garra);
    cilindro(cabeca, C.salvia, .133, .225, 0, .096, 0, 'z');
    caixa(cabeca, C.petroleo, .57, .120, .40, 0, -.035, 0);
    caixa(cabeca, C.amarelo, .47, .049, .05, 0, -.032, .207);
    const dedos = [-1,1].map(s => {
      const q = grupo(cabeca, s * .27, -.042, 0);
      caixa(q, C.metal, .071, .28, .254, 0, -.107, 0);
      caixa(q, C.cobre, .116, .089, .27, -s * .024, -.244, 0);
      parafuso(q, 0, -.022, .132, 'z', .035);
      return q;
    });

    function caixaCarga(pai, x, y, z, cor) {
      const q = grupo(pai, x, y, z);
      caixa(q, cor, .52, .36, .47, 0, 0, 0);
      caixa(q, C.amarelo, .084, .02, .47, 0, .189, 0);
      caixa(q, C.madeira, .083, .32, .024, 0, 0, .24);
      caixa(q, C.creme, .073, .061, .018, -.156, .078, .249);
      return q;
    }
    const entrada = [0,1,2].map(i => caixaCarga(p.caixas_entrada, -2.35 + .44 * i, 1.133, .15, C.madeira));
    const emGarra = caixaCarga(p.caixa_transportada, 0, 0, .16, 0xc69e71);
    for (const z of [-.42,-.12,.18,.48,.75]) caixa(p.palete, C.madeira, 1.53, .068, .127, 1.69, .405, z);
    for (const x of [1.00,1.69,2.38]) caixa(p.palete, C.solo, .129, .142, 1.31, x, .329, .17);
    const pilha = Array.from({ length: 4 }, (_, i) =>
      caixaCarga(p.palete, 1.31 + .60 * (i % 2), .62 + .36 * Math.floor(i / 2), .16, i % 2 ? 0xc69e71 : C.madeira));
    caixa(p.indicador, C.petroleo, .16, .68, .16, -.76, 1.14, .55);
    caixa(p.indicador, C.amarelo, .21, .18, .19, -.76, 1.50, .55);
    const lampada = elipse(p.indicador, C.azul, -.76, 1.51, .666, .059, .059, .046, luz(C.azul));
    parafuso(p.indicador, -.76, 1.34, .64, 'z', .030);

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
      const colher = [-.90,1.451];
      const pousar = [1.31 + .60 * (e.indice % 2), .94 + .36 * Math.floor(e.indice / 2)];
      const avanco = suave((e.fase - .29) / .40) * (1 - suave((e.fase - .80) / .20));
      const arco = .88 * Math.sin(Math.PI * avanco);
      const x = mistura(colher[0], pousar[0], avanco);
      const y = mistura(colher[1], pousar[1], avanco) + arco;
      const dx = x - ombro[0], dy = y - ombro[1];
      const [l1,l2] = comprimentos;
      const abertura = Math.acos(limite((dx*dx + dy*dy - l1*l1 - l2*l2) / (2*l1*l2), -1, 1));
      const angulo = Math.atan2(dy,dx) - Math.atan2(l2 * Math.sin(abertura), l1 + l2 * Math.cos(abertura));
      primeiro.rotation.z = angulo - Math.PI / 2;
      segundo.position.set(ombro[0] + l1 * Math.cos(angulo), ombro[1] + l1 * Math.sin(angulo), ombro[2]);
      segundo.rotation.z = angulo + abertura - Math.PI / 2;
      cabeca.position.set(x,y,.16);
      dedos.forEach((q,i) => { q.position.x = (i ? 1 : -1) * (.326 - .061 * e.fecha); });
      emGarra.position.set(x,y - .319,.16);
      emGarra.visible = e.ativo && !e.falhou && e.fase >= .26 && e.fase < .70;
      pilha.forEach((q,i) => { q.visible = e.ativo && !e.falhou && (i < e.indice || (i === e.indice && e.fase >= .70)); });
      entrada.forEach((q,i) => {
        q.position.x = -2.43 + i * .655 + .22 * suave(e.fase / .26);
        q.visible = !e.falhou && (i < 2 || e.fase < .26);
      });
      roletes.forEach(q => { q.rotation.z = -e.tempo * 4.9; });
      lampada.material.emissiveIntensity = e.ativo && !e.falhou && e.fase < .28 ? 1.70 : 0;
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
;(function(){const a=window["MPM03108PaletizadoraRoboticaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03108PaletizadoraRoboticaV1"]=a;})();
;(function(){if(typeof K["MPM03108PaletizadoraRoboticaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03108PaletizadoraRoboticaV1",true);
