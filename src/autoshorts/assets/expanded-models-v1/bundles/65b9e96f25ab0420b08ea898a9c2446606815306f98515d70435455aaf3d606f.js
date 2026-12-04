;(function(){if(Object.hasOwn(K,"MPM03130FornoRotativoCimentoV1")||Object.hasOwn(window,"MPM03130FornoRotativoCimentoV1"))throw Error("Expanded namespace occupied: "+"MPM03130FornoRotativoCimentoV1");})();
/* Acervo 3D: MPM03130FornoRotativoCimentoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03130FornoRotativoCimentoV1 && root.MPM03130FornoRotativoCimentoV1 !== api) throw Error('namespace ocupado');
    root.MPM03130FornoRotativoCimentoV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "entrada", "tambor", "roletes", "acionamento", "queimador", "descarga", "indicador", "fluxo"]);
  const portas = Object.freeze(["entrada", "descarga"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !["fluxo"].includes(id))]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'queimador_apagado']);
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
    const giro = tempo*1.62;
    const calor = ativo && !defeito ? .79+.14*Math.sin(tempo*7.4) : 0;
    return { tempo, ativo, defeito, giro, calor };
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03130FornoRotativoCimentoV1';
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

    base(5.58,2.58);
    const conjunto = grupo(g,-.14,1.81,-.04);
    conjunto.rotation.z = -.133;
    // Os grupos de parte mantêm os mesmos eixos da carcaça inclinada.
    for (const id of ['tambor','roletes','acionamento','entrada','queimador','descarga','fluxo']) {
      conjunto.add(p[id]);
    }
    meiaCasca(p.tambor,0x778b84,0,0,0,.63,3.55);
    for (let i=0;i<12;i++) {
      const x = -1.66+.299*i;
      for (let j=0;j<9;j++) {
        const a = Math.PI/2+(j+.5)*Math.PI/9;
        const q = grupo(p.tambor);
        q.position.set(x,-.581*Math.sin(a),.581*Math.cos(a));
        q.rotation.x = a+Math.PI/2;
        caixa(q,(i+j)%3?0xb8957f:0xd0b099,.277,.048,.187,0,0,0);
      }
    }
    const refratariosMoveis = Array.from({length:9},(_,i) => {
      const m = caixa(p.tambor,i%3?0xc6a78f:0xaa8572,.242,.069,.125,0,0,0);
      return m;
    });
    const rolos = [];
    for (const x of [-1.10,1.10]) {
      anel(p.roletes,C.petroleo,.654,.071,x,0,0,'x');
      anel(p.roletes,C.metal,.666,.027,x+.092,0,0,'x');
      for (const z of [-.44,.44]) {
        const r = grupo(p.roletes,x,-.646,z);
        cil(r,C.cobre,.195,.28,0,0,0,'x',16);
        for (let j=0;j<5;j++) {
          const a = j*TAU/5;
          pino(r,.157,.129*Math.cos(a),.129*Math.sin(a),'x',.025);
        }
        rolos.push(r);
        caixa(p.base,C.petroleo,.36,1.03+(x<0?.14:-.14),.29,x-.15,(x<0?.82:.67),z-.03);
      }
    }
    const dentes = grupo(p.acionamento,-.36,0,0);
    for (let i=0;i<17;i++) {
      const a = i*TAU/17;
      const q = grupo(dentes,0,.688*Math.cos(a),.688*Math.sin(a));
      q.rotation.x = a;
      caixa(q,C.cobre,.184,.099,.116,0,0,0);
    }
    anel(dentes,C.amarelo,.671,.045,0,0,0,'x');
    const pinhao = grupo(p.acionamento,-.34,-.62,.49);
    cil(pinhao,C.petroleo,.193,.22,0,0,0,'x',12);
    for (let i=0;i<8;i++) {
      const a = i*TAU/8;
      const q = caixa(pinhao,C.cobre,.24,.068,.075,0,.177*Math.cos(a),.177*Math.sin(a));
      q.rotation.x = a;
    }
    caixa(p.acionamento,C.petroleo,.59,.33,.35,-.62,-.83,.49);
    for (let i=0;i<6;i++) caixa(p.acionamento,C.salvia,.043,.31,.065,-.85+i*.079,-.84,.681);
    const funil = [[-2.52,.99],[-1.58,.99],[-1.83,.53],[-1.93,.26],[-2.15,.28]];
    perfil(p.entrada,C.salvia,funil,-.55,.13);
    perfil(p.entrada,C.cobre,[[-2.52,.99],[-2.15,.27],[-2.03,.27],[-2.40,.99]],-.46,.87);
    perfil(p.entrada,C.petroleo,[[-1.58,.99],[-1.83,.52],[-1.94,.51],[-1.71,.99]],-.46,.87);
    for (const x of [-2.47,-1.64]) caixa(p.entrada,C.amarelo,.133,.077,.97,x,.988,-.008);
    viga(p.entrada,C.amarelo,.052,.061,[-2.46,.95,.435],[-2.09,.27,.435]);
    tubo(p.entrada,C.metal,.147,[[-2.08,.37,-.12],[-1.99,.10,-.12],[-1.65,-.11,-.069]],18);
    perfil(p.descarga,C.petroleo,[[1.63,-.31],[2.18,-.27],[2.52,-.74],[2.41,-.88],[1.79,-.81]],-.48,.89);
    for (const z of [-.43,.45]) viga(p.descarga,C.amarelo,.049,.065,[1.70,-.34,z],[2.52,-.72,z]);
    cil(p.queimador,C.petroleo,.17,.54,2.23,.036,0,'x');
    cil(p.queimador,C.cobre,.114,.43,1.91,.036,0,'x',14,aco,.085);
    for (let i=0;i<5;i++) anel(p.queimador,C.metal,.172,.019,2.02+i*.082,.036,0,'x');
    tubo(p.queimador,C.salvia,.063,[[2.44,.038,0],[2.48,.37,0],[2.35,.53,-.28],[2.03,.53,-.51]],23);
    const chama = grupo(p.fluxo,0,0,0,'calor');
    const fogo = Array.from({length:23},(_,i)=>elipse(chama,i%3?C.laranja:C.amarelo,0,0,0,.061,.061,.061,luz(C.laranja,.53),8));
    const pontos = curva([[-2.14,.83,-.068],[-2.02,.30,-.066],[-1.75,-.18,.21],[-.81,-.33,.31],[.18,-.32,.26],
      [1.34,-.32,.29],[1.91,-.38,.22],[2.43,-.66,.21]]);
    const pedras = Array.from({length:32},(_,i) => [
      malha(p.fluxo,new T.DodecahedronGeometry(.083,0),i%2?0xbca58d:0xab9681),
      malha(p.fluxo,new T.DodecahedronGeometry(.075,0),i%2?C.brasa:0xae6a50),
    ]);
    const ler = medidor(-1.94,.91,1.01,.23);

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
      refratariosMoveis.forEach((m,i) => {
        const a = Math.PI/2+Math.PI*volta(e.giro*.24+i*.23);
        m.position.set(-1.57+.392*i,-.546*Math.sin(a),.546*Math.cos(a));
        m.rotation.x = a+Math.PI/2;
      });
      rolos.forEach(q => { q.rotation.x = -e.giro*2.3; });
      dentes.rotation.x = e.giro;
      pinhao.rotation.x = -e.giro*2.6;
      fogo.forEach((m,i) => {
        const u = volta(e.tempo*2.4+i/23), a = i*2.399;
        m.position.set(1.70-1.84*u,.036+(.036+.24*u)*Math.cos(a),(.034+.23*u)*Math.sin(a));
        m.scale.set(.081+.12*(1-u),.045+.057*u,.046+.055*u);
        m.visible = e.calor>0;
      });
      pedras.forEach(([crua,quente],i) => {
        const u = volta(e.tempo*.27+i/32);
        const pos = pontos.getPoint(u);
        pos.y += .066*Math.sin(e.giro*3.2+i);
        pos.z += .096*Math.cos(e.giro*2.5+i*2);
        for (const m of [crua,quente]) {
          m.position.copy(pos);
          m.rotation.set(e.giro+i,2*u,i*.73);
        }
        const transformou = u>.55 && e.calor>0;
        crua.visible = e.ativo && !transformou;
        quente.visible = e.ativo && transformou;
      });
      ler(e.calor);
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
;(function(){const a=window["MPM03130FornoRotativoCimentoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03130FornoRotativoCimentoV1"]=a;})();
;(function(){if(typeof K["MPM03130FornoRotativoCimentoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03130FornoRotativoCimentoV1",true);
