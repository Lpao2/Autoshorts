;(function(){if(Object.hasOwn(K,"MPM03009FresadoraCNCV1")||Object.hasOwn(window,"MPM03009FresadoraCNCV1"))throw Error("Expanded namespace occupied: "+"MPM03009FresadoraCNCV1");})();
/* Acervo 3D: MPM03009FresadoraCNCV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03009FresadoraCNCV1 && root.MPM03009FresadoraCNCV1 !== api) throw Error('namespace ocupado'); root.MPM03009FresadoraCNCV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(['base', 'coluna', 'guias', 'mesa', 'fuso_esferas', 'cabecote', 'ferramenta', 'peca', 'cavacos', 'painel']);
  const defaults = Object.freeze({ avanco: .65, rpm: 65, ligado: true, duracao: 120, falha: 'nenhuma' });
  const falhas = Object.freeze(['nenhuma', 'travamento']);
  const limite = (x, min, max) => Math.max(min, Math.min(max, x));
  const numero = (x, padrao, min, max) => limite(Number.isFinite(x) ? x : padrao, min, max);
  const fase = x => ((x % 1) + 1) % 1;
  function normalizar(c = {}) {
    return { ligado: c.ligado ?? defaults.ligado,
      duracao: numero(c.duracao, defaults.duracao, 90, 3600),
      falha: falhas.includes(c.falha) ? c.falha : 'nenhuma',
      avanco: numero(c.avanco, .65, 0, 1), rpm: numero(c.rpm, 65, 0, 120) };
  }
  function calcularEstado(tipo, t, controles) {
    t = Number.isFinite(t) ? Math.max(0, t) : 0;
    const o = normalizar(controles);
    const travou = o.ligado && o.falha === 'travamento' && t >= 2;
    const tempo = o.ligado ? (travou ? 2 : t) : 0;
    const f = tempo * (1.35 + .55 * o.avanco);
    const x = .58 * o.avanco * Math.sin(f);
    const z = .27 * o.avanco * Math.sin(f * .53);
    const descida = o.ligado ? .21 * limite(tempo / .85, 0, 1) : 0;
    return { x, z, descida, angulo: tempo * o.rpm * Math.PI / 30,
      giroFuso: x * 24, travou, usina: o.ligado && !travou && t > .85 && o.rpm > 0 };
  }
  const C = { creme: 0xd9e5d8, salvia: 0x68968a, petroleo: 0x394f4d, metal: 0x9badae, cobre: 0xb88052,
    amarelo: 0xe3c07e, norte: 0xc8553d, sul: 0x64add1, escuro: 0x2f3d3b, luz: 0xffe08a };

  function criar({ THREE: T, tipo, nome, escala = 1, posicao = [0, 0, 0], rotacaoY = 0 } = {}) {
    const g = new T.Group();
    g.name = nome || 'MPM03009FresadoraCNCV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y = rotacaoY;
    const grupos = Object.create(null);
    for (const id of partes) { const q = new T.Group(); q.name = id; g.add(q); grupos[id] = q; }
    const mats = new Map(), geos = new Set();
    const mat = (cor, opcoes = {}) => {
      const chave = JSON.stringify([cor, opcoes]);
      if (!mats.has(chave)) mats.set(chave, new T.MeshStandardMaterial({
        color: cor, roughness: .55, metalness: .12, side: T.DoubleSide, ...opcoes
      }));
      return mats.get(chave);
    };
    const mesh = (pai, geo, cor, opcoes) => {
      geos.add(geo);
      const m = new T.Mesh(geo, mat(cor, opcoes));
      m.castShadow = !m.material.transparent; m.receiveShadow = true;
      pai.add(m); return m;
    };
    const caixa = (grupo, cor, largura, altura, fundo, x, y, z, opcoes) => {
      const m = mesh(grupo, new T.BoxGeometry(largura, altura, fundo), cor, opcoes);
      m.position.set(x,y,z); return m;
    };
    const cilindro = (grupo, cor, r, h, x, y, z, opcoes) => {
      const m = mesh(grupo, new T.CylinderGeometry(r,r,h,24), cor, opcoes);
      m.position.set(x,y,z); return m;
    };
    const pivo = (grupo, x, y, z) => {
      const p = new T.Group(); p.position.set(x,y,z); grupo.add(p); return p;
    };

    const {base,coluna,guias,mesa,fuso_esferas,cabecote,ferramenta,peca,cavacos,painel}=grupos;
    caixa(base,C.petroleo,4.96,.20,2.74,0,.10,0);
    caixa(base,C.salvia,3.85,.39,1.75,-.23,.395,.08);
    for(const x of [-2.17,2.17]) for(const z of [-1.11,1.11]) {
      cilindro(base,C.metal,.088,.065,x,.225,z);
    }
    caixa(coluna,C.salvia,1.36,3.24,.66,.11,1.81,-.81);
    caixa(coluna,C.creme,1.52,.34,.75,.11,3.42,-.81);
    for(const x of [-.45,.68]) {
      caixa(guias,C.metal,.096,1.94,.14,x,2.30,-.44);
      for(let i=0;i<6;i++) cilindro(guias,C.escuro,.036,.016,x,1.53+i*.29,-.36).rotation.x=Math.PI/2;
    }
    for (const z of [-.38,.47]) caixa(guias,C.metal,3.30,.077,.106,0,.71,z);
    const carro=pivo(mesa,0,.75,0);
    caixa(carro,C.petroleo,1.48,.14,1.38,0,.07,.02);
    for (const x of [-.57,.57]) caixa(carro,C.metal,.105,.070,1.33,x,.168,.02);
    const mesaY=pivo(carro,0,.22,0);
    caixa(mesaY,C.metal,2.44,.185,1.22,0,0,0);
    for(const z of [-.48,-.24,0,.24,.48]) caixa(mesaY,C.escuro,2.36,.019,.049,0,.10,z);
    mesaY.add(peca);
    caixa(peca,C.cobre,1.32,.19,.69,0,.205,.03);
    for(const x of [-.73,.73]) {
      caixa(peca,C.petroleo,.19,.20,.69,x,.20,.03);
      cilindro(peca,C.metal,.061,.074,x,.34,.03);
    }
    for(const z of [-.14,.04,.22]) caixa(peca,C.amarelo,.93,.013,.063,-.12,.306,z);
    const tampa={transparent:true,opacity:.36,depthWrite:false};
    const fuso=pivo(fuso_esferas,0,.52,.88);
    cilindro(fuso,C.metal,.104,3.49,0,0,0).rotation.z=Math.PI/2;
    const helice=[];
    const voltas=15;
    for(let i=0;i<=voltas*12;i++) {
      const a=i*Math.PI/6;
      helice.push(new T.Vector3(-1.64+i/(voltas*12)*3.28,.117*Math.cos(a),.117*Math.sin(a)));
    }
    mesh(fuso,new T.TubeGeometry(new T.CatmullRomCurve3(helice),220,.025,6,false),C.cobre);
    for(const x of [-1.81,1.81]) {
      caixa(fuso_esferas,C.petroleo,.30,.32,.32,x,.52,.88);
      caixa(fuso_esferas,C.amarelo,.045,.34,.36,x*.93,.52,.88);
    }
    const porca=pivo(fuso_esferas,0,.52,.88);
    cilindro(porca,0xcbdadd,.19,.55,0,0,0,tampa).rotation.z=Math.PI/2;
    for(const x of [-.28,.28]) {
      const borda=mesh(porca,new T.TorusGeometry(.181,.021,7,24),C.amarelo);
      borda.rotation.y=Math.PI/2; borda.position.x=x;
    }
    const esfera=new T.SphereGeometry(.040,8,5);
    const esferas=Array.from({length:12},()=>mesh(porca,esfera,C.metal));
    const vertical=pivo(cabecote,.09,0,0);
    caixa(vertical,C.salvia,1.19,.68,.89,0,2.67,-.15);
    caixa(vertical,C.creme,1.26,.122,.94,0,3.06,-.15);
    for(let i=0;i<8;i++) caixa(vertical,C.metal,.08,.35,.052,-.46+i*.13,2.74,.305);
    cilindro(vertical,C.creme,.315,.52,0,2.21,.12);
    vertical.add(ferramenta);
    const ponta=pivo(ferramenta,0,1.81,.12);
    cilindro(ponta,C.escuro,.13,.32,0,.08,0);
    cilindro(ponta,C.metal,.076,.35,0,-.17,0);
    for(let i=0;i<4;i++) {
      const lado=pivo(ponta,0,-.23,0); lado.rotation.y=i*Math.PI/2;
      caixa(lado,C.cobre,.044,.195,.040,.07,0,0).rotation.z=.29;
    }
    caixa(painel,C.petroleo,.58,.89,.21,1.42,2.03,-.43);
    caixa(painel,C.metal,.78,.12,.16,1.03,2.15,-.53);
    const visor=caixa(painel,0x80c5ac,.41,.26,.047,1.42,2.23,-.306,{emissive:0x80c5ac,emissiveIntensity:.38});
    const progresso=caixa(painel,C.amarelo,.046,.036,.021,1.42,2.23,-.27,{emissive:C.amarelo,emissiveIntensity:.55});
    const luz=caixa(painel,C.norte,.10,.10,.053,1.55,1.91,-.299,{emissive:C.norte,emissiveIntensity:.62});
    for(const x of [1.23,1.38]) caixa(painel,C.creme,.07,.07,.041,x,1.91,-.30);
    const lasca=new T.BoxGeometry(.061,.034,.043);
    const chips=Array.from({length:21},()=>mesh(cavacos,lasca,C.cobre,
      {emissive:0xe4a06a,emissiveIntensity:.54}));
    function atualizar(t,controles={}) {
      const e=calcularEstado(tipo,t,controles);
      carro.position.x=e.x;
      mesaY.position.z=e.z;
      porca.position.x=e.x;
      fuso.rotation.x=e.giroFuso;
      vertical.position.y=-e.descida;
      ponta.rotation.y=e.angulo;
      esferas.forEach((m,i)=>{
        const u=fase(i/esferas.length+e.giroFuso*.14), a=u*Math.PI*4.0;
        m.position.set(-.205+.41*u,Math.cos(a)*.143,Math.sin(a)*.143);
      });
      visor.material.emissiveIntensity=e.usina ?.59 : .15;
      progresso.position.x=1.42+e.x*.25;
      luz.visible=e.travou;
      chips.forEach((m,i)=>{
        const u=fase(i*.172 + t*(.87+(i%4)*.13)), a=i*2.38;
        m.visible=e.usina && u<.55;
        m.position.set(.09+Math.cos(a)*u*.98,1.25+u*.68-u*u*1.02,.12+Math.sin(a)*u*.88);
        m.rotation.set(u*6+a,u*8, u*3+a);
      });
      return e;
    }
    const pontos = Object.freeze({ centro: [0,1.3,0], mesa: [0,1.04,.03], fuso_esferas: [0,.52,.88], ferramenta: [.09,1.3,.12], cabecote: [.09,2.55,.03], painel: [1.42,2.23,-.27] });
    const pois = Object.freeze(Object.keys(pontos));
    const portas = Object.freeze([]);
    function pontoInteresse(id) {
      const ponto = pontos[id];
      if (Array.isArray(ponto)) return g.localToWorld(new T.Vector3(...ponto));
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
;(function(){const a=window["MPM03009FresadoraCNCV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03009FresadoraCNCV1"]=a;})();
;(function(){if(typeof K["MPM03009FresadoraCNCV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03009FresadoraCNCV1",true);
