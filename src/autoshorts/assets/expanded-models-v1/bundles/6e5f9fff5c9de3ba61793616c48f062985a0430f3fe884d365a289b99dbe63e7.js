;(function(){if(Object.hasOwn(K,"MPM03118LaserCorteV1")||Object.hasOwn(window,"MPM03118LaserCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03118LaserCorteV1");})();
/* Acervo 3D: MPM03118LaserCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03118LaserCorteV1 && root.MPM03118LaserCorteV1 !== api) throw Error('namespace ocupado');
    root.MPM03118LaserCorteV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "bercos", "tubo", "eletrodos", "meio_ativo", "espelho_refletor", "espelho_saida", "fonte", "anteparo", "indicador", "fluxo"]);
  const portas = Object.freeze(["eletrodos", "espelho_saida"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'espelhos_desalinhados']);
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
    const excitacao = ativo ? .60 + .32 * Math.sin(tempo * 6.3) : 0;
    const saida = ativo && !defeito ? .52 + .45 * excitacao : 0;
    return { tempo, ativo, defeito, excitacao, saida };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03118LaserCorteV1';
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

    base(5.25, 2.24);
    const y = 1.86, z = .10;
    meiaCasca(p.tubo,C.salvia,-.38,y,z,.48,3.0);
    for (const x of [-1.53,.82]) {
      viga(p.bercos,C.petroleo,.16,.24,[x,.24,-.67],[x,y-.29,-.15]);
      caixa(p.bercos,C.petroleo,.42,.10,.83,x,.37,-.23);
      anel(p.bercos,C.petroleo,.507,.039,x,y,z,'x');
      anel(p.bercos,C.metal,.52,.026,x+.074,y,z,'x');
      pino(p.bercos,x,y-.46,.41,'z',.05);
    }
    const vidroAtivo = { ...vidro, opacity: .35 };
    elipse(p.meio_ativo,0xc9889f,-.39,y,z+.035,1.38,.227,.22,vidroAtivo,26);
    for (const x of [-1.37,-.92,-.45,.01,.46,.83]) {
      anel(p.meio_ativo,0xc7a9b9,.232,.012,x,y,z,'x',20,vidroAtivo);
    }
    function espelho(q,x,parcial) {
      const dado = grupo(q,x,y,z);
      cil(dado,C.cobre,.39,.16,0,0,0,'x',18);
      // A abertura do acoplador é legível de frente e mantém um anel de ajuste.
      if (parcial) {
        anel(dado,C.petroleo,.29,.102,.093,0,0,'x');
        elipse(dado,0xb7cad2,.164,0,0,.044,.24,.24,vidro,20);
      } else {
        cil(dado,C.metal,.329,.07,.103,0,0,'x');
        anel(dado,C.amarelo,.346,.037,.143,0,0,'x');
      }
      for (let i = 0; i < 6; i++) {
        const a = TAU*i/6;
        pino(dado,0,.394*Math.cos(a),.394*Math.sin(a),'x',.036);
      }
      haste(q,C.metal,.075,[x,y+.31,z],[x,y+.55,z]);
      cil(q,C.petroleo,.117,.11,x,y+.54,z);
      return dado;
    }
    espelho(p.espelho_refletor,-2.02,false);
    const acoplador = espelho(p.espelho_saida,1.24,true);
    for (const x of [-1.04,.43]) {
      cil(p.eletrodos,C.cobre,.15,.35,x,2.48,z,'y',12);
      cil(p.eletrodos,C.metal,.103,.42,x,2.30,z+.13);
      for (let i = 0; i < 4; i++) anel(p.eletrodos,C.creme,.148,.022,x,2.38+.071*i,z,'y');
      tubo(p.eletrodos,C.petroleo,.032,[[x,2.65,z],[x-.13,2.8,-.22],[x+.07,2.75,-.50],[x+.25,.69,-.65]],28);
    }
    caixa(p.fonte,C.petroleo,1.46,.53,.78,-.85,.51,-.48);
    for (let i=0;i<10;i++) caixa(p.fonte,C.salvia,.062,.34,.073,-1.44+i*.13,.52,-.067);
    for (const x of [-1.50,-.20]) pino(p.fonte,x,.74,-.02);
    caixa(p.anteparo,C.petroleo,.14,.97,.83,2.29,y,z+.06);
    caixa(p.anteparo,C.creme,.055,.80,.65,2.20,y,z+.06);
    anel(p.anteparo,C.cobre,.12,.019,2.163,y,z+.06,'x');
    haste(p.anteparo,C.petroleo,.078,[2.29,.24,.11],[2.29,y-.45,.11]);
    const ponto = elipse(p.fluxo,C.laranja,2.146,y,z+.065,.022,.105,.105,luz(C.laranja,.9));
    const feixe = traco(p.fluxo,C.laranja,.026,[1.28,y,z+.06],[2.14,y,z+.065]);
    const ondas = [-1,1].map(lado => contas(p.fluxo,lado>0?C.laranja:C.amarelo,13,.043,
      [[-1.86,y+lado*.08,z+.21],[-.38,y+lado*.05,z+.25],[1.36,y+lado*.08,z+.21]]));
    const bombeio = [-1.04,.43].map(x => contas(p.fluxo,C.azul,6,.037,
      [[x,2.55,z+.17],[x,2.32,z+.26],[x+.08,y+.09,z+.26]]));
    const ler = medidor(1.56,.73,.76,.239);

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
      acoplador.rotation.y = e.defeito ? .31 : 0;
      bombeio.forEach((f,i) => f(e.tempo*(1.04+i*.18),e.ativo,.75+e.excitacao*.48));
      ondas.forEach((f,i) => f(e.tempo*(i ? -.88 : .88),e.ativo && (!e.defeito || i===0),.69+e.excitacao*.59));
      feixe.visible = e.saida > 0;
      feixe.scale.x = feixe.scale.z = .52 + e.saida*.67;
      ponto.visible = e.saida > 0;
      ponto.scale.y = ponto.scale.z = .06 + e.saida*.068;
      ler(e.saida);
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
;(function(){const a=window["MPM03118LaserCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03118LaserCorteV1"]=a;})();
;(function(){if(typeof K["MPM03118LaserCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03118LaserCorteV1",true);
