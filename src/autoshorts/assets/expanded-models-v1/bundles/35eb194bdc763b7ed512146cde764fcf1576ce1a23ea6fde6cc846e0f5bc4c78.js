;(function(){if(Object.hasOwn(K,"MPM03014NaceleEolicaV1")||Object.hasOwn(window,"MPM03014NaceleEolicaV1"))throw Error("Expanded namespace occupied: "+"MPM03014NaceleEolicaV1");})();
/* Acervo 3D: MPM03014NaceleEolicaV1, admitido por tools/acervo_admissao.py. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { if (root.MPM03014NaceleEolicaV1 && root.MPM03014NaceleEolicaV1 !== api) throw Error('namespace ocupado'); root.MPM03014NaceleEolicaV1 = api; }
})(globalThis, function () {
  'use strict';
  const partes = Object.freeze(["base","nacele","rotor","multiplicadora","freio","gerador","anemometro","indicador"]);
  const defaults = Object.freeze({ ligado:true, duracao:120, falha:'nenhuma', comando:.86, modo:'demo' });
  const falhas = Object.freeze(['nenhuma', 'freio_acionado']);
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
    
    return e;
  }
  function criar({THREE:T,tipo,nome,escala=1,posicao=[0,0,0],rotacaoY=0}={}) {
    const g=new T.Group();
    g.name=nome||'MPM03014NaceleEolicaV1';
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


    chassi(p.base,5.08,2.38);
    eixo(p.base,C.petroleo,.62,.99,.62,.70,-.23,'y',.75);
    eixo(p.base,C.salvia,.65,.20,.62,1.28,-.23);
    aro(p.base,C.amarelo,.54,.04,.62,1.39,-.23,'y');
    caixa(p.nacele,C.salvia,3.61,.18,1.48,.42,1.52,-.19);
    caixa(p.nacele,C.petroleo,3.61,.92,.13,.42,1.98,-.93);
    caixa(p.nacele,C.creme,3.61,.14,.58,.42,2.49,-.66);
    moldura(p.nacele,3.59,.91,.43,2.03,.55);
    for(let i=0;i<10;i++) caixa(p.nacele,C.metal,.052,.77,.30,-1.24+i*.364,2.01,-.76);
    const x=-1.47,y=1.96,z=-.20, R=grupo(p.rotor,x,y,z);
    eixo(R,C.salvia,.31,.65,0,0,0,'x',.21);
    aro(R,C.amarelo,.29,.037,.18,0,0,'x');
    eixo(R,C.metal,.12,1.45,.71,0,0,'x');
    for(let i=0;i<3;i++){
      const q=grupo(R);q.rotation.x=i*TAU/3;
      eixo(q,C.metal,.12,.30,0,.27,0);
      const lam=grupo(q,0,.35,0);lam.rotation.y=Math.PI/2;
      chapa(lam,C.creme,[[-.13,0],[-.226,.37],[-.20,.87],[-.13,1.13],[-.05,1.22],[.062,1.13],[.085,.45],[.073,0]],.073);
      chapa(lam,C.quente,[[-.13,1.13],[-.05,1.22],[.062,1.13],[.071,1.03],[-.16,1.02]],.076,0,0,0,.009);
    }
    const A=engrenagem(p.multiplicadora,-.54,y,z,.40,22,C.cobre,'x',.27);
    const B=engrenagem(p.multiplicadora,-.54,y+.10,z+.527,.205,11,C.metal,'x',.26);
    const yy=y+.10,zz=z+.527;
    eixo(p.multiplicadora,C.metal,.078,2.48,.66,yy,zz,'x');
    const disco=grupo(p.freio,.11,yy,zz);
    eixo(disco,C.metal,.205,.08,0,0,0,'x');parafusos(disco,.148,7,.047,0,0,'x');
    const pinca=caixa(p.freio,C.vermelho,.18,.22,.25,.10,yy+.23,zz+.075);
    casca(p.gerador,.27,.87,1.25,yy,zz,'x');
    const giro=grupo(p.gerador,1.25,yy,zz);
    eixo(giro,C.petroleo,.153,.92,0,0,0,'x');
    for(const s of [-1,1]) caixa(giro,s<0?C.azul:C.vermelho,.80,.10,.139,0,s*.13,0);
    for(let i=0;i<7;i++) aro(p.gerador,C.cobre,.291,.028,.87+i*.126,yy,zz,'x');
    eixo(p.anemometro,C.petroleo,.055,.39,1.89,2.64,-.51);
    const ane=grupo(p.anemometro,1.89,2.85,-.51);
    for(let i=0;i<3;i++){
      const a=i*TAU/3,ax=.213*Math.cos(a),az=.213*Math.sin(a);
      barra(ane,C.metal,.029,[0,0,0],[ax,0,az]);bola(ane,C.escuro,.082,ax,0,az).scale.y=.62;
    }
    const ar=fluxo(p.anemometro,[[-2.3,2.70,-.85],[-1.45,2.73,-.88],[-.15,2.86,-.97],[2.36,2.92,-.87]],C.agua,12,.037);
    caixa(p.indicador,C.petroleo,.62,.25,.31,1.65,.34,.80);
    const ag=medidor(p.indicador,1.64,.62,.95,.215), acende=luz(p.indicador,C.amarelo,2.02,.47,.82,.091);
    function animar(e){
      R.rotation.x=e.giro*.40;A.rotation.z=e.giro*.40;B.rotation.z=-e.giro*.80+.15;
      disco.rotation.x=-e.giro*.80;giro.rotation.x=-e.giro*.80;
      pinca.position.y=yy+.23-(e.falhou?.11:0);
      ane.rotation.y=e.t*(e.ativo?1.30:0);ar(e.t*.19,e.ativo);
      ag(e.carga);acende(e.vel*.95);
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
;(function(){const a=window["MPM03014NaceleEolicaV1"];if(typeof a?.criar!=="function")throw Error("Missing acervo factory");K["MPM03014NaceleEolicaV1"]=a;})();
;(function(){if(typeof K["MPM03014NaceleEolicaV1"]?.criar!=="function")throw Error("Missing expanded factory");})();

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

;window.AutoShortsExpandedStageV1.install("MPM03014NaceleEolicaV1",true);
