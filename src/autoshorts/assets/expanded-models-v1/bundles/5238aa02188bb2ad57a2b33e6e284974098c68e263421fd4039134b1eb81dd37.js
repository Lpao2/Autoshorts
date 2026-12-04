;(function(){if(Object.hasOwn(K,"MPM03129EscavadeiraRodaCacambasV1")||Object.hasOwn(window,"MPM03129EscavadeiraRodaCacambasV1"))throw Error("Expanded namespace occupied: "+"MPM03129EscavadeiraRodaCacambasV1");})();
/* Acervo 3D: MPM03129EscavadeiraRodaCacambasV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03129EscavadeiraRodaCacambasV1 && root.MPM03129EscavadeiraRodaCacambasV1 !== api) throw Error('namespace ocupado');
    root.MPM03129EscavadeiraRodaCacambasV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "lagartas", "torre", "lanca", "roda", "cacambas", "talude", "calha", "esteira", "indicador", "fluxo"]);
  const portas = Object.freeze(["roda", "esteira"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'alimentacao_travada']);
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
    const giro = ativo && !defeito ? .23 + tempo*.95 : .23;
    return { tempo, ativo, defeito, giro, vazao: ativo && !defeito ? .64+.23*Math.sin(giro*4.1) : 0 };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03129EscavadeiraRodaCacambasV1';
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

    function elipse(pai, cor, x, y, z, rx, ry, rz, op = tecido, largura = 14) {
      const m = malha(pai, new T.SphereGeometry(1, largura, 9), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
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

    base(5.63,2.64);
    for (const z of [-.65,.65]) {
      caixa(p.lagartas,C.escuro,1.77,.43,.39,-1.31,.48,z);
      for (let i=0;i<15;i++) {
        const x = -2.094+.111*i;
        caixa(p.lagartas,C.petroleo,.085,.060,.49,x,.706,z);
        caixa(p.lagartas,C.petroleo,.085,.060,.49,x,.264,z);
      }
      for (let i=0;i<5;i++) {
        const x = -1.979+.321*i;
        cil(p.lagartas,C.metal,.147,.10,x,.484,z+.21,'z',14);
        pino(p.lagartas,x,.484,z+.279,'z',.062);
      }
    }
    cil(p.torre,C.petroleo,.51,.22,-1.40,.79,-.16,'y',16);
    caixa(p.torre,C.salvia,1.27,.39,.62,-1.53,1.02,-.28);
    for (let i=0;i<7;i++) caixa(p.torre,C.petroleo,.11,.114,.071,-2.01+i*.143,1.046,.075);
    for (const z of [-.70,-.19]) {
      viga(p.torre,C.salvia,.17,.16,[-1.91,1.11,z],[-1.37,3.28,z]);
      viga(p.torre,C.petroleo,.17,.16,[-.83,1.12,z],[-1.37,3.28,z]);
      viga(p.torre,C.amarelo,.088,.11,[-1.86,1.35,z],[-1.02,2.37,z]);
    }
    caixa(p.torre,C.petroleo,.53,.12,.64,-1.39,3.24,-.40);
    for (const z of [-.74,.11]) {
      viga(p.lanca,C.petroleo,.113,.105,[-2.39,1.50,z],[1.17,1.99,z]);
      viga(p.lanca,C.salvia,.13,.13,[-2.37,1.19,z],[1.17,1.62,z]);
      for (let i=0;i<7;i++) {
        const x = -2.31+.48*i;
        viga(p.lanca,i%2?C.petroleo:C.salvia,.075,.082,[x,1.20+.063*i,z],[x+.43,1.58+.063*i,z]);
      }
      haste(p.lanca,C.metal,.023,[-1.39,3.23,z],[.70,1.94,z]);
    }
    const centro = [1.10,1.71,.48];
    const rotor = roda(p.roda,...centro,.803,C.salvia,8);
    anel(rotor,C.petroleo,.777,.060,0,0,-.40);
    anel(rotor,C.cobre,.28,.037,0,0,.085);
    for (let i=0;i<8;i++) {
      const a = i*TAU/8;
      haste(rotor,C.metal,.044,[.744*Math.cos(a),.744*Math.sin(a),-.39],[.744*Math.cos(a),.744*Math.sin(a),0]);
    }
    const copos = grupo(p.cacambas,...centro);
    for (let i=0;i<9;i++) {
      const q = grupo(copos);
      q.rotation.z = i*TAU/9;
      perfil(q,C.cobre,[[.69,-.13],[.91,-.18],[1.024,-.045],[1.046,.16],[.963,.19],[.924,.044],[.839,-.037]],-.36,.40);
      perfil(q,C.salvia,[[.70,-.11],[.915,-.136],[1.021,-.026],[.974,.081],[.816,.105]],.044,.043);
      caixa(q,C.amarelo,.093,.055,.52,1.008,.172,-.144);
      for (const z of [-.31,-.14,.034]) caixa(q,C.metal,.063,.078,.071,1.029,.196,z);
    }
    const camada = [[1.78,.28],[2.71,.28],[2.71,2.43],[2.38,2.56],[2.25,1.49],[1.86,1.00]];
    perfil(p.talude,0x9f806d,camada,-1.10,.79);
    const estratos = [0xc0a087,0xad8b76,0xd0ae89,0x9e806c];
    for (let i=0;i<4;i++) {
      const y = .30+.48*i, x = 1.88+.13*i;
      perfil(p.talude,estratos[i],[[x,y],[2.70,y-.018],[2.70,y+.47],[x+.10,y+.42],[x+.086,y+.23]],-.31,.39);
    }
    for (let i=0;i<13;i++) {
      const x = 2.06+(i%4)*.14, y=.43+Math.floor(i/4)*.39;
      elipse(p.talude,estratos[i%4],x,y,.082,.091,.059,.052,tecido,9);
    }
    perfil(p.calha,C.cobre,[[.37,1.47],[.94,1.47],[1.17,1.83],[1.04,2.25],[.83,2.27],[.81,1.92],[.40,1.66]],-.05,.31);
    viga(p.calha,C.amarelo,.044,.045,[.82,1.86,.293],[1.04,2.26,.293]);
    viga(p.esteira,C.escuro,.12,.50,[-2.34,1.50,-.37],[.77,1.94,-.37]);
    const ripas = Array.from({length:18},()=>caixa(p.esteira,C.salvia,.083,.072,.51,0,0,0));
    const tambores = [[-2.35,1.49],[.75,1.93]].map(([x,y])=>roda(p.esteira,x,y,-.06,.151,C.cobre,4));
    const rochas = Array.from({length:25},(_,i)=>malha(p.fluxo,new T.DodecahedronGeometry(.080,0),estratos[i%4]));
    const rota = curva([[1.85,1.14,.35],[1.71,2.27,.33],[1.17,2.61,.31],[.81,1.96,-.26],
      [-.08,1.91,-.36],[-1.39,1.68,-.36],[-2.37,1.55,-.36],[-2.56,1.21,-.32],[-2.57,.38,-.31]]);
    const ler = medidor(-2.23,1.02,.96,.22);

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
      rotor.rotation.z = e.giro;
      copos.rotation.z = e.giro;
      tambores.forEach(q => { q.rotation.z = e.giro*4; });
      ripas.forEach((m,i) => {
        const u = volta(i/18-e.giro*.31);
        m.position.set(mista(-2.35,.75,u),mista(1.57,2.01,u),-.37);
        m.rotation.z = .136;
      });
      rochas.forEach((m,i) => {
        const u = volta(e.tempo*.38+i/25);
        m.position.copy(rota.getPoint(u));
        m.position.z += ((i%4)-1.5)*.055;
        m.rotation.set(u*6,i*.71,2*u);
        m.visible = e.vazao>0;
      });
      ler(e.vazao);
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
;(function(){const a=window["MPM03129EscavadeiraRodaCacambasV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03129EscavadeiraRodaCacambasV1"]=a;})();
;(function(){if(typeof K["MPM03129EscavadeiraRodaCacambasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03129EscavadeiraRodaCacambasV1",true);
