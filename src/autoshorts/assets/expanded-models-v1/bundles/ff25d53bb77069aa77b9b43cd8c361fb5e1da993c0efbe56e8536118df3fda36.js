;(function(){if(Object.hasOwn(K,"MPM03126CorteLaserCncV1")||Object.hasOwn(window,"MPM03126CorteLaserCncV1"))throw Error("Expanded namespace occupied: "+"MPM03126CorteLaserCncV1");})();
/* Acervo 3D: MPM03126CorteLaserCncV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03126CorteLaserCncV1 && root.MPM03126CorteLaserCncV1 !== api) throw Error('namespace ocupado');
    root.MPM03126CorteLaserCncV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "grelha", "chapa", "portal", "carro", "cabecote", "gaveta", "indicador", "fluxo"]);
  const portas = Object.freeze(["cabecote", "gaveta"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'feixe_interrompido']);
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
    const ciclo = volta(tempo*.208+.29);
    const corte = limitar(ciclo/.86);
    return { tempo, ativo, defeito, corte, curso: corte*TAU, solto: suave((ciclo-.86)/.13) };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03126CorteLaserCncV1';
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

    base(5.21,2.74);
    for (const x of [-2.31,2.31]) for (const z of [-.99,.99]) {
      caixa(p.grelha,C.petroleo,.23,.65,.24,x,.57,z);
      pino(p.grelha,x,.89,z,'y');
    }
    for (const z of [-1.07,1.07]) caixa(p.grelha,C.salvia,4.77,.13,.15,0,.78,z);
    const l = 4.26;
    for (let i=0;i<19;i++) {
      const x = -l/2 + l*i/18;
      const perfilDente = [[x-.045,.798],[x-.045,.575],[x+.048,.575],[x+.048,.798],[x,.887]];
      perfil(p.grelha,i%2?C.escuro:C.petroleo,perfilDente,-.98,1.96);
    }
    caixa(p.gaveta,C.petroleo,3.34,.17,1.93,-.21,.46,.08);
    caixa(p.gaveta,C.cobre,3.25,.18,.12,-.21,.491,1.13);
    for (const x of [-1.12,.71]) haste(p.gaveta,C.metal,.05,[x-.12,.50,1.21],[x+.12,.50,1.21]);
    const forma = new T.Shape();
    forma.moveTo(-1.81,-.87); forma.lineTo(1.94,-.87); forma.lineTo(1.94,.88); forma.lineTo(-1.81,.88); forma.closePath();
    const buraco = new T.Path();
    buraco.absellipse(.05,-.01,.82,.437,0,TAU,true);
    forma.holes.push(buraco);
    const recorte = new T.Shape();
    recorte.absellipse(.05,-.01,.80,.419,0,TAU);
    function placa(shape) {
      return new T.ExtrudeGeometry(shape,{depth:.066,bevelEnabled:false,curveSegments:32}).rotateX(-Math.PI/2);
    }
    malha(p.chapa,placa(forma),C.metal,0,.887,0,aco);
    const miolo = malha(p.chapa,placa(recorte),C.metal,0,.887,0,aco);
    const trilha = [];
    const filetes = [];
    for (let i=0;i<=48;i++) {
      const a = TAU*i/48;
      trilha.push([.05+.81*Math.cos(a),.932,.01+.43*Math.sin(a)]);
      if (i>0) filetes.push(haste(p.chapa,C.metal,.021,trilha[i-1],trilha[i],aco,5));
    }
    const portal = grupo(p.portal);
    for (const x of [-2.23,2.23]) {
      caixa(p.portal,C.metal,.11,.17,2.26,x,1.02,0);
      caixa(portal,C.petroleo,.24,1.26,.24,x,1.53,0);
      caixa(portal,C.salvia,.33,.32,.38,x,1.01,0);
      pino(portal,x,1.96,.14);
    }
    caixa(portal,C.petroleo,4.55,.27,.29,0,2.15,0);
    for (const y of [2.089,2.213]) haste(portal,C.metal,.036,[-2.08,y,.18],[2.08,y,.18]);
    for (const x of [-2,-1.58,-1.16,-.74,-.32,.32,.74,1.16,1.58,2]) pino(portal,x,2.133,.177);
    const carro = grupo(p.carro);
    caixa(carro,C.salvia,.53,.47,.38,0,2.06,0);
    caixa(carro,C.petroleo,.40,.085,.23,0,2.33,.01);
    for (const x of [-.178,.178]) pino(carro,x,2.22,.203);
    const cabo = tubo(p.carro,C.escuro,.065,[[-2.1,2.38,-.19],[-1.76,2.60,-.23],
      [-1.22,2.64,-.25],[-.68,2.49,-.25],[0,2.35,-.15]],26);
    caixa(portal,C.metal,.18,.13,.14,-2.10,2.31,-.15);
    const chicote = haste(p.carro,C.escuro,.052,[0,2.35,-.15],[0,2.33,.17]);
    const q = grupo(p.cabecote,0,0,0);
    caixa(q,C.petroleo,.38,.26,.43,0,1.85,0);
    const geo = new T.CylinderGeometry(.208,.174,.49,24,1,true,Math.PI/2,Math.PI);
    malha(q,geo,C.salvia,0,1.56,.032,{...aco,side:T.DoubleSide});
    for (const lado of [-1,1]) {
      viga(q,C.amarelo,.038,.042,[lado*.17,1.32,.033],[lado*.207,1.81,.033]);
    }
    anel(q,C.cobre,.129,.033,0,1.52,.056,'y');
    elipse(q,C.azul,0,1.52,.056,.125,.043,.125,vidro,19);
    cil(q,C.cobre,.142,.22,0,1.231,.034,'y',12,aco,.06);
    for (let i=0;i<3;i++) anel(q,C.escuro,.146,.018,0,1.29+.048*i,.035,'y');
    const faiscas = grupo(p.fluxo,0,0,0,'faiscas');
    const estrelas = Array.from({length:27},(_,i)=>elipse(faiscas,i%4?C.amarelo:C.laranja,0,0,0,.038,.041,.039,luz(C.laranja,.73),9));
    const feixe = cil(p.fluxo,C.laranja,.051,1,0,0,0,'y',10,luz(C.laranja,.71),.013);
    const ler = medidor(1.62,1.27,1.15,.221);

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
      const x = .05+.81*Math.cos(e.curso), z = .01+.43*Math.sin(e.curso);
      const dy = .035*Math.sin(e.curso*3);
      portal.position.z = z;
      carro.position.set(x,0,z+.17);
      cabo.position.z = z;
      alinhar(chicote,[0,2.35,z-.15],[x,2.34,z+.17]);
      q.position.set(x,dy,z-.034);
      miolo.position.y = .887-(e.defeito ? 0 : .13*e.solto);
      filetes.forEach((m,i) => { m.visible = e.defeito || i>=48*e.corte; });
      const cortando = e.ativo && !e.defeito && e.solto===0;
      alinhar(feixe,[x,.953,z],[x,1.165+dy,z]);
      feixe.visible = cortando;
      estrelas.forEach((m,i) => {
        const u = volta(e.tempo*4.9+i*.37), a = i*2.399;
        m.position.set(x+Math.cos(a)*u*.36,.953-.55*u*u,z+Math.sin(a)*u*.33);
        m.scale.setScalar((1.12-u*.77)*.051);
        m.visible = cortando;
      });
      ler(e.defeito ? 0 : e.corte);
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
;(function(){const a=window["MPM03126CorteLaserCncV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03126CorteLaserCncV1"]=a;})();
;(function(){if(typeof K["MPM03126CorteLaserCncV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03126CorteLaserCncV1",true);
