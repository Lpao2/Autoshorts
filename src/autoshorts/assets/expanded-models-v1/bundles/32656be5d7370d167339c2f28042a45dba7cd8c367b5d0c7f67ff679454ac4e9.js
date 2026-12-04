;(function(){if(Object.hasOwn(K,"MPM03112TelhadoCalhaV1")||Object.hasOwn(window,"MPM03112TelhadoCalhaV1"))throw Error("Expanded namespace occupied: "+"MPM03112TelhadoCalhaV1");})();
/* Acervo 3D: MPM03112TelhadoCalhaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03112TelhadoCalhaV1 && root.MPM03112TelhadoCalhaV1 !== api) throw Error('namespace ocupado'); root.MPM03112TelhadoCalhaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "paredes", "madeiramento", "telhas", "rufo", "calha", "condutor", "indicador", "agua"]);
  const pois = Object.freeze(["centro", "base", "paredes", "madeiramento", "telhas", "rufo", "calha", "condutor", "indicador"]);
  const portas = Object.freeze(["condutor"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'rufo_ausente']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);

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
    const nivel = ativo ? .59 + .26 * Math.sin(tempo*1.65) - (falhou ? .26 : 0) : 0;
    return { ativo, falhou, tempo, nivel };
  }

  function bloco(T, w, h, d, r = .035) {
    r = Math.min(r, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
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
    g.name = nome || 'MPM03112TelhadoCalhaV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const materiais = new Map();
    const geometrias = new Set();
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    const ferro = { roughness: .52, metalness: .23 };
    const vidro = { transparent: true, opacity: .39, depthWrite: false, side: T.DoubleSide };
    const luz = (cor, emissiveIntensity = .63) => ({ emissive: cor, emissiveIntensity });

    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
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

    function caixa(pai, cor, w, h, d, x, y, z, op, r = .033) {
      return malha(pai, bloco(T, w, h, d, r), cor, x, y, z, op);
    }

    function cilindro(pai, cor, r, h, x, y, z, eixo = 'y', n = 16, op = ferro, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function ajusta(m, a, b) {
      const inicio = V(a), delta = V(b).sub(inicio);
      m.position.copy(inicio).addScaledVector(delta, .5);
      m.scale.y = delta.length();
      m.quaternion.setFromUnitVectors(vertical, delta.normalize());
      return m;
    }

    function barra(pai, cor, r, a, b, n = 8, op = ferro) {
      return ajusta(cilindro(pai, cor, r, 1, 0, 0, 0, 'y', n, op), a, b);
    }

    function viga(pai, cor, w, d, a, b) {
      return ajusta(caixa(pai, cor, w, 1, d, 0, 0, 0), a, b);
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', arco = TAU, n = 22, op = ferro) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n, arco), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      return m;
    }

    function perfil(pai, cor, contorno, z, d, op) {
      const forma = new T.Shape(contorno.map(([x, y]) => new T.Vector2(x, y)));
      const geo = new T.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false, steps: 1 });
      return malha(pai, geo, cor, 0, 0, z, op);
    }

    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V), false, 'centripetal');
    }

    function tubo(pai, cor, r, caminho, n = 24, op = ferro) {
      return malha(pai, new T.TubeGeometry(caminho, n, r, 6, false), cor, 0, 0, 0, op);
    }

    function parafuso(pai, x, y, z, eixo = 'z', r = .038) {
      return cilindro(pai, C.metal, r, .042, x, y, z, eixo, 6);
    }

    function base(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.petroleo, .54, .125, d * .96, x, .0625, 0);
        for (const z of [-d * .37, d * .37]) parafuso(p.base, x, .214, z, 'y', .052);
      }
      caixa(p.base, C.petroleo, w, .11, d, 0, .146, 0);
      caixa(p.base, C.salvia, w - .12, .047, d - .115, 0, .223, 0);
      for (const x of [-w * .35, w * .35]) {
        caixa(p.base, C.metal, w * .12, .032, .042, x, .151, d / 2);
      }
    }

    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cilindro(q, C.petroleo, r * 1.09, .112, 0, 0, 0, 'z');
      cilindro(q, C.creme, r * .96, .031, 0, 0, .062, 'z');
      anel(q, C.amarelo, r, .017, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const radial = grupo(q, 0, 0, .085);
        radial.rotation.z = 2.10 - i * .70;
        caixa(radial, i > 4 ? C.vermelho : C.escuro, .019, r * .17, .014, 0, r * .74, 0);
      }
      const ponteiro = grupo(q, 0, 0, .107);
      caixa(ponteiro, C.brasa, .023, r * .87, .022, 0, r * .33, 0);
      cilindro(q, C.petroleo, .037, .026, 0, 0, .125, 'z', 10);
      return valor => { ponteiro.rotation.z = 2.10 - 4.20 * limite(valor); };
    }

    function fluxo(pai, cor, n, r, rota) {
      const geo = new T.SphereGeometry(r, 7, 5);
      const contas = Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, luz(cor)));
      return (fase, visivel, tamanho = 1) => {
        contas.forEach((m, i) => {
          const u = volta(fase + i / n);
          rota.getPointAt(u, m.position);
          m.rotation.set(0, 0, 0);
          m.scale.setScalar(tamanho);
          m.visible = visivel;
        });
      };
    }

    base(5.36, 2.68);
    const esq = -2.06, dir = 1.83, altura = x => 2.73 - .275 * (x - esq);
    caixa(p.paredes,C.pedra,.29,2.96,1.60,-2.24,1.73,-.25);
    caixa(p.paredes,C.creme,.369,.136,1.67,-2.24,3.23,-.25);
    for (let i=0;i<10;i++) {
      caixa(p.paredes,i%2?C.creme:C.pedra,.292,.025,.025,-2.24,.416+i*.274,.561);
    }
    caixa(p.paredes,C.creme,2.95,1.31,.17,-.36,.905,-.93);
    for (let i=0;i<5;i++) caixa(p.paredes,C.metal,2.88,.021,.021,-.38,.440+i*.246,-.837);
    for (const x of [-1.94,1.24]) {
      viga(p.madeiramento,C.madeira,.176,.192,[x,.247,-.51],[x,altura(x)-.1,-.51]);
      viga(p.madeiramento,C.madeira,.114,.15,[x,.247,.53],[x,altura(x)-.1,.53]);
    }
    for (const z of [-.87,-.29,.31,.87]) {
      viga(p.madeiramento,C.madeira,.125,.124,[esq,altura(esq)-.13,z],[dir,altura(dir)-.13,z]);
    }
    for (let i=0;i<7;i++) {
      const x = esq + .33 + .54*i;
      caixa(p.madeiramento,C.solo,.091,.092,1.88,x,altura(x)-.065,-.011);
    }
    const telhas = [0xbe8e71,0xc99572,0xb58262,0xd1a17e];
    for (let i=0;i<7;i++) for (let j=0;j<5;j++) {
      if (j === 4 && i >= 3 && i <= 5) continue;
      const x = esq + .289 + .525*i, z = -.75 + .375*j, y = altura(x);
      const q = grupo(p.telhas,x,y,z);
      q.rotation.z = -.268;
      caixa(q,telhas[(3*i+j)%4],.604,.064,.364,0,0,0);
      caixa(q,telhas[(3*i+j)%4],.601,.067,.075,0,.032,.128);
    }
    for (const [a,b,z] of [[esq,-.48,1.031],[-.48,1.09,.656],[1.09,dir,1.031]]) {
      viga(p.telhas,C.amarelo,.052,.057,[a,altura(a)-.042,z],[b,altura(b)-.042,z]);
    }
    const rufo = grupo(p.rufo);
    caixa(rufo,C.metal,.077,.31,1.84,esq-.043,2.83,0);
    const dobra = caixa(rufo,C.cobre,.39,.055,1.90,esq+.119,2.754,0);
    dobra.rotation.z = -.268;
    for (const z of [-.763,-.38,0,.38,.763]) parafuso(rufo,esq-.002,2.946,z,'x',.025);

    const cx = 1.97, cy = 1.542;
    const corte = [];
    for (let i=0;i<=12;i++) {
      const a = Math.PI + Math.PI*i/12;
      corte.push([cx+.208*Math.cos(a),cy+.188*Math.sin(a)]);
    }
    for (let i=12;i>=0;i--) {
      const a = Math.PI + Math.PI*i/12;
      corte.push([cx+.171*Math.cos(a),cy+.151*Math.sin(a)]);
    }
    perfil(p.calha,C.salvia,corte,-.963,1.96);
    for (const x of [cx-.195,cx+.195]) barra(p.calha,C.amarelo,.027,[x,cy,-.96],[x,cy,1.03]);
    for (const z of [-.84,-.43,0,.43,.82]) {
      const arco = anel(p.calha,C.metal,.195,.027,cx,cy,z,'z',Math.PI,14);
      arco.rotation.z = Math.PI;
    }
    const nivel = caixa(p.calha,C.agua,.267,.102,1.88,cx,cy-.104,0,vidro);
    const rotaCondutor = curva([[cx,cy-.08,.785],[cx,1.26,.812],[2.25,1.13,.829],[2.26,.67,.829],[2.27,.42,.87],[2.43,.36,1.01]]);
    tubo(p.condutor,C.petroleo,.105,rotaCondutor,35,vidro);
    tubo(p.condutor,C.metal,.022,curva([[cx-.074,1.42,.811],[cx-.066,1.26,.86],[2.18,1.12,.86],[2.19,.67,.86],[2.20,.44,.89],[2.43,.36,1.01]]),34);
    for (const y of [.54,.79,1.07]) anel(p.condutor,C.cobre,.111,.025,2.25,y,.829,'y');
    cilindro(p.condutor,C.salvia,.147,.087,cx,1.355,.80);
    caixa(p.condutor,C.petroleo,.35,.10,.27,2.26,.293,.69);

    const chuva = [];
    const telhado = [];
    for (let i=0;i<7;i++) {
      const x = -1.94 + .55*i, z = -.76 + ((i*3)%7)*.26;
      chuva.push(fluxo(p.agua,C.agua,3,.033,curva([[x-.2,3.70,z-.08],[x,altura(x)+.095,z]])));
    }
    for (const z of [-.57,.04,.65]) {
      const rota = curva([[esq+.04,altura(esq)+.088,z],[.1,altura(.1)+.078,z],[dir,altura(dir)+.069,z],
        [cx-.026,cy-.04,z],[cx,cy-.063,.78]]);
      telhado.push(fluxo(p.agua,C.azul,7,.046,rota));
    }
    const saida = fluxo(p.agua,C.agua,12,.049,rotaCondutor);
    const vazamento = fluxo(p.agua,C.azul,11,.049,curva([[esq,2.746,.52],[esq+.078,2.44,.54],[esq+.074,1.53,.59],[esq+.245,.36,.64]]));
    const leitura = medidor(.64,.55,1.26,.24);

    // Poses ocultas também voltam ao repouso antes de calcular cada quadro.
    const repouso = [];
    g.traverse(q => {
      if (q !== g) repouso.push([q, q.position.clone(), q.quaternion.clone(), q.scale.clone(), q.visible]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [q, pos, rot, escala, visivel] of repouso) {
        q.position.copy(pos);
        q.quaternion.copy(rot);
        q.scale.copy(escala);
        q.visible = visivel;
      }
      rufo.visible = !e.falhou;
      nivel.scale.y = .12 + .88 * e.nivel;
      nivel.position.y = cy - .144 + .052 * nivel.scale.y;
      chuva.forEach((onda,i) => onda(.73*e.tempo + .13*i,e.ativo));
      telhado.forEach((onda,i) => onda(.53*e.tempo + .18*i,e.ativo));
      saida(.56*e.tempo,e.ativo,.66+.46*e.nivel);
      vazamento(.69*e.tempo,e.falhou);
      leitura(e.nivel);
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
;(function(){const a=window["MPM03112TelhadoCalhaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03112TelhadoCalhaV1"]=a;})();
;(function(){if(typeof K["MPM03112TelhadoCalhaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03112TelhadoCalhaV1",true);
