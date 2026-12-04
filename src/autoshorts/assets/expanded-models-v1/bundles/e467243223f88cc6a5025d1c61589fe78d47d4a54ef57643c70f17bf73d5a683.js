;(function(){if(Object.hasOwn(K,"MPM03034BombaPetroleoV1")||Object.hasOwn(window,"MPM03034BombaPetroleoV1"))throw Error("Expanded namespace occupied: "+"MPM03034BombaPetroleoV1");})();
/* Acervo 3D: MPM03034BombaPetroleoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03034BombaPetroleoV1 && root.MPM03034BombaPetroleoV1 !== api) throw Error('namespace ocupado'); root.MPM03034BombaPetroleoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "camadas", "redutor", "contrapeso", "biela", "balancim", "haste", "tubulacao", "bomba", "indicador", "oleo"]);
  const efeitos = Object.freeze(["oleo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'correia_rompida']);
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
    const giro = falhou ? .7 : tempo * 2.36 + .7;
    const pinoX = -1.35 + .28 * Math.cos(giro), pinoY = 1.78 + .28 * Math.sin(giro);
    const dx = pinoX + .26, dy = pinoY - 2.88;
    const d = Math.hypot(dx, dy), braco = 1.05, biela = 1.10;
    const a = (braco ** 2 - biela ** 2 + d ** 2) / (2 * d);
    const h = Math.sqrt(Math.max(0, braco ** 2 - a ** 2));
    const x = (a * dx + h * dy) / d, y = (a * dy - h * dx) / d;
    const inclinacao = Math.atan2(-y, -x);
    return { ativo, falhou, tempo, giro, pinoX, pinoY, xBiela: x - .26, yBiela: y + 2.88,
      inclinacao, curso: 1.46 * Math.sin(inclinacao) };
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
    g.name = nome || 'MPM03034BombaPetroleoV1';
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

    base(4.08, 1.87);
    const W=1.19, Z=.42, Y=2.88;
    const cores=[0xb39a7e,0xa8856c,0x7c8d83,0x867565,0x666e66];
    cores.forEach((cor,i)=>{
      const y=1.43-i*.234;
      perfil(p.camadas,cor,[[-1.94,y],[.13,y+.04],[.81,y-.03],[1.94,y],[1.94,y-.235],
        [.81,y-.264],[.13,y-.2],[-1.94,y-.234]],-.75,.98);
      for(let j=0;j<7;j++){
        const m=malha(p.camadas,lasca,cor,-1.7+j*.51,y-.12+i%2*.02,.252);
        m.scale.set(.11+.025*(j%3),.045,.034);
        m.rotation.z=i+j*.58;
      }
    });

    // Estrutura da unidade apoiada na plataforma da superfície.
    caixa(p.base,petroleo,2.81,.14,.84,-.64,1.46,-.05);
    for(const x of [-1.82,.53]) for(const z of [-.36,.24]) parafuso(p.base,x,1.552,z,'y');
    for (const z of [-.48,.06]) {
      barra(p.balancim,petroleo,.142,.19,[-.70,1.53,z],[-.26,Y,z]);
      barra(p.balancim,salvia,.142,.19,[.23,1.53,z],[-.26,Y,z]);
      barra(p.balancim,petroleo,.083,.10,[-.55,2.03,z],[.04,2.05,z]);
      parafuso(p.balancim,-.26,Y,z+.105,'z',.058);
    }
    cilindro(p.balancim,metal,.108,.62,-.26,Y,-.04,'z');
    const viga=grupo(p.balancim,-.26,Y,.18);
    perfil(viga,salvia,[[-1.14,-.09],[-.94,.102],[1.2,.152],[1.28,-.104],[-.11,-.166]],-.14,.36);
    barra(viga,amarelo,.058,.063,[-1.04,.06,.238],[1.2,.102,.238]);
    for(const x of [-.98,-.64,-.25,.19,.62,1.08]) parafuso(viga,x,.015,.239);
    perfil(viga,amarelo,[[1.09,.17],[1.40,.27],[1.52,.10],[1.49,-.29],[1.33,-.40],[1.19,-.28]],-.17,.40);
    for(const y of [-.22,-.07,.09]) caixa(viga,petroleo,.056,.091,.31,1.48,y,.045);

    caixa(p.redutor,salvia,.64,.37,.50,-1.35,1.70,-.07);
    cilindro(p.redutor,petroleo,.243,.25,-1.35,1.78,.235,'z');
    anel(p.redutor,metal,.207,.024,-1.35,1.78,.366);
    for(let i=0;i<8;i++){const a=i*TAU/8;parafuso(p.redutor,-1.35+.20*Math.cos(a),1.78+.20*Math.sin(a),.385,'z',.030);}
    const rotor=motor(p.redutor,-1.70,1.77,-.23,.185,.31,'z');
    const manivela=grupo(p.contrapeso,-1.35,1.78,.53);
    caixa(manivela,cobre,.74,.132,.12,-.052,0,0);
    perfil(manivela,cobre,[[-.45,-.20],[-.24,-.24],[-.11,-.140],[-.11,.14],[-.24,.24],[-.45,.20]],-.066,.18);
    for(const y of [-.12,.12]) parafuso(manivela,-.34,y,.132,'z',.052);
    cilindro(manivela,metal,.079,.125,.28,0,.047,'z');
    cilindro(manivela,petroleo,.103,.149,0,0,.025,'z');
    const biela=grupo(p.biela);
    for (const z of [0,-.10]) caixa(biela,metal,.073,1.1,.063,0,.55,z);
    for (const y of [0,1.10]) {
      cilindro(biela,cobre,.112,.16,0,y,-.046,'z');
      parafuso(biela,0,y,.06,'z',.057);
    }

    // Coluna do poço exposta pelo corte frontal. O interior fica no plano de visão.
    const furo=grupo(p.tubulacao,W,0,Z);
    malha(furo,new T.CylinderGeometry(.216,.216,.99,28,1,true,Math.PI/2,Math.PI),salvia,0,.91,0,{side:T.DoubleSide});
    for(const x of [-.216,.216]) caixa(furo,amarelo,.036,1.02,.038,x,.91,0);
    for(const y of [.62,.98,1.32]) anel(furo,metal,.22,.023,0,y,0,'y',Math.PI);
    cilindro(furo,metal,.209,.11,0,1.43,0);
    cilindro(furo,salvia,.155,.26,0,1.60,0);
    anel(furo,cobre,.171,.022,0,1.66,0,'y');
    for(const x of [-.155,.155]) parafuso(furo,x,1.50,.09,'y');
    tubo(furo,salvia,.064,[[.08,1.59,.025],[.27,1.59,.025],[.44,1.59,.025],[.62,1.52,.025]]);
    anel(furo,amarelo,.064,.018,.619,1.515,.025,'x');

    const haste=grupo(p.haste,W,0,Z+.045);
    cilindro(haste,metal,.047,2.03,0,1.58,0,'y',.047,16);
    for (const y of [.88,1.21,1.71,2.58]) cilindro(haste,cobre,.076,.093,0,y,0);
    cilindro(haste,amarelo,.139,.085,0,2.55,0);
    const cabo=caixa(p.haste,escuro,.048,.53,.035,W+.099,2.72,Z+.066);
    const bomba=grupo(p.bomba,W,.47,Z);
    malha(bomba,new T.CylinderGeometry(.184,.184,.51,28,1,true,Math.PI/2,Math.PI),
      metal,0,.085,0,vidro);
    for(const y of [-.186,.323]) anel(bomba,amarelo,.174,.027,0,y,0,'y',Math.PI);
    cilindro(bomba,petroleo,.127,.12,0,-.19,0);
    const esferaValvula=malha(bomba,esfera,cobre,0,-.10,.051,aco);
    esferaValvula.scale.setScalar(.057);
    const embolo=grupo(bomba,0,.09,.03);
    cilindro(embolo,cobre,.137,.105,0,0,0);
    for(const y of [-.035,.035]) anel(embolo,amarelo,.126,.017,0,y,0,'y');

    const agulha=medidor(p.indicador,-1.70,2.45,.25,.232);
    caixa(p.indicador,petroleo,.077,.31,.12,-1.70,2.12,.17);
    const petroleoClaro=0xb78b52;
    const gotas=pontos(p.oleo,17,petroleoClaro);
    const caminho=curva([[W+.086,.30,Z+.108],[W+.086,.69,Z+.108],[W+.086,1.17,Z+.108],
      [W+.092,1.58,Z+.108],[W+.33,1.59,Z+.075],[W+.63,1.52,Z+.070]]);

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
      viga.rotation.z=e.inclinacao;
      rotor.rotation.y=e.tempo*7;
      manivela.rotation.z=e.giro;
      biela.position.set(e.pinoX,e.pinoY,.645);
      biela.rotation.z=Math.atan2(e.pinoX-e.xBiela,e.yBiela-e.pinoY);
      haste.position.set(W,e.curso*.66,Z+.045);
      cabo.position.y=2.72+e.curso*.69;
      embolo.position.y=.092+e.curso*.53;
      esferaValvula.position.y=-.14+.032*clamp(.6+Math.cos(e.giro));
      lerMedidor(agulha,.48+e.curso*1.15);
      percorrer(gotas,caminho,e.tempo*.33,.036,e.ativo&&!e.falhou);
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
;(function(){const a=window["MPM03034BombaPetroleoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03034BombaPetroleoV1"]=a;})();
;(function(){if(typeof K["MPM03034BombaPetroleoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03034BombaPetroleoV1",true);
