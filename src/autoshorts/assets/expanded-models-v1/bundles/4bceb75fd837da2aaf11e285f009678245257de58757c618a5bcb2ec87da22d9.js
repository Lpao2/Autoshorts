;(function(){if(Object.hasOwn(K,"MPM03054FossaSepticaFiltroV1")||Object.hasOwn(window,"MPM03054FossaSepticaFiltroV1"))throw Error("Expanded namespace occupied: "+"MPM03054FossaSepticaFiltroV1");})();
/* Acervo 3D: MPM03054FossaSepticaFiltroV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03054FossaSepticaFiltroV1 && root.MPM03054FossaSepticaFiltroV1 !== api) throw Error('namespace ocupado'); root.MPM03054FossaSepticaFiltroV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "solo", "entrada", "decantador", "transferencia", "filtro", "sumidouro", "inspecao", "indicador", "agua"]);
  const efeitos = Object.freeze(["agua"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "filtro_colmatado"]);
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
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, brasa, agua, vermelho } = C;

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
    const onda=Math.sin(tempo*1.8);
    const nivel=ativo?(falhou?.91:.70+.053*onda):.63;
    return {ativo,falhou,tempo,nivel,assenta:ativo?.53+.16*onda:.53};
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
    g.name = nome || 'MPM03054FossaSepticaFiltroV1';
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

    base(4.57,2.20);
    for(const x of [-1.79,-.70,.60,1.70]){
      caixa(p.base,petroleo,.261,.552,1.19,x,.276,-.10);
      caixa(p.base,metal,.334,.059,1.27,x,.563,-.10);
      for(const z of [-.61,.44]) parafuso(p.base,x,.602,z,'y',.036);
    }
    const cores=[0x9a7f65,0xb69b79,0x897b69,0x797f75];
    for(let j=0;j<4;j++){
      const y=.38+j*.419,a=.96-.05*j;
      perfil(p.solo,cores[j],[[a,y],[2.16,y+.048],[2.16,y+.459],[1.31,y+.42],[a,y+.445]],-.88,.85);
      for(let i=0;i<5;i++){
        const m=malha(p.solo,lasca,cores[j],1.07+i*.21,y+.10+(i%2)*.11,-.004);
        m.scale.set(.11,.079,.045);
        m.rotation.z=j+i*.95;
      }
    }
    const esquerdo=-2.04, meio=-.53, direito=.85;
    function camara(q,a,b,cor){
      caixa(q,cor,b-a+.11,1.68,.16,(a+b)/2,1.48,-.67);
      caixa(q,cor,b-a+.11,.148,1.30,(a+b)/2,.644,-.07);
      for(const x of [a,b]){
        caixa(q,cor,.115,1.68,1.29,x,1.49,-.071);
        barra(q,amarelo,.053,.064,[x,.641,.602],[x,2.316,.602]);
        for(const y of [.82,1.32,1.86,2.22]) parafuso(q,x,y,.635,'z',.030);
      }
      for(const y of [.658,2.33]) caixa(q,amarelo,b-a,.055,.068,(a+b)/2,y,.591);
    }
    camara(p.decantador,esquerdo,meio,salvia);
    camara(p.filtro,meio+.11,direito,metal);
    caixa(p.decantador,0x8d795e,1.38,.16,1.07,-1.28,.781,.015);
    for(let i=0;i<16;i++){
      const x=-1.95+(i%6)*.234,z=-.41+.325*Math.floor(i/6);
      const m=malha(p.decantador,lasca,[0x907359,0xa28565,0x776e5c][i%3],x,.872,z);
      m.rotation.set(i*.30,i*.54,i*.69);
      m.scale.set(.125,.064,.107);
    }
    const espessa=grupo(p.decantador,-1.29,1.91,-.067);
    for(let i=0;i<10;i++){
      const x=-.59+(i%5)*.29,z=-.34+Math.floor(i/5)*.60;
      const m=malha(espessa,lasca,0xc1a587,x,0,z);
      m.rotation.y=i*.95;m.scale.set(.167,.039,.178);
    }
    const leito=grupo(p.filtro,.20,1.17,.01);
    caixa(leito,salvia,1.13,.054,1.00,0,-.205,.002);
    const pedra=[0xa2927b,0x819087,0xb7a888,0x988876];
    for(let i=0;i<45;i++){
      const x=-.45+(i%5)*.223,y=-.143+(Math.floor(i/5)%3)*.165,z=-.34+.322*Math.floor(i/15);
      const m=malha(leito,lasca,pedra[i%4],x,y,z);
      m.scale.set(.13,.115,.125);
      m.rotation.set(i*.61,i*1.1,i*.74);
    }
    for(let i=0;i<6;i++) caixa(leito,metal,.107,.038,1.02,-.49+i*.196,.353,0);

    const entrada=[[-2.22,2.12,.205],[-1.95,2.12,.21],[-1.82,2.07,.22],[-1.80,1.79,.22],[-1.79,1.56,.22]];
    tubo(p.entrada,metal,.075,entrada);
    tubo(p.entrada,salvia,.057,[[-1.80,2.08,.222],[-1.81,2.29,.224]]);
    anel(p.entrada,amarelo,.082,.023,-1.81,2.28,.225,'y');
    const transf=[[-.79,1.77,.024],[-.78,2.15,.004],[-.60,2.19,.016],[-.35,2.14,.020],[-.24,1.45,.011],[-.19,.97,.025],[.17,.94,.083]].map(([x,y,z])=>[x,y,z+.42]);
    tubo(p.transferencia,cobre,.061,transf,{},35);
    for(const [x,y,z] of [transf[1],transf[4]]) anel(p.transferencia,amarelo,.075,.018,x,y,z,'y');
    const saida=[[.21,1.45,.45],[.42,1.87,.45],[.65,1.97,.42],[1.03,1.97,.29],[1.29,1.85,.28],[1.48,1.69,.27]];
    tubo(p.filtro,metal,.056,saida,{},32);
    for(const x of [.43,.68,.90]) parafuso(p.filtro,x,1.976,.45);

    const SX=1.53, SZ=.28;
    const po=malha(p.sumidouro,new T.CylinderGeometry(.51,.51,1.42,30,1,true,Math.PI/2,Math.PI),
      salvia,SX,1.19,SZ,{side:T.DoubleSide});
    po.castShadow=true;
    for(const y of [.51,.91,1.29,1.88]){
      anel(p.sumidouro,y===1.88?amarelo:metal,.516,.034,SX,y,SZ,'y',Math.PI);
    }
    for(const x of [SX-.514,SX+.514]){
      barra(p.sumidouro,amarelo,.057,.064,[x,.485,SZ],[x,1.913,SZ]);
    }
    for(let i=0;i<14;i++){
      const a=.12+(i%5)*.61;
      const x=SX+.438*Math.cos(a),y=.69+Math.floor(i/5)*.40,z=SZ-.346*Math.sin(a);
      const o=cilindro(p.sumidouro,escuro,.041,.019,x,y,z,'z',.041,10);
      o.rotation.y=a-.38;
    }
    for(let i=0;i<17;i++){
      const x=SX-.44+(i%6)*.173,y=.476+(i%3)*.039,z=SZ-.32+Math.floor(i/6)*.23;
      const m=malha(p.sumidouro,lasca,pedra[i%4],x,y,z);
      m.scale.set(.124,.084,.105);m.rotation.set(i,i*.43,i*.92);
    }
    for(const [x,r] of [[-1.25,.36],[.20,.31]]){
      cilindro(p.inspecao,salvia,r,.22,x,2.43,-.137);
      anel(p.inspecao,amarelo,r,.027,x,2.526,-.137,'y');
      const q=grupo(p.inspecao,x,2.594,-.137);
      cilindro(q,petroleo,r+.037,.108,0,0,0);
      for(let i=0;i<4;i++) caixa(q,metal,.061,.037,.42,(-1.5+i)*.121,.072,.012);
      barra(q,amarelo,.050,.061,[-.11,.119,.06],[.11,.119,.06]);
    }
    const agulha=medidor(p.indicador,-.99,2.96,.44,.211);
    barra(p.indicador,petroleo,.073,.082,[-.99,2.39,.36],[-.99,2.94,.42]);

    const liquido=caixa(p.agua,0xb2b582,1.37,1.50,1.05,-1.29,1.49,.059,{...vidro,opacity:.37});
    const filtroLiquido=caixa(p.agua,0x91a98c,1.21,1.38,1.00,.184,1.40,.049,{...vidro,opacity:.36});
    const a=pontos(p.agua,17,0xbcad7e), b=pontos(p.agua,22,0xb4cfac), fim=pontos(p.agua,17,agua);
    const lodo=pontos(p.agua,20,0x9d7857,lasca,0);
    const entradaC=curva(entrada.map(([x,y,z])=>[x,y,z+.085]));
    const filtroC=curva([...transf.map(([x,y,z])=>[x,y,z+.063]),...saida]);
    const saidaC=curva([...saida,[1.55,1.19,.55],[1.65,.67,.55],[1.96,.53,.57],[2.18,.43,.57]]);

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
      liquido.scale.y=e.nivel;
      liquido.position.y=.746+1.50*e.nivel/2;
      filtroLiquido.scale.y=e.falhou?.64:.85;
      filtroLiquido.position.y=.721+1.38*filtroLiquido.scale.y/2;
      espessa.position.y=.77+1.50*e.nivel;
      lerMedidor(agulha,e.nivel);
      percorrer(a,entradaC,e.tempo*.44,.032,e.ativo);
      percorrer(b,filtroC,e.tempo*(e.falhou?.09:.33),.036,e.ativo);
      percorrer(fim,saidaC,e.tempo*(e.falhou?.12:.43),.034,e.ativo&&(!e.falhou||ciclo(e.tempo*.29)<.19));
      lodo.forEach((m,i)=>{
        const u=ciclo(e.tempo*.29+i/20),x=-1.85+.22*((i*7)%6);
        mover(m,x+.048*Math.sin(u*5+i),lerp(1.74,.88,u*u),.37+.171*Math.sin(i*2.4),.036+.014*(i%3),u*4,e.ativo,.75,1.12);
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
;(function(){const a=window["MPM03054FossaSepticaFiltroV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03054FossaSepticaFiltroV1"]=a;})();
;(function(){if(typeof K["MPM03054FossaSepticaFiltroV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03054FossaSepticaFiltroV1",true);
