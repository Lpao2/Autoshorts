;(function(){if(Object.hasOwn(K,"MPM03142EstacaoTratamentoAguaV1")||Object.hasOwn(window,"MPM03142EstacaoTratamentoAguaV1"))throw Error("Expanded namespace occupied: "+"MPM03142EstacaoTratamentoAguaV1");})();
/* Acervo 3D: MPM03142EstacaoTratamentoAguaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    if (root.MPM03142EstacaoTratamentoAguaV1 && root.MPM03142EstacaoTratamentoAguaV1 !== api) throw Error('namespace ocupado');
    root.MPM03142EstacaoTratamentoAguaV1 = api;
  }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "entrada", "floculador", "decantador", "filtro", "cloracao", "indicador", "agua", "fluxo"]);
  const portas = Object.freeze(["entrada", "cloracao"]);
  const pois = Object.freeze(["centro", "base", "entrada", "floculador", "decantador", "filtro", "cloracao", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'agitador_parado']);
  const C = Object.freeze({
    petroleo: 0x394f4d, escuro: 0x2f3d3b, salvia: 0x68968a, creme: 0xd9e5d8,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, brasa: 0xc47943,
    azul: 0x64add1, agua: 0x75b9e1, sinal: 0xc8553d, vidro: 0xb7d3ca,
    terra: 0x786451, argila: 0xa77a5b, areia: 0xcfad87,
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
    const fase = volta(tempo / 5.4 + .16);
    const giro = tau * tempo;
    const pulso = operando ? .5-.5*Math.cos(giro*1.6) : 0;
    return { operando, falha, tempo, giro, fase, pulso };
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
    g.name = nome || 'MPM03142EstacaoTratamentoAguaV1';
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

    base(5.65,2.44);
    const xs=[-2.01,-.64,.69,1.93], ws=[1.19,1.48,1.20,1.25], ys=[1.85,1.71,1.91,1.65];
    const tanques=[p.floculador,p.decantador,p.filtro,p.cloracao];
    for (let i=0;i<4;i++) {
      const x=xs[i], w=ws[i], y=ys[i], q=tanques[i];
      caixa(q,C.salvia,w,.15,1.87,x,.37,0);
      caixa(q,C.petroleo,w,y-.43,.101,x,(y+.39)/2,-.91);
      for (const l of [-1,1]) {
        caixa(q,C.salvia,.105,y-.40,1.79,x+l*(w*.5-.045),(y+.39)/2,-.008);
        caixa(q,C.amarelo,.054,y-.43,.055,x+l*(w*.5-.043),(y+.41)/2,.90);
        caixa(q,C.metal,.13,.045,1.78,x+l*(w*.5-.052),y,.00);
      }
      caixa(q,C.amarelo,w,.038,.061,x,.46,.905);
      caixa(p.agua,i===0 ? C.vidro : C.agua,w-.21,.026,1.65,x,[1.32,1.23,1.44,1.12][i],-.05,vidro);
    }
    const caminhoEntrada=[[-2.74,2.33,-.49],[-2.36,2.33,-.49],[-2.24,2.23,-.49],[-2.24,1.55,-.47]];
    tubo(p.entrada,C.salvia,.109,caminhoEntrada);
    anel(p.entrada,C.amarelo,.112,.028,-2.72,2.33,-.49,'x');
    anel(p.entrada,C.metal,.109,.031,-2.24,1.57,-.47,'y');
    const bruto=pontos(p.agua,C.azul,.046,7,[[-2.24,1.57,-.46],[-2.30,1.35,-.13],[-2.01,1.20,.40],[-1.42,1.22,.58]]);
    barra(p.floculador,C.amarelo,.116,.14,[-2.50,2.29,-.35],[-1.51,2.29,-.35]);
    cil(p.floculador,C.petroleo,.186,.34,-2.02,2.43,-.31,'y');
    for (let i=0;i<6;i++) anel(p.floculador,C.metal,.173,.018,-2.02,2.33+i*.041,-.31,'y',15);
    const pa=grupo(p.floculador,-2.02,1.54,-.20);
    cil(pa,C.metal,.056,1.39,0,0,0,'y');
    for (let j=0;j<4;j++) {
      const h=grupo(pa);
      h.rotation.y=tau*j/4;
      caixa(h,C.cobre,.44,.173,.085,.24,-.43,0);
      caixa(h,C.metal,.26,.097,.085,.17,-.10,0);
    }
    const flocos = Array.from({length:14},(_,i) => elipse(p.fluxo,i%2 ? C.argila : C.areia,0,0,0,.066,.066,.066,{},8));
    caixa(p.decantador,C.cobre,1.09,.075,1.62,-.65,1.32,-.16);
    for (let i=0;i<9;i++) caixa(p.decantador,C.amarelo,.073,.09,.089,-1.22+i*.14,1.37,.645);
    const raspador=grupo(p.decantador,-.65,.55,-.03);
    barra(raspador,C.metal,.083,.082,[-.49,0,0],[.49,0,0]);
    for (const x of [-.40,-.14,.14,.40]) caixa(raspador,C.cobre,.09,.16,.16,x,-.02,.09);
    for (let i=0;i<11;i++) elipse(p.decantador,C.terra,-1.21+i*.105,.47,-.42+i%3*.49,.094,.081,.18);
    for (let i=0;i<4;i++) {
      const cor=[C.metal,C.terra,C.areia,C.creme][i];
      caixa(p.filtro,cor,.96,.134,1.46,.70,.51+i*.152,-.10);
      for (let j=0;j<7;j++) elipse(p.filtro,cor,.27+j*.138,.52+i*.152,.655,.062,.055,.068);
    }
    for (const z of [-.42,.16,.55]) caixa(p.cloracao,C.metal,.71,.57,.058,1.94+(z===.16?.17:-.14),.82,z);
    cil(p.cloracao,C.vidro,.205,.55,2.16,2.52,-.35,'y',18,vidro);
    for (const y of [2.22,2.80]) cil(p.cloracao,C.salvia,.219,.079,2.16,y,-.35,'y');
    const dose = cil(p.cloracao,C.cobre,.093,.23,2.16,2.17,-.35,'y');
    const tuboDose=[[2.16,2.14,-.35],[2.13,2.06,.13],[2.02,1.66,.35],[2.02,1.27,.35]];
    tubo(p.cloracao,C.metal,.043,tuboDose);
    const dosagem=pontos(p.fluxo,C.amarelo,.034,6,tuboDose);
    const claro=pontos(p.agua,C.agua,.048,14,[[-1.28,1.26,.52],[-.70,1.13,.58],[.10,1.26,.48],[.66,1.38,.45],[.73,.65,.36],[1.28,.61,.48],[1.88,1.09,.51],[2.66,1.02,.45]]);
    tubo(p.cloracao,C.salvia,.094,[[2.41,1.06,.36],[2.63,1.06,.37],[2.72,.84,.37]]);
    barra(p.indicador,C.petroleo,.087,.083,[-1.35,1.74,.76],[-.81,2.13,.66]);
    const ler=medidor(-.70,2.20,.66,.26);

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
      pa.rotation.y=e.giro*.36;
      raspador.rotation.y=e.giro*.14;
      dose.position.y-=.11*e.pulso;
      flocos.forEach((m,i) => {
        const f=volta(e.tempo*.43+i/14);
        const x=-2.24+2.0*f;
        m.position.set(x,1.29-.83*suave((f-.41)/.57),.25+.34*Math.sin(i*3.1+f*4.3));
        m.scale.setScalar(.034+.075*f);
        m.visible=e.operando;
      });
      bruto(e.tempo*.65,e.operando);
      claro(e.tempo*.54,e.operando);
      dosagem(e.tempo*.84,e.operando);
      ler(e.operando?.66+.19*Math.sin(e.giro*.50):.04);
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
;(function(){const a=window["MPM03142EstacaoTratamentoAguaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03142EstacaoTratamentoAguaV1"]=a;})();
;(function(){if(typeof K["MPM03142EstacaoTratamentoAguaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03142EstacaoTratamentoAguaV1",true);
