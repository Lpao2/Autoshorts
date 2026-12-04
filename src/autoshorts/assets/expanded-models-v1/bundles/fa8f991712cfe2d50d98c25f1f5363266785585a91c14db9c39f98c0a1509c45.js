;(function(){if(Object.hasOwn(K,"MPM03043MoinhoTrigoRolosV1")||Object.hasOwn(window,"MPM03043MoinhoTrigoRolosV1"))throw Error("Expanded namespace occupied: "+"MPM03043MoinhoTrigoRolosV1");})();
/* Acervo 3D: MPM03043MoinhoTrigoRolosV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03043MoinhoTrigoRolosV1 && root.MPM03043MoinhoTrigoRolosV1 !== api) throw Error('namespace ocupado'); root.MPM03043MoinhoTrigoRolosV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "moega", "quebra", "reducao", "transferencia", "transmissao", "peneira", "saida_farinha", "saida_farelo", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'tela_obstruida']);
  const TAU = 2 * Math.PI;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const numero = (n, padrao, min, max) => Number.isFinite(n) ? clamp(n, min, max) : padrao;
  const ciclo = x => x - Math.floor(x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae,
    cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a, brasa: 0xc47943,
    azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  });
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, laranja, brasa, azul, agua, branco, vermelho } = C;

  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: numero(c.comando, defaults.comando, 0, 1),
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const tempo = ativo ? t * c.comando : 0;
    const giro=tempo*5.25, batida=tempo*16.5;
    const carga=ativo?(falhou?.94:.50+.14*Math.sin(tempo*2.2)):0;
    return {ativo,falhou,tempo,giro,batida,carga};
  }

  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), dl = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(clamp(a.x, -w / 2 + b, w / 2 - b), clamp(a.y, -h / 2 + b, h / 2 - b), clamp(a.z, -d / 2 + b, d / 2 - b));
      dl.subVectors(a, q);
      if (dl.lengthSq() > 1e-12) {
        dl.normalize();
        a.copy(q).addScaledVector(dl, b);
        n.setXYZ(i, dl.x, dl.y, dl.z);
      }
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true;
    n.needsUpdate = true;
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03043MoinhoTrigoRolosV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }
    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const mats = new Map(), geos = new Set();
    const aco = Object.freeze({ roughness: .46, metalness: .28 });
    const vidro = Object.freeze({ transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide });
    function malha(q, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent;
      m.receiveShadow = true;
      q.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op) {
      return malha(q, bloco(T, w, h, d), cor, x, y, z, op);
    }
    function cilindro(q, cor, r, h, x, y, z, eixo = 'y', rBase = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, rBase, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, tubo, x, y, z, eixo = 'z', arco = TAU) {
      const m = malha(q, new T.TorusGeometry(r, tubo, 6, 30, arco), cor, x, y, z, aco);
      if (eixo === 'y') m.rotation.x = -Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    const vetor = a => new T.Vector3(...a);
    function barra(q, cor, w, d, a, b) {
      const meio = vetor(a).lerp(vetor(b), .5);
      const direcao = vetor(b).sub(vetor(a));
      const m = caixa(q, cor, w, direcao.length(), d, ...meio.toArray());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direcao.normalize());
      return m;
    }
    function perfil(q, cor, pontos, z, d, op = {}, chanfro = .014) {
      const forma = new T.Shape();
      pontos.forEach(([x, y], i) => i ? forma.lineTo(x, y) : forma.moveTo(x, y));
      forma.closePath();
      return malha(q, new T.ExtrudeGeometry(forma, {
        depth: d, bevelEnabled: chanfro > 0, bevelThickness: chanfro, bevelSize: chanfro,
        bevelSegments: 1, curveSegments: 1,
      }), cor, 0, 0, z, op);
    }
    const curva = pontos => new T.CatmullRomCurve3(pontos.map(vetor));
    function tubo(q, cor, r, pontos, op = {}, segmentos = 26) {
      return malha(q, new T.TubeGeometry(curva(pontos), segmentos, r, 8, false), cor, 0, 0, 0, op);
    }
    const parafuso = (q, x, y, z, eixo = 'z', r = .043) => cilindro(q, metal, r, .039, x, y, z, eixo, r, 6);
    function base(w, d) {
      for (const z of [-d / 2 + .12, d / 2 - .12]) {
        caixa(p.base, petroleo, w, .15, .24, 0, .075, z);
        caixa(p.base, salvia, w - .12, .041, .21, 0, .165, z);
        for (const x of [-w / 2 + .17, w / 2 - .17]) parafuso(p.base, x, .202, z, 'y');
      }
      for (const x of [-w / 2 + .31, w / 2 - .31]) caixa(p.base, petroleo, .23, .15, d - .18, x, .084, 0);
    }
    function motor(q, x, y, z, r = .28, l = .51, eixo = 'x') {
      const m = grupo(q, x, y, z);
      cilindro(m, salvia, r, l, 0, 0, 0);
      for (let i = 0; i < 6; i++) anel(m, petroleo, r, .020, 0, l * (i / 6 - .4), 0, 'y');
      cilindro(m, metal, r * .88, .075, 0, -l / 2, 0);
      caixa(m, creme, r * 1.28, l * .40, .13, 0, -.03, r);
      for (const dx of [-.09, .09]) parafuso(m, dx, -.03, r + .079);
      const giro = grupo(m);
      cilindro(giro, metal, r * .41, .17, 0, l / 2 + .045, 0);
      caixa(giro, amarelo, .041, .07, r * .62, 0, l / 2 + .105, 0);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return giro;
    }
    function medidor(q, x, y, z, r = .23, cor = vermelho) {
      const m = grupo(q, x, y, z);
      cilindro(m, petroleo, r, .10, 0, 0, 0, 'z');
      cilindro(m, creme, r * .88, .025, 0, 0, .058, 'z', r * .88, 32);
      anel(m, amarelo, r * .93, .014, 0, 0, .076);
      for (let i = 0; i < 8; i++) {
        const marca = grupo(m, 0, 0, .080);
        marca.rotation.z = 2.12 - i * .605;
        caixa(marca, i >= 6 ? brasa : escuro, .018, r * .18, .016, 0, r * .72, 0);
      }
      const agulha = grupo(m, 0, 0, .101);
      caixa(agulha, cor, .021, r * .74, .018, 0, r * .28, 0);
      cilindro(m, metal, r * .14, .027, 0, 0, .122, 'z');
      return agulha;
    }
    const lerMedidor = (agulha, nivel) => { agulha.rotation.z = 2.12 - 4.24 * clamp(nivel); };
    const esfera = new T.SphereGeometry(1, 8, 6);
    const lasca = new T.IcosahedronGeometry(1, 0);
    function pontos(q, n, cor, geo = esfera, brilho = .24) {
      return Array.from({ length: n }, () => malha(q, geo, cor, 0, 0, 0, brilho ? { emissive: cor, emissiveIntensity: brilho } : {}));
    }
    function mover(m, x, y, z, raio, rotacao, visivel, altura = 1, largura = 1) {
      m.position.set(x, y, z);
      m.rotation.set(rotacao * .7, rotacao * .45, rotacao);
      m.scale.set(raio * largura, raio * altura, raio);
      m.visible = visivel;
    }
    function percorrer(lista, caminho, fase, raio, ativo) {
      const v = new T.Vector3();
      lista.forEach((m, i) => {
        const u = ciclo(fase + i / lista.length);
        caminho.getPointAt(u, v);
        mover(m, v.x, v.y, v.z, raio, u * TAU, ativo);
      });
    }

    base(4.52,2.26);
    for(const x of [-1.64,-.55,.75,1.64]){
      caixa(p.base,petroleo,.184,2.03,.246,x,1.176,-.54);
      caixa(p.base,metal,.37,.065,.40,x,.204,-.56);
      parafuso(p.base,x,.251,-.41,'y');
    }
    caixa(p.base,salvia,3.63,.138,.30,0,1.44,-.55);
    caixa(p.base,petroleo,3.62,.137,.33,0,2.15,-.56);
    for(const x of [-1.62,.74]){
      barra(p.base,salvia,.104,.149,[x,.37,-.54],[x+.65,1.53,-.56]);
    }

    perfil(p.moega,salvia,[[-1.65,3.18],[-.35,3.18],[-.75,2.57],[-1.23,2.57]],-.67,.128);
    perfil(p.moega,petroleo,[[-1.65,3.18],[-1.54,3.18],[-1.13,2.57],[-1.25,2.57]],-.55,1.03);
    perfil(p.moega,salvia,[[-.35,3.18],[-.47,3.18],[-.85,2.57],[-.74,2.57]],-.55,1.03);
    for(const [x,b] of [[-1.65,-1.25],[-.35,-.74]]){
      barra(p.moega,amarelo,.060,.071,[x,3.18,.50],[b,2.57,.50]);
      barra(p.moega,amarelo,.068,.068,[x,3.18,-.66],[x,3.18,.50]);
    }
    p.moega.position.y=.29;
    const dosador=grupo(p.moega,-.99,2.54,.03);
    cilindro(dosador,cobre,.116,.95,0,0,0,'z');
    for (let i=0;i<6;i++) {
      const q=grupo(dosador);
      q.rotation.z=i*TAU/6;
      caixa(q,metal,.039,.044,.87,0,.106,0);
    }
    for(const z of [-.48,.49]) anel(p.moega,metal,.126,.022,-.99,2.54,z);

    function rolos(grupoR,x,y,r,estriado) {
      const moldura=grupo(grupoR,x,y,0);
      const z=-.29;
      caixa(moldura,salvia,r*4+.22,.59,.123,0,0,z-.35);
      for(const lado of [-1,1]){
        const dx=lado*(2*r+.083);
        caixa(moldura,petroleo,.136,.62,.91,dx,0,-.07);
        barra(moldura,amarelo,.052,.066,[dx,-.29,.48],[dx,.29,.48]);
        for(const yy of [-.232,.232]) parafuso(moldura,dx,yy,.523,'z',.032);
      }
      return [-1,1].map(lado=>{
        const rx=lado*(r+.028);
        const q=grupo(moldura,rx,0,.02);
        cilindro(q,estriado?cobre:metal,r,.92,0,0,0,'z',r,30);
        cilindro(q,petroleo,r*.77,.065,0,0,.471,'z');
        cilindro(q,metal,.096,.15,0,0,.515,'z');
        anel(q,amarelo,r*.72,.016,0,0,.514);
        caixa(q,laranja,.033,r*.55,.029,0,r*.37,.538);
        if(estriado){
          for(let j=0;j<12;j++){
            const a=grupo(q);
            a.rotation.z=j*TAU/12;
            caixa(a,metal,.033,.027,.86,0,r*.982,0);
          }
        } else {
          for(const z of [-.32,-.11,.11,.32]) anel(q,salvia,r*.986,.012,0,0,z);
        }
        return q;
      });
    }
    const quebra=rolos(p.quebra,-.99,2.47,.229,true);
    const reducao=rolos(p.reducao,.44,1.77,.218,false);

    perfil(p.transferencia,metal,[[-1.48,2.29],[-1.13,2.10],[.07,1.95],[.04,2.06],
      [-1.11,2.24],[-1.40,2.34]],-.62,.09);
    barra(p.transferencia,salvia,.10,.31,[-1.21,2.13,-.13],[.03,1.98,-.13]);
    barra(p.transferencia,amarelo,.055,.072,[-1.20,2.16,.39],[.028,2.02,.39]);
    for(const [x,y] of [[-1.23,2.17],[-.88,2.13],[-.43,2.08],[.03,2.02]]) parafuso(p.transferencia,x,y,.437,'z',.029);
    barra(p.transferencia,salvia,.090,.52,[.40,1.63,-.22],[.13,1.23,.28]);

    const rot=motor(p.transmissao,1.63,1.71,-.11,.272,.56,'z');
    caixa(p.transmissao,petroleo,.56,.14,.62,1.65,1.38,-.14);
    const polia=grupo(p.transmissao,1.63,1.71,.39);
    cilindro(polia,metal,.164,.084,0,0,0,'z');
    anel(polia,cobre,.158,.022,0,0,.052);
    caixa(polia,amarelo,.035,.241,.031,0,0,.069);
    for(const y of [1.59,1.86]) barra(p.transmissao,escuro,.033,.037,[.68,y,.49],[1.61,y,.46]);

    const tela=grupo(p.peneira);
    const S=-1.42,F=1.44;
    for(const z of [-.31,.73]){
      caixa(tela,petroleo,F-S,.163,.094,0,1.135,z);
      caixa(tela,amarelo,F-S,.041,.101,0,1.216,z);
      for(let i=0;i<8;i++) parafuso(tela,-1.27+i*.36,1.135,z+.057,'z',.030);
    }
    for(const x of [S,F]){
      caixa(tela,salvia,.099,.13,1.08,x,1.136,.21);
      barra(p.peneira,cobre,.095,.13,[x,.79,.59],[x,1.057,.62]);
    }
    for(let i=0;i<18;i++) barra(tela,metal,.023,.026,[lerp(S,F,i/17),1.174,-.28],[lerp(S,F,i/17),1.174,.71]);
    for(let j=0;j<8;j++) barra(tela,metal,.025,.023,[S,1.174,-.28+j*.139],[F,1.174,-.28+j*.139]);

    const farinha=grupo(p.saida_farinha,-.10,.80,.21);
    farinha.rotation.x=.24;
    caixa(farinha,creme,2.26,.103,.88,0,0,0);
    for(const x of [-1.12,1.12]) caixa(farinha,amarelo,.062,.181,.89,x,.050,0);
    const bica=grupo(p.saida_farinha,-.11,.57,.84);
    bica.rotation.x=.38;
    caixa(bica,metal,.59,.089,.75,0,0,0);
    for(const x of [-.29,.29]) caixa(bica,salvia,.051,.166,.75,x,.05,0);
    for(let i=0;i<5;i++) caixa(bica,metal,.53,.029,.025,0,.048,-.26+i*.139);

    const farelo=grupo(p.saida_farelo,1.72,1.07,.30);
    farelo.rotation.z=-.29;
    caixa(farelo,cobre,.75,.107,.72,0,0,0);
    for(const z of [-.355,.355]){
      caixa(farelo,petroleo,.75,.172,.058,0,.060,z);
      caixa(farelo,amarelo,.75,.033,.067,0,.15,z);
    }
    const agulha=medidor(p.indicador,1.45,2.72,.45,.246);
    barra(p.indicador,petroleo,.083,.092,[1.45,1.99,.28],[1.45,2.69,.407]);

    const trigo=pontos(p.fluxo,18,0xc9a56b,lasca,0);
    const semola=pontos(p.fluxo,17,0xd7b381,lasca,0);
    const farinhaFina=pontos(p.fluxo,18,0xf0dec0,lasca,0);
    const cascas=pontos(p.fluxo,17,0xa87750,lasca,0);
    const cai=curva([[-1.04,3.42,.21],[-1.00,3.03,.24],[-.99,2.76,.25],[-.99,2.48,.32],[-.99,2.14,.37]]);
    const inter=curva([[-1.11,2.18,.40],[-.71,2.13,.40],[-.16,2.08,.41],[.44,2.03,.39],[.44,1.77,.38],[.44,1.39,.42]]);
    const fino=curva([[.40,1.38,.47],[.30,1.16,.52],[.12,.86,.59],[-.08,.68,.80],[-.11,.47,1.20]]);
    const grosso=curva([[.40,1.43,.39],[.51,1.22,.43],[1.04,1.23,.43],[1.56,1.18,.43],[2.02,1.02,.43]]);

    const poses = [];
    g.traverse(o => {
      if (o.isMesh) poses.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, orientacao, tamanho] of poses) {
        m.position.copy(pos);
        m.quaternion.copy(orientacao);
        m.scale.copy(tamanho);
        m.visible = true;
      }
      dosador.rotation.z=e.giro*.81;
      quebra.forEach((q,i)=>{q.rotation.z=e.giro*(i?1:-.76);});
      reducao.forEach((q,i)=>{q.rotation.z=e.giro*(i?1.43:-1.11);});
      rot.rotation.y=e.giro*2.2;
      polia.rotation.z=e.giro*2.2;
      tela.position.x=e.ativo?.041*Math.sin(e.batida):0;
      lerMedidor(agulha,e.carga);
      percorrer(trigo,cai,e.tempo*.43,.065,e.ativo);
      percorrer(semola,inter,e.tempo*.36,.043,e.ativo);
      percorrer(farinhaFina,fino,e.tempo*.54,.036,e.ativo&&!e.falhou);
      percorrer(cascas,grosso,e.tempo*.37,.062,e.ativo);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "saida_farinha", "saida_farelo"]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const material of mats.values()) material.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03043MoinhoTrigoRolosV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03043MoinhoTrigoRolosV1"]=a;})();
;(function(){if(typeof K["MPM03043MoinhoTrigoRolosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03043MoinhoTrigoRolosV1",true);
