;(function(){if(Object.hasOwn(K,"MPM03002AsaV1")||Object.hasOwn(window,"MPM03002AsaV1"))throw Error("Expanded namespace occupied: "+"MPM03002AsaV1");})();
/* Acervo 3D: MPM03002AsaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03002AsaV1 && root.MPM03002AsaV1 !== api) throw Error('namespace ocupado'); root.MPM03002AsaV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'revestimento', 'nervuras', 'longarina', 'slat', 'flap', 'aileron', 'ar_superior', 'ar_inferior', 'indicador']);
  const defaults = Object.freeze({ incidencia: .35, comando: .65, ligado: true, duracao: 120, falha: 'nenhuma' });
  const falhas = Object.freeze(['nenhuma', 'estol']);
  const limite = (x, min, max) => Math.max(min, Math.min(max, x));
  const numero = (x, padrao, min, max) => limite(Number.isFinite(x) ? x : padrao, min, max);
  const fase = x => ((x % 1) + 1) % 1;
  function normalizar(c = {}) {
    return { ligado: c.ligado ?? defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : 'nenhuma',
      incidencia: numero(c.incidencia, .35, 0, 1), comando: numero(c.comando, .65, 0, 1) };
  }
  function calcularEstado(tipo, t, controles) {
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const o = normalizar(controles);
    const faseDemo = .5 - .5 * Math.cos(t * 1.35);
    const estol = o.ligado && o.falha === 'estol';
    const ajuste = o.ligado ? o.comando * faseDemo : 0;
    const angulo = o.ligado ? -.16 * o.incidencia - (estol ? .21 : 0) : 0;
    return { ajuste, angulo, estol, velocidade: o.ligado ? .25 : 0,
      sustentacao: o.ligado ? limite((.38 + .36 * o.incidencia + .35 * ajuste) * (estol ? .37 : 1), 0, 1) : 0 };
  }

  // Perfil NACA 2415 (arqueamento 2%, máximo a 40% da corda, espessura 15%): devolve [corda, y] em unidades
  // de corda. A asa fica com a envergadura em x, a corda em z (bordo de ataque para -z) e o eixo em y.
  const M = .02, PM = .4, ESP = .15;
  const media = u => u < PM ? M / (PM * PM) * (2 * PM * u - u * u) : M / ((1 - PM) ** 2) * ((1 - 2 * PM) + 2 * PM * u - u * u);
  const meia = u => 5 * ESP * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1036 * u ** 4);
  function contorno(u0, u1, n = 26) {
    const cos = k => u0 + (u1 - u0) * (.5 - .5 * Math.cos(Math.PI * k / n));
    const cima = [], baixo = [];
    for (let k = 0; k <= n; k++) { const u = cos(k); cima.push([u, media(u) + meia(u)]); baixo.push([u, media(u) - meia(u)]); }
    return [...cima.reverse(), ...baixo.slice(1)];                 // de u1 por cima até o bordo e volta por baixo
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03002AsaV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = Object.create(null);
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = new Map(), geos = new Set();
    const mat = (cor, opcoes = {}) => {
      const chave = JSON.stringify([cor, opcoes]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .5, metalness: .12, ...opcoes }));
      return mats.get(chave);
    };
    const mesh = (pai, geo, cor, opcoes) => {
      geos.add(geo);
      const m = new T.Mesh(geo, mat(cor, opcoes));
      m.castShadow = !m.material.transparent; m.receiveShadow = true;
      pai.add(m); return m;
    };
    const caixa = (pai, cor, w, h, d, x, y, z, o) => { const m = mesh(pai, new T.BoxGeometry(w, h, d), cor, o); m.position.set(x, y, z); return m; };
    const cilindro = (pai, cor, r, h, x, y, z, o, seg = 24) => { const m = mesh(pai, new T.CylinderGeometry(r, r, h, seg), cor, o); m.position.set(x, y, z); return m; };
    const pivo = (pai, x, y, z) => { const q = new T.Group(); q.position.set(x, y, z); pai.add(q); return q; };

    const { base, revestimento, nervuras, longarina, slat, flap, aileron, ar_superior, ar_inferior, indicador } = grupos;
    const Y = 1.7, C = 2.6, LE = -1.05;               // altura do eixo, corda, z do bordo de ataque
    const Z = u => LE + u * C, YY = u => media(u) * C;
    // O corpo gira 90°: o perfil cortado fica de frente para a câmera e o ar passa da esquerda para a direita.
    const corpo = pivo(g, 0, 0, 0); corpo.rotation.y = Math.PI / 2;
    const asa = pivo(corpo, 0, Y, 0);
    corpo.add(base, indicador);
    asa.add(revestimento, nervuras, longarina, slat, flap, aileron, ar_superior, ar_inferior);

    // Trecho de perfil extrudado ao longo da envergadura (de x0 a x1), entre as frações de corda u0 e u1.
    function secao(pai, u0, u1, x0, x1, cor, o) {
      const forma = new T.Shape(contorno(u0, u1).map(([u, y]) => new T.Vector2(u * C, y * C)));
      const geo = new T.ExtrudeGeometry(forma, { depth: x1 - x0, bevelEnabled: false, curveSegments: 6 });
      geo.rotateY(-Math.PI / 2); geo.translate(x1, 0, LE);
      return mesh(pai, geo, cor, o);
    }
    // Contorno do perfil como linha (aro amarelo do corte) na posição x.
    function aro(pai, u0, u1, x, cor, r = .028) {
      const pts = contorno(u0, u1, 30).map(([u, y]) => new T.Vector3(x, y * C, LE + u * C));
      return mesh(pai, new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 90, r, 6, true), cor);
    }

    // Base de exposição: chapa, dois montantes e os mancais do eixo de incidência.
    caixa(base, 0x394f4d, 5.6, .16, 2.6, 0, .08, .15);
    for (let i = 0; i < 6; i++) caixa(base, 0x2f3d3b, .12, .03, .12, -2.4 + i * .96, .175, 1.25);
    // Pedestal central (deixa as pontas livres: o perfil cortado aparece inteiro de frente).
    caixa(base, 0x68968a, .5, Y - .45, .5, .4, (Y - .45) / 2 + .16, .1);
    caixa(base, 0x394f4d, .9, .2, .7, .4, Y - .3, .1);
    cilindro(base, 0x9badae, .12, 1.1, .4, Y - .12, .1).rotation.z = Math.PI / 2;

    // Asa: metade esquerda revestida; metade direita em esqueleto (nervuras e longarinas) com o revestimento
    // translúcido por cima e o aro amarelo no corte, para o perfil se ler na miniatura.
    const UF = .74, US = .13;                            // início do flap/aileron e fim do slat (frações de corda)
    secao(revestimento, US, UF, -.2, 2.5, 0xd9e5d8);
    secao(revestimento, US, UF, -2.5, -.2, 0xcfe6ef, { transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide });
    aro(revestimento, 0, 1, -2.5, 0xe3c07e, .034);
    aro(revestimento, US, UF, -.2, 0xe3c07e, .022);
    for (const x of [-.55, -1.05, -1.55, -2.05, -2.48]) secao(nervuras, US + .005, UF - .005, x - .03, x + .03, 0xb88052);
    for (const u of [.25, .62]) {                         // longarinas com a altura do perfil naquele ponto
      const h = 2 * meia(u) * C * .92;
      caixa(longarina, 0x9badae, 2.4, h, .07, -1.3, YY(u), Z(u));
      caixa(longarina, 0x394f4d, 2.4, .04, .16, -1.3, YY(u) + h / 2, Z(u));
      caixa(longarina, 0x394f4d, 2.4, .04, .16, -1.3, YY(u) - h / 2, Z(u));
    }

    // Comandos articulados: slat no bordo de ataque, flap (dentro) e aileron (fora) no bordo de fuga.
    const dobra = (pai, u, x) => { const q = pivo(pai, 0, YY(u), Z(u)); const pele = pivo(q, 0, -YY(u), -Z(u)); return [q, pele]; };
    const [slatPivo, slatPele] = dobra(slat, US, 0);
    secao(slatPele, 0, US, -2.5, 2.5, 0xe3c07e);
    const [flapPivo, flapPele] = dobra(flap, UF, 0);
    secao(flapPele, UF, 1, -.15, 2.5, 0xb88052);
    aro(flapPele, UF, 1, -.15, 0x394f4d, .018);
    const [ailPivo, ailPele] = dobra(aileron, UF, 0);
    secao(ailPele, UF, 1, -2.5, -.25, 0xe4a06a);
    aro(ailPele, UF, 1, -2.5, 0xe3c07e, .022);
    for (const x of [1.8, .6, -1.2, -2.1]) cilindro(x > 0 ? flap : aileron, 0x394f4d, .03, .2, x, YY(UF) - .02, Z(UF), {}, 10).rotation.z = Math.PI / 2;

    // Ar: por cima mais rápido e mais espaçado; por baixo mais lento e mais junto.
    const bola = new T.SphereGeometry(.045, 8, 6);
    const trilhas = [ar_superior, ar_inferior].map((pai, j) => Array.from({ length: j ? 50 : 36 }, (_, i) => ({
      m: mesh(pai, bola, j ? 0x8cc5e7 : 0x64add1, { emissive: 0x75b9e1, emissiveIntensity: .6 }),
      x: -2.2 + (i % 5) * 1.1, k: Math.floor(i / 5) / (j ? 10 : 7.2) + (i % 5) * .03,
    })));

    // Seta de sustentação que cresce com a força, e o medidor na base.
    const seta = pivo(indicador, 0, Y + .3, .05);
    const haste = cilindro(seta, 0xe3c07e, .07, 1, 0, .5, 0, { emissive: 0xe3c07e, emissiveIntensity: .45 }, 12);
    const ponta = mesh(seta, new T.ConeGeometry(.2, .36, 16), 0xe3c07e, { emissive: 0xe3c07e, emissiveIntensity: .45 });
    const medidor = pivo(indicador, -2.45, .42, 1.05); medidor.rotation.set(-.5, -Math.PI / 2, 0, 'YXZ');
    cilindro(medidor, 0x394f4d, .25, .1, 0, 0, 0).rotation.x = Math.PI / 2;
    cilindro(medidor, 0xd9e5d8, .21, .03, 0, 0, .06).rotation.x = Math.PI / 2;
    const agulha = pivo(medidor, 0, 0, .085);
    caixa(agulha, 0xc8553d, .025, .17, .02, 0, .08, 0);

    function atualizar(t, controles = {}) {
      const e = calcularEstado(tipo, t, controles);
      asa.rotation.x = -e.angulo;                                   // bordo de ataque sobe com a incidência
      slatPivo.position.set(0, YY(US) - .12 * e.ajuste, Z(US) - .2 * e.ajuste);
      slatPivo.rotation.x = -.35 * e.ajuste;
      flapPivo.rotation.x = .6 * e.ajuste;
      ailPivo.rotation.x = .3 * Math.sin(t * 2.3) * e.ajuste;
      const forca = e.sustentacao;
      haste.scale.y = .3 + 1.5 * forca; haste.position.y = haste.scale.y / 2; ponta.position.y = haste.scale.y + .18;
      agulha.rotation.z = 1.9 - forca * 3.6;
      trilhas.forEach((lista, j) => lista.forEach(({ m, x, k }, i) => {
        const v = e.velocidade * (j ? .9 : 1.7), u = (((k + t * v) % 1) + 1) % 1;
        const s = -.35 + u * 1.75;                                   // passa da frente da asa até depois dela
        const sc = Math.max(0, Math.min(1, s)), sobre = s > 0 && s < 1 ? 1 : .35;
        const yb = j ? YY(sc) - meia(sc) * C : YY(sc) + meia(sc) * C;
        let y = yb + (j ? -1 : 1) * (.14 + .22 * (1 - sobre));
        if (e.estol && !j && s > .3) y += .25 * Math.sin(t * 9 + i * 1.7) * (s - .3);
        m.position.set(x, y, LE + s * C);
      }));
      return e;
    }
    const pontos = Object.freeze({ centro: [0, Y, .25], slat: [0, Y, -1.05], flap: [1.2, Y, .85], aileron: [-1.4, Y, .85],
      longarina: [-1.3, Y, -.4], nervuras: [-1.3, Y + .1, .1], indicador: [0, Y + 1.2, .05] });
    const pois = Object.freeze(Object.keys(pontos));
    const portas = Object.freeze([]);
    function pontoInteresse(id) {
      const ponto = pontos[id];
      if (Array.isArray(ponto)) return corpo.localToWorld(new T.Vector3(...ponto));
      return grupos[id]?.getWorldPosition(new T.Vector3()) ?? null;
    }
    atualizar(0);
    return { g, grupo: g, partes: grupos, pois, portas, atualizar,
      componente: id => Object.hasOwn(grupos, id) ? grupos[id] : null,
      pontoInteresse, descartar() {
        for (const geo of geos) geo.dispose();
        for (const material of mats.values()) material.dispose();
      } };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03002AsaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03002AsaV1"]=a;})();
;(function(){if(typeof K["MPM03002AsaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03002AsaV1",true);
