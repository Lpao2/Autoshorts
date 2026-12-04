;(function(){if(Object.hasOwn(K,"MPM03035CelulaFlotacaoV1")||Object.hasOwn(window,"MPM03035CelulaFlotacaoV1"))throw Error("Expanded namespace occupied: "+"MPM03035CelulaFlotacaoV1");})();
/* Acervo 3D: MPM03035CelulaFlotacaoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03035CelulaFlotacaoV1 && root.MPM03035CelulaFlotacaoV1 !== api) throw Error('namespace ocupado'); root.MPM03035CelulaFlotacaoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "tanque", "alimentacao", "acionamento", "rotor", "estator", "raspador", "concentrado", "rejeito", "indicador", "agua", "bolhas"]);
  const efeitos = Object.freeze(["agua", "bolhas"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'ar_interrompido']);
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
    const aeracao = ativo && !falhou ? .67 + .15 * Math.sin(tempo * 2.6) : 0;
    return { ativo, falhou, tempo, aeracao, giro: tempo * 6.7, raspagem: tempo * 2.15 };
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
    g.name = nome || 'MPM03035CelulaFlotacaoV1';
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

    base(4.19,2.19);
    const L=1.34, R=1.22, Y=.66, topo=2.05, Z=.60;
    for(const x of [-1.20,1.06]) for(const z of [-.80,.38]){
      caixa(p.base,petroleo,.21,.49,.25,x,.40,z);
      caixa(p.base,metal,.35,.065,.34,x,.203,z);
      parafuso(p.base,x,.21,z+.12,'y');
    }
    perfil(p.tanque,salvia,[[-L,topo],[R,topo],[R-.24,Y],[-L+.22,Y]],-.90,.15);
    perfil(p.tanque,petroleo,[[-L,topo],[-L+.16,topo],[-L+.38,Y],[-L+.22,Y]],-.78,1.33);
    perfil(p.tanque,salvia,[[R,topo],[R-.16,topo],[R-.39,Y],[R-.24,Y]],-.78,1.33);
    caixa(p.tanque,petroleo,2.19,.16,1.42,-.04,Y-.066,-.10);
    for(const sinal of [-1,1]){
      const x=sinal<0 ? -L : R;
      barra(p.tanque,amarelo,.067,.074,[x,topo,Z],[x-.24*sinal,Y,Z]);
      caixa(p.tanque,amarelo,.20,.09,1.48,x,topo,-.10);
      for(const y of [.93,1.21,1.49,1.77]) parafuso(p.tanque,x-sinal*.16*(topo-y),y,.63,'z',.034);
    }
    barra(p.tanque,amarelo,.068,.078,[-L+.24,Y,Z],[R-.24,Y,Z]);
    for(const x of [-.98,-.49,0,.49,.98]){
      caixa(p.tanque,petroleo,.091,1.23,.075,x,1.32,-.928);
      parafuso(p.tanque,x,1.94,-.968);
    }

    const polpa=0x86aba1;
    perfil(p.agua,polpa,[[-1.127,1.82],[1.008,1.82],[.854,.75],[-.95,.75]],-.71,1.18,
      { ...vidro, opacity:.37 },0);
    caixa(p.agua,0x9bb9a7,2.14,.036,1.22,-.06,1.83,-.12,{...vidro,opacity:.40});
    const entrada=grupo(p.alimentacao,-1.51,2.22,-.05);
    entrada.rotation.z=-.29;
    caixa(entrada,metal,.88,.092,.61,0,0,0);
    for(const z of [-.295,.295]){
      caixa(entrada,salvia,.88,.24,.071,0,.088,z);
      caixa(entrada,amarelo,.86,.04,.078,0,.212,z);
    }
    caixa(entrada,petroleo,.078,.24,.64,-.405,.086,0);
    for(let i=0;i<4;i++) caixa(entrada,cobre,.092,.041,.50,-.29+.15*i,.062,0);

    for(const x of [-.51,.39]){
      barra(p.acionamento,petroleo,.11,.16,[x,2.00,-.74],[x,2.59,-.60]);
      parafuso(p.acionamento,x,2.555,-.49);
    }
    caixa(p.acionamento,salvia,1.15,.15,.40,-.085,2.57,-.41);
    const mot=motor(p.acionamento,-.17,2.84,-.25,.259,.46,'y');
    cilindro(p.acionamento,cobre,.231,.16,-.17,2.50,-.20);
    caixa(p.acionamento,petroleo,.67,.154,.28,-.17,2.39,.03);

    const rotor=grupo(p.rotor,-.17,1.25,.10);
    cilindro(rotor,metal,.069,1.20,0,.58,0);
    cilindro(rotor,cobre,.145,.16,0,0,0);
    cilindro(rotor,metal,.34,.068,0,-.081,0);
    for(let i=0;i<8;i++){
      const q=grupo(rotor);
      q.rotation.y=i*TAU/8;
      const pa=caixa(q,cobre,.146,.25,.09,.225,.036,0);
      pa.rotation.y=-.38;
      caixa(q,amarelo,.066,.039,.116,.29,.147,.001);
    }
    const estator=grupo(p.estator,-.17,1.25,.095);
    const aro=anel(estator,metal,.436,.036,0,-.149,0,'y',Math.PI*1.4);
    aro.rotation.z=.15;
    for(let i=0;i<7;i++){
      const q=grupo(estator);
      q.rotation.y=.16+i*.39;
      caixa(q,salvia,.107,.322,.070,.434,0,0);
      parafuso(q,.42,.188,0,'y',.028);
    }
    barra(p.estator,salvia,.087,.14,[-.59,1.10,.10],[-1.02,.80,.10]);
    barra(p.estator,salvia,.087,.14,[.26,1.10,.10],[.92,.80,.10]);

    const raspador=grupo(p.raspador,.39,2.01,.26);
    cilindro(raspador,metal,.060,1.43,0,0,0,'x');
    for(let i=0;i<4;i++){
      const q=grupo(raspador);
      q.rotation.x=i*TAU/4;
      for(const x of [-.49,.47]) caixa(q,metal,.062,.23,.045,x,.113,0);
      caixa(q,cobre,1.12,.106,.063,0,.225,0);
      caixa(q,amarelo,1.12,.031,.052,0,.278,0);
    }
    cilindro(p.raspador,petroleo,.128,.12,1.15,2.01,.26,'x');

    const calha=grupo(p.concentrado,1.49,1.70,.37);
    calha.rotation.z=-.28;
    caixa(calha,salvia,.92,.12,.72,0,0,0);
    caixa(calha,creme,.82,.039,.61,0,.073,0);
    for(const z of [-.335,.335]){
      caixa(calha,petroleo,.92,.20,.070,0,.069,z);
      caixa(calha,amarelo,.92,.035,.079,0,.181,z);
    }
    for(const x of [-.22,.12,.40]) parafuso(calha,x,.073,.383,'z',.031);

    tubo(p.rejeito,salvia,.107,[[.86,.69,.05],[1.16,.60,.08],[1.41,.50,.08],[1.74,.50,.32]]);
    anel(p.rejeito,cobre,.108,.027,1.71,.50,.307,'x');
    const registro=grupo(p.rejeito,1.34,.58,.12);
    cilindro(registro,cobre,.139,.13,0,0,0,'x');
    cilindro(registro,metal,.054,.26,0,.16,0);
    anel(registro,amarelo,.124,.019,0,.29,0,'y');
    caixa(registro,cobre,.217,.028,.032,0,.29,0);

    barra(p.indicador,petroleo,.083,.10,[.74,2.06,.11],[1.25,2.62,.23]);
    const agulha=medidor(p.indicador,1.29,2.67,.29,.238,brasa);
    const flutuacao=pontos(p.bolhas,27,0xb5dfde);
    const minerio=pontos(p.bolhas,20,0xb38c63,lasca,0);
    const espuma=pontos(p.bolhas,20,creme,esfera,.11);
    const trajeto=curva([[.06,1.84,.30],[.55,1.87,.35],[1.05,1.87,.38],[1.47,1.80,.38],[1.89,1.69,.40]]);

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
      mot.rotation.y=e.giro;
      rotor.rotation.y=e.giro;
      raspador.rotation.x=-e.raspagem;
      registro.rotation.y=e.falhou?.38:0;
      lerMedidor(agulha,e.aeracao);
      const arAtivo=e.ativo&&!e.falhou;
      flutuacao.forEach((m,i)=>{
        const u=ciclo(i/27+e.tempo*.67), a=i*2.39996;
        const x=-.17+(.13+.63*u)*Math.cos(a), y=1.25+.60*u, z=.12+(.10+.32*u)*Math.sin(a);
        mover(m,x,y,z,.028+.014*((i*7)%5)/4,u*5,arAtivo);
        if(i<minerio.length) mover(minerio[i],x+.022,y-.023,z+.026,.027,i+u*2,arAtivo);
      });
      percorrer(espuma,trajeto,e.tempo*.49,.057,arAtivo);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "saida_concentrado", "saida_rejeito"]);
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
;(function(){const a=window["MPM03035CelulaFlotacaoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03035CelulaFlotacaoV1"]=a;})();
;(function(){if(typeof K["MPM03035CelulaFlotacaoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03035CelulaFlotacaoV1",true);
