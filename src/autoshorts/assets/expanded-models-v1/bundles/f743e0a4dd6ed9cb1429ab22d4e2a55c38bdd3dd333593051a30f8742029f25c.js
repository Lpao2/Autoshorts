;(function(){if(Object.hasOwn(K,"MPM03089BateriaIonLitioV1")||Object.hasOwn(window,"MPM03089BateriaIonLitioV1"))throw Error("Expanded namespace occupied: "+"MPM03089BateriaIonLitioV1");})();
/* Acervo 3D: MPM03089BateriaIonLitioV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03089BateriaIonLitioV1 && root.MPM03089BateriaIonLitioV1 !== api) throw Error('namespace ocupado'); root.MPM03089BateriaIonLitioV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "involucro", "anodo", "catodo", "separador", "terminal_negativo", "terminal_positivo", "circuito", "indicador", "fluxo"]);
  const portas = Object.freeze(["terminal_negativo", "terminal_positivo"]);
  const pois = Object.freeze(["centro", "base", "involucro", "anodo", "catodo", "separador", "terminal_negativo", "terminal_positivo", "circuito", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'circuito_aberto']);
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  function suave(n, a, b) {
    const u = limite((n - a) / (b - a));
    return u * u * (3 - 2 * u);
  }

  function normalizar(controles) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const fase = volta(tempo / 6 + .06);
    const carregando = fase < .5;
    const carga = .17 + .66 * (carregando ? suave(fase, 0, .5) : 1 - suave(fase, .5, 1));
    return { ativo, falhou, tempo, carregando, carga: ativo && !falhou ? carga : .17 };
  }

  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, vidro: 0xb7d3ca, borracha: 0x455451,
  });

  function bloco(T, w, h, d, r = .035) {
    r = Math.min(r, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const ponto = new T.Vector3(), centro = new T.Vector3(), normal = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      ponto.fromBufferAttribute(pos, i);
      centro.set(
        limite(ponto.x, -w / 2 + r, w / 2 - r),
        limite(ponto.y, -h / 2 + r, h / 2 - r),
        limite(ponto.z, -d / 2 + r, d / 2 - r),
      );
      normal.subVectors(ponto, centro).normalize();
      ponto.copy(centro).addScaledVector(normal, r);
      pos.setXYZ(i, ponto.x, ponto.y, ponto.z);
      nor.setXYZ(i, normal.x, normal.y, normal.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03089BateriaIonLitioV1';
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
    const materiais = new Map(), geometrias = new Set();

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .7, metalness: .09, ...op }));
      }
      const m = new T.Mesh(geo, materiais.get(chave));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    const aco = { roughness: .47, metalness: .26 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    const luz = (cor, intensidade = .7) => ({ emissive: cor, emissiveIntensity: intensidade });
    const vetor = ponto => new T.Vector3(...ponto);

    function caixa(pai, cor, w, h, d, x, y, z, op, raio) {
      return malha(pai, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function haste(m, a, b) {
      const inicio = vetor(a), delta = vetor(b).sub(inicio);
      m.position.copy(inicio).addScaledVector(delta, .5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize());
      m.scale.y = delta.length();
      return m;
    }
    function cilindro(pai, cor, r, h, x, y, z, eixo = 'y', n = 24, op = aco, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function barra(pai, cor, raio, a, b, n = 12, op = aco) {
      return haste(cilindro(pai, cor, raio, 1, 0, 0, 0, 'y', n, op), a, b);
    }
    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 28, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function elipse(pai, cor, x, y, z, rx, ry, rz, op) {
      const m = malha(pai, new T.SphereGeometry(1, 12, 8), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(vetor), false, 'centripetal');
    }
    function tubo(pai, cor, raio, caminho, op = aco, segmentos = 24) {
      return malha(pai, new T.TubeGeometry(caminho, segmentos, raio, 6, false), cor, 0, 0, 0, op);
    }
    function base(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.petroleo, .48, .16, d * .94, x, .08, 0);
        for (const z of [-d * .38, d * .38]) cilindro(p.base, C.metal, .07, .05, x, .18, z, 'y', 6);
      }
      caixa(p.base, C.petroleo, w, .17, d, 0, .24, 0);
      caixa(p.base, C.salvia, w * .94, .043, d * .92, 0, .337, 0);
      for (const x of [-w * .38, w * .38]) {
        caixa(p.base, C.metal, w * .14, .048, .035, x, .23, d / 2);
      }
    }
    function medidor(pai, x, y, z, r) {
      cilindro(pai, C.petroleo, r * 1.12, .13, x, y, z, 'z');
      cilindro(pai, C.creme, r * .98, .025, x, y, z + .07, 'z');
      anel(pai, C.amarelo, r, .024, x, y, z + .09);
      for (let i = 0; i < 9; i++) {
        const a = 2.25 - i * .56;
        const q = grupo(pai, x, y, z + .092);
        q.rotation.z = a;
        caixa(q, i > 6 ? C.vermelho : C.petroleo, .021, r * .18, .012, 0, r * .78, 0);
      }
      const ponteiro = grupo(pai, x, y, z + .12);
      caixa(ponteiro, C.cobre, .027, r * .91, .021, 0, r * .33, 0);
      cilindro(pai, C.petroleo, .041, .035, x, y, z + .135, 'z', 12);
      return valor => { ponteiro.rotation.z = 2.25 - 4.48 * limite(valor); };
    }
    function particulas(pai, cor, n, r, caminho) {
      const geo = new T.SphereGeometry(r, 7, 5);
      const pontos = Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, luz(cor)));
      return (fase, visivel, tamanho = 1, reverso = false) => {
        pontos.forEach((m, i) => {
          const u = volta(fase + i / n);
          caminho.getPointAt(reverso ? 1 - u : u, m.position);
          m.rotation.set(0, 0, 0);
          m.scale.setScalar(tamanho);
          m.visible = visivel;
        });
      };
    }

    base(4.32, 1.81);
    caixa(p.involucro, C.salvia, 3.64, 1.93, .17, 0, 1.39, -.56);
    for (const x of [-1.78, 1.78]) {
      caixa(p.involucro, C.petroleo, .16, 1.96, .94, x, 1.39, -.22);
      caixa(p.involucro, C.amarelo, .076, 1.92, .070, x, 1.39, .29);
      for (const y of [.56, 1.08, 1.60, 2.15]) cilindro(p.involucro, C.metal, .049, .035, x, y, .339, 'z', 6);
    }
    for (const y of [.45, 2.35]) {
      caixa(p.involucro, C.salvia, 3.55, .11, .91, 0, y, -.21);
      caixa(p.involucro, C.amarelo, 3.51, .049, .060, 0, y, .27);
    }
    const eletrodos = [
      [p.anodo, -1, C.cobre, 0x485953],
      [p.catodo, 1, C.metal, 0x718c9c],
    ];
    for (const [q, lado, coletor, materia] of eletrodos) {
      caixa(q, coletor, .105, 1.66, .86, lado * 1.39, 1.40, .05);
      caixa(q, materia, .74, 1.50, .74, lado * .97, 1.39, .07);
      for (let i = 0; i < 8; i++) {
        caixa(q, coletor, .68, .024, .065, lado * .99, .75 + i * .18, .45);
        for (let j = 0; j < 3; j++) {
          elipse(q, materia === 0x485953 ? C.metal : C.creme,
            lado * (.77 + j * .20), .82 + i * .174, .45, .039, .039, .020);
        }
      }
    }
    caixa(p.separador, C.vidro, .23, 1.69, .80, 0, 1.41, .08, vidro);
    for (let i = 0; i < 9; i++) {
      barra(p.separador, C.creme, .023, [-.129, .69 + i * .178, .489], [.129, .69 + i * .178, .489], 8);
    }
    for (const x of [-.123, .123]) caixa(p.separador, C.amarelo, .042, 1.73, .064, x, 1.4, .493);

    const topo = 2.54;
    for (const [q, x, cor] of [[p.terminal_negativo, -1.39, C.cobre], [p.terminal_positivo, 1.39, C.vermelho]]) {
      cilindro(q, C.petroleo, .195, .10, x, 2.44, .14);
      cilindro(q, C.creme, .159, .10, x, 2.50, .14);
      cilindro(q, cor, .108, .17, x, topo + .07, .14, 'y', 8);
      anel(q, C.metal, .093, .024, x, topo + .14, .14, 'y', 14);
    }
    const fio = curva([[-1.39, 2.70, .14], [-1.28, 3.20, .14], [-.57, 3.29, .23],
      [0, 3.30, .30], [.59, 3.29, .23], [1.29, 3.20, .14], [1.39, 2.70, .14]]);
    tubo(p.circuito, C.petroleo, .069, fio);
    caixa(p.circuito, C.metal, .79, .21, .51, 0, 3.18, .29);
    const chave = grupo(p.circuito, 0, 3.33, .51);
    cilindro(chave, C.escuro, .13, .082, 0, 0, 0, 'z', 14);
    caixa(chave, C.cobre, .071, .25, .098, 0, .075, .065);
    const mostra = medidor(p.indicador, 1.56, 2.58, .49, .22);
    caixa(p.indicador, C.petroleo, 1.20, .24, .113, -.39, .66, .62);
    const carga = caixa(p.indicador, C.azul, .99, .111, .058, -.39, .66, .696, luz(C.azul, .24));
    for (let i = 0; i < 4; i++) caixa(p.indicador, C.creme, .018, .18, .02, -.79 + i * .28, .66, .74);
    const eletrons = particulas(p.fluxo, C.amarelo, 11, .046, curva(fio.points.map(v => [v.x, v.y, v.z + .085])));
    const ions = [.93, 1.30, 1.68, 2.03].map(y => particulas(p.fluxo, C.agua, 6, .047,
      curva([[1.19, y, .48], [.51, y + .067, .51], [0, y, .55], [-.57, y - .06, .53], [-1.18, y, .48]])));

    // Repõe também as poses dos elementos ocultos antes de avaliar o quadro pedido.
    const repouso = [];
    g.traverse(m => {
      if (m.isMesh) repouso.push([m, m.position.clone(), m.quaternion.clone(), m.scale.clone(), m.visible]);
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, rot, scale, visivel] of repouso) {
        m.position.copy(pos);
        m.quaternion.copy(rot);
        m.scale.copy(scale);
        m.visible = visivel;
      }
      const temCorrente = e.ativo && !e.falhou;
      chave.rotation.set(e.falhou ? -.57 : 0, 0, e.carregando ? .62 : -.62);
      mostra(e.carga);
      carga.scale.x = e.carga;
      carga.position.x = -.885 + .495 * e.carga;
      eletrons(e.tempo * .75, temCorrente, 1, e.carregando);
      ions.forEach((reproduzir, i) => reproduzir(e.tempo * .59 + i * .11, temCorrente, 1, !e.carregando));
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
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03089BateriaIonLitioV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03089BateriaIonLitioV1"]=a;})();
;(function(){if(typeof K["MPM03089BateriaIonLitioV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03089BateriaIonLitioV1",true);
