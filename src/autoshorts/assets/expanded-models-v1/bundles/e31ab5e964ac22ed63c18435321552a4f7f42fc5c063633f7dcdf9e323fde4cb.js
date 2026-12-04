;(function(){if(Object.hasOwn(K,"MPM03149ParafusoArquimedesV1")||Object.hasOwn(window,"MPM03149ParafusoArquimedesV1"))throw Error("Expanded namespace occupied: "+"MPM03149ParafusoArquimedesV1");})();
/* Acervo 3D: MPM03149ParafusoArquimedesV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03149ParafusoArquimedesV1 && root.MPM03149ParafusoArquimedesV1 !== api) throw Error('namespace ocupado'); root.MPM03149ParafusoArquimedesV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "captacao", "tubo", "helice", "eixo", "manivela", "descarga", "indicador", "agua", "cavaletes"]);
  const portas = Object.freeze(["captacao", "descarga"]);
  const efeitos = Object.freeze(["agua"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1 });
  const falhas = Object.freeze(['nenhuma', 'rosca_travada']);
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
    const giro = tau * tempo / 2.4;
    return { operando, falha, giro, avanco: tempo / 2.4, vazao: operando ? c.comando : 0 };
  }

  function criar({ THREE: T, tipo, nome = 'MPM03149ParafusoArquimedesV1', escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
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

    function medidor(x, y, z, r = .23) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, C.grafite, r * 1.14, .113, 0, 0, 0);
      cil(q, C.creme, r, .028, 0, 0, .059);
      anel(q, C.ouro, r, .022, 0, 0, .080);
      for (let i = -3; i <= 3; i++) {
        const a = i * .60;
        caixa(q, i === -3 ? C.vermelho : C.ferro, .018, .048, .015,
          -Math.sin(a) * r * .77, Math.cos(a) * r * .77, .085).rotation.z = a;
      }
      const ponteiro = grupo(q, 0, 0, .11);
      caixa(ponteiro, C.vermelho, .024, r * .78, .019, 0, r * .25, 0);
      pino(ponteiro, 0, 0, .025, 'z', .032);
      return v => { ponteiro.rotation.z = 1.8 - 3.6 * limitar(v); };
    }

    bancada(5.45, 2.24);
    const angulo = .39, origem = [-.18, 1.43, -.02], comprimento = 3.94, raio = .535;
    const local = (x, y = 0, z = 0) => [
      origem[0] + x * Math.cos(angulo) - y * Math.sin(angulo),
      origem[1] + x * Math.sin(angulo) + y * Math.cos(angulo), origem[2] + z,
    ];
    function inclinado(pai) {
      const q = grupo(pai, ...origem);
      q.rotation.z = angulo;
      return q;
    }
    const calha = inclinado(p.tubo);
    const dupla = { roughness: .64, metalness: .15, side: T.DoubleSide };
    for (let i = 0; i < 10; i++) {
      const arco = Math.PI / 10;
      const geo = new T.CylinderGeometry(raio, raio, comprimento, 4, 1, true,
        -Math.PI / 2 - (i + 1) * arco + .008, arco - .016);
      geo.rotateZ(-Math.PI / 2);
      malha(calha, geo, i % 2 ? C.tabua : C.madeira, 0, 0, 0, dupla);
    }
    for (const x of [-1.91, -.98, .03, 1.01, 1.92]) {
      const cinta = anel(calha, C.latao, raio, .045, x, 0, 0, 'x', Math.PI);
      cinta.rotateZ(Math.PI / 2);
      for (const y of [-raio, raio]) pino(calha, x, y, .05);
    }
    for (const y of [-raio, raio]) caixa(calha, C.ouro, comprimento, .06, .055, 0, y, 0, metal);
    for (const x of [-1.88, 1.84]) {
      const [px, py, pz] = local(x, -.32, -.25);
      for (const z of [-.48, .48]) {
        barra(p.cavaletes, C.madeira, .17, .16, [px - .22, .34, pz + z], [px, py, pz]);
      }
      cil(p.eixo, C.ferro, .23, .16, ...local(x, 0, -.13), 'z');
    }

    const helicoide = inclinado(p.helice);
    const rotor = grupo(helicoide);
    const passo = comprimento / 3.4;
    // Dezessete trechos contíguos de lâmina, com nervura arredondada na borda.
    for (let trecho = 0; trecho < 17; trecho++) {
      const pontos = [], faces = [], espira = [];
      for (let i = 0; i <= 6; i++) {
        const u = (trecho + i / 6) / 17;
        const a = u * 3.4 * tau, x = comprimento * (u - .5);
        for (const r of [.105, .495]) pontos.push(x, r * Math.cos(a), r * Math.sin(a));
        espira.push(new T.Vector3(x, .495 * Math.cos(a), .495 * Math.sin(a)));
        if (i < 6) {
          const j = i * 2;
          faces.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
        }
      }
      const face = new T.BufferGeometry();
      face.setAttribute('position', new T.Float32BufferAttribute(pontos, 3));
      face.setIndex(faces);
      face.computeVertexNormals();
      malha(rotor, face, C.latao, 0, 0, 0, dupla);
      malha(rotor, new T.TubeGeometry(new T.CatmullRomCurve3(espira), 6, .027, 5), C.ouro, 0, 0, 0, metal);
    }
    const arvore = inclinado(p.eixo);
    cil(arvore, C.ferro, .104, 4.40, .04, 0, 0, 'x');
    const acionamento = inclinado(p.manivela);
    const roda = volante(acionamento, 2.25, 0, 0, .46);
    roda.rotation.y = -Math.PI / 2;
    cil(roda, C.madeira, .075, .34, 0, .36, .18);

    function bacia(pai, x, y, z, w, d) {
      caixa(pai, C.madeira, w, .10, d, x, y, z);
      for (const lado of [-1, 1]) {
        caixa(pai, C.tabua, w, .19, .09, x, y + .10, z + lado * d / 2);
        caixa(pai, C.madeira, .09, .19, d, x + lado * w / 2, y + .10, z);
        caixa(pai, C.ouro, w, .038, .05, x, y + .215, z + lado * d / 2);
      }
    }
    bacia(p.captacao, -2.08, .42, .36, 1.22, 1.19);
    bacia(p.descarga, 1.79, 1.65, .76, 1.65, .55);
    for (const x of [1.21, 2.39]) caixa(p.descarga, C.madeira, .15, 1.27, .16, x, .97, .76);
    const bica = caixa(p.descarga, C.latao, .29, .062, .59, 1.56, 1.91, .28, metal);
    bica.rotation.x = .37;
    for (const x of [1.38, 1.74]) {
      caixa(p.descarga, C.tabua, .075, .13, .59, x, 1.973, .28).rotation.x = .37;
    }
    caixa(p.agua, C.agua, 1.12, .04, 1.08, -2.08, .53, .36, { transparent: true, opacity: .42 });
    const filete = caixa(p.agua, C.agua, 1.52, .039, .41, 1.79, 1.75, .76, { transparent: true, opacity: .42 });
    caixa(p.indicador, C.madeira, .14, .60, .17, -.74, .62, .81);
    const vazao = medidor(-.74, .96, .86, .23);
    const agua = inclinado(p.agua);
    const bolhas = Array.from({ length: 18 }, () => {
      const m = malha(agua, new T.SphereGeometry(1, 9, 6), C.agua, 0, 0, 0, luz(C.agua));
      m.scale.set(.095, .068, .075);
      return m;
    });
    const saida = Array.from({ length: 8 }, () =>
      malha(p.agua, new T.SphereGeometry(.052, 8, 6), C.agua, 0, 0, 0, luz(C.agua)));

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      rotor.rotation.x = -e.giro;
      roda.rotation.z = -e.giro;
      const passoAtual = passo * volta(e.avanco + .25);
      bolhas.forEach((m, i) => {
        const bolso = Math.floor(i / 6), gota = i % 6;
        const x = -1.81 + bolso * passo + passoAtual + (gota % 3) * .13;
        m.position.set(x, -.31 + .07 * (gota % 3), .115 + .12 * Math.floor(gota / 3));
        m.visible = e.operando && x < 1.89;
      });
      saida.forEach((m, i) => {
        const u = volta(e.avanco * 2 + i / saida.length);
        m.position.set(1.55 + u * .96, 1.81 + .18 * Math.sin(Math.PI * u), .76 + .10 * (i % 2));
        m.visible = e.operando;
      });
      filete.visible = e.operando;
      vazao(e.vazao * (.78 + .15 * Math.sin(e.giro)));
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
;(function(){const a=window["MPM03149ParafusoArquimedesV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03149ParafusoArquimedesV1"]=a;})();
;(function(){if(typeof K["MPM03149ParafusoArquimedesV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03149ParafusoArquimedesV1",true);
