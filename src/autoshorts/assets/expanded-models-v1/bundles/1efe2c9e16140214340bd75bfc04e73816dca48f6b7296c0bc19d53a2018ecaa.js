;(function(){if(Object.hasOwn(K,"MPM03006ValvulasV1")||Object.hasOwn(window,"MPM03006ValvulasV1"))throw Error("Expanded namespace occupied: "+"MPM03006ValvulasV1");})();
/* Acervo 3D: MPM03006ValvulasV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03006ValvulasV1 && root.MPM03006ValvulasV1 !== api) throw Error('namespace ocupado'); root.MPM03006ValvulasV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","gaveta","volante","obturador","esfera","alavanca","agua","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'obstrucao']);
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
    e.abertura=vel*onda;
    e.esfera=vel*suave((.5-.5*Math.cos(t*1.20+.6)-.19)/.57);
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03006ValvulasV1';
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

    function curva(pontos) {
      return new T.CatmullRomCurve3(pontos.map(p=>new T.Vector3(...p)));
    }

    function tubo(pai, cor, r, pontos, op, seg=42) {
      return malha(pai,new T.TubeGeometry(curva(pontos),seg,r,8,false),cor,0,0,0,op);
    }

    function casca(pai,r,len,x,y,z,direcao='y',cor=C.salvia) {
      const m=malha(pai,new T.CylinderGeometry(r,r,len,36,1,true,Math.PI/2,Math.PI),cor,x,y,z,{side:T.DoubleSide});
      if(direcao==='x') m.rotation.z=-Math.PI/2;
      for(const s of [-1,1]) {
        const pts=Array.from({length:25},(_,i)=>{
          const a=Math.PI*i/24;
          return direcao==='x'?[x+s*len/2,y+r*Math.cos(a),z-r*Math.sin(a)]:[x+r*Math.cos(a),y+s*len/2,z-r*Math.sin(a)];
        });
        tubo(pai,C.amarelo,.034,pts,undefined,24);
      }
      for(const s of [-1,1]) {
        const a=direcao==='x'?[x-len/2,y+s*r,z]:[x+s*r,y-len/2,z];
        const b=direcao==='x'?[x+len/2,y+s*r,z]:[x+s*r,y+len/2,z];
        barra(pai,C.amarelo,.028,a,b);
      }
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

    function fluxo(pai,pontos,cor=C.agua,n=18,r=.047) {
      const caminho=curva(pontos), pt=new T.Vector3(), geo=new T.SphereGeometry(r,8,6);
      const gotas=Array.from({length:n},()=>malha(pai,geo,cor,0,0,0,{emissive:cor,emissiveIntensity:.36}));
      return (avance, visivel=true, amplitude=1)=>{
        for(let i=0;i<n;i++){
          caminho.getPointAt(ciclo(i/n+avance),pt);
          const m=gotas[i]; m.position.copy(pt); m.visible=visivel; m.scale.setScalar(amplitude);
        }
      };
    }

    function mola(pai,cor,r,espiras,alto,x,y,z,esp=.035) {
      const pontos=Array.from({length:espiras*12+1},(_,i)=>{
        const u=i/(espiras*12), a=u*TAU*espiras;
        return [x+r*Math.cos(a),y+u*alto,z+r*Math.sin(a)];
      });
      return tubo(pai,cor,esp,pontos,undefined,espiras*13);
    }

    function parafusos(pai, r,n,x,y,z,dir='z') {
      for(let i=0;i<n;i++){
        const a=i*TAU/n, j=r*Math.cos(a), k=r*Math.sin(a);
        eixo(pai,C.metal,.052,.062,x+(dir==='x'?0:j),y+(dir==='y'?0:k),z+(dir==='y'||dir==='x'?dir==='x'?j:k:0),dir,.052,undefined,6);
      }
    }


    chassi(p.base,5.35,2.09);
    const ys=1.40,z=.23;
    for (const x of [-1.43,1.43]){
      caixa(p.base,C.petroleo,.57,1.06,.56,x,.74,-.10);
      const corpo=x<0?p.gaveta:p.esfera;
      casca(corpo,.37,1.97,x,ys,z,'x');
      for(const s of [-1,1]){
        aro(corpo,C.metal,.405,.059,x+s*.94,ys,z,'x');
        parafusos(corpo,.409,6,x+s*.94,ys,z,'x');
      }
    }
    moldura(p.gaveta,.94,1.12,-1.43,1.91,.48);
    caixa(p.gaveta,C.salvia,1.01,1.21,.17,-1.43,1.86,.01);
    caixa(p.gaveta,C.creme,.89,.14,.54,-1.43,2.45,.22);
    for(const s of [-1,1]) barra(p.gaveta,C.metal,.059,[-1.43+s*.40,1.61,.30],[-1.43+s*.40,2.45,.30]);
    const gav=grupo(p.obturador,-1.43,ys,.30);
    eixo(gav,C.cobre,.316,.13,0,0,0,'x');
    aro(gav,C.amarelo,.29,.024,0,0,0,'x');
    eixo(gav,C.metal,.075,1.0,0,.62,-.05);
    const v=grupo(p.volante,-1.43,2.68,.25);
    aro(v,C.vermelho,.353,.054,0,0,0,'y');
    eixo(v,C.petroleo,.103,.123,0,0,0);
    for(let i=0;i<5;i++) {
      const j=i*TAU/5;
      barra(v,C.vermelho,.035,[0,0,0],[.34*Math.cos(j),0,.34*Math.sin(j)]);
    }
    mola(p.volante,C.metal,.083,8,.36,-1.43,2.18,.25,.015);
    const bolaQ=grupo(p.esfera,1.43,ys,.29);
    const perfil=[[.173,-.28],[.212,-.281],[.278,-.225],[.325,-.12],[.345,0],[.325,.12],[.278,.225],[.212,.281],[.173,.28],[.173,-.28]];
    const esfera=malha(bolaQ,new T.LatheGeometry(perfil.map(([a,b])=>new T.Vector2(a,b)),36),C.metal);
    esfera.rotation.z=Math.PI/2;
    for(const x of [-.281,.281]) aro(bolaQ,C.cobre,.174,.023,x,0,0,'x');
    eixo(bolaQ,C.cobre,.071,.53,0,.43,0);
    bolaQ.add(p.alavanca);
    caixa(p.alavanca,C.vermelho,.74,.096,.116,.275,.67,0);
    caixa(p.alavanca,C.petroleo,.26,.12,.14,.57,.67,0);
    const f=[-1.43,1.43].map(x=>fluxo(p.agua,[[x-1.07,ys,.43],[x-.34,ys,.43],[x+.38,ys,.43],[x+1.07,ys,.43]],C.agua,13,.044));
    const gs=[-1.43,1.43].map(x=>{caixa(p.indicador,C.petroleo,.20,.54,.19,x,.45,.83);return medidor(p.indicador,x,.72,.94,.225);});
    function animar(e){
      gav.position.y=ys+.74*e.abertura; v.rotation.y=e.abertura*TAU*2.08;
      bolaQ.rotation.y=(1-e.esfera)*Math.PI/2;
      f.forEach((r,i)=>r(e.t*.46*(i?e.esfera:e.abertura),e.ativo&&(i?e.esfera:e.abertura)>.17, .60+.4*(i?e.esfera:e.abertura)));
      gs[0](e.abertura); gs[1](e.esfera);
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
;(function(){const a=window["MPM03006ValvulasV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03006ValvulasV1"]=a;})();
;(function(){if(typeof K["MPM03006ValvulasV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03006ValvulasV1",true);
