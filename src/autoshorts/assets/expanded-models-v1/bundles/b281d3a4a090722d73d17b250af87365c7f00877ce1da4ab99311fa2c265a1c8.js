;(function(){if(Object.hasOwn(K,"MPM03104CombustivelNasAsasV1")||Object.hasOwn(window,"MPM03104CombustivelNasAsasV1"))throw Error("Expanded namespace occupied: "+"MPM03104CombustivelNasAsasV1");})();
/* Acervo 3D: MPM03104CombustivelNasAsasV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03104CombustivelNasAsasV1 && root.MPM03104CombustivelNasAsasV1 !== api) throw Error('namespace ocupado'); root.MPM03104CombustivelNasAsasV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "asa", "tanque_esquerdo", "tanque_direito", "bombas", "valvula_cruzada", "tubulacao", "motores", "indicador", "fluxo"]);
  const pois = Object.freeze(["centro", "base", "asa", "tanque_esquerdo", "tanque_direito", "bombas", "valvula_cruzada", "tubulacao", "motores", "indicador"]);
  const portas = Object.freeze(["motores"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bomba_esquerda_parada']);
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
    const giro = TAU * volta(tempo * 1.22);
    const nivel = ativo ? .74 - .20 * volta(tempo / 9) : .74;
    return { ativo, falhou, tempo, giro, nivel };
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
    g.name = nome || 'MPM03104CombustivelNasAsasV1';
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
    const vidro = { transparent: true, opacity: .39, depthWrite: false, side: T.DoubleSide };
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

    base(5.55, 2.56);
    const fundo = -.63;
    perfil(p.asa, C.salvia, [[-2.73,1.96],[-.51,2.31],[.51,2.31],[2.73,1.96],[2.52,1.46],[.53,1.53],[-.53,1.53],[-2.52,1.46]], fundo, .15);
    for (const lado of [-1, 1]) {
      viga(p.base, C.petroleo, .24, .59, [lado * 1.55, .24, -.45], [lado * 1.71, 1.53, -.45]);
      viga(p.asa, C.amarelo, .076, .088, [lado * .51, 2.26, .59], [lado * 2.68, 1.95, .59]);
      viga(p.asa, C.amarelo, .068, .088, [lado * .51, 1.52, .59], [lado * 2.63, 1.47, .59]);
      for (const x of [.56, 1.22, 1.86, 2.48]) {
        const y = 2.24 - .135 * (x - .50);
        viga(p.asa, C.metal, .064, .074, [lado * x, y, -.50], [lado * x, y, .54]);
        caixa(p.asa, C.petroleo, .061, y - 1.52, .15, lado * x, (1.52 + y) / 2, -.48);
        parafuso(p.asa, lado * x, 1.56, .64, 'z', .031);
      }
    }
    caixa(p.asa, C.creme, .91, .82, 1.43, 0, 1.94, -.47);
    for (const x of [-.27, 0, .27]) caixa(p.asa, C.azul, .16, .09, .028, x, 2.14, .255);
    const niveis = [], rotores = [], fans = [];
    for (const lado of [-1, 1]) {
      const x = lado * 1.52;
      const q = lado < 0 ? p.tanque_esquerdo : p.tanque_direito;
      caixa(q, C.petroleo, 1.82, .08, .93, x, 1.6, -.005);
      caixa(q, C.gelo, 1.83, .43, .042, x, 1.84, .48, vidro);
      for (const dx of [-.9, .9]) caixa(q, C.metal, .044, .45, .93, x + dx, 1.85, 0);
      for (const dx of [-.33, .32]) caixa(q, C.salvia, .053, .32, .64, x + dx, 1.81, -.12);
      niveis.push(caixa(q, C.amarelo, 1.75, .36, .82, x, 1.80, .012));
      const bombaX = lado * 1.09;
      cilindro(p.bombas, C.petroleo, .24, .20, bombaX, 1.21, .43, 'z');
      anel(p.bombas, C.amarelo, .214, .025, bombaX, 1.21, .56);
      const rotor = grupo(p.bombas, bombaX, 1.21, .586);
      cilindro(rotor, C.cobre, .067, .057, 0, 0, 0, 'z');
      for (let i = 0; i < 6; i++) {
        const a = TAU * i / 6, r = grupo(rotor);
        r.rotation.z = a;
        caixa(r, C.metal, .067, .124, .04, .025, .126, 0);
      }
      rotores.push(rotor);
      const mx = lado * 2.03;
      cilindro(p.motores, C.salvia, .34, .67, mx, .75, .15, 'z', 20);
      cilindro(p.motores, C.escuro, .289, .021, mx, .75, .49, 'z', 20);
      anel(p.motores, C.amarelo, .315, .035, mx, .75, .51);
      for (let j = 0; j < 3; j++) anel(p.motores, C.metal, .335, .021, mx, .75, -.11 + .14 * j);
      const fan = grupo(p.motores, mx, .75, .52);
      cilindro(fan, C.cobre, .092, .07, 0, 0, .045, 'z');
      for (let j = 0; j < 8; j++) {
        const blade = grupo(fan);
        blade.rotation.z = j * TAU / 8;
        perfil(blade, C.metal, [[-.036,.064],[.036,.064],[.097,.265],[.024,.278]], 0, .038);
      }
      fans.push(fan);
    }

    const rotas = [-1, 1].map(s => curva([[s * 1.46,1.66,.57],[s * 1.13,1.49,.69],
      [s * 1.10,1.20,.68],[s * 1.28,.99,.77],[s * 1.79,.93,.77],[s * 2.04,.77,.63]]));
    const cruzada = curva([[1.10,1.06,.90],[.71,.92,.96],[0,.94,.96],[-.71,.92,.96],[-1.10,1.06,.90]]);
    for (const rota of [...rotas, cruzada]) tubo(p.tubulacao, C.cobre, .042, rota, 26);
    const gas = rotas.map(rota => fluxo(p.fluxo, C.laranja, 10, .047, rota));
    const transfere = fluxo(p.fluxo, C.amarelo, 9, .043, cruzada);
    const rotaMotorEsq = curva([[-1.10,1.06,.90],[-1.28,.99,.77],[-1.79,.93,.77],[-2.04,.77,.63]]);
    const motorEsquerdo = fluxo(p.fluxo, C.laranja, 6, .043, rotaMotorEsq);
    cilindro(p.valvula_cruzada, C.petroleo, .213, .16, 0, .94, .94, 'z');
    anel(p.valvula_cruzada, C.amarelo, .181, .024, 0, .94, 1.03);
    const obturador = grupo(p.valvula_cruzada, 0, .94, 1.065);
    caixa(obturador, C.salvia, .30, .064, .058, 0, 0, 0);
    parafuso(obturador, 0, 0, .047, 'z', .048);
    const leitura = medidor(0, .50, 1.13, .205);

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
      niveis.forEach((q, i) => {
        const nivel = i === 0 && e.falhou ? .74 : e.nivel - (i === 1 && e.falhou ? .16 : 0);
        q.scale.y = nivel;
        q.position.y = 1.64 + .18 * nivel;
      });
      rotores[0].rotation.z = e.falhou ? 0 : e.giro;
      rotores[1].rotation.z = e.giro;
      fans.forEach(q => { q.rotation.z = e.giro * 2; });
      obturador.rotation.z = e.falhou ? 0 : Math.PI / 2;
      gas[0](e.tempo * .65, e.ativo && !e.falhou);
      gas[1](e.tempo * .67, e.ativo);
      transfere(e.tempo * .64, e.falhou);
      motorEsquerdo(e.tempo * .67, e.falhou);
      leitura(e.ativo ? (e.falhou ? .61 : .76) + .10 * Math.sin(e.tempo * 1.9) : 0);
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
;(function(){const a=window["MPM03104CombustivelNasAsasV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03104CombustivelNasAsasV1"]=a;})();
;(function(){if(typeof K["MPM03104CombustivelNasAsasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03104CombustivelNasAsasV1",true);
