;(function(){if(Object.hasOwn(K,"MPM03021PivoCentralV1")||Object.hasOwn(window,"MPM03021PivoCentralV1"))throw Error("Expanded namespace occupied: "+"MPM03021PivoCentralV1");})();
/* Acervo 3D: MPM03021PivoCentralV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03021PivoCentralV1 && root.MPM03021PivoCentralV1 !== api) throw Error('namespace ocupado'); root.MPM03021PivoCentralV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","torres","trelica","motores","rodas","bicos","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'torre_parada']);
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
    e.esquerda=giro*.48+.2*Math.sin(giro);
    e.direita=falhou?0:giro*.48+.2*Math.sin(giro-1.5)+.2;
    e.desalinho=falhou?.84:ativo?Math.abs(Math.sin(giro))*.25:0;
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03021PivoCentralV1';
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

    function luz(pai,cor,x,y,z,r=.13) {
      eixo(pai,C.escuro,r*.86,r*.48,x,y-r*.26,z);
      const lamp=bola(pai,cor,r,x,y+r*.27,z,{emissive:cor,emissiveIntensity:.01});
      return v=>{lamp.material.emissiveIntensity=.04+limite(v,0,1)*.9;};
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

    function parafusos(pai, r,n,x,y,z,dir='z') {
      for(let i=0;i<n;i++){
        const a=i*TAU/n, j=r*Math.cos(a), k=r*Math.sin(a);
        eixo(pai,C.metal,.052,.062,x+(dir==='x'?0:j),y+(dir==='y'?0:k),z+(dir==='y'||dir==='x'?dir==='x'?j:k:0),dir,.052,undefined,6);
      }
    }


    chassi(p.base,5.64,2.82);
    caixa(p.base,0x91846a,5.34,.111,2.60,0,.267,-.035);
    const verde=0x929c73;
    for(let i=0;i<24;i++){
      const x=-2.35+(i%12)*.423,z=i<12?-1.02:.95;
      caixa(p.base,i%3?verde:C.salvia,.282,.045,.18,x,.336,z).rotation.y=(i%3-1)*.19;
    }
    const tre=grupo(p.trelica);tre.add(p.torres,p.motores,p.rodas,p.bicos);
    const rodas=[[],[]],engs=[];
    for(const [i,x] of [-1.76,1.76].entries()){
      for(const z of [-.66,.62]){
        barra(p.torres,C.salvia,.071,[x,2.64,-.04],[x,.86,z]);
        barra(p.torres,C.metal,.046,[x,1.75,-.04],[x,1.18,z*.76]);
        const r=grupo(p.rodas,x,.805,z);rodas[i].push(r);
        aro(r,C.escuro,.333,.143,0,0,0);
        eixo(r,C.metal,.249,.277,0,0,0,'z');
        eixo(r,C.petroleo,.097,.31,0,0,0,'z');
        parafusos(r,.151,5,0,0,.151);
        for(let k=0;k<11;k++){
          const q=grupo(r);q.rotation.z=k*TAU/11;
          caixa(q,C.petroleo,.08,.05,.18,0,.454,0).rotation.y=.39;
        }
      }
      eixo(p.torres,C.metal,.10,1.47,x,.79,-.02,'z');
      caixa(p.motores,C.salvia,.48,.36,.37,x,.93,.04);
      eixo(p.motores,C.petroleo,.134,.32,x,1.16,.038,'x');
      for(const u of [-.135,-.067,0,.067,.135]) aro(p.motores,C.metal,.134,.017,x+u,1.16,.038,'x');
      moldura(p.motores,.54,.31,x,.94,.246,.023);
      const a=engrenagem(p.motores,x-.10,.95,.265,.109,10,C.cobre,'z',.068);
      const b=engrenagem(p.motores,x+.080,.95,.265,.093,9,C.metal,'z',.062);
      engs.push([a,b]);
    }
    const viga=[[-2.58,2.62,-.06],[-1.76,2.68,-.05],[0,2.82,0],[1.76,2.68,-.05],[2.58,2.62,-.06]];
    tubo(tre,C.metal,.106,viga,undefined,28);
    for(let i=0;i<10;i++){
      const x=-2.46+i*.52,ya=2.78-Math.abs(x)*.055;
      for(const s of [-1,1]){
        barra(tre,C.salvia,.035,[x,ya,s*.10],[x+.52,ya-.39,s*.31]);
        barra(tre,C.metal,.032,[x,ya-.39,s*.31],[x+.52,ya-.39,s*.31]);
        barra(tre,C.petroleo,.025,[x,ya-.39,s*.31],[x+.52,ya,s*.10]);
      }
    }
    const gotas=[];
    for(let i=0;i<9;i++){
      const x=-2.37+i*.593,topo=2.77-Math.abs(x)*.055;
      barra(p.bicos,C.escuro,.024,[x,topo,0],[x,topo-.59,.10]);
      eixo(p.bicos,C.amarelo,.075,.08,x,topo-.60,.10);
      for(const s of [-1,1]){
        gotas.push(fluxo(p.bicos,[[x,topo-.63,.10],[x+.15*s,topo-.76,.28],[x+.24*s,1.32,.53],[x+.28*s,.39,.72]],C.agua,3,.039));
      }
    }
    caixa(p.indicador,C.petroleo,.63,.32,.34,2.03,.49,1);
    const l=luz(p.indicador,0x91b889,1.89,.69,1,.085),r=luz(p.indicador,C.quente,2.18,.69,1,.085);
    const ag=medidor(p.indicador,2.31,1.32,.47,.20);
    barra(p.indicador,C.metal,.046,[2.31,.46,.47],[2.31,1.32,.47]);
    function animar(e){
      tre.rotation.y=.083*e.vel*Math.sin(e.t*.91);
      rodas.forEach((lista,i)=>lista.forEach(q=>{q.rotation.z=-(i?e.direita:e.esquerda);}));
      engs.forEach(([a,b],i)=>{ a.rotation.z=(i?e.direita:e.esquerda)*3;b.rotation.z=-a.rotation.z*10/9; });
      gotas.forEach((f,i)=>f(e.t*.55+i*.116,e.ativo&&e.vel>.05));
      l(e.ativo?1-e.desalinho:0);r(e.desalinho);ag(e.carga);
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
;(function(){const a=window["MPM03021PivoCentralV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03021PivoCentralV1"]=a;})();
;(function(){if(typeof K["MPM03021PivoCentralV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03021PivoCentralV1",true);
