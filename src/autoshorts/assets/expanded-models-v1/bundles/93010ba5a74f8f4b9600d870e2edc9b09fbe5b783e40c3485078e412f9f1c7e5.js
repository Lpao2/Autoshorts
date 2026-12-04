;(function(){if(Object.hasOwn(K,"MPM03038PasteurizadorPlacasV1")||Object.hasOwn(window,"MPM03038PasteurizadorPlacasV1"))throw Error("Expanded namespace occupied: "+"MPM03038PasteurizadorPlacasV1");})();
/* Acervo 3D: MPM03038PasteurizadorPlacasV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03038PasteurizadorPlacasV1 && root.MPM03038PasteurizadorPlacasV1 !== api) throw Error('namespace ocupado'); root.MPM03038PasteurizadorPlacasV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "alimentacao", "regenerador", "aquecedor", "retencao", "desvio", "retorno", "saida", "termometro", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'temperatura_baixa']);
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
    const temperatura=ativo ? (falhou ? .32 : .73+.13*Math.sin(tempo*1.45)) : .11;
    return {ativo,falhou,tempo,temperatura,giro:tempo*8.3};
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
    g.name = nome || 'MPM03038PasteurizadorPlacasV1';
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

    base(4.43,1.87);
    for(const x of [-1.74,-.48,.75,1.82]){
      caixa(p.base,petroleo,.16,.45,.22,x,.40,-.35);
      parafuso(p.base,x,.21,-.29,'y');
    }
    caixa(p.base,salvia,3.81,.12,.63,0,.61,-.25);

    const bomba=grupo(p.alimentacao,-1.57,1.25,.22);
    const rotor=motor(bomba,-.13,0,-.16,.206,.46,'x');
    cilindro(bomba,salvia,.246,.171,.11,0,.13,'z');
    anel(bomba,amarelo,.232,.021,.11,0,.224);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      parafuso(bomba,.11+.193*Math.cos(a),.193*Math.sin(a),.236,'z',.027);
    }
    tubo(p.alimentacao,metal,.070,[[-2.05,1.17,.47],[-1.72,1.17,.47],[-1.46,1.25,.46],[-1.24,1.47,.42]]);
    anel(p.alimentacao,azul,.083,.025,-2.02,1.17,.47,'x');
    caixa(p.alimentacao,petroleo,.31,.45,.26,-1.63,.88,.12);

    function pacote(q,x,n,cor){
      const placas=grupo(q,x,1.72,-.27);
      const largura=.113*(n-1);
      for(let i=0;i<n;i++){
        const u=-largura/2+i*.113;
        caixa(placas,i%2 ? metal : creme,.070,1.20,1.03,u,0,0,aco);
        caixa(placas,i%2 ? cor : salvia,.076,1.08,.059,u,0,.515);
        for (const yy of [-.46,.46]) caixa(placas,i%2?cor:salvia,.075,.059,.92,u,yy,.01);
      }
      for(const lado of [-1,1]){
        const u=lado*(largura/2+.083);
        caixa(placas,salvia,.108,1.37,1.14,u,0,0);
        for(const y of [-.51,.51]) for(const z of [-.47,.47]) cilindro(placas,metal,.045,.10,u+lado*.060,y,z,'x');
      }
      for(const y of [-.64,.64]){
        barra(placas,amarelo,.038,.046,[-largura/2-.13,y,.58],[largura/2+.13,y,.58]);
        barra(placas,petroleo,.045,.047,[-largura/2-.15,y,-.57],[largura/2+.15,y,-.57]);
      }
      for(const s of [-.34,.34]){
        cilindro(placas,metal,.071,.16,0,s,.55,'z');
        anel(placas,cor,.076,.020,0,s,.641);
      }
      for(let i=0;i<4;i++){
        barra(placas,cor,.026,.036,[-largura/2,-.31+i*.20,.578],[largura/2,-.24+i*.20,.578]);
      }
    }
    pacote(p.regenerador,-.67,8,azul);
    pacote(p.aquecedor,.55,7,cobre);

    const caminhoQuente=[
      [.55,2.06,.39],[.55,2.54,.25],[.76,2.72,.20],[1.50,2.72,.17],
      [1.68,2.88,.16],[1.49,3.05,.16],[-1.35,3.05,.10],[-1.58,3.20,.10],
      [-1.41,3.38,.12],[1.44,3.38,.12],[1.72,3.21,.19],[1.73,2.57,.23]
    ];
    tubo(p.retencao,metal,.073,caminhoQuente,{},52);
    for(const x of [-1.34,-.41,.49,1.39]) for(const y of [3.05,3.38]) anel(p.retencao,amarelo,.076,.020,x,y,.135,'x');
    for(const x of [-1.1,1.21]) {
      barra(p.retencao,petroleo,.077,.09,[x,2.28,-.49],[x,3.43,-.25]);
      for(const y of [3.05,3.38]) barra(p.retencao,salvia,.051,.055,[x,y,-.26],[x,y,.166]);
    }

    const v=grupo(p.desvio,1.72,2.30,.49);
    cilindro(v,salvia,.213,.150,0,0,0,'z');
    cilindro(v,creme,.167,.041,0,0,.091,'z',.166,24,vidro);
    anel(v,amarelo,.185,.024,0,0,.116);
    const seletor=grupo(v,0,0,.113);
    caixa(seletor,cobre,.058,.281,.052,0,0,0);
    cilindro(seletor,metal,.054,.056,0,0,.035,'z');
    for(const a of [-Math.PI/2,0,Math.PI/2]){
      const b=grupo(v);
      b.rotation.z=a;
      cilindro(b,metal,.076,.18,0,.229,0);
      anel(b,salvia,.079,.022,0,.315,0,'y');
    }
    const saida=[[1.76,2.25,.50],[1.89,2.18,.50],[2.02,2.05,.51],[2.02,1.83,.51],[2.15,1.76,.52]];
    tubo(p.saida,metal,.067,saida);
    anel(p.saida,salvia,.082,.022,2.14,1.77,.52,'x');
    const volta=[[1.72,2.00,.50],[1.73,1.46,.52],[1.60,.83,.53],[1.23,.74,.52],[-1.24,.74,.51],[-1.54,.94,.49]];
    tubo(p.retorno,salvia,.059,volta,vidro);
    for(const x of [-.97,-.30,.44,1.12]) anel(p.retorno,cobre,.067,.016,x,.744,.513,'x');

    const agulha=medidor(p.termometro,1.31,2.57,.61,.225);
    barra(p.termometro,petroleo,.078,.090,[1.47,2.25,.59],[1.29,2.55,.59]);
    const frio=curva([[-2.03,1.17,.52],[-1.46,1.25,.55],[-1.09,1.41,.38],[-.91,1.58,.357],
      [-.68,1.72,.365],[-.49,1.88,.35],[-.37,2.03,.36],[.21,2.04,.38]]);
    const contrafluxo=curva([[.11,2.04,.447],[-.37,2.03,.442],[-.49,1.89,.444],[-.68,1.71,.447],[-.89,1.53,.444],[-1.15,1.41,.442]]);
    const aquecer=curva([[.22,1.40,.371],[.41,1.60,.378],[.55,1.72,.38],[.73,1.90,.38],[.86,2.06,.38]]);
    const quente=curva(caminhoQuente.map(([x,y,z])=>[x,y,z+.072]));
    const liberado=curva(saida.map(([x,y,z])=>[x,y,z+.067]));
    const reciclo=curva(volta.map(([x,y,z])=>[x,y,z+.063]));
    const azuladas=pontos(p.fluxo,15,azul);
    const recuperacao=pontos(p.fluxo,12,laranja);
    const calorPlacas=pontos(p.fluxo,8,amarelo);
    const retidas=pontos(p.fluxo,28,laranja);
    const produto=pontos(p.fluxo,15,creme);
    const reduzidas=pontos(p.fluxo,20,amarelo);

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
      rotor.rotation.y=e.giro;
      seletor.rotation.z=e.falhou?0:-Math.PI/2;
      lerMedidor(agulha,e.temperatura);
      percorrer(azuladas,frio,e.tempo*.39,.033,e.ativo);
      percorrer(recuperacao,contrafluxo,e.tempo*.43,.033,e.ativo&&!e.falhou);
      percorrer(calorPlacas,aquecer,e.tempo*.46,.035,e.ativo);
      percorrer(retidas,quente,e.tempo*.17,.036,e.ativo);
      percorrer(produto,liberado,e.tempo*.52,.030,e.ativo&&!e.falhou);
      percorrer(reduzidas,reciclo,e.tempo*.32,.033,e.ativo&&e.falhou);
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
;(function(){const a=window["MPM03038PasteurizadorPlacasV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03038PasteurizadorPlacasV1"]=a;})();
;(function(){if(typeof K["MPM03038PasteurizadorPlacasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03038PasteurizadorPlacasV1",true);
