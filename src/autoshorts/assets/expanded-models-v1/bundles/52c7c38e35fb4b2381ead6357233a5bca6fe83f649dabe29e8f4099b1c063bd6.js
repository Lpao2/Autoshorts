;(function(){if(Object.hasOwn(K,"MPM03039AutoclaveEnlatadosV1")||Object.hasOwn(window,"MPM03039AutoclaveEnlatadosV1"))throw Error("Expanded namespace occupied: "+"MPM03039AutoclaveEnlatadosV1");})();
/* Acervo 3D: MPM03039AutoclaveEnlatadosV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03039AutoclaveEnlatadosV1 && root.MPM03039AutoclaveEnlatadosV1 !== api) throw Error('namespace ocupado'); root.MPM03039AutoclaveEnlatadosV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "vaso", "porta", "cesto", "latas", "admissao", "dreno", "manometro", "termometro", "vapor"]);
  const efeitos = Object.freeze(["vapor"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'perda_pressao']);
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
    const u=ciclo(.14+tempo/6.3);
    const carga=clamp(u/.29)*clamp((1-u)/.20);
    const aquecer=clamp((u-.25)/.53)*clamp((1-u)/.17);
    const pressao=ativo ? aquecer*(falhou?.31:.94) : 0;
    return {ativo,falhou,tempo,u,carga,aquecer,pressao,temperatura:ativo?.18+.68*aquecer*(falhou?.66:1):.18};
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
    g.name = nome || 'MPM03039AutoclaveEnlatadosV1';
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

    base(4.34,2.23);
    const Y=1.70, Z=-.21, R=.87, E=.15, L=2.59;
    for(const x of [-.79,1.04]){
      caixa(p.base,petroleo,.28,.70,1.21,x,.49,Z);
      caixa(p.base,salvia,.39,.127,1.50,x,.72,Z);
      for(const z of [-.76,.37]) parafuso(p.base,x,.81,z,'y');
    }
    const casca=malha(p.vaso,new T.CylinderGeometry(R,R,L,36,1,true,Math.PI/2,Math.PI),
      salvia,E,Y,Z,{side:T.DoubleSide});
    casca.rotation.z=-Math.PI/2;
    const fundo=cilindro(p.vaso,metal,R,.141,E+L/2,Y,Z,'x',R,36);
    fundo.castShadow=true;
    for(const x of [E-L/2,E+L/2,-.44,.67]){
      anel(p.vaso,metal,R,.047,x,Y,Z,'x',Math.PI);
    }
    for(const y of [Y-R,Y+R]){
      barra(p.vaso,amarelo,.063,.064,[E-L/2,y,Z+.014],[E+L/2,y,Z+.014]);
      for(let i=0;i<7;i++) parafuso(p.vaso,E-L/2+.18+i*.348,y,Z+.056,'z',.028);
    }
    for(const z of [-.59,.06]) {
      caixa(p.vaso,metal,2.64,.077,.092,E,1.083,z);
      caixa(p.vaso,petroleo,2.61,.036,.065,E,1.034,z);
    }
    for(const x of [-.95,-.42,.13,.72,1.19]){
      caixa(p.vaso,metal,.074,.05,.79,x,1.04,-.25);
    }

    // Tampa articulada aberta à esquerda, com o anel de vedação visível.
    const porta=grupo(p.porta,-1.20,1.71,-.76);
    const dobradica=grupo(porta,0,0,0);
    cilindro(dobradica,petroleo,.087,.66,0,-.04,0);
    for(const y of [-.29,.29]) cilindro(dobradica,metal,.111,.103,0,y,0);
    const folha=grupo(porta);
    cilindro(folha,salvia,.761,.168,-.70,0,.13,'z',.761,36);
    cilindro(folha,metal,.660,.076,-.70,0,.242,'z',.66,36);
    anel(folha,amarelo,.733,.037,-.70,0,.24);
    anel(folha,escuro,.632,.023,-.70,0,.285);
    for(let i=0;i<10;i++){
      const a=i*TAU/10;
      cilindro(folha,metal,.036,.075,-.70+.708*Math.cos(a),.708*Math.sin(a),.280,'z',.036,6);
    }
    for(const y of [-.28,.28]) barra(folha,petroleo,.085,.108,[-.19,y,.067],[.031,y,.041]);
    const fecho=grupo(folha,-.96,0,.315);
    anel(fecho,cobre,.103,.022,0,0,0);
    caixa(fecho,metal,.047,.20,.032,0,0,0);

    const cesto=grupo(p.cesto), latas=grupo(p.latas);
    for(const y of [0,.36,.71]){
      caixa(cesto,salvia,1.42,.056,.79,0,y,-.02);
      caixa(cesto,amarelo,1.41,.035,.054,0,y,.388);
      for(let i=0;i<6;i++) caixa(cesto,metal,.044,.023,.75,-.57+i*.23,y+.031,-.01);
    }
    for(const x of [-.68,.68]){
      for(const z of [-.40,.37]){
        caixa(cesto,metal,.053,.75,.055,x,.36,z);
        cilindro(cesto,petroleo,.086,.068,x,-.062,z,'z',.086,12);
      }
      for(const y of [.15,.53]) caixa(cesto,salvia,.042,.047,.79,x,y,-.02);
    }
    for (let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++){
      const x=-.46+i*.46,z=-.22+j*.40,y=.165+k*.361;
      cilindro(latas,k?0xc2a77d:metal,.123,.239,x,y,z,'y',.123,18);
      for(const dy of [-.116,.116]) anel(latas,creme,.120,.014,x,y+dy,z,'y');
      caixa(latas,cobre,.062,.019,.028,x,y+.129,z);
    }

    const vaporIn=[[1.77,1.14,.21],[1.77,2.08,.20],[1.77,2.68,.04],[1.55,2.82,-.05],
      [.86,2.83,-.08],[.72,2.69,-.13],[.71,2.55,-.13]];
    tubo(p.admissao,cobre,.079,vaporIn,{},36);
    for(const y of [1.19,1.52,2.61]) anel(p.admissao,amarelo,.084,.021,1.77,y,.20,'y');
    const registro=grupo(p.admissao,1.77,2.02,.304);
    cilindro(registro,petroleo,.139,.12,0,0,0,'z');
    cilindro(registro,metal,.047,.19,0,0,.12,'z');
    anel(registro,amarelo,.135,.021,0,0,.222);
    caixa(registro,cobre,.252,.030,.034,0,0,.225);
    caixa(registro,cobre,.030,.252,.034,0,0,.225);
    tubo(p.admissao,metal,.046,[[-.91,2.40,-.45],[-.16,2.42,-.45],[.69,2.42,-.45],[.74,2.53,-.17]]);
    for(const x of [-.68,-.29,.12,.53]) cilindro(p.admissao,cobre,.050,.11,x,2.39,-.442,'y',.038,12);
    const condensado=[[.65,.86,-.23],[.65,.68,.24],[.84,.54,.40],[1.27,.54,.50],[1.60,.46,.50]];
    tubo(p.dreno,salvia,.076,condensado);
    cilindro(p.dreno,metal,.112,.15,1.21,.546,.50,'x');
    cilindro(p.dreno,cobre,.049,.22,1.21,.62,.50);
    caixa(p.dreno,amarelo,.25,.037,.061,1.21,.738,.50);
    anel(p.dreno,metal,.083,.021,1.60,.46,.50,'x');

    const pressao=medidor(p.manometro,-.53,2.94,.29,.228);
    barra(p.manometro,petroleo,.076,.083,[-.53,2.56,.19],[-.53,2.92,.25]);
    const temperatura=medidor(p.termometro,.62,2.99,.44,.223,brasa);
    barra(p.termometro,petroleo,.076,.083,[.63,2.58,.17],[.63,2.95,.44]);
    const bolinhas=pontos(p.vapor,31,0xc8e2e0);
    const caminhoVapor=curva(vaporIn.map(([x,y,z])=>[x,y,z+.076]));
    const jatos=pontos(p.vapor,31,creme,esfera,.14);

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
      const x=-.67+.78*e.carga;
      cesto.position.set(x,1.158,-.24);
      latas.position.set(x,1.158,-.24);
      folha.rotation.y=.85-.15*e.carga;
      fecho.rotation.z=-e.carga*2.5;
      registro.rotation.z=-e.aquecer*4.4;
      lerMedidor(pressao,e.pressao);
      lerMedidor(temperatura,e.temperatura);
      percorrer(bolinhas,caminhoVapor,e.tempo*.52,.034,e.ativo&&e.aquecer>.05);
      jatos.forEach((m,i)=>{
        const u=ciclo(e.tempo*.62+i*.137);
        const x= -1.0+((i*11)%31)/30*2.44, z=lerp(-.28,.49,u);
        const v=e.falhou&&i%3===0;
        mover(m,v?1.09+u*.83:x,v?.58+.14*u:2.40-.97*u,z,.032+.025*u,u*8,e.ativo&&e.aquecer>.09);
      });
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada_vapor", "saida_condensado"]);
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
;(function(){const a=window["MPM03039AutoclaveEnlatadosV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03039AutoclaveEnlatadosV1"]=a;})();
;(function(){if(typeof K["MPM03039AutoclaveEnlatadosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03039AutoclaveEnlatadosV1",true);
