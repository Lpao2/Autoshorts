;(function(){if(Object.hasOwn(K,"MPM03051AquecedorSolarAguaV1")||Object.hasOwn(window,"MPM03051AquecedorSolarAguaV1"))throw Error("Expanded namespace occupied: "+"MPM03051AquecedorSolarAguaV1");})();
/* Acervo 3D: MPM03051AquecedorSolarAguaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03051AquecedorSolarAguaV1 && root.MPM03051AquecedorSolarAguaV1 !== api) throw Error('namespace ocupado'); root.MPM03051AquecedorSolarAguaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "telhado", "coletor", "tubos", "reservatorio", "isolamento", "subida", "retorno", "consumo", "termometro", "agua"]);
  const efeitos = Object.freeze(["agua"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "sombra"]);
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
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, laranja, brasa, azul, agua, vermelho } = C;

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
    const calor=ativo ? (falhou?.18:.70+.17*Math.sin(tempo*1.28)) : .12;
    return {ativo,falhou,tempo,calor,circula:tempo*(falhou?.105:.38)};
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
    g.name = nome || 'MPM03051AquecedorSolarAguaV1';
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

    base(4.18,2.56);
    const incl=.37, H=1.23;
    const roof=grupo(p.telhado,0,H,0);
    roof.rotation.x=incl;
    caixa(roof,0xa58167,3.72,.18,2.22,0,-.10,0);
    for(const x of [-1.55,-.92,-.31,.31,.92,1.55]){
      caixa(roof,0x896650,.098,.125,2.24,x,-.185,0);
    }
    for(let i=0;i<11;i++){
      const x=-1.71+i*.34;
      for(let j=0;j<3;j++){
        const z=-.74+j*.733;
        caixa(roof, [0xb98267,0xc19376,0xae7b64][(i+j*2)%3], .321,.075,.73,x,.019,z);
      }
      caixa(roof,0xd0a488,.073,.053,2.21,x-.16,.081,0);
    }
    caixa(roof,0xae7b64,3.80,.12,.19,0,.071,-1.10);
    for(const x of [-1.51,1.51]){
      caixa(p.base,petroleo,.187,.77,.19,x,.55,-.64);
      barra(p.base,salvia,.113,.147,[x,.27,.65],[x,1.21,-.75]);
      caixa(p.base,metal,.32,.07,.32,x,.205,-.64);
      parafuso(p.base,x,.229,-.51,'y',.034);
    }
    const placa=grupo(p.coletor,-.40,H+.184,.24);
    placa.rotation.x=incl;
    caixa(placa,petroleo,2.35,.107,1.61,0,0,0);
    caixa(placa,0x426575,2.25,.041,1.50,0,.073,0);
    for(const x of [-1.16,1.16]){
      caixa(placa,amarelo,.061,.108,1.63,x,.073,0);
      for(const z of [-.68,-.22,.22,.68]) parafuso(placa,x,.143,z,'y',.022);
    }
    for(const z of [-.794,.794]) caixa(placa,amarelo,2.32,.106,.062,0,.076,z);
    caixa(placa,0xabc7d1,2.25,.023,.39,0,.163,-.58,vidro);
    caixa(placa,amarelo,2.25,.031,.036,0,.153,-.365);
    const tubos=grupo(p.tubos,-.40,H+.184,.24);
    tubos.rotation.x=incl;
    for(const z of [-.66,.66]){
      cilindro(tubos,cobre,.069,2.14,0,.138,z,'x');
      for(const x of [-1.05,1.05]) anel(tubos,metal,.071,.018,x,.138,z,'x');
    }
    const linhas=[];
    for(let i=0;i<8;i++){
      const x=-.974+i*.278;
      cilindro(tubos,i%2?cobre:0xbb906a,.027,1.29,x,.134,0,'z',.027,12);
      for(const z of [-.61,.61]) anel(tubos,amarelo,.031,.009,x,.134,z,'z');
      const a=g.worldToLocal(tubos.localToWorld(new T.Vector3(x,.169,.66)));
      const b=g.worldToLocal(tubos.localToWorld(new T.Vector3(x,.169,-.66)));
      linhas.push([a,b]);
    }

    const TX=.14,TY=2.58,TZ=-.36,R=.49,L=2.46;
    for(const x of [-.77,.93]){
      caixa(p.reservatorio,petroleo,.24,.75,.30,x,1.86,-.37);
      barra(p.reservatorio,salvia,.096,.116,[x,1.53,-.53],[x,2.20,-.36]);
      parafuso(p.reservatorio,x,2.14,-.183);
    }
    const casca=malha(p.reservatorio,new T.CylinderGeometry(R,R,L,36,1,true,Math.PI/2,Math.PI),
      salvia,TX,TY,TZ,{side:T.DoubleSide});
    casca.rotation.z=-Math.PI/2;
    const manta=malha(p.isolamento,new T.CylinderGeometry(R-.049,R-.049,L-.06,32,1,true,Math.PI/2,Math.PI),
      creme,TX,TY,TZ+.007,{side:T.DoubleSide});
    manta.rotation.z=-Math.PI/2;
    for(const x of [TX-L/2,TX+L/2]){
      anel(p.reservatorio,amarelo,R,.033,x,TY,TZ,'x');
      cilindro(p.isolamento,creme,R-.035,.043,x,TY,TZ,'x',R-.035,32,vidro);
      for(let j=0;j<6;j++){
        const a=j*TAU/6;
        cilindro(p.reservatorio,metal,.031,.064,x,TY+.419*Math.cos(a),TZ+.419*Math.sin(a),'x',.031,6);
      }
    }
    for(const y of [TY-R,TY+R]){
      barra(p.reservatorio,amarelo,.061,.067,[TX-L/2,y,TZ],[TX+L/2,y,TZ]);
      barra(p.isolamento,creme,.046,.106,[TX-L/2+.08,y+(y>TY?-.06:.06),TZ-.021],[TX+L/2-.08,y+(y>TY?-.06:.06),TZ-.021]);
    }
    const morna=caixa(p.agua,0xe2a880,2.32,.22,.36,TX,TY+.184,TZ+.034,{...vidro,opacity:.44});
    const fria=caixa(p.agua,agua,2.32,.25,.38,TX,TY-.097,TZ+.032,{...vidro,opacity:.40});

    const quentePts=[[.62,1.77,-.28],[.77,1.82,-.14],[1.05,2.10,-.10],[1.14,2.51,-.11],
      [1.04,2.82,-.10],[.61,2.82,-.074]];
    const frioPts=[[-.55,2.37,-.03],[-1.23,2.24,-.05],[-1.54,2.06,.02],[-1.67,1.57,.24],
      [-1.69,1.27,.62],[-1.64,1.20,.86],[-1.43,1.20,.89]];
    const usoPts=[[.98,2.72,.03],[1.34,2.67,.12],[1.69,2.58,.31],[1.78,2.15,.37]];
    tubo(p.subida,cobre,.064,quentePts);
    tubo(p.retorno,salvia,.064,frioPts,{},34);
    tubo(p.consumo,metal,.069,usoPts);
    for(const [q,x,y,z,cor] of [[p.subida,1.10,2.54,-.11,laranja],[p.retorno,-1.56,1.99,.04,azul],[p.consumo,1.76,2.18,.37,amarelo]]){
      anel(q,cor,.074,.024,x,y,z,'y');
    }
    const registro=grupo(p.consumo,1.67,2.60,.33);
    cilindro(registro,cobre,.116,.14,0,0,0,'x');
    cilindro(registro,metal,.041,.17,0,.12,0);
    anel(registro,amarelo,.097,.017,0,.218,0,'y');
    caixa(registro,cobre,.18,.025,.033,0,.218,0);
    barra(p.consumo,petroleo,.083,.10,[1.76,1.01,.30],[1.76,2.08,.37]);
    const agulha=medidor(p.termometro,.95,3.2,.12,.229);
    barra(p.termometro,petroleo,.078,.089,[.94,2.91,-.12],[.95,3.18,.111]);

    const bolQuente=pontos(p.agua,16,laranja), bolFria=pontos(p.agua,21,azul), bolUso=pontos(p.agua,11,creme);
    const caminho=pts=>curva(pts.map(([x,y,z])=>[x,y,z+.061]));
    const subida=caminho(quentePts), retorno=caminho(frioPts), uso=caminho(usoPts);
    const gotas=pontos(p.agua,16,amarelo);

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
      lerMedidor(agulha,e.calor);
      morna.scale.y=.66+.51*e.calor;
      fria.scale.y=1.25-.31*e.calor;
      registro.rotation.y=.18+.31*Math.sin(e.tempo*1.6);
      percorrer(bolQuente,subida,e.circula,.038,e.ativo);
      percorrer(bolFria,retorno,e.circula,.034,e.ativo);
      percorrer(bolUso,uso,e.tempo*.4,.029,e.ativo&&ciclo(e.tempo*.28)<.73);
      gotas.forEach((m,i)=>{
        const [a,b]=linhas[i%8];
        const u=ciclo(e.circula+.12*(i%8)+.46*Math.floor(i/8));
        mover(m,lerp(a.x,b.x,u),lerp(a.y,b.y,u),lerp(a.z,b.z,u)+.026,.030,u*6,e.ativo);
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
;(function(){const a=window["MPM03051AquecedorSolarAguaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03051AquecedorSolarAguaV1"]=a;})();
;(function(){if(typeof K["MPM03051AquecedorSolarAguaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03051AquecedorSolarAguaV1",true);
