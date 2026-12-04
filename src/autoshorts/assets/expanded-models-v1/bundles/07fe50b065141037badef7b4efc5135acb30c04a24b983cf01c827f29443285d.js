;(function(){if(Object.hasOwn(K,"MPM03082EscadaRolanteV1")||Object.hasOwn(window,"MPM03082EscadaRolanteV1"))throw Error("Expanded namespace occupied: "+"MPM03082EscadaRolanteV1");})();
/* Acervo 3D: MPM03082EscadaRolanteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03082EscadaRolanteV1 && root.MPM03082EscadaRolanteV1 !== api) throw Error('namespace ocupado'); root.MPM03082EscadaRolanteV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "trilhos", "degraus", "corrente_degraus", "patamares", "corrimao", "motor", "retorno", "indicador"]);
  const efeitos = Object.freeze([]);
  const portas = Object.freeze(["patamares"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "parada_seguranca"]);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  function entre(n, a, b) {
    const f = limite((n - a) / (b - a));
    return f * f * (3 - 2 * f);
  }

  const C = {
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  };

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const parada = ativo && c.falha === 'parada_seguranca';
    const velocidade = ativo && !parada ? c.comando : 0;
    const curso = parada ? .19 : tempo * .16;
    return { ativo, tempo, parada, velocidade, curso };
  }

  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), delta = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(limite(a.x, -w / 2 + b, w / 2 - b), limite(a.y, -h / 2 + b, h / 2 - b), limite(a.z, -d / 2 + b, d / 2 - b));
      delta.subVectors(a, q).normalize();
      a.copy(q).addScaledVector(delta, b);
      p.setXYZ(i, a.x, a.y, a.z);
      n.setXYZ(i, delta.x, delta.y, delta.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03082EscadaRolanteV1';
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
    const aco = { roughness: .48, metalness: .25 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    function malha(pai, geo, cor, x, y, z, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op, raio) {
      return malha(q, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function cil(q, cor, r, h, x, y, z, eixo = 'z', n = 20, op = aco, fundo = r) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', op = aco, arco = TAU) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, 24, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .033) {
      return cil(q, C.metal, r, .035, x, y, z, eixo, 6);
    }
    function barra(q, cor, w, d, a, b, op) {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b);
      const v = vb.clone().sub(va);
      const c = va.lerp(vb, .5);
      const m = caixa(q, cor, w, v.length(), d, c.x, c.y, c.z, op);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(a => new T.Vector3(...a)));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 7, false), cor, 0, 0, 0, op);
    }
    function luz(q, cor, r, x, y, z, eixo = 'z') {
      const acesa = { roughness: .51, emissive: cor, emissiveIntensity: 0 };
      const m = cil(q, cor, r, .032, x, y, z, eixo, 18, acesa);
      return m;
    }
    function ponteiro(q, x, y, z, r) {
      const d = grupo(q, x, y, z);
      cil(d, C.petroleo, r * 1.12, .132, 0, 0, 0);
      cil(d, C.creme, r, .031, 0, 0, .072, 'z', 28, {});
      anel(d, C.amarelo, r * 1.016, r * .072, 0, 0, .093);
      for (let i = 0; i < 7; i++) {
        const v = grupo(d, 0, 0, .102);
        v.rotation.z = 2.06 - i * .687;
        caixa(v, i < 6 ? C.petroleo : C.brasa, .03, r * .18, .018, 0, r * .77, 0);
      }
      const agulha = grupo(d, 0, 0, .122);
      caixa(agulha, C.vermelho, .035, r * .87, .026, 0, r * .31, 0);
      cil(d, C.cobre, r * .14, .038, 0, 0, .144);
      return agulha;
    }
    function roda(q, x, y, z, r, largura, cor = C.petroleo) {
      const v = grupo(q, x, y, z);
      cil(v, cor, r, largura, 0, 0, 0);
      for (const f of [-1, 1]) {
        cil(v, C.metal, r * 1.04, .044, 0, 0, f * largura / 2);
        anel(v, C.petroleo, r * .81, .018, 0, 0, f * (largura / 2 + .025));
      }
      cil(v, C.cobre, r * .35, .075, 0, 0, largura / 2 + .048);
      caixa(v, C.amarelo, r * .42, .028, .025, r * .61, 0, largura / 2 + .045);
      return v;
    }

    for (const z of [-.78,.72]) caixa(p.base,C.petroleo,5.49,.18,.34,.02,.09,z);
    for (const [x,y] of [[-1.96,.37],[1.95,1.07]]) {
      for (const z of [-.63,.63]) {
        caixa(p.base,C.petroleo,.22,2*(y-.17),.23,x,y,z);
        caixa(p.base,C.salvia,.31,.092,.31,x,.23,z);
        parafuso(p.base,x+.11,.283,z,'y');
      }
    }
    for (const z of [-.69,.69]) {
      barra(p.base,C.salvia,.107,.098,[-2.30,.325,z],[-1.39,.328,z]);
      barra(p.base,C.salvia,.107,.098,[-1.39,.328,z],[1.33,1.57,z]);
      barra(p.base,C.salvia,.107,.098,[1.33,1.57,z],[2.33,1.60,z]);
      for (let i = 0; i < 6; i++) {
        const x = -1.56 + .57*i;
        const y = .28 + .249*i;
        barra(p.base,C.petroleo,.046,.056,[x,y,z],[x+.26,y+.35,z]);
        parafuso(p.base,x+.26,y+.35,z+(z < 0 ? 0 : .041));
      }
    }

    const posicoes = [
      [-1.93,.69],[-1.49,.70],[-.89,.91],[.10,1.38],[1.05,1.85],[1.59,2.025],[2.00,2.04],
      [2.22,1.92],[2.21,1.67],[2.02,1.55],[1.59,1.54],[.98,1.31],[.05,.86],[-.94,.39],
      [-1.52,.258],[-1.95,.275],[-2.16,.404],[-2.16,.579],
    ];
    function circuito(z) {
      return new T.CatmullRomCurve3(posicoes.map(([x,y]) => new T.Vector3(x,y,z)),true);
    }
    const centro = circuito(0);
    tubo(p.trilhos,C.metal,.037,circuito(-.52),68,aco);
    const trilhoFrontal = new T.CatmullRomCurve3(posicoes.map(([x,y]) =>
      new T.Vector3(x,y-.066,.679)), true);
    tubo(p.trilhos,C.metal,.038,trilhoFrontal,68,aco);
    const apoio = new T.CatmullRomCurve3(posicoes.map(([x,y]) =>
      new T.Vector3(x,y-.128,.662)), true);
    tubo(p.trilhos,C.petroleo,.026,apoio,68);
    const frente = new T.CatmullRomCurve3(posicoes.map(([x,y]) => new T.Vector3(x,y-.099,.602)), true);
    tubo(p.base,C.amarelo,.027,frente,68);
    for (const [x,y] of [[-2.02,.34],[-1.23,.37],[-.53,.66],[.25,1.04],[1.06,1.41],[2.04,1.63]]) {
      caixa(p.trilhos,C.cobre,.113,.080,.12,x,y-.041,.656);
      parafuso(p.trilhos,x,y-.041,.728,'z',.024);
    }
    const retorno = roda(p.retorno,-1.946,.478,.777,.198,.175,C.salvia);
    const tracao = roda(p.motor,2.02,1.794,.777,.235,.19,C.salvia);
    for (const [q,r] of [[retorno,.198],[tracao,.235]]) {
      for (let i = 0; i < 8; i++) {
        const dente = grupo(q);
        dente.rotation.z = i * TAU / 8;
        caixa(dente,C.metal,.057,.054,.108,0,r,0,aco);
      }
    }
    cil(p.retorno,C.metal,.068,.59,-1.946,.478,.486);
    cil(p.motor,C.metal,.074,.59,2.02,1.794,.486);
    const blocoMotor = grupo(p.motor,1.43,1.14,.581);
    cil(blocoMotor,C.salvia,.207,.47,0,0,0);
    for (let i = 0; i < 10; i++) {
      const q = grupo(blocoMotor);
      q.rotation.z = i*TAU/10;
      caixa(q,C.petroleo,.043,.063,.43,0,.19,0);
    }
    const ventoinha = roda(blocoMotor,0,0,.259,.142,.054);
    tubo(p.motor,C.escuro,.041,curva([[1.46,.99,.74],[1.62,1.04,.74],[2.16,1.66,.75],
      [2.18,1.86,.75],[1.99,1.98,.75],[1.41,1.29,.74],[1.27,1.14,.74],[1.46,.99,.74]]),35);

    const degraus = [];
    const elos = [];
    const n = 17;
    function frisos(q,cor,quantos,passo,largura,comprimento,x,y,z) {
      const perfis = Array.from({length:quantos},(_,i) => {
        const zz = (i-(quantos-1)/2)*passo;
        const a = new T.Shape();
        a.moveTo(-comprimento/2,zz-largura/2);
        a.lineTo(comprimento/2,zz-largura/2);
        a.lineTo(comprimento/2,zz+largura/2);
        a.lineTo(-comprimento/2,zz+largura/2);
        a.closePath();
        return a;
      });
      const geo = new T.ExtrudeGeometry(perfis,{depth:.016,bevelEnabled:false});
      const m = malha(q,geo,cor,x,y,z,aco);
      m.rotation.x = -Math.PI/2;
    }
    for (let i = 0; i < n; i++) {
      const q = grupo(p.degraus);
      caixa(q,C.salvia,.530,.081,.966,0,.079,0,{},.015);
      caixa(q,C.petroleo,.065,.134,.938,-.231,.013,0);
      caixa(q,C.amarelo,.034,.022,.939,.250,.126,0);
      frisos(q,C.metal,5,.19,.032,.411,-.013,.119,0);
      cil(q,C.cobre,.035,1.029,0,0,0,'z',8);
      for (const z of [-.497,.497]) cil(q,C.escuro,.067,.064,0,0,z,'z',10);
      degraus.push(q);
      const e = grupo(p.corrente_degraus);
      caixa(e,C.cobre,.487,.056,.092,0,0,0,aco);
      cil(e,C.metal,.033,.033,0,0,.047,'z',8);
      elos.push(e);
    }

    for (const [x,y,f] of [[-2.435,.818,1],[2.435,2.168,-1]]) {
      caixa(p.patamares,C.petroleo,.604,.128,1.24,x,y-.071,0);
      caixa(p.patamares,C.salvia,.598,.042,1.15,x,y,0);
      frisos(p.patamares,C.metal,8,.138,.037,.479,x,y+.020,0);
      caixa(p.patamares,C.amarelo,.100,.046,1.05,x+f*.315,y+.006,0);
      frisos(p.patamares,C.amarelo,9,.117,.041,.109,x+f*.385,y+.017,0);
    }

    const contorno = [[-2.47,.85],[-2.47,1.42],[-2.32,1.55],[-1.63,1.55],[-.94,1.75],
      [.98,2.71],[1.56,2.89],[2.34,2.89],[2.47,2.76],[2.47,2.19],[1.52,2.19],
      [-1.51,.86]];
    const vidroPerfil = new T.Shape();
    contorno.forEach(([x,y],i) => i === 0 ? vidroPerfil.moveTo(x,y) : vidroPerfil.lineTo(x,y));
    vidroPerfil.closePath();
    const geoVidro = new T.ExtrudeGeometry(vidroPerfil,{depth:.035,bevelEnabled:false});
    const marcas = [];
    for (const z of [-.63,.59]) {
      malha(p.corrimao,geoVidro,C.azul,0,0,z,vidro);
      const tr = curva([[-2.49,.97,z],[-2.49,1.36,z],[-2.33,1.55,z],[-1.63,1.55,z],
        [-.96,1.77,z],[.99,2.72,z],[1.58,2.89,z],[2.32,2.89,z],[2.48,2.72,z],[2.48,2.28,z]]);
      tubo(p.corrimao,C.petroleo,.063,tr,54);
      for (const [x,y,v] of [[-2.30,.88,1.55],[-1.45,.89,1.61],[-.31,1.38,2.09],[.70,1.85,2.58],[1.70,2.22,2.89],[2.31,2.22,2.89]]) {
        barra(p.corrimao,C.metal,.038,.038,[x,y,z],[x,v,z]);
      }
      for (let i = 0; i < 7; i++) marcas.push([caixa(p.corrimao,C.salvia,.091,.038,.059,0,0,0),tr,i]);
    }
    caixa(p.indicador,C.petroleo,.37,.18,.31,.77,.68,.56);
    const agulha = ponteiro(p.indicador,.79,.87,.702,.178);
    const led = luz(p.indicador,C.vermelho,.044,.78,.674,.737);

    function atualizar(t,controles) {
      const e = calcularEstado(tipo,t,controles);
      degraus.forEach((q,i) => {
        const u = volta(i/n+e.curso);
        const pt = centro.getPointAt(u);
        const dir = centro.getTangentAt(u);
        // Na curva superior, o degrau vira. Na pista inferior, retorna invertido.
        const ang = -Math.PI * (entre(u,.428,.509) - entre(u,.933,.998));
        q.position.copy(pt);
        q.rotation.z = ang;
        const ligacao = elos[i];
        ligacao.position.set(pt.x,pt.y-.006,.775);
        ligacao.rotation.z = Math.atan2(dir.y,dir.x);
      });
      tracao.rotation.z = -e.curso * 45;
      retorno.rotation.z = -e.curso * 49;
      ventoinha.rotation.z = -e.curso * 83;
      marcas.forEach(([m,tr,i]) => {
        const u = volta(e.curso*1.60+i/7);
        m.position.copy(tr.getPointAt(u));
        m.position.z += .047;
        const dir = tr.getTangentAt(u);
        m.rotation.z = Math.atan2(dir.y,dir.x);
        m.visible = u > .026 && u < .98;
      });
      agulha.rotation.z = 2.05 - 3.74 * e.velocidade;
      led.material.emissiveIntensity = e.parada ? .74 : .02;
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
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
        for (const mat of mats.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03082EscadaRolanteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03082EscadaRolanteV1"]=a;})();
;(function(){if(typeof K["MPM03082EscadaRolanteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03082EscadaRolanteV1",true);
