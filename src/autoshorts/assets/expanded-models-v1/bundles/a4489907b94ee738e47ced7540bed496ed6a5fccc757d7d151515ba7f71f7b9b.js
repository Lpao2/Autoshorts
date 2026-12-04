;(function(){if(Object.hasOwn(K,"MPM03067TrelicaSobCargaV1")||Object.hasOwn(window,"MPM03067TrelicaSobCargaV1"))throw Error("Expanded namespace occupied: "+"MPM03067TrelicaSobCargaV1");})();
/* Acervo 3D: MPM03067TrelicaSobCargaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03067TrelicaSobCargaV1 && root.MPM03067TrelicaSobCargaV1 !== api) throw Error('namespace ocupado'); root.MPM03067TrelicaSobCargaV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "sapatas", "apoio_fixo", "apoio_movel", "nos", "banzo_inferior", "banzo_superior", "diagonais", "travessas", "plano_recuado", "tabuleiro", "carga", "indicador"]);
  const pois = Object.freeze(['centro', ...partes.filter(id => !['fluxo', 'agua', 'jato'].includes(id))]);
  const portas = Object.freeze(["tabuleiro", "apoios"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .85, modo: 'demo' });
  const falhas = Object.freeze(['nenhuma', 'carga_retida']);
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b,
    metal: 0x9badae, cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a,
    brasa: 0xc47943, azul: 0x64add1, claro: 0xf1f2ea, vermelho: 0xc8553d,
  });
  const TAU = 2 * Math.PI;
  const limitar = (n, min, max) => Math.max(min, Math.min(n, max));
  const ciclo = n => n - Math.floor(n);
  const lerp = (a, b, u) => a + (b - a) * u;

  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: Number.isFinite(c.duracao) ? limitar(c.duracao, 90, 3600) : defaults.duracao,
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: Number.isFinite(c.comando) ? limitar(c.comando, 0, 1) : defaults.comando,
      modo: defaults.modo,
    };
  }

  // Equilíbrio nos nós de uma Warren plana. Forças positivas representam tração.
  const NOS = [
    [-2.22,1.049], [-1.11,1.049], [0,1.049], [1.11,1.049], [2.22,1.049],
    [-1.665,2.21], [-.555,2.76], [.555,2.76], [1.665,2.21],
  ];
  const BARRAS = [
    [0,1,'banzo_inferior'], [1,2,'banzo_inferior'], [2,3,'banzo_inferior'], [3,4,'banzo_inferior'],
    [5,6,'banzo_superior'], [6,7,'banzo_superior'], [7,8,'banzo_superior'],
    [0,5,'diagonais'], [5,1,'diagonais'], [1,6,'diagonais'], [6,2,'diagonais'],
    [2,7,'diagonais'], [7,3,'diagonais'], [3,8,'diagonais'], [8,4,'diagonais'],
  ];
  function casoDeCarga(no) {
    const n = NOS.length * 2;
    const matriz = Array.from({ length: n }, () => Array(n+1).fill(0));
    for (const [i,[a,b]] of BARRAS.entries()) {
      const dx = NOS[b][0]-NOS[a][0], dy = NOS[b][1]-NOS[a][1];
      const comprimento = Math.hypot(dx,dy);
      matriz[2*a][i] = dx/comprimento;
      matriz[2*a+1][i] = dy/comprimento;
      matriz[2*b][i] = -dx/comprimento;
      matriz[2*b+1][i] = -dy/comprimento;
    }
    matriz[0][n-3] = matriz[1][n-2] = matriz[9][n-1] = 1;
    matriz[2*no+1][n] = 1;
    for (let col=0; col<n; col++) {
      let pivo = col;
      for (let l=col+1; l<n; l++) {
        if (Math.abs(matriz[l][col]) > Math.abs(matriz[pivo][col])) pivo = l;
      }
      [matriz[col],matriz[pivo]] = [matriz[pivo],matriz[col]];
      const divisor = matriz[col][col];
      for (let k=col; k<=n; k++) matriz[col][k] /= divisor;
      for (let l=0; l<n; l++) {
        if (l === col) continue;
        const fator = matriz[l][col];
        for (let k=col; k<=n; k++) matriz[l][k] -= fator * matriz[col][k];
      }
    }
    return matriz.slice(0,BARRAS.length).map(linha => linha[n]);
  }
  const CASOS = [0,1,2,3,4].map(casoDeCarga);

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const tempo = ativo && Number.isFinite(t) ? Math.max(t, 0) * c.comando : 0;
    const u = ativo ? (falhou ? .5 : .5-.5*Math.cos(tempo*1.30)) : 0;
    const x = lerp(-1.78,1.78,u);
    const magnitude = ativo ? .60 + .40*c.comando : 0;
    const apoio = limitar((x+2.22)/1.11,0,3.99999);
    const i = Math.floor(apoio);
    const forcas = CASOS[i].map((valor,j) => magnitude*lerp(valor,CASOS[i+1][j],apoio-i));
    return { x, magnitude, forcas };
  }

  function bloco(T, w, h, d, raio = .035) {
    const r = Math.min(raio, w * .34, h * .34, d * .34);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const { position, normal } = geo.attributes;
    const v = new T.Vector3(), q = new T.Vector3(), n = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      q.set(limitar(v.x, -w / 2 + r, w / 2 - r), limitar(v.y, -h / 2 + r, h / 2 - r),
        limitar(v.z, -d / 2 + r, d / 2 - r));
      n.subVectors(v, q).normalize();
      v.copy(q).addScaledVector(n, r);
      position.setXYZ(i, v.x, v.y, v.z);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03067TrelicaSobCargaV1';
    g.position.set(...posicao);
    g.scale.setScalar(escala);
    g.rotation.y = rotacaoY;

    function grupo(pai, x = 0, y = 0, z = 0) {
      const obj = new T.Group();
      obj.position.set(x, y, z);
      pai.add(obj);
      return obj;
    }
    const p = Object.fromEntries(partes.map(id => {
      const obj = grupo(g);
      obj.name = id;
      return [id, obj];
    }));
    const materiais = new Map(), geometrias = new Set(), formas = new Map();
    const aco = { roughness: .53, metalness: .26 };
    function forma(chave, construir) {
      if (!formas.has(chave)) formas.set(chave, construir());
      return formas.get(chave);
    }
    function material(cor, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!materiais.has(chave)) {
        materiais.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .77, metalness: .06, ...op }));
      }
      return materiais.get(chave);
    }
    function malha(pai, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const m = new T.Mesh(geo, material(cor, op));
      geometrias.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent && !op.emissive;
      m.receiveShadow = true;
      pai.add(m);
      return m;
    }
    function caixa(pai, cor, w, h, d, x, y, z, r = .035, op = {}) {
      return malha(pai, forma(['bloco', w, h, d, r].join(), () => bloco(T, w, h, d, r)), cor, x, y, z, op);
    }
    function cilindro(pai, cor, r, l, x, y, z, eixo = 'z', seg = 24, rBaixo = r, op = aco) {
      const geo = forma(['cil', r, rBaixo, l, seg].join(), () => new T.CylinderGeometry(r, rBaixo, l, seg));
      const m = malha(pai, geo, cor, x, y, z, op);
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      return m;
    }
    function esfera(pai, cor, x, y, z, sx, sy, sz, op = {}) {
      const geo = forma('esfera', () => new T.SphereGeometry(1, 14, 9));
      const m = malha(pai, geo, cor, x, y, z, op);
      m.scale.set(sx, sy, sz);
      return m;
    }
    function anel(pai, cor, r, esp, x, y, z, eixo = 'z', ang = TAU) {
      const geo = forma(['anel', r, esp, ang].join(), () => new T.TorusGeometry(r, esp, 6, 26, ang));
      const m = malha(pai, geo, cor, x, y, z, aco);
      if (eixo === 'y') m.rotation.x = Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    const vetor = a => new T.Vector3(...a);
    const yUnitario = new T.Vector3(0, 1, 0);
    function estender(m, a, b) {
      const A = vetor(a), B = vetor(b), direcao = B.clone().sub(A);
      m.position.copy(A).lerp(B, .5);
      m.scale.y = direcao.length();
      m.quaternion.setFromUnitVectors(yUnitario, direcao.normalize());
    }
    function barra(pai, cor, w, d, a, b) {
      const m = caixa(pai, cor, w, 1, d, 0, 0, 0);
      estender(m, a, b);
      return m;
    }
    function perfil(pai, cor, pontos, z, d, chanfro = .025, op = {}) {
      const shape = new T.Shape();
      for (const [i, [x, y]] of pontos.entries()) {
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const geo = new T.ExtrudeGeometry(shape, {
        depth: d, bevelEnabled: chanfro > 0, bevelThickness: chanfro,
        bevelSize: chanfro, bevelSegments: 1, curveSegments: 2,
      });
      return malha(pai, geo, cor, 0, 0, z, op);
    }
    const pino = (pai, x, y, z, eixo = 'z', r = .047) => cilindro(pai, C.metal, r, .036, x, y, z, eixo, 6);
    function berco(w, d) {
      for (const z of [-d / 2, d / 2]) {
        caixa(p.base, C.petroleo, w, .17, .21, 0, .085, z);
        caixa(p.base, C.salvia, w - .16, .034, .16, 0, .183, z);
      }
      for (const x of [-w * .43, w * .43]) {
        caixa(p.base, C.petroleo, .21, .16, d, x, .085, 0);
        for (const z of [-d / 2, d / 2]) pino(p.base, x, .218, z, 'y');
      }
    }
    function relogio(pai, x, y, z, r, suporteY = .24) {
      const q = grupo(pai, x, y, z);
      barra(pai, C.petroleo, .09, .12, [x, suporteY, z - .12], [x, y, z - .12]);
      cilindro(q, C.petroleo, r, .14, 0, 0, 0);
      cilindro(q, C.creme, r * .86, .025, 0, 0, .077);
      anel(q, C.cobre, r * .92, .018, 0, 0, .081);
      for (let i = 0; i < 9; i++) {
        const a = lerp(-2.15, 2.15, i / 8);
        const marca = caixa(q, i > 6 ? C.brasa : C.petroleo, .022, r * .13, .018,
          Math.sin(a) * r * .7, Math.cos(a) * r * .7, .101);
        marca.rotation.z = -a;
      }
      const ponteiro = grupo(q, 0, 0, .126);
      caixa(ponteiro, C.vermelho, .035, r * .8, .023, 0, r * .26, 0);
      cilindro(q, C.cobre, r * .16, .033, 0, 0, .151);
      return ponteiro;
    }
    function lerRelogio(ponteiro, nivel) {
      ponteiro.rotation.z = lerp(2.08, -2.08, limitar(nivel, 0, 1));
    }
    berco(5.44, 1.86);
    const separacao = .64;
    caixa(p.base, C.salvia, 5.24, .064, .21, 0, .196, .95);
    for (const x of [-1.92, -.64, .64, 1.92]) pino(p.base,x,.239,.97,'y',.046);
    for (const x of [-2.22, 2.22]) {
      caixa(p.sapatas, C.petroleo, .59, .28, 1.60, x, .314, -.01);
      caixa(p.sapatas, C.salvia, .52, .13, 1.53, x, .505, -.01);
      for (const z of [-.69, -.38, .38, .69]) pino(p.sapatas, x, .592, z, 'y', .045);
    }
    for (const z of [-separacao,separacao]) {
      perfil(p.apoio_fixo, C.salvia, [[-2.51,.60],[-1.94,.60],[-2.08,.94],[-2.22,1.05],[-2.39,.89]], z-.13, .25);
      cilindro(p.apoio_fixo, C.cobre, .092, .312, -2.22, .899, z, 'z', 12);
      pino(p.apoio_fixo, -2.22, .899, z+.185, 'z', .064);
      if (z > 0) {
        caixa(p.apoio_fixo,C.cobre,.35,.105,.115,-2.22,.697,z+.192);
        anel(p.apoio_fixo,C.metal,.111,.021,-2.22,.899,z+.204);
        pino(p.apoio_fixo,-2.22,.899,z+.234,'z',.066);
      }
      caixa(p.apoio_movel, C.salvia, .54, .088, .30, 2.22, .628, z);
      for (const x of [2.06,2.22,2.38]) cilindro(p.apoio_movel,C.cobre,.072,.26,x,.745,z,'z',14);
      caixa(p.apoio_movel,C.salvia,.55,.083,.31,2.22,.855,z);
      caixa(p.apoio_movel,C.petroleo,.38,.18,.27,2.22,.968,z);
    }

    const verticais = [];
    for (const [i, [x,y]] of NOS.entries()) {
      for (const z of [-separacao,separacao]) {
        const q = grupo(z > 0 ? p.nos : p.plano_recuado, x, y, z + (z > 0 ? .037 : 0));
        cilindro(q,C.petroleo,.123,.084,0,0,Math.sign(z)*.058,'z',8);
        pino(q,0,0,Math.sign(z)*.112,'z',.056);
        verticais.push([q,x,i]);
      }
    }
    const barras = [];
    for (const [i, [a,b,parte]] of BARRAS.entries()) {
      const corEsforco = material(C.metal, aco).clone();
      materiais.set(`esforco:${i}`, corEsforco);
      const vigas = [];
      for (const z of [-separacao,separacao]) {
        const m = barra(z > 0 ? p[parte] : p.plano_recuado,C.metal,parte === 'diagonais' ? .093 : .177,.153,[...NOS[a],z],[...NOS[b],z]);
        m.material = corEsforco;
        vigas.push([m,z,0,1]);
      }
      // As mesas externas do perfil deixam a face dos membros acessível junto aos nós.
      const u = .16, v = .84, faceZ = separacao + .088;
      const [ax,ay] = NOS[a], [bx,by] = NOS[b];
      const mesa = barra(p[parte],C.metal,parte === 'diagonais' ? .063 : .111,.036,
        [lerp(ax,bx,u),lerp(ay,by,u),faceZ],[lerp(ax,bx,v),lerp(ay,by,v),faceZ]);
      mesa.material = corEsforco;
      vigas.push([mesa,faceZ,u,v]);
      barras.push([vigas,corEsforco,a,b]);
    }
    for (let i=0;i<4;i++) {
      const [x,y] = NOS[i+5];
      barra(p.travessas, C.salvia, .093, .102, [x,y,-.63], [x,y,.63]);
      if (i<3) barra(p.travessas,C.metal,.048,.052,[x,y,-.63],[...NOS[i+6],.63]);
    }
    const pista = [];
    for (let i=0;i<8;i++) {
      const x = -1.9425 + i*.555;
      const q = grupo(p.tabuleiro,x,1.23,.028);
      caixa(q,0x788986,.551,.093,1.23,0,0,0);
      caixa(q,C.amarelo,.529,.035,.062,0,-.045,.597);
      caixa(q,C.creme,.28,.018,.035,0,.054,0);
      barra(q,C.cobre,.049,.059,[-.244,-.064,-.600],[-.244,-.064,.600]);
      pista.push([q,x]);
    }
    const carga = grupo(p.carga, 0, 1.17, 0);
    caixa(carga,C.petroleo,.57,.064,.50,0,.116,0);
    caixa(carga,C.cobre,.38,.172,.43,.02,.23,0);
    caixa(carga,C.laranja,.32,.071,.39,.02,.348,0);
    anel(carga,C.metal,.069,.018,.03,.40,0);
    for(const x of [-.20,.20]) for(const z of [-.24,.24]) {
      cilindro(carga,C.escuro,.077,.065,x,.057,z,'z',12);
      pino(carga,x,.057,z+Math.sign(z)*.047,'z',.041);
    }
    carga.scale.set(1.25, 1.18, 1.18);
    for (const [x,y] of NOS.slice(5)) {
      caixa(p.travessas,C.metal,.155,.07,.34,x,y-.045,.52);
      pino(p.travessas,x,y-.045,.721,'z',.039);
    }
    const indicador = relogio(p.indicador, 1.93, 2.64, .73, .25, 1.14);
    const neutro = new T.Color(C.metal), tracao = new T.Color(C.azul), compressao = new T.Color(C.brasa);

    const poses = [];
    g.traverse(obj => {
      if (obj.isMesh) poses.push([obj, obj.position.clone(), obj.quaternion.clone(), obj.scale.clone()]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, orientacao, tamanho] of poses) {
        m.position.copy(pos);
        m.quaternion.copy(orientacao);
        m.scale.copy(tamanho);
        m.visible = true;
      }
      const flecha = x => -.091 * e.magnitude * Math.max(0, 1-(x/2.22)**2) * Math.exp(-((x-e.x)**2)/1.46);
      for (const [i,[vigas,mat,a,b]] of barras.entries()) {
        const [ax,ay] = NOS[a], [bx,by] = NOS[b];
        for (const [m,z,u,v] of vigas) estender(m,
          [lerp(ax,bx,u),lerp(ay+flecha(ax),by+flecha(bx),u),z],
          [lerp(ax,bx,v),lerp(ay+flecha(ax),by+flecha(bx),v),z]);
        const axial = e.forcas[i];
        mat.color.copy(neutro).lerp(axial < 0 ? compressao : tracao, limitar(Math.abs(axial)*2.8,0,1));
      }
      for (const [q,x,i] of verticais) q.position.y = NOS[i][1] + flecha(x);
      for (const [q,x] of pista) q.position.y = 1.23 + flecha(x);
      carga.position.set(e.x,1.284+flecha(e.x),.042);
      carga.rotation.z = Math.atan2(flecha(e.x+.16)-flecha(e.x-.16),.32);
      lerRelogio(indicador, -flecha(0)*11);
      return e;
    }

    atualizar(0);
    return {
      g, grupo: g, partes: p, pois, portas, atualizar,
      componente: id => Object.hasOwn(p, id) ? p[id] : null,
      pontoInteresse(id) {
        const obj = id === 'centro' ? g : Object.hasOwn(p, id) ? p[id] : null;
        return obj ? new T.Box3().setFromObject(obj).getCenter(new T.Vector3()) : null;
      },
      descartar() {
        for (const geo of geometrias) geo.dispose();
        for (const mat of materiais.values()) mat.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03067TrelicaSobCargaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03067TrelicaSobCargaV1"]=a;})();
;(function(){if(typeof K["MPM03067TrelicaSobCargaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03067TrelicaSobCargaV1",true);
