;(function(){if(Object.hasOwn(K,"MPM03102MotorRadialPistaoV1")||Object.hasOwn(window,"MPM03102MotorRadialPistaoV1"))throw Error("Expanded namespace occupied: "+"MPM03102MotorRadialPistaoV1");})();
/* Acervo 3D: MPM03102MotorRadialPistaoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03102MotorRadialPistaoV1 && root.MPM03102MotorRadialPistaoV1 !== api) throw Error('namespace ocupado'); root.MPM03102MotorRadialPistaoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carter", "cilindros", "pistoes", "bielas", "virabrequim", "valvulas", "helice", "indicador", "fluxo"]);
  const pois = Object.freeze(["centro", "base", "carter", "cilindros", "pistoes", "bielas", "virabrequim", "valvulas", "helice", "indicador"]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'lubrificacao_baixa']);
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
    const giro = TAU * volta(.67 * tempo * (falhou ? .28 : 1));
    const rotacao = ativo ? (falhou ? .22 : .76 + .16 * Math.sin(tempo * 1.8)) : 0;
    return { ativo, falhou, tempo, giro, rotacao };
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
    g.name = nome || 'MPM03102MotorRadialPistaoV1';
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

    base(4.45, 2.19);
    const altura = 1.82;
    for (const x of [-.73, .73]) {
      viga(p.base, C.petroleo, .24, .54, [x * 1.42, .24, -.34], [x, 1.34, -.34]);
    }
    cilindro(p.carter, C.petroleo, .76, .30, 0, altura, -.46, 'z', 30);
    anel(p.carter, C.amarelo, .72, .042, 0, altura, -.265);
    for (let i = 0; i < 15; i++) {
      const a = TAU * i / 15;
      parafuso(p.carter, .68 * Math.sin(a), altura + .68 * Math.cos(a), -.22);
    }
    for (let i = 0; i < 5; i++) {
      const apoio = grupo(p.carter, 0, altura, 0);
      apoio.rotation.z = TAU * (i + .5) / 5;
      caixa(apoio, C.salvia, .25, .169, .61, 0, .689, .034, ferro);
      caixa(apoio, C.amarelo, .197, .149, .052, 0, .681, .351);
      for (const x of [-.065,.065]) parafuso(apoio, x, .681, .387, 'z', .035);
    }
    const eixo = grupo(p.virabrequim, 0, altura, -.07);
    cilindro(eixo, C.cobre, .42, .15, 0, 0, 0, 'z', 20);
    cilindro(eixo, C.metal, .105, .36, 0, .21, .247, 'z');
    cilindro(eixo, C.escuro, .137, .083, 0, -.242, .119, 'z', 14);
    for (const x of [-.074,.074]) parafuso(eixo, x, -.242, .174);
    const helice = grupo(p.helice, 0, altura, .72);
    cilindro(helice, C.petroleo, .17, .34, 0, 0, -.09, 'z');
    cilindro(helice, C.cobre, .152, .12, 0, 0, .12, 'z');
    for (const sinal of [-1, 1]) {
      const pa = grupo(helice);
      if (sinal < 0) pa.rotation.z = Math.PI;
      perfil(pa, C.madeira, [[-.088,.1],[.095,.1],[.19,.64],[.16,1.26],[.09,1.34],[-.02,1.28],[-.13,.69]], -.045, .09);
      perfil(pa, C.amarelo, [[-.032,1.17],[.164,1.17],[.16,1.26],[.09,1.34],[-.02,1.28]], -.051, .102);
      parafuso(pa, 0, .21, .065);
    }

    const pistoes = [], bielas = [], valvulas = [];
    for (let i = 0; i < 5; i++) {
      const a = TAU * i / 5;
      const c = grupo(p.cilindros, 0, altura, 0);
      const pistao = grupo(p.pistoes, 0, altura, .237);
      const v = grupo(p.valvulas, 0, altura, .04);
      c.rotation.z = pistao.rotation.z = v.rotation.z = a;
      meiaCasca(c, C.salvia, 0, 1.13, 0, .259, .77);
      for (let j = 0; j < 6; j++) {
        const costela = anel(c, j % 2 ? C.metal : C.petroleo, .302, .028, 0, .81 + j * .115, 0, 'y', Math.PI, 12);
        costela.rotation.x = -Math.PI / 2;
      }
      caixa(c, C.salvia, .61, .153, .49, 0, 1.61, -.103, ferro);
      for (const x of [-.25, .25]) {
        caixa(c, C.metal, .098, .142, .253, x, 1.59, .193);
        caixa(c, C.amarelo, .081, .065, .085, x, 1.56, .355);
        for (const y of [.85, 1.13, 1.41]) {
          caixa(c, C.metal, .085, .042, .165, x * 1.14, y, .255);
          parafuso(c, x * 1.14, y, .357, 'z', .026);
        }
      }
      for (const x of [-.23, .23]) {
        parafuso(c, x, 1.61, .157);
        barra(v, C.metal, .028, [x, 1.30, .19], [x, 1.66, .19]);
        for (let k = 0; k < 4; k++) anel(v, C.cobre, .058, .014, x, 1.45 + k * .047, .19, 'y', TAU, 10);
      }
      const embolo = grupo(pistao);
      cilindro(embolo, C.metal, .173, .24, 0, .042, 0);
      for (const y of [.045, .117]) anel(embolo, C.escuro, .171, .019, 0, y, 0, 'y');
      cilindro(embolo, C.cobre, .07, .32, 0, -.055, 0, 'z', 12);
      parafuso(embolo, 0, .022, .184, 'z', .052);
      const biela = viga(p.bielas, i === 0 ? C.cobre : C.metal, .13, .105, [0, altura, .452], [.3, 2.3, .452]);
      const olhal = cilindro(p.bielas, i === 0 ? C.cobre : C.metal, .079, .102, 0, altura, .452, 'z', 14);
      const pino = parafuso(p.bielas, 0, altura, .512, 'z', .044);
      pistoes.push(embolo);
      bielas.push({ biela, olhal, pino });
      valvulas.push(v);
    }
    const misturaAr = fluxo(p.fluxo, C.azul, 6, .036, curva([[-.34, 3.51, .32], [-.17, 3.33, .32], [0, 3.09, .31]]));
    const escape = fluxo(p.fluxo, C.laranja, 6, .038, curva([[.06, 3.09, .31], [.18, 3.32, .32], [.4, 3.55, .36]]));
    const leitura = medidor(1.73, .67, .91, .25);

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
      eixo.rotation.z = e.giro;
      helice.rotation.z = e.giro + .66;
      const manivela = [-.21 * Math.sin(e.giro), altura + .21 * Math.cos(e.giro), .452];
      pistoes.forEach((q, i) => {
        const a = TAU * i / 5;
        const projecao = .21 * Math.cos(e.giro - a);
        const raio = projecao + Math.sqrt(.91 ** 2 - (.21 ** 2 - projecao ** 2));
        q.position.y = raio + .034;
        const extremidade = [-Math.sin(a) * raio, altura + Math.cos(a) * raio, .452];
        const { biela, olhal, pino } = bielas[i];
        ajusta(biela, manivela, extremidade);
        olhal.position.set(...extremidade);
        pino.position.set(extremidade[0], extremidade[1], .512);
        valvulas[i].position.y = altura - .055 * Math.max(0, Math.sin(e.giro * .5 - a));
      });
      misturaAr(e.tempo * .66, e.ativo && Math.sin(e.tempo * 2.1) >= 0);
      escape(e.tempo * .60, e.ativo && Math.sin(e.tempo * 2.1) < 0);
      leitura(e.rotacao);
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
;(function(){const a=window["MPM03102MotorRadialPistaoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03102MotorRadialPistaoV1"]=a;})();
;(function(){if(typeof K["MPM03102MotorRadialPistaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03102MotorRadialPistaoV1",true);
