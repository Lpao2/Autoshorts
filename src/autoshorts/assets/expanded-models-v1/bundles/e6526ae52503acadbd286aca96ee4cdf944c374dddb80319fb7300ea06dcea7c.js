;(function(){if(Object.hasOwn(K,"MPM03004HelicePassoV1")||Object.hasOwn(window,"MPM03004HelicePassoV1"))throw Error("Expanded namespace occupied: "+"MPM03004HelicePassoV1");})();
/* Acervo 3D: MPM03004HelicePassoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03004HelicePassoV1 && root.MPM03004HelicePassoV1 !== api) throw Error('namespace ocupado'); root.MPM03004HelicePassoV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","cubo","pas","pistao","contrapesos","governador","oleo","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'governador_lento']);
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
    e.passo=carga;
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03004HelicePassoV1';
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

    function chapa(pai,cor,pontos,esp,x=0,y=0,z=0,bisel=.026) {
      const forma=new T.Shape(pontos.map(([a,b])=>new T.Vector2(a,b)));
      const geo=new T.ExtrudeGeometry(forma,{depth:esp,bevelEnabled:bisel>0,bevelSize:bisel,bevelThickness:bisel,bevelSegments:2,steps:1,curveSegments:8});
      geo.translate(0,0,-esp/2);
      return malha(pai,geo,cor,x,y,z);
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


    chassi(p.base,4.16,2.36);
    caixa(p.base,C.petroleo,.60,1.44,.70,-.31,.94,-.43);
    caixa(p.base,C.salvia,.93,.21,1.02,-.31,1.64,-.45);
    const x=-.29,y=1.84,z=.12;
    eixo(p.cubo,C.metal,.18,1.13,x,y,-.43,'z');
    eixo(p.cubo,C.salvia,.50,.19,x,y,-.135,'z');
    aro(p.cubo,C.amarelo,.49,.046,x,y,.024);
    parafusos(p.cubo,.399,8,x,y,-.01);
    const rot=grupo(p.pas,x,y,z);
    p.pas.add(p.contrapesos);rot.add(p.contrapesos,p.pistao);
    eixo(p.pistao,C.metal,.148,.47,0,0,.11,'z');
    eixo(p.pistao,C.cobre,.272,.11,0,0,.28,'z');
    aro(p.pistao,C.amarelo,.239,.027,0,0,.347);
    const laminas=[], pesos=[];
    for(let i=0;i<3;i++) {
      const q=grupo(rot);q.rotation.z=i*TAU/3;
      const m=grupo(q,0,.43,0);
      eixo(q,C.petroleo,.139,.34,0,.34,0);
      eixo(m,C.metal,.098,.23,0,.085,0);
      chapa(m,C.creme,[[-.098,.10],[-.22,.42],[-.22,.80],[-.17,1.02],[-.03,1.10],[.085,.99],[.106,.55],[.08,.16]],.072);
      chapa(m,C.quente,[[-.17,1.02],[-.03,1.10],[.085,.99],[.095,.88],[-.20,.91]],.076,0,0,.006,.008);
      laminas.push(m);
      const b=grupo(p.contrapesos);b.rotation.z=i*TAU/3;
      const peso=grupo(b,.12,.255,.17);
      barra(peso,C.cobre,.041,[0,0,0],[.20,.12,0]);
      eixo(peso,C.amarelo,.089,.14,.197,.11,0,'z');
      pesos.push(peso);
    }
    const q=grupo(p.governador,1.47,.62,-.12);
    eixo(q,C.petroleo,.23,.41,0,.11,0);
    eixo(q,C.metal,.067,.89,0,.64,0);
    mola(q,C.metal,.104,6,.38,0,.68,0,.020);
    const luva=eixo(q,C.cobre,.16,.10,0,.55,0);
    const bracos=[];
    for(const s of [-1,1]){
      const a=grupo(q,s*.08,.59,0);
      barra(a,C.metal,.047,[0,0,0],[s*.18,.30,0]);
      eixo(a,C.cobre,.102,.12,s*.18,.28,0,'z');
      bracos.push(a);
    }
    const trajeto=[[1.47,.68,.10],[1.24,.47,.66],[.54,.47,.74],[-.28,.66,.69],[-.29,1.18,.50],[-.29,1.83,.44]];
    tubo(p.oleo,C.azul,.074,trajeto,vidro);
    const pontos=fluxo(p.oleo,trajeto,C.agua,18);
    caixa(p.indicador,C.petroleo,.28,.46,.25,1.61,.43,.79);
    const agulha=medidor(p.indicador,1.61,.77,.92,.22);
    function animar(e){
      rot.rotation.z=-e.giro*.83;
      for(const m of laminas)m.rotation.y=.14+e.passo*.84;
      pesos.forEach(q=>{q.rotation.z=-e.passo*.64;});
      p.pistao.position.z=.19*e.passo;
      luva.position.y=.49+.20*e.passo;
      bracos.forEach((q,i)=>{q.rotation.z=(i===0?1:-1)*e.passo*.79;});
      pontos(e.giro*.12,e.ativo); agulha(e.passo);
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
;(function(){const a=window["MPM03004HelicePassoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03004HelicePassoV1"]=a;})();
;(function(){if(typeof K["MPM03004HelicePassoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03004HelicePassoV1",true);
