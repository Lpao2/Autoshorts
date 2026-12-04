;(function(){if(Object.hasOwn(K,"MPM03131MesaConcentradoraV1")||Object.hasOwn(window,"MPM03131MesaConcentradoraV1"))throw Error("Expanded namespace occupied: "+"MPM03131MesaConcentradoraV1");})();
/* Acervo 3D: MPM03131MesaConcentradoraV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03131MesaConcentradoraV1 && root.MPM03131MesaConcentradoraV1 !== api) throw Error('namespace ocupado');
    root.MPM03131MesaConcentradoraV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "estrutura", "mesa", "alimentacao", "distribuidor", "acionamento", "coletores", "indicador", "agua", "fluxo"]);
  const portas = Object.freeze(["alimentacao", "coletores"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["agua", "fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'agitacao_parada']);
  const C = {
    petroleo: 0x394f4d, salvia: 0x68968a, escuro: 0x2f3d3b, creme: 0xd9e5d8,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, claro: 0xf1f2ea, sinal: 0xc8553d,
    osso: 0xe5d0b5, cortica: 0xd2b79e, musculo: 0xbd8584, fibra: 0xd39c95,
    tendao: 0xe2caae, cartilagem: 0x91b4b1, pele: 0xceaaa0,
  };
  const TAU = 2 * Math.PI;
  const limitar = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
  const volta = x => x - Math.floor(x);

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const defeito = ativo && c.falha !== 'nenhuma';
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const giro = ativo && !defeito ? tempo*6.8 : 0;
    const oscilacao = ativo && !defeito ? .095*Math.sin(giro) + .026*Math.sin(2*giro) : 0;
    return { tempo, ativo, defeito, giro, oscilacao, separacao: ativo && !defeito ? .71+.16*Math.sin(giro) : 0 };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03131MesaConcentradoraV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map();
    const geometrias = new Set();
    const V = a => new T.Vector3(...a);
    const eixoY = V([0, 1, 0]);
    const aco = { roughness: .51, metalness: .24 };
    const tecido = { roughness: .85, metalness: 0 };
    const luz = (cor, emissiveIntensity = .6) => ({ emissive: cor, emissiveIntensity });

    function grupo(pai, x = 0, y = 0, z = 0, nome = '') {
      const q = new T.Group();
      q.position.set(x, y, z);
      q.name = nome;
      pai.add(q);
      return q;
    }

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, materiais.get(chave));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op = {}, raio = .035) {
      const r = Math.min(raio, w * .28, h * .28, d * .28);
      const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
      const { position, normal } = geo.attributes;
      const ponto = new T.Vector3(), centro = new T.Vector3(), direcao = new T.Vector3();
      for (let i = 0; i < position.count; i++) {
        ponto.fromBufferAttribute(position, i);
        centro.set(limitar(ponto.x, -w / 2 + r, w / 2 - r), limitar(ponto.y, -h / 2 + r, h / 2 - r),
          limitar(ponto.z, -d / 2 + r, d / 2 - r));
        direcao.subVectors(ponto, centro).normalize();
        ponto.copy(centro).addScaledVector(direcao, r);
        position.setXYZ(i, ponto.x, ponto.y, ponto.z);
        normal.setXYZ(i, direcao.x, direcao.y, direcao.z);
      }
      return malha(pai, geo, cor, x, y, z, op);
    }

    function cil(pai, cor, r, h, x, y, z, eixo = 'y', n = 18, op = aco, inferior = r) {
      const m = malha(pai, new T.CylinderGeometry(r, inferior, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 26, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 6, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      return m;
    }

    function alinhar(m, a, b, proporcao = 1) {
      const inicio = V(a), delta = V(b).sub(inicio);
      m.position.copy(inicio).addScaledVector(delta, .5);
      m.scale.y = Math.max(.0001, delta.length() * proporcao);
      m.quaternion.setFromUnitVectors(eixoY, delta.normalize());
      return m;
    }

    function haste(pai, cor, r, a, b, op = aco, n = 9) {
      return alinhar(cil(pai, cor, r, 1, 0, 0, 0, 'y', n, op), a, b);
    }

    function viga(pai, cor, w, d, a, b, op) {
      return alinhar(caixa(pai, cor, w, 1, d, 0, 0, 0, op), a, b);
    }

    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V), false, 'centripetal');
    }

    function tubo(pai, cor, r, pontos, n = 20, op = aco) {
      return malha(pai, new T.TubeGeometry(curva(pontos), n, r, 7, false), cor, 0, 0, 0, op);
    }

    function perfil(pai, cor, pontos, z, d, op = aco) {
      const forma = new T.Shape(pontos.map(([x, y]) => new T.Vector2(x, y)));
      return malha(pai, new T.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false }), cor, 0, 0, z, op);
    }

    function pino(pai, x, y, z, eixo = 'z', r = .041) {
      return cil(pai, C.metal, r, .043, x, y, z, eixo, 6);
    }

    function base(w, d, aberta = false) {
      const q = p.base;
      for (const x of [-w * .37, w * .37]) {
        caixa(q, C.petroleo, .42, .14, d, x, .07, 0);
        for (const z of [-d * .39, d * .39]) pino(q, x, .233, z, 'y', .048);
      }
      if (aberta) {
        for (const z of [-d * .43, d * .43]) {
          caixa(q, C.petroleo, w, .13, .165, 0, .14, z);
          caixa(q, C.salvia, w - .10, .035, .12, 0, .21, z);
        }
        caixa(q, C.petroleo, w * .63, .15, d * .41, 0, .17, 0);
      } else {
        caixa(q, C.petroleo, w, .128, d, 0, .16, 0);
        caixa(q, C.salvia, w - .11, .047, d - .10, 0, .234, 0);
      }
    }

    function medidor(x, y, z, r = .23) {
      const q = grupo(p.indicador, x, y, z);
      if (y > .59) {
        viga(q, C.petroleo, .10, .13, [0, .241 - y, -.11], [0, -.07, -.11]);
        caixa(q, C.petroleo, .28, .071, .24, 0, .267 - y, -.11);
      }
      cil(q, C.petroleo, r * 1.1, .13, 0, 0, 0, 'z');
      cil(q, C.creme, r * .96, .025, 0, 0, .071, 'z');
      anel(q, C.amarelo, r, .019, 0, 0, .083);
      for (let i = 0; i < 7; i++) {
        const a = 2.05 - i * .68;
        const risco = caixa(q, i > 4 ? C.sinal : C.petroleo, .018, r * .17, .014,
          -Math.sin(a) * r * .76, Math.cos(a) * r * .76, .09);
        risco.rotation.z = a;
      }
      const ponteiro = grupo(q, 0, 0, .113);
      caixa(ponteiro, C.brasa, .022, r * .83, .024, 0, r * .32, 0);
      cil(q, C.petroleo, .036, .025, 0, 0, .13, 'z', 10);
      return nivel => { ponteiro.rotation.z = 2.05 - 4.08 * limitar(nivel); };
    }

    function roda(pai, x, y, z, r, cor = C.salvia, raios = 5) {
      const q = grupo(pai, x, y, z);
      anel(q, cor, r, r * .089, 0, 0, 0);
      anel(q, C.amarelo, r, r * .037, 0, 0, .056);
      cil(q, C.petroleo, r * .25, .14, 0, 0, 0, 'z');
      pino(q, 0, 0, .09, 'z', r * .12);
      for (let i = 0; i < raios; i++) {
        const qR = grupo(q);
        qR.rotation.z = i * TAU / raios;
        caixa(qR, cor, r * .18, r * .82, .10, 0, r * .54, 0);
      }
      return q;
    }

    function contas(pai, cor, n, r, trajetoria, op = luz(cor)) {
      const caminho = Array.isArray(trajetoria) ? curva(trajetoria) : trajetoria;
      const geo = new T.SphereGeometry(r, 7, 5);
      const pontos = Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, op));
      return (fase, visivel, tamanho = 1) => {
        pontos.forEach((q, i) => {
          const u = volta(fase + i / n);
          q.position.copy(caminho.getPoint(u));
          q.scale.setScalar(tamanho);
          q.visible = visivel;
        });
      };
    }

    base(5.58,2.61);
    const tampo = grupo(p.mesa,0,1.59,-.015);
    tampo.rotation.x = .225;
    tampo.rotation.z = -.064;
    const w = 3.87, d = 1.52;
    caixa(tampo,C.petroleo,w,.137,d,0,0,0);
    caixa(tampo,0x7caaa0,w-.12,.05,d-.12,0,.083,0);
    for (const z of [-.72,.72]) caixa(tampo,C.amarelo,w,.060,.065,0,.137,z);
    for (let i=0;i<11;i++) {
      const comprimento = 3.58-i*.14;
      const barra = caixa(tampo,i%3?C.salvia:C.petroleo,comprimento,.053,.043,
        -.057-.074*i,.134,-.617+i*.113);
      barra.rotation.y = -.036;
    }
    for (const x of [-1.37,1.37]) for (const z of [-.46,.53]) {
      const altura = z>0 ? 1.30 : 1.58;
      viga(p.estrutura,C.petroleo,.17,.23,[x,.24,z*1.63],[x,altura,z]);
      viga(p.estrutura,C.salvia,.12,.14,[x>0?x-.63:x+.63,.34,z],[x,altura-.16,z]);
      for (let i=0;i<3;i++) anel(p.estrutura,C.cobre,.092,.024,x,altura-.09+i*.045,z,'y');
      caixa(p.estrutura,C.metal,.28,.071,.23,x,altura+.029,z);
    }
    perfil(p.alimentacao,C.petroleo,[[-2.04,2.92],[-1.24,2.92],[-1.49,2.27],[-1.77,2.27]],-.64,.12);
    for (const s of [-1,1]) {
      const a = -1.64+s*.40, b = -1.64+s*.145;
      perfil(p.alimentacao,C.salvia,[[a,2.92],[a-s*.10,2.92],[b-s*.09,2.26],[b,2.26]],-.52,.52);
      viga(p.alimentacao,C.amarelo,.058,.058,[a,2.90,0],[b,2.26,0]);
    }
    caixa(p.alimentacao,C.amarelo,.81,.061,.071,-1.64,2.935,-.57);
    tubo(p.alimentacao,C.cobre,.108,[[-1.65,2.41,-.41],[-1.63,2.14,-.37],[-1.51,1.92,-.47]],20);
    tubo(p.distribuidor,C.azul,.077,[[-.98,2.18,-.67],[-.46,2.15,-.67],[.34,2.10,-.67],
      [1.19,2.045,-.67],[1.82,2.002,-.67]],26);
    for (let i=0;i<8;i++) {
      const x = -.76+.33*i, y = 2.163-.022*i;
      tubo(p.distribuidor,C.metal,.036,[[x,y,-.67],[x,y-.02,-.53],[x,y-.09,-.46]],10);
      anel(p.distribuidor,C.creme,.041,.016,x,y-.080,-.459,'y',14);
    }
    for (const [x,y] of [[-.93,2.17],[1.72,2.008]]) {
      viga(p.distribuidor,C.petroleo,.064,.077,[x,1.70,-.71],[x,y,-.70]);
    }
    caixa(p.acionamento,C.petroleo,.77,.31,.61,-2.10,.62,.40);
    for (let i=0;i<7;i++) caixa(p.acionamento,C.salvia,.048,.26,.061,-2.39+i*.097,.618,.737);
    const exc = roda(p.acionamento,-2.14,.94,.64,.214,C.cobre,5);
    const hasteExc = haste(p.acionamento,C.cobre,.06,[-2.15,.95,.64],[-1.80,1.48,.64]);
    for (const [x,y,z,w,d] of [[2.11,1.07,-.12,.45,1.43],[.48,1.01,.91,2.71,.33]]) {
      caixa(p.coletores,C.petroleo,w,.12,d,x,y,z);
      for (const s of [-1,1]) {
        caixa(p.coletores,C.amarelo,w<.6?.064:w,.101,w<.6?d:.061,
          x+(w<.6?s*w*.46:0),y+.094,z+(w<.6?0:s*d*.46));
      }
      haste(p.coletores,C.petroleo,.061,[x,.25,z],[x,y,z]);
    }
    const lavado = Array.from({length:9},(_,i) => {
      const x = -.72+.30*i;
      return contas(p.agua,C.agua,7,.041,[[x,2.06-.022*i,-.45],[x+.09,1.75-.028*i,-.41],
        [x+.16,1.67-.031*i,0],[x+.28,1.52-.022*i,.52],[Math.min(1.72,x+.38),1.20,.90]]);
    });
    const densos = [.12,.20,.29].map(dy=>contas(p.fluxo,C.cobre,14,.049,[
      [-1.65,2.32,-.36],[-1.53,1.91,-.48],[-.84,1.78,-.38+dy],[.33,1.69,-.41+dy],[1.48,1.57,-.48+dy],[2.30,1.20,-.39+dy]],aco));
    const leves = [.12,.29,.40].map(dz=>contas(p.fluxo,C.creme,10,.045,[
      [-1.64,2.31,-.37],[-1.53,1.91,-.48],[-1.06,1.72,-.09+dz],[.13,1.51,.13+dz],[.58,1.15,.93]],tecido));
    const ler = medidor(-1.47,.84,1.02,.229);

    // Restaura inclusive as poses das peças ocultas antes de aplicar o quadro.
    const repouso = [];
    g.traverse(q => {
      if (q !== g) repouso.push([q, q.position.clone(), q.quaternion.clone(), q.scale.clone(), q.visible]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [q, pos, rot, dim, visivel] of repouso) {
        q.position.copy(pos);
        q.quaternion.copy(rot);
        q.scale.copy(dim);
        q.visible = visivel;
      }
      tampo.position.x = e.oscilacao;
      tampo.rotation.z = -.064 + e.oscilacao*.11;
      exc.rotation.z = e.giro;
      alinhar(hasteExc,[-2.14+.105*Math.cos(e.giro),.94+.105*Math.sin(e.giro),.70],[-1.80+e.oscilacao,1.52,.70]);
      lavado.forEach((f,i) => f(e.tempo*1.21+i*.11,e.ativo));
      densos.forEach((f,i) => f((e.defeito ? 0 : e.tempo*.60)+i*.18,e.ativo && !e.defeito));
      leves.forEach((f,i) => f(e.tempo*.74+i*.19,e.ativo));
      ler(e.separacao);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const material of materiais.values()) material.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03131MesaConcentradoraV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03131MesaConcentradoraV1"]=a;})();
;(function(){if(typeof K["MPM03131MesaConcentradoraV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03131MesaConcentradoraV1",true);
