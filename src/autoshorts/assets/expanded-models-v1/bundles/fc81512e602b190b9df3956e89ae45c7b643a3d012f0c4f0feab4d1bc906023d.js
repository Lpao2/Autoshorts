;(function(){if(Object.hasOwn(K,"MPM03152CalculadoraMecanicaEngrenagensV1")||Object.hasOwn(window,"MPM03152CalculadoraMecanicaEngrenagensV1"))throw Error("Expanded namespace occupied: "+"MPM03152CalculadoraMecanicaEngrenagensV1");})();
/* Acervo 3D: MPM03152CalculadoraMecanicaEngrenagensV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03152CalculadoraMecanicaEngrenagensV1 && root.MPM03152CalculadoraMecanicaEngrenagensV1 !== api) throw Error('namespace ocupado'); root.MPM03152CalculadoraMecanicaEngrenagensV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "manivela", "transmissao", "tambores", "mostradores", "transporte", "travas", "indicador"]);
  const portas = Object.freeze([]);
  const efeitos = Object.freeze([]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'transporte_travado']);
  const tau = 2 * Math.PI;
  const volta = n => n - Math.floor(n);
  const limitar = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));

  function normalizar(controles = {}) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const falha = c.ligado && c.comando > 0 && c.falha !== 'nenhuma';
    const operando = c.ligado && c.comando > 0 && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const ciclo = falha && Number.isFinite(t) ? Math.max(0, t) * c.comando : tempo;
    const contagem = ciclo / 1.0;
    return { operando: operando || falha, falha, contagem, passo: Math.floor(contagem), fase: volta(contagem) };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03152CalculadoraMecanicaEngrenagensV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = grupo(null);
    g.name = nome;
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map(), geometrias = new Set();

    function grupo(pai, x = 0, y = 0, z = 0, nomeGrupo = '') {
      const q = new T.Group();
      q.name = nomeGrupo;
      q.position.set(x, y, z);
      if (pai) pai.add(q);
      return q;
    }

    function material(cor, op) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      }
      return materiais.get(chave);
    }

    function malha(pai, geo, cor, x, y, z, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    const C = {
      base: 0x394f4d, ferro: 0x45514b, grafite: 0x373833, madeira: 0x906044,
      tabua: 0xb1835c, latao: 0xc79b58, ouro: 0xe3c07e, cobre: 0xb88052,
      creme: 0xf1e2ba, aco: 0x9badae, agua: 0x64add1, vermelho: 0xb75642,
    };
    const metal = { roughness: .52, metalness: .27 };
    const luz = cor => ({ emissive: cor, emissiveIntensity: .55 });
    const V = xyz => new T.Vector3(...xyz);

    function bloco(w, h, d, b = .035) {
      const r = Math.min(b, w * .27, h * .27, d * .27);
      const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
      const { position, normal } = geo.attributes;
      const ponto = new T.Vector3(), centro = new T.Vector3(), n = new T.Vector3();
      for (let i = 0; i < position.count; i++) {
        ponto.fromBufferAttribute(position, i);
        centro.set(limitar(ponto.x, r - w / 2, w / 2 - r), limitar(ponto.y, r - h / 2, h / 2 - r),
          limitar(ponto.z, r - d / 2, d / 2 - r));
        n.subVectors(ponto, centro).normalize();
        ponto.copy(centro).addScaledVector(n, r);
        position.setXYZ(i, ponto.x, ponto.y, ponto.z);
        normal.setXYZ(i, n.x, n.y, n.z);
      }
      return geo;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op) {
      return malha(pai, bloco(w, h, d), cor, x, y, z, op);
    }

    function cil(pai, cor, r, h, x, y, z, eixo = 'z', op = metal, baixo = r, n = 20) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', arco = tau) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 6, 30, arco), cor, x, y, z, metal);
      if (eixo === 'x') m.rotation.y = -Math.PI / 2;
      if (eixo === 'y') m.rotation.x = -Math.PI / 2;
      return m;
    }

    function alinhar(m, a, b) {
      const delta = V(b).sub(V(a));
      m.position.copy(V(a)).addScaledVector(delta, .5);
      m.scale.y = Math.max(.001, delta.length());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    }

    function barra(pai, cor, w, d, a, b, op) {
      const m = caixa(pai, cor, w, 1, d, 0, 0, 0, op);
      alinhar(m, a, b);
      return m;
    }

    function pino(pai, x, y, z, eixo = 'z', r = .042) {
      return cil(pai, C.ouro, r, .035, x, y, z, eixo, metal, r, 6);
    }

    function bancada(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.base, .42, .16, d, x, .08, 0);
        for (const z of [-d * .42, d * .42]) pino(p.base, x, .29, z, 'y');
      }
      caixa(p.base, C.base, w, .12, d, 0, .22, 0);
      for (let i = -2; i <= 2; i++) caixa(p.base, i % 2 ? C.madeira : C.tabua, w - .08, .065, d / 5 - .013, 0, .306, i * d / 5);
      caixa(p.base, C.latao, w * .5, .036, .028, 0, .234, d / 2);
    }

    function volante(pai, x, y, z, r, cor = C.latao, raios = 6) {
      const q = grupo(pai, x, y, z);
      anel(q, cor, r, r * .10, 0, 0, 0);
      anel(q, C.grafite, r * .97, r * .055, 0, 0, -.073);
      for (let i = 0; i < raios; i++) {
        const a = i * tau / raios;
        barra(q, cor, r * .12, .10, [0, 0, 0], [r * Math.cos(a), r * Math.sin(a), 0], metal);
      }
      cil(q, C.aco, r * .28, .20, 0, 0, 0);
      pino(q, 0, 0, .11, 'z', r * .16);
      return q;
    }


    bancada(5.15, 2.29);
    const moldura = p.carcaca;
    caixa(moldura, C.madeira, 4.65, 1.73, .22, .06, 1.33, -.70);
    for (const x of [-2.25, 2.36]) {
      caixa(moldura, C.tabua, .19, 1.78, 1.34, x, 1.31, -.078);
      caixa(moldura, C.ouro, .081, 1.69, .07, x, 1.35, .619, metal);
      for (const y of [.56, .91, 1.55, 2.04]) pino(moldura, x, y, .674, 'z', .037);
    }
    for (const y of [.44, 2.22]) {
      caixa(moldura, C.tabua, 4.58, .14, 1.23, .06, y, -.11);
      caixa(moldura, C.ouro, 4.58, .046, .055, .06, y, .535, metal);
    }
    for (let i = 0; i < 7; i++) pino(moldura, -1.82 + i * .635, 2.28, .412, 'y', .034);
    caixa(moldura, C.madeira, 4.36, .066, .23, .05, 2.34, -.32);
    const manivela = volante(p.manivela, -1.64, 1.30, .64, .46, C.latao, 5);
    cil(manivela, C.madeira, .078, .27, -.27, .21, .20);
    cil(p.manivela, C.aco, .074, .78, -1.65, 1.30, .22, 'z');

    function engrenagem(x, y, z, r, n, cor) {
      const q = volante(p.transmissao, x, y, z, r * .94, cor, 4);
      for (let i = 0; i < n; i++) {
        const a = i / n * tau;
        const dente = caixa(q, cor, .102, .10, .123, -r * Math.sin(a), r * Math.cos(a), 0, metal);
        dente.rotation.z = a;
      }
      return q;
    }
    const trem = [
      [-.86, 1.12, .345, 16, C.cobre], [-.24, .98, .274, 13, C.aco],
      [.28, 1.05, .242, 11, C.latao], [.88, 1.02, .34, 16, C.cobre],
      [1.64, 1.08, .405, 19, C.latao],
    ];
    const engrenagens = trem.map(([x, y, r, n, cor]) => engrenagem(x, y, .34, r, n, cor));
    for (const [x, y] of [[-.86, 1.12], [-.24, .98], [.28, 1.05], [.88, 1.02], [1.64, 1.08]]) {
      cil(p.transmissao, C.aco, .052, .53, x, y, .035);
    }

    const cores = [0xe5d1a9, 0xddb470, 0xc88959, 0xb55c4a, 0xab7774,
      0x827988, 0x6b94a1, 0x699490, 0x87a682, 0xd7b159];
    const xs = [1.64, .57, -.50];
    const tambores = xs.map(x => {
      const q = grupo(p.tambores, x, 1.86, .04);
      cil(q, C.ferro, .343, .70, 0, 0, 0, 'x', metal, .343, 20);
      for (const lado of [-1, 1]) anel(q, C.latao, .344, .029, lado * .367, 0, 0, 'x');
      for (let i = 0; i < 10; i++) {
        const fiada = grupo(q);
        fiada.rotation.x = i * tau / 10;
        caixa(fiada, cores[i], .653, .204, .047, 0, 0, .341);
        caixa(fiada, C.grafite, .115, .083, .025, -.237 + .0527 * i, 0, .371);
      }
      return q;
    });

    for (const x of xs) {
      const janela = p.mostradores;
      for (const dx of [-.395, .395]) caixa(janela, C.latao, .045, .32, .08, x + dx, 1.865, .454, metal);
      for (const y of [1.66, 2.06]) caixa(janela, C.ouro, .807, .043, .08, x, y, .454, metal);
      caixa(janela, C.grafite, .066, .10, .043, x, 2.05, .509, metal);
    }
    const cames = [1.10, .03].map((x, i) => {
      const q = grupo(p.transporte, x, 1.51, .60);
      cil(q, C.cobre, .099, .16, 0, 0, 0);
      caixa(q, C.ouro, .84, .074, .079, -.14, .069, .066, metal);
      caixa(q, C.cobre, .094, .158, .123, -.55, .008, .081, metal);
      pino(q, 0, 0, .106);
      const excentrico = grupo(p.transporte, xs[i], 1.52, .57);
      cil(excentrico, C.latao, .132, .069, .074, 0, 0);
      return [q, excentrico];
    });
    const linguetas = xs.map(x => {
      const q = grupo(p.travas, x, .65, .54);
      cil(q, C.cobre, .088, .097, 0, 0, 0);
      caixa(q, C.ouro, .27, .059, .075, -.11, .08, .046, metal);
      caixa(q, C.madeira, .24, .09, .29, 0, -.10, -.024);
      return q;
    });
    const bandeira = grupo(p.indicador, -1.67, 2.19, .30);
    caixa(p.indicador, C.latao, .47, .27, .35, -1.67, 2.32, -.01, metal);
    caixa(bandeira, C.ferro, .093, .45, .08, 0, .11, 0, metal);
    caixa(bandeira, C.vermelho, .41, .19, .077, .15, .34, 0);

    const suavizar = x => {
      const v = limitar(x);
      return v * v * (3 - 2 * v);
    };

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      const n = 97 + e.passo, u = e.fase;
      const dezena = n % 10 === 9 && !e.falha;
      const centena = n % 100 === 99 && !e.falha;
      const etapas = [suavizar((u - .12) / .30), dezena ? suavizar((u - .42) / .23) : 0,
        centena ? suavizar((u - .65) / .23) : 0];
      const digitos = [n % 10, e.falha ? 9 : Math.floor(n / 10) % 10, e.falha ? 0 : Math.floor(n / 100) % 10];
      tambores.forEach((q, i) => { q.rotation.x = -(digitos[i] + etapas[i]) * tau / 10; });
      manivela.rotation.z = -e.contagem * tau;
      engrenagens.forEach((q, i) => {
        const sentido = i % 2 ? 1 : -1;
        const dentes = trem[i][3];
        q.rotation.z = sentido * (e.passo + etapas[0]) * tau * 2 / dentes + i * .12;
      });
      const golpes = [
        dezena ? Math.sin(Math.PI * suavizar((u - .37) / .36)) : 0,
        centena ? Math.sin(Math.PI * suavizar((u - .58) / .36)) : 0,
      ];
      cames.forEach(([q, came], i) => {
        q.rotation.z = -.42 * golpes[i];
        came.rotation.z = -(digitos[i] + etapas[i]) * tau / 10;
      });
      linguetas.forEach((q, i) => { q.rotation.z = .39 * Math.sin(etapas[i] * Math.PI); });
      bandeira.rotation.z = -1.3 + .9 * Math.max(...golpes);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const alvo = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return alvo ? new T.Box3().setFromObject(alvo).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03152CalculadoraMecanicaEngrenagensV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03152CalculadoraMecanicaEngrenagensV1"]=a;})();
;(function(){if(typeof K["MPM03152CalculadoraMecanicaEngrenagensV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03152CalculadoraMecanicaEngrenagensV1",true);
