;(function(){if(Object.hasOwn(K,"MPM03037ProspeccaoSismicaV1")||Object.hasOwn(window,"MPM03037ProspeccaoSismicaV1"))throw Error("Expanded namespace occupied: "+"MPM03037ProspeccaoSismicaV1");})();
/* Acervo 3D: MPM03037ProspeccaoSismicaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03037ProspeccaoSismicaV1 && root.MPM03037ProspeccaoSismicaV1 !== api) throw Error('namespace ocupado'); root.MPM03037ProspeccaoSismicaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "camadas", "chassi", "cabine", "vibrador", "placa", "geofones", "sismograma", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'geofone_desligado']);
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
    const u=ciclo(tempo/5.5+.12);
    const contato=clamp(u/.16)*clamp((1-u)/.11);
    const vibra=ativo && u>.16 && u<.49;
    const pulse=clamp((u-.16)/.77);
    return { ativo, falhou, tempo, u, contato, vibra, pulse, curso: vibra ? .041*Math.sin(tempo*32) : 0 };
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
    g.name = nome || 'MPM03037ProspeccaoSismicaV1';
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

    base(4.60,2.06);
    const cores=[0xb6a188,0x978070,0x788c83,0xb29b85,0x63746b];
    const alturas=[1.49,1.24,.97,.71,.47,.23];
    const desloc=[0,.079,-.037,.054,-.039,0];
    const xs=[-2.10,-1.23,-.52,.34,1.27,2.10];
    for(let i=0;i<cores.length;i++){
      const limite=(k,j)=>[xs[j],alturas[k]+desloc[j]*(k?1:.22)];
      const pts=xs.map((_,j)=>limite(i,j)).concat(xs.map((_,j)=>limite(i+1,xs.length-1-j)));
      perfil(p.camadas,cores[i],pts,-.73,1.05);
      for(let j=0;j<xs.length-1;j++){
        const a=limite(i+1,j),b=limite(i+1,j+1);
        barra(p.camadas,i===2?amarelo:cores[(i+1)%cores.length],.029,.036,[a[0],a[1]+.014,.335],[b[0],b[1]+.014,.335]);
      }
      for(let j=0;j<5;j++){
        const m=malha(p.camadas,lasca,cores[i],-1.75+j*.78+(i%2)*.08,alturas[i]-.127,.349);
        m.rotation.z=i*3.1+j;
        m.scale.set(.10,.038,.022);
      }
    }
    for(const x of [-2.08,2.08]) barra(p.base,amarelo,.042,.063,[x,.24,.343],[x,1.48,.343]);

    // Caminhão genérico: pneus, caixas do chassi e cabine no extremo esquerdo.
    const truck=grupo(p.chassi,-1.04,1.92,-.15);
    caixa(truck,petroleo,1.96,.20,.68,0,0,0);
    caixa(truck,salvia,1.93,.11,.76,0,.144,0);
    caixa(truck,cobre,.44,.23,.27,-.04,-.043,.35);
    for(const x of [-.70,.60]) {
      cilindro(truck,metal,.056,.88,x,-.159,0,'z');
      for(const z of [-.41,.41]){
        cilindro(truck,escuro,.262,.176,x,-.159,z,'z',.262,30);
        cilindro(truck,metal,.134,.192,x,-.159,z,'z');
        anel(truck,salvia,.178,.026,x,-.159,z+Math.sign(z)*.089);
        for(let i=0;i<6;i++){
          const a=i*TAU/6;
          parafuso(truck,x+.086*Math.cos(a),-.159+.086*Math.sin(a),z+Math.sign(z)*.103,'z',.023);
        }
      }
    }
    const cab=grupo(p.cabine,-1.72,2.13,-.15);
    perfil(cab,amarelo,[[-.32,-.05],[.36,-.05],[.36,.53],[-.17,.53],[-.32,.36]],-.37,.74);
    perfil(cab,0x557878,[[-.26,.16],[.20,.16],[.20,.45],[-.14,.45],[-.26,.33]],.377,.023);
    caixa(cab,metal,.08,.225,.64,-.336,.085,0);
    for(let i=0;i<4;i++) caixa(cab,escuro,.029,.024,.56,-.382,.019+i*.046,0);
    caixa(cab,petroleo,.51,.053,.74,-.012,.56,0);
    for(const z of [-.255,.255]){
      caixa(cab,creme,.063,.083,.139,-.381,.202,z);
      barra(cab,petroleo,.034,.038,[-.26,.29,z*1.42],[-.30,.36,z*1.87]);
      caixa(cab,metal,.077,.102,.056,-.29,.394,z*1.87);
    }
    caixa(cab,cobre,.116,.032,.039,.22,.048,.386);

    caixa(p.vibrador,salvia,.89,.165,.72,-.61,2.15,-.14);
    for(const x of [-.98,-.29]) {
      caixa(p.vibrador,petroleo,.11,.50,.22,x,2.43,-.35);
      cilindro(p.vibrador,salvia,.074,.33,x,2.14,.18);
      anel(p.vibrador,metal,.078,.022,x,2.01,.18,'y');
      parafuso(p.vibrador,x,2.55,-.226);
    }
    caixa(p.vibrador,amarelo,.85,.102,.45,-.64,2.68,-.24);
    const massa=grupo(p.vibrador,-.63,2.42,.25);
    cilindro(massa,cobre,.189,.126,0,0,0,'z');
    caixa(massa,amarelo,.075,.235,.096,.029,.014,.088);
    tubo(p.vibrador,petroleo,.031,[[-.92,2.62,-.18],[-.78,2.78,.01],[-.46,2.75,.02],[-.38,2.49,.02]]);

    const placa=grupo(p.placa,-.63,0,.185);
    caixa(placa,cobre,.74,.080,.54,0,0,0);
    caixa(placa,amarelo,.70,.043,.52,0,.047,0);
    for(const x of [-.26,.25]) {
      cilindro(placa,metal,.050,.47,x,.28,0);
      parafuso(placa,x,.092,.16,'y');
    }
    const escalaSensor=[.40,.99,1.57], LEDs=[];
    for(const x of escalaSensor){
      cilindro(p.geofones,metal,.039,.175,x,1.51,.29);
      cilindro(p.geofones,salvia,.135,.163,x,1.664,.29,'y',.111,14);
      anel(p.geofones,amarelo,.115,.021,x,1.731,.29,'y');
      LEDs.push(cilindro(p.geofones,azul,.039,.031,x,1.762,.29,'y',.038,14,{emissive:azul,emissiveIntensity:.34}));
      tubo(p.geofones,escuro,.019,[[x,1.65,.20],[x+.08,1.53,.08],[lerp(x,1.76,.55),1.52,-.10],[1.76,1.55,-.11]],{},12);
    }

    const painel=grupo(p.sismograma,1.16,2.33,.32);
    caixa(painel,petroleo,1.42,.855,.17,0,0,0);
    caixa(painel,0x405b59,1.23,.660,.025,0,0,.099);
    for(const x of [-.65,.65]) for(const y of [-.37,.37]) parafuso(painel,x,y,.104,'z',.031);
    for(const x of [-.51,-.26,0,.26,.51]) caixa(painel,salvia,.010,.622,.015,x,0,.119);
    const canais=[azul,amarelo,laranja].map((cor,i)=>{
      const y=.213-i*.211;
      caixa(painel,salvia,1.17,.010,.015,0,y,.119);
      return Array.from({length:17},(_,j)=>caixa(painel,cor,.067,.021,.021,-.555+j*.065,y,.138));
    });
    for(const x of [.87,1.45]) barra(p.sismograma,petroleo,.088,.104,[x,1.50,.12],[x,2.00,.28]);
    const agulha=medidor(p.indicador,.18,2.97,.32,.231);
    barra(p.indicador,salvia,.08,.09,[.52,2.65,.26],[.18,2.96,.28]);
    const sinais=escalaSensor.map((x,i)=>curva([[-.63,1.48,.392],[-.63+.08*i,1.12,.395],
      [-.44+i*.30,.64-.096*i,.395],[-.12+i*.47,.84,.395],[x,1.49,.405]]));
    const caminhos=sinais.map((_,i)=>pontos(p.fluxo,10,[azul,amarelo,laranja][i],esfera,.46));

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
      placa.position.y=1.67-.14*e.contato+e.curso;
      massa.rotation.z=e.vibra?e.tempo*26:0;
      lerMedidor(agulha,e.vibra?.69+e.curso*3.1:.12*e.contato);
      const v=new T.Vector3();
      caminhos.forEach((lista,i)=>lista.forEach((m,j)=>{
        const u=e.pulse*1.35-i*.12-j*.064;
        sinais[i].getPointAt(clamp(u),v);
        mover(m,v.x,v.y,v.z,.031+.007*(j%3),u*6,e.ativo&&u>0&&u<1);
      }));
      const sinal=(x,i)=>{
        const d=x-(.47+i*.075);
        return d<0 ? 0 : Math.sin(d*92-i*.34)*Math.exp(-d*8)*.083;
      };
      canais.forEach((linha,i)=>linha.forEach((m,j)=>{
        const u=j/17,v=(j+1)/17;
        const ligado=e.ativo&&!(e.falhou&&i===2);
        const a=ligado&&u<e.pulse*1.24?sinal(u,i):0;
        const b=ligado&&v<e.pulse*1.24?sinal(v,i):0;
        m.position.y=.213-i*.211+(a+b)/2;
        m.rotation.z=Math.atan2(b-a,.065);
        m.scale.x=Math.hypot(b-a,.065)/.065;
      }));
      LEDs.forEach((m,i)=>{m.visible=e.ativo&&!(e.falhou&&i===2);});
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["fonte", "recepcao"]);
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
;(function(){const a=window["MPM03037ProspeccaoSismicaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03037ProspeccaoSismicaV1"]=a;})();
;(function(){if(typeof K["MPM03037ProspeccaoSismicaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03037ProspeccaoSismicaV1",true);
