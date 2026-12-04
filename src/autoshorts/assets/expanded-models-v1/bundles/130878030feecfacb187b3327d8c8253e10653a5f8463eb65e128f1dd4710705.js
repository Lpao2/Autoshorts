;(function(){if(Object.hasOwn(K,"MPM03109ArCondicionadoSplitV1")||Object.hasOwn(window,"MPM03109ArCondicionadoSplitV1"))throw Error("Expanded namespace occupied: "+"MPM03109ArCondicionadoSplitV1");})();
/* Acervo 3D: MPM03109ArCondicionadoSplitV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03109ArCondicionadoSplitV1 && root.MPM03109ArCondicionadoSplitV1 !== api) throw Error('namespace ocupado'); root.MPM03109ArCondicionadoSplitV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcacas", "compressor", "condensador", "ventilador", "expansao", "evaporador", "turbina", "linhas", "indicador", "fluxo"]);
  const pois = Object.freeze(["centro", "base", "carcacas", "compressor", "condensador", "ventilador", "expansao", "evaporador", "turbina", "linhas", "indicador"]);
  const portas = Object.freeze(["compressor", "expansao"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'filtro_sujo']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);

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
    const frio = ativo ? (falhou ? .24 : .70 + .17 * Math.sin(tempo * 1.8)) : 0;
    return { ativo, falhou, tempo, frio };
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
    g.name = nome || 'MPM03109ArCondicionadoSplitV1';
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

    base(5.60, 2.50);
    caixa(p.carcacas, C.salvia, 2.33, 2.65, .16, -1.43, 1.57, -.76);
    caixa(p.carcacas, C.creme, 2.43, .095, 1.14, -1.43, 2.91, -.22);
    caixa(p.carcacas, C.creme, 2.41, .119, 1.14, -1.43, .32, -.19);
    caixa(p.carcacas, C.creme, .112, 2.53, 1.02, -2.59, 1.60, -.22);
    caixa(p.carcacas, C.amarelo, .063, 2.51, .061, -2.58, 1.60, .305);
    caixa(p.carcacas, C.amarelo, 2.30, .055, .063, -1.42, 2.88, .341);
    caixa(p.carcacas, C.salvia, 2.48, 1.08, .13, 1.35, 2.35, -.67);
    caixa(p.carcacas, C.creme, 2.56, .13, .99, 1.35, 2.91, -.21);
    for (const x of [.10,2.60]) {
      caixa(p.carcacas, C.creme, .093, .95, .93, x, 2.41, -.205);
      caixa(p.carcacas, C.amarelo, .062, .905, .063, x, 2.39, .277);
      for (const y of [2.03, 2.76]) parafuso(p.carcacas, x, y, .315, 'z', .031);
    }
    for (const x of [.39,2.30]) caixa(p.base, C.petroleo, .16, 1.71, .237, x, 1.08, -.62);

    function serpentina(pai, cx, cy, z, w, h, linhas, cor) {
      const pontos = [];
      for (let i = 0; i < linhas; i++) {
        const y = cy + h * (i / (linhas - 1) - .5);
        const s = i % 2 ? -1 : 1;
        pontos.push([cx - s * w * .48, y, z], [cx + s * w * .48, y, z]);
      }
      tubo(pai, cor, .039, curva(pontos), linhas * 26);
      for (let i = 0; i < 11; i++) {
        caixa(pai, i % 2 ? C.metal : C.salvia, .032, h + .14, .107, cx + w * (i / 10 - .5), cy, z - .074);
      }
    }
    serpentina(p.condensador, -1.95, 1.93, -.18, .91, 1.62, 7, C.cobre);
    serpentina(p.evaporador, 1.36, 2.47, .06, 2.06, .38, 4, C.azul);
    const fan = grupo(p.ventilador, -1.29, 1.79, .43);
    anel(p.ventilador, C.petroleo, .532, .066, -1.29, 1.79, .38, 'z', TAU, 30);
    anel(p.ventilador, C.amarelo, .531, .022, -1.29, 1.79, .455);
    cilindro(fan, C.metal, .139, .18, 0, 0, 0, 'z');
    for (let i = 0; i < 5; i++) {
      const q = grupo(fan);
      q.rotation.z = TAU * i / 5;
      perfil(q, C.salvia, [[-.051,.097],[.073,.109],[.285,.34],[.18,.466],[.091,.474],[-.073,.28]], .014, .053);
    }

    meiaCasca(p.compressor, C.salvia, -1.99, .78, .61, .275, .77);
    for (const y of [.42,1.14]) cilindro(p.compressor, C.petroleo, .285, .089, -1.99, y, .57, 'y', 18);
    const pistao = grupo(p.compressor, -1.99, .86, .65);
    cilindro(pistao, C.cobre, .169, .14, 0, 0, 0);
    barra(pistao, C.metal, .053, [0,-.04,.04], [0,-.38,.04]);
    anel(pistao, C.escuro, .166, .014, 0, .044, 0, 'y');
    const tampa = engrenagem(p.compressor, C.metal, .148, .054, -1.99, .486,.745, 11);

    const rotor = grupo(p.turbina, 1.35, 1.95, .31);
    cilindro(rotor, C.petroleo, .146, 1.95, 0, 0, 0, 'x');
    for (const x of [-.95,-.47,0,.47,.95]) anel(rotor, C.metal, .176, .023, x, 0, 0, 'x', TAU, 14);
    for (let i = 0; i < 10; i++) {
      const q = grupo(rotor);
      q.rotation.x = TAU * i / 10;
      caixa(q, C.salvia, 1.93, .026, .052, 0, .176, 0);
    }
    const aleta = grupo(p.turbina, 1.35, 1.805, .495);
    caixa(aleta, C.amarelo, 2.12, .047, .21, 0, 0, .03);

    const quente = curva([[-1.99,1.13,.67],[-2.28,1.22,.66],[-2.22,2.02,-.10],[-1.72,2.72,-.10],
      [-1.45,2.67,.14],[-.69,1.38,.52],[-.13,1.29,.57],[.25,1.36,.56]]);
    const frio = curva([[.29,1.38,.56],[.52,1.58,.55],[.53,2.30,.52],[1.35,2.52,.43],[2.32,2.55,.42]]);
    const retorno = curva([[2.32,2.64,.42],[2.51,2.23,.45],[2.46,1.30,.49],[1.9,.75,.61],
      [.65,.70,.68],[-.67,.69,.687],[-1.89,.61,.65]]);
    tubo(p.linhas, C.cobre, .036, quente, 55);
    tubo(p.linhas, C.azul, .041, frio, 27);
    tubo(p.linhas, C.metal, .041, retorno, 39);
    cilindro(p.expansao, C.salvia, .142, .36, .08, 1.34, .62, 'x', 10);
    for (const x of [-.09,.25]) cilindro(p.expansao, C.amarelo, .13, .062, x, 1.34, .62, 'x', 12);
    parafuso(p.expansao, .08, 1.35, .784);
    const calor = fluxo(p.fluxo, C.laranja, 18, .048, quente);
    const liquido = fluxo(p.fluxo, C.azul, 12, .046, frio);
    const gas = fluxo(p.fluxo, C.agua, 15, .045, retorno);
    const ar = grupo(p.fluxo); ar.name = 'ar';
    const sopro = [.68,1.34,2.0].map(x => fluxo(ar, C.agua, 5, .044, curva([[x,1.84,.58],[x,1.69,.80],[x,1.55,1.05]])));
    const leitura = medidor(1.59,.56,1.10,.234);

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
      fan.rotation.z = -e.tempo * 6.2;
      rotor.rotation.x = e.tempo * 8.6;
      pistao.position.y = .88 + .094 * Math.sin(e.tempo * 7.3);
      tampa.rotation.z = e.tempo * 7.3;
      aleta.rotation.x = -.085 + e.frio * .32;
      calor(e.tempo * .41, e.ativo);
      liquido(e.tempo * .55, e.ativo);
      gas(e.tempo * .37, e.ativo);
      sopro.forEach((onda,i) => onda(e.tempo * .73 + i * .13, e.ativo && (!e.falhou || i === 1)));
      leitura(e.frio);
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
;(function(){const a=window["MPM03109ArCondicionadoSplitV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03109ArCondicionadoSplitV1"]=a;})();
;(function(){if(typeof K["MPM03109ArCondicionadoSplitV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03109ArCondicionadoSplitV1",true);
