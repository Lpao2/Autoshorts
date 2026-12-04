;(function(){if(Object.hasOwn(K,"MPM03036PeneiraVibratoriaV1")||Object.hasOwn(window,"MPM03036PeneiraVibratoriaV1"))throw Error("Expanded namespace occupied: "+"MPM03036PeneiraVibratoriaV1");})();
/* Acervo 3D: MPM03036PeneiraVibratoriaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03036PeneiraVibratoriaV1 && root.MPM03036PeneiraVibratoriaV1 !== api) throw Error('namespace ocupado'); root.MPM03036PeneiraVibratoriaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "molas", "alimentacao", "bandeja", "tela_grossa", "tela_fina", "vibrador", "descarga_grossa", "descarga_media", "descarga_fina", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'tela_cega']);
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
    const fase=tempo*18.2, deslocamento=ativo ? .045*Math.sin(fase) : 0;
    const nivel=ativo ? .58+.18*Math.sin(fase) : 0;
    return { ativo, falhou, tempo, fase, deslocamento, nivel };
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
    g.name = nome || 'MPM03036PeneiraVibratoriaV1';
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

    base(4.51,2.03);
    for(const x of [-1.39,1.16]){
      for(const z of [-.75,.42]){
        caixa(p.base,petroleo,.255,.59,.27,x,.47,z);
        caixa(p.base,metal,.44,.057,.38,x,.206,z);
        barra(p.base,salvia,.11,.13,[x,.70,z],[x*.78,.30,z]);
        parafuso(p.base,x,.31,z+.15);
      }
    }
    const molas=[];
    for(const x of [-1.25,1.04]) for(const z of [-.69,.43]){
      const q=grupo(p.molas,x,x<0?1.20:1.00,z);
      molas.push(q);
      const pts=Array.from({length:47},(_,i)=>{
        const a=i*TAU/11.5;
        return [.119*Math.cos(a),i/46*.38,.119*Math.sin(a)];
      });
      tubo(q,cobre,.026,pts,aco,48);
      for(const y of [-.024,.405]) cilindro(q,metal,.169,.060,0,y,0);
      barra(p.base,petroleo,.18,.18,[x,.75,z],[x,q.position.y-.02,z]);
    }
    const rampa=grupo(p.alimentacao,-1.67,2.66,-.08);
    rampa.rotation.z=-.39;
    caixa(rampa,metal,.98,.11,.98,0,0,0);
    for(const z of [-.49,.49]){
      caixa(rampa,salvia,1.0,.26,.091,0,.15,z);
      caixa(rampa,amarelo,1.03,.045,.094,0,.29,z);
    }
    caixa(rampa,petroleo,.10,.31,1.07,-.47,.13,0);
    for(let i=0;i<6;i++) caixa(rampa,metal,.051,.062,.86,-.39+i*.14,.087,0);

    const quadro=grupo(p.bandeja);
    const alta=grupo(p.tela_grossa), baixa=grupo(p.tela_fina);
    const A=-1.45,B=1.22, ZF=.55, ZT=-.66;
    const inclina=x=>-.161*x;
    const alturas=[2.08,1.48];
    for(const y of alturas){
      barra(quadro,amarelo,.066,.085,[A,y+inclina(A),ZF],[B,y+inclina(B),ZF]);
      barra(quadro,petroleo,.18,.12,[A,y+inclina(A),ZT],[B,y+inclina(B),ZT]);
      for(let j=0;j<7;j++){
        const x=A+.12+j*.385;
        parafuso(quadro,x,y+inclina(x),ZF+.056,'z',.034);
      }
    }
    for (const x of [A, -.53,.37,B]) for(const z of [ZF,ZT]) {
      barra(quadro,salvia,.11,.12,[x,1.45+inclina(x),z],[x,2.14+inclina(x),z]);
    }
    const grades=[{q:alta,y:alturas[0],nx:10,nz:5,cor:metal,d:.043},
      {q:baixa,y:alturas[1],nx:17,nz:8,cor:0xaec4b7,d:.023}];
    for(const {q,y,nx,nz,cor,d} of grades){
      for(let i=0;i<nx;i++){
        const x=lerp(A,B,i/(nx-1));
        barra(q,cor,d,d,[x,y+inclina(x),ZT],[x,y+inclina(x),ZF]);
      }
      for(let j=0;j<nz;j++){
        const z=lerp(ZT,ZF,j/(nz-1));
        barra(q,cor,d,d,[A,y+inclina(A),z],[B,y+inclina(B),z]);
      }
      for (const x of [-.93,-.10,.73]){
        barra(q,salvia,.081,.075,[x,y+inclina(x)-.074,ZT],[x,y+inclina(x)-.074,ZF]);
      }
    }
    const mot=grupo(p.vibrador,.10,2.41,.05);
    caixa(mot,petroleo,.63,.115,.61,0,-.11,0);
    for(const z of [-.31,.30]) barra(mot,salvia,.12,.11,[-.29,-.33,z],[.24,-.13,z]);
    const eixo=motor(mot,0,.095,.02,.232,.51,'z');
    const volante=grupo(mot,0,.095,.44);
    cilindro(volante,metal,.112,.097,0,0,0,'z');
    perfil(volante,cobre,[[-.20,-.06],[-.16,-.17],[.02,-.18],[.082,-.08],[.05,.045],[-.067,.11],[-.17,.065]],.04,.063);
    for(const xy of [[-.12,-.10],[.014,-.087]]) parafuso(volante,...xy,.129,'z',.030);
    anel(mot,amarelo,.267,.021,0,.095,.43);

    function calha(q,x,y,z,giro,w,d,cor){
      const canto=grupo(q,x,y,z);
      canto.rotation.z=giro;
      caixa(canto,cor,w,.078,d,0,0,0);
      for(const lado of [-1,1]){
        caixa(canto,salvia,w,.163,.055,0,.052,lado*d/2);
        caixa(canto,amarelo,w,.028,.065,0,.135,lado*d/2);
      }
      for(let j=0;j<4;j++) caixa(canto,metal,.028,.034,d-.04,(j-1.5)*w*.215,.055,0);
      return canto;
    }
    calha(p.descarga_grossa,1.69,1.78,-.19,-.28,1.04,1.0,petroleo);
    calha(p.descarga_media,1.69,1.175,-.14,-.29,1.03,1.01,salvia);
    const finos=calha(p.descarga_fina,.19,.72,.17,-.12,2.54,.90,petroleo);
    finos.rotation.y=-.11;
    finos.rotation.x=.16;
    const bicoFino=calha(p.descarga_fina,1.31,.45,.64,-.23,.81,.53,metal);
    bicoFino.rotation.y=-.30;
    const agulha=medidor(p.indicador,-1.10,2.90,.49,.224);
    barra(p.indicador,petroleo,.081,.09,[-1.21,2.34,.47],[-1.10,2.89,.43]);

    const mineral=[0x876c59,0xad8c72,0xceb38a];
    const grupos=mineral.map(c=>pontos(p.fluxo,12,c,lasca,0));
    const trilhas=[
      curva([[-1.94,2.87,.11],[-1.35,2.44,.11],[-.38,2.28,.10],[.76,2.13,.10],[1.48,1.96,.11],[2.09,1.71,.10]]),
      curva([[-1.88,2.86,.02],[-1.23,2.42,.02],[-.67,2.30,.02],[-.61,1.75,.04],[.43,1.54,.04],[1.31,1.42,.04],[2.10,1.11,.04]]),
      curva([[-1.93,2.86,.25],[-1.26,2.46,.25],[-.77,2.33,.25],[-.76,1.75,.27],[-.29,1.67,.27],[-.21,.82,.31],[.68,.76,.47],[1.61,.50,.60]]),
    ];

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
      for(const q of [quadro,alta,baixa]){
        q.position.set(.025*Math.cos(e.fase)*(e.ativo?1:0),e.deslocamento,0);
      }
      mot.position.set(.10+quadro.position.x,2.41+e.deslocamento,.05);
      molas.forEach(q=>{q.scale.y=1+e.deslocamento/.42;});
      eixo.rotation.y=e.fase;
      volante.rotation.z=e.fase;
      lerMedidor(agulha,e.nivel);
      const v=new T.Vector3();
      grupos.forEach((lista,k)=>lista.forEach((m,i)=>{
        const u=ciclo(e.tempo*(.34+.03*k)+i/lista.length+.036*k);
        trilhas[e.falhou&&k===2?1:k].getPointAt(u,v);
        const pulo=Math.abs(Math.sin(e.fase*.78+i*2.81))*(.055+.016*k);
        mover(m,v.x,v.y+pulo,v.z+.10*Math.sin(i*2.4+k),(.118-.033*k)*(1+.24*((7*i)%5)/4),u*10+i,e.ativo,.82,.98);
      }));
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "saida_grossa", "saida_media", "saida_fina"]);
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
;(function(){const a=window["MPM03036PeneiraVibratoriaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03036PeneiraVibratoriaV1"]=a;})();
;(function(){if(typeof K["MPM03036PeneiraVibratoriaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03036PeneiraVibratoriaV1",true);
