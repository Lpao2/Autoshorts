;(function(){if(Object.hasOwn(K,"MPM03042DesnatadeiraCentrifugaV1")||Object.hasOwn(window,"MPM03042DesnatadeiraCentrifugaV1"))throw Error("Expanded namespace occupied: "+"MPM03042DesnatadeiraCentrifugaV1");})();
/* Acervo 3D: MPM03042DesnatadeiraCentrifugaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03042DesnatadeiraCentrifugaV1 && root.MPM03042DesnatadeiraCentrifugaV1 !== api) throw Error('namespace ocupado'); root.MPM03042DesnatadeiraCentrifugaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "alimentacao", "tambor", "discos", "distribuidor", "acionamento", "nata", "leite_magro", "regulagem", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'rotacao_baixa']);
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
    const rpm=ativo?(falhou?.29:.81+.08*Math.sin(tempo*1.6)):0;
    return {ativo,falhou,tempo,rpm,giro:tempo*(falhou?1.7:8.7)};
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
    g.name = nome || 'MPM03042DesnatadeiraCentrifugaV1';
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

    base(3.98,2.10);
    const X=-.12,Z=.13, y0=1.00, y1=2.44;
    for(const x of [-.78,.54]){
      caixa(p.base,petroleo,.28,.69,.31,x,.506,-.39);
      barra(p.base,salvia,.112,.13,[x,1.13,-.40],[x*.66,.35,-.44]);
      caixa(p.base,metal,.48,.081,.49,x,.196,-.38);
      parafuso(p.base,x,.251,-.216,'y');
    }
    caixa(p.base,salvia,1.55,.14,1.14,X,.88,-.30);
    cilindro(p.base,petroleo,.305,.272,X,.685,Z-.17);
    anel(p.base,metal,.301,.025,X,.784,Z-.17,'y');

    const traseira=malha(p.tambor,new T.CylinderGeometry(.86,.73,y1-y0,36,1,true,Math.PI/2,Math.PI),salvia,
      X,(y1+y0)/2,Z,{side:T.DoubleSide});
    traseira.castShadow=true;
    const fundo=cilindro(p.tambor,petroleo,.729,.124,X,y0,Z,'y',.56,36);
    fundo.castShadow=true;
    for(const x of [X-.80,X+.80]){
      const sentido=Math.sign(x-X);
      barra(p.tambor,amarelo,.060,.073,[X+sentido*.73,y0,Z],[X+sentido*.86,y1,Z]);
      for(const y of [1.16,1.48,1.82,2.16,2.39]){
        parafuso(p.tambor,X+sentido*lerp(.73,.86,(y-y0)/(y1-y0)),y,Z+.059,'z',.033);
      }
    }
    for(const y of [1.03,1.32,2.02,2.44]) anel(p.tambor,y===2.44?amarelo:metal,.729+.087*(y-1),.033,X,y,Z,'y',Math.PI);
    for(let i=0;i<7;i++){
      const a=Math.PI*.60+i*.306;
      const r=.80;
      caixa(p.tambor,petroleo,.077,1.13,.069,X+r*Math.cos(a),1.72,Z-r*Math.sin(a));
    }

    const discos=grupo(p.discos,X,0,Z);
    for(let j=0;j<9;j++){
      const alto=1.236+j*.119;
      const r=.648-.012*j;
      cilindro(discos,j%2?metal:creme,.194,.104,0,alto,0,'y',r,30,aco);
      anel(discos,j%3?metal:cobre,r-.016,.016,0,alto-.046,0,'y');
      for(const a of [.20+j*.40,3.34+j*.40]){
        const x=(r-.038)*Math.cos(a),z=(r-.038)*Math.sin(a);
        caixa(discos,j%2?amarelo:cobre,.063,.038,.058,x,alto-.031,z);
      }
    }
    const eixo=grupo(p.distribuidor,X,0,Z);
    cilindro(eixo,metal,.095,1.93,0,1.58,0);
    cilindro(eixo,cobre,.189,.224,0,1.15,0);
    cilindro(eixo,metal,.159,.19,0,2.32,0);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      caixa(eixo,cobre,.065,.16,.069,.113*Math.cos(a),2.37,.113*Math.sin(a));
    }
    anel(eixo,amarelo,.139,.026,0,2.46,0,'y');

    const gargalo=grupo(p.alimentacao,X,0,Z);
    const copo=malha(gargalo,new T.CylinderGeometry(.38,.184,.49,30,1,true,Math.PI/2,Math.PI),salvia,
      0,2.92,0,{side:T.DoubleSide});
    copo.castShadow=true;
    for(const x of [-.36,.36]) barra(gargalo,amarelo,.047,.052,[x,3.16,0],[x*.48,2.68,0]);
    anel(gargalo,amarelo,.38,.030,0,3.16,0,'y');
    cilindro(gargalo,metal,.168,.235,0,2.553,0,'y',.168,24,vidro);
    for(const y of [2.44,2.65]) anel(gargalo,metal,.168,.024,0,y,0,'y');

    caixa(p.acionamento,petroleo,.80,.106,.66,-1.23,.39,.06);
    const motorGiro=motor(p.acionamento,-1.21,.705,.14,.241,.49,'y');
    for(const [x,r] of [[-1.19,.167],[X,.211]]){
      cilindro(p.acionamento,metal,r,.076,x,1.006,.18);
      anel(p.acionamento,cobre,r,.017,x,1.040,.18,'y');
    }
    for(const z of [.022,.332]) barra(p.acionamento,escuro,.036,.025,[-1.17,1.027,z],[X,1.027,z]);
    const polia=grupo(p.acionamento,-1.19,1.045,.18);
    caixa(polia,amarelo,.044,.027,.25,0,0,0);

    const margem=0xded5a9;
    const rotaNata=[[-.19,2.46,.21],[-.52,2.56,.28],[-.96,2.58,.35],[-1.34,2.58,.40],[-1.56,2.41,.46]];
    const rotaMagro=[[.64,2.20,.17],[.77,2.37,.23],[.99,2.39,.33],[1.49,2.39,.44],[1.72,2.18,.53]];
    tubo(p.nata,metal,.090,rotaNata,{},26);
    tubo(p.leite_magro,salvia,.093,rotaMagro,{},26);
    for(const [grupoR,pts,cor] of [[p.nata,rotaNata,margem],[p.leite_magro,rotaMagro,azul]]){
      const [x,y,z]=pts.at(-1);
      anel(grupoR,cor,.084,.034,x,y,z,'y');
      for(const idx of [1,3]){
        const [a,b,c]=pts[idx];
        anel(grupoR,cor,.094,.022,a,b,c,'x');
      }
      caixa(grupoR,petroleo,.117,.26,.19,x,y-.19,z-.13);
    }
    const regulador=grupo(p.regulagem,-1.27,2.22,.40);
    cilindro(regulador,cobre,.124,.19,0,0,0,'z');
    cilindro(regulador,metal,.052,.23,0,.08,.009);
    anel(regulador,amarelo,.123,.023,0,.22,.01,'y');
    caixa(regulador,cobre,.235,.036,.036,0,.22,.01);
    tubo(p.regulagem,metal,.067,[[-1.26,2.12,.38],[-1.19,2.43,.40],[-1.08,2.58,.38]],{},14);
    caixa(p.base,petroleo,.19,.74,.21,1.04,.51,.42);
    barra(p.base,salvia,.087,.10,[1.04,.48,.43],[1.04,.16,.87]);
    caixa(p.base,metal,.29,.083,.31,1.04,.126,.43);
    parafuso(p.base,1.04,.183,.51,"y",.037);
    const agu=medidor(p.indicador,1.18,1.72,.56,.239);
    barra(p.indicador,petroleo,.073,.09,[1.04,.93,.42],[1.17,1.71,.48]);

    const leite=pontos(p.fluxo,15,branco);
    const nata=pontos(p.fluxo,16,amarelo);
    const magro=pontos(p.fluxo,18,azul);
    const entrada=curva([[X,3.11,Z+.065],[X,2.70,Z+.061],[X+.07,2.29,Z+.15],
      [X+.10,1.77,Z+.18],[X+.16,1.37,Z+.22]]);
    const trilhaNata=curva([[X+.35,1.53,Z+.31],[X+.19,1.77,Z+.32],[X+.15,2.15,Z+.27],
      ...rotaNata.map(([x,y,z])=>[x,y,z+.097])]);
    const trilhaMagro=curva([[X+.27,1.51,Z+.49],[X+.52,1.53,Z+.44],[X+.68,1.78,Z+.36],
      ...rotaMagro.map(([x,y,z])=>[x,y,z+.095])]);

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
      discos.rotation.y=e.giro;
      eixo.rotation.y=e.giro;
      motorGiro.rotation.y=e.giro*1.6;
      polia.rotation.y=e.giro*1.6;
      regulador.rotation.y=e.falhou?.68:.12*Math.sin(e.tempo*1.3);
      lerMedidor(agu,e.rpm);
      percorrer(leite,entrada,e.tempo*.48,.038,e.ativo);
      percorrer(nata,trilhaNata,e.tempo*.37,.044,e.ativo&&(!e.falhou||ciclo(e.tempo*.62)<.28));
      percorrer(magro,trilhaMagro,e.tempo*.44,.037,e.ativo);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "saida_creme", "saida_leite_magro"]);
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
;(function(){const a=window["MPM03042DesnatadeiraCentrifugaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03042DesnatadeiraCentrifugaV1"]=a;})();
;(function(){if(typeof K["MPM03042DesnatadeiraCentrifugaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03042DesnatadeiraCentrifugaV1",true);
