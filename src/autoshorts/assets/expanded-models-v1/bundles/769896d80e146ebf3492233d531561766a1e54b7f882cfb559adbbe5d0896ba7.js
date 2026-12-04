;(function(){if(Object.hasOwn(K,"MPM03127SoldaMigV1")||Object.hasOwn(window,"MPM03127SoldaMigV1"))throw Error("Expanded namespace occupied: "+"MPM03127SoldaMigV1");})();
/* Acervo 3D: MPM03127SoldaMigV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03127SoldaMigV1 && root.MPM03127SoldaMigV1 !== api) throw Error('namespace ocupado');
    root.MPM03127SoldaMigV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "bobina", "alimentador", "mangueira", "tocha", "arame", "chapas", "cordao", "indicador", "fluxo"]);
  const portas = Object.freeze(["bobina", "tocha"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'arame_parado']);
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
    const trecho = volta(tempo*.205+.25);
    const arco = ativo && !defeito ? .74+.21*Math.sin(tempo*21) : 0;
    return { tempo, ativo, defeito, trecho, arco };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03127SoldaMigV1';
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

    base(4.94,2.58);
    caixa(p.chapas,C.petroleo,3.13,.48,1.47,.68,.49,-.12);
    caixa(p.chapas,C.metal,3.19,.14,1.46,.68,.79,-.13);
    caixa(p.chapas,C.metal,3.01,.48,.141,.68,1.087,-.22);
    caixa(p.chapas,C.amarelo,3.01,.050,.048,.68,1.302,-.133);
    for (const x of [-.79,2.09]) {
      caixa(p.chapas,C.salvia,.10,.31,.93,x,.86,.17);
      cil(p.chapas,C.petroleo,.076,.18,x,.976,.45);
      pino(p.chapas,x,1.081,.45,'y',.054);
    }
    const rodaArame = roda(p.bobina,-1.57,2.52,-.14,.53,C.salvia,7);
    for (let i=0;i<8;i++) anel(rodaArame,C.cobre,.32+.014*i,.018,0,0,-.04);
    viga(p.bobina,C.petroleo,.20,.22,[-1.8,.24,-.50],[-1.59,2.54,-.50]);
    haste(p.bobina,C.metal,.076,[-1.57,2.52,-.50],[-1.57,2.52,-.05]);
    caixa(p.alimentador,C.petroleo,.79,.61,.43,-1.46,1.52,.13);
    for (const x of [-1.83,-1.09]) caixa(p.alimentador,C.amarelo,.053,.56,.060,x,1.52,.387);
    const roletes = [1.36,1.68].map(y=>roda(p.alimentador,-1.45,y,.402,.136,C.cobre,4));
    haste(p.alimentador,C.cobre,.035,[-1.99,1.52,.43],[-.98,1.52,.43]);
    const q = grupo(p.tocha);
    const angulo = .29;
    const ponta = grupo(q,0,1.08,-.015);
    ponta.rotation.z = angulo;
    const parteCurva = [[0,.43,0],[-.025,.74,0],[-.19,1.02,-.061],[-.38,1.23,-.16]];
    tubo(ponta,C.petroleo,.122,parteCurva,24);
    for (let i=0;i<5;i++) anel(ponta,C.salvia,.127,.021,.009,.41+i*.067,0,'y');
    const geometria = new T.CylinderGeometry(.171,.134,.32,24,1,true,Math.PI/2,Math.PI);
    malha(ponta,geometria,C.cobre,0,.26,0,{...aco,side:T.DoubleSide});
    for (const s of [-1,1]) {
      viga(ponta,C.amarelo,.039,.035,[s*.134,.10,.002],[s*.171,.42,.002]);
    }
    anel(ponta,C.metal,.129,.021,0,.091,0,'y');
    cil(ponta,C.cobre,.050,.27,0,.25,.046);
    const guia = [[-1.98,2.36,-.16],[-2.10,1.94,.24],[-1.86,1.57,.46],[-1.02,1.54,.47],[-.94,2.10,.01]];
    tubo(p.mangueira,C.escuro,.058,guia,30);
    const cabo = haste(p.mangueira,C.petroleo,.063,[-.94,2.10,.01],[0,2.29,-.29]);
    const linhaArame = cil(p.arame,C.cobre,.026,1,0,0,0,'y',10);
    const aramePulso = contas(p.fluxo,C.amarelo,10,.034,guia);
    const gas = grupo(p.fluxo,0,0,0,'ar');
    const goticulas = Array.from({length:24},()=>elipse(gas,C.azul,0,0,0,.038,.038,.038,luz(C.azul,.40),8));
    const faiscas = grupo(p.fluxo,0,0,0,'faiscas');
    const centelhas = Array.from({length:14},()=>elipse(faiscas,C.amarelo,0,0,0,.041,.041,.041,luz(C.laranja,.77),8));
    const ponto = elipse(p.fluxo,C.laranja,0,0,0,.095,.101,.099,luz(C.laranja,.82));
    const metal = Array.from({length:33},(_,i) => {
      const x = -.63 + i*.078;
      const m = elipse(p.cordao,i%2?C.cobre:C.brasa,x,.866,-.100,.066,.048,.061,aco,10);
      m.rotation.y = i%2?.57:-.42;
      return m;
    });
    const ler = medidor(-1.64,.72,.92,.22);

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
      const x = -.63+e.trecho*2.59;
      q.position.x = x+.064;
      const origem = [x+.023,1.26,.036], fim = [x,.891,-.088];
      alinhar(cabo,[-.94,2.10,.01],[x-.64,2.10,-.20]);
      alinhar(linhaArame,origem,[x,.975+Math.sin(e.tempo*12)*.008,-.013]);
      linhaArame.visible = !e.defeito;
      rodaArame.rotation.z = e.defeito ? 0 : -e.tempo*1.52;
      roletes.forEach((r,i) => { r.rotation.z = e.defeito ? 0 : e.tempo*(i ? -6 : 6); });
      aramePulso(e.tempo*1.7,e.arco>0);
      ponto.position.set(...fim);
      ponto.scale.setScalar(.058+e.arco*.064);
      ponto.visible = e.arco>0;
      goticulas.forEach((m,i) => {
        const u = volta(e.tempo*2.6+i*.333), a = i*2.399;
        m.position.set(x+(.085+.126*u)*Math.cos(a),1.23-.359*u,-.071+(.07+.19*u)*Math.sin(a));
        m.scale.setScalar(.02+.023*u);
        m.visible = e.ativo;
      });
      centelhas.forEach((m,i) => {
        const u = volta(e.tempo*4.6+i*.31), a = i*2.399;
        m.position.set(x+.36*u*Math.cos(a),.91+.71*u-.49*u*u,-.093+.38*u*Math.sin(a));
        m.scale.setScalar(.053-.025*u);
        m.visible = e.arco>0;
      });
      metal.forEach((m,i) => { m.visible = i<=4 || (!e.defeito && i/32 < e.trecho); });
      ler(e.arco);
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
;(function(){const a=window["MPM03127SoldaMigV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03127SoldaMigV1"]=a;})();
;(function(){if(typeof K["MPM03127SoldaMigV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03127SoldaMigV1",true);
