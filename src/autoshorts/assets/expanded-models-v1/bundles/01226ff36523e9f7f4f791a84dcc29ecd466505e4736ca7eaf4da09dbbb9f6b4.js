;(function(){if(Object.hasOwn(K,"MPM03114MuroArrimoV1")||Object.hasOwn(window,"MPM03114MuroArrimoV1"))throw Error("Expanded namespace occupied: "+"MPM03114MuroArrimoV1");})();
/* Acervo 3D: MPM03114MuroArrimoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03114MuroArrimoV1 && root.MPM03114MuroArrimoV1 !== api) throw Error('namespace ocupado'); root.MPM03114MuroArrimoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "sapata", "muro", "solo", "filtro", "drenos", "valeta", "piezometro", "indicador", "fluxo", "agua"]);
  const pois = Object.freeze(["centro", "base", "sapata", "muro", "solo", "filtro", "drenos", "valeta", "piezometro", "indicador"]);
  const portas = Object.freeze(["drenos", "valeta"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'drenos_obstruidos']);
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
    const nivel=ativo ? (falhou ? mistura(.45,.98,suave(tempo/1.6)) : .39+.18*Math.sin(tempo*1.57)) : .36;
    return { ativo,falhou,tempo,nivel };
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
    g.name = nome || 'MPM03114MuroArrimoV1';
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

    base(5.52,2.68);
    perfil(p.sapata,C.pedra,[[-1.66,.32],[1.69,.32],[1.64,.57],[.07,.57],[.04,.75],[-.42,.75],[-.51,.59],[-1.63,.54]],-.87,1.74);
    viga(p.sapata,C.amarelo,.061,.071,[-1.64,.55,.89],[-.48,.58,.89]);
    viga(p.sapata,C.amarelo,.061,.071,[.05,.58,.89],[1.64,.57,.89]);
    for (const y of [.395,.478]) {
      barra(p.sapata,C.cobre,.029,[-1.55,y,.883],[1.57,y,.883]);
      for (let i=0;i<13;i++) parafuso(p.sapata,-1.43+.23*i,y,.909,'z',.023);
    }
    const fuste = [[-.56,.57],[.13,.57],[-.13,2.73],[-.48,2.73]];
    perfil(p.muro,C.pedra,fuste,-.98,1.80);
    perfil(p.muro,C.creme,fuste,.824,.075);
    for (const [a,b] of [[fuste[0],fuste[3]],[fuste[1],fuste[2]],[fuste[2],fuste[3]]]) {
      viga(p.muro,C.amarelo,.057,.067,[...a,.908],[...b,.908]);
    }
    for (const y of [.76,1.05,1.36,1.67,1.98,2.29,2.59]) {
      barra(p.muro,C.pedra,.015,[-.48,y,.906],[-.08-.04*y,y,.909]);
    }
    const tops = [[.64,.68],[1.10,1.11],[1.62,1.59],[2.22,2.38],[2.57,2.72]];
    for (let i=1;i<tops.length;i++) {
      const [y1,y2]=tops[i-1], [y3,y4]=tops[i];
      perfil(p.solo,[C.solo,0xb39372,0xa77e60,0x9a8062][i-1],
        [[.18,y1],[2.56,y2],[2.53,y4],[.18,y3]],-1.03,1.73);
    }
    for (let i=0;i<25;i++) {
      const x=.68+.24*(i%8), y=.77+.30*Math.floor(i/8)+.08*((i*7)%5);
      elipse(p.solo,i%2?C.madeira:C.pedra,x,y,.713,.055,.030,.024,{},7,5);
    }
    for (let i=0;i<9;i++) {
      const x=.32+.25*i, y=mistura(2.58,2.72,(x-.18)/2.35);
      caixa(p.solo,C.salvia,.247,.086,1.73,x,y,-.17);
      for (const z of [-.63,-.11,.43]) {
        barra(p.solo,C.salvia,.019,[x,y+.03,z],[x+.065,y+.17+.031*(i%4),z-.025],5);
      }
    }
    perfil(p.filtro,C.pedra,[[.11,.60],[.61,.66],[.40,2.48],[-.098,2.59]],-.58,1.31);
    for (let i=0;i<29;i++) {
      const y=.65+Math.floor(i/4)*.253, x=.15+.102*(i%4)-.066*(y-.6);
      elipse(p.filtro,[C.creme, C.pedra, C.madeira][i%3],x,y,.775,.053+.008*(i%4),.044,.061,{},7,5);
    }
    const descargas=[];
    for (const [i,y] of [1.04,1.63].entries()) {
      const z=.67+i*.23;
      const a=curva([[.83,y+.23,z-.13],[.38,y+.14,z],[.04,y+.072,z],[-.42,y,z],[-.82,y-.072,z]]);
      tubo(p.drenos,C.metal,.081,a,22);
      anel(p.drenos,C.amarelo,.085,.022,-.82,y-.072,z,'x');
      descargas.push(fluxo(p.agua,C.agua,7,.042,curva([[.83,y+.23,z-.13],[.35,y+.14,z+.064],[-.38,y+.023,z+.07],[-.90,y-.07,z+.03],
        [-1.04,.65,z+.02],[-1.80,.58,z+.06]])));
    }
    caixa(p.valeta,C.salvia,1.81,.085,.72,-1.74,.542,.47);
    for (const z of [.14,.80]) caixa(p.valeta,C.amarelo,1.82,.055,.055,-1.74,.60,z);
    for (const x of [-2.36,-1.97,-1.57,-1.17]) caixa(p.valeta,C.metal,.04,.042,.65,x,.577,.46);
    const visorX=1.85;
    cilindro(p.piezometro,C.gelo,.133,1.64,visorX,1.53,.883,'y',20,vidro);
    const nivel=cilindro(p.piezometro,C.azul,.085,1.44,visorX,1.46,.883,'y',14);
    for (const y of [.72,2.34]) cilindro(p.piezometro,C.salvia,.16,.08,visorX,y,.883,'y',12);
    for (let i=0;i<8;i++) caixa(p.piezometro,C.metal,.102,.025,.05,visorX+.21,.89+i*.18,.95);
    const setas=[];
    for (const y of [.92,1.34,1.81,2.21]) {
      const q=grupo(p.fluxo,.82,y,1.05);
      barra(q,C.laranja,.032,[-.35,0,0],[.38,0,0],8,luz(C.laranja,.45));
      const ponta=cilindro(q,C.laranja,.008,.181,-.43,0,0,'x',10,luz(C.laranja,.52),.112);
      ponta.rotateZ(Math.PI);
      setas.push(q);
    }
    const leitura=medidor(-1.83,1.07,1.06,.248);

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
      nivel.scale.y=e.nivel;
      nivel.position.y=.75+.72*e.nivel;
      setas.forEach((q,i)=>{ q.scale.x=.45+.46*(1-i/4)+.40*e.nivel; });
      descargas.forEach((onda,i)=>onda(e.tempo*.54+i*.18,e.ativo&&!e.falhou));
      leitura(.16+.79*e.nivel);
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
;(function(){const a=window["MPM03114MuroArrimoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03114MuroArrimoV1"]=a;})();
;(function(){if(typeof K["MPM03114MuroArrimoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03114MuroArrimoV1",true);
