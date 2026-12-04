;(function(){if(Object.hasOwn(K,"MPM03001TurbofanV1")||Object.hasOwn(window,"MPM03001TurbofanV1"))throw Error("Expanded namespace occupied: "+"MPM03001TurbofanV1");})();
/* Acervo 3D: MPM03001TurbofanV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03001TurbofanV1 && root.MPM03001TurbofanV1 !== api) throw Error('namespace ocupado'); root.MPM03001TurbofanV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['suporte', 'carenagem', 'fan', 'compressor', 'combustao', 'turbina', 'eixo', 'bocal', 'ar_frio', 'ar_quente', 'reversor', 'indicador', 'fragmentos']);
  const defaults = Object.freeze({ rpm: 40, chama: 1, reverso: false, ligado: true, duracao: 120, falha: 'nenhuma' });
  const falhas = Object.freeze(['nenhuma', 'ingestao_passaro']);
  const limite = (x, min, max) => Math.max(min, Math.min(max, x));
  const numero = (x, padrao, min, max) => limite(Number.isFinite(x) ? x : padrao, min, max);
  const fase = x => ((x % 1) + 1) % 1;
  function normalizar(c = {}) {
    return { ligado: c.ligado ?? defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : 'nenhuma',
      rpm: numero(c.rpm, defaults.rpm, 0, 120), chama: numero(c.chama, 1, 0, 1),
      reverso: c.reverso === true };
  }
  function calcularEstado(tipo, t, controles) {
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const o = normalizar(controles);
    const houveIngestao = o.ligado && o.falha === 'ingestao_passaro';
    const aposImpacto = Math.max(0, t - 1.2);
    const rampa = houveIngestao ? Math.min(aposImpacto, .65) : 0;
    const dano = rampa / .65;
    const perdaAcumulada = rampa ** 2 / 1.30 + (dano === 1 ? aposImpacto - .65 : 0);
    const efetivo = t - .87 * perdaAcumulada;
    const rotacao = o.ligado ? efetivo * o.rpm * Math.PI / 30 : 0;
    return { rotacao, dano, chama: o.ligado ? o.chama * (1 - dano) : 0,
      reversor: o.reverso && o.ligado ? limite(t / .85, 0, 1) : 0,
      fluxo: o.ligado ? .27 * (1 - .85 * dano) * o.rpm / 40 : 0,
      empuxo: o.ligado ? o.rpm / 120 * (1 - dano) * (o.reverso ? -.45 : 1) : 0 };
  }
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    quente: 0xe4a06a, brasa: 0xc47943, frio: 0x75b9e1, amarelo: 0xe3c07e, escuro: 0x2f3d3b };

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03001TurbofanV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = Object.create(null);
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = new Map(), geos = new Set();
    const mat = (cor, opcoes = {}) => {
      const chave = JSON.stringify([cor, opcoes]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({
        color: cor, roughness: .55, metalness: .12, side: T.DoubleSide, ...opcoes
      }));
      return mats.get(chave);
    };
    const mesh = (pai, geo, cor, opcoes) => {
      geos.add(geo);
      const m = new T.Mesh(geo, mat(cor, opcoes));
      m.castShadow = !m.material.transparent; m.receiveShadow = true;
      pai.add(m); return m;
    };
    for (const grupo of Object.values(grupos)) { grupo.scale.x = .84; grupo.position.x = -.53; }
    const Y = 1.75; // altura do eixo

    // Suporte: berço com duas pernas e base, para o motor não flutuar.
    const s = grupos.suporte;
    mesh(s, new T.BoxGeometry(5.2, .16, 1.6), C.petroleo).position.set(.2, .08, 0);
    for (const x of [-1.2, 1.6]) {
      mesh(s, new T.BoxGeometry(.22, Y - .55, .22), C.salvia).position.set(x, (Y - .55) / 2 + .16, 0);
      const berco = mesh(s, new T.TorusGeometry(1.02, .07, 8, 24, Math.PI), C.salvia);
      berco.rotation.set(0, Math.PI / 2, Math.PI); berco.position.set(x, Y, 0);
    }

    // Carenagem: meia casca de baixo inteira + faixa de corte na de cima, com borda amarela no corte.
    const c = grupos.carenagem;
    const casca = (r1, r2, len, x, start, theta, color) => {
      const m = mesh(c, new T.CylinderGeometry(r1, r2, len, 40, 1, true, start, theta), color);
      m.rotation.z = Math.PI / 2; m.position.set(x, Y, 0); return m;
    };
    casca(1.15, 1.2, 2.2, -1.1, Math.PI, Math.PI, C.creme);              // nacele dianteira (metade de baixo)
    casca(1.2, 1.15, 2.2, -1.1, Math.PI * .62, Math.PI * .3, C.creme); // tira de trás, mostra a espessura
    casca(.82, .9, 3.4, 1.4, Math.PI, Math.PI, C.salvia);                // carcaça do núcleo
    const borda = mesh(c, new T.TorusGeometry(1.17, .045, 6, 40, Math.PI), C.amarelo);
    borda.rotation.set(0, Math.PI / 2, Math.PI); borda.position.set(-2.2, Y, 0);
    mesh(c, new T.TorusGeometry(1.16, .06, 8, 40), C.creme).rotation.y = Math.PI / 2;
    c.children.at(-1).position.set(-2.2, Y, 0);

    // Eixo central.
    const eixo = mesh(grupos.eixo, new T.CylinderGeometry(.09, .09, 5.6, 16), C.metal, { metalness: .35, roughness: .35 });
    eixo.rotation.z = Math.PI / 2; eixo.position.set(.3, Y, 0);

    // Rotores: discos com pás. Cada um gira em volta do eixo X.
    const rotores = [];
    function paTorcida(raio, corda, torcao) {
      const geo = new T.BoxGeometry(corda, raio * .66, .048, 2, 5, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i), u = (y / (raio * .66)) + .5;
        const angulo = torcao * (.3 + .9 * u), x = pos.getX(i), z = pos.getZ(i);
        pos.setXYZ(i, x * Math.cos(angulo) + z * Math.sin(angulo) + .11 * u ** 2,
          y, -x * Math.sin(angulo) + z * Math.cos(angulo) + .09 * u ** 2);
      }
      geo.computeVertexNormals();
      return geo;
    }
    function rotor(p, x, raio, pas, cor, largura = .12, torcao = .5) {
      const r = new T.Group(); r.position.set(x, Y, 0); p.add(r);
      mesh(r, new T.CylinderGeometry(raio * .32, raio * .32, largura * 1.4, 20), C.escuro).rotation.z = Math.PI / 2;
      const geometria = paTorcida(raio, largura, torcao);
      for (let i = 0; i < pas; i++) {
        const a = (i / pas) * Math.PI * 2, pa = new T.Group(); pa.rotation.x = a; r.add(pa);
        const lamina = mesh(pa, geometria, cor);
        lamina.position.y = raio * .66; 
      }
      rotores.push(r); return r;
    }
    const spinner = mesh(grupos.fan, new T.ConeGeometry(.34, .6, 24), C.metal, { metalness: .3 });
    spinner.rotation.z = Math.PI / 2; spinner.position.set(-2.35, Y, 0);
    rotor(grupos.fan, -1.9, 1.08, 18, C.metal, .26, 1.12);
    [-1.25, -1.0, -.75].forEach((x, i) => rotor(grupos.compressor, x, .78 - i * .05, 18, C.creme, .1));
    [-.35, -.15, .05, .25].forEach((x, i) => rotor(grupos.compressor, x, .62 - i * .04, 22, C.cobre, .08));
    [1.7, 1.95, 2.2].forEach((x, i) => rotor(grupos.turbina, x, .64 + i * .04, 20, C.brasa, .1, -.6));

    // Câmara de combustão: anel com bicos e brilho que pulsa.
    // Câmara em corte (só a metade de baixo), com a chama visível dentro.
    const camara = mesh(grupos.combustao, new T.TorusGeometry(.48, .2, 12, 32, Math.PI), C.petroleo);
    camara.rotation.set(0, Math.PI / 2, Math.PI); camara.position.set(.95, Y, 0);
    const brilho = mesh(grupos.combustao, new T.TorusGeometry(.48, .12, 10, 32), C.quente,
      { emissive: C.quente, emissiveIntensity: 1.2, roughness: .9 });
    brilho.rotation.y = Math.PI / 2; brilho.position.set(.95, Y, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mesh(grupos.combustao, new T.CylinderGeometry(.035, .035, .3, 8), C.cobre)
        .position.set(.62, Y + Math.cos(a) * .48, Math.sin(a) * .48);
    }

    // Bocal de saída (metade de baixo) com o cone central.
    const bocal = mesh(grupos.bocal, new T.CylinderGeometry(.72, .5, 1.1, 32, 1, true, Math.PI, Math.PI), C.salvia);
    bocal.rotation.z = Math.PI / 2; bocal.position.set(3.6, Y, 0);
    const cone = mesh(grupos.bocal, new T.ConeGeometry(.3, .9, 20), C.metal);
    cone.rotation.z = -Math.PI / 2; cone.position.set(3.55, Y, 0);

    // Portas do reversor e cascatas, que desviam somente o fluxo frio.
    const portasReversor = [-1, 1].map(lado => {
      const p = new T.Group(); p.position.set(-.20, Y + .12, lado * .98); grupos.reversor.add(p);
      mesh(p, new T.BoxGeometry(.9, .25, .12), C.salvia).position.x = .40;
      for (let i = 0; i < 6; i++) {
        const fenda = mesh(p, new T.BoxGeometry(.045, .18, .19), C.metal);
        fenda.position.set(.08 + i * .13, .01, 0); fenda.rotation.y = lado * .3;
      }
      return { p, lado };
    });
    const indicador = mesh(grupos.indicador, new T.BoxGeometry(.65, .34, .18), C.escuro);
    indicador.position.set(.74, .72, .90);
    const trilho = mesh(grupos.indicador, new T.BoxGeometry(.53, .048, .025), C.metal);
    trilho.position.set(.74, .72, 1.0);
    const cursor = mesh(grupos.indicador, new T.BoxGeometry(.048, .18, .037), C.amarelo, { emissive: C.amarelo, emissiveIntensity: .3 });
    const bola = new T.SphereGeometry(.057, 8, 6);
    const particulas = (grupo, n, cor) => Array.from({ length: n }, (_, i) => ({
      m: mesh(grupo, bola, cor, { emissive: cor, emissiveIntensity: .42 }), k: i / n, a: i * 2.4
    }));
    const frio = particulas(grupos.ar_frio, 22, C.frio);
    const quente = particulas(grupos.ar_quente, 18, C.quente);
    const fragmentos = particulas(grupos.fragmentos, 7, C.brasa);
    function atualizar(t, controles = {}) {
      const e = calcularEstado(tipo, t, controles);
      rotores.forEach((r,i) => { r.rotation.x = e.rotacao * (i < 1 ? .6 : 1.2); });
      grupos.fan.rotation.z = .012 * e.dano * Math.sin(t * 28);
      brilho.visible = e.chama > .02;
      brilho.material.emissiveIntensity = e.chama * (1 + .22 * Math.sin(t * 16));
      cursor.position.set(.74 + limite(e.empuxo * .72, -.22, .22), .72, 1.025);
      portasReversor.forEach(({p,lado}) => { p.rotation.y = lado * e.reversor * .94; });
      for (const {m,k,a} of frio) {
        const u = fase(k + t * e.fluxo), desvio = e.reversor * limite((u - .63) / .37, 0, 1);
        const raio = .72 + .32 * Math.sin(Math.PI * u) + .41 * desvio;
        m.position.set(-2.57 + u * 3.65 - 2.05 * desvio, Y + Math.cos(a) * raio, Math.sin(a) * raio);
      }
      for (const {m,k,a} of quente) {
        const u = fase(k + t * e.fluxo);
        m.visible = e.chama > .025;
        m.position.set(.57 + 3.43 * u, Y + Math.cos(a) * .31, Math.sin(a) * .31);
      }
      for (const {m,k,a} of fragmentos) {
        const u = limite((t - 1.2) * 1.3 - k * .36, 0, 1);
        m.visible = e.dano > 0 && u > 0 && u < 1;
        m.position.set(-1.92 + u * .47, Y + Math.cos(a) * u * .91, Math.sin(a) * u * .91);
        m.scale.setScalar(1 - .72 * u);
      }
      return e;
    }
    const pontos = Object.freeze({ centro: [0, 1.75, 0], fan: [-2.13, 1.75, 0], compressor: [-.85, 1.75, 0], combustao: [.26, 1.75, 0], turbina: [1.07, 1.75, 0], reversor: [-.55, 1.89, .98], bocal: [2.47, 1.75, 0], entrada: [-2.38, 1.75, 0], saida: [2.96, 1.75, 0], indicador: [.09, .72, 1.03] });
    const pois = Object.freeze(Object.keys(pontos));
    const portas = Object.freeze(['entrada', 'saida']);
    function pontoInteresse(id) {
      const ponto = pontos[id];
      if (Array.isArray(ponto)) return g.localToWorld(new T.Vector3(...ponto));
      return grupos[id]?.getWorldPosition(new T.Vector3()) ?? null;
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, pois, portas, atualizar,
      componente: id => Object.hasOwn(grupos, id) ? grupos[id] : null,
      pontoInteresse, descartar() {
        for (const geo of geos) geo.dispose();
        for (const material of mats.values()) material.dispose();
      } };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03001TurbofanV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03001TurbofanV1"]=a;})();
;(function(){if(typeof K["MPM03001TurbofanV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03001TurbofanV1",true);
