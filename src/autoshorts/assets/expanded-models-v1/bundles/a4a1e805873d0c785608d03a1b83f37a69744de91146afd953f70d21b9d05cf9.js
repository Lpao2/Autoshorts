;(function(){if(Object.hasOwn(K,"MPM03123PeTornozeloV1")||Object.hasOwn(window,"MPM03123PeTornozeloV1"))throw Error("Expanded namespace occupied: "+"MPM03123PeTornozeloV1");})();
/* Acervo 3D: MPM03123PeTornozeloV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03123PeTornozeloV1 && root.MPM03123PeTornozeloV1 !== api) throw Error('namespace ocupado');
    root.MPM03123PeTornozeloV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "tornozelo", "calcaneo", "arco", "dedos", "fascia", "aquiles", "panturrilha", "coxim", "indicador"]);
  const portas = Object.freeze(["tornozelo", "dedos"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => ![].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'passo_rigido']);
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
    const fase = ativo ? volta(tempo*.64+.15) : 0;
    const carga = ativo ? Math.sin(Math.PI*fase)**.85 : 0;
    const compressao = carga*(defeito?.046:.158);
    const impulso = .42*suave((fase-.54)/.33)*(1-suave((fase-.91)/.09));
    return { tempo, fase, carga, compressao, impulso };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03123PeTornozeloV1';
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

    base(4.47,2.22);
    for (const x of [-1.37,-.21,.95]) caixa(p.base,C.petroleo,.95,.068,1.21,x,.284,.04);
    for (const x of [-1.81,-1.37,-.93,-.49,-.05,.39,.83,1.27]) {
      caixa(p.base,C.metal,.035,.030,.11,x,.313,.69);
    }
    const pivote = [-.71,1.63,.04];
    const tornozelo = grupo(p.tornozelo,...pivote);
    volume(tornozelo,C.osso,[[0,.11,.02,.232,.214],[.12,.36,0,.262,.213],[.185,.69,-.06,.205,.183],
      [.25,1.20,-.11,.171,.161],[.31,1.68,-.11,.183,.177],[.35,1.75,-.11,.177,.169]],tecido);
    volume(tornozelo,C.cortica,[[.23,-.11,-.19,.109,.126],[.27,.17,-.30,.117,.124],[.337,.51,-.35,.104,.112],
      [.413,1.05,-.38,.094,.101],[.52,1.68,-.38,.096,.109]],tecido);
    elipse(tornozelo,C.cartilagem,.038,.042,.21,.196,.123,.105);
    elipse(tornozelo,C.osso,-.105,.143,.224,.104,.110,.082);
    const panturrilha = grupo(p.panturrilha,...pivote);
    for (const [z,cor] of [[-.16,C.fibra],[.12,C.musculo]]) {
      volume(panturrilha,cor,[[-.28,.38,z,.073,.084],[-.27,.59,z,.13,.12],[-.29,.93,z,.23,.176],
        [-.34,1.30,z,.26,.184],[-.35,1.61,z,.224,.162],[-.33,1.70,z,.174,.139]],tecido);
      tubo(panturrilha,C.fibra,.021,[[-.36,.68,z+.112],[-.49,1.05,z+.144],[-.54,1.40,z+.137],[-.49,1.60,z+.121]],14,tecido);
    }
    const calcanhar = grupo(p.calcaneo,-.94,.85,.04);
    volume(calcanhar,C.osso,[[-.47,-.14,-.018,.19,.201],[-.32,-.115,-.034,.258,.309],
      [-.10,-.07,-.038,.258,.332],[.18,.042,-.054,.19,.29],[.39,.197,-.03,.169,.246]],tecido,20);
    elipse(calcanhar,C.cartilagem,.23,.20,.016,.211,.111,.217);
    const arco = grupo(p.arco,-.33,1.13,.04);
    for (const [x,y,z,rx,ry,rz] of [[-.11,.16,.04,.28,.22,.26],[.18,.12,.10,.22,.17,.235],[.37,.02,.23,.225,.126,.16],
      [.35,-.003,-.033,.224,.146,.144],[.25,-.052,-.24,.208,.149,.15]]) {
      elipse(arco,C.osso,x,y,z,rx,ry,rz).rotation.z = -.28;
    }
    const extremidades = [];
    for (let i=0;i<5;i++) {
      const z = .37-i*.184, x = 1.48-i*.137, y = .64-i*.012;
      extremidades.push([x,y,z]);
      volume(arco,i%2?C.osso:C.cortica,[[.35,-.052,z*.73,.093,.081],[.55,-.12,z*.86,.103,.081],
        [.81-i*.07,-.26,z*.98,.074,.063],[x+.27,y-1.13,z,.098,.083]],tecido,13);
    }
    const artelhos = extremidades.map(([x,y,z],i) => {
      const q = grupo(p.dedos,x,y,z);
      const l = i===0?.43:.33-i*.021;
      volume(q,C.osso,[[0,0,0,.106,.097],[.11,-.041,0,.094,.086],[l*.64,-.072,0,.074,.072]],tecido,14);
      elipse(q,C.cartilagem,l*.63,-.075,0,.039,.068,.064);
      elipse(q,C.osso,l*.85,-.087,0,.109,.075,.079);
      return q;
    });
    const origemAquiles = [-1.08,2.34,.16];
    const aquiles = [
      cil(p.aquiles,C.tendao,.083,1,0,0,0,'y',15,tecido),
      cil(p.aquiles,C.tendao,.106,1,0,0,0,'y',15,tecido),
      elipse(p.aquiles,C.tendao,-1.19,1.5,.18,.098,.12,.102),
    ];
    const fascia = extremidades.map((_,i) => [
      cil(p.fascia,i%2?C.tendao:0xd9b485,.036,1,0,0,0,'y',10,tecido),
      cil(p.fascia,i%2?C.tendao:0xd9b485,.030,1,0,0,0,'y',10,tecido),
    ]);
    const calco = elipse(p.coxim,C.pele,-1.05,.445,.014,.428,.122,.359);
    const almofada = elipse(p.coxim,C.pele,1.19,.415,.067,.337,.088,.418);
    const ler = medidor(1.66,1.19,.79,.223);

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
      tornozelo.rotation.z = -.22*e.impulso + .28*e.compressao;
      tornozelo.position.y = pivote[1]-.38*e.compressao+.20*e.impulso;
      panturrilha.rotation.z = tornozelo.rotation.z;
      panturrilha.position.y = tornozelo.position.y;
      panturrilha.scale.x = 1+.20*e.impulso;
      calcanhar.position.y = .85-e.compressao*.64+e.impulso*.69;
      calcanhar.rotation.z = -.62*e.impulso;
      arco.position.y = 1.13-e.compressao+e.impulso*.23;
      arco.rotation.z = -.35*e.impulso+.21*e.compressao;
      artelhos.forEach((q,i) => {
        q.rotation.z = -.12*e.carga + .84*e.impulso;
        q.position.y = extremidades[i][1] - .30*e.compressao;
      });
      const a = [-1.30,calcanhar.position.y+.10,.19], b = [-1.25,1.61+.21*e.impulso,.18];
      alinhar(aquiles[0],origemAquiles,b,1.11);
      alinhar(aquiles[1],b,a,1.02);
      aquiles[2].position.set(...b);
      fascia.forEach(([traseira,dianteira],i) => {
        const z = extremidades[i][2];
        const junta = [.17,.52-.28*e.compressao+.22*e.impulso,.13+z*.48];
        const fim = [extremidades[i][0],artelhos[i].position.y-.155,z];
        alinhar(traseira,[-1.14,.56-.50*e.compressao+.59*e.impulso,.10+z*.26],junta,1.02);
        alinhar(dianteira,junta,fim,1.04);
      });
      calco.position.y = .445+.73*e.impulso-.084*e.carga;
      calco.scale.y = .122-.037*e.carga;
      almofada.scale.y = .088-.026*e.carga;
      ler(e.carga);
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
;(function(){const a=window["MPM03123PeTornozeloV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03123PeTornozeloV1"]=a;})();
;(function(){if(typeof K["MPM03123PeTornozeloV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03123PeTornozeloV1",true);
