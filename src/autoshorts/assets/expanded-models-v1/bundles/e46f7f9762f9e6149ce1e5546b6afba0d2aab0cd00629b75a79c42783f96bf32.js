;(function(){if(Object.hasOwn(K,"MPM03115PontePensilV1")||Object.hasOwn(window,"MPM03115PontePensilV1"))throw Error("Expanded namespace occupied: "+"MPM03115PontePensilV1");})();
/* Acervo 3D: MPM03115PontePensilV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03115PontePensilV1 && root.MPM03115PontePensilV1 !== api) throw Error('namespace ocupado'); root.MPM03115PontePensilV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "ancoragens", "torres", "cabos_principais", "pendurais", "tabuleiro", "veiculo", "indicador"]);
  const pois = Object.freeze(["centro", "base", "ancoragens", "torres", "cabos_principais", "pendurais", "tabuleiro", "veiculo", "indicador"]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'vento_lateral']);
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
    const x=ativo?mistura(-2.30,2.30,volta(tempo/5.4)):-2.30;
    const onda=falhou?.105*Math.sin(tempo*4.9):0;
    const carga=ativo?.114*Math.exp(-x*x/2.15):0;
    return { x,tempo,onda,carga };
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
    g.name = nome || 'MPM03115PontePensilV1';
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

    base(5.70,2.72);
    const torreX=1.58, torreY=3.38, piso=1.37;
    for (const lado of [-1,1]) {
      const x=lado*2.48;
      caixa(p.ancoragens,C.pedra,.53,.44,1.74,x,.49,0);
      caixa(p.ancoragens,C.amarelo,.49,.06,1.69,x,.73,.01);
      for (const z of [-.63,.63]) {
        const q=grupo(p.ancoragens,x,.78,z);
        barra(q,C.metal,.077,[-lado*.02,-.045,0],[-lado*.22,.39,0]);
        cilindro(q,C.cobre,.112,.088,-lado*.12,.123,0,'y',10);
        parafuso(p.ancoragens,x + lado*.15,.781,z,'y',.041);
      }
      const xt=lado*torreX;
      for (const z of [-.65,.65]) {
        caixa(p.torres,C.petroleo,.458,.16,.393,xt,.335,z);
        caixa(p.torres,C.salvia,.203,2.96,.226,xt,1.88,z);
        caixa(p.torres,C.metal,.055,2.86,.057,xt+.105,1.89,z+.092);
        caixa(p.torres,C.amarelo,.268,.113,.265,xt,3.359,z);
        anel(p.torres,C.cobre,.079,.034,xt,3.384,z,'y',TAU,18);
        for (const y of [1.04,2.05,3.01]) parafuso(p.torres,xt+.048,y,z+.133,'z',.033);
      }
      for (const y of [1.22,2.51,3.03]) caixa(p.torres,C.salvia,.197,.126,1.37,xt,y,0);
      viga(p.torres,C.metal,.095,.083,[xt,2.53,-.55],[xt,3.00,.55]);
      viga(p.torres,C.metal,.095,.083,[xt,2.53,.55],[xt,3.00,-.55]);
    }

    const xs = Array.from({length:19},(_,i)=>-2.64+.293333*i);
    const tabuas=xs.map(x=>{
      const q=grupo(p.tabuleiro,x,piso,0);
      caixa(q,C.petroleo,.288,.091,1.15,0,0,0);
      caixa(q,C.metal,.275,.023,1.09,0,.053,0);
      for (const z of [-.53,.53]) caixa(q,C.amarelo,.28,.043,.064,0,.088,z);
      if (Math.round((x+2.64)/.293333)%2===0) caixa(q,C.creme,.15,.019,.036,0,.067,0);
      return q;
    });
    const longarinas=[];
    for (const z of [-.63,.63]) {
      const seções=xs.slice(1).map((x,i)=>viga(p.tabuleiro,C.salvia,.092,.092,
        [xs[i],piso-.09,z],[x,piso-.09,z]));
      longarinas.push(seções);
      for (let i=0;i<xs.length;i+=3) {
        caixa(tabuas[i],C.salvia,.033,.105,.036,0,.137,z*.86);
        parafuso(tabuas[i],0,-.032,z*.94,'z',.026);
      }
    }
    const cabos=[];
    for (const z of [-.65,.65]) {
      const amostras=[...Array.from({length:25},(_,i)=>-2.57+5.14*i/24), -torreX, torreX].sort((a,b)=>a-b);
      const h=x=>Math.abs(x)<=torreX?2.05+1.33*(x/torreX)**2:mistura(torreY,.82,(Math.abs(x)-torreX)/(.99));
      const trechos=amostras.slice(1).map((x,i)=>barra(p.cabos_principais,C.cobre,.041,
        [amostras[i],h(amostras[i]),z],[x,h(x),z]));
      const tirantes=xs.slice(4,15).map(x=>barra(p.pendurais,C.metal,.020,[x,piso,z],[x,h(x),z]));
      cabos.push({ z,amostras,h,trechos,tirantes });
    }

    const carro=grupo(p.veiculo);
    caixa(carro,C.laranja,.56,.165,.35,0,.133,0);
    caixa(carro,C.creme,.35,.199,.30,-.045,.261,0);
    caixa(carro,C.azul,.223,.074,.025,-.047,.307,.158);
    caixa(carro,C.azul,.047,.078,.236,.137,.301,0);
    const rodas=[];
    for (const x of [-.18,.18]) for (const z of [-.175,.175]) {
      const q=grupo(carro,x,.074,z);
      cilindro(q,C.escuro,.088,.073,0,0,0,'z',14);
      cilindro(q,C.metal,.047,.086,0,0,0,'z',8);
      caixa(q,C.cobre,.027,.034,.016,0,.028,.046);
      rodas.push(q);
    }
    const leitura=medidor(.06,.59,1.22,.241);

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
      const flecha=x=>Math.max(0,1-(x/2.67)**2)*.137*Math.exp(-((x-e.x)**2)/.84)*(e.tempo>0?1:0);
      const lateral=x=>e.onda*Math.max(0,1-(x/torreX)**2);
      tabuas.forEach((q,i)=>{
        q.position.y=piso-flecha(xs[i]);
        q.position.z=lateral(xs[i]);
      });
      longarinas.forEach((r,lado)=>{
        const z=lado?.63:-.63;
        r.forEach((q,i)=>ajusta(q,[xs[i],piso-.09-flecha(xs[i]),z+lateral(xs[i])],
          [xs[i+1],piso-.09-flecha(xs[i+1]),z+lateral(xs[i+1])]));
      });
      for (const {z,amostras,h,trechos,tirantes} of cabos) {
        const ponto=x=>[x,h(x)-flecha(x)*.16,z+lateral(x)*.22];
        trechos.forEach((q,i)=>ajusta(q,ponto(amostras[i]),ponto(amostras[i+1])));
        tirantes.forEach((q,i)=>{
          const x=xs[i+4];
          ajusta(q,[x,piso-flecha(x),z+lateral(x)],ponto(x));
        });
      }
      carro.position.set(e.x,piso+.067-flecha(e.x),.202+lateral(e.x));
      rodas.forEach(q=>{q.rotation.z=-e.x/.088;});
      leitura(e.carga*5+Math.abs(e.onda)*3);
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
;(function(){const a=window["MPM03115PontePensilV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03115PontePensilV1"]=a;})();
;(function(){if(typeof K["MPM03115PontePensilV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03115PontePensilV1",true);
