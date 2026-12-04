;(function(){if(Object.hasOwn(K,"MPM03125Impressora3DV1")||Object.hasOwn(window,"MPM03125Impressora3DV1"))throw Error("Expanded namespace occupied: "+"MPM03125Impressora3DV1");})();
/* Acervo 3D: MPM03125Impressora3DV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03125Impressora3DV1 && root.MPM03125Impressora3DV1 !== api) throw Error('namespace ocupado');
    root.MPM03125Impressora3DV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "estrutura", "bobina", "eixo_vertical", "carro", "extrusora", "mesa", "camadas", "indicador", "fluxo"]);
  const portas = Object.freeze(["bobina", "mesa"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'bico_entupido']);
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
  const mista = (a, b, u) => a + (b - a) * u;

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
    const ciclo = volta(tempo/7.7+.23);
    const percurso = ciclo*10;
    const nivel = defeito ? 2 : Math.floor(percurso);
    return { tempo, ativo, defeito, percurso, nivel, passo: volta(percurso) };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03125Impressora3DV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map();
    const geometrias = new Set();
    const V = a => new T.Vector3(...a);
    const eixoY = V([0, 1, 0]);
    const aco = { roughness: .51, metalness: .24 };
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

    base(4.52,2.58);
    caixa(p.estrutura,C.petroleo,3.81,.20,1.87,0,.37,-.09);
    for (const x of [-1.65,1.65]) {
      caixa(p.estrutura,C.petroleo,.21,2.68,.26,x,1.68,-.39);
      caixa(p.estrutura,C.metal,.055,2.57,.032,x,1.69,-.234);
      for (const y of [.62,1.04,2.63,2.99]) pino(p.estrutura,x,y,-.194);
      viga(p.estrutura,C.salvia,.126,.14,[x,.43,-.91],[x,1.08,-.41]);
    }
    caixa(p.estrutura,C.petroleo,3.60,.19,.27,0,3.03,-.39);
    caixa(p.estrutura,C.amarelo,3.56,.048,.065,0,3.079,-.237);
    for (const x of [-1.42,1.42]) {
      cil(p.eixo_vertical,C.metal,.064,2.29,x,1.67,-.35,'y',13);
      caixa(p.eixo_vertical,C.cobre,.208,.23,.29,x,.56,-.35);
      caixa(p.eixo_vertical,C.cobre,.179,.142,.26,x,2.84,-.35);
    }
    const fusos = [-1.42,1.42].map(x => {
      const q = grupo(p.eixo_vertical,x,0,-.35);
      const pontos = Array.from({length:83},(_,i) => {
        const a = i*TAU/7;
        return [.069*Math.cos(a),.59+i*.026,.069*Math.sin(a)];
      });
      tubo(q,C.escuro,.020,pontos,96);
      return q;
    });
    const spool = roda(p.bobina,-1.04,2.56,-.03,.40,C.cobre,6);
    for (let i=0;i<6;i++) anel(spool,C.laranja,.284+i*.012,.016,0,0,-.016);
    haste(p.bobina,C.metal,.077,[-1.04,2.56,-.55],[-1.04,2.56,-.03]);
    const guia = [[-.71,2.67,.01],[-.70,2.88,.16],[-.36,2.95,.26],[.03,2.83,.36],[.19,2.49,.42]];
    tubo(p.bobina,C.cobre,.031,guia,25);
    const filamento = contas(p.fluxo,C.amarelo,8,.039,guia);
    const ponte = grupo(p.carro,0,1.80,-.30);
    for (const y of [-.091,.102]) haste(ponte,C.metal,.046,[-1.49,y,0],[1.49,y,0]);
    for (const x of [-1.47,1.47]) caixa(ponte,C.salvia,.24,.36,.30,x,0,0);
    const carrinho = grupo(ponte,0,0,.14);
    caixa(carrinho,C.petroleo,.49,.36,.25,0,0,0);
    for (const x of [-.17,.17]) for (const y of [-.10,.10]) pino(carrinho,x,y,.15);
    const extrusora = grupo(p.extrusora);
    caixa(extrusora,C.salvia,.42,.36,.34,0,.10,-.07);
    caixa(extrusora,C.amarelo,.059,.35,.067,-.19,.108,.128);
    for (let i=0;i<7;i++) caixa(extrusora,C.metal,.32,.048,.18,0,.022+.047*i,.105);
    caixa(extrusora,C.cobre,.30,.136,.30,0,-.157,.016);
    const calor = grupo(p.fluxo,0,0,0,'calor');
    const quente = caixa(calor,C.laranja,.26,.093,.052,0,0,0,luz(C.laranja,.47));
    cil(extrusora,C.amarelo,.12,.19,0,-.278,.026,'y',10,aco,.035);
    const tuboFlexivel = haste(p.bobina,C.cobre,.027,[.19,2.49,.42],[0,1.80,.42]);
    for (const x of [-.63,.63]) haste(p.mesa,C.metal,.055,[x,.47,-.91],[x,.47,1.08]);
    const plataforma = grupo(p.mesa,0,0,0);
    caixa(plataforma,C.petroleo,2.57,.13,1.72,0,.58,.23);
    caixa(plataforma,C.metal,2.48,.064,1.64,0,.67,.23);
    for (const x of [-1.10,1.10]) for (const z of [-.43,.88]) {
      cil(plataforma,C.cobre,.075,.16,x,.53,z);
      pino(plataforma,x,.711,z,'y',.046);
    }
    const produto = grupo(p.camadas,0,.721,.24);
    const contornos = [], segmentos = [];
    for (let i=0;i<14;i++) {
      const r = .46 + .14*Math.sin(Math.PI*i/15) + .08*(i/13)**3;
      const pontos = Array.from({length:8},(_,j) => {
        const a = j*TAU/8+Math.PI/8;
        return [r*Math.cos(a),.051*i,r*Math.sin(a)];
      });
      segmentos.push(pontos);
      contornos.push(pontos.map((a,j)=>haste(produto,i%3?C.laranja:C.cobre,.035,a,pontos[(j+1)%8],aco,7)));
    }
    const ler = medidor(1.56,.77,.90,.219);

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
      const camada = Math.floor(e.percurso)+4;
      const trilha = segmentos[camada];
      const passo = e.passo*8, i = Math.floor(passo), u = volta(passo);
      const a = trilha[i], b = trilha[(i+1)%8];
      const x = mista(a[0],b[0],u), z = mista(a[2],b[2],u);
      const mesaZ = -z, altura = .721 + a[1] + .412;
      plataforma.position.z = mesaZ;
      produto.position.z = .24+mesaZ;
      ponte.position.y = altura;
      carrinho.position.x = x;
      extrusora.position.set(x,altura,.214);
      quente.position.set(x,altura-.157,.407);
      quente.visible = e.ativo && !e.defeito;
      alinhar(tuboFlexivel,[.19,2.49,.42],[x,altura+.23,.208]);
      fusos.forEach(q => { q.rotation.y = -e.percurso*.9; });
      spool.rotation.z = e.defeito ? 0 : -e.tempo*1.9;
      contornos.forEach((partes,j) => partes.forEach((m,k) => {
        m.visible = j < e.nivel+4 || (!e.defeito && j===camada && k<i);
      }));
      filamento(e.tempo*1.85,e.ativo&&!e.defeito);
      ler(e.ativo && !e.defeito ? .53+.27*Math.sin(e.passo*TAU)**2 : .03);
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
;(function(){const a=window["MPM03125Impressora3DV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03125Impressora3DV1"]=a;})();
;(function(){if(typeof K["MPM03125Impressora3DV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03125Impressora3DV1",true);
