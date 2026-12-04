;(function(){if(Object.hasOwn(K,"MPM03050QuadroLuzV1")||Object.hasOwn(window,"MPM03050QuadroLuzV1"))throw Error("Expanded namespace occupied: "+"MPM03050QuadroLuzV1");})();
/* Acervo 3D: MPM03050QuadroLuzV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03050QuadroLuzV1 && root.MPM03050QuadroLuzV1 !== api) throw Error('namespace ocupado'); root.MPM03050QuadroLuzV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "caixa", "geral", "barramento", "disjuntores", "diferencial", "bornes", "circuitos", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "curto", "fuga"]);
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
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, brasa, azul, vermelho } = C;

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
    const fase=ciclo(.05+tempo/5.2);
    const curto=ativo && (c.falha==='curto' || (c.falha==='nenhuma' && fase>.51 && fase<.86));
    const fuga=ativo && c.falha==='fuga';
    const arco=ativo && c.falha==='nenhuma' && fase>.478 && fase<.514;
    return {ativo,falhou,tempo,curto,fuga,arco,fase,carga: !ativo||curto||fuga ? 0 : .45+.20*Math.sin(tempo*2.3)};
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
    g.name = nome || 'MPM03050QuadroLuzV1';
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

    const lasca = new T.IcosahedronGeometry(1, 0);

    base(4.00,1.62);
    const X=-.36, Z=.05;
    for(const x of [-1.23,.33]) {
      caixa(p.base,petroleo,.21,.55,.26,x,.40,-.39);
      caixa(p.base,metal,.36,.058,.39,x,.206,-.41);
      parafuso(p.base,x,.23,-.24,'y');
    }
    caixa(p.caixa,salvia,2.64,2.76,.13,X,1.95,-.54);
    for(const x of [X-1.32,X+1.32]){
      caixa(p.caixa,petroleo,.114,2.77,.65,x,1.95,-.284);
      barra(p.caixa,amarelo,.051,.068,[x,.575,.067],[x,3.323,.067]);
      for(const y of [.75,1.36,2.01,2.65,3.14]) parafuso(p.caixa,x,y,.109,'z',.035);
    }
    for(const y of [.586,3.32]){
      caixa(p.caixa,salvia,2.64,.12,.65,X,y,-.284);
      caixa(p.caixa,amarelo,2.60,.054,.065,X,y,.072);
      for(const x of [-1.43,-.99,.20,.72]) caixa(p.caixa,petroleo,.14,.056,.10,x,y,.012);
    }
    for(const y of [1.27,2.54]){
      caixa(p.caixa,metal,2.40,.086,.11,X,y,-.408);
      caixa(p.caixa,escuro,2.35,.026,.084,X,y+.053,-.362);
    }
    const traço=0x8aa99d;
    function modulo(q,x,y,w,h,cor){
      const m=grupo(q,x,y,Z);
      caixa(m,petroleo,w+.058,h+.057,.33,0,0,-.13);
      caixa(m,creme,w,h,.223,0,0,.017);
      for(const dy of [-h/2+.091,h/2-.091]){
        caixa(m,salvia,w-.045,.13,.075,0,dy,.145);
        for(const dx of [-.20*w,.20*w]) parafuso(m,dx,dy,.198,'z',.040);
      }
      caixa(m,escuro,w*.66,.241,.085,0,-.012,.147);
      const alavanca=grupo(m,0,-.012,.197);
      caixa(alavanca,cor,w*.48,.069,.126,0,0,.019);
      caixa(alavanca,metal,w*.45,.025,.051,0,.041,.063);
      caixa(m,traço,w*.68,.042,.027,0,h*.266,.147);
      return alavanca;
    }
    const geral=modulo(p.geral,-1.035,2.63,.70,.705,amarelo);
    const chaves=[-1.22,-.64,-.055].map((x,i)=>modulo(p.disjuntores,x,1.63,.465,.76,i===1?vermelho:petroleo));
    const dr=modulo(p.diferencial,.622,2.50,.555,.88,azul);
    const visor=caixa(p.diferencial,creme,.45,.25,.022,.624,2.205,.285,vidro);
    visor.castShadow=false;
    anel(p.diferencial,cobre,.086,.027,.624,2.205,.288);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      cilindro(p.diferencial,metal,.013,.053,.624+.089*Math.cos(a),2.205+.089*Math.sin(a),.30,'z',.013,7);
    }

    caixa(p.barramento,petroleo,1.76,.151,.10,-.62,2.11,.10);
    caixa(p.barramento,cobre,1.79,.065,.081,-.62,2.12,.17);
    for(const x of [-1.43,-1.21,-.94,-.65,-.36,-.069,.18]){
      caixa(p.barramento,amarelo,.066,.195,.039,x,2.08,.205);
      parafuso(p.barramento,x,2.147,.237,'z',.026);
    }
    for(const [y,cor] of [[.909,azul],[.737,0x78a470]]){
      caixa(p.bornes,petroleo,1.65,.142,.11,-.63,y,.059);
      for(let i=0;i<7;i++){
        const x=-1.30+i*.226;
        caixa(p.bornes,cor,.181,.086,.079,x,y,.143);
        parafuso(p.bornes,x,y,.197,'z',.025);
      }
    }
    const geralRota=[[-1.22,3.30,.12],[-1.18,3.04,.19],[-1.045,2.80,.24],[-1.045,2.42,.24],[-1.03,2.17,.250]];
    tubo(p.circuitos,cobre,.031,geralRota,{},22);
    const drRota=[[.64,2.92,.206],[.65,3.09,.125],[.17,3.095,.103],[-.40,2.97,.104],[-.57,2.83,.10]];
    tubo(p.circuitos,salvia,.033,drRota,{},23);
    const xSaida=1.42;
    const caminhos=[-1.22,-.64,-.055].map((x,i)=>{
      const y=1.46+i*.58;
      const retorno=[[x,2.11,.245],[x,1.64,.26],[x,1.26,.246],[x+.15,1.09,.233],
        [.69+i*.062,1.05+i*.065,.220],[.91+i*.055,y,.245],[xSaida,y,.350]];
      tubo(p.circuitos,[cobre,vermelho,salvia][i],.026,retorno,{},29);
      caixa(p.indicador,salvia,.41,.34,.20,xSaida,y,.228);
      for(const dx of [-.162,.162]) parafuso(p.indicador,xSaida+dx,y,.345,'z',.028);
      cilindro(p.indicador,petroleo,.099,.034,xSaida,y,.345,'z');
      return {y,path:curva(retorno.map(([x,b,z])=>[x,b,z+.036]))};
    });
    caixa(p.indicador,petroleo,.14,2.10,.178,1.42,1.25,-.045);
    const leds=caminhos.map(({y},i)=>cilindro(p.indicador,i===1?amarelo:0x94c797,.062,.031,xSaida,y,.372,'z',.062,16,
      {emissive:i===1?amarelo:0x94c797,emissiveIntensity:.62}));
    const agulha=medidor(p.indicador,xSaida,2.87,.34,.223);
    barra(p.indicador,salvia,.089,.096,[xSaida,2.32,.10],[xSaida,2.84,.30]);
    const energia=caminhos.map(()=>pontos(p.fluxo,13,amarelo,esfera,.45));
    const entrada=pontos(p.fluxo,10,amarelo);
    const trajeto=curva(geralRota.map(([x,y,z])=>[x,y,z+.059]));
    const faisca=pontos(p.fluxo,9,0xf0c995,lasca,.76);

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
      geral.rotation.x=e.ativo?-.38:.69;
      dr.rotation.x=e.fuga?.73:-.39;
      chaves.forEach((q,i)=>{q.rotation.x=e.curto&&i===1?.90:-.40;});
      leds.forEach((m,i)=>{m.visible=e.ativo&&!e.fuga&&!(e.curto&&i===1);});
      lerMedidor(agulha,e.arco?1:e.carga);
      percorrer(entrada,trajeto,e.tempo*.66,.028,e.ativo);
      energia.forEach((ls,i)=>percorrer(ls,caminhos[i].path,e.tempo*.48,.027,e.ativo&&!e.fuga&&!(e.curto&&i===1)));
      faisca.forEach((m,i)=>{
        const a=i*2.39996, u=clamp((e.fase-.478)/.036),r=.024+.21*u;
        mover(m,1.35+r*Math.cos(a),caminhos[1].y+r*Math.sin(a),.43+.12*u,.037*(1-.62*u),a,e.arco,.8,1.5);
      });
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "ramais"]);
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
;(function(){const a=window["MPM03050QuadroLuzV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03050QuadroLuzV1"]=a;})();
;(function(){if(typeof K["MPM03050QuadroLuzV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03050QuadroLuzV1",true);
