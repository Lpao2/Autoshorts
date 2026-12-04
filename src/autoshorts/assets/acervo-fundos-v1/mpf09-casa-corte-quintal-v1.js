(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF09CasaCorteQuintalV1 && root.MPF09CasaCorteQuintalV1 !== api) throw Error('namespace ocupado'); root.MPF09CasaCorteQuintalV1 = api; }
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
    const O = oficina(T, 'MPF09CasaCorteQuintalV1', op);
    const { grupos: G, box, cil, grp, tubo, pronto } = O;

    const parede=0xe2ddcc, madeira=0xb69679, tijolo=0xb38b73, piso=0xcfc1a6, tinta=0x7eaa9e;
    O.chao(0xa9bb90,100,100);
    const anel=pronto(G.chao,new T.RingGeometry(2.86,3.05,64).rotateX(-Math.PI/2),P.amarelo,{},false);anel.position.y=.02;
    cil(G.chao,0xd7c9ac,3.14,3.14,.090,0,.045,0,56,{},false);
    anel.position.y=.095;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      box(G.chao,P.escuro,.33,.011,.094,2.95*Math.cos(a),.103,2.95*Math.sin(a),.004,{},false).rotation.y=-a+Math.PI/2;
    }
    for(let i=0;i<11;i++) {
      const z=-3.05-i*.48;
      box(G.chao,piso,1.18,.065,.42,-.17+.26*Math.sin(i*.37),.039,z,.045,{},false);
    }
    const casa=grp(G.estrutura,'casa_aberta',0,0,-9.0);
    for(const y of [.16,3.08,6.00]) {
      box(casa,piso,7.95,.27,4.3,0,y,0,.05,{},false);
      box(casa,madeira,8.01,.083,.063,0,y+.045,2.172,.016,{},false);
    }
    box(casa,parede,7.95,5.86,.25,0,3.08,-2.02,.043,{},false);
    for(const x of [-3.87,3.87]) box(casa,parede,.25,5.86,4.03,x,3.08,-.02,.038,{},false);
    for(const y of [1.62,4.55]) {
      box(casa,parede,.23,2.66,2.96,-.15,y,-.60,.029,{},false);
      for(const x of [-3.80,-.15,3.79]) box(casa,0xc3aa88,.12,2.68,.11,x,y,1.03,.022,{},false);
    }
    // Telhado de duas águas com forro voltado para dentro e águas laterais.
    for(const lado of [-1,1]){
      const m=pronto(casa,new T.PlaneGeometry(4.19,4.48).rotateX(Math.PI/2),0xbf8771,{side:T.FrontSide},false);
      m.rotation.z=-lado*.36;
      m.position.set(lado*1.96,6.95,-.08);
    }
    box(casa,tijolo,8.25,.15,.19,0,6.29,-2.13,.034,{},false);
    for(const z of [-1.8,-.44,.84]) for(const lado of [-1,1])
      box(casa,madeira,4.23,.135,.15,lado*1.98,6.86,z,.026,{},false).rotation.z=-lado*.35;
    for(const [x,y,w] of [[-2.36,4.95,1.6],[2.22,4.95,1.34],[-2.30,2.15,1.43],[2.26,2.21,1.62]]) {
      box(casa,P.metal,w,1.07,.09,x,y,-1.865,.035,{},false);
      box(casa,0xc9dfe1,w-.15,.91,.070,x,y,-1.80,.025,{},false);
      box(casa,P.branco,.058,.92,.072,x,y,-1.75,.013,{},false);
      box(casa,P.branco,w-.14,.052,.072,x,y,-1.75,.013,{},false);
    }
    for(const x of [-2.82,-2.35,-1.88]) for(const z of [-1.25,-.88,-.50]) {
      box(casa,0xc6ab8e,.453,.021,.35,x,.303,z,.004,{},false);
      box(casa,0xd0b69b,.453,.021,.35,x,3.222,z,.004,{},false);
    }
    const sala=grp(G.objetos,'sala',-2.05,.31,-9.05);
    box(sala,tinta,2.17,.39,.79,0,.28,-.62,.11);
    box(sala,tinta,2.18,.68,.23,0,.59,-.96,.095);
    for(const x of [-1.03,1.03]) box(sala,tinta,.26,.47,.80,x,.46,-.62,.091);
    for(const x of [-.65,0,.65]) box(sala,0xb5cbb9,.59,.13,.53,x,.49,-.51,.05);
    box(sala,P.quente,.42,.42,.21,-.69,.72,-.67,.089).rotation.z=-.15;
    box(sala,0xd6c7a2,2.45,.026,1.33,0,.023,.36,.05,{},false);
    box(sala,madeira,.91,.087,.51,0,.47,.51,.037);
    for(const x of [-.33,.33]) for(const z of [.33,.69]) box(sala,madeira,.07,.427,.07,x,.231,z,.019);
    const cozinha=grp(G.objetos,'cozinha',1.85,.31,-9.20);
    box(cozinha,tinta,2.65,1.00,.66,0,.50,-.88,.05);
    box(cozinha,P.creme,2.72,.112,.71,0,1.055,-.88,.04);
    for(const x of [-.96,-.28,.40,1.05]) {
      box(cozinha,P.creme,.54,.62,.055,x,.57,-.53,.034);
      box(cozinha,madeira,.137,.046,.06,x,.69,-.488,.015);
    }
    box(cozinha,P.metal,.56,.033,.39,-.45,1.132,-.89,.045);
    tubo(cozinha,P.metal,[[-.45,1.12,-1.11],[-.45,1.43,-1.11],[-.45,1.44,-.98],[-.45,1.32,-.93]],.030);
    box(cozinha,P.petroleo,.57,.039,.51,.78,1.133,-.87,.038);
    for(const x of [.65,.92]) for(const z of [-1.01,-.73])
      cil(cozinha,P.metal,.086,.086,.026,x,1.169,z,14);
    const quarto=grp(G.objetos,'quarto',-2.06,3.23,-9.05);
    box(quarto,madeira,2.14,.25,1.65,0,.125,-.17,.075);
    box(quarto,P.branco,2.01,.22,1.51,0,.36,-.16,.078);
    box(quarto,0xb8bacb,1.99,.164,1.22,0,.50,.04,.068);
    for(const x of [-.52,.52]) box(quarto,P.creme,.79,.16,.36,x,.52,-.73,.066);
    box(quarto,madeira,2.15,.62,.12,0,.48,-.99,.047);
    const banheiro=grp(G.objetos,'banheiro',1.85,3.23,-9.11);
    box(banheiro,0xb3cbd0,2.86,.023,2.28,0,.022,0,.014,{},false);
    for(let i=-2;i<=2;i++) box(banheiro,P.branco,.023,.011,2.21,i*.47,.04,0,.004,{},false);
    box(banheiro,P.branco,1.46,.47,.79,.56,.25,-.29,.13);
    box(banheiro,0xabc4c9,1.29,.088,.62,.56,.484,-.29,.12);
    box(banheiro,P.branco,.58,.12,.43,-.77,.73,-.97,.065);
    box(banheiro,P.salvia,.39,.67,.34,-.77,.34,-1.0,.048);
    box(banheiro,P.metal,.41,.58,.046,-.77,1.31,-1.795,.03);
    box(banheiro,0xc3dadb,.34,.51,.036,-.77,1.31,-1.76,.022);
    const caixaAgua=grp(G.objetos,'caixa_agua',1.63,6.12,-8.45);
    cil(caixaAgua,P.salvia,.52,.55,.74,0,.37,0,22);
    cil(caixaAgua,P.metal,.56,.56,.094,0,.77,0,22);
    box(caixaAgua,0xc1dfe4,.14,.58,.10,0,.38,.532,.027,{transparent:true,opacity:.38,depthWrite:false},false);
    const nivel=box(caixaAgua,P.agua,.075,1,.05,0,.35,.594,.022,{emissive:P.agua,emissiveIntensity:.32},false);
    const pts=[[1.63,6.37,-7.93],[1.63,5.93,-7.04],[2.93,5.84,-6.99],[2.93,3.35,-6.99],[2.93,1.33,-6.99],[1.53,1.32,-7.30]];
    const trajeto=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
    tubo(G.objetos,0x779caa,pts,.068,{transparent:true,opacity:.41,depthWrite:false},false);
    const agua=Array.from({length:20},()=>box(G.movimento,P.frio,.102,.105,.102,0,0,0,.027,{emissive:P.frio,emissiveIntensity:.32},false));
    tubo(G.objetos,P.cobre,[[-3.30,.33,-7.02],[-3.30,5.79,-7.02],[-2.58,5.80,-7.02],[-.61,5.80,-7.02]],.034,{},false);
    tubo(G.objetos,P.cobre,[[-3.30,2.88,-7.02],[-2.59,2.92,-7.02],[-.56,2.92,-7.02]],.034,{},false);
    for(const y of [2.85,5.73]) for(const x of [-2.07,1.83])
      box(G.luzes,0xf0d5a0,.59,.082,.48,x,y,-8.40,.039,{emissive:0xf0d5a0,emissiveIntensity:.52},false);
    const pano=grp(G.movimento,'varal',-4.29,0,-5.21);
    for(const x of [-1.23,1.20]) {
      box(pano,madeira,.10,2.10,.10,x,1.05,0);
      box(pano,madeira,.24,.087,.24,x,.04,0);
    }
    tubo(pano,P.metal,[[-1.23,2.05,0],[0,1.94,0],[1.20,2.05,0]],.018,{},false);
    const roupas=[[-.84,.50,.64,0xc58c78],[-.19,.54,.71,P.branco],[.48,.47,.57,0x8fafbb]].map(([x,w,h,c],i)=>{
      const q=grp(pano,'roupa',x,1.96,0);
      box(q,c,w,h,.05,0,-h*.50,0,.042);
      for(const dx of [-w*.35,w*.35]) box(q,madeira,.043,.093,.056,dx,-.014,.036,.012);
      return q;
    });
    const cerca=grp(G.objetos,'cerca',4.53,0,-4.9);
    for(const x of [-1.10,1.10]) box(cerca,madeira,.128,1.23,.14,x,.615,0);
    const portao=grp(cerca,'portao',-1.04,0,.012);
    for(let i=0;i<8;i++) box(portao,0xbd9d7d,.128,.83,.07,.16+i*.235,.53,0,.022);
    for(const y of [.27,.69]) box(portao,madeira,1.95,.075,.087,.98,y,.027,.02);
    for(const [x,z,s] of [[-6.4,-7.7,.72],[6.8,-8.9,.88],[-12,-21,1.55],[11,-24,1.49]]) O.arvore(G.fundo,x,z,s);

    const nuvens = [[-7.4,11.2,-32,.8], [1.2,12.9,-35,1.0], [7.1,10.2,-30,.8]].map(([x,y,z,s]) => {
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

      roupas.forEach((q,i)=>{q.rotation.x=.21*Math.sin(t*1.53+i*.79);q.rotation.z=.06*Math.sin(t*.71+i);});
      portao.rotation.y=.22+.062*Math.sin(t*.65);
      const volume=.33+.10*Math.sin(t*.63);
      nivel.scale.y=volume;nivel.position.y=.106+volume*.50;
      agua.forEach((q,i)=>{q.position.copy(trajeto.getPoint(((i/agua.length+t*.097)%1+1)%1));});

      nuvens.forEach(({n,x},i)=>{n.position.x=x+1.85*Math.sin(t*.14+i*1.4);});
      const voo=t*Math.PI/20;
      bando.position.set(6.7*Math.sin(voo+.05),9.8+.20*Math.sin(voo*2),-31+.9*Math.cos(voo));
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
