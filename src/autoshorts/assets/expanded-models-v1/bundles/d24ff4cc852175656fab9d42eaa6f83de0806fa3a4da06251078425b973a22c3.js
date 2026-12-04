;(function(){if(Object.hasOwn(K,"MPM03071FibraOpticaV1")||Object.hasOwn(window,"MPM03071FibraOpticaV1"))throw Error("Expanded namespace occupied: "+"MPM03071FibraOpticaV1");})();
/* Acervo 3D: MPM03071FibraOpticaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03071FibraOpticaV1 && root.MPM03071FibraOpticaV1 !== api) throw Error('namespace ocupado'); root.MPM03071FibraOpticaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base","emissor","acoplamento","revestimento","casca","nucleo","receptor","indicador","fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["emissor","receptor"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'desacoplada']);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  const mistura = (a, b, f) => a + (b - a) * f;
  const { claro, salvia, petroleo, escuro, metal, cobre, dourado, laranja, brasa, azul, branco, vermelho } = {
    claro: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, dourado: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  };

  function normalizar(c = {}) {
    c = c || {};
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limite(c.duracao, 90, 3600) : defaults.duracao,
      comando: Number.isFinite(c.comando) ? limite(c.comando) : defaults.comando,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const tempo = ativo && Number.isFinite(t) ? Math.max(0, t) * c.comando : 0;
    const acoplada = c.falha === 'nenhuma';
    const onda = fase => Math.pow(.5 + .5 * Math.cos(TAU * fase), 2);
    return {
      ativo, tempo, acoplada,
      emissao: ativo ? onda(tempo * 1.15) : 0,
      recepcao: ativo && acoplada ? onda(tempo * 1.15 - .53) : 0,
    };
  }
  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), delta = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(limite(a.x, -w / 2 + b, w / 2 - b), limite(a.y, -h / 2 + b, h / 2 - b), limite(a.z, -d / 2 + b, d / 2 - b));
      delta.subVectors(a, q).normalize();
      a.copy(q).addScaledVector(delta, b);
      p.setXYZ(i, a.x, a.y, a.z);
      n.setXYZ(i, delta.x, delta.y, delta.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03071FibraOpticaV1';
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
    const mats = new Map(), geos = new Set();
    const aco = { roughness: .46, metalness: .27 };
    const vidro = { transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide };
    function malha(pai, geo, cor, x, y, z, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) {
        mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .73, metalness: .08, ...op }));
      }
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = !op.emissive;
      pai.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op, raio) {
      return malha(q, bloco(T, w, h, d, raio), cor, x, y, z, op);
    }
    function cil(q, cor, r, h, x, y, z, eixo = 'y', fundo = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', arco = TAU, op = aco, n = 28) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, n, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .039) {
      return cil(q, metal, r, .036, x, y, z, eixo, r, 6);
    }
    const V = a => new T.Vector3(...a);
    const vertical = new T.Vector3(0, 1, 0);
    function orientar(m, a, b, escala = false) {
      m.position.copy(a).lerp(b, .5);
      const v = b.clone().sub(a);
      if (escala) m.scale.y = v.length();
      m.quaternion.setFromUnitVectors(vertical, v.normalize());
    }
    function barra(q, cor, w, d, a, b, op) {
      const av = V(a), bv = V(b);
      const m = caixa(q, cor, w, av.distanceTo(bv), d, 0, 0, 0, op);
      orientar(m, av, bv);
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(V));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 6, false), cor, 0, 0, 0, op);
    }
    function torno(q, cor, perfil, x, y, z, eixo = 'y', op, arco = TAU, inicio = 0, n = 36) {
      const m = malha(q, new T.LatheGeometry(perfil.map(([r, h]) => new T.Vector2(r, h)), n, inicio, arco), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      return m;
    }
    function base(w, d, h = .19) {
      for (const z of [-d / 2 + .115, d / 2 - .115]) {
        caixa(p.base, petroleo, w, h, .23, 0, h / 2, z);
        caixa(p.base, salvia, w - .10, .037, .205, 0, h + .012, z);
        for (const x of [-w / 2 + .15, w / 2 - .15]) parafuso(p.base, x, h + .037, z, 'y');
      }
      for (const x of [-w / 2 + .24, w / 2 - .24]) caixa(p.base, petroleo, .23, h, d - .22, x, h / 2, 0);
    }
    function medidor(x, y, z, r = .22) {
      const q = grupo(p.indicador, x, y, z);
      cil(q, petroleo, r, .10, 0, 0, 0, 'z');
      cil(q, claro, r * .88, .029, 0, 0, .056, 'z');
      anel(q, dourado, r * .94, .012, 0, 0, .076);
      for (let i = 0; i < 7; i++) {
        const marca = grupo(q, 0, 0, .079);
        marca.rotation.z = 2.05 - i * 4.10 / 6;
        caixa(marca, i > 4 ? brasa : escuro, .014, r * .15, .012, 0, r * .72, 0);
      }
      const agulha = grupo(q, 0, 0, .096);
      caixa(agulha, vermelho, .018, r * .82, .018, 0, r * .30, 0);
      cil(q, metal, r * .13, .027, 0, 0, .111, 'z');
      return agulha;
    }
    const esfera = new T.SphereGeometry(1, 10, 8);
    function luz(cor, intensidade) {
      return { emissive: cor, emissiveIntensity: intensidade };
    }
    function pontos(q, quantidade, r, cor, op) {
      return Array.from({ length: quantidade }, () => {
        const m = malha(q, esfera, cor, 0, 0, 0, op);
        m.scale.setScalar(r);
        return m;
      });
    }
    function segmentos(q, quantidade, r, cor, op) {
      const unidade = new T.CylinderGeometry(r, r, 1, 8);
      return Array.from({ length: quantidade }, () => malha(q, unidade, cor, 0, 0, 0, op));
    }
    function raio(linhas, pulsos, nos, fase, ativo) {
      const comprimentos = linhas.map((m, i) => {
        orientar(m, nos[i], nos[i + 1], true);
        m.visible = ativo;
        return nos[i].distanceTo(nos[i + 1]);
      });
      const total = comprimentos.reduce((a, b) => a + b, 0);
      pulsos.forEach((m, i) => {
        let s = total * volta(fase + i / pulsos.length);
        let k = 0;
        while (k < linhas.length - 1 && s > comprimentos[k]) s -= comprimentos[k++];
        m.position.copy(nos[k]).lerp(nos[k + 1], comprimentos[k] ? s / comprimentos[k] : 0);
        m.visible = ativo;
      });
    }

    const raioCurva = 1.67, curvaMax = 1.36;
    const reta = .80, subida = reta + raioCurva * curvaMax, fim = subida + .53;
    const yEntrada = 1.22, xCurva = -.82;
    const zFibra = .10;
    const extremo = V([xCurva + raioCurva * Math.sin(curvaMax), yEntrada + raioCurva * (1 - Math.cos(curvaMax)), zFibra]);
    const tangenteFinal = V([Math.cos(curvaMax), Math.sin(curvaMax), 0]);
    const normalFinal = V([-tangenteFinal.y, tangenteFinal.x, 0]);
    const raioNucleo = .118;

    function eixo(s) {
      if (s <= reta) return { centro: V([xCurva + s - reta, yEntrada, zFibra]), angulo: 0 };
      if (s >= subida) return { centro: extremo.clone().addScaledVector(tangenteFinal, s - subida), angulo: curvaMax };
      const angulo = (s - reta) / raioCurva;
      return { centro: V([xCurva + raioCurva * Math.sin(angulo), yEntrada + raioCurva * (1 - Math.cos(angulo)), zFibra]), angulo };
    }
    function varredura(q, cor, r, s0, s1, ang0, ang1, material) {
      const passos = Math.max(3, Math.ceil((s1 - s0) * 11)), lados = 24;
      const pos = [], normais = [], faces = [];
      for (let i = 0; i <= passos; i++) {
        const { centro, angulo } = eixo(mistura(s0, s1, i / passos));
        const n = V([-Math.sin(angulo), Math.cos(angulo), 0]);
        for (let j = 0; j <= lados; j++) {
          const a = mistura(ang0, ang1, j / lados);
          const normal = n.clone().multiplyScalar(Math.cos(a));
          normal.z = Math.sin(a);
          pos.push(...centro.clone().addScaledVector(normal, r).toArray());
          normais.push(...normal.toArray());
          if (i < passos && j < lados) {
            const k = i * (lados + 1) + j;
            faces.push(k, k + 1, k + lados + 1, k + 1, k + lados + 2, k + lados + 1);
          }
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(normais, 3));
      geo.setIndex(faces);
      return malha(q, geo, cor, 0, 0, 0, material);
    }
    function friso(q, cor, r, s0, s1, a) {
      const pontosFriso = Array.from({ length: 15 }, (_, i) => {
        const { centro, angulo } = eixo(mistura(s0, s1, i / 14));
        return centro.addScaledVector(V([-Math.sin(angulo), Math.cos(angulo), 0]), r * Math.cos(a))
          .addScaledVector(V([0, 0, 1]), r * Math.sin(a)).toArray();
      });
      tubo(q, cor, .019, curva(pontosFriso), 24);
    }

    const duplaFace = { ...aco, side: T.DoubleSide };
    base(4.62, 2.18);
    for (const [x, y, z] of [[-1.86, 1.02, -.07], [.67, 2.58, -.15]]) {
      caixa(p.base, salvia, .38, .10, .47, x, .238, z);
      caixa(p.base, petroleo, .137, y - .29, .166, x, (y + .29) / 2, z);
      caixa(p.base, salvia, .22, .16, .25, x, y - .064, z);
      for (const yy of [.30, y - .078]) parafuso(p.base, x, yy, z + .097, 'z', .035);
    }
    barra(p.base, salvia, .078, .084, [.67, .30, -.16], [.14, 1.32, -.16]);

    varredura(p.nucleo, 0x8fc1cb, raioNucleo, 0, fim, 0, TAU, vidro);
    varredura(p.casca, 0xaed9d6, .186, .32, fim - .16, Math.PI * .81, Math.PI * 2.12, vidro);
    for (const a of [Math.PI * .81, Math.PI * 2.12]) friso(p.casca, 0x90b9b7, .181, .33, fim - .17, a);

    // A capa é seccionada ao longo da janela e só fecha nos dois terminais.
    varredura(p.revestimento, petroleo, .263, .53, fim - .24, Math.PI * .89, Math.PI * 1.99, duplaFace);
    friso(p.revestimento, dourado, .263, .53, fim - .24, Math.PI * .89);
    friso(p.revestimento, dourado, .263, .53, fim - .24, Math.PI * 1.99);
    for (const s of [.55, 1.05, 1.56, 2.13, 2.75, 3.30]) {
      const { centro, angulo } = eixo(s);
      const q = grupo(p.revestimento, ...centro.toArray());
      q.rotation.z = angulo;
      const cinta = anel(q, salvia, .258, .028, 0, 0, 0, 'x', Math.PI * 1.12);
      cinta.rotateZ(Math.PI * .51);
    }

    const entrada = eixo(0).centro;
    const emissor = grupo(p.emissor, entrada.x - .38, entrada.y, entrada.z);
    caixa(emissor, salvia, .48, .56, .62, -.018, 0, -.04);
    caixa(emissor, petroleo, .43, .105, .63, -.018, .289, -.04);
    for (const y of [-.147, -.074, 0, .074, .147]) caixa(emissor, petroleo, .265, .025, .045, -.045, y, .282);
    cil(emissor, metal, .192, .081, .243, 0, 0, 'x');
    const corSinal = 0xf2b66d;
    const led = cil(emissor, corSinal, .106, .04, .298, 0, 0, 'x', .106, 24, luz(corSinal, .85));
    anel(emissor, cobre, .142, .021, .30, 0, 0, 'x');

    const luva = grupo(p.acoplamento, ...entrada.toArray());
    torno(luva, cobre, [[.126, -.074], [.21, -.074], [.22, 0], [.215, .188], [.17, .274], [.126, .28]],
      0, 0, 0, 'x', duplaFace, Math.PI * 1.18, Math.PI * .41);
    for (const x of [.06, .12, .18]) anel(luva, dourado, .218, .014, x, 0, 0, 'x', Math.PI * 1.1).rotateZ(Math.PI * .49);
    parafuso(luva, .11, .09, .198, 'z', .026);

    const { centro: chegada, angulo } = eixo(fim);
    const receptor = grupo(p.receptor, ...chegada.toArray());
    receptor.rotation.z = angulo;
    torno(receptor, metal, [[.125, -.26], [.238, -.26], [.24, 0], [.176, .11], [.123, .11]],
      0, 0, 0, 'x', duplaFace, Math.PI * 1.2, Math.PI * .40);
    caixa(receptor, salvia, .43, .43, .58, .17, 0, -.085);
    caixa(receptor, petroleo, .33, .068, .56, .17, 0, .194);
    for (const x of [.055, .17, .28]) parafuso(receptor, x, 0, .249, 'z', .028);
    const detetor = cil(receptor, 0xf2c782, .13, .063, .027, 0, 0, 'x', .13, 22, luz(0xf2c782, .82));
    anel(receptor, dourado, .22, .019, -.025, 0, 0, 'x');

    const agulha = medidor(1.51, 1.12, .55, .229);
    barra(p.indicador, petroleo, .098, .105, [1.51, .19, .46], [1.51, 1.10, .55]);
    caixa(p.indicador, salvia, .44, .094, .38, 1.51, .254, .48);

    // A margem assinada e a normal referem-se à mesma curva que modela o núcleo.
    function margem(ponto) {
      if (ponto.x < xCurva) return { d: ponto.y - yEntrada, n: vertical.clone() };
      const radial = V([ponto.x - xCurva, ponto.y - yEntrada - raioCurva, 0]);
      if (Math.atan2(radial.x, -radial.y) >= curvaMax) {
        return { d: ponto.clone().sub(extremo).dot(normalFinal), n: normalFinal.clone() };
      }
      return { d: raioCurva - radial.length(), n: radial.normalize().negate() };
    }
    function trajetoria(y, inclina) {
      let ponto = entrada.clone().add(V([0, y, 0]));
      const direcao = V([1, inclina, 0]).normalize();
      const resultado = [ponto.clone().addScaledVector(direcao, -.12)];
      const planoFinal = eixo(fim).centro;
      for (let passo = 0; passo < 470; passo++) {
        const proximo = ponto.clone().addScaledVector(direcao, .013);
        const chegou = proximo.clone().sub(planoFinal).dot(tangenteFinal);
        if (chegou >= 0) {
          proximo.addScaledVector(direcao, -chegou / direcao.dot(tangenteFinal));
          resultado.push(proximo);
          break;
        }
        if (Math.abs(margem(proximo).d) > raioNucleo) {
          let dentro = ponto.clone(), fora = proximo;
          for (let j = 0; j < 12; j++) {
            const meio = dentro.clone().lerp(fora, .5);
            if (Math.abs(margem(meio).d) > raioNucleo) fora = meio;
            else dentro = meio;
          }
          resultado.push(dentro.clone());
          direcao.reflect(margem(fora).n);
          ponto = dentro.addScaledVector(direcao, .00015);
        } else {
          ponto = proximo;
        }
      }
      return resultado;
    }
    const feixes = [[.024, -.13, 0xf5cf86], [-.049, .092, 0xabded5]].map(([y, a, cor]) => {
      const nos = trajetoria(y, a);
      return { nos, linhas: segmentos(p.fluxo, nos.length - 1, .017, cor, luz(cor, .82)),
        pulsos: pontos(p.fluxo, 10, .037, cor, luz(cor, 1.0)) };
    });

    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      luva.position.x = entrada.x + (e.acoplada ? 0 : .255);
      led.material.emissiveIntensity = .84 * e.emissao;
      detetor.material.emissiveIntensity = .91 * e.recepcao;
      agulha.rotation.z = 2.05 - 4.1 * e.recepcao;
      feixes.forEach((f, i) => {
        raio(f.linhas, f.pulsos, f.nos, e.tempo * .95 + i * .10, e.ativo && e.acoplada);
      });
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const q = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return q ? new T.Box3().setFromObject(q).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geos) geo.dispose();
        for (const mat of mats.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03071FibraOpticaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03071FibraOpticaV1"]=a;})();
;(function(){if(typeof K["MPM03071FibraOpticaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03071FibraOpticaV1",true);
