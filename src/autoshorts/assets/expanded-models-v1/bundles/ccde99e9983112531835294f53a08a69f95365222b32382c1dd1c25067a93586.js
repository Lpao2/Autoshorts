;(function(){if(Object.hasOwn(K,"MPM03026JoelhoV1")||Object.hasOwn(window,"MPM03026JoelhoV1"))throw Error("Expanded namespace occupied: "+"MPM03026JoelhoV1");})();
/* Acervo 3D: MPM03026JoelhoV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03026JoelhoV1 && root.MPM03026JoelhoV1 !== api) throw Error('namespace ocupado'); root.MPM03026JoelhoV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","femur","tibia","patela","ligamentos","musculo","tendoes","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'extensao_limitada']);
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
    e.flexao=vel*suave((onda-.04)/.91);
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03026JoelhoV1';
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


    chassi(p.base,3.94,2.59);
    // retrabalho-v2: ossos em volume (diáfise, côndilos, platô), cápsula de vidro cortada com aro amarelo.
    // Vista da câmera (+z) = perfil do joelho; a frente da perna é +x (patela e quadríceps), a tíbia dobra para -x.
    const osso=0xe3dbc4,ossoSombra=0xcfc4a8,medula=0xd9a877,cart=0xbcd5d2,menisco=0xd6cdb6,liga=0xf1e9d7,coral=0xc68778,coralEsc=0x9c6d64;
    const JX=-.27, JZ=-.08, TY=1.657, CY=1.93, cortes=[];
    const marcaCorte=(pai,r,x,yy,zz)=>{ // osso serrado: medula à mostra e aro amarelo
      const d=malha(pai,new T.CircleGeometry(r*.86,24),medula,x,yy,zz); d.rotation.x=-Math.PI/2;
      const anel=malha(pai,new T.TorusGeometry(r*.95,.022,6,28),C.amarelo,x,yy+.004,zz); anel.rotation.x=Math.PI/2;
      cortes.push(d);
    };
    // Fêmur: diáfise levemente inclinada, alargando nos côndilos, serrado em cima.
    eixo(p.femur,osso,.15,1.1,JX-.05,CY+1.02,JZ,"y",.17,undefined,24);
    malha(p.femur,new T.CylinderGeometry(.17,.31,.42,24),osso,JX-.03,CY+.3,JZ);
    for(const dz of [-.17,.17]) {
      const c=bola(p.femur,osso,.25,JX-.05,CY,JZ+dz); c.scale.set(1.18,.95,.82);
      const k=malha(p.femur,new T.SphereGeometry(.262,18,10,0,Math.PI*2,Math.PI*.52,Math.PI*.48),cart,JX-.05,CY,JZ+dz); k.scale.set(1.18,.95,.82);
    }
    const sulco=caixa(p.femur,ossoSombra,.1,.22,.16,JX+.18,CY+.07,JZ); sulco.rotation.z=.25; // sulco da patela
    marcaCorte(p.femur,.15,JX-.05,CY+1.575,JZ);
    // Tíbia (gira no joelho): platô, meniscos, tuberosidade, diáfise afinando e corte embaixo.
    const TIB=grupo(p.tibia,JX,TY,JZ);
    const plat=malha(TIB,new T.CylinderGeometry(.36,.31,.15,28),osso,0,-.055,0); plat.scale.z=.92;
    const capa=malha(TIB,new T.CylinderGeometry(.33,.33,.02,28),cart,0,.025,0); capa.scale.z=.92;
    for(const dz of [-.17,.17]) {
      const m=malha(TIB,new T.TorusGeometry(.12,.034,6,18,Math.PI*1.45),menisco,-.01,.05,dz);
      m.rotation.x=Math.PI/2; m.rotation.z=Math.PI*.78;
    }
    malha(TIB,new T.CylinderGeometry(.3,.16,.34,24),osso,0,-.3,0);
    eixo(TIB,osso,.15,.92,-.02,-.92,0,'y',.12,undefined,24);
    const tub=bola(TIB,osso,.09,.15,-.32,0); tub.scale.set(.8,1.3,1);
    const fibula=barra(TIB,ossoSombra,.055,[-.12,-.2,.27],[-.1,-1.25,.2]);
    bola(TIB,ossoSombra,.085,-.12,-.17,.27);
    marcaCorte(TIB,.12,-.02,-1.38,0);
    // Cápsula articular: meia casca de vidro atrás (o lado da câmera está cortado), com aro amarelo na borda.
    const casca=malha(p.base,new T.CylinderGeometry(.56,.56,.86,32,1,true,Math.PI/2,Math.PI),C.creme,JX,TY+.15,JZ,vidro);
    for(const yy of [TY+.58,TY-.28]) {
      const aro=malha(p.base,new T.TorusGeometry(.56,.024,6,32,Math.PI),C.amarelo,JX,yy,JZ); aro.rotation.x=Math.PI/2; aro.rotation.z=Math.PI;
    }
    for(const sx of [-1,1]) barra(p.base,C.amarelo,.024,[JX+sx*.56,TY-.28,JZ],[JX+sx*.56,TY+.58,JZ]);
    // Suporte: coluna e braçadeira no fêmur.
    caixa(p.base,C.petroleo,.29,3.02,.48,-.97,1.7,-.66);
    barra(p.base,C.metal,.061,[-.97,3.05,-.56],[JX-.2,3.05,JZ]);
    eixo(p.base,C.metal,.2,.12,JX-.05,3.05,JZ,'y',.2,undefined,20);
    // Patela à frente dos côndilos.
    const pat=grupo(p.patela,JX+.33,CY+.12,JZ+.04);
    const pa=bola(pat,osso,.17,0,0,0); pa.scale.set(.62,1,.9);
    const cc=bola(pat,cart,.15,-.05,0,0); cc.scale.set(.45,.9,.85);
    // Quadríceps: fuso coral na frente do fêmur, com fibras.
    const M=grupo(p.musculo,JX+.27,CY+1.0,JZ+.06);
    const perfil=[]; for(let i=0;i<=12;i++){const u=i/12; perfil.push(new T.Vector2(.05+.2*Math.sin(Math.PI*u)**.8,-.62+1.24*u));}
    const ventre=malha(M,new T.LatheGeometry(perfil,20),coral,0,0,0); ventre.scale.z=.85;
    for(let i=0;i<5;i++){
      const a=-.9+i*.45, r=.205;
      tubo(M,coralEsc,.021,[[Math.sin(a)*.06,.56,Math.cos(a)*.05],[Math.sin(a)*r,.1,Math.cos(a)*r*.85],[Math.sin(a)*r*.9,-.2,Math.cos(a)*r*.8],[Math.sin(a)*.06,-.58,Math.cos(a)*.05]],undefined,16);
    }
    tubo(M,liga,.045,[[0,.6,0],[-.08,.72,-.02],[-.17,.8,-.06]],undefined,10); // origem do músculo presa no fêmur
    const caminho=(pai,c,r)=>eixo(pai,c,r,1,0,0,0,'y',r,undefined,12);
    const L=[caminho(p.ligamentos,liga,.05),caminho(p.ligamentos,0xe2d4bf,.045),caminho(p.ligamentos,liga,.045)];
    const tend=[caminho(p.tendoes,liga,.07),caminho(p.tendoes,liga,.062)];
    const A=new T.Vector3(),B=new T.Vector3(),u=new T.Vector3(),vertical=new T.Vector3(0,1,0);
    function ligaPontos(m,a,b){
      A.set(...a);B.set(...b);u.subVectors(B,A);
      m.position.copy(A).addScaledVector(u,.5);m.scale.y=u.length();m.quaternion.setFromUnitVectors(vertical,u.normalize());
    }
    const pontoTibia=(x,y,z,a)=>[JX+x*Math.cos(a)-y*Math.sin(a),TY+x*Math.sin(a)+y*Math.cos(a),JZ+z];
    const ag=medidor(p.indicador,1.17,.72,.81,.243);
    caixa(p.indicador,C.petroleo,.26,.52,.23,1.17,.46,.70);
    function animar(e){
      const f=e.flexao, a=-f*1.08;
      TIB.rotation.z=a;
      pat.position.set(JX+.33-.13*f,CY+.12-.25*f,JZ+.04); pat.rotation.z=-.5*f;
      M.scale.y=.94+.12*f; M.scale.x=1.04-.12*f; M.position.y=CY+1.0-.06*f;
      ligaPontos(L[0],[JX-.05,CY+.02,JZ+.31],pontoTibia(-.12,-.16,.29,a));   // colateral lateral (até a fíbula)
      ligaPontos(L[1],[JX-.14,CY-.06,JZ+.06],pontoTibia(.1,.03,-.02,a));     // cruzado anterior
      ligaPontos(L[2],[JX+.02,CY-.08,JZ-.06],pontoTibia(-.16,.02,.02,a));    // cruzado posterior
      const P=pat.position;
      ligaPontos(tend[0],[JX+.27,M.position.y-.6*M.scale.y,JZ+.06],[P.x,P.y+.15,P.z]); // tendão do quadríceps
      ligaPontos(tend[1],[P.x+.01,P.y-.15,P.z],pontoTibia(.15,-.3,.04,a));          // ligamento da patela
      ag(f);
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
;(function(){const a=window["MPM03026JoelhoV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03026JoelhoV1"]=a;})();
;(function(){if(typeof K["MPM03026JoelhoV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03026JoelhoV1",true);
