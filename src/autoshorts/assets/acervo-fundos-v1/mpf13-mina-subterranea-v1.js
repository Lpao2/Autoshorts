(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPF13MinaSubterraneaV1 && root.MPF13MinaSubterraneaV1 !== api) throw Error('namespace ocupado'); root.MPF13MinaSubterraneaV1 = api; }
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
    const O = oficina(T, 'MPF13MinaSubterraneaV1', op);
    const { grupos: G, box, cil, grp, pronto } = O;

    const fase = (t, duracao) => ((t % duracao) + duracao) % duracao / duracao;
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

    const corPiso=0x8d7a61,corJunta=0x887560, rocha=[0xb4aa97,0xc3a588,0xa9a39d,0xb8b0a4];
    const madeira=0xa4866a, escora=0xb79a7b, ferro=0x80938d;

    O.chao(corPiso, 100, 100);
    O.anelPalco();
    for (let i=-8;i<=8;i++) {
      box(G.chao,corJunta,.022,.008,22,i*1.34,.005,-2,.003,{},false);
      box(G.chao,corJunta,23,.008,.022,0,.005,i*1.34-3,.003,{},false);
    }

    const faixa=[0,1.10,2.53,3.80,5.04,6.28,7.38];
    for(let i=0;i<6;i++){
      const a=faixa[i],b=faixa[i+1],y=(a+b)/2;
      if(i<3) {
        for(const x of [-6.91,6.91]) box(G.estrutura,rocha[i%4],8.64,b-a,7.9,x,y,-12.16,.081,{},false);
      } else {
        box(G.estrutura,rocha[i%4],22.46,b-a,7.9,0,y,-12.16,.092,{},false);
      }
      for (let j=0;j<15;j++){
        const x=-10.82+j*1.56;
        if(i<3 && Math.abs(x)<3.29) continue;
        box(G.estrutura,rocha[(i+1)%4],.68+.11*(j%4),.045+(j%3)*.043,.078,
          x,y+.24*Math.sin(j*1.7+i*2),-8.17,.027,{},false).rotation.z=.05*Math.sin(j*2);
      }
    }
    box(G.estrutura,0xafa491,5.13,.10,17.25,0,.055,-16.2,.031,{},false);
    for(const x of [-2.54,2.54]) box(G.estrutura,rocha[3],.22,3.85,17.1,x,1.94,-16.50,.041,{},false);
    const forro=pronto(G.estrutura,new T.PlaneGeometry(5.18,17.2).rotateX(Math.PI/2),0xa6a091,{side:T.FrontSide},false);
    forro.position.set(0,3.76,-16.1);
    box(G.fundo,0x9f9888,5,3.68,.26,0,1.88,-24.42,.052,{},false);
    const lanternas=[];
    for(let i=0;i<6;i++){
      const z=-8.18-i*2.52;
      for(const x of [-2.22,2.22]){
        const esc=box(G.objetos,madeira,.24,3.43,.27,x,1.738,z,.04);
        esc.rotation.z=-Math.sign(x)*.052;
      }
      box(G.objetos,escora,4.75,.24,.32,0,3.47,z,.044);
      haste(G.objetos,madeira,[-2.16,2.70,z],[-1.47,3.39,z],.10);
      haste(G.objetos,madeira,[2.16,2.70,z],[1.47,3.39,z],.10);
      const pendente=grp(G.luzes,'lanterna',i%2===0?-1.30:1.30,3.31,z+.02);
      box(pendente,P.metal,.029,.44,.039,0,-.20,0,.008,{},false);
      box(pendente,0xe8cc90,.22,.24,.22,0,-.50,0,.049,{emissive:0xe8cc90,emissiveIntensity:.58},false);
      for(const y of [-.36,-.64]) box(pendente,ferro,.256,.067,.254,0,y,0,.024);
      lanternas.push(pendente);
    }
    for(let i=0;i<23;i++) box(G.objetos,madeira,1.71,.075,.205,0,.133,-6.30-i*.69,.029);
    for(const x of [-.51,.51]){
      box(G.objetos,ferro,.082,.077,16.15,x,.20,-14.16,.021);
      box(G.objetos,P.metal,.13,.058,16.15,x,.235,-14.16,.017);
    }
    const carrinho=grp(G.movimento,'vagonete',0,0,-11.3);
    box(carrinho,P.petroleo,1.14,.12,1.32,0,.47,0,.06);
    for(const x of [-.57,.57]) {
      box(carrinho,ferro,.14,.52,1.29,x,.74,0,.046).rotation.z=-Math.sign(x)*.24;
      box(carrinho,P.metal,.13,.081,1.31,x*1.12,1.01,0,.023);
    }
    for(const z of [-.62,.62]) box(carrinho,0x8fa398,1.14,.50,.116,0,.76,z,.069).rotation.x=Math.sign(z)*.16;
    const rodas=[];
    for(const x of [-.51,.51]) for(const z of [-.45,.45]) {
      const r=grp(carrinho,'roda',x,.372,z);
      cil(r,P.petroleo,.114,.114,.10,0,0,0,14).rotation.z=Math.PI/2;
      box(r,0xc2baaa,.017,.15,.037,Math.sign(x)*.058,0,0,.008);
      rodas.push(r);
    }
    for(let i=0;i<9;i++) box(carrinho,rocha[i%4],.265,.19,.28,-.42+(i%3)*.39,.97,-.38+Math.floor(i/3)*.35,.073);
    const caixa=grp(G.objetos,'caixa',-3.92,0,-5.73);
    box(caixa,madeira,.76,.62,.66,0,.31,0,.069);
    for(const x of [-.30,.30]) box(caixa,escora,.086,.63,.029,x,.32,.338,.020);
    const cabrestante=grp(G.movimento,'cabrestante',2.02,.86,-7.87);
    aro(cabrestante,P.cobre,.26,.044,0,0,0);
    for(let i=0;i<4;i++) box(cabrestante,P.metal,.047,.47,.054,0,0,0,.013).rotation.z=i*Math.PI/4;
    box(G.objetos,escora,.37,.85,.63,2.02,.425,-8.05,.063);
    const gotas=Array.from({length:9},(_,i)=>box(G.movimento,0x93b9bf,.048,.11,.048,0,1,0,.012,{},false));
    const calor=new T.PointLight(0xf0ca98,14,13,1.3);
    calor.position.set(-.4,2.85,-12.1);G.luzes.add(calor);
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

    // retrabalho-v2: mina fechada, sem céu. Câmara de rocha com teto visível só por dentro, terra cortada por
    // cima (como maquete), arco de pedras na boca da galeria e veios de minério brilhando de leve.
    const animaMina=[];
    const junta=(pecas)=>{const pos=[],nor=[];for(const [w,h,d,x,y,z,rz=0] of pecas){const g=new T.BoxGeometry(w,h,d).toNonIndexed();
      if(rz)g.rotateZ(rz);g.translate(x,y,z);const a=g.attributes.position.array,n=g.attributes.normal.array;
      for(let i=0;i<a.length;i++){pos.push(a[i]);nor.push(n[i]);}g.dispose();}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.computeBoundingSphere();return geo;};
    const tons=[0x9a8a74,0xad957a,0x857868], escuro=0x6d6254;
    // Paredes laterais de rocha em blocos irregulares (uma malha por tom e lado).
    for(const s of [-1,1]){
      const porTom=[[],[],[]];
      for(let r=0;r<8;r++) for(let k=0;k<8;k++){
        const w=1.1+((r*5+k*3)%4)*.22, h=.85+((r+k)%3)*.12, z=-8.0+k*1.42+((r%2)*.6);
        if(z>2.6) continue;
        porTom[(r+k)%3].push([.55+((r*3+k)%3)*.12,h,w,s*(10.9-((r+k*2)%3)*.1),.56+r*.92,z]);
      }
      porTom.forEach((pc,i)=>pronto(G.estrutura,junta(pc),tons[i],{},false));
    }
    // Teto de rocha (visível só de dentro) com blocos pendurados.
    const teto=pronto(G.estrutura,new T.PlaneGeometry(22,11).rotateX(Math.PI/2),escuro,{side:T.FrontSide,emissive:escuro,emissiveIntensity:.35},false);
    teto.position.set(0,7.36,-2.7);
    const pend=[];
    for(let i=0;i<22;i++){const x=-10+((i*37)%21),z=-7.6+((i*13)%10),w=.6+((i*7)%5)*.18;pend.push([w,.35+((i*3)%4)*.12,w*.8,x,7.2-((i*5)%3)*.08,z]);}
    pronto(G.estrutura,junta(pend),tons[2],{},false);
    // Terra cortada por cima da câmara: camadas na face da frente e grama no topo.
    box(G.estrutura,0x7a6650,22.8,5.0,19,0,9.9,-6.7,.05,{},false);
    const camadas=[[7.4,8.4,0x6f5f4c],[8.4,9.6,0xa08467],[9.6,10.7,0x8e7a63],[10.7,11.8,0xb29a78],[11.8,12.4,0x6b5640]];
    for(const [a,b,cor] of camadas) box(G.estrutura,cor,22.9,b-a,.12,0,(a+b)/2,2.86,.02,{},false);
    box(G.estrutura,0x7fa36a,22.9,.22,19.1,0,12.51,-6.7,.04,{},false);
    const topo=grp(G.fundo,'topo_gramado',0,12.62,0);
    for(const [x,z,s] of [[-7,-3,1.1],[5.5,-9,1.3],[9,0,.9]]) O.arvore(topo,x,z,s);
    // Arco de pedras na boca da galeria (aduelas) e os cantos preenchidos.
    const aduelas=[];
    for(let k=0;k<=10;k++){const a=k*Math.PI/10;aduelas.push([.8,.55,.5,2.3*Math.cos(a),1.5+2.3*Math.sin(a),-8.05,a+Math.PI/2]);}
    for(const s of [-1,1]) aduelas.push([.9,1.6,.5,s*2.15,3.05,-8.08],[.8,.8,.5,s*1.45,3.5,-8.08],[.5,1.5,.5,s*2.45,.75,-8.08]);
    pronto(G.estrutura,junta(aduelas),0xa18a70,{},false);
    // Veios de minério que brilham devagar.
    const veios=[];
    for(let i=0;i<26;i++){const x=-10+((i*41)%20),y=.6+((i*17)%13)*.5;if(Math.abs(x)<3.2&&y<4.2)continue;
      veios.push([.32+((i*3)%4)*.1,.07,.04,x,y,-8.16,((i*7)%5-2)*.2]);}
    const brilhos=[pronto(G.estrutura,junta(veios),0xe3c07e,{emissive:0xe3c07e,emissiveIntensity:.5},false)];
    for(const s of [-1,1]){const lado=[];
      for(let i=0;i<10;i++) lado.push([.05,.07,.3+((i*3)%3)*.12,s*10.58,.9+i*.6,-6+((i*5)%8)]);
      brilhos.push(pronto(G.estrutura,junta(lado),0xe3c07e,{emissive:0xe3c07e,emissiveIntensity:.5},false));}
    animaMina.push(t=>{brilhos[0].material.emissiveIntensity=.45+.25*Math.sin(t*.9);});
    // Sem céu: nada de nuvem nem passarinho.
    G.fundo.children.filter(n=>n.name==='nuvem').forEach(n=>{n.visible=false;});
    G.movimento.children.filter(n=>n.name==='aves').forEach(n=>{n.visible=false;});

    function atualizar(t) {
      animaMina.forEach(f=>f(t));

      lanternas.forEach((q,i)=>{q.rotation.z=.068*Math.sin(t*.77+i*.61);q.rotation.x=.051*Math.sin(t*.93+i*.60);});
      carrinho.position.z=-11.38+.93*Math.sin(t*.60+.39);
      rodas.forEach(r=>{r.rotation.x=.93/.114*Math.sin(t*.60+.39);});
      cabrestante.rotation.z=.85*Math.sin(t*.60+.39);
      gotas.forEach((m,i)=>{const u=fase(t+i*.31,2.95);m.visible=u<.77;m.position.set((i%3)*.053-1.90,3.2-2.94*u,-12.7-((i*3)%4)*.23);});
      calor.intensity=14+.58*Math.sin(t*.67);
      nuvens.forEach(({n,x},i)=>{n.position.x=x+1.85*Math.sin(t*.14+i*1.4);});
      const voo=t*Math.PI/20;
      bando.position.set(6.7*Math.sin(voo+.05),10.1+.20*Math.sin(voo*2),-31+.9*Math.cos(voo));
      bando.rotation.y=1.1*Math.cos(voo);
      asas.forEach(([e,d],i)=>{const a=.39*Math.sin(t*5.4+i*.54);e.rotation.z=a;d.rotation.z=-a;});

    }
    atualizar(0);
    return { g: O.g, grupo: O.g, partes: G, palco: { centro: [0, 0, 0], raio: 3 },
      ancoras: { // âncoras fora do plano: o figurante aparece inteiro no aberto (nunca cortado na borda)
        figurante_1: [-4.6, 0, -7.7], figurante_2: [4.7, 0, -7.7] }, atualizar, descartar: O.descartar };
  }
  return Object.freeze({ partes, criar });
});
