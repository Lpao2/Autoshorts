;(function(){if(Object.hasOwn(K,"MPM03111ParaRaiosAterramentoV1")||Object.hasOwn(window,"MPM03111ParaRaiosAterramentoV1"))throw Error("Expanded namespace occupied: "+"MPM03111ParaRaiosAterramentoV1");})();
/* Acervo 3D: MPM03111ParaRaiosAterramentoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03111ParaRaiosAterramentoV1 && root.MPM03111ParaRaiosAterramentoV1 !== api) throw Error('namespace ocupado'); root.MPM03111ParaRaiosAterramentoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "edificacao", "captor", "descida", "conexao", "haste", "solo", "indicador", "fluxo"]);
  const pois = Object.freeze(["centro", "base", "edificacao", "captor", "descida", "conexao", "haste", "solo", "indicador"]);
  const portas = Object.freeze(["captor", "descida", "haste"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'descida_interrompida']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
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
    const fase = volta(tempo / 3.3);
    const descarga = ativo && fase > .05 && fase < .24;
    const terra = ativo && !falhou && fase > .17 && fase < .71;
    const corrente = terra ? suave((fase-.17)/.1) * (1 - suave((fase-.34)/.37)) : 0;
    return { ativo, falhou, fase, descarga, terra, corrente };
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
    g.name = nome || 'MPM03111ParaRaiosAterramentoV1';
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

    base(5.12, 2.6);
    for (let i = 0; i < 3; i++) {
      perfil(p.solo, [C.solo, C.madeira, 0xb09a79][i],
        [[-2.36,.26+.22*i],[2.33,.26+.22*i],[2.39,.49+.22*i],[.92,.52+.22*i],[-2.32,.48+.22*i]], -.94, 1.54);
    }
    for (let i = 0; i < 27; i++) {
      const x = -2.24 + .17 * i, y = .35 + ((i * 37) % 11) * .045;
      elipse(p.solo, i % 2 ? C.pedra : C.madeira, x, y, .604, .053 + .010 * (i % 4), .024 + .008 * (i % 3), .041, {}, 7, 5);
    }
    caixa(p.solo, C.amarelo, 4.67,.05,.068,0,.928,.617);
    caixa(p.edificacao, C.creme, 2.20,1.81, .23, -1.09,1.82,-.57);
    caixa(p.edificacao, C.pedra, .30,1.81, .74,-.04,1.82,-.25);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        const x = -2.05 + .35 * j + .073 * (i % 2);
        caixa(p.edificacao, (i + j) % 3 ? C.creme : 0xc6c3aa, .319,.205,.054,x,1.05 + i * .248,-.423);
      }
    }
    const cobertura = [[-2.28,2.63],[-1.66,2.85],[.18,2.54],[.10,2.38],[-1.65,2.69],[-2.23,2.47]];
    perfil(p.edificacao, C.salvia, cobertura, -.91, 1.21);
    viga(p.edificacao,C.amarelo,.05,.06,[-2.22,2.49,.312],[-1.66,2.70,.312]);
    viga(p.edificacao,C.amarelo,.05,.06,[-1.66,2.70,.312],[.10,2.40,.312]);
    caixa(p.edificacao,C.madeira,1.02,.075,.74,-1.51,1.48,-.20);
    caixa(p.edificacao,C.azul,.84,.45,.042,-1.52,1.72,-.363,vidro);

    const x = -.37;
    cilindro(p.captor, C.metal, .062,.73,x,3.054,.17);
    cilindro(p.captor, C.cobre, .015,.225,x,3.511,.17,'y',12,ferro,.089);
    cilindro(p.captor, C.petroleo, .174,.111,x,2.687,.17);
    for (let i = 0; i < 5; i++) anel(p.captor,C.amarelo,.086,.016,x,2.76 + i*.075,.17,'y');
    const alta = curva([[x,3.513,.17],[x,2.95,.17],[-.28,2.67,.38],[.13,2.44,.50],[.24,2.18,.56],
      [.24,1.61,.58],[.29,1.31,.68]]);
    const baixa = curva([[.31,1.27,.68],[.34,1.02,.70],[.55,.88,.71],[1.19,.82,.724],[1.47,.69,.725],[1.47,.31,.725]]);
    tubo(p.descida,C.cobre,.046,alta,40);
    for (const y of [1.50,1.81,2.12]) {
      anel(p.descida,C.metal,.062,.020,.24,y,.56,'y');
      caixa(p.descida,C.petroleo,.291,.061,.055,.178,y,.521);
    }
    caixa(p.conexao,C.petroleo,.48,.34,.16,.29,1.27,.61);
    caixa(p.conexao,C.amarelo,.435,.054,.035,.29,1.40,.696);
    for (const x of [.135,.445]) parafuso(p.conexao,x,1.26,.714,'z',.035);
    const elo = grupo(p.conexao,.30,1.26,.74);
    caixa(elo,C.cobre,.086,.23,.048,0,0,0);
    tubo(p.haste,C.cobre,.045,baixa,30);
    cilindro(p.haste,C.metal,.073,.45,1.47,.47,.725,'y',12);
    cilindro(p.haste,C.cobre,.071,.13,1.47,.255,.725,'y',12,ferro,.021);
    for (const y of [.59,.66]) anel(p.haste,C.amarelo,.080,.018,1.47,y,.725,'y');
    const rajada = grupo(p.fluxo);
    rajada.name = 'faiscas';
    const pontos = [[.10,3.82,.21],[-.12,3.718,.21],[-.04,3.65,.19],[-.29,3.64,.18],[x,3.54,.17]];
    for (let i = 1; i < pontos.length; i++) barra(rajada,C.amarelo,.038,pontos[i-1],pontos[i],7,luz(C.amarelo,1.3));
    const pulsoCabo = fluxo(p.fluxo,C.amarelo,11,.051,alta);
    const pulsoTerra = fluxo(p.fluxo,C.amarelo,8,.05,baixa);
    const dispersao = [];
    for (const lado of [-1,1]) for (let i = 0; i < 3; i++) {
      const a = curva([[1.47,.548,.745],[1.47+lado*.29,.438 + .088*i,.78],[1.47+lado*(.52+.10*i),.38+.142*i,.83]]);
      dispersao.push(fluxo(p.fluxo,C.amarelo,4,.033,a));
    }
    const leitura = medidor(1.86,1.36,.94,.24);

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
      elo.rotation.z = e.falhou ? 1.23 : 0;
      rajada.visible = e.descarga;
      rajada.scale.x = 1 + .03 * Math.sin(e.fase * 126);
      pulsoCabo(e.fase * 3.4, e.ativo && e.fase > .10 && e.fase < .45);
      pulsoTerra(e.fase * 2.7, e.terra);
      dispersao.forEach((onda,i) => onda(e.fase*1.9+i*.12, e.terra && e.fase > .28, .54+.46*e.corrente));
      leitura(e.corrente);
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
;(function(){const a=window["MPM03111ParaRaiosAterramentoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03111ParaRaiosAterramentoV1"]=a;})();
;(function(){if(typeof K["MPM03111ParaRaiosAterramentoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03111ParaRaiosAterramentoV1",true);
