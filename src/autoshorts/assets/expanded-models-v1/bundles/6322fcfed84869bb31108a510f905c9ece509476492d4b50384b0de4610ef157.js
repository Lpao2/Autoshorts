;(function(){if(Object.hasOwn(K,"MPM03086BiodigestorV1")||Object.hasOwn(window,"MPM03086BiodigestorV1"))throw Error("Expanded namespace occupied: "+"MPM03086BiodigestorV1");})();
/* Acervo 3D: MPM03086BiodigestorV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03086BiodigestorV1 && root.MPM03086BiodigestorV1 !== api) throw Error('namespace ocupado'); root.MPM03086BiodigestorV1 = api; }
})(globalThis, function () {
  'use strict';

  const partes = Object.freeze(["base", "alimentacao", "digestor", "agitador", "biomassa", "linha_gas", "gasometro", "digestato", "indicador", "fluxo"]);
  const efeitos = Object.freeze(["fluxo"]);
  const defaults = Object.freeze({ ligado: true, duracao: 120, falha: 'nenhuma', comando: .86, modo: 'demo' });
  const falhas = Object.freeze(["nenhuma", "gas_baixo"]);
  const TAU = 2 * Math.PI;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const numero = (n, padrao, min, max) => Number.isFinite(n) ? clamp(n, min, max) : padrao;
  const ciclo = x => x - Math.floor(x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const C = Object.freeze({
    creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, escuro: 0x2f3d3b, metal: 0x9badae,
    cobre: 0xb88052, amarelo: 0xe3c07e, laranja: 0xe4a06a, brasa: 0xc47943,
    azul: 0x64add1, agua: 0x75b9e1, branco: 0xf1f2ea, vermelho: 0xc8553d,
  });
  const { creme, salvia, petroleo, escuro, metal, cobre, amarelo, brasa, vermelho } = C;

  function normalizar(c = {}) {
    return {
      ligado: typeof c.ligado === 'boolean' ? c.ligado : defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : defaults.falha,
      comando: numero(c.comando, defaults.comando, 0, 1),
      modo: defaults.modo,
    };
  }

  function calcularEstado(tipo, t, controles) {
    const c = normalizar(controles);
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const ativo = c.ligado && c.comando > 0;
    const falhou = ativo && c.falha !== 'nenhuma';
    const tempo = ativo ? t * c.comando : 0;
    const producao=ativo ? (falhou?.12:.57+.20*Math.sin(tempo*1.02)) : .15;
    return {ativo,falhou,tempo,producao,giro:tempo*3.6};
  }

  function bloco(T, w, h, d, b = .035) {
    b = Math.min(b, w * .3, h * .3, d * .3);
    const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const a = new T.Vector3(), q = new T.Vector3(), dl = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      q.set(clamp(a.x, -w / 2 + b, w / 2 - b), clamp(a.y, -h / 2 + b, h / 2 - b), clamp(a.z, -d / 2 + b, d / 2 - b));
      dl.subVectors(a, q);
      if (dl.lengthSq() > 1e-12) {
        dl.normalize();
        a.copy(q).addScaledVector(dl, b);
        n.setXYZ(i, dl.x, dl.y, dl.z);
      }
      p.setXYZ(i, a.x, a.y, a.z);
    }
    p.needsUpdate = true;
    n.needsUpdate = true;
    return geo;
  }

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03086BiodigestorV1';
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
    const aco = Object.freeze({ roughness: .46, metalness: .28 });
    const vidro = Object.freeze({ transparent: true, opacity: .38, depthWrite: false, side: T.DoubleSide });
    function malha(q, geo, cor, x = 0, y = 0, z = 0, op = {}) {
      const chave = JSON.stringify([cor, op]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({ color: cor, roughness: .72, metalness: .08, ...op }));
      const m = new T.Mesh(geo, mats.get(chave));
      geos.add(geo);
      m.position.set(x, y, z);
      m.castShadow = !op.transparent;
      m.receiveShadow = true;
      q.add(m);
      return m;
    }
    function caixa(q, cor, w, h, d, x, y, z, op) {
      return malha(q, bloco(T, w, h, d), cor, x, y, z, op);
    }
    function cilindro(q, cor, r, h, x, y, z, eixo = 'y', rBase = r, n = 24, op = aco) {
      const m = malha(q, new T.CylinderGeometry(r, rBase, h, n), cor, x, y, z, op);
      if (eixo === 'x') m.rotation.z = -Math.PI / 2;
      if (eixo === 'z') m.rotation.x = Math.PI / 2;
      return m;
    }
    function anel(q, cor, r, tubo, x, y, z, eixo = 'z', arco = TAU) {
      const m = malha(q, new T.TorusGeometry(r, tubo, 6, 30, arco), cor, x, y, z, aco);
      if (eixo === 'y') m.rotation.x = -Math.PI / 2;
      if (eixo === 'x') m.rotation.y = Math.PI / 2;
      return m;
    }
    const vetor = a => new T.Vector3(...a);
    function barra(q, cor, w, d, a, b) {
      const meio = vetor(a).lerp(vetor(b), .5);
      const direcao = vetor(b).sub(vetor(a));
      const m = caixa(q, cor, w, direcao.length(), d, ...meio.toArray());
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direcao.normalize());
      return m;
    }
    const curva = pontos => new T.CatmullRomCurve3(pontos.map(vetor));
    function tubo(q, cor, r, pontos, op = {}, segmentos = 26) {
      return malha(q, new T.TubeGeometry(curva(pontos), segmentos, r, 8, false), cor, 0, 0, 0, op);
    }
    const parafuso = (q, x, y, z, eixo = 'z', r = .043) => cilindro(q, metal, r, .039, x, y, z, eixo, r, 6);
    function base(w, d) {
      for (const z of [-d / 2 + .12, d / 2 - .12]) {
        caixa(p.base, petroleo, w, .15, .24, 0, .075, z);
        caixa(p.base, salvia, w - .12, .041, .21, 0, .165, z);
        for (const x of [-w / 2 + .17, w / 2 - .17]) parafuso(p.base, x, .202, z, 'y');
      }
      for (const x of [-w / 2 + .31, w / 2 - .31]) caixa(p.base, petroleo, .23, .15, d - .18, x, .084, 0);
    }
    function medidor(q, x, y, z, r = .23, cor = vermelho) {
      const m = grupo(q, x, y, z);
      cilindro(m, petroleo, r, .10, 0, 0, 0, 'z');
      cilindro(m, creme, r * .88, .025, 0, 0, .058, 'z', r * .88, 32);
      anel(m, amarelo, r * .93, .014, 0, 0, .076);
      for (let i = 0; i < 8; i++) {
        const marca = grupo(m, 0, 0, .080);
        marca.rotation.z = 2.12 - i * .605;
        caixa(marca, i >= 6 ? brasa : escuro, .018, r * .18, .016, 0, r * .72, 0);
      }
      const agulha = grupo(m, 0, 0, .101);
      caixa(agulha, cor, .021, r * .74, .018, 0, r * .28, 0);
      cilindro(m, metal, r * .14, .027, 0, 0, .122, 'z');
      return agulha;
    }
    const lerMedidor = (agulha, nivel) => { agulha.rotation.z = 2.12 - 4.24 * clamp(nivel); };
    const esfera = new T.SphereGeometry(1, 8, 6);
    function pontos(q, n, cor, geo = esfera, brilho = .24) {
      return Array.from({ length: n }, () => malha(q, geo, cor, 0, 0, 0, brilho ? { emissive: cor, emissiveIntensity: brilho } : {}));
    }
    function mover(m, x, y, z, raio, rotacao, visivel, altura = 1, largura = 1) {
      m.position.set(x, y, z);
      m.rotation.set(rotacao * .7, rotacao * .45, rotacao);
      m.scale.set(raio * largura, raio * altura, raio);
      m.visible = visivel;
    }
    function percorrer(lista, caminho, fase, raio, ativo) {
      const v = new T.Vector3();
      lista.forEach((m, i) => {
        const u = ciclo(fase + i / lista.length);
        caminho.getPointAt(u, v);
        mover(m, v.x, v.y, v.z, raio, u * TAU, ativo);
      });
    }

    const lasca = new T.IcosahedronGeometry(1, 0);
    function perfil(q, cor, pts, z, d, op = {}, bisel = .014) {
      const forma = new T.Shape();
      pts.forEach(([x,y],i) => i ? forma.lineTo(x,y) : forma.moveTo(x,y));
      forma.closePath();
      const geo = new T.ExtrudeGeometry(forma, {
        depth:d, bevelEnabled:bisel>0, bevelThickness:bisel, bevelSize:bisel, bevelSegments:1, curveSegments:1,
      });
      return malha(q,geo,cor,0,0,z,op);
    }

    base(4.53,2.23);
    const X=-.75,Z=-.052;
    for(const [x,w] of [[-.74,1.89],[1.30,1.51]]){
      caixa(p.base,petroleo,w,.24,1.36,x,.26,-.10);
      for(const dx of [-w/2+.16,w/2-.16]) for(const z of [-.63,.43]) parafuso(p.base,x+dx,.398,z,'y',.036);
    }
    const domo=[[.76,.49],[.91,.66],[1.0,.88],[1.0,1.68],[.90,1.93],[.69,2.15],[.35,2.31],[.13,2.34]];
    const geo=new T.LatheGeometry(domo.map(([r,y])=>new T.Vector2(r,y)),36,Math.PI/2,Math.PI);
    malha(p.digestor,geo,salvia,X,0,Z,{side:T.DoubleSide});
    cilindro(p.digestor,petroleo,.905,.143,X,.555,Z,'y',.82,32);
    for(const s of [-1,1]){
      tubo(p.digestor,amarelo,.037,domo.map(([r,y])=>[X+s*r,y,Z+.024]),{},32);
      for(const [r,y] of domo.slice(2,7)) parafuso(p.digestor,X+s*r,y,Z+.060,'z',.030);
    }
    for(const [r,y] of [[1.00,.92],[.99,1.67],[.65,2.16]]) anel(p.digestor,metal,r,.036,X,y,Z,'y',Math.PI);
    caixa(p.digestor,amarelo,1.75,.060,.076,X,.546,Z+.051);
    cilindro(p.digestor,cobre,.145,.15,X,2.36,Z);
    anel(p.digestor,amarelo,.140,.028,X,2.447,Z,'y');

    const moega=grupo(p.alimentacao,-1.63,0,.26);
    perfil(moega,0xb69874,[[-.55,2.94],[.30,2.94],[.12,2.29],[-.28,2.29]],-.56,.102);
    perfil(moega,salvia,[[-.55,2.94],[-.44,2.94],[-.17,2.29],[-.28,2.29]],-.44,.60);
    perfil(moega,salvia,[[.30,2.94],[.19,2.94],[.01,2.29],[.12,2.29]],-.44,.60);
    for(const [x,u] of [[-.55,-.28],[.30,.12]]) barra(moega,amarelo,.053,.061,[x,2.94,.16],[u,2.29,.16]);
    caixa(moega,salvia,.94,.085,.13,-.13,2.94,-.47);
    const rosca=grupo(p.alimentacao,-1.68,2.20,.34);
    cilindro(rosca,metal,.053,.64,0,0,0,'x');
    const filete=Array.from({length:44},(_,i)=>[-.29+.58*i/43,.099*Math.cos(i*.52),.099*Math.sin(i*.52)]);
    tubo(rosca,cobre,.024,filete,{},44);
    caixa(p.alimentacao,petroleo,.73,.072,.24,-1.67,2.066,.335);
    for(const x of [-1.99,-1.37]) anel(p.alimentacao,amarelo,.12,.022,x,2.20,.34,'x');

    const agitador=grupo(p.agitador,X,1.28,.18);
    cilindro(agitador,metal,.069,1.48,0,0,0,'x');
    for(const x of [-.47,-.12,.26,.56]){
      const q=grupo(agitador,x,0,0);
      q.rotation.x=x*4;
      for(const s of [-1,1]){
        barra(q,metal,.065,.056,[0,0,0],[0,s*.219,0]);
        const pa=caixa(q,cobre,.187,.115,.119,0,s*.241,.019);
        pa.rotation.y=.30*s;
      }
    }
    cilindro(p.agitador,salvia,.153,.18,.044,1.28,.18,'x');
    anel(p.agitador,cobre,.15,.023,.128,1.28,.18,'x');

    const biomassa=grupo(p.biomassa,X,.79,.10);
    caixa(biomassa,0x777d60,1.50,.14,.73,0,0,0);
    const org=[];
    for(let i=0;i<22;i++){
      const x=-.66+i%8*.188,z=-.22+Math.floor(i/8)*.24;
      const q=grupo(biomassa,x,.11+(i%3)*.051,z);
      org.push(q);
      const celula=malha(q,esfera,[0xc3a785,0xb4a470,0x93a77d][i%3]);
      celula.scale.set(.069,.047,.048);
      celula.rotation.z=i*.51;
      if(i%3===0) anel(q,amarelo,.052,.008,0,0,.016);
    }
    const GX=1.24,GZ=-.07;
    const gasPts=[[X,2.46,.03],[X,2.79,.057],[-.44,2.92,.066],[.58,2.92,.055],
      [1.11,2.67,.10],[1.18,2.24,.08],[1.17,1.95,.099]];
    tubo(p.linha_gas,cobre,.067,gasPts,{},35);
    for(const [x,y,z] of [[X,2.58,.042],[.25,2.92,.055],[1.18,2.30,.08]]) anel(p.linha_gas,amarelo,.077,.021,x,y,z,'y');
    const regulador=grupo(p.linha_gas,.32,2.92,.093);
    cilindro(regulador,salvia,.114,.148,0,0,0,'z');
    cilindro(regulador,metal,.047,.157,0,0,.08,'z');
    anel(regulador,amarelo,.112,.018,0,0,.166);
    caixa(regulador,cobre,.211,.036,.039,0,0,.165);

    const cuba=malha(p.gasometro,new T.CylinderGeometry(.663,.663,.82,32,1,true,Math.PI/2,Math.PI),
      salvia,GX,.88,GZ,{side:T.DoubleSide});
    cuba.castShadow=true;
    cilindro(p.gasometro,petroleo,.66,.115,GX,.477,GZ);
    anel(p.gasometro,amarelo,.672,.032,GX,1.29,GZ,'y',Math.PI);
    for(const dx of [-.68,.68]){
      caixa(p.gasometro,petroleo,.073,1.72,.105,GX+dx,1.367,GZ+.113);
      barra(p.gasometro,amarelo,.036,.048,[GX+dx,.56,GZ+.165],[GX+dx,2.23,GZ+.165]);
      for(const y of [.55,1.12,1.74,2.25]) parafuso(p.gasometro,GX+dx,y,GZ+.207,'z',.023);
    }
    const sino=grupo(p.gasometro,GX,0,GZ);
    malha(sino,new T.CylinderGeometry(.569,.569,.63,32,1,true,Math.PI/2,Math.PI),creme,0,0,0,{side:T.DoubleSide});
    cilindro(sino,salvia,.581,.10,0,.331,0);
    for(const y of [-.301,.318]) anel(sino,amarelo,.578,.027,0,y,0,'y',Math.PI);
    for(const dx of [-.57,.57]) caixa(sino,amarelo,.042,.65,.047,dx,0,.017);
    for(const dx of [-.60,.60]) caixa(sino,cobre,.18,.083,.10,dx,.111,.113);
    tubo(p.digestato,salvia,.091,[[.080,.88,.23],[.30,.83,.30],[.53,.69,.42],[.52,.57,.65],[.72,.46,.86]]);
    anel(p.digestato,amarelo,.106,.032,.71,.468,.854,'x');
    caixa(p.digestato,petroleo,.26,.20,.23,.55,.38,.72);
    for(const x of [.44,.65]) parafuso(p.digestato,x,.446,.842);
    const agulha=medidor(p.indicador,1.71,2.63,.34,.233);
    barra(p.indicador,petroleo,.087,.098,[1.88,2.03,.11],[1.71,2.61,.29]);

    caixa(p.fluxo,0x9b9f75,1.69,.65,.69,X,1.13,.087,{...vidro,opacity:.36});
    const granulos=pontos(p.fluxo,18,0xa78d64,lasca,0);
    const gas=pontos(p.fluxo,19,amarelo), bolhas=pontos(p.fluxo,23,0xd6be85);
    const caminho=curva(gasPts.map(([x,y,z])=>[x,y,z+.077]));
    const efluente=pontos(p.fluxo,13,0xb9c08a);
    const saida=curva([[.03,.91,.31],[.30,.83,.40],[.53,.69,.50],[.52,.57,.73],[.72,.46,.94]]);

    const poses = [];
    g.traverse(o => {
      if (o.isMesh) poses.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    });
    function atualizar(t, controles) {
      const e = calcularEstado(tipo, t, controles);
      for (const [m, pos, orientacao, tamanho] of poses) {
        m.position.copy(pos);
        m.quaternion.copy(orientacao);
        m.scale.copy(tamanho);
        m.visible = true;
      }
      rosca.rotation.x=e.giro;
      agitador.rotation.x=-.68*e.giro;
      regulador.rotation.z=.14+.44*e.producao;
      sino.position.y=1.20+.61*e.producao;
      lerMedidor(agulha,e.producao);
      org.forEach((q,i)=>q.scale.setScalar(.95+.22*Math.sin(e.tempo*3+i*.63)));
      granulos.forEach((m,i)=>{
        const u=ciclo(e.tempo*.62+i/18),f=u<.46;
        const x=f ? -1.76+.12*Math.sin(i*2.4) : lerp(-1.70,-.92,(u-.46)/.54);
        mover(m,x,lerp(2.94,1.41,u),.34+.071*Math.cos(i*2.4),.058,i+u*7,e.ativo,.82,1.2);
      });
      bolhas.forEach((m,i)=>{
        const u=ciclo(e.tempo*(.17+.34*e.producao)+i/23),a=i*2.39996;
        mover(m,X+Math.cos(a)*(.70-.66*u),.98+1.31*u,.20+Math.sin(a)*(.36-.32*u),
          .023+.031*u,u*5,e.ativo&&(!e.falhou||i%5===0));
      });
      percorrer(gas,caminho,e.tempo*(.11+.38*e.producao),.034,e.ativo);
      percorrer(efluente,saida,e.tempo*.37,.035,e.ativo);
      return e;
    }

    const pois = Object.freeze(['centro', ...partes.filter(id => !efeitos.includes(id))]);
    const portas = Object.freeze(["entrada", "saida_gas", "saida_digestato"]);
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
        for (const material of mats.values()) material.dispose();
      },
    };
  }
  return Object.freeze({ partes, defaults, falhas, normalizar, calcularEstado, criar });
});
;(function(){const a=window["MPM03086BiodigestorV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03086BiodigestorV1"]=a;})();
;(function(){if(typeof K["MPM03086BiodigestorV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03086BiodigestorV1",true);
