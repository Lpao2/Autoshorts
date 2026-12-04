;(function(){if(Object.hasOwn(K,"MPM03110PortaoEletronicoDeslizanteV1")||Object.hasOwn(window,"MPM03110PortaoEletronicoDeslizanteV1"))throw Error("Expanded namespace occupied: "+"MPM03110PortaoEletronicoDeslizanteV1");})();
/* Acervo 3D: MPM03110PortaoEletronicoDeslizanteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03110PortaoEletronicoDeslizanteV1 && root.MPM03110PortaoEletronicoDeslizanteV1 !== api) throw Error('namespace ocupado'); root.MPM03110PortaoEletronicoDeslizanteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "postes", "portao", "motor", "pinhao", "cremalheira", "sensores", "fins_curso", "indicador", "fluxo"]);
  const pois = Object.freeze(["centro", "base", "postes", "portao", "motor", "pinhao", "cremalheira", "sensores", "fins_curso", "indicador"]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'barreira_interrompida']);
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
    const u = volta(tempo / 5);
    const bloqueio = falhou && u > .62;
    const normal = suave(u / .34) * (1 - suave((u - .51) / .46));
    const curso = bloqueio ? mistura(.855, 1, suave((u - .62) / .18)) : normal;
    return { ativo, tempo, bloqueio, curso };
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
    g.name = nome || 'MPM03110PortaoEletronicoDeslizanteV1';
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

    base(5.75, 2.42);
    caixa(p.base, C.metal, 5.45, .076, .149, 0, .278, .03);
    for (let i = 0; i < 12; i++) {
      const x = -2.53 + i * .46;
      caixa(p.base, C.petroleo, .102, .045, .26, x, .269, .03);
      parafuso(p.base, x, .305, -.06, 'y', .025);
    }
    for (const x of [-2.44,1.08]) {
      caixa(p.postes, C.pedra, .35, 2.53, .49, x, 1.50, -.29);
      caixa(p.postes, C.creme, .433, .118, .59, x, 2.81, -.29);
      for (let i = 0; i < 8; i++) caixa(p.postes, C.metal, .348, .033, .025, x, .435 + i * .297, -.039);
      caixa(p.postes, C.petroleo, .39, .13, .52, x, .318, -.29);
    }
    cilindro(p.postes, C.metal, .095, .35, 1.08, 2.268, -.028, 'y');
    caixa(p.postes, C.amarelo, .133, .109, .15, -2.25, 1.70, .13);

    const folha = grupo(p.portao, -1.07, 0, .03);
    for (const y of [.54,1.13,2.18]) caixa(folha, C.salvia, 2.69, .124, .148, 0, y, 0);
    for (let i = 0; i < 11; i++) {
      const x = -1.29 + .258 * i;
      caixa(folha, i % 2 ? C.salvia : C.petroleo, .067, 1.62, .076, x, 1.36, 0);
      cilindro(folha, C.amarelo, .044, .114, x, 2.257, 0, 'y', 6, ferro, .015);
    }
    viga(folha, C.metal, .079, .08, [-1.28,.59,.097], [-.74,1.11,.097]);
    viga(folha, C.metal, .079, .08, [1.28,.59,.097], [.74,1.11,.097]);
    const rodas = [-.96,.99].map(x => {
      const q = grupo(folha, x, .392, 0);
      cilindro(q, C.escuro, .094, .134, 0, 0, 0, 'z');
      cilindro(q, C.metal, .052, .17, 0, 0, 0, 'z', 8);
      return q;
    });
    const rack = grupo(p.cremalheira, -1.00,.72,.19);
    caixa(rack, C.cobre, 3.03, .081, .126, 0, 0, 0);
    for (let i = 0; i < 35; i++) caixa(rack, C.metal, .043, .044, .11, -1.48 + i * .087, -.055, 0);
    for (const x of [-1.13,-.33,.51,1.25]) parafuso(rack, x, .011, .075, 'z', .028);
    const limites = grupo(p.fins_curso, -1.07,.89,.15);
    for (const x of [-.76,1.08]) {
      caixa(limites, C.amarelo, .151, .114, .131, x, 0, 0);
      parafuso(limites, x, .008, .074, 'z', .027);
    }
    caixa(p.fins_curso, C.petroleo, .204, .12, .153, .46,.895,.215);

    caixa(p.motor, C.salvia, .81, .51, .592, .47, .51, .515);
    caixa(p.motor, C.amarelo, .76, .057, .05, .47,.745,.825);
    cilindro(p.motor, C.petroleo, .194, .194, .47,.506,.826,'z');
    for (let i = 0; i < 8; i++) {
      const q = grupo(p.motor,.47,.506,.943);
      q.rotation.z = TAU * i / 8;
      caixa(q,C.cobre,.056,.090,.056,0,.145,0);
    }
    const rotor = engrenagem(p.motor,C.metal,.116,.043,.47,.506,.967,9);
    p.motor.position.x = -.66;
    p.motor.position.z = -.18;
    const pinhao = engrenagem(p.pinhao, C.metal, .151, .071, .48, .543, .22, 12);
    const intermediaria = engrenagem(p.pinhao, C.cobre, .164, .071, .194, .483, .21, 11);
    const acionamento = engrenagem(p.pinhao, C.metal, .147, .072, -.091, .438, .21, 10);
    barra(p.pinhao, C.metal, .049, [-.091,.438,.21], [-.091,.438,.66]);
    caixa(p.pinhao, C.petroleo, .62,.104,.158,.21,.301,.219);
    caixa(p.motor, C.petroleo, .58, .062, .48, .47,.288,.594);
    const fotos = [];
    for (const x of [-2.18,1.15]) {
      caixa(p.sensores, C.petroleo, .106, .85, .101, x,.674,.64);
      caixa(p.sensores, C.salvia, .156, .222, .148, x,1.06,.64);
      fotos.push(elipse(p.sensores, C.amarelo, x,1.065,.725,.046,.049,.026,luz(C.amarelo)));
      parafuso(p.sensores,x,.997,.725,'z',.024);
    }
    const feixe = fluxo(p.fluxo, C.amarelo, 13, .036, curva([[-2.16,1.065,.67],[-.50,1.065,.67],[1.12,1.065,.67]]));
    const obstaculo = grupo(p.fluxo,-.72,.25,.62);
    caixa(obstaculo, C.escuro, .31,.101,.34,0,.051,0);
    cilindro(obstaculo, C.laranja, .073,.845,0,.53,0,'y',12,ferro,.148);
    cilindro(obstaculo, C.creme, .12,.17,0,.48,0,'y',12,ferro,.135);
    const leitura = medidor(2.26,.64,1.08,.24);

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
      const x = e.curso * 1.61;
      folha.position.x = limites.position.x = -1.07 + x;
      rack.position.x = -1 + x;
      rodas.forEach(q => { q.rotation.z = -x / .094; });
      pinhao.rotation.z = -x / .14;
      intermediaria.rotation.z = x / .152;
      acionamento.rotation.z = -x / .132;
      rotor.rotation.z = -x / .132;
      obstaculo.visible = e.bloqueio;
      feixe(e.tempo * .72, e.ativo && !e.bloqueio);
      fotos[0].material.emissiveIntensity = e.bloqueio ? 0 : .79;
      leitura(e.curso);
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
;(function(){const a=window["MPM03110PortaoEletronicoDeslizanteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03110PortaoEletronicoDeslizanteV1"]=a;})();
;(function(){if(typeof K["MPM03110PortaoEletronicoDeslizanteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03110PortaoEletronicoDeslizanteV1",true);
