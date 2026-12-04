;(function(){if(Object.hasOwn(K,"MPM03015TurbinaFrancisV1")||Object.hasOwn(window,"MPM03015TurbinaFrancisV1"))throw Error("Expanded namespace occupied: "+"MPM03015TurbinaFrancisV1");})();
/* Acervo 3D: MPM03015TurbinaFrancisV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03015TurbinaFrancisV1 && root.MPM03015TurbinaFrancisV1 !== api) throw Error('namespace ocupado'); root.MPM03015TurbinaFrancisV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","caracol","distribuidor","rotor","eixo","tubo_saida","agua","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'distribuidor_preso']);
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
    e.abertura=falhou?.12:carga;
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03015TurbinaFrancisV1';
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

    function parafusos(pai, r,n,x,y,z,dir='z') {
      for(let i=0;i<n;i++){
        const a=i*TAU/n, j=r*Math.cos(a), k=r*Math.sin(a);
        eixo(pai,C.metal,.052,.062,x+(dir==='x'?0:j),y+(dir==='y'?0:k),z+(dir==='y'||dir==='x'?dir==='x'?j:k:0),dir,.052,undefined,6);
      }
    }


    chassi(p.base,4.85,2.48);
    const y=1.71,z=-.20;
    for(const x of [-.88,.77]) caixa(p.base,C.petroleo,.37,.96,.70,x,.67,-.46);
    eixo(p.caracol,C.salvia,1.17,.17,0,y,z-.32,'z');
    aro(p.caracol,C.amarelo,1.012,.050,0,y,z+.09);
    const trilha=[];
    for(let i=0;i<=40;i++){
      const u=i/40,a=-.28+u*TAU*.97,r=1.118-.21*u;
      trilha.push([Math.cos(a)*r,y+Math.sin(a)*r,z+.007]);
      if(i%5===0){
        const an=aro(p.caracol,C.metal,.171-.06*u,.028,Math.cos(a)*r,y+Math.sin(a)*r,z);
        an.rotation.set(0,Math.PI/2,a+Math.PI/2,'ZXY');
      }
    }
    const entrada=[[2.24,1.14,z],[1.75,1.17,z],[1.37,1.28,z],...trilha];
    tubo(p.caracol,C.salvia,.156,entrada,vidro,65);
    aro(p.caracol,C.metal,.205,.043,2.20,1.15,z,'x');
    caixa(p.caracol,C.creme,.31,.47,.39,2.16,1.03,z-.18);
    const dist=grupo(p.distribuidor,0,y,z+.18), guias=[];
    for(let i=0;i<14;i++){
      const a=i*TAU/14,q=grupo(dist,.81*Math.cos(a),.81*Math.sin(a),0);
      const g=grupo(q);q.rotation.z=a;
      chapa(g,C.metal,[[-.12,-.055],[.14,-.065],[.17,-.006],[.08,.052],[-.13,.029]],.14,0,0,0,.009);
      eixo(q,C.amarelo,.042,.15,0,0,.068,'z');
      guias.push(g);
    }
    const r=grupo(p.rotor,0,y,z+.22);
    eixo(r,C.petroleo,.655,.105,0,0,-.15,'z');
    eixo(r,C.metal,.207,.39,0,0,0,'z',.15);
    for(let i=0;i<12;i++){
      const q=grupo(r);q.rotation.z=i*TAU/12;
      chapa(q,C.cobre,[[.16,-.054],[.36,-.073],[.52,-.02],[.656,.111],[.662,.188],[.53,.104],[.34,.059],[.15,.082]],.16,0,0,0,.014);
    }
    const acop=grupo(p.eixo,0,y,z+.44);
    eixo(acop,C.metal,.078,.54,0,0,-.03,'z');eixo(acop,C.petroleo,.156,.16,0,0,.18,'z');
    parafusos(acop,.118,5,0,0,.27);
    const fuga=[[0,y,.44],[0,1.52,.68],[.06,.99,.78],[.34,.63,.85],[1.06,.52,.86],[1.86,.53,.89]];
    tubo(p.tubo_saida,C.salvia,.19,fuga,vidro);
    for(const x of [.85,1.27,1.77]) aro(p.tubo_saida,C.metal,.205+(x-.85)*.075,.033,x,.53,.87,'x');
    const agua=fluxo(p.agua,entrada,C.agua,39,.042);
    const radial=Array.from({length:4},(_,i)=>{
      const a=i*TAU/4+.27;
      return fluxo(p.agua,[[.89*Math.cos(a),y+.89*Math.sin(a),z+.31],[.58*Math.cos(a+.26),y+.58*Math.sin(a+.26),z+.33],[.18*Math.cos(a+.75),y+.18*Math.sin(a+.75),.44]],C.agua,5,.036);
    });
    const sai=fluxo(p.agua,fuga,C.agua,15,.051);
    caixa(p.indicador,C.petroleo,.38,.137,.31,-1.58,.28,.18);
    const ag=medidor(p.indicador,-1.60,1.91,.24,.265);
    barra(p.indicador,C.metal,.060,[-1.58,.23,.18],[-1.6,1.91,.20]);
    function animar(e){
      guias.forEach(q=>{q.rotation.z=.31+e.abertura*.72;});
      r.rotation.z=acop.rotation.z=-e.giro*1.13;
      agua(e.t*.30,e.ativo);
      radial.forEach((f,i)=>f(e.t*e.vel*.61+i*.12,e.ativo&&e.abertura>.12));
      sai(e.t*.37,e.ativo&&e.abertura>.12);
      ag(e.abertura);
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
;(function(){const a=window["MPM03015TurbinaFrancisV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03015TurbinaFrancisV1"]=a;})();
;(function(){if(typeof K["MPM03015TurbinaFrancisV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03015TurbinaFrancisV1",true);
