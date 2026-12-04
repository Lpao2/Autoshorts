;(function(){if(Object.hasOwn(K,"MPM03116IsoladorSismicoBaseV1")||Object.hasOwn(window,"MPM03116IsoladorSismicoBaseV1"))throw Error("Expanded namespace occupied: "+"MPM03116IsoladorSismicoBaseV1");})();
/* Acervo 3D: MPM03116IsoladorSismicoBaseV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03116IsoladorSismicoBaseV1 && root.MPM03116IsoladorSismicoBaseV1 !== api) throw Error('namespace ocupado'); root.MPM03116IsoladorSismicoBaseV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "terreno", "fundacao", "isoladores", "laje_transferencia", "predio", "junta", "indicador"]);
  const pois = Object.freeze(["centro", "base", "terreno", "fundacao", "isoladores", "laje_transferencia", "predio", "junta", "indicador"]);
  const portas = Object.freeze([]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'apoios_rigidos']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, madeira: 0xa98b6a, solo: 0x93785f, pedra: 0xa1a79c, gelo: 0xb5dce3,
  });
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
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
    const onda=ativo?Math.sin(tempo*5.05):0;
    const solo=.236*onda;
    const estrutura=ativo?(falhou?solo:.055*Math.sin(tempo*5.05-.85)):0;
    return { solo,estrutura };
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
    g.name = nome || 'MPM03116IsoladorSismicoBaseV1';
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

    base(5.34,2.65);
    const chao=grupo(p.terreno);
    for (let i=0;i<3;i++) {
      const y=.252+.164*i;
      perfil(chao,[C.solo,C.madeira,C.pedra][i],[[-2.22,y],[2.20,y],[2.19,y+.155],[.88,y+.165],[-.46,y+.147],[-2.23,y+.155]],-.99,1.99);
    }
    for (let i=0;i<25;i++) {
      const x=-2.12+.176*i, y=.298+.10*((i*7)%4);
      elipse(chao,i%3?C.pedra:C.solo,x,y,1.012,.049+.011*(i%5),.026,.028,{},7,5);
    }
    const sapata=grupo(p.fundacao);
    caixa(sapata,C.petroleo,3.57,.175,1.78,0,.78,-.085);
    caixa(sapata,C.amarelo,3.58,.049,.057,0,.839,.816);
    for (const x of [-1.60,-1.17,-.74,-.31,.31,.74,1.17,1.60]) parafuso(sapata,x,.844,.855,'z',.034);
    const laje=grupo(p.laje_transferencia);
    caixa(laje,C.salvia,3.60,.178,1.75,0,1.429,-.085);
    caixa(laje,C.amarelo,3.61,.047,.065,0,1.388,.813);
    caixa(laje,C.metal,3.57,.055,1.72,0,1.517,-.08);
    const rigidez=[];
    for (const x of [-1.17,1.17]) for (const z of [-.56,.54]) {
      const apoio=grupo(p.isoladores,x,0,z);
      const camadas=[];
      for (let i=0;i<9;i++) {
        const u=i/8, y=mistura(.899,1.316,u);
        const m=cilindro(apoio,i%2?C.metal:C.petroleo,i===0||i===8?.272:.221,i%2?.023:.052,0,y,0,'y',18);
        camadas.push({m,u});
      }
      for (const dx of [-.19,.19]) {
        for (const [j,y] of [.913,1.299].entries()) {
          const m=parafuso(apoio,dx,y,.134,'y',.044);
          camadas.push({m,u:j});
        }
      }
      rigidez.push(camadas);
    }

    const predio=grupo(p.predio);
    for (const x of [-1.47,0,1.47]) for (const z of [-.66,.61]) {
      caixa(predio, C.creme,.161,2.08,.183,x,2.56,z);
      for (const y of [1.61,2.23,2.87,3.49]) caixa(predio, C.salvia,.203,.085,.217,x,y,z);
    }
    for (const [i,y] of [1.57,2.23,2.87,3.53].entries()) {
      caixa(predio,C.salvia,3.34,.112,1.59,0,y,-.042);
      caixa(predio,C.amarelo,3.33,.042,.05,0,y-.037,.768);
      if (i>0) for (const x of [-1.13,-.71,-.29,.29,.71,1.13]) {
        caixa(predio,C.cobre,.088,.026,.031,x,y-.049,.803);
      }
    }
    for (const [i,y] of [1.87,2.52,3.17].entries()) {
      for (const x of [-1.03,-.48,.48,1.03]) {
        caixa(predio,i%2?C.gelo:C.creme,.50,.446,.078,x,y,-.598,vidro);
        caixa(predio,C.metal,.055,.46,.076,x+.269,y,-.55);
      }
      viga(predio,C.metal,.059,.065,[-1.43,y-.232,-.485],[-.055,y+.233,-.485]);
      viga(predio,C.metal,.059,.065,[1.43,y-.232,-.485],[.055,y+.233,-.485]);
    }
    for (const x of [-1.65,1.65]) caixa(predio,C.pedra,.079,.16,1.64,x,3.58,-.043);

    const batente=grupo(p.junta);
    const junta=grupo(p.junta);
    for (const x of [-1.96,1.96]) {
      caixa(batente,C.pedra,.22,.52,.43,x,.963,-.34);
      caixa(batente,C.cobre,.208,.049,.418,x,1.238,-.34);
      caixa(junta,C.metal,.296,.068,.44,x*.895,1.416,-.34);
      for (const z of [-.52,-.16]) parafuso(junta,x*.895,1.459,z,'y');
    }
    const solo = medidor(-2.16,1.75,.87,.218);
    const estrutura = medidor(2.16,1.75,.87,.218);
    caixa(p.indicador,C.salvia,.123,1.44,.21,-2.16,.93,.87);
    caixa(p.indicador,C.salvia,.123,1.44,.21,2.16,.93,.87);
    caixa(p.indicador,C.cobre,.263,.045,.069,-2.16,1.451,.984);
    caixa(p.indicador,C.azul,.263,.045,.069,2.16,1.451,.984);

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
      chao.position.x=sapata.position.x=batente.position.x=e.solo;
      laje.position.x=predio.position.x=junta.position.x=e.estrutura;
      for (const camadas of rigidez) {
        camadas.forEach(({m,u})=>{
          m.position.x += mistura(e.solo,e.estrutura,u);
        });
      }
      solo(.50+e.solo*1.89);
      estrutura(.50+e.estrutura*1.89);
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
;(function(){const a=window["MPM03116IsoladorSismicoBaseV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03116IsoladorSismicoBaseV1"]=a;})();
;(function(){if(typeof K["MPM03116IsoladorSismicoBaseV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03116IsoladorSismicoBaseV1",true);
