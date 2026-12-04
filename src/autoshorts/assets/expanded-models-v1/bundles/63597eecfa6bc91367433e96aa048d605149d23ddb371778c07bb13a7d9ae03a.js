;(function(){if(Object.hasOwn(K,"MPM03119BinoculoPrismasV1")||Object.hasOwn(window,"MPM03119BinoculoPrismasV1"))throw Error("Expanded namespace occupied: "+"MPM03119BinoculoPrismasV1");})();
/* Acervo 3D: MPM03119BinoculoPrismasV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03119BinoculoPrismasV1 && root.MPM03119BinoculoPrismasV1 !== api) throw Error('namespace ocupado');
    root.MPM03119BinoculoPrismasV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "tubos", "objetivas", "prisma_entrada", "prisma_saida", "oculares", "foco", "indicador", "fluxo"]);
  const portas = Object.freeze(["objetivas", "oculares"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'desalinhado']);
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
    const foco = ativo && !defeito ? .54 + .40*Math.sin(tempo*1.8) : .15;
    return { tempo, ativo, defeito, foco, curso: .16*(foco-.5) };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03119BinoculoPrismasV1';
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
    const vidro = { roughness: .39, transparent: true, opacity: .39, depthWrite: false, side: T.DoubleSide };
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

    function meiaCasca(pai, cor, x, y, z, raio, extensao) {
      const geo = new T.CylinderGeometry(raio, raio, extensao, 26, 1, true, Math.PI / 2, Math.PI);
      const casco = malha(pai, geo, cor, x, y, z, { ...aco, side: T.DoubleSide });
      casco.rotation.z = -Math.PI / 2;
      for (const lado of [-1, 1]) {
        const ar = malha(pai, new T.TorusGeometry(raio, .031, 6, 23, Math.PI), C.amarelo,
          x + lado * extensao / 2, y, z);
        ar.rotateY(Math.PI / 2);
        ar.rotateZ(-Math.PI / 2);
        caixa(pai, C.amarelo, extensao, .052, .057, x, y + lado * raio, z);
      }
    }

    function lente(pai, x, y, z, r, eixo = 'x', cor = C.azul) {
      const q = grupo(pai, x, y, z);
      if (eixo === 'x') q.rotation.y = Math.PI / 2;
      anel(q, C.petroleo, r, .071, 0, 0, 0);
      for (const zp of [-.068, .068]) anel(q, C.amarelo, r, .025, 0, 0, zp);
      elipse(q, cor, 0, 0, 0, r * .96, r * .96, r * .34, vidro, 24);
      for (let i = 0; i < 4; i++) {
        const a = i * TAU / 4 + .75;
        pino(q, Math.cos(a) * r, Math.sin(a) * r, .086, 'z', .03);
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

    function traco(pai, cor, r, a, b) {
      return haste(pai, cor, r, a, b, luz(cor, .35), 7);
    }

    base(5.08, 2.56, true);
    for (const z of [-.66,.60]) {
      const y = z > 0 ? 1.61 : 1.91;
      meiaCasca(p.tubos,C.salvia,-.55,y,z,.60,2.62);
      if (z < 0) {
        const geo = new T.CylinderGeometry(.60,.60,2.62,26,1,true);
        malha(p.tubos,geo,C.petroleo,-.55,y,z).rotation.z = -Math.PI/2;
      }
      for (const x of [-1.67,-1.49, .54,.70]) anel(p.tubos,C.petroleo,.591,.047,x,y,z,'x');
      lente(p.objetivas,-1.95,y,z,.49);
      lente(p.objetivas,-1.76,y,z,.43);
      viga(p.tubos,C.petroleo,.20,.22,[-1.12,.24,z],[-1.12,y-.56,z]);
    }
    const z = .66;
    const vidroPrisma = { ...vidro, opacity: .41 };
    const blocoA = [[-1.28,1.35],[-.31,1.35],[-.74,2.31]];
    perfil(p.prisma_entrada,0x85b5bd,blocoA,.35,.55,vidroPrisma);
    for (let i = 0; i < blocoA.length; i++) {
      const a = blocoA[i], b = blocoA[(i+1)%blocoA.length];
      haste(p.prisma_entrada,C.metal,.026,[...a,.90],[...b,.90]);
      haste(p.prisma_entrada,C.metal,.026,[...a,.35],[...a,.90]);
    }
    caixa(p.prisma_entrada,C.petroleo,.77,.12,.46,-.77,1.31,.61);
    const prismaB = grupo(p.prisma_saida,.39,1.95,.52);
    const ladoB = [[-.45,-.32],[.54,-.32],[.05,.50]];
    const blocoB = perfil(prismaB,0xb1b0c8,ladoB,-.29,.58,vidroPrisma);
    blocoB.rotation.x = Math.PI/2;
    for (let i = 0; i < ladoB.length; i++) {
      const [x,y] = ladoB[i], [u,v] = ladoB[(i+1)%ladoB.length];
      haste(prismaB,C.amarelo,.026,[x,.29,y],[u,.29,v]);
      haste(prismaB,C.metal,.024,[x,-.29,y],[x,.29,y]);
    }
    caixa(prismaB,C.petroleo,.76,.116,.56,0,-.32,0);
    const oculares = [-.66,.47].map((zc,i) => {
      const q = grupo(p.oculares,1.16,i ? 1.90 : 2.12,zc);
      for (const x of [-.14,-.06,.02,.10,.18]) anel(q,C.escuro,.31,.044,x,0,0,'x');
      lente(q,.29,0,0,.28);
      lente(q,.49,0,0,.239);
      return q;
    });
    const ajuste = grupo(p.foco,.10,2.64,-.11);
    cil(ajuste,C.petroleo,.242,.26,0,0,0,'x');
    for (let i=0;i<16;i++) {
      const a = i*TAU/16;
      const nervura = caixa(ajuste,C.salvia,.28,.06,.068,0,.231*Math.cos(a),.231*Math.sin(a));
      nervura.rotation.x = a;
    }
    anel(ajuste,C.amarelo,.213,.022,.144,0,0,'x');
    haste(p.foco,C.metal,.055,[-.21,2.64,-.11],[.71,2.64,-.11]);
    haste(p.foco,C.salvia,.101,[.77,2.22,-.69],[.77,2.22,.51]);
    const caminho = [[-2.19,1.61,z],[-1.10,1.61,z],[-.78,1.61,z],[-.78,2.01,z],
      [-.46,2.01,z],[.22,2.01,z],[.22,2.01,.39],[.55,1.92,.39],[1.83,1.90,.46]];
    // Segmentos retos preservam as quinas das reflexões.
    const raios = caminho.slice(1).map((b,i) => traco(p.fluxo, C.amarelo,.018,caminho[i],b));
    const linha = new T.CurvePath();
    caminho.slice(1).forEach((b,i) => linha.add(new T.LineCurve3(V(caminho[i]),V(b))));
    const pulso = contas(p.fluxo,C.amarelo,18,.04,linha);
    const ler = medidor(1.86,.74,.88,.219);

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
      oculares.forEach(q => { q.position.x = 1.16 + e.curso; });
      ajuste.rotation.x = e.foco*4;
      prismaB.rotation.z = e.defeito ? .24 : 0;
      raios.forEach((q,i) => { q.visible = e.ativo && (!e.defeito || i < 5); });
      pulso(e.tempo*.95,e.ativo && !e.defeito,.94);
      ler(e.foco);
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
;(function(){const a=window["MPM03119BinoculoPrismasV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03119BinoculoPrismasV1"]=a;})();
;(function(){if(typeof K["MPM03119BinoculoPrismasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03119BinoculoPrismasV1",true);
