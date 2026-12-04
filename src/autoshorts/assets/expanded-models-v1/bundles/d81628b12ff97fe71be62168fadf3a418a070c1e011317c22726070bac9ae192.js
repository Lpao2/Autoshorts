;(function(){if(Object.hasOwn(K,"MPM03097EstacaoMeteorologicaSensoresV1")||Object.hasOwn(window,"MPM03097EstacaoMeteorologicaSensoresV1"))throw Error("Expanded namespace occupied: "+"MPM03097EstacaoMeteorologicaSensoresV1");})();
/* Acervo 3D: MPM03097EstacaoMeteorologicaSensoresV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03097EstacaoMeteorologicaSensoresV1 && root.MPM03097EstacaoMeteorologicaSensoresV1 !== api) throw Error('namespace ocupado'); root.MPM03097EstacaoMeteorologicaSensoresV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "solo", "mastro", "anemometro", "biruta", "pluviometro", "bascula", "sensores_solo", "indicador", "agua"]);
  const portas = Object.freeze(["pluviometro", "sensores_solo"]);
  const pois = Object.freeze(["centro", "base", "solo", "mastro", "anemometro", "biruta", "pluviometro", "bascula", "sensores_solo", "indicador"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'coletor_entupido']);
  const TAU = 2 * Math.PI;
  const limite = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const volta = n => n - Math.floor(n);
  function suave(n, a, b) {
    const u = limite((n - a) / (b - a));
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
    const fase = volta(tempo / 6.0);
    const chuva = ativo ? suave(fase, 0, .14) - suave(fase, .70, .92) : 0;
    const umidade = [.06, .20, .40].map(atraso => ativo ?
      .12 + .70 * (suave(fase, atraso, atraso + .33) - suave(fase, .82 + atraso * .12, 1)) : .12);
    const bascula = chuva > .10 && !falhou ? .33 * (2 * suave(volta(tempo * 1.09), .38, .59) - 1) : 0;
    return { ativo, falhou, tempo, chuva, umidade, bascula };
  }

  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea,
    vermelho: 0xc8553d, vidro: 0xb7d3ca, borracha: 0x455451,
  });

  function bloco(T, w, h, d, r = .035) {
    r = Math.min(r, w * .28, h * .28, d * .28);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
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
    g.name = nome || 'MPM03097EstacaoMeteorologicaSensoresV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, x = 0, y = 0, z = 0) {
      const q = new T.Group();
      q.position.set(x, y, z);
      pai.add(q);
      return q;
    }

    const p = Object.fromEntries(partes.map(id => {
      const q = grupo(g);
      q.name = id;
      return [id, q];
    }));
    const materiais = new Map(), geometrias = new Set();

    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .7, metalness: .09, ...op }));
      }
      const m = new T.Mesh(geo, materiais.get(chave));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }

    const aco = { roughness: .47, metalness: .26 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    const luz = (cor, intensidade = .7) => ({ emissive: cor, emissiveIntensity: intensidade });
    const vetor = ponto => new T.Vector3(...ponto);

    function caixa(pai, cor, w, h, d, x, y, z, op, raio) {
      return malha(pai, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function haste(m, a, b) {
      const inicio = vetor(a), delta = vetor(b).sub(inicio);
      m.position.copy(inicio).addScaledVector(delta, .5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize());
      m.scale.y = delta.length();
      return m;
    }
    function cilindro(pai, cor, r, h, x, y, z, eixo = 'y', n = 24, op = aco, baixo = r) {
      const m = malha(pai, new T.CylinderGeometry(r, baixo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function barra(pai, cor, raio, a, b, n = 12, op = aco) {
      return haste(cilindro(pai, cor, raio, 1, 0, 0, 0, 'y', n, op), a, b);
    }
    function anel(pai, cor, r, fio, x, y, z, eixo = 'z', n = 28, op = aco) {
      const m = malha(pai, new T.TorusGeometry(r, fio, 5, n), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function elipse(pai, cor, x, y, z, rx, ry, rz, op) {
      const m = malha(pai, new T.SphereGeometry(1, 12, 8), cor, x, y, z, op);
      m.scale.set(rx, ry, rz);
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(vetor), false, 'centripetal');
    }
    function tubo(pai, cor, raio, caminho, op = aco, segmentos = 24) {
      return malha(pai, new T.TubeGeometry(caminho, segmentos, raio, 6, false), cor, 0, 0, 0, op);
    }
    function casca(pai, cor, x, y, z, perfil, op = aco) {
      // O torno ocupa a meia circunferência de trás. O contorno amarelo marca as duas faces do corte.
      const forma = perfil.map(([r, h]) => new T.Vector2(r, h));
      malha(pai, new T.LatheGeometry(forma, 24, Math.PI / 2, Math.PI), cor, x, y, z, { ...op, side: T.DoubleSide });
      for (const lado of [-1, 1]) {
        for (let i = 1; i < perfil.length; i++) {
          const [r0, h0] = perfil[i - 1], [r1, h1] = perfil[i];
          barra(pai, C.amarelo, .027, [x + lado * r0, y + h0, z], [x + lado * r1, y + h1, z], 8);
        }
      }
    }
    function base(w, d) {
      for (const x of [-w * .36, w * .36]) {
        caixa(p.base, C.petroleo, .48, .16, d * .94, x, .08, 0);
        for (const z of [-d * .38, d * .38]) cilindro(p.base, C.metal, .07, .05, x, .18, z, 'y', 6);
      }
      caixa(p.base, C.petroleo, w, .17, d, 0, .24, 0);
      caixa(p.base, C.salvia, w * .94, .043, d * .92, 0, .337, 0);
      for (const x of [-w * .38, w * .38]) {
        caixa(p.base, C.metal, w * .14, .048, .035, x, .23, d / 2);
      }
    }
    function particulas(pai, cor, n, r, caminho) {
      const geo = new T.SphereGeometry(r, 7, 5);
      const pontos = Array.from({ length: n }, () => malha(pai, geo, cor, 0, 0, 0, luz(cor)));
      return (fase, visivel, tamanho = 1, reverso = false) => {
        pontos.forEach((m, i) => {
          const u = volta(fase + i / n);
          caminho.getPointAt(reverso ? 1 - u : u, m.position);
          m.rotation.set(0, 0, 0);
          m.scale.setScalar(tamanho);
          m.visible = visivel;
        });
      };
    }

    base(4.92, 2.08);
    const coresSolo = [0x977556, 0xb39572, 0x8c6c56, 0x758b60];
    for (let i = 0; i < 4; i++) {
      const y = .47 + .278 * i;
      caixa(p.solo, coresSolo[i], 2.54 - .060 * i, .278, 1.42, -1.04, y, -.04);
      caixa(p.solo, i === 3 ? C.amarelo : 0xb49a72, 2.50 - .064 * i, .035, .057, -1.04, y + .12, .676);
      for (let j = 0; j < 11; j++) {
        const x = -2.20 + j * .222, escala = .035 + .008 * ((j * 3 + i) % 6);
        elipse(p.solo, coresSolo[(i + 1) % 4], x, y - .076 + ((j * 7 + i) % 9) * .02,
          .672, escala, escala * .60, .033);
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = -2.22 + .172 * i;
      elipse(p.solo, i % 2 ? 0x869d67 : 0x758f62, x, 1.443, -.13 + (i % 3) * .23, .074, .10, .060).rotation.z = -.36;
    }

    const poste = -.11;
    cilindro(p.mastro, C.petroleo, .077, 2.94, poste, 1.82, -.46);
    cilindro(p.mastro, C.metal, .19, .108, poste, .41, -.46, 'y', 8);
    barra(p.mastro, C.metal, .064, [-1.04, 2.84, -.46], [1.44, 2.84, -.46]);
    for (const y of [1.50, 2.25, 2.86]) cilindro(p.mastro, C.cobre, .100, .089, poste, y, -.46, 'y', 10);

    const anemo = grupo(p.anemometro, -.88, 3.31, -.42);
    barra(p.anemometro, C.petroleo, .059, [-.88, 2.84, -.42], [-.88, 3.29, -.42]);
    cilindro(anemo, C.cobre, .129, .172, 0, 0, 0, 'y', 14);
    const concha = new T.SphereGeometry(.171, 14, 9, 0, TAU, 0, Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const q = grupo(anemo);
      q.rotation.y = i * TAU / 3;
      barra(q, C.metal, .040, [0, 0, 0], [.47, 0, 0]);
      malha(q, concha, C.salvia, .48, 0, 0, { ...aco, side: T.DoubleSide }).rotation.x = Math.PI / 2;
      anel(q, C.amarelo, .169, .022, .48, 0, 0, 'z', 16);
    }
    const leme = grupo(p.biruta, .2, 2.78, -.05);
    cilindro(p.biruta, C.metal, .059, .34, .20, 2.63, -.05);
    barra(leme, C.cobre, .032, [-.42, 0, 0], [.41, 0, 0], 8);
    caixa(leme, C.salvia, .243, .246, .070, .29, .07, 0).rotation.z = -.29;
    elipse(leme, C.amarelo, -.37, 0, 0, .09, .049, .045);

    const xChuva = 1.43, zChuva = .05;
    casca(p.pluviometro, C.vidro, xChuva, 1.22, zChuva, [[.34, 0], [.40, .10], [.40, 1.67], [.46, 1.71]], vidro);
    casca(p.pluviometro, C.salvia, xChuva, 2.50, zChuva, [[.057, 0], [.19, .13], [.37, .39], [.41, .416]]);
    anel(p.pluviometro, C.petroleo, .421, .051, xChuva, 2.97, zChuva, 'y', 26);
    caixa(p.pluviometro, C.petroleo, .59, .74, .65, xChuva, .79, -.13);
    const colher = grupo(p.bascula, xChuva, 1.98, .22);
    cilindro(p.bascula, C.cobre, .073, .37, xChuva, 1.98, .16, 'z', 14);
    for (const lado of [-1, 1]) {
      const q = grupo(colher, .18 * lado, .04, 0);
      caixa(q, C.azul, .31, .068, .37, 0, 0, 0);
      for (const x of [-.15, .15]) caixa(q, C.metal, .035, .147, .37, x, .067, 0);
      caixa(q, C.petroleo, .31, .096, .035, 0, .04, -.17);
    }
    const xTela = .51;
    caixa(p.indicador, C.petroleo, .62, .72, .174, xTela, 1.70, .64);
    caixa(p.indicador, C.metal, .54, .637, .039, xTela, 1.70, .738);
    const barras = [];
    for (let i = 0; i < 3; i++) {
      const y = 1.47 + .215 * i;
      caixa(p.indicador, C.escuro, .418, .128, .037, xTela, y, .77);
      barras.push(caixa(p.indicador, C.agua, .365, .078, .041, xTela, y, .796, luz(C.azul)));
      const x = -1.77 + .51 * i, fundo = 1.17 - .259 * i;
      tubo(p.sensores_solo, C.petroleo, .033, curva([[.29, y, .67], [.04, y - .20, .68], [x + .23, 1.44, .71],
        [x, 1.41, .74], [x, fundo, .75]]));
      caixa(p.sensores_solo, C.cobre, .117, .224, .074, x, fundo, .75);
      for (const dx of [-.036, .036]) barra(p.sensores_solo, C.metal, .017, [x + dx, fundo - .08, .75], [x + dx, fundo - .26, .75]);
    }

    const chuva = [];
    for (const [dx, dz] of [[-.26, .05], [.01, .27], [.22, -.10]]) {
      chuva.push(particulas(p.agua, C.agua, 7, .042,
        curva([[xChuva + dx - .20, 3.63, zChuva + dz], [xChuva + dx, 2.99, zChuva + dz], [xChuva, 2.51, zChuva + .06]])));
    }
    const infiltracao = [-1.76, -1.25, -.74].map((x, i) => particulas(p.agua, C.agua, 5, .032,
      curva([[x - .14, 1.55, .68], [x - .10, 1.24, .70], [x + .05, 1.05, .725], [x, .74 - .04 * i, .735]])));

    // Repõe também as poses dos elementos ocultos antes de avaliar o quadro pedido.
    const repouso = [];
    g.traverse(m => {
      if (m.isMesh) repouso.push([m, m.position.clone(), m.quaternion.clone(), m.scale.clone(), m.visible]);
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, rot, scale, visivel] of repouso) {
        m.position.copy(pos);
        m.quaternion.copy(rot);
        m.scale.copy(scale);
        m.visible = visivel;
      }
      anemo.rotation.y = e.ativo ? e.tempo * 4.6 - .37 * Math.cos(e.tempo * 2.1) : 0;
      leme.rotation.y = e.ativo ? .52 * Math.sin(e.tempo * 1.18) : 0;
      colher.rotation.z = e.bascula;
      barras.forEach((m, i) => {
        const valor = e.umidade[2 - i];
        m.scale.x = valor;
        m.position.x = xTela - .18 + valor * .18;
      });
      chuva.forEach((reproduzir, i) => reproduzir(e.tempo * 1.5 + i * .19, e.chuva > .10, .65 + .4 * e.chuva));
      infiltracao.forEach((reproduzir, i) => reproduzir(e.tempo * .81 + i * .11, e.umidade[i] > .30, .62 + e.umidade[i] * .45));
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
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }

  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03097EstacaoMeteorologicaSensoresV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03097EstacaoMeteorologicaSensoresV1"]=a;})();
;(function(){if(typeof K["MPM03097EstacaoMeteorologicaSensoresV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03097EstacaoMeteorologicaSensoresV1",true);
