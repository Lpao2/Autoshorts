;(function(){if(Object.hasOwn(K,"MPM03053AquecedorGasPassagemV1")||Object.hasOwn(window,"MPM03053AquecedorGasPassagemV1"))throw Error("Expanded namespace occupied: "+"MPM03053AquecedorGasPassagemV1");})();
/* Acervo 3D: MPM03053AquecedorGasPassagemV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03053AquecedorGasPassagemV1 && root.MPM03053AquecedorGasPassagemV1 !== api) throw Error('namespace ocupado'); root.MPM03053AquecedorGasPassagemV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "entrada_fria", "sensor", "valvula", "queimador", "serpentina", "exaustao", "saida_quente", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "vazao_baixa"]);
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
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, laranja, brasa, azul, vermelho } = C;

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
    const u=ciclo(.16+tempo/6.4);
    const vazao=ativo ? (falhou?.17:clamp((u-.03)/.19)*clamp((.95-u)/.22)) : 0;
    const chama=clamp((vazao-.23)/.68);
    return {ativo,falhou,tempo,vazao,chama,calor:.11+.76*chama*(.91+.09*Math.sin(tempo*2.1))};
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
    g.name = nome || 'MPM03053AquecedorGasPassagemV1';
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

    function perfil(q, cor, pts, z, d, op = {}, bisel = .014) {
      const forma = new T.Shape();
      pts.forEach(([x,y],i) => i ? forma.lineTo(x,y) : forma.moveTo(x,y));
      forma.closePath();
      const geo = new T.ExtrudeGeometry(forma, {
        depth:d, bevelEnabled:bisel>0, bevelThickness:bisel, bevelSize:bisel, bevelSegments:1, curveSegments:1,
      });
      return malha(q,geo,cor,0,0,z,op);
    }

    base(3.80,1.83);
    for(const x of [-1.07,1.13]){
      caixa(p.base,petroleo,.187,.84,.28,x,.58,-.46);
      caixa(p.base,metal,.39,.065,.38,x,.209,-.46);
      parafuso(p.base,x,.241,-.29,'y');
    }
    const Y=2.07;
    caixa(p.carcaca,salvia,2.50,2.30,.13,.025,Y,-.60);
    for(const x of [-1.25,1.30]){
      caixa(p.carcaca,petroleo,.13,2.31,.71,x,Y,-.267);
      barra(p.carcaca,amarelo,.060,.069,[x,.925,.103],[x,3.22,.103]);
      for(let j=0;j<5;j++) parafuso(p.carcaca,x,1.04+j*.49,.153,'z',.032);
      for(let j=0;j<7;j++) caixa(p.carcaca,escuro,.045,.034,.20,x+Math.sign(x)*.072,2.69+j*.064,-.32);
    }
    for(const y of [.92,3.22]){
      caixa(p.carcaca,salvia,2.60,.130,.735,.026,y,-.25);
      caixa(p.carcaca,amarelo,2.58,.056,.065,.026,y,.116);
    }
    for(const x of [-.90,-.45,0,.45,.90]) caixa(p.carcaca,petroleo,.081,1.91,.074,x,2.05,-.521);

    const fria=[[-1.65,.44,.36],[-1.20,.44,.36],[-1.04,.62,.37],[-.91,.92,.37],[-.76,1.10,.36],[-.72,1.51,.395]];
    tubo(p.entrada_fria,salvia,.076,fria);
    anel(p.entrada_fria,azul,.083,.023,-1.64,.44,.36,'x');
    const reg=grupo(p.entrada_fria,-1.27,.453,.36);
    cilindro(reg,cobre,.118,.17,0,0,0,'x');
    cilindro(reg,metal,.048,.23,0,.10,0);
    anel(reg,azul,.132,.020,0,.235,0,'y');
    caixa(reg,metal,.235,.036,.032,0,.235,0);
    const sensor=grupo(p.sensor,-.93,1.064,.39);
    cilindro(sensor,salvia,.171,.16,0,0,0,'z');
    cilindro(sensor,creme,.138,.035,0,0,.086,'z',.138,24,vidro);
    anel(sensor,amarelo,.144,.021,0,0,.114);
    const diafragma=grupo(sensor,0,0,.108);
    cilindro(diafragma,cobre,.092,.028,0,0,0,'z');
    caixa(diafragma,metal,.228,.044,.049,.112,0,.033);
    for(const s of [-1,1]) parafuso(sensor,s*.139,0,.115,'z',.028);

    const comando=grupo(p.valvula,-.37,1.06,.36);
    caixa(comando,petroleo,.48,.31,.29,0,0,0);
    for(const dx of [-.16,.16]) parafuso(comando,dx,.073,.156);
    cilindro(comando,cobre,.101,.114,.20,0,0,'x');
    const haste=cilindro(comando,metal,.036,.22,.046,0,.184,'x');
    tubo(p.valvula,cobre,.060,[[-.38,.37,.35],[-.38,.76,.35],[-.39,.92,.36],[-.33,1.07,.40],[.18,1.17,.36]]);
    anel(p.valvula,amarelo,.069,.024,-.38,.43,.35,'y');

    const bocais=grupo(p.queimador,.056,1.36,.145);
    caixa(bocais,petroleo,1.99,.113,.59,0,-.071,-.188);
    caixa(bocais,cobre,1.94,.101,.45,0,.006,-.059);
    for(let i=0;i<10;i++){
      const x=-.86+i*.191;
      caixa(bocais,metal,.119,.045,.419,x,.068,-.061);
      for(const z of [-.153,.078]) cilindro(bocais,petroleo,.034,.055,x,.098,z,'y',.039,10);
    }
    caixa(bocais,amarelo,1.96,.039,.049,0,.042,.173);
    for(const x of [-.86,.86]) parafuso(bocais,x,-.017,.195);

    // A face aberta mostra os retornos da serpentina na frente da bateria de aletas.
    const vaiVolta=[[-.72,1.51,.409],[-.77,1.82,.400],[-.60,1.91,.415],[.78,1.91,.422],
      [.92,2.03,.422],[.78,2.16,.422],[-.76,2.16,.424],[-.91,2.28,.423],[-.76,2.40,.426],
      [.78,2.40,.425],[.93,2.52,.422],[.79,2.64,.425],[-.51,2.64,.423]];
    tubo(p.serpentina,cobre,.067,vaiVolta,{},60);
    for(let i=0;i<15;i++){
      const x=-.86+i*.123;
      caixa(p.serpentina,i%3?metal:salvia,.058,.85,.50,x,2.251,-.034);
      caixa(p.serpentina,salvia,.061,.057,.49,x,2.70,-.037);
    }
    for(const y of [1.883,2.684]) caixa(p.serpentina,amarelo,1.88,.038,.096,0,y,.199);

    perfil(p.exaustao,petroleo,[[-.99,2.77],[1.02,2.77],[.48,3.09],[-.43,3.09]],-.54,.107);
    for(const s of [-1,1]){
      barra(p.exaustao,metal,.083,.55,[s*.99,2.78,-.226],[s*.42,3.11,-.226]);
      barra(p.exaustao,amarelo,.043,.051,[s*.99,2.78,.077],[s*.42,3.11,.077]);
    }
    cilindro(p.exaustao,metal,.225,.43,.025,3.353,-.274);
    for(const y of [3.25,3.53]) anel(p.exaustao,salvia,.223,.027,.025,y,-.274,'y');
    const quente=[[-.51,2.64,.428],[.22,2.72,.535],[1.11,2.71,.535],[1.43,2.43,.533],
      [1.43,1.17,.54],[1.62,.75,.55]];
    tubo(p.saida_quente,metal,.076,quente,{},33);
    anel(p.saida_quente,laranja,.082,.024,1.59,.769,.55,'x');
    for(const y of [1.17,2.23]) anel(p.saida_quente,cobre,.081,.024,1.43,y,.54,'y');
    barra(p.saida_quente,salvia,.089,.13,[1.43,1.34,.51],[1.21,1.34,.081]);

    const agulha=medidor(p.indicador,1.66,2.92,.46,.229);
    barra(p.indicador,petroleo,.086,.097,[1.39,2.42,.38],[1.66,2.88,.43]);
    const corFogo=0xe2a26d, corPonta=0xe7c079;
    const chamas=Array.from({length:10},(_,i)=>[cobre,corFogo,corPonta].map((cor,j)=>{
      const m=cilindro(p.fluxo,cor,.010+j*.008,.28,.056-.86+i*.191,1.52,.232+j*.013,
        'y',.052-j*.013,9,{emissive:cor,emissiveIntensity:.42});
      return m;
    }));
    const caminho=pts=>curva(pts.map(([x,y,z])=>[x,y,z+.071]));
    const friaC=caminho(fria),indo=caminho(vaiVolta.slice(0,5)),aquecida=caminho(vaiVolta.slice(4)),quenteC=caminho(quente);
    const frias=pontos(p.fluxo,15,azul),inicio=pontos(p.fluxo,10,azul);
    const mornas=pontos(p.fluxo,28,laranja),quentes=pontos(p.fluxo,16,laranja);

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
      reg.rotation.y=.16+e.vazao*.43;
      diafragma.position.z=.108+.072*e.vazao;
      haste.position.x=.046+.085*e.chama;
      lerMedidor(agulha,e.calor);
      chamas.forEach((lista,i)=>lista.forEach((m,j)=>{
        const altura=e.chama*(.70+.24*Math.sin(e.tempo*15+i*.91+j*.50))*(1-j*.17);
        m.position.y=1.465+.14*altura;
        m.scale.y=Math.max(.012,altura);
        m.rotation.z=.13*Math.sin(e.tempo*13+i+j);
        m.visible=e.chama>.05;
      }));
      percorrer(frias,friaC,e.tempo*.45,.035,e.vazao>.05);
      percorrer(inicio,indo,e.tempo*.44,.036,e.vazao>.05);
      percorrer(mornas,aquecida,e.tempo*.27,.036,e.chama>.05);
      percorrer(quentes,quenteC,e.tempo*.41,.037,e.chama>.05);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada_agua", "saida_agua", "exaustao"]);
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
;(function(){const a=window["MPM03053AquecedorGasPassagemV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03053AquecedorGasPassagemV1"]=a;})();
;(function(){if(typeof K["MPM03053AquecedorGasPassagemV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03053AquecedorGasPassagemV1",true);
