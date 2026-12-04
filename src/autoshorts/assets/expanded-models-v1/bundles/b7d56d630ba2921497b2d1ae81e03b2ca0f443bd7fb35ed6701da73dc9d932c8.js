;(function(){if(Object.hasOwn(K,"MPM03052CaixaDescargaAcopladaV1")||Object.hasOwn(window,"MPM03052CaixaDescargaAcopladaV1"))throw Error("Expanded namespace occupied: "+"MPM03052CaixaDescargaAcopladaV1");})();
/* Acervo 3D: MPM03052CaixaDescargaAcopladaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03052CaixaDescargaAcopladaV1 && root.MPM03052CaixaDescargaAcopladaV1 !== api) throw Error('namespace ocupado'); root.MPM03052CaixaDescargaAcopladaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "cisterna", "boia", "acionador", "valvula", "bacia", "sifao", "alimentacao", "indicador", "agua"]);
  const efeitos = Object.freeze(["agua"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "boia_presa"]);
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
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, brasa, azul, agua, vermelho } = C;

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
    const passo=ciclo(.10+tempo/5.7);
    const disparo=clamp((passo-.27)/.075)*clamp((.59-passo)/.075);
    const nivel=passo<.29?.90:passo<.57?lerp(.90,.22,(passo-.29)/.28):lerp(.22,.90,(passo-.57)/.43);
    const fluxo=ativo&&passo>.31&&passo<.68;
    const repoe=ativo&&(falhou||nivel<.79);
    return {ativo,falhou,tempo,passo,disparo,nivel:falhou?Math.max(nivel,.91):nivel,fluxo,repoe};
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
    g.name = nome || 'MPM03052CaixaDescargaAcopladaV1';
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

    base(3.91,2.17);
    const L=-1.28,R=-.05,Y=1.48,Z=.18;
    const porcelana=0xdfe5d9;
    // As formas curvas de louça e o reservatório aberto dividem o conjunto em dois volumes.
    caixa(p.cisterna,porcelana,1.36,1.64,.111,-.665,2.29,-.59);
    for(const x of [L,R]) {
      caixa(p.cisterna,porcelana,.123,1.62,.79,x,2.29,-.203);
      barra(p.cisterna,amarelo,.051,.062,[x,1.49,.218],[x,3.10,.218]);
      for(const y of [1.64,2.97]) parafuso(p.cisterna,x,y,.26,'z',.032);
    }
    caixa(p.cisterna,porcelana,1.42,.15,.83,-.665,3.13,-.201);
    caixa(p.cisterna,salvia,1.34,.138,.78,-.665,1.50,-.203);
    for(const y of [1.50,3.12]) caixa(p.cisterna,amarelo,1.29,.055,.066,-.67,y,.222);
    for(const x of [-1.10,-.29]){
      caixa(p.base,petroleo,.14,1.26,.20,x,.76,-.443);
      parafuso(p.base,x,1.37,-.32);
    }

    const copo=grupo(p.bacia,.40,0,.16);
    const pontosBacia=[[.46,.275],[.54,.35],[.53,.45],[.46,.52],[.40,.69],[.44,.84],[.55,.98],
      [.73,1.13],[.84,1.29],[.86,1.40],[.80,1.43],[.73,1.39],[.69,1.27],[.55,1.11],[.38,.96],[.32,.82]];
    const geo=new T.LatheGeometry(pontosBacia.map(([r,y])=>new T.Vector2(r,y)),40,Math.PI/2,Math.PI);
    const meia=malha(copo,geo,porcelana,0,0,0,{side:T.DoubleSide});
    meia.scale.set(1.16,1,.81);
    const pe=cilindro(copo,porcelana,.443,.13,0,.244,0,'y',.51,34,{});
    pe.scale.x=1.18;pe.scale.z=.81;
    const bordo=anel(copo,salvia,.827,.068,0,1.43,0,'y');
    bordo.scale.set(1.17,.85,1);
    const assento=anel(copo,porcelana,.85,.043,.01,1.515,0,'y');
    assento.scale.set(1.17,.84,1);
    for(const x of [-.97,.97]){
      tubo(copo,amarelo,.030,[[x,1.39,.006],[x*.65,.99,.024],[x*.48,.65,.018],[x*.57,.35,.012]],{},16);
    }
    for(const dx of [-.56,-.43]) cilindro(copo,metal,.057,.071,dx,1.55,-.17);

    tubo(p.alimentacao,salvia,.067,[[-1.69,.29,.21],[-1.55,.49,.15],[-1.47,.90,.05],
      [-1.22,1.27,.04],[-1.13,1.57,.0]],{},26);
    const registro=grupo(p.alimentacao,-1.49,.82,.15);
    cilindro(registro,cobre,.126,.16,0,0,0);
    cilindro(registro,metal,.047,.20,0,0,.09,'z');
    anel(registro,amarelo,.107,.021,0,0,.19);
    caixa(registro,salvia,.188,.034,.035,0,0,.196);
    anel(p.alimentacao,azul,.077,.023,-1.65,.335,.213,'x');

    const boia=grupo(p.boia,-1.084,2.81,.113);
    cilindro(p.boia,salvia,.092,1.04,-1.085,2.29,.055);
    cilindro(p.boia,metal,.148,.126,-1.087,2.804,.108,'z');
    caixa(boia,metal,.64,.038,.036,.29,0,.081);
    const flutuador=malha(boia,esfera,amarelo,.621,-.022,.086);
    flutuador.scale.set(.148,.143,.131);
    anel(boia,cobre,.132,.015,.621,-.022,.086);
    parafuso(p.boia,-1.085,2.801,.198,'z',.051);

    const H=-.35;
    cilindro(p.valvula,petroleo,.205,.095,H,1.609,.075);
    anel(p.valvula,metal,.176,.027,H,1.665,.075,'y');
    cilindro(p.valvula,salvia,.063,1.11,-.185,2.170,-.174,'y',.063,22);
    anel(p.valvula,amarelo,.066,.022,-.185,2.72,-.174,'y');
    const obturador=grupo(p.valvula,H,1.665,.075);
    cilindro(obturador,cobre,.159,.068,0,0,0);
    cilindro(obturador,metal,.048,.15,0,.10,0);
    anel(obturador,petroleo,.145,.020,0,-.02,0,'y');
    const manga=grupo(p.acionador,-.40,3.24,.003);
    cilindro(manga,metal,.091,.088,0,0,0);
    anel(manga,amarelo,.103,.019,0,.038,0,'y');
    const elo=grupo(p.acionador,-.57,2.991,.039);
    barra(elo,cobre,.051,.048,[-.293,0,0],[.26,0,0]);
    parafuso(elo,0,0,.038,'z',.045);
    const tirante=caixa(p.acionador,metal,.026,1,.030,H,2.32,.16);

    const sifaoPts=[[.48,1.11,.34],[.43,.83,.41],[.57,.61,.48],[.84,.67,.59],[1.07,1.04,.59],
      [1.25,1.07,.59],[1.45,.77,.59],[1.57,.41,.58],[1.76,.39,.58]];
    tubo(p.sifao,porcelana,.146,sifaoPts,vidro,42);
    for(const [x,y,z] of [sifaoPts[1],sifaoPts[4],sifaoPts.at(-1)]) anel(p.sifao,amarelo,.143,.025,x,y,z,'x');
    barra(p.sifao,petroleo,.10,.136,[1.56,.23,.56],[1.57,.42,.57]);
    const fio=medidor(p.indicador,-1.68,2.06,.38,.218);
    barra(p.indicador,petroleo,.081,.095,[-1.55,1.07,.16],[-1.67,2.04,.31]);
    barra(p.indicador,salvia,.081,.090,[-1.55,1.07,.16],[-1.22,1.51,-.04]);

    const nivel=caixa(p.agua,agua,1.08,1.05,.545,-.665,2.01,-.184,{...vidro,opacity:.38});
    const superficie=caixa(p.agua,azul,1.07,.026,.53,-.665,2.55,-.185,{...vidro,opacity:.42});
    const selo=cilindro(p.agua,agua,.34,.043,.40,1.066,.172,'y',.34,32,{...vidro,opacity:.41});
    selo.scale.set(1.34,1,.83);
    const jatos=pontos(p.agua,22,agua), entrada=pontos(p.agua,12,azul), bolhas=pontos(p.agua,16,creme);
    const transborda=pontos(p.agua,12,azul);
    const caminho=curva([[H,1.665,.155],[-.25,1.45,.259],[.07,1.47,.557],[.43,1.38,.64],[.50,1.18,.51],...sifaoPts]);
    const refil=curva([[-1.62,.34,.24],[-1.47,.94,.11],[-1.13,1.53,.23],[-1.08,2.74,.22],[-.94,2.60,.28],[-.91,2.10,.28]]);
    const ladrão=curva([[-.30,2.78,.025],[-.19,2.66,.042],[-.18,2.14,.03],[-.18,1.63,.12],[.02,1.46,.24]]);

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
      const h=1.25*e.nivel;
      nivel.scale.y=h/1.05;
      nivel.position.y=1.59+h/2;
      superficie.position.y=1.588+h;
      boia.rotation.z=e.falhou?-.42:-.96*(1-e.nivel);
      registro.rotation.z=.34*Math.sin(e.tempo);
      obturador.position.y=1.665+e.disparo*.26;
      manga.position.y=3.24-.055*e.disparo;
      elo.rotation.z=.47*e.disparo;
      tirante.scale.y=.98-.31*e.disparo;
      tirante.position.y=2.32+.13*e.disparo;
      selo.position.y=1.064-(e.fluxo?.16*Math.sin(e.passo*8):0);
      lerMedidor(fio,e.nivel);
      percorrer(jatos,caminho,e.tempo*.54,.044,e.fluxo);
      percorrer(entrada,refil,e.tempo*.53,.032,e.repoe);
      percorrer(transborda,ladrão,e.tempo*.50,.035,e.ativo&&e.falhou);
      bolhas.forEach((m,i)=>{
        const u=ciclo(i/16+e.tempo*.62),a=i*2.4;
        mover(m,.41+.35*u*Math.cos(a),1.22-.19*u,.30+.39*u*Math.sin(a),.024+.012*(i%3),a,e.fluxo);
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
;(function(){const a=window["MPM03052CaixaDescargaAcopladaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03052CaixaDescargaAcopladaV1"]=a;})();
;(function(){if(typeof K["MPM03052CaixaDescargaAcopladaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03052CaixaDescargaAcopladaV1",true);
