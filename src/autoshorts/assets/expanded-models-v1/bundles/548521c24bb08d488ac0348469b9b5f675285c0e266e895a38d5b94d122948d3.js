;(function(){if(Object.hasOwn(K,"MPM03056TearCartoesPerfuradosV1")||Object.hasOwn(window,"MPM03056TearCartoesPerfuradosV1"))throw Error("Expanded namespace occupied: "+"MPM03056TearCartoesPerfuradosV1");})();
/* Acervo 3D: MPM03056TearCartoesPerfuradosV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03056TearCartoesPerfuradosV1 && root.MPM03056TearCartoesPerfuradosV1 !== api) throw Error('namespace ocupado'); root.MPM03056TearCartoesPerfuradosV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "estrutura", "cartoes", "leitor", "ganchos", "urdidura", "lancadeira", "batente", "tecido", "indicador"]);
  const efeitos = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "cartao_travado"]);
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
    const linhas=[[1,0,1,0,1,0,1,0],[0,1,1,0,0,1,1,0],[1,1,0,0,0,0,1,1],[0,1,0,1,0,1,0,1]];
    const passo=falhou?.20:.14+tempo*.72;
    const linha=linhas[Math.floor(passo)%linhas.length];
    const u=ciclo(passo);
    const avanco=clamp((u-.03)/.20);
    const abre=clamp((u-.23)/.13)*clamp((.78-u)/.19);
    const leva=clamp((u-.37)/.32);
    const bate=clamp((u-.70)/.14)*clamp((.99-u)/.10);
    return {ativo,falhou,tempo,u,linha,passo,avanco,abre,leva,bate};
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
    g.name = nome || 'MPM03056TearCartoesPerfuradosV1';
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
    function perfil(q, cor, pts, z, d, op = {}, bisel = .014) {
      const forma = new T.Shape();
      pts.forEach(([x,y],i) => i ? forma.lineTo(x,y) : forma.moveTo(x,y));
      forma.closePath();
      const geo = new T.ExtrudeGeometry(forma, {
        depth:d, bevelEnabled:bisel>0, bevelThickness:bisel, bevelSize:bisel, bevelSegments:1, curveSegments:1,
      });
      return malha(q,geo,cor,0,0,z,op);
    }

    base(4.16,2.23);
    const madeira=0xa57d59, escura=0x785b46, ferro=0x485554, latao=0xbd9a61;
    for(const x of [-1.46,1.42]){
      caixa(p.estrutura,madeira,.233,3.22,.34,x,1.77,-.487);
      caixa(p.estrutura,escura,.37,.19,.53,x,.267,-.48);
      caixa(p.estrutura,madeira,.23,1.21,.30,x,.793,.59);
      for(const y of [.36,1.23,2.63,3.26]) {
        caixa(p.estrutura,ferro,.259,.083,.376,x,y,-.485);
        parafuso(p.estrutura,x,y,-.274,'z',.039);
      }
      barra(p.estrutura,madeira,.129,.165,[x,.43,.56],[x,1.40,-.51]);
      barra(p.estrutura,amarelo,.054,.061,[x,1.45,.62],[x,3.37,.62]);
    }
    for(const y of [1.33,2.65,3.40]){
      caixa(p.estrutura,madeira,3.16,.16,.36,0,y,-.443);
      caixa(p.estrutura,escura,2.94,.041,.11,0,y+.092,-.203);
    }
    caixa(p.estrutura,amarelo,2.93,.053,.067,-.01,3.39,.62);
    for(const x of [-1.43,1.43]) barra(p.estrutura,ferro,.078,.098,[x,3.40,-.40],[x,3.40,.64]);

    const NX=-.53,NY=2.87,NZ=.32;
    for(const x of [-1.16,.11]){
      anel(p.leitor,ferro,.208,.031,x,NY,-.104,'x');
      cilindro(p.leitor,latao,.104,.09,x,NY,NZ,'x');
    }
    const tambor=grupo(p.leitor,NX,NY,.05);
    caixa(tambor,madeira,1.11,.302,.302,0,0,0);
    for(const x of [-.53,.53]) caixa(tambor,latao,.076,.32,.32,x,0,0);
    cilindro(tambor,ferro,.047,1.37,0,0,0,'x');
    const banco=grupo(p.leitor,NX,2.62,.36);
    caixa(banco,ferro,1.18,.092,.134,0,0,0);
    const agulhas=Array.from({length:8},(_,i)=>{
      const q=grupo(banco,-.47+i*.134,.057,.081);
      cilindro(q,metal,.018,.23,0,0,0,'z',.018,10);
      cilindro(q,latao,.031,.069,0,0,.102,'z',.031,10);
      return q;
    });

    const padroes=[[1,0,1,0,1,0,1,0],[0,1,1,0,0,1,1,0],[1,1,0,0,0,0,1,1],[0,1,0,1,0,1,0,1]];
    const cartoes=padroes.map((padrao,i)=>{
      const q=grupo(p.cartoes,NX,2.80,.408);
      const face=new T.Shape();
      face.moveTo(-.56,-.114);face.lineTo(.56,-.114);face.lineTo(.56,.114);face.lineTo(-.56,.114);face.closePath();
      for(let k=0;k<8;k++) if(padrao[k]){
        const furo=new T.Path();furo.absarc(-.468+k*.134,0,.030,0,TAU,true);face.holes.push(furo);
      }
      const geo=new T.ExtrudeGeometry(face,{depth:.028,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,curveSegments:7});
      malha(q,geo,i%2?0xc6a582:0xe1c69c);
      for(const x of [-.545,.545]){
        anel(q,latao,.035,.009,x,.083,.04);
        caixa(q,escura,.023,.068,.033,x,.122,.034);
      }
      return q;
    });

    const DIST=1.93, Y=1.46;
    const seletores=[],fios=[];
    for(let i=0;i<8;i++){
      const x=-1.01+i*.286;
      const q=grupo(p.ganchos,x,2.31,.05);
      seletores.push(q);
      cilindro(q,latao,.022,.289,0,0,0);
      anel(q,cobre,.056,.018,0,.154,.010,'z',Math.PI*1.66);
      cilindro(q,ferro,.030,.059,0,-.156,0);
      const fio=caixa(p.urdidura,i%2?0xbda57f:creme,.024,1,.024,x,1.93,.147);
      const parte=caixa(p.urdidura,i%2?0x73939b:creme,.026,1,.026,x,Y,.42);
      const traseiro=caixa(p.urdidura,i%2?0x73939b:creme,.026,1,.026,x,Y,-.22);
      fios.push({x,fio,parte,traseiro});
    }
    for(const z of [-.52,.67]){
      cilindro(p.urdidura,latao,.091,2.41,0,Y,z,'x');
      for(const x of [-1.16,1.16]) anel(p.urdidura,amarelo,.094,.021,x,Y,z,'x');
    }
    const shuttle=grupo(p.lancadeira);
    perfil(shuttle,madeira,[[-.30,0],[-.14,.09],[.14,.09],[.30,0],[.15,-.07],[-.16,-.07]],-.112,.224);
    caixa(shuttle,escura,.272,.044,.153,0,.080,.004);
    cilindro(shuttle,latao,.068,.244,0,.102,.00,'x');
    for(let i=0;i<5;i++) anel(shuttle,creme,.061,.011,-.08+i*.041,.104,0,'x');
    const pente=grupo(p.batente,0,Y+.18,.27);
    caixa(pente,escura,2.40,.108,.115,0,.276,0);
    caixa(pente,madeira,2.41,.078,.103,0,-.116,0);
    for(let i=0;i<17;i++) caixa(pente,metal,.022,.388,.028,-1.06+.132*i,.071,0);
    for(const x of [-1.14,1.14]) {
      caixa(pente,latao,.081,.463,.097,x,.091,0);
      parafuso(pente,x,.276,.079,'z',.031);
    }
    const qTecido=grupo(p.tecido,0,1.10,.771);
    caixa(qTecido,0x75949b,2.13,.62,.039,0,0,0);
    for(let i=0;i<15;i++){
      const x=-1.027+.147*i;
      caixa(qTecido,i%3?creme:0xc38f6d,.027,.613,.022,x,0,.024);
    }
    for(let i=0;i<10;i++) caixa(qTecido,i%2?0x668087:0xc19770,2.11,.027,.026,0,-.275+i*.061,.025);
    const rolo=grupo(p.tecido,0,.774,.774);
    cilindro(rolo,madeira,.116,2.41,0,0,0,'x');
    for(const x of [-1.16,1.16]) anel(rolo,latao,.113,.028,x,0,0,'x');
    const agulha=medidor(p.indicador,1.24,2.90,.66,.204);
    barra(p.indicador,ferro,.075,.085,[1.43,2.59,.60],[1.24,2.87,.62]);
    const V=new T.Vector3(), W=new T.Vector3(), up=new T.Vector3(0,1,0);
    function ligar(m, ax,ay,az,bx,by,bz){
      m.position.set((ax+bx)/2,(ay+by)/2,(az+bz)/2);
      V.set(bx-ax,by-ay,bz-az); W.copy(V).normalize();
      m.scale.y=V.length();
      m.quaternion.setFromUnitVectors(up,W);
    }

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
      tambor.rotation.x=e.avanco*Math.PI/2;
      cartoes.forEach((q,i)=>{
        const mostrar=((i-Math.floor(e.passo))%4+4)%4;
        q.position.set(NX,3.27-(mostrar+e.avanco)*.225,.440-.041*mostrar);
        q.rotation.x=-.35*clamp(mostrar-1);
      });
      agulhas.forEach((q,i)=>{q.position.z=.082+.140*e.abre*(e.linha[i]?.22:1);});
      seletores.forEach((q,i)=>{q.position.y=2.31+.24*e.abre*e.linha[i];});
      fios.forEach(({x,fio,parte,traseiro},i)=>{
        const y=Y+.142+(e.linha[i]?1:-1)*.195*e.abre;
        ligar(fio,x,y,.15,x,seletores[i].position.y-.17,.15);
        ligar(parte,x,y,.15,x,Y,.69);
        ligar(traseiro,x,Y,-.54,x,y,.15);
      });
      shuttle.position.set(-DIST/2+DIST*(Math.floor(e.passo)%2?1-e.leva:e.leva),Y+.157,.486);
      pente.rotation.x=-e.bate*.51;
      qTecido.position.y=1.10-.041*e.bate;
      rolo.rotation.x=-e.tempo*.64;
      lerMedidor(agulha,e.abre*e.linha.reduce((a,b)=>a+b,0)/5);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada_cartoes", "saida_tecido"]);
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
;(function(){const a=window["MPM03056TearCartoesPerfuradosV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03056TearCartoesPerfuradosV1"]=a;})();
;(function(){if(typeof K["MPM03056TearCartoesPerfuradosV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03056TearCartoesPerfuradosV1",true);
