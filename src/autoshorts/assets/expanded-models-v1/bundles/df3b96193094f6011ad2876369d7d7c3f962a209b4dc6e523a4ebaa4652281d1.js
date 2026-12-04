;(function(){if(Object.hasOwn(K,"MPM03113BarragemGravidadeV1")||Object.hasOwn(window,"MPM03113BarragemGravidadeV1"))throw Error("Expanded namespace occupied: "+"MPM03113BarragemGravidadeV1");})();
/* Acervo 3D: MPM03113BarragemGravidadeV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03113BarragemGravidadeV1 && root.MPM03113BarragemGravidadeV1 !== api) throw Error('namespace ocupado'); root.MPM03113BarragemGravidadeV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "fundacao", "barragem", "reservatorio", "comporta", "vertedouro", "jusante", "indicador", "fluxo", "agua"]);
  const pois = Object.freeze(["centro", "base", "fundacao", "barragem", "reservatorio", "comporta", "vertedouro", "jusante", "indicador"]);
  const portas = Object.freeze(["vertedouro", "jusante"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'comporta_travada']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, u) => a + (b - a) * u;
  function suave(n) {
    const u = limite(n);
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
    const nivel = ativo ? (falhou ? mistura(.53,.98,suave(tempo/2)) : .78 + .16*Math.sin(tempo*1.7)) : .57;
    const abertura = ativo && !falhou ? suave((nivel-.65)/.25) : 0;
    return { nivel, abertura, tempo };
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
    g.name = nome || 'MPM03113BarragemGravidadeV1';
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

    function elipse(pai, cor, x, y, z, rx, ry, rz, op, n = 12, h = 7) {
      const m = malha(pai, new T.SphereGeometry(1, n, h), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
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

    base(5.66,2.73);
    for (let i=0;i<3;i++) {
      perfil(p.fundacao,[C.solo,C.madeira,C.pedra][i],
        [[-2.61,.25+i*.15],[2.63,.25+i*.15],[2.61,.395+i*.15],[.71,.395+i*.15],[-1.12,.41+i*.15],[-2.61,.39+i*.15]],-1.12,1.98);
    }
    for (let i=0;i<18;i++) {
      const x = -2.49 + i*.283;
      elipse(p.fundacao,i%2?C.pedra:C.solo,x,.30+(i%3)*.12,.887,.077,.037,.046,{},7,5);
    }
    const corpo = [[-.55,.70],[-.39,2.81],[.43,2.81],[1.52,.70]];
    perfil(p.barragem,C.pedra,corpo,-.91,1.58);
    perfil(p.barragem,C.creme,corpo,.675,.083);
    for (const [a,b] of [[corpo[0],corpo[1]],[corpo[1],corpo[2]],[corpo[2],corpo[3]]]) {
      viga(p.barragem,C.amarelo,.055,.067,[...a,.779],[...b,.779]);
    }
    for (let i=0;i<6;i++) {
      const y = .84 + i*.32, u = (y-.70)/2.11;
      viga(p.barragem,C.pedra,.019,.021,[mistura(-.54,-.38,u),y,.763],[mistura(1.51,.43,u),y,.763]);
    }
    const agua = caixa(p.reservatorio,C.agua,2.03,1.68,1.51,-1.56,1.53,-.17,vidro);
    caixa(p.reservatorio,C.salvia,.17,.073,1.54,-2.54,.705,-.19);
    const boia = caixa(p.reservatorio,C.azul,.34,.077,.23,-2.23,2.36,.697);
    barra(p.reservatorio,C.metal,.035,[-2.22,.82,.71],[-2.22,2.69,.71]);
    for (let i=0;i<9;i++) caixa(p.reservatorio,C.metal,.114,.025,.031,-2.43,1+.17*i,.68);
    const setas = [];
    for (const [i,y] of [1.04,1.49,1.94].entries()) {
      const q = grupo(p.fluxo,-1.48+.12*i,y,.89);
      barra(q,C.azul,.034,[-.56,0,0],[.28,0,0],8,luz(C.azul,.48));
      cilindro(q,C.agua,.012,.214,.317,0,0,'x',10,luz(C.agua,.54),.112);
      setas.push(q);
    }
    barra(p.barragem,C.cobre,.057,[.25,2.34,.85],[.25,1.24,.85]);
    const cone = cilindro(p.barragem,C.cobre,.012,.223,.25,1.17,.85,'y',12,ferro,.138);
    cone.rotation.x = Math.PI;

    for (const z of [.24,.61]) {
      caixa(p.comporta,C.petroleo,.14,.78,.119,-.15,3.02,z);
      caixa(p.comporta,C.amarelo,.122,.064,.133,-.15,3.40,z);
    }
    caixa(p.comporta,C.petroleo,.19,.082,.48,-.15,3.38,.425);
    const portao = grupo(p.comporta,-.15,2.94,.426);
    caixa(portao,C.salvia,.10,.40,.43,0,0,0);
    for (const y of [-.135,-.018,.108]) caixa(portao,C.metal,.031,.041,.41,.054,y,0);
    barra(portao,C.cobre,.027,[0,.14,0],[0,.48,0]);

    const vert = [[-.42,2.82],[.41,2.82],[.48,2.70],[.63,2.40],[.80,2.08],[.98,1.72],[1.19,1.38],[1.40,1.06],[1.61,.87],[1.55,.70],
      [1.32,.90],[1.10,1.24],[.89,1.57],[.69,1.95],[.52,2.30],[.39,2.59],[-.42,2.71]];
    perfil(p.vertedouro,C.salvia,vert,.58,.46);
    for (const z of [.58,1.04]) tubo(p.vertedouro,C.amarelo,.036,curva([[-.42,2.82,z],[.41,2.82,z],[.66,2.34,z],
      [.98,1.72,z],[1.4,1.06,z],[1.64,.84,z]]),30);
    for (let i=0;i<8;i++) caixa(p.vertedouro,C.metal,.105,.07,.464,.43 + .15*i,2.77 - .264*i,.81);
    caixa(p.jusante,C.salvia,1.29,.081,.64,1.96,.744,.72);
    for (const z of [.39,1.05]) caixa(p.jusante,C.amarelo,1.34,.067,.063,1.96,.80,z);
    for (let i=0;i<4;i++) {
      const x = 1.62+.23*i;
      caixa(p.jusante,C.pedra,.137,.145,.115,x,.835,i%2?.55:.86);
    }
    const corrente = [.65,.81,.96].map(z => fluxo(p.agua,C.agua,9,.046,curva([[-.60,2.74,z],[.27,2.88,z],
      [.54,2.67,z],[.91,1.92,z],[1.26,1.27,z],[1.64,.87,z],[2.51,.84,z]])));
    const leitura = medidor(2.17,1.46,1.01,.245);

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
      agua.scale.y = e.nivel;
      agua.position.y = .70 + .84*e.nivel;
      boia.position.y = .74 + 1.68*e.nivel;
      portao.position.y = 2.94 + .41*e.abertura;
      setas.forEach((q,i) => {
        const u = limite((.70 + 1.68*e.nivel - (1.04+.45*i))/1.47);
        q.scale.x = .14 + 1.22*u;
        q.visible = u > .02;
      });
      corrente.forEach((onda,i) => onda(.48*e.tempo+i*.13,e.abertura>.15,.67+.36*e.abertura));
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
;(function(){const a=window["MPM03113BarragemGravidadeV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03113BarragemGravidadeV1"]=a;})();
;(function(){if(typeof K["MPM03113BarragemGravidadeV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03113BarragemGravidadeV1",true);
