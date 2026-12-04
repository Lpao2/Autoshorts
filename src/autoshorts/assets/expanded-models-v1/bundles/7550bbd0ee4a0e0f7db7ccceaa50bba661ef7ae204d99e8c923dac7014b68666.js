;(function(){if(Object.hasOwn(K,"MPM03032PerfuratrizSondagemV1")||Object.hasOwn(window,"MPM03032PerfuratrizSondagemV1"))throw Error("Expanded namespace occupied: "+"MPM03032PerfuratrizSondagemV1");})();
/* Acervo 3D: MPM03032PerfuratrizSondagemV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03032PerfuratrizSondagemV1 && root.MPM03032PerfuratrizSondagemV1 !== api) throw Error('namespace ocupado'); root.MPM03032PerfuratrizSondagemV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "camadas", "mastro", "acionamento", "haste", "barrilete", "broca", "testemunho", "guincho", "indicador", "cavacos"]);
  const efeitos = Object.freeze(["cavacos"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'travamento']);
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
    const fase = falhou ? .43 : ciclo(.18 + tempo / 5);
    const avanco = fase < .68 ? fase / .68 : (1 - fase) / .32;
    const subida = clamp((fase - .23) / .67);
    return { ativo, falhou, tempo, avanco, subida, giro: falhou ? 1.2 : tempo * 6.3 };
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
    g.name = nome || 'MPM03032PerfuratrizSondagemV1';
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

    base(3.65, 1.84);
    const X = -.19, Z = .41;
    const cores = [0x93816c, 0xbfa487, 0x75867f, 0xaa8a70, 0x686d68];
    // O bloco de rocha foi serrado atrás do eixo do furo. Cada camada tem espessura e juntas próprias.
    cores.forEach((cor, i) => {
      const y = 1.06 - i * .167;
      const onda = i % 2 ? .063 : -.060;
      perfil(p.camadas, cor, [[-1.65,y],[-.91,y+onda],[-.19,y-.025],[.62,y+onda],[1.56,y-.023],
        [1.56,y-.19],[.62,y+onda-.17],[-.19,y-.19],[-.91,y+onda-.17],[-1.65,y-.17]], -.70, 1.01);
      for (let j = 0; j < 4; j++) {
        const x = -1.39 + j * .79 + (i % 2) * .12;
        const m = malha(p.camadas, lasca, cor, x, y - .10, .325);
        m.scale.set(.14 + .035 * j, .057, .034);
        m.rotation.z = j * 1.7 + i * .61;
      }
    });
    for (const x of [-1.4, 1.28]) {
      caixa(p.base, petroleo, .69, .16, .89, x, 1.095, -.13);
      caixa(p.base, metal, .23, .092, .36, x, 1.205, .07);
      for (const dx of [-.24,.24]) parafuso(p.base,x+dx,1.20,-.36,'y');
    }
    for (const x of [-1.2, -.79]) {
      caixa(p.mastro, petroleo, .14, 2.29, .24, x, 2.33, -.26);
      caixa(p.mastro, metal, .055, 2.15, .06, x, 2.38, -.09);
      for (let j = 0; j < 7; j++) parafuso(p.mastro,x,1.42+j*.30,-.047,'z',.029);
    }
    for(let j=0;j<6;j++){
      const y=1.28+j*.38;
      barra(p.mastro, j%2 ? salvia : petroleo, .066,.10,[-1.2,y,-.235],[-.79,y+.28,-.235]);
    }
    caixa(p.mastro, salvia, 1.30, .17, .24, -.70, 3.52, -.26);
    barra(p.mastro, petroleo, .09,.14,[-1.39,1.31,-.42],[-.92,2.69,-.35]);
    const tambor = grupo(p.guincho,-.72,3.30,.15);
    cilindro(tambor, escuro,.16,.26,0,0,0,'z');
    for (let i=0;i<6;i++) anel(tambor,metal,.161,.011,0,0,-.11+i*.044);
    for (const z of [-.145,.145]) cilindro(tambor,salvia,.20,.05,0,0,z,'z');
    caixa(tambor,amarelo,.05,.20,.04,.05,0,.179);
    const roldana = grupo(p.guincho,X,3.46,Z);
    anel(roldana,petroleo,.120,.029,0,0,0);
    cilindro(roldana,metal,.071,.11,0,0,0,'z');
    caixa(roldana,amarelo,.028,.12,.027,0,.046,.069);
    tubo(p.guincho,escuro,.016,[[-.72,3.43,.23],[-.41,3.57,.30],[X,3.57,Z]],{},12);
    const cabo = caixa(p.guincho,escuro,.028,1,.028,X+.104,2.93,Z);

    const cabeca = grupo(p.acionamento);
    caixa(cabeca,salvia,.97,.20,.38,-.56,.035,.12);
    for (const x of [-1.2,-.79]) {
      caixa(cabeca,petroleo,.22,.33,.30,x,0,-.07);
      parafuso(cabeca,x,.09,.096);
      parafuso(cabeca,x,-.09,.096);
    }
    const rotor = motor(cabeca,X,.04,Z,.24,.32,'y');
    cilindro(cabeca,cobre,.174,.12,X,-.16,Z);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      parafuso(cabeca,X+.155*Math.cos(a),-.23,Z+.155*Math.sin(a),'y',.025);
    }

    const haste = grupo(p.haste,X,0,Z);
    cilindro(haste,metal,.079,.48,0,0,0);
    for(const y of [-.19,.19]) {
      cilindro(haste,cobre,.121,.104,0,y,0);
      anel(haste,metal,.108,.014,0,y+.048,0,'y');
    }
    caixa(haste,amarelo,.022,.28,.02,0,0,.077);
    const barrilete=grupo(p.barrilete,X,0,Z);
    malha(barrilete,new T.CylinderGeometry(.249,.249,.49,30,1,true,Math.PI/2,Math.PI),salvia,0,0,0,{side:T.DoubleSide});
    for (const x of [-.247,.247]) caixa(barrilete,amarelo,.027,.506,.037,x,0,0);
    for (const y of [-.242,.242]) {
      anel(barrilete,metal,.237,.023,0,y,0,'y',Math.PI);
    }
    const nucleo=grupo(p.testemunho,X,0,Z+.04);
    cores.slice().reverse().forEach((cor,i)=>{
      cilindro(nucleo,cor,.119,.060,0,i*.059-.113,0,'y',.114,13,{});
      if (i%2) anel(nucleo,creme,.112,.007,0,i*.059-.092,0,'y');
    });
    const broca=grupo(p.broca,X,0,Z);
    anel(broca,cobre,.204,.034,0,.082,0,'y');
    anel(broca,escuro,.205,.033,0,.009,0,'y');
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      const segmento=grupo(broca,0,0,0);
      segmento.rotation.y=a;
      caixa(segmento,i%3 ? metal : amarelo,.078,.095,.091,0,-.025,.206);
    }

    caixa(p.indicador,petroleo,.105,.785,.135,1.16,1.59,.28);
    caixa(p.indicador,salvia,.43,.14,.39,1.16,1.20,.16);
    const agulha=medidor(p.indicador,1.16,2.11,.36,.245);
    caixa(p.indicador,creme,.17,.44,.032,1.17,1.65,.365,vidro);
    const marca=caixa(p.indicador,brasa,.132,.046,.036,1.17,1.81,.401);
    for(let i=0;i<6;i++) caixa(p.indicador,metal,.045,.018,.034,1.30,1.47+i*.073,.391);
    const cavacos=pontos(p.cavacos,14,0x9f8c77,lasca,0);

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
      const descida = -.34 * e.avanco;
      cabeca.position.set(0,2.13+descida,0);
      rotor.rotation.y = e.giro;
      haste.position.set(X,1.75+descida,Z);
      haste.rotation.y=e.giro;
      barrilete.position.set(X,1.29+descida,Z);
      broca.position.set(X,.95+descida,Z);
      broca.rotation.y=e.giro;
      nucleo.position.set(X,1.01+descida+.53*e.subida,Z+.055);
      tambor.rotation.z=-5.8*e.subida;
      roldana.rotation.z=-9*e.subida;
      const comprimento=3.45-(2.29+descida);
      cabo.position.y=3.45-comprimento/2;
      cabo.scale.y=comprimento;
      marca.position.y=1.82-.33*e.avanco;
      lerMedidor(agulha,e.avanco);
      cavacos.forEach((m,i)=>{
        const u=ciclo(e.tempo*1.1+i/14), a=i*2.4;
        const r=.21+u*.20;
        mover(m,X+r*Math.cos(a),.95+descida+.22*Math.sin(Math.PI*u),Z+r*Math.sin(a),.025+.010*(i%3),u*6,e.ativo&&!e.falhou&&e.avanco>.24);
      });
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "saida"]);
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
;(function(){const a=window["MPM03032PerfuratrizSondagemV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03032PerfuratrizSondagemV1"]=a;})();
;(function(){if(typeof K["MPM03032PerfuratrizSondagemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03032PerfuratrizSondagemV1",true);
