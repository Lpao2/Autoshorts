;(function(){if(Object.hasOwn(K,"MPM03059FonografoV1")||Object.hasOwn(window,"MPM03059FonografoV1"))throw Error("Expanded namespace occupied: "+"MPM03059FonografoV1");})();
/* Acervo 3D: MPM03059FonografoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03059FonografoV1 && root.MPM03059FonografoV1 !== api) throw Error('namespace ocupado'); root.MPM03059FonografoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "gabinete", "manivela", "transmissao", "cilindro", "carro", "agulha", "diafragma", "corneta", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "agulha_levantada"]);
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
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, brasa, vermelho } = C;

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
    const giro=tempo*5.9,posicao=ciclo(.13+tempo/6.45);
    const vibracao=ativo&&!falhou ? (.63+.25*Math.sin(tempo*3.8))*Math.sin(tempo*39) : 0;
    return {ativo,falhou,tempo,giro,posicao,vibracao};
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
    g.name = nome || 'MPM03059FonografoV1';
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

    base(4.39,2.22);
    const madeira=0xa47855,nogal=0x76533d,ferro=0x47524e,latao=0xc09a57, cera=0x7d6056;
    const E=-1.39,D=1.11,Z=.51;
    for(const x of [E,D]){
      caixa(p.gabinete,nogal,.15,.86,1.23,x,.83,-.107);
      caixa(p.gabinete,madeira,.18,.84,.16,x,.83,.449);
      barra(p.gabinete,amarelo,.050,.067,[x,.386,Z],[x,1.261,Z]);
      for(const y of [.49,1.18]) parafuso(p.gabinete,x,y,Z+.037,'z',.033);
    }
    caixa(p.gabinete,nogal,2.64,.13,1.31,-.14,.380,-.109);
    caixa(p.gabinete,madeira,2.72,.17,1.37,-.14,1.291,-.105);
    caixa(p.gabinete,madeira,2.63,.85,.14,-.14,.825,-.680);
    for(let i=0;i<5;i++) {
      const y=.54+i*.137;
      caixa(p.gabinete,i%2?nogal:madeira,2.57,.037,.057,-.14,y,-.581);
    }
    for(const y of [.405,1.29]) caixa(p.gabinete,amarelo,2.60,.049,.054,-.14,y,.558);
    for(const x of [-1.17,.96]){
      caixa(p.base,petroleo,.32,.21,.47,x,.221,-.12);
      caixa(p.base,metal,.32,.047,.52,x,.345,-.12);
      parafuso(p.base,x,.372,.081,'y');
    }

    const manivela=grupo(p.manivela,-1.45,.863,.306);
    cilindro(manivela,ferro,.082,.25,0,0,0,'x');
    barra(manivela,latao,.068,.075,[-.118,0,0],[-.118,.247,.0]);
    cilindro(manivela,nogal,.071,.204,-.206,.245,0,'x');
    anel(manivela,latao,.072,.017,-.296,.245,0,'x');
    parafuso(p.manivela,-1.466,.863,.391,'z',.041);

    function engrenagem(q,x,y,r,n,cor){
      const disco=grupo(q,x,y,.26);
      cilindro(disco,cor,r*.91,.127,0,0,0,'z');
      anel(disco,latao,r*.73,.019,0,0,.083);
      for(let i=0;i<n;i++){
        const a=grupo(disco);a.rotation.z=i*TAU/n;
        caixa(a,cor,.057,.084,.101,0,r*.925,.010);
      }
      for(let i=0;i<4;i++){
        const a=grupo(disco);a.rotation.z=i*TAU/4;
        caixa(a,ferro,.043,r*.55,.037,0,r*.33,.081);
      }
      parafuso(disco,0,0,.111,'z',.055);
      return disco;
    }
    const roda=engrenagem(p.transmissao,-.76,.842,.355,18,latao);
    const pinhao=engrenagem(p.transmissao,-.22,.92,.184,10,ferro);
    const regulador=grupo(p.transmissao,.58,.802,.293);
    cilindro(regulador,metal,.042,.52,0,0,0,'x');
    for(const x of [-.19,.19]) {
      anel(regulador,latao,.145,.028,x,0,0,'x');
      caixa(regulador,ferro,.062,.247,.058,x,0,0);
    }
    tubo(p.transmissao,nogal,.034,[[-.21,.98,.288],[.21,1.15,.294],[.60,1.03,.299],[.56,.86,.306]]);
    for(const x of [-.75,-.22,.58]) caixa(p.transmissao,ferro,.099,.24,.13,x,.547,-.26);

    const Y=1.77,CZ=.101;
    for(const x of [-1.142,.826]){
      caixa(p.cilindro,ferro,.176,.45,.36,x,1.54,CZ);
      cilindro(p.cilindro,metal,.113,.195,x,Y,CZ,'x');
      parafuso(p.cilindro,x,1.45,CZ+.201,'z',.034);
    }
    const rotor=grupo(p.cilindro,0,Y,CZ);
    cilindro(rotor,metal,.072,2.06,-.14,0,0,'x');
    cilindro(rotor,cera,.276,1.66,-.15,0,0,'x',.276,34,{roughness:.83,metalness:.08});
    for(const x of [-.985,.682]) {
      anel(rotor,latao,.273,.028,x,0,0,'x');
      cilindro(rotor,ferro,.224,.046,x,0,0,'x');
    }
    for(let i=0;i<22;i++) anel(rotor,i%3?0x95736a:0x6c5149,.278,.008,-.937+i*.074,0,0,'x');
    for(const a of [0,2.15,4.28]){
      const q=grupo(rotor,.706,0,0);q.rotation.x=a;
      caixa(q,latao,.032,.083,.017,0,.157,.001);
    }
    for(const z of [.414,.572]) cilindro(p.carro,ferro,.048,1.80,-.133,1.43,z,'x');
    const carro=grupo(p.carro);
    caixa(carro,latao,.31,.115,.258,0,1.480,.502);
    for(const x of [-.100,.100]) parafuso(carro,x,1.55,.596,'y',.026);
    barra(carro,ferro,.068,.068,[0,1.54,.53],[0,1.99,.50]);
    const agulha=grupo(p.agulha);
    // Montagem da agulha fica abaixo do visor da membrana e termina na face da cera.
    cilindro(agulha,latao,.058,.064,0,1.997,.624,'z',.058,16);
    barra(agulha,ferro,.041,.046,[0,1.997,.628],[-.086,1.934,.518]);
    barra(agulha,latao,.024,.026,[-.086,1.934,.518],[-.112,1.862,.371]);
    const ponta=malha(agulha,esfera,metal,-.112,1.862,.371,aco);
    ponta.scale.setScalar(.021);

    const cabeca=grupo(p.diafragma);
    cilindro(cabeca,nogal,.206,.142,0,2.15,.476,'z');
    cilindro(cabeca,metal,.170,.029,0,2.15,.560,'z',.170,24,vidro);
    anel(cabeca,latao,.184,.027,0,2.15,.59);
    const membrana=cilindro(cabeca,creme,.144,.018,0,2.15,.608,'z',.144,24,{});
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      parafuso(cabeca,.178*Math.cos(a),2.15+.178*Math.sin(a),.605,'z',.025);
    }
    const inicio=[.10,2.19,.375],fim=[1.43,3.09,.565];
    const corneta=grupo(p.corneta,...inicio);
    const dir=new T.Vector3(...fim).sub(new T.Vector3(...inicio));
    corneta.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
    const L=dir.length();
    const secao=[[.081,0],[.095,.16],[.127,.33],[.188,.52],[.262,.69],[.393,.84],[.54,1]];
    const flare=new T.LatheGeometry(secao.map(([r,u])=>new T.Vector2(r,L*u)),40,0,TAU);
    malha(corneta,flare,latao,0,0,0,{...aco,side:T.DoubleSide});
    for(const [r,u] of secao.slice(1)) anel(corneta,u===1?amarelo:cobre,r,.019,0,L*u,0,'y');
    const flexivel=Array.from({length:4},()=>cilindro(p.corneta,cobre,.054,1,0,0,0,'y',.054,12));
    const direcao=new T.Vector3(), vertical=new T.Vector3(0,1,0);
    barra(p.corneta,ferro,.084,.093,[.75,1.37,-.14],[.66,2.53,.40]);
    const med=medidor(p.indicador,-1.12,2.66,.44,.224);
    barra(p.indicador,ferro,.087,.099,[-1.29,1.34,-.20],[-1.13,2.64,.39]);
    const ondas=pontos(p.fluxo,16,amarelo);
    const acustica=curva([[-.46,2.19,.31],inicio,[.57,2.52,.523],[.99,2.81,.59],fim,[1.84,3.25,.656]]);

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
      manivela.rotation.x=e.giro*.42;
      roda.rotation.z=-e.giro*.58;
      pinhao.rotation.z=e.giro*1.04;
      regulador.rotation.x=e.giro*1.8;
      rotor.rotation.x=e.giro;
      const x=lerp(-.80,.43,e.posicao);
      carro.position.x=x;
      agulha.position.set(x,(e.falhou?.12:0)+e.vibracao*.039,0);
      cabeca.position.x=x;
      const caminho=[[x,2.14,.454],[x,2.30,.383],[lerp(x,.10,.48),2.37,.309],[.10,2.31,.322],inicio];
      flexivel.forEach((m,i)=>{
        const a=caminho[i],b=caminho[i+1];
        m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
        direcao.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        m.scale.y=direcao.length()+.032;
        m.quaternion.setFromUnitVectors(vertical,direcao.normalize());
      });
      membrana.position.z=.608+.026*e.vibracao;
      lerMedidor(med,e.ativo&&!e.falhou?.37+.38*Math.abs(e.vibracao):0);
      percorrer(ondas,acustica,e.tempo*.68,.037,e.ativo&&!e.falhou);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["energia", "saida_som"]);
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
;(function(){const a=window["MPM03059FonografoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03059FonografoV1"]=a;})();
;(function(){if(typeof K["MPM03059FonografoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03059FonografoV1",true);
