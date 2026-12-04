;(function(){if(Object.hasOwn(K,"MPM03040ExtrusoraAlimentosV1")||Object.hasOwn(window,"MPM03040ExtrusoraAlimentosV1"))throw Error("Expanded namespace occupied: "+"MPM03040ExtrusoraAlimentosV1");})();
/* Acervo 3D: MPM03040ExtrusoraAlimentosV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03040ExtrusoraAlimentosV1 && root.MPM03040ExtrusoraAlimentosV1 !== api) throw Error('namespace ocupado'); root.MPM03040ExtrusoraAlimentosV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "moega", "acionamento", "camisa", "rosca", "aquecimento", "matriz", "faca", "coletor", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'matriz_obstruida']);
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
    const giro=tempo*(falhou?1.05:4.65);
    const carga=ativo?(falhou?.96:.53+.13*Math.sin(tempo*2.8)):0;
    return {ativo,falhou,tempo,giro,carga};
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
    g.name = nome || 'MPM03040ExtrusoraAlimentosV1';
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

    base(4.51,2.01);
    const Y=1.69,Z=.16,A=-1.17,B=1.31;
    for(const x of [-1.64,-.66,.75,1.67]){
      caixa(p.base,petroleo,.21,.89,.28,x,.61,-.40);
      barra(p.base,salvia,.099,.12,[x,1.04,-.40],[x*.87,.27,-.52]);
      parafuso(p.base,x,.27,-.234);
    }
    caixa(p.base,salvia,3.55,.147,.68,0,1.08,-.32);
    const motorGiro=motor(p.acionamento,-1.81,Y,-.29,.30,.53,'x');
    caixa(p.acionamento,petroleo,.31,.66,.53,-1.48,Y,-.09);
    cilindro(p.acionamento,metal,.172,.26,-1.33,Y,Z,'x');
    for(const x of [-1.45,-1.24]) anel(p.acionamento,cobre,.169,.035,x,Y,Z,'x');
    for(const y of [1.46,1.95]) parafuso(p.acionamento,-1.49,y,.184);

    // Camisa em corte longitudinal. A aplicação do calor fica na meia casca traseira.
    const camisa=malha(p.camisa,new T.CylinderGeometry(.403,.403,B-A,34,1,true,Math.PI/2,Math.PI),salvia,
      (A+B)/2,Y,Z,{side:T.DoubleSide});
    camisa.rotation.z=-Math.PI/2;
    for(const y of [Y-.418,Y+.418]){
      barra(p.camisa,amarelo,.068,.092,[A,y,Z],[B,y,Z]);
      for(let i=0;i<8;i++) parafuso(p.camisa,A+.12+i*.313,y,Z+.052,'z',.032);
    }
    for(const x of [-.96,-.22,.51,.96]){
      anel(p.aquecimento,cobre,.417,.047,x,Y,Z,'x',Math.PI);
      caixa(p.aquecimento,petroleo,.17,.14,.24,x,Y+.465,Z-.09);
      parafuso(p.aquecimento,x,Y+.48,Z+.039,'z',.030);
    }
    tubo(p.aquecimento,escuro,.022,[[-1.02,2.25,.03],[-.48,2.31,-.06],[.25,2.30,-.08],[1.02,2.22,.01]],{},18);

    perfil(p.moega,creme,[[-1.55,3.15],[-.43,3.15],[-.76,2.27],[-1.13,2.27]],-.67,.114);
    perfil(p.moega,salvia,[[-1.55,3.15],[-1.44,3.15],[-1.03,2.27],[-1.14,2.27]],-.57,.83);
    perfil(p.moega,salvia,[[-.43,3.15],[-.54,3.15],[-.87,2.27],[-.76,2.27]],-.57,.83);
    caixa(p.moega,petroleo,.44,.198,.53,-.951,2.21,-.011);
    for(const [x,q] of [[-1.54,-1.13],[-.44,-.76]]){
      barra(p.moega,amarelo,.058,.064,[x,3.15,.275],[q,2.27,.275]);
      barra(p.moega,amarelo,.072,.072,[x,3.15,-.66],[x,3.15,.275]);
      parafuso(p.moega,q,2.22,.27,'z',.034);
    }
    caixa(p.moega,salvia,1.18,.073,.11,-.98,3.15,-.638);
    for(let i=0;i<5;i++) caixa(p.moega,metal,.060,.144,.046,-1.34+i*.179,3.04,-.53);

    const parafusoRosca=grupo(p.rosca,0,Y,Z);
    cilindro(parafusoRosca,metal,.134,2.60,.031,0,0,'x',.100,24);
    // Filete de espessura finita. A distância axial entre voltas diminui à direita.
    const passos=126, espessura=.057, vertices=[], indices=[];
    for(let i=0;i<=passos;i++){
      const u=i/passos, x=A+(B-A)*(1.19*u-.19*u*u);
      const a=u*TAU*5.2;
      const interno=lerp(.104,.135,u), externo=lerp(.354,.328,u);
      for(const [l,r] of [[0,interno],[0,externo],[espessura,externo],[espessura,interno]]){
        vertices.push(x+l,r*Math.cos(a),r*Math.sin(a));
      }
      if(i){
        for(let j=0;j<4;j++){
          const a=(i-1)*4+j,b=(i-1)*4+(j+1)%4,c=i*4+(j+1)%4,d=i*4+j;
          indices.push(a,b,c,a,c,d);
        }
      }
    }
    indices.push(0,3,2,0,2,1,passos*4,passos*4+1,passos*4+2,passos*4,passos*4+2,passos*4+3);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    malha(parafusoRosca,geo,cobre,0,0,0,{...aco,side:T.DoubleSide});

    const disco=grupo(p.matriz,1.365,Y,Z);
    disco.rotation.y=Math.PI/2;
    const face=new T.Shape();
    face.absarc(0,0,.311,0,TAU,false);
    const furos=[];
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      const x=.18*Math.cos(a),y=.18*Math.sin(a),p=new T.Path();
      p.absarc(x,y,.045,0,TAU,true);
      face.holes.push(p);furos.push([x,y]);
    }
    const placa=new T.ExtrudeGeometry(face,{depth:.095,bevelEnabled:true,bevelSegments:1,bevelThickness:.011,bevelSize:.011,curveSegments:16});
    malha(disco,placa,metal,0,0,0,aco);
    anel(disco,petroleo,.335,.034,0,0,.014);
    anel(disco,amarelo,.309,.019,0,0,.099);
    for(const [x,y] of furos) anel(disco,cobre,.046,.011,x,y,.106);

    const faca=grupo(p.faca,1.52,Y,Z);
    cilindro(faca,petroleo,.084,.17,0,0,0,'x');
    for(let i=0;i<3;i++){
      const q=grupo(faca);
      q.rotation.x=i*TAU/3;
      caixa(q,metal,.056,.238,.079,0,.131,0);
      caixa(q,amarelo,.047,.185,.031,.016,.156,.046);
    }
    barra(p.faca,petroleo,.085,.092,[1.52,Y+.32,Z-.13],[1.40,Y+.47,Z-.24]);

    const bandeja=grupo(p.coletor,1.72,1.00,.24);
    bandeja.rotation.z=-.244;
    caixa(bandeja,metal,1.00,.103,.824,0,0,0);
    for(const z of [-.41,.41]){
      caixa(bandeja,salvia,.99,.20,.070,0,.089,z);
      caixa(bandeja,amarelo,.99,.036,.076,0,.192,z);
    }
    for(let i=0;i<5;i++) caixa(bandeja,salvia,.038,.029,.72,-.39+i*.176,.060,0);

    const ponteiro=medidor(p.indicador,1.07,2.69,.43,.246);
    barra(p.indicador,petroleo,.083,.10,[.90,2.11,.23],[1.07,2.66,.38]);
    const pasta=pontos(p.fluxo,23,0xd9b488,lasca,0);
    const pufes=pontos(p.fluxo,21,0xddae70,lasca,0);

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
      motorGiro.rotation.y=e.giro*2;
      parafusoRosca.rotation.x=e.giro;
      faca.rotation.x=-e.tempo*10.2;
      lerMedidor(ponteiro,e.carga);
      pasta.forEach((m,i)=>{
        const u=ciclo(e.tempo*(e.falhou?.15:.42)+i/23);
        const entrada=u<.22;
        const a=u*TAU*6+e.giro;
        const x=entrada?-.96+.19*Math.sin(i*2.4)*u/.22:lerp(A+.13,B-.07,(u-.22)/.78);
        const y=entrada?lerp(3.10,1.83,u/.22):Y+.22*Math.cos(a);
        const z=entrada?Z-.05+.115*Math.cos(i*2.4):Z+.235*Math.abs(Math.sin(a));
        mover(m,x,y,z,entrada?.058:.056,i+u*10,e.ativo,.82,1.17);
      });
      pufes.forEach((m,i)=>{
        const u=ciclo(e.tempo*.73+i/21), a=i*2.39996;
        const r=.035+.062*clamp(u/.42);
        mover(m,1.52+.64*u,Y+.14*Math.cos(a)-.64*u*u,Z+.17*Math.sin(a),
          r, u*9+i,e.ativo&&!e.falhou,.88,1.26);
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
;(function(){const a=window["MPM03040ExtrusoraAlimentosV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03040ExtrusoraAlimentosV1"]=a;})();
;(function(){if(typeof K["MPM03040ExtrusoraAlimentosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03040ExtrusoraAlimentosV1",true);
