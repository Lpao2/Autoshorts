;(function(){if(Object.hasOwn(K,"MPM03041FornoTunelPaesV1")||Object.hasOwn(window,"MPM03041FornoTunelPaesV1"))throw Error("Expanded namespace occupied: "+"MPM03041FornoTunelPaesV1");})();
/* Acervo 3D: MPM03041FornoTunelPaesV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03041FornoTunelPaesV1 && root.MPM03041FornoTunelPaesV1 !== api) throw Error('namespace ocupado'); root.MPM03041FornoTunelPaesV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "alimentacao", "esteira", "zona_expansao", "zona_coccao", "zona_douramento", "exaustao", "acionamento", "descarga", "termometros", "paes", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'aquecimento_final_fraco']);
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
    const temp=[.47,.74,falhou?.37:.91].map((n,i)=>ativo?n+.055*Math.sin(tempo*1.45+i*.71):.13);
    return {ativo,falhou,tempo,temp,giro:tempo*3.7};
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
    g.name = nome || 'MPM03041FornoTunelPaesV1';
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

    base(4.80,1.98);
    const Y=1.31,Z=.14,R=.16,E=1.92;
    for(const x of [-1.85,-.58,.63,1.84]) {
      caixa(p.base,petroleo,.16,1.06,.30,x,.686,-.45);
      caixa(p.base,metal,.38,.04,.40,x,.206,-.45);
      parafuso(p.base,x,.235,-.28,'y');
      barra(p.base,salvia,.09,.11,[x,.75,-.45],[x*.78,.31,-.51]);
    }
    caixa(p.base,salvia,3.88,.10,.66,0,.94,-.41);
    const entrada=grupo(p.alimentacao,-2.11,1.40,Z);
    caixa(entrada,metal,.45,.085,.91,0,0,0);
    for(const z of [-.43,.43]) {
      caixa(entrada,salvia,.42,.162,.058,0,.073,z);
      caixa(entrada,amarelo,.42,.035,.062,0,.155,z);
    }
    const guia=grupo(entrada,0,.195,0);
    cilindro(guia,metal,.074,.79,0,0,0,'z');
    for(const z of [-.30,-.13,.13,.30]) anel(guia,salvia,.070,.014,0,0,z);

    for (const y of [Y-R-.032,Y+R-.035]) caixa(p.esteira,0x516864,3.91,.055,.89,0,y,Z);
    const tambores=[];
    for(const x of [-E,E]){
      const q=grupo(p.esteira,x,Y,Z);
      tambores.push(q);
      cilindro(q,petroleo,R,.95,0,0,0,'z');
      for(const z of [-.43,.43]) anel(q,metal,.151,.021,0,0,z);
      caixa(q,amarelo,.051,.222,.023,.04,0,.490);
      parafuso(p.esteira,x,Y,Z+.52,'z',.060);
    }
    const taliscas=Array.from({length:39},(_,i)=>caixa(p.esteira,i%4===0?metal:salvia,.139,.034,.92,0,0,0));
    for(const z of [-.38,.64]){
      barra(p.esteira,petroleo,.078,.081,[-1.94,1.22,z],[1.96,1.22,z]);
      for(const x of [-1.61,-.92,-.23,.45,1.12,1.79]) parafuso(p.esteira,x,1.23,z+.052,'z',.031);
    }

    const zonas=[p.zona_expansao,p.zona_coccao,p.zona_douramento], tons=[0x9bb9ad,0x718f80,0x516d63];
    const vents=[];
    for(let i=0;i<3;i++){
      const x=-1.01+i*1.01,q=zonas[i];
      caixa(q,tons[i],.963,.97,.105,x,2.01,-.56);
      caixa(q,tons[i],.99,.129,1.13,x,2.52,-.020);
      caixa(q,petroleo,.99,.106,.13,x,1.45,-.484);
      barra(q,amarelo,.063,.066,[x-.47,2.51,.567],[x+.47,2.51,.567]);
      for(const dx of [-.42,.42]){
        barra(q,amarelo,.056,.061,[x+dx,1.53,.566],[x+dx,2.49,.566]);
        parafuso(q,x+dx,1.57,.611);
        parafuso(q,x+dx,2.43,.611);
      }
      for (const dx of [-.32,-.16,0,.16,.32]) caixa(q,petroleo,.061,.19,.039,x+dx,2.38,-.484);
      const serp=Array.from({length:19},(_,j)=>[x-.36+j*.04,2.36+.036*Math.sin(j*.85),.33-.095*Math.sin(j*.68)]);
      tubo(q,i===0?amarelo:laranja,.029,serp,{},22);
      const fan=grupo(q,x,2.07,-.449);
      vents.push(fan);
      cilindro(q,petroleo,.189,.071,x,2.07,-.494,'z');
      anel(q,metal,.192,.019,x,2.07,-.445);
      for(let k=0;k<4;k++){
        const a=grupo(fan);
        a.rotation.z=k*TAU/4;
        caixa(a,creme,.054,.135,.027,.035,.085,0);
      }
      cilindro(fan,cobre,.042,.035,0,0,.021,'z');
    }

    tubo(p.exaustao,metal,.088,[[-.99,2.58,-.28],[-1.0,2.82,-.28],[-.82,2.96,-.28],[.79,2.96,-.28],
      [1.03,2.96,-.28],[1.13,3.18,-.28]]);
    for(const x of [0,.99]){
      tubo(p.exaustao,salvia,.067,[[x,2.57,-.27],[x,2.79,-.27],[x+.12,2.94,-.275]],{},12);
      anel(p.exaustao,amarelo,.075,.018,x,2.64,-.27,'y');
    }
    cilindro(p.exaustao,petroleo,.153,.051,1.14,3.228,-.28);

    const redutor=motor(p.acionamento,1.68,.907,.39,.205,.37,'z');
    caixa(p.acionamento,petroleo,.31,.34,.25,1.81,1.09,.49);
    tubo(p.acionamento,cobre,.041,[[1.74,.89,.625],[1.89,.91,.65],[2.02,1.12,.68],[1.92,1.33,.66]]);
    const polia=grupo(p.acionamento,1.92,1.30,.70);
    anel(polia,metal,.111,.022,0,0,0);
    caixa(polia,amarelo,.034,.203,.056,0,0,.023);

    const desc=grupo(p.descarga,2.10,1.35,Z);
    desc.rotation.z=-.18;
    const rolos=[];
    for(let i=0;i<4;i++){
      const q=grupo(desc,-.17+i*.113,0,0);
      rolos.push(q);
      cilindro(q,metal,.049,.90,0,0,0,'z');
      caixa(q,amarelo,.027,.030,.025,0,.035,.464);
    }
    for(const z of [-.465,.465]) caixa(desc,salvia,.47,.121,.071,0,0,z);

    const agulhas=zonas.map((_,i)=>{
      const x=-1.01+i*1.01;
      barra(p.termometros,petroleo,.065,.083,[x,2.50,.43],[x,2.85,.54]);
      return medidor(p.termometros,x,2.86,.58,.186);
    });
    const corPaes=[0xd5b698,0xddbaa0,0xe0b483,0xd6a16c,0xd19054,0xb87a45,0xa96737];
    const paes=Array.from({length:8},(_,i)=>{
      const q=grupo(p.paes), topo=malha(q,esfera,corPaes[0],0,.029,0);
      topo.scale.set(.184,.123,.129);
      for(const x of [-.055,.078]){
        const risco=caixa(q,0xf0d0a5,.022,.017,.132,x,.142,0);
        risco.rotation.y=-.40;
      }
      return {q,topo};
    });
    const tonsAr=[amarelo,laranja,brasa];
    const arQuente=tonsAr.map(c=>pontos(p.fluxo,14,c,esfera,.32));
    const voltas=4*E+TAU*R;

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
      const dist=e.tempo*.84;
      const rot=e.giro;
      for(const q of tambores) q.rotation.z=-rot;
      guia.rotation.z=-rot;
      redutor.rotation.y=rot*2.1;
      polia.rotation.z=-rot;
      for(const q of rolos) q.rotation.z=-rot;
      taliscas.forEach((m,i)=>{
        const u=ciclo(i/taliscas.length+dist/voltas)*voltas;
        if(u<2*E){
          m.position.set(-E+u,Y+R,Z);m.rotation.z=0;
        } else if(u<2*E+Math.PI*R){
          const a=(u-2*E)/R;
          m.position.set(E+R*Math.sin(a),Y+R*Math.cos(a),Z);m.rotation.z=-a;
        } else if(u<4*E+Math.PI*R){
          m.position.set(E-(u-2*E-Math.PI*R),Y-R,Z);m.rotation.z=Math.PI;
        } else {
          const a=(u-4*E-Math.PI*R)/R;
          m.position.set(-E-R*Math.sin(a),Y-R*Math.cos(a),Z);m.rotation.z=Math.PI-a;
        }
      });
      vents.forEach((q,i)=>{q.rotation.z=e.tempo*(6.1+i*1.25);});
      agulhas.forEach((q,i)=>lerMedidor(q,e.temp[i]));
      paes.forEach(({q,topo},i)=>{
        const u=ciclo(i/paes.length+dist/4.51);
        const grau=clamp((u-.16)/.78)*(e.falhou?.63:1);
        q.position.set(-2.22+u*4.46,1.493-.09*clamp((u-.92)/.08),Z+.22*(i%2?1:-1));
        q.scale.set(.84+.23*grau,.63+.75*clamp(grau*1.75),.81+.24*grau);
        q.rotation.y=.12*Math.sin(i*2);
        const cor=corPaes[Math.round(grau*(corPaes.length-1))];
        const chave=JSON.stringify([cor,{}]);
        if(!mats.has(chave)) mats.set(chave,new T.MeshStandardMaterial({color:cor,roughness:.73,metalness:.08}));
        topo.material=mats.get(chave);
      });
      arQuente.forEach((lista,k)=>lista.forEach((m,i)=>{
        const u=ciclo(e.tempo*(.52+.09*k)+i/14);
        const a=TAU*u;
        mover(m,-1.01+k*1.01+.34*Math.sin(a),1.91+.31*Math.cos(a),
          .20+.18*Math.sin(i*2.23+a),.026+.014*(i%3),a,e.ativo&&!(e.falhou&&k===2));
      }));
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
;(function(){const a=window["MPM03041FornoTunelPaesV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03041FornoTunelPaesV1"]=a;})();
;(function(){if(typeof K["MPM03041FornoTunelPaesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03041FornoTunelPaesV1",true);
