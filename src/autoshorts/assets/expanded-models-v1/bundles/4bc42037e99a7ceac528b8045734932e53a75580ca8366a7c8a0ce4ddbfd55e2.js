;(function(){if(Object.hasOwn(K,"MPM03132SondaRotativaPetroleoV1")||Object.hasOwn(window,"MPM03132SondaRotativaPetroleoV1"))throw Error("Expanded namespace occupied: "+"MPM03132SondaRotativaPetroleoV1");})();
/* Acervo 3D: MPM03132SondaRotativaPetroleoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03132SondaRotativaPetroleoV1 && root.MPM03132SondaRotativaPetroleoV1 !== api) throw Error('namespace ocupado');
    root.MPM03132SondaRotativaPetroleoV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "subsolo", "torre", "mesa_rotativa", "coluna", "revestimento", "broca", "bomba", "reservatorio", "retorno", "indicador", "fluxo"]);
  const portas = Object.freeze(["reservatorio", "retorno"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'lama_sem_circulacao']);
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
    const giro = ativo ? tempo*(defeito?.65:3.0) : 0;
    const curso = ativo && !defeito ? .07+.145*(.5-.5*Math.cos(tempo*1.41)) : 0;
    const vazao = ativo && !defeito ? .70+.21*Math.sin(tempo*7) : 0;
    return { tempo, ativo, defeito, giro, curso, vazao };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03132SondaRotativaPetroleoV1';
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

    base(5.56,2.64);
    const ex = -.27;
    const camadas = [0xae8a77,0xcfaa8b,0xb38a73,0xd6b995,0xab8e77];
    for (let i=0;i<5;i++) {
      const y = .238+i*.201, cor = camadas[i];
      caixa(p.subsolo,cor,3.01,.205,1.06,ex,y+.10,-.70);
      for (const s of [-1,1]) {
        const a = ex+s*.33, b = ex+s*1.49;
        perfil(p.subsolo,cor,[[a,y],[b,y-.012],[b,y+.199],[a+s*.030,y+.203]],-.17,.69,tecido);
        viga(p.subsolo,i%2?C.cobre:C.amarelo,.035,.044,[b,y+.20,.532],[a+s*.031,y+.205,.532],tecido);
      }
    }
    for (let i=0;i<17;i++) {
      const x = (i%2?.42:-.51)+(i%2?1:-1)*(i%5)*.209+ex;
      elipse(p.subsolo,camadas[i%5],x,.35+(i%4)*.201,.531,.104,.047,.056,tecido,9);
    }
    caixa(p.base,C.petroleo,3.22,.15,1.22,ex,1.35,-.27);
    for (const x of [-1.63,1.08]) for (const z of [-.82,.23]) pino(p.base,x,1.447,z,'y',.05);
    const topo = 3.72, zt = -.31;
    for (const s of [-1,1]) for (const z of [-.65,.13]) {
      viga(p.torre,C.petroleo,.107,.13,[ex+s*.85,1.42,z],[ex+s*.215,topo,zt+.28*z]);
    }
    for (let i=0;i<5;i++) {
      const y = 1.57+.405*i, a = .81-.115*i, b = a-.11;
      for (const z of [-.64,.12]) {
        viga(p.torre,C.salvia,.073,.081,[ex-a,y,z],[ex+a,y,z]);
        viga(p.torre,i%2?C.salvia:C.amarelo,.063,.067,
          [ex+(i%2?a:-a),y,z],[ex+(i%2?-b:b),y+.41,z]);
      }
    }
    caixa(p.torre,C.petroleo,.57,.12,.63,ex,topo,zt);
    const polia = roda(p.torre,ex,3.60,.19,.15,C.cobre,5);
    const bloco = grupo(p.torre,ex,3.03,.24);
    caixa(bloco,C.cobre,.27,.24,.21,0,0,0);
    cil(bloco,C.metal,.08,.15,0,-.144,0);
    const cabo = haste(p.torre,C.escuro,.029,[ex,3.60,.21],[ex,3.08,.21]);
    const mesa = grupo(p.mesa_rotativa,ex,1.51,.24);
    anel(mesa,C.cobre,.285,.068,0,0,0,'y');
    cil(mesa,C.petroleo,.216,.14,0,.01,0,'y',12);
    for (let i=0;i<9;i++) {
      const a = i*TAU/9;
      pino(mesa,.268*Math.cos(a),.086,.268*Math.sin(a),'y',.04);
    }
    const coluna = grupo(p.coluna,ex,0,.24);
    cil(coluna,C.metal,.078,2.37,0,1.74,0,'y',12);
    for (let i=0;i<7;i++) {
      const y = .77+i*.305;
      cil(coluna,i%2?C.cobre:C.petroleo,.106,.086,0,y,0,'y',10);
    }
    const tuboAberto = new T.CylinderGeometry(.224,.224,.93,24,1,true,Math.PI/2,Math.PI);
    malha(p.revestimento,tuboAberto,C.petroleo,ex,.771,.24,{...aco,side:T.DoubleSide});
    for (const y of [.35,.63,.92,1.23]) anel(p.revestimento,C.amarelo,.225,.028,ex,y,.24,'y');
    const broca = grupo(p.broca,ex,.62,.24);
    cil(broca,C.cobre,.119,.13,0,.065,0,'y',10);
    for (let i=0;i<3;i++) {
      const a = i*TAU/3;
      const q = grupo(broca,.088*Math.cos(a),-.061,.088*Math.sin(a));
      q.rotation.y = -a;
      cil(q,C.metal,.081,.136,0,0,0,'x',10,aco,.045).rotation.y = .43;
      for (let j=0;j<4;j++) caixa(q,C.cobre,.053,.064,.039,-.036+.041*j,-.058,0);
    }
    const exB = -1.97;
    caixa(p.bomba,C.salvia,.90,.41,.68,exB,.54,.38);
    for (let i=0;i<6;i++) caixa(p.bomba,C.petroleo,.071,.28,.056,exB-.33+i*.125,.55,.755);
    const volante = roda(p.bomba,exB,.79,.83,.206,C.cobre,6);
    cil(p.bomba,C.metal,.084,.19,-1.67,.80,.39);
    const tanque = grupo(p.reservatorio,2.04,.32,.28);
    caixa(tanque,C.petroleo,1.05,.095,.93,0,0,0);
    for (const z of [-.43,.43]) caixa(tanque,C.salvia,1.05,.35,.075,0,.18,z);
    for (const x of [-.51,.51]) caixa(tanque,C.salvia,.069,.35,.82,x,.18,0);
    caixa(tanque,0x9e8d72,.915,.053,.761,0,.255,0);
    caixa(tanque,C.amarelo,1.09,.069,.079,0,.365,.43);
    const canal = [[ex+.24,1.11,.49],[.50,1.10,.66],[1.00,1.02,.68],[1.50,.85,.68],[2.10,.62,.46]];
    tubo(p.retorno,C.cobre,.087,canal,25);
    caixa(p.retorno,C.petroleo,.66,.15,.64,1.75,.755,.53).rotation.z=-.30;
    for (let i=0;i<7;i++) caixa(p.retorno,C.metal,.044,.041,.55,1.48+i*.081,.918-i*.024,.55);
    const caminho = [[-1.67,.84,.39],[-1.75,1.68,.39],[-1.36,2.77,.46],[-.90,3.30,.47],
      [ex,3.18,.30],[ex,2.81,.29],[ex,1.75,.35],[ex,.63,.35],[ex,.43,.34]];
    tubo(p.bomba,C.petroleo,.056,caminho.slice(0,6),32);
    const ida = contas(p.fluxo,C.azul,23,.037,caminho);
    const rota = [[ex+.101,.38,.405],[ex+.166,.56,.43],[ex+.173,.90,.44],...canal];
    const voltaLama = contas(p.fluxo,C.laranja,19,.044,rota);
    const cascalho = contas(p.fluxo,C.cobre,9,.058,rota,aco);
    const ler = medidor(-2.21,1.17,1.00,.223);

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
      mesa.rotation.y = e.giro;
      coluna.rotation.y = e.giro;
      coluna.position.y = -e.curso;
      broca.rotation.y = e.giro;
      broca.position.y = .62-e.curso;
      polia.rotation.z = -e.curso*8.1;
      bloco.position.y = 3.03-e.curso;
      alinhar(cabo,[ex,3.60,.21],[ex,3.08-e.curso,.21]);
      volante.rotation.z = e.vazao>0 ? -e.tempo*6 : 0;
      ida(e.tempo*.65,e.vazao>0);
      voltaLama(e.tempo*.79,e.vazao>0);
      cascalho(e.tempo*.79+.049,e.vazao>0,.82);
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
;(function(){const a=window["MPM03132SondaRotativaPetroleoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03132SondaRotativaPetroleoV1"]=a;})();
;(function(){if(typeof K["MPM03132SondaRotativaPetroleoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03132SondaRotativaPetroleoV1",true);
