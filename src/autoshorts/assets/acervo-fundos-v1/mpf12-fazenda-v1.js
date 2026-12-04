(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF12FazendaV1 && root.MPF12FazendaV1 !== api) throw Error('namespace ocupado'); root.MPF12FazendaV1 = api; }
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
    const O = oficina(T, 'MPF12FazendaV1', op);
    const { grupos: G, box, cil, grp, pronto } = O;

    const V = (x,y,z) => new T.Vector3(x,y,z);
    function haste(pai, cor, a, b, w, sombra = true) {
      const centro = V(...a).lerp(V(...b), .5), direcao = V(...b).sub(V(...a));
      const m = box(pai, cor, w, direcao.length(), w, ...centro.toArray(), .022, {}, sombra);
      m.quaternion.setFromUnitVectors(V(0,1,0), direcao.normalize());
      return m;
    }
    function ceuBaixo(altura, z, largura, cor) {
      const m = pronto(G.fundo, new T.SphereGeometry(1,24,9,0,Math.PI*2,0,Math.PI/2),cor,{},false);
      m.position.z=z; m.scale.set(largura,altura,12);
      return m;
    }

    const terra=0xbca482, madeira=0xaa795e, barro=0xb98668, folha=0x88a96e;
    O.chao(0xb2bd91,114,114);
    O.anelPalco();
    box(G.chao,terra,3.2,.023,13.8,0,.012,-10.08,.013,{},false);
    for (let i=0;i<7;i++) {
      const x=-8.4+i*2.78;
      box(G.chao,i%2===0?0xa59773:0x9eae75,2.63,.029,38,x,.019,-38,.016,{},false);
    }
    ceuBaixo(4.1,-53,37,0x9eaf85).position.x=4;
    ceuBaixo(3.0,-47,24,0x8da67e).position.x=-20;
    for(const [x,z,s] of [[-13,-20,1.31],[10.7,-21,1.43],[-18,-24,1.67],[18,-29,1.9]]) O.arvore(G.fundo,x,z,s);
    const celeiro=grp(G.estrutura,'celeiro',-.55,0,-12.1);
    box(celeiro,barro,6.10,4.02,4.31,0,2.01,0,.10,{},false);
    const oit=new T.Shape();
    oit.moveTo(-3.08,0);oit.lineTo(3.08,0);oit.lineTo(0,1.6);oit.closePath();
    pronto(celeiro,new T.ShapeGeometry(oit),barro,{side:T.DoubleSide},false).position.set(0,3.90,2.172);
    for(const lado of [-1,1]){
      const m=box(celeiro,0x9d8a77,3.63,.18,4.84,lado*1.56,4.71,.01,.052,{},false);
      m.rotation.z=-lado*.473;
    }
    box(celeiro,P.creme,2.81,2.91,.13,0,1.48,2.184,.045,{},false);
    for(const x of [-.68,.68]) {
      box(celeiro,0x9f735e,1.27,2.64,.15,x,1.455,2.254,.06);
      for(const y of [.34,2.57]) box(celeiro,P.creme,1.20,.071,.055,x,y,2.351,.021);
      const d=box(celeiro,P.creme,.09,2.44,.065,x,1.46,2.36,.018);d.rotation.z=x>0?-.37:.37;
    }
    for(const x of [-2.16,2.16]) {
      box(celeiro,P.creme,.91,.91,.08,x,2.49,2.187,.039,{},false);
      box(celeiro,0xb8d0d3,.73,.75,.069,x,2.49,2.243,.025,{},false);
      box(celeiro,P.creme,.055,.76,.085,x,2.49,2.29,.012,{},false);
      box(celeiro,P.creme,.74,.047,.087,x,2.49,2.29,.012,{},false);
    }
    box(celeiro,P.creme,.58,.55,.073,0,4.42,2.203,.029,{},false);
    const biruta=grp(G.movimento,'cata_vento',-.55,5.55,-10.91);
    cil(biruta,P.metal,.038,.045,.63,0,.25,0,12,{},false);
    const aleta=grp(biruta,'aleta',0,.55,0);
    box(aleta,P.cobre,.68,.055,.063,0,0,0,.018);
    box(aleta,P.cobre,.218,.19,.071,-.27,.055,0,.031);
    const silo=grp(G.objetos,'silo',3.93,0,-11.34);
    cil(silo,0xb3c3bc,.90,.90,4.6,0,2.3,0,32,{},false);
    cil(silo,P.metal,.07,.95,.79,0,4.95,0,32,{},false);
    for(let i=0;i<9;i++) cil(silo,0x8da49f,.912,.912,.06,0,.36+i*.48,0,32,{},false);
    for(const x of [-.24,.24]) box(silo,P.metal,.045,4.31,.052,x,2.2,.90,.012);
    for(let i=0;i<14;i++) box(silo,P.metal,.49,.041,.052,0,.31+i*.284,.925,.009);
    const trator=grp(G.objetos,'trator_parado',-3.99,0,-6.08);trator.rotation.y=-.14;
    box(trator,P.salvia,1.87,.27,.76,0,.538,0,.071);
    box(trator,P.salvia,.95,.47,.70,.55,.81,0,.09);
    box(trator,0xa6b0a4,.071,.28,.48,1.04,.79,0,.022);
    for(let i=0;i<5;i++) box(trator,P.petroleo,.038,.19,.038,1.085,.795,-.17+i*.082,.008);
    for(const [x,r,w] of [[-.57,.48,.34],[.81,.28,.19]]) for(const z of [-.49,.49]) {
      cil(trator,P.escuro,r,r,w,x,r,z,22).rotation.x=Math.PI/2;
      cil(trator,P.amarelo,r*.58,r*.58,.040,x,r,z+Math.sign(z)*(w/2+.014),18).rotation.x=Math.PI/2;
      for(let i=0;i<9;i++){
        const a=i*Math.PI*2/9;
        const p=box(trator,P.escuro,.10,.07,w+.024,x+Math.cos(a)*r*.975,r+Math.sin(a)*(r-.053),z,.019);
        p.rotation.z=a-Math.PI/2;
      }
    }
    for(const x of [-.79,-.21]) for(const z of [-.30,.30]) box(trator,P.metal,.056,.68,.057,x,1.26,z);
    box(trator,P.creme,.78,.107,.72,-.49,1.62,0,.052);
    box(trator,P.petroleo,.35,.111,.36,-.48,.93,0,.038);
    cil(trator,P.metal,.045,.045,.52,.41,1.17,-.20,14);
    const curral=grp(G.objetos,'curral',4.37,0,-7.43);
    for(const x of [-1.45,-.50,.50,1.45]) for(const z of [-1.10,.96])
      box(curral,madeira,.115,1.19,.135,x,.595,z,.024);
    for(const y of [.36,.77]) {
      box(curral,P.creme,3.0,.12,.087,0,y,-1.10,.031);
      for(const x of [-1.45,1.45]) box(curral,P.creme,.086,.12,2.10,x,y,-.053,.031);
    }
    const porteira=grp(curral,'porteira',1.42,0,.96);
    for(const y of [.35,.74]) box(porteira,0xbd9f7c,1.34,.097,.078,-.65,y,0,.022);
    haste(porteira,madeira,[-1.25,.33,0],[-.08,.82,0],.066);
    box(curral,0xbd9c73,1.05,.20,.43,.97,.12,-.77,.054);
    const mudas=[];
    for(let i=0;i<25;i++){
      const x=-8.6+(i%5)*3.19,z=-17.5-Math.floor(i/5)*3.3;
      const q=grp(G.movimento,'muda',x,0,z);
      box(q,0x7f9f61,.074,.53,.068,0,.265,0,.022);
      for(const f of [-1,1]) box(q,folha,.164,.067,.109,.12*f,.31+f*.073,0,.03).rotation.z=f*.55;
      box(q,0xd1b779,.10,.19,.13,.058,.51,0,.03);
      mudas.push(q);
    }
    for(let i=0;i<4;i++) {
      const x=-4.45-i*.93;
      box(G.chao,i%2===0?0xa59773:0x9eae75,.79,.027,9.1,x,.016,-14.48,.014,{},false);
      for(let j=0;j<7;j++) {
        const z=-10.74-j*1.13;
        box(G.objetos,folha,.35,.23+(j%3)*.07,.46,x,.115+(j%3)*.035,z,.103);
      }
    }
    const feno=grp(G.objetos,'fardos',-3.35,0,-9.13);
    for(const [x,y,z] of [[-.40,.31,0],[.35,.31,0],[.02,.89,-.06]]) {
      box(feno,0xc9ac6b,.69,.58,.57,x,y,z,.08);
      for(const d of [-.18,.18]) box(feno,0xae905f,.050,.59,.58,x+d,y,z,.017);
    }
    const nuvens = [[-7.4,7.6,-32,.8], [1.2,7.95,-35,1.0], [7.1,7.05,-30,.8]].map(([x,y,z,s]) => {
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

      aleta.rotation.y=.9+.43*Math.sin(t*.72);
      porteira.rotation.y=.42+.058*Math.sin(t*.72);
      mudas.forEach((m,i)=>{m.rotation.z=.078*Math.sin(t*1.1+i*.54);});
      nuvens.forEach(({n,x},i)=>{n.position.x=x+1.85*Math.sin(t*.14+i*1.4);});
      const voo=t*Math.PI/20;
      bando.position.set(6.7*Math.sin(voo+.05),6.7+.20*Math.sin(voo*2),-31+.9*Math.cos(voo));
      bando.rotation.y=1.1*Math.cos(voo);
      asas.forEach(([e,d],i)=>{const a=.39*Math.sin(t*5.4+i*.54);e.rotation.z=a;d.rotation.z=-a;});

    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.7, 0, -8.2], figurante_2: [4.3, 0, -8], animal_vaca: [4.29, 0, -7.66], animal_galinha: [1.72, 0, -5.60] }, atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
