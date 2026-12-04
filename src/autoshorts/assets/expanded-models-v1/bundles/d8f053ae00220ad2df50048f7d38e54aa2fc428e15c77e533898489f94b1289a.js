;(function(){if(Object.hasOwn(K,"MPM03121OmbroCorteV1")||Object.hasOwn(window,"MPM03121OmbroCorteV1"))throw Error("Expanded namespace occupied: "+"MPM03121OmbroCorteV1");})();
/* Acervo 3D: MPM03121OmbroCorteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03121OmbroCorteV1 && root.MPM03121OmbroCorteV1 !== api) throw Error('namespace ocupado');
    root.MPM03121OmbroCorteV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "escapula", "clavicula", "glenoide", "umero", "manguito", "deltoide", "bursa", "indicador"]);
  const portas = Object.freeze(["glenoide", "umero"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => ![].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'manguito_limitado']);
  const C = {
    petroleo: 0x394f4d, salvia: 0x68968a, escuro: 0x2f3d3b, creme: 0xd9e5d8,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, claro: 0xf1f2ea, sinal: 0xc8553d,
    osso: 0xe5d0b5, cortica: 0xd2b79e, musculo: 0xbd8584, fibra: 0xd39c95,
    tendao: 0xe2caae, cartilagem: 0x91b4b1, pele: 0xceaaa0,
  };
  const TAU = 2 * Math.PI;
  const limitar = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
  const mista = (a, b, u) => a + (b - a) * u;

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
    const u = ativo ? .5-.5*Math.cos(tempo*2.18) : 0;
    const elevacao = (defeito ? .32 : 1.03)*u;
    return { tempo, elevacao, escapular: elevacao*.19, u };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03121OmbroCorteV1';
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

    function viga(pai, cor, w, d, a, b, op) {
      return alinhar(caixa(pai, cor, w, 1, d, 0, 0, 0, op), a, b);
    }

    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V), false, 'centripetal');
    }

    function tubo(pai, cor, r, pontos, n = 20, op = aco) {
      return malha(pai, new T.TubeGeometry(curva(pontos), n, r, 7, false), cor, 0, 0, 0, op);
    }

    // Cada anel tem centro e dois raios, nos planos transversal ao trajeto e frontal.
    function volume(pai, cor, aneis, op = tecido, n = 16) {
      const pos = [], indices = [];
      for (let i = 0; i < aneis.length; i++) {
        const [x, y, z, largura, fundo] = aneis[i];
        const a = V(aneis[Math.max(0, i - 1)].slice(0, 3));
        const b = V(aneis[Math.min(aneis.length - 1, i + 1)].slice(0, 3));
        const tangente = b.sub(a).normalize();
        const u = V([0, 0, 1]).cross(tangente).normalize();
        const v = new T.Vector3().crossVectors(tangente, u);
        for (let j = 0; j < n; j++) {
          const theta = TAU * j / n;
          const ponto = V([x, y, z]).addScaledVector(u, largura * Math.cos(theta))
            .addScaledVector(v, fundo * Math.sin(theta));
          pos.push(...ponto);
          if (i > 0) {
            const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n;
            indices.push(a, b, b + n, a, b + n, a + n);
          }
        }
      }
      for (const [i, frente] of [[0, false], [aneis.length - 1, true]]) {
        const centro = pos.length / 3;
        pos.push(...aneis[i].slice(0, 3));
        for (let j = 0; j < n; j++) {
          const a = i * n + j, b = i * n + (j + 1) % n;
          indices.push(centro, frente ? a : b, frente ? b : a);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return malha(pai, geo, cor, 0, 0, 0, op);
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

    base(4.08,2.23,true);
    const eixo = [-.23,2.43,.09];
    viga(p.base,C.petroleo,.14,.19,[-1.23,.24,-.55],[-1.04,1.47,-.55]);
    caixa(p.base,C.salvia,.53,.13,.46,-1.10,1.44,-.43);
    const escapula = grupo(p.escapula,...eixo);
    volume(escapula,C.osso,[
      [-1.49,-1.06,-.31,.053,.060],[-1.41,-.90,-.36,.20,.095],
      [-1.33,-.57,-.41,.34,.104],[-1.15,-.22,-.39,.44,.146],
      [-.83,.03,-.27,.39,.19],[-.44,.12,-.17,.24,.22],[-.24,.10,-.07,.24,.25],
    ]);
    tubo(escapula,C.cortica,.088,[[-1.49,-.02,-.45],[-1.13,.10,-.37],[-.80,.24,-.27],
      [-.41,.47,-.17],[-.11,.59,-.03],[.19,.58,.03]],25,tecido);
    volume(escapula,C.osso,[[-.5,.36,-.11,.078,.08],[-.31,.48,-.03,.13,.11],[-.09,.55,.07,.17,.15],
      [.18,.55,.13,.146,.16],[.39,.49,.18,.10,.074]],tecido);
    volume(escapula,C.cortica,[[-.42,.19,-.04,.074,.08],[-.31,.30,.11,.116,.112],[-.21,.26,.34,.10,.11],
      [-.12,.24,.49,.067,.069]],tecido);
    const clavicula = grupo(p.clavicula,-1.89,3.01,-.09);
    volume(clavicula,C.osso,[[0,0,0,.11,.13],[.22,.04,.023,.129,.15],[.48,.131,.06,.11,.127],
      [.75,.20,.10,.095,.115],[1.01,.229,.21,.090,.106],[1.28,.152,.29,.12,.125],[1.48,.073,.27,.112,.117]]);
    elipse(clavicula,C.cortica,.045,.007,.015,.105,.102,.122);
    const glenoide = grupo(p.glenoide,...eixo);
    elipse(glenoide,C.cartilagem,-.260,-.012,.108,.145,.332,.285,tecido,22);
    const labio = anel(glenoide,C.tendao,.264,.04,-.166,0,.117,'x',26,tecido);
    labio.scale.y = 1.16;
    tubo(glenoide,C.cartilagem,.050,[[-.204,-.27,.238],[-.194,-.15,.347],[-.183,.01,.384],
      [-.193,.174,.332],[-.217,.272,.238]],18,tecido);
    const umero = grupo(p.umero,...eixo);
    volume(umero,C.osso,[[.14,-1.81,.02,.158,.147],[.137,-1.71,.015,.177,.172],
      [.105,-1.28,.008,.168,.163],[.071,-.83,.01,.177,.174],
      [.008,-.45,.012,.237,.195],[.003,-.23,.005,.304,.270],[.068,-.05,.005,.311,.292]]);
    elipse(umero,C.osso,.061,.011,.01,.325,.322,.304,tecido,22);
    elipse(umero,C.cartilagem,-.059,.065,.016,.211,.269,.261,tecido,20);
    elipse(umero,C.cortica,.288,-.147,.081,.14,.182,.177);
    cil(umero,C.tendao,.148,.018,.142,-1.821,.019,'y',20,tecido);
    elipse(umero,C.cortica,.146,-1.83,.018,.083,.014,.081);
    const bursa = elipse(p.bursa,0xa9c1b8,-.05,2.79,.22,.35,.073,.255,tecido,20);
    const manguito = [
      { a:[-1.45,2.59,.02], b:[.19,.17,.37], cor:C.musculo },
      { a:[-1.58,2.24,.12], b:[.30,-.09,.40], cor:C.fibra },
      { a:[-1.43,1.94,.16], b:[.31,-.24,.39], cor:0xc1958a },
    ].map(({a,b,cor}) => ({
      a,b, m:elipse(p.manguito,cor,0,0,0,.147,1,.11), t:cil(p.manguito,C.tendao,.070,1,0,0,0,'y',12,tecido),
    }));
    const feixes = Array.from({length:6},(_,i) => {
      const a = [-.06+.12*i,2.99-.047*Math.max(0,i-2),-.11+.083*i];
      const b = [.226+.015*i,-1.12+.025*i,-.10+.051*i];
      const m = volume(p.deltoide,i%2?C.fibra:C.musculo,[[0,-.5,0,.037,.036],
        [0,-.37,0,.083,.069],[.023,-.10,0,.110,.089],[.084,.17,0,.104,.088],
        [.041,.39,0,.074,.071],[0,.5,0,.029,.031]],tecido,13);
      return {a,b,m};
    });
    const ler = medidor(1.62,.83,.72,.243);
    function giro(v,a) {
      return [eixo[0]+v[0]*Math.cos(a)-v[1]*Math.sin(a), eixo[1]+v[0]*Math.sin(a)+v[1]*Math.cos(a),eixo[2]+v[2]];
    }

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
      escapula.rotation.z = e.escapular;
      glenoide.rotation.z = e.escapular;
      clavicula.rotation.z = e.escapular*.44;
      umero.rotation.z = e.elevacao;
      bursa.position.x = -.05 + .105*e.u;
      bursa.scale.y = .073-.023*e.u;
      manguito.forEach(({a,b,m,t}) => {
        const origem = giro(a.map((v,i)=>v-eixo[i]),e.escapular);
        const ponta = giro(b,e.elevacao);
        const junta = origem.map((x,i)=>mista(x,ponta[i],.76));
        alinhar(m,origem,junta,.56);
        alinhar(t,junta,ponta);
      });
      feixes.forEach(({a,b,m}) => alinhar(m,giro(a.map((v,i)=>v-eixo[i]),e.escapular),giro(b,e.elevacao)));
      ler(e.elevacao/1.03);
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
;(function(){const a=window["MPM03121OmbroCorteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03121OmbroCorteV1"]=a;})();
;(function(){if(typeof K["MPM03121OmbroCorteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03121OmbroCorteV1",true);
