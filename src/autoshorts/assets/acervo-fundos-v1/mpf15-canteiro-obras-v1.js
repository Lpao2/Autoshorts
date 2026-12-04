(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF15CanteiroObrasV1 && root.MPF15CanteiroObrasV1 !== api) throw Error('namespace ocupado'); root.MPF15CanteiroObrasV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['chao', 'estrutura', 'fundo', 'objetos', 'luzes', 'movimento']);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const P = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, quente: 0xe4a06a, frio: 0x75b9e1, agua: 0x64add1, escuro: 0x2f3d3b, branco: 0xf1f2ea };

  function bloco(T, w, h, d, b = .03) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3), p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), dl = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(clamp(a.x, -w / 2 + b, w / 2 - b), clamp(a.y, -h / 2 + b, h / 2 - b), clamp(a.z, -d / 2 + b, d / 2 - b));
      dl.subVectors(a, q);
      if (dl.lengthSq() > 1e-12) { dl.normalize(); a.copy(q).addScaledVector(dl, b); n.setXYZ(i, dl.x, dl.y, dl.z); }
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true; n.needsUpdate = true;
    return geo;
  }

  // Ferramentas comuns de cada cenário (materiais em cache e descarte no fim).
  function oficina(T, nome, { escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome; g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = {};
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = [], geos = [], cache = {};
    const M = (cor, o = {}) => {
      const k = cor + JSON.stringify(o);
      if (!cache[k]) { cache[k] = new T.MeshStandardMaterial({ color: cor, roughness: .88, metalness: 0, ...o }); mats.push(cache[k]); }
      return cache[k];
    };
    const pronto = (pai, geo, cor, o, sombra = true) => {
      geos.push(geo);
      const m = new T.Mesh(geo, typeof cor === 'number' ? M(cor, o) : cor);
      m.castShadow = sombra; m.receiveShadow = true; pai.add(m); return m;
    };
    const box = (pai, cor, w, h, d, x, y, z, b = .04, o, sombra) => { const m = pronto(pai, bloco(T, w, h, d, b), cor, o, sombra); m.position.set(x, y, z); return m; };
    const cil = (pai, cor, rt, rb, h, x, y, z, seg = 20, o, sombra) => { const m = pronto(pai, new T.CylinderGeometry(rt, rb, h, seg), cor, o, sombra); m.position.set(x, y, z); return m; };
    const tubo = (pai, cor, pontos, r, o, sombra) => pronto(pai, new T.TubeGeometry(new T.CatmullRomCurve3(pontos.map(p => new T.Vector3(...p))), Math.max(8, pontos.length * 12), r, 10, false), cor, o, sombra);
    const grp = (pai, nome, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.name = nome; q.position.set(x, y, z); pai.add(q); return q; };
    const chao = (cor, w, d) => { const m = pronto(grupos.chao, new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), cor, {}, false); return m; };
    const anelPalco = (cor = P.amarelo) => {
      const m = pronto(grupos.chao, new T.RingGeometry(2.85, 3.05, 64).rotateX(-Math.PI / 2), cor, {}, false); m.position.y = .012;
      for (let i = 0; i < 16; i++) {                                               // tracejado do palco
        const a = (i / 16) * Math.PI * 2, tr = box(grupos.chao, P.escuro, .34, .01, .1, Math.cos(a) * 2.95, .016, Math.sin(a) * 2.95, .004, {}, false);
        tr.rotation.y = -a + Math.PI / 2;
      }
    };
    // Árvore cozy: tronco e copa de blocos em dois verdes.
    const arvore = (pai, x, z, s = 1) => {
      const a = grp(pai, 'arvore', x, 0, z); a.scale.setScalar(s);
      box(a, 0x7a5638, .3, 1.2, .3, 0, .6, 0, .06);
      box(a, 0x5f8a5c, 1.5, 1.1, 1.5, 0, 1.6, 0, .3);
      box(a, 0x77a26a, 1.1, .8, 1.1, .1, 2.3, .05, .25);
      return a;
    };
    const descartar = () => { mats.forEach(m => m.dispose()); geos.forEach(q => q.dispose()); };
    return { g, grupos, M, box, cil, tubo, grp, chao, anelPalco, arvore, pronto, descartar };
  }


  function criar(op = {}) {
    const T = op.THREE;
    const O = oficina(T, 'MPF15CanteiroObrasV1', op);
    const { grupos: G, box, cil, grp, pronto } = O;

    const V = (x,y,z) => new T.Vector3(x,y,z);
    function haste(pai, cor, a, b, w, sombra = true) {
      const centro = V(...a).lerp(V(...b), .5), direcao = V(...b).sub(V(...a));
      const m = box(pai, cor, w, direcao.length(), w, ...centro.toArray(), .022, {}, sombra);
      m.quaternion.setFromUnitVectors(V(0,1,0), direcao.normalize());
      return m;
    }
    function aro(pai, cor, r, esp, x, y, z, sombra = true, arco = Math.PI * 2) {
      const m = pronto(pai, new T.TorusGeometry(r, esp, 8, 24, arco), cor, {}, sombra);
      m.position.set(x,y,z);
      return m;
    }
    function ceuBaixo(altura, z, largura, cor) {
      const m = pronto(G.fundo, new T.SphereGeometry(1,24,9,0,Math.PI*2,0,Math.PI/2),cor,{},false);
      m.position.z=z; m.scale.set(largura,altura,12);
      return m;
    }

    const corPiso=0xc8bba2, corJunta=0xb4aa96, cimento=0xc6c7bc, metal=0x90a49d, tijolo=0xba927a;

    O.chao(corPiso, 100, 100);
    O.anelPalco();
    for (let i=-8;i<=8;i++) {
      box(G.chao,corJunta,.022,.008,22,i*1.34,.005,-2,.003,{},false);
      box(G.chao,corJunta,23,.008,.022,0,.005,i*1.34-3,.003,{},false);
    }

    ceuBaixo(4.5,-45,27,0x9ba98a);
    for(const [x,z,s] of [[-13,-23,1.50],[11,-25,1.55],[-11,-37,1.57]]) O.arvore(G.fundo,x,z,s);
    const predio=grp(G.estrutura,'estrutura_concreto',.70,0,-11.8);
    for(const x of [-4.40,-1.48,1.48,4.40]) for(const z of [-3.09,0,2.7]) {
      box(predio,cimento,.35,7.49,.36,x,3.745,z,.045,{},false);
      box(predio,0xabafa6,.51,.09,.54,x,.051,z,.026,{},false);
    }
    for(const y of [.18,2.74,5.13,7.48]){
      box(predio,cimento,9.37,.19,6.17,0,y,-.12,.052,{},false);
      for(const z of [-3.1,2.7]) box(predio,0xb8bcb2,9.20,.25,.42,0,Math.max(.126,y-.12),z,.043,{},false);
    }
    for(let i=0;i<8;i++) for(let j=0;j<4;j++) {
      if(i>5 && j>1) continue;
      box(predio,tijolo,.40,.221,.19,2.60-i*.38+(j%2)*.16,.38+j*.234,-2.87,.034,{},false);
    }
    for(const [x,y] of [[-2.2,2.97],[.25,5.36],[2.78,5.37]]) {
      for(let i=0;i<6;i++) box(predio,0xb09a7c,.75,.056,.37,x,y+i*.058,-1.54,.016);
    }
    const torre=grp(G.estrutura,'torre_guindaste',-3.55,0,-12.23);
    for(const x of [-.25,.25]) for(const z of [-.24,.24]) box(torre,P.amarelo,.12,8.47,.12,x,4.235,z,.021);
    for(let i=0;i<8;i++){
      const y=.19+i*1.05;
      for(const z of [-.24,.24]){
        box(torre,P.amarelo,.53,.076,.071,0,y,z,.014);
        haste(torre,P.amarelo,[-.25,y,z],[.25,y+.89,z],.065);
      }
    }
    box(torre,metal,1.07,.30,1.07,0,.15,0,.056);
    const giro=grp(G.movimento,'lanca_guindaste',-3.55,8.61,-12.23);
    for(const y of [-.23,.13]) box(giro,P.amarelo,8.97,.12,.21,2.72,y,0,.033);
    for(let i=0;i<11;i++) haste(giro,P.amarelo,[-1.61+i*.76,-.22,0],[-.85+i*.76,.125,0],.055);
    box(giro,0xa9a99a,1.26,.41,.62,-1.21,-.05,0,.044);
    box(giro,0xa2bfba,.62,.55,.48,-.14,-.30,.28,.056);
    const carro=grp(giro,'carro_do_guindaste',3.82,-.32,0);
    box(carro,P.cobre,.51,.17,.36,0,0,0,.040);
    const cabo=grp(carro,'cabo',0,-.075,0);
    box(cabo,metal,.033,2.37,.037,0,-1.179,0,.008,{},false);
    box(cabo,P.amarelo,.23,.21,.19,0,-2.40,0,.035);
    aro(cabo,metal,.134,.040,0,-2.59,0,false,Math.PI*1.56);
    const andaime=grp(G.objetos,'andaime',3.75,0,-6.59);
    for(const x of [-.87,.87]) for(const z of [-.47,.46]) {
      box(andaime,metal,.094,3.47,.098,x,1.735,z,.022);
      box(andaime,P.amarelo,.184,.08,.184,x,.041,z,.028);
    }
    for(const y of [.91,1.91,2.91]){
      box(andaime,0xc1a889,1.78,.087,.89,0,y,0,.031);
      for(const z of [-.47,.46]) {
        box(andaime,metal,1.79,.057,.063,0,y+.31,z,.011);
        haste(andaime,metal,[-.84,y-.51,z],[.84,y+.36,z],.055);
      }
    }
    const mixer=grp(G.objetos,'betoneira',-4.14,0,-5.02);
    box(mixer,metal,1.19,.16,.91,0,.31,0,.057);
    for(const z of [-.43,.43]) cil(mixer,P.petroleo,.19,.19,.12,-.37,.19,z,20).rotation.x=Math.PI/2;
    for(const z of [-.36,.36]) {
      haste(mixer,metal,[.52,.04,z],[.26,.72,z],.103);
      box(mixer,metal,.18,.54,.13,.11,.57,z,.019);
    }
    const berco=grp(mixer,'berco',.03,.93,0);berco.rotation.z=.31;
    const tambor=grp(berco,'tambor');
    const barril=cil(tambor,P.quente,.228,.45,.73,0,0,0,24);barril.rotation.z=-Math.PI/2;
    aro(tambor,P.metal,.227,.037,.367,0,0).rotation.y=Math.PI/2;
    cil(tambor,0xa78064,.17,.17,.09,.36,0,0,20).rotation.z=Math.PI/2;
    for(let i=0;i<6;i++){
      const q=grp(tambor,'nervura');q.rotation.x=i*Math.PI/3;
      box(q,P.cobre,.48,.043,.052,.02,.35,0,.014).rotation.z=-.24;
    }
    const tela=grp(G.movimento,'tela_de_obra',-1.83,1.2,-8.59);
    for(let i=0;i<7;i++) box(tela,i%2===0?0x9abcaa:0xa4c1ac,.245,1.22,.039,-.76+i*.252,0,0,.016);
    for(const x of [-.86,.86]) box(G.objetos,metal,.075,2.06,.069,x-1.83,1.03,-8.59,.016);
    const nuvens = [[-7.4,11.6,-32,.8], [1.2,12.95,-35,1.0], [7.1,10.05,-30,.8]].map(([x,y,z,s]) => {
      const n=grp(G.fundo,'nuvem',x,y,z); n.scale.setScalar(s);
      for (const [dx,dy,w,h] of [[0,0,3.4,.54],[-1.02,-.10,1.58,.41],[.66,.19,1.75,.53]]) {
        box(n,0xdce8ee,w,h,.58,dx,dy,0,.16,{},false);
      }
      return {n,x};
    });
    const bando=grp(G.movimento,'aves');
    const asas=[[-.55,-.33],[0,0],[.55,-.33]].map(([x,z])=>{
      const ave=grp(bando,'ave',x,0,z);
      box(ave,P.branco,.11,.075,.21,0,0,0,.02,{},false);
      return [-1,1].map(lado=>{
        const asa=grp(ave,'asa',lado*.05,0,0);
        box(asa,P.branco,.25,.043,.115,lado*.10,0,-.015,.012,{},false);
        return asa;
      });
    });

    function atualizar(t) {

      giro.rotation.y=.30+.41*Math.sin(t*.49);
      carro.position.x=3.38+.80*Math.sin(t*.51+.5);
      cabo.rotation.x=.055*Math.sin(t*1.10);
      cabo.rotation.z=.092*Math.sin(t*.91+.34);
      tambor.rotation.x=t*1.62;
      tela.children.forEach((q,i)=>{q.position.z=.044*Math.sin(t*1.3+i*.52);});
      nuvens.forEach(({n,x},i)=>{n.position.x=x+1.85*Math.sin(t*.14+i*1.4);});
      const voo=t*Math.PI/20;
      bando.position.set(6.7*Math.sin(voo+.05),10.1+.20*Math.sin(voo*2),-31+.9*Math.cos(voo));
      bando.rotation.y=1.1*Math.cos(voo);
      asas.forEach(([e,d],i)=>{const a=.39*Math.sin(t*5.4+i*.54);e.rotation.z=a;d.rotation.z=-a;});

    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.7, 0, -8.2], figurante_2: [4.7, 0, -8.2] }, atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
