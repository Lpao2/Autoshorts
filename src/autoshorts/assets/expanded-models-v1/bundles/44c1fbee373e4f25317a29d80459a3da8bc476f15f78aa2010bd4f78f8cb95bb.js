;(function(){if(Object.hasOwn(K,"MPM03058TelegrafoV1")||Object.hasOwn(window,"MPM03058TelegrafoV1"))throw Error("Expanded namespace occupied: "+"MPM03058TelegrafoV1");})();
/* Acervo 3D: MPM03058TelegrafoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03058TelegrafoV1 && root.MPM03058TelegrafoV1 !== api) throw Error('namespace ocupado'); root.MPM03058TelegrafoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "chave", "terminais", "eletroima", "armadura", "escrita", "tracao", "fita", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "circuito_aberto"]);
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
    const u=ciclo(.11+tempo/3.70);
    const f=(a,b)=>clamp((u-a)/.019)*clamp((b-u)/.019);
    const tecla=ativo ? Math.max(f(.125,.208),f(.285,.495),f(.560,.644),f(.744,.922)) : 0;
    return {ativo,falhou,tempo,u,tecla,pulso:falhou?0:tecla};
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
    g.name = nome || 'MPM03058TelegrafoV1';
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

    base(4.32,2.07);
    const nogal=0x826046, madeira=0xb18760, latao=0xc29a5d, ferro=0x49514e;
    for(const x of [-1.56,1.48]){
      caixa(p.base,petroleo,.24,.51,.29,x,.43,-.43);
      barra(p.base,salvia,.097,.14,[x,.224,.34],[x,.66,-.42]);
    }
    caixa(p.base,nogal,3.86,.168,1.53,0,.788,-.10);
    for(const z of [-.83,.64]) caixa(p.base,madeira,3.82,.044,.061,0,.867,z);
    caixa(p.base,amarelo,3.83,.056,.059,0,.837,.673);

    const KX=-1.23,KY=1.30,KZ=.33;
    caixa(p.chave,madeira,1.33,.120,.66,KX,.908,KZ-.03);
    for(const x of [-1.71,-.74]) parafuso(p.chave,x,.992,.57,'y',.032);
    caixa(p.chave,ferro,.219,.32,.43,KX,KY-.15,KZ);
    cilindro(p.chave,latao,.090,.47,KX,KY,KZ,'z');
    const tecla=grupo(p.chave,KX,KY,KZ);
    barra(tecla,latao,.079,.124,[-.51,0,0],[.526,0,0]);
    cilindro(tecla,ferro,.134,.075,-.415,.13,0);
    cilindro(tecla,nogal,.183,.071,-.415,.205,0);
    anel(tecla,metal,.154,.016,-.415,.212,0,'y');
    cilindro(tecla,latao,.052,.126,-.409,-.028,0);
    for(const x of [KX-.40,KX+.42]){
      cilindro(p.chave,metal,.064,.127,x,1.103,KZ);
      anel(p.chave,latao,.062,.016,x,1.171,KZ,'y');
    }
    const pilotos=[-1.46,-.95,-.48,.03];
    for(const [i,x] of pilotos.entries()){
      caixa(p.terminais,salvia,.247,.123,.22,x,.971,-.15);
      cilindro(p.terminais,latao,.075,.109,x,1.065,-.15);
      parafuso(p.terminais,x,1.14,-.15,'y',.047);
      tubo(p.terminais,i%2?cobre:ferro,.027,[[x,1.04,-.15],[x+.077,.967,.048],[x+.25,.95,.365],[x+.44,.959,.39]],{},13);
    }
    const BX=.03,BY=1.50,BZ=.328;
    caixa(p.eletroima,ferro,1.11,.20,.46,BX+.16,1.065,.21);
    for(const x of [-.23,.43]){
      cilindro(p.eletroima,ferro,.117,.61,x,BY,.30);
      cilindro(p.eletroima,cobre,.190,.367,x,BY,.30);
      for(let i=0;i<9;i++) anel(p.eletroima,i%2?cobre:latao,.193,.014,x,1.331+i*.044,.30,'y');
      for(const y of [1.295,1.70]) cilindro(p.eletroima,ferro,.216,.055,x,y,.30);
      parafuso(p.eletroima,x,1.72,.379,'y',.034);
    }
    const ancora=grupo(p.armadura,.66,1.87,.327);
    caixa(ancora,ferro,1.13,.107,.234,-.51,0,0);
    caixa(ancora,latao,.096,.136,.121,-.78,.117,.030);
    caixa(ancora,amarelo,.85,.034,.037,-.51,.035,.129);
    cilindro(p.armadura,metal,.087,.252,.66,1.87,.326,'z');

    const stylus=grupo(p.escrita,.72,2.72,.603);
    const guia=grupo(p.escrita,.72,2.50,.44);
    caixa(guia,ferro,.107,.88,.11,0,-.012,-.105);
    for(const y of [-.37,.31]) parafuso(guia,0,y,-.028,'z',.033);
    barra(stylus,latao,.051,.053,[0,.083,0],[.292,-.139,.025]);
    cilindro(stylus,ferro,.042,.158,.294,-.138,.023,'y',.019,14);
    const pino=grupo(p.escrita,.667,2.13,.43);
    caixa(pino,cobre,.060,.618,.068,0,0,.039);
    anel(pino,amarelo,.057,.019,0,.258,.081);

    for(const x of [-.24,1.40]){
      barra(p.tracao,ferro,.119,.179,[x,.96,-.304],[x,2.35,-.154]);
      caixa(p.tracao,madeira,.228,.181,.25,x,2.387,-.112);
      parafuso(p.tracao,x,2.397,.03);
    }
    caixa(p.tracao,ferro,2.38,.120,.56,.66,2.404,.150);
    caixa(p.tracao,latao,2.32,.046,.078,.65,2.48,.476);
    const roletes=[];
    for(const x of [-.30,1.50]){
      const q=grupo(p.tracao,x,2.63,.18);
      roletes.push(q);
      cilindro(q,ferro,.198,.333,0,0,0,'z');
      anel(q,latao,.195,.026,0,0,.184);
      for(let i=0;i<10;i++){
        const d=grupo(q);d.rotation.z=i*TAU/10;
        caixa(d,metal,.081,.036,.061,0,.198,.168);
      }
      parafuso(q,0,0,.222,'z',.067);
    }
    const bobina=grupo(p.fita,-.46,2.73,.265);
    cilindro(bobina,0xdcc7a0,.249,.251,0,0,0,'z',.249,30);
    for(const z of [-.146,.146]) anel(bobina,0xb89b70,.236,.026,0,0,z);
    caixa(p.fita,0xe9d5af,2.06,.034,.31,.568,2.554,.579);
    barra(p.fita,0xe9d5af,.036,.31,[1.60,2.554,.58],[1.96,2.28,.58]);
    for(const x of [-.43,1.51]) anel(p.fita,amarelo,.072,.020,x,2.535,.715);
    const tracos=Array.from({length:18},(_,i)=>caixa(p.fita,0x615446,i%3? .094:.043,.013,.057,0,2.578,.633));
    const med=medidor(p.indicador,-1.22,2.67,.40,.235);
    barra(p.indicador,ferro,.091,.099,[-1.22,.98,-.38],[-1.22,2.63,.334]);
    cilindro(p.indicador,petroleo,.105,.04,-1.22,2.312,.458,'z');
    const luz=cilindro(p.indicador,amarelo,.068,.025,-1.22,2.312,.497,'z',.068,16,{emissive:amarelo,emissiveIntensity:.58});
    const opacidade=pontos(p.fluxo,22,amarelo);
    const caminho=curva([[-1.64,1.16,.41],[-1.34,1.07,.42],[-.88,.97,.44],[-.55,.99,.40],[-.25,1.28,.46],[.15,1.44,.48],[.46,1.68,.44]]);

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
      tecla.rotation.z=.19*e.tecla;
      ancora.rotation.z=.165*e.pulso;
      stylus.rotation.z=-.27*e.pulso;
      pino.position.y=2.13-.098*e.pulso;
      for(const q of roletes) q.rotation.z=-e.tempo*4.7;
      bobina.rotation.z=-e.tempo*3.96;
      tracos.forEach((m,i)=>{
        const u=ciclo(i/18+e.tempo*.32);
        const fase=ciclo(e.u-u*.767);
        m.position.set(lerp(-.42,1.56,u),2.578,.633);
        m.visible=e.ativo&&!e.falhou&&u>.70&&(fase<.14||fase>.23&&fase<.45||fase>.63&&fase<.748);
      });
      lerMedidor(med,e.pulso*.84);
      luz.visible=e.pulso>.18;
      percorrer(opacidade,caminho,e.tempo*.64,.029,e.pulso>.14);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["chave", "saida_fita"]);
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
;(function(){const a=window["MPM03058TelegrafoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03058TelegrafoV1"]=a;})();
;(function(){if(typeof K["MPM03058TelegrafoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03058TelegrafoV1",true);
