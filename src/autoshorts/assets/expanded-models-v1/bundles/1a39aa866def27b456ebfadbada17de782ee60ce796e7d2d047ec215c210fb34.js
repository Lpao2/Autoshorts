;(function(){if(Object.hasOwn(K,"MPM03124CotoveloBicepsV1")||Object.hasOwn(window,"MPM03124CotoveloBicepsV1"))throw Error("Expanded namespace occupied: "+"MPM03124CotoveloBicepsV1");})();
/* Acervo 3D: MPM03124CotoveloBicepsV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03124CotoveloBicepsV1 && root.MPM03124CotoveloBicepsV1 !== api) throw Error('namespace ocupado');
    root.MPM03124CotoveloBicepsV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "umero", "articulacao", "ulna", "radio", "biceps", "tendao", "mao", "peso", "indicador"]);
  const portas = Object.freeze(["biceps", "mao"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => ![].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'carga_excessiva']);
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
    const u = ativo ? .5-.5*Math.cos(tempo*2.23+.65) : 0;
    const angulo = -.17 + (defeito?.58:1.23)*u;
    const tensao = ativo ? limitar(Math.cos(angulo)*(defeito?.96:.68)) : 0;
    return { tempo, u, angulo, tensao, defeito };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03124CotoveloBicepsV1';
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

    base(4.66,2.17,true);
    const eixo = [-.86,1.04,.03];
    viga(p.base,C.petroleo,.17,.21,[-1.28,.25,-.61],[-1.14,2.74,-.57]);
    caixa(p.base,C.salvia,.75,.12,.39,-1.13,2.65,-.43);
    volume(p.umero,C.osso,[[-.91,1.01,.02,.242,.24],[-.91,1.18,.018,.264,.212],[-.97,1.47,-.015,.193,.185],
      [-1.03,1.84,-.031,.16,.16],[-1.16,2.33,-.065,.171,.166],[-1.24,2.86,-.096,.217,.199],
      [-1.27,3.23,-.098,.228,.208],[-1.28,3.36,-.097,.186,.181]],tecido,19);
    elipse(p.umero,C.cortica,-1.28,3.36,-.097,.133,.024,.136);
    for (const z of [-.105,.27]) elipse(p.articulacao,C.cartilagem,-.85,1.055,z,.231,.201,.106);
    elipse(p.articulacao,C.cortica,-.96,1.08,.302,.106,.129,.109);
    tubo(p.articulacao,C.tendao,.047,[[-1.08,1.39,.243],[-1.16,1.15,.308],[-1.055,.92,.322],[-.86,.85,.300]],20,tecido);
    tubo(p.articulacao,C.amarelo,.030,[[-1.38,3.28,-.05],[-1.36,2.96,.080],[-1.27,2.65,.12],[-1.21,2.40,.13]],20,tecido);
    const ulna = grupo(p.ulna,...eixo), radio = grupo(p.radio,...eixo);
    volume(ulna,C.osso,[[-.258,-.028,-.134,.15,.14],[-.111,-.148,-.123,.178,.163],[.122,-.17,-.13,.17,.16],
      [.37,-.17,-.13,.119,.118],[.79,-.156,-.145,.1,.109],[1.28,-.13,-.153,.085,.086],
      [1.72,-.138,-.15,.077,.063],[1.89,-.13,-.14,.108,.083]],tecido);
    volume(radio,C.osso,[[.17,.09,.147,.124,.111],[.34,.12,.153,.12,.129],[.61,.12,.157,.094,.095],
      [1.02,.123,.166,.097,.092],[1.44,.116,.128,.119,.094],[1.79,.084,.091,.153,.118],
      [1.97,.063,.058,.126,.104]],tecido);
    tubo(ulna,C.cortica,.056,[[.13,-.25,.010],[.48,-.24,.036],[.96,-.21,.043],[1.6,-.18,.01]],16,tecido);
    tubo(radio,C.osso,.055,[[.27,.205,.234],[.53,.223,.245],[.98,.21,.248],[1.57,.19,.213]],18,tecido);
    elipse(radio,C.cartilagem,.147,.101,.151,.095,.118,.118);
    elipse(radio,C.cortica,.474,.179,.279,.127,.115,.122);
    const mao = grupo(p.mao,eixo[0],eixo[1]+.03,.20), carga = grupo(p.peso,...eixo);
    elipse(mao,C.pele,2.069,.045,.018,.248,.189,.168).rotation.z = .09;
    for (const z of [-.108,-.032,.05,.128]) {
      volume(mao,C.pele,[[2.04,.13,z,.054,.046],[2.15,.252,z,.066,.050],[2.30,.239,z,.057,.050],
        [2.36,.157,z,.059,.052],[2.29,.088,z,.045,.044]],tecido,12);
    }
    elipse(mao,C.fibra,1.985,.207,.153,.103,.062,.066).rotation.z=-.44;
    const halter = grupo(carga,2.244,.139,.07);
    cil(halter,C.petroleo,.081,1.05,0,0,0,'z',13);
    for (const z of [-.47,.47]) {
      cil(halter,C.salvia,.299,.132,0,0,z,'z',16);
      anel(halter,C.amarelo,.255,.027,0,0,z+Math.sign(z)*.065);
      cil(halter,C.petroleo,.121,.06,0,0,z+Math.sign(z)*.095,'z',12);
    }
    const origem = [-.98,3.21,.32];
    const ventre = volume(p.biceps,C.musculo,[[0,-.50,0,.052,.055],[0,-.33,0,.153,.132],
      [.024,-.10,0,.256,.191],[.046,.13,0,.263,.201],[.01,.32,0,.186,.151],[0,.5,0,.062,.066]],tecido,21);
    const estrias = Array.from({length:6},(_,i) => elipse(p.biceps,i%2?C.fibra:0xca928f,0,0,0,.042,1,.033));
    const tendao = cil(p.tendao,C.tendao,.100,1,0,0,0,'y',15,tecido);
    const insercao = elipse(p.tendao,C.tendao,0,0,0,.098,.091,.097);
    const ler = medidor(-1.74,.72,.76,.232);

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
      for (const q of [ulna,radio,mao,carga]) q.rotation.z = e.angulo;
      halter.scale.z = e.defeito ? 1.34 : 1;
      const a = e.angulo, r = [.48,.222];
      const destino = [eixo[0]+r[0]*Math.cos(a)-r[1]*Math.sin(a),eixo[1]+r[0]*Math.sin(a)+r[1]*Math.cos(a),.368];
      const juncao = [destino[0]-.12+.04*e.u,destino[1]+.51+.13*e.u,.46];
      alinhar(ventre,juncao,origem,1.04);
      ventre.scale.x = 1+.30*e.u;
      ventre.scale.z = 1+.22*e.u;
      estrias.forEach((m,i) => {
        const dx = (i-2.5)*.059*(1+.3*e.u);
        const a = mista(juncao[0],origem[0],.28), b = mista(juncao[0],origem[0],.77);
        const z = .432+.072*Math.cos(dx*8)+.02*e.u;
        alinhar(m,[a+dx,mista(juncao[1],origem[1],.25),z-.009],[b+dx,mista(juncao[1],origem[1],.76),z],.57);
      });
      alinhar(tendao,juncao,destino,1.05);
      insercao.position.set(...destino);
      ler(e.tensao);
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
;(function(){const a=window["MPM03124CotoveloBicepsV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03124CotoveloBicepsV1"]=a;})();
;(function(){if(typeof K["MPM03124CotoveloBicepsV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03124CotoveloBicepsV1",true);
