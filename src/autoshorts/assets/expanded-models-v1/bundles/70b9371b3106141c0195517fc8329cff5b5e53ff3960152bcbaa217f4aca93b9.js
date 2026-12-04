;(function(){if(Object.hasOwn(K,"MPM03005BombaCentrifugaV1")||Object.hasOwn(window,"MPM03005BombaCentrifugaV1"))throw Error("Expanded namespace occupied: "+"MPM03005BombaCentrifugaV1");})();
/* Acervo 3D: MPM03005BombaCentrifugaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03005BombaCentrifugaV1 && root.MPM03005BombaCentrifugaV1 !== api) throw Error('namespace ocupado'); root.MPM03005BombaCentrifugaV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'motor', 'acoplamento', 'voluta', 'rotor', 'entrada', 'saida', 'manometro', 'agua', 'selo', 'bolhas']);
  const defaults = Object.freeze({ rpm: 35, ligado: true, duracao: 120, falha: 'nenhuma' });
  const falhas = Object.freeze(['nenhuma', 'cavitacao']);
  const limite = (x, min, max) => Math.max(min, Math.min(max, x));
  const numero = (x, padrao, min, max) => limite(Number.isFinite(x) ? x : padrao, min, max);
  const fase = x => ((x % 1) + 1) % 1;
  function normalizar(c = {}) {
    return { ligado: c.ligado ?? defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : 'nenhuma',
      rpm: numero(c.rpm, defaults.rpm, 0, 100) };
  }
  function calcularEstado(tipo, t, controles) {
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const o = normalizar(controles);
    const cavita = o.ligado && o.rpm > 0 && o.falha === 'cavitacao';
    return { cavita, giro: o.ligado ? o.rpm * Math.PI * t / 30 : 0,
      pressao: o.ligado ? limite(t / 3, 0, 1) * limite(o.rpm / 40, 0, 1)
        * (cavita ? .42 + .13 * Math.sin(t * 9) : 1) : 0,
      fluxo: o.ligado ? .17 * (o.rpm / 35) * (cavita ? .52 : 1) : 0 };
  }
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, agua: 0x64add1, escuro: 0x2f3d3b, branco: 0xf2f0e6, vermelho: 0xc8553d };

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03005BombaCentrifugaV1';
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
    for (const grupo of Object.values(grupos)) { grupo.scale.z = .73; grupo.position.z = .54; }
    const V = (...v) => new T.Vector3(...v);
    const Y = 1.35; // altura do eixo; o eixo aponta para a câmera (+z)

    // Base com pés e parafusos.
    mesh(grupos.base, new T.BoxGeometry(2.8, .16, 3.4), C.petroleo).position.set(0, .08, -.9);
    for (const x of [-1.2, 1.2]) for (const z of [.6, -2.4])
      mesh(grupos.base, new T.CylinderGeometry(.07, .07, .08, 10), C.metal).position.set(x, .2, z);

    // Motor atrás: corpo com aletas, tampa e caixa de ligação.
    const m = grupos.motor;
    const corpo = mesh(m, new T.CylinderGeometry(.6, .6, 1.7, 32), C.salvia);
    corpo.rotation.x = Math.PI / 2; corpo.position.set(0, Y, -1.75);
    for (let i = 0; i < 9; i++) {
      const aleta = mesh(m, new T.TorusGeometry(.62, .035, 6, 32), C.petroleo);
      aleta.position.set(0, Y, -1.05 - i * .17);
    }
    mesh(m, new T.BoxGeometry(.42, .3, .5), C.creme).position.set(0, Y + .72, -1.7);
    const tampa = mesh(m, new T.CylinderGeometry(.5, .6, .2, 32), C.petroleo);
    tampa.rotation.x = Math.PI / 2; tampa.position.set(0, Y, -2.7);
    mesh(m, new T.BoxGeometry(.9, Y - .3, .25), C.petroleo).position.set(0, (Y - .3) / 2 + .16, -1.75);

    // Acoplamento girando entre motor e bomba.
    const acop = new T.Group(); acop.position.set(0, Y, -.62); grupos.acoplamento.add(acop);
    const disco = mesh(acop, new T.CylinderGeometry(.24, .24, .22, 20), C.cobre);
    disco.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) mesh(acop, new T.BoxGeometry(.05, .05, .24), C.amarelo).position.set(Math.cos(i * Math.PI / 2) * .18, Math.sin(i * Math.PI / 2) * .18, 0);

    // Voluta: placa de trás, aro da tampa aberta e o caracol que cresce até a saída.
    const vol = grupos.voluta;
    mesh(vol, new T.CylinderGeometry(1.08, 1.08, .12, 40), C.salvia).rotation.x = Math.PI / 2;
    vol.children.at(-1).position.set(0, Y, -.28);
    const espiral = [];
    for (let i = 0; i <= 36; i++) {
      const a = -Math.PI / 2 + (i / 36) * Math.PI * 1.75, r = .78 + (i / 36) * .3;
      espiral.push(V(Math.cos(a) * r, Y + Math.sin(a) * r, -.05));
    }
    const curvaVoluta = new T.CatmullRomCurve3(espiral);
    // Só a metade de trás do tubo do caracol: a frente está aberta para mostrar a água.
    mesh(vol, new T.TubeGeometry(curvaVoluta, 80, .2, 10, false), C.creme, { transparent: true, opacity: .35 });
    mesh(vol, new T.TorusGeometry(1.16, .045, 6, 48), C.amarelo).position.set(0, Y, .12);

    // Rotor: cubo e pás curvas, gira em volta do eixo z.
    const rotor = new T.Group(); rotor.position.set(0, Y, -.12); grupos.rotor.add(rotor);
    mesh(rotor, new T.CylinderGeometry(.66, .66, .06, 36), C.metal, { metalness: .3 }).rotation.x = Math.PI / 2;
    const cubo = mesh(rotor, new T.CylinderGeometry(.16, .2, .28, 20), C.escuro); cubo.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 4; j++) {
        const r = .22 + j * .12, a = i * Math.PI / 3 + j * .22;
        const pa = mesh(rotor, new T.BoxGeometry(.14, .045, .22), C.cobre);
        pa.position.set(Math.cos(a) * r, Math.sin(a) * r, .1); pa.rotation.z = a + .9;
      }
    }

    // Entrada: cano que vem pela direita e faz a curva até o olho do rotor (metade de baixo, em corte).
    const ent = new T.CatmullRomCurve3([V(2.2, .55, .9), V(1.1, .55, .9), V(.45, .7, .9), V(0, 1.0, .75), V(0, Y, .45)]);
    mesh(grupos.entrada, new T.TubeGeometry(ent, 60, .2, 12, false), C.salvia, { transparent: true, opacity: .45 });
    mesh(grupos.entrada, new T.TorusGeometry(.24, .05, 6, 20), C.metal).position.set(2.2, .55, .9);
    grupos.entrada.children.at(-1).rotation.y = Math.PI / 2;

    // Saída: sobe pela tangente do caracol, com flange e manômetro.
    const fim = espiral.at(-1);
    const sai = new T.CatmullRomCurve3([fim, V(fim.x + .05, fim.y + .4, -.05), V(fim.x + .05, 3.1, -.05)]);
    mesh(grupos.saida, new T.TubeGeometry(sai, 30, .2, 12, false), C.salvia, { transparent: true, opacity: .45 });
    mesh(grupos.saida, new T.CylinderGeometry(.3, .3, .08, 20), C.metal).position.set(fim.x + .05, 3.1, -.05);

    // Manômetro: mostrador branco e ponteiro vermelho que sobe com a rotação.
    const man = new T.Group(); man.position.set(fim.x + .4, 2.45, -.05); grupos.manometro.add(man);
    mesh(man, new T.CylinderGeometry(.05, .05, .35, 8), C.metal).rotation.z = Math.PI / 2;
    const corpoMan = mesh(man, new T.CylinderGeometry(.28, .28, .1, 28), C.petroleo); corpoMan.rotation.x = Math.PI / 2; corpoMan.position.x = .3;
    const mostrador = mesh(man, new T.CircleGeometry(.24, 28), C.branco); mostrador.position.set(.3, 0, .06);
    const ponteiro = new T.Group(); ponteiro.position.set(.3, 0, .08); man.add(ponteiro);
    mesh(ponteiro, new T.BoxGeometry(.03, .2, .01), C.vermelho).position.y = .09;

    // Água: bolinhas que entram, giram com o rotor, correm pelo caracol e sobem.
    const bola = new T.SphereGeometry(.06, 10, 8);
    const gotas = Array.from({ length: 40 }, (_, i) => ({ m: mesh(grupos.agua, bola, C.agua, { emissive: C.agua, emissiveIntensity: .3 }), k: i / 40 }));
    // Selo em corte ao redor do eixo, logo atrás do rotor.
    for (const [z, r, cor] of [[-.41, .32, C.amarelo], [-.47, .285, C.metal], [-.55, .26, C.creme]]) {
      const anel = mesh(grupos.selo, new T.TorusGeometry(r, .042, 8, 24, Math.PI * 1.5), cor);
      anel.position.set(0, Y, z);
    }
    const mola = [];
    for (let i = 0; i <= 30; i++) {
      const a = i * Math.PI / 5;
      mola.push(V(Math.cos(a) * .235, Y + Math.sin(a) * .235, -.67 + i * .005));
    }
    mesh(grupos.selo, new T.TubeGeometry(new T.CatmullRomCurve3(mola), 60, .024, 6, false), C.cobre);
    const bolhas = Array.from({length: 18}, (_, i) => mesh(grupos.bolhas, bola, C.branco,
      {transparent: true, opacity: .41, depthWrite: false, emissive: C.agua, emissiveIntensity: .32}));
    const ponto = new T.Vector3();

    function atualizar(t, controles = {}) {
      const e = calcularEstado(tipo, t, controles);
      const giro = e.giro;
      rotor.rotation.z = -giro; acop.rotation.z = -giro;
      ponteiro.rotation.z = Math.PI * .75 - e.pressao * Math.PI * 1.2;
      bolhas.forEach((bolha, i) => {
        const u = fase(i / bolhas.length + t * 1.55), a = i * 2.4 - t * 2;
        bolha.visible = e.cavita;
        bolha.position.set(Math.cos(a) * (.06 + u * .28), Y + Math.sin(a) * (.06 + u * .28), .43 - u * .39);
        bolha.scale.setScalar(.30 + .95 * Math.sin(Math.PI * u));
      });
      for (const p of gotas) {
        const k = fase(p.k + t * e.fluxo);
        if (k < .25) ent.getPoint(k / .25, ponto);                                  // entrada
        else if (k < .4) { const u = (k - .25) / .15, a = -giro * .2 + p.k * 40, r = .15 + u * .6; // pás
          ponto.set(Math.cos(a) * r, Y + Math.sin(a) * r, -.02); }
        else if (k < .8) curvaVoluta.getPoint((k - .4) / .4, ponto);                // caracol
        else sai.getPoint((k - .8) / .2, ponto);                                     // saída
        p.m.position.copy(ponto);
      }
      return e;
    }
    const pontos = Object.freeze({ centro: [0, 1.35, .54], motor: [0, 1.35, -.74], selo: [0, 1.35, .17], rotor: [0, 1.35, .46], entrada: [2.2, .55, 1.20], saida: [.85, 3.1, .50], manometro: [1.47, 2.45, .54] });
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
;(function(){const a=window["MPM03005BombaCentrifugaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03005BombaCentrifugaV1"]=a;})();
;(function(){if(typeof K["MPM03005BombaCentrifugaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03005BombaCentrifugaV1",true);
