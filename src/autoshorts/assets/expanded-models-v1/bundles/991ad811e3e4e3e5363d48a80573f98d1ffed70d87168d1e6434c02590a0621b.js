;(function(){if(Object.hasOwn(K,"MPM03117ProjetorCinemaV1")||Object.hasOwn(window,"MPM03117ProjetorCinemaV1"))throw Error("Expanded namespace occupied: "+"MPM03117ProjetorCinemaV1");})();
/* Acervo 3D: MPM03117ProjetorCinemaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03117ProjetorCinemaV1 && root.MPM03117ProjetorCinemaV1 !== api) throw Error('namespace ocupado');
    root.MPM03117ProjetorCinemaV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "carreteis", "lampada", "condensador", "filme", "grifa", "obturador", "lente", "tela", "indicador", "fluxo"]);
  const portas = Object.freeze(["lampada", "lente"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'filme_travado']);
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
  const suave = x => { const u = limitar(x); return u * u * (3 - 2 * u); };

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
    const fase = volta(tempo * .92 + .48);
    const passo = defeito ? 0 : suave((fase - .08) / .30);
    const avanco = defeito ? 0 : Math.floor(tempo * .92 + .48) + passo;
    const expondo = ativo && !defeito && fase >= .40;
    return { tempo, fase, passo, avanco, expondo, ativo, defeito };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03117ProjetorCinemaV1';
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

    base(5.15, 2.18);
    const eixo = 1.77;
    caixa(p.carcaca, C.petroleo, 2.95, .17, .69, -.58, .66, -.27);
    caixa(p.carcaca, C.salvia, 2.88, 1.97, .15, -.58, 1.66, -.63);
    caixa(p.carcaca, C.petroleo, 2.97, .15, .69, -.57, 2.59, -.31);
    for (const x of [-2.02, .87]) {
      caixa(p.carcaca, C.salvia, .12, 1.94, .71, x, 1.62, -.28);
      caixa(p.carcaca, C.amarelo, .064, 1.94, .055, x, 1.62, .12);
      for (const y of [.70, 1.20, 2.10, 2.57]) pino(p.carcaca, x, y, .162);
    }
    for (const y of [.67, 2.59]) caixa(p.carcaca, C.amarelo, 2.89, .047, .054, -.57, y, .12);
    for (const x of [-1.82, .67]) viga(p.carcaca, C.petroleo, .14, .19, [x,.25,-.48],[x,.63,-.34]);
    const superior = roda(p.carreteis, -1.09, 3.15, .07, .57, C.salvia, 6);
    const inferior = roda(p.carreteis, -.83, .83, .58, .46, C.cobre, 6);
    anel(superior,C.escuro,.43,.057,0,0,-.042);
    anel(inferior,C.escuro,.33,.052,0,0,-.043);
    for (const [x,y,z] of [[-1.09,3.15,.07],[-.83,.83,.58]]) {
      haste(p.carreteis,C.metal,.078,[x,y,-.60],[x,y,z]);
    }
    cil(p.lampada,C.petroleo,.34,.13,-1.73,eixo,.22,'x');
    cil(p.lampada,C.cobre,.19,.32,-1.58,eixo,.22,'x',20,aco,.28);
    anel(p.lampada,C.amarelo,.25,.039,-1.46,eixo,.22,'x');
    elipse(p.lampada,C.creme,-1.43,eixo,.22,.22,.17,.17,vidro,20);
    const filamento = elipse(p.lampada,C.amarelo,-1.34,eixo,.22,.098,.075,.09,luz(C.amarelo));
    lente(p.condensador,-1.02,eixo,.22,.32);
    lente(p.condensador,-.79,eixo,.22,.27);
    const trilho = [[-.57,3.10,.14],[-.33,2.69,.30],[-.31,2.20,.45],[-.31,1.77,.45],[-.31,1.34,.45],[-.39,.93,.57]];
    tubo(p.filme,C.cobre,.071,trilho,26);
    caixa(p.filme,C.cobre,.245,1.24,.053,-.31,1.83,.456);
    const fotogramas = [];
    for (let i = 0; i < 8; i++) {
      const q = grupo(p.filme,-.31,0,.489);
      caixa(q,i%2 ? C.petroleo : C.escuro,.127,.089,.018,0,0,0);
      for (const x of [-.09,.09]) caixa(q,C.creme,.035,.048,.019,x,0,.006);
      fotogramas.push(q);
    }
    for (const y of [1.21,2.44]) {
      cil(p.grifa,C.petroleo,.106,.23,-.30,y,.44,'x');
      anel(p.grifa,C.metal,.094,.018,-.164,y,.44,'x');
    }
    const manivela = grupo(p.grifa,.045,2.29,.44);
    cil(manivela,C.cobre,.143,.09,0,0,0,'z');
    pino(manivela,0,.09,.06);
    const dente = caixa(p.grifa,C.metal,.27,.068,.078,-.02,2.13,.53);
    const disco = grupo(p.obturador,.17,1.97,.26);
    anel(disco,C.cobre,.32,.023,0,0,-.063);
    const setor = new T.CylinderGeometry(.34,.34,.07,26,1,false,0,Math.PI*.95).rotateX(Math.PI/2);
    malha(disco,setor,C.petroleo);
    cil(disco,C.metal,.082,.15,0,0,0,'z');
    lente(p.lente,.60,eixo,.25,.30);
    lente(p.lente,.93,eixo,.25,.34);
    for (const x of [.65,.72,.80,.87]) anel(p.lente,C.escuro,.345,.024,x,eixo,.25,'x');
    const quadro = grupo(p.tela,2.02,eixo,.13);
    caixa(quadro,C.creme,.085,1.23,1.03,0,0,0);
    for (const z of [-.53,.53]) caixa(quadro,C.amarelo,.11,1.31,.068,0,0,z);
    for (const y of [-.64,.64]) caixa(quadro,C.petroleo,.12,.081,1.10,0,y,0);
    const imagem = caixa(quadro,C.laranja,.013,.60,.56,.049,0,.026,luz(C.laranja,.45));
    const simbolo = cil(quadro,C.amarelo,.154,.022,.062,.06,.075,'x',18,luz(C.amarelo,.55));
    haste(p.tela,C.petroleo,.083,[2.02,.24,.13],[2.02,1.19,.13]);
    const ler = medidor(1.39,.71,.72,.21);
    const focos = [-.23,0,.24].map(dy => contas(p.fluxo,C.amarelo,8,.037,
      [[-1.41,eixo,.22],[-.94,eixo+dy*.55,.23],[-.31,eixo,.43],[.93,eixo,.26],[1.98,eixo+dy,.17]]));
    const miolo = traco(p.fluxo,C.amarelo,.011,[.96,eixo,.25],[1.98,eixo,.25]);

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
      superior.rotation.z = -e.avanco * .41;
      inferior.rotation.z = e.avanco * .53;
      fotogramas.forEach((q, i) => { q.position.y = 1.275 + .145 * volta((i - e.passo) / 8) * 8; });
      manivela.rotation.z = e.defeito ? 0 : -TAU * e.fase;
      dente.position.y = 2.15 - .14 * e.passo;
      dente.position.x = -.025 - .09 * Math.sin(Math.PI * e.passo);
      disco.rotation.z = e.defeito ? .78 : .78 - TAU * e.fase;
      filamento.scale.setScalar(e.ativo ? .10 : .057);
      imagem.visible = e.expondo;
      simbolo.visible = e.expondo;
      miolo.visible = e.expondo;
      focos.forEach((f,i) => f(e.tempo*2+i*.10,e.expondo));
      ler(e.expondo ? .84 : .07);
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
;(function(){const a=window["MPM03117ProjetorCinemaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03117ProjetorCinemaV1"]=a;})();
;(function(){if(typeof K["MPM03117ProjetorCinemaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03117ProjetorCinemaV1",true);
