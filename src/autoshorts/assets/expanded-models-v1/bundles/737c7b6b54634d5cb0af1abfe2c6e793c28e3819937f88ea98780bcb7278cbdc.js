;(function(){if(Object.hasOwn(K,"MPM03057TrabucoContrapesoV1")||Object.hasOwn(window,"MPM03057TrabucoContrapesoV1"))throw Error("Expanded namespace occupied: "+"MPM03057TrabucoContrapesoV1");})();
/* Acervo 3D: MPM03057TrabucoContrapesoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03057TrabucoContrapesoV1 && root.MPM03057TrabucoContrapesoV1 !== api) throw Error('namespace ocupado'); root.MPM03057TrabucoContrapesoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "estrutura", "eixo", "braco", "contrapeso", "funda", "peca_cenica", "coletor", "indicador"]);
  const efeitos = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "demonstracao_pausada"]);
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
  const { creme, salvia, petroleo, escuro, metal, amarelo, brasa, vermelho } = C;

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
    const u=falhou?.36:ciclo(.11+tempo/6.6);
    const eleva=clamp((u-.19)/.42)*clamp((.97-u)/.18);
    const inclina=clamp((u-.53)/.14)*clamp((.95-u)/.20);
    return {ativo,falhou,tempo,u,eleva,inclina,angulo:-.17+.61*eleva};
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
    g.name = nome || 'MPM03057TrabucoContrapesoV1';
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
    const lasca = new T.IcosahedronGeometry(1, 0);
    function perfil(q, cor, pts, z, d, op = {}, bisel = .014) {
      const forma = new T.Shape();
      pts.forEach(([x,y],i) => i ? forma.lineTo(x,y) : forma.moveTo(x,y));
      forma.closePath();
      const geo = new T.ExtrudeGeometry(forma, {
        depth:d, bevelEnabled:bisel>0, bevelThickness:bisel, bevelSize:bisel, bevelSegments:1, curveSegments:1,
      });
      return malha(q,geo,cor,0,0,z,op);
    }

    base(4.62,2.28);
    const castanho=0xa07a59, nogal=0x795942, ferro=0x485351, latao=0xbc9a66;
    const PX=-.34,PY=2.02,PZ=.15;
    for(const z of [-.65,.05]){
      for(const x of [-1.54,.63]) {
        caixa(p.estrutura,nogal,.35,.135,.31,x,.275,z);
        barra(p.estrutura,castanho,.227,.19,[x,.34,z],[PX,PY+.07,z]);
        barra(p.estrutura,nogal,.10,.09,[x,.36,z+.115],[PX,PY-.10,z+.115]);
        parafuso(p.estrutura,x,.332,z+.159);
      }
      for(const y of [.60,1.23]){
        const fator=(y-.34)/(PY-.34);
        barra(p.estrutura,castanho,.136,.172,[lerp(-1.54,PX,fator),y,z],[lerp(.63,PX,fator),y,z]);
      }
    }
    barra(p.estrutura,castanho,.142,.173,[-1.54,.39,-.63],[-1.54,.39,.65]);
    barra(p.estrutura,castanho,.142,.173,[.61,.39,-.63],[.61,.39,.66]);
    barra(p.estrutura,amarelo,.062,.073,[-1.54,.37,.157],[PX,PY+.027,.157]);
    barra(p.estrutura,amarelo,.062,.073,[.63,.37,.157],[PX,PY+.027,.157]);
    for(const [x,y] of [[-1.32,.67],[-1.04,1.07],[-.78,1.47],[.44,.70],[.22,1.13],[.04,1.51]]){
      perfil(p.estrutura,ferro,[[x-.090,y-.12],[x+.085,y-.106],[x+.083,y+.08],[x-.07,y+.121]],.179,.034);
      parafuso(p.estrutura,x,y,.226,'z',.033);
    }
    for(const z of [-.64,.22]){
      caixa(p.eixo,ferro,.34,.34,.23,PX,PY,z);
      anel(p.eixo,latao,.155,.033,PX,PY,z+.117);
      for(const dx of [-.106,.106]) for(const dy of [-.103,.103]) parafuso(p.eixo,PX+dx,PY+dy,z+.139,'z',.030);
    }
    cilindro(p.eixo,metal,.093,1.03,PX,PY,-.13,'z');
    const ponte=grupo(p.braco,PX,PY,PZ);
    perfil(ponte,castanho,[[-1.0,-.10],[-1.0,.12],[.00,.145],[1.91,.067],[1.92,-.047],[0,-.143]],-.108,.207);
    caixa(ponte,nogal,.35,.287,.247,0,0,.009);
    for(const [x,y] of [[-.86,-.012],[-.42,.021],[.0,0],[.54,.033],[1.13,.028],[1.81,.01]]){
      caixa(ponte,x===0?amarelo:latao,.071,.169,.034,x,y,.121);
      parafuso(ponte,x,y,.156,'z',.032);
    }
    for(const y of [-.061,.065]) barra(ponte,0xba9470,.020,.019,[.26,y,.119],[1.84,y*.64,.120]);

    const caixaPeso=grupo(p.contrapeso);
    for(const z of [-.142,.176]) barra(caixaPeso,ferro,.056,.057,[0,.06,z],[0,-.31,z]);
    caixa(caixaPeso,nogal,.52,.51,.456,0,-.554,.018);
    for(let i=0;i<4;i++) caixa(caixaPeso,i%2?castanho:0xb18b66,.118,.453,.050,-.187+i*.126,-.555,.253);
    for(const y of [-.747,-.380]){
      caixa(caixaPeso,ferro,.562,.067,.480,0,y,.014);
      for(const x of [-.185,.180]) parafuso(caixaPeso,x,y,.27,'z',.033);
    }
    cilindro(caixaPeso,latao,.079,.363,0,0,.024,'z');

    const bolsa=grupo(p.funda);
    const tecido=0x9d7669;
    for(const z of [-.109,.108]) barra(bolsa,nogal,.036,.039,[0,.004,z],[.0,-.337,z*1.62]);
    const couro=malha(bolsa,esfera,tecido,0,-.350,.0);
    couro.scale.set(.238,.081,.197);
    for(const z of [-.16,.16]) barra(bolsa,latao,.027,.026,[-.16,-.349,z],[.17,-.349,z]);
    const peca=malha(p.peca_cenica,lasca,0xc4a98e);
    peca.scale.set(.121,.110,.114);
    const gaiola=grupo(p.coletor,1.56,.673,.28);
    caixa(gaiola,nogal,.90,.109,.62,0,0,0);
    caixa(gaiola,0x82988e,.82,.109,.53,0,.099,.013);
    for(const z of [-.291,.294]){
      caixa(gaiola,castanho,.90,.205,.057,0,.082,z);
      caixa(gaiola,amarelo,.90,.035,.066,0,.187,z);
    }
    for(const x of [-.368,.367]){
      caixa(gaiola,castanho,.098,.219,.64,x,.072,0);
      barra(p.coletor,petroleo,.12,.145,[1.56+x,.23,.28],[1.56+x,.64,.28]);
      parafuso(gaiola,x,.071,.336,'z',.031);
    }
    const agulha=medidor(p.indicador,-1.62,2.20,.41,.224);
    barra(p.indicador,ferro,.081,.104,[-1.46,1.21,.21],[-1.61,2.17,.35]);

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
      const a=e.angulo,c=Math.cos(a),s=Math.sin(a);
      ponte.rotation.z=a;
      caixaPeso.position.set(PX-.86*c,PY-.86*s,PZ);
      caixaPeso.rotation.z=-.075*e.eleva;
      const x=PX+1.81*c,y=PY+1.81*s,z=PZ+.056;
      bolsa.position.set(x,y,z);
      bolsa.rotation.z=-.71*e.inclina;
      const deposita=clamp((e.u-.60)/.22);
      peca.position.set(lerp(x-.032,1.56,deposita),lerp(y-.252,.886,deposita),lerp(z,.28,deposita));
      peca.rotation.set(.24+deposita,.31+deposita*.6,.46*deposita);
      lerMedidor(agulha,.15+.77*e.eleva);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["colecao"]);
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
;(function(){const a=window["MPM03057TrabucoContrapesoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03057TrabucoContrapesoV1"]=a;})();
;(function(){if(typeof K["MPM03057TrabucoContrapesoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03057TrabucoContrapesoV1",true);
