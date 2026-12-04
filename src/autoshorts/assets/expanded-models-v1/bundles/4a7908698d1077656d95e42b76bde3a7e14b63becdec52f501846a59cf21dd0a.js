;(function(){if(Object.hasOwn(K,"MPM03146MaquinaSorveteV1")||Object.hasOwn(window,"MPM03146MaquinaSorveteV1"))throw Error("Expanded namespace occupied: "+"MPM03146MaquinaSorveteV1");})();
/* Acervo 3D: MPM03146MaquinaSorveteV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03146MaquinaSorveteV1 && root.MPM03146MaquinaSorveteV1 !== api) throw Error('namespace ocupado');
    root.MPM03146MaquinaSorveteV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "carcaca", "reservatorio", "congelador", "raspador", "compressor", "entrada_ar", "bico", "porcao", "indicador", "ar"]);
  const portas = Object.freeze(["reservatorio", "bico"]);
  const pois = Object.freeze(["centro", "base", "carcaca", "reservatorio", "congelador", "raspador", "compressor", "entrada_ar", "bico", "porcao", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'mistura_bloqueada']);
  const C = Object.freeze({
    petroleo: 0x394f4d, escuro: 0x2f3d3b, salvia: 0x68968a, creme: 0xd9e5d8,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, brasa: 0xc47943,
    azul: 0x64add1, claro: 0xf1f2ea, sinal: 0xc8553d, vidro: 0xb7d3ca,
  });
  const tau = Math.PI * 2;
  const limitar = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const volta = x => x - Math.floor(x);
  const suave = x => limitar(x) ** 2 * (3 - 2 * limitar(x));
  const misturar = (a, b, f) => a + (b - a) * f;

  function normalizar(controles) {
    const c = controles || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando) : defaults.comando,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ligado = c.ligado && c.comando > 0;
    const falha = ligado && c.falha !== 'nenhuma';
    const operando = ligado && !falha;
    const tempo = operando && Number.isFinite(t) ? Math.max(t, 0) * c.comando : 0;
    const fase = volta(tempo / 5.2 + .13);
    const giro = tau * tempo;
    const libera=operando?suave((fase-.32)/.10)*suave((.98-fase)/.12):0;
    const porcao=operando?suave((fase-.38)/.48):0;
    return { operando,falha,tempo,giro,fase,libera,porcao };
  }

  function bloco(T, w, h, d, raio) {
    const r = Math.min(raio, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 2, 2, 2);
    const { position, normal } = geo.attributes;
    const ponto = new T.Vector3(), miolo = new T.Vector3(), direcao = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      ponto.fromBufferAttribute(position, i);
      miolo.set(limitar(ponto.x, r - w / 2, w / 2 - r), limitar(ponto.y, r - h / 2, h / 2 - r),
        limitar(ponto.z, r - d / 2, d / 2 - r));
      direcao.subVectors(ponto, miolo).normalize();
      ponto.copy(miolo).addScaledVector(direcao, r);
      position.setXYZ(i, ponto.x, ponto.y, ponto.z);
      normal.setXYZ(i, direcao.x, direcao.y, direcao.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, posicao = [0, 0, 0], escala = 1, rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03146MaquinaSorveteV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;
    const p = Object.fromEntries(partes.map(id => [id, grupo(g, 0, 0, 0, id)]));
    const materiais = new Map(), geometrias = new Set();
    const aco = { roughness: .53, metalness: .24 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    const luz = cor => ({ emissive: cor, emissiveIntensity: .66 });
    const V = a => new T.Vector3(...a);

    function grupo(pai, x = 0, y = 0, z = 0, nome = '') {
      const q = new T.Group();
      q.name = nome;
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }

    function material(cor, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      return materiais.get(chave);
    }

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    function caixa(pai, cor, w, h, d, x, y, z, op, raio = .045) {
      return malha(pai, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }

    function cil(pai, cor, r, h, x, y, z, eixo = 'z', n = 16, op = aco, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }

    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 24, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      return m;
    }

    function elipse(pai, cor, x, y, z, rx, ry, rz, op, n = 10) {
      const m = malha(pai, new T.SphereGeometry(1, n, 7), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
      return m;
    }

    function eixoEntre(m, a, b) {
      const u = V(a), d = V(b).sub(u);
      m.position.copy(u).addScaledVector(d, .5);
      m.scale.y = Math.max(.001, d.length());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      return m;
    }

    function haste(pai, cor, r, a, b, n = 9, op = aco) {
      return eixoEntre(cil(pai, cor, r, 1, 0, 0, 0, 'y', n, op), a, b);
    }

    function barra(pai, cor, w, d, a, b, op) {
      return eixoEntre(caixa(pai, cor, w, 1, d, 0, 0, 0, op), a, b);
    }

    function trilha(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }

    function tubo(pai, cor, r, pontos, op = aco, segmentos = 22) {
      return malha(pai, new T.TubeGeometry(trilha(pontos), segmentos, r, 7, false), cor, 0, 0, 0, op);
    }

    function pontos(pai, cor, r, n, caminho, op = luz(cor)) {
      const curva = trilha(caminho);
      const contas = Array.from({ length: n }, () => elipse(pai, cor, 0, 0, 0, r, r, r, op, 8));
      return (ritmo, visivel) => contas.forEach((m, i) => {
        m.position.copy(curva.getPointAt(volta(ritmo + i / n)));
        m.visible = visivel;
      });
    }

    function pino(pai, x, y, z, eixo = 'z', r = .05) {
      return cil(pai, C.metal, r, .046, x, y, z, eixo, 6);
    }

    function base(w, d) {
      for (const x of [-w * .35, w * .35]) {
        caixa(p.base, C.petroleo, .43, .14, d, x, .07, 0);
        for (const z of [-d * .40, d * .40]) pino(p.base, x, .255, z, 'y');
      }
      caixa(p.base, C.petroleo, w, .12, d, 0, .17, 0);
      caixa(p.base, C.salvia, w - .10, .037, d - .09, 0, .245, 0);
      for (const z of [-d / 2, d / 2]) caixa(p.base, C.escuro, w - .15, .037, .027, 0, .155, z);
    }

    function engrenagem(pai, x, y, z, r, dentes, cor = C.cobre) {
      const q = grupo(pai, x, y, z);
      anel(q, cor, r * .82, r * .14, 0, 0, 0);
      cil(q, C.metal, r * .28, .15, 0, 0, 0, 'z', 12);
      for (let j = 0; j < dentes; j++) {
        const a = tau * j / dentes;
        const m = caixa(q, cor, r * .26, r * .31, .135, -Math.sin(a) * r, Math.cos(a) * r, 0, aco, .014);
        m.rotation.z = a;
      }
      for (let j = 0; j < 4; j++) {
        const a = tau * j / 4;
        barra(q, cor, r * .27, .105, [0, 0, 0], [Math.cos(a) * r * .80, Math.sin(a) * r * .80, 0]);
      }
      pino(q, 0, 0, .09);
      return q;
    }

    function medidor(x, y, z, r = .24) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, C.petroleo, r + .039, .113, 0, 0, 0, 'z');
      cil(q, C.creme, r, .028, 0, 0, .06, 'z', 22);
      anel(q, C.amarelo, r, .021, 0, 0, .079);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * .62;
        const m = caixa(q, i > 4 ? C.sinal : C.petroleo, .017, .05, .018,
          -Math.sin(a) * r * .79, Math.cos(a) * r * .79, .083);
        m.rotation.z = a;
      }
      const ponteiro = grupo(q, 0, 0, .112);
      caixa(ponteiro, C.brasa, .025, r * .80, .021, 0, r * .29, 0);
      pino(ponteiro, 0, 0, .011, 'z', .032);
      return v => { ponteiro.rotation.z = misturar(1.85, -1.85, limitar(v)); };
    }

    function mancal(pai, x, y, z, r) {
      caixa(pai, C.salvia, r * 2.4, r * 1.7, .21, x, y, z);
      cil(pai, C.petroleo, r, .28, x, y, z);
      anel(pai, C.amarelo, r * .8, .027, x, y, z + .15);
      for (const lado of [-1, 1]) pino(pai, x + lado * r, y - r * .48, z + .135);
    }

    function esteira(pai, x1, x2, y, z, d, n, inclinacao = 0) {
      const q = grupo(pai, x1, y, z);
      q.rotation.z = inclinacao;
      const l = x2 - x1, r = .112;
      const roletes = [0, l].map(x => grupo(q, x, 0, 0));
      for (const rolete of roletes) {
        cil(rolete, C.escuro, r, d, 0, 0, 0);
        caixa(rolete, C.metal, .19, .032, .035, 0, 0, d / 2 + .018);
        pino(rolete, 0, 0, d / 2 + .033);
      }
      for (const lado of [-1, 1]) {
        caixa(q, C.petroleo, l, .086, .073, l / 2, -.032, lado * d * .51);
      }
      caixa(q, C.escuro, l, .042, d * .91, l / 2, .062, 0);
      const taliscas = Array.from({ length: n }, () => caixa(q, C.metal, .052, .031, d * .94, 0, .108, 0));
      return ritmo => {
        roletes.forEach(m => { m.rotation.z = -ritmo * l / r; });
        taliscas.forEach((m, i) => { m.position.x = l * volta(i / n + ritmo); });
      };
    }

    function meiaCamara(pai, cor, r, comprimento, x, y, z) {
      const geo = new T.CylinderGeometry(r, r, comprimento, 26, 1, true, Math.PI, Math.PI);
      geo.rotateY(-Math.PI / 2).rotateZ(-Math.PI / 2);
      return malha(pai, geo, cor, x, y, z, { ...aco, side: T.DoubleSide });
    }

    function roda(pai, x, y, z, r, d) {
      const q = grupo(pai, x, y, z);
      cil(q, C.escuro, r * .93, d, 0, 0, 0, 'z', 24);
      for (const lado of [-1, 1]) {
        anel(q, C.escuro, r * .78, r * .18, 0, 0, lado * d * .32);
        cil(q, C.amarelo, r * .55, .075, 0, 0, lado * (d / 2 + .006), 'z');
        cil(q, C.metal, r * .29, .10, 0, 0, lado * (d / 2 + .045), 'z');
      }
      for (let i = 0; i < 12; i++) {
        const a = tau * i / 12;
        const m = caixa(q, C.petroleo, r * .34, r * .15, d * .97, -Math.sin(a) * r * .93, Math.cos(a) * r * .93, 0);
        m.rotation.z = a;
      }
      for (let i = 0; i < 5; i++) {
        const a = tau * i / 5;
        pino(q, Math.cos(a) * r * .19, Math.sin(a) * r * .19, d / 2 + .096, 'z', .029);
      }
      return q;
    }

    base(5.04,2.44);
    caixa(p.carcaca,C.petroleo,3.50,2.77,.145,-.67,1.65,-.82);
    for (const x of [-1.89,-1.13,-.37,.39]) {
      caixa(p.carcaca,C.salvia,.094,2.48,.063,x,1.59,-.915);
      for (const y of [.49,2.72]) pino(p.carcaca,x,y,-.968);
    }
    for (const y of [.43,2.78]) caixa(p.carcaca,C.salvia,3.31,.106,.083,-.67,y,-.93);
    for (const x of [-2.32,.99]) {
      caixa(p.carcaca,C.salvia,.17,2.74,1.38,x,1.66,-.27);
      caixa(p.carcaca,C.amarelo,.064,2.70,.066,x,1.65,.42);
      for (const y of [.53,1.29,2.29,2.86]) pino(p.carcaca,x,y,.46);
    }
    caixa(p.carcaca,C.salvia,3.47,.16,1.40,-.66,2.86,-.26);
    caixa(p.carcaca,C.amarelo,3.49,.051,.059,-.66,2.94,.46);
    caixa(p.reservatorio,C.vidro,1.57,.47,.79,-1.18,3.10,-.17,vidro);
    caixa(p.reservatorio,C.creme,1.40,.19,.65,-1.18,3.00,-.16);
    caixa(p.reservatorio,C.salvia,1.62,.092,.82,-1.18,3.38,-.17);
    caixa(p.reservatorio,C.petroleo,.43,.077,.16,-1.18,3.46,-.16);
    tubo(p.reservatorio,C.creme,.086,[[-1.13,2.92,.18],[-1.13,2.64,.27],[-1.37,2.28,.16]]);
    const y=1.91,z=.20;
    meiaCamara(p.congelador,C.azul,.574,2.69,-.61,y,z);
    for (const x of [-1.96,.75]) {
      const curva=Array.from({length:14},(_,i)=>{
        const a=i*Math.PI/13;
        return [x,y+.578*Math.cos(a),z-.578*Math.sin(a)];
      });
      tubo(p.congelador,C.amarelo,.043,curva);
    }
    for (const dy of [-.58,.58]) caixa(p.congelador,C.amarelo,2.72,.074,.102,-.61,y+dy,z);
    for (let i=0;i<9;i++) {
      const x=-1.84+i*.31;
      caixa(p.congelador,C.metal,.063,.176,.19,x,1.32,-.02);
    }
    const raspador=grupo(p.raspador,-.63,y,z+.08);
    cil(raspador,C.metal,.093,2.57,0,0,0,'x');
    for (let i=0;i<2;i++) {
      const espiral=Array.from({length:33},(_,j)=>{
        const f=j/32,a=f*tau*1.55+i*Math.PI;
        return [-1.23+f*2.48,.38*Math.cos(a),.38*Math.sin(a)];
      });
      tubo(raspador,C.creme,.067,espiral,aco,44);
      for (let j=0;j<5;j++) haste(raspador,C.metal,.036,[-1.23+j*.62,0,0],espiral[j*8]);
    }
    cil(p.compressor,C.petroleo,.316,.82,-1.66,.76,.20,'x',20);
    for (let i=0;i<8;i++) anel(p.compressor,C.salvia,.312,.032,-2.02+i*.103,.76,.20,'x');
    tubo(p.compressor,C.cobre,.048,[[-2.06,.83,.28],[-2.15,1.17,.39],[-2.03,1.45,.51],[-1.64,1.34,.57],[-1.35,1.42,.54]]);
    const rota=[[-.01,2.67,.58],[.32,2.54,.56],[.26,2.14,.56],[-.37,2.03,.63],[-.70,1.96,.61]];
    tubo(p.entrada_ar,C.salvia,.067,rota.slice(0,3));
    for (const x of [-.06,.03,.12]) anel(p.entrada_ar,C.amarelo,.088,.019,x,2.67,.56,'x');
    const ar=pontos(p.ar,C.azul,.037,12,rota);
    caixa(p.bico,C.petroleo,.51,.49,.65,1.24,1.96,.24);
    cil(p.bico,C.metal,.173,.23,1.55,1.74,.36,'y');
    cil(p.bico,C.cobre,.112,.16,1.55,1.56,.36,'y',14,aco,.087);
    const alavanca=grupo(p.bico,1.33,2.14,.57);
    haste(alavanca,C.metal,.055,[0,0,0],[.49,.27,0]);
    elipse(alavanca,C.salvia,.52,.29,0,.12,.094,.10);
    pino(alavanca,0,0,.079,'z',.064);
    cil(p.porcao,C.salvia,.30,.41,1.55,.50,.36,'y',24,aco,.248);
    anel(p.porcao,C.creme,.293,.034,1.55,.71,.36,'y');
    const xSorvete = 1.55, zSorvete = .36, segmentos = 18;
    function pontoSorvete(f) {
      const a=f*tau*2.72, r=.190*(1-f);
      return [xSorvete+r*Math.sin(a),.731+f*.66,zSorvete+r*Math.cos(a)];
    }
    const creme=Array.from({length:segmentos},(_,i)=>{
      const f=i/segmentos;
      const forma=Array.from({length:5},(_,j)=>pontoSorvete(f+j/(segmentos*4)));
      return tubo(p.porcao,C.claro,.113-.063*f,forma,{},6);
    });
    const filete=haste(p.porcao,C.claro,.044,[xSorvete,1.49,zSorvete],pontoSorvete(0),10,{});
    const ler=medidor(.17,.73,.71,.263);

    // Reaplica a pose de repouso também aos objetos ocultos.
    const repouso = [];
    g.traverse(objeto => {
      if (objeto !== g) repouso.push([objeto, objeto.position.clone(), objeto.quaternion.clone(), objeto.scale.clone(), objeto.visible]);
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [objeto, pos, rot, dim, visivel] of repouso) {
        objeto.position.copy(pos);
        objeto.quaternion.copy(rot);
        objeto.scale.copy(dim);
        objeto.visible = visivel;
      }
      raspador.rotation.x=-e.giro*.92;
      alavanca.rotation.z=-e.libera*.76;
      ar(e.tempo*.82,e.operando&&e.tempo>.06);
      creme.forEach((m,i)=>{ m.visible=i/segmentos<e.porcao; });
      eixoEntre(filete,[xSorvete,1.49,zSorvete],pontoSorvete(e.porcao));
      filete.visible=e.libera>.30 && e.porcao<.98;
      ler(e.operando?.18+.69*e.libera:.04);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const alvo = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return alvo ? new T.Box3().setFromObject(alvo).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03146MaquinaSorveteV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03146MaquinaSorveteV1"]=a;})();
;(function(){if(typeof K["MPM03146MaquinaSorveteV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03146MaquinaSorveteV1",true);
