;(function(){if(Object.hasOwn(K,"MPM03025EixoCardanV1")||Object.hasOwn(window,"MPM03025EixoCardanV1"))throw Error("Expanded namespace occupied: "+"MPM03025EixoCardanV1");})();
/* Acervo 3D: MPM03025EixoCardanV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03025EixoCardanV1 && root.MPM03025EixoCardanV1 !== api) throw Error('namespace ocupado'); root.MPM03025EixoCardanV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","entrada","primeira_cruzeta","deslizante","segunda_cruzeta","saida","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'cruzeta_dura']);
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
    const a=.31,b=.46;
    e.intermedio=Math.atan2(Math.cos(a)*Math.sin(giro),Math.cos(giro));
    const u=e.intermedio+Math.PI/2;
    e.saida=Math.atan2(Math.cos(b)*Math.sin(u),Math.cos(u))-Math.PI/2;
    const r=(a,t)=>Math.cos(a)/(1-(Math.sin(a)*Math.sin(t))**2);
    e.velocidade=r(a,giro)*r(b,u);
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03025EixoCardanV1';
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

    function bola(pai,cor,r,x,y,z,op) {
      return malha(pai,new T.SphereGeometry(r,12,8),cor,x,y,z,op);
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


    chassi(p.base,5.41,2.75);
    const y=1.77, b1=.31,b2=-.46,z=.17;
    for(const [x,Z] of [[-2.03,.48],[2.0,.64]]){
      caixa(p.base,C.petroleo,.41,1.46,.52,x,.94,Z);
      eixo(p.base,C.salvia,.263,.21,x,y,Z,'x');aro(p.base,C.metal,.231,.048,x,y,Z,'x');
    }
    function garfo(pai,s,cor){
      eixo(pai,cor,.17,.25,s*.28,0,0,'x');
      for(const k of [-1,1]){
        barra(pai,cor,.091,[s*.30,0,0],[s*.16,k*.204,0]);
        barra(pai,cor,.088,[s*.16,k*.204,0],[0,k*.214,0]);
        eixo(pai,C.metal,.108,.079,0,k*.224,0);
      }
    }
    function rotulo(pai,x){
      eixo(pai,C.petroleo,.143,.23,x,0,0,'x');
      caixa(pai,C.amarelo,.089,.058,.075,x,.145,0);
    }
    const J=[-1.27,1.27];
    const pre=grupo(p.entrada,J[0],y,z);pre.rotation.y=b1;
    const E=grupo(pre);eixo(E,C.metal,.105,1.13,-.70,0,0,'x');garfo(E,-1,C.salvia);rotulo(E,-.71);
    const pos=grupo(p.saida,J[1],y,z);pos.rotation.y=b2;
    const S=grupo(pos);eixo(S,C.metal,.107,1.12,.70,0,0,'x');garfo(S,1,C.salvia);rotulo(S,.69);
    const H=grupo(p.deslizante,0,y,z);
    const ddesl=grupo(H);
    casca(ddesl,.231,1.62,-.20,0,0,'x');
    eixo(ddesl,C.salvia,.235,.17,-1.0,0,0,'x');eixo(ddesl,C.salvia,.236,.16,.62,0,0,'x');
    const estr=grupo(H);
    eixo(estr,C.metal,.128,1.12,.45,0,0,'x');
    for(let i=0;i<10;i++){
      const q=grupo(estr);q.rotation.x=i*TAU/10;
      caixa(q,i%2?C.metal:C.amarelo,.78,.038,.044,.44,.131,0);
    }
    const A=grupo(H,J[0],0,0), B=grupo(H,J[1],0,0);
    garfo(A,1,C.cobre);B.rotation.x=Math.PI/2;garfo(B,-1,C.cobre);
    const crus=[p.primeira_cruzeta,p.segunda_cruzeta].map((r,i)=>{
      const q=grupo(r,J[i],y,z);
      eixo(q,C.cobre,.071,.497,0,0,0,'y');
      eixo(q,C.cobre,.071,.497,0,0,0,'z');
      bola(q,C.metal,.117,0,0,0);
      return q;
    });
    const mostradores=[-1.19,1.14].map(x=>{
      caixa(p.indicador,C.petroleo,.29,.43,.26,x,.43,1.03);
      return medidor(p.indicador,x,.67,1.15,.242);
    });
    const oriente=new T.Matrix4(), aa=new T.Vector3(), bb=new T.Vector3(), normal=new T.Vector3(), rx=new T.Vector3();
    function alinha(q,angulo,inclinacao,saida){
      aa.set(0,Math.cos(angulo),Math.sin(angulo)).applyAxisAngle(new T.Vector3(0,1,0),inclinacao);
      normal.set(Math.cos(saida),0,-Math.sin(saida));
      bb.crossVectors(normal,aa).normalize();rx.crossVectors(aa,bb).normalize();
      q.quaternion.setFromRotationMatrix(oriente.makeBasis(rx,aa,bb));
    }
    function animar(e){
      E.rotation.x=e.giro;H.rotation.x=e.intermedio+Math.PI/2;S.rotation.x=e.saida;
      alinha(crus[0],e.giro,b1,0);alinha(crus[1],e.intermedio+Math.PI,0,b2);
      estr.position.x=.12*e.vel*Math.sin(e.t*1.61);
      mostradores[0](e.ativo?.55:0);mostradores[1](e.ativo?.55*e.velocidade:0);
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
;(function(){const a=window["MPM03025EixoCardanV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03025EixoCardanV1"]=a;})();
;(function(){if(typeof K["MPM03025EixoCardanV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03025EixoCardanV1",true);
