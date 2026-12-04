;(function(){if(Object.hasOwn(K,"MPM03010TornoV1")||Object.hasOwn(window,"MPM03010TornoV1"))throw Error("Expanded namespace occupied: "+"MPM03010TornoV1");})();
/* Acervo 3D: MPM03010TornoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03010TornoV1 && root.MPM03010TornoV1 !== api) throw Error('namespace ocupado'); root.MPM03010TornoV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","cabecote","placa","peca","carro","ferramenta","cavacos","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'ferramenta_gasta']);
  const modos = Object.freeze(["demo"]);
  const C = Object.freeze({ creme:0xd9e5d8, salvia:0x68968a, petroleo:0x394f4d, escuro:0x2f3d3b, metal:0x9badae, cobre:0xb88052, amarelo:0xe3c07e, quente:0xe4a06a, brasa:0xc47943, agua:0x75b9e1, azul:0x64add1, branco:0xf1f2ea, vermelho:0xc8553d });
  const TAU=Math.PI*2;
  const limite=(x,a,b)=>Math.min(b,Math.max(a,x));
  const numero=(x,d,a,b)=>limite(Number.isFinite(x)?x:d,a,b);
  const ciclo=x=>((x%1)+1)%1;
  const suave=x=>{const u=limite(x,0,1);return u*u*(3-2*u);};
  function normalizar(c={}) {
    return {
      ligado:typeof c.ligado==='boolean'?c.ligado:defaults.ligado,
      duracao:numero(c.duracao,defaults.duracao,90,3600),
      falha:falhas.includes(c.falha)?c.falha:defaults.falha,
      comando:numero(c.comando,defaults.comando,0,1),
      modo:modos.includes(c.modo)?c.modo:defaults.modo
    };
  }
  function calcularEstado(tipo,t,controles) {
    const o=normalizar(controles);
    t=Number.isFinite(t)?Math.max(0,t):0;
    const ativo=o.ligado, falhou=ativo&&o.falha!=='nenhuma';
    const vel=ativo?o.comando*(falhou?.25:1):0;
    const giro=t*vel*2.85, onda=.5-.5*Math.cos(t*1.20), carga=vel*(.34+.66*onda);
    const e={t,ativo,falhou,vel,giro,onda,carga,modo:o.modo};
    e.passe=vel*suave((onda-.08)/.76);
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03010TornoV1';
    g.position.set(...posicao); g.scale.setScalar(escala); g.rotation.y=rotacaoY;
    const p=Object.fromEntries(partes.map(id=>{
      const q=new T.Group(); q.name=id; g.add(q); return [id,q];
    }));
    const mats=new Map(), geos=new Set();
    const vidro=Object.freeze({transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide});

    function grupo(pai, x=0, y=0, z=0) {
      const q=new T.Group(); q.position.set(x,y,z); pai.add(q); return q;
    }

    function malha(pai, geo, cor, x=0, y=0, z=0, op={}) {
      const chave=JSON.stringify([cor,op]);
      if(!mats.has(chave)) mats.set(chave,new T.MeshStandardMaterial({color:cor,roughness:.64,metalness:.10,...op}));
      const m=new T.Mesh(geo,mats.get(chave)); geos.add(geo);
      m.position.set(x,y,z); m.castShadow=!op.transparent; m.receiveShadow=true; pai.add(m); return m;
    }

    function caixa(pai, cor, w,h,d,x=0,y=0,z=0, op) {
      return malha(pai,new T.BoxGeometry(w,h,d),cor,x,y,z,op);
    }

    function eixo(pai, cor, r, l, x,y,z, direcao='y', rBase=r, op, segmentos=24) {
      const m=malha(pai,new T.CylinderGeometry(r,rBase,l,segmentos),cor,x,y,z,op);
      if(direcao==='x') m.rotation.z=-Math.PI/2;
      if(direcao==='z') m.rotation.x=Math.PI/2;
      return m;
    }

    function aro(pai,cor,r,t,x,y,z,direcao='z') {
      const m=malha(pai,new T.TorusGeometry(r,t,6,36),cor,x,y,z);
      if(direcao==='x') m.rotation.y=Math.PI/2;
      if(direcao==='y') m.rotation.x=Math.PI/2;
      return m;
    }

    function barra(pai,cor,r,a,b,op) {
      const A=new T.Vector3(...a), B=new T.Vector3(...b), d=B.clone().sub(A);
      const m=eixo(pai,cor,r,d.length(),...(A.clone().lerp(B,.5).toArray()),'y',r,op,12);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
      return m;
    }

    function chapa(pai,cor,pontos,esp,x=0,y=0,z=0,bisel=.026) {
      const forma=new T.Shape(pontos.map(([a,b])=>new T.Vector2(a,b)));
      const geo=new T.ExtrudeGeometry(forma,{depth:esp,bevelEnabled:bisel>0,bevelSize:bisel,bevelThickness:bisel,bevelSegments:2,steps:1,curveSegments:8});
      geo.translate(0,0,-esp/2);
      return malha(pai,geo,cor,x,y,z);
    }

    function moldura(pai,w,h,x,y,z,r=.032) {
      for(const s of [-1,1]) {
        barra(pai,C.amarelo,r,[x-w/2,y+s*h/2,z],[x+w/2,y+s*h/2,z]);
        barra(pai,C.amarelo,r,[x+s*w/2,y-h/2,z],[x+s*w/2,y+h/2,z]);
      }
    }

    function chassi(pai,w=4.8,d=2.15) {
      caixa(pai,C.petroleo,w,.16,d,0,.08,0);
      caixa(pai,C.salvia,w-.19,.055,d-.14,0,.1875,0);
      for(const x of [-w/2+.18,w/2-.18]) for(const z of [-d/2+.18,d/2-.18]) eixo(pai,C.metal,.062,.038,x,.232,z,'y',.062,undefined,8);
    }

    function medidor(pai,x,y,z,r=.28) {
      const q=grupo(pai,x,y,z);
      eixo(q,C.petroleo,r,.10,0,0,0,'z');
      eixo(q,C.creme,r*.87,.035,0,0,.061,'z');
      for(let i=0;i<7;i++){
        const k=grupo(q,0,0,.083); k.rotation.z=(i-3)*.62;
        caixa(k,i===6?C.vermelho:C.escuro,.021,.057,.017,0,r*.69,0);
      }
      const n=grupo(q,0,0,.103);
      caixa(n,C.vermelho,.025,r*.73,.026,0,r*.33,0);
      eixo(q,C.metal,.036,.031,0,0,.126,'z');
      return valor=>{ n.rotation.z=1.8-3.6*limite(valor,0,1); };
    }

    function engrenagem(pai, x,y,z, r, dentes, cor=C.cobre, dir='z', largura=.20) {
      const q=grupo(pai,x,y,z), p=[];
      for(let i=0;i<dentes;i++) for(const [fracao,raio] of [[-.5,.86],[-.29,.87],[-.18,1],[.18,1],[.29,.87]]){
        const a=(i+fracao)*TAU/dentes; p.push([raio*r*Math.cos(a),raio*r*Math.sin(a)]);
      }
      if(dir==='x') q.rotation.y=Math.PI/2;
      const roda=grupo(q);
      chapa(roda,cor,p,largura,0,0,0,.008);
      eixo(roda,C.petroleo,r*.42,largura+.081,0,0,0,'z');
      aro(roda,C.metal,r*.64,.025,0,0,largura/2);
      for(let i=0;i<4;i++){
        const a=i*TAU/4;
        eixo(roda,C.amarelo,r*.086,.06,Math.cos(a)*r*.55,Math.sin(a)*r*.55,largura/2,'z',r*.086,undefined,8);
      }
      return roda;
    }


    chassi(p.base,5.48,2.37);
    for(const z of [-.64,.59]) caixa(p.base,C.metal,4.93,.19,.21,0,.70,z);
    for(const x of [-1.88,1.64]){
      caixa(p.base,C.petroleo,.87,.52,1.49,x,.45,0);
      caixa(p.base,C.salvia,.96,.15,1.58,x,.65,0);
    }
    eixo(p.base,C.metal,.095,3.85,.47,.52,.77,'x');
    for(let i=0;i<17;i++) caixa(p.base,C.petroleo,.045,.115,.17,-1.25+i*.214,.51,.82).rotation.z=.49;
    const y=1.56,z=-.10;
    caixa(p.cabecote,C.salvia,1.19,1.58,1.34,-1.85,1.49,-.21);
    caixa(p.cabecote,C.petroleo,1.12,1.14,.13,-1.85,1.47,.517);
    moldura(p.cabecote,1.13,1.24,-1.85,1.48,.60);
    const a=engrenagem(p.cabecote,-2.07,1.65,.65,.265,14,C.cobre);
    const b=engrenagem(p.cabecote,-1.73,1.29,.65,.280,15,C.metal);
    caixa(p.cabecote,C.creme,1.27,.15,1.44,-1.85,2.31,-.19);
    const placa=grupo(p.placa,-1.09,y,z);
    eixo(placa,C.metal,.48,.34,0,0,0,'x');
    aro(placa,C.amarelo,.473,.033,.18,0,0,'x');
    for(let i=0;i<3;i++){
      const q=grupo(placa);q.rotation.x=i*TAU/3;
      caixa(q,C.petroleo,.252,.19,.16,.21,.343,0);
      caixa(q,C.metal,.269,.17,.13,.33,.24,0);
    }
    const bruto=grupo(p.peca,-.73,y,z), gomos=[];
    for(let i=0;i<12;i++){
      const m=eixo(bruto,i%2?C.quente:C.cobre,.269,.16,i*.155,0,0,'x');
      gomos.push(m);
    }
    const contraponto=grupo(p.base,1.71,y,z);
    eixo(contraponto,C.salvia,.266,.43,0,0,0,'x');
    eixo(contraponto,C.metal,.126,.34,-.30,0,0,'x',.027);
    caixa(p.base,C.salvia,.65,.66,.88,1.76,1.03,-.12);
    const carro=grupo(p.carro,.27,.79,.48);
    caixa(carro,C.petroleo,.74,.19,1.04,0,.13,0);
    caixa(carro,C.salvia,.59,.17,.58,0,.31,.16);
    const man=grupo(carro,0,.18,.61);
    aro(man,C.vermelho,.17,.038,0,0,0);
    barra(man,C.vermelho,.034,[0,-.14,0],[0,.14,0]);
    eixo(man,C.metal,.053,.084,0,0,0,'z');
    carro.add(p.ferramenta,p.cavacos);
    const ferramenta=grupo(p.ferramenta,0,.65,0);
    caixa(ferramenta,C.petroleo,.19,.15,.71,0,0,.10);
    chapa(ferramenta,C.amarelo,[[-.084,0],[.075,0],[.02,.12]],.16,0,-.014,-.27,.014);
    caixa(ferramenta,C.metal,.15,.106,.15,0,.10,.18);
    const lascas=Array.from({length:20},(_,i)=>caixa(p.cavacos,i%2?C.cobre:C.quente,.07,.039,.036));
    const ag=medidor(p.indicador,-2,2.06,.69,.213);
    function animar(e){
      a.rotation.z=e.giro;b.rotation.z=-e.giro*14/15;
      placa.rotation.x=bruto.rotation.x=e.giro*1.23;
      carro.position.x=.99-1.43*e.passe;man.rotation.z=e.passe*TAU*1.8;
      ferramenta.position.z=.24*(1-e.passe)-.078*suave(e.passe/.22);
      for(let i=0;i<gomos.length;i++){
        const m=gomos[i],q=1-.25*suave((e.passe-(11-i)*.068)/.15);
        m.scale.x=q;m.scale.z=q;
      }
      for(let i=0;i<lascas.length;i++){
        const m=lascas[i],u=ciclo(e.t*1.1+i/lascas.length);
        m.visible=e.ativo&&e.passe>.13;
        m.position.set((i%3-1)*.056+u*.41,.68+.47*Math.sin(u*Math.PI)-.27*u,.02+u*.62);
        m.rotation.set(u*8,u*7,i*.7);
      }
      ag(e.passe);
    }

    function atualizar(t,controles) {
      const e=calcularEstado(tipo,t,controles);
      animar(e);
      return e;
    }
    const pois=Object.freeze(['centro',...partes]);
    const portas=Object.freeze([]);
    atualizar(0);
    return {
      g,grupo:g,partes:p,pois,portas,atualizar,
      componente:id=>Object.hasOwn(p,id)?p[id]:null,
      pontoInteresse(id){
        const q=id==='centro'?g:Object.hasOwn(p,id)?p[id]:null;
        if(!q)return null;
        const b=new T.Box3().setFromObject(q);
        return b.isEmpty()?q.getWorldPosition(new T.Vector3()):b.getCenter(new T.Vector3());
      },
      descartar(){
        for(const geo of geos)geo.dispose();
        for(const mat of mats.values())mat.dispose();
      }
    };
  }
  return Object.freeze({partes,defaults,falhas,normalizar,calcularEstado,criar});
});
;(function(){const a=window["MPM03010TornoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03010TornoV1"]=a;})();
;(function(){if(typeof K["MPM03010TornoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03010TornoV1",true);
