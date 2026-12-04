(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF08RuaSubsoloV1 && root.MPF08RuaSubsoloV1 !== api) throw Error('namespace ocupado'); root.MPF08RuaSubsoloV1 = api; }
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
    const O = oficina(T, 'MPF08RuaSubsoloV1', op);
    const { grupos: G, box, cil, grp, tubo, pronto } = O;

    const terra=[0xbcaa91,0xc3ae8c,0xd2bd99,0xc1ad98];
    const asfalto=0x9ba6a3, concreto=0xc4cdc1, calha=0x94a5a2;
    O.chao(0xd0cabb,88,88); O.anelPalco();
    for(let i=-7;i<=7;i++) {
      box(G.chao,0xb6b9ac,.027,.007,13,i*1.55,.006,-1,.004,{},false);
      box(G.chao,0xb6b9ac,24,.007,.028,0,.006,i*1.2,.004,{},false);
    }
    // A face do terreno sobe atrás do palco para mostrar o subsolo acima do piso da cena.
    const zFace=-8.2, alturaRua=5.60;
    for(let i=0;i<4;i++) {
      const h=[1.50,1.21,1.36,1.53][i], y=[.75,2.105,3.39,4.835][i];
      box(G.estrutura,terra[i],19.8,h,8.8,0,y,zFace-4.48,.064,{},false);
      for(let j=0;j<14;j++) {
        const x=-9.36+j*1.42+(i%2)*.30;
        box(G.estrutura,terra[(i+1)%4],.57+((j*3)%5)*.11,.052+(j%3)*.043,.04,x,y-.29+(j%4)*.155,zFace-.039,.025,{},false);
      }
    }
    box(G.estrutura,asfalto,19.8,.16,4.88,0,alturaRua+.08,-11.27,.04,{},false);
    for(const [z,d] of [[-8.52,.90],[-14.08,.75]]) {
      box(G.estrutura,concreto,19.8,.23,d,0,alturaRua+.115,z,.042,{},false);
      for(let i=-9;i<=9;i++) box(G.estrutura,calha,.021,.016,d-.04,i*1.02,5.836,z,.003,{},false);
    }
    for(let i=-6;i<=6;i++) box(G.chao,P.branco,.77,.015,.083,1.51*i,5.769,-11.33,.006,{},false);
    box(G.estrutura,calha,19.7,.05,.22,0,5.786,-9.05,.015,{},false);
    const bueiro=grp(G.objetos,'bueiro',-.52,5.77,-9.18);
    box(bueiro,P.petroleo,.77,.035,.52,0,.016,0,.035);
    for(let i=0;i<7;i++) box(bueiro,P.metal,.041,.029,.46,-.30+i*.100,.036,0,.009);
    tubo(G.objetos,concreto,[[-.52,5.65,-9.18],[-.52,5.26,-8.15],[-.52,3.5,-7.86],[-.52,1.12,-7.86]],.114,{},false);
    const visor={transparent:true,opacity:.38,depthWrite:false,roughness:.44};
    const cursos=[
      {y:3.92,z:-7.74,r:.27,casca:0x5993ad,fluxo:0x7bbde1,n:27,vel:.147},
      {y:2.56,z:-7.76,r:.35,casca:0x789583,fluxo:0xb6cb9c,n:24,vel:-.099},
      {y:1.11,z:-7.74,r:.46,casca:0x91a5a7,fluxo:0x88c7dd,n:28,vel:.126}
    ];
    const fluidos=cursos.map(({y,z,r,casca,fluxo,n,vel},i)=>{
      const q=grp(G.objetos,['agua','esgoto','galeria_chuva'][i],0,y,z);
      const meio=pronto(q,new T.CylinderGeometry(r,r,16.2,28,1,true,Math.PI/2,Math.PI),casca,{side:T.DoubleSide},false);
      meio.rotation.z=Math.PI/2;
      const cascaFrente=pronto(q,new T.CylinderGeometry(r,r,16.2,28,1,true),casca,visor,false);
      cascaFrente.rotation.z=Math.PI/2;
      for(const x of [-7.5,-5,-2.5,0,2.5,5,7.5]) {
        box(q,calha,.16,.31,.47,x,-r*.18,-.38,.036,{},false);
        const aro=pronto(q,new T.TorusGeometry(r,.039,7,20),i===2?concreto:P.metal,{},false);
        aro.position.x=x;aro.rotation.y=Math.PI/2;
      }
      const gotas=Array.from({length:n},(_,j)=>box(q,fluxo,.15+(j%3)*.029,.13,.132,0,-r*.36,r*.23,.04,
        {emissive:fluxo,emissiveIntensity:.32},false));
      return {gotas,r,vel};
    });
    const cabos=grp(G.objetos,'cabos',0,4.82,-7.94);
    for(const [dy,cor] of [[-.16,0x9d735c],[.02,P.cobre],[.19,P.amarelo]]) {
      tubo(cabos,cor,[[-8,dy,0],[-3,dy+.06,.04],[2.6,dy,.04],[8,dy+.04,0]],.055,{},false);
    }
    for(const x of [-6.70,-4.4,-2.2,.24,2.6,4.9,7.1]) box(cabos,P.metal,.16,.50,.17,x,0,.005,.03,{},false);
    for(const [x,cor,altura] of [[-6.54,0xc4ac95,3.10],[-3.15,0xd6c3a9,2.73],[2.55,0xafc2bc,3.62],[6.4,0xd2bca0,2.89]]) {
      const q=grp(G.fundo,'fachada',x,5.6,-15.05);
      box(q,cor,2.81,altura,1.8,0,altura/2,0);
      box(q,0x809c97,3.02,.16,1.96,0,altura+.07,0,.049);
      box(q,P.salvia,.56,.98,.055,-.78,.49,.918,.039);
      for(const y of [1.16,2.15]) for(const dx of [-.65,.63]) {
        box(q,P.metal,.71,.58,.063,dx,y,.92,.032);
        box(q,0xd4e5e4,.59,.46,.055,dx,y,.959,.018);
        box(q,P.metal,.039,.46,.069,dx,y,.982,.009);
      }
    }
    const poste=grp(G.objetos,'poste',1.35,5.82,-8.61);
    cil(poste,calha,.055,.077,2.43,0,1.215,0,14);
    tubo(poste,calha,[[0,2.38,0],[.11,2.54,.03],[.42,2.61,.04]],.049,{},false);
    const lamp=box(poste,P.branco,.41,.09,.20,.57,2.582,.04,.03,
      {emissive:P.branco,emissiveIntensity:.34},false);
    const carro=grp(G.movimento,'carro_distante',0,5.76,-11.8);
    box(carro,0xb9997a,1.63,.27,.66,0,.25,0,.09);
    box(carro,0xb8cacc,.78,.21,.60,-.14,.46,0,.071);
    for(const x of [-.54,.54]) for(const z of [-.32,.32]) {
      cil(carro,P.escuro,.13,.13,.071,x,.14,z,14).rotation.x=Math.PI/2;
    }
    const sinal=grp(G.objetos,'marcador_de_obra',-4.3,0,-5.2);
    const placa=box(sinal,P.amarelo,1.02,.60,.085,0,.84,0,.04);
    for(const x of [-.39,.39]) box(sinal,P.metal,.092,.55,.12,x,.275,0);
    for(let i=0;i<3;i++) box(sinal,0x9e885f,.10,.39,.032,-.25+i*.25,.82,.053,.012).rotation.z=-.47;
    for(const x of [-18,-11,10,17]) O.arvore(G.fundo,x,-25,1.20);

    const nuvens = [[-7.4,11.7,-32,.8], [1.2,13.1,-35,1.0], [7.1,11.4,-30,.8]].map(([x,y,z,s]) => {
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

      fluidos.forEach(({gotas,r,vel},j)=>gotas.forEach((m,i)=>{
        const u=((i/gotas.length+t*vel)%1+1)%1;
        m.position.set(-7.9+15.8*u,-r*.34+r*.18*Math.sin(t*.87+i*1.7),r*.29+r*.10*Math.cos(i*2.5+t*.9));
      }));
      carro.position.x=7.28*Math.sin(t*.24-.47);
      carro.rotation.y=Math.cos(t*.24-.47)>=0?0:Math.PI;
      lamp.material.emissiveIntensity=.34+.06*Math.sin(t*.53);

      nuvens.forEach(({n,x},i)=>{n.position.x=x+1.85*Math.sin(t*.14+i*1.4);});
      const voo=t*Math.PI/20;
      bando.position.set(6.7*Math.sin(voo+.05),11.4+.20*Math.sin(voo*2),-31+.9*Math.cos(voo));
      bando.rotation.y=1.1*Math.cos(voo);
      asas.forEach(([e,d],i)=>{const a=.39*Math.sin(t*5.4+i*.54);e.rotation.z=a;d.rotation.z=-a;});

    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.4, 0, -6.8], figurante_2: [4.7, 0, -6.8] }, atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
