;(function(){if(Object.hasOwn(K,"MPM03079TuboPneumaticoBancoV1")||Object.hasOwn(window,"MPM03079TuboPneumaticoBancoV1"))throw Error("Expanded namespace occupied: "+"MPM03079TuboPneumaticoBancoV1");})();
/* Acervo 3D: MPM03079TuboPneumaticoBancoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03079TuboPneumaticoBancoV1 && root.MPM03079TuboPneumaticoBancoV1 !== api) throw Error('namespace ocupado'); root.MPM03079TuboPneumaticoBancoV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "envio", "tubo", "capsula", "soprador", "desvio", "ramal_auxiliar", "caixa", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const portas = Object.freeze(["envio", "caixa", "ramal_auxiliar"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: 1, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "perda_pressao"]);
  const TAU = 2 * Math.PI;
  const limite = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
  const volta = n => n - Math.floor(n);
  function entre(n, a, b) {
    const f = limite((n - a) / (b - a));
    return f * f * (3 - 2 * f);
  }

  const C = {
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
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
    const ciclo = tempo / 5.8 + .06;
    const fase = volta(ciclo);
    const auxiliar = Math.floor(ciclo) % 2 !== 0;
    const perda = ativo && c.falha === 'perda_pressao';
    const pressao = ativo ? (perda ? .17 : .27 + .63 * (entre(fase, .09, .33) - entre(fase, .70, .93))) : 0;
    const chegada = !auxiliar && ativo && !perda ? entre(fase, .68, .78) - entre(fase, .86, .98) : 0;
    const curso = ativo ? entre(fase, .09, .78) : 0;
    return { ativo, tempo, fase, auxiliar, perda, pressao, curso, chegada };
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
    g.name = nome || 'MPM03079TuboPneumaticoBancoV1';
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
    const aco = { roughness: .48, metalness: .25 };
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
    function cil(q, cor, r, h, x, y, z, eixo = 'z', n = 20, op = aco, fundo = r) {
      const m = malha(q, new T.CylinderGeometry(r, fundo, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, d, x, y, z, eixo = 'z', op = aco, arco = TAU) {
      const m = malha(q, new T.TorusGeometry(r, d, 6, 24, arco), cor, x, y, z, op);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    function parafuso(q, x, y, z, eixo = 'z', r = .033) {
      return cil(q, C.metal, r, .035, x, y, z, eixo, 6);
    }
    function barra(q, cor, w, d, a, b, op) {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b);
      const v = vb.clone().sub(va);
      const c = va.lerp(vb, .5);
      const m = caixa(q, cor, w, v.length(), d, c.x, c.y, c.z, op);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
      return m;
    }
    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(a => new T.Vector3(...a)));
    }
    function tubo(q, cor, r, caminho, segmentos = 24, op) {
      return malha(q, new T.TubeGeometry(caminho, segmentos, r, 7, false), cor, 0, 0, 0, op);
    }
    function luz(q, cor, r, x, y, z, eixo = 'z') {
      const acesa = { roughness: .51, emissive: cor, emissiveIntensity: 0 };
      const m = cil(q, cor, r, .032, x, y, z, eixo, 18, acesa);
      return m;
    }
    function bolinhas(q, cor, n, r) {
      const geo = new T.SphereGeometry(r, 8, 6);
      return Array.from({ length: n }, () => malha(q, geo, cor, 0, 0, 0, { emissive: cor, emissiveIntensity: .48 }));
    }
    function ponteiro(q, x, y, z, r) {
      const d = grupo(q, x, y, z);
      cil(d, C.petroleo, r * 1.12, .132, 0, 0, 0);
      cil(d, C.creme, r, .031, 0, 0, .072, 'z', 28, {});
      anel(d, C.amarelo, r * 1.016, r * .072, 0, 0, .093);
      for (let i = 0; i < 7; i++) {
        const v = grupo(d, 0, 0, .102);
        v.rotation.z = 2.06 - i * .687;
        caixa(v, i < 6 ? C.petroleo : C.brasa, .03, r * .18, .018, 0, r * .77, 0);
      }
      const agulha = grupo(d, 0, 0, .122);
      caixa(agulha, C.vermelho, .035, r * .87, .026, 0, r * .31, 0);
      cil(d, C.cobre, r * .14, .038, 0, 0, .144);
      return agulha;
    }

    for (const z of [-.63,.68]) caixa(p.base, C.petroleo, 5.45, .18, .35, 0, .09, z);
    for (const x of [-1.91, 1.86]) {
      caixa(p.base, C.salvia, .37, .21, 1.47, x, .25, .02);
      caixa(p.base, C.petroleo, .17, 2.74, .20, x, 1.62, -.49);
      for (const y of [1.40,2.20,2.84]) {
        barra(p.base, C.salvia, .10, .11, [x,y,-.48], [x,y,.012]);
        parafuso(p.base,x,y,.083);
      }
    }
    caixa(p.base, C.petroleo, 3.4, .15, .17, -.10, .34, -.49);
    for (const x of [-1.46,-.19,1.28]) {
      barra(p.base,C.salvia,.09,.093,[x,.36,-.50],[x,2.67,-.50]);
    }

    const reuniao = [.45, 2.65, .16];
    const linha = curva([[-2.07,.94,.16],[-2.07,1.70,.16],[-2.04,2.18,.16],[-1.75,2.56,.16],
      [-1.31,2.65,.16],[-.48,2.65,.16],reuniao]);
    const banco = curva([reuniao,[.78,2.62,.16],[1.13,2.44,.16],[1.41,2.10,.16],[1.76,1.96,.16],
      [2.03,1.73,.16],[2.04,1.29,.16]]);
    const servico = curva([reuniao,[.83,2.72,.16],[1.26,2.79,.16],[1.76,2.79,.16],[2.27,2.79,.16]]);
    const vertical = new T.Vector3(0, 1, 0);

    function meioTubo(q, caminho, n) {
      const raio = .234, lados = 14;
      const xyz = [], indices = [];
      const bordas = [[], []];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = caminho.getPoint(t), v = caminho.getTangent(t);
        const normal = new T.Vector3(v.y, -v.x, 0).normalize();
        for (let j = 0; j <= lados; j++) {
          const theta = Math.PI * j / lados;
          const b = a.clone().addScaledVector(normal, raio * Math.cos(theta));
          b.z -= raio * Math.sin(theta);
          xyz.push(...b.toArray());
          if (j === 0) bordas[0].push(b);
          if (j === lados) bordas[1].push(b);
          if (i < n && j < lados) {
            const k = i * (lados + 1) + j;
            indices.push(k, k + 1, k + lados + 1, k + 1, k + lados + 2, k + lados + 1);
          }
        }
      }
      const ge = new T.BufferGeometry();
      ge.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      ge.setIndex(indices);
      ge.computeVertexNormals();
      malha(q, ge, C.metal, 0, 0, 0, { ...aco, side: T.DoubleSide });
      for (const bs of bordas) tubo(q, C.amarelo, .029, new T.CatmullRomCurve3(bs), n);
    }
    meioTubo(p.tubo, linha, 44);
    meioTubo(p.tubo, banco, 38);
    meioTubo(p.ramal_auxiliar, servico, 28);
    function flange(q, c, u) {
      const a = c.getPointAt(u), v = c.getTangentAt(u);
      const m = anel(q, C.petroleo, .251, .04, ...a.toArray());
      m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1), v);
      const borda = anel(q, C.salvia, .254, .024, ...a.clone().addScaledVector(v, .034).toArray());
      borda.quaternion.copy(m.quaternion);
    }
    for (const u of [.08,.34,.62,.91]) flange(p.tubo, linha, u);
    for (const u of [.43,.76,.96]) flange(p.tubo, banco, u);
    for (const u of [.41,.79,.99]) flange(p.ramal_auxiliar, servico, u);
    cil(p.ramal_auxiliar, C.petroleo, .274, .134, 2.34, 2.79, .16, 'x');
    cil(p.ramal_auxiliar, C.amarelo, .087, .055, 2.423, 2.79, .16, 'x');

    caixa(p.envio, C.salvia, .86, .86, .86, -2.08, .57, .096);
    caixa(p.envio, C.petroleo, .64, .40, .054, -2.08, .64, .55);
    caixa(p.envio, C.amarelo, .64, .072, .39, -2.08, .43, .65);
    for (const x of [-2.36,-1.79]) caixa(p.envio, C.metal, .06, .305, .06, x, .645, .586);
    cil(p.envio, C.metal, .252, .13, -2.07, 1.04, .16, 'y');

    caixa(p.caixa, C.salvia, 1.13, .91, .83, 1.99, .64, .07);
    caixa(p.caixa, C.petroleo, .88, .55, .061, 1.99, .76, .513);
    caixa(p.caixa, C.amarelo, .95, .071, .32, 1.99, .46, .62);
    caixa(p.caixa, C.metal, .82, .057, .37, 1.99, .523, .64);
    const batente = grupo(p.caixa, 2.04, 1.09, .16);
    cil(batente, C.escuro, .220, .12, 0, 0, 0, 'y');
    cil(batente, C.cobre, .091, .154, 0, -.08, 0, 'y');
    for (let i = 0; i < 5; i++) anel(p.caixa, C.metal, .099, .015, 2.04, .86 + .033 * i, .16, 'y');
    const tampa = grupo(p.caixa, 1.99, 1.02, .568);
    caixa(tampa,C.azul,.74,.46,.065,0,-.237,0,vidro);
    for (const x of [-.355,.355]) caixa(tampa,C.amarelo,.04,.48,.075,x,-.238,0);
    caixa(tampa,C.salvia,.73,.046,.077,0,-.46,0);
    caixa(tampa,C.cobre,.24,.033,.045,0,-.40,.047);

    const jun = grupo(p.desvio, .65, 2.65, .047);
    caixa(jun, C.salvia, .41, .36, .20, 0, 0, -.21);
    cil(jun, C.metal, .073, .27, 0, 0, .03);
    const lingueta = grupo(jun, .013, 0, .16);
    caixa(lingueta, C.cobre, .42, .067, .31, .176, 0, -.098, aco);
    caixa(lingueta, C.amarelo, .33, .035, .036, .183, 0, .078);
    parafuso(lingueta, 0, 0, .090);

    const corpo = grupo(p.soprador, -.30, .91, .10);
    cil(corpo,C.petroleo,.54,.17,0,0,-.313);
    anel(corpo,C.salvia,.50,.07,0,0,-.17);
    const cobre = anel(corpo,C.amarelo,.505,.032,0,0,.07,'z',aco,Math.PI * 1.34);
    cobre.rotation.z = -.56;
    const rotor = grupo(corpo, 0,0,-.074);
    cil(rotor,C.metal,.392,.069,0,0,0);
    for (let i = 0; i < 8; i++) {
      const a = grupo(rotor);
      a.rotation.z = i * TAU / 8;
      const pa = caixa(a, C.salvia, .23,.094,.09,.25,.026,.062);
      pa.rotation.z = .44;
    }
    cil(rotor,C.cobre,.127,.124,0,0,.065);
    parafuso(rotor,0,0,.140,'z',.052);
    for (const x of [-.65,.07]) caixa(p.soprador,C.petroleo,.17,.21,.47,x,.34,-.07);
    const alimentacao = curva([[-.28,1.31,-.12],[-.48,1.62,-.10],[-1.32,1.62,-.12],[-1.84,1.59,.02]]);
    tubo(p.soprador,C.salvia,.095,alimentacao,30);
    for (const x of [-.58,-1.21,-1.63]) anel(p.soprador,C.amarelo,.103,.022,x,1.62,-.117,'x');

    const capsula = grupo(p.capsula);
    cil(capsula,C.petroleo,.168,.47,0,0,0,'y');
    cil(capsula,C.azul,.175,.24,0,0,0,'y',22,vidro);
    caixa(capsula,C.azul,.22,.173,.26,0,0,0);
    for (const y of [-.214,.214]) {
      cil(capsula,C.creme,.182,.052,0,y,0,'y');
      anel(capsula,C.amarelo,.182,.021,0,y,0,'y');
    }
    cil(capsula,C.metal,.112,.059,0,.263,0,'y',18,aco,.161);
    caixa(capsula,C.cobre,.17,.081,.083,0,0,.168);

    barra(p.indicador,C.petroleo,.080,.102,[.03,1.17,-.12],[.60,1.46,.29]);
    const manometro = ponteiro(p.indicador,.60,1.46,.34,.274);
    caixa(p.indicador,C.petroleo,.33,.16,.12,1.99,.32,.63);
    const led = luz(p.indicador,C.amarelo,.057,1.99,.32,.706);
    const ar = bolinhas(p.fluxo,C.azul,15,.035);
    const prefixo = linha.getLength();

    function ponto(u, destino) {
      const d = u * (prefixo + destino.getLength());
      const trajeto = d < prefixo ? linha : destino;
      const f = d < prefixo ? d / prefixo : (d - prefixo) / destino.getLength();
      return { pos: trajeto.getPointAt(limite(f)), direcao: trajeto.getTangentAt(limite(f)) };
    }
    function atualizar(t, controles) {
      const e = calcularEstado(tipo,t,controles);
      const destino = e.auxiliar ? servico : banco;
      const u = e.perda ? Math.min(e.curso,.29) : e.curso;
      const v = ponto(u,destino);
      capsula.position.copy(v.pos);
      capsula.quaternion.setFromUnitVectors(vertical,v.direcao);
      rotor.rotation.z = e.tempo * (e.perda ? 3.5 : 12);
      lingueta.rotation.z = e.auxiliar ? -.41 : .39;
      tampa.rotation.x = -1.12 * e.chegada;
      batente.position.y = 1.09 - .12 * e.chegada;
      manometro.rotation.z = 2.06 - 4.1 * e.pressao;
      led.material.emissiveIntensity = .025 + .67 * e.chegada;
      ar.forEach((m,i) => {
        const f = volta(e.tempo * (e.perda ? .19 : .47) + i / ar.length);
        m.position.copy(ponto(f,destino).pos);
        m.position.z += Math.sin(i * 2.35) * .095;
        m.position.y += Math.cos(i * 2.35) * .098;
        m.visible = e.ativo && (!e.perda || f < .29);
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
;(function(){const a=window["MPM03079TuboPneumaticoBancoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03079TuboPneumaticoBancoV1"]=a;})();
;(function(){if(typeof K["MPM03079TuboPneumaticoBancoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03079TuboPneumaticoBancoV1",true);
